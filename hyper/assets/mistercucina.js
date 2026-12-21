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
/* mc-garanzia). When the product form adds the product, the ticked     */
/* add-ons (real Shopify products) are added right after it as separate */
/* lines with the property "Abbinato a" (product title) and the hidden  */
/* "_mc_parent" (variant id), so cart and order show the link.          */
/* ------------------------------------------------------------------ */

// Hyper's product form fires "product-ajax:added" (assets/theme.js, ProductForm) after the add.
document.addEventListener('product-ajax:added', (event) => {
  const added = /** @type {any} */ (event).detail?.product;
  const variantId = String(added?.variant_id || added?.id || '');
  if (!variantId) return;
  // The section whose product form holds this variant, with ticked add-ons
  const section = Array.from(document.querySelectorAll('.shopify-section')).find((el) =>
    Array.from(el.querySelectorAll('form[is="product-form"] [name="id"]')).some(
      (input) => input instanceof HTMLInputElement || input instanceof HTMLSelectElement ? input.value === variantId : false
    )
  );
  if (!section) return;
  const ticked = Array.from(section.querySelectorAll('[data-mc-addons] input[data-mc-addon]:checked'));
  if (!ticked.length) return;
  const title = added?.product_title || document.title;
  const items = ticked
    .map((input) => Number(input instanceof HTMLElement ? input.dataset.variantId : 0))
    .filter(Boolean)
    .map((id) => ({ id, quantity: 1, properties: { 'Abbinato a': title, _mc_parent: variantId } }));
  if (!items.length) return;
  const host = ticked[0].closest('[data-mc-addons]');
  if (host instanceof HTMLElement) addToCart(host, items);
});

/* ------------------------------------------------------------------ */
/* Orphan add-ons: when a product leaves the cart, its services and     */
/* Garanzia+ lines (property _mc_parent = its variant id) go too.       */
/* Theme-level only: a shopper editing the cart through the Ajax API    */
/* can bypass it (see docs/SHOPIFY_PLATFORM_LIMITATIONS.md).            */
/* ------------------------------------------------------------------ */

let mcOrphanCheck = false;

async function removeOrphanAddons() {
  if (mcOrphanCheck) return;
  mcOrphanCheck = true;
  try {
    const cart = await (await fetch(`${root()}cart.js`, { headers: { Accept: 'application/json' } })).json();
    /** @type {Array<{key: string, variant_id: number, properties?: Record<string, string>}>} */
    const items = cart.items || [];
    const parents = new Set(items.filter((i) => !i.properties?._mc_parent).map((i) => String(i.variant_id)));
    const index = items.findIndex((i) => i.properties?._mc_parent && !parents.has(String(i.properties._mc_parent)));
    if (index < 0) return;
    const updates = Object.fromEntries(
      items.filter((i) => i.properties?._mc_parent && !parents.has(String(i.properties._mc_parent))).map((i) => [i.key, 0])
    );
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
