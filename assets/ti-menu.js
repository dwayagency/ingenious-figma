/* Trovaincasso: side list of the megamenu and brand search */
class TiMenuSide extends HTMLElement {
  connectedCallback() {
    this.items = [...this.querySelectorAll('.ti-menu-side__item')];
    this.items.forEach((item) => {
      const link = item.firstElementChild;
      // A short wait, so that crossing the list on the way to the panel does not change category.
      link.addEventListener('mouseenter', () => {
        clearTimeout(this.timer);
        this.timer = setTimeout(() => this.show(item), 120);
      });
      link.addEventListener('mouseleave', () => clearTimeout(this.timer));
      link.addEventListener('focus', () => this.show(item));
      // On a touch screen the first tap opens the panel, the second one follows the link.
      link.addEventListener('pointerdown', (event) => {
        this.hold = event.pointerType !== 'mouse' && !item.classList.contains('is-active');
      });
      link.addEventListener('click', (event) => {
        if (this.hold) event.preventDefault();
        this.hold = false;
        this.show(item);
      });
    });
    if (this.items.length) this.show(this.items[0]);
  }

  show(item) {
    this.items.forEach((other) => other.classList.toggle('is-active', other === item));
  }
}
customElements.define('ti-menu-side', TiMenuSide);

class TiBrands extends HTMLElement {
  connectedCallback() {
    const input = this.querySelector('input[type="search"]');
    const none = this.querySelector('.ti-brands__none');
    const plain = (text) => text.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');

    input.addEventListener('input', () => {
      const query = plain(input.value);
      let found = 0;
      this.querySelectorAll('.ti-brands__group').forEach((group) => {
        let shown = 0;
        group.querySelectorAll('[data-brand]').forEach((brand) => {
          brand.hidden = !plain(brand.dataset.brand).includes(query);
          if (!brand.hidden) shown += 1;
        });
        group.hidden = !shown;
        found += shown;
      });
      this.classList.toggle('is-searching', query !== '');
      if (none) none.hidden = found > 0;
    });
    // Enter opens the brand when only one is left.
    input.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      const left = this.querySelectorAll('.ti-brands__group:not([hidden]) [data-brand]:not([hidden]) a');
      if (left.length === 1) left[0].click();
    });

    this.addEventListener('click', (event) => {
      const letter = event.target.closest('[data-jump]')?.dataset.jump;
      if (!letter) return;
      const group = this.querySelector(`.ti-brands__group[data-letter="${letter}"]`);
      group.scrollIntoView({ block: 'nearest', behavior: FoxTheme.config.motionReduced ? 'auto' : 'smooth' });
      group.querySelector('a').focus({ preventScroll: true });
    });
  }
}
customElements.define('ti-brands', TiBrands);

/* "Confronta" in the green bar and in the phone menu: with products selected it opens Hyper's comparison window. */
(() => {
  const selected = () => {
    try {
      return JSON.parse(localStorage.getItem('hypertheme:compare-products') || '[]').length;
    } catch {
      return 0;
    }
  };
  document.querySelectorAll('[data-ti-compare]').forEach((button) => (button.hidden = !selected()));
  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-ti-compare], a[href$="/pages/confronta"]');
    const drawer = document.getElementById('CompareDrawer');
    if (!trigger || !selected() || !drawer?.show || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    document.getElementById('MenuDrawer')?.hide?.();
    drawer.show(trigger);
  });
})();

/* Outside widgets (Feedaty, sections/topbar.liquid): the slot counts once the widget really shows something. */
(() => {
  const shows = (slot) =>
    [...slot.querySelectorAll('*')].some((node) => {
      if (/^(script|style|noscript|link|meta|template)$/i.test(node.tagName)) return false;
      const { width, height } = node.getBoundingClientRect();
      return width > 1 && height > 1 && (/^(img|iframe|svg|canvas|picture|video)$/i.test(node.tagName) || node.textContent.trim() !== '');
    });
  const watch = (slot) => {
    let tries = 0;
    const check = () => {
      if (shows(slot)) slot.dataset.ready = '';
      else if (tries++ < 25) setTimeout(check, 400);
    };
    check();
  };
  const start = () => document.querySelectorAll('[data-ti-widget]:not([data-ready])').forEach(watch);
  start();
  document.addEventListener('shopify:section:load', start);
})();
