/* Trovaincasso: loads the category's best sellers when the page is in another order (sections/ti-bestsellers.liquid) */
if (!customElements.get('ti-bestsellers')) {
  customElements.define(
    'ti-bestsellers',
    class extends HTMLElement {
      connectedCallback() {
        if (!this.dataset.url) return;
        this.observer = new IntersectionObserver(
          ([entry]) => {
            if (!entry.isIntersecting) return;
            this.observer.disconnect();
            this.load();
          },
          { rootMargin: '600px 0px' }
        );
        this.observer.observe(this);
      }

      disconnectedCallback() {
        this.observer?.disconnect();
      }

      async load() {
        try {
          const response = await fetch(this.dataset.url);
          const page = new DOMParser().parseFromString(await response.text(), 'text/html');
          const cards = page.querySelector('[data-cards]');
          if (!response.ok || !cards?.childElementCount) throw new Error('no best sellers');
          this.querySelector('[data-cards]').innerHTML = cards.innerHTML;
          this.removeAttribute('data-url');
        } catch {
          this.hidden = true;
        }
      }
    }
  );
}
