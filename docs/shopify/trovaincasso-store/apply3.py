import json,csv
from lib import *
if not q('{metafieldDefinitions(ownerType:COLLECTION,first:5,namespace:"custom",key:"foto_ambiente"){nodes{id}}}')['metafieldDefinitions']['nodes']:
    print('foto_ambiente',q('mutation($d:MetafieldDefinitionInput!){metafieldDefinitionCreate(definition:$d){createdDefinition{id} userErrors{code message}}}',{'d':{'name':'Foto ambientata','namespace':'custom','key':'foto_ambiente','type':'file_reference','ownerType':'COLLECTION','pin':True}})['metafieldDefinitionCreate'])
col={c['handle']:c for c in q('{collections(first:250){nodes{id handle title templateSuffix productsCount{count}}}}')['collections']['nodes']}
rows=list(csv.reader(open('tree.csv')))[1:];par={r[0]:r[3] for r in rows};lev={r[0]:r[2] for r in rows}
miss=[h for h in col if h.startswith('b2c-') and h not in par];print('fuori albero',miss)
kids={}
for h in par:
    if par[h]:kids.setdefault(par[h],[]).append(h)
ms=[];ref=lambda h:col[h]['id']
for h in par:
    if h not in col:continue
    P=par[h]
    if lev[h]=='Sottocategoria' and P in col:ms.append((h,'plc','categoria','list.collection_reference',json.dumps([ref(P)])))
    if lev[h]=='Categoria' and P in col:ms.append((h,'custom','famiglia','collection_reference',ref(P)))
    if lev[h]=='Famiglia' and P in col:ms.append((h,'custom','reparto','collection_reference',ref(P)))
    k=[c for c in kids.get(h,[]) if c in col]
    if k and lev[h]=='Categoria':ms.append((h,'custom','sottocategorie','list.collection_reference',json.dumps([ref(c) for c in k])))
img={x['image']['url'].split('?')[0].split('/')[-1]:x['id'] for x in q('{files(first:100,query:"filename:ti-home*"){nodes{... on MediaImage{id image{url}}}}}')['files']['nodes'] if x.get('image')};print('foto pronte',len(img))
for h,f in {'b2c-cappe-a-parete':'cappe','b2c-cappe-a-isola':'collezione','b2c-cappe-da-piano-downdraft':'hero-piani-aspiranti','b2c-forni':'forni','b2c-piani-cottura':'piano-gas','b2c-frigoriferi':'frigoriferi','b2c-lavastoviglie':'lavastoviglie'}.items():ms.append((h,'custom','foto_ambiente','file_reference',img[f'ti-home-{f}.jpg']))
n=0
for i in range(0,len(ms),25):
    r=ok(q('mutation($m:[MetafieldsSetInput!]!){metafieldsSet(metafields:$m){metafields{id} userErrors{field message}}}',{'m':[{'ownerId':ref(h),'namespace':a,'key':k,'type':t,'value':v} for h,a,k,t,v in ms[i:i+25]]}),'metafieldsSet');n+=len(r['metafields'] or [])
print('campi collezioni',n,'di',len(ms))
for h in [x for x in par if lev[x]=='Famiglia' and x in ('b2c-cottura','b2c-cappe','b2c-freddo','b2c-lavaggio','b2c-lavelli-e-miscelatori')]+['b2c-piccolo-elettrodomestico','b2c-accessori']:
    print(h,ok(q('mutation($i:CollectionInput!){collectionUpdate(input:$i){collection{templateSuffix} userErrors{message}}}',{'i':{'id':ref(h),'templateSuffix':'categoria-principale'}}),'collectionUpdate')['collection'])
# menu
def it(h,d,t=None):return {'title':t or col[h]['title'],'type':'COLLECTION','resourceId':ref(h),'items':[it(c,d-1) for c in kids.get(h,[]) if c in col] if d else []}
pg=[p for p in q('{pages(first:50){nodes{id handle}}}')['pages']['nodes'] if p['handle']=='marche'][0]['id']
items=[{'title':'Tutte le categorie','type':'COLLECTIONS','url':'/collections','items':[]}]+[it(h,2) for h in ('b2c-cottura','b2c-cappe','b2c-freddo','b2c-lavaggio','b2c-lavelli-e-miscelatori')]+[it('b2c-piccolo-elettrodomestico',2,'Piccoli elettrodomestici'),it('b2c-accessori',2,'Accessori'),{'title':'Marche','type':'PAGE','resourceId':pg,'items':[]},{'title':'Promo','type':'COLLECTION','resourceId':ref('promo'),'items':[]}]
M=[m for m in q('{menus(first:10){nodes{id handle title}}}')['menus']['nodes'] if m['handle']=='main-menu'][0]
r=ok(q('mutation($id:ID!,$t:String!,$i:[MenuItemUpdateInput!]!){menuUpdate(id:$id,title:$t,items:$i){menu{items{title items{title}}} userErrors{field message}}}',{'id':M['id'],'t':M['title'],'i':items}),'menuUpdate')
print([(x['title'],len(x['items'])) for x in (r['menu'] or {}).get('items',[])])
