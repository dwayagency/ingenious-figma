/**
 * MisterCucina · behaviour for the `mc-*` sections.
 *
 * - Carousels ([data-mc-carousel] › [data-mc-track], [data-mc-prev] / [data-mc-next], [data-mc-progress])
 * - Tabs ([data-mc-tabs]) and "La cucina su misura" tabs ([data-mc-curated])
 * - Quote slider ([data-mc-quotes]), countdown ([data-mc-countdown]), hotspots ([data-mc-hotspot])
 * - "Offerte per te" side tab ([data-mc-offers-tab])
 * - Add to cart from MC cards ([data-mc-add-to-cart]) and bundles ([data-mc-add-many]); it fires the
 *   standard CartLinesUpdateEvent so Horizon's cart icon and cart drawer update and open as usual.
 *
 * Everything is delegated or initialised per root, and re-initialised on theme editor section loads.
 */

import { CartLinesUpdateEvent, CartErrorEvent } from '@shopify/events';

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

  tabs.forEach((tab, index) => {
    tab.tabIndex = index === 0 ? 0 : -1;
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
/* Add to cart                                                         */
/* ------------------------------------------------------------------ */

const root = () => window.Shopify?.routes?.root || '/';

function cartSectionIds() {
  const ids = new Set();
  document.querySelectorAll('cart-items-component[data-section-id]').forEach((el) => {
    if (el instanceof HTMLElement && el.dataset.sectionId) ids.add(el.dataset.sectionId);
  });
  return Array.from(ids);
}

/**
 * Adds variants to the cart and notifies Horizon (cart icon, drawer, cart page).
 * @param {HTMLElement} source - Element the event is dispatched from
 * @param {Array<{id: number, quantity: number}>} items
 */
async function addToCart(source, items) {
  const sections = cartSectionIds();
  const deferred = CartLinesUpdateEvent.createPromise();

  source.dispatchEvent(
    new CartLinesUpdateEvent({
      action: 'add',
      context: 'product',
      lines: items.map((item) => ({ merchandiseId: String(item.id), quantity: item.quantity })),
      promise: deferred.promise,
    })
  );

  try {
    const response = await fetch(window.Theme?.routes?.cart_add_url || `${root()}cart/add.js`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ items, sections: sections.join(',') }),
    });
    const data = await response.json();
    const cart = await fetch(`${root()}cart.js`, { headers: { Accept: 'application/json' } }).then((r) => r.json());

    deferred.resolve({
      cart: CartLinesUpdateEvent.createCartFromAjaxResponse(cart),
      detail: {
        items: cart.items,
        source: 'mc-add-to-cart',
        itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
        sections: data.sections,
        didError: Boolean(data.status),
      },
    });

    if (data.status) {
      source.dispatchEvent(
        new CartErrorEvent({ error: data.message || 'Add to cart failed', code: 'INVALID', detail: data })
      );
      return false;
    }
    return true;
  } catch (error) {
    deferred.reject(error);
    source.dispatchEvent(
      new CartErrorEvent({ error: String(error?.message || error), code: 'SERVICE_UNAVAILABLE' })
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
    handleAdd(single, [{ id: Number(single.dataset.variantId), quantity: 1 }]);
    return;
  }
  const many = target?.closest('[data-mc-add-many]');
  if (many instanceof HTMLButtonElement) {
    event.preventDefault();
    const ids = (many.dataset.mcAddMany || '').split(',').map(Number).filter(Boolean);
    if (ids.length) handleAdd(many, ids.map((id) => ({ id, quantity: 1 })));
  }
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
