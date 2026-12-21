// cmpflow2.js <width> <out> [main] — PDP compare: product 1 (hint), product 2 (popup opens), add to cart from popup
const { chromium } = require('playwright');
(async () => {
  const [w, out, main] = [+process.argv[2], process.argv[3] || 'cmp', process.argv[4]];
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: w, height: w < 500 ? 844 : 1000 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const base = 'https://mistercucina-azh6x0ib.myshopify.com'; const q = main ? '' : '?preview_theme_id=201294348670';
  await p.goto(base + '/password'); await p.fill('input[type=password]', process.env.MC_STORE_PASSWORD || '');
  await Promise.all([p.waitForNavigation(), p.press('input[type=password]', 'Enter')]);
  const hide = { content: '#preview-bar-iframe,#PBarNextFrameWrapper,[data-toggle-spotlight],#shopify-pc__banner,.sticky-atc-bar{display:none!important}' };
  const prods = ['haier-i-pro-series-3-i-pro-serie-3-lavatrice-carica-frontale-9-kg-classe-a-1400-giri-bianco-direct-motion-refresh-hw90-b14939-it', 'hisense-bi62220ab-forno-61-l-nero', 'samsung-nv7b45403bs-forno-ad-incasso-dual-cook-flex™-serie-4-76-l-a-inox'];
  const st = () => p.evaluate(() => {
    const d = document.getElementById('CompareDrawer');
    const rows = d ? [...d.querySelectorAll('.compare-table tr')] : [];
    return { open: d && d.hasAttribute('open'), hint: !(document.querySelector('[data-mc-compare-hint]') || { hidden: true }).hidden, openBtn: !(document.querySelector('[data-mc-compare-open]') || { hidden: true }).hidden,
      count: (document.querySelector('[data-mc-compare-count]') || {}).textContent, rows: rows.filter((r) => !r.hidden).map((r) => r.querySelector('.td-label') && r.querySelector('.td-label').textContent.trim().replace(/\s+/g, ' ').slice(0, 30) + '(' + (r.cells.length - 1) + ')'),
      hiddenRows: rows.filter((r) => r.hidden).length, hscroll: document.documentElement.scrollWidth > innerWidth + 1 };
  });
  await p.goto(base + '/products/' + prods[0] + q, { waitUntil: 'load' }); await p.waitForTimeout(1200);
  await p.evaluate(() => localStorage.removeItem('hypertheme:compare-products'));
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(1200); await p.addStyleTag(hide);
  let l = await p.$('.mc-pdp-compare label'); await l.scrollIntoViewIfNeeded(); await l.click(); await p.waitForTimeout(800);
  console.log('P1', JSON.stringify(await st()));
  await (await p.$('.mc-pdp-compare')).screenshot({ path: `../${out}-hint-${w}.png` });
  for (const h of prods.slice(1)) {
    await p.goto(base + '/products/' + encodeURI(h) + q, { waitUntil: 'load' }); await p.waitForTimeout(1200); await p.addStyleTag(hide);
    l = await p.$('.mc-pdp-compare label'); await l.scrollIntoViewIfNeeded(); await l.click(); await p.waitForTimeout(3500);
    console.log('P+', h.slice(0, 20), JSON.stringify(await st()));
  }
  await p.screenshot({ path: `../${out}-popup-${w}.png` });
  // add to cart from the popup
  const atc = await p.$('#CompareDrawer .mc-cmpd-card__atc');
  if (atc) { await atc.click(); await p.waitForTimeout(3000); }
  const cart = await p.evaluate(async () => (await (await fetch('/cart.js')).json()).items.map((i) => i.title.slice(0, 30)));
  console.log('cart after popup ATC', JSON.stringify(cart));
  await p.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));
  console.log('errs', errs);
  await b.close();
})();
