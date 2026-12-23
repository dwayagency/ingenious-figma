// Feature list (B39): from 768px every group is open and its title does nothing; below, the groups are accordion rows,
// one open at a time (`accordion-group`, theme.js). Groups are rendered open, so without JavaScript all content shows.
if (!customElements.get('fx-feature-list')) {
  customElements.define(
    'fx-feature-list',
    class FxFeatureList extends HTMLElement {
      connectedCallback() {
        this.groups = Array.from(this.querySelectorAll('.feature-list__details'));
        this.abortController = new AbortController();
        const { signal } = this.abortController;

        this.resetGroups();
        // From here the real state shows: CSS stops drawing the closed groups (section-feature-list.scss).
        this.dataset.ready = '';

        document.addEventListener('matchMobile', this.resetGroups, { signal });
        document.addEventListener('unmatchMobile', this.resetGroups, { signal });
        this.addEventListener('click', this.onClick, { capture: true, signal });

        if (window.Shopify && window.Shopify.designMode) {
          // Captured here, before the listeners of `accordion-group` that would close a group on desktop.
          this.addEventListener('shopify:block:select', this.onBlockSelect, { capture: true, signal });
          this.addEventListener('shopify:block:deselect', this.onBlockDeselect, { capture: true, signal });
        }
      }

      disconnectedCallback() {
        if (this.abortController) this.abortController.abort();
        clearTimeout(this.deselectTimer);
      }

      /** Every group open from 768px; below, only the first group set to open on mobile. */
      resetGroups = () => {
        const { mqlMobile } = FoxTheme.config;
        const openOnMobile = this.groups.find((details) => details.hasAttribute('data-open-mobile'));

        this.groups.forEach((details) => {
          this.setGroup(details, !mqlMobile || details === openOnMobile);

          const summary = details.querySelector('summary');
          if (mqlMobile) {
            summary.removeAttribute('tabindex');
            summary.removeAttribute('aria-disabled');
          } else {
            summary.setAttribute('tabindex', '-1');
            summary.setAttribute('aria-disabled', 'true');
          }
        });
      };

      /**
       * Open or close a group at once. Not through the `open` setter: it animates, and opening a group there closes the
       * others. A running animation is cancelled, and what it or an earlier one left inline is cleared.
       */
      setGroup(details, isOpen) {
        if (details.runningAnimation) {
          details.animationId += 1;
          // Not stop(): a part that just ended would still write its last style (opacity 0) after this clears it.
          details.runningAnimation.cancel();
          details.runningAnimation = null;
        }
        if (details.summaryAnchorController) details.summaryAnchorController.abort();

        details.isOpen = isOpen;
        details.toggleAttribute('open', isOpen);
        details.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        details.parentElement.classList.toggle('active', isOpen);

        ['height', 'overflow'].forEach((property) => details.style.removeProperty(property));
        const content = details.querySelector('.feature-list__content');
        ['opacity', 'transform'].forEach((property) => content.style.removeProperty(property));
      }

      onClick = (event) => {
        if (FoxTheme.config.mqlMobile || !event.target.closest('summary')) return;
        event.preventDefault();
        event.stopPropagation();
      };

      onBlockSelect = (event) => {
        event.stopPropagation();
        clearTimeout(this.deselectTimer);
        if (!FoxTheme.config.mqlMobile) return;

        // A feature sits inside its group's details; the group's own element wraps it.
        const details = event.target.closest('.feature-list__details') || event.target.querySelector('.feature-list__details');
        if (details) details.open = true;
      };

      onBlockDeselect = (event) => {
        event.stopPropagation();
        if (!FoxTheme.config.mqlMobile) return;

        // Going from one block to another sends deselect, then select: wait, so the groups do not flip in between.
        clearTimeout(this.deselectTimer);
        this.deselectTimer = setTimeout(this.resetGroups, 100);
      };
    }
  );
}
