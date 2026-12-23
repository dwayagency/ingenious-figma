/* Trovaincasso, product page. */

/* Services and Garanzia+ (snippets/ti-addon-option.liquid). Hyper's product form asks `AddonService.activeFor(form)` which
   service goes to the cart with the product, and handles one: this gives it all the checked ones, each added as a child line
   of the product (`parent_id`). Shopify removes them with the product, Hyper keeps their quantity in step. */
FoxTheme.TiAddons = {
  activeFor(form) {
    const section = form.closest('.shopify-section');
    const productId = form.querySelector('[name="product-id"]')?.value;
    if (!section || !productId || form.closest('quick-view-modal')) return null;

    const checked = [...section.querySelectorAll('[data-ti-addon]:checked')].filter(
      (input) => !input.disabled && input.dataset.productId === productId
    );
    if (!checked.length) return null;

    return {
      errorMessage: checked[0].dataset.error,
      services: checked.map(({ dataset }) => ({
        variantId: dataset.variantId,
        forLabel: dataset.for,
        icon: dataset.icon || 'none',
        qtyMode: 'per_item',
        quantityFor: (quantity) => quantity
      }))
    };
  }
};

/* Product tabs: headings in a row on desktop with one panel open, an accordion on phones. Without JavaScript every panel
   is visible. */
class TiTabs extends HTMLElement {
  connectedCallback() {
    this.buttons = [...this.querySelectorAll('[aria-controls]')];
    if (!this.buttons.length) return;

    this.desktop = window.matchMedia('(min-width: 768px)');
    this.controller = new AbortController();
    const { signal } = this.controller;

    this.buttons.forEach((button) => button.addEventListener('click', () => this.onClick(button), { signal }));
    this.desktop.addEventListener('change', () => this.showOne(this.buttons.find((b) => this.isOpen(b))), { signal });
    this.showOne(this.buttons.find((button) => button.hasAttribute('data-default')));
    this.classList.add('ti-tabs--ready');
  }

  disconnectedCallback() {
    this.controller?.abort();
  }

  isOpen(button) {
    return button.getAttribute('aria-expanded') === 'true';
  }

  toggle(button, open) {
    button.setAttribute('aria-expanded', String(open));
    document.getElementById(button.getAttribute('aria-controls')).hidden = !open;
  }

  showOne(active = this.buttons[0]) {
    this.buttons.forEach((button) => this.toggle(button, button === active));
  }

  onClick(button) {
    if (this.desktop.matches) this.showOne(button);
    else this.toggle(button, !this.isOpen(button));
  }
}

if (!customElements.get('ti-tabs')) customElements.define('ti-tabs', TiTabs);

/* Delivery and installation (snippets/ti-pdp-block.liquid): one of the two, with or without the pickup of the old appliance.
   The hidden add-on input carries the matching variant of the service product. */
document.addEventListener('change', ({ target }) => {
  const box = target.closest('[data-ti-delivery]');
  if (!box || target.hasAttribute('data-ti-addon')) return;
  const choices = [...box.querySelectorAll('[data-ti-choice]')];
  if (target.checked && choices.includes(target)) {
    choices.forEach((choice) => (choice.checked = choice === target));
  }
  const chosen = choices.find((choice) => choice.checked);
  const pickup = box.querySelector('[data-ti-pickup]');
  if (pickup) {
    pickup.disabled = !chosen;
    if (!chosen) pickup.checked = false;
  }
  const line = box.querySelector('[data-ti-addon]');
  line.checked = Boolean(chosen);
  line.dataset.variantId = chosen ? (pickup?.checked ? chosen.dataset.withPickup : chosen.dataset.tiChoice) : '';
});

/* Technical sheet: "Scopri di più" shows the other rows of the table */
document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-ti-spec-toggle]');
  if (!button) return;
  const open = button.getAttribute('aria-expanded') !== 'true';
  button.setAttribute('aria-expanded', String(open));
  button.closest('[data-ti-spec]').querySelectorAll('.ti-specs__extra').forEach((row) => (row.hidden = !open));
  button.querySelector('.ti-specs__toggle-open').hidden = open;
  button.querySelector('.ti-specs__toggle-close').hidden = !open;
});
