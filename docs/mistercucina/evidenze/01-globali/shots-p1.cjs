// shots-p1.cjs <outdir> [paths...]: full-page captures at 390 and 1920 on the preview theme, spaced for the rate limit
const { chromium } = require('playwright');
const fs = require('fs');
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const base = 'https://mistercucina-azh6x0ib.myshopify.com';
const pages = process.argv.slice(3).length ? process.argv.slice(3) : ['/', '/collections/b2c-forni', '/products/de-longhi-slm-7-ppp-ed-forno-59-l-acciaio-inox', '/cart'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const GAP = Number(process.env.GAP || 60000);
(async () => {
  const b = await chromium.launch();
  for (const w of [1920, 390]) {
    const ctx = await b.newContext({ viewport: { width: w, height: w < 500 ? 844 : 1080 }, reducedMotion: 'reduce' });
    const p = await ctx.newPage();
    await p.goto(base + '/password'); if (await p.locator('input[type=password]').count()) { await p.fill('input[type=password]', process.env.MC_STORE_PASSWORD || ''); await Promise.all([p.waitForNavigation(), p.press('input[type=password]', 'Enter')]); }
    for (const path of pages) {
      await sleep(GAP);
      const r = await p.goto(base + path + (path.includes('?') ? '&' : '?') + 'preview_theme_id=201294348670', { waitUntil: 'load' });
      const name = (path === '/' ? 'home' : path.split('/').filter(Boolean)[0]) + '-' + w;
      console.log(name, r.status());
      if (r.status() !== 200) continue;
      await p.addStyleTag({ content: '#preview-bar-iframe,#PBarNextFrameWrapper,#shopify-pc__banner{display:none!important}' });
      await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } scrollTo(0, 0); });
      await p.waitForTimeout(1500);
      await p.screenshot({ path: `${out}/${name}.png`, fullPage: true });
    }
    await ctx.close();
  }
  await b.close(); console.log('done');
})();
