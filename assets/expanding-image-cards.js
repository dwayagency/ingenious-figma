if (!customElements.get('expanding-image-cards')) {
  // From 1024px, the open card's title comes in as the theme's headings do (theme setting `heading_animation`: letter
  // by letter or fade up), TITLE_START seconds after the card starts to open; the button fades up after it, as in the
  // hero slideshow, but never later than BUTTON_MAX so a long title does not keep it waiting while the visitor hovers.
  const TITLE_START = 0.1;
  const TITLE_FADE = { duration: 0.5, easing: [0, 0, 0.3, 1] };
  const BUTTON_AFTER_FADE = 0.05;
  const BUTTON_MAX = 0.6;

  customElements.define(
    'expanding-image-cards',
    class ExpandingImageCards extends HTMLElement {
      constructor() {
        super();
        this.enabled = false;
      }

      connectedCallback() {
        this.selectors = {
          card: '.expanding-card',
          cardInner: '.expanding-card__inner',
          toggle: '.expanding-card__toggle',
          panel: '.expanding-card__panel',
          title: '.expanding-card__heading-text',
          button: '.expanding-card__button',
        };
        this.classes = {
          open: 'is-open',
        };

        this.cards = Array.from(this.querySelectorAll(this.selectors.card));
        // One card is always wide and there is nothing to open: its title is plain text, not a control.
        if (this.cards.length < 2) {
          const toggle = this.querySelector(this.selectors.toggle);
          toggle?.removeAttribute('aria-expanded');
          toggle?.setAttribute('tabindex', '-1');
          return;
        }

        // Without animations (theme setting or reduced motion) the CSS changes the cards on its own.
        this.motion = FoxTheme.a11y.shouldAnimate();
        this.animations = new Map();
        this.classList.toggle('has-motion', this.motion);

        const openIndex = this.cards.findIndex((card) => card.classList.contains(this.classes.open));
        this.activeIndex = openIndex > -1 ? openIndex : 0;

        // The theme editor re-renders the section: the document listeners must go with the element.
        this.abortController = new AbortController();
        const { signal } = this.abortController;

        this.cards.forEach((card, index) => {
          card.addEventListener('pointerenter', (event) => this.onPointerEnter(event, index), { signal });
          card.addEventListener('focusin', () => this.open(index), { signal });
          card.addEventListener('click', (event) => this.onClick(event, index), { signal });
        });

        document.addEventListener('matchTablet', this.disable.bind(this), { signal });
        document.addEventListener('unmatchTablet', this.enable.bind(this), { signal });
        document.addEventListener('shopify:block:select', this.onBlockSelect.bind(this), { signal });

        if (FoxTheme.config.mqlTablet) {
          this.disable();
        } else {
          this.enable();
        }

        // Letter by letter, the open card's title comes in when the section scrolls into view, like the other headings.
        if (this.motion && FoxTheme.letters?.enabled) {
          const title = this.cards[this.activeIndex].querySelector(this.selectors.title);
          if (title && this.enabled) {
            FoxTheme.letters.hide(title);
            this.stopInView = FoxTheme.Motion.inView(this, () => {
              // Once, as the theme's other headings.
              this.stopInView();
              const index = this.cards.indexOf(title.closest(this.selectors.card));
              if (this.enabled && index === this.activeIndex) this.playIn(index, { button: false });
              else this.reset(index);
              return undefined;
            });
          }
        }
      }

      disconnectedCallback() {
        this.abortController?.abort();
        this.stopInView?.();
        this.animations?.forEach((list) => list.forEach((animation) => animation.stop()));
      }

      onPointerEnter(event, index) {
        // Only a mouse opens a card by hovering; touch and pen open it with a tap (click).
        if (event.pointerType !== 'mouse') return;
        // Do not move the cards under a keyboard user who is working inside one.
        const active = document.activeElement;
        if (active && this.contains(active) && active.matches(':focus-visible')) return;
        this.open(index);
      }

      onClick(event, index) {
        if (!this.enabled || index === this.activeIndex) return;
        // A tap on a closed card opens it; it does not follow a link.
        event.preventDefault();
        this.open(index);
      }

      onBlockSelect(event) {
        if (!this.contains(event.target)) return;
        const card = event.target.closest(this.selectors.card);
        this.open(this.cards.indexOf(card));
      }

      open(index) {
        if (!this.enabled || index < 0 || index === this.activeIndex) return;

        const previous = this.activeIndex;
        // The closing card's title and button fade out through the CSS, from where their animation stopped.
        this.reset(previous, { closing: true });
        if (this.motion) this.playIn(index);

        this.cards.forEach((card, cardIndex) => {
          card.classList.toggle(this.classes.open, cardIndex === index);
        });
        this.activeIndex = index;
        this.syncA11y();
      }

      // Brings the card's title in (letter by letter or fade up) and then its button (fade up).
      playIn(index, { button: withButton = true } = {}) {
        this.reset(index);
        const card = this.cards[index];
        const title = card.querySelector(this.selectors.title);
        const button = withButton ? card.querySelector(this.selectors.button) : null;
        const { animate } = FoxTheme.Motion;
        const list = [];

        let buttonStart = TITLE_START;
        if (title && FoxTheme.letters?.enabled) {
          const { animation, lastStart } = FoxTheme.letters.play(title, TITLE_START);
          if (animation) list.push(animation);
          buttonStart = lastStart + FoxTheme.letters.AFTER;
        } else if (title) {
          title.style.opacity = '0';
          const keyframes = { opacity: [0, 1], transform: ['translateY(2.5rem)', 'translateY(0)'] };
          list.push(animate(title, keyframes, { ...TITLE_FADE, delay: TITLE_START }));
          buttonStart = TITLE_START + BUTTON_AFTER_FADE;
        }

        if (button) {
          // A button without a link stays dimmed (the snippet's disabled look).
          const opacity = button.getAttribute('aria-disabled') === 'true' ? 0.5 : 1;
          button.style.opacity = '0';
          const animation = animate(
            button,
            { opacity: [0, opacity], transform: ['translateY(2.5rem)', 'translateY(0)'] },
            { ...TITLE_FADE, delay: Math.min(buttonStart, BUTTON_MAX) }
          );
          // Hover and the disabled look belong to the CSS again once it is in place.
          animation.finished.then(() => this.clearStyles(button)).catch(() => {});
          list.push(animation);
        }
        this.animations.set(index, list);
      }

      // Stops the card's animations and hands its title, letters and button back to the CSS. A closing card keeps
      // where its letters and its title and button stopped rising (they fade out from there), so nothing jumps.
      reset(index, { closing = false } = {}) {
        const card = this.cards[index];
        if (!card) return;
        this.animations?.get(index)?.forEach((animation) => animation.stop());
        this.animations?.delete(index);
        const title = card.querySelector(this.selectors.title);
        const button = card.querySelector(this.selectors.button);
        if (closing) {
          [title, button].forEach((element) => element?.style.removeProperty('opacity'));
          return;
        }
        if (button) this.clearStyles(button);
        if (title) [title, ...title.querySelectorAll('.letters__char')].forEach((element) => this.clearStyles(element));
      }

      clearStyles(element) {
        ['opacity', 'transform', 'filter'].forEach((property) => element.style.removeProperty(property));
      }

      // Below 1024px there is no open state: every card shows all its content.
      enable() {
        this.enabled = true;
        this.cards.forEach((card) => {
          const toggle = card.querySelector(this.selectors.toggle);
          if (toggle) {
            toggle.removeAttribute('tabindex');
          } else {
            // A card with no title has no button to focus: let the card itself take the focus.
            card.querySelector(this.selectors.cardInner)?.setAttribute('tabindex', '0');
          }
        });
        this.syncA11y();
      }

      disable() {
        this.enabled = false;
        this.cards.forEach((card, index) => this.reset(index));
        this.cards.forEach((card) => {
          const toggle = card.querySelector(this.selectors.toggle);
          if (toggle) {
            toggle.setAttribute('tabindex', '-1');
            toggle.removeAttribute('aria-expanded');
          } else {
            card.querySelector(this.selectors.cardInner)?.removeAttribute('tabindex');
          }
          const panel = card.querySelector(this.selectors.panel);
          if (panel) panel.inert = false;
        });
      }

      syncA11y() {
        this.cards.forEach((card, index) => {
          const isOpen = index === this.activeIndex;
          card.querySelector(this.selectors.toggle)?.setAttribute('aria-expanded', String(isOpen));
          const panel = card.querySelector(this.selectors.panel);
          // Closed content is not reachable with the keyboard; the title still is and opens the card.
          if (panel) panel.inert = !isOpen;
        });
      }
    }
  );
}
