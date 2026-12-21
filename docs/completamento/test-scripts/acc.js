const { chromium } = require('playwright');
(async () => {
  const w = +process.argv[2];
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: w, height: 844 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const base = 'https://mistercucina-azh6x0ib.myshopify.com'; const Q = '?preview_theme_id=201294348670';
  await p.goto(base + '/password'); await p.fill('input[type=password]', process.env.MC_STORE_PASSWORD || '');
  await Promise.all([p.waitForNavigation(), p.press('input[type=password]', 'Enter')]);
  await p.goto(base + '/products/hisense-bi62220ab-forno-61-l-nero' + Q, { waitUntil: 'load' }); await p.waitForTimeout(1200);
  await p.addStyleTag({ content: '.sticky-atc-bar,[data-toggle-spotlight],#preview-bar-iframe,#PBarNextFrameWrapper,#shopify-pc__banner,.mobile-sticky-bar{display:none!important}' });
  const r = await p.evaluate(() => ({ tabsVisible: !!document.querySelector('tabs-component') && getComputedStyle(document.querySelector('tabs-component')).display !== 'none', acc: [...document.querySelectorAll('.mc-tabs-accordion details')].map((d) => d.querySelector('summary').textContent.trim() + (d.open ? '[open]' : '')) }));
  const acc = await p.$('.mc-tabs-accordion');
  if (acc && await acc.isVisible()) {
    await acc.scrollIntoViewIfNeeded(); await p.evaluate(() => scrollBy(0, -60));
    await p.locator('.mc-tabs-accordion summary').nth(0).click(); await p.waitForTimeout(700);
    r.afterClick = await p.evaluate(() => [...document.querySelectorAll('.mc-tabs-accordion details')].map((d) => d.open));
    await acc.screenshot({ path: '../acc-' + w + '.png' });
  }
  r.hs = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  console.log(JSON.stringify(r), errs);
  await b.close();
})();
