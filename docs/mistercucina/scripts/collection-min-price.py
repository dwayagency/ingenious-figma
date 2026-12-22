#!/usr/bin/env python3
"""D12 · minimum "da X €" per collection, computed server-side (never in the browser).

Rule: among the products of the collection, take variants that are
  - of an ACTIVE product published on the Online Store,
  - physical (requires shipping), not a service / Garanzia+ (product type "Servizio" or tag "mc-addon"),
  - not discontinued (metafield mc.fuori_produzione = true),
  - priced > 0,
  - immediately available: inventory tracked and quantity > 0 (sellable at zero stock = "Su ordinazione", excluded).
The minimum is written to the collection metafields
  mc.prezzo_min_disponibile (money, EUR) and mc.prezzo_min_aggiornato (date_time),
which the theme reads (snippets/mc-collection-from-price.liquid). No eligible variant → both metafields are removed
and the theme shows no "da X €". The theme hides values older than the "max age" theme setting (default 48 h).

Run (read-only, writes a report):   SHOP=… TOKEN=… python3 collection-min-price.py report.json
Write the metafields (store data):   … python3 collection-min-price.py report.json --apply
Schedule: after every catalogue import / price or stock sync (Ingenious) and at least daily.
"""
import json, os, sys, time, urllib.request
from datetime import datetime, timezone

API = "2025-10"


def gql(q, v=None):
    for attempt in range(5):
        req = urllib.request.Request(f"https://{os.environ['SHOP']}/admin/api/{API}/graphql.json",
                                     data=json.dumps({"query": q, "variables": v or {}}).encode(),
                                     headers={"Content-Type": "application/json", "X-Shopify-Access-Token": os.environ["TOKEN"]})
        with urllib.request.urlopen(req) as r:
            out = json.loads(r.read())
        if out.get("errors") and "THROTTLED" in json.dumps(out["errors"]):
            time.sleep(2 + attempt * 2)
            continue
        if out.get("errors"):
            sys.exit(out["errors"])
        return out["data"]


Q_COLS = "query($after:String){ collections(first:50, after:$after){ pageInfo{ hasNextPage endCursor } nodes{ id handle title productsCount{ count } } } }"
Q_PRODS = """query($id:ID!,$after:String,$pub:ID!){ collection(id:$id){ products(first:80, after:$after, sortKey:COLLECTION_DEFAULT){ pageInfo{ hasNextPage endCursor }
  nodes{ id handle status productType tags published: publishedOnPublication(publicationId:$pub) fp: metafield(namespace:"mc", key:"fuori_produzione"){ value }
    variants(first:30){ nodes{ id position price inventoryQuantity inventoryItem{ tracked requiresShipping } } } } } } }"""


def eligible(p):
    if p["status"] != "ACTIVE" or not p["published"]:  # onlineStoreUrl is null while the store has a password
        return []
    if p["productType"] == "Servizio" or "mc-addon" in p["tags"]:
        return []
    if (p.get("fp") or {}).get("value") == "true":
        return []
    out = []
    for v in p["variants"]["nodes"]:
        price = float(v["price"])
        inv = v["inventoryItem"]
        if price > 0 and inv["requiresShipping"] and inv["tracked"] and (v["inventoryQuantity"] or 0) > 0:
            out.append((price, v["position"], p["handle"]))
    return out


def main():
    out_path = sys.argv[1]
    pubs = gql("{ publications(first:20){ nodes{ id name } } }")["publications"]["nodes"]
    pub = next(p["id"] for p in pubs if p["name"] == "Online Store")
    cols, after = [], None
    while True:
        d = gql(Q_COLS, {"after": after})["collections"]
        cols += d["nodes"]
        if not d["pageInfo"]["hasNextPage"]:
            break
        after = d["pageInfo"]["endCursor"]
    report = []
    for c in cols:
        after, cands, first_page, idx = None, [], [], 0
        while True:
            d = gql(Q_PRODS, {"id": c["id"], "after": after, "pub": pub})["collection"]["products"]
            for p in d["nodes"]:
                e = eligible(p)
                cands += e
                if idx < 24:  # what a storefront page of 24 cards would see
                    first_page += e
                idx += 1
            if not d["pageInfo"]["hasNextPage"]:
                break
            after = d["pageInfo"]["endCursor"]
        best = min(cands) if cands else None
        fp_best = min(first_page) if first_page else None
        report.append({"handle": c["handle"], "products": c["productsCount"]["count"], "eligible_variants": len(cands),
                       "min": best[0] if best else None, "min_product": best[2] if best else None,
                       "min_variant_position": best[1] if best else None,
                       "first_page_min": fp_best[0] if fp_best else None,
                       "min_beyond_first_page": bool(best and (not fp_best or best[0] < fp_best[0]))})
        print(f"{c['handle']:<45} {c['productsCount']['count']:>5} {('%.2f' % best[0]) if best else '-':>10}  first-page {('%.2f' % fp_best[0]) if fp_best else '-':>10}")
    json.dump({"generated_at": datetime.now(timezone.utc).isoformat(), "collections": report}, open(out_path, "w"), indent=1)
    print(f"report: {out_path}")
    if "--apply" in sys.argv:
        if input("Type APPLY to write the collection metafields: ") != "APPLY":
            return
        now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        m_set = "mutation($m:[MetafieldsSetInput!]!){ metafieldsSet(metafields:$m){ userErrors{ field message } } }"
        m_del = "mutation($m:[MetafieldIdentifierInput!]!){ metafieldsDelete(metafields:$m){ userErrors{ field message } } }"
        ids = {c["handle"]: c["id"] for c in cols}
        for r in report:
            cid = ids[r["handle"]]
            if r["min"] is None:
                gql(m_del, {"m": [{"ownerId": cid, "namespace": "mc", "key": k} for k in ("prezzo_min_disponibile", "prezzo_min_aggiornato")]})
                continue
            gql(m_set, {"m": [
                {"ownerId": cid, "namespace": "mc", "key": "prezzo_min_disponibile", "type": "money", "value": json.dumps({"amount": f"{r['min']:.2f}", "currency_code": "EUR"})},
                {"ownerId": cid, "namespace": "mc", "key": "prezzo_min_aggiornato", "type": "date_time", "value": now}]})
        print("written")


if __name__ == "__main__":
    main()
