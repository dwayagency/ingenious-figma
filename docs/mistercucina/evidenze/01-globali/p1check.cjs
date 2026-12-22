// Functional checks of phase 1 on the preview theme (home 1920/390, contact page, offers drawer, search)
const { chromium } = require('playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = 'https://mistercucina-azh6x0ib.myshopify.com', Q = 'preview_theme_id=201294348670';
const results = []; const ok = (name, cond, info = '') => { results.push({ name, pass: !!cond, info }); console.log(cond ? 'PASS' : 'FAIL', name, info); };
(async () => {
  const b = await chromium.launch();
  async function session(w, h, mobile) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile });
    const p = await ctx.newPage(); p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message));
    await p.goto(BASE + '/password'); if (await p.locator('input[type=password]').count()) { await p.fill('input[type=password]', process.env.MC_STORE_PASSWORD); await Promise.all([p.waitForNavigation(), p.press('input[type=password]', 'Enter')]); }
    return p;
  }
  const go = async (p, path) => { await sleep(20000); const r = await p.goto(BASE + path + (path.includes('?') ? '&' : '?') + Q, { waitUntil: 'load' }); await p.waitForTimeout(2500); return r.status(); };

  // ---------- desktop home
  const d = await session(1920, 1080, false);
  ok('home 1920 status', (await go(d, '/')) === 200);
  const promo = await d.evaluate(() => {
    const host = document.querySelector('[data-mc-sched-host="promo"]');
    const orig = host?.querySelector('.promotion:not([aria-hidden="true"])');
    return { visible: host && !host.hidden, items: orig ? [...orig.querySelectorAll(':scope > .promotion__item')].filter((i) => !i.hidden).map((i) => i.innerText.replace(/\s+/g, ' ').trim()) : [], seps: orig ? orig.querySelectorAll('.promotion__sep').length : 0, pause: !!host?.querySelector('.mc-promo-pause') };
  });
  ok('D05 promo bar: 3 messages, separator after each, pause button', promo.visible && promo.items.length === 3 && promo.seps === 3 && promo.pause, JSON.stringify(promo.items));
  const body = await d.evaluate(() => document.body.innerText);
  ok('D05 no demo promos (Bosch -50%, Black Week, free extension)', !/Bosch -50|Black Week|Estensione garanzia 1 anno gratuita/i.test(body));
  ok('D08 no CUCINA30 anywhere on the home', !(await d.content()).includes('CUCINA30'));
  const top = await d.evaluate(() => [...document.querySelectorAll('.topbar__menu a')].map((a) => a.textContent.trim() + '→' + new URL(a.href).pathname));
  ok('D02 topbar links (shared menu not changed yet)', top.length > 0, JSON.stringify(top));
  const socials = await d.evaluate(() => [...document.querySelectorAll('.topbar .social__link')].map((a) => a.querySelector('.visually-hidden')?.textContent.trim() + '|' + a.getAttribute('href')));
  ok('D03 header socials only with a valid URL (Facebook, Instagram)', socials.length === 2 && socials.every((s) => /\|https:\/\//.test(s)), JSON.stringify(socials));
  const fsoc = await d.evaluate(() => [...document.querySelectorAll('.footer .social__link')].map((a) => a.getAttribute('href')));
  ok('D03 footer socials: valid URLs only, no empty href', fsoc.every((h) => /^https:\/\//.test(h)), JSON.stringify(fsoc));
  const widget = await d.evaluate(() => ({ slots: document.querySelectorAll('[data-mc-widget]').length, empty: document.querySelectorAll('.mc-topbar-widget--empty').length }));
  ok('D04 empty Feedaty block: no slot, no placeholder, no space', widget.slots === 0 && widget.empty === 0, JSON.stringify(widget));
  const offers = await d.evaluate(() => {
    const drawer = document.querySelector('[data-mc-offers]'); const teaser = document.querySelector('[data-toggle-spotlight]');
    return { items: drawer ? [...drawer.querySelectorAll('.spotlight__item')].filter((i) => !i.hidden).map((i) => i.querySelector('.spotlight__item-heading')?.textContent.trim()) : null,
      counts: drawer ? [...drawer.querySelectorAll('[data-mc-offer-count]')].map((e) => e.textContent) : [], badge: teaser?.querySelector('[data-mc-offer-count]')?.textContent, teaserShown: teaser ? getComputedStyle(teaser).display !== 'none' : false };
  });
  ok('D07 offers: 2 manual offers, counts match, tab shown', offers.items?.length === 2 && offers.badge === '2' && offers.counts.every((c) => c === '2') && offers.teaserShown, JSON.stringify(offers));
  // open / close the drawer from the keyboard
  await d.locator('[data-toggle-spotlight]').focus(); await d.keyboard.press('Enter'); await d.waitForTimeout(800);
  const opened = await d.evaluate(() => document.querySelector('[data-mc-offers]')?.hasAttribute('open'));
  await d.keyboard.press('Escape'); await d.waitForTimeout(800);
  const closed = await d.evaluate(() => !document.querySelector('[data-mc-offers]')?.hasAttribute('open'));
  const closeLabel = await d.evaluate(() => document.querySelector('[data-mc-offers] .drawer__close-btn')?.getAttribute('aria-label'));
  ok('D07 drawer opens with Enter and closes with Escape; close button labelled', opened && closed && !!closeLabel, `${opened}/${closed}/${closeLabel}`);
  // zero offers live: simulate the end of both windows in the page (JS path used at a real boundary)
  const zero = await d.evaluate(() => {
    document.querySelectorAll('[data-mc-offers] .spotlight__item').forEach((i) => i.setAttribute('data-mc-end', String(Math.floor(Date.now() / 1000) - 1)));
    document.dispatchEvent(new CustomEvent('shopify:section:load'));
    const t = document.querySelector('[data-toggle-spotlight]');
    return { badge: t.querySelector('[data-mc-offer-count]').textContent, display: getComputedStyle(t).display };
  });
  ok('D07 at zero visible offers the tab disappears', zero.badge === '0' && zero.display === 'none', JSON.stringify(zero));
  const contacts = await d.evaluate(() => {
    const sec = document.querySelector('[id$="__contatti"]'); if (!sec) return null;
    const cols = [...sec.querySelectorAll('.multicolumn-card-wrapper')].map((c) => c.innerText.replace(/\s+/g, ' ').trim() + ' ' + [...c.querySelectorAll('a')].map((a) => a.getAttribute('href')).join(' '));
    return { cols, xl: getComputedStyle(sec.querySelector('.section') || sec).getPropertyValue('--f-columns-xl').trim() };
  });
  ok('D09 contacts: only verified data, adaptive grid', contacts && contacts.cols.length === 2 && contacts.xl === '2' && contacts.cols.some((c) => c.includes('mailto:clienti@mistercucina.it')) && contacts.cols.some((c) => c.includes('google.com/maps')), JSON.stringify(contacts));
  ok('D09 no info@mistercucina.com, no demo hours', !(await d.content()).includes('info@mistercucina') && !body.includes('9:00–18:00'));
  const brand = await d.evaluate(() => { const a = document.querySelector('.footer a[href$="/pages/marche"]'); return a && getComputedStyle(a).color; });
  ok('D02 "I nostri brand" in the footer, orange', brand === 'rgb(202, 68, 46)', brand);
  const cart = await d.evaluate(() => { const c = document.querySelector('.header__icon--cart, [href$="/cart"].header__icon, cart-count, .cart-count'); const btn = document.querySelector('.header a[href$="/cart"], .header button[aria-controls*="Cart"], .header [data-cart-icon]'); const b = btn?.getBoundingClientRect(); return { w: b && Math.round(b.width), h: b && Math.round(b.height), bg: btn && getComputedStyle(btn).backgroundColor }; });
  ok('kept: cart circle 48 px', cart.w === 48 && cart.h === 48, JSON.stringify(cart));
  const market = await d.evaluate(() => (document.querySelector('.footer .mc-market-label, .footer localization-form, .footer .country-selector')?.innerText || '').replace(/\s+/g, ' ').trim());
  ok('kept: single market "Italia (EUR €)"', /Italia \(EUR €\)/.test(market), market);
  const year = await d.evaluate(() => document.querySelector('.footer__copyright')?.innerText || '');
  ok('kept: copyright with the current year', year.includes(String(new Date().getFullYear())), year.replace(/\s+/g, ' ').slice(0, 80));
  // D01 search desktop
  const search = await d.evaluate(() => { const i = document.querySelector('.header input[type="search"]'); const box = i?.closest('form')?.getBoundingClientRect(); return { ph: i?.getAttribute('placeholder'), w: box && Math.round(box.width), cat: !!i?.closest('form')?.querySelector('select, [data-search-category], .search-category, details') }; });
  ok('D01 desktop search: exact text, ~700 px, category picker', search.ph === 'Cerca forni, frigoriferi, cappe…' && search.w >= 690 && search.w <= 710 && search.cat, JSON.stringify(search));
  await d.locator('.header input[type="search"]').first().click(); await d.keyboard.type('forno', { delay: 60 }); await d.waitForTimeout(3500);
  const pred = await d.evaluate(() => { const r = document.querySelector('predictive-search, .predictive-search'); return { open: !!r && (r.hasAttribute('open') || r.getAttribute('aria-expanded') === 'true' || !!r.querySelector('[role="option"], .predictive-search__item, li a')), items: r ? r.querySelectorAll('a[href*="/products/"]').length : 0 }; });
  await d.keyboard.press('ArrowDown'); await d.waitForTimeout(300);
  const focusInList = await d.evaluate(() => !!document.activeElement?.closest('predictive-search, .predictive-search, [role="listbox"]') || document.querySelector('[aria-selected="true"]') !== null);
  await d.keyboard.press('Escape'); await d.waitForTimeout(600);
  const closedPred = await d.evaluate(() => { const r = document.querySelector('predictive-search, .predictive-search'); return !r || !(r.hasAttribute('open') || r.getAttribute('aria-expanded') === 'true'); });
  ok('D01 predictive search: results, arrow key, Escape closes', pred.items > 0 && focusInList && closedPred, JSON.stringify({ pred, focusInList, closedPred }));
  await d.locator('.header input[type="search"]').first().fill(''); await d.locator('.header input[type="search"]').first().type('zzqxwvt', { delay: 40 }); await d.waitForTimeout(3500);
  const empty = await d.evaluate(() => (document.querySelector('predictive-search, .predictive-search')?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 120));
  ok('D01 predictive search: empty results message', empty.length > 0, empty);
  // viewport change 1920 -> 390 on the same page
  await d.setViewportSize({ width: 390, height: 844 }); await d.waitForTimeout(1200);
  const vp = await d.evaluate(() => ({ hscroll: document.documentElement.scrollWidth > innerWidth + 1 }));
  ok('D01 viewport change 1920 → 390 without horizontal scroll', !vp.hscroll);
  ok('no JS errors (desktop)', d.errors.length === 0, JSON.stringify(d.errors));
  await d.context().close();

  // ---------- mobile home
  const m = await session(390, 844, true);
  ok('home 390 status', (await go(m, '/')) === 200);
  const mh = await m.evaluate(() => {
    const logo = document.querySelector('.header__logo')?.getBoundingClientRect();
    const input = [...document.querySelectorAll('.header input[type="search"]')].find((i) => i.offsetParent);
    const form = input?.closest('form');
    const menuBtn = [...document.querySelectorAll('.header .menu-drawer-button, .header [aria-controls*="MenuDrawer"]')].find((e) => e.offsetParent)?.getBoundingClientRect();
    const searchBtn = [...document.querySelectorAll('.header .mc-search-focus, .header .search-drawer-button')].find((e) => e.offsetParent)?.getBoundingClientRect();
    return { logoCenter: logo && Math.round(logo.left + logo.width / 2), ph: input?.getAttribute('placeholder'), radius: form && getComputedStyle(input.closest('.search__input-wrap, .field, form')).borderRadius, select: !!form?.querySelector('select:not([hidden])') && !!form.querySelector('select').offsetParent, menuLeft: menuBtn && Math.round(menuBtn.left), searchLeft: searchBtn && Math.round(searchBtn.left) };
  });
  ok('D01 mobile: logo centred, menu + search icon on the left, pill without category', Math.abs(mh.logoCenter - 195) <= 6 && mh.menuLeft < 120 && mh.searchLeft < 120 && mh.ph === 'Cerca forni, frigoriferi, cappe…' && !mh.select, JSON.stringify(mh));
  const mf = await m.evaluate(() => { const f = document.querySelector('.footer'); const acc = f?.querySelectorAll('details, .accordion, [data-accordion]').length; const nl = document.querySelector('.footer .newsletter, .footer [class*="newsletter"]'); return { bg: f && getComputedStyle(f).backgroundColor, acc, nlBg: nl && getComputedStyle(nl).backgroundColor }; });
  ok('kept: mobile footer navy with accordions, orange newsletter box', mf.bg === 'rgb(27, 33, 64)' && mf.acc > 0, JSON.stringify(mf));
  ok('no JS errors (mobile)', m.errors.length === 0, JSON.stringify(m.errors));
  // contact page
  ok('contact page status', (await go(m, '/pages/contact')) === 200);
  const cp = await m.content();
  ok('D09 contact page: clienti@mistercucina.it, no info@, no demo hours', cp.includes('clienti@mistercucina.it') && !cp.includes('info@mistercucina') && !cp.includes('9:00–18:00'));
  await m.context().close();
  await b.close();
  require('fs').writeFileSync(process.argv[2], JSON.stringify(results, null, 1));
  console.log('PASS', results.filter((r) => r.pass).length, '/', results.length);
})();
