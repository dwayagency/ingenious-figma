// kbmenu.js — keyboard, hover, click and mobile checks of the header menus (preview theme)
const { chromium } = require('playwright');
const base = 'https://mistercucina-azh6x0ib.myshopify.com';
const Q = '?preview_theme_id=201294348670';
async function login(p) {
  await p.goto(base + '/password'); await p.fill('input[type=password]', process.env.MC_STORE_PASSWORD || '');
  await Promise.all([p.waitForNavigation(), p.press('input[type=password]', 'Enter')]);
}
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await login(p);
  await p.goto(base + '/' + Q, { waitUntil: 'load' }); await p.waitForTimeout(1500);
  await p.addStyleTag({ content: '#preview-bar-iframe,#PBarNextFrameWrapper,[data-toggle-spotlight]{display:none!important}' });
  const sums = 'header .header__menu > ul > li > details > summary';
  const n = await p.$$eval(sums, (s) => s.map((x) => [x.textContent.trim().replace(/\s+/g, ' ').slice(0, 30), x.getAttribute('aria-expanded'), x.getAttribute('data-link')]));
  console.log('summaries', JSON.stringify(n));
  const state = () => p.evaluate((sel) => [...document.querySelectorAll(sel)].map((x) => (x.parentElement.hasAttribute('open') ? 'O' : '-') + x.getAttribute('aria-expanded')[0]).join(' '), sums);
  const active = () => p.evaluate(() => { const a = document.activeElement; return (a.tagName + ' ' + (a.textContent || '').trim().replace(/\s+/g, ' ')).slice(0, 50); });

  // 1. Tab to the second item (Cottura), focus must not open it
  await p.focus(`header .header__menu > ul > li:nth-child(2) > details > summary`);
  await p.waitForTimeout(400); console.log('focus only        ', await state(), '| url', p.url().replace(base, ''));
  // 2. Enter opens, URL unchanged
  await p.keyboard.press('Enter'); await p.waitForTimeout(900);
  console.log('after Enter       ', await state(), '| url', p.url().replace(base, ''));
  // 3. Tab moves into the panel
  await p.keyboard.press('Tab'); await p.waitForTimeout(200); const t1 = await active();
  await p.keyboard.press('Tab'); await p.waitForTimeout(200); const t2 = await active();
  console.log('Tab x2            ', t1, '||', t2, '|', await state());
  // 4. Escape closes and focus returns to the item
  await p.keyboard.press('Escape'); await p.waitForTimeout(900);
  console.log('after Esc         ', await state(), '| focus', await active());
  // 5. Space opens, Space closes
  await p.keyboard.press(' '); await p.waitForTimeout(900); const s1 = await state();
  await p.keyboard.press(' '); await p.waitForTimeout(900);
  console.log('Space open/close  ', s1, '->', await state(), '| url', p.url().replace(base, ''));
  // 6. "Tutte le categorie" (first item) with Enter, then Tab into its panel
  await p.focus(`header .header__menu > ul > li:nth-child(1) > details > summary`);
  await p.keyboard.press('Enter'); await p.waitForTimeout(900);
  await p.keyboard.press('Tab'); await p.waitForTimeout(200);
  console.log('Tutte le cat.     ', await state(), '| focus', await active());
  await p.keyboard.press('Escape'); await p.waitForTimeout(900);
  // 7. Hover opens, mouse leave closes
  await p.mouse.move(5, 600);
  const box = await p.locator(`header .header__menu > ul > li:nth-child(3) > details > summary`).boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.waitForTimeout(1000);
  const h1 = await state();
  await p.mouse.move(5, 990); await p.waitForTimeout(1200);
  console.log('hover in/out      ', h1, '->', await state());
  // 8. Mouse click navigates to the collection
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.waitForTimeout(400);
  await Promise.all([p.waitForNavigation({ timeout: 10000 }).catch(() => null), p.mouse.click(box.x + box.width / 2, box.y + box.height / 2)]);
  console.log('mouse click url   ', p.url().replace(base, ''));
  console.log('errs', errs);

  // 9. Mobile drawer still opens
  const m = await b.newPage({ viewport: { width: 390, height: 844 } }); const merrs = []; m.on('pageerror', (e) => merrs.push(e.message));
  await login(m); await m.goto(base + '/' + Q, { waitUntil: 'load' }); await m.waitForTimeout(1500);
  const opener = await m.$('header [aria-controls*=enu], header .menu-drawer__toggle, header button[class*=menu], header [data-action=open-menu], header menu-drawer button');
  if (opener) { await opener.click(); await m.waitForTimeout(1200); }
  console.log('mobile drawer', !!opener, await m.evaluate(() => { const d = document.querySelector('menu-drawer, .menu-drawer, [id*=MenuDrawer]'); return d ? (d.className + ' open=' + d.hasAttribute('open') + ' vis=' + (d.getBoundingClientRect().width > 0)) : 'none'; }), 'errs', merrs);
  await m.screenshot({ path: '../kb-mobile.png' });
  await b.close();
})();
