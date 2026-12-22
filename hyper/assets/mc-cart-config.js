/**
 * MisterCucina · cart configuration of appliances and their services (D13–D19). Pure functions, no DOM:
 * used by assets/mistercucina.js in the browser (window.MCCart) and by tests/contract/cart-config.test.mjs in Node.
 *
 * Appliance line ("parent") line-item properties:
 *   _mc_key       stable configuration key "mc-<variant>-<service:mode>.<service:mode>" (services sorted by id):
 *                 the same configuration gives the same key, so Shopify sums quantities on one line; a different
 *                 set of services gives another line. The order of selection does not matter.
 *   _mc_services  the same list "<variant id>:<mode>.<…>" (mode: unit | line | order)
 * Service lines:
 *   unit / line  {'Abbinato a': <appliance title>, _mc_parent: <parent _mc_key>, _mc_mode}
 *                unit → quantity = appliance quantity; line → 1 per appliance line
 *   order        {'Servizio': "per l'ordine", _mc_mode: 'order'}: one line, quantity 1, while at least one appliance
 *                line asks for it (e.g. "Consegna al piano", charged once per order)
 *
 * Prices are never read from these properties: every line is priced by Shopify. The browser cannot be an authority
 * on prices or on what is allowed: a server-side rule (Cart Transform / cart validation Function) is needed to
 * enforce the link — see docs/mistercucina/04-carrello.md.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MCCart = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const MODES = ['unit', 'line', 'order'];

  /** @param {Array<{id: number|string, mode: string}>} services */
  function servicesSpec(services) {
    const seen = new Map();
    for (const s of services || []) {
      const id = String(s.id);
      if (!id || seen.has(id)) continue;
      seen.set(id, MODES.includes(s.mode) ? s.mode : 'unit');
    }
    return [...seen.entries()]
      .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
      .map(([id, mode]) => `${id}:${mode}`)
      .join('.');
  }

  function configKey(variantId, services) {
    const spec = servicesSpec(services);
    return spec ? `mc-${variantId}-${spec}` : '';
  }

  function parseSpec(spec) {
    return String(spec || '')
      .split('.')
      .filter(Boolean)
      .map((part) => {
        const [id, mode] = part.split(':');
        return { id: String(id), mode: MODES.includes(mode) ? mode : 'unit' };
      });
  }

  const props = (item) => item.properties || {};
  const isParent = (item) => !!props(item)._mc_key && !props(item)._mc_parent && !props(item)._mc_mode;
  const isChild = (item) => !!props(item)._mc_parent;
  const isOrderService = (item) => props(item)._mc_mode === 'order' && !props(item)._mc_parent;

  /**
   * Plans the changes that bring the cart to a consistent state.
   * @param {Array<{key: string, variant_id: number, quantity: number, product_title?: string, properties?: object}>} items
   * @returns {{updates: Record<string, number>, adds: Array<{id: number, quantity: number, properties: object}>}}
   */
  function plan(items) {
    const updates = {};
    const adds = [];
    const set = (item, qty) => {
      if (item.quantity !== qty) updates[item.key] = qty;
    };

    // 1. parents: identical configurations on separate lines are merged on the first one
    const parents = new Map(); // _mc_key → {item, quantity}
    const legacyParents = new Set(); // lines without _mc_key: older carts linked by variant id
    for (const item of items) {
      if (isParent(item)) {
        const key = props(item)._mc_key;
        const found = parents.get(key);
        if (found) {
          found.quantity += item.quantity;
          set(found.item, found.quantity);
          updates[item.key] = 0;
        } else parents.set(key, { item, quantity: item.quantity });
      } else if (!isChild(item) && !isOrderService(item)) legacyParents.add(String(item.variant_id));
    }

    // 2. desired service lines
    const desired = new Map(); // `${parentKey}|${serviceId}` → {qty, mode, parentKey, title}
    const orderWanted = new Set();
    for (const [key, { item, quantity }] of parents) {
      if (updates[item.key] === 0) continue;
      for (const s of parseSpec(props(item)._mc_services)) {
        if (s.mode === 'order') orderWanted.add(s.id);
        else desired.set(`${key}|${s.id}`, { qty: s.mode === 'unit' ? quantity : 1, mode: s.mode, parentKey: key, title: item.product_title || '' });
      }
    }

    // 3. existing service lines: keep (with the right quantity), merge duplicates, remove orphans
    const seen = new Set();
    for (const item of items) {
      if (isChild(item)) {
        const parentKey = String(props(item)._mc_parent);
        const id = `${parentKey}|${item.variant_id}`;
        const want = desired.get(id);
        if (want) {
          if (seen.has(id)) updates[item.key] = 0;
          else {
            seen.add(id);
            set(item, want.qty);
          }
        } else if (parents.has(parentKey) && !props(parents.get(parentKey).item)._mc_services) {
          /* parent of an older cart without the services list: keep as is */
        } else if (legacyParents.has(parentKey)) {
          /* older cart linked by variant id: keep as is */
        } else updates[item.key] = 0; // orphan or service removed from the configuration
      } else if (isOrderService(item)) {
        const id = String(item.variant_id);
        if (orderWanted.has(id) && !seen.has(`order|${id}`)) {
          seen.add(`order|${id}`);
          set(item, 1);
        } else updates[item.key] = 0;
      }
    }

    // 4. missing service lines
    for (const [id, want] of desired) {
      if (seen.has(id)) continue;
      const serviceId = id.split('|')[1];
      adds.push({ id: Number(serviceId), quantity: want.qty, properties: { 'Abbinato a': want.title, _mc_parent: want.parentKey, _mc_mode: want.mode } });
    }
    for (const serviceId of orderWanted) {
      if (seen.has(`order|${serviceId}`)) continue;
      adds.push({ id: Number(serviceId), quantity: 1, properties: { Servizio: "per l'ordine", _mc_mode: 'order' } });
    }
    return { updates, adds };
  }

  const isEmpty = (p) => Object.keys(p.updates).length === 0 && p.adds.length === 0;

  return { MODES, servicesSpec, configKey, parseSpec, plan, isEmpty };
});
