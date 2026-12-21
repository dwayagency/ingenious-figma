// node run-theme-check.cjs <theme-root> [--fail-level=error|warning]
// Uses @shopify/theme-check-node (same engine as `shopify theme check`). Exit 1 if offenses >= fail level.
const { check } = require('@shopify/theme-check-node');
const path = require('path');
const root = path.resolve(process.argv[2] || '.');
const failLevel = (process.argv.find(a => a.startsWith('--fail-level=')) || '--fail-level=error').split('=')[1];
const SEV = { 0: 'error', 1: 'warning', 2: 'info' };
(async () => {
  const offenses = await check(root);
  const counts = {};
  for (const o of offenses) {
    const sev = SEV[o.severity] || String(o.severity);
    counts[`${sev} ${o.check}`] = (counts[`${sev} ${o.check}`] || 0) + 1;
    if (o.severity === 0) {
      const f = o.uri.replace('file://' + root + '/', '');
      console.log(`::error file=${f},line=${(o.start?.line ?? 0) + 1}::[${o.check}] ${o.message}`);
    }
  }
  Object.entries(counts).sort().forEach(([k, v]) => console.log(`${v}\t${k}`));
  const bad = offenses.filter(o => o.severity === 0 || (failLevel === 'warning' && o.severity === 1));
  console.log(`theme-check: ${offenses.length} offenses, ${bad.length} at or above ${failLevel}`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
