// Reference parser for the middleware: groups the add-on lines (services, Garanzia+) of a Shopify order
// under the appliance line they belong to. Contract: docs/14-MIDDLEWARE-CONTRACT.md.
// - appliance line: no "_mc_parent" property; its link key is "_mc_key", or its variant id for carts made
//   before the key existed;
// - add-on line: "_mc_parent" = the appliance's "_mc_key" (or variant id); "_mc_parent_variant" = variant id.
export const SERVICE_VARIANTS = new Map([
  [58837167079806, 'CONSEGNA_PIANO'],
  [58837167341950, 'INSTALLAZIONE'],
  [58837167407486, 'RITIRO_USATO'],
  [58837167669630, 'GARANZIA_PLUS_3'],
]);

const prop = (line, name) => (line.properties || []).find((p) => p.name === name)?.value ?? null;
const net = (line) => Number(line.price) * line.quantity - (line.discount_allocations || []).reduce((s, d) => s + Number(d.amount), 0);

export function groupOrderLines(order) {
  const appliances = [];
  const byKey = new Map();
  for (const line of order.line_items) {
    if (prop(line, '_mc_parent')) continue;
    const entry = { line_id: line.id, sku: line.sku, variant_id: line.variant_id, quantity: line.quantity, net_total: +net(line).toFixed(2), key: prop(line, '_mc_key') || String(line.variant_id), addons: [] };
    appliances.push(entry);
    if (!byKey.has(entry.key)) byKey.set(entry.key, entry); // first appliance wins for old variant-id keys
  }
  const orphans = [];
  for (const line of order.line_items) {
    const parent = prop(line, '_mc_parent');
    if (!parent) continue;
    const addon = { line_id: line.id, code: SERVICE_VARIANTS.get(line.variant_id) || null, variant_id: line.variant_id, sku: line.sku, quantity: line.quantity, net_total: +net(line).toFixed(2) };
    const owner = byKey.get(String(parent));
    if (owner) owner.addons.push(addon); else orphans.push(addon);
  }
  return { order: order.name, appliances, orphans };
}
