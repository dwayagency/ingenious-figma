// Stacks the band like on phones when its row does not fit on one line (D-13 of brief B4), and hides the whole
// section once a fixed-time countdown has ended (D-1).
// The timer block prints `data-promo-due-date` only on the storefront, never in the theme editor.
// The countdown-timer element is not watched: it is printed `hidden` and an evergreen timer hides itself at
// the end of each cycle too, so its class says nothing about the offer having ended.
if (!customElements.get('countdown-promo-banner')) {
  customElements.define(
    'countdown-promo-banner',
    class CountdownPromoBanner extends HTMLElement {
      // setTimeout holds at most a signed 32-bit delay (about 24.8 days); a later end is left to the next load
      static MAX_DELAY = 2147483647;

      connectedCallback() {
        this.watchRow();

        if (window.Shopify?.designMode) return;

        const dueDate = this.querySelector('[data-promo-due-date]')?.dataset.promoDueDate;
        if (!dueDate) return;

        const targetTime = new Date(dueDate).getTime();
        if (Number.isNaN(targetTime)) return;

        const remaining = targetTime - Date.now();
        if (remaining <= 0) {
          this.hideSection();
        } else if (remaining <= CountdownPromoBanner.MAX_DELAY) {
          this.timeoutId = setTimeout(() => this.hideSection(), remaining);
        }
      }

      disconnectedCallback() {
        clearTimeout(this.timeoutId);
        this.resizeObserver?.disconnect();
        this.mutationObserver?.disconnect();
        cancelAnimationFrame(this.stackedFrame);
      }

      // From 1024 the text, countdown and ticket share one row. When even its least widths do not fit (large text
      // and number sizes, a long text, a wide heading font), the row would push the ticket onto a second line or
      // cut the text; the band then takes the phone layout instead (`--stacked`): text, countdown and ticket one
      // under another, placed by the mobile alignment. Space between also stacks when its countdown cannot be
      // centred. Checked again whenever the band's width changes; without JavaScript the ticket wraps.
      watchRow() {
        this.inner = this.querySelector('.countdown-promo__inner');
        if (!this.inner) return;

        this.resizeObserver = new ResizeObserver((entries) => {
          const width = Math.round(entries[0].contentRect.width);
          if (width === this.lastWidth) return;
          this.lastWidth = width;
          // The class changes the band's height: set it in the next frame, outside the observer's own callback, so
          // the observer does not report a resize loop
          cancelAnimationFrame(this.stackedFrame);
          this.stackedFrame = requestAnimationFrame(() => this.updateStacked());
        });
        this.resizeObserver.observe(this);

        // The widths change without a resize when the web fonts arrive and once the countdown has started (a timer
        // that did not start leaves the row)
        document.fonts?.ready.then(() => this.updateStacked());
        customElements.whenDefined('countdown-timer').then(() => requestAnimationFrame(() => this.updateStacked()));

        if (window.Shopify?.designMode) this.watchEdits();
      }

      updateStacked() {
        // Measured as a row, with the class off; the class goes back before the next paint, so nothing flickers
        this.classList.remove('countdown-promo--stacked');
        if (getComputedStyle(this.inner).flexDirection !== 'row') return;

        const parts = [
          this.querySelector('.countdown-promo__text'),
          this.querySelector('.countdown-promo__timer'),
          this.querySelector('.countdown-promo__code'),
        ].filter((part) => part && part.offsetParent !== null);
        if (parts.length < 2) return;

        const firstTop = parts[0].offsetTop;
        const firstBottom = firstTop + parts[0].offsetHeight;
        const wrapped = parts.some((part) => part.offsetTop >= firstBottom);
        this.classList.toggle('countdown-promo--stacked', wrapped || this.isTextCut() || this.isTimerOffCentre());
      }

      // The text column's least width is its 3-line width for the default text in the design's font. A wider
      // heading font, a text longer than 3 lines at the column's widest, or a text edited in the theme editor
      // (whose length the column does not know until the block is rendered again) needs more lines: the row would
      // cut the text with an ellipsis while the ticket still fits, so the band stacks instead (D-13: the row never
      // cuts the text). Past 3 lines at the full width the text is still cut, stacked
      isTextCut() {
        const heading = this.querySelector('.countdown-promo__heading');
        if (!heading || heading.offsetParent === null) return false;

        const lineHeight = parseFloat(getComputedStyle(heading).lineHeight) || 0;
        return heading.scrollHeight - heading.clientHeight > lineHeight / 2;
      }

      // Theme editor: the text is edited in place, without a new render nor a change of width. Checked again on
      // each change of the text or the ticket (the countdown's every-second ticks are left out)
      watchEdits() {
        this.mutationObserver = new MutationObserver((mutations) => {
          const inTimer = (mutation) => {
            const { target } = mutation;
            const node = target.nodeType === Node.ELEMENT_NODE ? target : target.parentElement;
            return Boolean(node?.closest('.countdown-promo__timer'));
          };
          if (mutations.every(inTimer)) return;
          cancelAnimationFrame(this.stackedFrame);
          this.stackedFrame = requestAnimationFrame(() => this.updateStacked());
        });
        this.mutationObserver.observe(this.inner, { childList: true, characterData: true, subtree: true });
      }

      // Space between promises the countdown in the middle of the band with the text and the ticket at its edges.
      // When the text is so much wider than the ticket that the countdown cannot be centred, the band stacks too
      isTimerOffCentre() {
        if (!this.classList.contains('countdown-promo--align-space-between')) return false;

        const timer = this.querySelector('.countdown-promo__timer');
        if (!timer || timer.offsetParent === null) return false;

        const style = getComputedStyle(this.inner);
        const box = this.inner.getBoundingClientRect();
        const left = box.left + parseFloat(style.paddingLeft);
        const right = box.right - parseFloat(style.paddingRight);
        const timerBox = timer.getBoundingClientRect();
        return Math.abs((timerBox.left + timerBox.right) / 2 - (left + right) / 2) > 2;
      }

      hideSection() {
        const section = this.closest('.shopify-section') || this;
        section.hidden = true;
      }
    }
  );
}

// A sticker block's movement on page scroll: a small vertical shift linked to the banner's place in the viewport.
// It moves this wrapper only (Motion's `y`, a transform), so the entrance (motion-element, the parent) and the
// image wrapper's tilt and float (`rotate` / `translate` of the child) keep their own.
if (!customElements.get('countdown-promo-sticker')) {
  customElements.define(
    'countdown-promo-sticker',
    class CountdownPromoSticker extends HTMLElement {
      connectedCallback() {
        if (!this.hasAttribute('data-scroll') || !FoxTheme.a11y.shouldAnimate()) return;

        this.stopScroll = FoxTheme.Motion.scroll(
          FoxTheme.Motion.animate(this, { y: ['2.4rem', '-2.4rem'] }, { easing: 'linear' }),
          {
            target: this.closest('.countdown-promo') || this,
            offset: ['start end', 'end start'],
          }
        );
      }

      disconnectedCallback() {
        this.stopScroll?.();
      }
    }
  );
}
