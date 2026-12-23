if (!customElements.get('collection-tabs')) {
  customElements.define(
    'collection-tabs',
    class CollectionTabs extends HTMLElement {
      constructor() {
        super();

        this.tab = this.querySelector('tabs-component');
        this.tabPanels = this.querySelectorAll('[role="tabpanel"]');
        this.tabNavs = this.querySelectorAll('[role="tab"]');
        this.imagesWrapper = this.querySelector('.collection-tabs__images');
        this.tooltipEl = this.querySelector('.tooltip-element');

        this.init();
      }

      connectedCallback() {
        this.tab.addEventListener('tabChange', (event) => {
          this.handleTabChange(event);
        });

        if (this.dataset.stickyScroll !== undefined) this.initStickyScroll();
      }

      disconnectedCallback() {
        if (!this.stickyController) return;
        this.stickyController.abort();
        this.stickyController = null;
        this.stickyObserver?.disconnect();
        this.viewObserver?.disconnect();
        if (this.frame) cancelAnimationFrame(this.frame);
        clearTimeout(this.scrollTimer);
        clearTimeout(this.settleTimer);
        this.stopSelectWatch();
        // Both guard onScroll: a node moved in the editor reconnects without a reload.
        this.frame = null;
        this.scrollingTo = undefined;
        this.resetPin();
      }

      init() {
        // The content is centred beside the image by CSS (`align-self`), not measured here
        this.handleTooltip(0);
      }

      handleTabChange(event) {
        const {selectedIndex} = event.detail;
        this.handleTooltip(selectedIndex);

        this.showImage(selectedIndex);
      }

      showImage(index) {
        // One slide at a time: the last tab chosen meanwhile is shown once the running slide ends
        if (this.isSliding) {
          this.pendingIndex = index;
          return;
        }

        const current = this.imagesWrapper.querySelector('.collection-tabs__image.is-active');
        const next = this.imagesWrapper.querySelector(`.collection-tabs__image[data-index="${index}"]`);
        // tabChange also fires when the open tab is chosen again and when the tabs start
        if (current === next) return;

        current.classList.remove('is-active');
        next.classList.add('is-active');

        if (this.dataset.imageTransition === 'slide_up') this.slideImages(current, next);
      }

      async slideImages(current, next) {
        this.isSliding = true;
        this.pendingIndex = null;
        current.classList.add('is-leaving');
        next.classList.add('is-entering');

        // The CSS sets no animation for reduced motion, so this resolves at once; a cancelled one also settles
        await Promise.allSettled(next.getAnimations().map((animation) => animation.finished));

        current.classList.remove('is-leaving');
        next.classList.remove('is-entering');
        this.isSliding = false;

        if (this.pendingIndex !== null) this.showImage(this.pendingIndex);
      }

      handleTooltip(tabIndex) {
        if (!window.matchMedia("(hover: hover)").matches) return;
        const currentTab = this.tabPanels[tabIndex];
        const productListWrapper = currentTab.querySelector('.collection-tab__products');
        const hoverEls = productListWrapper.querySelectorAll('a');

        hoverEls.forEach((el) => {
          el.addEventListener('mousemove', (e) => {
            const { target } = e;
            const title = target.dataset.title;

            this.tooltipEl.innerHTML = title;

            this.tooltipEl.style.opacity = '1';
            this.tooltipEl.style.top = `${e.clientY - this.tooltipEl.offsetHeight - 5}px`;
            this.tooltipEl.style.left = `${e.clientX}px`;
          });

          el.addEventListener('mouseleave', (e) => {
            this.tooltipEl.style.opacity = '0';
          })
        });
      }

      // Switch tabs on scroll (HYPER-268, B7 D-5…D-13), ported from Sleek's feature-showcase.js: from 768px
      // this row sticks centred under the header while its track's runway of (tabs − 1) × 70vh scrolls past,
      // and the open tab follows the scroll: one tab per wheel, key or swipe gesture however strong, the page
      // scrolling on past the first / last tab; clicking a tab scrolls to its step. A row taller than the
      // space under the header is not pinned (click mode, D-10).
      initStickyScroll() {
        if (this.stickyController) return;

        this.stickyController = new AbortController();
        const { signal } = this.stickyController;

        this.track = this.closest('.collection-tabs__track');
        this.count = this.tabPanels.length;
        // How long (ms) a scroll must hold a tab before it switches to it (settleOn)
        this.settleDelay = 100;
        // A new wheel gesture after this much quiet (ms) once the last step has landed (onWheel)
        this.gestureGap = 100;
        // How long (s) Lenis takes to carry the page into the pin or to a step (goTo); its own ease takes 2.2 s
        this.lenisDuration = 1;
        // At which share of that scroll a row heading into the pin counts as stuck (goTo), and how far (px)
        // the page may be from where it was heading for that to hold
        this.stuckLead = 0.8;
        this.arrivingRange = 24;
        this.arriving = false;
        this.lastWheel = -Infinity;
        this.pinned = false;
        // D-13: with motion off the row still pins, the visitor scrolls freely and clicks jump at once
        this.instant = FoxTheme.config.motionReduced || !FoxTheme.settings.enableAnimations;
        this.classList.toggle('is-instant', this.instant);

        document.addEventListener('matchMobile', () => this.layout(), { signal });
        document.addEventListener('unmatchMobile', () => this.layout(), { signal });
        window.addEventListener(
          'resize',
          FoxTheme.utils.debounce(() => this.layout(), 150),
          { signal }
        );
        window.addEventListener('scroll', () => this.onScroll(), { passive: true, signal });

        // D-11: tabs-component opens the tab on click; a pinned row also scrolls to its step
        this.tabNavs.forEach((nav, index) => {
          nav.addEventListener(
            'click',
            () => {
              // A click in the preview is the merchant's own choice: the sidebar selection stops being re-applied
              this.clearSelection();
              this.goTo(index);
            },
            { signal }
          );
        });

        // Theme editor: theme-editor.js opens the selected block's tab; a pinned row also scrolls to its step.
        // The editor then scrolls the block into view itself, so the selection is kept and re-applied.
        this.addEventListener(
          'shopify:block:select',
          (event) => {
            const index = Array.from(this.tabPanels).indexOf(event.target.closest('[role="tabpanel"]'));
            if (index < 0) return;
            this.selectedIndex = index;
            this.showSelected();
          },
          { signal }
        );
        this.addEventListener(
          'shopify:block:deselect',
          (event) => {
            const index = Array.from(this.tabPanels).indexOf(event.target.closest('[role="tabpanel"]'));
            if (index === this.selectedIndex) this.clearSelection();
          },
          { signal }
        );
        // The merchant scrolling the preview themselves ends the selection too, as a click does. Only input
        // events: the editor's and goTo()'s own scrolls must keep it.
        if (window.Shopify?.designMode) {
          const dropSelection = () => {
            if (this.selectedIndex !== undefined) this.clearSelection();
          };
          ['wheel', 'touchstart', 'keydown'].forEach((type) =>
            window.addEventListener(type, dropSelection, { passive: true, signal })
          );
        }

        // The row height (fonts, images, editor changes) sets the runway
        this.stickyObserver = new ResizeObserver(FoxTheme.utils.debounce(() => this.layout(), 100));
        this.stickyObserver.observe(this);

        // A wheel, key or touch far from the track has nothing to step: skip it before measuring anything.
        // One screen of margin, so a gesture can still enter the first or last step.
        this.viewObserver = new IntersectionObserver(
          ([entry]) => {
            this.nearView = entry.isIntersecting;
          },
          { rootMargin: '100% 0px' }
        );
        this.viewObserver.observe(this.track);

        // Drops the CSS runway reserve; layout() sets the measured track height in the same frame (CLS)
        this.track.classList.add('is-sized');
        this.layout();
      }

      get isDesktop() {
        return !FoxTheme.config.mqlMobile;
      }

      get activeIndex() {
        return Number(this.tab.getAttribute('data-selected')) || 0;
      }

      // Measured, not read from --header-height: header.js sets that only after the first interaction.
      // The row is stuck only past the header, where a header that collapses on scroll has folded its
      // navigation (`body.is-hide-nav`, unless the visitor opened it): only the part left counts.
      get headerOffset() {
        const section = document.querySelector('.header-section.header-sticky');
        if (!section) return 0;
        const header = section.querySelector('[is="sticky-header"]');
        const navigation = header?.querySelector('.header__bottom');
        // From the navigation's own state (header.js): `is-show` once the visitor opened it
        const folded =
          document.body.classList.contains('is-hide-nav') ||
          (header?.dataset.collapseOnScroll === 'true' && !!navigation && !navigation.classList.contains('is-show'));
        return Math.max(0, section.offsetHeight - (folded ? navigation?.offsetHeight || 0 : 0));
        return Math.max(0, section.offsetHeight - navigation);
      }

      get step() {
        return window.innerHeight * 0.7;
      }

      // The sticky `top` (section CSS) once the page sits at `scrollY`: the header shows there when it is
      // always sticky, or when a scroll-up header is reached by scrolling up.
      stickyTopAt(scrollY) {
        const header = document.querySelector('.header-section.header-sticky');
        const shown = !!header && (header.dataset.stickyType === 'always' || scrollY < window.scrollY);
        const pinHeight = parseFloat(this.style.getPropertyValue('--collection-tabs-pin-height')) || 0;
        const headerOffset = shown ? this.headerOffset : 0;
        return Math.max(headerOffset, (window.innerHeight - pinHeight + headerOffset) / 2);
      }

      // Below 768 nothing is pinned
      resetPin() {
        this.pinned = false;
        this.toggleStepListeners(false);
        // Back on desktop the pin counts as changed, so a selected tab is shown again
        this.pinState = undefined;
        this.classList.remove('is-pinned', 'is-stuck');
        this.style.removeProperty('--collection-tabs-pin-height');
        this.track?.style.removeProperty('height');
        clearTimeout(this.settleTimer);
        this.settlingIndex = undefined;
        this.stopArriving();
      }

      layout() {
        // A debounced call can land after disconnect
        if (!this.isConnected || !this.stickyController) return;
        if (!this.isDesktop) {
          this.resetPin();
          return;
        }

        const rowHeight = this.offsetHeight;
        // D-10: a row taller than the space under the header is not pinned
        this.pinned = this.count > 1 && rowHeight <= window.innerHeight - this.headerOffset;
        this.classList.toggle('is-pinned', this.pinned);
        // Stepping is for a visitor's own input: not in the editor, not with motion off
        this.toggleStepListeners(this.pinned && !this.instant && !window.Shopify?.designMode);

        if (this.pinned) {
          this.style.setProperty('--collection-tabs-pin-height', `${rowHeight}px`);
          this.track.style.height = `${rowHeight + (this.count - 1) * this.step}px`;
          this.onScroll();
        } else {
          this.style.removeProperty('--collection-tabs-pin-height');
          this.track.style.removeProperty('height');
          this.stopArriving();
          this.classList.remove('is-stuck');
        }

        // Editor: when the pin or the runway changed, the tab selected in the sidebar moved off its step
        const pinState = `${this.pinned}|${this.track.style.height}`;
        if (pinState !== this.pinState) {
          this.pinState = pinState;
          this.showSelected();
        }
      }

      onScroll() {
        if (!this.pinned || this.frame) return;

        this.frame = requestAnimationFrame(() => {
          this.frame = null;
          if (!this.pinned) return;
          const top = this.getBoundingClientRect().top;
          // A scroll that took the page away from the pin it was heading into (scrollbar, anchor) ends the
          // early stuck state of goTo()
          if (this.arrivingTop !== undefined && Math.abs(window.scrollY - this.arrivingTop) > this.arrivingRange) {
            this.stopArriving();
          }
          // Stuck = the row sits at its sticky `top` (the live value, mid header transition too), or is in the
          // last moments of a Lenis scroll into the pin (goTo): the backdrop (section CSS) then covers the
          // sections around it, and drops once the pin releases.
          const atPin = Math.abs(top - parseFloat(getComputedStyle(this).top)) < 1;
          // Landed: from here the position alone decides, so the row unsticks as soon as the pin releases
          if (atPin) this.stopArriving();
          // A boolean, never undefined: toggle() without one flips the class on every scroll
          this.classList.toggle('is-stuck', atPin || !!this.arriving);
          // A click's smooth scroll would open every tab it passes; the target is already open
          if (this.scrollingTo !== undefined) return;
          // How far the sticky row has travelled down its track
          const scrolled = top - this.track.getBoundingClientRect().top;
          const index = Math.min(Math.max(Math.round(scrolled / this.step), 0), this.count - 1);
          this.settleOn(index);
        });
      }

      // A scroll switches only once the index has held for a moment: a fast scroll from tab 1 to 3 never
      // starts tab 2's image transition. Clicks and the editor switch at once.
      settleOn(index) {
        if (index === this.activeIndex) {
          clearTimeout(this.settleTimer);
          this.settlingIndex = undefined;
          return;
        }
        if (index === this.settlingIndex) return;
        this.settlingIndex = index;
        clearTimeout(this.settleTimer);
        this.settleTimer = setTimeout(() => {
          this.settlingIndex = undefined;
          if (this.pinned) this.setActive(index);
        }, this.settleDelay);
      }

      stopArriving() {
        clearTimeout(this.stuckTimer);
        this.arriving = false;
        this.arrivingTop = undefined;
      }

      setActive(index) {
        // A direct switch (click, editor) overrides a scroll switch still waiting to settle
        clearTimeout(this.settleTimer);
        this.settlingIndex = undefined;
        if (index !== this.activeIndex) this.tab.setActiveTab(index);
      }

      // Only while stepping can happen: a non-passive wheel / touchmove listener on window makes every scroll
      // of the page wait for the main thread. Capture, so the wheel is taken before Lenis (a bubble listener
      // on window) eases it; touch decides on its first move, the only one still cancelable.
      toggleStepListeners(on) {
        if (on === !!this.stepController) return;
        if (!on) {
          this.stepController.abort();
          this.stepController = null;
          this.gesture = null;
          this.recentDeltas = [];
          return;
        }
        this.stepController = new AbortController();
        const { signal } = this.stepController;
        window.addEventListener('wheel', (event) => this.onWheel(event), { passive: false, capture: true, signal });
        window.addEventListener('keydown', (event) => this.onKeyDown(event), { signal });
        window.addEventListener('touchstart', (event) => this.onTouchStart(event), { passive: true, signal });
        window.addEventListener('touchmove', (event) => this.onTouchMove(event), { passive: false, signal });
      }

      // Behind an open drawer, modal or search the page does not scroll, so nothing steps either
      // (the body classes smooth-scroll.js also stops on)
      get stepMode() {
        const { classList } = document.body;
        return (
          this.pinned &&
          this.nearView !== false &&
          !['modal-show', 'modal-showing', 'search-open', 'body-no-scrollbar'].some((name) => classList.contains(name))
        );
      }

      onWheel(event) {
        if (!this.stepMode || event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
        const unit = event.deltaMode === 1 ? 40 : event.deltaMode === 2 ? window.innerHeight : 1;
        const delta = event.deltaY * unit;
        // A trackpad flick streams wheel events for a second or more (inertia), and the next flick follows
        // the last of them with no quiet in between. Inertia only ever slows down, so a new gesture is the
        // wheel going quiet for gestureGap, turning round, or speeding up again (a fresh flick), always once
        // the last step has landed. Measured against the largest of the last three: inertia wobbles a little.
        const recent = this.recentDeltas || [];
        const last = recent[recent.length - 1] || 0;
        const fresh =
          this.scrollingTo === undefined &&
          (event.timeStamp - this.lastWheel > this.gestureGap ||
            Math.sign(delta) !== Math.sign(last) ||
            (Math.abs(delta) >= 4 && Math.abs(delta) > Math.max(...recent.map(Math.abs)) * 1.5));
        this.lastWheel = event.timeStamp;
        this.recentDeltas = [...recent.slice(-2), delta];
        this.stepScroll(event, Math.sign(delta), delta, fresh);
      }

      onKeyDown(event) {
        if (!this.stepMode || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
        const target = event.target instanceof Element ? event.target : document.body;
        if (target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;

        const page = window.innerHeight * 0.875;
        let delta = 0;
        if (event.key === 'ArrowDown') delta = 40;
        else if (event.key === 'ArrowUp') delta = -40;
        else if (event.key === 'PageDown') delta = page;
        else if (event.key === 'PageUp') delta = -page;
        else if (event.key === ' ') {
          // Space on one of this row's tabs opens it, as on a tab button (links do not react to Space)
          const tab = target.closest('[role="tab"]');
          if (tab && this.contains(tab)) {
            event.preventDefault();
            tab.click();
            return;
          }
          // Space on a button presses it rather than scrolling; on a link it scrolls, so it steps
          if (!target.closest('button, summary, [role="button"]')) delta = event.shiftKey ? -page : page;
        }
        if (!delta) return;
        // A held key repeats: each press is a gesture of its own once the last step has landed
        this.stepScroll(event, Math.sign(delta), delta, !event.repeat && this.scrollingTo === undefined);
      }

      onTouchStart(event) {
        this.touchY = event.touches.length === 1 ? event.touches[0].clientY : undefined;
        this.touchFresh = this.touchY !== undefined;
      }

      // Decided on the first move: once the browser has started scrolling, later moves cannot be cancelled
      onTouchMove(event) {
        if (this.touchY === undefined || event.touches.length !== 1 || !event.cancelable || !this.stepMode) return;
        const y = event.touches[0].clientY;
        const delta = this.touchY - y;
        if (!delta) return;
        this.touchY = y;
        const fresh = this.touchFresh && this.scrollingTo === undefined;
        this.touchFresh = false;
        this.stepScroll(event, Math.sign(delta), delta, fresh);
      }

      // D-6: whatever its strength, one gesture moves the pinned row by one tab. A gesture is `step` once it
      // moved the row (the rest of it is swallowed), `out` when it starts on the first / last tab heading out
      // of the section (it scrolls the page as usual), `free` while it scrolls the page outside the pin. One
      // that would carry the page into the pin from outside stops on the tab it enters by.
      stepScroll(event, dir, delta, fresh) {
        if (fresh) this.gesture = null;
        if (this.gesture === 'out') return;
        if (this.gesture !== 'step') {
          const index = this.stepTarget(dir, delta);
          if (index === undefined) return;
          this.gesture = 'step';
          this.goTo(index);
        }
        event.preventDefault();
        event.stopPropagation();
      }

      // The tab this gesture should move to, or undefined (and the gesture marked) to let the page scroll
      stepTarget(dir, delta) {
        const last = this.count - 1;
        // Lenis's target is where the page is heading; the native position may still lag behind its ease
        const y = FoxTheme.smoothScroll?.lenis?.targetScroll ?? window.scrollY;
        const start = this.topFor(0);
        const end = this.topFor(last);

        if (y < start - 2 || y > end + 2) {
          if (dir > 0 && y < start && y + delta > start) return 0;
          if (dir < 0 && y > end && y + delta < end) return last;
          this.gesture = 'free';
          return undefined;
        }

        const position = (y - start) / this.step;
        // Already inside without being stopped (a lagging native ease): the tab it entered by
        if (this.gesture === 'free') {
          return Math.min(Math.max(dir > 0 ? Math.floor(position) : Math.ceil(position), 0), last);
        }

        const nearest = Math.round(position);
        const index =
          Math.abs(position - nearest) < 0.15 ? nearest + dir : dir > 0 ? Math.ceil(position) : Math.floor(position);
        if (index < 0 || index > last) {
          this.gesture = 'out';
          return undefined;
        }
        return index;
      }

      // Editor only: jump to the selected tab now and again whenever scrolling settles for a moment: the
      // editor's own scroll to the selected block lands after the select event.
      showSelected() {
        const index = this.selectedIndex;
        if (index === undefined) return;
        this.goTo(index, true);
        this.stopSelectWatch();
        if (!this.pinned) return;
        this.onSelectSettle = () => {
          if (this.selectedIndex === index) this.goTo(index, true);
        };
        window.addEventListener('scrollend', this.onSelectSettle);
        this.selectTimer = setTimeout(() => {
          const settle = this.onSelectSettle;
          this.stopSelectWatch();
          settle();
        }, 600);
      }

      clearSelection() {
        this.selectedIndex = undefined;
        this.stopSelectWatch();
      }

      stopSelectWatch() {
        clearTimeout(this.selectTimer);
        if (this.onSelectSettle) window.removeEventListener('scrollend', this.onSelectSettle);
        this.onSelectSettle = null;
      }

      // The page scroll at which the pinned row shows step `index`
      topFor(index) {
        const base = this.track.getBoundingClientRect().top + window.scrollY + index * this.step;
        // The live `top` is a guess for the direction; the landing uses the `top` the header state there gives
        const liveTop = parseFloat(getComputedStyle(this).top) || 0;
        return base - this.stickyTopAt(base - liveTop);
      }

      goTo(index, forceInstant = false) {
        // Below 768 and in click mode, tabs-component has already opened the tab
        if (!this.isDesktop || !this.pinned) {
          this.setActive(index);
          return;
        }

        const top = this.topFor(index);
        this.setActive(index);
        const instant = this.instant || forceInstant;
        const distance = Math.abs(top - window.scrollY);
        const lenis = FoxTheme.smoothScroll?.lenis;
        // Only the latest scroll releases: an earlier one's `scrollend` or callback may land during this one
        const token = (this.scrollToken = (this.scrollToken || 0) + 1);
        // Chrome may fire `scrollend` as a smooth scroll starts (after a key's own scroll was prevented): only
        // the one that lands on the step releases; the timer below covers a step the page cannot reach
        const onScrollEnd = () => {
          if (Math.abs(window.scrollY - top) < 2) release();
        };
        const release = () => {
          if (token !== this.scrollToken) return;
          clearTimeout(this.scrollTimer);
          window.removeEventListener('scrollend', onScrollEnd);
          this.scrollingTo = undefined;
          this.onScroll();
        };
        // A Lenis scroll into the pin takes a known time: the row is stuck from `stuckLead` of it (a pixel or
        // two from its place), so the backdrop's 0.2 s fade ends as the row lands instead of starting then
        this.stopArriving();
        if (lenis && !instant && distance >= 1 && !this.classList.contains('is-stuck')) {
          this.stuckTimer = setTimeout(() => {
            if (token !== this.scrollToken || Math.abs(window.scrollY - top) > this.arrivingRange) return;
            this.arriving = true;
            this.arrivingTop = top;
            this.classList.add('is-stuck');
          }, this.lenisDuration * this.stuckLead * 1000);
        }
        // An earlier smooth scroll this one cuts short stops listening
        this.stopScrollEnd?.();
        this.stopScrollEnd = () => window.removeEventListener('scrollend', onScrollEnd);
        // No scroll, no `scrollend`: only guard a smooth scroll that actually moves
        if (!instant && distance >= 1) {
          this.scrollingTo = index;
          clearTimeout(this.scrollTimer);
          if (!lenis) window.addEventListener('scrollend', onScrollEnd, { signal: this.stickyController.signal });
          // Fallback for browsers without `scrollend`, scaled to how far the smooth scroll goes
          this.scrollTimer = setTimeout(release, Math.min(3000, 600 + distance / 2));
        }
        // With Lenis the scroll goes through it: it carries on from the ease it is running (a wheel heading
        // into the pin), where a native scroll would first stop that ease and the page would halt for a beat.
        // Its own 2.2 s ease leaves the last pixels creeping for a second: the row would stick (and the next
        // gesture count) only then, so the pin and each step take `lenisDuration` instead.
        if (lenis) {
          lenis.scrollTo(top, {
            immediate: instant,
            duration: this.lenisDuration,
            force: true,
            onComplete: instant ? undefined : release
          });
          return;
        }
        window.scrollTo({ top, behavior: instant ? 'instant' : 'smooth' });
      }
    }
  );
}
