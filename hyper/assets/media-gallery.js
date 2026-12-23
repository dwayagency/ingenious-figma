if (!customElements.get('media-gallery')) {
  customElements.define(
    'media-gallery',
    class MediaGallery extends HTMLElement {
      constructor() {
        super();

        this.selectors = {
          viewer: '[id^="GalleryViewer"]',
          thumbnails: '[id^="GalleryThumbnails"]',
          mediaList: '[id^="Slider-Gallery"]',
          mediaItems: ['.product__media-item']
        };

        this.initialized = false;
        this.sliderInstance = false;
        this.thumbsInstance = false;
      }

      connectedCallback() {
        FoxTheme.Motion.inView(this, this.init.bind(this));
      }

      init() {
        if (this.initialized === true) return;

        this.elements = window.FoxTheme.utils.queryDomNodes(this.selectors, this);
        this.mediaLayout = this.dataset.mediaLayout;
        this.onlyImage = this.dataset.onlyImage === 'true';
        this.enableDesktopSlider = this.dataset.enableDesktopSlider === 'true';
        this.enableMobileThumbnails = this.dataset.enableMobileThumbnails === 'true';
        this.enableImageZoom = this.dataset.enableImageZoom === 'true';
        this.controlsOverlay = this.dataset.controlsOverlay === 'true';
        this.autoHeight = this.dataset.autoHeight !== 'false';
        this.context = this.dataset.context;
        this.setSliderOptions();

        const mql = window.matchMedia(FoxTheme.config.mediaQueryMobile);
        mql.onchange = this.updateMediaLayout.bind(this);
        this.updateMediaLayout();

        if (this.enableImageZoom) {
          this.initImageZoom();
        }

        this.initialized = true;
      }

      setSliderOptions() {
        const mediaItemGap = parseInt(this.dataset.mediaItemGap);
        const mediaItemGapMobile = parseInt(this.dataset.mediaItemGapMobile);

        this.sliderOptions = {
          init: false,
          slidesPerView: this.enableMobileThumbnails ? 1 : 'auto',
          spaceBetween: mediaItemGapMobile,
          loop: false,
          grabCursor: true,
          allowTouchMove: true,
          autoHeight: this.autoHeight,
          breakpoints: {
            768: {
              spaceBetween: mediaItemGap
            }
          },
          navigation: {
            nextEl: this.querySelector('.swiper-button-next'),
            prevEl: this.querySelector('.swiper-button-prev')
          },
          pagination: {
            el: this.querySelector('.swiper-pagination'),
            clickable: true,
            type: 'fraction'
          },
          threshold: 2
        };

        if (this.controlsOverlay) {
          // The visible "n / total" counter is aria-hidden and GalleryStatus announces the position (see
          // announcePosition), so Swiper's own "Previous / Next slide" notifications would be a second voice.
          this.sliderOptions.a11y = {
            prevSlideMessage: '',
            nextSlideMessage: '',
            firstSlideMessage: '',
            lastSlideMessage: ''
          };
          // Swiper writes those messages into the arrows' aria-label at init: put the labels from the markup back
          // (handleSliderAfterInit).
          this.navLabels = {
            prev: this.sliderOptions.navigation.prevEl?.getAttribute('aria-label'),
            next: this.sliderOptions.navigation.nextEl?.getAttribute('aria-label')
          };
        }

        this.thumbsOptions = {
          slidesPerView: 4,
          spaceBetween: mediaItemGapMobile,
          loop: false,
          freeMode: true,
          watchSlidesProgress: true,
          threshold: 2,
          // One breakpoints object (a second `breakpoints` key used to replace this one and drop the 461px
          // rule). Every breakpoint sets its full values: Swiper merges a breakpoint into the current params,
          // so a value left out keeps whatever the previous breakpoint set and depends on the resize history.
          breakpoints: {
            461: {
              slidesPerView: 5,
              spaceBetween: mediaItemGapMobile,
              direction: 'horizontal'
            },
            768: {
              slidesPerView: 5,
              spaceBetween: mediaItemGap
            }
          }
        };

        switch (this.mediaLayout) {
          case 'vertical-carousel':
            this.thumbsOptions.breakpoints = {
              ...this.thumbsOptions.breakpoints,
              768: {
                direction: 'vertical',
                slidesPerView: 'auto',
                spaceBetween: mediaItemGap
              }
            };
            break;
          case 'carousel':
            this.thumbsOptions.breakpoints = {
              ...this.thumbsOptions.breakpoints,
              1536: {
                slidesPerView: 7,
                spaceBetween: mediaItemGap
              }
            };
            break;
        }
      }

      updateMediaLayout() {
        if (FoxTheme.config.mqlMobile) {
          this.initSlider();
        } else {
          if (this.enableDesktopSlider) {
            this.initSlider();
          } else {
            this.destroySlider();
          }
        }
      }

      initSlider() {
        if (typeof this.sliderInstance !== 'object') {
          if ((this.enableDesktopSlider || this.enableMobileThumbnails) && this.elements.thumbnails) {
            this.thumbsInstance = new window.FoxTheme.Carousel(this.elements.thumbnails, this.thumbsOptions);
            this.thumbsInstance.init();

            this.sliderOptions.thumbs = {
              swiper: this.thumbsInstance.slider,
              autoScrollOffset: 2
            };
          }

          this.sliderInstance = new window.FoxTheme.Carousel(this.elements.viewer, this.sliderOptions, [
            FoxTheme.Swiper.Thumbs
          ]);
          this.sliderInstance.init();

          this.handleSliderAfterInit();
          this.handleSlideChange();
          this.handleSlidesFocus();

          this.sliderInstance.slider.init();
        }
      }

      destroySlider() {
        if (typeof this.sliderInstance === 'object') {
          // Stacked media (desktop) are all in view: every one takes Tab again.
          Array.from(this.sliderInstance.slider.slides).forEach((slide) => (slide.inert = false));
          this.sliderInstance.slider.destroy();
          this.sliderInstance = false;
        }
        // initSlider() creates the thumbnails with the viewer: destroy them together, or the next
        // initSlider() stacks a second Swiper on the same thumbnails.
        if (typeof this.thumbsInstance === 'object') {
          this.thumbsInstance.slider.destroy();
          this.thumbsInstance = false;
        }
      }

      initThumbsSlider() {
        if (typeof this.thumbsInstance !== 'object') {
          this.thumbsInstance = new window.FoxTheme.Carousel(this.selectors.thumbnails, this.thumbsOptions);
          this.thumbsInstance.init();
        }
      }

      // One PhotoSwipe dataSource entry for a given `.product__media-item`.
      buildZoomEntry(media) {
        const { mediaType, mediaIndex, src, pswpWidth, pswpHeight } = media.dataset;

        let source = {
          id: mediaIndex,
          mediaType: mediaType
        };

        switch (mediaType) {
          case 'model':
          case 'video':
          case 'external_video':
            const htmlTag = mediaType === 'model' ? 'product-model' : 'video-element';

            source = {
              ...source,
              html: `<div class="pswp__item--${mediaType}">${media.querySelector(htmlTag).outerHTML}</div>`
            };
            break;
          default: // Image.
            source = {
              ...source,
              src: src,
              width: pswpWidth,
              height: pswpHeight
            };
            break;
        }

        return source;
      }

      initImageZoom() {
        const allMedia = [...this.querySelectorAll('.product__media-item:not(.swiper-slide-duplicate)')];
        const dataSource = allMedia.map((media) => this.buildZoomEntry(media));
        this.zoomDataSource = dataSource;

        this.lightbox = new window.FoxTheme.PhotoSwipeLightbox({
          dataSource: dataSource,
          pswpModule: window.FoxTheme.PhotoSwipe,
          bgOpacity: 1,
          arrowPrev: false,
          arrowNext: false,
          zoom: false,
          close: false,
          counter: false,
          preloader: false,
          // Don't restore focus to the opener thumbnail on close. The opener lives
          // inside the slide it was opened from, so when the tab is re-activated the
          // browser re-focuses (and scrolls) that element into view, hijacking the
          // swiper back to the opening index. Keeping focus off it prevents the jump.
          returnFocus: false
        });

        this.lightbox.addFilter('thumbEl', (thumbEl, { id }, index) => {
          return this.querySelector(`.product__media-item[data-media-index="${id}"] img`) || thumbEl;
        });

        this.lightbox.addFilter('placeholderSrc', (placeholderSrc, { data }) => {
          if (data.src) {
            return data.src;
          }
          return placeholderSrc;
        });

        this.lightbox.on('change', () => {
          window.pauseAllMedia(this);
          const { currIndex } = this.lightbox?.pswp;
          const slider = this.sliderInstance?.slider;
          if (slider) {
            slider.slideTo(currIndex, 0, false);
            // slideTo without callbacks fires no transitionEnd: the media now in view takes Tab.
            this.updateSlidesFocus(slider);
          }
        });

        this.lightbox.on('destroy', () => {
          const { currIndex } = this.lightbox?.pswp;
          this.returnFocusFromLightbox(currIndex);
          if (!this.sliderInstance && currIndex !== null) {
            const target = this.elements.mediaItems?.find((item) => Number(item.dataset.mediaIndex) === currIndex);
            if (target) {
              requestAnimationFrame(() => {
                const rect = target.getBoundingClientRect();
                const inView = rect.top >= 0 && rect.bottom <= window.innerHeight;
                if (!inView) {
                  target.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
              });
            }
          }
        });

        // Keep Tab inside the open lightbox (a modal): it is the last thing in <body>, so Tab past its last control
        // left the page for the browser's own toolbar. Tab cycles through its controls and the current slide only
        // (the slides beside it are in the DOM, off screen). Through PhotoSwipe's own keydown event: preventing it
        // stops PhotoSwipe's Tab handling, which moves the focus back to the lightbox on the first press.
        this.lightbox.on('keydown', (pswpEvent) => {
          if (this.cycleLightboxFocus(pswpEvent.originalEvent, this.lightbox?.pswp)) pswpEvent.preventDefault();
        });

        this.lightbox.on('pointerDown', (e) => {
          if (this.lightbox?.pswp?.currSlide?.data?.mediaType != 'image') {
            e.preventDefault();
          }
        });

        this.lightbox.on('uiRegister', () => {
          const lightboxUI = this.lightbox?.pswp?.ui;

          if (!lightboxUI) return;

          if (!this.onlyImage) {
            lightboxUI.registerElement({
              name: 'next',
              // The theme's keyboard ring; className replaces PhotoSwipe's own pswp__button--<name>, so it is kept.
              className: 'pswp__button--next focus-visible--outline',
              ariaLabel: 'Next slide',
              order: 3,
              isButton: true,
              html: '<svg class="pswp-icon-next flip-x" viewBox="0 0 100 100"><path d="M 10,50 L 60,100 L 65,90 L 25,50  L 65,10 L 60,0 Z"></path></svg>',
              onClick: (event, el) => {
                this.lightbox?.pswp?.next();
              }
            });
            lightboxUI.registerElement({
              name: 'prev',
              // The theme's keyboard ring; className replaces PhotoSwipe's own pswp__button--<name>, so it is kept.
              className: 'pswp__button--prev focus-visible--outline',
              ariaLabel: 'Previous slide',
              order: 1,
              isButton: true,
              html: '<svg class="pswp-icon-prev rtl-flip-x" viewBox="0 0 100 100"><path d="M 10,50 L 60,100 L 65,90 L 25,50  L 65,10 L 60,0 Z"></path></svg>',
              onClick: (event, el) => {
                this.lightbox?.pswp?.prev();
              }
            });
          }
          lightboxUI.registerElement({
            name: 'close-zoom',
            className: 'pswp__button--close-zoom focus-visible--outline',
            ariaLabel: 'Close zoom image',
            order: 2,
            isButton: true,
            html: '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" role="presentation" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>',
            onClick: (event, el) => {
              this.lightbox?.pswp?.close();
            }
          });
        });

        this.lightbox.init();

        FoxTheme.utils.addEventDelegate({
          selector: '.js-photoswipe--zoom',
          context: this,
          handler: (e, media) => {
            if (media.dataset?.mediaType === 'image') {
              const index = Number(media.dataset.mediaIndex) || 0;
              this.lightbox.loadAndOpen(index);
            }
          }
        });
      }

      handleSliderAfterInit() {
        this.sliderInstance.slider.on('afterInit', (swiper) => {
          const { slides, activeIndex } = swiper;

          if (this.controlsOverlay && this.navLabels) {
            if (this.navLabels.prev) swiper.navigation.prevEl?.setAttribute('aria-label', this.navLabels.prev);
            if (this.navLabels.next) swiper.navigation.nextEl?.setAttribute('aria-label', this.navLabels.next);
          }

          if (slides[activeIndex]) {
            const isModelMediaType = slides[activeIndex].dataset.mediaType === 'model';
            this.toggleSliderDraggableState(!isModelMediaType);
          }
        });
      }

      handleSlideChange() {
        this.sliderInstance.slider.on('realIndexChange', (swiper) => {
          const { slides, activeIndex, thumbs } = swiper;

          if (thumbs.swiper) {
            thumbs.swiper.slideTo(activeIndex);
          }

          this.announcePosition(swiper);

          if (slides[activeIndex]) {
            this.playActiveMedia(slides[activeIndex]);

            const isModelMediaType = slides[activeIndex].dataset.mediaType === 'model';
            this.toggleSliderDraggableState(!isModelMediaType);
          }
        });
      }

      // Closing the lightbox (Escape, the close button) gives the focus back to the zoom button of the media it was
      // showing, not to the one it was opened from (PhotoSwipe's returnFocus, off): that one may be on another
      // slide, and focusing it would slide the gallery back. preventScroll: the gallery is already on that media (the
      // 'change' handler), and stacked media scroll into view in the 'destroy' handler.
      returnFocusFromLightbox(currIndex) {
        const entry = this.zoomDataSource?.[currIndex];
        if (!entry) return;

        const button = this.querySelector(
          `.product__media-item[data-media-index="${entry.id}"] .product__media-zoom, .product__media-item[data-media-index="${entry.id}"] .js-photoswipe--zoom`
        );
        if (button && !button.closest('[inert]')) button.focus({ preventScroll: true });
      }

      cycleLightboxFocus(event, pswp) {
        if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey || !pswp?.element) return false;

        const currentSlide = pswp.currSlide?.holderElement;
        const focusable = FoxTheme.a11y.getFocusableElements(pswp.element).filter((element) => {
          const slide = element.closest('.pswp__item');
          return (!slide || slide === currentSlide) && element.getClientRects().length > 0 && !element.closest('[inert]');
        });
        if (!focusable.length) return false;

        const index = focusable.indexOf(document.activeElement);
        const last = focusable.length - 1;
        let target;
        if (event.shiftKey) target = index <= 0 ? last : index - 1;
        else target = index === -1 || index === last ? 0 : index + 1;

        event.preventDefault();
        focusable[target].focus();
        return true;
      }

      // Keyboard: only the media fully in view take Tab, so Tab goes from them to the arrows and on to the product
      // info instead of through every media of the gallery. The arrows bring the next media into view, and it takes
      // Tab then. Updated once a move has ended (and after a resize), not on every frame of a drag.
      handleSlidesFocus() {
        const update = (swiper) => this.updateSlidesFocus(swiper);
        ['afterInit', 'transitionEnd', 'resize', 'slidesLengthChange', 'breakpoint'].forEach((event) =>
          this.sliderInstance.slider.on(event, update)
        );
      }

      updateSlidesFocus(swiper) {
        const slides = Array.from(swiper.slides || []);
        const { activeIndex, el } = swiper;
        if (!slides.length || !el) return;

        const frame = el.getBoundingClientRect();
        const inView = (slide) => {
          const rect = slide.getBoundingClientRect();
          return rect.left >= frame.left - 1 && rect.right <= frame.right + 1;
        };
        let visible = slides.map(inView);
        // A slide wider than the frame is never fully in view: the active one takes Tab then.
        if (!visible.some(Boolean)) visible = slides.map((slide, index) => index === activeIndex);

        // Focus inside a slide that leaves the view (a swipe, a variant change) would fall to <body>: hand it to
        // an arrow first.
        const focused = slides.findIndex((slide, index) => !visible[index] && slide.contains(document.activeElement));
        if (focused !== -1) {
          const { nextEl, prevEl } = swiper.navigation || {};
          const arrow = [nextEl, prevEl].find(
            (button) => button instanceof HTMLElement && !button.disabled && button.offsetParent !== null
          );
          if (arrow) arrow.focus({ preventScroll: true });
        }

        slides.forEach((slide, index) => {
          slide.inert = !visible[index];
        });
      }

      // The one screen reader announcement of the position, "2 / 6", when the overlay counter is shown.
      announcePosition(swiper) {
        if (!this.controlsOverlay) return;

        const status = this.querySelector('[id^="GalleryStatus"]');
        if (status) status.textContent = `${swiper.realIndex + 1} / ${swiper.slides.length}`;
      }

      toggleSliderDraggableState(isDraggable) {
        if (this.sliderInstance.slider.allowTouchMove !== isDraggable) {
          this.sliderInstance.slider.allowTouchMove = isDraggable;
        }
      }

      playActiveMedia(selected) {
        const deferredMedia = selected.querySelector('product-model');
        if (deferredMedia) deferredMedia.loadContent(false);
      }

      setActiveMedia(variant) {
        if (!variant) return;

        let featuredMedia = variant.featured_media;

        if (!featuredMedia && variant.featured_image) {
          featuredMedia = {
            id: variant.featured_image.id,
            position: variant.featured_image.position || 0,
            media_type: 'image'
          };
        }

        if (!featuredMedia) return;

        if (this.sliderInstance.slider) {
          const mediaItems = this.elements?.mediaItems?.length
            ? this.elements.mediaItems
            : Array.from(this.querySelectorAll(this.selectors.mediaItems[0]));
          const slideIndex = mediaItems.findIndex(
            (media) => String(media.dataset.mediaId) === String(featuredMedia.id)
          );

          if (slideIndex >= 0) {
            this.sliderInstance.slider.slideTo(slideIndex, 0, false);
            this.updateSlidesFocus(this.sliderInstance.slider);
            return;
          }

          const fallbackIndex = (featuredMedia.position || 1) - 1;
          if (fallbackIndex >= 0) {
            this.sliderInstance.slider.slideTo(fallbackIndex, 0, false);
            this.updateSlidesFocus(this.sliderInstance.slider);
          }
        } else {
          this.sortMediaItems(variant, featuredMedia);
        }
      }

      sortMediaItems(variant, featuredMedia) {
        if (!featuredMedia) {
          featuredMedia =
            variant.featured_media ||
            (variant.featured_image
              ? {
                  id: variant.featured_image.id,
                  position: variant.featured_image.position || 0,
                  media_type: 'image'
                }
              : null);
        }

        if (!featuredMedia) return;

        let newMedias = this.elements.mediaItems;

        // Reset ordering.
        newMedias.sort(function (a, b) {
          return a.dataset.mediaIndex - b.dataset.mediaIndex;
        });

        newMedias.some((media, index) => {
          if (media.dataset.mediaId == featuredMedia.id) {
            const [element] = newMedias.splice(index, 1);
            newMedias.unshift(element);
            return true;
          }
        });

        this.elements.mediaList.innerHTML = '';
        newMedias.forEach((media) => {
          this.elements.mediaList.appendChild(media);
        });

        if (!FoxTheme.config.mqlMobile && this.context !== 'quickview') {
          const selectedMedia = this.querySelector(`[data-media-id="${featuredMedia.id}"]`);
          if (selectedMedia) {
            window.scrollTo({ top: selectedMedia.offsetTop, behavior: 'smooth' });
          }
        }
      }
    }
  );
}
