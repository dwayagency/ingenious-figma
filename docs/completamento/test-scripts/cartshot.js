// cartshot.js <width> <out> — fill the cart (product + Garanzia+ + service) on the preview theme, screenshot drawer and /cart
const { chromium } = require('playwright');
(async () => {
  const [w, out] = [+process.argv[2], process.argv[3] || 'cart'];
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: w, height: w < 500 ? 844 : 1000 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const base = 'https://mistercucina-azh6x0ib.myshopify.com'; const q = '?preview_theme_id=201294348670';
  await p.goto(base + '/password'); await p.fill('input[type=password]', process.env.MC_STORE_PASSWORD || '');
  await Promise.all([p.waitForNavigation(), p.press('input[type=password]', 'Enter')]);
  const hide = { content: '#preview-bar-iframe,#PBarNextFrameWrapper,[data-toggle-spotlight],#shopify-pc__banner{display:none!important}' };
  await p.goto(base + '/cart' + q, { waitUntil: 'load' }); await p.waitForTimeout(1000); await p.addStyleTag(hide);
  await p.screenshot({ path: `../${out}-empty-${w}.png`, fullPage: true });
  const emptyText = await p.evaluate(() => document.querySelector('main').innerText.slice(0, 300));
  await p.goto(base + '/products/haier-i-pro-series-3-i-pro-serie-3-lavatrice-carica-frontale-9-kg-classe-a-1400-giri-bianco-direct-motion-refresh-hw90-b14939-it' + q, { waitUntil: 'load' });
  await p.waitForTimeout(1200); await p.addStyleTag(hide);
  await p.click('.mc-warranty__option--plus'); await p.click('.mc-services__item >> nth=0');
  await p.click('.product-form__submit[name=add]'); await p.waitForTimeout(3500);
  await p.screenshot({ path: `../${out}-drawer-${w}.png` });
  const drawerText = await p.evaluate(() => { const d = document.querySelector('cart-drawer, #CartDrawer'); return d ? d.innerText.replace(/\s+/g, ' ').slice(0, 600) : 'none'; });
  await p.goto(base + '/cart' + q, { waitUntil: 'load' }); await p.waitForTimeout(1500); await p.addStyleTag(hide);
  await p.screenshot({ path: `../${out}-page-${w}.png`, fullPage: true });
  const pageText = await p.evaluate(() => document.querySelector('main').innerText.replace(/\s+/g, ' ').slice(0, 900));
  const hs = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  console.log('EMPTY:', emptyText.replace(/\s+/g, ' '), '\nDRAWER:', drawerText, '\nPAGE:', pageText, '\nhscroll', hs, 'errs', errs);
  await p.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));
  await b.close();
})();
