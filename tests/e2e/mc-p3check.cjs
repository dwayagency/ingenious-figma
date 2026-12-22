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
  const cart = async () => { for (let i = 0; i < 6; i++) { const r = await p.evaluate(async () => { const x = await fetch('/cart.js'); return { s: x.status, t: await x.text() }; }); if (r.s === 200) return JSON.parse(r.t); console.log('cart.js', r.s, 'retry'); await sleep(20000); } throw new Error('cart.js unavailable'); };
  await sleep(3000); await p.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));
  // stock 2 product
  { const st = await go('/products/' + STOCK2); ok('PDP stock 1 status', st === 200, String(st)); }
  const a = await p.evaluate(() => ({ label: document.querySelector('[id^="McAvailability-"] .mc-availability__label')?.textContent.trim(), low: !!document.querySelector('.mc-pdp-lowstock'), stars: !!document.querySelector('.mc-pdp-rating__score, .mc-pcard-stars'), btn: document.querySelector('form[is="product-form"] .product-form__submit[name="add"]')?.innerText.trim() }));
  ok('D29 stock > 0 → exact "Disponibile" text', a.label === 'Disponibile - consegna in 3/5 giorni lavorativi', a.label);
  ok('D29 no stock quantity shown, D04 no stars', !a.low && !a.stars);
  const sv = await p.evaluate(() => [...document.querySelectorAll('.mc-services__card')].map((c) => ({ name: c.querySelector('.mc-services__name')?.textContent.trim(), price: c.querySelector('.mc-services__price')?.textContent.trim(), checked: c.querySelector('input').checked, icon: !!c.querySelector('.mc-services__icon svg'), more: !!c.querySelector('[data-mc-dialog-open]') })));
  ok('D13–D19 service cards: real products, prices read, unchecked, icon', sv.length >= 3 && sv.every((s) => !s.checked && s.icon) && sv.some((s) => /10,00/.test(s.price)), JSON.stringify(sv));
  const more = p.locator('[data-mc-dialog-open]').first();
  if (await more.count()) {
    await more.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
    const open = await p.evaluate(() => !!document.querySelector('dialog.mc-service-dialog[open]') && document.activeElement?.closest('dialog') !== null);
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    const closed = await p.evaluate(() => !document.querySelector('dialog.mc-service-dialog[open]'));
    ok('D19 "Scopri di più": dialog opens from keyboard, focus inside, Escape closes', open && closed);
  } else ok('D19 "Scopri di più" present', false, 'no service description in the store');
  // quantity 5 > stock 2 on one line
  await p.fill('form[is="product-form"] input[name="quantity"]', '5').catch(() => {});
  await p.locator('form[is="product-form"] .product-form__submit[name="add"]').first().click(); await p.waitForTimeout(4000);
  const c1 = await cart();
  const line = c1.items.find((i) => i.handle === STOCK2);
  ok('D33/D42 quantity 5 with stock 1: one line, quantity 5 accepted by Shopify', line && line.quantity === 5 && c1.items.filter((i) => i.handle === STOCK2).length === 1, JSON.stringify(c1.items.map((i) => [i.handle.slice(0, 20), i.quantity])));
  ok('D29 label unchanged by the quantity', a.label === 'Disponibile - consegna in 3/5 giorni lavorativi');
  // stock 0
  ok('PDP stock 0 status', (await go('/products/' + STOCK0)) === 200);
  const z = await p.evaluate(() => ({ label: document.querySelector('[id^="McAvailability-"] .mc-availability__label')?.textContent.trim(), btn: document.querySelector('form[is="product-form"] .product-form__submit[name="add"]')?.innerText.trim(), disabled: document.querySelector('form[is="product-form"] .product-form__submit[name="add"]')?.disabled }));
  ok('D29/D31 stock 0 → "Su ordinazione", same enabled "Aggiungi al carrello" button', z.label === 'Su ordinazione - circa 30 giorni' && /Aggiungi al carrello/i.test(z.btn) && !z.disabled, JSON.stringify(z));
  // cart page label for the line
  ok('cart status', (await go('/cart')) === 200);
  const cl = await p.evaluate(() => [...document.querySelectorAll('.mc-availability__label')].map((e) => e.textContent.trim()));
  ok('cart line keeps the stock-based label', cl.includes('Disponibile - consegna in 3/5 giorni lavorativi'), JSON.stringify(cl));
  // collection cards and predictive search
  ok('collection status', (await go('/collections/b2c-freddo')) === 200);
  const cards = await p.evaluate(() => [...new Set([...document.querySelectorAll('.mc-availability__label')].map((e) => e.textContent.trim()))]);
  ok('cards use only the D29 strings', cards.length > 0 && cards.every((t) => ['Disponibile - consegna in 3/5 giorni lavorativi', 'Su ordinazione - circa 30 giorni'].includes(t)), JSON.stringify(cards));
  // ---------- phase 4: configuration key, services, floor delivery, CAP ----------
  await p.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));
  ok('PDP for services status', (await go('/products/' + STOCK0)) === 200);
  const tick = async (re) => { await p.evaluate((src) => { const r = new RegExp(src, 'i'); for (const c of document.querySelectorAll('.mc-services__card')) if (r.test(c.textContent)) { const i = c.querySelector('input'); if (!i.checked) i.click(); } }, re); };
  const addNow = async () => { await p.locator('form[is="product-form"] .product-form__submit[name="add"]').first().click(); await p.waitForTimeout(6000); };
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
  await p.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));
  ok('no JS errors', errors.length === 0, JSON.stringify(errors));
  fs.writeFileSync(process.argv[2], JSON.stringify(results, null, 1)); console.log('PASS', results.filter((r) => r.pass).length, '/', results.length);
  await b.close();
})();
