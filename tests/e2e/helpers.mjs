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

export async function launch() {
  return chromium.launch();
}

/** New context logged in through the storefront password page. */
export async function newSession(browser, { width = 1440, height = 1000, mobile = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${BASE}/password`);
  if (await page.locator('input[type=password]').count()) {
    if (!PASSWORD) throw new Error('MC_STORE_PASSWORD is not set');
    await page.fill('input[type=password]', PASSWORD);
    await Promise.all([page.waitForNavigation(), page.press('input[type=password]', 'Enter')]);
  }
  return { context, page, errors };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Shopify rate-limits busy dev stores (HTTP 429 / challenge page): wait and retry instead of failing. */
export async function go(page, path, wait = 1200) {
  let response;
  for (let attempt = 0; attempt < 6; attempt++) {
    response = await page.goto(u(path), { waitUntil: 'load' });
    if (response && response.status() !== 429 && !(await page.locator('#challenge-form, [id*=cf-challenge]').count())) break;
    await sleep(30000 * (attempt + 1));
  }
  await page.addStyleTag({ content: '#preview-bar-iframe,#PBarNextFrameWrapper,#shopify-pc__banner,[data-toggle-spotlight]{display:none!important}' });
  await page.waitForTimeout(wait);
  return response;
}

/** The theme under test is the one rendered (Shopify.theme.id). */
export async function themeId(page) {
  return page.evaluate(() => String(window.Shopify?.theme?.id || ''));
}

export async function cart(page) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const data = await page.evaluate(async () => {
      const r = await fetch('/cart.js', { headers: { Accept: 'application/json' } });
      return r.headers.get('content-type')?.includes('json') ? r.json() : null;
    });
    if (data) return data;
    await sleep(30000 * (attempt + 1));
  }
  throw new Error('cart.js not available (rate limited)');
}

export async function clearCart(page) {
  await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));
}

/** First active, available, published appliance with an image from a collection (not a service). */
export async function pickProducts(page, collection = 'b2c-forni', count = 2) {
  const data = await page.evaluate(async (c) => (await fetch(`/collections/${c}/products.json?limit=50`)).json(), collection);
  return data.products
    .filter((p) => p.images.length && p.variants.some((v) => v.available) && !p.tags.includes('mc-addon'))
    .slice(0, count)
    .map((p) => ({ handle: p.handle, title: p.title, variantId: p.variants[0].id, price: p.variants[0].price }));
}

export const hasHScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
