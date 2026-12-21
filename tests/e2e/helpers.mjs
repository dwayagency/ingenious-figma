// Shared helpers for the MisterCucina E2E suite (node:test + the Playwright library).
// Run:  MC_STORE_PASSWORD=… node --test --test-concurrency=1 tests/e2e/
// Env:
//   MC_BASE_URL        store URL (default: the development store)
//   MC_STORE_PASSWORD  storefront password of the development store (never commit it)
//   MC_THEME_ID        theme to test (default: preview theme "MC · Anteprima sviluppo (Claude)")
// Read-only towards the store: the tests use the cart of their own browser session, never place orders,
// never submit the newsletter / contact forms with a real address, and clear their cart at the end.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

export const BASE = process.env.MC_BASE_URL || 'https://mistercucina-azh6x0ib.myshopify.com';
export const THEME = process.env.MC_THEME_ID || '201294348670';
const PASSWORD = process.env.MC_STORE_PASSWORD || '';

/** URL on the theme under test (keeps preview_theme_id on every navigation). */
export const u = (path) => `${BASE}${path}${path.includes('?') ? '&' : '?'}preview_theme_id=${THEME}`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const debug = (...a) => { if (process.env.MC_E2E_DEBUG) console.error(new Date().toISOString().slice(11, 19), ...a); };

// Polite pacing: a busy dev store answers bursts with HTTP 429 + a Cloudflare challenge.
const MIN_GAP = Number(process.env.MC_MIN_GAP_MS || 2500);
let lastRequest = 0;
async function pace() {
  const wait = lastRequest + MIN_GAP - Date.now();
  if (wait > 0) await sleep(wait);
  lastRequest = Date.now();
}

export async function launch() {
  return chromium.launch();
}

/** New context logged in through the storefront password page. */
export async function newSession(browser, { width = 1440, height = 1000, mobile = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile });
  // A page of this theme loads ~400 sub-resources from the store host; the dev store's Cloudflare front answers that
  // volume with HTTP 429. Functional checks do not need pixels: skip images, fonts and media (MC_E2E_FULL=1 keeps them).
  if (!process.env.MC_E2E_FULL) {
    await context.route('**/*', (route) =>
      ['image', 'media', 'font'].includes(route.request().resourceType()) ? route.abort() : route.continue()
    );
  }
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  for (let attempt = 0; attempt < 6; attempt++) {
    await pace();
    const r = await page.goto(`${BASE}/password`);
    debug('login', r && r.status());
    if (r && r.status() !== 429) break;
    await sleep(30000 * (attempt + 1));
  }
  if (await page.locator('input[type=password]').count()) {
    if (!PASSWORD) throw new Error('MC_STORE_PASSWORD is not set');
    await page.fill('input[type=password]', PASSWORD);
    await Promise.all([page.waitForNavigation(), page.press('input[type=password]', 'Enter')]);
  }
  return { context, page, errors };
}

/** Shopify rate-limits busy dev stores (HTTP 429 / challenge page): wait and retry instead of failing. */
export async function go(page, path, wait = 1200) {
  let response;
  for (let attempt = 0; attempt < 6; attempt++) {
    await pace();
    response = await page.goto(u(path), { waitUntil: 'load' });
    debug('go', path, response && response.status());
    if (response && response.status() !== 429 && !(await page.locator('#challenge-form, [id*=cf-challenge]').count())) break;
    await sleep(30000 * (attempt + 1));
  }
  if (response && response.status() === 429) throw new Error(`${path}: still HTTP 429 after retries (store rate limit, not a theme failure)`);
  await page.addStyleTag({ content: '#preview-bar-iframe,#PBarNextFrameWrapper,#shopify-pc__banner,[data-toggle-spotlight]{display:none!important}' });
  await page.waitForTimeout(wait);
  return response;
}

/** The theme under test is the one rendered (Shopify.theme.id). */
export async function themeId(page) {
  return page.evaluate(() => String(window.Shopify?.theme?.id || ''));
}

/** GET a storefront JSON endpoint; on a rate-limit / challenge page (HTML) wait and retry. */
export async function getJson(page, path, attempts = 6) {
  let status = 0;
  for (let attempt = 0; attempt < attempts; attempt++) {
    await pace();
    const res = await page.evaluate(async (p) => {
      const r = await fetch(p, { headers: { Accept: 'application/json' } });
      const text = await r.text();
      // /cart.js is served as javascript: parse the body, an HTML challenge page simply fails to parse
      try { return { status: r.status, data: JSON.parse(text) }; } catch { return { status: r.status, data: null }; }
    }, path);
    debug('json', path, res.status);
    if (res.data) return res.data;
    status = res.status;
    await sleep(30000 * (attempt + 1));
  }
  throw new Error(`${path} returned no JSON (last HTTP ${status}, rate limited?)`);
}

export async function cart(page) {
  return getJson(page, '/cart.js');
}

export async function clearCart(page) {
  await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));
}

/** First active, available, published appliance with an image from a collection (not a service). */
export async function pickProducts(page, collection = 'b2c-forni', count = 2) {
  let data;
  try {
    data = await getJson(page, `/collections/${collection}/products.json?limit=50`, 2);
  } catch {
    // The JSON endpoint is rate limited more aggressively than pages: read the product links of the collection page
    // and each product's .js (same data, other endpoint).
    await go(page, `/collections/${collection}`);
    const handles = await page.evaluate(() => [...new Set([...document.querySelectorAll('main a[href*="/products/"]')]
      .map((a) => new URL(a.href).pathname.split('/products/')[1]).filter(Boolean))].slice(0, 12));
    const products = [];
    for (const h of handles) {
      const p = await getJson(page, `/products/${h}.js`);
      products.push({ ...p, images: p.images || [], tags: p.tags || [] });
      if (products.filter((x) => x.images.length && !x.tags.includes('mc-addon') && x.variants.some((v) => v.available)).length >= count) break;
    }
    data = { products };
  }
  return data.products
    .filter((p) => p.images.length && p.variants.some((v) => v.available) && !p.tags.includes('mc-addon'))
    .slice(0, count)
    .map((p) => ({ handle: p.handle, title: p.title, variantId: p.variants[0].id, price: p.variants[0].price }));
}

export const hasHScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
