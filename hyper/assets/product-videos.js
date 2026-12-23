// Product videos block (B20)
// - product-video-modal: one video of the block, opened from its card's play button; plays on open, stops on close.
// - product-videos-slider: a carousel (with its arrows in the block heading) from 768 px when the block has more
//   videos than columns; below 768 px the swipe row stays and no carousel is built.
if (!customElements.get('product-video-modal')) {
  customElements.define(
    'product-video-modal',
    class ProductVideoModal extends BasicModal {
      get videoElement() {
        return this.querySelector('video-element');
      }

      prepareToShow() {
        // Still inside the opener's click, so the browser lets the video start
        this.videoElement?.play();
      }

      handleAfterShow() {
        // The theme's focus trap lists focusable elements by selector, and a <video> with controls is not one of them:
        // without a tabindex the trap holds only the close button and the video's controls cannot be reached by keyboard
        this.querySelector('video')?.setAttribute('tabindex', '0');
        super.handleAfterShow();
      }

      prepareToHide() {
        this.videoElement?.pause();
        // `video-element` pauses only once it is [playing]: a close before the video starts would let it start behind the modal
        this.querySelector('video')?.pause();
      }
    }
  );
}

if (!customElements.get('product-videos-slider')) {
  customElements.define(
    'product-videos-slider',
    class ProductVideosSlider extends HTMLElement {
      connectedCallback() {
        this.abortController = new AbortController();
        this.sliderInstance = null;

        // The theme's breakpoint events (STD-CSS-1), not a matchMedia of its own
        const { signal } = this.abortController;
        document.addEventListener('matchMobile', () => this.init(), { signal });
        document.addEventListener('unmatchMobile', () => this.init(), { signal });
        this.init();
      }

      disconnectedCallback() {
        this.abortController?.abort();
        this.destroySlider();
      }

      get list() {
        return this.querySelector('.product__videos-list');
      }

      get track() {
        return this.querySelector('.product__videos-grid');
      }

      init() {
        if (this.dataset.enableSlider === 'true' && !FoxTheme.config.mqlMobile) {
          this.initSlider();
        } else {
          this.destroySlider();
        }
      }

      initSlider() {
        if (this.sliderInstance || !this.list || !this.track) return;

        const columns = parseInt(this.dataset.columns, 10) || 4;
        const gap = parseFloat(window.getComputedStyle(this.list).getPropertyValue('--f-column-gap')) || 1.2;

        // Swiper clears the `style` of every slide when it is destroyed: that holds each card's ratio variables
        this.slideStyles = Array.from(this.track.querySelectorAll(':scope > li'), (slide) => [slide, slide.getAttribute('style')]);

        this.list.classList.add('swiper');
        this.track.classList.add('swiper-wrapper');
        this.track.querySelectorAll(':scope > li').forEach((slide) => slide.classList.add('swiper-slide'));

        this.sliderInstance = new FoxTheme.Carousel(this.list, {
          slidesPerView: columns,
          spaceBetween: gap * 10,
          loop: false,
          allowTouchMove: true,
          // Without it Swiper's a11y slides to any focused slide that is not the active one, so a card moves away when
          // focus returns to it (after closing its modal) or when Tab reaches it
          watchSlidesProgress: true,
          // The slides are the <li> of a <ul role="list">: Swiper's default role="group" would break that list
          a11y: { slideRole: 'listitem' },
          navigation: {
            prevEl: this.querySelector('.swiper-button-prev'),
            nextEl: this.querySelector('.swiper-button-next')
          }
        });
        this.sliderInstance.init();
      }

      destroySlider() {
        if (!this.sliderInstance) return;

        this.sliderInstance.slider.destroy();
        this.sliderInstance = null;

        this.slideStyles?.forEach(([slide, style]) => {
          if (style === null) slide.removeAttribute('style');
          else slide.setAttribute('style', style);
        });
        this.slideStyles = null;

        this.list?.classList.remove('swiper');
        this.track?.classList.remove('swiper-wrapper');
        this.track?.querySelectorAll(':scope > li').forEach((slide) => slide.classList.remove('swiper-slide'));
      }
    }
  );
}
