// sweep.js <outJson> <widths csv> <paths csv> [shotDir] — runtime sweep on the preview theme
// For each page × width: status, horizontal overflow + the elements causing it, JS errors, failed
// requests (>= 400, same store or theme assets), Liquid errors, missing translations, visible English UI strings.
const { chromium } = require('playwright');
const fs = require('fs');
const [out, widthsCsv, pathsCsv, shotDir] = process.argv.slice(2);
const widths = widthsCsv.split(',').map(Number);
const paths = pathsCsv.split(',');
const base = 'https://mistercucina-azh6x0ib.myshopify.com';
const Q = 'preview_theme_id=201294348670';
const EN = /\b(Add to cart|Sold out|Continue shopping|Checkout|Subtotal|Remove|You may also like|View all|Your cart|Cart is empty|Read more|Search results|No results|Load more|Sort by|Filter|Quantity|Shipping|Taxes|Log in|Create account|Forgot your password|Sign in|Email address|Password|Submit|Close|Previous|Next|Share|Back to|Product type|Vendor|Regular price|Sale price|Unit price|In stock|Out of stock|Page not found)\b/;
(async () => {
  const b = await chromium.launch();
  const res = [];
  for (const w of widths) {
    const ctx = await b.newContext({ viewport: { width: w, height: w < 500 ? 800 : w < 1100 ? 900 : 1000 } });
    const p = await ctx.newPage();
    await p.goto(base + '/password'); await p.fill('input[type=password]', process.env.MC_STORE_PASSWORD || '');
    await Promise.all([p.waitForNavigation(), p.press('input[type=password]', 'Enter')]);
    for (const path of paths) {
      const errs = []; const fails = [];
      const onErr = (e) => errs.push(e.message.slice(0, 160));
      const onResp = (r) => { const u = r.url(); if (r.status() >= 400 && (u.includes('myshopify.com') || u.includes('/cdn/shop/')) && !u.includes('ShopifySans') && !u.includes('/web-pixels') && !u.includes('monorail')) fails.push(r.status() + ' ' + u.replace(base, '').slice(0, 120)); };
      p.on('pageerror', onErr); p.on('response', onResp);
      let status = 0;
      try {
        const r = await p.goto(base + path + (path.includes('?') ? '&' : '?') + Q, { waitUntil: 'load', timeout: 45000 });
        status = r.status();
        await p.waitForTimeout(1200);
        await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 900) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } scrollTo(0, 0); });
        await p.waitForTimeout(500);
      } catch (e) { errs.push('NAV ' + e.message.slice(0, 100)); }
      const info = await p.evaluate((enSrc) => {
        const EN = new RegExp(enSrc);
        const vw = document.documentElement.clientWidth;
        const over = document.documentElement.scrollWidth > vw + 1;
        const culprits = [];
        if (over) {
          for (const el of document.querySelectorAll('body *')) {
            const r = el.getBoundingClientRect();
            if (r.width && r.right > vw + 1 && getComputedStyle(el).position !== 'fixed') {
              let hidden = false; for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) { const cs = getComputedStyle(a); if (/(hidden|auto|scroll|clip)/.test(cs.overflowX)) { hidden = true; break; } }
              if (!hidden) culprits.push((el.tagName + '.' + [...el.classList].slice(0, 2).join('.') + '#' + (el.id || '').slice(0, 30) + ' r=' + Math.round(r.right)).slice(0, 110));
            }
            if (culprits.length > 5) break;
          }
        }
        const html = document.body.innerHTML;
        const en = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const n = walker.currentNode; const t = n.textContent.trim(); if (!t || t.length > 80) continue;
          const el = n.parentElement; if (!el || el.closest('script,style,noscript,template,[hidden],.visually-hidden,svg')) continue;
          const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
          if (EN.test(t) && !en.includes(t)) en.push(t.slice(0, 50));
        }
        return { over, culprits, liquid: (html.match(/Liquid (error|syntax error)[^<]{0,80}/) || [''])[0], missing: (html.match(/translation missing[^<]{0,60}/i) || [''])[0], en: en.slice(0, 8), title: document.title.slice(0, 50) };
      }, EN.source).catch((e) => ({ evalErr: e.message.slice(0, 80) }));
      if (shotDir && (w === 390 || w === 1440 || w === 1920)) {
        fs.mkdirSync(shotDir, { recursive: true });
        await p.screenshot({ path: `${shotDir}/${path.replace(/[^a-z0-9]+/gi, '_').slice(0, 50)}-${w}.png`, fullPage: false }).catch(() => {});
      }
      p.off('pageerror', onErr); p.off('response', onResp);
      res.push({ w, path, status, ...info, errs, fails: [...new Set(fails)].slice(0, 6) });
      process.stdout.write('.');
    }
    await ctx.close();
  }
  fs.writeFileSync(out, JSON.stringify(res, null, 1));
  await b.close();
  console.log('\nwritten', res.length);
})();
