// D · Cart with services and Garanzia+ (docs/10-SERVICES-AND-WARRANTY.md, scenarios 1–20).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, newSession, go, cart, clearCart, pickProducts, getJson, u } from './helpers.mjs';

let browser, s, products;
before(async () => {
  browser = await launch();
  s = await newSession(browser);
  products = await pickProducts(s.page, 'b2c-forni', 2);
  assert.ok(products.length === 2, 'two appliances available in b2c-forni');
});
after(async () => {
  await clearCart(s.page);
  await browser.close();
});

const parentOf = (items, line) => items.find((i) => !i.properties?._mc_parent && (i.properties?._mc_key === line.properties._mc_parent || String(i.variant_id) === line.properties._mc_parent));

/** Opens a product, ticks the given services (indexes) and/or Garanzia+, adds to cart. */
async function addWith(page, handle, { services = [], warranty = false, qty = 1 } = {}) {
  await go(page, `/products/${handle}`);
  for (const i of services) await page.locator('.mc-services__item').nth(i).click();
  if (warranty) await page.click('.mc-warranty__option--plus');
  if (qty > 1) await page.fill('form[is="product-form"] input[name="quantity"]', String(qty)).catch(() => {});
  await page.locator('form[is="product-form"] .product-form__submit[name="add"]').first().click();
  await page.waitForTimeout(4000);
}

test('1 · product without services: one line, no _mc_key', async () => {
  await clearCart(s.page);
  await addWith(s.page, products[0].handle);
  const c = await cart(s.page);
  assert.equal(c.items.length, 1);
  assert.equal(c.items[0].properties?._mc_key, undefined);
});

test('2–3 · product with one service and with Garanzia+: linked by a unique key', async () => {
  await clearCart(s.page);
  await addWith(s.page, products[0].handle, { services: [0], warranty: true });
  const c = await cart(s.page);
  const parent = c.items.find((i) => i.properties?._mc_key);
  const children = c.items.filter((i) => i.properties?._mc_parent);
  assert.ok(parent, 'parent line has _mc_key');
  assert.equal(children.length, 2, 'service + Garanzia+');
  for (const ch of children) {
    assert.equal(ch.properties._mc_parent, parent.properties._mc_key);
    assert.equal(String(ch.properties._mc_parent_variant), String(parent.variant_id));
    assert.ok(ch.properties['Abbinato a']);
  }
});

test('4 · two different products with the same service: two separate service lines', async () => {
  await clearCart(s.page);
  await addWith(s.page, products[0].handle, { services: [0] });
  await addWith(s.page, products[1].handle, { services: [0] });
  const c = await cart(s.page);
  const children = c.items.filter((i) => i.properties?._mc_parent);
  assert.equal(children.length, 2);
  assert.notEqual(children[0].properties._mc_parent, children[1].properties._mc_parent);
  for (const ch of children) assert.ok(parentOf(c.items, ch), 'each service has its parent');
});

test('5 · same product twice with different services: two appliance lines, each with its own services', async () => {
  await clearCart(s.page);
  await addWith(s.page, products[0].handle, { services: [0] });
  await addWith(s.page, products[0].handle, { services: [1], warranty: true });
  const c = await cart(s.page);
  const parents = c.items.filter((i) => i.properties?._mc_key);
  assert.equal(parents.length, 2, 'two separate appliance lines');
  const counts = parents.map((p) => c.items.filter((i) => i.properties?._mc_parent === p.properties._mc_key).length).sort();
  assert.deepEqual(counts, [1, 2]);
});

test('8 · removing the appliance removes its services (orphan clean-up on the cart page)', async () => {
  // continues from test 5: remove the first parent line through the Ajax API, then open /cart
  const before = await cart(s.page);
  const parent = before.items.find((i) => i.properties?._mc_key);
  await s.page.evaluate((key) => fetch('/cart/change.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: key, quantity: 0 }) }), parent.key);
  await go(s.page, '/cart', 3500);
  const c = await cart(s.page);
  assert.equal(c.items.filter((i) => i.properties?._mc_parent === parent.properties._mc_key).length, 0, 'its add-ons are gone');
  assert.ok(c.items.every((i) => !i.properties?._mc_parent || parentOf(c.items, i)), 'no orphan left');
});

test('9 · removing a single service keeps the appliance and the other add-ons', async () => {
  const before = await cart(s.page);
  const child = before.items.find((i) => i.properties?._mc_parent);
  await s.page.evaluate((key) => fetch('/cart/change.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: key, quantity: 0 }) }), child.key);
  const c = await cart(s.page);
  assert.ok(c.items.some((i) => i.key === before.items.find((x) => x.properties?._mc_key === child.properties._mc_parent).key), 'appliance still there');
  assert.equal(c.items.length, before.items.length - 1);
});

test('6–7 · changing the appliance quantity does not change service quantities (rule pending, see docs/10)', async () => {
  await clearCart(s.page);
  await addWith(s.page, products[0].handle, { services: [0] });
  const c1 = await cart(s.page);
  const parent = c1.items.find((i) => i.properties?._mc_key);
  await s.page.evaluate((key) => fetch('/cart/change.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: key, quantity: 2 }) }), parent.key);
  const c2 = await cart(s.page);
  assert.equal(c2.items.find((i) => i.key === parent.key).quantity, 2);
  assert.equal(c2.items.find((i) => i.properties?._mc_parent).quantity, 1);
});

test('12 · error while adding the add-ons: the appliance stays, a visible message appears', async () => {
  await clearCart(s.page);
  await go(s.page, `/products/${products[1].handle}`);
  await s.page.click('.mc-services__item >> nth=0');
  // Fail only the second /cart/add.js call (the add-ons one)
  let calls = 0;
  // The theme posts to routes.cart_add_url (/cart/add), mistercucina.js to the same route: match both spellings
  const ADD = /\/cart\/add(\.js)?(\?|$)/;
  await s.page.route(ADD, (route) => (++calls === 2 ? route.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ status: 422, message: 'Error', description: 'Simulated' }) }) : route.continue()));
  await s.page.locator('form[is="product-form"] .product-form__submit[name="add"]').first().click();
  await s.page.waitForTimeout(4000);
  await s.page.unroute(ADD);
  const c = await cart(s.page);
  assert.equal(c.items.length, 1, 'only the appliance');
  const msg = await s.page.locator('.mc-addons-error').first().textContent();
  assert.match(msg || '', /servizi/i);
});

test('18 · a service product page does not sell the service alone', async () => {
  await go(s.page, '/products/servizio-consegna-al-piano');
  assert.equal(await s.page.locator('form[is="product-form"] .product-form__submit[name="add"]:visible').count(), 0);
  // the hidden quick-view overlay renders the same product: count the visible note only
  assert.equal(await s.page.locator('.mc-addon-note:visible').count(), 1);
});

test('19 · an orphan service (parent missing) is removed when the cart page opens', async () => {
  await clearCart(s.page);
  const svc = (await getJson(s.page, '/products/servizio-installazione.js')).variants[0].id;
  await s.page.evaluate((id) => fetch('/cart/add.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: [{ id, quantity: 1, properties: { 'Abbinato a': 'Test', _mc_parent: 'mc-missing' } }] }) }), svc);
  assert.equal((await cart(s.page)).items.length, 1);
  await go(s.page, '/cart', 3500);
  assert.equal((await cart(s.page)).items.length, 0);
});

test('13 / 20 · cart survives a reload and a new page in the same session', async () => {
  await clearCart(s.page);
  await addWith(s.page, products[0].handle, { warranty: true });
  const before = await cart(s.page);
  const page2 = await s.context.newPage();
  await page2.goto(u('/cart'));
  await page2.waitForTimeout(3000);
  const after2 = await cart(page2);
  await page2.close();
  assert.equal(after2.item_count, before.item_count);
  assert.equal(after2.items.filter((i) => i.properties?._mc_parent).length, 1);
});

test('14 · double click on add to cart does not duplicate the add-ons of one add', async () => {
  await clearCart(s.page);
  await go(s.page, `/products/${products[0].handle}`);
  await s.page.click('.mc-services__item >> nth=0');
  // first() = the buy box; the sticky add-to-cart bar repeats the same button further down the page
  const btn = s.page.locator('form[is="product-form"] .product-form__submit[name="add"]').first();
  await btn.click();
  await btn.click({ force: true }).catch(() => {});
  await s.page.waitForTimeout(5000);
  const c = await cart(s.page);
  const parents = c.items.filter((i) => i.properties?._mc_key);
  for (const p of parents) {
    const kids = c.items.filter((i) => i.properties?._mc_parent === p.properties._mc_key);
    assert.ok(kids.reduce((n, k) => n + k.quantity, 0) <= p.quantity, 'never more add-ons than appliances for a key');
  }
});

test('no JS errors during the scenarios', () => {
  assert.deepEqual(s.errors, []);
});
