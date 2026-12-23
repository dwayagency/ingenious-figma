/* Trovaincasso: "Promo della settimana": days left, progress bar, end, copy code */
if (!customElements.get('ti-week-promo')) {
  customElements.define(
    'ti-week-promo',
    class extends HTMLElement {
      connectedCallback() {
        const end = this.dataset.end ? new Date(this.dataset.end * 1000) : null;
        if (end && !Number.isNaN(end.getTime())) {
          const now = new Date();
          // The page may be cached: the promo also ends in the browser.
          if (now >= end) {
            this.closest('.shopify-section').hidden = true;
            return;
          }
          const midnight = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
          const days = Math.round((midnight(end) - midnight(now)) / 86400000);
          const left = this.querySelector('[data-left]');
          if (days === 0) left.textContent = left.dataset.today;
          else left.textContent = (days === 1 ? left.dataset.one : left.dataset.other).replace('%n', days);

          const bar = this.querySelector('.ti-week__bar > span');
          const start = new Date(this.dataset.start * 1000);
          if (bar) {
            const share = (now - start) / (end - start);
            if (share >= 0 && share <= 1) bar.style.width = `${share * 100}%`;
            else bar.parentElement.hidden = true;
          }
        }

        this.addEventListener('click', async (event) => {
          const button = event.target.closest('[data-copy]');
          if (!button) return;
          try {
            await navigator.clipboard.writeText(button.dataset.copy);
            const label = button.textContent;
            button.textContent = button.dataset.done;
            setTimeout(() => (button.textContent = label), 2000);
          } catch {
            window.getSelection().selectAllChildren(button.previousElementSibling);
          }
        });
      }
    }
  );
}

/* "Cosa dicono i clienti": the review in the middle is the lit one */
if (!customElements.get('ti-reviews')) {
  customElements.define(
    'ti-reviews',
    class extends HTMLElement {
      connectedCallback() {
        this.row = this.querySelector('[data-row]');
        this.items = [...this.row.children];
        if (this.items.length < 2) return this.items[0]?.classList.add('is-active');
        this.querySelector('[data-controls]').hidden = false;
        this.watcher = new IntersectionObserver(
          (entries) => entries.forEach(({ target, isIntersecting }) => target.classList.toggle('is-active', isIntersecting)),
          { root: this.row, rootMargin: '0px -49% 0px -49%' }
        );
        this.items.forEach((item) => this.watcher.observe(item));
        this.go(1, 'instant');
        this.addEventListener('click', ({ target }) => {
          const step = target.closest('[data-step]');
          if (!step) return;
          const now = this.items.findIndex((item) => item.classList.contains('is-active'));
          this.go((now + Number(step.dataset.step) + this.items.length) % this.items.length, 'smooth');
        });
      }

      disconnectedCallback() {
        this.watcher?.disconnect();
      }

      go(index, behavior) {
        const item = this.items[index];
        this.row.scrollTo({ left: item.offsetLeft - (this.row.clientWidth - item.clientWidth) / 2, behavior });
      }
    }
  );
}
