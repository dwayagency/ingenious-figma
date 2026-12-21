// vreg.js <outDir> — full-page screenshots of key pages at 390 and 1440 on the preview theme (visual regression)
// Animations are frozen and the marquee / sliders hidden so two runs are comparable pixel by pixel.
const { chromium } = require('playwright');
const fs = require('fs');
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const base = 'https://mistercucina-azh6x0ib.myshopify.com'; const Q = 'preview_theme_id=201294348670';
const pages = ['/', '/collections/b2c-cottura', '/collections/b2c-forni', '/products/haier-i-pro-series-3-i-pro-serie-3-lavatrice-carica-frontale-9-kg-classe-a-1400-giri-bianco-direct-motion-refresh-hw90-b14939-it', '/cart', '/search?q=forno', '/pages/marche', '/pages/contact', '/collections', '/pagina-inesistente-404'];
const freeze = `*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}
#preview-bar-iframe,#PBarNextFrameWrapper,#shopify-pc__banner,[data-toggle-spotlight],.scrolling-promotion,.marquee,iframe{visibility:hidden!important}`;
(async () => {
  const b = await chromium.launch();
  for (const w of [390, 1440]) {
    const ctx = await b.newContext({ viewport: { width: w, height: w < 500 ? 844 : 1000 }, reducedMotion: 'reduce' });
    const p = await ctx.newPage();
    await p.goto(base + '/password'); await p.fill('input[type=password]', process.env.MC_STORE_PASSWORD || '');
    await Promise.all([p.waitForNavigation(), p.press('input[type=password]', 'Enter')]);
    for (const path of pages) {
      await p.goto(base + path + (path.includes('?') ? '&' : '?') + Q, { waitUntil: 'load' });
      await p.addStyleTag({ content: freeze });
      await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 80)); } scrollTo(0, 0); });
      await p.waitForTimeout(1500);
      await p.screenshot({ path: `${out}/${path.replace(/[^a-z0-9]+/gi, '_').slice(0, 40)}-${w}.png`, fullPage: true });
      process.stdout.write('.');
    }
    await ctx.close();
  }
  await b.close(); console.log('done');
})();
