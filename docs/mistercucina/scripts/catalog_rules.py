"""MisterCucina catalogue rules (D44–D51, D53) as pure functions. No I/O: used by catalog-publication-sim.py and by
tests/scripts/test_catalog_rules.py, and meant as the executable specification for Ingenious (the middleware owns
the real transitions; the theme never changes product status).

Product dict (Admin GraphQL shape, as in docs/rc/data/inventory.py): status, title, productType, tags, vendor,
descriptionHtml, mediaCount, variants.nodes[{sku, barcode, price, inventoryQuantity, inventoryItem{requiresShipping}}],
metafields.nodes[{namespace, key, value}].
"""
import re

AUTO_DRAFT_TAG = "mc-auto-draft"        # set by the automation when it drafts a product; manual drafts never have it
MANUAL_BLOCK_TAG = "mc-blocco-manuale"  # an operator's explicit exclusion: the automation never republishes it
MODEL_FIELD = None                      # (namespace, key) of the model: NOT mapped in the store data (see report)


def mf(p, ns, key):
    nodes = (p.get("metafields") or {}).get("nodes", p.get("metafields") or [])
    for m in nodes:
        if m["namespace"] == ns and m["key"] == key:
            return m["value"]
    return None


def text_of(html):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html or "")).replace("&nbsp;", " ").strip()


# ---------------- GTIN (D50, D53) ----------------
def gtin_normalize(raw):
    """Returns (normalized GTIN-14 string, error). Keeps leading zeros; the original must be stored as is."""
    if raw is None:
        return None, "assente"
    s = str(raw).strip()
    if not s:
        return None, "assente"
    if not s.isdigit():
        return None, "caratteri non numerici"
    if len(s) not in (8, 12, 13, 14):
        return None, f"lunghezza {len(s)} non valida"
    body, check = s[:-1], int(s[-1])
    total = sum(int(d) * (3 if i % 2 == 0 else 1) for i, d in enumerate(reversed(body)))
    if (10 - total % 10) % 10 != check:
        return None, "cifra di controllo errata"
    return s.zfill(14), None


# ---------------- classification (D51) ----------------
def classify(p):
    """Type from reliable fields (product type / tags), never from the title."""
    tags = set(p.get("tags") or [])
    if "garanzia" in tags or p.get("productType") == "Garanzia" or ("mc-addon" in tags and "no-garanzia" in tags and "servizio" not in tags):
        return "warranty"
    if p.get("productType") == "Servizio" or "servizio" in tags or "mc-addon" in tags:
        return "service"
    if "interno" in tags:
        return "internal"
    return "physical"


def missing_requirements(p, require_model=False):
    v = (p.get("variants") or {}).get("nodes") or [{}]
    first = v[0]
    kind = classify(p)
    miss = []
    if not (p.get("title") or "").strip():
        miss.append("titolo")
    prices = [float(x.get("price") or 0) for x in v]
    if not prices or min(prices) <= 0:
        miss.append("prezzo")
    if kind in ("service", "warranty"):
        if not (first.get("sku") or "").strip():
            miss.append("SKU")
        if not text_of(p.get("descriptionHtml")):
            miss.append("descrizione")
        if kind == "warranty" and not mf(p, "mc", "durata_mesi"):
            miss.append("durata garanzia")
        return kind, miss
    if kind == "internal":
        return kind, miss  # specific requirements to configure (none known)
    media = p.get("mediaCount")
    if not (media.get("count", 0) if isinstance(media, dict) else media):
        miss.append("immagine")
    if not text_of(p.get("descriptionHtml")):
        miss.append("descrizione")
    specs = [m for m in ((p.get("metafields") or {}).get("nodes") or []) if m["namespace"] == "icecat" and m["key"].startswith("filter_") and m["key"] != "filter_pronta_consegna" and (m["value"] or "").strip()]
    if not specs:
        miss.append("caratteristiche tecniche")
    if not (p.get("vendor") or "").strip():
        miss.append("marca")
    if require_model and not (MODEL_FIELD and mf(p, *MODEL_FIELD)):
        miss.append("modello")
    if not (first.get("sku") or "").strip():
        miss.append("SKU")
    _, err = gtin_normalize(first.get("barcode"))
    if err:
        miss.append(f"EAN ({err})")
    if not (mf(p, "catalog", "categoria") or "").strip():
        miss.append("categoria")
    return kind, miss


def propose(p, require_model=False, image_check="ok"):
    """Returns (proposed_status, reasons, note). image_check: ok | transient (network/CDN error) | broken (confirmed)."""
    kind, miss = missing_requirements(p, require_model)
    if image_check == "broken" and "immagine" not in miss:
        miss.append("immagine danneggiata")
    status = p.get("status")
    tags = set(p.get("tags") or [])
    if image_check == "transient":
        return status, miss, "errore immagine transitorio: nessuna transizione, nuovo controllo"
    if status == "ACTIVE" and miss:
        return "DRAFT", miss, f"bozza automatica (tag {AUTO_DRAFT_TAG})"
    if status == "DRAFT" and not miss:
        if AUTO_DRAFT_TAG in tags and MANUAL_BLOCK_TAG not in tags:
            return "ACTIVE", [], "ripubblicazione: era bozza automatica, requisiti ora soddisfatti (ripristina la pubblicazione precedente)"
        return "DRAFT", [], "bozza manuale o blocco operatore: invariata"
    return status, miss, "invariato"
