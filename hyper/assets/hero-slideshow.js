// Hero slideshow (B3, HYPER-187). A slide wipes in with the image moving the other way (108.supply, D-1), the title
// comes in as the theme's headings do (theme setting `heading_animation`: letter by letter or fade up), and one
// progress animation per slide drives both the tab line and autoplay, so the two never drift apart.
if (!customElements.get('hero-slideshow')) {
  // The wipe's length in seconds and its easing (108.supply); autoplay adds the length to `autoplay_delay` after a
  // slide change.
  const WIPE_DURATION = 0.9;
  const WIPE_EASING = [0.6, 0.08, 0.02, 0.99];
  // The new slide's text starts this many seconds into a full wipe, when the slide has covered about 88 % of the
  // frame: the wipe's last 0.4 s moves it only the last few percent, and text waiting for it looked late.
  const TEXT_START = 0.5;
  // A mouse drag changes the slide past this share of the frame, or when flicked faster than this (px per ms).
  const DRAG_COMMIT = 0.07;
  const DRAG_FLICK = 0.25;
  // ... and only from this many px, so a click with an unsteady hand still opens the link.
  const DRAG_FLICK_MIN = 24;
  // After the mouse leaves the controls, autoplay waits this long (ms) before it goes on, so crossing the gap
  // between the two arrows does not restart the progress line for a moment.
  const HOVER_RESUME_DELAY = 200;
  // Letter by letter (FoxTheme.letters), the button starts FoxTheme.letters.AFTER seconds after the title's last letter,
  // while the last line is still coming in. Fade up, the title follows the subheading (TITLE_FADE_DELAY) and the
  // button follows the title 50 ms later, as motion_delay steps in the markup.
  const TITLE_FADE_DELAY = 0.1;

  class HeroSlideshow extends HTMLElement {
    constructor() {
      super();
      this.current = 0;
      this.animating = false;
      this.pauseReasons = new Set();
      this.progress = null;
      this.revealed = false;
      this.lastPointerType = '';
    }

    connectedCallback() {
      this.controller = new AbortController();
      const { signal } = this.controller;

      this.slidesWrapper = this.querySelector('.hero-slideshow__slides');
      this.slides = Array.from(this.querySelectorAll('.hero-slideshow__slide'));
      this.tabs = Array.from(this.querySelectorAll('.hero-slideshow__tab'));
      this.rooms = Array.from(this.querySelectorAll('.hero-slideshow__room'));
      this.shouldAnimate = FoxTheme.a11y.shouldAnimate();
      this.autoplayDelay = Number(this.dataset.autoplay) || 0;

      // Reduced motion (or animations off): no autoplay, instant slide changes, text shown at once.
      if (this.autoplayDelay && !this.shouldAnimate) {
        this.autoplayDelay = 0;
        this.removeAttribute('data-autoplay');
        this.slidesWrapper.setAttribute('aria-live', 'polite');
      }

      if (this.shouldAnimate) {
        if (FoxTheme.letters.enabled) this.querySelectorAll('.hero-slideshow__title').forEach((title) => FoxTheme.letters.split(title));
        this.classList.add('is-waiting');
      }

      this.initRooms(signal);
      this.initVideos(signal);

      if (this.slides.length > 1) this.initSlider(signal);

      this.observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            this.pauseReasons.delete('offscreen');
            if (!this.revealed) {
              this.revealed = true;
              this.reveal(this.slides[this.current]);
              this.startProgress();
            }
          } else {
            this.pauseReasons.add('offscreen');
          }
          this.updateAutoplay();
          this.syncVideos();
        },
        { threshold: 0.2 }
      );
      this.observer.observe(this);
    }

    disconnectedCallback() {
      this.controller?.abort();
      this.observer?.disconnect();
      this.stopProgress();
      clearTimeout(this.clickTimer);
      clearTimeout(this.hoverTimer);
      // Put back later (the editor moving a section), it starts as new: revealed again, nothing held.
      if (this.drag) {
        const from = this.slides[this.current];
        [from, from.querySelector('.hero-slideshow__media')].forEach((element) => element.style.removeProperty('transform'));
        from.classList.remove('is-leaving');
        this.clearDragTarget(this.drag);
      }
      this.classList.remove('is-dragging');
      this.revealed = false;
      this.animating = false;
      this.drag = null;
      this.suppressClick = false;
      this.pauseReasons.clear();
    }

    get isRTL() {
      return document.documentElement.dir === 'rtl' || getComputedStyle(this).direction === 'rtl';
    }

    // -- Slider controls

    initSlider(signal) {
      this.querySelector('.hero-slideshow__prev')?.addEventListener('click', () => this.previous(), { signal });
      this.querySelector('.hero-slideshow__next')?.addEventListener('click', () => this.next(), { signal });

      this.tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => this.goTo(index), { signal });
      });

      this.addEventListener('keydown', (event) => this.onKeydown(event), { signal });

      // Autoplay waits while the mouse is on something the visitor can use (the slide's button, the "In this room"
      // pill and its thumbs, a tab, an arrow), not on the image itself, or keyboard focus is in the hero
      // (STD-A11Y-12).
      const control = (node) => (node instanceof Element ? node.closest('a, button, .hero-slideshow__room') : null);
      this.addEventListener('pointerover', (event) => {
        if (event.pointerType !== 'mouse' || !control(event.target)) return;
        clearTimeout(this.hoverTimer);
        this.setPause('hover', true);
      }, { signal });
      this.addEventListener('pointerout', (event) => {
        const next = control(event.relatedTarget);
        if (!control(event.target) || (next && this.contains(next))) return;
        clearTimeout(this.hoverTimer);
        this.hoverTimer = setTimeout(() => this.setPause('hover', false), HOVER_RESUME_DELAY);
      }, { signal });
      this.addEventListener('focusin', () => {
        if (this.querySelector(':focus-visible')) this.setPause('focus', true);
      }, { signal });
      this.addEventListener('focusout', (event) => {
        if (!this.contains(event.relatedTarget)) this.setPause('focus', false);
      }, { signal });

      document.addEventListener('visibilitychange', () => this.setPause('hidden', document.hidden), { signal });

      this.initSwipe(signal);
      this.initMouseDrag(signal);
      this.initWheel(signal);

      document.addEventListener('shopify:block:select', (event) => this.onBlockSelect(event), { signal });
      document.addEventListener('shopify:block:deselect', (event) => {
        if (this.slides.some((slide) => slide.dataset.blockId === event.detail.blockId)) {
          this.setPause('editor', false);
        }
      }, { signal });
    }

    onKeydown(event) {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      if (event.target.closest('input, textarea, select')) return;

      event.preventDefault();
      // A key during a wipe or a drag is dropped, so the focus stays with the selected tab.
      if (this.animating || this.drag) return;
      const forward = (event.key === 'ArrowRight') !== this.isRTL;
      const focusTab = event.target.closest('.hero-slideshow__tab');
      const index = this.wrap(this.current + (forward ? 1 : -1));
      this.goTo(index, forward ? 1 : -1);
      if (focusTab) this.tabs[index]?.focus();
    }

    // A horizontal swipe of 10 px or more on a touch screen changes the slide; vertical scrolling is left to the
    // page (`touch-action: pan-y`), and the click a swipe ends with does not open a link.
    initSwipe(signal) {
      let start = null;

      this.slidesWrapper.addEventListener('pointerdown', (event) => {
        this.suppressClick = false;
        if (event.pointerType === 'mouse') return;
        start = { x: event.clientX, y: event.clientY };
      }, { signal });

      this.slidesWrapper.addEventListener('pointerup', (event) => {
        if (!start) return;
        const dx = event.clientX - start.x;
        const dy = event.clientY - start.y;
        start = null;
        if (Math.abs(dx) < 10 || Math.abs(dx) <= Math.abs(dy)) return;

        this.holdClick(350);
        const forward = dx < 0 !== this.isRTL;
        if (forward) this.next();
        else this.previous();
      }, { signal });

      this.slidesWrapper.addEventListener('pointercancel', () => (start = null), { signal });

      // The click a swipe or a mouse drag ends with does not open the link under it.
      this.slidesWrapper.addEventListener('click', (event) => {
        if (!this.suppressClick) return;
        this.suppressClick = false;
        event.preventDefault();
        event.stopPropagation();
      }, { capture: true, signal });
    }

    // Desktop: a mouse drag moves both slides with the pointer (the image at half speed, as in the wipe). Let go past
    // DRAG_COMMIT of the frame, or with a quick flick, and the wipe finishes from there; otherwise the slides go back.
    // A drag that starts on the "In this room" pill is left to the thumbs.
    initMouseDrag(signal) {
      let pointer = null;

      // Images and links would start the browser's own drag and swallow the pointer events.
      this.slidesWrapper.addEventListener('dragstart', (event) => event.preventDefault(), { signal });

      this.slidesWrapper.addEventListener('pointerdown', (event) => {
        if (event.pointerType !== 'mouse' || event.button !== 0) return;
        // A drag whose release never came (a system dialog took it) ends here, without changing the slide.
        if (pointer?.moved) {
          release(event, true);
          return;
        }
        if (this.animating || this.drag || event.target.closest('.hero-slideshow__room')) return;
        pointer = { id: event.pointerId, x: event.clientX, dx: 0, far: 0, moved: false, samples: [] };
      }, { signal });

      document.addEventListener('pointermove', (event) => {
        if (!pointer || event.pointerId !== pointer.id) return;
        // The button is up but its pointerup was lost.
        if (event.buttons === 0) {
          release(event, true);
          return;
        }
        const dx = event.clientX - pointer.x;
        if (!pointer.moved) {
          if (Math.abs(dx) < 6) return;
          // Autoplay or a key started a wipe while the button was held still.
          if (this.animating) {
            pointer = null;
            return;
          }
          pointer.moved = true;
          this.drag = pointer;
          this.classList.add('is-dragging');
          // The first pixels may have started selecting the title; a drag selects nothing.
          window.getSelection()?.removeAllRanges();
          this.setPause('drag', true);
          this.collapseRooms();
        }
        pointer.dx = dx;
        pointer.far = Math.max(pointer.far, Math.abs(dx));
        const now = performance.now();
        pointer.samples = pointer.samples.filter((sample) => now - sample.time < 100);
        pointer.samples.push({ x: event.clientX, time: now });
        this.dragTo(pointer);
      }, { signal });

      const release = (event, cancelled) => {
        if (!pointer || event.pointerId !== pointer.id) return;
        const done = pointer;
        pointer = null;
        if (!done.moved) return;
        if (done.far >= DRAG_FLICK_MIN) this.holdClick(50);
        this.endDrag(done, cancelled);
      };
      document.addEventListener('pointerup', (event) => release(event, false), { signal });
      document.addEventListener('pointercancel', (event) => release(event, true), { signal });
    }

    // Swallows the click a swipe or drag ends with; released after `time` ms, as some releases bring no click.
    holdClick(time) {
      this.suppressClick = true;
      clearTimeout(this.clickTimer);
      this.clickTimer = setTimeout(() => (this.suppressClick = false), time);
    }

    // Places the current slide and the one the drag reveals (dragging left reveals the slide on the right).
    dragTo(drag) {
      const width = this.slidesWrapper.offsetWidth || 1;
      const sign = drag.dx < 0 ? 1 : -1;
      const from = this.slides[this.current];

      if (sign !== drag.sign) {
        this.clearDragTarget(drag);
        drag.sign = sign;
        drag.index = this.wrap(this.current + sign * (this.isRTL ? -1 : 1));
        drag.target = this.slides[drag.index];
        drag.target.classList.add('is-entering');
        from.classList.add('is-leaving');
        if (this.shouldAnimate) this.hideText(drag.target);
      }

      const x = Math.max(-width, Math.min(width, drag.dx));
      const targetX = sign * width + x;
      from.style.transform = `translateX(${x}px)`;
      from.querySelector('.hero-slideshow__media').style.transform = `translateX(${-x / 2}px)`;
      drag.target.style.transform = `translateX(${targetX}px)`;
      drag.target.querySelector('.hero-slideshow__media').style.transform = `translateX(${-targetX / 2}px)`;
      drag.progress = Math.abs(x) / width;
    }

    clearDragTarget(drag) {
      if (!drag.target) return;
      drag.target.classList.remove('is-entering');
      drag.target.style.removeProperty('transform');
      drag.target.querySelector('.hero-slideshow__media').style.removeProperty('transform');
      drag.target = null;
    }

    async endDrag(drag, cancelled) {
      this.classList.remove('is-dragging');
      // The speed over the last 100 ms, positive along the drag: a flick counts, a flick back cancels.
      const samples = drag.samples.filter((sample) => performance.now() - sample.time < 100);
      const first = samples[0];
      const last = samples[samples.length - 1];
      const speed = first && last !== first ? (-drag.sign * (last.x - first.x)) / Math.max(1, last.time - first.time) : 0;
      const commit = !cancelled && drag.target && speed > -DRAG_FLICK && (drag.progress > DRAG_COMMIT || (speed > DRAG_FLICK && Math.abs(drag.dx) >= DRAG_FLICK_MIN));

      if (commit) {
        this.drag = null;
        this.setPause('drag', false);
        const duration = Math.max(0.35, WIPE_DURATION * (1 - drag.progress));
        await this.changeTo(drag.index, drag.sign, drag.progress, duration);
        return;
      }

      // Back to where the slides were.
      const from = this.slides[this.current];
      const target = drag.target;
      const p = drag.progress * 100;
      const sign = drag.sign;
      const options = { duration: this.shouldAnimate ? 0.4 : 0.01, easing: [0.25, 1, 0.5, 1] };
      const { animate } = FoxTheme.Motion;
      const { signal } = this.controller;
      this.animating = true;
      try {
        await Promise.all([
          animate(from, { transform: [`translateX(${-sign * p}%)`, 'translateX(0%)'] }, options).finished,
          animate(from.querySelector('.hero-slideshow__media'), { transform: [`translateX(${(sign * p) / 2}%)`, 'translateX(0%)'] }, options).finished,
          animate(target, { transform: [`translateX(${sign * (100 - p)}%)`, `translateX(${sign * 100}%)`] }, options).finished,
          animate(target.querySelector('.hero-slideshow__media'), { transform: [`translateX(${(-sign * (100 - p)) / 2}%)`, `translateX(${-sign * 50}%)`] }, options).finished
        ]);
      } catch (error) {
        // Cancelled when the section is removed; nothing to restore.
      }
      [from, from.querySelector('.hero-slideshow__media')].forEach((element) => element.style.removeProperty('transform'));
      from.classList.remove('is-leaving');
      this.clearDragTarget(drag);
      // The text hidden for the drag comes back on the slide that stays.
      target.querySelectorAll('.hero-slideshow__title, .letters__char, motion-element').forEach((element) => element.style.removeProperty('opacity'));
      // Taken out (and perhaps put back) meanwhile: the state belongs to the new start.
      if (signal.aborted) return;
      this.animating = false;
      this.drag = null;
      // Only now: a line that ran out during the way back would call next() while it is refused, and never again.
      this.setPause('drag', false);
    }

    // Desktop: Shift + mouse wheel changes the slide the way the wheel turns, one slide per turn: after a change it
    // waits for the wipe and for the wheel (or a trackpad's inertia) to rest.
    initWheel(signal) {
      let total = 0;
      let last = 0;
      let lockedUntil = 0;
      let locked = false;

      this.addEventListener('wheel', (event) => {
        if (!event.shiftKey) return;
        const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
        if (!delta) return;
        event.preventDefault();
        // Lenis (smooth scroll) does not look at preventDefault; this is its own opt-out.
        event.lenisStopPropagation = true;

        const now = performance.now();
        const rested = now - last > 150;
        if (now - last > 300) total = 0;
        last = now;
        if (locked && rested && now >= lockedUntil) locked = false;
        if (locked || this.animating || this.drag) return;

        total += delta;
        if (Math.abs(total) < 40) return;
        const forward = total > 0;
        total = 0;
        locked = true;
        lockedUntil = now + WIPE_DURATION * 1000;
        if (forward) this.next();
        else this.previous();
      }, { passive: false, signal });
    }

    onBlockSelect(event) {
      const index = this.slides.findIndex((slide) => slide.dataset.blockId === event.detail.blockId);
      if (index < 0) return;
      this.setPause('editor', true);
      this.goTo(index);
    }

    wrap(index) {
      const count = this.slides.length;
      return (index + count) % count;
    }

    next() {
      this.goTo(this.wrap(this.current + 1), 1);
    }

    previous() {
      this.goTo(this.wrap(this.current - 1), -1);
    }

    // -- Slide change

    async goTo(index, direction) {
      if (index === this.current || this.animating || this.drag) return;

      const step = direction || (index > this.current ? 1 : -1);
      // The visual direction flips in RTL: "next" comes in from the left.
      await this.changeTo(index, step * (this.isRTL ? -1 : 1));
    }

    // Moves to slide `index`, the new slide coming in from the right (`sign` 1) or the left (-1). `progress` is how far
    // a mouse drag already moved the slides (0–1 of the frame); the wipe finishes from there in `duration`.
    async changeTo(index, sign, progress = 0, duration = WIPE_DURATION) {
      const from = this.slides[this.current];
      const to = this.slides[index];
      const fromMedia = from.querySelector('.hero-slideshow__media');
      const toMedia = to.querySelector('.hero-slideshow__media');
      const { signal } = this.controller;

      this.animating = true;
      this.stopProgress();
      this.collapseRooms();
      this.current = index;
      this.updateTabs();
      this.updateBarScheme();
      // The new tab's line starts with the wipe and runs for the wipe plus `autoplay_delay`, so there is no moment
      // without a running line and the slide still stays the full delay once it is in place.
      this.startProgress(this.shouldAnimate ? duration : 0);
      this.syncVideos(from);
      let textTimer = null;
      let textShown = false;

      if (this.shouldAnimate) {
        const options = { duration, easing: progress ? [0.25, 1, 0.5, 1] : WIPE_EASING };
        const { animate } = FoxTheme.Motion;
        const p = progress * 100;

        to.classList.add('is-entering');
        from.classList.add('is-leaving');
        if (!progress) {
          this.hideText(to);
          textTimer = setTimeout(() => {
            if (signal.aborted) return;
            textShown = true;
            this.reveal(to);
          }, TEXT_START * 1000);
        }

        try {
          await Promise.all([
            animate(from, { transform: [`translateX(${-sign * p}%)`, `translateX(${-sign * 100}%)`] }, options).finished,
            animate(fromMedia, { transform: [`translateX(${(sign * p) / 2}%)`, `translateX(${sign * 50}%)`] }, options).finished,
            animate(to, { transform: [`translateX(${sign * (100 - p)}%)`, 'translateX(0%)'] }, options).finished,
            animate(toMedia, { transform: [`translateX(${(-sign * (100 - p)) / 2}%)`, 'translateX(0%)'] }, options).finished
          ]);
        } catch (error) {
          // Cancelled when the section is removed; nothing to restore.
        }
      }

      // Also after a drag with animations off, which moved the slides without a wipe.
      [from, fromMedia, to, toMedia].forEach((element) => element.style.removeProperty('transform'));
      to.classList.remove('is-entering');
      from.classList.remove('is-leaving');

      from.classList.remove('is-active');
      from.setAttribute('inert', '');
      to.classList.add('is-active');
      to.removeAttribute('inert');

      // Taken out (and perhaps put back) meanwhile: the state belongs to the new start, which reveals the slide.
      clearTimeout(textTimer);
      if (signal.aborted) return;
      this.animating = false;
      this.syncVideos();
      // A drag's wipe (and a change with animations off) shows the text once the slide is in place.
      if (!textShown) this.reveal(to);
    }

    updateTabs() {
      this.tabs.forEach((tab, index) => {
        const selected = index === this.current;
        tab.classList.toggle('is-active', selected);
        tab.setAttribute('aria-selected', selected ? 'true' : 'false');
        tab.setAttribute('tabindex', selected ? '0' : '-1');
      });
    }

    // The tabs and arrows sit outside the slides: they take the colour scheme of the slide shown.
    updateBarScheme() {
      const bar = this.querySelector('.hero-slideshow__bar');
      const scheme = this.slides[this.current].dataset.colorScheme;
      if (!bar || !scheme || bar.dataset.colorScheme === scheme) return;
      bar.classList.remove(bar.dataset.colorScheme);
      bar.classList.add(scheme);
      bar.dataset.colorScheme = scheme;
    }

    // Subheading and button fade up (motion-element) and the title comes in, once the slide is in place. The button
    // waits for the title: it starts just after the last letter does. Without a title it keeps the delay from the markup.
    reveal(slide) {
      if (!this.shouldAnimate) return;
      const buttonStart = this.playTitle(slide);
      const button = slide.querySelector('.hero-slideshow__button');
      if (button && buttonStart !== null) button.dataset.motionDelay = Math.round(buttonStart * 1000);
      slide.querySelectorAll('motion-element').forEach((element) => element.refreshAnimation());
      this.classList.remove('is-waiting');
    }

    // The incoming slide's text waits hidden during the wipe; reveal() brings it in once the slide is there.
    hideText(slide) {
      const title = slide.querySelector('.hero-slideshow__title');
      if (title && FoxTheme.letters.enabled) FoxTheme.letters.hide(title);
      else if (title) title.style.opacity = '0';
      slide.querySelectorAll('motion-element').forEach((element) => {
        element.style.opacity = '0';
      });
    }

    // Plays the title and returns when the button should start, in seconds (null without a title).
    playTitle(slide) {
      const title = slide.querySelector('.hero-slideshow__title');
      if (!title) return null;

      if (FoxTheme.letters.enabled) {
        title.style.removeProperty('opacity');
        return FoxTheme.letters.play(title).lastStart + FoxTheme.letters.AFTER;
      }
      title.style.opacity = '0';
      FoxTheme.Motion.animate(
        title,
        { opacity: [0, 1], transform: ['translateY(2.5rem)', 'translateY(0)'] },
        { duration: 0.5, easing: [0, 0, 0.3, 1], delay: TITLE_FADE_DELAY }
      );
      return TITLE_FADE_DELAY + 0.05;
    }

    // -- Autoplay: the current tab's line fills in `autoplay_delay` seconds (plus the wipe when the slide has just
    // changed), then the next slide comes in.

    startProgress(extra = 0) {
      // One timer at a time: a slide change before the first reveal (an editor selection) would start a second one.
      this.stopProgress();
      if (!this.autoplayDelay || this.slides.length < 2) return;

      const fill = this.tabs[this.current]?.querySelector('.hero-slideshow__tab-fill');
      if (!fill) return;

      this.progressFill = fill;
      this.progress = FoxTheme.Motion.animate(
        fill,
        { transform: ['scaleX(0)', 'scaleX(1)'] },
        { duration: this.autoplayDelay + extra, easing: 'linear' }
      );
      this.updateAutoplay();

      const progress = this.progress;
      progress.finished
        .then(() => {
          if (this.progress === progress && this.isConnected) this.next();
        })
        .catch(() => {});
    }

    stopProgress() {
      if (this.progress) {
        const progress = this.progress;
        this.progress = null;
        progress.cancel();
      }
      if (this.progressFill) {
        this.progressFill.style.removeProperty('transform');
        this.progressFill = null;
      }
    }

    setPause(reason, paused) {
      if (paused) this.pauseReasons.add(reason);
      else this.pauseReasons.delete(reason);
      this.updateAutoplay();
    }

    updateAutoplay() {
      if (!this.progress) return;
      if (this.pauseReasons.size) this.progress.pause();
      else this.progress.play();
    }

    // -- Video slides: only the current slide's video plays (muted, looped), while the hero is on screen. With reduced
    // motion none plays and the cover image stays, as in the theme's own `video-element`.

    initVideos(signal) {
      this.videos = this.slides.map((slide) => slide.querySelector('video-element'));
      if (!this.videos.some(Boolean)) return;

      document.addEventListener('visibilitychange', () => this.syncVideos(), { signal });
      this.addEventListener('pointerup', () => this.resumeSuspended(), { signal });
      // A player that was still loading when its slide left starts late: stop it.
      this.addEventListener('video:play', (event) => {
        // The cover stays over a YouTube / Vimeo player until it really plays (blocked or failed: for good).
        event.target.classList.add('has-played');
        if (this.videos.indexOf(event.target) !== this.current || !this.canPlayVideo) event.target.pause();
      }, { signal });
    }

    // A phone that refuses autoplay (low power mode) lets it start with the visitor's first touch on the slideshow. The
    // theme's fallback controls would lie under the slide's content.
    resumeSuspended() {
      const video = this.videos[this.current];
      if (!video?.hasAttribute('suspended') || !this.canPlayVideo) return;
      const player = video.querySelector('video');
      if (player) player.controls = false;
      video.play();
    }

    get canPlayVideo() {
      return this.revealed && !document.hidden && !this.pauseReasons.has('offscreen') && !FoxTheme.config.motionReduced;
    }

    // `leaving`: the slide on its way out, whose video runs on until the wipe ends.
    syncVideos(leaving) {
      this.videos.forEach((video, index) => {
        if (!video) return;
        if (index === this.current && this.canPlayVideo) {
          video.play?.();
          // The first play puts the player in; an iframe is only a background here, so the keyboard and screen readers
          // skip it.
          const iframe = video.querySelector('iframe');
          iframe?.setAttribute('tabindex', '-1');
          iframe?.setAttribute('aria-hidden', 'true');
        } else if (this.slides[index] !== leaving) {
          video.pause?.();
        }
      });
    }

    // -- "In this room": each thumb links to its product. Mouse: hover spreads the thumbs (CSS). Touch: the first
    // tap spreads them, a tap on a thumb while spread opens it, a tap outside the thumbs folds them (D-3).

    initRooms(signal) {
      if (!this.rooms.length) return;

      this.rooms.forEach((room) => {
        // The thumbs' images and links are not dragged out (Firefox ignores `-webkit-user-drag`).
        room.addEventListener('dragstart', (event) => event.preventDefault(), { signal });
        room.addEventListener('pointerdown', (event) => (this.lastPointerType = event.pointerType), { signal });
        room.addEventListener('click', (event) => {
          const thumb = event.target.closest('.hero-slideshow__thumb');
          if (!thumb || this.lastPointerType !== 'touch') return;
          if (room.classList.contains('is-expanded')) return;

          event.preventDefault();
          room.classList.add('is-expanded');
          this.setPause('room', true);
        }, { signal });
      });

      document.addEventListener('pointerdown', (event) => {
        const room = this.rooms.find((item) => item.classList.contains('is-expanded'));
        if (room && !room.contains(event.target)) this.collapseRooms();
      }, { signal });

    }

    collapseRooms() {
      this.rooms.forEach((room) => room.classList.remove('is-expanded'));
      this.setPause('room', false);
    }
  }

  customElements.define('hero-slideshow', HeroSlideshow);
}
