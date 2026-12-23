# Trovaincasso, 23/12/2026: discount code INCASSO30 and the "Promo" list (metaobject ti_promo) the theme picks it from.
from lib import *
import datetime
print(q('{shop{ianaTimezone}}'))
C={h:q('query($h:String!){collectionByIdentifier(identifier:{handle:$h}){id productsCount{count}}}',{'h':h})['collectionByIdentifier'] for h in('b2c-forni','b2c-piani-cottura','b2c-lavastoviglie')};print(C)
START=datetime.datetime.utcnow().replace(microsecond=0).isoformat()+'Z';END='2026-12-31T22:59:59Z'   # 23:59:59 in Italy
if not q('{codeDiscountNodeByCode(code:"INCASSO30"){id}}')['codeDiscountNodeByCode']:
    print(ok(q('mutation($d:DiscountCodeBasicInput!){discountCodeBasicCreate(basicCodeDiscount:$d){codeDiscountNode{id codeDiscount{... on DiscountCodeBasic{title status startsAt endsAt}}} userErrors{field message}}}',{'d':{'title':'INCASSO30','code':'INCASSO30','startsAt':START,'endsAt':END,'context':{'all':'ALL'},'customerGets':{'value':{'percentage':0.3},'items':{'collections':{'add':[x['id'] for x in C.values()]}}},'combinesWith':{'orderDiscounts':False,'productDiscounts':False,'shippingDiscounts':False}}}),'discountCodeBasicCreate'))
if not q('{metaobjectDefinitionByType(type:"ti_promo"){id}}')['metaobjectDefinitionByType']:
    f=lambda k,n,t,d='',r=False:{'key':k,'name':n,'type':t,'description':d,'required':r}
    print(ok(q('mutation($d:MetaobjectDefinitionCreateInput!){metaobjectDefinitionCreate(definition:$d){metaobjectDefinition{id type} userErrors{field message}}}',{'d':{'type':'ti_promo','name':'Promo','displayNameKey':'codice','access':{'storefront':'PUBLIC_READ'},'fieldDefinitions':[f('codice','Codice sconto','single_line_text_field','Deve esistere in Sconti, con le stesse date',True),f('sconto','Sconto in %','number_integer','Per esempio 30'),f('inizio','Inizio','date_time'),f('fine','Fine','date_time','Dopo questa data la promo sparisce dal sito',True)]}}),'metaobjectDefinitionCreate'))
print(ok(q('mutation($h:MetaobjectHandleInput!,$m:MetaobjectUpsertInput!){metaobjectUpsert(handle:$h,metaobject:$m){metaobject{handle displayName fields{key value}} userErrors{field message}}}',{'h':{'type':'ti_promo','handle':'incasso30'},'m':{'fields':[{'key':'codice','value':'INCASSO30'},{'key':'sconto','value':'30'},{'key':'inizio','value':START},{'key':'fine','value':END}]}}),'metaobjectUpsert'))
