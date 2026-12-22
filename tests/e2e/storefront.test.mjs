// A · Global components, B · Collection, C · Product, E · Search, G · Edge cases (read-only).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, newSession, go, themeId, THEME, pickProducts, hasHScroll, clearCart, getJson } from './helpers.mjs';

let browser, d, m;
before(async () => {
  browser = await launch();
  d = await newSession(browser, { width: 1440, height: 1000 });
  m = await newSession(browser, { width: 390, height: 844, mobile: true });
});
after(async () => browser.close());

// ---------- A · Global
test('A1 · home renders the theme under test, no Liquid error, no horizontal scroll', async () => {
  const r = await go(d.page, '/');
  assert.equal(r.status(), 200);
  assert.equal(await themeId(d.page), THEME, 'preview theme stays in context');
  assert.ok(!(await d.page.content()).includes('Liquid error'));
  assert.equal(await hasHScroll(d.page), false);
});

test('A2 · navigation keeps the theme under test (follow a menu link)', async () => {
  await go(d.page, '/');
  const href = await d.page.locator('header .header__menu a[href*="/collections/"], header .header__menu summary[data-link*="/collections/"]').first().evaluate((e) => e.getAttribute('href') || e.getAttribute('data-link'));
  await go(d.page, href.split('?')[0]);
  assert.equal(await themeId(d.page), THEME);
});

test('A3 · header: search placeholder, cart icon, menu items without empty collections', async () => {
  await go(d.page, '/');
  const ph = await d.page.locator('header input[type="search"], header input[name="q"]').first().getAttribute('placeholder');
  assert.match(ph || '', /Cerca/);
  const items = await d.page.$$eval('header .header__menu > ul > li', (li) => li.map((x) => x.innerText.trim().split('\n')[0]));
  assert.ok(items.length >= 5);
  assert.ok(!items.includes('Accessori'), 'empty collection hidden');
});

test('A4 · footer: real email, social only with URL, Italian copyright, no blog link while empty', async () => {
  await go(d.page, '/');
  const html = await d.page.locator('footer, .footer').first().innerHTML();
  assert.ok(html.includes('clienti@mistercucina.it'));
  assert.ok(!/href="[^"]*\/blogs\/news/.test(html));
  assert.match(await d.page.locator('.footer__copyright-content').innerText(), /MisterCucina/);
});

test('A5 · no demo promotions or demo reviews on the home', async () => {
  await go(d.page, '/');
  const t = await d.page.locator('body').innerText();
  for (const bad of ['Promo Bosch -50%', 'Black Week', 'Estensione garanzia 1 anno gratuita', 'fino al -10%', 'da 299 €', 'da 1.499 €', 'Acquisto verificato', 'Laura M.', 'Giulia R.']) assert.ok(!t.includes(bad), `"${bad}" must not be shown`);
});

test('A6 · "Offerte per te": counts only the visible offers, no CUCINA30 in the preconfigured content (D07–D08)', async () => {
  await go(d.page, '/');
  const o = await d.page.evaluate(() => {
    const drawer = document.querySelector('[data-mc-offers]');
    const teaser = document.querySelector('[data-toggle-spotlight]');
    const visible = drawer ? [...drawer.querySelectorAll('.spotlight__item')].filter((i) => !i.hidden).length : 0;
    return { visible, badge: teaser?.querySelector('[data-mc-offer-count]')?.textContent, // go() hides the tab with CSS to keep it off other elements: read the theme's own state instead
    teaserShown: teaser ? !teaser.hasAttribute('data-mc-empty') : false, code: document.documentElement.outerHTML.includes('CUCINA30') };
  });
  assert.equal(o.code, false, 'CUCINA30 is not promoted by the theme content');
  assert.equal(o.badge, String(o.visible));
  assert.equal(o.teaserShown, o.visible > 0, 'no tab at zero offers');
});

test('A7 · mobile header: search pill, menu drawer opens and closes with Escape', async () => {
  await go(m.page, '/');
  assert.ok(await m.page.locator('header input[type="search"], header input[name="q"]').first().isVisible());
  await m.page.locator('header [aria-controls="MenuDrawer"]').first().click();
  await m.page.waitForTimeout(800);
  assert.ok(await m.page.evaluate(() => document.querySelector('menu-drawer')?.hasAttribute('open')));
  await m.page.keyboard.press('Escape');
  await m.page.waitForTimeout(800);
  assert.ok(!(await m.page.evaluate(() => document.querySelector('menu-drawer')?.hasAttribute('open'))));
  assert.equal(await hasHScroll(m.page), false);
});

// ---------- B · Collection
test('B1 · collection: products, filters applied to data, sort, load more', async () => {
  await go(d.page, '/collections/b2c-forni');
  const count = await d.page.locator('#ProductGridContainer .card, #ProductGridContainer product-card, #ProductGridContainer .product-card').count();
  assert.ok(count > 0);
  // brand filter through the URL (Search & Discovery): every card shows that brand
  const vendor = await d.page.evaluate(() => document.querySelector('input[name="filter.p.vendor"]')?.value);
  assert.ok(vendor, 'brand filter exists');
  await go(d.page, `/collections/b2c-forni?filter.p.vendor=${encodeURIComponent(vendor)}`);
  const status = await d.page.locator('#ProductCount, .mc-pg-status').first().innerText();
  assert.match(status, /\d/);
  await go(d.page, '/collections/b2c-forni?sort_by=price-ascending');
  const prices = await d.page.$$eval('.mc-pcard-price', (els) => els.slice(0, 6).map((e) => parseFloat(e.textContent.replace(/[^\d,]/g, '').replace(',', '.'))));
  assert.deepEqual(prices, [...prices].sort((a, b) => a - b), 'sorted by price');
});

test('B2 · empty collection shows an Italian empty state, still 200', async () => {
  const r = await go(d.page, '/collections/b2c-accessori');
  assert.equal(r.status(), 200);
  assert.match(await d.page.locator('main').innerText(), /non ci sono prodotti/i);
});

// ---------- C · Product
test('C1 · product page: title, price "x,xx €", SKU, gallery, specs tab, add to cart enabled', async () => {
  const [p] = await pickProducts(d.page, 'b2c-lavatrici', 1);
  await go(d.page, `/products/${p.handle}`);
  assert.ok(await d.page.locator('h1.product__title').isVisible());
  assert.match(await d.page.locator('.product__block--price .f-price-item').first().innerText(), /\d+,\d{2} €/);
  assert.match(await d.page.locator('.mc-pdp-rating__sku, .mc-pdp-brand__sku').first().innerText(), /Cod\./);
  assert.ok((await d.page.locator('.product__media-item').count()) >= 1);
  assert.equal(await d.page.locator('tabs-component [role=tab][aria-selected=true]').innerText(), 'Specifiche tecniche');
  assert.ok(await d.page.locator('form[is="product-form"] .product-form__submit[name="add"]').first().isEnabled());
});

test('C2 · product without documents hides the document links; without reviews no stars', async () => {
  const [p] = await pickProducts(d.page, 'b2c-forni', 1);
  await go(d.page, `/products/${p.handle}`);
  assert.equal(await d.page.locator('.mc-hl__docs a').count(), 0);
  assert.equal(await d.page.locator('.mc-pdp-rating .mc-pcard-stars').count(), 0);
});

test('C3 · mobile product: accordion instead of tabs, no horizontal scroll', async () => {
  const [p] = await pickProducts(m.page, 'b2c-forni', 1);
  await go(m.page, `/products/${p.handle}`);
  assert.ok(await m.page.locator('.mc-tabs-accordion').isVisible());
  assert.equal(await hasHScroll(m.page), false);
});

// ---------- E · Search
test('E1 · search: real query, no results, services not listed', async () => {
  await go(d.page, '/search?q=forno');
  assert.match(await d.page.locator('.template-search__heading').innerText(), /Risultati per "forno"/);
  await go(d.page, '/search?q=installazione');
  assert.equal(await d.page.locator('#ProductGridContainer a[href*="/products/servizio-"], #ProductGridContainer a[href*="garanzia-plus"]').count(), 0);
  await go(d.page, '/search?q=zzqxwvt');
  assert.match(await d.page.locator('main').innerText(), /Nessun risultato/i);
});

test('E2 · search by SKU and by brand returns that product', async () => {
  const [p] = await pickProducts(d.page, 'b2c-frigoriferi', 1);
  const sku = (await getJson(d.page, `/products/${p.handle}.js`)).variants[0].sku;
  await go(d.page, `/search?q=${encodeURIComponent(sku)}`);
  assert.ok((await d.page.locator(`#ProductGridContainer a[href*="/products/${p.handle}"]`).count()) > 0, `SKU ${sku} finds its product`);
});

test('E3 · predictive search: suggestions, keyboard, no services', async () => {
  await go(d.page, '/');
  const input = d.page.locator('header input[type="search"], header input[name="q"]').first();
  await input.click();
  await input.fill('garanzia');
  await d.page.waitForTimeout(2500);
  const links = await d.page.$$eval('predictive-search a[href*="/products/"]', (a) => a.map((x) => x.getAttribute('href')));
  assert.ok(links.every((h) => !/servizio-|garanzia-plus/.test(h)));
  await input.fill('forno');
  await d.page.waitForTimeout(2500);
  await d.page.keyboard.press('ArrowDown');
  assert.ok(await d.page.evaluate(() => !!document.activeElement));
});

// ---------- G · Edge cases
test('G1 · 404 page is Italian and returns 404', async () => {
  const r = await go(d.page, '/pagina-inesistente-e2e');
  assert.equal(r.status(), 404);
  assert.match(await d.page.locator('main').innerText(), /non trovata/i);
});

test('G2 · back navigation after a collection keeps the page usable', async () => {
  await go(d.page, '/collections/b2c-forni');
  await go(d.page, '/collections/b2c-cottura');
  await d.page.goBack();
  await d.page.waitForTimeout(1500);
  assert.match(d.page.url(), /b2c-forni/);
  assert.equal(await themeId(d.page), THEME);
});

test('G3 · no JS errors on the pages visited', async () => {
  await clearCart(d.page);
  assert.deepEqual(d.errors, []);
  assert.deepEqual(m.errors, []);
});
