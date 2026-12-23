import json,sys,time
from lib import *
E=json.load(open('ean.json'));M=[];ids=[];big=0
for x in E:
    f='ice/'+(x['variants']['nodes'][0]['barcode'] or '').strip()+'.json'
    try:d=json.load(open(f)).get('d')
    except FileNotFoundError:continue
    if not d:continue
    ids.append(x['id'])
    for ns,k,v in(('custom','documenti',d['docs']),('icecat','scheda',d['sheet'])):
        if v:s=json.dumps(v,ensure_ascii=False);big=max(big,len(s.encode()));M.append({'ownerId':x['id'],'namespace':ns,'key':k,'type':'json','value':s})
print(len(ids),'prodotti',len(M),'campi, il più grande',big,'byte',flush=True)
if '--apply' in sys.argv:
    json.dump(ids,open('icecat-scritti.json','w'));er=[]
    for i in range(0,len(M),24):
        for _ in range(30):
            r=q('mutation($m:[MetafieldsSetInput!]!){metafieldsSet(metafields:$m){metafields{id} userErrors{field message}}}',{'m':M[i:i+24]})
            if r and r['metafieldsSet']:break
            time.sleep(2)
        er+=r['metafieldsSet']['userErrors']
        if i%240==0:print(i,flush=True)
    print('scritti, errori',len(er),er[:3],flush=True)
