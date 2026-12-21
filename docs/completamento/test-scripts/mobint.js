// mobint.js — mobile interactions on the preview theme: menu drawer (open, Escape, overlay, scroll lock,
// submenu + back), filters drawer, predictive search, landscape phone.
const { chromium } = require('playwright');
const base = 'https://mistercucina-azh6x0ib.myshopify.com'; const Q = '?preview_theme_id=201294348670';
async function login(p) { await p.goto(base + '/password'); await p.fill('input[type=password]', process.env.MC_STORE_PASSWORD || ''); await Promise.all([p.waitForNavigation(), p.press('input[type=password]', 'Enter')]); }
(async () => {
  const b = await chromium.launch(); const out = {};
  for (const [w, h, label] of [[390, 844, 'portrait'], [844, 390, 'landscape']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await login(p);
    await p.goto(base + '/' + Q, { waitUntil: 'load' }); await p.waitForTimeout(1200);
    await p.addStyleTag({ content: '#preview-bar-iframe,#PBarNextFrameWrapper,#shopify-pc__banner,[data-toggle-spotlight]{display:none!important}' });
    const r = {};
    const drawerOpen = () => p.evaluate(() => { const d = document.querySelector('menu-drawer'); return !!d && (d.hasAttribute('open') || d.classList.contains('active') || d.getAttribute('aria-hidden') === 'false'); });
    const locked = () => p.evaluate(() => getComputedStyle(document.body).overflow + '/' + getComputedStyle(document.documentElement).overflow);
    const opener = p.locator('header [aria-controls="MenuDrawer"], header menu-drawer-toggle, header .header__icon--menu, header button[aria-controls*="enu"]').first();
    if (await opener.count()) {
      await opener.click(); await p.waitForTimeout(900);
      r.menuOpen = await drawerOpen(); r.scrollLock = await locked();
      // open a submenu then go back
      const sub = p.locator('menu-drawer details[is="menu-drawer-details"] > summary').first();
      if (await sub.count()) { await sub.click(); await p.waitForTimeout(700); r.submenuOpen = await p.evaluate(() => !!document.querySelector('menu-drawer details[open]')); }
      await p.keyboard.press('Escape'); await p.waitForTimeout(900);
      r.afterEscape = await drawerOpen();
      if (r.afterEscape) { await p.keyboard.press('Escape'); await p.waitForTimeout(900); r.afterEscape2 = await drawerOpen(); }
      await opener.click(); await p.waitForTimeout(900);
      await p.mouse.click(w - 10, Math.round(h / 2)); await p.waitForTimeout(900);
      r.afterOverlayClick = await drawerOpen(); r.scrollAfterClose = await locked();
    } else r.menuOpener = 'not found';
    // predictive search
    const input = p.locator('header input[type="search"], header input[name="q"]').first();
    if (await input.count() && await input.isVisible()) {
      await input.click(); await input.fill('forno'); await p.waitForTimeout(2500);
      r.predictive = await p.evaluate(() => { const res = document.querySelector('predictive-search [id*="predictive-search-results"], .predictive-search__results, #predictive-search-results'); return res ? res.innerText.replace(/\s+/g, ' ').slice(0, 60) : 'no panel'; });
      await p.keyboard.press('Escape');
    }
    // filters drawer on a collection
    await p.goto(base + '/collections/b2c-forni' + Q, { waitUntil: 'load' }); await p.waitForTimeout(1200);
    const ft = p.locator('button[is="facet-toggler"], [aria-controls*="Facet"]').first();
    if (await ft.count() && await ft.isVisible()) {
      await ft.click(); await p.waitForTimeout(1000);
      r.filtersOpen = await p.evaluate(() => { const d = document.querySelector('#FacetFiltersContainer, facet-drawer, .facets-drawer'); return d ? getComputedStyle(d).visibility + ' w=' + Math.round(d.getBoundingClientRect().width) : 'none'; });
      await p.keyboard.press('Escape'); await p.waitForTimeout(800);
      r.filtersAfterEsc = await p.evaluate(() => { const d = document.querySelector('#FacetFiltersContainer, facet-drawer, .facets-drawer'); return d ? getComputedStyle(d).visibility : 'none'; });
    } else r.filters = 'toggle not visible';
    r.hscroll = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    r.errs = errs; out[label] = r;
    await p.screenshot({ path: `../mob-${label}.png` });
    await ctx.close();
  }
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})();
