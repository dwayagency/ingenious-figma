#!/usr/bin/env python3
"""inventory.py <outdir> — read-only full inventory of the store (Admin GraphQL, paginated). No writes."""
import json, subprocess, sys, os, time
S = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)

def gql(query, variables=None):
    body = {'query': query, 'variables': variables or {}}
    path = os.path.join(S, 'q-inv.json')
    open(path, 'w').write(json.dumps(body))
    for attempt in range(5):
        raw = subprocess.check_output(['bash', os.path.join(S, 'gql.sh'), path])
        d = json.loads(raw)
        if 'errors' in d and any('THROTTLED' in json.dumps(e) for e in d['errors']):
            time.sleep(2 + attempt * 2); continue
        return d
    return d

def paged(field, nodeq, extra=''):
    out, cur = [], None
    while True:
        after = f', after: "{cur}"' if cur else ''
        q = '{ %s(first: 100%s%s) { pageInfo { hasNextPage endCursor } nodes { %s } } }' % (field, after, extra, nodeq)
        d = gql(q)
        if 'data' not in d or d['data'] is None:
            return out, d.get('errors')
        conn = d['data'][field]
        out += conn['nodes']
        if not conn['pageInfo']['hasNextPage']:
            return out, None
        cur = conn['pageInfo']['endCursor']

PRODUCT = '''id handle title status vendor productType tags templateSuffix createdAt updatedAt publishedAt
 onlineStoreUrl totalInventory tracksInventory hasOnlyDefaultVariant
 descriptionHtml
 seo { title description }
 resourcePublicationsCount { count }
 mediaCount { count }
 featuredMedia { ... on MediaImage { image { url width height altText } } }
 options { name values }
 variants(first: 20) { nodes { id title sku barcode price compareAtPrice taxable inventoryPolicy inventoryQuantity
   inventoryItem { tracked requiresShipping measurement { weight { value unit } } } } }
 metafields(first: 60) { nodes { namespace key type value } }'''

res = {}
prods, err = paged('products', PRODUCT)
res['products_error'] = err
json.dump(prods, open(f'{OUT}/products.json', 'w'))
cols, err = paged('collections', 'id handle title sortOrder productsCount { count } resourcePublicationsCount { count } ruleSet { appliedDisjunctively rules { column relation condition } } descriptionHtml image { url } templateSuffix metafields(first: 20) { nodes { namespace key type value } }')
json.dump(cols, open(f'{OUT}/collections.json', 'w')); res['collections_error'] = err

single = {
 'shop': '{ shop { name email contactEmail currencyCode myshopifyDomain primaryDomain { url host } plan { displayName partnerDevelopment shopifyPlus } ianaTimezone timezoneAbbreviation weightUnit taxesIncluded taxShipping billingAddress { city province country } customerAccounts features { storefront } } }',
 'locales': '{ shopLocales { locale primary published } }',
 'markets': '{ markets(first: 20) { nodes { name handle status type enabled currencySettings { baseCurrency { currencyCode } } } } }',
 'locations': '{ locations(first: 50) { nodes { id name isActive fulfillsOnlineOrders address { city province countryCode } } } }',
 'pages': '{ pages(first: 100) { nodes { id handle title isPublished templateSuffix bodySummary } } }',
 'blogs': '{ blogs(first: 20) { nodes { id handle title articlesCount { count } } } }',
 'policies': '{ shop { shopPolicies { type title url } } }',
 'menus': '{ menus(first: 50) { nodes { id handle title items { title type url resourceId items { title type url resourceId items { title url } } } } } }',
 'discounts': '{ discountNodes(first: 100) { nodes { id discount { __typename ... on DiscountCodeBasic { title status startsAt endsAt usageLimit appliesOncePerCustomer asyncUsageCount combinesWith { productDiscounts orderDiscounts shippingDiscounts } minimumRequirement { __typename } customerGets { value { __typename ... on DiscountPercentage { percentage } ... on DiscountAmount { amount { amount } } } items { __typename ... on AllDiscountItems { allItems } ... on DiscountProducts { products(first:10){nodes{handle}} } ... on DiscountCollections { collections(first:10){nodes{handle}} } } } codes(first:5){ nodes { code } } } ... on DiscountAutomaticBasic { title status startsAt endsAt } ... on DiscountCodeFreeShipping { title status startsAt endsAt } ... on DiscountAutomaticFreeShipping { title status startsAt endsAt } ... on DiscountCodeBxgy { title status } ... on DiscountAutomaticBxgy { title status } } } } }',
 'delivery': '{ deliveryProfiles(first: 20) { nodes { id name default productVariantsCount { count } profileLocationGroups { locationGroup { id } locationGroupZones(first: 30) { nodes { zone { name countries { code { countryCode restOfWorld } provinces { code } } } methodDefinitions(first: 30) { nodes { name active rateProvider { __typename ... on DeliveryRateDefinition { price { amount currencyCode } } } methodConditions { field operator conditionCriteria { __typename ... on Weight { value unit } ... on MoneyV2 { amount currencyCode } } } } } } } } } } }',
 'apps': '{ appInstallations(first: 50) { nodes { app { title handle developerName } } } }',
 'currentApp': '{ currentAppInstallation { app { title handle } accessScopes { handle } } }',
 'webPixel': '{ webPixel { id settings } }',
 'scriptTags': '{ scriptTags(first: 50) { nodes { src displayScope } } }',
 'metafieldDefsProduct': '{ metafieldDefinitions(first: 100, ownerType: PRODUCT) { nodes { namespace key name type { name } metafieldsCount pinnedPosition } } }',
 'metafieldDefsCollection': '{ metafieldDefinitions(first: 100, ownerType: COLLECTION) { nodes { namespace key name type { name } metafieldsCount } } }',
 'metafieldDefsVariant': '{ metafieldDefinitions(first: 100, ownerType: PRODUCTVARIANT) { nodes { namespace key name type { name } metafieldsCount } } }',
 'metafieldDefsShop': '{ metafieldDefinitions(first: 100, ownerType: SHOP) { nodes { namespace key name type { name } metafieldsCount } } }',
 'metaobjectDefs': '{ metaobjectDefinitions(first: 50) { nodes { type name metaobjectsCount fieldDefinitions { key type { name } } } } }',
 'payments': '{ shop { paymentSettings { supportedDigitalWallets } } }',
 'customerPrivacy': '{ shop { features { storefront } } }',
 'publications': '{ publications(first: 20) { nodes { id name } } }',
 'counts': '{ productsCount { count } collectionsCount { count } }',
}
for k, q in single.items():
    d = gql(q)
    res[k] = d.get('data') if d.get('data') else {'errors': [e.get('message') for e in d.get('errors', [])][:3]}
json.dump(res, open(f'{OUT}/store.json', 'w'), indent=1)
print('products', len(prods), 'collections', len(cols))
for k, v in res.items():
    if isinstance(v, dict) and 'errors' in v: print('ERR', k, v['errors'])
