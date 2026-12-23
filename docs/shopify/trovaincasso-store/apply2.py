import json,os,glob,subprocess
from lib import *
OUT='/home/user/ingenious-figma/docs/shopify/trovaincasso-store/'
# --- backup menu + collections
m=q('{menus(first:10){nodes{id handle title items{id title type url resourceId items{id title type url resourceId items{id title type url resourceId}}}}}}')['menus']['nodes'];json.dump(m,open(OUT+'menu-backup-2026-12-23.json','w'),ensure_ascii=False,indent=1)
# --- definitions
defs=[('custom','sottocategorie','Sottocategorie','list.collection_reference'),('custom','famiglia','Famiglia (livello superiore)','collection_reference'),('custom','reparto','Reparto','collection_reference'),('plc','categoria','Categoria (livello superiore)','list.collection_reference'),('custom','foto_ambiente','Foto ambientata','file_reference'),('custom','guida_titolo','Guida: titolo','single_line_text_field'),('custom','guida_testo','Guida: testo','multi_line_text_field')]
for ns,k,n,t in defs:
    d={'name':n,'namespace':ns,'key':k,'type':t,'ownerType':'COLLECTION','pin':True}
    if t=='file_reference':d['validations']=[{'name':'file_type_options','value':'["Image"]'}]
    r=q('mutation($d:MetafieldDefinitionInput!){metafieldDefinitionCreate(definition:$d){createdDefinition{id} userErrors{code message}}}',{'d':d})['metafieldDefinitionCreate']
    print(k,'creato' if r['createdDefinition'] else r['userErrors'])
# --- photos
fs=sorted(glob.glob('/home/user/ingenious-figma/docs/shopify/trovaincasso-foto-home/*.jpg'))
have={os.path.basename(x['image']['url'].split('?')[0]) for x in q('{files(first:100,query:"filename:ti-home*"){nodes{... on MediaImage{image{url}}}}}')['files']['nodes'] if x.get('image')}
fs=[f for f in fs if os.path.basename(f) not in have]
if fs:
    st=ok(q('mutation($i:[StagedUploadInput!]!){stagedUploadsCreate(input:$i){stagedTargets{url resourceUrl parameters{name value}} userErrors{message}}}',{'i':[{'filename':os.path.basename(f),'mimeType':'image/jpeg','resource':'IMAGE','httpMethod':'POST','fileSize':str(os.path.getsize(f))} for f in fs]}),'stagedUploadsCreate')['stagedTargets']
    ps=[]
    for f,s in zip(fs,st):
        a=['curl','-s','-o','/dev/null','-w','%{http_code}','-X','POST',s['url']]
        for p in s['parameters']:a+=['--form-string',f"{p['name']}={p['value']}"]
        ps.append(subprocess.Popen(a+['-F','file=@'+f],stdout=subprocess.PIPE,text=True))
    print('upload',[p.communicate()[0] for p in ps])
    ALT={'hero-piani-aspiranti':'Piano a induzione con cappa integrata su un’isola','forni':'Forno da incasso in una colonna in legno','frigoriferi':'Frigorifero combinato da incasso aperto','cappe':'Cappa a parete su piastrelle verdi','lavastoviglie':'Lavastoviglie da incasso aperta','kit-cucina':'Forno da incasso in una cucina verde scuro','collezione':'Isola con piano a induzione e cappa','chi-siamo':'Due tecnici mostrano un tablet a una cliente','consegna':'Due addetti consegnano un elettrodomestico','usato':'Un addetto ritira un vecchio frigorifero','garanzia':'Lavastoviglie da incasso in una cucina verde','prezzi':'Piano cottura a gas visto dall’alto','piano-gas':'Pentola su un piano cottura a gas','dettaglio-forno':'Forno da incasso in acciaio'}
    r=ok(q('mutation($f:[FileCreateInput!]!){fileCreate(files:$f){files{id fileStatus} userErrors{message code}}}',{'f':[{'originalSource':s['resourceUrl'],'contentType':'IMAGE','filename':os.path.basename(f),'alt':ALT.get(os.path.basename(f)[8:-4],'Cucina con elettrodomestici da incasso')} for f,s in zip(fs,st)]}),'fileCreate');print('foto create',len(r['files'] or []))
# --- page
if not [p for p in q('{pages(first:50){nodes{handle}}}')['pages']['nodes'] if p['handle']=='marche']:
    print(ok(q('mutation($p:PageCreateInput!){pageCreate(page:$p){page{id handle templateSuffix} userErrors{message}}}',{'p':{'title':'Marche','handle':'marche','templateSuffix':'marche','isPublished':True}}),'pageCreate')['page'])
# --- helper collections
ex={c['handle'] for c in q('{collections(first:250){nodes{handle}}}')['collections']['nodes']}
NS=[{'column':'VARIANT_PRICE','relation':'GREATER_THAN','condition':'0'},{'column':'TYPE','relation':'NOT_EQUALS','condition':'Servizio'}]
for h,t,o,rl in [('novita','Novità','CREATED_DESC',NS),('piu-venduti','Più venduti','BEST_SELLING',NS),('promo','Promo','BEST_SELLING',[{'column':'IS_PRICE_REDUCED','relation':'IS_SET','condition':''}]+NS[1:])]:
    if h in ex:continue
    c=ok(q('mutation($i:CollectionInput!){collectionCreate(input:$i){collection{id handle} userErrors{field message}}}',{'i':{'title':t,'handle':h,'sortOrder':o,'ruleSet':{'appliedDisjunctively':False,'rules':rl}}}),'collectionCreate')['collection'];print(c)
    if c:ok(q('mutation($i:ID!,$p:[PublicationInput!]!){publishablePublish(id:$i,input:$p){userErrors{message}}}',{'i':c['id'],'p':[{'publicationId':'gid://shopify/Publication/354888745307'}]}),'publishablePublish')
# --- draft services
for h,t in [('servizio-consegna-al-piano','Consegna al piano'),('servizio-installazione','Installazione a domicilio'),('servizio-ritiro-usato','Ritiro dell’usato'),('garanzia-plus-3-anni','Garanzia+ 3 anni')]:
    if q('query($h:String!){productByIdentifier(identifier:{handle:$h}){id}}',{'h':h})['productByIdentifier']:continue
    print(ok(q('mutation($p:ProductCreateInput!){productCreate(product:$p){product{handle status} userErrors{message}}}',{'p':{'title':t,'handle':h,'productType':'Servizio','vendor':'Trovaincasso','tags':['mc-addon'],'status':'DRAFT'}}),'productCreate')['product'])
