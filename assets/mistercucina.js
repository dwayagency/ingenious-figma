/**
 * MisterCucina · behaviour for the `mc-*` sections.
 *
 * - Carousels ([data-mc-carousel] › [data-mc-track], [data-mc-prev] / [data-mc-next], [data-mc-progress])
 * - Tabs ([data-mc-tabs]) and "La cucina su misura" tabs ([data-mc-curated])
 * - Quote slider ([data-mc-quotes]), countdown ([data-mc-countdown]), hotspots ([data-mc-hotspot])
 * - "Offerte per te" side tab ([data-mc-offers-tab])
 * - Add to cart from MC cards ([data-mc-add-to-cart]) and bundles ([data-mc-add-many]); it uses
 *   Hyper's cart refresh so the cart count and cart drawer update and open as usual.
 *
 * Everything is delegated or initialised per root, and re-initialised on theme editor section loads.
 */

const initialised = new WeakSet();

/* ------------------------------------------------------------------ */
/* Carousels                                                           */
/* ------------------------------------------------------------------ */

/** @param {HTMLElement} root */
function initCarousel(root) {
  const track = root.querySelector('[data-mc-track]');
  if (!(track instanceof HTMLElement)) return;

  const prev = root.querySelector('[data-mc-prev]');
  const next = root.querySelector('[data-mc-next]');
  const progress = root.querySelector('[data-mc-progress]');

  const step = () => {
    const first = track.firstElementChild;
    if (!(first instanceof HTMLElement)) return track.clientWidth;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return first.getBoundingClientRect().width + gap;
  };

  const update = () => {
    const max = track.scrollWidth - track.clientWidth;
    const atStart = track.scrollLeft <= 2;
    const atEnd = track.scrollLeft >= max - 2;
    if (prev instanceof HTMLButtonElement) prev.disabled = atStart;
    if (next instanceof HTMLButtonElement) next.disabled = atEnd || max <= 0;
    if (progress instanceof HTMLElement) {
      const visible = max > 0 ? track.clientWidth / track.scrollWidth : 1;
      const ratio = max > 0 ? track.scrollLeft / max : 0;
      progress.style.setProperty('--mc-progress-width', `${Math.max(visible * 100, 8)}%`);
      progress.style.setProperty('--mc-progress-offset', `${ratio * (1 / visible - 1) * 100}%`);
    }
  };

  prev?.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
  next?.addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
  track.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
  new ResizeObserver(update).observe(track);
  update();
}

/* ------------------------------------------------------------------ */
/* Tabs                                                                */
/* ------------------------------------------------------------------ */

/** @param {HTMLElement} root */
function initTabs(root) {
  const tabs = /** @type {HTMLElement[]} */ (Array.from(root.querySelectorAll('[data-mc-tab]')));

  const select = (/** @type {HTMLElement} */ tab) => {
    for (const t of tabs) {
      const selected = t === tab;
      t.setAttribute('aria-selected', String(selected));
      t.tabIndex = selected ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls') || '');
      if (panel) panel.hidden = !selected;
    }
  };

  const initial = tabs.find((t) => t.getAttribute('aria-selected') === 'true') || tabs[0];

  // Mobile accordion (mc-product-info-tabs): one header button per panel, several panels can be open.
  const accs = /** @type {HTMLElement[]} */ (Array.from(root.querySelectorAll('[data-mc-acc]')));
  const panelOf = (/** @type {HTMLElement} */ el) => document.getElementById(el.getAttribute('aria-controls') || '');
  if (accs.length) {
    const apply = () => {
      const mobile = mcMobileQuery.matches;
      root.classList.toggle('is-accordion', mobile);
      if (mobile) {
        for (const acc of accs) {
          const panel = panelOf(acc);
          if (!panel) continue;
          panel.setAttribute('role', 'region');
          panel.setAttribute('aria-labelledby', acc.id);
          panel.hidden = acc.getAttribute('aria-expanded') !== 'true';
        }
      } else {
        for (const tab of tabs) {
          const panel = panelOf(tab);
          if (!panel) continue;
          panel.setAttribute('role', 'tabpanel');
          panel.setAttribute('aria-labelledby', tab.id);
        }
        select(tabs.find((t) => t.getAttribute('aria-selected') === 'true') || initial);
      }
    };
    for (const acc of accs) {
      acc.addEventListener('click', () => {
        const open = acc.getAttribute('aria-expanded') !== 'true';
        acc.setAttribute('aria-expanded', String(open));
        const panel = panelOf(acc);
        if (panel) panel.hidden = !open;
      });
    }
    mcMobileQuery.addEventListener('change', apply);
    apply();
  }

  tabs.forEach((tab, index) => {
    tab.tabIndex = tab === initial ? 0 : -1;
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      const delta = event.key === 'ArrowRight' ? 1 : -1;
      const target = tabs[(index + delta + tabs.length) % tabs.length];
      if (!target) return;
      target.focus();
      select(target);
    });
  });
}

/** @param {HTMLElement} root */
function initCurated(root) {
  const tabs = root.querySelectorAll('[data-mc-curated-tab]');
  const cards = root.querySelectorAll('[data-mc-curated-card]');

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const index = tab.getAttribute('data-mc-curated-tab');
      tabs.forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
      cards.forEach((card) => {
        if (card instanceof HTMLElement) card.hidden = card.dataset.mcCuratedCard !== index;
      });
    });
  });
}

/* ------------------------------------------------------------------ */
/* Quotes                                                              */
/* ------------------------------------------------------------------ */

/** @param {HTMLElement} root */
function initQuotes(root) {
  const quotes = /** @type {HTMLElement[]} */ (Array.from(root.querySelectorAll('[data-mc-quote]')));
  const counter = root.querySelector('[data-mc-quote-index]');
  if (quotes.length < 2) return;
  let current = 0;

  const show = (/** @type {number} */ index) => {
    current = (index + quotes.length) % quotes.length;
    quotes.forEach((q, i) => (q.hidden = i !== current));
    if (counter) counter.textContent = String(current + 1);
  };

  root.querySelector('[data-mc-quote-prev]')?.addEventListener('click', () => show(current - 1));
  root.querySelector('[data-mc-quote-next]')?.addEventListener('click', () => show(current + 1));
}

/* ------------------------------------------------------------------ */
/* Countdown                                                           */
/* ------------------------------------------------------------------ */

/** @param {HTMLElement} root */
function initCountdown(root) {
  const end = Date.parse(root.dataset.end || '');
  const keep = root.dataset.keep === 'true';
  if (Number.isNaN(end)) return;

  const units = {
    days: root.querySelector('[data-unit="days"]'),
    hours: root.querySelector('[data-unit="hours"]'),
    minutes: root.querySelector('[data-unit="minutes"]'),
    seconds: root.querySelector('[data-unit="seconds"]'),
  };

  const pad = (/** @type {number} */ n) => String(n).padStart(2, '0');

  const tick = () => {
    const diff = Math.max(0, end - Date.now());
    if (diff === 0 && !keep && !window.Shopify?.designMode) {
      root.hidden = true;
      return false;
    }
    const s = Math.floor(diff / 1000);
    if (units.days) units.days.textContent = pad(Math.floor(s / 86400));
    if (units.hours) units.hours.textContent = pad(Math.floor((s % 86400) / 3600));
    if (units.minutes) units.minutes.textContent = pad(Math.floor((s % 3600) / 60));
    if (units.seconds) units.seconds.textContent = pad(s % 60);
    return diff > 0;
  };

  if (tick()) {
    const timer = setInterval(() => {
      if (!root.isConnected || !tick()) clearInterval(timer);
    }, 1000);
  }
}

/* ------------------------------------------------------------------ */
/* Hotspots + offers tab                                               */
/* ------------------------------------------------------------------ */

/** @param {HTMLElement} root */
function initLook(root) {
  const spots = root.querySelectorAll('[data-mc-hotspot]');
  spots.forEach((spot) => {
    spot.querySelector('.mc-hotspot__dot')?.addEventListener('click', () => {
      const open = !spot.classList.contains('is-open');
      spots.forEach((s) => {
        s.classList.remove('is-open');
        s.querySelector('.mc-hotspot__dot')?.setAttribute('aria-expanded', 'false');
      });
      spot.classList.toggle('is-open', open);
      spot.querySelector('.mc-hotspot__dot')?.setAttribute('aria-expanded', String(open));
    });
  });
}

/** @param {HTMLElement} root */
function initOffersTab(root) {
  const key = 'mc-offers-tab-closed';
  let closed = false;
  try {
    closed = sessionStorage.getItem(key) === '1';
  } catch (error) {
    closed = false;
  }
  root.hidden = closed && !window.Shopify?.designMode;
  root.querySelector('[data-mc-offers-close]')?.addEventListener('click', () => {
    root.hidden = true;
    try {
      sessionStorage.setItem(key, '1');
    } catch (error) {
      /* storage unavailable */
    }
  });
}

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
/* Megamenu                                                            */
/* ------------------------------------------------------------------ */

/** @param {HTMLElement} root */
function initMegamenu(root) {
  const triggers = /** @type {HTMLElement[]} */ (Array.from(root.querySelectorAll('[data-mc-mega-open]')));
  const panels = /** @type {HTMLElement[]} */ (Array.from(root.querySelectorAll('[data-mc-mega-panel]')));
  const backdrop = root.querySelector('[data-mc-mega-backdrop]');
  const header = root.closest('#header-component') || root.closest('header');
  let openTimer = 0;
  let closeTimer = 0;
  let current = '';

  // The sticky header can be the containing block of position: fixed children, so measure where the
  // panel really lands and correct by the difference.
  const place = () => {
    const bottom = Math.max(0, Math.round(header ? header.getBoundingClientRect().bottom : root.getBoundingClientRect().bottom));
    const layers = [...panels, backdrop].filter((el) => el instanceof HTMLElement && !el.hidden);
    for (const el of /** @type {HTMLElement[]} */ (layers)) {
      el.style.top = `${bottom}px`;
      const offset = el.getBoundingClientRect().top - bottom;
      if (Math.abs(offset) > 0.5) el.style.top = `${bottom - offset}px`;
      if (el !== backdrop) el.style.maxHeight = `${window.innerHeight - bottom}px`;
    }
  };

  const activateCat = (/** @type {string} */ key) => {
    root.querySelectorAll('[data-mc-mega-pane]').forEach((pane) => {
      if (pane instanceof HTMLElement) pane.hidden = pane.dataset.mcMegaPane !== key;
    });
    root.querySelectorAll('.mc-mega__row').forEach((row) => {
      if (row instanceof HTMLElement) row.classList.toggle('is-active', row.dataset.mcMegaCat === key);
    });
  };

  const close = () => {
    clearTimeout(openTimer);
    current = '';
    panels.forEach((p) => (p.hidden = true));
    if (backdrop instanceof HTMLElement) backdrop.hidden = true;
    triggers.forEach((t) => {
      t.classList.remove('is-active');
      if (t.hasAttribute('aria-expanded')) t.setAttribute('aria-expanded', 'false');
    });
  };

  const open = (/** @type {HTMLElement} */ trigger) => {
    clearTimeout(closeTimer);
    const name = trigger.dataset.mcMegaOpen || '';
    panels.forEach((p) => (p.hidden = p.dataset.mcMegaPanel !== name));
    if (backdrop instanceof HTMLElement) backdrop.hidden = false;
    place();
    triggers.forEach((t) => {
      const active = t === trigger;
      t.classList.toggle('is-active', active);
      if (t.hasAttribute('aria-expanded')) t.setAttribute('aria-expanded', String(active && t.dataset.mcMegaOpen === name));
    });
    if (name === 'cats') activateCat(trigger.dataset.mcMegaCat || '1-1');
    current = name;
  };

  triggers.forEach((trigger) => {
    trigger.addEventListener('mouseenter', () => {
      clearTimeout(openTimer);
      openTimer = window.setTimeout(() => open(trigger), current ? 0 : 120);
    });
    trigger.addEventListener('mouseleave', () => clearTimeout(openTimer));
    if (trigger instanceof HTMLButtonElement) {
      trigger.addEventListener('click', () => (trigger.classList.contains('is-active') && current ? close() : open(trigger)));
    }
    trigger.addEventListener('focus', () => open(trigger));
  });

  root.querySelectorAll('.mc-mega__row').forEach((row) => {
    const activate = () => row instanceof HTMLElement && activateCat(row.dataset.mcMegaCat || '');
    row.addEventListener('mouseenter', activate);
    row.addEventListener('focus', activate);
  });

  root.addEventListener('mouseleave', () => {
    clearTimeout(openTimer);
    closeTimer = window.setTimeout(close, 250);
  });
  root.addEventListener('mouseenter', () => clearTimeout(closeTimer));
  backdrop?.addEventListener('click', close);
  // The backdrop is inside the menu root, so moving onto it counts as leaving the menu.
  backdrop?.addEventListener('mouseenter', () => {
    clearTimeout(openTimer);
    closeTimer = window.setTimeout(close, 250);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && current) close();
  });
  // Horizon scrolls .page-wrapper, not the window: listen to every scroll.
  document.addEventListener('scroll', () => current && place(), { passive: true, capture: true });
  window.addEventListener('resize', () => current && place());

  // Brand search and A–Z
  const search = root.querySelector('[data-mc-brand-search]');
  const list = root.querySelector('[data-mc-brand-list]');
  search?.addEventListener('input', () => {
    if (!(search instanceof HTMLInputElement) || !list) return;
    const q = search.value.trim().toLowerCase();
    list.querySelectorAll('.mc-mega__az-group').forEach((group) => {
      let any = false;
      group.querySelectorAll('li[data-mc-brand]').forEach((li) => {
        const match = !q || (li.getAttribute('data-mc-brand') || '').includes(q);
        if (li instanceof HTMLElement) li.hidden = !match;
        any = any || match;
      });
      if (group instanceof HTMLElement) group.hidden = !any;
    });
  });
  root.querySelectorAll('[data-mc-letter], [data-mc-brand-all]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const id = (link.getAttribute('href') || '').slice(1);
      const target = id && document.getElementById(id);
      const panel = root.querySelector('[data-mc-mega-panel="brands"]');
      if (!target || !(panel instanceof HTMLElement)) return;
      event.preventDefault();
      panel.scrollTo({ top: target.offsetTop - 16, behavior: 'smooth' });
    });
  });
}

/* ------------------------------------------------------------------ */
/* Mobile menu                                                         */
/* ------------------------------------------------------------------ */

/** @param {HTMLElement} dialog */
function initMobileMenu(dialog) {
  if (!(dialog instanceof HTMLDialogElement)) return;
  const views = /** @type {HTMLElement[]} */ (Array.from(dialog.querySelectorAll('[data-mc-mm-view]')));
  const show = (/** @type {string} */ key) => views.forEach((v) => (v.hidden = v.dataset.mcMmView !== key));

  const open = () => {
    show('root');
    if (!dialog.open) dialog.showModal();
  };

  // Horizon's hamburger opens this menu instead of Horizon's drawer below 990 px.
  document.addEventListener(
    'click',
    (event) => {
      const target = event.target instanceof Element ? event.target : null;
      const burger = target?.closest('#header-component .header__icon--menu, [data-mc-mm-open]');
      if (!burger || !window.matchMedia('(max-width: 989px)').matches || !dialog.isConnected) return;
      event.preventDefault();
      event.stopPropagation();
      open();
    },
    true
  );

  dialog.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (target === dialog) return dialog.close();
    const opener = target?.closest('[data-mc-mm-open]');
    if (opener instanceof HTMLElement) {
      show(opener.dataset.mcMmOpen || 'root');
      return;
    }
    if (target?.closest('[data-mc-mm-back]')) return show('root');
    if (target?.closest('[data-mc-mm-close]')) dialog.close();
  });

  const search = dialog.querySelector('[data-mc-mm-brand-search]');
  search?.addEventListener('input', () => {
    if (!(search instanceof HTMLInputElement)) return;
    const q = search.value.trim().toLowerCase();
    let shown = 0;
    dialog.querySelectorAll('[data-mc-mm-brand-list] li').forEach((li) => {
      if (!(li instanceof HTMLElement)) return;
      li.hidden = !!q && !(li.dataset.mcBrand || '').includes(q);
      if (!li.hidden) shown += 1;
    });
    dialog.querySelectorAll('[data-mc-mm-az-group]').forEach((group) => {
      if (group instanceof HTMLElement) group.hidden = !group.querySelector('li:not([hidden])');
    });
    dialog.querySelectorAll('[data-mc-mm-brand-top]').forEach((el) => {
      if (el instanceof HTMLElement) el.hidden = !!q;
    });
    const empty = dialog.querySelector('[data-mc-mm-brand-empty]');
    if (empty instanceof HTMLElement) empty.hidden = shown > 0;
  });
}

/* ------------------------------------------------------------------ */
/* Add to cart                                                         */
/* ------------------------------------------------------------------ */

const root = () => window.Shopify?.routes?.root || '/';

/** @param {{ item_count?: number } | null | undefined} cart */
function syncHeaderCount(cart) {
  const count = document.querySelector('.mc-site-header__count');
  if (count && cart && cart.item_count != null) count.textContent = String(cart.item_count);
}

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

    syncHeaderCount(cart);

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

/** @param {HTMLButtonElement} button @param {Array<{id: number, quantity: number}>} items */
async function handleAdd(button, items) {
  if (button.classList.contains('is-loading')) return;
  const label = button.querySelector('.mc-btn__label');
  const original = label?.textContent;
  button.classList.add('is-loading');
  button.setAttribute('aria-busy', 'true');

  const ok = await addToCart(button, items);

  button.classList.remove('is-loading');
  button.removeAttribute('aria-busy');
  if (ok && label) {
    button.classList.add('is-added');
    label.textContent = button.dataset.labelAdded || 'Aggiunto!';
    setTimeout(() => {
      button.classList.remove('is-added');
      label.textContent = original || '';
    }, 2000);
  }
}

document.addEventListener('click', (event) => {
  const target = event.target instanceof Element ? event.target : null;
  const single = target?.closest('[data-mc-add-to-cart]');
  if (single instanceof HTMLButtonElement) {
    event.preventDefault();
    event.stopPropagation();
    /** @type {{id: number, quantity: number, properties?: Record<string, string>}} */
    const item = { id: Number(single.dataset.variantId), quantity: 1 };
    // Garanzia+ from a cart line (snippet mc-cart-line-meta): link it to the appliance.
    if (single.dataset.mcParent) {
      item.properties = { 'Abbinato a': single.dataset.mcParentTitle || '', _mc_parent: single.dataset.mcParent };
    }
    handleAdd(single, [item]);
    return;
  }
  const many = target?.closest('[data-mc-add-many]');
  if (many instanceof HTMLButtonElement) {
    event.preventDefault();
    const ids = (many.dataset.mcAddMany || '').split(',').map(Number).filter(Boolean);
    if (ids.length) handleAdd(many, ids.map((id) => ({ id, quantity: 1 })));
  }
});

/* Mobile sort pill (blocks/filters.liquid): reload with the new sort_by, keeping filters and query */
document.addEventListener('change', (event) => {
  const select = event.target;
  if (!(select instanceof HTMLSelectElement) || !select.matches('[data-mc-sort]')) return;
  const url = new URL(window.location.href);
  url.searchParams.set('sort_by', select.value);
  url.searchParams.delete('page');
  window.location.assign(url.toString());
});

/* ------------------------------------------------------------------ */
/* PLP "Carica altri prodotti" (snippet mc-load-more, boards 02 / M02): */
/* fetches the next page of the section and appends its product cards. */
/* The link still works without JavaScript (it opens the next page).   */
/* ------------------------------------------------------------------ */

document.addEventListener('click', async (event) => {
  const target = event.target instanceof Element ? event.target : null;
  const button = target?.closest('[data-mc-load-more]');
  if (!(button instanceof HTMLAnchorElement) || button.classList.contains('is-loading')) return;
  const root = button.closest('[data-mc-load-more-root]');
  const grid = button.closest('results-list, .main-collection-grid')?.querySelector('[ref="grid"]');
  if (!(root instanceof HTMLElement) || !grid) return;
  event.preventDefault();

  button.classList.add('is-loading');
  button.setAttribute('aria-busy', 'true');
  try {
    const url = new URL(button.href, window.location.origin);
    url.searchParams.set('section_id', root.dataset.sectionId || '');
    const response = await fetch(url.toString(), { headers: { Accept: 'text/html' } });
    if (!response.ok) throw new Error(String(response.status));
    const page = new DOMParser().parseFromString(await response.text(), 'text/html');
    const items = page.querySelectorAll('[ref="grid"] > [ref="cards[]"]');
    if (!items.length) throw new Error('empty');
    const firstNew = items[0];
    grid.append(...Array.from(items, (item) => document.importNode(item, true)));

    const nextRoot = page.querySelector('[data-mc-load-more-root]');
    const shown = grid.querySelectorAll(':scope > [ref="cards[]"]').length;
    const total = Number(button.dataset.total) || shown;
    const counter = root.querySelector('[data-mc-load-more-shown]');
    const fill = root.querySelector('[data-mc-load-more-fill]');
    if (counter) counter.textContent = String(Math.min(shown, total));
    if (fill instanceof HTMLElement) fill.style.width = `${Math.min(100, Math.round((shown / total) * 100))}%`;

    const nextButton = nextRoot?.querySelector('[data-mc-load-more]');
    if (nextButton instanceof HTMLAnchorElement) {
      button.href = nextButton.href;
    } else {
      button.remove();
    }
    // Move focus to the first new product, so keyboard users continue from there.
    const firstLink = grid.querySelector(`[id="${firstNew.id}"] a[href]`);
    if (firstLink instanceof HTMLElement) firstLink.focus({ preventScroll: true });
  } catch (error) {
    // Fall back to the plain link (next page).
    window.location.href = button.href;
  } finally {
    button.classList.remove('is-loading');
    button.removeAttribute('aria-busy');
  }
});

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
    const component = document.querySelector('cart-items-component');
    const anyComponent = /** @type {any} */ (component);
    if (anyComponent && typeof anyComponent.updateQuantity === 'function') {
      // Same path as the remove button: re-renders drawer and cart page, then fires lines-update again
      // so the next orphan (if any) is removed too.
      mcOrphanCheck = false;
      await anyComponent.updateQuantity({ line: index + 1, quantity: 0, action: 'remove' });
      return;
    }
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

if (document.querySelector('cart-items-component') || /\/cart\/?$/.test(window.location.pathname)) {
  window.setTimeout(removeOrphanAddons, 800);
}

/* Network error while adding from the product page: Horizon only logs it, so tell the shopper in the
   form's error slot (blocks/buy-buttons.liquid, ref addToCartTextError). The cart is unchanged. */
document.addEventListener('shopify:cart:error', (event) => {
  const anyEvent = /** @type {any} */ (event);
  if ((anyEvent.code || anyEvent.detail?.code) !== 'SERVICE_UNAVAILABLE') return;
  const form = event.target instanceof Element ? event.target.closest('product-form-component') : null;
  const box = form?.querySelector('[ref="addToCartTextError"]');
  if (!(box instanceof HTMLElement)) return;
  box.querySelector(':scope > .mc-net-error')?.remove();
  const message = document.createElement('span');
  message.className = 'mc-net-error';
  message.setAttribute('role', 'alert');
  message.textContent = 'Connessione non disponibile: il prodotto non è stato aggiunto. Riprova.';
  box.append(message);
  box.classList.remove('hidden');
  window.setTimeout(() => {
    message.remove();
    box.classList.add('hidden');
  }, 6000);
});

/* ------------------------------------------------------------------ */
/* Search: open the results panel right on top of the header bar       */
/* ------------------------------------------------------------------ */

function placeSearchPanel() {
  const bar = document.querySelector('#header-component .mc-searchbar');
  const modal = document.getElementById('search-modal');
  if (!(bar instanceof HTMLElement) || !(modal instanceof HTMLElement)) return;
  const rect = bar.getBoundingClientRect();
  if (!rect.width) {
    modal.style.removeProperty('--mc-search-left');
    modal.style.removeProperty('--mc-search-width');
    modal.style.removeProperty('--mc-search-top');
    modal.style.removeProperty('--mc-search-shift');
    return;
  }
  const end = document.querySelector('#header-component header-actions');
  const right = end instanceof HTMLElement ? end.getBoundingClientRect().right : rect.right;
  modal.style.setProperty('--mc-search-left', `${Math.round(rect.left)}px`);
  modal.style.setProperty('--mc-search-width', `${Math.round(Math.max(rect.width, right - rect.left))}px`);
  modal.style.setProperty('--mc-search-top', `${Math.round(rect.top - 4)}px`);
  modal.style.setProperty('--mc-search-shift', '0px');
}

document.addEventListener(
  'click',
  (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('.mc-search, .search-action')) placeSearchPanel();
  },
  true
);
window.addEventListener('resize', () => {
  if (document.querySelector('#search-modal .search-modal__content[open]')) placeSearchPanel();
});

/* ------------------------------------------------------------------ */
/* Category landing: best sellers sorted by sales                      */
/* ------------------------------------------------------------------ */

/** @param {HTMLElement} list */
function initBestSellers(list) {
  const url = list.dataset.mcBest;
  const count = Number(list.dataset.mcBestCount) || 5;
  if (!url) return;
  fetch(url, { headers: { Accept: 'text/html' } })
    .then((response) => (response.ok ? response.text() : ''))
    .then((html) => {
      const template = document.createElement('template');
      template.innerHTML = html;
      const items = [...template.content.children].filter((el) => el.tagName === 'LI').slice(0, count);
      if (items.length) list.replaceChildren(...items);
    })
    .catch(() => {});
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
/* Product page gallery: "Zoom" button opens the zoom on the current photo */
/* ------------------------------------------------------------------ */

/** @param {HTMLElement} button */
function initGalleryZoom(button) {
  button.addEventListener('click', () => {
    const gallery = button.closest('media-gallery');
    const slide = gallery?.querySelector('slideshow-slide[aria-hidden="false"]') || gallery?.querySelector('slideshow-slide');
    if (slide instanceof HTMLElement) slide.click();
  });
}

/* ------------------------------------------------------------------ */
/* Footer: link columns are accordions on mobile, always open on desktop */
/* ------------------------------------------------------------------ */

const mcMobileQuery = window.matchMedia('(max-width: 749px)');

/** @param {HTMLElement} details */
function initFooterAccordion(details) {
  if (!(details instanceof HTMLDetailsElement)) return;
  const sync = () => {
    details.open = !mcMobileQuery.matches;
  };
  sync();
  mcMobileQuery.addEventListener('change', sync);
  details.querySelector('summary')?.addEventListener('click', (event) => {
    if (!mcMobileQuery.matches) event.preventDefault();
  });
}

/* ------------------------------------------------------------------ */
/* Newsletter popup (M01)                                              */
/* ------------------------------------------------------------------ */

/** @param {HTMLElement} root */
function initNewsletterPopup(root) {
  const dialog = /** @type {HTMLDialogElement} */ (root);
  if (typeof dialog.showModal !== 'function') return;
  const key = 'mc-nl-popup-until';
  const days = Number(dialog.dataset.days) || 14;
  const delay = (Number(dialog.dataset.delay) || 12) * 1000;

  const snooze = () => {
    try {
      localStorage.setItem(key, String(Date.now() + days * 86400000));
    } catch (error) {
      /* storage unavailable */
    }
  };
  const snoozed = () => {
    try {
      return Number(localStorage.getItem(key) || 0) > Date.now();
    } catch (error) {
      return false;
    }
  };
  const open = () => {
    if (dialog.open) return;
    // Never on top of another open dialog (cart drawer, search, menu).
    if (document.querySelector('dialog[open]')) return;
    dialog.showModal();
  };
  const close = () => {
    if (dialog.open) dialog.close();
  };

  dialog.querySelector('[data-mc-nl-close]')?.addEventListener('click', close);
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) close();
  });
  dialog.addEventListener('close', snooze);
  dialog.querySelector('form')?.addEventListener('submit', snooze);

  if (window.Shopify?.designMode) {
    document.addEventListener('shopify:section:select', (event) => {
      const id = /** @type {CustomEvent} */ (event).detail?.sectionId;
      if (id && dialog.closest(`#shopify-section-${id}`) && !dialog.open) dialog.showModal();
    });
    document.addEventListener('shopify:section:deselect', close);
    return;
  }

  // After a submit the page reloads at #McNewsletterPopup: show the message or the error.
  if (window.location.hash === '#McNewsletterPopup') {
    dialog.showModal();
    return;
  }
  if (snoozed()) return;
  window.setTimeout(open, delay);
}

/* ------------------------------------------------------------------ */
/* Header "Categorie" menu: close on outside click and Escape (M12)    */
/* ------------------------------------------------------------------ */

document.addEventListener('click', (event) => {
  const target = /** @type {Element | null} */ (event.target instanceof Element ? event.target : null);
  document.querySelectorAll('details.mc-searchbar__cats[open]').forEach((details) => {
    if (!target || !details.contains(target)) details.removeAttribute('open');
  });
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  document.querySelectorAll('details.mc-searchbar__cats[open]').forEach((details) => {
    details.removeAttribute('open');
    details.querySelector('summary')?.focus();
  });
});

/* ------------------------------------------------------------------ */
/* Init                                                                */
/* ------------------------------------------------------------------ */

const initialisers = /** @type {Array<[string, (el: HTMLElement) => void]>} */ ([
  ['[data-mc-carousel]', initCarousel],
  ['[data-mc-tabs]', initTabs],
  ['[data-mc-curated]', initCurated],
  ['[data-mc-quotes]', initQuotes],
  ['[data-mc-countdown]', initCountdown],
  ['[data-mc-look]', initLook],
  ['[data-mc-offers-tab]', initOffersTab],
  ['[data-mc-warranty]', initWarranty],
  ['[data-mc-mega]', initMegamenu],
  ['[data-mc-mobile-menu]', initMobileMenu],
  ['[data-mc-best]', initBestSellers],
  ['[data-mc-brands-page]', initBrandsPage],
  ['[data-mc-gallery-zoom]', initGalleryZoom],
  ['[data-mc-footer-acc]', initFooterAccordion],
  ['[data-mc-nl-popup]', initNewsletterPopup],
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

window.FoxTheme?.pubsub?.subscribe?.(window.FoxTheme.pubsub.PUB_SUB_EVENTS.cartUpdate, (event) => {
  syncHeaderCount(event.cart);
});

document.addEventListener('shopify:section:load', (event) => {
  if (event.target instanceof HTMLElement) init(event.target);
});

/* ------------------------------------------------------------------ */
/* Product comparison: "Confronta" (snippet mc-compare-toggle, Figma   */
/* `Card prodotto · lista`) and the comparison popup (table as in the  */
/* "Confronta prodotti" board). Up to 4 products, kept in the browser; */
/* the popup opens from the second product on. Data: product template  */
/* product.mc-compare (?view=mc-compare).                              */
/* ------------------------------------------------------------------ */

const COMPARE_KEY = 'mc-compare';
const COMPARE_MAX = 4;

/** @returns {string[]} */
function compareList() {
  try {
    const value = JSON.parse(localStorage.getItem(COMPARE_KEY) || '[]');
    return Array.isArray(value) ? value.filter((h) => typeof h === 'string' && h).slice(0, COMPARE_MAX) : [];
  } catch {
    return [];
  }
}

/** @param {string[]} list */
function saveCompareList(list) {
  try {
    localStorage.setItem(COMPARE_KEY, JSON.stringify(list.slice(0, COMPARE_MAX)));
  } catch {
    /* storage unavailable: the comparison lasts for this page only */
  }
  syncCompareUi();
}

/** @param {string} text */
function decodeEntities(text) {
  return new DOMParser().parseFromString(text, 'text/html').documentElement.textContent || '';
}

/** @type {Map<string, Promise<any>>} */
const compareCache = new Map();

/** @param {string} handle */
function compareData(handle) {
  let request = compareCache.get(handle);
  if (!request) {
    request = fetch(`${root()}products/${encodeURIComponent(handle)}?view=mc-compare`)
      .then((response) => {
        if (!response.ok) throw Object.assign(new Error(String(response.status)), { status: response.status });
        return response.json();
      })
      .catch((error) => {
        compareCache.delete(handle);
        throw error;
      });
    compareCache.set(handle, request);
  }
  return request;
}

/**
 * @param {string} tag
 * @param {Record<string, string>} [attrs]
 * @param {Array<Node | string | null | undefined>} [children]
 */
function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  for (const child of children) if (child != null) node.append(child);
  return node;
}

/** @type {HTMLDialogElement | null} */
let compareDialog = null;
/** @type {HTMLElement | null} */
let comparePill = null;

function syncCompareUi() {
  const list = compareList();
  document.querySelectorAll('input[data-mc-compare]').forEach((input) => {
    if (!(input instanceof HTMLInputElement)) return;
    const checked = list.includes(input.dataset.mcCompare || '');
    input.checked = checked;
    const label = input.closest('.mc-compare-toggle')?.querySelector('[data-mc-compare-label]');
    if (label) {
      label.textContent = !checked
        ? 'Confronta'
        : list.length < 2
          ? 'Nel confronto · scegli un altro prodotto'
          : `Nel confronto (${list.length})`;
    }
  });

  if (list.length >= 2 && !comparePill) {
    comparePill = el('div', { class: 'mc-compare-pill', role: 'region', 'aria-label': 'Confronto prodotti' }, [
      el('button', { type: 'button', class: 'mc-compare-pill__open', 'data-mc-compare-open': '' }, [
        el('span', { 'data-mc-compare-pill-text': '' }),
      ]),
      el('button', { type: 'button', class: 'mc-compare-pill__clear', 'data-mc-compare-clear': '', 'aria-label': 'Svuota il confronto' }, ['×']),
    ]);
    document.body.append(comparePill);
  }
  if (comparePill) {
    comparePill.hidden = list.length < 2;
    const text = comparePill.querySelector('[data-mc-compare-pill-text]');
    if (text) text.textContent = `Confronta prodotti (${list.length})`;
  }
  if (compareDialog?.open) {
    if (list.length < 2) compareDialog.close();
    else renderCompare();
  }
}

function ensureCompareDialog() {
  if (compareDialog) return compareDialog;
  const dialog = /** @type {HTMLDialogElement} */ (
    el('dialog', { class: 'mc-compare is-diff-on', 'aria-labelledby': 'McCompareTitle' })
  );
  dialog.innerHTML = `
    <div class="mc-compare__panel">
      <div class="mc-compare__head">
        <h2 class="mc-compare__title" id="McCompareTitle">Confronta prodotti</h2>
        <label class="mc-compare__diff">
          <input type="checkbox" data-mc-compare-diff checked>
          <span class="mc-compare__switch" aria-hidden="true"></span>
          Evidenzia le differenze
        </label>
        <button type="button" class="mc-compare__close" data-mc-compare-close aria-label="Chiudi il confronto">
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
        </button>
      </div>
      <div class="mc-compare__body" data-mc-compare-body></div>
      <p class="mc-compare__note">Le righe evidenziate mostrano le differenze tra i modelli.</p>
    </div>`;
  dialog.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (target === dialog || target?.closest('[data-mc-compare-close]')) {
      dialog.close();
      return;
    }
    const remove = target?.closest('[data-mc-compare-remove]');
    if (remove instanceof HTMLElement) {
      saveCompareList(compareList().filter((h) => h !== remove.dataset.mcCompareRemove));
    }
  });
  dialog.addEventListener('change', (event) => {
    const input = event.target;
    if (input instanceof HTMLInputElement && input.matches('[data-mc-compare-diff]')) {
      dialog.classList.toggle('is-diff-on', input.checked);
    }
  });
  dialog.addEventListener('close', () => document.documentElement.classList.remove('mc-compare-open'));
  document.body.append(dialog);
  compareDialog = dialog;
  return dialog;
}

let compareRenderId = 0;

async function renderCompare() {
  const dialog = ensureCompareDialog();
  const body = dialog.querySelector('[data-mc-compare-body]');
  if (!body) return;
  const renderId = ++compareRenderId;
  const list = compareList();
  if (!body.firstElementChild) body.replaceChildren(el('p', { class: 'mc-compare__status' }, ['Caricamento del confronto…']));

  const results = await Promise.allSettled(list.map(compareData));
  if (renderId !== compareRenderId) return;

  // Products that no longer exist (404) leave the comparison
  const missing = list.filter((_, i) => {
    const result = results[i];
    return result?.status === 'rejected' && result.reason?.status === 404;
  });
  if (missing.length) {
    saveCompareList(list.filter((h) => !missing.includes(h)));
    return;
  }
  const items = results.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []));
  if (items.length < 2) {
    const retry = el('button', { type: 'button', class: 'mc-btn mc-btn--primary mc-btn--sm' }, ['Riprova']);
    retry.addEventListener('click', () => renderCompare());
    body.replaceChildren(
      el('div', { class: 'mc-compare__status', role: 'alert' }, [
        el('p', {}, ['Non è stato possibile caricare il confronto.']),
        retry,
      ])
    );
    return;
  }

  /** @type {string[]} */
  const labels = [];
  /** @type {Array<Map<string, string>>} */
  const specs = items.map((item) => {
    const map = new Map();
    for (const [label, value] of item.specs || []) {
      if (!labels.includes(label)) labels.push(label);
      map.set(label, decodeEntities(String(value)));
    }
    return map;
  });

  const headRow = el('tr', {}, [
    el('th', { scope: 'col', class: 'mc-compare__intro' }, [
      el('strong', {}, [`${items.length} prodotti selezionati`]),
      el('span', {}, [`Puoi confrontare fino a ${COMPARE_MAX} prodotti.`]),
    ]),
    ...items.map((item) => {
      const media = el('a', { class: 'mc-compare__media', href: item.url, tabindex: '-1', 'aria-hidden': 'true' });
      if (item.image) media.append(el('img', { src: item.image, alt: '', loading: 'lazy', width: '400', height: '400' }));
      const price = el('p', { class: 'mc-compare__price' }, [el('span', {}, [item.price])]);
      if (item.compare_at) price.append(' ', el('s', {}, [item.compare_at]));
      const button = item.available
        ? el(
            'button',
            {
              type: 'button',
              class: 'mc-btn mc-btn--accent mc-btn--sm mc-compare__atc',
              'data-mc-add-to-cart': '',
              'data-variant-id': String(item.variant_id),
            },
            [el('span', { class: 'mc-btn__label' }, ['Aggiungi al carrello'])]
          )
        : el('button', { type: 'button', class: 'mc-btn mc-btn--muted mc-btn--sm mc-compare__atc', disabled: '' }, [
            'Non disponibile',
          ]);
      return el('th', { scope: 'col', class: 'mc-compare__product' }, [
        media,
        el('a', { class: 'mc-compare__name', href: item.url }, [item.title]),
        price,
        button,
        el('button', { type: 'button', class: 'mc-compare__remove', 'data-mc-compare-remove': item.handle }, [
          'Rimuovi dal confronto',
        ]),
      ]);
    }),
  ]);

  /** @param {string} label @param {Array<Node | string>} cells @param {string[]} texts */
  const row = (label, cells, texts) => {
    // The product code is always different: not a difference worth highlighting
    const differs =
      label !== 'Codice prodotto' && new Set(texts.map((t) => t.replace(/\s+/g, ' ').trim().toLowerCase())).size > 1;
    return el('tr', differs ? { class: 'is-diff' } : {}, [
      el('th', { scope: 'row' }, [label]),
      ...cells.map((cell) => el('td', {}, [cell])),
    ]);
  };

  const rows = labels.map((label) => {
    const texts = specs.map((map) => map.get(label) || '—');
    return row(label, texts, texts);
  });
  const availability = items.map((item) => {
    const cell = el('div', { class: 'mc-compare__availability' });
    cell.innerHTML = item.availability_html || '—';
    return cell;
  });
  rows.push(row('Disponibilità', availability, availability.map((cell) => cell.textContent || '')));
  rows.push(row('Prezzo', items.map((item) => item.price), items.map((item) => item.price)));

  const table = el('table', { class: 'mc-compare__table' }, [
    el('caption', { class: 'visually-hidden' }, ['Confronto delle caratteristiche dei prodotti selezionati']),
    el('thead', {}, [headRow]),
    el('tbody', {}, rows),
  ]);
  table.style.setProperty('--mc-compare-cols', String(items.length));
  // More than 3 products: 3 columns at a time, the others in a slider (arrows, swipe, snap per product)
  table.classList.toggle('is-slider', items.length > 3);
  const scroller = el('div', { class: 'mc-compare__scroll' }, [table]);
  const arrow = (dir) =>
    el(
      'button',
      {
        type: 'button',
        class: `mc-compare__arrow mc-compare__arrow--${dir}`,
        'aria-label': dir === 'prev' ? 'Prodotti precedenti' : 'Prodotti successivi',
        hidden: '',
      },
      [dir === 'prev' ? '‹' : '›']
    );
  const prev = arrow('prev');
  const next = arrow('next');
  const counter = el('p', { class: 'mc-compare__counter', 'aria-live': 'polite', hidden: '' });
  const intro = table.querySelector('.mc-compare__intro');
  intro?.append(counter);

  const columns = () => Array.from(table.querySelectorAll('thead th.mc-compare__product'));
  const step = () => columns()[0]?.getBoundingClientRect().width || scroller.clientWidth / 2;
  const updateNav = () => {
    const overflow = scroller.scrollWidth - scroller.clientWidth > 2;
    prev.hidden = next.hidden = counter.hidden = !overflow;
    if (!overflow) return;
    prev.disabled = scroller.scrollLeft <= 2;
    next.disabled = scroller.scrollLeft >= scroller.scrollWidth - scroller.clientWidth - 2;
    const first = Math.round(scroller.scrollLeft / step());
    const visible = Math.max(1, Math.floor((scroller.clientWidth - (intro?.getBoundingClientRect().width || 0)) / step() + 0.05));
    const last = Math.min(items.length, first + visible);
    counter.textContent =
      visible > 1 ? `Prodotti ${first + 1}–${last} di ${items.length}` : `Prodotto ${first + 1} di ${items.length}`;
  };
  prev.addEventListener('click', () => scroller.scrollBy({ left: -step(), behavior: 'smooth' }));
  next.addEventListener('click', () => scroller.scrollBy({ left: step(), behavior: 'smooth' }));
  scroller.addEventListener('scroll', () => window.requestAnimationFrame(updateNav), { passive: true });
  new ResizeObserver(updateNav).observe(scroller);

  body.replaceChildren(el('div', { class: 'mc-compare__slider' }, [scroller, prev, next]));
  updateNav();
}

function openCompare() {
  if (compareList().length < 2) return;
  const dialog = ensureCompareDialog();
  if (!dialog.open) {
    dialog.showModal();
    document.documentElement.classList.add('mc-compare-open');
  }
  renderCompare();
}

document.addEventListener('change', (event) => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || !input.matches('input[data-mc-compare]')) return;
  const handle = input.dataset.mcCompare || '';
  const list = compareList().filter((h) => h !== handle);
  if (input.checked) {
    if (list.length >= COMPARE_MAX) {
      input.checked = false;
      const toggle = input.closest('.mc-compare-toggle');
      toggle?.parentElement?.querySelector(':scope > .mc-compare-notice')?.remove();
      const notice = el('p', { class: 'mc-compare-notice', role: 'status' }, [
        `Puoi confrontare fino a ${COMPARE_MAX} prodotti: rimuovine uno dal confronto.`,
      ]);
      toggle?.after(notice);
      window.setTimeout(() => notice.remove(), 5000);
      openCompare();
      return;
    }
    list.push(handle);
  }
  saveCompareList(list);
  if (input.checked && list.length >= 2) openCompare();
});

document.addEventListener('click', (event) => {
  const target = event.target instanceof Element ? event.target : null;
  if (target?.closest('[data-mc-compare-open]')) openCompare();
  else if (target?.closest('[data-mc-compare-clear]')) saveCompareList([]);
});

// Other tabs, product cards loaded later (filters, "Carica altri") and back/forward cache
window.addEventListener('storage', (event) => {
  if (event.key === COMPARE_KEY) syncCompareUi();
});
window.addEventListener('pageshow', syncCompareUi);
new MutationObserver((records) => {
  if (records.some((r) => Array.from(r.addedNodes).some((n) => n instanceof Element && (n.matches('input[data-mc-compare]') || n.querySelector('input[data-mc-compare]'))))) {
    syncCompareUi();
  }
}).observe(document.body, { childList: true, subtree: true });
syncCompareUi();

/* ------------------------------------------------------------------ */
/* Hero slider, MisterCucina layout (Hyper slideshow with "Layout      */
/* MisterCucina" on, Figma 1:1443): counter "01 / 04", arrows and the  */
/* numbered topics with a progress bar, synced with Hyper's Swiper.     */
/* ------------------------------------------------------------------ */

function initMcHero(/** @type {any} */ host) {
  if (host.dataset.mcHeroReady) return;
  const slider = host.sliderInstance?.slider;
  if (!slider) {
    window.setTimeout(() => initMcHero(host), 200);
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
function initMcPdpCompare() {
  const box = document.querySelector('.mc-pdp-compare');
  if (!box || typeof CompareUtils === 'undefined') return;
  const input = box.querySelector('.js-compare-checkbox');
  const openBtn = box.querySelector('[data-mc-compare-open]');
  const hint = box.querySelector('[data-mc-compare-hint]');
  const countEl = box.querySelector('[data-mc-compare-count]');

  const refresh = () => {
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
    input.addEventListener('change', () => {
      // compare.js updates the list on the same event: read it on the next tick
      setTimeout(() => {
        refresh();
        if (input.checked && CompareUtils.getProductsCount() >= 2) openDrawer();
      }, 0);
    });
  }
  const pubsub = window.FoxTheme && window.FoxTheme.pubsub;
  if (pubsub && pubsub.subscribe) {
    pubsub.subscribe('compare:add', refresh);
    pubsub.subscribe('compare:remove', refresh);
  }
  document.addEventListener('mc:compare-change', refresh);
  window.addEventListener('storage', refresh);
  refresh();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => initMcPdpCompare());
else initMcPdpCompare();
