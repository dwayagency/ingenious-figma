/**
 * @capability Multi-step style quiz: one question per screen (radio cards), optional email capture
 * (customer form plus answer tags, native submit so Shopify's hCaptcha runs; answers kept in
 * sessionStorage and restored on return), then recommended products in a drag/swipe carousel of
 * product cards. Counter "01 / 04", per-answer branching (skip questions), per-answer strong / partial /
 * exclude product lists ranked into the results, fallback products, [question_id] tokens and an answer
 * summary, theme-editor block select.
 * @when Any "find the right product" questionnaire or guided-selling flow. Reuse
 * sections/recommendation-quiz.liquid (+ its blocks) and restyle it; do not hand-roll a wizard. The data
 * endpoint is sections/section-rendering-product-quiz.liquid.
 * @contract <fx-recommendation-quiz data-section-id data-advance-mode="button|auto" data-results-limit
 * data-search-url data-next-label data-results-label data-counter-template> holding [data-quiz-live],
 * [data-quiz-counter], [data-quiz-question] x n (data-question-id / data-question-key /
 * data-show-in-summary), [data-quiz-email] (+ form, [data-quiz-email-input|-tags|-return-to|-error|
 * -submit], [data-quiz-discount-template]), [data-quiz-results] (+ [data-quiz-results-heading|
 * -description|-summary|-discount|-loading|-empty|-error|-list], [data-quiz-row-template],
 * [data-quiz-skeleton-template] (skeleton cards shown while the results load); buttons carry
 * data-quiz-action="next|back|skip|retry|skipEmail|retake"; option radios (.product-quiz-card__input)
 * carry data-label / data-strong / data-partial / data-exclude / data-skip-questions / data-no-preference.
 * @keywords quiz, style quiz, product finder, guided selling, questionnaire, wizard, multi step form,
 * recommendation, radio cards, lead capture
 *
 * Port of Sleek `src/js/sections/product-quiz.js` (product-list mode only), without the intro screen and
 * the progress bar / stepper (B11 D-2). Classic script: no import / export, no `#private` members.
 */
if (!customElements.get('fx-recommendation-quiz')) {
  const ENDPOINT_ID = 'section-rendering-product-quiz';
  const AUTO_ADVANCE_DELAY = 300;
  const MAX_RESULTS = 12;
  /** Most skeleton cards shown: the carousel shows at most 3 slides at once (see initCarousel). */
  const MAX_VISIBLE_RESULTS = 3;
  /** Ids per search request: the endpoint renders at most 12 rows, so a chunk never loses one. */
  const IDS_PER_REQUEST = 12;
  const MAX_ID_REQUESTS = 3;
  const STORAGE_PREFIX = 'product-quiz:';
  /** Query param our `return_to` carries back, so a restore is scoped to THIS quiz. */
  const RETURN_PARAM = 'product_quiz';
  const ARROW_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  /** Single elements, resolved once per connect (the screens are server-rendered). */
  const REF_SELECTORS = {
    live: '[data-quiz-live]',
    counter: '[data-quiz-counter]',
    email: '[data-quiz-email]',
    emailInput: '[data-quiz-email-input]',
    emailTags: '[data-quiz-email-tags]',
    emailReturnTo: '[data-quiz-email-return-to]',
    emailError: '[data-quiz-email-error]',
    emailSubmit: '[data-quiz-email-submit]',
    discountTemplate: '[data-quiz-discount-template]',
    results: '[data-quiz-results]',
    resultsHeading: '[data-quiz-results-heading]',
    resultsDescription: '[data-quiz-results-description]',
    resultsSummary: '[data-quiz-results-summary]',
    resultsDiscount: '[data-quiz-results-discount]',
    resultsSuccess: '[data-quiz-results-success]',
    resultsLoading: '[data-quiz-results-loading]',
    resultsEmpty: '[data-quiz-results-empty]',
    resultsError: '[data-quiz-results-error]',
    resultsList: '[data-quiz-results-list]',
    rowTemplate: '[data-quiz-row-template]',
    skeletonTemplate: '[data-quiz-skeleton-template]'
  };

  /**
   * @typedef {object} Answer
   * @property {string} value - The radio value (option block id).
   * @property {string} label - Shopper-facing answer text (summary, tokens, customer tags).
   * @property {string[]} strong - Product ids recommended first.
   * @property {string[]} partial - Product ids recommended after every strong match.
   * @property {string[]} exclude - Product ids removed from the results.
   * @property {string[]} skip - Question ids this answer removes from the flow.
   * @property {boolean} noPreference - Adds no products.
   */

  /**
   * @param {string | undefined} value
   * @returns {string[]}
   */
  const splitList = (value) =>
    (value ?? '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

  /**
   * Close to Liquid's `handleize` (tags, a token's fallback lookup): accents dropped, letters of any
   * script kept. Not an exact mirror (Liquid transliterates some letters), so anything compared with a
   * question id comes handleized from Liquid instead: `data-question-id`, `data-question-key`,
   * `data-skip-questions`. NFKD only drops Latin accents; NFC puts the other marks back on their
   * letters and `\p{M}` keeps the ones that stay separate.
   * @param {string} value
   */
  const handleize = (value) =>
    String(value)
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .normalize('NFC')
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '');

  /** @param {string} value */
  const escapeHtml = (value) => {
    const span = document.createElement('span');
    span.textContent = value;
    return span.innerHTML;
  };

  /** @param {number} value */
  const pad2 = (value) => String(value).padStart(2, '0');

  /**
   * Replace `[question_id]` with the answer. An unknown, skipped or "No preference" token is removed
   * together with ONE adjacent space (the one before it, else the one after it). Once anything was
   * removed the result is tidied: no space before `.,!?;:`, no double space, no leading/trailing
   * space.
   * @param {string} template
   * @param {Map<string, string>} tokens
   */
  const applyTokens = (template, tokens) => {
    let removed = false;
    // A token is anything without a space between the brackets.
    const result = template.replace(/(\s?)\[([^\s[\]]+)\](\s?)/g, (_match, before, token, after) => {
      const label = tokens.get(token.toLowerCase()) ?? tokens.get(handleize(token));
      if (label) return `${before}${escapeHtml(label)}${after}`;
      removed = true;
      return before ? after : '';
    });
    if (!removed) return result;
    return result
      .replace(/[ \t]+([.,!?;:])/g, '$1')
      .replace(/[ \t]{2,}/g, ' ')
      .trim();
  };

  class RecommendationQuiz extends HTMLElement {
    constructor() {
      super();
      /** @type {AbortController} */
      this.abortController = new AbortController();
      /** @type {Map<string, Answer[]>} Answers per question id; `[]` = skipped by the shopper. */
      this.answers = new Map();
      /** @type {HTMLElement | null} */
      this.current = null;
      /** @type {Map<string, Promise<Document>>} */
      this.cache = new Map();
      /** @type {ReturnType<typeof setTimeout> | undefined} */
      this.autoTimer = undefined;
      this.arrowNavigation = false;
      this.busy = false;
      this.emailSubmitted = false;
      /** @type {(() => void) | null} */
      this.retryAction = null;
      /** Bumped per results load (and by Retake) so a late response never paints a stale run. */
      this.resultsRun = 0;
      /** @type {any} FoxTheme.Carousel of the results list. */
      this.carousel = null;
      /** @type {HTMLElement | null} The element Swiper runs on (parent of the results list). */
      this.carouselRoot = null;
      /** @type {MutationObserver | null} */
      this.modalObserver = null;
      /** @type {Record<string, any>} */
      this.refs = {};
    }

    connectedCallback() {
      this.refs = this.queryRefs();

      // Recreated on every connect: the theme editor re-inserts the section on shopify:section:load.
      this.abortController = new AbortController();
      const { signal } = this.abortController;

      this.addEventListener('click', this.onClick, { signal });
      this.addEventListener('change', this.onChange, { signal });
      this.addEventListener('keydown', this.onKeydown, { signal });

      // Capture: runs before any submit listener the platform binds to the form (hCaptcha).
      const form = this.getForm();
      if (form) form.addEventListener('submit', this.onEmailSubmit, { capture: true, signal });

      // The Submit spinner is visual only and must never outlive a post that did not navigate:
      //   - back from the bfcache after the native post (`pageshow`);
      //   - the shopper dismissed the hCaptcha challenge (an iframe): focus comes back to this
      //     window (`focus`), or the tab comes back (`visibilitychange`);
      //   - the shopper returns to the email field to edit it (`focusin` / `input`).
      const clearEmailBusy = () => this.setEmailBusy(false);
      window.addEventListener('pageshow', clearEmailBusy, { signal });
      window.addEventListener('focus', this.onWindowFocus, { signal });
      document.addEventListener(
        'visibilitychange',
        () => {
          if (document.visibilityState === 'visible') clearEmailBusy();
        },
        { signal }
      );
      const onEmailField = (event) => {
        if (event.target === this.refs.emailInput) clearEmailBusy();
      };
      this.addEventListener('focusin', onEmailField, { signal });
      this.addEventListener('input', onEmailField, { signal });

      if (this.designMode) {
        this.addEventListener('shopify:block:select', this.onBlockSelect, { signal });
      }

      // No questions: the section prints nothing on the storefront (the editor shows a notice).
      if (!this.questions.length) return;

      this.renderResultsCopy(false);
      if (this.restore()) return;

      // No intro: the first question is the landing screen (already visible from the server).
      this.begin({ focus: false });
    }

    disconnectedCallback() {
      this.abortController.abort();
      clearTimeout(this.autoTimer);
      this.stopHeadingInView?.();
      this.destroyCarousel();
      if (this.modalObserver) {
        this.modalObserver.disconnect();
        this.modalObserver = null;
      }
    }

    // Refs and delegated events

    queryRefs() {
      /** @type {Record<string, any>} */
      const refs = {};
      for (const [name, selector] of Object.entries(REF_SELECTORS)) {
        refs[name] = this.querySelector(selector);
      }
      refs.questions = Array.from(this.querySelectorAll('[data-quiz-question]'));
      return refs;
    }

    /** @param {MouseEvent} event */
    onClick = (event) => {
      const target = /** @type {HTMLElement} */ (event.target);
      if (target.matches && target.matches('.product-quiz-card__input')) {
        this.onOptionClick(event);
        return;
      }
      /** @type {HTMLElement | null} */
      const trigger = target.closest ? target.closest('[data-quiz-action]') : null;
      if (!trigger || !this.contains(trigger)) return;
      switch (trigger.dataset.quizAction) {
        case 'next':
          this.next();
          break;
        case 'back':
          this.back();
          break;
        case 'skip':
          this.skip();
          break;
        case 'retry':
          this.retry();
          break;
        case 'skipEmail':
          this.skipEmail();
          break;
        case 'retake':
          this.retake();
          break;
      }
    };

    /** @param {Event} event */
    onChange = (event) => {
      const target = /** @type {HTMLElement} */ (event.target);
      if (target.matches && target.matches('.product-quiz-card__input')) this.onOptionChange(event);
    };

    /** @param {KeyboardEvent} event */
    onKeydown = (event) => {
      const target = /** @type {HTMLElement} */ (event.target);
      if (target.matches && target.matches('.product-quiz-card__input')) this.onOptionKeydown(event);
    };

    // Config

    get autoAdvance() {
      return this.dataset.advanceMode === 'auto';
    }

    get limit() {
      const limit = Number.parseInt(this.dataset.resultsLimit ?? '', 10);
      return Math.min(Math.max(Number.isFinite(limit) ? limit : 3, 1), MAX_RESULTS);
    }

    get designMode() {
      return Boolean(window.Shopify && window.Shopify.designMode);
    }

    get animates() {
      return FoxTheme.a11y.shouldAnimate();
    }

    get storageKey() {
      return `${STORAGE_PREFIX}${this.dataset.sectionId ?? ''}`;
    }

    /** @returns {HTMLElement[]} */
    get questions() {
      return this.refs.questions ?? [];
    }

    /** @returns {HTMLElement[]} Every screen, document order. */
    get screens() {
      const { email, results } = this.refs;
      return /** @type {HTMLElement[]} */ ([...this.questions, email, results].filter(Boolean));
    }

    /** @returns {HTMLFormElement | null} */
    getForm() {
      return this.refs.email ? this.refs.email.querySelector('form') : null;
    }

    // Flow

    /**
     * @param {HTMLElement} panel
     * @returns {string}
     */
    getId(panel) {
      return panel.dataset.questionId ?? '';
    }

    /**
     * The question ids an earlier answer skips (`skip_questions`). Only later questions are
     * affected, and an answer on a question that is itself skipped skips nothing.
     * @returns {Set<string>}
     */
    getSkipped() {
      /** @type {Set<string>} */
      const skipped = new Set();
      this.questions.forEach((panel, index) => {
        const id = this.getId(panel);
        if (skipped.has(id)) return;
        // An earlier or its own id (a typo in the setting) would drop answers or loop the flow.
        const later = new Set(this.questions.slice(index + 1).map((question) => this.getId(question)));
        for (const answer of this.answers.get(id) ?? []) {
          for (const target of answer.skip) if (later.has(target)) skipped.add(target);
        }
      });
      return skipped;
    }

    /**
     * The questions the shopper will actually see, in order: every question minus the ones an
     * earlier answer skips. The counter total follows this list.
     * @returns {HTMLElement[]}
     */
    getFlow() {
      const skipped = this.getSkipped();
      return this.questions.filter((panel) => !skipped.has(this.getId(panel)));
    }

    /**
     * @param {HTMLElement} panel
     * @returns {boolean}
     */
    hasAnswer(panel) {
      return (this.answers.get(this.getId(panel))?.length ?? 0) > 0;
    }

    /** @param {{ focus: boolean }} options */
    begin({ focus }) {
      this.advanceFrom(null, focus);
    }

    /**
     * Move to the question after `panel` (or the first one when `panel` is null).
     * @param {HTMLElement | null} panel
     * @param {boolean} [focus]
     * @param {boolean} [auto] - Called by auto-advance: the last question waits for its results button.
     */
    advanceFrom(panel, focus = true, auto = false) {
      clearTimeout(this.autoTimer);

      const flow = this.getFlow();
      const index = panel ? flow.indexOf(panel) : -1;
      const next = flow[index + 1];

      if (!next) {
        if (auto && panel) {
          if (panel === this.current) this.updateQuestionUi(panel);
          return;
        }
        this.finish();
        return;
      }

      this.showQuestion(next, { focus });
    }

    finish() {
      const { email } = this.refs;
      if (email && !this.emailSubmitted) {
        this.showScreen(email, { focus: true });
        this.announce(this.getHeadingText(email));
        // Shopify loads hCaptcha on the form's first `focusin`; the quiz focuses the heading, so
        // load it now, or a Submit before any focus only loads it and posts nothing.
        if (this.refs.emailInput) this.refs.emailInput.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
        return;
      }
      this.showResults();
    }

    // Public handlers (delegated from onClick / onChange / onKeydown)

    next() {
      const panel = this.current;
      if (!panel || this.busy) return;
      if (!this.hasAnswer(panel)) return; // aria-disabled guard: focus stays on the button
      this.advanceFrom(panel);
    }

    back() {
      const panel = this.current;
      if (!panel || this.busy) return;
      clearTimeout(this.autoTimer);
      const flow = this.getFlow();
      const previous = flow[flow.indexOf(panel) - 1];
      if (previous) this.showQuestion(previous, { focus: true });
    }

    skip() {
      const panel = this.current;
      if (!panel || this.busy) return;
      const id = this.getId(panel);
      const previous = this.answers.get(id);
      if (!previous || previous.length) this.clearAfter(panel);
      for (const input of this.getInputs(panel)) input.checked = false;
      this.answers.set(id, []);
      this.advanceFrom(panel);
    }

    retry() {
      const action = this.retryAction;
      this.retryAction = null;
      if (this.refs.resultsError) this.refs.resultsError.hidden = true;
      if (action) action();
    }

    skipEmail() {
      if (this.busy) return;
      this.showResults();
    }

    retake() {
      clearTimeout(this.autoTimer);
      this.resultsRun++;
      this.busy = false;
      this.setAttribute('aria-busy', 'false');
      if (this.refs.resultsLoading) this.refs.resultsLoading.hidden = true;
      if (this.refs.resultsError) this.refs.resultsError.hidden = true;
      if (this.refs.resultsEmpty) this.refs.resultsEmpty.hidden = true;
      this.answers.clear();
      this.emailSubmitted = false;
      this.retryAction = null;
      this.clearStorage();

      for (const panel of this.questions) {
        for (const input of this.getInputs(panel)) input.checked = false;
      }

      const { emailInput, emailError } = this.refs;
      if (emailInput) {
        emailInput.value = '';
        emailInput.removeAttribute('aria-invalid');
      }
      if (emailError) emailError.hidden = true;

      this.destroyCarousel();
      if (this.refs.resultsList) this.refs.resultsList.replaceChildren();
      this.resetResultsCopy();

      this.begin({ focus: true });
    }

    /** @param {Event} event */
    onOptionChange(event) {
      const input = /** @type {HTMLInputElement} */ (event.target);
      const panel = this.getPanelOf(input);
      if (!panel || !input.checked) return;

      const id = this.getId(panel);
      const previous = this.answers.get(id)?.[0]?.value;
      if (previous !== input.value) this.clearAfter(panel);

      this.answers.set(id, [this.getAnswerFrom(input)]);
      if (panel === this.current) this.updateQuestionUi(panel);
    }

    /**
     * Mouse click, touch tap, and the click a browser dispatches for Space on an unchecked radio.
     * A click caused by the arrow keys never advances (D-6, WCAG 3.2.2).
     * @param {MouseEvent} event
     */
    onOptionClick(event) {
      if (!this.autoAdvance || this.arrowNavigation) return;
      const panel = this.getPanelOf(/** @type {HTMLElement} */ (event.target));
      if (panel) this.scheduleAdvance(panel);
    }

    /** @param {KeyboardEvent} event */
    onOptionKeydown(event) {
      if (ARROW_KEYS.has(event.key)) {
        // Native radio-group movement selects (and in some engines dispatches a click); it must
        // never advance. The flag outlives that synchronous default action, then clears.
        this.arrowNavigation = true;
        setTimeout(() => {
          this.arrowNavigation = false;
        }, 0);
        return;
      }

      const input = /** @type {HTMLInputElement} */ (event.target);

      if (event.key === ' ') {
        // Space on an UNCHECKED card checks it and dispatches a click (onOptionClick advances).
        // On an already-checked one the browser fires neither, so advance here, like Enter.
        if (!this.autoAdvance || !input.checked) return;
        event.preventDefault();
        const panel = this.getPanelOf(input);
        if (panel) this.scheduleAdvance(panel);
        return;
      }

      if (event.key !== 'Enter') return;

      event.preventDefault();
      if (!input.checked) {
        input.checked = true;
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }

      const panel = this.getPanelOf(input);
      if (!panel) return;
      if (this.autoAdvance) this.scheduleAdvance(panel);
    }

    // Answers

    /**
     * @param {HTMLElement} element
     * @returns {HTMLElement | null}
     */
    getPanelOf(element) {
      return this.questions.find((panel) => panel.contains(element)) ?? null;
    }

    /**
     * @param {HTMLElement} panel
     * @returns {HTMLInputElement[]}
     */
    getInputs(panel) {
      return /** @type {HTMLInputElement[]} */ (Array.from(panel.querySelectorAll('input[type="radio"]')));
    }

    /**
     * @param {HTMLInputElement} input
     * @returns {Answer}
     */
    getAnswerFrom(input) {
      const { dataset } = input;
      return {
        value: input.value,
        label: dataset.label ?? '',
        strong: splitList(dataset.strong),
        partial: splitList(dataset.partial),
        exclude: splitList(dataset.exclude),
        // Already handleized by the option block, like the question ids it is compared with.
        skip: splitList(dataset.skipQuestions),
        noPreference: dataset.noPreference === 'true'
      };
    }

    /**
     * A changed answer invalidates every later answer.
     * @param {HTMLElement} panel
     */
    clearAfter(panel) {
      const { questions } = this;
      for (const later of questions.slice(questions.indexOf(panel) + 1)) {
        this.answers.delete(this.getId(later));
        for (const input of this.getInputs(later)) input.checked = false;
      }
    }

    /** @param {HTMLElement} panel */
    scheduleAdvance(panel) {
      clearTimeout(this.autoTimer);
      this.autoTimer = setTimeout(() => {
        if (this.current !== panel || !this.hasAnswer(panel)) return;
        // The last question always waits for its results button. Read the flow now, not at the
        // click: `click` runs before `change`, and the new answer's skips can move the end.
        const flow = this.getFlow();
        if (flow.indexOf(panel) >= flow.length - 1) return;
        this.advanceFrom(panel, true, true);
      }, AUTO_ADVANCE_DELAY);
    }

    // Screens

    /**
     * Exactly one screen visible; the others are `hidden` (out of the tab order).
     * @param {HTMLElement} screen
     * @param {{ focus: boolean, animate?: boolean }} options - `animate` defaults to `focus`: only a
     *   shopper-driven change animates, never the first paint.
     */
    showScreen(screen, { focus, animate = focus }) {
      const entering = animate && this.animates;

      for (const candidate of this.screens) {
        const active = candidate === screen;
        candidate.hidden = !active;
        candidate.toggleAttribute('data-entering', active && entering);
      }

      const isQuestion = this.questions.includes(screen);
      if (!isQuestion) this.current = null;
      // The email and results screens' headings come in like a question's (questions play theirs in showQuestion).
      if (entering && !isQuestion) this.playHeading(screen, true);

      if (focus) this.focusScreen(screen);
    }

    /**
     * @param {HTMLElement} panel
     * @param {{ focus: boolean }} options
     */
    showQuestion(panel, { focus }) {
      this.showScreen(panel, { focus: false, animate: focus });
      this.current = panel;
      this.renderQuestionCopy(panel);
      this.playHeading(panel, focus);
      this.updateQuestionUi(panel);

      if (focus) {
        this.announce(this.getCounterAnnouncement(panel));
        this.focusScreen(panel);
      }
    }

    /**
     * Heading / subtext of `panel` with `[question_id]` tokens resolved from the current answers.
     * Runs on every show, so a changed earlier answer is reflected. Both are inline richtext
     * (`data-quiz-rich`): trusted merchant HTML, so the template is used as-is; `applyTokens`
     * escapes the answers. A subtext that resolves to no text is hidden.
     * @param {HTMLElement} panel
     */
    renderQuestionCopy(panel) {
      const tokens = this.getTokenMap();
      for (const element of panel.querySelectorAll('[data-quiz-tokenized]')) {
        if (!(element instanceof HTMLElement)) continue;
        const template = element.dataset.template ?? '';
        const isRich = element.hasAttribute('data-quiz-rich');
        element.innerHTML = applyTokens(isRich ? template : escapeHtml(template), tokens);
        if (!element.matches('[data-quiz-focus]')) element.hidden = !(element.textContent || '').trim();
      }
    }

    /**
     * Theme setting `heading_animation` set to letter by letter: the screen's heading (a question's, the email step's
     * Heading block, the results') comes in letter by letter when the quiz first scrolls into view, and again on
     * every screen the shopper moves to (renderQuestionCopy has just rewritten a question's). Fade up leaves it to
     * the screen's own fade. A Heading block whose own motion already plays its letters is left to it.
     * @param {HTMLElement} panel
     * @param {boolean} changed - the shopper moved to this screen
     */
    playHeading(panel, changed) {
      if (!FoxTheme.letters.enabled || !this.animates) return;
      const heading = panel.querySelector(
        '.product-quiz__heading, [data-quiz-copy] .tb-heading__text, .product-quiz-results__heading'
      );
      if (!heading || heading.closest('motion-element')?.lettersTarget) return;
      if (changed) {
        FoxTheme.letters.play(heading);
        return;
      }
      if (this.headingShown) return;
      FoxTheme.letters.hide(heading);
      this.stopHeadingInView?.();
      this.stopHeadingInView = FoxTheme.Motion.inView(heading, () => {
        this.headingShown = true;
        FoxTheme.letters.play(heading);
        this.stopHeadingInView();
        this.stopHeadingInView = null;
      });
    }

    /** @param {HTMLElement} panel */
    updateQuestionUi(panel) {
      const flow = this.getFlow();
      const position = flow.indexOf(panel);
      const isLast = position === flow.length - 1;
      const answered = this.hasAnswer(panel);

      /** @type {HTMLButtonElement | null} */
      const next = panel.querySelector('[data-quiz-next]');
      if (next) {
        next.hidden = this.autoAdvance && !isLast;
        next.setAttribute('aria-disabled', String(!answered));
        const label = (isLast ? this.dataset.resultsLabel : this.dataset.nextLabel) ?? '';
        /** @type {HTMLElement | null} */
        const text = next.querySelector('[data-quiz-next-text]');
        if (text && label) {
          // Into the label's own box when the button wraps it (snippets/button.liquid).
          (text.querySelector('.btn__roll-text') ?? text).textContent = label;
          text.dataset.label = label;
        }
      }

      /** @type {HTMLElement | null} */
      const back = panel.querySelector('[data-quiz-back]');
      if (back) back.hidden = position <= 0;

      this.updateCounter(panel);
    }

    /**
     * "01 / 04": the current position in the visible flow and its length (the total shrinks when an
     * answer skips questions).
     * @param {HTMLElement} panel
     */
    updateCounter(panel) {
      const flow = this.getFlow();
      const position = Math.max(flow.indexOf(panel), 0);
      const template = this.dataset.counterTemplate || '[current] / [total]';
      // "[current]" then the rest of the template ("/ [total]") in its own span: the design fades that part.
      const [head, tail = ''] = template.split('[current]');
      const total = document.createElement('span');
      total.className = 'product-quiz__counter-total';
      total.textContent = tail.trim().replace('[total]', pad2(flow.length));
      // One counter per question panel (it sits in the question's header): update them all.
      this.querySelectorAll('[data-quiz-counter]').forEach((counter) => {
        counter.replaceChildren(document.createTextNode(`${head}${pad2(position + 1)} `), total.cloneNode(true));
      });
    }

    /**
     * @param {HTMLElement} panel
     * @returns {string}
     */
    getCounterText(panel) {
      const flow = this.getFlow();
      const position = Math.max(flow.indexOf(panel), 0);
      const template = this.dataset.counterTemplate || '[current] / [total]';
      return template.replace('[current]', pad2(position + 1)).replace('[total]', pad2(flow.length));
    }

    /**
     * Live-region text for a question change: the optional `data-question-of-template`
     * ("Question [current] of [total]"), else the counter text.
     * @param {HTMLElement} panel
     * @returns {string}
     */
    getCounterAnnouncement(panel) {
      const template = this.dataset.questionOfTemplate;
      if (!template) return this.getCounterText(panel);
      const flow = this.getFlow();
      const position = Math.max(flow.indexOf(panel), 0);
      return template.replace('[current]', String(position + 1)).replace('[total]', String(flow.length));
    }

    /**
     * Polite live-region announcement (the single `[data-quiz-live]` of the section).
     * @param {string} text
     */
    announce(text) {
      if (!this.refs.live || !text) return;
      const { live } = this.refs;
      // Cleared first so the same message is read again.
      live.textContent = '';
      clearTimeout(this.announceTimer);
      this.announceTimer = setTimeout(() => {
        live.textContent = text;
      }, 50);
    }

    /**
     * The email copy is merchant `text` children (`[data-quiz-copy]`): the first one's text, else the
     * screen's localized `data-quiz-label`. Other screens: their focus heading.
     * @param {HTMLElement} screen
     * @returns {string}
     */
    getHeadingText(screen) {
      const copy = screen.querySelector('[data-quiz-copy]');
      const source = copy ? copy.firstElementChild : screen.querySelector('[data-quiz-focus]');
      // A `<br>` in merchant rich text separates words too: textContent alone would join them.
      const clone = source ? source.cloneNode(true) : null;
      if (clone instanceof Element) clone.querySelectorAll('br').forEach((br) => br.replaceWith(' '));
      // Letter by letter headings keep the text twice: hidden for screen readers, and the aria-hidden letters.
      if (clone instanceof Element) clone.querySelectorAll('[aria-hidden="true"]').forEach((copy) => copy.remove());
      const text = ((clone && clone.textContent) || '').replace(/\s+/g, ' ').trim();
      return text || (screen.dataset.quizLabel ?? '');
    }

    /**
     * Focus the screen's `[data-quiz-focus]` target: the email screen is that target itself, questions
     * and results their legend / heading. Then land the screen at the top.
     * @param {HTMLElement} screen
     */
    focusScreen(screen) {
      /** @type {HTMLElement | null} */
      const target = screen.matches('[data-quiz-focus]') ? screen : screen.querySelector('[data-quiz-focus]');
      if (target) target.focus({ preventScroll: true });
      this.scrollToTop(screen);
    }

    /**
     * Every shopper-driven screen change lands at the same spot: the quiz box 50 px (its
     * `scroll-margin-top`) below the visible sticky header when the header is stuck, or can stick, at the
     * end of the scroll. When the header is not stuck yet at the end point (quiz near the top of the
     * page), the gap is the natural one and the page does not move. When the header is hidden at the end
     * of the scroll, the box lands at the window top plus the gap. Already there: no scroll.
     * @param {HTMLElement} screen
     */
    scrollToTop(screen) {
      const target = screen.closest('.product-quiz__box') || screen;
      const gap = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
      const y0 = window.scrollY;
      const B = target.getBoundingClientRect().top + y0;
      const section = document.querySelector('.header-section.header-sticky');
      const header = section?.querySelector('[is="sticky-header"]');
      const body = document.body;
      let y = B - gap;
      if (section && header) {
        const nav = header.querySelector('.header__bottom');
        // Same measure as collection-tabs.js headerOffset: section.offsetHeight, minus the folded menu.
        // Folded only when collapse on scrolling is on, and then when body.is-hide-nav is set (the menu is hidden while scrolled down) or the menu is not open (is-show not set).
        const collapse = header.dataset.collapseOnScroll === 'true';
        const folded = collapse && !!nav && (body.classList.contains('is-hide-nav') || !nav.classList.contains('is-show'));
        const full = section.offsetHeight;
        const stuckH = full - (folded ? nav.offsetHeight : 0);
        const always = section.dataset.stickyType === 'always';
        // Where the header sits on the page: below the previous visible sibling, else at the parent's top
        // (as header.js getHeaderBounds, lines 148-158).
        let previous = section.previousElementSibling;
        while (previous && previous.offsetHeight === 0) previous = previous.previousElementSibling;
        const D = (previous ? previous.getBoundingClientRect().bottom : section.parentElement.getBoundingClientRect().top) + y0;
        // Mirrors the pin / unpin logic of header.js handleScrolledPastHeader (lines 250-263): keep the two in sync.
        const shownAt = (pos) => {
          if (always) return true;
          const dir = pos > y0 ? 'down' : 'up';
          // Approximate near the 200 px threshold (header.js resets scrollDistance on a direction change): a few px off, which only shifts the box a few px.
          const dist = (header.scrollDirection === dir ? header.scrollDistance || 0 : 0) + Math.abs(pos - y0);
          const pinned = body.classList.contains('header-pinned');
          if (pos < D + full + 100) return true;
          return dir === 'up'
            ? pinned || dist >= header.currentScrollUpThreshold
            : pinned && (dist < header.scrollThreshold || header.navigationManuallyToggled);
        };
        y = B - stuckH - gap; // try with the header shown
        if (!shownAt(y)) y = B - gap; // hidden: box at the window top plus the gap
        if (y <= D) y = Math.min(y0, D); // header not stuck: the gap stays natural, do not move (or stop at D)
      }
      if (Math.abs(y - y0) < 4) return;
      window.scrollTo({
        top: Math.max(0, y),
        behavior: this.animates ? 'smooth' : 'auto'
      });
    }

    // Results

    /**
     * One parsed Section Rendering response per URL. A failed request is dropped from the cache, so
     * a retry fetches again.
     * @param {URL} url
     * @returns {Promise<Document>}
     */
    fetchDocument(url) {
      url.searchParams.set('section_id', ENDPOINT_ID);
      url.searchParams.sort();
      const key = url.toString();
      let pending = this.cache.get(key);
      if (!pending) {
        pending = fetch(key, { signal: this.abortController.signal })
          .then((response) => {
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return response.text();
          })
          .then((html) => new DOMParser().parseFromString(html, 'text/html'));
        this.cache.set(key, pending);
        pending.catch(() => this.cache.delete(key));
      }
      return pending;
    }

    showResults() {
      const { results } = this.refs;
      if (!results) return;
      this.showScreen(results, { focus: true });
      this.renderResultsCopy(false);
      this.announce(this.getHeadingText(results));
      this.loadResults();
    }

    async loadResults() {
      const { resultsList, resultsLoading, resultsEmpty, resultsError } = this.refs;
      if (!resultsList) return;

      this.destroyCarousel();
      this.renderSkeletons();
      if (resultsEmpty) resultsEmpty.hidden = true;
      if (resultsError) resultsError.hidden = true;
      if (resultsLoading) {
        resultsLoading.hidden = false;
        this.announce((resultsLoading.textContent || '').replace(/\s+/g, ' ').trim());
      }
      this.busy = true;
      this.setAttribute('aria-busy', 'true');
      const run = ++this.resultsRun;

      try {
        let rows = await this.getRowsForIds(this.getProductIds());
        let fallback = false;

        // Fallback only when NOTHING matched.
        if (!rows.length) {
          fallback = true;
          rows = await this.getRowsForIds(splitList(this.refs.results?.dataset.fallbackIds));
        }
        if (this.abortController.signal.aborted || run !== this.resultsRun) return;

        this.renderResultsCopy(fallback, !rows.length);
        this.renderRows(rows.slice(0, this.limit));
        if (resultsEmpty) resultsEmpty.hidden = rows.length > 0;

        // One announcement of the outcome: the (fallback) heading, or the empty message.
        const { results } = this.refs;
        if (rows.length && results) {
          this.announce(this.getHeadingText(results));
        } else if (resultsEmpty) {
          this.announce((resultsEmpty.textContent || '').replace(/\s+/g, ' ').trim());
        }
      } catch {
        if (this.abortController.signal.aborted || run !== this.resultsRun) return;
        this.clearSkeletons();
        this.retryAction = () => this.loadResults();
        if (resultsError) {
          resultsError.hidden = false;
          this.announce((resultsError.textContent || '').replace(/\s+/g, ' ').trim());
        }
      } finally {
        if (run === this.resultsRun) {
          if (resultsLoading) resultsLoading.hidden = true;
          this.busy = false;
          this.setAttribute('aria-busy', 'false');
        }
      }
    }

    /**
     * Every strong id in question order, then every partial id, minus every excluded id,
     * de-duplicated. No-preference answers contribute nothing.
     * @returns {string[]}
     */
    getProductIds() {
      /** @type {string[]} */
      const strong = [];
      /** @type {string[]} */
      const partial = [];
      /** @type {Set<string>} */
      const exclude = new Set();

      for (const panel of this.getFlow()) {
        for (const answer of this.answers.get(this.getId(panel)) ?? []) {
          if (answer.noPreference) continue;
          strong.push(...answer.strong);
          partial.push(...answer.partial);
          for (const id of answer.exclude) exclude.add(id);
        }
      }

      return [...new Set([...strong, ...partial])].filter((id) => !exclude.has(id));
    }

    /**
     * Fetch rows for `ids` through the search endpoint, in `ids` order. Requests go in chunks of
     * 12 (the endpoint's row cap) until enough AVAILABLE products are found; sold-out and deleted
     * products simply do not come back.
     * @param {string[]} ids
     * @returns {Promise<Element[]>}
     */
    async getRowsForIds(ids) {
      /** @type {Element[]} */
      const rows = [];
      for (let request = 0; request < MAX_ID_REQUESTS && rows.length < this.limit; request++) {
        const chunk = ids.slice(request * IDS_PER_REQUEST, (request + 1) * IDS_PER_REQUEST);
        if (!chunk.length) break;
        const doc = await this.fetchDocument(this.getSearchUrl(chunk));
        rows.push(...this.getRowsFrom(doc, chunk));
      }
      return rows;
    }

    /**
     * @param {string[]} ids
     * @returns {URL}
     */
    getSearchUrl(ids) {
      const url = new URL(this.dataset.searchUrl || '/search', window.location.origin);
      url.searchParams.set('type', 'product');
      url.searchParams.set('q', ids.map((id) => `id:${id}`).join(' OR '));
      return url;
    }

    /**
     * @param {Document} doc
     * @param {string[]} order - Re-order to these ids (search order is relevance, not ours).
     * @returns {Element[]}
     */
    getRowsFrom(doc, order) {
      const rows = Array.from(doc.querySelectorAll('[data-quiz-products] > [data-quiz-product-id]'));
      const byId = new Map(rows.map((row) => [row.getAttribute('data-quiz-product-id') ?? '', row]));
      return /** @type {Element[]} */ (order.map((id) => byId.get(id)).filter(Boolean));
    }

    /**
     * Skeleton cards in the list while the results load: as many as the carousel shows at once (at most
     * MAX_VISIBLE_RESULTS), no carousel. Replaced by renderRows() or removed by clearSkeletons().
     */
    renderSkeletons() {
      const { resultsList, skeletonTemplate } = this.refs;
      if (!resultsList) return;
      const prototype = skeletonTemplate && skeletonTemplate.content.firstElementChild;
      if (!prototype) {
        resultsList.replaceChildren();
        return;
      }
      const count = Math.min(this.limit, MAX_VISIBLE_RESULTS);
      resultsList.replaceChildren(...Array.from({ length: count }, () => prototype.cloneNode(true)));
    }

    /** Empties the list when it holds skeleton cards (error), so the empty-list rules apply again. */
    clearSkeletons() {
      const { resultsList } = this.refs;
      if (resultsList && resultsList.querySelector('[data-quiz-skeleton]')) resultsList.replaceChildren();
    }

    /** @param {Element[]} rows */
    renderRows(rows) {
      const { resultsList, rowTemplate } = this.refs;
      const prototype = rowTemplate && rowTemplate.content.firstElementChild;
      if (!resultsList || !prototype) return;

      // importNode, not the parsed node itself: the parsed document is cached for the next run.
      const items = rows.map((row) => {
        const item = /** @type {HTMLElement} */ (prototype.cloneNode(true));
        item.append(document.importNode(row, true));
        return item;
      });
      resultsList.replaceChildren(...items);
      this.initCarousel();
    }

    // Results carousel

    /**
     * Drag / swipe carousel over the rendered rows: previous / next arrows (shown on hover from md up,
     * locked when every card fits), no autoplay. The list is the Swiper
     * wrapper, its parent element the Swiper root; Swiper classes are added here and removed in
     * destroyCarousel. Tab onto a card scrolls its slide into view.
     */
    initCarousel() {
      const { resultsList } = this.refs;
      if (!resultsList || !FoxTheme.Carousel) return;
      const root = resultsList.parentElement;
      if (!root || !resultsList.children.length) return;

      this.destroyCarousel();
      this.carouselRoot = root;
      root.classList.add('swiper');
      resultsList.classList.add('swiper-wrapper');
      for (const slide of resultsList.children) slide.classList.add('swiper-slide');

      this.carousel = new FoxTheme.Carousel(root, {
        slidesPerView: 1.3,
        spaceBetween: 10,
        breakpoints: {
          768: { slidesPerView: 2.3, centerInsufficientSlides: true },
          1024: { slidesPerView: 3, centerInsufficientSlides: true }
        },
        navigation: {
          prevEl: root.querySelector('.swiper-button-prev'),
          nextEl: root.querySelector('.swiper-button-next')
        },
        loop: false,
        threshold: 2,
        grabCursor: true,
        watchOverflow: true,
        centerInsufficientSlides: false
      });
      this.carousel.init();

      const { signal } = this.abortController;
      resultsList.addEventListener(
        'focusin',
        (event) => {
          const slide = event.target instanceof Element ? event.target.closest('.swiper-slide') : null;
          const slider = this.carousel && this.carousel.slider;
          if (!slide || !slider || slider.destroyed) return;
          const index = slider.slides.indexOf(slide);
          if (index > -1) slider.slideTo(index);
        },
        { signal }
      );
    }

    destroyCarousel() {
      const slider = this.carousel && this.carousel.slider;
      if (slider && !slider.destroyed) slider.destroy(true, true);
      this.carousel = null;
      const { resultsList } = this.refs;
      if (this.carouselRoot) this.carouselRoot.classList.remove('swiper');
      this.carouselRoot = null;
      if (resultsList) {
        resultsList.classList.remove('swiper-wrapper');
        for (const slide of resultsList.children) slide.classList.remove('swiper-slide');
      }
    }

    /**
     * Heading / description (main or fallback copy) with `[question_id]` tokens resolved, plus the
     * answer summary and, after a successful email step, the discount message.
     * @param {boolean} fallback
     * @param {boolean} [empty] - The fallback list is empty too: only the heading, the "No products
     *   found" message and Retake remain.
     */
    renderResultsCopy(fallback, empty = false) {
      const { resultsHeading, resultsDescription, resultsSummary, resultsDiscount, results } = this.refs;
      const tokens = this.getTokenMap();
      const attribute = fallback ? 'data-fallback-template' : 'data-template';

      for (const element of [resultsHeading, resultsDescription]) {
        if (!element) continue;
        const template = element.getAttribute(attribute) ?? element.getAttribute('data-template') ?? '';
        element.innerHTML = applyTokens(template, tokens);
      }
      if (resultsDescription) resultsDescription.hidden = empty;

      if (resultsSummary) {
        const labels = [];
        for (const panel of this.getFlow()) {
          if (panel.dataset.showInSummary !== 'true') continue;
          const label = this.getAnswerText(panel);
          if (label) labels.push(label);
        }
        resultsSummary.textContent = labels.join(' · ');
        resultsSummary.hidden = empty || !results || results.dataset.showSummary !== 'true' || !labels.length;
      }

      // email_success: only after a real sign-up (a skipped gate shows neither this nor the code).
      if (this.refs.resultsSuccess) this.refs.resultsSuccess.hidden = !this.emailSubmitted;

      if (resultsDiscount) {
        const template = this.refs.discountTemplate;
        const show = this.emailSubmitted && Boolean(template);
        resultsDiscount.replaceChildren(...(show && template ? [template.content.cloneNode(true)] : []));
        resultsDiscount.hidden = !show;
      }
    }

    /**
     * Retake: the hidden results screen goes back to its server state (templates as written, no
     * summary or discount).
     */
    resetResultsCopy() {
      const { resultsHeading, resultsDescription, resultsSummary, resultsDiscount } = this.refs;
      for (const element of [resultsHeading, resultsDescription]) {
        if (element) element.innerHTML = element.getAttribute('data-template') ?? '';
      }
      if (resultsDescription) resultsDescription.hidden = false;
      if (resultsSummary) {
        resultsSummary.textContent = '';
        resultsSummary.hidden = true;
      }
      if (this.refs.resultsSuccess) this.refs.resultsSuccess.hidden = true;
      if (resultsDiscount) {
        resultsDiscount.replaceChildren();
        resultsDiscount.hidden = true;
      }
    }

    /** @returns {Map<string, string>} */
    getTokenMap() {
      /** @type {Map<string, string>} */
      const map = new Map();
      // Keyed by the handleized id and by the id as typed (lowercased): a `[目標]` token finds the
      // question whose ID is 目標 without a handleize on this side.
      for (const panel of this.getFlow()) {
        const label = this.getAnswerText(panel);
        if (!label) continue;
        map.set(this.getId(panel), label);
        if (panel.dataset.questionKey) map.set(panel.dataset.questionKey, label);
      }
      return map;
    }

    /**
     * The shopper-facing answer of `panel` for the summary line and `[question_id]` tokens. A "No
     * preference" answer says nothing about the product, so it yields '' (its token is removed).
     * @param {HTMLElement} panel
     * @returns {string}
     */
    getAnswerText(panel) {
      return (this.answers.get(this.getId(panel)) ?? [])
        .filter((answer) => !answer.noPreference && answer.label)
        .map((answer) => answer.label)
        .join(', ');
    }

    // Email

    /**
     * The customer form is posted NATIVELY. Shopify binds hCaptcha to every `customer` form: it
     * adds a submit listener and replaces `form.submit` with a wrapper that solves the challenge,
     * then posts. A `fetch()` skips all of that and is answered 403, so the quiz instead saves its
     * answers to sessionStorage, lets the platform post the form, and `restore()` opens the
     * results when the page comes back.
     *
     * This listener runs in the capture phase, i.e. before hCaptcha's own one. An invalid address
     * stops the submit here (hCaptcha included). A valid one is posted through ONE path:
     *   - `form.submit` replaced (hCaptcha's wrapper present): take the submit over and call it;
     *     it does not fire `submit`;
     *   - otherwise (hCaptcha loads on the input's first focus, so a submit without one finds it
     *     absent): let the event through, Shopify's own submit listener loads hCaptcha and posts,
     *     and with spam protection off the browser posts.
     * @param {SubmitEvent} event
     */
    onEmailSubmit = (event) => {
      const form = /** @type {HTMLFormElement} */ (event.currentTarget);
      const { emailInput, emailTags, emailReturnTo, email } = this.refs;
      const takeOver = () => {
        event.preventDefault();
        event.stopImmediatePropagation();
      };
      if (!emailInput) {
        takeOver();
        return;
      }

      const address = emailInput.value.trim();
      if (!EMAIL_PATTERN.test(address)) {
        takeOver();
        this.setEmailError((email && email.dataset.errorInvalid) ?? '');
        emailInput.focus();
        return;
      }
      this.setEmailError(null);
      emailInput.value = address;
      if (emailTags) emailTags.value = this.getTags().join(',');
      if (emailReturnTo) {
        emailReturnTo.value = this.getReturnUrl(form);
        emailReturnTo.disabled = false;
      }
      this.saveState();

      if (form.submit === HTMLFormElement.prototype.submit) {
        this.setEmailBusy(true);
        return;
      }

      takeOver();
      try {
        form.submit();
        this.setEmailBusy(true);
      } catch {
        // The post never left (no navigation follows): keep the shopper here with a message.
        this.clearStorage();
        this.setEmailError((email && email.dataset.errorGeneric) ?? '');
      }
    };

    /**
     * Where the post comes back to: this page, marked with this quiz's section id and aimed at its
     * form, minus the markers of an earlier post.
     * @param {HTMLFormElement} form
     * @returns {string}
     */
    getReturnUrl(form) {
      const url = new URL(window.location.href);
      for (const param of ['customer_posted', 'form_type', RETURN_PARAM]) url.searchParams.delete(param);
      url.searchParams.set(RETURN_PARAM, this.dataset.sectionId ?? '');
      url.hash = form.id;
      return `${url.pathname}${url.search}${url.hash}`;
    }

    /** @param {string | null} message */
    setEmailError(message) {
      const { emailInput, emailError } = this.refs;
      if (emailError) {
        emailError.textContent = message ?? '';
        emailError.hidden = !message;
      }
      if (message) {
        if (emailInput) emailInput.setAttribute('aria-invalid', 'true');
      } else if (emailInput) {
        emailInput.removeAttribute('aria-invalid');
      }
    }

    /** @param {boolean} busy */
    setEmailBusy(busy) {
      // Visual only: the page navigates away. Not `disabled` and no `busy` guard, so a shopper who
      // dismisses the hCaptcha challenge can simply press Submit again.
      const { emailSubmit } = this.refs;
      if (!emailSubmit) return;
      emailSubmit.classList.toggle('btn--loading', busy);
      emailSubmit.toggleAttribute('aria-busy', busy);
    }

    /**
     * The window regains focus: most often the shopper dismissed the hCaptcha challenge. Clear the
     * Submit spinner, and, only when the post was in flight and focus landed nowhere, put the
     * shopper back in the email field.
     */
    onWindowFocus = () => {
      const { emailSubmit, emailInput, email } = this.refs;
      const wasBusy = Boolean(emailSubmit && emailSubmit.classList.contains('btn--loading'));
      this.setEmailBusy(false);
      if (!wasBusy || !emailInput || !email || email.hidden) return;
      setTimeout(() => {
        if (this.abortController.signal.aborted || email.hidden) return;
        const active = document.activeElement;
        if (!active || active === document.body) emailInput.focus();
      }, 0);
    };

    /**
     * `newsletter`, the prefix, and `{prefix}-{question_id}-{answer}` per answer.
     * @returns {string[]}
     */
    getTags() {
      const prefix = handleize((this.refs.email && this.refs.email.dataset.tagPrefix) ?? '');
      const tags = ['newsletter'];
      if (prefix) tags.push(prefix);
      for (const panel of this.getFlow()) {
        for (const answer of this.answers.get(this.getId(panel)) ?? []) {
          const handle = handleize(answer.label);
          if (handle) tags.push([prefix, this.getId(panel), handle].filter(Boolean).join('-'));
        }
      }
      return [...new Set(tags)];
    }

    // Session state (native customer-form post)

    saveState() {
      try {
        const state = { answers: Array.from(this.answers.entries()) };
        window.sessionStorage.setItem(this.storageKey, JSON.stringify(state));
      } catch {
        // Storage unavailable (private mode quota): the native submit still records the customer.
      }
    }

    clearStorage() {
      try {
        window.sessionStorage.removeItem(this.storageKey);
      } catch {
        // Ignore: nothing was stored.
      }
    }

    /**
     * Back from the native customer-form post: restore the answers and open the results. Scoped to
     * THIS quiz: its own sessionStorage key, plus a return marker: our `return_to` param (when
     * Shopify honours `return_to`) or Shopify's own `customer_posted` / `form_type=customer` (when
     * it does not). A hash naming ANOTHER form on the page means that form was posted, not ours.
     *
     * `form_type=customer` without `customer_posted` is Shopify's error return; for a
     * pre-validated address that is "already subscribed", which counts as done.
     * @returns {boolean} True when the results screen was restored.
     */
    restore() {
      let raw = null;
      try {
        raw = window.sessionStorage.getItem(this.storageKey);
      } catch {
        return false;
      }
      if (!raw) return false;
      this.clearStorage();

      const params = new URLSearchParams(window.location.search);
      const sectionId = this.dataset.sectionId ?? '';
      const form = this.getForm();
      const formId = form ? form.id : '';
      const marked =
        params.get(RETURN_PARAM) === sectionId ||
        params.get('customer_posted') === 'true' ||
        params.get('form_type') === 'customer';
      const hash = window.location.hash.slice(1);
      const hashTarget = hash && hash !== formId ? document.getElementById(hash) : null;
      if (!marked || hashTarget instanceof HTMLFormElement) return false;

      try {
        const state = JSON.parse(raw);
        this.answers = new Map(state.answers ?? []);
      } catch {
        return false;
      }

      for (const panel of this.questions) {
        const values = new Set((this.answers.get(this.getId(panel)) ?? []).map((answer) => answer.value));
        for (const input of this.getInputs(panel)) input.checked = values.has(input.value);
      }

      this.cleanReturnUrl();
      this.emailSubmitted = true;
      this.showResults();
      this.dismissNewsletterDialog();
      // email_success, then the discount message, both shown on the results screen now.
      const { resultsSuccess, resultsDiscount } = this.refs;
      const spoken = [resultsSuccess, resultsDiscount]
        .filter((element) => element && !element.hidden)
        .map((element) => (element.textContent || '').replace(/\s+/g, ' ').trim());
      if (spoken.length) this.announce(spoken.join(' '));
      return true;
    }

    /** Drop the post markers, so a reload does not look like a fresh post. */
    cleanReturnUrl() {
      const url = new URL(window.location.href);
      for (const param of ['customer_posted', 'form_type', RETURN_PARAM]) url.searchParams.delete(param);
      const form = this.getForm();
      if (form && url.hash.slice(1) === form.id) url.hash = '';
      window.history.replaceState(window.history.state, '', url);
    }

    /**
     * Hyper's `newsletter-form` (theme.js) opens its alert modal (`NewsletterAlertModal-*`, a
     * `basic-modal`) for ANY customer post (`form_type=customer` in the URL or a server-rendered
     * posted alert). After OUR post, close it: now if already open, else when it opens (the modal
     * sets its `open` attribute). Focus then goes back to the results heading.
     */
    dismissNewsletterDialog() {
      const { signal } = this.abortController;
      const modals = document.querySelectorAll('basic-modal[id^="NewsletterAlertModal-"]');
      if (!modals.length) return;

      const close = (modal) => {
        if (typeof modal.hide === 'function') modal.hide();
        const { results } = this.refs;
        if (results && !results.hidden && !signal.aborted) this.focusScreen(results);
      };

      if (this.modalObserver) this.modalObserver.disconnect();
      this.modalObserver = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
          const modal = /** @type {HTMLElement} */ (mutation.target);
          if (modal.hasAttribute('open')) close(modal);
        }
      });

      for (const modal of modals) {
        if (modal.hasAttribute('open')) {
          close(modal);
        } else {
          this.modalObserver.observe(modal, { attributes: true, attributeFilter: ['open'] });
        }
      }

      // The alert only opens right after the page load: stop watching soon after.
      const observer = this.modalObserver;
      setTimeout(() => {
        observer.disconnect();
        if (this.modalObserver === observer) this.modalObserver = null;
      }, 5000);
    }

    // Theme editor

    /** @param {Event} event */
    onBlockSelect = (event) => {
      const { target } = event;
      if (!(target instanceof Node)) return;
      const { email, results } = this.refs;

      if (email && email.contains(target)) {
        this.showScreen(email, { focus: false });
      } else if (results && results.contains(target)) {
        // No fetch: the editor pre-renders preview results into the list.
        this.showScreen(results, { focus: false });
        const { resultsList } = this.refs;
        if (resultsList && resultsList.children.length && !this.carousel) this.initCarousel();
      } else {
        const panel = this.getPanelOf(/** @type {HTMLElement} */ (target));
        if (panel) this.showQuestion(panel, { focus: false });
      }
    };
  }

  customElements.define('fx-recommendation-quiz', RecommendationQuiz);
}
