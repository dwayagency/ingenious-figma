#!/usr/bin/env python3
"""catalog_quality.py <inv dir> <out dir> — quantitative catalogue anomalies from inventory products.json."""
import json, sys, re, collections, csv, os, html
INV, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
P = json.load(open(f'{INV}/products.json'))

def mf(p, ns, key):
    for m in p['metafields']['nodes']:
        if m['namespace'] == ns and m['key'] == key: return m['value']
    return None

def ean_valid(code):
    c = re.sub(r'\s', '', code or '')
    if not re.fullmatch(r'\d{8}|\d{12}|\d{13}|\d{14}', c): return False
    digits = [int(x) for x in c]; check = digits.pop()
    s = sum(d * (3 if i % 2 == 0 else 1) for i, d in enumerate(reversed(digits)))
    return (10 - s % 10) % 10 == check

SERVICE_HANDLES = {'garanzia-plus-3-anni'}
def is_service(p):
    t = [x.lower() for x in p['tags']]
    return p['handle'] in SERVICE_HANDLES or 'servizio' in t or 'servizi' in t or p['productType'].lower() in ('servizio', 'servizi', 'garanzia') or p['handle'].startswith('servizio-')

issues = collections.defaultdict(list)
sku_map = collections.defaultdict(list); ean_map = collections.defaultdict(list); desc_map = collections.defaultdict(list)
cats = collections.Counter(); status = collections.Counter(); kinds = collections.Counter()
per_cat_missing = collections.defaultdict(collections.Counter)
mf_cov = collections.Counter()
rows = []
for p in P:
    status[p['status']] += 1
    svc = is_service(p); kinds['servizio' if svc else 'fisico'] += 1
    cat = mf(p, 'catalog', 'categoria') or '(nessuna categoria)'
    cats[cat] += 1
    for m in p['metafields']['nodes']: mf_cov[m['namespace'] + '.' + m['key']] += 1
    vs = p['variants']['nodes']
    ident = p['handle']
    if len(vs) > 1: issues['varianti_multiple (il progetto prevede prodotti senza varianti)'].append(ident)
    for v in vs:
        sku = (v['sku'] or '').strip(); bc = (v['barcode'] or '').strip()
        if not sku: issues['sku_mancante'].append(ident)
        else: sku_map[sku].append(ident)
        if not svc:
            if not bc: issues['ean_mancante'].append(ident)
            elif not ean_valid(bc): issues['ean_non_valido'].append(f'{ident} ({bc})')
            else: ean_map[bc].append(ident)
        price = float(v['price'] or 0)
        if price <= 0: issues['prezzo_zero_o_mancante'].append(ident)
        cap = v['compareAtPrice']
        if cap is not None and float(cap) > 0 and float(cap) <= price: issues['compare_at_non_maggiore_del_prezzo'].append(f'{ident} ({cap} <= {price})')
        w = ((v['inventoryItem'] or {}).get('measurement') or {}).get('weight') or {}
        if not svc and (not w or not w.get('value')): issues['peso_mancante_o_zero'].append(ident)
        if svc and (v['inventoryItem'] or {}).get('requiresShipping'): issues['servizio_con_spedizione_richiesta'].append(ident)
        if not svc and not (v['inventoryItem'] or {}).get('tracked'): issues['inventario_non_tracciato'].append(ident)
        if v['inventoryPolicy'] == 'CONTINUE' and not svc: issues['vendita_oltre_disponibilita (CONTINUE)'].append(ident)
        if not svc and (v['inventoryQuantity'] or 0) <= 0: issues['quantita_zero_o_negativa'].append(f"{ident} ({v['inventoryQuantity']})")
    if (p['mediaCount'] or {}).get('count', 0) == 0: issues['senza_immagini'].append(ident)
    d = re.sub(r'<[^>]+>', ' ', p['descriptionHtml'] or ''); d = re.sub(r'\s+', ' ', html.unescape(d)).strip()
    if not d: issues['descrizione_mancante'].append(ident)
    elif len(d) >= 40: desc_map[d[:400]].append(ident)
    if not (p['vendor'] or '').strip(): issues['brand_mancante'].append(ident)
    if len(p['title']) < 15: issues['titolo_corto (<15 caratteri)'].append(f"{ident} ({p['title']})")
    if not svc and cat == '(nessuna categoria)': issues['categoria_mancante'].append(ident)
    pubs = (p['resourcePublicationsCount'] or {}).get('count', 0)
    if p['status'] == 'ACTIVE' and pubs == 0: issues['attivo_non_pubblicato'].append(ident)
    if p['status'] != 'ACTIVE' and p['onlineStoreUrl']: issues['non_attivo_ma_con_url'].append(ident)
    if not svc:
        for k in ['filter_energy_class', 'filter_width', 'filter_depth', 'filter_color', 'filter_placement']:
            if not mf(p, 'icecat', k): per_cat_missing[cat][k] += 1
        for k in ['etichetta_energetica', 'scheda_eprel', 'manuale']:
            if not mf(p, 'custom', k): per_cat_missing[cat]['custom.' + k] += 1
    rows.append({'handle': ident, 'status': p['status'], 'tipo': 'servizio' if svc else 'fisico', 'categoria': cat, 'vendor': p['vendor'],
                 'sku': ';'.join(v['sku'] or '' for v in vs), 'barcode': ';'.join(v['barcode'] or '' for v in vs),
                 'prezzo': ';'.join(v['price'] for v in vs), 'immagini': (p['mediaCount'] or {}).get('count', 0)})
for sku, hs in sku_map.items():
    if len(hs) > 1: issues['sku_duplicato'].append(f"{sku}: {', '.join(hs)}")
for e, hs in ean_map.items():
    if len(hs) > 1: issues['ean_duplicato'].append(f"{e}: {', '.join(hs)}")
dup_desc = [hs for hs in desc_map.values() if len(hs) > 1]
for hs in dup_desc: issues['descrizione_duplicata'].append(', '.join(hs[:6]) + (f' (+{len(hs)-6})' if len(hs) > 6 else ''))

summary = {'prodotti': len(P), 'stato': dict(status), 'tipo': dict(kinds), 'categorie': dict(cats.most_common()),
           'anomalie': {k: len(v) for k, v in sorted(issues.items(), key=lambda x: -len(x[1]))},
           'copertura_metafield': dict(mf_cov.most_common()),
           'dati_tecnici_mancanti_per_categoria': {c: dict(v) for c, v in per_cat_missing.items()}}
json.dump(summary, open(f'{OUT}/summary.json', 'w'), indent=1, ensure_ascii=False)
with open(f'{OUT}/anomalie.csv', 'w', newline='') as f:
    w = csv.writer(f); w.writerow(['anomalia', 'riferimento'])
    for k, v in issues.items():
        for x in v: w.writerow([k, x])
with open(f'{OUT}/prodotti.csv', 'w', newline='') as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)
print(json.dumps({k: summary[k] for k in ['prodotti', 'stato', 'tipo', 'anomalie']}, indent=1, ensure_ascii=False))
