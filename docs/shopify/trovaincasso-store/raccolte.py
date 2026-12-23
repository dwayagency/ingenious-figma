# Trovaincasso, 23/12/2026: the two hand-made collections of the home page.
from lib import *
import json
PUB=[{'publicationId':'gid://shopify/Publication/354888745307'}]
O=json.load(open('off.json'))
pick=lambda h,n,skip=():[x['id'] for x in O[h] if not any(s in x['handle'] for s in skip)][:n]
f=pick('b2c-forni',5,('microonde','mf25g'));p=pick('b2c-piani-cottura',5,('28-cm',));l=pick('b2c-lavastoviglie',5)
off=[x for t in zip(f,p,l) for x in t]
new=[];cur=None
while len(new)<10:
    r=q('query($c:String){products(first:200,after:$c,sortKey:CREATED_AT,reverse:true,query:"status:active -tag:mc-addon"){pageInfo{hasNextPage endCursor} nodes{id title vendor createdAt mediaCount{count} variants(first:1){nodes{price availableForSale}}}}}',{'c':cur})['products']
    for x in r['nodes']:
        v=x['variants']['nodes'][0]
        if x['mediaCount']['count'] and v['availableForSale'] and float(v['price'])>100 and sum(y['vendor']==x['vendor'] for y in new)<3 and len(new)<10:new.append(x)
    if not r['pageInfo']['hasNextPage']:break
    cur=r['pageInfo']['endCursor']
print([(x['vendor'],x['title'][:40],x['createdAt'][:10]) for x in new])
for h,t,ids in(('offerte-in-corso','Offerte',off),('novita-in-evidenza','Novità in evidenza',[x['id'] for x in new])):
    if q('query($h:String!){collectionByIdentifier(identifier:{handle:$h}){id}}',{'h':h})['collectionByIdentifier']:print('esiste',h);continue
    c=ok(q('mutation($i:CollectionInput!){collectionCreate(input:$i){collection{id handle} userErrors{field message}}}',{'i':{'title':t,'handle':h,'sortOrder':'MANUAL','products':ids}}),'collectionCreate')['collection']
    ok(q('mutation($i:ID!,$p:[PublicationInput!]!){publishablePublish(id:$i,input:$p){userErrors{message}}}',{'i':c['id'],'p':PUB}),'publishablePublish');print(c,len(ids))
