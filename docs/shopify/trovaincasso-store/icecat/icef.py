import json,re,sys,time,urllib.parse,urllib.request,urllib.error,concurrent.futures as F,collections as C
from pathlib import Path
from lib import *
import icedoc
W=Path('ice');W.mkdir(exist_ok=True)
E=[];cur=None
while 1:
    r=q('query($c:String){products(first:200,after:$c,query:"status:active -tag:mc-addon"){pageInfo{hasNextPage endCursor} nodes{id handle vendor variants(first:1){nodes{barcode}}}}}',{'c':cur})['products']
    E+=r['nodes']
    if not r['pageInfo']['hasNextPage']:break
    cur=r['pageInfo']['endCursor']
json.dump(E,open('ean.json','w'));T=[(x,(x['variants']['nodes'][0]['barcode'] or '').strip()) for x in E]
print('prodotti',len(E),'con EAN',sum(bool(b) for _,b in T),flush=True)
def go(t):
    x,g=t
    if not g:return x,'senza ean',None
    f=W/f'{g}.json'
    if f.exists():d=json.loads(f.read_text());return x,d['s'],d.get('d')
    for k in range(3):
        try:
            r=json.load(urllib.request.urlopen('https://live.icecat.biz/api?'+urllib.parse.urlencode({'UserName':'openIcecat-live','Language':'it','GTIN':g}),timeout=25))['data'];d={'s':'ok','d':{'docs':icedoc.documents(r),'sheet':icedoc.sheet(r)}};break
        except urllib.error.HTTPError as e:
            if e.code==429 or e.code>=500:time.sleep(3*(k+1));d=None;continue
            d={'s':f'http{e.code}'};break
        except Exception as e:d=None;time.sleep(1)
    if not d:return x,'errore',None
    f.write_text(json.dumps(d,ensure_ascii=False));time.sleep(.1);return x,d['s'],d.get('d')
c=C.Counter();v=C.Counter();n=C.Counter()
with F.ThreadPoolExecutor(5) as ex:
    for i,(x,s,d) in enumerate(ex.map(go,T)):
        c[s]+=1
        if d:
            c['pdf']+=bool(d['docs']);c['scheda']+=bool(d['sheet'])
            for z in d['docs']:n[z['nome']]+=1
        if s!='ok':v[x['vendor']]+=1
        if i%300==0:print(i,dict(c),flush=True)
print('FINE',dict(c),n.most_common(),v.most_common(15),flush=True)
