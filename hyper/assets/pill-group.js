// A row of buttons or links in one frame, with a pill that slides to the selected one (the cm / inches switch of
// Product measurements, the tabs of Product anchor tabs). The owner only changes `aria-pressed` or `aria-current` on
// the `.pill-group__item` elements; this element follows them and moves the pill (component-pill-group.scss).
if (!customElements.get('fx-pill-group')) {
  customElements.define(
    'fx-pill-group',
    class FxPillGroup extends HTMLElement {
      connectedCallback() {
        this.items = Array.from(this.querySelectorAll('.pill-group__item'));
        if (this.items.length === 0) return;

        // Placed without animation first, then it slides on every change.
        this.moveIndicator();
        this.classList.add('is-ready');
        this.frame = requestAnimationFrame(() => this.classList.add('is-animated'));

        this.mutationObserver = new MutationObserver(() => this.moveIndicator());
        this.mutationObserver.observe(this, {
          subtree: true,
          attributes: true,
          attributeFilter: ['aria-pressed', 'aria-current']
        });

        // The items' widths change when the font loads, the text is translated or an item is hidden.
        if ('ResizeObserver' in window) {
          this.resizeObserver = new ResizeObserver(() => this.moveIndicator());
          this.items.forEach((item) => this.resizeObserver.observe(item));
        }
      }

      disconnectedCallback() {
        cancelAnimationFrame(this.frame);
        if (this.mutationObserver) this.mutationObserver.disconnect();
        if (this.resizeObserver) this.resizeObserver.disconnect();
      }

      moveIndicator() {
        const selected = this.items.find(
          (item) => item.getAttribute('aria-pressed') === 'true' || item.getAttribute('aria-current') === 'true'
        );
        // A hidden item has no width: the pill keeps its place until the owner selects a visible one.
        if (!selected || selected.offsetWidth === 0) return;

        // Which way the pill goes decides which edge leads (component-pill-group.scss). Only a new selection is a move: the
        // same item resized or shifted by another one (fonts, translation, a hidden item) moves both edges together.
        const offset = selected.offsetLeft;
        const width = selected.offsetWidth;
        const moved = this.selectedItem !== undefined && selected !== this.selectedItem;
        this.selectedItem = selected;
        if (!moved || offset === this.indicatorOffset) {
          delete this.dataset.direction;
        } else {
          const forward = offset > this.indicatorOffset;
          this.dataset.direction = forward ? 'forward' : 'back';
          // The distance the leading edge travels sets how long the trailing one waits.
          const distance = forward
            ? offset + width - (this.indicatorOffset + this.indicatorWidth)
            : this.indicatorOffset - offset;
          this.style.setProperty('--pill-lag', `${FxPillGroup.lagFor(distance)}s`);
        }
        this.indicatorOffset = offset;
        this.indicatorWidth = width;

        this.style.setProperty('--indicator-offset', `${offset}px`);
        this.style.setProperty('--indicator-width', `${width}px`);
      }

      // How long the trailing edge waits so the pill stretches by at most MAX_STRETCH px, whatever the distance. Both
      // edges follow the same curve (cubic-bezier(0.3, 1, 0.3, 1), DURATION s); the curve only slows down, so the pill is
      // longest when the trailing edge starts, by the share of the distance the leading edge has covered by then.
      // Short moves keep the longest lag (MAX_LAG s), as do moves the cap does not reach.
      static lagFor(distance) {
        const DURATION = 0.3;
        const MAX_LAG = 0.08;
        const MAX_STRETCH = 32;
        if (distance <= 0) return MAX_LAG;
        const share = MAX_STRETCH / distance;

        // The curve's progress and time at parameter s (P1 = (0.3, 1), P2 = (0.3, 1)).
        const progress = (s) => 3 * (1 - s) * s + s * s * s;
        const time = (s) => 0.9 * (1 - s) * s + s * s * s;

        if (progress(1) <= share) return MAX_LAG;
        let low = 0;
        let high = 1;
        for (let i = 0; i < 20; i += 1) {
          const mid = (low + high) / 2;
          if (progress(mid) < share) low = mid;
          else high = mid;
        }
        return Math.min(MAX_LAG, Number((time(low) * DURATION).toFixed(4)));
      }
    }
  );
}
