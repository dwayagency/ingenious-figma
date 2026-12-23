// Product samples drawer of the product page (B17, HYPER-201): the buyer ticks up to `data-max` free product
// samples and adds them to the cart in one request. Samples already in the cart count against the limit,
// so the cart is read each time the drawer opens. The element sits inside the drawer, which is moved to
// `body` when it opens: the element reconnects, so everything is (re)bound in `connectedCallback`.
if (!customElements.get('fx-product-samples')) {
  customElements.define(
    'fx-product-samples',
    class ProductSamples extends HTMLElement {
      connectedCallback() {
        this.abortController = new AbortController();
        const { signal } = this.abortController;

        this.drawer = this.closest('drawer-component');
        this.inputs = [...this.querySelectorAll('[data-sample]')];
        this.progress = this.querySelector('[data-progress]');
        this.submit = this.querySelector('[data-submit]');
        this.submitText = this.submit.querySelector('.btn__text');
        this.errorElement = this.querySelector('[data-error]');
        this.sampleProductIds = (this.dataset.sampleProductIds || '').split(',').filter(Boolean);
        this.max = Number(this.dataset.max) || 0;
        this.inCart = this.inCart || 0;
        this.isAdding = false;

        this.inputs.forEach((input) =>
          input.addEventListener(
            'change',
            () => {
              this.showError();
              this.update();
            },
            { signal }
          )
        );
        this.submit.addEventListener('click', this.onSubmit.bind(this), { signal });
        // `toggle` fires on the drawer each time its `open` attribute changes.
        this.drawer?.addEventListener('toggle', () => this.drawer.open && this.onOpen(), { signal });

        this.update();
      }

      disconnectedCallback() {
        this.abortController?.abort();
      }

      get selected() {
        return this.inputs.filter((input) => input.checked);
      }

      get inStock() {
        return this.inputs.filter((input) => !input.hasAttribute('data-sold-out')).length;
      }

      // How many more samples the buyer can add: the order limit less those already in the cart, and never
      // more than the samples in stock.
      get limit() {
        return Math.max(0, Math.min(this.max - this.inCart, this.inStock));
      }

      text(key, values = {}) {
        return Object.entries(values).reduce(
          (text, [name, value]) => text.replaceAll(`__${name}__`, value),
          this.dataset[key] || ''
        );
      }

      async onOpen() {
        this.showError();
        try {
          const cart = await (await fetch(`${FoxTheme.routes.cart_url}.js`, { ...FoxTheme.utils.fetchConfig() })).json();
          this.inCart = (cart.items || [])
            .filter((item) => this.sampleProductIds.includes(String(item.product_id)))
            .reduce((total, item) => total + item.quantity, 0);
        } catch (error) {
          // The cart could not be read: keep the last count we knew (0 on the first open). The limit is on the
          // interface only (brief §6), so a failed read must not stop a free sample from being added.
          console.error(error);
        }
        // A tick made before the cart answered may now be over the lowered limit: drop the extra ones.
        this.selected.slice(this.limit).forEach((input) => (input.checked = false));
        this.update();
      }

      update() {
        const count = this.selected.length;
        const limit = this.limit;
        const full = count >= limit;

        this.inputs.forEach((input) => {
          if (input.hasAttribute('data-sold-out')) return;
          input.disabled = !input.checked && full;
        });

        // "n of max selected" only while there is something to pick; with no room left it would read "0 of 0".
        const parts = [];
        if (limit > 0) parts.push(this.text('textProgress', { count, max: limit }));
        if (this.inCart > 0) parts.push(this.text('textInCart', { count: this.inCart }));
        // The limit sentence only when `max_samples` is what stops the buyer, not when the product simply
        // lists few samples (a 1-sample product must not promise "up to 5").
        if (full && this.max - this.inCart <= this.inStock) {
          parts.push(this.text(this.max === 1 ? 'textLimitOne' : 'textLimitOther', { max: this.max }));
        }
        if (this.progress) this.progress.textContent = parts.join(' · ');

        if (count === 0) {
          this.submitText.textContent = this.dataset.textAddNone;
        } else {
          this.submitText.textContent = this.text(count === 1 ? 'textAddOne' : 'textAddOther', { count });
        }
        this.submit.disabled = count === 0;
      }

      showError(message = '') {
        if (!this.errorElement) return;
        this.errorElement.hidden = !message;
        this.errorElement.textContent = message;
      }

      setLoading(status) {
        this.isAdding = status;
        this.submit.classList.toggle('btn--loading', status);
        this.submit.toggleAttribute('aria-disabled', status);
      }

      onSubmit(event) {
        event.preventDefault();
        if (this.isAdding || this.selected.length === 0) return;

        const items = this.selected.map((input) => ({ id: Number(input.value), quantity: 1 }));
        if (document.body.classList.contains('cart-template') || FoxTheme.settings.cartType != 'drawer') {
          FoxTheme.utils.postLink(FoxTheme.routes.cart_add_url, { parameters: { items } });
          return;
        }

        const cartDrawer = document.querySelector('cart-drawer');
        // The row that opened the drawer gets the focus back when the cart drawer closes.
        const opener = document.querySelector(
          `[aria-controls="${this.drawer?.id}"]:not(.fixed-overlay):not(.drawer__close-btn)`
        );

        this.showError();
        this.setLoading(true);

        const sections = [];
        document.documentElement.dispatchEvent(
          new CustomEvent('cart:grouped-sections', { bubbles: true, detail: { sections } })
        );

        const linesUpdate = FoxTheme.storefrontEvents?.start(this, 'CartLinesUpdateEvent', {
          action: 'add',
          context: 'product',
          lines: items.map(({ id, quantity }) => ({ merchandiseId: id, quantity }))
        });

        fetch(FoxTheme.routes.cart_add_url, {
          ...FoxTheme.utils.fetchConfig('javascript'),
          ...{ body: JSON.stringify({ items, sections }) }
        })
          .then((response) => response.json())
          .then(async (parsedState) => {
            if (parsedState.status) {
              FoxTheme.storefrontEvents?.resolveCart(
                linesUpdate,
                null,
                FoxTheme.storefrontEvents.getAjaxError(parsedState)
              );
              this.showError(parsedState.description || parsedState.message);
              return;
            }

            const cartJson = await (
              await fetch(`${FoxTheme.routes.cart_url}.js`, { ...FoxTheme.utils.fetchConfig() })
            ).json();
            cartJson['sections'] = parsedState['sections'];

            FoxTheme.storefrontEvents?.resolveCart(linesUpdate, cartJson);
            FoxTheme.pubsub.publish(FoxTheme.pubsub.PUB_SUB_EVENTS.cartUpdate, { cart: cartJson });
            document.dispatchEvent(new CustomEvent('product-ajax:added', { detail: { product: parsedState } }));

            this.inputs.forEach((input) => (input.checked = false));
            this.inCart += items.length;
            this.update();
            await this.drawer?.hide();
            cartDrawer?.show(opener);
          })
          .catch((error) => {
            FoxTheme.storefrontEvents?.failCart(this, linesUpdate, error);
            this.showError(error.message);
            console.error(error);
          })
          .finally(() => this.setLoading(false));
      }
    }
  );
}
