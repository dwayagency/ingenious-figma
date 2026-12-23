if (!customElements.get('highlight-text-image')) {
  const RTL_SCRIPT = /[\p{Script=Hebrew}\p{Script=Arabic}]/u;

  class HighLightTextImage extends HTMLElement {
    constructor() {
      super();

      this.sectionId = this.dataset.sectionId;
      this.section = this.closest(`.section-${this.sectionId}`);
      this.templates = this.section.querySelector("template").content.cloneNode(true);
      this.images = {};
      this.words = [];
      this.wordValues = [];
      this.stopScroll = null;
      this.init();
    }

    connectedCallback() {
      if (this.dataset.textAnimation !== 'scroll_fill') return;
      if (!FoxTheme.a11y.shouldAnimate() || !FoxTheme.Motion || !FoxTheme.Motion.scroll) return;

      this.splitWords();
      this.startScrollFill();
    }

    disconnectedCallback() {
      this.stopScrollFill();
    }

    init() {
      // Heading animation letter by letter: the heading's motion-element may have split this text before this element
      // was upgraded, so the `[imgN]` markers sit in the screen reader copy and the images would be built there, hidden
      // (their lazy images never load, and the motion-element waits for them forever). Put the text back first, build
      // the images, then split again.
      const motion = this.closest('motion-element');
      const wasSplit = this.unsplitLetters();

      let contentHTML = this.innerHTML
      const images = this.templates.querySelectorAll("[data-id]");

      images.forEach(image => {
        const key = image.dataset.id;
        this.images[key] = image;
      });

      // The spaces around an image are swallowed and replaced by a gap span on each side: the gap is the section's
      // `image_gap` (word-spacing on a zero-size space), so an image at the edge of a line is not pushed in.
      const gap = '<span class="highlight-text-with-image__gap"> </span>';
      contentHTML = contentHTML.replace(/\s*\[img(\d+)\]\s*/g, (match, p1) => {
        const imgIndex = `img${p1}`;
        const imageWrapper = this.images[imgIndex];
        if (imageWrapper) {
          // trim: the template's own line breaks around the image would add a space of the heading's font size.
          return gap + imageWrapper.innerHTML.trim() + gap;
        }
        return match;
      });

      this.innerHTML = contentHTML
      // Right-to-left pages only: on a left-to-right page the browser's own order is right, a Hebrew or Arabic
      // sentence included (isolated stretches would follow the page and put its first stretch on the left).
      if (getComputedStyle(this).direction === 'rtl') this.wrapRuns();

      const letters = motion?.lettersTarget;
      if (wasSplit && letters) FoxTheme.letters.hide(letters);
    }

    /**
     * Undoes `FoxTheme.letters.split` inside this element: each screen reader copy and its letters become the text
     * again. Returns whether anything was split.
     */
    unsplitLetters() {
      const visuals = new Set([...this.querySelectorAll('.letters__word')].map((word) => word.parentElement));
      visuals.forEach((visual) => {
        const hidden = visual.previousElementSibling;
        if (hidden?.classList.contains('visually-hidden')) hidden.replaceWith(hidden.textContent);
        visual.remove();
      });
      return visuals.size > 0;
    }

    /**
     * Wraps each stretch of text between two images in a `run` span, isolated (`dir="auto"`, `unicode-bidi: isolate`).
     * An image is a neutral character to the browser's bidi order: between two Latin stretches it takes their
     * direction, so on a right-to-left page a whole English sentence would read as one left-to-right block with only a
     * leading image moved to the right. Isolated, the stretches and the images follow the page direction (right to
     * left), and the words of each stretch keep their own. The span stays inline, so the text still wraps word by word
     * around the images. Only the element's own children are grouped: an image inside a tag of the merchant's text
     * stays in that tag.
     */
    wrapRuns() {
      let run = null;

      [...this.childNodes].forEach((node) => {
        const isImageOrGap =
          node.nodeType === Node.ELEMENT_NODE && node.matches('.media-wrapper, .highlight-text-with-image__gap');
        if (isImageOrGap) {
          run = null;
          return;
        }
        if (!run) {
          run = document.createElement('span');
          run.className = 'highlight-text-with-image__run';
          // Its direction from its own first letter: with the page's, the full stop of a Latin stretch on a
          // right-to-left page would move to the start of the line.
          run.dir = 'auto';
          node.before(run);
        }
        run.append(node);
      });

      // A stretch with only spaces (between two images, or before the first one) needs no span.
      this.querySelectorAll(':scope > .highlight-text-with-image__run').forEach((span) => {
        if (span.textContent.trim() === '' && !span.querySelector('*')) span.replaceWith(...span.childNodes);
      });
    }

    /**
     * Wraps each word of the heading's text in a `word` span. The text flows inline around the images, so it is cut
     * where it stands: the images (`.media-wrapper`) and the gap spans are skipped. Tags of the merchant's text are kept.
     */
    splitWords() {
      if (this.words.length) return;

      const textNodes = [];
      const walker = document.createTreeWalker(this, NodeFilter.SHOW_TEXT, {
        acceptNode: (node) =>
          node.parentElement && node.parentElement.closest('.media-wrapper, .highlight-text-with-image__gap')
            ? NodeFilter.FILTER_REJECT
            : NodeFilter.FILTER_ACCEPT
      });
      while (walker.nextNode()) textNodes.push(walker.currentNode);

      textNodes.forEach((textNode) => {
        const fragment = document.createDocumentFragment();
        this.tokenize(textNode.nodeValue).forEach((token) => {
          if (!token.isWord) {
            fragment.append(token.text);
            return;
          }
          const word = document.createElement('span');
          word.className = 'highlight-text-with-image__word';
          // A Hebrew or Arabic word is read right to left, so it fills from the right even on a left-to-right page.
          // A class, not `dir="rtl"`: a `dir` on each word isolates it and reverses the order of a run of such words.
          if (RTL_SCRIPT.test(token.text)) word.classList.add('highlight-text-with-image__word--rtl');
          word.textContent = token.text;
          fragment.append(word);
          this.words.push(word);
        });
        textNode.replaceWith(fragment);
      });
    }

    /**
     * Cuts a text into words and the spaces between them. Punctuation stays with its word. Languages that do not
     * put spaces between words (Japanese, Chinese) use Intl.Segmenter; without it a stretch with no space is one word.
     */
    tokenize(text) {
      const tokens = [];

      if (!window.Intl || !Intl.Segmenter) {
        text.split(/(\s+)/).forEach((part) => {
          if (part !== '') tokens.push({ text: part, isWord: !/^\s+$/.test(part) });
        });
        return tokens;
      }

      const segmenter = new Intl.Segmenter(document.documentElement.lang || undefined, { granularity: 'word' });
      let current = null;
      const closeWord = () => {
        if (current) tokens.push({ text: current.text, isWord: true });
        current = null;
      };

      for (const { segment, isWordLike } of segmenter.segment(text)) {
        if (/^\s+$/.test(segment)) {
          closeWord();
          tokens.push({ text: segment, isWord: false });
        } else if (isWordLike) {
          if (current && current.hasWord) closeWord();
          current = current || { text: '', hasWord: false };
          current.text += segment;
          current.hasWord = true;
        } else {
          current = current || { text: '', hasWord: false };
          current.text += segment;
        }
      }
      closeWord();

      return tokens;
    }

    /**
     * One progress for the whole heading: 0 when its top edge is at 80 % of the viewport height, 1 when its bottom
     * edge is at 30 %. Word i of N takes the slice of that progress from i / N to (i + 1) / N.
     */
    startScrollFill() {
      if (this.stopScroll || !this.words.length) return;

      this.wordValues = this.words.map(() => -1);
      this.stopScroll = FoxTheme.Motion.scroll((info) => this.fill(info.y.progress), {
        target: this.parentElement,
        offset: ['start 0.8', 'end 0.3']
      });
    }

    stopScrollFill() {
      if (this.stopScroll) {
        this.stopScroll();
        this.stopScroll = null;
      }
    }

    fill(progress) {
      // A heading near the end of the page can never reach the 30 % line. Its progress is stretched so that the
      // highest it can reach at the bottom of the page becomes 1: complete at the end, with no jump on the way.
      const viewport = window.innerHeight;
      const rect = this.parentElement.getBoundingClientRect();
      const left = Math.max(0, document.documentElement.scrollHeight - viewport - window.scrollY);
      const reachable = (viewport * 0.8 - (rect.top - left)) / (viewport * 0.5 + rect.height);
      const atPageEnd = left <= 1;

      // At the very end of the page the heading is complete whatever `reachable` says: Motion's progress and the live
      // rect differ by a sub-pixel, so `progress / reachable` would stop just under 1.
      let value = progress;
      if (atPageEnd) value = 1;
      else if (reachable < 1 && reachable > 0.05) value = progress / reachable;

      const total = Math.min(1, value) * this.words.length;

      this.words.forEach((word, index) => {
        const value = Math.round(Math.min(1, Math.max(0, total - index)) * 1000) / 1000;
        if (value === this.wordValues[index]) return;

        this.wordValues[index] = value;
        word.style.setProperty('--p', value);
      });
    }
  }
  customElements.define('highlight-text-image', HighLightTextImage);
}
