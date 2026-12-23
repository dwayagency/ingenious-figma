// B12 Shoppable video carousel: a native scroll-snap row (D-1) whose videos the section plays and pauses itself
// as each card enters and leaves the viewport (D-7), muted, never for visitors who ask for reduced motion (D-5).
if (!customElements.get('shoppable-video-carousel')) {
  customElements.define(
    'shoppable-video-carousel',
    class ShoppableVideoCarousel extends HTMLElement {
      connectedCallback() {
        this.abortController = new AbortController();
        const { signal } = this.abortController;

        this.track = this.querySelector('.shoppable-video__track');
        this.nav = this.querySelector('.shoppable-video__nav');
        this.prevButton = this.nav?.querySelector('[name="previous"]');
        this.nextButton = this.nav?.querySelector('[name="next"]');
        this.items = Array.from(this.querySelectorAll('.shoppable-video__item'));
        this.stopInView = [];

        this.items.forEach((item) => this.initItem(item, signal));

        if (this.track) {
          this.track.addEventListener('scroll', this.updateNav, { passive: true, signal });
          this.track.addEventListener('focusin', this.handleFocusIn, { signal });
          this.resizeObserver = new ResizeObserver(this.updateNav);
          this.resizeObserver.observe(this.track);
        }
        this.prevButton?.addEventListener('click', () => this.scrollByCard(-1), { signal });
        this.nextButton?.addEventListener('click', () => this.scrollByCard(1), { signal });

        if (Shopify.designMode) {
          document.addEventListener('shopify:block:select', this.handleBlockSelect, { signal });
          document.addEventListener('shopify:section:unload', this.handleSectionUnload, { signal });
        }

        this.updateNav();
      }

      disconnectedCallback() {
        this.abortController?.abort();
        this.resizeObserver?.disconnect();
        this.suspendObserver?.disconnect();
        this.stopInView.forEach((stop) => typeof stop === 'function' && stop());
        this.pauseAll();
      }

      get autoplayAllowed() {
        // D-5: only the visitor's reduced-motion preference stops autoplay, not the theme's scroll animations setting.
        // The merchant's `enable_video_autoplay` checkbox (on by default) also turns it off: a card then starts on a click.
        return !FoxTheme.config.motionReduced && this.dataset.autoplay !== 'false';
      }

      initItem(item, signal) {
        const videoElement = item.querySelector('video-element');
        if (!videoElement) return;

        const muteButton = item.querySelector('[data-action="mute"]');
        const toggleButton = item.querySelector('[data-action="toggle"]');
        const state = { videoElement, muteButton, toggleButton, paused: !this.autoplayAllowed, inView: false, muted: true };
        item.shoppableVideo = state;

        this.setToggleState(state, !state.paused);

        toggleButton?.addEventListener('click', () => this.handleToggle(state), { signal });
        muteButton?.addEventListener('click', () => this.handleMute(state), { signal });
        videoElement.addEventListener(
          'video:play',
          () => {
            // The <video> or iframe is only added on the first play (E-2): give it the sound state the button shows.
            videoElement.setMuted(state.muted);
            // A YouTube / Vimeo cover stays until the video plays (the iframe is black before that).
            videoElement.classList.add('has-played');
            this.setToggleState(state, true);
          },
          { signal }
        );
        videoElement.addEventListener(
          'video:pause',
          () => {
            // A pause the section asked for when the card left the viewport keeps the "pause" label (still autoplaying).
            if (state.paused || state.inView) this.setToggleState(state, false);
          },
          { signal }
        );

        // iOS Low Power Mode refuses play(): video-element marks itself `suspended` and shows native controls (E-6).
        this.suspendObserver = this.suspendObserver || new MutationObserver(this.handleSuspended);
        this.suspendObserver.observe(videoElement, { attributes: true, attributeFilter: ['suspended'], subtree: true });

        const stop = FoxTheme.Motion.inView(item, () => {
          state.inView = true;
          if (!state.paused) videoElement.play();

          return () => {
            state.inView = false;
            videoElement.pause();
          };
        });
        this.stopInView.push(stop);
      }

      handleToggle(state) {
        if (state.videoElement.playing) {
          state.paused = true;
          state.videoElement.pause();
          this.setToggleState(state, false);
        } else {
          state.paused = false;
          state.videoElement.play();
          this.setToggleState(state, true);
        }
      }

      handleMute(state) {
        const loaded = state.videoElement.hasAttribute('loaded');
        const muted = !state.muted;

        // D-2: unmuting one video mutes every other video of the section.
        if (!muted) {
          this.items.forEach((item) => {
            const other = item.shoppableVideo;
            if (!other || other === state) return;
            this.setMuted(other, true);
          });
        }

        this.setMuted(state, muted);

        // The first click may come before the video was loaded: load and play it so the sound can be heard.
        if (!muted && !loaded) {
          state.paused = false;
          state.videoElement.play();
        }
      }

      setMuted(state, muted) {
        state.videoElement.setMuted(muted);
        state.muteButton?.setAttribute('aria-pressed', muted ? 'true' : 'false');
        state.muted = muted;
      }

      setToggleState(state, playing) {
        const button = state.toggleButton;
        if (!button) return;
        button.classList.toggle('is-paused', !playing);
        button.setAttribute('aria-label', playing ? button.dataset.labelPause : button.dataset.labelPlay);
      }

      handleSuspended = (mutations) => {
        mutations.forEach(({ target }) => {
          const videoElement = target.closest('video-element');
          if (!videoElement || !videoElement.hasAttribute('suspended')) return;

          const video = videoElement.querySelector('video');
          if (video) video.controls = false;

          const item = videoElement.closest('.shoppable-video__item');
          const state = item?.shoppableVideo;
          if (!state) return;
          state.paused = true;
          this.setToggleState(state, false);
        });
      };

      pauseAll() {
        this.items.forEach((item) => item.shoppableVideo?.videoElement.pause());
      }

      get isOverflowing() {
        return this.track.scrollWidth - this.track.clientWidth > 1;
      }

      updateNav = () => {
        if (!this.track || !this.nav) return;

        const overflowing = this.isOverflowing;
        this.nav.hidden = !overflowing;
        this.classList.toggle('is-overflowing', overflowing);
        if (!overflowing) return;

        const max = this.track.scrollWidth - this.track.clientWidth;
        // In RTL the scroll position runs from 0 to -max.
        const position = Math.abs(this.track.scrollLeft);
        this.setArrowDisabled(this.prevButton, this.nextButton, position <= 1);
        this.setArrowDisabled(this.nextButton, this.prevButton, position >= max - 1);
      };

      // A disabled button drops keyboard focus to <body>: hand the focus to the other arrow first.
      setArrowDisabled(button, other, disabled) {
        if (disabled && document.activeElement === button && !other.disabled) other.focus({ preventScroll: true });
        button.disabled = disabled;
      }

      scrollByCard(direction) {
        const item = this.items[0];
        if (!item) return;

        const gap = parseFloat(getComputedStyle(this.track).columnGap) || 0;
        const rtl = getComputedStyle(this.track).direction === 'rtl';
        const distance = (item.offsetWidth + gap) * direction * (rtl ? -1 : 1);
        this.track.scrollBy({ left: distance, behavior: FoxTheme.config.motionReduced ? 'auto' : 'smooth' });
      }

      // Brings a card into the row sideways only: scrollIntoView would also move the page up or down.
      scrollItemIntoView(item, behavior) {
        const track = this.track.getBoundingClientRect();
        const rect = item.getBoundingClientRect();
        const pad = parseFloat(getComputedStyle(this.track).scrollPaddingLeft) || 0;
        let delta = 0;

        if (rect.left < track.left + pad) delta = rect.left - (track.left + pad);
        else if (rect.right > track.right - pad) delta = rect.right - (track.right - pad);
        if (delta) this.track.scrollBy({ left: delta, behavior });
      }

      handleFocusIn = (event) => {
        const item = event.target.closest('.shoppable-video__item');
        if (item) this.scrollItemIntoView(item, 'auto');
      };

      handleBlockSelect = (event) => {
        if (event.detail.sectionId !== this.dataset.sectionId) return;
        const item = event.target.closest('.shoppable-video__item') || event.target;
        if (!this.items.includes(item)) return;

        this.scrollItemIntoView(item, 'smooth');
        // With autoplay off (or reduced motion) selecting a block only scrolls the card in: a card plays on a click.
        const state = item.shoppableVideo;
        if (state && this.autoplayAllowed) {
          state.paused = false;
          state.videoElement.play();
        }
      };

      handleSectionUnload = (event) => {
        if (event.detail.sectionId !== this.dataset.sectionId) return;
        this.pauseAll();
      };
    }
  );
}
