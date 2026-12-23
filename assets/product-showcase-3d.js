/*
 * 3D product showcase (B9).
 *
 * fx-product-showcase-3d: the poster shows until the shopper clicks (or taps) the stage or its load button, or picks
 * another variant; then the product's 3D model loads. It follows the variant picker: each variant has its own model
 * and images, taken in Liquid from its metafield foxtheme.gallery (B9 D-1) and read here from [data-showcase-data].
 * The model's state is on the element as data-model-state (idle, loading, ready, error); the load button shows it (a
 * circle in the middle of the model below 768, the "View in 3D" pill above the bar from 768; a spinner while loading)
 * and goes once the model is in. model-viewer's own prompt (a hand that wiggles the model) says how to rotate it, as
 * on the product page. A loaded model is active: drag turns it and the wheel zooms it (the page does not scroll under it). A click on it locks it again (idle,
 * is-model-locked): the model stays and turns and zooms back to its first view, the load button comes back, drag and
 * wheel no longer move it (the wheel scrolls the page), and the next click makes it active again.
 * "View in your space" (Shopify's XR script, product-model.js) opens the selected variant's model in AR.
 * fx-showcase-gallery: the gallery modal opened from the image stack (a basic-modal with a carousel, thumbnails
 * and a counter, B9 D-4).
 */
(() => {
  let modelViewerReady = null;
  // Clicks here never load the model: they open the gallery or work the options and the cart button.
  const NO_LOAD = '.showcase-3d__stack, .showcase-3d__bar > *';

  // <model-viewer> without Shopify's model viewer UI (B9 D-2). The UI feature defines the same element, so it is the
  // fallback when the plain feature cannot be loaded.
  const loadModelViewer = () => {
    if (customElements.get('model-viewer')) return Promise.resolve();
    if (modelViewerReady) return modelViewerReady;

    modelViewerReady = new Promise((resolve, reject) => {
      if (!window.Shopify?.loadFeatures) {
        reject(new Error('Shopify.loadFeatures is not available'));
        return;
      }

      const load = (name, version, onError) => {
        window.Shopify.loadFeatures([
          {
            name,
            version,
            onLoad: (errors) => {
              if (errors) {
                onError(errors);
                return;
              }
              customElements.whenDefined('model-viewer').then(resolve);
            }
          }
        ]);
      };

      load('model-viewer', '1.12', () => load('model-viewer-ui', '1.0', reject));
    }).catch((error) => {
      modelViewerReady = null;
      throw error;
    });

    return modelViewerReady;
  };

  // Defined first: the showcase hands the gallery its images as soon as it connects.
  if (!customElements.get('fx-showcase-gallery')) {
    customElements.define(
      'fx-showcase-gallery',
      class ShowcaseGallery extends HTMLElement {
        templates = [];
        needsBuild = true;
        carousel = null;

        connectedCallback() {
          // basic-modal moves itself under <body> while open: this runs again then, so it only (re)adds listeners.
          this.abortController = new AbortController();
          const { signal } = this.abortController;

          this.modal = this.closest('basic-modal');
          this.sliderEl = this.querySelector('[data-slider]');
          this.slidesEl = this.querySelector('[data-slides]');
          this.thumbsEl = this.querySelector('[data-thumbs]');
          this.counter = this.querySelector('[data-counter]');
          this.prevButton = this.querySelector('[data-prev]');
          this.nextButton = this.querySelector('[data-next]');

          this.modal?.addEventListener(
            'toggle',
            () => {
              if (this.modal.open) this.onOpen();
            },
            { signal }
          );
          this.modal?.addEventListener('keydown', (event) => this.onKeydown(event), { signal });
          this.thumbsEl?.addEventListener('click', (event) => this.onThumbClick(event), { signal });
        }

        disconnectedCallback() {
          this.abortController?.abort();
        }

        setImages(templates) {
          this.templates = templates;
          this.needsBuild = true;
          if (this.modal?.open) this.build();
        }

        onOpen() {
          if (this.needsBuild) {
            this.build();
          } else {
            this.carousel?.slider.slideTo(0, 0);
          }
        }

        build() {
          this.needsBuild = false;
          if (this.carousel?.slider && !this.carousel.slider.destroyed) this.carousel.slider.destroy(true, true);
          this.carousel = null;

          this.slidesEl.replaceChildren();
          this.thumbsEl.replaceChildren();
          this.templates.forEach((template, index) => {
            const slide = template.content.querySelector('.swiper-slide')?.cloneNode(true);
            const thumb = template.content.querySelector('.showcase-gallery__thumb')?.cloneNode(true);
            if (slide) this.slidesEl.appendChild(slide);
            if (thumb) {
              thumb.dataset.index = index;
              this.thumbsEl.appendChild(thumb);
            }
          });

          const count = this.slidesEl.children.length;
          this.classList.toggle('is-single', count < 2);

          this.carousel = new FoxTheme.Carousel(this.sliderEl, {
            slidesPerView: 1,
            spaceBetween: 10,
            speed: FoxTheme.config.motionReduced ? 0 : 400,
            navigation: { prevEl: this.prevButton, nextEl: this.nextButton },
            on: {
              slideChange: (swiper) => this.update(swiper.activeIndex)
            }
          });
          this.carousel.init();
          this.update(0);
        }

        update(index) {
          const count = this.slidesEl.children.length;
          // The photo frame follows the current photo's shape (B9 §3 modal): CSS sizes it from this ratio.
          const ratio = Number(this.slidesEl.children[index]?.dataset.ratio) || 1;
          this.style.setProperty('--slide-ratio', ratio);
          if (this.counter) {
            this.counter.textContent = (this.dataset.countTemplate || '[index] / [count]')
              .replace('[index]', index + 1)
              .replace('[count]', count);
          }
          [...this.thumbsEl.children].forEach((thumb, thumbIndex) => {
            const active = thumbIndex === index;
            thumb.classList.toggle('is-active', active);
            if (active) {
              thumb.setAttribute('aria-current', 'true');
              thumb.scrollIntoView({ block: 'nearest', inline: 'nearest' });
            } else {
              thumb.removeAttribute('aria-current');
            }
          });
        }

        onThumbClick(event) {
          const thumb = event.target.closest('.showcase-gallery__thumb');
          if (!thumb || !this.carousel) return;
          this.carousel.slider.slideTo(Number(thumb.dataset.index));
        }

        onKeydown(event) {
          if (!this.carousel || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
          const forward = (event.key === 'ArrowRight') !== FoxTheme.config.isRTL;
          if (forward) {
            this.carousel.slider.slideNext();
          } else {
            this.carousel.slider.slidePrev();
          }
        }
      }
    );
  }

  if (!customElements.get('fx-product-showcase-3d')) {
    customElements.define(
      'fx-product-showcase-3d',
      class ProductShowcase3d extends HTMLElement {
        connectedCallback() {
          this.abortController = new AbortController();

          try {
            this.data = JSON.parse(this.querySelector('[data-showcase-data]')?.textContent || '{}');
          } catch (error) {
            this.data = {};
          }
          this.data.models = this.data.models || {};
          this.data.variants = this.data.variants || {};

          this.viewer = this.querySelector('[data-viewer]');
          this.posterImage = this.querySelector('[data-poster] img');
          this.modelTemplate = this.querySelector('[data-model-template]');
          this.stage = this.querySelector('.showcase-3d__stage');
          // Two load buttons: a circle in the middle of the model below 768, the "View in 3D" pill from 768; CSS shows one.
          this.loadButtons = [...this.querySelectorAll('[data-load]')];
          this.xrButton = this.querySelector('[data-shopify-xr]');
          this.stack = this.querySelector('[data-stack]');
          this.errorText = this.querySelector('[data-model-error]');
          this.productTitle = this.querySelector('product-info')?.dataset.productTitle;
          this.modal = this.querySelector('basic-modal') || this.modal;
          this.gallery = this.modal?.querySelector('fx-showcase-gallery');
          // Inserted later (theme editor re-render), this element connects before its descendants are upgraded:
          // upgrade the gallery now so its methods exist.
          if (this.gallery) customElements.upgrade(this.gallery);

          const variantEntry = this.data.variants[this.dataset.variantId];
          this.currentModelId = variantEntry?.model || this.modelTemplate?.content.querySelector('model-viewer')?.dataset.modelId;
          this.imageIds = (variantEntry?.images || []).map(String);
          this.gallery?.setImages(this.getImageTemplates(this.imageIds));

          if (this.modelTemplate) {
            if (!this.modelViewer) this.dataset.modelState = 'idle';
            const { signal } = this.abortController;
            this.stage?.addEventListener('click', (event) => this.onStageClick(event), { signal });
            // A drag that ends on the model still fires a click: where the pointer went down tells them apart.
            this.viewer?.addEventListener(
              'pointerdown',
              (event) => {
                this.pointerStart = { x: event.clientX, y: event.clientY };
              },
              { signal }
            );
            // model-viewer zooms on the wheel; at its zoom limits the page must not scroll either.
            this.viewer?.addEventListener(
              'wheel',
              (event) => {
                if (!this.isModelActive()) return;
                event.preventDefault();
                // Lenis (smooth scroll) does not look at preventDefault; this is its own opt-out.
                event.lenisStopPropagation = true;
              },
              { signal, passive: false }
            );
          }

          this.unsubscribeVariantChange = FoxTheme.pubsub.subscribe(
            FoxTheme.pubsub.PUB_SUB_EVENTS.variantChange,
            this.onVariantChange.bind(this)
          );

          if (Shopify.designMode) {
            // Selecting another section in the editor closes the gallery, so the page is never left scroll-locked.
            document.addEventListener('shopify:section:select', () => this.modal?.hide(), {
              signal: this.abortController.signal
            });
          }
        }

        disconnectedCallback() {
          this.abortController?.abort();
          this.unsubscribeVariantChange?.();
          this.modelViewer?.remove();
          this.modelViewer = null;

          // An open gallery lives under <body> (basic-modal moves itself there): take it out with the section.
          if (this.modal && this.modal.parentElement === document.body) {
            this.modal.remove();
            document.body.classList.remove('modal-show', 'modal-showing');
          }
        }

        // The first model waits for the shopper (B9 D-2): a click on the stage, or the load button, loads it.
        // A click (not a drag) on the active model locks it; a click on the locked stage shows it again.
        onStageClick(event) {
          if (event.target.closest(NO_LOAD)) return;
          if (this.dataset.modelState === 'idle') {
            this.loadModel();
          } else if (this.isModelActive() && event.target.closest('[data-viewer]') && !this.wasDrag(event)) {
            this.lockModel();
          }
        }

        wasDrag(event) {
          if (!this.pointerStart) return false;
          return Math.hypot(event.clientX - this.pointerStart.x, event.clientY - this.pointerStart.y) > 6;
        }

        isModelActive() {
          return this.dataset.modelState === 'ready' && !!this.modelViewer && !this.classList.contains('is-model-locked');
        }

        loadModel() {
          if (this.modelViewer && this.dataset.modelState === 'idle') {
            // The load button hides once the model unlocks: a keyboard user goes on in the model.
            const fromKeyboard = this.loadButtons.some((button) => button.matches(':focus-visible'));
            this.unlockModel();
            if (fromKeyboard) this.focusModel();
            return;
          }
          if (this.modelViewer || !this.modelTemplate || this.dataset.modelState === 'loading') return;
          // A keyboard user who pressed the load button goes on in the model, which turns with the arrow keys.
          this.focusModelOnLoad = this.loadButtons.some((button) => button.matches(':focus-visible'));
          // As on the product page: a video playing elsewhere stops while the model is looked at.
          window.pauseAllMedia?.();
          this.setModelState('loading');

          loadModelViewer()
            .then(() => {
              if (!this.isConnected || this.modelViewer) return;

              const modelViewer = this.modelTemplate.content.querySelector('model-viewer').cloneNode(true);
              const model = this.data.models[this.currentModelId];
              if (model?.src) modelViewer.setAttribute('src', model.src);
              // No poster of model-viewer's own (model_viewer_tag writes one): it draws Shopify's preview image, a JPG
              // on white, above the section's poster and unblended. The section's poster stays under the canvas
              // until the model loads.
              modelViewer.removeAttribute('poster');
              // The rotate prompt (model-viewer's hand that wiggles the model, as on the product page) is a motion
              // the shopper did not ask for: off when they ask for reduced motion.
              if (FoxTheme.config.motionReduced) modelViewer.setAttribute('interaction-prompt', 'none');
              // model_viewer_tag writes the media's admin background as an inline colour; the stage's colour scheme
              // shows through instead, as in the design.
              modelViewer.style.removeProperty('background-color');
              // The model's alt is often blank or a file name: the product title names the canvas instead.
              if (this.productTitle) modelViewer.setAttribute('alt', this.productTitle);
              // The first view, to go back to when the model is locked.
              this.cameraDefaults = {
                orbit: modelViewer.getAttribute('camera-orbit') || 'auto auto auto',
                fov: modelViewer.getAttribute('field-of-view') || 'auto'
              };

              const { signal } = this.abortController;
              modelViewer.addEventListener('load', () => this.onModelLoad(), { signal });
              modelViewer.addEventListener('error', () => this.onModelError(), { signal });

              this.modelViewer = modelViewer;
              this.viewer.appendChild(modelViewer);
              // The drag smoothing model-viewer starts with (the tag's attribute, else its own default), read once it
              // is in the page and upgraded, before the lock changes it; unlocking puts it back (setModelActive).
              const decay = modelViewer.getAttribute('interpolation-decay') ?? modelViewer.interpolationDecay;
              this.cameraDefaults.decay = decay == null ? null : String(decay);
            })
            .catch(() => this.onModelError());
        }

        onModelLoad() {
          this.setModelState('ready');
          this.classList.add('is-model-loaded');
          this.setModelActive(true);
          this.classList.remove('is-model-error', 'is-model-swapping');
          if (this.errorText) this.errorText.hidden = true;
          if (this.focusModelOnLoad) {
            this.focusModelOnLoad = false;
            this.focusModel();
          }
        }

        // model-viewer keeps its focusable element in its open shadow root; the host itself takes no focus.
        focusModel() {
          const input = this.modelViewer?.shadowRoot?.querySelector('.userInput');
          (input || this.modelViewer)?.focus({ preventScroll: true });
        }

        onModelError() {
          this.setModelState('error');
          this.classList.add('is-model-error');
          this.classList.remove('is-model-loaded', 'is-model-locked', 'is-model-swapping');
          this.modelViewer?.remove();
          this.modelViewer = null;
          this.focusModelOnLoad = false;
          if (this.errorText) this.errorText.hidden = false;
        }

        // Drag and zoom only while the model is active; locked, it stays in view but the wheel scrolls the page.
        setModelActive(active) {
          this.classList.toggle('is-model-locked', !active);
          this.modelViewer?.toggleAttribute('disable-zoom', !active);
          this.modelViewer?.toggleAttribute('camera-controls', active);
          // Locked, the model takes no focus either; a click on it lands on the viewer and makes it active again.
          this.modelViewer?.toggleAttribute('inert', !active);
          // Locked, the camera eases back to the first view slowly enough to be seen (model-viewer's default, 50,
          // is a jump); active, drags follow the pointer at the value it started with again. That value is set, not
          // the attribute removed: model-viewer 1.12 then leaves the property null and drags lose their smoothing.
          const decay = active ? this.cameraDefaults?.decay : '200';
          if (decay) this.modelViewer?.setAttribute('interpolation-decay', decay);
        }

        lockModel() {
          // The locked model takes no input: the focus goes to the button that makes it active again.
          const hadFocus = this.modelViewer?.matches(':focus-within');
          this.setModelActive(false);
          this.setModelState('idle');
          if (hadFocus) this.loadButtons.find((button) => button.offsetParent)?.focus({ preventScroll: true });
          this.resetCamera();
        }

        unlockModel() {
          this.setModelState('ready');
          this.setModelActive(true);
        }

        // The camera turns and zooms back to the first view with model-viewer's own easing. model-viewer
        // only moves the camera when the property changes: it is set to where the shopper left the camera first, so
        // setting the first view after it is a change even when it was set the same way before.
        async resetCamera() {
          const modelViewer = this.modelViewer;
          if (!modelViewer || !this.cameraDefaults) return;
          modelViewer.cameraOrbit = modelViewer.getCameraOrbit().toString();
          modelViewer.fieldOfView = `${modelViewer.getFieldOfView()}deg`;
          await modelViewer.updateComplete;
          if (modelViewer !== this.modelViewer) return;
          modelViewer.cameraOrbit = this.cameraDefaults.orbit;
          modelViewer.fieldOfView = this.cameraDefaults.fov;
          // Reduced motion: straight to the first view.
          if (FoxTheme.config.motionReduced) modelViewer.jumpCameraToGoal();
        }

        setModelState(state) {
          this.dataset.modelState = state;
          this.loadButtons.forEach((button) => {
            button.setAttribute('aria-busy', state === 'loading' ? 'true' : 'false');
            // Only the waiting button is a control; the spinner it shows while loading takes no focus.
            if (state === 'idle') {
              button.removeAttribute('tabindex');
            } else {
              button.setAttribute('tabindex', '-1');
            }
          });
        }

        onVariantChange({ data: { sectionId, variant } }) {
          if (sectionId !== this.dataset.section || !variant) return;

          const entry = this.data.variants[variant.id];
          if (!entry) return;

          this.updateImages((entry.images || []).map(String));
          if (entry.model && entry.model !== this.currentModelId) this.updateModel(entry.model);
          // Picking a variant is the shopper's go-ahead: its model loads without a click.
          if (entry.model && this.dataset.modelState === 'idle') this.loadModel();
        }

        updateModel(modelId) {
          const model = this.data.models[modelId];
          if (!model) return;
          this.currentModelId = modelId;
          // Shopify's XR script reads the id when the button is clicked.
          this.xrButton?.setAttribute('data-shopify-model3d-id', modelId);

          if (this.posterImage && model.poster) {
            this.posterImage.removeAttribute('srcset');
            this.posterImage.src = model.poster;
          }

          // Not loaded yet (or failed): the model of the variant selected by then is loaded when it is.
          if (!this.modelViewer || !model.src) return;

          this.setModelState('loading');
          // model-viewer clears the old model and shows no poster while the next one loads: the section's poster
          // (its src set above) comes back until it does.
          this.classList.add('is-model-swapping');
          this.modelViewer.setAttribute('src', model.src);
        }

        updateImages(imageIds) {
          if (imageIds.join(',') === this.imageIds.join(',')) return;
          this.imageIds = imageIds;

          const templates = this.getImageTemplates(imageIds);
          this.gallery?.setImages(templates);

          if (!this.stack) return;
          this.stack.querySelectorAll('[data-stack-item]').forEach((item) => item.remove());
          templates.slice(0, 3).forEach((template) => {
            const item = template.content.querySelector('[data-stack-item]')?.cloneNode(true);
            if (item) this.stack.appendChild(item);
          });
          this.stack.hidden = templates.length === 0;
        }

        getImageTemplates(imageIds) {
          return imageIds
            .map((id) => this.querySelector(`template[data-image-template="${id}"]`))
            .filter(Boolean);
        }
      }
    );
  }
})();
