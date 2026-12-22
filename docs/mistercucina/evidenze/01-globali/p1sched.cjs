// Live test of the scheduled promo bar on the temporary template ?view=mc-test (preview theme)
const { chromium } = require('playwright'); const fs = require('fs');
const times = JSON.parse(fs.readFileSync(process.argv[2]));
const out = process.argv[3];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage();
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('https://mistercucina-azh6x0ib.myshopify.com/password');
  if (await p.locator('input[type=password]').count()) { await p.fill('input[type=password]', process.env.MC_STORE_PASSWORD); await Promise.all([p.waitForNavigation(), p.press('input[type=password]', 'Enter')]); }
  await sleep(8000);
  const r = await p.goto('https://mistercucina-azh6x0ib.myshopify.com/?view=mc-test&preview_theme_id=201294348670', { waitUntil: 'load' });
  const state = async (label) => {
    const st = await p.evaluate(() => {
      const res = {};
      document.querySelectorAll('[data-mc-sched-host="promo"]').forEach((host) => {
        const id = host.closest('.shopify-section').id.split('__').pop();
        const orig = host.querySelector('.promotion:not([aria-hidden="true"])');
        const items = [...orig.querySelectorAll(':scope > .promotion__item')].map((i) => (i.textContent.match(/[A-Z]-[A-Z]+/) || ['?'])[0] + (i.hidden ? ':hidden' : ':shown') + (i.classList.contains('is-mc-last') ? ':last' : ''));
        res[id] = { hostHidden: host.hidden, items, clones: host.querySelectorAll('.promotion[aria-hidden="true"]').length };
      });
      res.zeroRendered = !!document.querySelector('[id$="__zero"] .section--scrolling-promotion');
      res.text = document.body.innerText.includes('T-INVALID') || document.body.innerText.includes('T-OFF') || document.body.innerText.includes('T-EXPIRED') || document.body.innerText.includes('T-BADRANGE');
      return res;
    });
    console.log(label, new Date().toISOString(), JSON.stringify(st));
    return st;
  };
  console.log('status', r.status());
  const s1 = await state('LOAD');
  // pause button
  const btn = p.locator('[id$="__many"] .mc-promo-pause');
  const before = await btn.getAttribute('aria-pressed');
  await btn.focus(); await p.keyboard.press('Enter');
  const after = await btn.getAttribute('aria-pressed');
  const paused = await p.locator('[id$="__many"] scrolling-promotion').evaluate((e) => e.hasAttribute('data-mc-paused') && getComputedStyle(e.querySelector('.promotion--animated') || e).animationPlayState);
  console.log('PAUSE', before, '->', after, 'playState', paused, 'label', await btn.getAttribute('aria-label'));
  await btn.click();
  console.log('PLAY', await btn.getAttribute('aria-pressed'), await btn.getAttribute('aria-label'));
  await p.locator('[id$="__many"]').screenshot({ path: out + '-load.png' });
  // wait for the start boundary
  const wait1 = times.up_epoch * 1000 - Date.now() + 20000; console.log('waiting', Math.round(wait1 / 1000), 's'); if (wait1 > 0) await sleep(wait1);
  const s2 = await state('AFTER-START');
  await p.locator('[id$="__many"]').screenshot({ path: out + '-start.png' });
  const wait2 = times.down_epoch * 1000 - Date.now() + 20000; console.log('waiting', Math.round(wait2 / 1000), 's'); if (wait2 > 0) await sleep(wait2);
  const s3 = await state('AFTER-END');
  console.log('JS errors', JSON.stringify(errors));
  await b.close();
})();
