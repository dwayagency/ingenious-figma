from lib import *
PUB=[{'publicationId':'gid://shopify/Publication/354888745307'}]
O=[('Consegna al piano','CP'),('Consegna al piano e ritiro usato (escluso smontaggio del vecchio)','CPR'),('Consegna al piano e installazione (escluso smontaggio del vecchio)','CPI'),('Consegna al piano, installazione e ritiro usato (no smontaggio del vecchio)','CPIR')]
G=[('forno-incasso','Forno da incasso','FORNO',(69,69,129,129),0),('lavastoviglie','Lavastoviglie','LAVAST',(69,69,129,129),0),('piano-cottura','Piano cottura (esclusi piani con cappa integrata)','PIANO',(69,69,135,135),1),('lavatrice-asciugatrice-incasso','Lavabiancheria / asciugatrice da incasso','LAVAB',(69,69,129,129),0),('frigorifero','Frigorifero (no americano)','FRIGO',(90,90,165,165),0),('frigorifero-americano','Frigorifero americano','FRIGOAM',(129,129,169,169),0)]
get=lambda h:q('query($h:String!){productByIdentifier(identifier:{handle:$h}){id status variants(first:5){nodes{id title price}}}}',{'h':h})['productByIdentifier']
SEO=[{'namespace':'seo','key':'hidden','type':'number_integer','value':'1'}]
for suf,t,c,pr,gas in G:
    h='servizio-consegna-'+suf
    if get(h):print('esiste',h);continue
    V=[]
    for (l,k),x in zip(O,pr):
        if gas and 'installazione' in l:l=l.replace('del vecchio)','del vecchio e tubo gas)')
        V.append((l,k,x))
    r=ok(q('mutation($i:ProductSetInput!){productSet(input:$i,synchronous:true){product{id variants(first:4){nodes{title price}}} userErrors{field message}}}',{'i':{'handle':h,'title':'Consegna e installazione · '+t,'productType':'Servizio','vendor':'Trovaincasso','status':'ACTIVE','tags':['mc-addon','servizio','no-garanzia','no-servizi','consegna-installazione'],'metafields':SEO,'productOptions':[{'name':'Servizio','values':[{'name':l} for l,_,_ in V]}],'variants':[{'optionValues':[{'optionName':'Servizio','name':l}],'price':f'{x:.2f}','sku':f'SRV-{c}-{k}','inventoryPolicy':'CONTINUE','inventoryItem':{'tracked':False,'requiresShipping':False},'taxable':True} for l,k,x in V]}}),'productSet')['product']
    print(h,[(v['title'][:34],v['price']) for v in r['variants']['nodes']]);ok(q('mutation($i:ID!,$p:[PublicationInput!]!){publishablePublish(id:$i,input:$p){userErrors{message}}}',{'i':r['id'],'p':PUB}),'publishablePublish')
g=get('garanzia-plus-3-anni')
ok(q('mutation($p:ID!,$v:[ProductVariantsBulkInput!]!){productVariantsBulkUpdate(productId:$p,variants:$v){userErrors{field message}}}',{'p':g['id'],'v':[{'id':g['variants']['nodes'][0]['id'],'price':'25.00','inventoryPolicy':'CONTINUE','inventoryItem':{'tracked':False,'requiresShipping':False}}]}),'productVariantsBulkUpdate')
print('garanzia',ok(q('mutation($p:ProductUpdateInput!){productUpdate(product:$p){product{status} userErrors{message}}}',{'p':{'id':g['id'],'status':'ACTIVE','tags':['mc-addon','servizio','no-garanzia','no-servizi'],'metafields':SEO}}),'productUpdate')['product']);ok(q('mutation($i:ID!,$p:[PublicationInput!]!){publishablePublish(id:$i,input:$p){userErrors{message}}}',{'i':g['id'],'p':PUB}),'publishablePublish')
for h in('servizio-consegna-al-piano','servizio-installazione','servizio-ritiro-usato'):
    x=get(h)
    if x and x['status']=='DRAFT':print('elimino bozza',h,q('mutation($i:ProductDeleteInput!){productDelete(input:$i){deletedProductId userErrors{message}}}',{'i':{'id':x['id']}})['productDelete'])
pg={p['handle']:p['id'] for p in q('{pages(first:50){nodes{id handle}}}')['pages']['nodes']}
for h,t in(('preferiti','I tuoi preferiti'),('confronta','Confronta')):
    if h not in pg:pg[h]=ok(q('mutation($p:PageCreateInput!){pageCreate(page:$p){page{id} userErrors{message}}}',{'p':{'title':t,'handle':h,'templateSuffix':h,'isPublished':True}}),'pageCreate')['page']['id'];print('pagina',h)
m=[x for x in q('{menus(first:20){nodes{id handle title}}}')['menus']['nodes'] if x['handle']=='barra-superiore'][0]
print(ok(q('mutation($id:ID!,$t:String!,$i:[MenuItemUpdateInput!]!){menuUpdate(id:$id,title:$t,items:$i){menu{items{title url}} userErrors{message}}}',{'id':m['id'],'t':m['title'],'i':[{'title':t,'type':'PAGE','resourceId':pg[h],'items':[]} for t,h in(('Aiuto','aiuto'),('Confronta','confronta'),('Contattaci','contact'))]}),'menuUpdate')['menu'])
