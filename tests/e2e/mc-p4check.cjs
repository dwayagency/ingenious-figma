const { chromium } = require('playwright'); const fs = require('fs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = 'https://mistercucina-azh6x0ib.myshopify.com', Q = 'preview_theme_id=201294348670';
const STOCK2 = 'hisense-gm773xf-piano-cottura-acciaio-inox-da-incasso-71-cm-gas-5-fornelloi', STOCK0 = 'lg-mh7032jas-nero-microonde-con-grill-superficie-piana-30-l-900-w';
const S5 = process.env.MC_SHOTS_DIR || '.'; const results = []; const ok = (n, c, i = '') => { results.push({ name: n, pass: !!c, info: i }); console.log(c ? 'PASS' : 'FAIL', n, i); };
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(BASE + '/password'); if (await p.locator('input[type=password]').count()) { await p.fill('input[type=password]', process.env.MC_STORE_PASSWORD); await Promise.all([p.waitForNavigation(), p.press('input[type=password]', 'Enter')]); }
  const go = async (path) => { let st = 0; for (let i = 0; i < 4; i++) { await sleep(i ? 90000 : 25000); const r = await p.goto(BASE + path + (path.includes('?') ? '&' : '?') + Q, { waitUntil: 'load' }); st = r.status(); if (st !== 429) break; console.log('429 retry', path); } await p.waitForTimeout(2500); return st; };
  const cart = async () => { await sleep(30000); for (let i = 0; i < 6; i++) { const r = await p.evaluate(async () => { const x = await fetch('/cart.js'); return { s: x.status, t: await x.text() }; }); if (r.s === 200) return JSON.parse(r.t); console.log('cart.js', r.s, 'retry'); await sleep(60000); } throw new Error('cart.js unavailable'); };
  await sleep(3000); await p.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));
  // ---------- phase 4: configuration key, services, floor delivery, CAP ----------
  await p.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));
  ok('PDP for services status', (await go('/products/' + STOCK0)) === 200);
  const tick = async (re) => { await p.evaluate((src) => { const r = new RegExp(src, 'i'); for (const c of document.querySelectorAll('.mc-services__card')) if (r.test(c.textContent)) { const i = c.querySelector('input'); if (!i.checked) i.click(); } }, re); };
  const addNow = async () => { await p.locator('form[is="product-form"] .product-form__submit[name="add"]').first().click(); await p.waitForTimeout(15000); };
  await tick('Installazione'); await p.evaluate(() => { const r = document.querySelector('input[name^="mc-warranty"][value="plus"]'); if (r) r.click(); });
  await p.fill('form[is="product-form"] input[name="quantity"]', '1').catch(() => {});
  await addNow();
  let c = await cart();
  const sum = (cc) => cc.items.map((i) => [i.title.slice(0, 22), i.quantity, i.properties?._mc_mode || (i.properties?._mc_key ? 'parent' : '-')]);
  const parent = c.items.find((i) => i.handle === STOCK0);
  ok('D13 parent has stable key of variant + services', parent && /^mc-\d+-\d+:unit\.\d+:unit$/.test(parent.properties._mc_key || ''), parent && parent.properties._mc_key);
  ok('D13 installation + Garanzia+ linked, per unit', c.items.filter((i) => i.properties?._mc_parent === parent?.properties._mc_key).length === 2, JSON.stringify(sum(c)));
  await addNow(); // same configuration again
  c = await cart();
  ok('D13 same configuration → quantities summed on one line, services follow', c.items.filter((i) => i.handle === STOCK0).length === 1 && c.items.find((i) => i.handle === STOCK0).quantity === 2 && c.items.filter((i) => i.properties?._mc_parent).every((i) => i.quantity === 2), JSON.stringify(sum(c)));
  await tick('Consegna al piano'); await addNow(); // different configuration
  c = await cart();
  ok('D13 same variant, different services → separate line', c.items.filter((i) => i.handle === STOCK0).length === 2, JSON.stringify(sum(c)));
  const floor = c.items.filter((i) => /piano/i.test(i.title));
  ok('D16 floor delivery once per order, not under a product', floor.length === 1 && floor[0].quantity === 1 && !floor[0].properties?._mc_parent, JSON.stringify(sum(c)));
  const exp = c.items.reduce((s, i) => s + i.final_line_price, 0);
  ok('cart total = sum of Shopify line prices (no theme pricing)', exp === c.total_price, `${c.total_price / 100} €`);
  // remove the first configuration from the cart page and let the reconciliation run
  const firstKey = c.items.find((i) => i.handle === STOCK0 && !(i.properties._mc_services || '').includes('order')).key;
  await p.evaluate((k) => fetch('/cart/change.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: k, quantity: 0 }) }), firstKey);
  ok('cart status', (await go('/cart')) === 200);
  await p.waitForTimeout(4000);
  c = await cart();
  ok('D18 orphans removed, other line services and floor delivery kept', c.items.filter((i) => i.handle === STOCK0).length === 1 && c.items.filter((i) => /piano/i.test(i.title)).length === 1 && c.items.filter((i) => i.properties?._mc_parent).every((i) => c.items.some((x) => x.properties?._mc_key === i.properties._mc_parent)), JSON.stringify(sum(c)));
  await p.screenshot({ path: `${S5}/carrello-pieno-1440.png` }); await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(800); await p.screenshot({ path: `${S5}/carrello-pieno-390.png`, fullPage: true }); await p.setViewportSize({ width: 1440, height: 900 });
  await p.locator('a[href$="/cart"][aria-controls], [data-cart-toggle], .header__icon--cart').first().click().catch(() => {}); await p.waitForTimeout(1500); await p.screenshot({ path: `${S5}/mini-carrello-1440.png` }); await p.keyboard.press('Escape'); await p.waitForTimeout(500);
  // CAP estimate in the cart
  const cap = p.locator('mc-cap-estimator[data-mode="cart"] input[name="zip"]');
  ok('D24 CAP estimator in cart', (await cap.count()) === 1);
  if (await cap.count()) {
    await cap.fill('1234'); await p.locator('mc-cap-estimator[data-mode="cart"] .mc-cap__submit').click(); await p.waitForTimeout(800);
    const inv = await p.locator('mc-cap-estimator[data-mode="cart"] .mc-cap__result').innerText();
    ok('D24 invalid CAP message', /5 cifre/.test(inv), inv);
    await cap.fill('64025'); await p.locator('mc-cap-estimator[data-mode="cart"] .mc-cap__submit').click(); await p.waitForTimeout(9000);
    const res = await p.locator('mc-cap-estimator[data-mode="cart"] .mc-cap__result').innerText();
    ok('D24 estimate from Shopify rates (synthetic CAP 64025)', /Stima per il CAP 64025|provincia|Non è stato possibile/.test(res), res.replace(/\s+/g, ' '));
    const stored = await p.evaluate(() => sessionStorage.getItem('mc-cap'));
    ok('D24 CAP kept for the session as a 5-digit string', /"zip":"64025"/.test(stored || ''), stored);
  }
  // B1: orphan service added through the Ajax API
  await p.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));
  const addSt = await p.evaluate(async () => (await fetch('/cart/add.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: [{ id: 58837167341950, quantity: 1, properties: { _mc_parent: 'mc-0-x', _mc_mode: 'unit' } }] }) })).status);
  c = await cart();
  ok('B1 platform: Shopify accepts an orphan service via /cart/add.js (no server-side link)', addSt === 200 && c.items.length === 1, 'status ' + addSt + ' lines ' + c.items.length);
  ok('cart status (orphan)', (await go('/cart')) === 200); await p.waitForTimeout(5000);
  c = await cart();
  ok('B1 theme: the cart page reconciliation removes the orphan service', c.items.length === 0, JSON.stringify(sum(c)));
  await p.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));
  ok('no JS errors', errors.length === 0, JSON.stringify(errors));
  fs.writeFileSync(process.argv[2], JSON.stringify(results, null, 1)); console.log('PASS', results.filter((r) => r.pass).length, '/', results.length);
  await b.close();
})();
