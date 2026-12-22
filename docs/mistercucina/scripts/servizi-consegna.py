#!/usr/bin/env python3
"""Delivery / installation services by appliance group (client table of 22/12/2026).

Creates 6 service products, one per appliance group, each with 4 variants (option "Servizio") at the prices of the
table. They are services like the existing ones: product type "Servizio", tags mc-addon / servizio (excluded from
collections, search and recommendations by the theme), no shipping, inventory not tracked, published on the Online
Store so they can be added to the cart. The theme picks the group from the product's catalog fields
(snippets/mc-delivery-group.liquid) and shows the 4 options as a choice on the product page.

Default: DRY RUN (reads what exists, prints the plan). --apply creates the missing products (it never changes an
existing one). Reversal: delete the 6 products by handle (they are listed in the output).

  SHOP=<store>.myshopify.com TOKEN=<admin token> python3 servizi-consegna.py [--apply]
"""
import json, os, sys, urllib.request

OPTIONS = [
    ("Consegna al piano", "CP"),
    ("Consegna al piano e ritiro usato (escluso smontaggio del vecchio)", "CPR"),
    ("Consegna al piano e installazione (escluso smontaggio del vecchio)", "CPI"),
    ("Consegna al piano, installazione e ritiro usato (no smontaggio del vecchio)", "CPIR"),
]
GAS = " e tubo gas"
GROUPS = [
    # handle suffix, title, SKU code, prices (CP, CPR, CPI, CPIR), gas note on installation
    ("forno-incasso", "Forno da incasso", "FORNO", (69, 69, 129, 129), False),
    ("lavastoviglie", "Lavastoviglie", "LAVAST", (69, 69, 129, 129), False),
    ("piano-cottura", "Piano cottura (esclusi piani con cappa integrata)", "PIANO", (69, 69, 135, 135), True),
    ("lavatrice-asciugatrice-incasso", "Lavabiancheria / asciugatrice da incasso", "LAVAB", (69, 69, 129, 129), False),
    ("frigorifero", "Frigorifero (no americano)", "FRIGO", (90, 90, 165, 165), False),
    ("frigorifero-americano", "Frigorifero americano", "FRIGOAM", (129, 129, 169, 169), False),
]
ONLINE_STORE = "gid://shopify/Publication/349351936382"


def gql(q, v=None):
    req = urllib.request.Request(f"https://{os.environ['SHOP']}/admin/api/2025-10/graphql.json",
                                 data=json.dumps({"query": q, "variables": v or {}}).encode(),
                                 headers={"Content-Type": "application/json", "X-Shopify-Access-Token": os.environ.get("TOKEN", "proxy-injected")})
    r = json.load(urllib.request.urlopen(req))
    if r.get("errors"):
        raise SystemExit(r["errors"])
    return r["data"]


def plan():
    out = []
    for suffix, title, code, prices, gas in GROUPS:
        variants = []
        for (label, vcode), price in zip(OPTIONS, prices):
            if gas and "installazione" in label:
                label = label.replace("del vecchio)", "del vecchio" + GAS + ")")
            variants.append({"label": label, "price": f"{price:.2f}", "sku": f"SRV-{code}-{vcode}"})
        out.append({"handle": f"servizio-consegna-{suffix}", "title": f"Consegna e installazione · {title}", "variants": variants})
    return out


def main():
    apply = "--apply" in sys.argv
    for p in plan():
        ex = gql("query($h:String!){ productByHandle(handle:$h){ id status } }", {"h": p["handle"]})["productByHandle"]
        print(f"{p['handle']}: {'esiste ' + ex['status'] if ex else 'da creare'}")
        for v in p["variants"]:
            print(f"    {v['sku']:<18} {v['price']:>7} €  {v['label']}")
        if ex or not apply:
            continue
        desc = "<p>Servizio MisterCucina abbinato all'elettrodomestico. Scegli l'opzione nella pagina del prodotto.</p><ul>" + "".join(
            f"<li>{v['label']}: {v['price'].replace('.', ',')} €</li>" for v in p["variants"]) + "</ul>"
        inp = {
            "handle": p["handle"], "title": p["title"], "productType": "Servizio", "vendor": "MisterCucina", "status": "ACTIVE",
            "tags": ["mc-addon", "servizio", "no-garanzia", "no-servizi", "consegna-installazione"], "descriptionHtml": desc,
            "productOptions": [{"name": "Servizio", "values": [{"name": v["label"]} for v in p["variants"]]}],
            "variants": [{"optionValues": [{"optionName": "Servizio", "name": v["label"]}], "price": v["price"], "sku": v["sku"],
                          "inventoryPolicy": "CONTINUE", "inventoryItem": {"tracked": False, "requiresShipping": False}, "taxable": True}
                         for v in p["variants"]],
        }
        r = gql("mutation($i:ProductSetInput!){ productSet(input:$i, synchronous:true){ product{ id handle variants(first:4){ nodes{ id sku price } } } userErrors{ field message } } }", {"i": inp})["productSet"]
        if r["userErrors"]:
            print("  ERRORE", r["userErrors"]); continue
        pid = r["product"]["id"]
        pub = gql("mutation($id:ID!,$p:[PublicationInput!]!){ publishablePublish(id:$id, input:$p){ userErrors{ message } } }", {"id": pid, "p": [{"publicationId": ONLINE_STORE}]})
        print("  creato", pid, [(v["sku"], v["price"]) for v in r["product"]["variants"]["nodes"]], pub["publishablePublish"]["userErrors"] or "pubblicato")
    print("APPLIED" if apply else "DRY RUN: nothing written. Use --apply to create.")


if __name__ == "__main__":
    main()
