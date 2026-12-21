// F · Checkout up to the last step that creates no data: the checkout opens with the same lines, quantities and
// prices as the cart. No address, no email, no discount code, no payment (see docs/13).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, newSession, go, cart, clearCart, pickProducts } from './helpers.mjs';

let browser, s;
before(async () => {
  browser = await launch();
  s = await newSession(browser);
});
after(async () => {
  await clearCart(s.page);
  await browser.close();
});

test('F1 · cart → checkout keeps lines, quantities, totals and the service link', async () => {
  await clearCart(s.page);
  const [p] = await pickProducts(s.page, 'b2c-forni', 1);
  await go(s.page, `/products/${p.handle}`);
  await s.page.click('.mc-services__item >> nth=0');
  await s.page.locator('form[is="product-form"] .product-form__submit[name="add"]').first().click();
  let c;
  for (let i = 0; i < 5; i++) {
    await s.page.waitForTimeout(3000);
    c = await cart(s.page);
    if (c.items.length === 2) break;
  }
  const addonError = await s.page.locator('.mc-addons-error').first().textContent().catch(() => null);
  assert.equal(c.items.length, 2, `appliance + service in the cart${addonError ? ` (theme message: "${addonError.trim()}")` : ''}`);
  await go(s.page, '/cart', 2000);
  await Promise.all([s.page.waitForURL(/checkout|checkouts/, { timeout: 30000 }), s.page.locator('button[name="checkout"], [name="checkout"]').first().click()]);
  await s.page.waitForTimeout(5000);
  const text = await s.page.locator('body').innerText();
  assert.match(s.page.url(), /checkouts?\//);
  assert.ok(text.includes(p.title.slice(0, 20)), 'appliance listed in checkout');
  assert.match(text, /Consegna al piano/, 'service listed in checkout');
  assert.match(text, /Abbinato a/, 'visible link property');
  assert.ok(!text.includes('_mc_parent') && !text.includes('_mc_key'), 'hidden properties stay hidden');
  const total = (c.total_price / 100).toFixed(2).replace('.', ',');
  assert.ok(text.includes(total), `subtotal ${total} € in checkout`);
});
