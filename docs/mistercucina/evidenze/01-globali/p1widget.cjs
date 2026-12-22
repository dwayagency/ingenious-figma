const { chromium } = require('playwright'); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await p.goto('https://mistercucina-azh6x0ib.myshopify.com/password'); await p.fill('input[type=password]', process.env.MC_STORE_PASSWORD); await Promise.all([p.waitForNavigation(), p.press('input[type=password]', 'Enter')]);
  await sleep(20000); await p.goto('https://mistercucina-azh6x0ib.myshopify.com/?preview_theme_id=201294348670', { waitUntil: 'load' }); await p.waitForTimeout(1500);
  const heightBefore = await p.evaluate(() => document.querySelector('.topbar').getBoundingClientRect().height);
  await p.evaluate(() => {
    const col = document.querySelector('.topbar__left');
    col.insertAdjacentHTML('beforeend', '<div class="mc-topbar-widget" data-mc-widget="html" id="w-slow"></div><div class="mc-topbar-widget" data-mc-widget="html" id="w-dead"><script src="https://example.invalid/widget.js"><\/script></div>');
    document.dispatchEvent(new CustomEvent('shopify:section:load'));
    setTimeout(() => document.getElementById('w-slow').insertAdjacentHTML('beforeend', '<span>widget di prova</span>'), 2000);
  });
  const t0 = await p.evaluate(() => ({ slow: getComputedStyle(document.getElementById('w-slow')).visibility, dead: getComputedStyle(document.getElementById('w-dead')).visibility, h: document.querySelector('.topbar').getBoundingClientRect().height }));
  await p.waitForTimeout(3500);
  const t1 = await p.evaluate(() => ({ slowReady: document.getElementById('w-slow').hasAttribute('data-mc-widget-ready'), slowVis: getComputedStyle(document.getElementById('w-slow')).visibility }));
  await p.waitForTimeout(6000);
  const t2 = await p.evaluate(() => ({ deadFailed: document.getElementById('w-dead').hasAttribute('data-mc-widget-failed'), deadDisplay: getComputedStyle(document.getElementById('w-dead')).display, h: document.querySelector('.topbar').getBoundingClientRect().height }));
  console.log(JSON.stringify({ heightBefore, t0, t1, t2 }));
  await b.close();
})();
