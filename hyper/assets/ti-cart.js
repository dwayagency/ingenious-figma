/* Trovaincasso: adds a service or Garanzia+ to an appliance already in the cart (snippets/ti-cart-addons.liquid), as its child
   line (`parent_line_key`). Then it asks for the cart with its sections and publishes the event Hyper's cart listens to. */
document.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-ti-cart-add]');
  const cartItems = button?.closest('cart-items');
  if (!cartItems || cartItems.busy) return;

  const post = async (url, body) => {
    const response = await fetch(url, { ...FoxTheme.utils.fetchConfig(), body: JSON.stringify(body) });
    return response.json();
  };
  const { tiCartAdd: id, parentKey, quantity } = button.dataset;
  const error = button.closest('.ti-cart-addons').querySelector('.ti-cart-addons__error');
  const sections = [];
  document.documentElement.dispatchEvent(
    new CustomEvent('cart:grouped-sections', { bubbles: true, detail: { sections } })
  );

  error.hidden = true;
  cartItems.setBusy(true);
  button.setAttribute('aria-disabled', 'true');

  try {
    const added = await post(FoxTheme.routes.cart_add_url, {
      items: [
        {
          id: Number(id),
          quantity: Number(quantity),
          parent_line_key: parentKey,
          properties: { _for: button.dataset.for, _qty_mode: 'per_item', _icon: button.dataset.icon || 'none' }
        }
      ]
    });
    if (added.status) throw new Error(added.description || added.message);

    const cart = await post(FoxTheme.routes.cart_update_url, { updates: {}, sections });
    FoxTheme.pubsub.publish(FoxTheme.pubsub.PUB_SUB_EVENTS.cartUpdate, { cart });
  } catch (failure) {
    error.textContent = failure.message || FoxTheme.cartStrings.error;
    error.hidden = false;
    button.removeAttribute('aria-disabled');
  } finally {
    cartItems.setBusy(false);
  }
});
