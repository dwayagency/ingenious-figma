import json,subprocess,csv,time
q=lambda a,v={}:json.loads(subprocess.run(['./q.sh',a,json.dumps(v)],capture_output=True,text=True).stdout)
plan=json.load(open('plan.json'));D=json.load(open('desc.json'));K=['reparto','famiglia','categoria','sottocategoria']
rows=[(D[h]['id'],k,v,h) for h,t,ve,r,w in plan for k,v in zip(K,r) if v]
w=csv.writer(open('/home/user/ingenious-figma/docs/shopify/trovaincasso-store/classificazione-prodotti.csv','w'));w.writerow(['handle','titolo','marca']+K+['criterio'])
for h,t,ve,r,c in plan:w.writerow([h,t,ve]+[a or '' for a in r]+[c])
M='mutation($m:[MetafieldsSetInput!]!){metafieldsSet(metafields:$m){metafields{id} userErrors{field message}}}';ok=0;er=[]
for i in range(0,len(rows),25):
    b=rows[i:i+25]
    for _ in range(5):
        r=q(M,{'m':[{'ownerId':a,'namespace':'catalog','key':k,'type':'single_line_text_field','value':v} for a,k,v,h in b]})
        if r.get('data'):break
        time.sleep(3)
    s=(r.get('data') or {}).get('metafieldsSet') or {};ok+=len(s.get('metafields') or []);er+=s.get('userErrors') or ([] if s else [str(r)[:200]])
print('campi',len(rows),'scritti',ok,'errori',er[:5])
