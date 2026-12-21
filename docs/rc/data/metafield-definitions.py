#!/usr/bin/env python3
"""Idempotent creation of the product metafield definitions the theme already reads but the store lacks.

DRY-RUN by default: prints what it would create. With --apply it calls metafieldDefinitionCreate, and only
for definitions that do not exist yet (namespace + key). It never changes values or existing definitions.
Usage:
  SHOP=mistercucina-azh6x0ib.myshopify.com TOKEN=<admin token> python3 metafield-definitions.py          # dry-run
  SHOP=… TOKEN=… python3 metafield-definitions.py --apply                                                    # create
The token is read from the environment, never stored. Run --apply only with the client's approval.
"""
import json, os, sys, urllib.request

DEFS = [
    # namespace, key, type, name, description
    ('custom', 'etichetta_energetica', 'file_reference', 'Etichetta energetica UE', 'PDF/immagine dell\'etichetta energetica (EPREL o fornitore). PDP: link "Etichetta energetica".'),
    ('custom', 'scheda_eprel', 'url', 'Scheda informativa EPREL', 'URL pubblico della scheda prodotto EPREL. PDP: link "Scheda informativa EPREL".'),
    ('custom', 'manuale', 'file_reference', "Manuale d'uso", 'PDF del manuale. PDP: link "Manuale d\'uso (PDF)".'),
    ('custom', 'altri_modelli', 'list.product_reference', 'Altre misure e colori', 'Prodotti dello stesso modello base in altra misura/finitura. PDP: blocco "Altre misure e colori".'),
    ('custom', 'dimensione_colore', 'single_line_text_field', 'Etichetta misura/colore', 'Testo della pillola, es. "90 cm · Nero". PDP: pillole "Altre misure e colori".'),
    ('custom', 'prezzo_minimo_30_giorni', 'money', 'Prezzo più basso 30 giorni', 'Omnibus: prezzo più basso nei 30 giorni prima dello sconto. PDP: blocco "MC · Risparmio".'),
    ('custom', 'disponibilita', 'single_line_text_field', 'Disponibilità (override)', 'disponibile | ordinazione | non_disponibile. Se presente prevale su icecat.filter_pronta_consegna.'),
]

def gql(shop, token, query, variables=None):
    req = urllib.request.Request(f'https://{shop}/admin/api/2025-10/graphql.json', data=json.dumps({'query': query, 'variables': variables or {}}).encode(),
                                 headers={'Content-Type': 'application/json', 'X-Shopify-Access-Token': token})
    return json.loads(urllib.request.urlopen(req).read())

def main():
    apply = '--apply' in sys.argv
    shop, token = os.environ.get('SHOP'), os.environ.get('TOKEN')
    existing = set()
    if shop and token:
        d = gql(shop, token, '{ metafieldDefinitions(first: 250, ownerType: PRODUCT) { nodes { namespace key } } }')
        existing = {(n['namespace'], n['key']) for n in d['data']['metafieldDefinitions']['nodes']}
    elif apply:
        sys.exit('SHOP and TOKEN are required with --apply')
    for ns, key, typ, name, desc in DEFS:
        if (ns, key) in existing:
            print(f'exists   {ns}.{key}'); continue
        if not apply:
            print(f'would create {ns}.{key} ({typ})'); continue
        r = gql(shop, token, '''mutation($d: MetafieldDefinitionInput!) { metafieldDefinitionCreate(definition: $d) {
              createdDefinition { id } userErrors { field message code } } }''',
                {'d': {'namespace': ns, 'key': key, 'type': typ, 'name': name, 'description': desc, 'ownerType': 'PRODUCT'}})
        print('created' if r['data']['metafieldDefinitionCreate']['createdDefinition'] else r, f'{ns}.{key}')

if __name__ == '__main__':
    main()
