/* Trovaincasso: keeps the "Scegli per" shortcuts of the category banner in step with the filters.
   When a filter changes, Hyper renders only the product grid section and publishes its HTML (`facetUpdate`): the fresh
   shortcuts are in its <template id="TiShortcutsSource">. See snippets/ti-filter-shortcuts.liquid. */
class TiShortcuts extends HTMLElement {
  connectedCallback() {
    this.unsubscribe = FoxTheme.pubsub.subscribe(FoxTheme.pubsub.PUB_SUB_EVENTS.facetUpdate, ({ responseText }) => {
      const source = new DOMParser().parseFromString(responseText, 'text/html').getElementById('TiShortcutsSource');
      if (source) this.update(source.innerHTML);
    });
  }

  disconnectedCallback() {
    this.unsubscribe?.();
  }

  update(html) {
    const body = this.querySelector('[data-shortcuts]');
    const focusedKey = body.contains(document.activeElement) ? document.activeElement.dataset.key : null;

    body.innerHTML = html;
    this.hidden = body.childElementCount === 0;

    if (focusedKey) {
      [...body.querySelectorAll('[data-key]')].find((chip) => chip.dataset.key === focusedKey)?.focus({ preventScroll: true });
    }
  }
}

if (!customElements.get('ti-shortcuts')) customElements.define('ti-shortcuts', TiShortcuts);
