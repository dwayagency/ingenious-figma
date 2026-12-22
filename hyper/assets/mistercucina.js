/**
 * MisterCucina · behaviour added to the Hyper theme.
 *
 * - Garanzia+ box ([data-mc-warranty]) and PDP add-ons: services and Garanzia+ are added after the product
 *   with the properties "Abbinato a" / "_mc_parent"; orphan add-ons leave the cart with their product.
 * - "Marche" page: brand search and letter index ([data-mc-brands-page]).
 * - Home hero layout, search focus, offer expiry, comparison table, product page "Confronta".
 *
 * Everything is delegated or initialised per root, and re-initialised on theme editor section loads.
 * (The Horizon-era code — carousels, tabs, mega menu, mobile menu, load more, legacy compare… — was removed
 * on 2026-12-21: Hyper provides those natively. See docs/01-ARCHITECTURE.md.)
 */

const initialised = new WeakSet();


/** @param {HTMLElement} root */
function initWarranty(root) {
  const button = root.querySelector('.mc-warranty__add');
  const sync = () => {
    const selected = root.querySelector('input[type="radio"]:checked');
    if (button instanceof HTMLButtonElement) button.disabled = selected instanceof HTMLInputElement && selected.value === 'legal';
  };
  root.addEventListener('change', sync);
  sync();
}

/* ------------------------------------------------------------------ */
/* Add to cart                                                         */
/* ------------------------------------------------------------------ */

const root = () => window.Shopify?.routes?.root || '/';


/**
 * Adds variants to the cart and asks Hyper to refresh the drawer, cart page and count.
 * @param {HTMLElement} source - Element the event is dispatched from
 * @param {Array<{id: number, quantity: number, properties?: Record<string, string>}>} items
 */
async function addToCart(source, items) {
  try {
    const addUrl = window.FoxTheme?.routes?.cart_add_url || `${root()}cart/add.js`;
    const response = await fetch(addUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ items }),
    });
    const data = await response.json();
    if (!response.ok || data.status) {
      source.dispatchEvent(new CustomEvent('mc:cart-error', { bubbles: true, detail: data }));
      return false;
    }

    const cart = window.FoxTheme?.storefrontActions?.refreshCart
      ? await window.FoxTheme.storefrontActions.refreshCart()
      : await fetch(`${root()}cart.js`, { headers: { Accept: 'application/json' } }).then((r) => r.json());

    if (window.FoxTheme?.storefrontActions?.openCart) {
      await window.FoxTheme.storefrontActions.openCart();
    } else {
      document.querySelector('cart-drawer')?.show?.();
    }
    return true;
  } catch (error) {
    source.dispatchEvent(
      new CustomEvent('mc:cart-error', { bubbles: true, detail: { message: String(error?.message || error) } })
    );
    return false;
  }
}


/* ------------------------------------------------------------------ */
/* PDP add-ons: services and Garanzia+ (blocks mc-pdp-services,        */
/* mc-garanzia). Link between an appliance line and its add-ons:        */
/* - while add-ons are ticked, the product form carries a hidden line   */
/*   property "_mc_key" (a new random key for every add), so the        */
/*   appliance gets its own cart line, even when the same product is    */
/*   already in the cart with other services;                           */
/* - after Hyper adds the product, the ticked add-ons (real products)   */
/*   are added as separate lines with "Abbinato a" (product title),     */
/*   "_mc_parent" (= that key) and "_mc_parent_variant" (variant id).   */
/* Lines added before this scheme have "_mc_parent" = variant id: still */
/* understood. Quantities are not synced (commercial rule pending).     */
/* ------------------------------------------------------------------ */

const MC_KEY_FIELD = 'properties[_mc_key]';
const mcNewKey = () => `mc${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/** The product form of the section that holds an add-on box (sticky bars submit the same form). */
function mcAddonForm(/** @type {Element} */ host) {
  const section = host.closest('.shopify-section') || document;
  return section.querySelector('form[is="product-form"]');
}

/** Adds / removes the hidden "_mc_key" on the product form, depending on the ticked add-ons. */
function mcSyncParentKey(/** @type {Element} */ host, renew = false) {
  const form = mcAddonForm(host);
  if (!(form instanceof HTMLFormElement)) return;
  const section = host.closest('.shopify-section') || document;
  const ticked = section.querySelectorAll('[data-mc-addons] input[data-mc-addon]:checked').length > 0;
  let input = form.querySelector(`input[name="${MC_KEY_FIELD}"]`);
  if (!ticked) {
    if (input) input.remove();
    return;
  }
  if (!(input instanceof HTMLInputElement)) {
    input = document.createElement('input');
    input.type = 'hidden';
    input.name = MC_KEY_FIELD;
    form.appendChild(input);
  }
  if (renew || !input.value) input.value = mcNewKey();
}

document.addEventListener('change', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;
  const host = target.closest('[data-mc-addons]');
  if (host) mcSyncParentKey(host);
});

/** Shows the add-on error next to the box, with the text set in the theme (data-mc-addon-error). */
document.addEventListener('mc:cart-error', (event) => {
  const host = event.target instanceof Element ? event.target.closest('[data-mc-addons]') : null;
  if (!host) return;
  let box = host.querySelector('.mc-addons-error');
  if (!box) {
    box = document.createElement('p');
    box.className = 'mc-addons-error';
    box.setAttribute('role', 'alert');
    host.appendChild(box);
  }
  const detail = /** @type {any} */ (event).detail || {};
  box.textContent = host.getAttribute('data-mc-addon-error') || detail.description || detail.message || '';
});

// Hyper's product form fires "product-ajax:added" (assets/theme.js, ProductForm) after the add, with the
// added line (cart/add.js response) in detail.product.
document.addEventListener('product-ajax:added', (event) => {
  const added = /** @type {any} */ (event).detail?.product;
  const key = added?.properties?._mc_key;
  if (!key) return; // added without add-ons
  const variantId = String(added?.variant_id || added?.id || '');
  const keyInput = Array.from(document.querySelectorAll(`form[is="product-form"] input[name="${MC_KEY_FIELD}"]`)).find(
    (input) => input instanceof HTMLInputElement && input.value === key
  );
  const section = keyInput ? keyInput.closest('.shopify-section') : null;
  if (!section) return;
  const ticked = Array.from(section.querySelectorAll('[data-mc-addons] input[data-mc-addon]:checked'));
  const title = added?.product_title || document.title;
  const items = ticked
    .map((input) => Number(input instanceof HTMLElement ? input.dataset.variantId : 0))
    .filter(Boolean)
    .map((id) => ({ id, quantity: 1, properties: { 'Abbinato a': title, _mc_parent: key, _mc_parent_variant: variantId } }));
  const host = ticked[0] ? ticked[0].closest('[data-mc-addons]') : null;
  section.querySelectorAll('.mc-addons-error').forEach((el) => el.remove());
  // A new key for the next add: the same product added again becomes its own line
  if (host) mcSyncParentKey(host, true);
  if (items.length && host instanceof HTMLElement) addToCart(host, items);
});

/* ------------------------------------------------------------------ */
/* Orphan add-ons: when an appliance leaves the cart, its services and  */
/* Garanzia+ lines go too. Parent = a line without "_mc_parent"; it is  */
/* identified by its "_mc_key" or, for older lines, by its variant id.  */
/* Theme-level only: a shopper editing the cart through the Ajax API    */
/* can bypass it (docs/10-SERVICES-AND-WARRANTY.md).                    */
/* ------------------------------------------------------------------ */

let mcOrphanCheck = false;

/** @param {Array<{key: string, variant_id: number, properties?: Record<string, string>}>} items */
function mcOrphanLines(items) {
  const parents = new Set();
  items.forEach((i) => {
    if (i.properties?._mc_parent) return;
    if (i.properties?._mc_key) parents.add(String(i.properties._mc_key));
    else parents.add(String(i.variant_id));
  });
  return items.filter((i) => i.properties?._mc_parent && !parents.has(String(i.properties._mc_parent)));
}

async function removeOrphanAddons() {
  if (mcOrphanCheck) return;
  mcOrphanCheck = true;
  try {
    const response = await fetch(`${root()}cart.js`, { headers: { Accept: 'application/json' } });
    if (!response.ok) return;
    const cart = await response.json();
    const orphans = mcOrphanLines(cart.items || []);
    if (!orphans.length) return;
    const updates = Object.fromEntries(orphans.map((i) => [i.key, 0]));
    await fetch(`${root()}cart/update.js`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ updates }),
    });
    // Hyper: re-render cart drawer, cart page and count
    const anyWindow = /** @type {any} */ (window);
    if (anyWindow.FoxTheme?.storefrontActions?.refreshCart) await anyWindow.FoxTheme.storefrontActions.refreshCart();
  } catch (error) {
    /* network error: the next cart change tries again */
  } finally {
    mcOrphanCheck = false;
  }
}

document.addEventListener('shopify:cart:lines-update', (event) => {
  const anyEvent = /** @type {any} */ (event);
  const promise = anyEvent.promise || anyEvent.detail?.promise;
  if (promise?.then) {
    promise.then(() => window.setTimeout(removeOrphanAddons, 50)).catch(() => {});
  } else {
    window.setTimeout(removeOrphanAddons, 400);
  }
});

// Also on every cart page view and on the first page view of a session with an older cart
if (/\/cart\/?$/.test(window.location.pathname)) {
  window.setTimeout(removeOrphanAddons, 800);
}

/* ------------------------------------------------------------------ */
/* Pagina Marche: brand search, letter index                           */
/* ------------------------------------------------------------------ */

/** @param {HTMLElement} root */
function initBrandsPage(root) {
  const search = root.querySelector('[data-mc-brands-search]');
  const list = root.querySelector('[data-mc-brands-list]');
  const empty = root.querySelector('[data-mc-brands-empty]');
  search?.addEventListener('input', () => {
    if (!(search instanceof HTMLInputElement) || !list) return;
    const q = search.value.trim().toLowerCase();
    let total = 0;
    list.querySelectorAll('[data-mc-brands-group]').forEach((group) => {
      let any = false;
      group.querySelectorAll('li[data-mc-brand]').forEach((li) => {
        const match = !q || (li.getAttribute('data-mc-brand') || '').includes(q);
        if (li instanceof HTMLElement) li.hidden = !match;
        if (match) total += 1;
        any = any || match;
      });
      if (group instanceof HTMLElement) group.hidden = !any;
      const letter = root.querySelector(`[data-mc-brands-letter="${group.getAttribute('data-mc-brands-group')}"]`);
      letter?.classList.toggle('is-disabled', !any);
    });
    if (empty instanceof HTMLElement) empty.hidden = total > 0;
  });
  search?.addEventListener('keydown', (event) => {
    if (!(event instanceof KeyboardEvent) || event.key !== 'Enter' || !list) return;
    // Enter opens the first brand found.
    const first = list.querySelector('li[data-mc-brand]:not([hidden]) a');
    if (first instanceof HTMLAnchorElement && search instanceof HTMLInputElement && search.value.trim()) {
      event.preventDefault();
      window.location.href = first.href;
    }
  });
  root.querySelectorAll('[data-mc-brands-jump]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const id = (link.getAttribute('href') || '').slice(1);
      const target = id && document.getElementById(id);
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
}

/* ------------------------------------------------------------------ */
/* Init                                                                */
/* ------------------------------------------------------------------ */

const initialisers = /** @type {Array<[string, (el: HTMLElement) => void]>} */ ([
  ['[data-mc-warranty]', initWarranty],
  ['[data-mc-brands-page]', initBrandsPage],
]);

/** @param {ParentNode} scope */
function init(scope = document) {
  for (const [selector, fn] of initialisers) {
    scope.querySelectorAll(selector).forEach((el) => {
      if (!(el instanceof HTMLElement) || initialised.has(el)) return;
      initialised.add(el);
      fn(el);
    });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => init());
} else {
  init();
}

document.addEventListener('shopify:section:load', (event) => {
  if (event.target instanceof HTMLElement) init(event.target);
});

/* ------------------------------------------------------------------ */
/* Hero slider, MisterCucina layout (Hyper slideshow with "Layout      */
/* MisterCucina" on, Figma 1:1443): counter "01 / 04", arrows and the  */
/* numbered topics with a progress bar, synced with Hyper's Swiper.     */
/* ------------------------------------------------------------------ */

function initMcHero(/** @type {any} */ host, attempt = 0) {
  if (host.dataset.mcHeroReady) return;
  const slider = host.sliderInstance?.slider;
  if (!slider) {
    // Hyper's Swiper is created lazily: wait for it, but give up after ~10 s
    if (attempt < 50) window.setTimeout(() => initMcHero(host, attempt + 1), 200);
    return;
  }
  host.dataset.mcHeroReady = '1';
  const topics = Array.from(host.querySelectorAll('[data-mc-hero-topic]'));
  const current = host.querySelector('[data-mc-hero-current]');
  const pad = (/** @type {number} */ n) => String(n).padStart(2, '0');
  const update = () => {
    const index = slider.realIndex || 0;
    if (current) current.textContent = pad(index + 1);
    topics.forEach((topic, i) => {
      const active = i === index;
      topic.classList.toggle('is-active', active);
      topic.setAttribute('aria-selected', active ? 'true' : 'false');
      // restart the progress animation
      const bar = topic.querySelector('.mc-hero__progress > span');
      if (bar instanceof HTMLElement && active) {
        bar.style.animation = 'none';
        void bar.offsetWidth;
        bar.style.animation = '';
      }
    });
  };
  host.querySelector('[data-mc-hero-prev]')?.addEventListener('click', () => slider.slidePrev());
  host.querySelector('[data-mc-hero-next]')?.addEventListener('click', () => slider.slideNext());
  topics.forEach((topic) =>
    topic.addEventListener('click', () => slider.slideToLoop(Number(topic.getAttribute('data-mc-hero-topic'))))
  );
  slider.on('realIndexChange', update);
  update();
}

function initMcHeroes() {
  document.querySelectorAll('slideshow-component[data-mc-hero]').forEach((host) => initMcHero(host));
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initMcHeroes);
else initMcHeroes();
document.addEventListener('shopify:section:load', initMcHeroes);

/* Header (mobile): the search icon next to the menu moves the focus into the visible search bar. */
document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-mc-search-focus]');
  if (!button) return;
  const header = button.closest('header') || document;
  const input = header.querySelector('.header__search input[type="search"]');
  if (!input) return;
  input.scrollIntoView({ block: 'nearest' });
  input.focus();
});

/* Promotion banner, block "MC · Scadenza offerta": "Scade tra N giorni e H ore" from the real end date.
   Past the end date the banner is hidden (the server also stops rendering it). */
function mcExpiryText(ms) {
  const minutes = Math.floor(ms / 60000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  const unit = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  if (days > 0) return `${unit(days, 'giorno', 'giorni')} e ${unit(hours, 'ora', 'ore')}`;
  if (hours > 0) return `${unit(hours, 'ora', 'ore')} e ${unit(mins, 'minuto', 'minuti')}`;
  return unit(Math.max(mins, 1), 'minuto', 'minuti');
}

function initMcExpiry() {
  document.querySelectorAll('[data-mc-expires]').forEach((el) => {
    const end = Date.parse(el.getAttribute('data-mc-expires'));
    if (Number.isNaN(end)) return;
    const prefix = el.getAttribute('data-mc-expires-prefix') || '';
    const suffix = el.getAttribute('data-mc-expires-suffix') || '';
    const render = () => {
      const left = end - Date.now();
      if (left <= 0) {
        if (!window.Shopify?.designMode) el.closest('.shopify-section')?.setAttribute('hidden', '');
        return false;
      }
      el.textContent = [`${prefix} ${mcExpiryText(left)}`.trim(), suffix].filter(Boolean).join('  ·  ');
      return true;
    };
    if (el.mcExpiryTimer) clearInterval(el.mcExpiryTimer);
    if (render()) el.mcExpiryTimer = setInterval(render, 60000);
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initMcExpiry);
else initMcExpiry();
document.addEventListener('shopify:section:load', initMcExpiry);

/* Comparison table (section "Quale forno fa per te?"): pills switch the product group, rows without data for the
   visible products are hidden, the counter shows "N <gruppo> a confronto". */
function initMcComparison(root = document) {
  root.querySelectorAll('comparison-table').forEach((table) => {
    const pills = table.querySelectorAll('[data-mc-cmp-group]');
    const show = (group) => {
      let count = 0;
      let name = '';
      table.querySelectorAll('td[data-mc-group]').forEach((cell) => {
        const visible = !group || cell.getAttribute('data-mc-group') === group;
        cell.classList.toggle('mc-cmp-hidden', !visible);
        if (visible && cell.classList.contains('comparison-table__product')) {
          count += 1;
          name = cell.getAttribute('data-mc-group-name') || name;
        }
      });
      table.querySelectorAll('tr[data-mc-row]').forEach((row) => {
        const cells = row.querySelectorAll('td[data-mc-group]:not(.mc-cmp-hidden)');
        const empty = cells.length > 0 && [...cells].every((cell) => cell.hasAttribute('data-mc-empty'));
        row.hidden = empty;
      });
      const counter = table.querySelector('[data-mc-cmp-count]');
      if (counter && count) counter.textContent = `${count} ${name.toLowerCase()} a confronto`;
      pills.forEach((pill) => {
        const active = pill.getAttribute('data-mc-cmp-group') === group;
        pill.classList.toggle('is-active', active);
        pill.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    };
    pills.forEach((pill) => pill.addEventListener('click', () => show(pill.getAttribute('data-mc-cmp-group'))));
    const first = table.querySelector('.comparison-table__product[data-mc-group]:not(.mc-cmp-hidden)');
    if (table.querySelector('[data-mc-cmp-count]') || pills.length) show(first ? first.getAttribute('data-mc-group') : '');
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => initMcComparison());
else initMcComparison();
document.addEventListener('shopify:section:load', (event) => initMcComparison(event.target));

/* Product page "Confronta" (block mc_compare): ticking the box adds the product to Hyper's comparison list
   (compare.js); with 2+ products the popup (CompareDrawer) opens at once and "Apri il confronto (N)" reopens it;
   with 1 product a hint explains how to add another one. */
let mcPdpCompareAbort = null;
function initMcPdpCompare() {
  const box = document.querySelector('.mc-pdp-compare');
  if (!box || typeof CompareUtils === 'undefined') return;
  // Re-run safely after a theme editor section reload: drop the previous listeners first
  if (mcPdpCompareAbort) mcPdpCompareAbort.abort();
  mcPdpCompareAbort = new AbortController();
  const signal = mcPdpCompareAbort.signal;
  const input = box.querySelector('.js-compare-checkbox');
  const openBtn = box.querySelector('[data-mc-compare-open]');
  const hint = box.querySelector('[data-mc-compare-hint]');
  const countEl = box.querySelector('[data-mc-compare-count]');

  const refresh = () => {
    if (signal.aborted) return;
    const count = CompareUtils.getProductsCount();
    if (countEl) countEl.textContent = count;
    if (openBtn) openBtn.hidden = count < 2;
    if (hint) hint.hidden = !(input && input.checked && count < 2);
    if (input) input.checked = !!CompareUtils.isProductInList(input.dataset.productId);
  };
  const openDrawer = () => {
    const drawer = document.getElementById('CompareDrawer');
    if (drawer && typeof drawer.show === 'function') drawer.show(openBtn || input);
  };

  if (input) {
    input.addEventListener(
      'change',
      () => {
        // compare.js updates the list on the same event: read it on the next tick
        setTimeout(() => {
          refresh();
          if (input.checked && CompareUtils.getProductsCount() >= 2) openDrawer();
        }, 0);
      },
      { signal }
    );
  }
  const pubsub = window.FoxTheme && window.FoxTheme.pubsub;
  if (pubsub && pubsub.subscribe) {
    const off1 = pubsub.subscribe('compare:add', refresh);
    const off2 = pubsub.subscribe('compare:remove', refresh);
    signal.addEventListener('abort', () => {
      if (typeof off1 === 'function') off1();
      if (typeof off2 === 'function') off2();
    });
  }
  document.addEventListener('mc:compare-change', refresh, { signal });
  window.addEventListener('storage', refresh, { signal });
  refresh();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => initMcPdpCompare());
else initMcPdpCompare();
document.addEventListener('shopify:section:load', () => initMcPdpCompare());

/* ------------------------------------------------------------------ */
/* Time windows (promo bar messages, "Offerte per te")                 */
/* ------------------------------------------------------------------ */
// snippets/mc-schedule.liquid writes data-mc-start / data-mc-end (Unix seconds, store time zone already applied).
// Start included, end excluded. The page can stay open across a boundary: the next boundary re-runs the check.
// Elements marked data-mc-design (theme editor) are never hidden, so merchants can still select and edit them.

let mcScheduleTimer = 0;

function mcScheduleTick() {
  window.clearTimeout(mcScheduleTimer);
  const now = Date.now() / 1000;
  let next = Infinity;
  document.querySelectorAll('[data-mc-start], [data-mc-end]').forEach((el) => {
    if (!(el instanceof HTMLElement)) return;
    const start = el.dataset.mcStart ? Number(el.dataset.mcStart) : -Infinity;
    const end = el.dataset.mcEnd ? Number(el.dataset.mcEnd) : Infinity;
    if (start > now) next = Math.min(next, start);
    if (end > now) next = Math.min(next, end);
    if (el.hasAttribute('data-mc-design')) return;
    const live = now >= start && now < end;
    if (el.hidden === live) el.hidden = !live;
  });
  mcUpdateScheduleHosts();
  if (next !== Infinity) {
    // setTimeout overflows above ~24.8 days: re-check then.
    const delay = Math.min((next - now) * 1000 + 250, 2 ** 31 - 1);
    mcScheduleTimer = window.setTimeout(mcScheduleTick, delay);
  }
}

function mcUpdateScheduleHosts() {
  // Promo bar: hidden when no message is live; no separator after the last visible message when it does not scroll.
  document.querySelectorAll('[data-mc-sched-host="promo"]').forEach((host) => {
    if (!(host instanceof HTMLElement)) return;
    const original = host.querySelector('.promotion:not([aria-hidden="true"])');
    const items = original ? Array.from(original.querySelectorAll(':scope > .promotion__item')) : [];
    const visible = items.filter((item) => item instanceof HTMLElement && !item.hidden);
    if (!window.Shopify?.designMode) host.hidden = visible.length === 0;
    host.querySelectorAll('.promotion').forEach((promotion) => {
      const list = Array.from(promotion.querySelectorAll(':scope > .promotion__item')).filter((i) => !(/** @type {HTMLElement} */ (i).hidden));
      promotion.querySelectorAll('.is-mc-last').forEach((i) => i.classList.remove('is-mc-last'));
      list.at(-1)?.classList.add('is-mc-last');
    });
  });
  // "Offerte per te": count of the visible offers; tab and drawer gone at zero.
  document.querySelectorAll('[data-mc-offers]').forEach((drawer) => {
    const count = Array.from(drawer.querySelectorAll('.spotlight__item')).filter((i) => !(/** @type {HTMLElement} */ (i).hidden)).length;
    drawer.querySelectorAll('[data-mc-offer-count]').forEach((el) => { el.textContent = String(count); });
    const teaser = document.querySelector(`[data-toggle-spotlight][aria-controls="${drawer.id}"]`);
    if (teaser) {
      teaser.querySelectorAll('[data-mc-offer-count]').forEach((el) => { el.textContent = String(count); });
      if (!window.Shopify?.designMode) teaser.toggleAttribute('data-mc-empty', count === 0);
    }
    if (count === 0 && !window.Shopify?.designMode && drawer.hasAttribute('open')) /** @type {any} */ (drawer).close?.();
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mcScheduleTick);
else mcScheduleTick();
document.addEventListener('shopify:section:load', mcScheduleTick);
// Timers are throttled in background tabs: re-check when the tab comes back.
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') mcScheduleTick(); });

/* Promo bar pause button (WCAG 2.2.2) */
document.addEventListener('click', (event) => {
  const button = event.target instanceof Element ? event.target.closest('.mc-promo-pause') : null;
  if (!(button instanceof HTMLElement)) return;
  const bar = button.closest('.section--scrolling-promotion')?.querySelector('scrolling-promotion');
  if (!bar) return;
  const paused = button.getAttribute('aria-pressed') !== 'true';
  button.setAttribute('aria-pressed', String(paused));
  button.setAttribute('aria-label', (paused ? button.dataset.labelPlay : button.dataset.labelPause) || '');
  bar.toggleAttribute('data-mc-paused', paused);
});

/* ------------------------------------------------------------------ */
/* Third-party widget slots ([data-mc-widget], e.g. Feedaty)           */
/* ------------------------------------------------------------------ */
// The slot stays out of the layout until the widget draws something visible (image, iframe, svg or text);
// after MC_WIDGET_TIMEOUT without that (missing, slow or failing script) it is removed for good.
const MC_WIDGET_TIMEOUT = 8000;

function mcWidgetHasContent(/** @type {HTMLElement} */ slot) {
  return Array.from(slot.querySelectorAll('*')).some((el) => {
    if (/^(SCRIPT|STYLE|NOSCRIPT|LINK|META|TEMPLATE)$/.test(el.tagName)) return false;
    const box = el.getBoundingClientRect();
    if (box.width < 2 || box.height < 2) return false;
    return /^(IMG|IFRAME|SVG|CANVAS|PICTURE|VIDEO)$/i.test(el.tagName) || (el.textContent || '').trim().length > 0;
  });
}

function initMcWidgetSlot(/** @type {HTMLElement} */ slot) {
  if (slot.hasAttribute('data-mc-widget-ready') || slot.hasAttribute('data-mc-widget-failed')) return;
  const started = Date.now();
  const check = () => {
    if (mcWidgetHasContent(slot)) {
      slot.setAttribute('data-mc-widget-ready', '');
      return;
    }
    if (Date.now() - started > MC_WIDGET_TIMEOUT) {
      slot.setAttribute('data-mc-widget-failed', '');
      return;
    }
    window.setTimeout(check, 400);
  };
  check();
}

function initMcWidgetSlots() {
  document.querySelectorAll('[data-mc-widget]').forEach((slot) => {
    if (slot instanceof HTMLElement) initMcWidgetSlot(slot);
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initMcWidgetSlots);
else initMcWidgetSlots();
document.addEventListener('shopify:section:load', initMcWidgetSlots);
