// The Testimonials wall heading: from md it starts near the top of the section, scrolls with the page and is pinned
// once its middle reaches the middle of the screen (CSS `position: sticky`). The sticky `top` needs the heading's
// own height, which depends on its size, font and line count: this element keeps it in `--wall-heading-height`.
if (!customElements.get('fx-wall-heading')) {
  customElements.define(
    'fx-wall-heading',
    class FxWallHeading extends HTMLElement {
      connectedCallback() {
        if (!('ResizeObserver' in window)) return;

        this.resizeObserver = new ResizeObserver(([entry]) => {
          const size = entry.borderBoxSize && entry.borderBoxSize[0];
          const height = size ? size.blockSize : entry.target.offsetHeight;
          this.style.setProperty('--wall-heading-height', `${Math.round(height)}px`);
        });
        this.resizeObserver.observe(this);
      }

      disconnectedCallback() {
        if (this.resizeObserver) this.resizeObserver.disconnect();
      }
    }
  );
}

