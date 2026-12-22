// Phase 2 checks on the preview theme (temporary template ?view=mc-test2, page templates via ?view=, home)
const { chromium } = require('playwright'); const fs = require('fs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = 'https://mistercucina-azh6x0ib.myshopify.com', Q = 'preview_theme_id=201294348670';
const results = []; const ok = (n, c, i = '') => { results.push({ name: n, pass: !!c, info: i }); console.log(c ? 'PASS' : 'FAIL', n, i); };
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(BASE + '/password'); if (await p.locator('input[type=password]').count()) { await p.fill('input[type=password]', process.env.MC_STORE_PASSWORD); await Promise.all([p.waitForNavigation(), p.press('input[type=password]', 'Enter')]); }
  const go = async (path) => { await sleep(20000); const r = await p.goto(BASE + path + (path.includes('?') ? '&' : '?') + Q, { waitUntil: 'load' }); await p.waitForTimeout(2000); return r.status(); };
  // server-side helpers
  await sleep(5000);
  const sec = await p.evaluate(async (q) => (await fetch('/?section_id=mc-zz-p2&' + q)).text(), Q);
  const rows = Object.fromEntries([...sec.matchAll(/<p>([^=<]+)=([^<]*)<\/p>/g)].map((m) => [m[1], m[2]]));
  ok('D10 links: published privacy kept, missing policies and draft pages hidden', rows['/policies/privacy-policy'] === '' && rows['/policies/terms-of-service'] === 'true' && rows['/policies/refund-policy'] === 'true' && rows['/pages/faq'] === 'true' && rows['/pages/chi-siamo'] === 'true', JSON.stringify(rows));
  ok('D11 blog with zero articles: link hidden', rows['/blogs/news'] === 'true' && rows['blog-count'] === '0');
  ok('D12 no metafield → no "da X €"', rows['from-price-cottura'] === '[]', rows['from-price-cottura']);
  // newsletter promo + blog
  ok('test template status', (await go('/?view=mc-test2')) === 200);
  const nl = await p.evaluate(() => { const g = (id) => document.querySelector(`[id$="__${id}"]`); const t = (id) => g(id)?.querySelector('.mc-newsletter-promo')?.textContent.trim() || null; return { on: t('nl_on'), zero: t('nl_zero'), off: t('nl_off'), blog: !!g('blog')?.querySelector('.section'), blogText: (g('blog')?.innerText || '').trim().slice(0, 40) }; });
  ok('D06 newsletter promo on (10%)', nl.on === 'Iscriviti e ricevi il 10% di sconto', nl.on);
  ok('D06 promo on with 0% / promo off → nothing', nl.zero === null && nl.off === null, JSON.stringify(nl));
  ok('D11 featured blog with zero articles → not rendered', !nl.blog && nl.blogText === '', nl.blogText);
  const form = await p.evaluate(() => { const i = document.querySelector('[id$="__nl_on"] input[type="email"]'); return { type: i?.type, required: i?.required, privacy: [...document.querySelectorAll('[id$="__nl_on"] a')].map((a) => a.getAttribute('href')).filter((h) => /policies/.test(h)) }; });
  await p.fill('[id$="__nl_on"] input[type="email"]', 'non-una-email');
  const invalid = await p.evaluate(() => { const i = document.querySelector('[id$="__nl_on"] input[type="email"]'); return { valid: i.checkValidity(), msg: i.validationMessage }; });
  ok('D07 newsletter: email field validated before sending, privacy link valid', form.type === 'email' && form.required && !invalid.valid && form.privacy.includes('/policies/privacy-policy'), JSON.stringify({ form, invalid }));
  // home
  ok('home status', (await go('/')) === 200);
  const html = await p.content(); const text = await p.evaluate(() => document.body.innerText);
  ok('D04 no demo reviews (6 names), no "Acquisto verificato", no static score', !/Giulia R|Marco D|Laura M|Paolo S|Anna B|Luca F|Acquisto verificato|(^|\s)4,8(\s|\/|$)/.test(text), '');
  ok('D04 no reviews in JSON-LD', !/aggregateRating|"review"/.test(html));
  ok('D07 no "-10%"/"fino al" newsletter promo and no CUCINA30', !/fino al -10|CUCINA30/.test(html));
  ok('D11 home: no blog section, footer without Blog link', !(await p.$('[id$="__blog"] .section')) && !(await p.$('.footer a[href*="/blogs/news"]')));
  const reparti = await p.evaluate(() => [...document.querySelectorAll('[id$="__reparti"] .collection-item p')].map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
  ok('D12 reparti: count only, no "da X €" without a fresh value', reparti.length > 0 && reparti.every((t) => !/da \d/.test(t)), JSON.stringify(reparti));
  // page templates on an existing page (no new store data): ?view=
  for (const v of ['spedizioni', 'chi-siamo', 'faq', 'info']) {
    ok(`page.${v} status`, (await go('/pages/contact?view=' + v)) === 200);
    const pg = await p.evaluate(() => ({ h1: document.querySelectorAll('main h1, #MainContent h1').length, crumbs: !!document.querySelector('nav[aria-label*="readcrumb"], .breadcrumbs'), text: document.querySelector('main')?.innerText || '' }));
    const bad = /Klarna|dipende dalla categoria|sempre originali|dal carrello o dalla pagina|Resi entro 14|Lun–Ven/.test(pg.text);
    ok(`D10 page.${v}: one H1, breadcrumb, no unverified claims`, pg.h1 === 1 && pg.crumbs && !bad, JSON.stringify({ h1: pg.h1, crumbs: pg.crumbs }));
    if (v === 'spedizioni') ok('D29 strings on the shipping page', /Disponibile - consegna in 3\/5 giorni lavorativi/.test(pg.text) && /Su ordinazione - circa 30 giorni/.test(pg.text) && /Prodotto fuori produzione/.test(pg.text));
  }
  ok('no JS errors', errors.length === 0, JSON.stringify(errors));
  fs.writeFileSync(process.argv[2], JSON.stringify(results, null, 1)); console.log('PASS', results.filter((r) => r.pass).length, '/', results.length);
  await b.close();
})();
