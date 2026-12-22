"""Executable SPECIFICATION (D20–D22, D23) — not active rules and not tariffs. Shopify stays the source of the
rates (General profile, read-only); these functions describe how a future surcharge/weight rule should behave, so
that whoever implements it (Shopify configuration, a Function or Ingenious) can run the same tests.
"""

def surcharge(lines, base, mode):
    """lines: [{category, qty, surcharge}] (services excluded beforehand). mode: unit | line | category | order | max."""
    rows = [l for l in lines if l.get("surcharge")]
    if not rows:
        return base
    if mode == "unit":
        extra = sum(l["surcharge"] * l["qty"] for l in rows)
    elif mode == "line":
        extra = sum(l["surcharge"] for l in rows)
    elif mode == "category":
        per = {}
        for l in rows:
            per[l["category"]] = max(per.get(l["category"], 0), l["surcharge"])
        extra = sum(per.values())
    elif mode == "order":
        extra = rows[0]["surcharge"]
    elif mode == "max":
        extra = max(l["surcharge"] for l in rows)
    else:
        raise ValueError(mode)
    return base + extra


def effective_weight(variant, overrides=None, category_defaults=None, general=None):
    """D23 precedence: real variant weight > specific replacement > category value > general value.
    Returns (kg, source) or (None, 'mancante'): a missing weight is an anomaly, never 0 and never free shipping."""
    if variant.get("is_service"):
        return 0.0, "servizio (escluso)"
    w = variant.get("weight")
    unit = (variant.get("unit") or "KILOGRAMS").upper()
    factor = {"KILOGRAMS": 1, "GRAMS": 0.001, "POUNDS": 0.45359237, "OUNCES": 0.028349523125}[unit]
    if w:
        return round(w * factor, 3), "reale"
    if overrides and variant.get("sku") in overrides:
        return overrides[variant["sku"]], "sostitutivo"
    if category_defaults and variant.get("category") in category_defaults:
        return category_defaults[variant["category"]], "categoria"
    if general:
        return general, "generale"
    return None, "mancante"
