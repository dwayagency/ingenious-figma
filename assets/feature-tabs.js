// Feature tabs (B8): Shopify gives a section no title or icon of the theme blocks inside it,
// so each tab panel carries them (`data-tab-title`, a `<template data-tab-icon>`) and this element fills the pills.
if (!customElements.get('feature-tabs')) {
  class FeatureTabs extends HTMLElement {
    connectedCallback() {
      this.fillPills();
    }

    fillPills() {
      const pills = this.querySelectorAll('[role="tab"]');
      const panels = this.querySelectorAll('[role="tabpanel"]');
      const fallback = this.dataset.fallback || 'Tab __NUMBER__';

      pills.forEach((pill, index) => {
        const panel = panels[index];
        if (!panel) return;

        const title = (panel.dataset.tabTitle || '').trim() || fallback.replace('__NUMBER__', index + 1);
        const text = pill.querySelector('.btn__text');
        if (text) text.textContent = title;

        const template = panel.querySelector(':scope > template[data-tab-icon]');
        const icon = pill.querySelector('.btn__icon');
        if (icon && template && template.innerHTML.trim()) {
          icon.innerHTML = template.innerHTML;
          icon.hidden = false;
        }
      });

      this.dataset.ready = 'true';
    }
  }

  customElements.define('feature-tabs', FeatureTabs);
}
