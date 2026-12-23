if (!customElements.get("footer-details")) {
  class FooterDetails extends AccordionDetails {
    constructor() {
      super();
    }

    // The footer's columns open in place, as before HYPER-277: opening one does not scroll the page.
    get scrollsOnOpen() {
      return false;
    }
    
    connectedCallback() {
      this.openDefault = this.dataset.openDefault === 'true';

      if (FoxTheme.config.mqlTablet && !this.openDefault && this.isOpen) {
        // Closed on load without the accordion animation: it measures the heights, which forced a reflow.
        this.isOpen = false;
        this.removeAttribute('open');
        this.parentElement.classList.remove('active');
        this.setAttribute('aria-expanded', 'false');
      }

      // From 1024 px the menu is always open: Enter or Space on the summary must not toggle it.
      const summary = this.querySelector('summary');
      summary?.addEventListener('keydown', (event) => {
        if (FoxTheme.config.mqlTablet) return;
        if (event.key === 'Enter' || event.key === ' ') event.preventDefault();
      });

      // An always-open heading does nothing, so it leaves the Tab order until the column can collapse.
      const syncTabStop = () => {
        if (!summary) return;
        if (FoxTheme.config.mqlTablet) {
          summary.removeAttribute('tabindex');
        } else {
          summary.setAttribute('tabindex', '-1');
        }
      };
      syncTabStop();

      document.addEventListener('matchTablet', () => {
        if (!this.openDefault) {
          this.open = false;
        } else {
          this.open = true;
        }
        syncTabStop();
      });

      document.addEventListener('unmatchTablet', () => {
        this.open = true;
        syncTabStop();
      });
    }
  }
  customElements.define('footer-details', FooterDetails, { extends: 'details' });
}