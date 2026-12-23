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
/* Appliances and their services / Garanzia+ in the cart (D13–D19).     */
/* The rules are in assets/mc-cart-config.js (window.MCCart, tested in  */
/* tests/contract/cart-config.test.mjs):                                */
/* - the product form carries "_mc_key" (stable key of variant + ticked */
/*   services) and "_mc_services": same configuration → same line;      */
/* - after every add and every cart change the cart is reconciled:      */
/*   service lines are added / resized / removed from the appliance     */
/*   lines; the cart is read again after each mutation.                 */
/* Theme-level only: it cannot stop someone editing the cart through    */
/* the Ajax API — the server-side rule is in docs/mistercucina/04.      */
/* ------------------------------------------------------------------ */

const MC_KEY_FIELD = 'properties[_mc_key]';
const MC_SERVICES_FIELD = 'properties[_mc_services]';

/** The product form of the section that holds an add-on box (sticky bars submit the same form). */
function mcAddonForm(/** @type {Element} */ host) {
  const section = host.closest('.shopify-section') || document;
  return section.querySelector('form[is="product-form"]');
}

function mcSetHidden(/** @type {HTMLFormElement} */ form, /** @type {string} */ name, /** @type {string} */ value) {
  let input = form.querySelector(`input[name="${name}"]`);
  if (!value) {
    input?.remove();
    return;
  }
  if (!(input instanceof HTMLInputElement)) {
    input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    form.appendChild(input);
  }
  /** @type {HTMLInputElement} */ (input).value = value;
}

/** Writes the configuration of the ticked add-ons on the product form (no add-on → plain line). */
function mcSyncConfiguration(/** @type {Element} */ host) {
  const form = mcAddonForm(host);
  const cfg = /** @type {any} */ (window).MCCart;
  if (!(form instanceof HTMLFormElement) || !cfg) return;
  const section = host.closest('.shopify-section') || document;
  const variantId = /** @type {HTMLInputElement|null} */ (form.querySelector('[name="id"]'))?.value || '';
  const services = Array.from(section.querySelectorAll('[data-mc-addons] input[data-mc-addon]:checked')).map((input) => ({
    id: /** @type {HTMLElement} */ (input).dataset.variantId,
    mode: /** @type {HTMLElement} */ (input).dataset.mcMode || 'unit',
  }));
  mcSetHidden(form, MC_KEY_FIELD, cfg.configKey(variantId, services));
  mcSetHidden(form, MC_SERVICES_FIELD, cfg.servicesSpec(services));
}

document.addEventListener('change', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;
  const host = target.closest('[data-mc-addons]');
  if (host) mcSyncConfiguration(host);
  // the variant id is part of the key: refresh it when the variant changes
  if (target.closest('variant-selects, variant-picker, [data-variant-picker]')) {
    const box = target.closest('.shopify-section')?.querySelector('[data-mc-addons]');
    if (box) window.setTimeout(() => mcSyncConfiguration(box), 0);
  }
});

/** Shows the add-on error next to the box, with the text set in the theme (data-mc-addon-error). */
function mcShowAddonError(/** @type {Element|null} */ host, /** @type {string} */ fallback) {
  if (!host) return;
  let box = host.querySelector('.mc-addons-error');
  if (!box) {
    box = document.createElement('p');
    box.className = 'mc-addons-error';
    box.setAttribute('role', 'alert');
    host.appendChild(box);
  }
  box.textContent = host.getAttribute('data-mc-addon-error') || fallback || '';
}

document.addEventListener('mc:cart-error', (event) => {
  const host = event.target instanceof Element ? event.target.closest('[data-mc-addons]') : null;
  const detail = /** @type {any} */ (event).detail || {};
  mcShowAddonError(host, detail.description || detail.message);
});

/* Reconciliation: one run at a time; a request during a run schedules exactly one more run. */
let mcReconciling = null;
let mcReconcileAgain = false;

async function mcCartJson() {
  const response = await fetch(`${root()}cart.js`, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`cart.js ${response.status}`);
  return JSON.parse(await response.text());
}

async function mcPost(/** @type {string} */ path, /** @type {object} */ body) {
  const response = await fetch(`${root()}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const error = new Error(data.description || data.message || `${path} ${response.status}`);
    /** @type {any} */ (error).status = response.status;
    throw error;
  }
  return response.json();
}

async function mcReconcileOnce() {
  const cfg = /** @type {any} */ (window).MCCart;
  if (!cfg) return { changed: false };
  let changed = false;
  for (let round = 0; round < 3; round++) {
    const cart = await mcCartJson(); // always the real cart: never the DOM, never a cached copy
    const plan = cfg.plan(cart.items || []);
    if (cfg.isEmpty(plan)) return { changed };
    if (Object.keys(plan.updates).length) await mcPost('cart/update.js', { updates: plan.updates });
    if (plan.adds.length) await mcPost('cart/add.js', { items: plan.adds });
    changed = true;
  }
  throw new Error('cart not consistent after 3 rounds');
}

function mcReconcile(/** @type {Element|null} */ errorHost = null) {
  if (mcReconciling) {
    mcReconcileAgain = true;
    return mcReconciling;
  }
  mcReconciling = (async () => {
    try {
      do {
        mcReconcileAgain = false;
        const { changed } = await mcReconcileOnce();
        if (changed) {
          // Hyper: re-render cart drawer, cart page and count from the real cart
          const anyWindow = /** @type {any} */ (window);
          if (anyWindow.FoxTheme?.storefrontActions?.refreshCart) await anyWindow.FoxTheme.storefrontActions.refreshCart();
        }
      } while (mcReconcileAgain);
    } catch (error) {
      // Nothing is assumed: the next cart change (or the next page view) reconciles again from the real cart.
      mcShowAddonError(errorHost, /** @type {Error} */ (error).message);
    } finally {
      mcReconciling = null;
    }
  })();
  return mcReconciling;
}

// Hyper's product form fires "product-ajax:added" (assets/theme.js, ProductForm) after the add.
document.addEventListener('product-ajax:added', (event) => {
  const added = /** @type {any} */ (event).detail?.product;
  if (!added?.properties?._mc_key) return; // added without add-ons
  const section = document.querySelector(`form[is="product-form"] input[name="${MC_KEY_FIELD}"][value="${CSS.escape(added.properties._mc_key)}"]`)?.closest('.shopify-section');
  const host = section?.querySelector('[data-mc-addons]') || null;
  section?.querySelectorAll('.mc-addons-error').forEach((el) => el.remove());
  mcReconcile(host);
});

document.addEventListener('shopify:cart:lines-update', (event) => {
  const anyEvent = /** @type {any} */ (event);
  const promise = anyEvent.promise || anyEvent.detail?.promise;
  if (promise?.then) promise.then(() => mcReconcile()).catch(() => mcReconcile());
  else window.setTimeout(() => mcReconcile(), 400);
});

// Hyper's own cart updates (quantity inputs, remove buttons in drawer and cart page)
(function mcReconcileOnCartUpdate() {
  const subscribe = () => {
    const pubsub = /** @type {any} */ (window).FoxTheme?.pubsub;
    if (!pubsub?.subscribe || !pubsub.PUB_SUB_EVENTS?.cartUpdate) return false;
    pubsub.subscribe(pubsub.PUB_SUB_EVENTS.cartUpdate, (/** @type {any} */ e) => {
      if (e?.source === 'mc-reconcile') return;
      window.setTimeout(() => mcReconcile(), 50);
    });
    return true;
  };
  if (!subscribe()) document.addEventListener('DOMContentLoaded', subscribe, { once: true });
})();

// Every cart page view and the first page view after a reload: older carts and Ajax edits are reconciled too
if (/\/cart\/?$/.test(window.location.pathname)) window.setTimeout(() => mcReconcile(), 800);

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

/* ------------------------------------------------------------------ */
/* Product page: availability follows the selected variant (D29)       */
/* ------------------------------------------------------------------ */
// Hyper publishes the re-rendered section HTML on every variant change: copy the availability row from it,
// as Hyper itself does for price and badges.
(function mcAvailabilityOnVariantChange() {
  const subscribe = () => {
    const pubsub = window.FoxTheme?.pubsub;
    if (!pubsub?.subscribe) return false;
    pubsub.subscribe(pubsub.PUB_SUB_EVENTS.variantChange, (/** @type {any} */ event) => {
      const data = event?.data || event;
      if (!data?.html || !data.sectionId) return;
      const id = `McAvailability-${data.sectionId}`;
      const fresh = data.html.getElementById ? data.html.getElementById(id) : data.html.querySelector?.(`#${id}`);
      const current = document.getElementById(id);
      if (fresh && current) current.innerHTML = fresh.innerHTML;
    });
    return true;
  };
  if (!subscribe()) document.addEventListener('DOMContentLoaded', subscribe, { once: true });
})();

/* Service "Scopri di più" dialogs (native <dialog>: focus trap, Escape and backdrop handled by the browser) */
document.addEventListener('click', (event) => {
  const target = event.target instanceof Element ? event.target : null;
  const opener = target?.closest('[data-mc-dialog-open]');
  if (opener) {
    const dialog = document.getElementById(opener.getAttribute('data-mc-dialog-open') || '');
    if (dialog instanceof HTMLDialogElement) {
      event.preventDefault();
      dialog.showModal();
    }
    return;
  }
  if (target?.closest('[data-mc-dialog-close]')) target.closest('dialog')?.close();
  else if (target instanceof HTMLDialogElement && target.classList.contains('mc-service-dialog')) target.close(); // click on the backdrop
});


/* Technical sheet: "Scopri di più" shows the other rows of the same table (snippets/mc-spec-table.liquid) */
document.addEventListener('click', (event) => {
  const button = event.target instanceof Element ? event.target.closest('[data-mc-spec-toggle]') : null;
  if (!button) return;
  const table = button.closest('[data-mc-spec]');
  if (!table) return;
  const open = button.getAttribute('aria-expanded') !== 'true';
  button.setAttribute('aria-expanded', String(open));
  table.querySelectorAll('.mc-spec-table__extra').forEach((row) => row.toggleAttribute('hidden', !open));
  button.querySelector('.mc-spec-table__toggle-open')?.toggleAttribute('hidden', open);
  button.querySelector('.mc-spec-table__toggle-close')?.toggleAttribute('hidden', !open);
});

/* Delivery / installation (snippets/mc-pdp-services-block.liquid, data-mc-delivery): checkboxes "Consegna al
   piano" / "Consegna al piano e installazione" (one at a time) and "Ritiro dell'usato (RAEE)", always a separate line. The delivery line is the chosen variant of the group service product,
   written on the hidden data-mc-addon input; the pick-up checkbox is itself an add-on ("Ritiro dell'usato"). */
document.addEventListener('change', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement) || target.hasAttribute('data-mc-addon')) return;
  const box = target.closest('[data-mc-delivery]');
  if (!box) return;
  // "Consegna al piano" and "Consegna al piano e installazione" exclude each other
  if (target.hasAttribute('data-mc-delivery-opt') && target.checked) {
    box.querySelectorAll('[data-mc-delivery-opt]').forEach((opt) => {
      if (opt !== target) /** @type {HTMLInputElement} */ (opt).checked = false;
    });
  }
  const radio = /** @type {HTMLInputElement|null} */ (box.querySelector('[data-mc-delivery-opt]:checked'));
  const line = /** @type {HTMLInputElement|null} */ (box.querySelector('input[data-mc-addon]:not([data-mc-raee])'));
  if (!line) return;
  // the pick-up (RAEE) is its own add-on line (data-mc-addon on its checkbox): only the delivery line is set here
  const variant = radio?.value || '';
  line.checked = !!variant;
  line.dataset.variantId = variant;
  line.dispatchEvent(new Event('change', { bubbles: true }));
});

/* ------------------------------------------------------------------ */
/* Cart page: services of each appliance as checkboxes                  */
/* (snippets/mc-cart-services.liquid). A change rewrites the            */
/* configuration of the appliance line (_mc_key / _mc_services) with    */
/* cart/change.js, then the cart is reconciled (service lines added,    */
/* removed, merged) and re-rendered. Prices are always Shopify's.       */
/* ------------------------------------------------------------------ */
function mcCartServicesSpec(/** @type {HTMLElement} */ box) {
  /** @type {Array<{id: string, mode: string}>} */
  const services = [];
  const delivery = /** @type {HTMLInputElement|null} */ (box.querySelector('input[data-kind="delivery"]:checked'));
  const raee = /** @type {HTMLInputElement|null} */ (box.querySelector('input[data-kind="raee"]'));
  if (delivery) services.push({ id: delivery.value, mode: 'unit' });
  if (raee?.checked && raee.dataset.aloneVariant) services.push({ id: raee.dataset.aloneVariant, mode: 'unit' }); // RAEE: always its own line
  box.querySelectorAll('input[data-kind="single"]:checked').forEach((input) => {
    services.push({ id: /** @type {HTMLInputElement} */ (input).value, mode: /** @type {HTMLElement} */ (input).dataset.mode || 'unit' });
  });
  return services.filter((s) => s.id);
}

/** New properties of an appliance line from its services box (configuration key + services list). */
function mcCartServicesProps(/** @type {HTMLElement} */ box) {
  const cfg = /** @type {any} */ (window).MCCart;
  const services = mcCartServicesSpec(box);
  /** @type {Record<string, string>} */
  const properties = {};
  (box.dataset.props || '').split('¶').filter(Boolean).forEach((pair) => {
    const [name, value] = pair.split('§');
    if (name) properties[name] = value || '';
  });
  const key = cfg.configKey(box.dataset.variant || '', services);
  if (key) {
    properties._mc_key = key;
    properties._mc_services = cfg.servicesSpec(services);
  }
  return properties;
}

/** Writes the configuration of the given appliance lines, then reconciles and re-renders the cart. */
async function mcCartApply(/** @type {HTMLElement[]} */ boxes, /** @type {HTMLElement} */ host) {
  if (!(/** @type {any} */ (window).MCCart)) return;
  const status = host.querySelector('.mc-cart-services__status');
  const inputs = Array.from(document.querySelectorAll('[data-mc-cart-services] input, [data-mc-cart-warranty] input'));
  inputs.forEach((input) => (/** @type {HTMLInputElement} */ (input).disabled = true));
  host.classList.add('is-loading');
  if (status) status.textContent = 'Aggiornamento del carrello…';
  try {
    // one line at a time: each change.js answer is the real cart, the next line key is read from the page
    // the same line can be shown twice (mini-cart and cart page): write each line once
    const seen = new Set();
    for (const box of boxes) {
      if (seen.has(box.dataset.lineKey)) continue;
      seen.add(box.dataset.lineKey);
      await mcPost('cart/change.js', { id: box.dataset.lineKey, quantity: Number(box.dataset.quantity || 1), properties: mcCartServicesProps(box) });
    }
    await mcReconcile();
    const anyWindow = /** @type {any} */ (window);
    if (anyWindow.FoxTheme?.storefrontActions?.refreshCart) await anyWindow.FoxTheme.storefrontActions.refreshCart();
    else window.location.reload();
  } catch (error) {
    if (status) status.textContent = 'Non è stato possibile aggiornare i servizi: ricarica la pagina e riprova.';
    inputs.forEach((input) => (/** @type {HTMLInputElement} */ (input).disabled = false));
    host.classList.remove('is-loading');
  }
}

document.addEventListener('change', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;
  // Garanzia+ under the products: on / off for every appliance of the cart
  const warrantyBox = /** @type {HTMLElement|null} */ (target.closest('[data-mc-cart-warranty]'));
  if (warrantyBox) {
    const on = target.value === 'plus';
    const boxes = Array.from(document.querySelectorAll('[data-mc-cart-services]')).filter((box) => {
      const w = /** @type {HTMLInputElement|null} */ (box.querySelector('input[data-warranty]'));
      if (!w || w.checked === on) return false;
      w.checked = on;
      return true;
    });
    if (boxes.length) mcCartApply(/** @type {HTMLElement[]} */ (boxes), warrantyBox);
    return;
  }
  const box = /** @type {HTMLElement|null} */ (target.closest('[data-mc-cart-services]'));
  if (!box) return;
  // the two delivery options exclude each other
  if (target.dataset.kind === 'delivery' && target.checked) {
    box.querySelectorAll('input[data-kind="delivery"]').forEach((input) => {
      if (input !== target) /** @type {HTMLInputElement} */ (input).checked = false;
    });
  }
  mcCartApply([box], box);
});

/* ------------------------------------------------------------------ */
/* Wishlist ("Aggiungi ai preferiti", snippets/mc-pdp-info-block.liquid) */
/* Shopify has no native wishlist: the list is kept in the browser      */
/* (localStorage "mc-wishlist": handle, title, url, image, price), so   */
/* it is per device and not tied to the customer account.               */
/* ------------------------------------------------------------------ */
const MC_WISHLIST = 'mc-wishlist';

function mcWishlistRead() {
  try {
    const list = JSON.parse(localStorage.getItem(MC_WISHLIST) || '[]');
    return Array.isArray(list) ? list : [];
  } catch (e) {
    return [];
  }
}

function mcWishlistWrite(/** @type {any[]} */ list) {
  try {
    localStorage.setItem(MC_WISHLIST, JSON.stringify(list.slice(0, 100)));
  } catch (e) {
    /* storage full or blocked: the button state still changes for this page */
  }
  document.dispatchEvent(new CustomEvent('mc:wishlist-change', { detail: { count: list.length } }));
}

function mcWishlistPaint() {
  const handles = new Set(mcWishlistRead().map((p) => p.handle));
  document.querySelectorAll('[data-mc-wishlist]').forEach((button) => {
    const on = handles.has(/** @type {HTMLElement} */ (button).dataset.handle || '');
    button.setAttribute('aria-pressed', String(on));
    button.classList.toggle('is-active', on);
    button.querySelector('.mc-wishlist-toggle__add')?.toggleAttribute('hidden', on);
    button.querySelector('.mc-wishlist-toggle__added')?.toggleAttribute('hidden', !on);
  });
  document.querySelectorAll('[data-mc-wishlist-count]').forEach((el) => {
    el.textContent = String(handles.size);
    /** @type {HTMLElement} */ (el).hidden = handles.size === 0;
  });
}

document.addEventListener('click', (event) => {
  const button = event.target instanceof Element ? /** @type {HTMLElement|null} */ (event.target.closest('[data-mc-wishlist]')) : null;
  if (!button) return;
  event.preventDefault();
  const handle = button.dataset.handle || '';
  if (!handle) return;
  let list = mcWishlistRead();
  if (list.some((p) => p.handle === handle)) list = list.filter((p) => p.handle !== handle);
  else list.unshift({ handle, title: button.dataset.title, url: button.dataset.url, image: button.dataset.image, price: button.dataset.price, added: Date.now() });
  mcWishlistWrite(list);
  mcWishlistPaint();
});

window.addEventListener('storage', (event) => {
  if (event.key === MC_WISHLIST) mcWishlistPaint();
});
document.addEventListener('shopify:section:load', mcWishlistPaint);
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mcWishlistPaint);
else mcWishlistPaint();

/* Wishlist dialog from the header heart (sections/header.liquid, #McWishlist) */
function mcWishlistCountText() {
  const count = mcWishlistRead().length;
  document.querySelectorAll('[data-mc-wishlist-count-text]').forEach((el) => {
    el.textContent = count ? `(${count})` : '';
  });
  document.querySelectorAll('[data-mc-wishlist-count]').forEach((el) => {
    el.textContent = String(count);
    /** @type {HTMLElement} */ (el).hidden = count === 0;
  });
  document.querySelectorAll('[data-mc-wishlist-all]').forEach((el) => {
    /** @type {HTMLElement} */ (el).hidden = count === 0;
  });
}

function mcWishlistRender() {
  const dialog = document.getElementById('McWishlist');
  if (!dialog) return;
  const list = mcWishlistRead();
  const ul = dialog.querySelector('[data-mc-wishlist-list]');
  const empty = dialog.querySelector('[data-mc-wishlist-empty]');
  if (empty) /** @type {HTMLElement} */ (empty).hidden = list.length > 0;
  mcWishlistCountText();
  if (!ul) return;
  ul.textContent = '';
  list.slice(0, 6).forEach((p) => {
    const li = document.createElement('li');
    li.className = 'mc-wishlist-item';
    const link = document.createElement('a');
    link.href = p.url || '#';
    link.className = 'mc-wishlist-item__link';
    const media = document.createElement('span');
    media.className = 'mc-wishlist-item__media';
    if (p.image) {
      const img = document.createElement('img');
      img.src = p.image;
      img.alt = '';
      img.width = 80;
      img.height = 80;
      img.loading = 'lazy';
      media.appendChild(img);
    }
    const text = document.createElement('span');
    text.className = 'mc-wishlist-item__text';
    const title = document.createElement('span');
    title.className = 'mc-wishlist-item__title';
    title.textContent = p.title || '';
    const price = document.createElement('span');
    price.className = 'mc-wishlist-item__price';
    price.textContent = p.price || '';
    text.append(title, price);
    link.append(media, text);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'mc-wishlist-item__remove';
    remove.setAttribute('aria-label', `Rimuovi ${p.title || ''} dai preferiti`);
    remove.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
    remove.addEventListener('click', () => {
      mcWishlistWrite(mcWishlistRead().filter((x) => x.handle !== p.handle));
      mcWishlistPaint();
      mcWishlistRender();
    });
    li.append(link, remove);
    ul.appendChild(li);
  });
  if (list.length > 6) {
    const more = document.createElement('li');
    more.className = 'mc-wishlist-item mc-wishlist-item--more';
    more.textContent = `e altri ${list.length - 6} prodotti`;
    ul.appendChild(more);
  }
}

function mcWishlistClose() {
  const dialog = document.getElementById('McWishlist');
  if (dialog instanceof HTMLDialogElement && dialog.open) dialog.close();
}

document.addEventListener('click', (event) => {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  if (target.closest('[data-mc-wishlist-close]')) {
    event.preventDefault();
    event.stopPropagation();
    mcWishlistClose();
    return;
  }
  // click on the backdrop (outside the dialog box)
  if (target instanceof HTMLDialogElement && target.id === 'McWishlist') {
    const r = target.getBoundingClientRect();
    const e = /** @type {MouseEvent} */ (event);
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) mcWishlistClose();
    return;
  }
  const opener = target.closest('[data-mc-wishlist-open]');
  if (!opener) return;
  const dialog = document.getElementById('McWishlist');
  if (!(dialog instanceof HTMLDialogElement)) return;
  // the header section disables pointer events on its children: the popup lives under <body> instead
  if (dialog.parentElement !== document.body) document.body.appendChild(dialog);
  mcWishlistRender();
  if (!dialog.open) dialog.showModal();
}, true);

/* "I tuoi preferiti" page (sections/mc-wishlist.liquid): one live product card per saved product */
async function mcWishlistPage() {
  const page = document.querySelector('[data-mc-wishlist-page]');
  if (!page) return;
  const grid = page.querySelector('[data-mc-wishlist-grid]');
  const empty = /** @type {HTMLElement|null} */ (page.querySelector('[data-mc-wishlist-page-empty]'));
  const loading = /** @type {HTMLElement|null} */ (page.querySelector('[data-mc-wishlist-loading]'));
  const clear = /** @type {HTMLElement|null} */ (page.querySelector('[data-mc-wishlist-clear]'));
  if (!grid) return;
  const list = mcWishlistRead();
  mcWishlistCountText();
  grid.textContent = '';
  if (empty) empty.hidden = list.length > 0;
  if (clear) clear.hidden = list.length === 0;
  if (!list.length) return;
  if (loading) loading.hidden = false;
  const htmls = await Promise.all(
    list.map(async (p) => {
      try {
        const url = (p.url || `/products/${p.handle}`).split('?')[0];
        const response = await fetch(`${url}?section_id=mc-wishlist-card`);
        if (response.status === 404) return { gone: p.handle };
        if (!response.ok) return null;
        return { html: await response.text() };
      } catch (e) {
        return null;
      }
    })
  );
  if (loading) loading.hidden = true;
  const gone = htmls.filter((h) => h && h.gone).map((h) => h && h.gone);
  if (gone.length) mcWishlistWrite(mcWishlistRead().filter((p) => !gone.includes(p.handle))); // products no longer on sale
  htmls.forEach((h) => {
    if (!h || !h.html) return;
    const holder = document.createElement('div');
    holder.innerHTML = h.html;
    const item = holder.querySelector('.mc-wishlist-page__item');
    if (item) grid.appendChild(item);
  });
  if (empty) empty.hidden = grid.children.length > 0;
  if (clear) clear.hidden = grid.children.length === 0;
  mcWishlistCountText();
}

document.addEventListener('click', (event) => {
  const target = event.target instanceof Element ? event.target : null;
  const remove = target?.closest('[data-mc-wishlist-remove]');
  if (remove) {
    const handle = remove.getAttribute('data-mc-wishlist-remove');
    mcWishlistWrite(mcWishlistRead().filter((p) => p.handle !== handle));
    remove.closest('.mc-wishlist-page__item')?.remove();
    const grid = document.querySelector('[data-mc-wishlist-grid]');
    const empty = /** @type {HTMLElement|null} */ (document.querySelector('[data-mc-wishlist-page-empty]'));
    if (empty && grid) empty.hidden = grid.children.length > 0;
    mcWishlistPaint();
    mcWishlistCountText();
    return;
  }
  if (target?.closest('[data-mc-wishlist-clear]')) {
    mcWishlistWrite([]);
    mcWishlistPaint();
    mcWishlistPage();
  }
});

document.addEventListener('mc:wishlist-change', mcWishlistCountText);
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { mcWishlistCountText(); mcWishlistPage(); });
else { mcWishlistCountText(); mcWishlistPage(); }
document.addEventListener('shopify:section:load', () => mcWishlistPage());

/* Search results (Figma 09): category chips, "Pagine e guide" and tab counts from Shopify predictive search */
(async function mcSearchExtra() {
  const box = document.querySelector('[data-mc-search-extra]');
  if (!(box instanceof HTMLElement)) return;
  const terms = box.dataset.terms || '';
  if (!terms) return;
  try {
    const url = `${root()}search/suggest.json?q=${encodeURIComponent(terms)}&resources[type]=collection,page,article&resources[limit]=10&resources[options][unavailable_products]=last`;
    const response = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!response.ok) return;
    const data = await response.json();
    const res = data.resources?.results || {};
    const cols = (res.collections || []).filter((c) => !/^(all|frontpage)$/.test(c.handle));
    const pages = [...(res.pages || []), ...(res.articles || [])];
    const esc = (t) => String(t || '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
    const chips = document.querySelector('[data-mc-search-chips]');
    const tabC = document.querySelector('[data-mc-tab-categories]');
    if (cols.length && chips instanceof HTMLElement) {
      chips.querySelector('ul').innerHTML = cols.map((c) => `<li><a href="${esc(c.url)}">${esc(c.title)}</a></li>`).join('');
      chips.hidden = false;
      if (tabC instanceof HTMLElement) {
        tabC.querySelector('span').textContent = String(cols.length);
        tabC.hidden = false;
      }
    }
    const pagesBox = document.querySelector('[data-mc-search-pages]');
    const tabP = document.querySelector('[data-mc-tab-pages]');
    if (pages.length && pagesBox instanceof HTMLElement) {
      pagesBox.querySelector('ul').innerHTML = pages.map((p) => `<li><a href="${esc(p.url)}">${esc(p.title)} →</a></li>`).join('');
      pagesBox.hidden = false;
      if (tabP instanceof HTMLElement) {
        tabP.querySelector('span').textContent = String(pages.length);
        tabP.hidden = false;
      }
    }
    const summary = document.querySelector('[data-mc-search-summary]');
    if (summary instanceof HTMLElement) {
      const parts = [`${summary.dataset.products} prodotti`];
      if (cols.length) parts.push(`${cols.length} ${cols.length === 1 ? 'categoria' : 'categorie'}`);
      if (pages.length) parts.push(`${pages.length} ${pages.length === 1 ? 'pagina' : 'pagine'}`);
      summary.textContent = parts.join(' · ');
    }
  } catch (e) {
    /* predictive search unavailable: the product results stay as they are */
  }
})();
