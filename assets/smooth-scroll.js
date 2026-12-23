// Smooth (inertial) page scrolling with Lenis, desktop with a mouse or trackpad only (F2, HYPER-180).
// Loaded only when Theme settings › Animations › "Enable smooth scrolling" is on. The Lenis bundle itself
// (`data-lenis-src`) is fetched only when it will run: not below 768 px, not on touch screens and not when
// the visitor asks for reduced motion. Lenis 1.3.29 follows a reduced-motion change made mid-session itself.
(() => {
  window.FoxTheme = window.FoxTheme || {};
  if (FoxTheme.smoothScroll) return;

  const script = document.currentScript;
  const lenisSrc = script && script.dataset.lenisSrc;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Scroll areas that keep native scrolling: drawers, dialogs, the search results and every vertical scroll area.
  const PREVENT_SELECTOR = '.v-scrollable, .drawer, [role="dialog"], predictive-search, .modal';
  // Popups that do not lock the page (the lookbook card's popup from md up sits inside its card): left to Lenis, so the
  // page keeps scrolling under the pointer; `allowNestedScroll` still gives their own list native scrolling while it
  // can move in the wheel's direction. Kept out of PREVENT_SELECTOR, a wheel over them scrolled nothing while a smooth
  // scroll was running: Lenis puts the page back to its own position on every frame.
  const NESTED_SELECTOR = '.lbcard__popup';
  // Body classes the theme adds while a drawer, modal or search locks the page (`src/scss/global/_base.scss`).
  const LOCK_CLASSES = ['modal-show', 'modal-showing', 'search-open', 'body-no-scrollbar'];

  let lenisPromise = null;
  const loadLenis = () => {
    if (FoxTheme.Lenis) return Promise.resolve(FoxTheme.Lenis);
    if (!lenisSrc) return Promise.reject(new Error('smooth-scroll: no data-lenis-src'));
    if (!lenisPromise) {
      lenisPromise = new Promise((resolve, reject) => {
        const tag = document.createElement('script');
        tag.src = lenisSrc;
        tag.onload = () => (FoxTheme.Lenis ? resolve(FoxTheme.Lenis) : reject(new Error('smooth-scroll: Lenis missing')));
        tag.onerror = () => {
          lenisPromise = null;
          reject(new Error('smooth-scroll: Lenis failed to load'));
        };
        document.head.appendChild(tag);
      });
    }
    return lenisPromise;
  };

  const shouldRun = () => !FoxTheme.config.isTouch && !FoxTheme.config.mqlMobile && !reducedMotion.matches;
  const isLocked = () => LOCK_CLASSES.some((name) => document.body.classList.contains(name));

  const smoothScroll = {
    lenis: null,
    controller: null,
    observer: null,

    init() {
      if (this.lenis || !shouldRun()) return;
      loadLenis()
        .then((Lenis) => {
          // The breakpoint or the visitor's setting may have changed while the bundle loaded.
          if (this.lenis || !shouldRun()) return;
          this.create(Lenis);
        })
        .catch((error) => console.error(error));
    },

    create(Lenis) {
      this.lenis = new Lenis({
        duration: 2.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        wheelMultiplier: 1,
        smoothWheel: true,
        syncTouch: false,
        anchors: true,
        autoResize: true,
        autoRaf: true,
        allowNestedScroll: true,
        prevent: (node) =>
          node.nodeType === Node.ELEMENT_NODE && node.matches(PREVENT_SELECTOR) && !node.closest(NESTED_SELECTOR)
      });

      this.controller = new AbortController();
      const { signal } = this.controller;

      // Sections re-rendered by the theme editor or the section rendering API change the page height.
      document.addEventListener('shopify:section:load', () => this.lenis && this.lenis.resize(), { signal });
      document.addEventListener('shopify:section:unload', () => this.lenis && this.lenis.resize(), { signal });

      this.observer = new MutationObserver(() => this.toggle());
      this.observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
      this.toggle();
    },

    toggle() {
      if (!this.lenis) return;
      if (isLocked()) {
        this.lenis.stop();
      } else {
        this.lenis.start();
      }
    },

    destroy() {
      if (!this.lenis) return;
      this.controller.abort();
      this.observer.disconnect();
      this.lenis.destroy();
      this.lenis = null;
      this.controller = null;
      this.observer = null;
    },

    scrollTo(target, options = {}) {
      if (this.lenis) {
        this.lenis.scrollTo(target, options);
        return true;
      }
      return false;
    }
  };

  FoxTheme.smoothScroll = smoothScroll;

  document.addEventListener('matchMobile', () => smoothScroll.destroy());
  document.addEventListener('unmatchMobile', () => smoothScroll.init());
  // Reduced motion turned off mid-session when the page loaded with it on: start then.
  reducedMotion.addEventListener('change', () => smoothScroll.init());

  FoxTheme.DOMready(() => smoothScroll.init());
})();
