window.FoxTheme = window.FoxTheme || {};
FoxTheme.config = {
  hasLocalStorage: false,
  mqlMobile: false,
  mqlTablet: false,
  mqlLaptop: false,
  mqlSmallDesktop: false,
  mediaQueryMobile: 'screen and (max-width: 767px)',
  mediaQueryTablet: 'screen and (max-width: 1023px)',
  mediaQueryLaptop: 'screen and (max-width: 1279px)',
  mediaQuerySmallDesktop: 'screen and (max-width: 1535px)',
  motionReduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  isTouch: (() => {
    const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0 || navigator.msMaxTouchPoints > 0;
    const hasPointerFine = window.matchMedia('(pointer: fine)').matches;
    return hasTouch && !hasPointerFine;
  })(),
  isRTL: document.documentElement.getAttribute('dir') === 'rtl'
};
console.log(
  '%c' + window.FoxTheme.settings.themeName + ' theme (v' + window.FoxTheme.settings.themeVersion + ') by Foxecom',
  'font-size: 14px; color: #FF5C00;'
);
(function () {
  // Detect browser has support local storage.
  try {
    const key = 'hyper:test';
    window.localStorage.setItem(key, 'test');
    window.localStorage.removeItem(key);
    FoxTheme.config.hasLocalStorage = true;
  } catch (err) {}

  FoxTheme.DOMready = function (callback) {
    document.readyState != 'loading' ? callback() : document.addEventListener('DOMContentLoaded', callback);
  };

  FoxTheme.a11y = {
    trapFocusHandlers: {},
    getFocusableElements: (container) => {
      return Array.from(
        container.querySelectorAll(
          "summary, a[href], button:enabled, [tabindex]:not([tabindex^='-']), [draggable], area, input:not([type=hidden]):enabled, select:enabled, textarea:enabled, object, iframe"
        )
      );
    },
    trapFocus: (container, elementToFocus = container) => {
      var elements = FoxTheme.a11y.getFocusableElements(container);
      var first = elements[0];
      var last = elements[elements.length - 1];

      FoxTheme.a11y.removeTrapFocus();

      FoxTheme.a11y.trapFocusHandlers.focusin = (event) => {
        if (event.target !== container && event.target !== last && event.target !== first) return;

        document.addEventListener('keydown', FoxTheme.a11y.trapFocusHandlers.keydown);
      };

      FoxTheme.a11y.trapFocusHandlers.focusout = function () {
        document.removeEventListener('keydown', FoxTheme.a11y.trapFocusHandlers.keydown);
      };

      FoxTheme.a11y.trapFocusHandlers.keydown = function (event) {
        if (event.code.toUpperCase() !== 'TAB') return; // If not TAB key
        // On the last focusable element and tab forward, focus the first element.
        if (event.target === last && !event.shiftKey) {
          event.preventDefault();
          first.focus();
        }

        //  On the first focusable element and tab backward, focus the last element.
        if ((event.target === container || event.target === first) && event.shiftKey) {
          event.preventDefault();
          last.focus();
        }
      };

      document.addEventListener('focusout', FoxTheme.a11y.trapFocusHandlers.focusout);
      document.addEventListener('focusin', FoxTheme.a11y.trapFocusHandlers.focusin);

      elementToFocus.focus();

      if (
        elementToFocus.tagName === 'INPUT' &&
        ['search', 'text', 'email', 'url'].includes(elementToFocus.type) &&
        elementToFocus.value
      ) {
        elementToFocus.setSelectionRange(0, elementToFocus.value.length);
      }
    },
    removeTrapFocus: (elementToFocus = null) => {
      document.removeEventListener('focusin', FoxTheme.a11y.trapFocusHandlers.focusin);
      document.removeEventListener('focusout', FoxTheme.a11y.trapFocusHandlers.focusout);
      document.removeEventListener('keydown', FoxTheme.a11y.trapFocusHandlers.keydown);

      if (elementToFocus) elementToFocus.focus();
    },
    shouldAnimate: () => {
      return Boolean(FoxTheme.settings.enableAnimations && !FoxTheme.config.motionReduced);
    },
    // Speaks `message` through the polite live region rendered in layout/theme.liquid.
    // Cleared first so the same message is announced again on a repeat action.
    announce: (message) => {
      const region = document.getElementById('A11yLiveRegion');
      if (!region || !message) return;

      region.textContent = '';
      clearTimeout(FoxTheme.a11y.announceTimer);
      FoxTheme.a11y.announceTimer = setTimeout(() => (region.textContent = message), 100);
    }
  };

  FoxTheme.utils = {
    throttle: (callback) => {
      let requestId = null,
        lastArgs;
      const later = (context) => () => {
        requestId = null;
        callback.apply(context, lastArgs);
      };
      const throttled = (...args) => {
        lastArgs = args;
        if (requestId === null) {
          requestId = requestAnimationFrame(later(this));
        }
      };
      throttled.cancel = () => {
        cancelAnimationFrame(requestId);
        requestId = null;
      };
      return throttled;
    },
    setScrollbarWidth: () => {
      // Measured in the first observer callback, where layout is already done: no forced reflow.
      const observer = new ResizeObserver(([entry]) => {
        observer.disconnect();
        const scrollbarWidth = window.innerWidth - entry.contentRect.width;
        scrollbarWidth > 0 && document.documentElement.style.setProperty('--scrollbar-width', `${scrollbarWidth}px`);
      });
      observer.observe(document.documentElement);
    },
    // Removes a class and adds it back once the element has been rendered without it, so its CSS
    // transition plays from the start (e.g. the active pagination bullet's autoplay fill). Done in a
    // ResizeObserver callback, after layout, instead of reading offsetHeight in between, which forced a
    // reflow; the callback also waits for a content-visibility: auto section to render.
    replayTransition: (element, className) => {
      element.classList.remove(className);
      const observer = new ResizeObserver(() => {
        observer.disconnect();
        // Skip it when the element was replaced (pagination re-rendered) or the class has moved to a
        // sibling meanwhile (the slide changed)
        if (!element.isConnected || element.parentElement.querySelector(`.${className}`)) return;
        element.classList.add(className);
      });
      observer.observe(element);
    },
    waitForEvent: (element, eventName) => {
      return new Promise((resolve) => {
        // Event handler that checks if the event target is the expected element
        const eventHandler = (event) => {
          if (event.target === element) {
            element.removeEventListener(eventName, eventHandler); // Clean up listener
            resolve(event); // Resolve the promise with the event
          }
        };

        // Attach the event handler to the element
        element.addEventListener(eventName, eventHandler);
      });
    },
    queryDomNodes: (selectors = {}, context = document) => {
      const domNodes = Object.entries(selectors).reduce((acc, [name, selector]) => {
        const findOne = typeof selector === 'string';
        const queryMethod = findOne ? 'querySelector' : 'querySelectorAll';
        const sl = findOne ? selector : selector[0];

        acc[name] = context && context[queryMethod](sl);
        if (!findOne && acc[name]) {
          acc[name] = [...acc[name]];
        }
        return acc;
      }, {});
      return domNodes;
    },
    addEventDelegate: ({ context = document.documentElement, event = 'click', selector, handler, capture = false }) => {
      const listener = function (e) {
        // loop parent nodes from the target to the delegation node
        for (let target = e.target; target && target !== this; target = target.parentNode) {
          if (target.matches(selector)) {
            handler.call(target, e, target);
            break;
          }
        }
      };
      context.addEventListener(event, listener, capture);
      return () => {
        context.removeEventListener(event, listener, capture);
      };
    },
    getSectionId: (element) => {
      if (element.hasAttribute('data-section-id')) {
        return element.dataset.sectionId;
      } else {
        if (!element.classList.contains('shopify-section')) {
          element = element.closest('.shopify-section');
        }
        return element.id.replace('shopify-section-', '');
      }
    },
    debounce: (fn, wait) => {
      let t;
      return (...args) => {
        clearTimeout(t);
        t = setTimeout(() => fn.apply(this, args), wait);
      };
    },
    fetchConfig: (type = 'json', method = 'POST') => {
      return {
        method,
        headers: { 'Content-Type': 'application/json', Accept: `application/${type}` }
      };
    },
    /**
     * Store key-value pair with expiration time in localStorage
     * Use storage instead of cookie to make it work properly on Safari IOS (in iframe).
     */
    setStorage(key, value, expiryInDays = null) {
      if (!FoxTheme.config.hasLocalStorage) return;

      const item = {
        value: value
      };

      if (expiryInDays !== null) {
        const now = new Date();
        item.expiry = now.getTime() + expiryInDays * 86400000;
      }

      window.localStorage.setItem(key, JSON.stringify(item));
    },
    getStorage(key) {
      if (!FoxTheme.config.hasLocalStorage) return null;

      const itemStr = window.localStorage.getItem(key);
      // If the item doesn't exist, return null.
      if (!itemStr) {
        return null;
      }
      const item = JSON.parse(itemStr);
      // Compare the expiry time of the item with the current time.
      if (item.expiry && new Date().getTime() > item.expiry) {
        // If the item has expired, remove it from storage and return null.
        window.localStorage.removeItem(key);
        return null;
      }
      return item.value;
    },
    postLink: (path, options) => {
      options = options || {};
      const method = options['method'] || 'post';
      const params = options['parameters'] || {};

      const form = document.createElement('form');
      form.setAttribute('method', method);
      form.setAttribute('action', path);

      for (const key in params) {
        for (const index in params[key]) {
          for (const key2 in params[key][index]) {
            const hiddenField = document.createElement('input');
            hiddenField.setAttribute('type', 'hidden');
            hiddenField.setAttribute('name', `${key}[${index}][${key2}]`);
            hiddenField.setAttribute('value', params[key][index][key2]);
            form.appendChild(hiddenField);
          }
        }
      }
      document.body.appendChild(form);
      form.submit();
      document.body.removeChild(form);
    },
    imageReady: (imageOrArray) => {
      if (!imageOrArray) {
        return Promise.resolve();
      }
      imageOrArray = imageOrArray instanceof Element ? [imageOrArray] : Array.from(imageOrArray);
      return Promise.all(
        imageOrArray.map((image) => {
          return new Promise((resolve) => {
            if ((image.tagName === 'IMG' && image.complete) || !image.offsetParent) {
              resolve();
            } else {
              image.onload = () => resolve();
            }
          });
        })
      );
    },
    displayedMedia: (media) => {
      return Array.from(media).find((item) => {
        const style = window.getComputedStyle(item);
        return style.display !== 'none';
      });
    }
  };

  FoxTheme.pubsub = {
    PUB_SUB_EVENTS: {
      cartUpdate: 'cart-update',
      quantityUpdate: 'quantity-update',
      quantityRules: 'quantity-rules',
      quantityBoundries: 'quantity-boundries',
      variantChange: 'variant-change',
      cartError: 'cart-error',
      facetUpdate: 'facet-update',
      optionValueSelectionChange: 'option-value-selection-change'
    },
    subscribers: {},
    subscribe: (eventName, callback) => {
      if (FoxTheme.pubsub.subscribers[eventName] === undefined) {
        FoxTheme.pubsub.subscribers[eventName] = [];
      }

      FoxTheme.pubsub.subscribers[eventName] = [...FoxTheme.pubsub.subscribers[eventName], callback];

      return function unsubscribe() {
        FoxTheme.pubsub.subscribers[eventName] = FoxTheme.pubsub.subscribers[eventName].filter((cb) => {
          return cb !== callback;
        });
      };
    },

    // Isolated per callback: publish() runs synchronously inside whatever triggered the event, so an
    // uncaught throw here would abort the caller's own remaining code and skip every subscriber still
    // left in this same forEach, not just the one that threw.
    publish: (eventName, data) => {
      if (FoxTheme.pubsub.subscribers[eventName]) {
        FoxTheme.pubsub.subscribers[eventName].forEach((callback) => {
          try {
            callback(data);
          } catch (error) {
            console.error(`[FoxTheme.pubsub] "${eventName}" subscriber threw:`, error);
          }
        });
      }
    }
  };

  FoxTheme.focusVisiblePolyfill = function () {
    const navKeys = [
      'ARROWUP',
      'ARROWDOWN',
      'ARROWLEFT',
      'ARROWRIGHT',
      'TAB',
      'ENTER',
      'SPACE',
      'ESCAPE',
      'HOME',
      'END',
      'PAGEUP',
      'PAGEDOWN'
    ];
    let currentFocusedElement = null;
    let mouseClick = null;

    window.addEventListener('keydown', (event) => {
      if (navKeys.includes(event.code.toUpperCase())) {
        mouseClick = false;
      }
    });

    window.addEventListener('mousedown', (event) => {
      mouseClick = true;
    });

    window.addEventListener(
      'focus',
      () => {
        if (currentFocusedElement) currentFocusedElement.classList.remove('focused');

        if (mouseClick) return;

        currentFocusedElement = document.activeElement;
        currentFocusedElement.classList.add('focused');
      },
      true
    );
  };

  FoxTheme.Carousel = (function () {
    // Swiper resizes every slider on every frame of a viewport resize, and each resize lays out the
    // page again: with many sliders, dragging the window width janks. Instead, one shared
    // ResizeObserver resizes the sliders in view on every frame (they follow a device switch in the
    // theme editor), and the ones out of view once the resize settles, or as soon as they scroll in.
    // A slider initialized hidden (closed mega menu, hidden drawer) resizes as soon as it is shown.
    const SETTLE_DELAY = 150;
    const watchResize = 'ResizeObserver' in window && 'IntersectionObserver' in window;
    const slidersInView = new WeakSet();
    const deferredSliders = new Set();
    let settleTimer = null;

    // Runs Swiper's own resize routine (onResize), which skips hidden sliders and resumes autoplay.
    // A slider created with `init: false` measures itself once initialized. One slider failing
    // must not stop the others resizing in the same batch.
    const resize = (slider) => {
      if (!slider.initialized || slider.destroyed) return;
      try {
        slider.emit('observerUpdate');
      } catch (error) {
        console.error(error);
      }
    };

    const resizeDeferredWhenSettled = () => {
      clearTimeout(settleTimer);
      settleTimer = setTimeout(() => {
        deferredSliders.forEach(resize);
        deferredSliders.clear();
      }, SETTLE_DELAY);
    };

    const viewObserver =
      watchResize &&
      new IntersectionObserver((entries) => {
        entries.forEach(({ target, isIntersecting }) => {
          const slider = target.swiper;
          if (!slider) return;

          if (!isIntersecting) {
            slidersInView.delete(slider);
            return;
          }

          slidersInView.add(slider);
          // Scrolled into view before the resize settled.
          if (deferredSliders.delete(slider)) resize(slider);
        });
      });

    const sizeObserver =
      watchResize &&
      new ResizeObserver((entries) => {
        const slidersToResize = [];
        let deferred = false;

        entries.forEach(({ target, contentRect }) => {
          const slider = target.swiper;
          if (!slider || slider.destroyed) return;

          // Removed from the page (content re-rendered): stop watching it so it can be released.
          if (!target.isConnected) {
            sizeObserver.unobserve(target);
            viewObserver.unobserve(target);
            deferredSliders.delete(slider);
            return;
          }

          // Hidden, or the same size along the slide axis (Swiper measures a rounded client size;
          // a vertical slider, like the product thumbnails, follows the height).
          if (contentRect.width === 0) return;
          const size = slider.isHorizontal() ? contentRect.width : contentRect.height;
          if (slider.size && Math.abs(size - slider.size) < 1) return;

          if (!slider.size || slidersInView.has(slider)) {
            slidersToResize.push(slider);
          } else {
            deferredSliders.add(slider);
            deferred = true;
          }
        });

        // Resize on the next frame, as Swiper does: resizing here would change the observed sliders'
        // size inside this callback (slide and auto heights) and raise a ResizeObserver loop error.
        if (slidersToResize.length) requestAnimationFrame(() => slidersToResize.forEach(resize));
        if (deferred) resizeDeferredWhenSettled();
      });

    // Once a window width change settles, every slider on the page resizes: Swiper breakpoints and
    // CSS-sized slides follow the window, not the container, which stops growing at the page width.
    // Height-only changes (the mobile address bar showing on scroll) are skipped.
    if (watchResize) {
      let windowWidth = window.innerWidth;
      window.addEventListener(
        'resize',
        FoxTheme.utils.debounce(() => {
          if (window.innerWidth === windowWidth) return;
          windowWidth = window.innerWidth;

          deferredSliders.clear();
          document.querySelectorAll('.swiper-initialized').forEach(({ swiper: slider }) => {
            if (slider) resize(slider);
          });
        }, SETTLE_DELAY)
      );
    }

    class Carousel {
      constructor(container, options, modules = null) {
        this.container = container;
        let defaultModules = [FoxTheme.Swiper.Navigation, FoxTheme.Swiper.Pagination, FoxTheme.Swiper.A11y];
        if (modules) {
          defaultModules = defaultModules.concat(modules);
        }
        this.options = {
          modules: defaultModules,
          ...(watchResize && { resizeObserver: false, updateOnWindowResize: false }),
          ...options
        };

        // No auto-advancing slides for visitors who asked for reduced motion (WCAG 2.2.2)
        if (FoxTheme.config.motionReduced) this.options.autoplay = false;
      }

      init() {
        this.slider = new FoxTheme.Swiper.Swiper(this.container, this.options);
        if (this.slider.initialized) {
          this.keepArrowFocus();
        } else {
          this.slider.once('init', () => this.keepArrowFocus());
        }

        const { el } = this.slider;
        if (!watchResize || this.options.resizeObserver || !(el instanceof Element)) return;

        sizeObserver.observe(el);
        viewObserver.observe(el);
        this.slider.on('destroy', () => {
          sizeObserver.unobserve(el);
          viewObserver.unobserve(el);
          deferredSliders.delete(this.slider);
        });
      }

      // Swiper disables the arrow that reaches the first or last slide, and a disabled arrow drops keyboard
      // focus to <body>. A keyboard press on it (Enter or Space: a click with `detail` 0) hands the focus to
      // the other arrow; a mouse click leaves the focus alone.
      keepArrowFocus() {
        const { navigation, params } = this.slider;
        if (!navigation || !params.navigation) return;

        const prev = [].concat(navigation.prevEl || [])[0];
        const next = [].concat(navigation.nextEl || [])[0];
        if (!(prev instanceof HTMLElement) || !(next instanceof HTMLElement)) return;

        const { disabledClass } = params.navigation;
        const handOver = (button, other) => (event) => {
          if (event.detail !== 0 || !button.classList.contains(disabledClass)) return;
          if (other.classList.contains(disabledClass)) return;
          other.focus({ preventScroll: true });
        };

        prev.addEventListener('click', handOver(prev, next));
        next.addEventListener('click', handOver(next, prev));
      }
    }
    return Carousel;
  })();

  FoxTheme.delayUntilInteraction = (function () {
    class ScriptLoader {
      constructor(callback, delay = 5000) {
        this.loadScriptTimer = setTimeout(callback, delay);
        this.userInteractionEvents = [
          'mouseover',
          'mousemove',
          'keydown',
          'touchstart',
          'touchend',
          'touchmove',
          'wheel'
        ];

        this.onScriptLoader = this.triggerScriptLoader.bind(this, callback);
        this.userInteractionEvents.forEach((event) => {
          window.addEventListener(event, this.onScriptLoader, {
            passive: !0
          });
        });
      }

      triggerScriptLoader(callback) {
        callback();
        clearTimeout(this.loadScriptTimer);
        this.userInteractionEvents.forEach((event) => {
          window.removeEventListener(event, this.onScriptLoader, {
            passive: !0
          });
        });
      }
    }

    return ScriptLoader;
  })();

  FoxTheme.Currency = (function () {
    const moneyFormat = '${{amount}}'; // eslint-disable-line camelcase

    function formatMoney(cents, format) {
      if (typeof cents === 'string') {
        cents = cents.replace('.', '');
      }
      let value = '';
      const placeholderRegex = /\{\{\s*(\w+)\s*\}\}/;
      const formatString = format || moneyFormat;

      function formatWithDelimiters(number, precision, thousands, decimal) {
        thousands = thousands || ',';
        decimal = decimal || '.';

        if (isNaN(number) || number === null) {
          return 0;
        }

        number = (number / 100.0).toFixed(precision);

        const parts = number.split('.');
        const dollarsAmount = parts[0].replace(/(\d)(?=(\d\d\d)+(?!\d))/g, '$1' + thousands);
        const centsAmount = parts[1] ? decimal + parts[1] : '';

        return dollarsAmount + centsAmount;
      }

      switch (formatString.match(placeholderRegex)[1]) {
        case 'amount':
          value = formatWithDelimiters(cents, 2);
          break;
        case 'amount_no_decimals':
          value = formatWithDelimiters(cents, 0);
          break;
        case 'amount_with_comma_separator':
          value = formatWithDelimiters(cents, 2, '.', ',');
          break;
        case 'amount_no_decimals_with_comma_separator':
          value = formatWithDelimiters(cents, 0, '.', ',');
          break;
        case 'amount_no_decimals_with_space_separator':
          value = formatWithDelimiters(cents, 0, ' ');
          break;
        case 'amount_with_space_separator':
          value = formatWithDelimiters(cents, 2, ' ', ',');
          break;
        case 'amount_with_period_and_space_separator':
          value = formatWithDelimiters(cents, 2, ' ', '.');
          break;
        case 'amount_with_apostrophe_separator':
          value = formatWithDelimiters(cents, 2, "'", '.');
          break;
      }

      return formatString.replace(placeholderRegex, value);
    }

    function getBaseUnit(variant) {
      if (!variant) {
        return;
      }

      if (!variant.unit_price_measurement || !variant.unit_price_measurement.reference_value) {
        return;
      }

      return variant.unit_price_measurement.reference_value === 1
        ? variant.unit_price_measurement.reference_unit
        : variant.unit_price_measurement.reference_value + variant.unit_price_measurement.reference_unit;
    }

    return {
      formatMoney: formatMoney,
      getBaseUnit: getBaseUnit
    };
  })();

  // Patches the `price` snippet's markup in place from a variant object (cache hit or a
  // fetched sections/variant-data.liquid answer) instead of waiting on the full section render.
  FoxTheme.updatePriceFromVariant = (root, variant) => {
    if (!root || !variant) return;

    const classes = {
      onSale: 'f-price--on-sale',
      soldOut: 'f-price--sold-out'
    };
    const selectors = {
      priceWrapper: '.f-price',
      // Two different .f-price-item--regular spans exist (price.liquid): the plain price shown only
      // when NOT on sale, and the struck-through compare-at price inside .f-price__sale shown
      // regardless of sale state (CSS toggles which block is visible off f-price--on-sale on the
      // root). Scoped selectors keep them from being treated as the same node.
      regularPrice: '.f-price__regular .f-price-item--regular',
      salePrice: '.f-price-item--sale',
      compareAtPrice: '.f-price__sale .f-price-item--regular',
      unitPriceWrapper: '.f-price__unit-wrapper',
      unitPrice: '[data-unit-price]',
      unitPriceBaseUnit: '[data-unit-price-base-unit]'
    };
    const moneyFormat = FoxTheme.settings.moneyFormat;
    const { priceWrapper, regularPrice, salePrice, unitPriceWrapper, compareAtPrice, unitPrice, unitPriceBaseUnit } =
      FoxTheme.utils.queryDomNodes(selectors, root);

    if (!priceWrapper) return;

    const { compare_at_price, price, unit_price_measurement } = variant;
    const onSale = compare_at_price && compare_at_price > price;

    priceWrapper.classList.toggle(classes.onSale, !!onSale);
    priceWrapper.classList.toggle(classes.soldOut, !variant.available);

    // Empty, not just left stale, on the branch that does not apply right now - a variant switch can
    // go from on sale to not (or back), and price.liquid itself only ever fills one of the two.
    if (regularPrice) regularPrice.innerHTML = onSale ? '' : FoxTheme.Currency.formatMoney(price, moneyFormat);
    if (salePrice) salePrice.innerHTML = onSale ? FoxTheme.Currency.formatMoney(price, moneyFormat) : '';

    // Rendered unconditionally by price.liquid (hidden by CSS, not by Liquid, when not on sale), and
    // `<s>` is its only child - write through to that rather than clobbering it with a bare string.
    if (compareAtPrice) {
      const strike = compareAtPrice.querySelector('s') || compareAtPrice;
      // Empty without a compare-at price, as price.liquid renders it.
      strike.innerHTML = compare_at_price ? FoxTheme.Currency.formatMoney(compare_at_price, moneyFormat) : '';
    }

    if (!unitPriceWrapper) return;

    if (unit_price_measurement && unitPrice) {
      unitPriceWrapper.classList.remove('hidden');
      unitPrice.innerHTML = FoxTheme.Currency.formatMoney(variant.unit_price, moneyFormat);
      if (unitPriceBaseUnit) unitPriceBaseUnit.textContent = FoxTheme.Currency.getBaseUnit(variant);
    } else {
      unitPriceWrapper.classList.add('hidden');
    }
  };

  new FoxTheme.delayUntilInteraction(() => {
    document.body.removeAttribute('data-initializing');
  });

  FoxTheme.DOMready(FoxTheme.utils.setScrollbarWidth);

  // Every add-to-cart flow (product form, bundles, FoxKit) dispatches `product-ajax:added`.
  document.addEventListener('product-ajax:added', (event) => {
    const { productAdded, added } = FoxTheme.cartStrings || {};
    const item = event.detail?.product || {};
    const items = item.items || [item];
    const title = items.length === 1 ? items[0].product_title : '';

    FoxTheme.a11y.announce(title && productAdded ? productAdded.replace('[product]', title) : added);
  });
  // window.addEventListener('resize', FoxTheme.utils.throttle(FoxTheme.utils.setScrollbarWidth));

  const mql = window.matchMedia(FoxTheme.config.mediaQueryMobile);
  FoxTheme.config.mqlMobile = mql.matches;
  mql.onchange = (event) => {
    if (event.matches) {
      FoxTheme.config.mqlMobile = true;
      document.dispatchEvent(new CustomEvent('matchMobile'));
    } else {
      FoxTheme.config.mqlMobile = false;
      document.dispatchEvent(new CustomEvent('unmatchMobile'));
    }
  };

  const mqlTablet = window.matchMedia(FoxTheme.config.mediaQueryTablet);
  FoxTheme.config.mqlTablet = mqlTablet.matches;
  mqlTablet.onchange = (event) => {
    if (event.matches) {
      FoxTheme.config.mqlTablet = true;
      document.dispatchEvent(new CustomEvent('matchTablet'));
    } else {
      FoxTheme.config.mqlTablet = false;
      document.dispatchEvent(new CustomEvent('unmatchTablet'));
    }
  };

  const mqlLaptop = window.matchMedia(FoxTheme.config.mediaQueryLaptop);
  FoxTheme.config.mqlLaptop = mqlLaptop.matches;
  mqlLaptop.onchange = (event) => {
    if (event.matches) {
      FoxTheme.config.mqlLaptop = true;
      document.dispatchEvent(new CustomEvent('matchLaptop'));
    } else {
      FoxTheme.config.mqlLaptop = false;
      document.dispatchEvent(new CustomEvent('unmatchLaptop'));
    }
  };

  const mqlSmallDesktop = window.matchMedia(FoxTheme.config.mediaQuerySmallDesktop);
  FoxTheme.config.mqlSmallDesktop = mqlSmallDesktop.matches;
  mqlSmallDesktop.onchange = (event) => {
    if (event.matches) {
      FoxTheme.config.mqlSmallDesktop = true;
      document.dispatchEvent(new CustomEvent('matchSmallDesktop'));
    } else {
      FoxTheme.config.mqlSmallDesktop = false;
      document.dispatchEvent(new CustomEvent('unmatchSmallDesktop'));
    }
  };
})();

// Here run the querySelector to figure out if the browser supports :focus-visible or not and run code based on it.
try {
  document.querySelector(':focus-visible');
} catch (e) {
  FoxTheme.focusVisiblePolyfill();
}

function pauseAllMedia() {
  // The theme's pause, not the visitor's: autoplay videos play again when back on screen (VideoElement.handlePlayerPause)
  // Only hosted videos: the `.js-youtube` / `.js-vimeo` iframes below are not the ones `video-element` renders, so its
  // YouTube and Vimeo players keep playing and must not wait for a pause that never comes
  document.querySelectorAll('video-element[playing]:not([source])').forEach((element) => {
    element.autoPausing = true;
  });
  document.querySelectorAll('.js-youtube').forEach((video) => {
    video.contentWindow.postMessage('{"event":"command","func":"' + 'pauseVideo' + '","args":""}', '*');
  });
  document.querySelectorAll('.js-vimeo').forEach((video) => {
    video.contentWindow.postMessage('{"method":"pause"}', '*');
  });
  document.querySelectorAll('video').forEach((video) => video.pause());
  document.querySelectorAll('product-model').forEach((model) => {
    if (model.modelViewerUI) model.modelViewerUI.pause();
  });
}

class HTMLUpdateUtility {
  /**
   * Used to swap an HTML node with a new node.
   * The new node is inserted as a previous sibling to the old node, the old node is hidden, and then the old node is removed.
   *
   * The function currently uses a double buffer approach, but this should be replaced by a view transition once it is more widely supported https://developer.mozilla.org/en-US/docs/Web/API/View_Transitions_API
   */
  static viewTransition(oldNode, newContent, preProcessCallbacks = [], postProcessCallbacks = []) {
    if (!oldNode || !newContent) return;
    preProcessCallbacks?.forEach((callback) => callback(newContent));

    const newNodeWrapper = document.createElement('div');
    HTMLUpdateUtility.setInnerHTML(newNodeWrapper, newContent.outerHTML);
    const newNode = newNodeWrapper.firstChild;

    // dedupe IDs
    const uniqueKey = Date.now();
    oldNode.querySelectorAll('[id], [form]').forEach((element) => {
      element.id && (element.id = `${element.id}-${uniqueKey}`);
      element.form && element.setAttribute('form', `${element.form.getAttribute('id')}-${uniqueKey}`);
    });

    oldNode.parentNode.insertBefore(newNode, oldNode);
    oldNode.style.display = 'none';

    postProcessCallbacks?.forEach((callback) => callback(newNode));

    setTimeout(() => oldNode.remove(), 500);
  }

  // Sets inner HTML and reinjects the script tags to allow execution. By default, scripts are disabled when using element.innerHTML.
  static setInnerHTML(element, html) {
    element.innerHTML = html;
    element.querySelectorAll('script').forEach((oldScriptTag) => {
      const newScriptTag = document.createElement('script');
      Array.from(oldScriptTag.attributes).forEach((attribute) => {
        newScriptTag.setAttribute(attribute.name, attribute.value);
      });
      newScriptTag.appendChild(document.createTextNode(oldScriptTag.innerHTML));
      oldScriptTag.parentNode.replaceChild(newScriptTag, oldScriptTag);
    });
  }
}
class PageTransition extends HTMLElement {
  constructor() {
    super();

    window.addEventListener('beforeunload', () => {
      document.body.classList.add('page-loading');
    });

    window.addEventListener('DOMContentLoaded', () => {
      FoxTheme.Motion.animate(this, { visibility: 'hidden', opacity: 0 }, { duration: 1 });

      document.body.classList.add('page-loaded');
      document.dispatchEvent(new CustomEvent('page:loaded'));
    });

    window.addEventListener('pageshow', (event) => {
      if (event.persisted) {
        document.body.classList.remove('page-loading');
      }
    });
  }
}
customElements.define('page-transition', PageTransition);

const clearModalComponentCount = new WeakMap();
class ModalComponent extends HTMLElement {
  constructor() {
    super();
    this.events = {
      handleAfterHide: 'modal:handleAfterHide',
      handleAfterShow: 'modal:handleAfterShow'
    };

    this.classes = {
      show: 'modal-show',
      showing: 'modal-showing'
    };
  }

  static get observedAttributes() {
    return ['id', 'open'];
  }

  get isLockingNeeded() {
    return false;
  }

  get requiresBodyAppended() {
    return false;
  }

  get controls() {
    return Array.from(document.querySelectorAll(`[aria-controls="${this.id}"]`));
  }

  get designMode() {
    return this.hasAttribute('shopify-design-mode');
  }

  get open() {
    return this.hasAttribute('open');
  }

  get overlay() {
    return (this._overlay = this._overlay || this.querySelector('.fixed-overlay'));
  }

  get focusElement() {
    const button = this.querySelector('button');
    if (button) return button;

    const focusableElements = FoxTheme.a11y.getFocusableElements(this);
    return focusableElements[0] || this;
  }

  connectedCallback() {
    // Initialize the AbortController
    this.abortController = new AbortController();

    // Add click event listeners to all controls
    this.controls.forEach((button) => {
      button.addEventListener('click', this.onButtonClick.bind(this), {
        signal: this.abortController.signal
      });
    });

    // Add keyup event listener to document for handling the Escape key
    document.addEventListener('keyup', (event) => event.code === 'Escape' && this.hide(), {
      signal: this.abortController.signal
    });

    // Additional setup for Shopify design mode
    if (this.designMode && Shopify.designMode) {
      const section = this.closest('.shopify-section');
      section.addEventListener('shopify:section:select', (event) => this.show(null, !event.detail.load), {
        signal: this.abortController.signal
      });
      section.addEventListener('shopify:section:deselect', this.hide.bind(this), {
        signal: this.abortController.signal
      });
    }
  }

  disconnectedCallback() {
    this.abortController?.abort();
    Shopify.designMode && document.body.classList.remove(this.classes.show);
  }

  attributeChangedCallback(name, oldValue, newValue) {
    switch (name) {
      case 'open':
        // aria-expanded is only allowed on interactive controls: the backdrop shares aria-controls to close.
        this.controls
          .filter((control) => !control.classList.contains('fixed-overlay'))
          .forEach((button) => button.setAttribute('aria-expanded', newValue === null ? 'false' : 'true'));

        if (oldValue === null && (newValue === '' || newValue === 'immediate')) {
          this.hidden = false;
          this.removeAttribute('inert');

          this.parentElementBeforeAppend = null;
          if (this.requiresBodyAppended && this.parentElement !== document.body) {
            this.parentElementBeforeAppend = this.parentElement;
            document.body.append(this);
          }
          const handleShowTransitionPromise = this.handleShowTransition(newValue !== 'immediate') || Promise.resolve();
          handleShowTransitionPromise.then(() => {
            this.handleAfterShow();
            this.dispatchEvent(new CustomEvent(this.events.handleAfterShow, { bubbles: true }));
          });
        } else if (oldValue !== null && newValue === null) {
          this.setAttribute('inert', '');

          const handleHideTransitionPromise = this.handleHideTransition() || Promise.resolve();
          handleHideTransitionPromise.then(() => {
            this.handleAfterHide();

            if (!this.hasAttribute('inert')) return;
            if (this.parentElement === document.body && this.parentElementBeforeAppend) {
              this.parentElementBeforeAppend.appendChild(this);
              this.parentElementBeforeAppend = null;
            }
            this.dispatchEvent(new CustomEvent(this.events.handleAfterHide, { bubbles: true }));
            this.hidden = true;
          });
        }
        this.dispatchEvent(new CustomEvent('toggle', { bubbles: true }));

        break;
    }
  }

  onButtonClick(event) {
    event.preventDefault();

    if (this.open) {
      this.hide();
    } else {
      this.show(event.currentTarget);
    }
  }

  hide() {
    if (!this.open) return;
    this.prepareToHide();
    this.removeAttribute('open');

    return FoxTheme.utils.waitForEvent(this, this.events.handleAfterHide);
  }

  show(activeElement = null, animate = true) {
    if (this.open) return;
    this.prepareToShow();
    // Opened without an opener (auto-open popup, script): return focus to where it was on close.
    this.activeElement =
      activeElement || (document.activeElement !== document.body ? document.activeElement : null);
    this.setAttribute('open', animate ? '' : 'immediate');

    if (this.isLockingNeeded) {
      document.body.classList.add(this.classes.showing);
    }

    return FoxTheme.utils.waitForEvent(this, this.events.handleAfterShow);
  }

  handleAfterHide() {
    setTimeout(() => {
      FoxTheme.a11y.removeTrapFocus(this.activeElement);
      if (this.isLockingNeeded) {
        const currentModalCount = clearModalComponentCount.get(ModalComponent) - 1;
        clearModalComponentCount.set(ModalComponent, currentModalCount);
        document.body.classList.toggle(this.classes.show, currentModalCount > 0);
      }
    });
  }

  handleAfterShow() {
    FoxTheme.a11y.trapFocus(this, this.focusElement);
    if (this.isLockingNeeded) {
      const currentModalCount = clearModalComponentCount.get(ModalComponent) + 1;
      clearModalComponentCount.set(ModalComponent, currentModalCount);

      // Manage class changes on the document body
      document.body.classList.remove(this.classes.showing);
      document.body.classList.add(this.classes.show);
    }
  }

  prepareToShow() {}

  prepareToHide() {}

  handleShowTransition() {
    setTimeout(() => {
      this.setAttribute('active', '');
    }, 100);

    return new Promise((resolve) => {
      this.overlay.addEventListener(
        'transitionend',
        () => {
          resolve();
        },
        { once: true }
      );
    });
  }

  handleHideTransition() {
    this.removeAttribute('active');

    return new Promise((resolve) => {
      this.overlay.addEventListener(
        'transitionend',
        () => {
          resolve();
        },
        { once: true }
      );
    });
  }
}
customElements.define('modal-component', ModalComponent);
clearModalComponentCount.set(ModalComponent, 0);

class BasicModal extends ModalComponent {
  constructor() {
    super();
  }

  get isLockingNeeded() {
    return true;
  }

  get requiresBodyAppended() {
    return true;
  }
}
customElements.define('basic-modal', BasicModal);

class DrawerComponent extends ModalComponent {
  constructor() {
    super();
    this.events = {
      handleAfterHide: 'drawer:handleAfterHide',
      handleAfterShow: 'drawer:handleAfterShow'
    };
  }
  get isLockingNeeded() {
    return true;
  }
  get requiresBodyAppended() {
    return true;
  }
}
customElements.define('drawer-component', DrawerComponent);

class SpotlightPick extends DrawerComponent {
  constructor() {
    super();
  }

  get requiresBodyAppended() {
    return false;
  }

  get toggleButton() {
    return this.controls.find((control) => control.hasAttribute('data-toggle-spotlight'));
  }

  connectedCallback() {
    super.connectedCallback();

    if (this.toggleButton) {
      this.toggleTeaser(this.toggleButton, false, 0);
    }
  }

  onButtonClick(event) {
    event.preventDefault();
    const { target, currentTarget } = event;
    if (target.hasAttribute('data-close-teaser')) {
      this.toggleTeaser(this.toggleButton, true);
      return;
    }

    super.onButtonClick(event);
  }

  toggleTeaser(toggleEl, shouldHide, hideDurationHours = 4) {
    const currentTime = new Date().getTime();
    const hideDuration = hideDurationHours * 60 * 60 * 1000;

    if (shouldHide) {
      toggleEl.classList.add('hidden');
      localStorage.setItem('spotlight:teaserHidden', 'true');
      localStorage.setItem('spotlight:teaserHideTime', currentTime);
      localStorage.setItem('spotlight:teaserHideDuration', hideDuration);
    } else {
      const teaserHidden = localStorage.getItem('spotlight:teaserHidden');
      const teaserHideTime = localStorage.getItem('spotlight:teaserHideTime');
      const teaserHideDuration = localStorage.getItem('spotlight:teaserHideDuration');

      if (teaserHidden === 'true' && teaserHideTime) {
        const timeElapsed = currentTime - parseInt(teaserHideTime);

        if (timeElapsed < parseInt(teaserHideDuration)) {
          toggleEl.classList.add('hidden');
        } else {
          localStorage.removeItem('spotlight:teaserHidden');
          localStorage.removeItem('spotlight:teaserHideTime');
          localStorage.removeItem('spotlight:teaserHideDuration');
          toggleEl.classList.remove('hidden');
        }
      } else {
        toggleEl.classList.remove('hidden');
      }
    }
  }
}
customElements.define('spotlight-pick', SpotlightPick);

class AccordionDetails extends HTMLDetailsElement {
  constructor() {
    super();
    this.initAccordion();
  }

  initAccordion() {
    this.isOpen = this.hasAttribute('open');
    this.summaryElement = this.querySelector('summary');
    this.contentElement = this.querySelector('summary + *');
    this.setAttribute('aria-expanded', this.isOpen ? 'true' : 'false');

    this.summaryElement.addEventListener('click', this.toggleAccordion.bind(this));

    if (Shopify.designMode) {
      this.designModeEventSetup();
    }
  }

  static get observedAttributes() {
    return ['open'];
  }

  get open() {
    return this.isOpen;
  }

  set open(value) {
    if (value !== this.isOpen) {
      this.isOpen = value;

      if (this.isConnected) {
        this.animateAccordion(value);
      } else {
        if (value) {
          this.setAttribute('open', '');
        } else {
          this.removeAttribute('open');
        }
      }

      this.setAttribute('aria-expanded', value ? 'true' : 'false');
      this.setAttribute('aria-controls', this.contentElement.id);

      this.handleAfterToggle();
      this.scrollOnOpen = false;
    }
  }

  handleAfterToggle() {}

  toggleAccordion(event) {
    event.preventDefault();
    // Only a shopper's click scrolls; programmatic opens (theme editor, breakpoint toggles) leave the page where it is.
    this.scrollOnOpen = !this.open;
    this.open = !this.open;
  }

  close() {
    this.isOpen = false;
    // As the `open` setter does: styles keyed on it (the caret, the cart page row's corners) follow at once.
    this.setAttribute('aria-expanded', 'false');
    this.animateAccordion(false);
  }

  /**
   * Scroll areas where opening a row must not scroll the page: the page behind a drawer, a dialog or a fixed bar is
   * not what the shopper looks at. The same areas Lenis leaves to native scrolling (`src/js/modules/smooth-scroll.js`).
   */
  static get ownScrollSelector() {
    return '.v-scrollable, .drawer, [role="dialog"], .modal, drawer-component, modal-component, predictive-search';
  }

  /**
   * Whether a shopper's click that opens this row scrolls the page to it. Subclasses that open and close by breakpoint
   * or sit in a bar or overlay (the footer's columns, the Bundle bar, the password panel) turn it off and keep their
   * behaviour; a row in markup turns it off with `data-scroll-on-open="false"` (the main cart's rows).
   */
  get scrollsOnOpen() {
    return this.dataset.scrollOnOpen !== 'false';
  }

  /** True when this row scrolls with the page: not inside a drawer, a dialog, a scroll area or a fixed element. */
  isInPageFlow() {
    if (!this.scrollsOnOpen || this.closest(AccordionDetails.ownScrollSelector)) return false;

    for (let node = this; node && node !== document.body; node = node.parentElement) {
      if (getComputedStyle(node).position === 'fixed') return false;
    }

    return true;
  }

  /**
   * Move the page to `top`. With Smooth scrolling (Lenis) on, through Lenis: a native scroll under a running Lenis
   * ease is taken back on its next frame. `immediate` also stops that ease.
   * @param {number} top
   */
  static scrollPageTo(top) {
    const lenis = FoxTheme.smoothScroll && FoxTheme.smoothScroll.lenis;
    if (lenis) {
      lenis.scrollTo(top, { immediate: true, force: true });
    } else {
      window.scrollTo({ top, behavior: 'instant' });
    }
  }

  /** This row's vertical borders and padding: the height animation ends on the row's real box, not a guess. */
  getVerticalFrame() {
    const style = getComputedStyle(this);
    return {
      border: parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth),
      padding: parseFloat(style.paddingTop) + parseFloat(style.paddingBottom)
    };
  }

  /** The row's height when closed: its summary inside its own borders and padding (`box-sizing: border-box`). */
  getClosedHeight() {
    const { border, padding } = this.getVerticalFrame();
    return this.summaryElement.getBoundingClientRect().height + border + padding;
  }

  /**
   * Run `measure` against the layout this toggle ends in rather than the one on screen: the row at its full open
   * height (a stopped animation may have left an inline one). Restored before returning, in the same task, so nothing
   * is painted. AccordionGroup also lays out the siblings it is about to close.
   * @param {Function} measure
   */
  measureFinalLayout(measure) {
    const { scrollY } = window;
    const height = this.style.height;
    this.style.height = '';
    try {
      return measure();
    } finally {
      this.style.height = height;
      // A final page shorter than the viewport's reach clamps the scroll while it is laid out; the layout is back,
      // so is the scroll.
      if (window.scrollY !== scrollY) window.scrollTo({ top: scrollY, behavior: 'instant' });
    }
  }

  /**
   * Chrome's scroll anchoring moves the page on every layout in which its anchor node shifts, including the forced
   * one right after `open` is set: the page jumped for a frame before anchorSummary pulled it back. Off for the
   * document while any row animates.
   * @returns {Function} releases this hold; anchoring comes back with the last one
   */
  static holdScrollAnchoring() {
    AccordionDetails.scrollAnchoringHolds = (AccordionDetails.scrollAnchoringHolds || 0) + 1;
    document.body.style.overflowAnchor = 'none';

    let released = false;
    return () => {
      if (released) return;
      released = true;
      AccordionDetails.scrollAnchoringHolds -= 1;
      if (!AccordionDetails.scrollAnchoringHolds) document.body.style.removeProperty('overflow-anchor');
    };
  }

  /**
   * How far the page must scroll so the opened content ends 20px above the viewport's bottom edge, capped so the
   * summary never goes above the sticky header's bottom edge + 20px (the viewport's top + 20px when the header hides
   * at the target). Negative when the summary is already above that limit. 0 when it fits.
   * Call inside measureFinalLayout, right after `open` is set.
   * @param {number} [clamp] px the final layout clamped the scroll up by; the rects are read as before it
   * @returns {number} px to scroll, positive = down
   */
  getOpenScrollDelta(clamp = 0) {
    const gap = 20;
    const summaryTop = this.summaryElement.getBoundingClientRect().top - clamp;
    const overflow = this.contentElement.getBoundingClientRect().bottom - clamp - (window.innerHeight - gap);

    let delta = 0;
    const aboveLimit = summaryTop - this.getStickyHeaderHeight(true) - gap;
    if (aboveLimit < 0) {
      // Pulled above the limit by the siblings collapsing, or opened while already there: scroll up to it, where a
      // header that sticks on scroll up shows again.
      delta = aboveLimit;
    } else if (overflow > 0) {
      delta = Math.min(overflow, summaryTop - this.getStickyHeaderHeight(false, window.scrollY + clamp + overflow) - gap);
    }

    return Math.abs(delta) < 1 ? 0 : delta;
  }

  /**
   * Height the sticky header covers at the top of the viewport after scrolling to `targetY`. Mirrors StickyHeader
   * (`src/js/sections/header.js`): "always" stays pinned; "on scroll up" pins when scrolling up or near the page top.
   * @param {boolean} scrollingUp
   * @param {number} [targetY]
   */
  getStickyHeaderHeight(scrollingUp, targetY) {
    const header = document.querySelector('header[is="sticky-header"]');
    if (!header) return 0;

    const height = header.offsetHeight;
    if (header.isAlwaysSticky || scrollingUp) return height;

    const bounds = header.headerBounds;
    if (bounds && targetY < bounds.bottom + header.firstScrollTop + 100) return height;

    return 0;
  }

  /**
   * Plan the scroll of a row the shopper just opened: read where it will be in the final layout and how far the page
   * must move, then let anchorSummary carry it. Call right after `open` is set.
   * @param {number} startTop viewport offset of the row before `open` was set
   */
  scrollOpenedRow(startTop) {
    const startY = window.scrollY;
    const { top, delta } = this.measureFinalLayout(() => {
      const clamp = startY - window.scrollY;
      return { top: this.getBoundingClientRect().top - clamp, delta: this.getOpenScrollDelta(clamp) };
    });
    if (delta) this.anchorSummary(startTop, startTop - top + delta);
  }

  /**
   * One rAF loop owns the page scroll while this row opens: each frame it moves the page so the row sits at
   * `summaryTop - delta * progress`, `progress` easing 0 -> 1 in step with the expand animation. With delta 0 it only
   * pins the row (a sibling collapsing above pulls the page up).
   * @param {number} summaryTop viewport offset of this row when the toggle started
   * @param {number} [delta] px the row ends above `summaryTop`
   */
  anchorSummary(summaryTop, delta = 0) {
    // Opening started the loop already; the sibling-collapse pin joins it rather than restart it.
    if (!delta && this.summaryAnchorController && !this.summaryAnchorController.signal.aborted) return;

    if (this.summaryAnchorController) this.summaryAnchorController.abort();
    const controller = (this.summaryAnchorController = new AbortController());
    const { signal } = controller;
    const stop = () => controller.abort();

    // Never fight the shopper: a wheel or a swipe of their own hands the scroll back.
    window.addEventListener('wheel', stop, { passive: true, signal });
    window.addEventListener('touchmove', stop, { passive: true, signal });

    let progress = 1;
    if (delta && !FoxTheme.config.motionReduced) {
      progress = 0;
      // Same duration and easing as the height tween in animateAccordion.
      const scrollAnimation = FoxTheme.Motion.animate(
        (value) => {
          progress = value;
        },
        { duration: 0.25, easing: 'ease' }
      );
      signal.addEventListener('abort', () => scrollAnimation.stop());
    }

    let frames = 0;
    const maxFrames = 45; // ~0.75s at 60Hz, longer than the 0.25s open and close animations

    const anchor = () => {
      if (signal.aborted) return;

      const offset = this.getBoundingClientRect().top - (summaryTop - delta * progress);
      if (Math.abs(offset) >= 1) AccordionDetails.scrollPageTo(window.scrollY + offset);

      if (++frames < maxFrames) {
        requestAnimationFrame(anchor);
      } else {
        controller.abort();
      }
    };

    requestAnimationFrame(anchor);
  }

  async animateAccordion(isOpen) {
    // A newer toggle (a fast double or triple click) replaces the running animation: stop it, and let its tail end
    // here, otherwise a finished close removes `open` after the row was opened again.
    const animationId = (this.animationId = (this.animationId || 0) + 1);
    if (this.runningAnimation) this.runningAnimation.stop();
    this.runningAnimation = null;

    // Cleared by the `open` setter once handleAfterToggle has read it too.
    const shouldScroll = isOpen && this.scrollOnOpen && this.isInPageFlow();
    // A row that closes (by the shopper or by a sibling opening) no longer owns the page scroll.
    if (!isOpen && this.summaryAnchorController) this.summaryAnchorController.abort();

    // Where the row is on screen. Read before `open`: from then on the (unpainted) layout has it at full height.
    const startTop = shouldScroll ? this.getBoundingClientRect().top : 0;

    // Reduced motion (STD-A11Y-12): open and close at once, with no height or fade animation.
    if (FoxTheme.config.motionReduced) {
      this.style.removeProperty('height');
      this.style.removeProperty('overflow');
      if (isOpen) {
        this.setAttribute('open', '');
        this.parentElement.classList.add('active');
        if (shouldScroll) this.scrollOpenedRow(startTop);
      } else {
        this.removeAttribute('open');
        this.parentElement.classList.remove('active');
      }
      return;
    }

    this.style.overflow = 'hidden';
    const releaseScrollAnchoring = AccordionDetails.holdScrollAnchoring();

    if (isOpen) {
      this.setAttribute('open', '');
      this.parentElement.classList.add('active');

      // Earliest moment the content can be measured (it has no box while closed): scroll alongside the expand
      // instead of after it.
      if (shouldScroll) this.scrollOpenedRow(startTop);

      this.runningAnimation = FoxTheme.Motion.timeline([
        [
          this,
          { height: [`${this.getClosedHeight()}px`, `${this.scrollHeight + this.getVerticalFrame().border}px`] },
          { duration: 0.25, easing: 'ease' }
        ],
        [
          this.contentElement,
          { opacity: [0, 1], transform: ['translateY(10px)', 'translateY(0)'] },
          { duration: 0.15, at: '<' }
        ]
      ]);
      await this.runningAnimation.finished.catch(() => {});
      releaseScrollAnchoring();
    } else {
      this.runningAnimation = FoxTheme.Motion.timeline([
        [this.contentElement, { opacity: 0 }, { duration: 0.15 }],
        [
          this,
          { height: [`${this.getBoundingClientRect().height}px`, `${this.getClosedHeight()}px`] },
          { duration: 0.25, at: '<', easing: 'ease' }
        ]
      ]);
      await this.runningAnimation.finished.catch(() => {});
      releaseScrollAnchoring();
      if (animationId !== this.animationId) return;

      this.removeAttribute('open');
      this.parentElement.classList.remove('active');
    }

    if (animationId !== this.animationId) return;
    this.runningAnimation = null;

    this.style.height = 'auto';
    this.style.overflow = 'visible';
  }

  designModeEventSetup() {
    this.addEventListener('shopify:block:select', () => {
      this.open = true;
    });

    this.addEventListener('shopify:block:deselect', () => {
      this.open = false;
    });
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (name === 'open') {
      this.setAttribute('aria-controls', this.contentElement.id);
    }
  }
}
customElements.define('accordion-details', AccordionDetails, { extends: 'details' });

class AccordionGroup extends AccordionDetails {
  constructor() {
    super();
  }

  /** The other open rows of this accordion, which opening this one closes; a row of an accordion nested inside is not one. */
  getOpenSiblings() {
    const parent = this.closest('.accordion-parent') || document;
    return Array.from(parent.querySelectorAll('details[is="accordion-group"]')).filter(
      (details) =>
        details !== this &&
        details.open &&
        (parent === document || details.parentElement.closest('.accordion-parent') === parent)
    );
  }

  measureFinalLayout(measure) {
    // Opening this row closes its open siblings: lay them out closed too, then put them back.
    const siblings = this.getOpenSiblings();

    return super.measureFinalLayout(() => {
      const heights = siblings.map((details) => details.style.height);
      siblings.forEach((details) => {
        details.removeAttribute('open');
        details.style.height = '';
      });

      try {
        return measure();
      } finally {
        siblings.forEach((details, index) => {
          details.setAttribute('open', '');
          details.style.height = heights[index];
        });
      }
    });
  }

  handleAfterToggle() {
    if (!this.isOpen) return;

    const openedSiblings = this.getOpenSiblings();
    if (!openedSiblings.length) return;

    // Measured before the siblings start collapsing, while the layout is still untouched.
    const summaryTop = this.getBoundingClientRect().top;
    const shiftsViewport = openedSiblings.some((details) => details.getBoundingClientRect().top < summaryTop);

    openedSiblings.forEach((details) => {
      details.open = false;
    });

    // A shopper's click already planned the scroll with the collapse included (scrollOpenedRow); pinning here too
    // would scroll the page up by the collapsed height on every switch between two rows.
    if (shiftsViewport && !this.scrollOnOpen && this.isInPageFlow()) this.anchorSummary(summaryTop);
  }

  /**
   * The theme editor sends block select / deselect to the element that carries `block.shopify_attributes`, which is
   * the row's wrapper (Collapsible tabs, the product page's Collapsible tab, Product details), not this `<details>`.
   * Listen there, for the block's own events only, and only for the block's first row: an accordion nested in the
   * row's content is not the block.
   */
  designModeEventSetup() {
    const block = this.closest('[data-shopify-editor-block]');
    const target = block && (block === this || block.querySelector('details') === this) ? block : this;

    target.addEventListener('shopify:block:select', (event) => {
      if (event.target !== target) return;
      this.open = true;
    });

    target.addEventListener('shopify:block:deselect', (event) => {
      if (event.target !== target) return;
      this.open = false;
    });
  }
}
customElements.define('accordion-group', AccordionGroup, { extends: 'details' });

class ProgressBar extends HTMLElement {
  constructor() {
    super();

    if (this.hasAttribute('style')) return;

    if (this.dataset.from) {
      this.initProgress();
    }

    FoxTheme.Motion.inView(this, this.init.bind(this));
  }

  init() {
    this.setPercentage(this.dataset.value, this.dataset.max);
  }

  initProgress() {
    this.setPercentage(this.dataset.from, this.dataset.max);
  }

  setPercentage(val1, val2) {
    this.style.setProperty('--percent', `${(parseInt(val1) / parseInt(val2)) * 100}%`);
  }
}
customElements.define('progress-bar', ProgressBar);

class CartCount extends HTMLElement {
  constructor() {
    super();
  }

  cartUpdateUnsubscriber = undefined;

  connectedCallback() {
    this.cartUpdateUnsubscriber = FoxTheme.pubsub.subscribe(
      FoxTheme.pubsub.PUB_SUB_EVENTS.cartUpdate,
      this.onCartUpdate.bind(this)
    );
  }

  disconnectedCallback() {
    if (this.cartUpdateUnsubscriber) {
      this.cartUpdateUnsubscriber();
    }
  }

  get itemCount() {
    return parseInt(this.innerText);
  }

  get type() {
    return this.dataset.type;
  }

  onCartUpdate(event) {
    if (event.cart.errors) return;

    let count = event.cart.item_count > 99 ? '99+' : event.cart.item_count;

    if (this.type === 'blank') {
      count = `(${count})`;
    }

    if (this.classList.contains('cart-count--absolute')) {
      if (event.cart.item_count > 99) {
        this.innerHTML = `<span class="text-sm-extra">${count}</span>`;
        this.classList.add('cart-count--small-medium');
      } else {
        this.innerText = count;
        this.classList.remove('cart-count--small-medium');
      }
    } else {
      this.innerText = count;
    }

    this.updateLabel(event.cart.item_count);

    this.hidden = this.itemCount === 0 || event.cart.item_count === 0;

    const method = this.itemCount === 0 ? 'remove' : 'add';
    document.documentElement.classList[method]('cart-has-items');
  }

  // Mirrors the Liquid `'general.cart.cart_count' | t: count:` label, which picks the plural form by locale.
  updateLabel(itemCount) {
    const { cartCountOne, cartCountOther } = FoxTheme.cartStrings || {};
    if (!cartCountOne || !cartCountOther) return;

    let pluralForm = itemCount === 1 ? 'one' : 'other';
    try {
      pluralForm = new Intl.PluralRules(document.documentElement.lang || undefined).select(itemCount);
    } catch (err) {}

    const label = pluralForm === 'one' ? cartCountOne : cartCountOther;
    this.setAttribute('aria-label', label.replace('[count]', itemCount));
  }
}
customElements.define('cart-count', CartCount);

class QuantityInput extends HTMLElement {
  quantityUpdateUnsubscriber = undefined;
  quantityBoundriesUnsubscriber = undefined;
  quantityRulesUnsubscriber = undefined;

  constructor() {
    super();
  }

  get sectionId() {
    return this.getAttribute('data-section-id');
  }

  get productId() {
    return this.getAttribute('data-product-id');
  }

  get input() {
    return this.querySelector('input');
  }

  get value() {
    return this.input.value;
  }

  connectedCallback() {
    this.abortController = new AbortController();

    this.buttons = Array.from(this.querySelectorAll('button'));
    this.changeEvent = new Event('change', { bubbles: true });

    this.input.addEventListener('change', this.onInputChange.bind(this), {
      signal: this.abortController.signal
    });
    this.input.addEventListener('focus', () => setTimeout(() => this.input.select()), {
      signal: this.abortController.signal
    });

    this.buttons.forEach((button) =>
      button.addEventListener('click', this.onButtonClick.bind(this), { signal: this.abortController.signal })
    );

    this.validateQtyRules();

    this.quantityUpdateUnsubscriber = FoxTheme.pubsub.subscribe(
      FoxTheme.pubsub.PUB_SUB_EVENTS.quantityUpdate,
      this.validateQtyRules.bind(this)
    );
    this.quantityBoundriesUnsubscriber = FoxTheme.pubsub.subscribe(
      FoxTheme.pubsub.PUB_SUB_EVENTS.quantityBoundries,
      this.setQuantityBoundries.bind(this)
    );
    this.quantityRulesUnsubscriber = FoxTheme.pubsub.subscribe(
      FoxTheme.pubsub.PUB_SUB_EVENTS.quantityRules,
      this.updateQuantityRules.bind(this)
    );

    // Keeps the main product form and sticky-atc-bar quantity inputs of the same product in sync.
    this.shouldSync = this.closest('product-info') || this.closest('sticky-atc-bar');
    if (this.shouldSync) {
      document.addEventListener('quantity:sync', this.onSyncProductQuantity.bind(this), {
        signal: this.abortController.signal
      });
    }
  }

  disconnectedCallback() {
    this.abortController.abort();

    if (this.quantityUpdateUnsubscriber) {
      this.quantityUpdateUnsubscriber();
    }
    if (this.quantityBoundriesUnsubscriber) {
      this.quantityBoundriesUnsubscriber();
    }
    if (this.quantityRulesUnsubscriber) {
      this.quantityRulesUnsubscriber();
    }
  }

  onButtonClick(event) {
    event.preventDefault();
    const previousValue = this.input.value;

    if (event.currentTarget.name === 'plus') {
      if (parseInt(this.input.getAttribute('data-min')) > parseInt(this.input.step) && this.input.value == 0) {
        this.input.value = this.input.getAttribute('data-min');
      } else {
        this.input.stepUp();
      }
    } else {
      this.input.stepDown();
    }

    // Set the final value before announcing it, so listeners (price per item, the quantity sync)
    // never see the intermediate one.
    if (this.input.getAttribute('data-min') === previousValue && event.currentTarget.name === 'minus') {
      this.input.value = parseInt(this.input.min);
    }

    if (previousValue !== this.input.value) this.input.dispatchEvent(this.changeEvent);
  }

  onInputChange() {
    if (this.input.value === '') {
      this.input.value = parseInt(this.input.min);
    }
    this.validateQtyRules();
    if (this.shouldSync && !this.isSyncing) {
      document.dispatchEvent(
        new CustomEvent('quantity:sync', {
          detail: { sectionId: this.sectionId, productId: this.productId, value: this.input.value }
        })
      );
    }
  }

  onSyncProductQuantity({ detail: { sectionId, productId, value: nextValue } }) {
    if (!sectionId || !productId || sectionId !== this.sectionId || productId !== this.productId) return;
    if (this.input.value === nextValue) return;

    // Announce the change like a buyer's edit (price per item listens), without syncing it back.
    this.isSyncing = true;
    this.input.value = nextValue;
    this.input.dispatchEvent(this.changeEvent);
    this.isSyncing = false;
  }

  validateQtyRules() {
    const value = parseInt(this.input.value);
    if (this.input.min) {
      const buttonMinus = this.querySelector('button[name="minus"]');
      if (buttonMinus) buttonMinus.toggleAttribute('disabled', parseInt(value) <= parseInt(this.input.min));
    }
    if (this.input.max) {
      const buttonPlus = this.querySelector('button[name="plus"]');
      if (buttonPlus) buttonPlus.toggleAttribute('disabled', parseInt(value) >= parseInt(this.input.max));
    }
  }

  updateQuantityRules({ data: { sectionId, productId, parsedHTML } }) {
    if (sectionId !== this.sectionId || productId !== this.productId) return;
    const selectors = ['.quantity__input', '.quantity__rules', '.quantity__label'];
    const quantityFormUpdated = parsedHTML.getElementById(`QuantityForm-${sectionId}`);
    const quantityForm = this.closest(`#QuantityForm-${sectionId}`);
    for (let selector of selectors) {
      const current = quantityForm.querySelector(selector);
      const updated = quantityFormUpdated?.querySelector(selector);
      if (!current || !updated) continue;

      if (selector === '.quantity__input') {
        const attributes = ['data-cart-quantity', 'data-min', 'data-max', 'step'];
        for (let attribute of attributes) {
          const valueUpdated = updated.getAttribute(attribute);
          if (valueUpdated !== null) {
            current.setAttribute(attribute, valueUpdated);
          } else {
            current.removeAttribute(attribute);
          }
        }
      } else {
        current.innerHTML = updated.innerHTML;
      }
    }
  }

  setQuantityBoundries({ data: { sectionId, productId } }) {
    if (sectionId !== this.sectionId || productId !== this.productId) return;
    const data = {
      cartQuantity: this.input.hasAttribute('data-cart-quantity')
        ? parseInt(this.input.getAttribute('data-cart-quantity'))
        : 0,
      min: this.input.hasAttribute('data-min') ? parseInt(this.input.getAttribute('data-min')) : 1,
      max: this.input.hasAttribute('data-max') ? parseInt(this.input.getAttribute('data-max')) : null,
      step: this.input.hasAttribute('step') ? parseInt(this.input.getAttribute('step')) : 1
    };

    let min = data.min;
    const max = data.max === null ? data.max : data.max - data.cartQuantity;
    if (max !== null) min = Math.min(min, max);
    if (data.cartQuantity >= data.min) min = Math.min(min, data.step);

    this.input.min = min;

    if (max) {
      this.input.max = max;
    } else {
      this.input.removeAttribute('max');
    }
    this.input.value = min;

    FoxTheme.pubsub.publish(FoxTheme.pubsub.PUB_SUB_EVENTS.quantityUpdate, undefined);
  }
}
customElements.define('quantity-input', QuantityInput);

class QuantitySelector extends HTMLElement {
  constructor() {
    super();
  }

  connectedCallback() {
    this.abortController = new AbortController();

    this.input = this.querySelector('input');
    this.buttons = Array.from(this.querySelectorAll('button'));
    this.changeEvent = new Event('change', { bubbles: true });

    this.buttons.forEach((button) =>
      button.addEventListener('click', this.onButtonClick.bind(this), { signal: this.abortController.signal })
    );
  }

  disconnectedCallback() {
    this.abortController.abort();
  }

  onButtonClick(event) {
    event.preventDefault();
    const previousValue = this.input.value;

    if (event.currentTarget.name === 'plus') {
      this.input.quantity = this.input.quantity + 1;
    } else {
      this.input.quantity = this.input.quantity - 1;
    }

    if (previousValue !== this.input.value) this.input.dispatchEvent(this.changeEvent);
  }
}
customElements.define('quantity-selector', QuantitySelector);

const onYouTubeApiLoaded = new Promise((resolve) => {
  window.onYouTubeIframeAPIReady = () => resolve();
});
class VideoElement extends HTMLElement {
  constructor() {
    super();

    if (this.posterElement) {
      this.posterElement.addEventListener('click', this.handlePosterClick.bind(this));
    }

    // When the visitor last pressed inside this player (its controls): see handlePlayerPause
    this.addEventListener('pointerdown', () => {
      this.lastPressTime = Date.now();
    });

    // No autoplay for visitors who asked for reduced motion: poster and play button stay (WCAG 2.2.2, STD-A11Y-12)
    if (this.autoplay && !FoxTheme.config.motionReduced) {
      FoxTheme.Motion.inView(this, () => {
        if (!this.paused) {
          this.play();
        }

        return () => {
          // This pause is ours, not the visitor's: it must not stop the video from playing again on screen
          if (this.playing) {
            this.autoPausing = true;
          }
          this.pause();
        };
      });
    }
  }

  // A pause the visitor made with the player's own controls stays when the video comes back on screen (WCAG 2.2.2):
  // `paused` is otherwise set only by the poster button, which is hidden once the video is loaded. Only a pause from
  // this player counts (a press in it within a second, or the focus in it, as in a YouTube or Vimeo iframe), not one
  // from elsewhere such as `pauseAllMedia` (product gallery, 3D model; hosted videos only) or our own pause off screen
  handlePlayerPause() {
    if (this.autoPausing) {
      this.autoPausing = false;
      return;
    }

    const pressedHere = Date.now() - (this.lastPressTime || 0) < 1000;
    if (pressedHere || this.contains(document.activeElement)) {
      this.paused = true;
    }
  }

  handlePlayerPlay() {
    this.paused = false;
    this.autoPausing = false;
  }

  get posterElement() {
    return this.querySelector('[id^="DeferredPoster-"]');
  }

  get controlledElement() {
    return this.hasAttribute('aria-controls') ? document.getElementById(this.getAttribute('aria-controls')) : null;
  }

  get autoplay() {
    return this.hasAttribute('autoplay');
  }

  get playing() {
    return this.hasAttribute('playing');
  }

  get player() {
    if (this.playerProxy) {
      return this.playerProxy;
    }

    // Wrap initializePlayer to ensure it always returns a Promise or object (never null directly)
    const playerInit = this.initializePlayer();
    const playerPromise = playerInit instanceof Promise ? playerInit : Promise.resolve(playerInit);
    this.playerPromise = playerPromise;

    // Create a proxy with a placeholder object to avoid "Cannot create proxy with null" error
    const placeholder = {};
    this.playerProxy = new Proxy(placeholder, {
      get: (target, prop) => {
        return async () => {
          const resolvedPlayer = await playerPromise;
          if (!resolvedPlayer) {
            console.warn('VideoElement: player is null, cannot perform action:', prop);
            return;
          }
          this.handlePlayerAction(resolvedPlayer, prop);
        };
      }
    });

    return this.playerProxy;
  }

  static get observedAttributes() {
    return ['playing'];
  }

  handlePosterClick(event) {
    event.preventDefault();
    event.stopPropagation();

    if (this.playing) {
      this.paused = true;
      this.pause();
    } else {
      this.paused = false;
      this.play();
    }
  }

  play() {
    if (!this.playing) {
      const playerResult = this.player;
      if (playerResult) {
        playerResult.play();
      }
    }
  }

  pause() {
    if (this.playing) {
      const playerResult = this.player;
      if (playerResult) {
        playerResult.pause();
      }
    }
  }

  // Sound on or off for any source: a <video>, or the YouTube / Vimeo player once it is ready.
  // Does nothing before the player was loaded (the first play() loads it).
  async setMuted(muted) {
    const player = await this.playerPromise;
    if (!player) return;

    const source = this.getAttribute('source');
    if (source === 'youtube') {
      muted ? player.mute() : player.unMute();
    } else if (source === 'vimeo') {
      player.setMuted(muted).catch(() => {});
    } else {
      player.muted = muted;
    }
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (name === 'playing') {
      if (oldValue === null && newValue === '') {
        return this.dispatchEvent(new CustomEvent('video:play', { bubbles: true }));
      }

      if (newValue === null) {
        return this.dispatchEvent(new CustomEvent('video:pause', { bubbles: true }));
      }
    }
  }

  initializePlayer() {
    if (this.hasAttribute('source')) {
      this.setAttribute('loaded', '');
      this.closest('.media')?.classList.remove('loading');

      return new Promise(async (resolve) => {
        const templateElement = this.querySelector('template');
        if (templateElement) {
          templateElement.replaceWith(templateElement.content.firstElementChild.cloneNode(true));
        }
        // Muted follows the caller: an autoplay video, or one a script starts (slideshow, lookbook), is muted; a video
        // the shopper starts with the play button keeps its sound, on every screen width
        const muteVideo = this.hasAttribute('autoplay') || this.hasAttribute('muted');
        const script = document.createElement('script');
        script.type = 'text/javascript';
        if (this.getAttribute('source') === 'youtube') {
          if (!window.YT || !window.YT.Player) {
            script.src = 'https://www.youtube.com/iframe_api';
            document.head.appendChild(script);
            await new Promise((resolve2) => {
              script.onload = resolve2;
            });
          }
          await onYouTubeApiLoaded;
          const iframe = this.querySelector('iframe');
          if (!iframe) {
            console.warn('VideoElement: iframe not found for YouTube player');
            resolve(null);
            return;
          }
          const player = new YT.Player(iframe, {
            events: {
              onReady: () => {
                if (muteVideo) {
                  player.mute();
                }
                resolve(player);
              },
              onStateChange: (event) => {
                if (event.data === YT.PlayerState.PLAYING) {
                  this.setAttribute('playing', '');
                  this.handlePlayerPlay();
                } else if (event.data === YT.PlayerState.ENDED || event.data === YT.PlayerState.PAUSED) {
                  this.removeAttribute('playing');
                  if (event.data === YT.PlayerState.PAUSED) this.handlePlayerPause();
                }
              }
            }
          });
        }
        if (this.getAttribute('source') === 'vimeo') {
          if (!window.Vimeo || !window.Vimeo.Player) {
            script.src = 'https://player.vimeo.com/api/player.js';
            document.head.appendChild(script);
            await new Promise((resolve2) => {
              script.onload = resolve2;
            });
          }
          const iframe = this.querySelector('iframe');
          if (!iframe) {
            console.warn('VideoElement: iframe not found for Vimeo player');
            resolve(null);
            return;
          }
          const player = new Vimeo.Player(iframe);
          if (muteVideo) {
            player.setMuted(true);
          }
          player.on('play', () => {
            this.setAttribute('playing', '');
            this.handlePlayerPlay();
          });
          player.on('pause', () => {
            this.removeAttribute('playing');
            // The end of a video that does not loop is not the visitor's pause
            player.getEnded().then((ended) => {
              if (!ended) this.handlePlayerPause();
            });
          });
          player.on('ended', () => this.removeAttribute('playing'));
          resolve(player);
        }
      });
    } else {
      const templateElement = this.querySelector('template');
      if (!templateElement) {
        console.warn('VideoElement: template not found');
        return null;
      }

      const templateContent = templateElement.content.firstElementChild;
      this.appendChild(templateContent.cloneNode(true));
      this.setAttribute('loaded', '');
      this.closest('.media')?.classList.remove('loading');

      // Check if template contains iframe instead of video (edge case: iframe without source attribute)
      const iframe = this.querySelector('iframe');
      if (iframe) {
        console.warn('VideoElement: iframe found but no source attribute set. Cannot initialize player.');
        return null;
      }

      const player = this.querySelector('video');
      if (!player) {
        console.warn('VideoElement: video element not found after cloning template');
        return null;
      }

      // Double check: ensure player is a valid video element
      if (!(player instanceof HTMLVideoElement) || typeof player.addEventListener !== 'function') {
        console.warn('VideoElement: player is not a valid HTMLVideoElement');
        return null;
      }

      player.addEventListener('play', () => {
        this.setAttribute('playing', '');
        this.removeAttribute('suspended');
        this.handlePlayerPlay();
      });
      player.addEventListener('pause', () => {
        if (!player.seeking && player.paused) {
          this.removeAttribute('playing');
          // The end of a video that does not loop is not the visitor's pause
          if (!player.ended) this.handlePlayerPause();
        }
      });
      return player;
    }
  }

  handlePlayerAction(target, prop) {
    if (!target) {
      console.warn('VideoElement: player target is null, cannot perform action:', prop);
      return;
    }

    if (this.getAttribute('source') === 'youtube') {
      prop === 'play' ? target.playVideo() : target.pauseVideo();
    } else {
      if (prop === 'play' && !this.hasAttribute('source')) {
        target.play().catch((error) => {
          if (error.name === 'NotAllowedError') {
            this.setAttribute('suspended', '');
            target.controls = true;
            const replacementImageSrc = target.previousElementSibling?.currentSrc;
            if (replacementImageSrc) {
              target.poster = replacementImageSrc;
            }
          }
        });
      } else {
        target[prop]();
      }
    }
  }
}
customElements.define('video-element', VideoElement);

class LocalizationForm extends HTMLElement {
  constructor() {
    super();
    // The combined selector (country list and language select in one panel) keeps focus inside the panel,
    // so it closes on focus or a click outside the element instead of on the toggle's focusout.
    this.combined = this.hasAttribute('data-disclosure-combined');
    this.elements = {
      input: this.combined
        ? this.querySelector('input[name="country_code"]')
        : this.querySelector('input[name="locale_code"], input[name="country_code"]'),
      button: this.querySelector('button'),
      panel: this.querySelector('.disclosure-list')
    };

    this.elements.panel.removeAttribute('hidden');
    this.elements.button.addEventListener('click', this.openSelector.bind(this));
    this.addEventListener('keyup', this.onContainerKeyUp.bind(this));

    if (this.combined) {
      this.addEventListener('focusout', this.onCombinedFocusOut.bind(this));
      this.watchForInterest();
      return;
    }

    this.elements.button.addEventListener('focusout', this.closeSelector.bind(this));
    this.querySelectorAll('a').forEach((item) => item.addEventListener('click', this.onItemClick.bind(this)));
  }

  disconnectedCallback() {
    this.outsideClickController?.abort();
    this.interestController?.abort();
  }

  // The combined panel's content ships in a <template>: it is stamped on the first hover, press or focus of the
  // toggle (the click stamps it anyway), so the country list is not in the DOM until a visitor reaches for it.
  watchForInterest() {
    if (!this.querySelector('template[data-disclosure-template]')) {
      this.bindPanel();
      return;
    }
    this.interestController = new AbortController();
    const options = { once: true, signal: this.interestController.signal };
    ['pointerenter', 'pointerdown', 'focusin'].forEach((type) =>
      this.elements.button.addEventListener(type, () => this.stampPanel(), options)
    );
  }

  stampPanel() {
    const template = this.querySelector('template[data-disclosure-template]');
    if (!template) return;
    this.interestController?.abort();
    template.replaceWith(template.content.cloneNode(true));
    this.bindPanel();
    this.refreshFocusTrap();
  }

  // An open drawer (the menu drawer) counted its focusable elements when it opened, before the panel was stamped,
  // so its document trap would wrap Tab on the toggle. Trap again with the stamped content counted; focus stays
  // where it is. MenuDrawer.onKeydown still does the wrap itself, over the items reachable at that moment.
  refreshFocusTrap() {
    let modal = this.parentElement;
    while (modal && !(modal instanceof ModalComponent)) modal = modal.parentElement;
    if (modal?.open) FoxTheme.a11y.trapFocus(modal, document.activeElement);
  }

  bindPanel() {
    const { panel } = this.elements;
    this.elements.options = Array.from(panel.querySelectorAll('[data-disclosure-option]'));
    this.elements.languageSelect = panel.querySelector('[data-disclosure-language]');

    this.elements.options.forEach((item) => item.addEventListener('click', this.onItemClick.bind(this)));
    panel.querySelector('.disclosure-list__countries')?.addEventListener('keydown', this.onOptionKeydown.bind(this));

    const select = this.elements.languageSelect;
    if (select) {
      select.addEventListener('change', this.onLanguageChange.bind(this));
      select.addEventListener('keydown', this.onLanguageKeydown.bind(this));
      select.addEventListener('blur', this.onLanguageBlur.bind(this));
    }
  }

  // The country list is one tab stop (the current country, then the last one focused): the arrow keys, Home and End
  // move through the countries, Enter or Space picks one, and Tab goes on to the language select.
  onOptionKeydown(event) {
    const options = this.elements.options;
    const current = options.indexOf(event.target);
    if (current === -1) return;

    const last = options.length - 1;
    const targets = {
      ArrowDown: current === last ? 0 : current + 1,
      ArrowUp: current === 0 ? last : current - 1,
      Home: 0,
      End: last
    };

    if (event.key === ' ') {
      event.preventDefault();
      event.target.click();
      return;
    }
    if (!(event.key in targets)) return;

    event.preventDefault();
    const next = options[targets[event.key]];
    event.target.setAttribute('tabindex', '-1');
    next.removeAttribute('tabindex');
    next.focus();
  }

  // Measured when the list opens, not on load: reading the layout during page load forces a reflow.
  handleDropdownPos() {
    const offsetButton = this.elements.button.getBoundingClientRect().right;
    // The combined panel is wider: it only flips to the right edge when there is room for it on the left.
    const panelWidth = this.combined ? this.elements.panel.offsetWidth : 220;
    const flip = window.innerWidth - offsetButton < panelWidth && (!this.combined || offsetButton >= panelWidth);
    this.elements.button.nextElementSibling &&
      this.elements.button.nextElementSibling.classList.toggle('disclosure-list__right', flip);
  }

  hidePanel() {
    this.elements.button.setAttribute('aria-expanded', 'false');
    this.removeAttribute('open');
    this.outsideClickController?.abort();
  }

  onDocumentClick(event) {
    if (!this.contains(event.target)) this.hidePanel();
  }

  onCombinedFocusOut(event) {
    // A null relatedTarget is a click on something that takes no focus: the document click handles it.
    if (event.relatedTarget && !this.contains(event.relatedTarget)) this.hidePanel();
  }

  // A pick with the pointer submits at once. A keyboard change (arrow keys change a closed select on some systems)
  // waits for Enter or for focus to leave the select, so a keyboard user can move through the languages (WCAG 3.2.2).
  onLanguageChange() {
    if (this.languageKeyboard) return;
    this.submitLanguage();
  }

  onLanguageKeydown(event) {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.submitLanguage();
      return;
    }
    // Only keys that can change a select's value mark a keyboard change; modifiers and Tab do not.
    const changesValue =
      /^(Arrow(Up|Down|Left|Right)|Home|End|PageUp|PageDown)$/.test(event.key) ||
      (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey);
    if (changesValue) this.languageKeyboard = true;
  }

  onLanguageBlur() {
    if (this.languageKeyboard) this.submitLanguage();
    this.languageKeyboard = false;
  }

  submitLanguage() {
    const select = this.elements.languageSelect;
    if (this.languageSubmitted || !select || select.value === select.querySelector('option[selected]')?.value) return;
    this.languageSubmitted = true;
    this.querySelector('form')?.submit();
  }

  onContainerKeyUp(event) {
    if (event.code.toUpperCase() !== 'ESCAPE') return;
    // Escape in the language select closes its own list, not the panel.
    if (event.target === this.elements.languageSelect) return;

    this.hidePanel();
    this.elements.button.focus();
  }

  onItemClick(event) {
    event.preventDefault();
    const form = this.querySelector('form');
    this.elements.input.value = event.currentTarget.dataset.value;
    if (form) form.submit();
  }

  openSelector() {
    if (this.combined) this.stampPanel();
    if (!this.hasAttribute('open')) this.handleDropdownPos();
    this.elements.button.focus();
    this.toggleAttribute('open');
    this.elements.button.setAttribute(
      'aria-expanded',
      (this.elements.button.getAttribute('aria-expanded') === 'false').toString()
    );
    this.outsideClickController?.abort();
    if (this.combined && this.hasAttribute('open')) {
      this.outsideClickController = new AbortController();
      document.addEventListener('click', this.onDocumentClick.bind(this), {
        signal: this.outsideClickController.signal
      });
    }
  }

  closeSelector(event) {
    const shouldClose =
      (event.relatedTarget && event.relatedTarget.nodeName === 'BUTTON') ||
      (event.relatedTarget && !event.relatedTarget.classList.contains('disclosure-list__option'));
    if (event.relatedTarget === null || shouldClose) {
      this.hidePanel(shouldClose);
    }
  }
}
customElements.define('localization-form', LocalizationForm);

class GridList extends HTMLElement {
  constructor() {
    super();

    if (!FoxTheme.a11y.shouldAnimate() || this.hasAttribute('motion-reduced')) return;

    this.hideGridItems();
    FoxTheme.Motion.inView(this, this.showGridItems.bind(this), { margin: '0px 0px -50px 0px' });
  }

  get gridItems() {
    return this.querySelectorAll('.f-column');
  }

  get visibleGridItems() {
    return this.querySelectorAll('.f-column:not([style])');
  }

  hideGridItems() {
    FoxTheme.Motion.animate(
      this.gridItems,
      { transform: 'translateY(3.5rem)', opacity: 0.01, visibility: 'hidden' },
      { duration: 0 }
    );
  }

  showGridItems() {
    FoxTheme.Motion.animate(
      this.gridItems,
      { transform: ['translateY(3.5rem)', 'translateY(0)'], opacity: [0.01, 1], visibility: ['hidden', 'visible'] },
      {
        duration: 0.5,
        delay: !FoxTheme.a11y.shouldAnimate() ? 0 : FoxTheme.Motion.stagger(0.1),
        easing: [0, 0, 0.3, 1]
      }
    );
  }

  reShowVisibleGridItems() {
    FoxTheme.Motion.animate(
      this.visibleGridItems,
      { transform: ['translateY(3.5rem)', 'translateY(0)'], opacity: [0.01, 1], visibility: ['hidden', 'visible'] },
      {
        duration: 0.5,
        delay: !FoxTheme.a11y.shouldAnimate() ? 0 : FoxTheme.Motion.stagger(0.1),
        easing: [0, 0, 0.3, 1]
      }
    );
  }
}
customElements.define('grid-list', GridList);

class AnnouncementBar extends HTMLElement {
  constructor() {
    super();
    this.announcementItemsWrapper = this.querySelector('.swiper-wrapper');

    FoxTheme.Motion.inView(this, this.initializeCarousel.bind(this), { margin: '200px 0px 200px 0px' });
  }

  getNextSlideButton() {
    return this.querySelector('.swiper-button-next');
  }

  getPrevSlideButton() {
    return this.querySelector('.swiper-button-prev');
  }

  get getSlideItems() {
    return (this._cachedSlideItems = this._cachedSlideItems || Array.from(this.announcementItemsWrapper.children));
  }

  isAutoplayEnabled() {
    return this.hasAttribute('autoplay');
  }

  getAutoplaySpeed() {
    return this.hasAttribute('autoplay') ? parseInt(this.getAttribute('autoplay-speed')) * 1000 : 5000;
  }

  initializeCarousel() {
    if (this.getSlideItems.length > 1) {
      this.carousel = new FoxTheme.Carousel(
        this,
        {
          navigation: {
            nextEl: this.getNextSlideButton(),
            prevEl: this.getPrevSlideButton()
          },
          loop: true,
          autoplay: this.isAutoplayEnabled() ? { delay: this.getAutoplaySpeed(), pauseOnMouseEnter: true } : false
        },
        [FoxTheme.Swiper.Autoplay]
      );
      this.carousel && this.carousel.init();

      if (Shopify.designMode) {
        this.addEventListener('shopify:block:select', (event) => {
          this.carousel.slider.slideToLoop(this.getSlideItems.indexOf(event.target));
        });
      }
    }
  }
}
customElements.define('announcement-bar', AnnouncementBar);

class SelectElement extends HTMLElement {
  constructor() {
    super();

    FoxTheme.Motion.inView(this, this.init.bind(this), { margin: '200px 0px 200px 0px' });

    this.select = this.querySelector('select');

    this.select && this.select.addEventListener('change', this.handleSelectChange.bind(this));
  }

  init() {
    const style = window.getComputedStyle(this);
    const value = this.select.options[this.select.selectedIndex].text;

    const text = document.createElement('span');
    text.style.fontFamily = style.fontFamily;
    text.style.fontSize = style.fontSize;
    text.style.fontWeight = style.fontWeight;
    text.style.visibility = 'hidden';
    text.style.position = 'absolute';
    text.innerHTML = value;

    document.body.appendChild(text);
    const width = text.clientWidth;

    this.style.setProperty('--width', `${width}px`);
    text.remove();
  }

  handleSelectChange() {
    this.init();
  }
}
customElements.define('select-element', SelectElement);

class ProductRecentlyViewed extends HTMLElement {
  constructor() {
    super();

    if (FoxTheme.config.hasLocalStorage) {
      const productId = parseInt(this.dataset.productId);
      const cookieName = 'hypertheme:recently-viewed';
      const items = JSON.parse(window.localStorage.getItem(cookieName) || '[]');

      if (items.includes(productId)) {
        items.splice(items.indexOf(productId), 1);
      }

      items.unshift(productId);

      window.localStorage.setItem(cookieName, JSON.stringify(items.slice(0, 20)));
    }
  }
}
customElements.define('product-recently-viewed', ProductRecentlyViewed);

/**
 * MotionObserverManager - Shared IntersectionObserver for all motion-elements
 *
 * Benefits:
 * - Reduces memory usage: 1 observer instead of N observers (N = number of motion-elements)
 * - Better performance on Safari with many elements (60+ images)
 * - Prevents memory leaks from multiple observer instances
 *
 * Memory impact: ~98% reduction in observer overhead
 * Example: 60 elements × 50KB = 3MB → 1 observer = 50KB
 */
class MotionObserverManager {
  constructor() {
    this.observer = null;
    this.elements = new WeakMap(); // WeakMap ensures proper garbage collection
    this.initialize();
  }

  initialize() {
    if (!FoxTheme.a11y.shouldAnimate()) return;

    this.observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const callback = this.elements.get(entry.target);
            if (callback) {
              callback();
              this.unobserve(entry.target);
            }
          }
        });
      },
      { rootMargin: '0px 0px -80px 0px' }
    );
  }

  observe(element, callback) {
    if (!this.observer) return;
    this.elements.set(element, callback);
    this.observer.observe(element);
  }

  unobserve(element) {
    if (!this.observer) return;
    this.observer.unobserve(element);
    this.elements.delete(element);
  }

  disconnect() {
    if (this.observer) {
      this.observer.disconnect();
      this.elements = new WeakMap();
    }
  }
}

// Create singleton instance
FoxTheme.MotionObserver = new MotionObserverManager();

/**
 * Letter by letter headings (theme setting `heading_animation`, thayon.com): each letter fades in, unblurs and rises
 * 10 px in DURATION seconds, easing out (easeOutQuint), STAGGER seconds after the one before it, line after line.
 * Only text nodes are split, so <em> (highlight text), <strong> and <a> stay; one span per word keeps a word whole,
 * and screen readers read the original text from a visually hidden copy while the letters are aria-hidden.
 */
FoxTheme.letters = {
  DURATION: 0.6,
  AFTER: 0.28,
  HEADINGS: 'h1, h2, h3, h4, h5, h6',
  STAGGER: 0.025,
  EASING: [0.22, 1, 0.36, 1],

  get enabled() {
    return FoxTheme.settings.headingAnimation === 'letters';
  },

  // Splits the text (again when a script has rewritten it) and returns the letters.
  split(element) {
    if (!element.querySelector('.letters__char')) {
      const segmenter = 'Segmenter' in Intl ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
      const graphemes = (text) =>
        segmenter ? Array.from(segmenter.segment(text), (part) => part.segment) : Array.from(text);

      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) {
        if (walker.currentNode.textContent.trim()) nodes.push(walker.currentNode);
      }

      nodes.forEach((node) => {
        const fragment = document.createDocumentFragment();
        const hidden = document.createElement('span');
        hidden.className = 'visually-hidden';
        hidden.textContent = node.textContent;
        fragment.appendChild(hidden);

        const visual = document.createElement('span');
        visual.setAttribute('aria-hidden', 'true');
        node.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            visual.appendChild(document.createTextNode(part));
            return;
          }
          // A line may break after a hyphen between two letters, as in plain text ("-50%" and "24-7" stay whole).
          part
            .replace(/(\p{L}-)(?=\p{L})/gu, '$1\n')
            .split('\n')
            .forEach((piece) => {
              const word = document.createElement('span');
              word.className = 'letters__word';
              graphemes(piece).forEach((grapheme) => {
                const char = document.createElement('span');
                char.className = 'letters__char';
                char.textContent = grapheme;
                word.appendChild(char);
              });
              visual.appendChild(word);
            });
        });
        fragment.appendChild(visual);
        node.replaceWith(fragment);
      });
    }
    return element.querySelectorAll('.letters__char');
  },

  hide(element) {
    this.split(element).forEach((char) => (char.style.opacity = '0'));
  },

  // Brings the letters to full view from wherever they are, without hiding them first.
  show(element) {
    this.holdHighlights(element, 0.3);
    return FoxTheme.Motion.animate(this.split(element), { opacity: 1, filter: 'blur(0px)', y: 0 }, { duration: 0.3 });
  },

  // When what follows a heading starts (seconds): AFTER seconds after its last letter starts, as the last row runs.
  end(element, delay = 0) {
    return delay + Math.max(0, this.split(element).length - 1) * this.STAGGER + this.AFTER;
  },

  // Plays the letters after `delay` seconds; returns the animation and when the last letter starts (seconds).
  play(element, delay = 0) {
    const chars = this.split(element);
    if (!chars.length) return { animation: null, lastStart: delay };
    chars.forEach((char) => (char.style.opacity = '0'));
    const animation = FoxTheme.Motion.animate(
      chars,
      { opacity: [0, 1], filter: ['blur(10px)', 'blur(0px)'], y: [10, 0] },
      { duration: this.DURATION, easing: this.EASING, delay: FoxTheme.Motion.stagger(this.STAGGER, { start: delay }) }
    );
    const lastStart = delay + (chars.length - 1) * this.STAGGER;
    this.holdHighlights(element, lastStart + this.DURATION);
    return { animation, lastStart };
  },

  // A highlight (`highlight-text`) inside the heading draws once every letter is in, `after` seconds from now.
  holdHighlights(element, after = 0) {
    element.querySelectorAll('em.highlight-text').forEach((highlight) => {
      clearTimeout(highlight.lettersTimer);
      highlight.classList.remove('animate');
      if (!FoxTheme.a11y.shouldAnimate()) return;
      highlight.lettersTimer = setTimeout(() => highlight.classList.add('animate'), after * 1000);
    });
  },
};

/**
 * MotionElement - Optimized custom element for animations
 *
 * Key optimizations:
 * - Shared IntersectionObserver via MotionObserverManager
 * - Event-based parent waiting (no setTimeout polling)
 * - Proper cleanup in disconnectedCallback
 * - Cached media elements (no repeated DOM queries)
 * - AbortController pattern for cancellable animations
 *
 * Fixes Safari crash issues with 60+ product images
 */
class MotionElement extends HTMLElement {
  constructor() {
    super();

    // Instance properties for cleanup tracking
    this._parentCheckTimer = null;
    this._abortController = null;
    this._cachedMediaElements = null;
    this._isObserving = false;
    this._parentEventHandler = null;
  }

  connectedCallback() {
    if (!FoxTheme.a11y.shouldAnimate()) return;

    const parentMotionElement = this.closest('motion-element:not(:scope)');

    if (parentMotionElement) {
      this.waitForParent(parentMotionElement);
    } else {
      this.preInitialize();
      this.setupObserver();
    }
  }

  disconnectedCallback() {
    this.cleanup();
  }

  cleanup() {
    // Clear parent check timer
    if (this._parentCheckTimer) {
      clearTimeout(this._parentCheckTimer);
      this._parentCheckTimer = null;
    }

    // Remove parent event listener
    if (this._parentEventHandler) {
      const parent = this.closest('motion-element:not(:scope)');
      if (parent) {
        parent.removeEventListener('motion-initialized', this._parentEventHandler);
      }
      this._parentEventHandler = null;
    }

    // Unobserve from IntersectionObserver
    if (this._isObserving) {
      FoxTheme.MotionObserver.unobserve(this);
      this._isObserving = false;
    }

    // Abort any pending animations
    if (this._abortController) {
      this._abortController.abort();
      this._abortController = null;
    }

    // Clear cached elements
    this._cachedMediaElements = null;

    // Remove initialized attribute
    this.removeAttribute('data-initialized');
  }

  waitForParent(parentMotionElement) {
    // Use event-based approach instead of polling for better performance
    if (parentMotionElement.hasAttribute('data-initialized')) {
      this.preInitialize();
      this.setupObserver();
    } else {
      // Listen for parent initialization event
      this._parentEventHandler = () => {
        this.preInitialize();
        this.setupObserver();
      };
      parentMotionElement.addEventListener('motion-initialized', this._parentEventHandler, { once: true });

      // Fallback timeout in case event doesn't fire (max 5 seconds to prevent infinite waiting)
      this._parentCheckTimer = setTimeout(() => {
        if (!this.hasAttribute('data-initialized')) {
          this.preInitialize();
          this.setupObserver();
        }
      }, 5000);
    }
  }

  setupObserver() {
    this._isObserving = true;
    FoxTheme.MotionObserver.observe(this, async () => {
      try {
        if (!this.isInstant && this.mediaElements.length > 0) {
          await FoxTheme.utils.imageReady(this.mediaElements);
        }
        await this.initialize();
      } catch (error) {
        // Silently handle errors from disconnected elements
        if (this.isConnected) {
          console.warn('Motion animation error:', error);
        }
      }
    });
  }

  get isHold() {
    return this.hasAttribute('hold');
  }

  get isInstant() {
    return this.hasAttribute('data-instantly');
  }

  get mediaElements() {
    // Cache media elements to avoid repeated DOM queries (performance optimization)
    if (!this._cachedMediaElements) {
      this._cachedMediaElements = Array.from(this.querySelectorAll('img, iframe, svg'));
    }
    return this._cachedMediaElements;
  }

  get animationType() {
    return this.dataset.motion || 'fade-up';
  }

  get animationDelay() {
    const delay = parseInt(this.dataset.motionDelay || 0) / 1000;
    const heading = this.headingBefore;
    if (!heading) return delay;
    // Waits for the heading's letters, keeping the 50 ms steps between the elements after it.
    const step = Math.max(0, delay - heading.animationDelay - 0.05);
    return FoxTheme.letters.end(heading.lettersTarget, heading.animationDelay) + step;
  }

  // The letter-by-letter heading this element waits for (`data-motion-after-heading`): the last
  // `.rich-text__heading > motion-element` before it in its slide (`.swiper-slide`) or section. Null with fade up,
  // or without one.
  get headingBefore() {
    if (!('motionAfterHeading' in this.dataset) || !FoxTheme.letters.enabled) return null;
    const scope = this.closest('.swiper-slide, .shopify-section');
    if (!scope) return null;
    const before = Array.from(scope.querySelectorAll('.rich-text__heading > motion-element')).filter(
      (heading) => heading.compareDocumentPosition(this) & Node.DOCUMENT_POSITION_FOLLOWING
    );
    const heading = before[before.length - 1];
    return heading?.lettersTarget ? heading : null;
  }

  // The heading text this element brings in letter by letter instead of fading it up (theme setting
  // `heading_animation`): a heading wraps it (`h2 > motion-element`, `.rich-text__heading > motion-element`), or it
  // wraps a heading block's text (`motion-element > .tb-heading__text`, or a lone `h1`–`h6`). Null otherwise.
  get lettersTarget() {
    if (this.animationType !== 'fade-up' || !FoxTheme.letters.enabled) return null;
    if (this.parentElement?.matches(`.rich-text__heading, ${FoxTheme.letters.HEADINGS}`)) return this;
    const child = this.firstElementChild;
    if (this.childElementCount === 1 && child.matches(`.tb-heading__text, ${FoxTheme.letters.HEADINGS}`)) return child;
    return null;
  }

  preInitialize() {
    if (this.isHold) return;

    // Create abort controller for animations
    this._abortController = new AbortController();

    const letters = this.lettersTarget;
    if (letters) {
      FoxTheme.letters.hide(letters);
      return;
    }

    switch (this.animationType) {
      case 'fade-in':
        this.style.visibility = 'hidden';
        FoxTheme.Motion.animate(this, { opacity: 0.01 }, { duration: 0 });
        break;

      case 'fade-up':
        this.style.visibility = 'hidden';
        FoxTheme.Motion.animate(this, { transform: 'translateY(2.5rem)', opacity: 0.01 }, { duration: 0 });
        break;

      case 'zoom-in':
        FoxTheme.Motion.animate(this, { transform: 'scale(0.8)' }, { duration: 0 });
        break;

      case 'zoom-in-lg':
        FoxTheme.Motion.animate(this, { transform: 'scale(0)' }, { duration: 0 });
        break;

      case 'zoom-out':
        FoxTheme.Motion.animate(this, { transform: 'scale(1.08)' }, { duration: 0 });
        break;

      case 'zoom-out-sm':
        FoxTheme.Motion.animate(this, { transform: 'scale(1.03)' }, { duration: 0 });
        break;
    }
  }

  async initialize() {
    if (this.isHold) return;

    // Check if element is still connected before animating
    if (!this.isConnected) return;

    this.setAttribute('data-initialized', 'true');

    // Dispatch custom event for child elements to listen
    this.dispatchEvent(new CustomEvent('motion-initialized', { bubbles: false }));

    const letters = this.lettersTarget;
    if (letters) {
      try {
        await FoxTheme.letters.play(letters, this.animationDelay).animation?.finished;
      } catch (error) {
        if (error.name !== 'AbortError' && this.isConnected) console.warn('Motion animation error:', error);
      }
      return;
    }

    try {
      switch (this.animationType) {
        case 'fade-in':
          this.style.visibility = 'visible';
          await FoxTheme.Motion.animate(
            this,
            { opacity: 1 },
            { duration: 1.5, delay: this.animationDelay, easing: [0, 0, 0.3, 1] }
          ).finished;
          break;

        case 'fade-up':
          this.style.visibility = 'visible';
          await FoxTheme.Motion.animate(
            this,
            { transform: 'translateY(0)', opacity: 1 },
            { duration: 0.5, delay: this.animationDelay, easing: [0, 0, 0.3, 1] }
          ).finished;
          break;

        case 'zoom-in':
          await FoxTheme.Motion.animate(
            this,
            { transform: 'scale(1)' },
            { duration: 1.3, delay: this.animationDelay, easing: [0, 0, 0.3, 1] }
          ).finished;
          break;

        case 'zoom-in-lg':
          await FoxTheme.Motion.animate(
            this,
            { transform: 'scale(1)' },
            { duration: 0.5, delay: this.animationDelay, easing: [0, 0, 0.3, 1] }
          ).finished;
          break;

        case 'zoom-out':
          await FoxTheme.Motion.animate(
            this,
            { transform: 'scale(1)' },
            { duration: 1.5, delay: this.animationDelay, easing: [0, 0, 0.3, 1] }
          ).finished;
          break;

        case 'zoom-out-sm':
          await FoxTheme.Motion.animate(
            this,
            { transform: 'scale(1)' },
            { duration: 1, delay: this.animationDelay, easing: [0, 0, 0.3, 1] }
          ).finished;
          break;
      }
    } catch (error) {
      // Animation was cancelled or element was removed
      if (error.name !== 'AbortError' && this.isConnected) {
        console.warn('Motion animation error:', error);
      }
    }
  }

  async resetAnimation(duration) {
    if (!this.isConnected) return;

    const letters = this.lettersTarget;
    if (letters) {
      try {
        await FoxTheme.Motion.animate(FoxTheme.letters.split(letters), { opacity: 0 }, { duration: duration || 0.3 })
          .finished;
      } catch (error) {
        if (error.name !== 'AbortError' && this.isConnected) console.warn('Motion reset error:', error);
      }
      return;
    }

    try {
      switch (this.animationType) {
        case 'fade-in':
          await FoxTheme.Motion.animate(
            this,
            { opacity: 0 },
            {
              duration: duration ? duration : 1.5,
              delay: this.animationDelay,
              easing: duration ? 'none' : [0, 0, 0.3, 1]
            }
          ).finished;
          break;

        case 'fade-up':
          await FoxTheme.Motion.animate(
            this,
            { transform: 'translateY(2.5rem)', opacity: 0 },
            {
              duration: duration ? duration : 0.5,
              delay: this.animationDelay,
              easing: duration ? 'none' : [0, 0, 0.3, 1]
            }
          ).finished;
          break;

        case 'zoom-in':
        case 'zoom-in-lg':
        case 'zoom-out':
        case 'zoom-out-sm':
          await FoxTheme.Motion.animate(
            this,
            { transform: 'scale(0)' },
            {
              duration: duration ? duration : 1.3,
              delay: this.animationDelay,
              easing: duration ? 'none' : [0, 0, 0.3, 1]
            }
          ).finished;
          break;
      }
    } catch (error) {
      if (error.name !== 'AbortError' && this.isConnected) {
        console.warn('Motion reset error:', error);
      }
    }
  }

  refreshAnimation() {
    this.removeAttribute('hold');
    this.preInitialize();
    setTimeout(() => {
      if (this.isConnected) {
        this.initialize();
      }
    }, 50); // Delay a bit to make animation re init properly.
  }
}
customElements.define('motion-element', MotionElement);

class TabsComponent extends HTMLElement {
  constructor() {
    super();
    this.selectors = {
      tabHeader: '[role="tablist"]',
      tabPanels: ['[role="tabpanel"]'],
      tabNavs: ['[role="tab"]'],
      tabNav: '.tabs__nav-js'
    };
    this.domNodes = FoxTheme.utils.queryDomNodes(this.selectors, this);

    this.selectedIndex = 0;
    this.selectedTab = this.domNodes.tabPanels[this.selectedIndex];
    this.scrollToActiveTab = this.dataset.scrollToActiveTab === 'true';
    this.scrollOffset = 20;
    this.headerEl = document.querySelector('.header-section header[is="sticky-header"]');

    this.init();
    this.setActiveTab(0);

    this.tabChange = new CustomEvent('tabChange', {
      bubbles: true,
      detail: { selectedTab: this.selectedTab }
    });
  }

  connectedCallback() {
    this.setActiveTab(0);
  }

  init = () => {
    this.buttons.forEach((tab) => {
      tab.addEventListener('click', this.onTabClick.bind(this));
    });
    this.domNodes.tabHeader && this.domNodes.tabHeader.addEventListener('keydown', this.handleKeyDown.bind(this));
    this.setAccessible();
  };

  static get observedAttributes() {
    return ['data-selected'];
  }

  get buttons() {
    return (this._buttons = this._buttons || Array.from(this.domNodes.tabNavs));
  }

  getHeaderHeight() {
    let headerHeight = 0;

    if (this.headerEl) {
      const height = Math.round(this.headerEl.offsetHeight);
      if (this.headerEl.isAlwaysSticky) {
        headerHeight = height;
      } else {
        const isSticky = document.body.classList.contains(this.headerEl.classes.pinned);

        if (window.scrollY > this.offsetTop - this.scrollOffset) {
          headerHeight = height;
        }

        if (isSticky && window.scrollY >= this.offsetTop - this.scrollOffset - height) {
          headerHeight = height;
        }
      }
    }

    return headerHeight;
  }

  scrollToTop() {
    let offsetTop = this.offsetTop - this.scrollOffset - this.getHeaderHeight();
    window.scrollTo({ top: offsetTop, behavior: 'smooth' });
  }

  onTabClick(evt) {
    evt.preventDefault();
    const currentTab = evt.currentTarget;
    const index = currentTab ? Number(currentTab.dataset.index) : 0;
    this.setActiveTab(index);

    if (this.scrollToActiveTab) {
      this.scrollToTop();
    }
  }

  setActiveTab = (tabIndex) => {
    const { tabNavs, tabPanels } = this.domNodes;
    if (tabIndex !== -1) {
      const newHeader = tabNavs && tabNavs[tabIndex];
      const newTab = tabPanels && tabPanels[tabIndex];
      this.setAttribute('data-selected', tabIndex);

      tabNavs.forEach((nav) => nav.setAttribute('aria-selected', false));

      newHeader && newHeader.setAttribute('aria-selected', true);

      this.selectedIndex = tabIndex;
      this.selectedTab = newTab;

      this.dispatchEvent(
        new CustomEvent('tabChange', {
          bubbles: true,
          detail: { selectedIndex: tabIndex, selectedTab: newTab }
        })
      );
    }
  };

  setAccessible() {
    const { tabNavs, tabPanels } = this.domNodes;
    tabNavs.forEach((tab, index) => {
      if (tab.id) tabPanels[index].setAttribute('aria-labelledby', tab.id);
      tab.setAttribute('aria-selected', index === 0);
      tab.setAttribute('data-index', index);
      if (index !== 0) {
        // tab.setAttribute('tabindex', -1);
      }
    });
    tabPanels.forEach((panel, index) => {
      if (panel.id) tabNavs[index].setAttribute('aria-controls', panel.id);
      panel.setAttribute('tabindex', 0);
    });
  }

  handleKeyDown(e) {
    const { tabNavs } = this.domNodes;
    if (e.keyCode === 39 || e.keyCode === 37) {
      tabNavs[this.selectedIndex].setAttribute('tabindex', -1);
      if (e.keyCode === 39) {
        this.selectedIndex++;
        // If we're at the end, go to the start.
        if (this.selectedIndex >= tabNavs.length) {
          this.selectedIndex = 0;
        }
        // Move left.
      } else if (e.keyCode === 37) {
        this.selectedIndex--;
        // If we're at the start, move to the end.
        if (this.selectedIndex < 0) {
          this.selectedIndex = tabNavs.length - 1;
        }
      }

      tabNavs[this.selectedIndex].setAttribute('tabindex', 0);
      tabNavs[this.selectedIndex].focus();
    }
  }

  getSelected() {
    return {
      index: this.selectedIndex,
      element: this.selectedTab
    };
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (name === 'data-selected' && oldValue !== null && oldValue !== newValue) {
      const fromButton = this.buttons[parseInt(oldValue)];
      const toButton = this.buttons[parseInt(newValue)];
      this.transition(
        document.getElementById(fromButton.getAttribute('aria-controls')),
        document.getElementById(toButton.getAttribute('aria-controls'))
      );

      this.scrollToActiveButton(toButton);
    }
  }

  scrollToActiveButton(toButton) {
    if (!this.domNodes.tabNav) return;
    const containerGap = 15;
    const scrollRect = toButton.getBoundingClientRect();
    const boxRect = this.domNodes.tabNav.getBoundingClientRect();
    const scrollLeft = this.domNodes.tabNav.scrollLeft;
    const scrollOffset = scrollRect.x + scrollLeft - boxRect.x - containerGap;

    this.domNodes.tabNav.scrollTo({
      left: scrollOffset,
      behavior: 'smooth'
    });
  }

  async transition(fromPanel, toPanel) {
    // Visitors who ask for reduced motion get the new panel at once (STD-A11Y-12)
    const duration = FoxTheme.config.motionReduced ? 0 : 0.3;

    await FoxTheme.Motion.animate(
      fromPanel,
      { transform: ['translateY(0)', 'translateY(2rem)'], opacity: [1, 0] },
      { duration }
    ).finished;

    fromPanel.hidden = true;
    toPanel.hidden = false;

    FoxTheme.Motion.animate(
      toPanel,
      { transform: ['translateY(2rem)', 'translateY(0)'], opacity: [0, 1] },
      { duration }
    ).finished;

    toPanel.querySelector('grid-list') && toPanel.querySelector('grid-list').showGridItems();
  }
}
customElements.define('tabs-component', TabsComponent);
/*
Uncomment when use
class TabSelector extends HTMLElement {
  constructor() {
    super();

    this.tabs = this.closest('tabs-component');

    this.querySelector('select').addEventListener('change', (e) => {
      this.tabs.setActiveTab(e.target.value);
    });

    this.tabs.addEventListener('tabChange', this.onTabChange.bind(this));
  }

  onTabChange(event) {
    this.querySelector('select').value = event.detail.selectedIndex;
  }
}
customElements.define('tab-selector', TabSelector);
*/
class Parallax extends HTMLElement {
  get parallax() {
    return this.dataset.parallax ? parseFloat(this.dataset.parallax) : false;
  }

  get parallaxDirection() {
    return this.dataset.parallaxDirection || 'vertical';
  }

  get parallaxMediaElements() {
    return Array.from(this.querySelectorAll('img, video, iframe, svg, video-element'));
  }

  connectedCallback() {
    if (this.shouldInitializeParallax()) {
      this.setupParallax();
    }
  }

  shouldInitializeParallax() {
    return FoxTheme.a11y.shouldAnimate() && this.parallax;
  }

  setupParallax() {
    const parallaxScale = 1 + this.parallax;
    const parallaxTranslate = (this.parallax * 100) / (1 + this.parallax);

    let parallaxTransformProperties = {};

    if (this.parallaxDirection === 'vertical') {
      parallaxTransformProperties = {
        transform: [
          `scale(${parallaxScale}) translateY(0)`,
          `scale(${parallaxScale}) translateY(${parallaxTranslate}%)`
        ],
        transformOrigin: ['bottom', 'bottom']
      };
    } else if (this.parallaxDirection === 'horizontal') {
      parallaxTransformProperties = {
        transform: [
          `scale(${parallaxScale}) translateX(0)`,
          `scale(${parallaxScale}) translateX(${parallaxTranslate}%)`
        ],
        transformOrigin: ['right', 'right']
      };
    } else {
      parallaxTransformProperties = {
        transform: [`scale(1)`, `scale(${parallaxScale})`],
        transformOrigin: ['center', 'center']
      };
    }

    FoxTheme.Motion.scroll(
      FoxTheme.Motion.animate(this.parallaxMediaElements, parallaxTransformProperties, { easing: 'linear' }),
      {
        target: this,
        offset: ['start end', 'end start']
      }
    );
  }
}
customElements.define('parallax-element', Parallax);

class ProductForm extends HTMLFormElement {
  constructor() {
    super();

    this.productIdInput = this.querySelector('[name=id]');
    this.productIdInput.disabled = false;
    this.addEventListener('submit', this.handleFormSubmit);
    // Capture phase: runs before the click listener of the Shopify dynamic checkout button.
    this.addEventListener('click', this.validateBeforeDynamicCheckout, { capture: true });
  }

  // The dynamic checkout button skips the form's constraint validation (e.g. required line item
  // properties). Wallet buttons (Shop Pay, PayPal...) live in cross-origin iframes, so only the
  // regular "Buy it now" button can be blocked here.
  validateBeforeDynamicCheckout = (event) => {
    if (!(event.target instanceof Element) || !event.target.closest('.shopify-payment-button')) return;
    if (this.checkValidity()) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    this.reportValidity();
  };

  get cartDrawerElement() {
    return document.querySelector('cart-drawer');
  }

  get submitButtonElement() {
    return (this._submitButtonElement = this._submitButtonElement || this.querySelector('[type="submit"]'));
  }

  get isHideErrors() {
    return this.dataset.hideErrors === 'true';
  }

  // The add-on service card (B18) that owns this form, when its switch is on: a card owns the forms of its own
  // section that sell its product (see AddonService.owns), never a quick view or a card form of another section.
  get addonServiceElement() {
    return FoxTheme.AddonService?.activeFor(this) || null;
  }

  handleFormSubmit = (event) => {
    const addonService = this.addonServiceElement;
    // A native form post cannot add two items: with the add-on on, the page cart goes through JS too.
    if (FoxTheme.settings.cartType === 'page' && !addonService) return;

    event.preventDefault();
    if (this.submitButtonElement.getAttribute('aria-disabled') === 'true') return;
    this.lastSubmittedElement = event.submitter || event.currentTarget;
    this.redirectToCart = FoxTheme.settings.cartType === 'page';
    this.addonService = addonService;

    this.displayFormErrors();

    let sectionsToBundle = [];
    document.documentElement.dispatchEvent(
      new CustomEvent('cart:grouped-sections', { bubbles: true, detail: { sections: sectionsToBundle } })
    );

    const config = FoxTheme.utils.fetchConfig('javascript');
    config.headers['X-Requested-With'] = 'XMLHttpRequest';
    delete config.headers['Content-Type'];

    const formData = new FormData(this);
    this.variantId = formData.get('id');
    const quantity = parseInt(formData.get('quantity'), 10) || 1;
    const lines = [{ merchandiseId: this.variantId, quantity }];

    this.formData = addonService ? this.withAddonService(formData, addonService, quantity) : formData;
    // Trovaincasso: `services` when several go with the product
    (addonService?.services || (addonService ? [addonService] : [])).forEach((service) =>
      lines.push({ merchandiseId: service.variantId, quantity: service.quantityFor(quantity) })
    );
    this.formData.append('sections', sectionsToBundle);
    this.formData.append('sections_url', window.location.pathname);

    config.body = this.formData;

    this.submitButtonElement.setAttribute('aria-disabled', 'true');
    this.submitButtonElement.classList.add('btn--loading');

    this.linesUpdate = FoxTheme.storefrontEvents?.start(this, 'CartLinesUpdateEvent', {
      action: 'add',
      context: this.closest('quick-view-modal') ? 'dialog' : 'product',
      lines
    });

    this.handleFormSubmission(config);
  };

  // One /cart/add request with `items[]` (B18 D-2): the product's own fields (id, quantity, properties, selling
  // plan, gift card recipient) move under items[0] as they are, files included; the service is items[1], a child
  // line of the product (`parent_id`, D-5), its quantity by the block's `service_quantity` (D-3), with the hidden
  // properties `_for` (the product and its variant), `_qty_mode` (how the cart keeps its quantity) and `_icon` (the
  // block's icon, which the cart shows beside the service).
  withAddonService(formData, addonService, quantity) {
    const itemsData = new FormData();
    for (const [name, value] of formData.entries()) {
      if (name === 'form_type' || name === 'utf8' || name === 'product-id' || name === 'section-id') continue;
      const field = name.replace(/^([^\[]+)/, '[$1]');
      itemsData.append(`items[0]${field}`, value);
    }
    if (!formData.has('quantity')) itemsData.append('items[0][quantity]', quantity);
    (addonService.services || [addonService]).forEach((service, index) => {
      const item = `items[${index + 1}]`;
      itemsData.append(`${item}[id]`, service.variantId);
      itemsData.append(`${item}[quantity]`, service.quantityFor(quantity));
      itemsData.append(`${item}[parent_id]`, formData.get('id'));
      itemsData.append(`${item}[properties][_for]`, service.forLabel);
      itemsData.append(`${item}[properties][_qty_mode]`, service.qtyMode);
      itemsData.append(`${item}[properties][_icon]`, service.icon);
    });
    return itemsData;
  }

  displayFormErrors = (errorMessage = false) => {
    if (this.isHideErrors) return;

    this.formErrorMessage = this.formErrorMessage || this.querySelector('.product-form__error-message');
    if (!this.formErrorMessage) {
      if (errorMessage !== false) {
        alert(errorMessage);
      }
    } else {
      this.formErrorMessage.toggleAttribute('hidden', !errorMessage);
      if (errorMessage !== false) {
        this.formErrorMessage.innerText = errorMessage;
      }
    }
  };

  resetFormState() {
    this.hasError = false;
    this.submitButtonElement.removeAttribute('aria-disabled');
    this.displayFormErrors();
  }

  handleFormSubmission = (config) => {
    const linesUpdate = this.linesUpdate;
    const linesContext = this.closest('quick-view-modal') ? 'dialog' : 'product';

    fetch(`${FoxTheme.routes.cart_add_url}`, config)
      .then((response) => response.json())
      .then(async (parsedState) => {
        if (parsedState.status) {
          this.handleCartError(parsedState);
          let cartJsonSub = await (
            await fetch(`${FoxTheme.routes.cart_update_url}`, {
              ...FoxTheme.utils.fetchConfig(),
              body: JSON.stringify({ sections: this.formData.get('sections') })
            })
          ).json();
          // Over the stock, Shopify may still add up to it and merge into the line (HYPER-248): the service follows.
          try {
            cartJsonSub =
              (await FoxTheme.AddonService.syncCart(cartJsonSub, this.formData.get('sections'), this, linesContext)) ||
              cartJsonSub;
          } catch (error) {
            if (error.cart?.items) cartJsonSub = { ...error.cart, sections: error.cart.sections || cartJsonSub.sections };
          }

          // The cart declined the add (sold out, over the limit…): resolve with the cart as it stands.
          FoxTheme.storefrontEvents?.resolveCart(
            linesUpdate,
            cartJsonSub,
            FoxTheme.storefrontEvents.getAjaxError(parsedState)
          );

          this.updateCartState(cartJsonSub);
          // The page cart has no drawer: the error stays on the product page.
          if (this.redirectToCart) return;
          // A quick view shows the error in its own form: keep it open rather than switch to the drawer.
          if (!this.closest('quick-view-modal')) this.showCartDrawer();
          return;
        }

        let cartJson = await (
          await fetch(`${FoxTheme.routes.cart_url}`, { ...FoxTheme.utils.fetchConfig('json', 'GET') })
        ).json();
        cartJson['sections'] = parsedState['sections'];
        // Shopify merges a product added again into its line and never changes a child line with it (HYPER-248):
        // bring the add-on service lines back to their quantity, keys read from the cart just fetched.
        // When that request fails the cart shows what it holds, and the form says so.
        try {
          cartJson =
            (await FoxTheme.AddonService.syncCart(cartJson, this.formData.get('sections'), this, linesContext)) ||
            cartJson;
        } catch (error) {
          if (error.cart?.items) cartJson = { ...error.cart, sections: error.cart.sections || cartJson.sections };
          this.displayFormErrors(error.message);
        }

        FoxTheme.storefrontEvents?.resolveCart(linesUpdate, cartJson);

        this.updateCartState(cartJson);
        this.dispatchProductAddedEvent(parsedState);

        // The page cart has no drawer: go to it now that the add is reported.
        if (this.redirectToCart) {
          window.location = FoxTheme.routes.cart_url;
          return;
        }

        this.showCartDrawer();
      })
      .catch((error) => {
        FoxTheme.storefrontEvents?.failCart(this, linesUpdate, error);
        console.log(error);
      })
      .finally(() => {
        this.submitButtonElement.classList.remove('btn--loading');
        // if (!this.hasError) {
        // }
        this.submitButtonElement.removeAttribute('aria-disabled'); // Move out of hasError check to make it working with sticky ATC minimalist.
      });
  };

  handleCartError = (parsedState) => {
    FoxTheme.pubsub.publish(FoxTheme.pubsub.PUB_SUB_EVENTS.cartError, {
      source: 'product-form',
      productVariantId: this.variantId,
      errors: parsedState.errors || parsedState.description,
      message: parsedState.message
    });
    this.displayFormErrors(parsedState.description || this.addonService?.errorMessage);
    document.dispatchEvent(
      new CustomEvent('product-ajax:error', {
        detail: {
          errorMessage: parsedState.description
        }
      })
    );
    this.hasError = true;
  };

  updateCartState = (cartJson) => {
    FoxTheme.pubsub.publish(FoxTheme.pubsub.PUB_SUB_EVENTS.cartUpdate, { cart: cartJson });
  };

  dispatchProductAddedEvent = (parsedState) => {
    document.dispatchEvent(
      new CustomEvent('product-ajax:added', {
        detail: {
          product: parsedState
        }
      })
    );
  };

  showCartDrawer = () => {
    const quickViewModal = this.closest('quick-view-modal');
    if (quickViewModal) {
      if (this.cartDrawerElement && !this.cartDrawerElement.open) {
        document.body.addEventListener(
          quickViewModal.events.handleAfterHide,
          () => {
            setTimeout(() => {
              this.cartDrawerElement.show(this.lastSubmittedElement);
            });
          },
          { once: true }
        );
      }

      quickViewModal.hide(true);
    } else {
      this.cartDrawerElement && this.cartDrawerElement.show(this.lastSubmittedElement);
    }
  };
}
customElements.define('product-form', ProductForm, { extends: 'form' });

// B18: the add-on service card of the product page. Its switch tells every product form of the same product
// (the main one and the standard sticky bar's) to add the service with the product. While it is on, the
// dynamic checkout buttons of those forms are inert: they would buy the product alone (D-4).
class AddonService extends HTMLElement {
  // The switched-on card that owns this product form, or null. A card owns the forms of its own section (the main
  // form and the standard sticky bar) that sell its product: not a quick view, and not a product card elsewhere on
  // the page that happens to list the same product.
  static activeFor(form) {
    const element = form.closest('.shopify-section')?.querySelector('addon-service');
    if (element?.owns(form) && element.isOn) return element;
    // Trovaincasso: the checked services and warranty of the product page (assets/ti-product.js)
    return FoxTheme.TiAddons?.activeFor(form) || null;
  }

  owns(form) {
    if (!this.input || form.closest('quick-view-modal')) return false;
    if (form.closest('.shopify-section') !== this.section) return false;
    return form.querySelector('[name="product-id"]')?.value === this.productId;
  }

  connectedCallback() {
    this.input = this.querySelector('input[role="switch"]');
    this.note = this.querySelector('.product__addon-note');
    if (!this.input) return;

    // Kept for owns(): disconnectedCallback runs once the element has left the section.
    this.section = this.closest('.shopify-section');

    this.variantTitle = this.input.dataset.addonVariantTitle || '';
    this.abortController = new AbortController();
    const { signal } = this.abortController;

    this.input.addEventListener('change', () => this.update(), { signal });
    document.addEventListener(
      'variant:changed',
      (event) => {
        // Every product-info of the page fires this (quick view, featured product…): only our own section counts.
        if (event.detail?.sectionId !== this.dataset.sectionId) return;
        const variant = event.detail.variant;
        if (variant && this.variantTitle) this.variantTitle = variant.title;
      },
      { signal }
    );
    this.update();
  }

  disconnectedCallback() {
    this.abortController?.abort();
    this.input && this.updatePaymentButtons(false);
  }

  get productId() {
    return this.input.dataset.addonProductId;
  }

  get variantId() {
    return this.input.dataset.addonVariantId;
  }

  get errorMessage() {
    return this.input.dataset.addonError;
  }

  // The block's `icon` setting (`none` for no icon), carried on the service line as `_icon` for the cart.
  get icon() {
    return this.input.dataset.addonIcon || 'none';
  }

  // `per_item` (default) or `once`: the block's `service_quantity`, carried on the service line as `_qty_mode`.
  get qtyMode() {
    return this.input.dataset.addonQtyMode === 'once' ? 'once' : 'per_item';
  }

  quantityFor(quantity) {
    return this.qtyMode === 'once' ? 1 : quantity;
  }

  // The add-on service lines of a cart whose quantity is off, as `{ <line key>: <quantity> }`, or null. A service
  // line is a child line with the hidden property `_for`; other child lines (apps) are left alone. Shopify keeps a
  // child line's quantity when its product changes, so the theme does: `per_item` follows the product, `once` stays
  // 1. A product added again with another `_qty_mode` gets a second service line: the first one stays.
  static syncUpdates(cart) {
    const items = cart?.items || [];
    const updates = {};
    const served = new Set();
    items.forEach((item) => {
      const parentKey = item.parent_relationship?.parent_key;
      if (!parentKey || !item.properties?._for) return;
      const parent = items.find((line) => line.key === parentKey);
      if (!parent) return;
      // Trovaincasso: a product can have several services, so only the same service twice is a duplicate
      const serviceKey = `${parentKey}|${item.variant_id}`;
      if (served.has(serviceKey)) {
        updates[item.key] = 0;
        return;
      }
      served.add(serviceKey);
      const quantity = item.properties._qty_mode === 'once' ? 1 : AddonService.productQuantity(items, parent);
      if (item.quantity !== quantity) updates[item.key] = quantity;
    });
    return Object.keys(updates).length ? updates : null;
  }

  // A discount (Buy X get Y) splits a product into several lines, the service under one of them: the service
  // counts the lines of the same variant and properties that have no service of their own.
  static productQuantity(items, parent) {
    const properties = JSON.stringify(parent.properties || {});
    const hasService = (line) =>
      items.some((child) => child.parent_relationship?.parent_key === line.key && child.properties?._for);
    return items
      .filter(
        (line) =>
          line === parent ||
          (!line.parent_relationship &&
            line.variant_id === parent.variant_id &&
            JSON.stringify(line.properties || {}) === properties &&
            !hasService(line))
      )
      .reduce((total, line) => total + line.quantity, 0);
  }

  // The second request after a cart change, with keys from the cart the first one returned (a discount that
  // recomputes changes them). It reports its own CartLinesUpdateEvent on `target`, resolves with the synced cart
  // (and the sections asked for), with null when nothing was off, and throws when it fails.
  // One `/cart/change.js` per service line: `/cart/update.js` sets a quantity above the stock without a word, while
  // `change.js` caps it at the stock and says so (422). Capped, the cart is read again with its sections and the
  // message thrown, so the line shows what the cart holds.
  static async syncCart(cart, sections, target, context) {
    const updates = AddonService.syncUpdates(cart);
    if (!updates) return null;

    const lines = Object.entries(updates).map(([id, quantity]) => ({ id, quantity }));
    const linesUpdate = FoxTheme.storefrontEvents?.start(target, 'CartLinesUpdateEvent', {
      action: 'update',
      context,
      lines
    });
    const post = (url, body) =>
      fetch(url, { ...FoxTheme.utils.fetchConfig(), body: JSON.stringify(body) }).then((response) => response.json());
    let state;
    let errorMessage;
    try {
      for (const line of lines) {
        const result = await post(FoxTheme.routes.cart_change_url, { ...line, sections });
        const lineError = FoxTheme.storefrontEvents?.getAjaxError(result);
        if (lineError) errorMessage = lineError;
        else state = result;
      }
      if (errorMessage) state = await post(FoxTheme.routes.cart_update_url, { updates: {}, sections });
    } catch (error) {
      FoxTheme.storefrontEvents?.failCart(target, linesUpdate, error);
      throw new Error(FoxTheme.cartStrings.error);
    }

    FoxTheme.storefrontEvents?.resolveCart(linesUpdate, errorMessage ? null : state, errorMessage);
    if (errorMessage) {
      const error = new Error(errorMessage);
      error.cart = state;
      throw error;
    }
    return state;
  }

  get forLabel() {
    const title = this.input.dataset.addonFor;
    return this.variantTitle ? `${title} - ${this.variantTitle}` : title;
  }

  get isOn() {
    return this.input.checked && !this.input.disabled;
  }

  // Called by product-info when the selected variant can or cannot be bought: the switch follows the Add to
  // cart button and keeps its state.
  setDisabled(disabled) {
    this.input.disabled = disabled;
    this.update();
  }

  update() {
    const on = this.isOn;
    if (this.note) this.note.hidden = !on;
    this.updatePaymentButtons(on);
  }

  updatePaymentButtons(on) {
    document.querySelectorAll(`form[is="product-form"]`).forEach((form) => {
      if (!this.owns(form)) return;
      const addButton = form.querySelector('[name="add"]');
      const soldOut = addButton ? addButton.hasAttribute('disabled') : false;
      form.querySelectorAll('.shopify-payment-button').forEach((button) => {
        button.toggleAttribute('inert', on || soldOut);
      });
    });
  }
}
FoxTheme.AddonService = AddonService;
if (!customElements.get('addon-service')) customElements.define('addon-service', AddonService);

class NewsletterForm extends HTMLFormElement {
  constructor() {
    super();

    this.selectors = {
      subscribedMessage: '[id*=Newsletter-error-subscribed]',
      modal: '[id*=NewsletterAlertModal-]'
    };

    this.init();
  }

  /**
   * Show message when user re-subscribe with exists email.
   */
  init() {
    const liveUrl = window.location.href;
    const result = liveUrl.includes('form_type=customer');
    const inputVal = this.querySelector('[id*="NewsletterForm"]').value.length;
    const modalEl = this.querySelector(this.selectors.modal);

    if (result && inputVal != 0) {
      const messageElement = this.querySelector(this.selectors.subscribedMessage);
      messageElement && messageElement.classList.remove('hidden');
      if (!window.isNewsletterModalShow) {
        modalEl && modalEl.show();
        window.isNewsletterModalShow = true;
      }
    }

    const alertEl = this.querySelector('.form-message--main');
    if (alertEl) {
      if (!window.isNewsletterModalShow) {
        modalEl && modalEl.show();
        window.isNewsletterModalShow = true;
      }
    }
  }
}
customElements.define('newsletter-form', NewsletterForm, { extends: 'form' });

class ColorSwatch extends HTMLUListElement {
  constructor() {
    super();

    this.selectors = {
      card: '.product-card',
      mainImg: '.product-card__image--main img',
      swatches: '.swatch-item',
      variantImg: '.color-swatch--variant-image'
    };

    this.hoverTracker = null;
  }

  connectedCallback() {
    this.optionNodes = this.querySelectorAll(this.selectors.swatches);
    this.init();
  }

  init() {
    this.abortController = new AbortController();

    this.pcard = this.closest(this.selectors.card);
    this.mainImage = this.pcard.querySelector(this.selectors.mainImg);

    this.optionNodes.forEach((button) => {
      button.addEventListener('mouseenter', this.onMouseEnter.bind(this), {
        signal: this.abortController.signal
      });
    });
  }

  onMouseEnter(e) {
    const { target } = e;
    const variantImage = target.querySelector(this.selectors.variantImg);

    clearTimeout(this.hoverTracker);
    this.hoverTracker = setTimeout(() => {
      this.selected && this.selected.removeAttribute('aria-selected');
      target.setAttribute('aria-selected', true);
      this.selected = target;

      if (this.mainImage && variantImage) {
        this.mainImage.src = variantImage.src;
        this.mainImage.srcset = variantImage.srcset;
      }
    }, 50);
  }

  disconnectedCallback() {
    this.abortController.abort();
  }
}
customElements.define('color-swatch', ColorSwatch, { extends: 'ul' });

class ScrollingPromotion extends HTMLElement {
  connectedCallback() {
    this.promotion = this.querySelector('.promotion');
    if (!this.promotion) return;

    // `data-repeats` (the product card's flash sale) keeps a fixed number of copies: the strip sits in a small card,
    // not across the screen, so the viewport says nothing about how many it needs.
    this.repeatTimes = typeof this.dataset.repeats !== 'undefined' ? Number(this.dataset.repeats) : null;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.abortController = new AbortController();
    const { signal } = this.abortController;

    // The visitor's motion preference and the window width can change while the page is open.
    this.reducedMotion.addEventListener('change', this.sync.bind(this), { signal });
    // A fixed number of copies does not follow the width (a collection page has a strip in every card).
    if (this.repeatTimes === null) {
      window.addEventListener('resize', FoxTheme.utils.debounce(this.sync.bind(this), 200), { signal });
    }
    this.addEventListener('mouseleave', this.resetScroll.bind(this), { signal });

    // The strip stops while something in it has focus (CSS :focus-within). Tab lands on the first set of items,
    // which may have run out of the frame by then: bring the focused item into view.
    this.addEventListener('focusin', (event) => this.revealFocused(event.target), { signal });

    this.stopInView = FoxTheme.Motion.inView(this, this.init.bind(this), { margin: '200px 0px 200px 0px' });
  }

  disconnectedCallback() {
    this.abortController?.abort();
    this.stopInView?.();
    this.resizeObserver?.disconnect();
    this.viewObserver?.disconnect();
    this.isReady = false;
  }

  get isStatic() {
    return this.reducedMotion.matches;
  }

  get clones() {
    return Array.from(this.querySelectorAll(':scope > .promotion[data-clone]'));
  }

  init() {
    if (this.isReady) return;
    this.isReady = true;

    this.sync();

    // Lazy images change the strip's width once they load.
    if (this.repeatTimes === null) {
      this.resizeObserver = new ResizeObserver(FoxTheme.utils.debounce(this.sync.bind(this), 100));
      this.resizeObserver.observe(this.promotion);
    }

    // Pause when out of view.
    this.viewObserver = new IntersectionObserver(
      (entries) => entries.forEach((entry) => (entry.isIntersecting ? this.scrollingPlay() : this.scrollingPause())),
      { rootMargin: '0px 0px 50px 0px' }
    );
    this.viewObserver.observe(this);
  }

  // How many strips the row holds: a moving one covers two screens, so it has a second one to loop into; a static
  // one only has to fill the screen once.
  get copiesNeeded() {
    const isStatic = this.isStatic;
    if (this.repeatTimes !== null) return isStatic ? 1 : this.repeatTimes + 1;

    const screens = isStatic ? 1 : 2;
    const stripWidth = this.promotion.offsetWidth;
    if (!stripWidth) return screens;
    return Math.max(screens, Math.ceil((window.innerWidth * screens) / stripWidth));
  }

  sync() {
    if (!this.isReady) return;

    const isStatic = this.isStatic;
    const copies = this.copiesNeeded;

    const clones = this.clones;
    for (let index = clones.length; index < copies - 1; index++) {
      this.appendChild(this.createClone());
    }
    clones.slice(Math.max(copies - 1, 0)).forEach((clone) => clone.remove());

    this.classList.toggle('scrolling-promotion--static', isStatic);
    this.querySelectorAll(':scope > .promotion').forEach((promotion) => {
      promotion.classList.toggle('promotion--animated', !isStatic);
    });

    // Only a static row is scrolled by the keyboard: a moving one has no resting position. Its links take Tab and
    // scroll it themselves; a row with none takes Tab itself, or what is past the edge is out of reach.
    const needsTabStop =
      isStatic &&
      this.repeatTimes === null &&
      // The strip itself, not its copies: they are aria-hidden filler, nothing to reach.
      this.promotion.offsetWidth > this.clientWidth &&
      !FoxTheme.a11y.getFocusableElements(this.promotion).length;
    if (needsTabStop) {
      this.tabIndex = 0;
    } else {
      this.removeAttribute('tabindex');
      this.resetScroll();
    }
  }

  // Copies are only there to fill the row: not read twice and not in the Tab order, but still clickable.
  createClone() {
    const clone = this.promotion.cloneNode(true);
    clone.setAttribute('data-clone', '');
    clone.setAttribute('aria-hidden', 'true');
    FoxTheme.a11y.getFocusableElements(clone).forEach((element) => element.setAttribute('tabindex', '-1'));
    return clone;
  }

  // Scrolled by hand while paused: back to the start, or the loop shows a gap at its end.
  resetScroll() {
    if (!this.isStatic) this.scrollLeft = 0;
  }

  // The static row: Chrome scrolls a focused element only when none of it shows, so an item cut by the edge stays
  // cut. Scroll the row just enough to show all of it (the page itself does not move).
  scrollToFocused(target) {
    const frame = this.getBoundingClientRect();
    const item = target.getBoundingClientRect();
    if (item.left < frame.left) this.scrollLeft -= frame.left - item.left;
    else if (item.right > frame.right) this.scrollLeft += Math.min(item.right - frame.right, item.left - frame.left);
  }

  // Moves every copy's animation in step, so the focused item sits inside the frame; the strip carries on from
  // there once the focus leaves.
  revealFocused(target) {
    if (!(target instanceof HTMLElement) || !target.matches(':focus-visible')) return;
    if (this.isStatic) {
      this.scrollToFocused(target);
      return;
    }

    // A focus inside an overflow: hidden box scrolls it; the animation places the item from here.
    this.scrollLeft = 0;

    const animations = Array.from(this.querySelectorAll('.promotion--animated')).flatMap((element) =>
      element.getAnimations()
    );
    if (!animations.length) return;

    const frame = this.getBoundingClientRect();
    const item = target.getBoundingClientRect();
    let shift = 0;
    if (item.left < frame.left) shift = frame.left - item.left;
    else if (item.right > frame.right) shift = Math.max(frame.right - item.right, frame.left - item.left);
    if (!shift) return;

    // The speed and direction of the strip (px per ms): one copy's width over the duration, signed by a probe step.
    const duration = Number(animations[0].effect.getComputedTiming().duration);
    if (!duration) return;
    const before = target.getBoundingClientRect().left;
    animations.forEach((animation) => (animation.currentTime = Number(animation.currentTime) + 100));
    const speed = (target.getBoundingClientRect().left - before) / 100;
    if (!speed) return;

    const step = shift / speed - 100;
    animations.forEach((animation) => {
      const time = Number(animation.currentTime) + step;
      // Kept positive: an infinite animation repeats every `duration`.
      animation.currentTime = (((time % duration) + duration) % duration) + duration;
    });
  }

  scrollingPlay() {
    this.classList.remove('scrolling-promotion--paused');
  }

  scrollingPause() {
    this.classList.add('scrolling-promotion--paused');
  }
}
customElements.define('scrolling-promotion', ScrollingPromotion);

class ReadMore extends HTMLElement {
  constructor() {
    super();

    this.selectors = {
      content: '.read-more__content',
      button: '.read-more__toggle',
      buttonText: '.btn__text'
    };

    this.classes = {
      isDisabled: 'is-disabled',
      isCollapsed: 'is-collapsed'
    };

    this.abortController = new AbortController();

    this.toggleClass = this.dataset.toggleClass;
    this.showText = this.dataset.showText;
    this.hideText = this.dataset.hideText;
    this.lineClamp = parseInt(this.dataset.lineClamp);
    this.buttonEl = this.querySelector(this.selectors.button);
    this.contentEl = this.querySelector(this.selectors.content);

    this.buttonEl.addEventListener('click', this.onClick.bind(this), {
      signal: this.abortController.signal
    });

    this.init();
  }

  init() {
    const lineHeight = parseFloat(window.getComputedStyle(this.contentEl).lineHeight);
    const contentHeight = this.contentEl.scrollHeight;
    const maxHeight = lineHeight * this.lineClamp;

    if (contentHeight <= maxHeight) {
      this.buttonEl.style.display = 'none';
      return;
    }

    this.classList.remove(this.classes.isDisabled);
    this.contentEl.classList.remove(this.toggleClass);
    this.showLess();
  }

  showMore() {
    this.contentEl.classList.remove(this.toggleClass);
    this.classList.remove(this.classes.isCollapsed);
    this.buttonEl.querySelector(this.selectors.buttonText).textContent = this.hideText;
    this.resetHeight();
  }

  showLess() {
    this.contentEl.classList.add(this.toggleClass);
    this.classList.add(this.classes.isCollapsed);
    this.buttonEl.querySelector(this.selectors.buttonText).textContent = this.showText;
    this.setHeight();
  }

  setHeight() {
    const lineHeight = parseFloat(window.getComputedStyle(this.contentEl).lineHeight);
    const lines = parseInt(window.getComputedStyle(this.contentEl).getPropertyValue('--line-clamp'));
    const maxHeight = lineHeight * lines;
    this.contentEl.style.setProperty('max-height', maxHeight + 'px');
  }

  resetHeight() {
    this.contentEl.style.removeProperty('max-height');
  }

  onClick(evt) {
    if (this.contentEl.classList.contains(this.toggleClass)) {
      this.showMore();
    } else {
      this.showLess();
    }
  }

  disconnectedCallback() {
    this.abortController.abort();
  }
}
customElements.define('read-more', ReadMore);

class CopyToClipboard extends HTMLDivElement {
  constructor() {
    super();

    this.classes = {
      copied: 'tooltip--is-visible'
    };
    this.clickTracker = null;
  }

  get button() {
    return this.querySelector('button');
  }

  connectedCallback() {
    this.abortController = new AbortController();
    this.button.addEventListener('click', this.onClick.bind(this), { signal: this.abortController.signal });

    // The tooltip only shows "Copied": a screen reader hears it from a status region.
    if (!this.status) {
      this.status = document.createElement('span');
      this.status.className = 'visually-hidden';
      this.status.setAttribute('role', 'status');
      this.append(this.status);
    }
  }

  onClick(event) {
    event.preventDefault();
    const valueToCopy = this.dataset.copyValue;

    navigator.clipboard
      ?.writeText(valueToCopy)
      .then(() => {
        this.classList.add(this.classes.copied);
        this.status.textContent = this.querySelector('.tooltip')?.textContent.trim() || '';
        clearTimeout(this.clickTracker);
        this.clickTracker = setTimeout(() => {
          this.classList.remove(this.classes.copied);
          this.status.textContent = '';
        }, 3000);
      })
      .catch(() => {});
  }

  disconnectedCallback() {
    this.abortController.abort();
    clearTimeout(this.clickTracker);
    this.classList.remove(this.classes.copied);
    if (this.status) this.status.textContent = '';
  }
}
customElements.define('copy-to-clipboard', CopyToClipboard, { extends: 'div' });

class ScrollProgressBar extends HTMLElement {
  constructor() {
    super();
  }

  // From the observer (see setSize); subclasses may measure it differently
  get totalWidth() {
    return this.contentWidth;
  }

  get targetId() {
    return this.getAttribute('target');
  }

  get target() {
    return document.getElementById(this.targetId);
  }

  get targetScrollLeft() {
    return this.target.scrollLeft;
  }

  set targetScrollLeft(value) {
    this.target.scrollLeft = value;
  }

  connectedCallback() {
    // Create media query list
    this.mediaQuery = window.matchMedia(FoxTheme.config.mediaQueryMobile);

    // Sizes come from the observer entries, measured after layout: reading them on connect
    // (getComputedStyle, clientWidth, offsetWidth) forced a reflow.
    this.resizeObserver = new ResizeObserver((entries) => {
      entries.forEach((entry) => this.setSize(entry));

      if (this.mediaQuery.matches) {
        this.init();
      }
    });

    // Store media query handler
    this.mediaQueryHandler = (event) => {
      if (event.matches) {
        this.observe();
      } else {
        this.disable();
      }
    };

    // Add media query change listener
    this.mediaQuery.addEventListener('change', this.mediaQueryHandler);

    // Initial check
    if (!this.mediaQuery.matches) {
      this.disable();
      return;
    }

    this.observe();
  }

  // The observer's first callback runs init()
  observe() {
    if (!this.target) {
      console.error('Target element not found');
      return;
    }

    this.contentContainer = this.target.children[0];
    this.progressBar = this.querySelector('.progress-bar');

    this.resizeObserver.observe(this.target);
    this.resizeObserver.observe(this.contentContainer);
  }

  setSize({ target, contentRect, borderBoxSize }) {
    if (target === this.target) {
      // The content box: the target's client width without its padding
      this.viewportWidth = contentRect.width;
    } else if (target === this.contentContainer) {
      this.contentWidth = borderBoxSize[0].inlineSize;
    }
  }

  init() {
    // Check if content overflows
    if (this.totalWidth <= this.viewportWidth) {
      this.hide();
      return;
    }

    // Calculate initial progress
    this.calculateInitialProgress();

    // Add scroll listener, once
    if (!this.scrollHandler) {
      this.scrollHandler = () => {
        requestAnimationFrame(() => this.updateProgress());
      };
      this.target.addEventListener('scroll', this.scrollHandler);
    }

    // Show progress bar and do initial update
    this.style.display = 'block';
    this.updateProgress();
  }

  hide() {
    this.style.display = 'none';

    if (this.progressBar) {
      this.progressBar.style.width = '0%';
    }
  }

  disable() {
    // Remove scroll listener if exists
    if (this.scrollHandler && this.target) {
      this.target.removeEventListener('scroll', this.scrollHandler);
      this.scrollHandler = null;
    }

    this.hide();

    // Stop observing (observing again reports the sizes anew)
    this.resizeObserver.disconnect();
  }

  disconnectedCallback() {
    // Clean up media query listener with stored handler
    this.mediaQuery.removeEventListener('change', this.mediaQueryHandler);
    // Disconnect resize observer
    this.resizeObserver.disconnect();
    this.disable();
  }

  calculateInitialProgress() {
    this.initialProgress = (this.viewportWidth / this.totalWidth) * 100;
  }

  updateProgress() {
    const factor = FoxTheme.config.isRTL ? -1 : 1;
    const scrolled = factor * this.targetScrollLeft;
    const maxScroll = this.totalWidth - this.viewportWidth;

    const scrollProgress = (scrolled / maxScroll) * (100 - this.initialProgress);
    const totalProgress = this.initialProgress + scrollProgress;

    const clampedProgress = Math.min(100, Math.max(this.initialProgress, totalProgress));

    this.progressBar.style.width = `${clampedProgress}%`;
  }
}

customElements.define('scroll-progress-bar', ScrollProgressBar);

class ScrollPagination extends ScrollProgressBar {
  constructor() {
    super();
  }

  get columns() {
    return this.target.querySelectorAll('.swipe-mobile__inner > .f-column:not(.hidden)');
  }

  disable() {
    super.disable();

    if (this.clickHandlers) {
      this.querySelector('.scroll-pagination__prev').removeEventListener('click', this.clickHandlers.prev);
      this.querySelector('.scroll-pagination__next').removeEventListener('click', this.clickHandlers.next);
      this.clickHandlers = null;
    }
  }

  // The first column's width comes from the observer too: reading offsetWidth in init() forced a reflow
  observe() {
    super.observe();

    this.firstColumn = this.columns[0];
    if (this.firstColumn) this.resizeObserver.observe(this.firstColumn);
  }

  setSize(entry) {
    super.setSize(entry);

    if (entry.target === this.firstColumn) this.columnWidth = entry.borderBoxSize[0].inlineSize;
  }

  init() {
    super.init();

    // init() runs on every resize: add the listeners once
    if (!this.clickHandlers) {
      this.clickHandlers = {
        prev: this.handleDecreaseScroll.bind(this),
        next: this.handleIncreaseScroll.bind(this)
      };
      this.querySelector('.scroll-pagination__prev').addEventListener('click', this.clickHandlers.prev);
      this.querySelector('.scroll-pagination__next').addEventListener('click', this.clickHandlers.next);
    }
  }

  handleDecreaseScroll(e) {
    if (this.targetScrollLeft <= this.columnWidth) {
      e.preventDefault();
      return;
    }

    this.targetScrollLeft -= this.columnWidth;

    window.scrollBy({
      left: this.targetScrollLeft,
      behavior: 'smooth'
    });
  }

  handleIncreaseScroll(e) {
    if (this.targetScrollLeft >= this.totalWidth) {
      e.preventDefault();
      return;
    }

    this.targetScrollLeft += this.columnWidth;

    window.scrollBy({
      left: this.targetScrollLeft,
      behavior: 'smooth'
    });
  }

  updateProgress() {
    const current = Math.round(this.targetScrollLeft / this.columnWidth) + 1;
    this.querySelector('.scroll-pagination__current').innerText = current;
  }
}

customElements.define('scroll-pagination', ScrollPagination);

class MasonryLayout extends HTMLElement {
  constructor() {
    super();
  }

  get gridContainer() {
    return this.querySelector('.f-grid') !== null ? this.querySelector('.f-grid') : this;
  }

  get gridItems() {
    return this.querySelectorAll('.f-column');
  }

  get rowGap() {
    const rowGap = window.getComputedStyle(this.gridContainer).getPropertyValue('--f-row-gap');

    return parseFloat(rowGap.replace('rem', '')) * 10;
  }

  get columnNumber() {
    return window.getComputedStyle(this.gridContainer).getPropertyValue('--f-grid-columns') || 1;
  }

  connectedCallback() {
    this.init();
    // const events = ['matchLaptop','unmatchLaptop','matchTablet','unmatchTablet','matchMobile','unmatchMobile'];
    // events.forEach(event => document.addEventListener(event, this.init.bind(this)));
    window.addEventListener('resize', FoxTheme.utils.debounce(this.init.bind(this), 100), false);
  }

  init() {
    // `data-mobile` keeps the masonry running below 768 px (B26); without it the grid stays plain there
    if (FoxTheme.config.mqlMobile && !this.hasAttribute('data-mobile')) {
      this.disable();
    } else {
      this.calculatePositioning();
    }
  }

  disable() {
    Array.from(this.gridItems).forEach((item) => {
      item.style.removeProperty('--offset-top');
      item.style.removeProperty('grid-column');
      item.style.removeProperty('grid-row');
    });
    this.gridContainer.style.removeProperty('height');
  }

  // `data-shortest-column` (B26): the first row fills the columns in order, every next item goes under the column
  // that ends highest (columns ending within 4px count as level: the first of them wins), so the columns are not
  // forced to hold the same number of items. Without it item n sits under item n - columns.
  placeInShortestColumns() {
    const columns = parseInt(this.columnNumber, 10);
    const items = Array.from(this.gridItems);
    if (!items.length) return;
    const rowGap = this.rowGap;
    const inner = (item) => item.children[0];

    // The stylesheet starts the first `columns` items at their column's offset (the stagger): read it, then give
    // every item an inline offset of its own, since after placing the first items are no longer the top row
    const starts = Array.from({ length: columns }, (_, i) =>
      items[i] ? parseFloat(window.getComputedStyle(items[i]).getPropertyValue('--offset-top')) || 0 : 0
    );
    const heights = items.map((item) => inner(item).getBoundingClientRect().height);
    items.forEach((item) => item.style.setProperty('--offset-top', '0px'));

    const bottoms = starts.slice();
    const counts = new Array(columns).fill(0);
    const slots = items.map((item, index) => {
      let column = index;
      if (index >= columns) {
        const lowest = Math.min(...bottoms);
        column = bottoms.findIndex((bottom) => bottom <= lowest + 4);
      }
      const row = counts[column]++;
      bottoms[column] += heights[index] + rowGap;
      item.style.gridColumn = column + 1;
      item.style.gridRow = row + 1;
      return { item, column, row };
    });

    slots.filter((slot) => slot.row === 0).forEach(({ item, column }) => {
      item.style.setProperty('--offset-top', `${starts[column]}px`);
    });

    // Row by row, each item is pulled up to the one above it in its column; a read after each write measures the
    // rows already moved
    const placed = slots.reduce((grid, slot) => {
      (grid[slot.column] = grid[slot.column] || [])[slot.row] = slot.item;
      return grid;
    }, []);
    const rows = Math.max(...counts);
    for (let row = 1; row < rows; row++) {
      slots
        .filter((slot) => slot.row === row)
        .forEach(({ item, column }) => {
          const above = inner(placed[column][row - 1]).getBoundingClientRect().bottom;
          const top = inner(item).getBoundingClientRect().top;
          item.style.setProperty('--offset-top', `${above - top + rowGap}px`);
        });
    }

    // The grid ends at its lowest tile: a column that ends in an earlier row can reach lower than the last row, and
    // rows pulled up past their own height still keep their row gap, so neither the rows nor a minimum fit both
    const gridTop = this.gridContainer.getBoundingClientRect().top;
    const lowestBottom = Math.max(...items.map((item) => inner(item).getBoundingClientRect().bottom));
    this.gridContainer.style.height = `${lowestBottom - gridTop}px`;
  }

  calculatePositioning() {
    this.disable();
    if (this.columnNumber <= 1) return;
    if (this.hasAttribute('data-shortest-column')) {
      this.placeInShortestColumns();
      return;
    }
    Array.from(this.gridItems)
      .slice(this.columnNumber)
      .forEach((col, i) => {
        const prevItem = this.gridItems[i].children[0];
        const currentItem = col.children[0];

        const prevItemPos = prevItem.getBoundingClientRect().bottom;
        const currentItemPos = currentItem.getBoundingClientRect().top;

        const offsetTop = prevItemPos - currentItemPos + this.rowGap;

        col.style.setProperty('--offset-top', `${offsetTop}px`);
      });
  }
}
customElements.define('masonry-layout', MasonryLayout);

if (!customElements.get('show-more')) {
  class ShowMore extends ReadMore {
    constructor() {
      super();
    }

    get buttonWrapper() {
      return this.querySelector('.read-more__btn');
    }

    get originalHeight() {
      return this.contentEl.children[0].offsetHeight;
    }

    get swipeMobile() {
      return this.dataset.swipeMobile === 'true';
    }

    get disableOnMobile() {
      return this.dataset.disableOnMobile === 'true';
    }

    connectedCallback() {
      const events = ['matchMobile', 'unmatchMobile', 'matchTablet', 'unmatchTablet', 'matchLaptop', 'unmatchLaptop'];

      events.forEach((event) => document.addEventListener(event, this.init.bind(this)));
    }

    init() {
      this.maxHeight = parseInt(this.dataset.maxHeight);

      if (FoxTheme.config.mqlMobile && this.dataset.maxHeightMobile) {
        this.maxHeight = parseInt(this.dataset.maxHeightMobile);
      }

      this.buttonWrapper.classList.toggle('!hidden', this.originalHeight <= this.maxHeight);

      if (this.disable()) {
        this.showMore();
        return;
      }

      super.init();
    }

    setHeight() {
      this.contentEl.style.setProperty('--max-height', this.maxHeight + 'px');
    }

    resetHeight() {
      this.contentEl.style.removeProperty('--max-height');
    }

    disable() {
      return (
        (FoxTheme.config.mqlMobile && this.disableOnMobile) ||
        this.maxHeight <= 0 ||
        this.originalHeight <= this.maxHeight
      );
    }
  }
  customElements.define('show-more', ShowMore);
}

class HighlightText extends HTMLElement {
  constructor() {
    super();
    FoxTheme.Motion.inView(this, this.init.bind(this));
  }
  init() {
    if (!FoxTheme.a11y.shouldAnimate()) return;
    // In a letter-by-letter heading the letters' animation draws the highlight when they are all in.
    if (this.querySelector('.letters__char')) return;
    this.classList.add('animate');
  }
}
customElements.define('highlight-text', HighlightText, { extends: 'em' });

customElements.define(
  'swipe-wrapper',
  class SwipeWrapper extends HTMLDivElement {
    constructor() {
      super();

      this.swipeEl = null;
      this.resizeObserver = null;
      this.scrollHandler = this.updateScrollClasses.bind(this);
      this.classes = {
        active: 'swipe--active',
        begin: 'swipe--begin',
        end: 'swipe--end'
      };
    }

    connectedCallback() {
      this.swipeEl = this.querySelector('.swipe__element');
      if (!this.swipeEl) return;

      this.init();

      this.swipeEl.addEventListener('scroll', this.scrollHandler);

      // The observer's first callback sets the initial classes. Measuring there, after layout, instead
      // of here on connect avoids a forced reflow; a hidden element reports a zero width.
      this.resizeObserver = new ResizeObserver(([entry]) => {
        if (entry.contentRect.width > 0) {
          this.updateScrollClasses();
        }
      });
      this.resizeObserver.observe(this.swipeEl);
    }

    disconnectCallback() {
      if (this.swipeEl) {
        this.swipeEl.removeEventListener('scroll', this.scrollHandler);
      }
      if (this.resizeObserver) {
        this.resizeObserver.disconnect();
      }
    }

    init() {
      if (this.swipeEl.classList.contains('swipe-all')) {
        this.setActive(true);
        return;
      }

      const swipeMobile = this.swipeEl.classList.contains('swipe-mobile');
      if (swipeMobile) {
        const mql = window.matchMedia(FoxTheme.config.mediaQueryMobile);
        const update = () => {
          this.setActive(mql.matches);
        };
        update();
        mql.addEventListener('change', update);
      }

      const swipeTablet = this.swipeEl.classList.contains('swipe-tablet');
      if (swipeTablet) {
        const mql = window.matchMedia(FoxTheme.config.mediaQueryTablet);
        const update = () => {
          this.setActive(mql.matches);
        };
        update();
        mql.addEventListener('change', update);
      }
    }

    setActive(isActive = true) {
      this.classList.toggle(this.classes.active, isActive);
    }

    updateScrollClasses() {
      const scrollLeft = this.swipeEl.scrollLeft;
      const clientWidth = this.swipeEl.clientWidth;
      const scrollWidth = this.swipeEl.scrollWidth;

      const atStart = scrollLeft <= 0;
      const atEnd = Math.ceil(scrollLeft + clientWidth) >= scrollWidth;

      this.classList.toggle(this.classes.begin, atStart);
      this.classList.toggle(this.classes.end, atEnd);
    }
  },
  { extends: 'div' }
);

// Keyboard access for scroll regions (axe: scrollable-region-focusable).
// `.swipe-mobile` / `.swipe-tablet` / `.swipe-all` only scroll inside their breakpoint, and some hold no
// focusable content (icon columns, testimonials); a `.v-scrollable` modal body can hold only rich text
// (size chart, page popup). While a region actually scrolls and has nothing focusable inside, expose it as
// a named, focusable region so keyboard users can Tab to it and scroll with the arrow keys. The attributes
// are removed again when it stops scrolling, so desktop gets no dead tab stop.
(() => {
  const selector = '.swipe-mobile, .swipe-tablet, .swipe-all, .v-scrollable';
  const tracked = new WeakSet();
  // region -> the attributes this script added, so only those are removed again.
  const added = new WeakMap();

  const getLabel = (region) => {
    // A modal body is named after the modal's opener ("Size chart"); an open modal sits under <body>.
    const modal = region.closest('.modal');
    const opener = modal?.id && document.querySelector(`[aria-controls="${modal.id}"][aria-haspopup]`);
    const openerLabel = opener && (opener.getAttribute('aria-label') || opener.textContent.trim().replace(/\s+/g, ' '));
    if (openerLabel) return openerLabel;
    const section = region.closest('.shopify-section');
    if (!section) return FoxTheme.accessibilityStrings.carousel;
    // Innermost `.section__heading` (some sections also put the class on the wrapper of subheading + heading).
    const heading =
      Array.from(section.querySelectorAll('.section__heading')).find((el) => !el.querySelector('.section__heading')) ||
      section.querySelector('h2');
    return heading?.textContent.trim().replace(/\s+/g, ' ') || FoxTheme.accessibilityStrings.carousel;
  };

  const scrolls = (overflow) => ['auto', 'scroll'].includes(overflow);

  // Rendered and not hidden by a stylesheet `visibility: hidden` (closed disclosure list, lookbook hotspot card).
  // An inline `visibility: hidden` is a motion effect waiting to reveal (motion-element, grid-list): still visible.
  const isVisible = (el) => {
    if (!el.getClientRects().length) return false;
    if (getComputedStyle(el).visibility === 'visible') return true;
    let hider = el;
    while (hider.parentElement && getComputedStyle(hider.parentElement).visibility !== 'visible') {
      hider = hider.parentElement;
    }
    return hider.style.visibility === 'hidden';
  };

  // What a Tab can actually reach.
  const isTabbable = (el) => el.tabIndex >= 0 && !el.closest('[inert]') && isVisible(el);

  const needsFocus = (region) => {
    const { overflowX, overflowY } = getComputedStyle(region);
    const scrollable =
      (scrolls(overflowX) && region.scrollWidth > region.clientWidth) ||
      (scrolls(overflowY) && region.scrollHeight > region.clientHeight);
    return scrollable && isVisible(region) && !FoxTheme.a11y.getFocusableElements(region).some(isTabbable);
  };

  const update = (region, needsFocus) => {
    if (needsFocus && !added.has(region)) {
      // Never override a tab stop the markup already provides.
      if (region.hasAttribute('tabindex')) return;
      const attributes = { tabindex: '0' };
      if (!region.hasAttribute('role')) attributes.role = 'region';
      const label = getLabel(region);
      if (label && !region.hasAttribute('aria-label') && !region.hasAttribute('aria-labelledby')) {
        attributes['aria-label'] = label;
      }
      Object.entries(attributes).forEach(([name, value]) => region.setAttribute(name, value));
      added.set(region, Object.keys(attributes));
    } else if (!needsFocus && added.has(region)) {
      added.get(region).forEach((name) => region.removeAttribute(name));
      added.delete(region);
    }
  };

  // Fires when a breakpoint toggles the swipe styles or a modal opens (region box changes) and when
  // lazily rendered items land in the inner track (inner box changes).
  // Every region is measured before any attribute is written: a write between two reads forces a reflow.
  const resizeObserver = new ResizeObserver((entries) => {
    const regions = new Set(
      entries
        .map(({ target }) => (target.matches(selector) ? target : target.parentElement))
        .filter((region) => region?.isConnected)
    );
    const states = Array.from(regions, (region) => [region, needsFocus(region)]);
    states.forEach(([region, focus]) => update(region, focus));
  });

  const track = (root) => {
    const regions = root.matches(selector) ? [root] : [];
    regions.push(...root.querySelectorAll(selector));
    regions.forEach((region) => {
      if (tracked.has(region)) return;
      tracked.add(region);
      resizeObserver.observe(region);
      if (region.firstElementChild) resizeObserver.observe(region.firstElementChild);
    });
  };

  // Revealing a `motion-element` resizes nothing, but can uncover a stylesheet `visibility: hidden` underneath it.
  // Re-observing makes the ResizeObserver deliver a fresh entry, so the region is measured again in its callback.
  const remeasure = (motion) => {
    [motion.closest(selector), ...motion.querySelectorAll(selector)].forEach((region) => {
      if (!region || !tracked.has(region)) return;
      resizeObserver.unobserve(region);
      resizeObserver.observe(region);
    });
  };

  FoxTheme.DOMready(() => {
    track(document.body);
    // Sections and recommendations rendered after load (section rendering API, theme editor),
    // and motion elements revealed (`data-initialized`).
    new MutationObserver((mutations) => {
      mutations.forEach(({ type, target, addedNodes }) => {
        if (type === 'attributes') {
          if (target.hasAttribute('data-initialized')) remeasure(target);
          return;
        }
        addedNodes.forEach((node) => node.nodeType === Node.ELEMENT_NODE && track(node));
      });
    }).observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-initialized']
    });
  });
})();

// Rolling text on hover and keyboard focus (F2, HYPER-180): Theme settings › Animations › "Button hover" and
// "Link hover", each set to "Rolling text" on its own (`data-button-hover="roll"`, `data-link-hover="roll"` on
// <body>). The first time a button or navigation link is hovered or focused, its label gets two copies stacked in
// one frame; the CSS (`.fx-roll`, `src/scss/global/_helper.scss`) slides the label up as one block while it
// shrinks a little and its copy comes up from below, as on the reference (vivianrosenthal.com). A label another
// script rewrites loses its copies and gets them again on the next hover.
(function () {
  if (!document.body) return;
  const rollButtons = document.body.dataset.buttonHover === 'roll';
  const rollLinks = document.body.dataset.linkHover === 'roll';
  if (!rollButtons && !rollLinks) return;

  // "Link hover" rolls the elements the Liquid marks with `data-text-roll="link"` (the navigation links: menus,
  // dropdowns, footer menus, topbar, breadcrumbs, header buttons, hero slideshow tabs). Product titles do not roll.
  const LINK_TARGETS = '[data-text-roll="link"]';
  // The product page service row (`button.product-service-row`, no `.btn`) rolls its "Details" label with the buttons.
  // A `.btn__text` that wraps its label in an element (the product card's add button: an icon, then the text in a
  // span) has no text of its own: its children roll instead, and the icon, holding no text, is left.
  // Shopify's own "Buy it now" (`shopify-buy-it-now-button`, light DOM) puts its text straight in the button; when
  // it renders again it sets `textContent`, which drops the copies, and the next hover adds them again.
  const BUTTON_TARGETS = [
    '.btn__text',
    '.btn__text > :not(.fx-roll, .visually-hidden, svg)',
    '.product-service-row__label',
    '.shopify-payment-button__button--unbranded'
  ].join(', ');
  const TARGETS = [rollButtons && BUTTON_TARGETS, rollLinks && LINK_TARGETS]
    .filter(Boolean)
    .join(', ');
  // Buttons already underlined at rest (`btn--underline`, `btn--link`) keep their own underline animation instead.
  // An icon-style button with a label opts in with `data-text-roll="button"` (Buttons with icon: `btn--icon` is its default);
  // an icon-only round button (`btn--icon-circle`) always rolls its icon.
  const SKIP = '.btn--icon:not([data-text-roll="button"], .btn--icon-circle), .btn--inherit, .btn--underline, .btn--link, .reversed-link--icon-only, .rte';
  const TRIGGERS = 'a, button, summary, label, [role="button"]';
  const hoverQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const isTarget = (element) => {
    if (element.closest('.fx-roll--group')) return false;
    if (element.closest('.btn__text') && !element.closest('.btn')) return false;
    return !element.closest(SKIP);
  };

  const textNodesOf = (element) =>
    Array.from(element.childNodes).filter((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim() !== '');

  const spansLines = (nodes) => {
    const range = document.createRange();
    range.setStartBefore(nodes[0]);
    range.setEndAfter(nodes[nodes.length - 1]);
    const tops = new Set(Array.from(range.getClientRects(), (rect) => Math.round(rect.top)));
    return tops.size > 1;
  };

  // The label's text nodes become one `.fx-roll`: the text for screen readers, then the frame with the two copies.
  // The copies are plain text, so the label keeps its kerning, its text-transform, its line breaks and its "…".
  const split = (target) => {
    if (target.querySelector(':scope > .fx-roll')) return;
    const nodes = textNodesOf(target);
    if (nodes.length === 0) return;

    const text = nodes
      .map((node) => node.textContent)
      .join(' ')
      // Collapse whitespace as the browser does, but keep a no-break space (`01.&nbsp; Label`): it is not collapsed.
      .replace(/[^\S\u00a0]+/g, ' ')
      .trim();

    const roll = document.createElement('span');
    // A label on more than one line keeps its own line height (the CSS gives one line a 1.25em frame).
    roll.className = spansLines(nodes) ? 'fx-roll fx-roll--lines' : 'fx-roll';

    const label = document.createElement('span');
    label.className = 'visually-hidden';
    label.textContent = text;

    const visual = document.createElement('span');
    visual.className = 'fx-roll__inner';
    visual.setAttribute('aria-hidden', 'true');
    for (let copy = 0; copy < 2; copy++) {
      const part = document.createElement('span');
      part.className = 'fx-roll__copy';
      // A leading space (collapsed at the start of the line, so nothing moves) starts a new word: without it Chrome
      // reads the second copy as the end of the first one's last word, and `text-transform: capitalize` (the button
      // default) left a label typed "shop Collection" as «shop» while it rolled in.
      part.textContent = ` ${text}`;
      visual.appendChild(part);
    }

    roll.append(label, visual);
    nodes[0].replaceWith(roll);
    nodes.slice(1).forEach((node) => node.remove());

    // A label given its copies again (Shopify's "Buy it now" sets its text anew when it renders) goes through the
    // first-hover reflow in `prepare` again, or its copies would start in the hover state without a transition.
    const trigger = target.closest('.btn') || target.closest(`${ICON_LINKS}, ${TRIGGERS}`) || target;
    trigger.classList.remove('fx-roll-trigger');
    return trigger;
  };

  // A button's icons (`svg.icon`, not the loading spinner) roll with its label: each one gets the same frame with two
  // copies of itself. The copy is decorative (the icons are `aria-hidden` or labelled by the button).
  const ICONS = 'svg.icon:not(.spinner)';
  // A link whose label rolls ("Link hover") and that opts in with `data-text-roll-icon` (the header's custom link and
  // account button) rolls its icon with the label, as one block (`splitGroup`); the whole link is the hover area.
  const ICON_LINKS = '[data-text-roll-icon]';
  const splitIcons = (button) => {
    let added = false;
    button.querySelectorAll(ICONS).forEach((icon) => {
      if (icon.closest('.fx-roll, .loading__spinner')) return;
      const roll = document.createElement('span');
      roll.className = 'fx-roll fx-roll--icon';
      const visual = document.createElement('span');
      visual.className = 'fx-roll__inner';
      visual.setAttribute('aria-hidden', 'true');
      icon.replaceWith(roll);
      [icon, icon.cloneNode(true)].forEach((copy) => {
        const part = document.createElement('span');
        part.className = 'fx-roll__copy';
        part.appendChild(copy);
        visual.appendChild(part);
      });
      roll.appendChild(visual);
      added = true;
    });
    if (!added) return;
    button.classList.remove('fx-roll-trigger');
    return button;
  };

  // A button or link whose label sits beside an icon rolls the two as one block, so the icon slides and shrinks with
  // the label around one centre (as on the reference), instead of two frames of their own. The block is the content
  // of the element that holds both (the button itself for the `button` snippet's `.btn__text` + `.btn__icon`, the
  // `.btn__text` of a pill or the product card's add button, the header link): the first copy is that content itself
  // (screen readers read it), the second a clone, `aria-hidden` and `inert`. A block with an image (a Buttons with
  // icon pill with a picture) is left: only its label rolls and the image stays still. A script that changes the
  // label later (Add to cart → Sold out) changes the first copy; the second is cloned again on the next hover.
  const GROUP_SKIP = '.loading__spinner, .visually-hidden, .fx-roll:not(.fx-roll--group)';
  const hasLabel = (box) =>
    Array.from(box.querySelectorAll('*'))
      .concat(box)
      .some(
        (element) =>
          !element.closest('svg, .visually-hidden, .loading__spinner') &&
          textNodesOf(element).length > 0
      );
  const syncGroup = (group) => {
    const [first, second] = group.querySelectorAll(':scope > .fx-roll__inner > .fx-roll__copy');
    if (second.innerHTML === first.innerHTML) return;
    const clone = first.cloneNode(true);
    clone.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));
    second.replaceChildren(...clone.childNodes);
  };
  const splitGroup = (host, trigger = host) => {
    const existing = host.querySelector('.fx-roll--group');
    if (existing) {
      syncGroup(existing);
      return;
    }
    const icon = host.querySelector(ICONS);
    if (!icon || icon.closest('.fx-roll')) return;
    let box = icon.parentElement;
    while (box && host.contains(box) && !hasLabel(box)) box = box.parentElement;
    if (!box || !host.contains(box) || box.querySelector('picture, img, video')) return;
    const children = Array.from(box.childNodes).filter(
      (node) => !(node instanceof Element && node.matches(GROUP_SKIP)) && (node instanceof Element || node.textContent.trim())
    );
    if (children.length === 0) return;

    const group = document.createElement('span');
    group.className = 'fx-roll fx-roll--group';
    const visual = document.createElement('span');
    visual.className = 'fx-roll__inner';
    const first = document.createElement('span');
    first.className = 'fx-roll__copy';
    const second = document.createElement('span');
    second.className = 'fx-roll__copy';
    second.setAttribute('aria-hidden', 'true');
    second.inert = true;
    children[0].before(group);
    first.append(...children);
    visual.append(first, second);
    group.appendChild(visual);
    syncGroup(group);
    trigger.classList.remove('fx-roll-trigger');
    return trigger;
  };

  const prepare = (event) => {
    if (!hoverQuery.matches || reducedMotion.matches) return;
    const origin = event.target;
    if (!(origin instanceof Element)) return;

    // Only the button or link under the pointer (or focused) and the labels inside it: a pointer over a section or
    // the page itself must not touch every label in it.
    const scope = origin.closest(`.btn-hover-wrapper, .btn, ${ICON_LINKS}, ${TRIGGERS}`);
    const targets = [];
    if (scope) {
      if (scope.matches(TARGETS)) targets.push(scope);
      targets.push(...scope.querySelectorAll(TARGETS));
    }
    const own = origin.closest(TARGETS);
    if (own && !targets.includes(own)) targets.push(own);
    const triggers = [];
    // A button whose label rolls ("Button hover"), or a link that opts in with `data-text-roll-icon` ("Link hover"):
    // its icon and label as one block when it has both.
    // A card whose whole area is the hover (`btn-hover-wrapper`: collection cards…) rolls the button inside it.
    const wrapper = origin.closest('.btn-hover-wrapper');
    const button = rollButtons && (origin.closest('.btn') || (wrapper && wrapper.querySelector('.btn')));
    const iconButton = button && isTarget(button) ? button : null;
    const iconLink = rollLinks && origin.closest(ICON_LINKS);
    // `data-text-roll-icon="icon"` (the header's cart link): an icon with no label beside it, only the icon rolls; its
    // item count is a custom element that must not be copied.
    const iconOnly = iconLink && iconLink.matches('[data-text-roll-icon="icon"]') && isTarget(iconLink);
    if (iconOnly) triggers.push(splitIcons(iconLink));
    const host = iconButton || (iconLink && !iconOnly && isTarget(iconLink) ? iconLink : null);
    if (host) triggers.push(splitGroup(host));
    // The product page service row (`button.product-service-row`, no `.btn`): its "Details" label and caret roll as
    // one block when the row is hovered; the row's own icon on the left stays.
    const serviceRow = rollButtons && origin.closest('.product-service-row');
    const serviceLink = serviceRow && serviceRow.querySelector('.product-service-row__link');
    if (serviceLink) triggers.push(splitGroup(serviceLink, serviceRow));
    triggers.push(...targets.filter(isTarget).map(split));
    // The icons of the button under the pointer, when its label rolls ("Button hover"); the carousel arrows
    // (`swiper-button`), the icon-only round buttons (`btn--icon-circle`) and the icon buttons that opt in
    // (`data-text-roll="button"`) roll their icon though they have no label.
    if (
      iconButton &&
      !iconButton.querySelector('.fx-roll--group') &&
      (iconButton.querySelector('.btn__text') || iconButton.matches('.swiper-button, .btn--icon-circle, [data-text-roll="button"]'))
    ) {
      triggers.push(splitIcons(iconButton));
    }
    const fresh = [...new Set(triggers)].filter((trigger) => trigger && !trigger.classList.contains('fx-roll-trigger'));
    if (fresh.length === 0) return;

    // The copies are made while the pointer is already on the trigger: they need their rest style computed before
    // the hover rule (which needs `fx-roll-trigger`) reaches them, or the first hover jumps to its end without a
    // transition. One layout read per trigger, the first time only.
    void fresh[0].offsetWidth;
    fresh.forEach((trigger) => trigger.classList.add('fx-roll-trigger'));
  };

  document.addEventListener('pointerover', prepare, { passive: true });
  document.addEventListener('focusin', prepare);
})();
