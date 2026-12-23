// The Product anchor tabs section: links to the sections below. The links work without this script and CSS :has() hides
// the ones whose section is not on the page (D-6); this element scrolls with the bar's offset (D-5), keeps the tab of
// the section in view selected (D-9), marks the bar while it is stuck (D-4) and hides it after the last section (D-2).
// fx-pill-group moves the pill.
if (!customElements.get('fx-anchor-tabs')) {
  customElements.define(
    'fx-anchor-tabs',
    class FxAnchorTabs extends HTMLElement {
      // A section counts as reached when its top is this close to the bar's bottom (sub-pixel scroll positions).
      static TOLERANCE = 2;
      // The end of a tab's scroll comes from Lenis' onComplete or the browser's scrollend; the header then gets this long
      // to show or hide before the position is checked (a jump ends before the header reacts).
      static REST = 150;
      // Without those signals the scroll is over after this long without a scroll event; with them this is only the
      // safety net, so it is longer.
      static IDLE = 'onscrollend' in window ? 500 : 150;
      // A busy page can take a while to start scrolling; an instant scroll before that would add up with the smooth one.
      static START = 3000;
      // The second one is for a header that shows because of the first.
      static CORRECTIONS = 2;
      static SCROLL_KEYS = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '];

      connectedCallback() {
        this.links = Array.from(this.querySelectorAll('.anchor-tabs__link'));
        this.scroller = this.querySelector('.anchor-tabs__scroller');
        this.bar = this.querySelector('.anchor-tabs__frame');
        this.wrapper = this.closest('.shopify-section');
        if (this.links.length === 0 || !this.scroller || !this.bar || !this.wrapper) return;

        this.sticky = this.classList.contains('anchor-tabs--sticky');
        this.pending = null;
        this.held = null;
        this.controller = new AbortController();
        const { signal } = this.controller;

        this.links.forEach((link) => link.addEventListener('click', this.onClick, { signal }));
        window.addEventListener('scroll', this.onScroll, { passive: true, signal });
        window.addEventListener('scrollend', this.onScrollEnd, { passive: true, signal });
        window.addEventListener('resize', this.requestUpdate, { signal });

        // The shopper takes over while a tab's scroll is running: the tab follows the page again.
        ['wheel', 'touchstart'].forEach((name) => {
          window.addEventListener(name, this.release, { passive: true, signal });
        });
        window.addEventListener(
          'keydown',
          (event) => {
            this.held = null;
            if (FxAnchorTabs.SCROLL_KEYS.includes(event.key)) this.release();
          },
          { signal }
        );

        window.addEventListener('pointerdown', () => (this.held = null), { passive: true, signal });

        // The header shows or hides: the bar moves, so the line the sections are measured against moves too.
        this.bodyObserver = new MutationObserver(this.requestUpdate);
        this.bodyObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
        this.wrapper.addEventListener('transitionend', this.requestUpdate, { signal });

        // Images and lazy sections change the height of the page without a scroll event.
        const main = this.closest('main');
        if (main && 'ResizeObserver' in window) {
          this.resizeObserver = new ResizeObserver(this.onResize);
          this.resizeObserver.observe(main);
        }

        // Theme editor: any section may be a target. Its element is replaced, so a running scroll or a held section ends.
        ['shopify:section:load', 'shopify:section:unload'].forEach((name) => {
          document.addEventListener(
            name,
            () => {
              this.release();
              requestAnimationFrame(this.refresh);
            },
            { signal }
          );
        });
        document.addEventListener('shopify:block:select', this.onBlockSelect, { signal });

        this.refresh();
        this.followHash(signal);
      }

      disconnectedCallback() {
        if (this.controller) this.controller.abort();
        if (this.bodyObserver) this.bodyObserver.disconnect();
        if (this.resizeObserver) this.resizeObserver.disconnect();
        this.requestUpdate.cancel();
        clearTimeout(this.idleTimer);
        // Removed or re-rendered by the theme editor: the other sticky elements go back up.
        document.body.classList.remove('anchor-tabs-stuck');
        document.body.style.removeProperty('--anchor-tabs-height');
      }

      // The tabs whose section is on the page, in the order of the page (not of the tabs).
      refresh = () => {
        if (!this.isConnected) return;
        // The same place as the CSS that hides the tabs: not the header, footer or overlay groups.
        const main = document.getElementById('MainContent');
        this.targets = this.links
          .map((link) => ({ link, element: main && main.querySelector(`[id="${link.getAttribute('href').slice(1)}"]`) }))
          .filter(({ element }) => element)
          .sort((a, b) => {
            if (a.element === b.element) return 0;
            return a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
          });
        // A running scroll or a held section ends with its section.
        const { element } = this.pending || this.held || {};
        if (element && !element.isConnected) this.release();
        this.requestUpdate();
      };

      // The page was opened with a link to one of the sections: its tab is selected from the start, and once the page has
      // loaded the position is checked as after a click (the browser stops at the CSS scroll-margin, which cannot know
      // the header's state). Not on a reload or back, where the browser restores the shopper's place.
      followHash(signal) {
        const [navigation] = performance.getEntriesByType('navigation');
        const target = this.targets.find(({ link }) => link.hash === window.location.hash);
        if (!target || document.readyState === 'complete' || (navigation && navigation.type !== 'navigate')) return;

        const pending = { element: target.element, corrections: 0, top: window.scrollY, loading: true };
        this.pending = pending;
        this.select(target.link);
        window.addEventListener(
          'load',
          () => {
            // Released or replaced by a click in the meantime.
            if (this.pending !== pending) return;
            pending.loading = false;
            this.settleAfter(FxAnchorTabs.REST);
          },
          { once: true, signal }
        );
      }

      // One update per frame. The frame already asked for is kept, never cancelled and asked again: Lenis scrolls from its
      // own animation frame, so each of its scroll events would push the update to the next frame until the glide ends.
      requestUpdate = FoxTheme.utils.throttle(() => this.update());

      // Something above the section grew after its tab's scroll ended (an app, a payment button): until the shopper does
      // something, the section stays under the bar.
      onResize = () => {
        // A section may have come late (an app) or removed itself (recommendations without products).
        this.refresh();
        if (this.held && !this.pending) {
          const target = this.getTargetTop(this.held.element);
          if (Math.abs(target - window.scrollY) > FxAnchorTabs.TOLERANCE) {
            this.held.top = target;
            window.scrollTo({ top: target, behavior: 'instant' });
          }
        }
      };

      onScroll = () => {
        // The shopper scrolled in another way (the scrollbar).
        if (this.held && Math.abs(window.scrollY - this.held.top) > FxAnchorTabs.TOLERANCE) this.held = null;
        this.requestUpdate();
        if (this.pending && !this.pending.loading) this.settleAfter(FxAnchorTabs.IDLE);
      };

      // Clicking a second tab ends the first scroll too: only the end at the target counts.
      onScrollEnd = () => {
        if (this.pending && !this.pending.loading && Math.abs(window.scrollY - this.pending.top) <= FxAnchorTabs.TOLERANCE) {
          this.settleAfter(FxAnchorTabs.REST);
        }
      };

      settleAfter(delay) {
        clearTimeout(this.idleTimer);
        this.idleTimer = setTimeout(this.settle, delay);
      }

      // Where the bar's bottom is once it is stuck. `top` is animated when the header shows or hides, so it is read from
      // the header's state and not from the running transition.
      // `state`: the header's state the line is wanted for (getHeaderState); by default its state now.
      getLine(state) {
        if (!this.sticky) return this.getHeaderHeight(state);
        const offset = parseFloat(getComputedStyle(this.wrapper).getPropertyValue('--sticky-offset')) || 0;
        const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
        const inner = this.bar.getBoundingClientRect().bottom - this.wrapper.getBoundingClientRect().top;
        return offset * rem + this.getHeaderHeight(state) + inner;
      }

      // The same cases as the sticky rules in section-product-anchor-tabs.scss.
      getHeaderHeight(state = this.getCurrentHeaderState()) {
        const { pinned, hideNav } = state;
        if (!pinned && document.querySelector("[data-sticky-type='on-scroll-up']")) return 0;
        const styles = getComputedStyle(document.documentElement);
        const height = parseFloat(styles.getPropertyValue('--header-height')) || 0;
        if (hideNav) return height - (parseFloat(styles.getPropertyValue('--header-navigation-height')) || 0) - 1;
        return pinned ? height : 0;
      }

      getCurrentHeaderState() {
        const { classList } = document.body;
        return { pinned: classList.contains('header-pinned'), hideNav: classList.contains('is-hide-nav') };
      }

      // The header's state once the page has scrolled to `top`, by the rules of StickyHeader (src/js/sections/header.js):
      // a tab clicked at the top of the page scrolls past the header, which then pins and folds its navigation, so a line
      // read before the scroll would stop the section under the bar and the correction would pull the page back up.
      getHeaderState(top) {
        const current = this.getCurrentHeaderState();
        const header = document.querySelector('header[is="sticky-header"]');
        if (!header || !header.headerBounds) return current;
        const start = header.firstScrollTop || 0;
        if (top <= header.headerBounds.top + start) {
          return { pinned: header.isAlwaysSticky ? false : current.pinned, hideNav: false };
        }
        const shown = header.headerNavigation && header.headerNavigation.classList.contains('is-show');
        const hideNav = header.collapseOnScroll ? !shown : current.hideNav;
        if (header.isAlwaysSticky) return { pinned: true, hideNav };
        const distance = Math.abs(top - window.scrollY);
        const isUp = top < window.scrollY && distance >= header.currentScrollUpThreshold;
        const isNear = top < header.headerBounds.bottom + start + 100;
        if (isUp || isNear) return { pinned: true, hideNav };
        return { pinned: distance >= header.scrollThreshold ? false : current.pinned, hideNav };
      }

      update = () => {
        if (!this.targets || this.targets.length === 0) return;
        // A removed section measures 0: it would count as reached.
        if (this.targets.some(({ element }) => !element.isConnected)) {
          this.refresh();
          return;
        }
        const line = this.getLine();
        const tops = this.targets.map(({ element }) => element.getBoundingClientRect().top);

        if (!this.pending) {
          const latest = this.targets.filter((target, index) => tops[index] <= line + FxAnchorTabs.TOLERANCE).pop();
          // Its first tab, when several lead to the same section.
          const reached = latest && this.targets.find(({ element }) => element === latest.element);
          const selected = this.targets.find(({ link }) => link.getAttribute('aria-current') === 'true');
          // Two tabs of one section: the one the shopper picked stays selected.
          if (!reached) this.select(this.links.find((link) => link.offsetWidth > 0) || this.links[0]);
          else if (!selected || selected.element !== reached.element) this.select(reached.link);
        }

        // The wrapper follows its running `top` transition, so it is compared with the value of this moment.
        const isStuck = this.sticky && this.wrapper.getBoundingClientRect().top <= parseFloat(getComputedStyle(this.wrapper).top) + 1;
        this.classList.toggle('is-stuck', isStuck);

        // D-2: only a sticky bar placed above its first section hides after the last one.
        const last = this.targets[this.targets.length - 1].element;
        const isAbove = this.wrapper.compareDocumentPosition(this.targets[0].element) & Node.DOCUMENT_POSITION_FOLLOWING;
        const isPast = last.getBoundingClientRect().bottom <= line;
        const isHidden = Boolean(this.sticky && isAbove && isPast);
        this.classList.toggle('is-hidden', isHidden);

        // While the bar is stuck, the other sticky elements (the theme's sticky-style) sit below it, not under it: they move
        // down by the bar's offset and height, so their own offset is the gap under the bar.
        this.setPushed(isStuck && !isHidden, line - this.getHeaderHeight());
      };

      // Read by sticky-style (src/scss/global/_base.scss) and its copies. The stuck state is a class on body, the height
      // a variable on body written only when it changes (a resize): a variable every element inherits restyles the whole
      // page (about 50 ms), so it is never what changes while the page scrolls.
      setPushed(isPushed, height = 0) {
        const value = Math.round(height);
        if (value > 0 && value !== this.pushedHeight) {
          this.pushedHeight = value;
          document.body.style.setProperty('--anchor-tabs-height', `${value}px`);
        }
        document.body.classList.toggle('anchor-tabs-stuck', isPushed && value > 0);
      }

      select(link) {
        if (link.getAttribute('aria-current') === 'true') return;
        this.links.forEach((item) => {
          if (item === link) item.setAttribute('aria-current', 'true');
          else item.removeAttribute('aria-current');
        });
        this.reveal(link);
      }

      // Scrolls the row only, never the page (scrollIntoView would move both).
      reveal(link) {
        const { scroller } = this;
        if (scroller.scrollWidth <= scroller.clientWidth) return;
        const row = scroller.getBoundingClientRect();
        const tab = link.getBoundingClientRect();
        scroller.scrollBy({
          left: tab.left + tab.width / 2 - (row.left + row.width / 2),
          behavior: this.isReducedMotion() ? 'instant' : 'smooth'
        });
      }

      // Read when needed: the shopper can change it while the page is open.
      isReducedMotion() {
        return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      }

      onClick = (event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const link = event.currentTarget;
        const target = this.targets.find((item) => item.link === link);
        if (!target) return;

        // Lenis follows every #link from its own listener on window, whatever preventDefault says (D-5).
        event.preventDefault();
        event.stopPropagation();

        this.held = null;
        this.pending = { element: target.element, corrections: 0 };
        this.select(link);
        history.replaceState(history.state, '', link.hash);
        this.scrollToTarget(this.isReducedMotion());
      };

      // Where the page stops for the section to sit right under the bar, with the header as it will be there. Near the top
      // of the page there may be no such place: past the header it pins and the line moves down, before it the line moves
      // back up. Then the higher place wins, where the section shows below the bar instead of under it.
      getTargetTop(element) {
        const end = document.documentElement.scrollHeight - window.innerHeight;
        const position = element.getBoundingClientRect().top + window.scrollY;
        const clamp = (value) => Math.max(0, Math.min(end, Math.round(value)));
        const first = clamp(position - this.getLine());
        const state = this.getHeaderState(first);
        const second = clamp(position - this.getLine(state));
        const isStable = this.getHeaderHeight(this.getHeaderState(second)) === this.getHeaderHeight(state);
        return isStable ? second : Math.min(first, second);
      }

      scrollToTarget(immediate) {
        const target = this.getTargetTop(this.pending.element);
        this.pending.top = target;
        // Already there: no scroll event will come.
        this.settleAfter(Math.abs(target - window.scrollY) < 1 ? 0 : FxAnchorTabs.START);

        const { smoothScroll } = window.FoxTheme || {};
        if (!smoothScroll || !smoothScroll.scrollTo(target, { immediate, onComplete: () => this.settleAfter(FxAnchorTabs.REST) })) {
          window.scrollTo({ top: target, behavior: immediate ? 'instant' : 'smooth' });
        }
      }

      // The scroll is over. The header may have come back on the way up, or a section above may have grown (E-6): it is
      // corrected, then the focus goes to the section and the tab follows the page again.
      settle = () => {
        clearTimeout(this.idleTimer);
        if (!this.pending) return;
        const { element, corrections } = this.pending;
        if (!element.isConnected) {
          this.release();
          return;
        }
        const offset = this.getTargetTop(element) - window.scrollY;
        const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
        if (corrections < FxAnchorTabs.CORRECTIONS && Math.abs(offset) > FxAnchorTabs.TOLERANCE) {
          this.pending.corrections += 1;
          this.scrollToTarget(this.isReducedMotion());
          return;
        }
        this.pending = null;
        // Not at the end of the page, where the section cannot reach the bar.
        this.held = atEnd ? null : { element, top: window.scrollY };
        element.focus({ preventScroll: true });
        this.requestUpdate();
      };

      release = () => {
        this.held = null;
        if (!this.pending) return;
        this.pending = null;
        clearTimeout(this.idleTimer);
        this.requestUpdate();
      };

      onBlockSelect = (event) => {
        if (!this.contains(event.target)) return;
        const link = event.target.querySelector('.anchor-tabs__link');
        if (link) this.select(link);
      };
    }
  );
}
