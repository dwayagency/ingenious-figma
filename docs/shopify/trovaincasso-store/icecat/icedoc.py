#!/usr/bin/env python3
"""Icecat → Shopify: PDF documents and full technical sheet of every physical product, looked up by EAN/GTIN.

Writes two product metafields (JSON), read by the theme:
  custom.documenti [{"nome": "Etichetta energetica", "url": "https://objects.icecat.biz/…pdf", "tipo": "energy_label"}, …]
                 normalised Italian names, one document per name (the most recent), fixed order
                 → product page, "In evidenza" documents (snippets/mc-pdp-highlights-block.liquid)
  icecat.scheda  {"gruppi": [{"nome": "Prestazioni", "attributi": [{"nome": "…", "valore": "…"}]}]}
                 → "Specifiche tecniche" (snippets/mc-spec-table.liquid: 10 rows + "Scopri di più")

Source: Open Icecat (UserName openIcecat-live by default: free, only the brands that sponsor it). Brands outside
Open Icecat answer 403 and are listed as "non coperti": they need a Full Icecat account (ICECAT_USER / ICECAT_APP_KEY).
Nothing is deleted: a product without Icecat data keeps its metafields.

  SHOP=<store>.myshopify.com python3 icecat-documenti.py products.json [--apply] [--limit N]
Default DRY RUN: prints what would be written. A cache (icecat-cache/) avoids asking Icecat twice.
Reversal: metafieldsDelete for custom.documenti / icecat.scheda (the script prints the product ids it wrote).
"""
import json, os, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path

DOC_ORDER = ["Etichetta energetica", "Scheda informativa EPREL", "Manuale d'uso", "Istruzioni di installazione",
             "Guida rapida all'uso", "Istruzioni di riparazione", "Informazioni di sicurezza", "Disegno tecnico",
             "Scheda prodotto (brochure)", "Documento tecnico"]
OTHER = {
    "installation instructions": "Istruzioni di installazione", "installation manual": "Istruzioni di installazione",
    "istruzioni di installazione": "Istruzioni di installazione",
    "use care": "Guida rapida all'uso", "use and care": "Guida rapida all'uso", "daily reference guide": "Guida rapida all'uso",
    "quick start guide": "Guida rapida all'uso", "quick guide": "Guida rapida all'uso",
    "safety information": "Informazioni di sicurezza", "health safety environmental": "Informazioni di sicurezza",
    "user repair instructions": "Istruzioni di riparazione",
    "technical drawing": "Disegno tecnico", "dimensions": "Disegno tecnico",
}


def doc_name(m):
    t = (m.get("Type") or "").lower()
    desc = (m.get("Description") or "").strip()
    if t == "eu energy label" or "etichetta energetica" in desc.lower():
        return "Etichetta energetica", "energy_label"
    if t == "eu product fiche":
        return "Scheda informativa EPREL", "product_fiche"
    if t == "manual pdf":
        return "Manuale d'uso", "manual"
    if t == "leaflet":
        return "Scheda prodotto (brochure)", "leaflet"
    if t == "size chart":
        return "Disegno tecnico", "drawing"
    key = desc.lower()
    if key in OTHER:
        return OTHER[key], "other"
    if not desc or key.endswith(".pdf") or "_" in desc or any(ch.isdigit() for ch in desc[:6]):
        return "Documento tecnico", "other"  # descriptions that are file names or codes
    return desc[:1].upper() + desc[1:], "other"


def documents(data):
    best = {}
    for m in data.get("Multimedia") or []:
        if "pdf" not in (m.get("ContentType") or "").lower() or not m.get("URL"):
            continue
        name, kind = doc_name(m)
        best[name] = {"nome": name, "url": m["URL"], "tipo": kind}  # later entries are newer: keep the last
    order = {n: i for i, n in enumerate(DOC_ORDER)}
    return sorted(best.values(), key=lambda d: (order.get(d["nome"], 99), d["nome"]))


def sheet(data):
    groups = []
    for g in data.get("FeaturesGroups") or []:
        attrs = []
        for f in g.get("Features") or []:
            name = (((f.get("Feature") or {}).get("Name") or {}).get("Value") or "").strip()
            value = (f.get("PresentationValue") or f.get("Value") or "").strip()
            if name and value:
                attrs.append({"nome": name, "valore": "Sì" if value == "Y" else "No" if value == "N" else value})
        if attrs:
            groups.append({"nome": (((g.get("FeatureGroup") or {}).get("Name") or {}).get("Value") or "").strip(), "attributi": attrs})
    return {"gruppi": groups} if groups else None


def icecat(gtin, cache):
    f = cache / f"{gtin}.json"
    if f.exists():
        return json.loads(f.read_text())
    q = {"UserName": os.environ.get("ICECAT_USER", "openIcecat-live"), "Language": "it", "GTIN": gtin}
    if os.environ.get("ICECAT_APP_KEY"):
        q["app_key"] = os.environ["ICECAT_APP_KEY"]
    try:
        r = json.load(urllib.request.urlopen("https://live.icecat.biz/api?" + urllib.parse.urlencode(q), timeout=30))
        out = {"status": "ok", "data": r.get("data") or {}}
    except urllib.error.HTTPError as e:
        out = {"status": f"http{e.code}"}
    except Exception as e:  # network: not cached, retried next run
        return {"status": "error", "error": str(e)}
    f.write_text(json.dumps(out))
    time.sleep(0.25)
    return out


def gql(q, v):
    req = urllib.request.Request(f"https://{os.environ['SHOP']}/admin/api/2025-10/graphql.json", data=json.dumps({"query": q, "variables": v}).encode(),
                                 headers={"Content-Type": "application/json", "X-Shopify-Access-Token": os.environ.get("TOKEN", "proxy-injected")})
    for attempt in range(5):  # network errors and throttling: retry with a pause
        try:
            return json.load(urllib.request.urlopen(req, timeout=60))
        except (urllib.error.URLError, TimeoutError) as e:
            if attempt == 4:
                raise
            time.sleep(10 * (attempt + 1))


def main():
    src = sys.argv[1]
    apply = "--apply" in sys.argv
    limit = int(sys.argv[sys.argv.index("--limit") + 1]) if "--limit" in sys.argv else None
    cache = Path(__file__).with_name("icecat-cache"); cache.mkdir(exist_ok=True)
    data = json.load(open(src)); products = data if isinstance(data, list) else data["products"]
    todo = [p for p in products if p.get("productType") != "Servizio" and (p["variants"]["nodes"][0].get("barcode") or "").strip()]
    if limit:
        todo = todo[:limit]
    stats = {"prodotti": len(todo), "trovati": 0, "con_pdf": 0, "con_scheda": 0, "non_coperti": 0, "errori": 0, "scritti": 0}
    by_name, pending, written = {}, [], []

    def flush():
        nonlocal pending
        if not pending:
            return
        r = gql("mutation($m:[MetafieldsSetInput!]!){ metafieldsSet(metafields:$m){ metafields{ id } userErrors{ field message } } }", {"m": pending})
        errs = (r.get("data") or {}).get("metafieldsSet", {}).get("userErrors") or r.get("errors")
        if errs:
            print("ERRORI", errs[:3])
        else:
            stats["scritti"] += len(pending)
        pending = []

    for i, p in enumerate(todo, 1):
        gtin = p["variants"]["nodes"][0]["barcode"].strip()
        r = icecat(gtin, cache)
        if r["status"] != "ok":
            stats["non_coperti" if r["status"] == "http403" else "errori"] += 1
            continue
        stats["trovati"] += 1
        docs, sh = documents(r["data"]), sheet(r["data"])
        for d in docs:
            by_name[d["nome"]] = by_name.get(d["nome"], 0) + 1
        if docs:
            stats["con_pdf"] += 1
        if sh:
            stats["con_scheda"] += 1
        if i <= 3 and not apply:
            print(p["handle"][:60], json.dumps(docs, ensure_ascii=False)[:400])
        if apply:
            if docs:
                pending.append({"ownerId": p["id"], "namespace": "custom", "key": "documenti", "type": "json", "value": json.dumps(docs, ensure_ascii=False)})
            if sh:
                pending.append({"ownerId": p["id"], "namespace": "icecat", "key": "scheda", "type": "json", "value": json.dumps(sh, ensure_ascii=False)})
            if docs or sh:
                written.append(p["id"])
            if len(pending) >= 24:
                flush()
        if i % 200 == 0:
            print(f"{i}/{len(todo)}", json.dumps(stats), flush=True)
    if apply:
        flush()
        Path(__file__).with_name("icecat-scritti.json").write_text(json.dumps(written))
    stats["documenti_per_nome"] = by_name
    print(json.dumps(stats, ensure_ascii=False, indent=1))
    print("APPLIED" if apply else "DRY RUN: nothing written. Use --apply to write.")


if __name__ == "__main__":
    main()
