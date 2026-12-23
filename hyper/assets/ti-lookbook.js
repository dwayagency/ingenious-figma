/* Trovaincasso lookbook: arrows and bar of the native scroller, one open label per photo, list of the products */
if (!customElements.get('ti-lookbook')) {
  customElements.define(
    'ti-lookbook',
    class extends HTMLElement {
      connectedCallback() {
        this.abort = new AbortController();
        const { signal } = this.abort;
        this.row = this.querySelector('[data-row]');
        this.steps = [...this.querySelectorAll('[data-step]')];

        this.row.addEventListener('scroll', () => this.update(), { passive: true, signal });
        this.resize = new ResizeObserver(() => this.update());
        this.resize.observe(this.row);

        this.addEventListener('click', (event) => this.onClick(event), { signal });
        for (const type of ['pointerover', 'focusin']) {
          this.addEventListener(
            type,
            ({ target }) => {
              const dot = target.closest('[data-dot]');
              dot?.parentElement.querySelectorAll('[data-dot]').forEach((other) => other.classList.toggle('is-open', other === dot));
            },
            { signal }
          );
        }
      }

      disconnectedCallback() {
        this.abort.abort();
        this.resize.disconnect();
      }

      onClick(event) {
        const step = event.target.closest('[data-step]');
        const opener = event.target.closest('[data-open]');
        const dot = event.target.closest('[data-dot]');
        if (step) {
          const width = this.row.querySelector('li').getBoundingClientRect().width;
          this.row.scrollBy({ left: Number(step.dataset.step) * width, behavior: 'smooth' });
        } else if (opener) {
          document.getElementById(opener.dataset.open).showModal();
        } else if (dot && window.matchMedia('(max-width: 767.98px)').matches) {
          // No room for the labels on phones: the dot opens the list.
          event.preventDefault();
          dot.closest('.ti-look').querySelector('dialog').showModal();
        } else if (event.target.closest('[data-close]') || event.target.tagName === 'DIALOG') {
          event.target.closest('dialog').close();
        }
      }

      update() {
        const { scrollLeft, scrollWidth, clientWidth } = this.row;
        const room = scrollWidth - clientWidth;
        this.querySelector('[data-controls]').hidden = room < 2;
        if (room < 2) return;
        const share = clientWidth / scrollWidth;
        const bar = this.querySelector('[data-bar]');
        bar.style.width = `${share * 100}%`;
        bar.style.marginInlineStart = `${(Math.abs(scrollLeft) / room) * (1 - share) * 100}%`;
        this.steps[0].disabled = Math.abs(scrollLeft) < 2;
        this.steps[1].disabled = Math.abs(scrollLeft) > room - 2;
      }
    }
  );
}
