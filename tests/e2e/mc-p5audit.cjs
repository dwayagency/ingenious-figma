const { chromium } = require('playwright'); const fs = require('fs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = 'https://mistercucina-azh6x0ib.myshopify.com', Q = 'preview_theme_id=201294348670', OUT = process.argv[2];
const W = [360, 390, 768, 1024, 1440, 1920];
const PAGES = [
  ['home', '/'], ['collezione', '/collections/b2c-freddo'], ['prodotto', '/products/hisense-gm773xf-piano-cottura-acciaio-inox-da-incasso-71-cm-gas-5-fornelloi'],
  ['ricerca', '/search?q=frigorifero'], ['blog', '/blogs/news'], ['pagina-info', '/pages/contact'], ['carrello-vuoto', '/cart'], ['404', '/pages/non-esiste-xyz'],
];
const report = { pages: {} };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  let errors = []; p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text().slice(0, 160)));
  const bad = []; p.on('response', (r) => { if (r.status() >= 400 && r.status() !== 429 && !/monorail|analytics|web-pixels/.test(r.url())) bad.push(r.status() + ' ' + r.url().slice(0, 140)); });
  await p.goto(BASE + '/password'); if (await p.locator('input[type=password]').count()) { await p.fill('input[type=password]', process.env.MC_STORE_PASSWORD); await Promise.all([p.waitForNavigation(), p.press('input[type=password]', 'Enter')]); }
  const go = async (path) => { let st = 0; for (let i = 0; i < 4; i++) { await sleep(i ? 90000 : 25000); const r = await p.goto(BASE + path + (path.includes('?') ? '&' : '?') + Q, { waitUntil: 'load' }); st = r.status(); if (st !== 429) break; console.log('429 retry', path); } await p.waitForTimeout(3000); return st; };
  const seo = () => p.evaluate(() => ({
    title: document.title, h1: [...document.querySelectorAll('h1')].map((h) => h.textContent.trim().slice(0, 60)),
    description: document.querySelector('meta[name="description"]')?.content?.slice(0, 120) || null,
    canonical: document.querySelector('link[rel="canonical"]')?.href || null, robots: document.querySelector('meta[name="robots"]')?.content || null,
    jsonld: [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => { try { const j = JSON.parse(s.textContent); return [].concat(j).map((x) => x['@type']).join('+'); } catch (e) { return 'INVALID'; } }),
    breadcrumb: !!document.querySelector('nav[aria-label*="readcrumb" i], .breadcrumb, .breadcrumbs'),
    demo: /Giulia|Acquisto verificato|fino al -10%|CUCINA30|da 299 €|da 1\.499 €/.test(document.body.innerText),
  }));
  for (const [name, path] of PAGES) {
    errors = []; bad.length = 0;
    await p.setViewportSize({ width: 1440, height: 900 });
    const status = await go(path);
    const r = { status, seo: await seo(), widths: {} };
    for (const w of W) {
      await p.setViewportSize({ width: w, height: w < 768 ? 844 : 900 }); await p.waitForTimeout(900);
      r.widths[w] = await p.evaluate(() => ({ overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth, brokenImgs: [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.getAttribute('src')).length }));
      if ([390, 1440].includes(w) || name === 'home') await p.screenshot({ path: `${OUT}/${name}-${w}.png`, fullPage: false });
    }
    r.errors = [...new Set(errors)]; r.failedRequests = [...new Set(bad)];
    report.pages[name] = r; console.log(name, status, JSON.stringify(r.seo).slice(0, 200), 'overflow', Object.values(r.widths).map((x) => x.overflowX).join(','), 'err', r.errors.length);
  }
  // keyboard: mobile menu opens and Escape closes, focus returns; reduced motion
  await p.setViewportSize({ width: 390, height: 844 }); await go('/');
  const menuBtn = p.locator('[aria-controls*="menu" i], .header__icon--menu, [data-drawer-toggle], button[aria-label*="menu" i]').first();
  if (await menuBtn.count()) {
    await menuBtn.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(800); await p.screenshot({ path: `${OUT}/menu-aperto-390.png` });
    const opened = await p.evaluate(() => !!document.querySelector('[open], .is-open, [aria-expanded="true"]'));
    await p.keyboard.press('Escape'); await p.waitForTimeout(600);
    const closed = await p.evaluate(() => !document.querySelector('menu-drawer[open], .menu-drawer.is-open, details[open] > .menu-drawer'));
    report.keyboardMenu = { opened, closedOnEscape: closed, focusAfter: await p.evaluate(() => document.activeElement?.outerHTML.slice(0, 90)) };
  }
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.hover('header nav a, .header__menu-item, .menu__item').catch(() => {}); await p.waitForTimeout(800); await p.screenshot({ path: `${OUT}/menu-aperto-1440.png` });
  // full cart + drawer
  await p.evaluate(() => fetch('/cart/add.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: [{ id: 0 }] }) })).catch(() => {});
  fs.writeFileSync(`${OUT}/p5audit.json`, JSON.stringify(report, null, 1));
  await b.close();
})();
