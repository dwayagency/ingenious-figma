#!/usr/bin/env python3
"""Metafield definitions read by the theme after phases 2–4. Default: DRY RUN (reads the existing definitions and
prints what would be created). --apply creates only the missing ones (authorised operator, after approval); it never
changes or deletes existing definitions or values. Reversal: delete the created definitions listed in the output
(metafieldDefinitionDelete, deleteAllAssociatedMetafields:false keeps any values).

  SHOP=<store>.myshopify.com TOKEN=<admin token> python3 metafield-definitions.py [--apply]
"""
import json, os, sys, urllib.request

DEFS = [
    # owner, namespace, key, type, name, description, validations
    ("PRODUCT", "mc", "fuori_produzione", "boolean", "Fuori produzione", "D34: pagina pubblicata, acquisto disabilitato, esclusa da elenchi", None),
    ("PRODUCT", "mc", "alternative", "list.product_reference", "Alternative manuali", "D35 passo 1", None),
    ("PRODUCT", "mc", "successore", "product_reference", "Successore del fornitore", "D35 passo 2", None),
    ("PRODUCT", "mc", "servizi_inclusi", "list.product_reference", "Servizi inclusi", "D19: prevale sulla categoria", None),
    ("PRODUCT", "mc", "servizi_esclusi", "list.product_reference", "Servizi esclusi", "D19: prevale su tutto", None),
    ("PRODUCT", "mc", "categorie_compatibili", "list.collection_reference", "Categorie compatibili (servizio)", "D19: sul prodotto servizio", None),
    ("PRODUCT", "mc", "modalita_quantita", "single_line_text_field", "Quantità del servizio", "D16: unit | line | order", [{"name": "choices", "value": json.dumps(["unit", "line", "order"])}]),
    ("PRODUCT", "mc", "descrizione_breve", "single_line_text_field", "Descrizione breve (servizio)", "Card servizio", None),
    ("PRODUCT", "mc", "icona", "single_line_text_field", "Icona (servizio)", "truck, box, shield, check…", None),
    ("PRODUCT", "mc", "durata_mesi", "number_integer", "Durata garanzia (mesi)", "D51", None),
    ("COLLECTION", "mc", "prezzo_min_disponibile", "money", "Prezzo minimo disponibile", "D12, scritto da collection-min-price.py", None),
    ("COLLECTION", "mc", "prezzo_min_aggiornato", "date_time", "Aggiornamento prezzo minimo", "D12", None),
    ("ARTICLE", "custom", "prodotti", "list.product_reference", "Prodotti dell'articolo", "D11", None),
]

def gql(q, v=None):
    req = urllib.request.Request(f"https://{os.environ['SHOP']}/admin/api/2025-10/graphql.json", data=json.dumps({"query": q, "variables": v or {}}).encode(),
                                 headers={"Content-Type": "application/json", "X-Shopify-Access-Token": os.environ.get("TOKEN", "proxy-injected")})
    return json.load(urllib.request.urlopen(req))

apply = "--apply" in sys.argv
plan = []
for owner, ns, key, typ, name, desc, val in DEFS:
    r = gql("query($o:MetafieldOwnerType!,$n:String!,$k:String!){ metafieldDefinitions(first:1, ownerType:$o, namespace:$n, key:$k){ nodes{ id type{ name } } } }", {"o": owner, "n": ns, "k": key})
    ex = r["data"]["metafieldDefinitions"]["nodes"]
    if ex:
        same = ex[0]["type"]["name"] == typ
        plan.append((owner, f"{ns}.{key}", typ, "esiste" if same else f"esiste con tipo {ex[0]['type']['name']} (CONFLITTO: nessuna modifica)"))
        continue
    plan.append((owner, f"{ns}.{key}", typ, "da creare"))
    if apply:
        d = {"ownerType": owner, "namespace": ns, "key": key, "type": typ, "name": name, "description": desc, "access": {"storefront": "PUBLIC_READ"}}
        if val: d["validations"] = val
        res = gql("mutation($d:MetafieldDefinitionInput!){ metafieldDefinitionCreate(definition:$d){ createdDefinition{ id } userErrors{ message } } }", {"d": d})
        print("create", ns, key, res["data"]["metafieldDefinitionCreate"])
for row in plan:
    print(" | ".join(row))
print("DRY RUN" if not apply else "APPLIED")
