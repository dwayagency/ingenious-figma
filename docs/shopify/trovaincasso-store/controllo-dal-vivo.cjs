// Live check of the Trovaincasso storefront. Password only from TI_STORE_PASSWORD, never printed.
// NODE_PATH=$(npm root -g) node controllo-dal-vivo.cjs <output folder>
const { chromium } = require('playwright');
const B = 'https://trovaincasso-4v2pimfm.myshopify.com';
const OUT = process.argv[2] || '.';
const PAGES = [
  ['home', '/'], ['cappe', '/collections/b2c-cappe'], ['cottura', '/collections/b2c-cottura'],
  ['forni', '/collections/b2c-forni'], ['marche', '/pages/marche'],
  ['scheda', '/products/hisense-bi611a8b-77-l-nero'], ['ricerca', '/search?q=forno&type=product'], ['carrello', '/cart'],
];
(async () => {
  if (!process.env.TI_STORE_PASSWORD) { console.log('TI_STORE_PASSWORD is not set'); process.exit(1); }
  const browser = await chromium.launch();
  const context = await browser.newContext();
  const login = await context.newPage();
  await login.goto(B + '/password');
  await login.evaluate(() => document.querySelectorAll('details, dialog, [hidden]').forEach((e) => { e.hidden = false; e.open = true; }));
  await login.locator('input[type="password"]').first().fill(process.env.TI_STORE_PASSWORD, { force: true });
  await Promise.all([login.waitForLoadState('load'), login.locator('input[type="password"]').first().press('Enter')]);
  await login.waitForTimeout(2500);
  if (login.url().includes('/password')) { console.log('password refused'); process.exit(1); }
  const state = await context.storageState();
  for (const width of [1440, 390]) {
    const ctx = await browser.newContext({ storageState: state, viewport: { width, height: 900 } });
    await Promise.all(PAGES.map(async ([name, path]) => {
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message.slice(0, 160)));
      page.on('response', (r) => { if (r.status() >= 400 && r.url().includes('trovaincasso')) errors.push(r.status() + ' ' + r.url().slice(0, 120)); });
      const res = await page.goto(B + path, { waitUntil: 'load', timeout: 45000 });
      await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 80)); } scrollTo(0, 0); });
      await page.waitForTimeout(800);
      const info = await page.evaluate(() => ({
        over: document.documentElement.scrollWidth - innerWidth,
        liquid: (document.body.innerText.match(/Liquid error[^\n]*|Translation missing[^\n]*/gi) || []).slice(0, 5),
        ttfb: Math.round(performance.getEntriesByType('navigation')[0].responseStart),
      }));
      console.log(width, name, res.status(), JSON.stringify(info), errors.slice(0, 5));
      await page.screenshot({ path: `${OUT}/${name}-${width}.png`, fullPage: true });
      await page.close();
    }));
    await ctx.close();
  }
  await browser.close();
})();
