const { chromium } = require('playwright');
const base = 'https://mistercucina-azh6x0ib.myshopify.com'; const Q = '?preview_theme_id=201294348670';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(base + '/password'); await p.fill('input[type=password]', process.env.MC_STORE_PASSWORD || ''); await Promise.all([p.waitForNavigation(), p.press('input[type=password]', 'Enter')]);
  await p.goto(base + '/collections/b2c-forni' + Q, { waitUntil: 'load' }); await p.waitForTimeout(1200);
  await p.addStyleTag({ content: '#preview-bar-iframe,#PBarNextFrameWrapper,#shopify-pc__banner,[data-toggle-spotlight]{display:none!important}' });
  const btn = p.locator('.facet-drawer-button:visible').first(); const target = await btn.getAttribute('aria-controls');
  await btn.click(); await p.waitForTimeout(1000);
  const st = () => p.evaluate((id) => { const d = id ? document.getElementById(id) : document.querySelector('facet-drawer, .facet-drawer, [id*=Facet]'); return d ? (d.tagName + ' open=' + d.hasAttribute('open') + ' vis=' + getComputedStyle(d).visibility) : 'none'; }, target);
  console.log('controls', target, 'open:', await st(), 'body', await p.evaluate(() => getComputedStyle(document.body).overflow));
  await p.screenshot({ path: '../mob-filters.png' });
  // tick a filter (first checkbox) and check URL updates
  const cb = p.locator('#' + target + ' input[type=checkbox]').first();
  if (await cb.count()) { await cb.evaluate((e) => e.closest('label') ? e.closest('label').click() : e.click()); await p.waitForTimeout(2500); console.log('url after filter', p.url().replace(base, '').slice(0, 120)); }
  await p.keyboard.press('Escape'); await p.waitForTimeout(800); console.log('after Esc:', await st());
  await p.goBack(); await p.waitForTimeout(1500); console.log('after back', p.url().replace(base, '').slice(0, 80));
  console.log('errs', errs);
  await b.close();
})();
