// Synthetic cases (no store data, no discounts) for hyper/assets/mc-cart-config.js — D13–D19 and the
// mandatory tests of docs/mistercucina/04-carrello.md. A tiny fake cart merges lines like Shopify does
// (same variant + same properties → one line) and prices every line itself.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const C = require('../../hyper/assets/mc-cart-config.js');

const PRICE = { 1: 599, 2: 599, 3: 349, INSTALL: 15, WARRANTY: 25, FLOOR: 10, PICKUP: 20 };
const ID = { INSTALL: 101, WARRANTY: 102, FLOOR: 103, PICKUP: 104 };
const priceOf = (id) => ({ 1: 599, 2: 599, 3: 349, 101: 15, 102: 25, 103: 10, 104: 20 })[id];

function fakeCart() {
  let n = 0;
  const items = [];
  const sameProps = (a, b) => JSON.stringify(a || {}) === JSON.stringify(b || {});
  return {
    items,
    add(id, quantity, properties = {}, title = `Prodotto ${id}`) {
      const line = items.find((i) => i.variant_id === id && sameProps(i.properties, properties));
      if (line) line.quantity += quantity;
      else items.push({ key: `k${++n}`, variant_id: id, quantity, properties, product_title: title });
    },
    apply(plan) {
      for (const [key, qty] of Object.entries(plan.updates)) {
        const i = items.findIndex((x) => x.key === key);
        if (i >= 0) qty === 0 ? items.splice(i, 1) : (items[i].quantity = qty);
      }
      for (const a of plan.adds) this.add(a.id, a.quantity, a.properties);
    },
    reconcile() {
      for (let round = 0; round < 3; round++) {
        const p = C.plan(items);
        if (C.isEmpty(p)) return round;
        this.apply(p);
      }
      throw new Error('not converging');
    },
    total: () => items.reduce((s, i) => s + priceOf(i.variant_id) * i.quantity, 0),
  };
}
const addAppliance = (cart, variant, qty, services, title) => {
  const key = C.configKey(variant, services);
  cart.add(variant, qty, key ? { _mc_key: key, _mc_services: C.servicesSpec(services) } : {}, title);
  cart.reconcile();
};
const S = { install: { id: ID.INSTALL, mode: 'unit' }, warranty: { id: ID.WARRANTY, mode: 'unit' }, floor: { id: ID.FLOOR, mode: 'order' }, pickup: { id: ID.PICKUP, mode: 'unit' } };

test('two fridges at 599 €, one with installation and Garanzia+ → 1,238 € before shipping', () => {
  const c = fakeCart();
  addAppliance(c, 1, 1, [], 'Frigo');
  addAppliance(c, 1, 1, [S.install, S.warranty], 'Frigo');
  assert.equal(c.total(), 1238);
  assert.equal(c.items.filter((i) => i.variant_id === 1).length, 2, 'same variant, different services → separate lines');
});

test('three installations → 45 € (per unit, quantity follows the appliance)', () => {
  const c = fakeCart();
  addAppliance(c, 1, 3, [S.install]);
  assert.equal(c.items.find((i) => i.variant_id === ID.INSTALL).quantity, 3);
  assert.equal(c.items.filter((i) => i.variant_id === ID.INSTALL).reduce((s, i) => s + i.quantity * 15, 0), 45);
});

test('floor delivery asked by two appliances → 10 € once', () => {
  const c = fakeCart();
  addAppliance(c, 1, 1, [S.floor]);
  addAppliance(c, 3, 2, [S.floor, S.install]);
  const floor = c.items.filter((i) => i.variant_id === ID.FLOOR);
  assert.equal(floor.length, 1); assert.equal(floor[0].quantity, 1);
  assert.equal(floor[0].properties._mc_parent, undefined, 'shown as an order service, not under a product');
});

test('selection order does not matter; same configuration sums on one line', () => {
  assert.equal(C.configKey(7, [S.warranty, S.install]), C.configKey(7, [S.install, S.warranty]));
  const c = fakeCart();
  addAppliance(c, 1, 1, [S.warranty, S.install]);
  addAppliance(c, 1, 1, [S.install, S.warranty]);
  assert.equal(c.items.filter((i) => i.variant_id === 1).length, 1);
  assert.equal(c.items.find((i) => i.variant_id === 1).quantity, 2);
  assert.equal(c.items.find((i) => i.variant_id === ID.INSTALL).quantity, 2);
});

test('double click (two identical adds) never duplicates the services', () => {
  const c = fakeCart();
  const key = C.configKey(1, [S.install]); const props = { _mc_key: key, _mc_services: C.servicesSpec([S.install]) };
  c.add(1, 1, props); c.add(1, 1, props); // both requests reach the cart before any reconciliation
  c.reconcile();
  assert.deepEqual(c.items.map((i) => [i.variant_id, i.quantity]).sort(), [[1, 2], [ID.INSTALL, 2]]);
});

test('appliance quantity changed in the cart → per-unit services follow, per-line stay at 1', () => {
  const c = fakeCart();
  addAppliance(c, 1, 1, [S.install, { id: ID.PICKUP, mode: 'line' }]);
  c.items.find((i) => i.variant_id === 1).quantity = 4; c.reconcile();
  assert.equal(c.items.find((i) => i.variant_id === ID.INSTALL).quantity, 4);
  assert.equal(c.items.find((i) => i.variant_id === ID.PICKUP).quantity, 1);
});

test('removing the last appliance removes its services and the order service', () => {
  const c = fakeCart();
  addAppliance(c, 1, 1, [S.install, S.floor]);
  c.items.splice(c.items.findIndex((i) => i.variant_id === 1), 1); c.reconcile();
  assert.deepEqual(c.items, []);
});

test('order service stays while another appliance still asks for it', () => {
  const c = fakeCart();
  addAppliance(c, 1, 1, [S.floor]); addAppliance(c, 3, 1, [S.floor]);
  c.items.splice(c.items.findIndex((i) => i.variant_id === 1), 1); c.reconcile();
  assert.equal(c.items.filter((i) => i.variant_id === ID.FLOOR).length, 1);
});

test('changing the warranty choice of a line: old services out, new in, no double charge', () => {
  const c = fakeCart();
  addAppliance(c, 1, 1, [S.warranty]);
  const parent = c.items.find((i) => i.variant_id === 1);
  parent.properties = { _mc_key: C.configKey(1, [S.install]), _mc_services: C.servicesSpec([S.install]) }; // edited from the cart
  c.reconcile();
  assert.deepEqual(c.items.map((i) => i.variant_id).sort(), [1, ID.INSTALL]);
  assert.equal(c.total(), 599 + 15);
});

test('two configurations that become identical are merged', () => {
  const c = fakeCart();
  addAppliance(c, 1, 1, [S.install]); addAppliance(c, 1, 2, [S.warranty]);
  const second = c.items.find((i) => i.variant_id === 1 && i.properties._mc_services.includes(String(ID.WARRANTY)));
  second.properties = { _mc_key: C.configKey(1, [S.install]), _mc_services: C.servicesSpec([S.install]) };
  c.reconcile();
  assert.equal(c.items.filter((i) => i.variant_id === 1).length, 1);
  assert.equal(c.items.find((i) => i.variant_id === 1).quantity, 3);
  assert.equal(c.items.find((i) => i.variant_id === ID.INSTALL).quantity, 3);
  assert.equal(c.items.filter((i) => i.variant_id === ID.WARRANTY).length, 0);
});

test('mixed order: plain products untouched; orphan service removed', () => {
  const c = fakeCart();
  c.add(3, 1, {}); c.add(ID.INSTALL, 1, { 'Abbinato a': 'X', _mc_parent: 'mc-999-101:unit', _mc_mode: 'unit' });
  c.reconcile();
  assert.deepEqual(c.items.map((i) => i.variant_id), [3]);
});

test('older carts (parent linked by variant id, no services list) are left as they are', () => {
  const c = fakeCart();
  c.add(1, 1, {}); c.add(ID.INSTALL, 1, { 'Abbinato a': 'X', _mc_parent: '1' });
  assert.equal(c.reconcile(), 0);
});
