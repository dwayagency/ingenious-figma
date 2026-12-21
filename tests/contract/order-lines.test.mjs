// Contract tests: an order made by the theme can be read by the middleware without ambiguity.
// Run: node --test tests/contract/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { groupOrderLines, SERVICE_VARIANTS } from './mc-order-lines.mjs';

const order = JSON.parse(readFileSync(new URL('./fixtures/order-create-mc.json', import.meta.url)));
const r = groupOrderLines(order);

test('the same appliance twice stays two lines, each with its own add-ons', () => {
  const ovens = r.appliances.filter((a) => a.variant_id === 58735299920254);
  assert.equal(ovens.length, 2);
  assert.deepEqual(ovens.map((o) => o.addons.map((a) => a.code).sort()), [['CONSEGNA_PIANO', 'GARANZIA_PLUS_3'], ['INSTALLAZIONE']]);
});

test('carts made before the unique key (link by variant id) are still understood', () => {
  const washer = r.appliances.find((a) => a.sku === 'P10001');
  assert.deepEqual(washer.addons.map((a) => a.code), ['RITIRO_USATO']);
});

test('no orphan add-on in a theme-made order', () => {
  assert.deepEqual(r.orphans, []);
});

test('every add-on is a known service variant (services have no SKU: map by variant id)', () => {
  for (const a of r.appliances.flatMap((x) => x.addons)) {
    assert.ok(SERVICE_VARIANTS.has(a.variant_id));
    assert.equal(a.sku, null);
  }
});

test('net totals reconcile with the order total (discounts allocated per line)', () => {
  const sum = r.appliances.reduce((s, a) => s + a.net_total + a.addons.reduce((t, x) => t + x.net_total, 0), 0);
  const shipping = order.shipping_lines.reduce((s, l) => s + Number(l.price), 0);
  assert.equal(+(sum + shipping).toFixed(2), Number(order.total_price));
});

test('services do not require shipping and weigh nothing', () => {
  for (const l of order.line_items.filter((x) => SERVICE_VARIANTS.has(x.variant_id))) {
    assert.equal(l.requires_shipping, false);
    assert.equal(l.grams, 0);
  }
});
