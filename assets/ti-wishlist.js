/* Trovaincasso wishlist, as on MisterCucina: Shopify has none of its own, so the list is kept in this browser
   (localStorage "ti-wishlist": handle, title, url, image). */
(() => {
  const KEY = 'ti-wishlist';
  const read = () => {
    try {
      const list = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  };
  const all = (selector) => document.querySelectorAll(selector);

  function paintButtons(list = read()) {
    const handles = new Set(list.map((item) => item.handle));
    all('[data-ti-wish]').forEach((button) => {
      const on = handles.has(button.dataset.handle);
      button.setAttribute('aria-pressed', String(on));
      button.querySelector('[data-label]').textContent = on ? button.dataset.on : button.dataset.off;
    });
  }

  function paint() {
    const list = read();
    paintButtons(list);
    all('[data-ti-wish-count]').forEach((badge) => {
      badge.textContent = list.length;
      badge.hidden = !list.length;
    });
    all('[data-ti-wish-total]').forEach((total) => (total.textContent = list.length ? `(${list.length})` : ''));
    fillDialog(list);
  }

  function save(list) {
    try {
      localStorage.setItem(KEY, JSON.stringify(list.slice(0, 100)));
    } catch {
      /* Storage blocked or full: nothing is saved, the buttons keep showing the real state. */
    }
    paint();
  }
  const remove = (handle) => save(read().filter((item) => item.handle !== handle));

  function fillDialog(list) {
    const dialog = document.getElementById('TiWishlist');
    if (!dialog) return;
    const rows = list.map((item) => {
      const row = document.createElement('li');
      const link = document.createElement('a');
      link.href = item.url;
      const image = document.createElement('img');
      Object.assign(image, { alt: '', width: 64, height: 64, loading: 'lazy' });
      if (item.image) image.src = item.image;
      const title = document.createElement('span');
      title.textContent = item.title;
      link.append(image, title);
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.tiWishRemove = item.handle;
      button.setAttribute('aria-label', dialog.dataset.remove.replace('%t', item.title));
      button.textContent = '×';
      row.append(link, button);
      return row;
    });
    dialog.querySelector('[data-ti-wish-list]').replaceChildren(...rows);
    dialog.querySelector('[data-ti-wish-empty]').hidden = list.length > 0;
    dialog.querySelector('[data-ti-wish-all]').hidden = !list.length;
  }

  /* Wishlist page: one live card per product. A product no longer on sale (404) leaves the list. */
  async function fillPage() {
    const page = document.querySelector('[data-ti-wish-page]');
    if (!page) return;
    const cards = await Promise.all(
      read().map(async (item) => {
        try {
          const response = await fetch(`${item.url.split('?')[0]}?section_id=ti-wishlist-card`);
          if (response.status === 404) return { gone: item.handle };
          if (!response.ok) return {};
          const html = new DOMParser().parseFromString(await response.text(), 'text/html');
          return { card: html.querySelector('.ti-wish-page__item') };
        } catch {
          return {};
        }
      })
    );
    page.querySelector('[data-ti-wish-grid]').replaceChildren(...cards.map(({ card }) => card).filter(Boolean));
    const gone = cards.map((card) => card.gone).filter(Boolean);
    if (gone.length) save(read().filter((item) => !gone.includes(item.handle)));
    pageState();
  }
  function pageState() {
    const page = document.querySelector('[data-ti-wish-page]');
    if (!page) return;
    const empty = !read().length;
    page.querySelector('[data-ti-wish-page-empty]').hidden = !empty;
    page.querySelector('[data-ti-wish-clear]').hidden = empty;
  }

  document.addEventListener('click', (event) => {
    const toggle = event.target.closest('[data-ti-wish]');
    const removeButton = event.target.closest('[data-ti-wish-remove]');
    const dialog = document.getElementById('TiWishlist');

    if (toggle) {
      const { handle, title, url, image } = toggle.dataset;
      event.preventDefault();
      if (read().some((item) => item.handle === handle)) {
        remove(handle);
        // On the wishlist page the card goes away with it.
        toggle.closest('.ti-wish-page__item')?.remove();
        pageState();
      } else save([{ handle, title, url, image }, ...read()]);
    } else if (removeButton) {
      const handle = removeButton.dataset.tiWishRemove;
      remove(handle);
      document.querySelector(`.ti-wish-page__item[data-handle="${CSS.escape(handle)}"]`)?.remove();
      pageState();
      if (dialog?.open) (dialog.querySelector('[data-ti-wish-remove]') || dialog.querySelector('[data-ti-wish-close]')).focus();
    } else if (event.target.closest('[data-ti-wish-clear]')) {
      save([]);
      document.querySelector('[data-ti-wish-grid]').replaceChildren();
      pageState();
    } else if (event.target.closest('[data-ti-wish-open]')) {
      // Out of the header, whose layers would cover it.
      if (dialog.parentElement !== document.body) document.body.append(dialog);
      dialog.showModal();
    } else if (event.target.closest('[data-ti-wish-close]') || event.target === dialog) {
      dialog.close();
    }
  });
  window.addEventListener('storage', (event) => event.key === KEY && paint());
  document.addEventListener('shopify:section:load', paint);

  // Cards that arrive later: filters, "load more", suggestions, quick view.
  new MutationObserver((changes) => {
    const fresh = changes.some(({ addedNodes }) =>
      [...addedNodes].some((node) => node.nodeType === 1 && (node.matches('[data-ti-wish]') || node.querySelector('[data-ti-wish]')))
    );
    if (fresh) paintButtons();
  }).observe(document.body, { childList: true, subtree: true });

  paint();
  pageState();
  fillPage();
})();
