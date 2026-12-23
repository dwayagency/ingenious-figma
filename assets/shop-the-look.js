// Shop the look section (B10)
// - fx-look-modal: the products of one look: rows to pick, a running total, hotspots paired with rows, Add all to cart.
// - fx-shop-the-look: the carousel of looks; builds a look's modal from its <template> on the first Explore.
if (!customElements.get('fx-look-modal')) {
  customElements.define(
    'fx-look-modal',
    class FxLookModal extends BasicModal {
      constructor() {
        super();
        // The hotspot or row behind each reason a hotspot is active, strongest first
        this.activeBy = { hover: null, focus: null, touch: null, selected: null };
      }

      // In the theme editor the modal stays in its section: Shopify sends `shopify:block:select` only to blocks inside
      // the section (B10 E-6). The scroll lock is off there too, so removing an open look cannot leave the page locked.
      get requiresBodyAppended() {
        return !Shopify.designMode;
      }

      get isLockingNeeded() {
        return !Shopify.designMode;
      }

      get dialog() {
        return this.querySelector('.look-modal__dialog');
      }

      // The close button comes first in the dialog, so Tab goes on to the hotspots, then to the rows
      get focusElement() {
        return this.querySelector('.look-modal__close');
      }

      get items() {
        return Array.from(this.querySelectorAll('.look-item'));
      }

      get selectedItems() {
        return this.items.filter((item) => item.querySelector('.look-item__checkbox').checked);
      }

      get submitButton() {
        return this.querySelector('[data-look-submit]');
      }

      connectedCallback() {
        super.connectedCallback();

        const { signal } = this.abortController;
        this.addEventListener('change', this.handleChange.bind(this), { signal });
        this.addEventListener('click', this.handleHotspotClick.bind(this), { signal });
        this.addEventListener('pointerover', this.handlePointer.bind(this), { signal });
        this.addEventListener('pointerleave', () => this.setActive('hover', null), { signal });
        this.addEventListener('focusin', this.handleFocus.bind(this), { signal });
        this.addEventListener('focusout', () => this.setActive('focus', null), { signal });
        this.submitButton.addEventListener('click', this.handleSubmit.bind(this), { signal });
        // Back from the cart page: the browser may restore this page with the button still loading
        window.addEventListener('pageshow', (event) => event.persisted && this.toggleLoading(false), { signal });
      }

      disconnectedCallback() {
        super.disconnectedCallback();
        clearTimeout(this.touchTimer);
        clearTimeout(this.announceTimer);
      }

      // The modal covers the page: no backdrop to wait for. Focus goes in at once, not after the fade: on a sheet it would
      // scroll back to the top what the shopper has already scrolled.
      // Opened again before a close finished: that close is dropped, so its focus return to the opener and its release of
      // the scroll lock never undo this opening; both run when this opening closes. The fade turns back from where it is.
      handleShowTransition(animate = true) {
        this.reopened = Boolean(this.cancelHide);
        if (this.reopened) {
          this.cancelHide();
          // The base class forgot where the modal came from when it saw it already in <body>
          this.parentElementBeforeAppend = this.parentBeforeHide;
        }
        if (animate) this.dialog.getBoundingClientRect();
        this.setAttribute('active', '');
        return Promise.resolve();
      }

      // Waits for the dialog's fade (`--look-duration` in the CSS); the timer covers a fade that never runs (a background tab).
      handleHideTransition() {
        this.removeAttribute('active');
        if (FoxTheme.config.motionReduced) return Promise.resolve();

        this.parentBeforeHide = this.parentElementBeforeAppend;
        return new Promise((resolve) => {
          const onEnd = (event) => event.target === this.dialog && event.propertyName === 'opacity' && finish(true);
          const finish = (done) => {
            clearTimeout(timer);
            this.dialog.removeEventListener('transitionend', onEnd);
            this.cancelHide = null;
            if (done) resolve();
          };
          const timer = setTimeout(() => finish(true), 750);
          this.dialog.addEventListener('transitionend', onEnd);
          this.cancelHide = () => finish(false);
        });
      }

      // A focus the script moves after a click (to the close button on open, back to Explore on close) would show the ring:
      // Chrome and Safari show it when nothing had the focus before, or when the last focus showed one. `is-pointer-focus`
      // hides it there until a key is pressed or the focus leaves; opened or closed with the keyboard, the ring shows.
      focusQuietly(element) {
        if (!element || !FxLookModal.pointerInput) return;

        const controller = new AbortController();
        const clear = () => {
          element.classList.remove('is-pointer-focus');
          controller.abort();
        };
        element.classList.add('is-pointer-focus');
        element.addEventListener('blur', clear, { signal: controller.signal });
        document.addEventListener('keydown', clear, { signal: controller.signal });
      }

      handleAfterHide() {
        this.focusQuietly(this.activeElement);
        super.handleAfterHide();
      }

      handleAfterShow() {
        this.focusQuietly(this.focusElement);
        if (!this.reopened) return super.handleAfterShow();

        // The scroll lock was never released: count this modal once
        this.reopened = false;
        FoxTheme.a11y.trapFocus(this, this.focusElement);
        document.body.classList.remove(this.classes.showing);
      }

      prepareToHide() {
        this.showError();
        ['hover', 'focus', 'touch', 'selected'].forEach((reason) => this.setActive(reason, null));
      }

      // The hotspot or the row an element belongs to
      getPart(element) {
        return element instanceof Element ? element.closest('.look-hotspot, .look-item') : null;
      }

      handlePointer(event) {
        if (event.pointerType === 'mouse') this.setActive('hover', this.getPart(event.target));
      }

      handleFocus(event) {
        this.setActive('focus', event.target.matches(':focus-visible') ? this.getPart(event.target) : null);
      }

      // One hotspot at a time. From a hotspot its row is active too and the other rows dim; from a row only the hotspot is.
      setActive(reason, part) {
        this.activeBy[reason] = part;
        const { hover, focus, touch, selected } = this.activeBy;
        const active = hover ?? focus ?? touch ?? selected;
        const index = active?.dataset.index;
        const isHotspot = Boolean(active?.matches('.look-hotspot'));

        this.querySelectorAll('.look-hotspot').forEach((hotspot) => {
          hotspot.classList.toggle('is-active', hotspot.dataset.index === index);
        });
        this.items.forEach((item) => item.classList.toggle('is-active', isHotspot && item.dataset.index === index));
        this.querySelector('.look-modal__list').classList.toggle('has-active', isHotspot);
      }

      handleHotspotClick(event) {
        const hotspot = event.target.closest('.look-hotspot');
        if (!hotspot) return;

        const { index } = hotspot.dataset;
        this.scrollToItem(index);

        if (event.pointerType !== 'touch') return;
        this.setActive('touch', hotspot);
        clearTimeout(this.touchTimer);
        this.touchTimer = setTimeout(() => this.setActive('touch', null), 1000);
      }

      scrollToItem(index, animate = true) {
        this.querySelector(`.look-item[data-index="${index}"]`)?.scrollIntoView({
          block: 'center',
          behavior: animate && !FoxTheme.config.motionReduced ? 'smooth' : 'auto'
        });
      }

      // Theme editor: the row's block is selected, shown as from its hotspot
      selectItem(item, animate) {
        this.setActive('selected', this.querySelector(`.look-hotspot[data-index="${item.dataset.index}"]`));
        this.scrollToItem(item.dataset.index, animate);
      }

      handleChange(event) {
        if (event.target.matches('select')) this.updateVariant(event.target);
        this.showError();
        this.updateTotal();
      }

      updateVariant(select) {
        const item = select.closest('.look-item');
        const { price, compareAtPrice, unitPrice, unitPriceMeasurement, image } = select.selectedOptions[0].dataset;

        item.dataset.lookPrice = price;
        item.querySelector('.look-item__checkbox').value = select.value;
        item.querySelector('.look-item__title').search = `?variant=${select.value}`;

        FoxTheme.updatePriceFromVariant(item, {
          available: true,
          price: Number(price),
          compare_at_price: Number(compareAtPrice) || null,
          unit_price: Number(unitPrice),
          unit_price_measurement: unitPriceMeasurement ? JSON.parse(unitPriceMeasurement) : null
        });

        const imageElement = item.querySelector('.look-item__image img');
        if (image && imageElement) {
          imageElement.removeAttribute('srcset');
          imageElement.src = image;
        }
      }

      updateTotal() {
        const { selectedItems } = this;
        const sumPrices = (items) => items.reduce((sum, item) => sum + Number(item.dataset.lookPrice), 0);
        const total = sumPrices(selectedItems);
        const countElement = this.querySelector('[data-look-count]');
        const totalElement = this.querySelector('[data-look-total]');

        countElement.textContent = this.dataset.selectedCount.replace('__COUNT__', selectedItems.length);
        const totalHtml = FoxTheme.Currency.formatMoney(total, FoxTheme.settings.moneyFormat);
        // As `money_without_trailing_zeros` on the card
        const trimZeros = 'trimZeros' in totalElement.dataset && total % 100 === 0;
        totalElement.innerHTML = trimZeros ? totalHtml.replace(/[.,]00(?!\d)/, '') : totalHtml;
        // Every product in stock, at its chosen variant's price (D-4)
        const fullTotalElement = this.querySelector('[data-look-full-total]');
        if (fullTotalElement) {
          const availableItems = this.items.filter((item) => !item.querySelector('.look-item__checkbox').disabled);
          fullTotalElement.innerHTML = FoxTheme.Currency.formatMoney(
            sumPrices(availableItems),
            FoxTheme.settings.moneyFormat
          );
        }
        this.updateSubmitButton();

        const totalLabel = this.querySelector('.look-modal__total-label').textContent;
        this.announce(`${countElement.textContent}. ${totalLabel}: ${totalElement.textContent}`);
      }

      // Cleared first, so the same message is read again (as `FoxTheme.a11y.announce`, whose region is behind the dialog)
      announce(message) {
        const region = this.querySelector('[data-look-live]');
        region.textContent = '';
        clearTimeout(this.announceTimer);
        this.announceTimer = setTimeout(() => (region.textContent = message), 100);
      }

      // An answer that comes after the modal was closed is not kept for the next time
      showError(text = '') {
        const message = this.open ? text : '';
        const errorElement = this.querySelector('[data-look-error]');
        errorElement.hidden = !message;
        errorElement.textContent = message;
        if (message) this.announce(message);
      }

      toggleLoading(loading) {
        this.loading = loading;
        this.submitButton.classList.toggle('btn--loading', loading);
        this.updateSubmitButton();
      }

      // `aria-disabled`, never `disabled`: that would drop the keyboard focus while loading, and the focus trap, which
      // looks for the last focusable element only when the modal opens, would let the focus out or skip the button
      updateSubmitButton() {
        // A placeholder row has no variant to add
        const canAdd = this.selectedItems.some((item) => item.querySelector('.look-item__checkbox').value);

        if (this.loading || !canAdd) this.submitButton.setAttribute('aria-disabled', 'true');
        else this.submitButton.removeAttribute('aria-disabled');
      }

      async handleSubmit() {
        if (this.submitButton.getAttribute('aria-disabled') === 'true') return;

        const items = this.selectedItems.map((item) => ({
          id: Number(item.querySelector('.look-item__checkbox').value),
          quantity: 1
        }));

        this.showError();
        this.toggleLoading(true);

        let added = false;
        let redirecting = false;
        const goToCart = () => {
          redirecting = true;
          window.location.href = FoxTheme.routes.cart_url;
        };
        const sections = [];
        document.documentElement.dispatchEvent(
          new CustomEvent('cart:grouped-sections', { bubbles: true, detail: { sections } })
        );
        const linesUpdate = FoxTheme.storefrontEvents?.start(this, 'CartLinesUpdateEvent', {
          action: 'add',
          context: 'product',
          lines: items.map(({ id, quantity }) => ({ merchandiseId: id, quantity }))
        });

        try {
          const response = await fetch(FoxTheme.routes.cart_add_url, {
            ...FoxTheme.utils.fetchConfig('javascript'),
            body: JSON.stringify({ items, sections, sections_url: window.location.pathname })
          });
          const state = await response.json();

          if (state.status) {
            FoxTheme.storefrontEvents?.resolveCart(linesUpdate, null, FoxTheme.storefrontEvents.getAjaxError(state));
            this.showError(state.description || state.message || this.dataset.error);
            return;
          }
          added = true;

          const cartResponse = await fetch(FoxTheme.routes.cart_url, FoxTheme.utils.fetchConfig());
          const cart = await cartResponse.json();
          cart.sections = state.sections;
          FoxTheme.storefrontEvents?.resolveCart(linesUpdate, cart);

          if (document.body.classList.contains('cart-template') || FoxTheme.settings.cartType !== 'drawer') {
            goToCart();
            return;
          }

          FoxTheme.pubsub.publish(FoxTheme.pubsub.PUB_SUB_EVENTS.cartUpdate, { cart });
          document.dispatchEvent(new CustomEvent('product-ajax:added', { detail: { product: state } }));

          const opener = this.activeElement;
          await this.hide();
          document.querySelector('cart-drawer')?.show(opener);
        } catch (error) {
          FoxTheme.storefrontEvents?.failCart(this, linesUpdate, error);
          console.error(error);
          // The products are in the cart: an error here would make the shopper add them twice
          if (added) goToCart();
          else this.showError(this.dataset.error);
        } finally {
          if (!redirecting) this.toggleLoading(false);
        }
      }
    }
  );
}

if (!customElements.get('fx-shop-the-look')) {
  customElements.define(
    'fx-shop-the-look',
    class FxShopTheLook extends HTMLElement {
      connectedCallback() {
        this.abortController = new AbortController();
        this.modals = new Map();

        const { signal } = this.abortController;
        if (!FoxTheme.config.mqlMobile) this.initSlider();
        document.addEventListener('matchMobile', this.destroySlider.bind(this), { signal });
        document.addEventListener('unmatchMobile', this.initSlider.bind(this), { signal });
        this.addEventListener('click', this.handleClick.bind(this), { signal });
        this.addEventListener('focusin', this.handleFocus.bind(this), { signal });
        // The last input, mouse or touch against keys, for the modals' focus ring (`FxLookModal.focusQuietly`). A real
        // click with no pointer (`detail` 0: a screen reader, voice control, Enter / Space) counts as keys, so it shows.
        const Modal = customElements.get('fx-look-modal');
        const toKeys = () => (Modal.pointerInput = false);
        document.addEventListener('pointerdown', () => (Modal.pointerInput = true), { capture: true, signal });
        document.addEventListener('keydown', toKeys, { capture: true, signal });
        document.addEventListener('click', (event) => event.isTrusted && event.detail === 0 && toKeys(), {
          capture: true,
          signal
        });
        if (Shopify.designMode) this.initEditor();
        else this.observePreload();
      }

      disconnectedCallback() {
        this.abortController?.abort();
        this.preloadObserver?.disconnect();
        clearTimeout(this.deselectTimer);
        this.destroySlider();
        this.modals.forEach((modal) => modal.remove());
      }

      // From 768; below, the row scrolls natively (`swipe-mobile`)
      initSlider() {
        if (this.carousel) return;

        // The slides' widths and gaps are in CSS, so the carousel does not move when Swiper starts
        this.carousel = new FoxTheme.Carousel(
          this.querySelector('.shop-the-look__slider'),
          {
            slidesPerView: 'auto',
            loop: false,
            // A click whose pointer slips a few pixels still opens the look
            threshold: 10,
            // Without it Swiper's a11y slides to any focused card that is not the active one (focus back from the modal)
            watchSlidesProgress: true,
            navigation: {
              prevEl: this.querySelector('.swiper-button-prev'),
              nextEl: this.querySelector('.swiper-button-next')
            },
            pagination: { el: this.querySelector('.swiper-pagination'), type: 'progressbar' },
            // A sideways wheel or trackpad swipe moves the row (as Featured collection); an up / down wheel scrolls the page
            mousewheel: { enabled: true, forceToAxis: true }
          },
          [FoxTheme.Swiper.Mousewheel]
        );
        this.carousel.init();
      }

      destroySlider() {
        this.carousel?.slider?.destroy();
        this.carousel = null;
      }

      // Swiper's a11y leaves a card that is partly in view where it is, even when its focused button is cut off.
      // Below 768 the row's mandatory snap undoes the browser's own scroll to the focused button.
      handleFocus(event) {
        const card = event.target.closest('.look-card');
        const slider = this.carousel?.slider;
        if (!card || !event.target.matches(':focus-visible')) return;

        const { left, right } = event.target.getBoundingClientRect();
        if (!slider) {
          if (left < 0 || right > document.documentElement.clientWidth) {
            card.scrollIntoView({ inline: 'start', block: 'nearest' });
          }
          return;
        }

        const bounds = slider.el.getBoundingClientRect();
        const { isRTL } = FoxTheme.config;
        const start = isRTL ? 0 : bounds.left;
        const end = isRTL ? bounds.right : document.documentElement.clientWidth;

        if (left < start - 1 || right > end + 1) slider.slideTo(slider.slides.indexOf(card));
      }

      handleClick(event) {
        const card = event.target.closest('.look-card');
        const button = card?.querySelector('[data-look-open]');
        if (!button) return;

        if (event.target.closest('[data-look-media]')) {
          button.click();
        } else if (button.contains(event.target) && !this.modals.has(card)) {
          // From the second time on, the modal itself listens to its `aria-controls` button
          this.buildModal(card).show(button);
        }
      }

      // The modal photos sit in <template>s, so they would only start loading on the first Explore and the opening zoom
      // would run on an empty frame. When the section comes near the screen, each photo is fetched once with the modal's
      // own srcset, sizes and <picture> sources: the browser picks the same file then, and the modal finds it cached.
      observePreload() {
        this.preloadObserver = new IntersectionObserver(
          (entries) => {
            if (!entries.some((entry) => entry.isIntersecting)) return;
            this.preloadObserver.disconnect();
            this.preloadModalImages();
          },
          { rootMargin: '200px 0px' }
        );
        this.preloadObserver.observe(this);
      }

      preloadModalImages() {
        this.preloadedImages = [];
        this.querySelectorAll('[data-look-template]').forEach((template) => {
          const image = template.content.querySelector('img.look-modal__image');
          if (!image) return;

          const preload = document.createElement('img');
          const sources = template.content.querySelectorAll('.look-modal__media picture > source');
          if (sources.length) {
            const picture = document.createElement('picture');
            sources.forEach((source) => picture.append(source.cloneNode()));
            picture.append(preload);
          }
          ['sizes', 'srcset', 'src'].forEach((name) => {
            const value = image.getAttribute(name);
            if (value) preload.setAttribute(name, value);
          });
          this.preloadedImages.push(preload);
        });
      }

      buildModal(card) {
        const template = card.querySelector('[data-look-template]');
        if (!template) return null;

        const modal = document.importNode(template.content, true).querySelector('fx-look-modal');
        this.append(modal);
        this.modals.set(card, modal);
        return modal;
      }

      // Theme editor: blocks in a <template> get no events, so every modal is built, closed, on load (B10 E-6)
      initEditor() {
        const { signal } = this.abortController;
        const section = this.closest('.shopify-section');

        this.querySelectorAll('.look-card').forEach((card) => this.buildModal(card));
        section.addEventListener('shopify:block:select', this.handleBlockSelect.bind(this), { signal });
        // Selecting a block fires `deselect` for the last one first: wait, so a row of the same look keeps the modal open
        section.addEventListener(
          'shopify:block:deselect',
          () => {
            clearTimeout(this.deselectTimer);
            this.deselectTimer = setTimeout(() => this.hideModals(), 50);
          },
          { signal }
        );
      }

      hideModals(except = null) {
        this.modals.forEach((modal) => modal !== except && modal.hide());
      }

      handleBlockSelect(event) {
        clearTimeout(this.deselectTimer);
        const item = event.target.closest('.look-item');
        const modal = item?.closest('fx-look-modal') || null;
        this.hideModals(modal);

        const card = event.target.closest('.look-card');
        const slider = this.carousel?.slider;
        if (card && slider) slider.slideTo(slider.slides.indexOf(card));
        else card?.scrollIntoView({ block: 'nearest', inline: 'start' });
        if (!modal) return;

        const animate = !event.detail.load;
        modal.show(null, animate);
        modal.selectItem(item, animate);
      }
    }
  );
}
