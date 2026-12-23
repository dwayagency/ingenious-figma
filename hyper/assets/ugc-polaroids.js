// UGC polaroids: the raised photo is CSS (section-ugc-polaroids.scss). This adds what CSS cannot do: on a touch screen
// from 768 px the first tap raises a photo and the second opens its link, and the theme editor's selected block.
if (!customElements.get('fx-ugc-polaroids')) {
  customElements.define(
    'fx-ugc-polaroids',
    class FxUgcPolaroids extends HTMLElement {
      connectedCallback() {
        this.abortController = new AbortController();
        const { signal } = this.abortController;

        if (window.Shopify && window.Shopify.designMode) {
          this.addEventListener('shopify:block:select', (event) => event.target.classList.add('is-selected'), {
            signal
          });
          this.addEventListener('shopify:block:deselect', (event) => event.target.classList.remove('is-selected'), {
            signal
          });
        }

        if (!FoxTheme.config.isTouch || !FoxTheme.a11y.shouldAnimate()) return;

        // The click is caught here, not on document: iOS may not send a tap on a photo without a link that far.
        this.addEventListener('click', this.onTap, { signal });
        document.addEventListener('pointerdown', this.onPointerDown, { passive: true, signal });
      }

      disconnectedCallback() {
        if (this.abortController) this.abortController.abort();
      }

      // The photo a tap landed on, when it is one of this section's.
      photoOf(event) {
        const tile = event.target.closest('[data-polaroid]');
        return tile && this.contains(tile) ? tile.closest('li') : null;
      }

      raise(photo) {
        this.querySelectorAll('.is-active').forEach((raised) => raised !== photo && raised.classList.remove('is-active'));
        if (photo) photo.classList.add('is-active');
      }

      onTap = (event) => {
        const photo = this.photoOf(event);
        if (!photo) return;

        // A keyboard or screen reader click (detail 0) opens the link at once.
        const isFirstTap = event.detail > 0 && !photo.classList.contains('is-active');
        if (isFirstTap && !FoxTheme.config.mqlMobile) event.preventDefault();
        this.raise(photo);
      };

      onPointerDown = (event) => {
        if (!this.photoOf(event)) this.raise(null);
      };
    }
  );
}
