if (!customElements.get("password-details")) {
  class PasswordDetails extends AccordionDetails {
    constructor() {
      super();

      this.open = false;
    }

    // The login panel covers the page: opening it does not scroll the page (HYPER-277).
    get scrollsOnOpen() {
      return false;
    }
  }
  customElements.define('password-details', PasswordDetails, { extends: 'details' });
}