if (!customElements.get('collapsible-tabs')) {
  customElements.define(
    'collapsible-tabs',
    class CollapsibleTabs extends HTMLElement {
      constructor() {
        super();
      }

      connectedCallback() {
        this.detailsElements = this.querySelectorAll('.accordion-details');
        this.colorScheme = this.dataset.colorScheme;

        this.applyOpenOn();

        this.detailsElements.length > 0 &&
          this.detailsElements.forEach((details) => {
            details.open ? this.handleOpen(details) : this.handleClose(details);
            details.addEventListener('toggle', this.onToggle.bind(this));
          });

        this.initImages();
      }

      disconnectedCallback() {
        if (this.abortController) this.abortController.abort();
      }

      /**
       * A row set to open on desktop or mobile only is rendered open with `data-open-on`; CSS already shows it closed
       * at the other width. On load, close it there for real, without the accordion animation (it would measure
       * heights and force a reflow), then drop the attribute so CSS no longer holds it closed when the shopper opens
       * it. Crossing the breakpoint later opens or closes it again, as the footer's menus do at theirs.
       */
      applyOpenOn() {
        // Kept across reconnects (the theme editor moves a section without rendering it again): the attribute is gone
        // after the first connect, so the rows are read only then; the listeners are added on every connect.
        if (!this.openOnRows) {
          this.openOnRows = Array.from(this.querySelectorAll('.accordion-details[data-open-on]'), (details) => ({
            details,
            openOn: details.dataset.openOn
          }));

          this.openOnRows.forEach(({ details, openOn }) => {
            if (!this.isOpenHere(openOn) && details.hasAttribute('open')) {
              details.isOpen = false;
              details.removeAttribute('open');
              details.setAttribute('aria-expanded', 'false');
              details.parentElement.classList.remove('active');
            }

            delete details.dataset.openOn;
          });
        }
        if (!this.openOnRows.length) return;

        this.abortController = new AbortController();
        const { signal } = this.abortController;
        const toggleRows = () => {
          this.openOnRows.forEach(({ details, openOn }) => {
            details.open = this.isOpenHere(openOn);
          });
        };
        document.addEventListener('matchMobile', toggleRows, { signal });
        document.addEventListener('unmatchMobile', toggleRows, { signal });
      }

      /** Set by theme.js (deferred before this file) from `mediaQueryMobile`, the < 768px of the CSS rule. */
      isOpenHere(openOn) {
        return openOn === (FoxTheme.config.mqlMobile ? 'mobile' : 'desktop');
      }

      onToggle(event) {
        const activeDetails = event.target;
        if (activeDetails.open) {
          this.handleOpen(activeDetails);
        } else {
          this.handleClose(activeDetails);
        }
        this.syncImage();
      }

      /**
       * Item images: the section stacks one image per row beside the list and shows the open row's one. Liquid cannot
       * see the width, so a row open on desktop or mobile only may need another image: called after applyOpenOn.
       */
      initImages() {
        this.images = this.closest('.section')?.querySelector('.collapsible-tabs__images');
        if (!this.images) return;

        this.imageRows = Array.from(this.detailsElements).filter((details) => this.getImage(details));
        // `toggle` also fires on load for a row rendered open: listed here, it does not change the image then
        this.openRows = new Set(this.imageRows.filter((details) => details.open));

        const [firstOpen] = this.openRows;
        if (firstOpen) this.showImage(firstOpen, true);
      }

      getImage(details) {
        const { itemId } = details.dataset;
        return itemId ? this.images.querySelector(`[data-item-id="${itemId}"]`) : null;
      }

      /**
       * The image follows the row opened last; when that one closes, another open row's, and with none open it stays.
       * Every row is read again on each toggle: one reopened while it was still closing fires no `toggle` of its own.
       */
      syncImage() {
        if (!this.images) return;

        const opened = this.imageRows.filter((details) => details.open && !this.openRows.has(details));
        this.imageRows.forEach((details) => {
          if (!details.open) this.openRows.delete(details);
        });
        opened.forEach((details) => this.openRows.add(details));

        const lastOpened = [...this.openRows].pop();
        if (opened.length || !this.openRows.has(this.shownRow)) {
          if (lastOpened) this.showImage(lastOpened);
        }
      }

      showImage(details, instant = false) {
        this.shownRow = details;
        // One slide at a time: the last row opened meanwhile is shown once the running slide ends
        if (this.isSliding) return;

        const current = this.images.querySelector('.is-active');
        const next = this.getImage(details);
        if (current === next) return;

        if (instant) [current, next].forEach((image) => image.classList.add('is-instant'));
        current.classList.remove('is-active');
        current.setAttribute('aria-hidden', 'true');
        next.classList.add('is-active');
        next.removeAttribute('aria-hidden');

        if (instant) {
          // Read the style so the swap is applied before the transition is back
          getComputedStyle(next).opacity;
          [current, next].forEach((image) => image.classList.remove('is-instant'));
          return;
        }

        if (this.images.classList.contains('collapsible-tabs__images--transition-slide_up')) {
          this.slideImages(current, next);
        }
      }

      async slideImages(current, next) {
        this.isSliding = true;
        current.classList.add('is-leaving');
        next.classList.add('is-entering');

        // The CSS sets no animation for reduced motion, so this resolves at once; a cancelled one also settles
        await Promise.allSettled(next.getAnimations().map((animation) => animation.finished));

        current.classList.remove('is-leaving');
        next.classList.remove('is-entering');
        this.isSliding = false;

        this.showImage(this.shownRow);
      }

      handleOpen(details) {
        const parent = details.closest('.accordion-item');
        parent.classList.contains('accordion-card') && parent.classList.add(this.colorScheme);
      }

      handleClose(details) {
        const parent = details.closest('.accordion-item');
        parent.classList.contains('accordion-card') && parent.classList.remove(this.colorScheme);
      }
    }
  );
}
