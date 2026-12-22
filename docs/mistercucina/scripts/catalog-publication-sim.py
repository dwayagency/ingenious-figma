#!/usr/bin/env python3
"""D44–D53 · simulation WITHOUT writes of the catalogue transitions, on an Admin API dump of the products
(docs/rc/data/inventory.py → products.json). Prints counts and writes a CSV: id, handle, type, initial status,
reasons, proposed status, note. Also lists GTIN anomalies and availability inconsistencies for the operators.

  python3 catalog-publication-sim.py products.json out.csv [--require-model]
"""
import collections, csv, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import catalog_rules as R

src, out = sys.argv[1], sys.argv[2]
require_model = "--require-model" in sys.argv
data = json.load(open(src)); products = data if isinstance(data, list) else data.get("products", data)
rows, trans, reasons, kinds = [], collections.Counter(), collections.Counter(), collections.Counter()
gtins = collections.defaultdict(list)
incoherent = []
for p in products:
    kind = R.classify(p); kinds[kind] += 1
    new, why, note = R.propose(p, require_model)
    trans[(p["status"], new)] += 1
    for w in why:
        reasons[w.split(" (")[0]] += 1
    v = (p.get("variants") or {}).get("nodes") or [{}]
    g, err = R.gtin_normalize(v[0].get("barcode"))
    if g:
        gtins[g].append((p["handle"], p.get("vendor"), v[0].get("sku")))
    sync = R.mf(p, "icecat", "filter_pronta_consegna")
    q = p.get("totalInventory") or 0
    if kind == "physical" and ((sync == "Pronta consegna" and q <= 0) or (sync == "Su ordinazione" and q > 0)):
        incoherent.append((p["handle"], sync, q))
    rows.append([p["id"], p["handle"], kind, p["status"], "; ".join(why), new, note])
with open(out, "w", newline="") as f:
    w = csv.writer(f); w.writerow(["id", "handle", "tipo", "stato_iniziale", "motivi", "stato_proposto", "nota"]); w.writerows(rows)
dups = {g: lst for g, lst in gtins.items() if len(lst) > 1}
conflicts = {g: lst for g, lst in dups.items() if len({(x[1] or '').lower() for x in lst}) > 1}
print(json.dumps({
    "source": src, "products": len(products), "require_model": require_model, "types": kinds,
    "transitions": {f"{a}->{b}": n for (a, b), n in trans.items()},
    "reasons": dict(reasons.most_common()),
    "gtin_duplicate_groups": len(dups), "gtin_conflicts_different_brand": len(conflicts),
    "availability_inconsistent_with_stock": len(incoherent),
    "examples_inconsistent": incoherent[:5],
}, ensure_ascii=False, indent=1, default=dict))
