// The cm / inches switch of the Product measurements section. The table prints every value in both unit systems;
// the section's data-unit decides which one shows (CSS). The buttons' frame and sliding pill are fx-pill-group's
// (pill-group.js). The shopper's choice is remembered for every product page.
if (!customElements.get('fx-unit-toggle')) {
  customElements.define(
    'fx-unit-toggle',
    class FxUnitToggle extends HTMLElement {
      static STORAGE_KEY = 'fx-measure-unit';
      static UNITS = ['metric', 'imperial'];

      connectedCallback() {
        this.section = this.closest('[data-unit]');
        this.buttons = Array.from(this.querySelectorAll('[data-unit-value]'));
        if (!this.section || this.buttons.length === 0) return;

        this.onClick = this.onClick.bind(this);
        this.buttons.forEach((button) => button.addEventListener('click', this.onClick));

        // The theme editor previews the section's own default, not the merchant's last pick.
        const saved = window.Shopify && window.Shopify.designMode ? null : this.read();
        this.apply(saved || this.dataset.defaultUnit);
        // The values were hidden until now (E-6): they show in the unit just applied.
        this.section.removeAttribute('data-unit-pending');
      }

      disconnectedCallback() {
        if (!this.buttons) return;
        this.buttons.forEach((button) => button.removeEventListener('click', this.onClick));
      }

      onClick(event) {
        const unit = event.currentTarget.dataset.unitValue;
        this.apply(unit);
        if (!(window.Shopify && window.Shopify.designMode)) this.write(unit);
      }

      apply(unit) {
        if (!FxUnitToggle.UNITS.includes(unit)) return;
        this.section.dataset.unit = unit;
        this.buttons.forEach((button) => {
          button.setAttribute('aria-pressed', String(button.dataset.unitValue === unit));
        });
      }

      // Storage can be blocked (private mode, cookie settings): the section then keeps its default unit.
      read() {
        try {
          const unit = window.localStorage.getItem(FxUnitToggle.STORAGE_KEY);
          return FxUnitToggle.UNITS.includes(unit) ? unit : null;
        } catch (error) {
          return null;
        }
      }

      write(unit) {
        try {
          window.localStorage.setItem(FxUnitToggle.STORAGE_KEY, unit);
        } catch (error) {
          // Not remembered; the switch still works on this page.
        }
      }
    }
  );
}
