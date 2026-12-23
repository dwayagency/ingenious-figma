import json,re,collections as C,csv
p=json.load(open('p.json'));D=json.load(open('desc.json'));mf=lambda x:{m['namespace']+'.'+m['key']:m['value'] for m in x['metafields']['nodes']}
GE,AC='GRANDE ELETTRODOMESTICO','ACCESSORI'
MI=(GE,'Lavelli e miscelatori','Miscelatori');AL=(AC,'Accessori per lavelli e miscelatori','Accessori lavelli');AM=(AC,'Accessori per lavelli e miscelatori','Accessori miscelatori');AK=(AC,'Accessori per elettrodomestici','Accessori cappe');CA=(GE,'Cottura','Macchine caffè e cassetti da incasso')
def rule(x):
    t=x['title'];d=D[x['handle']]['description'];s=(t+' '+d).lower();v=x['vendor']
    if 'climatizzatore' in s:return None,'climatizzatori: nessuna categoria nell\'albero'
    if re.search(r'disincrostante|panno per la pulizia|alzata girevole',s):return None,'pulizia / varie: nessuna categoria adatta'
    if 'teppanyaki' in s:return(GE,'Cottura','Piani cottura',''),'teppanyaki'
    if re.search(r'scaldavivande|scaldapiatti|armadi riscaldati',s):return CA+('Cassetti scaldavivande',),'scaldavivande'
    if 'sottovuoto' in s:return CA+('Cassetti sottovuoto',),'sottovuoto'
    if re.search(r'cassetto|sommelier',s) and v in('Smeg','Hotpoint'):return CA+('',),'cassetto'
    if v=='Smeg' and 'cucina' in t.lower():return(GE,'Cottura','Cucine a libera installazione','Cucine con piano a gas'),'cucina con piano a gas'
    if 'piano cottura' in t.lower() and 'accessorio' in t.lower():return(AC,'Accessori per elettrodomestici','Accessori piani cottura',''),'accessorio piano'
    if 'cappa' in s and ('accessorio' in s or 'prolunga' in s or 'kit' in s) or 'kit filtrante' in s:return AK+(('Camini e prolunghe' if 'prolunga' in s else 'Kit ricircolo' if 'kit filtrante' in s else ''),),'accessorio cappa'
    if re.search(r"filtr\w+ (dell'|d'|per l')?acqua|filtraggio acqua",s) and 'beccuccio' not in s and 'rubinetto cromo' not in s:return AM+('Cartucce filtranti',),'filtro acqua'
    if 'tagliere' in s:return AL+('Taglieri',),'tagliere'
    if 'scolapiatti' in s:return AL+('Scolapiatti',),'scolapiatti'
    if re.search(r'cestell|strainer|vaschett|colapasta',s):return AL+('Vaschette e cestelli',),'cestello'
    if re.search(r'piletta|accessorio idraulico|scarico',s) and 'beccuccio' not in s:return AL+('Piletta e scarichi',),'scarico'
    if re.search(r'tappetino|organizzatore|tritarifiuti',s):return AL+('',),'altro accessorio lavello'
    tap=v=='Nobili' or t.lower().startswith('franke lina') or re.search(r'rubinett|miscelator|beccuccio|canna|bocca|doccia|doccetta|erogazion',s)
    if tap:
        sub=''
        if re.search(r'sorgente filtra|depurat|acqua filtrata|3 vie|tre vie',s):sub='Miscelatori a 3 vie' if re.search(r'3 vie|tre vie',s) else 'Sistemi filtranti'
        elif re.search(r'sottofinestra|abbattibil|sotto finestra',s):sub='Miscelatori abbattibili sottofinestra'
        elif re.search(r'old england|nobili antica',s):sub='Miscelatori old style'
        elif re.search(r'leva sanitaria|monocomando|leva singola|monoleva',s):sub='Miscelatori monocomando'
        return MI+(sub,),'miscelatore'
    return None,'NON CHIARO'
def sink(x):
    m=mf(x).get('icecat.filter_sink_material') or '';d=D[x['handle']]['description'];s=(x['title']+' '+d).lower()
    if re.search(r'\bpvd\b',s) or 'PVD' in m:return'Lavelli PVD'
    if m.startswith('Acciaio'):return'Lavelli in acciaio inox'
    if m in('Fragranito','Granito','Granitek'):return'Lavelli in sintetico / composito'
    if re.search(r'\b(bfg|mrg)\b',s):return'Lavelli in sintetico / composito'
    if re.search(r'aisi 304|inox',s) or re.search(r'\b(llx|amx|nex|npx|srx|bxx)\b',s):return'Lavelli in acciaio inox'
    if 'ceramic' in s:return'Lavelli in ceramica'
    return''
plan=[];un=[]
for x in p:
    c=mf(x)
    if not c.get('catalog.categoria'):
        r,w=rule(x);(plan if r else un).append((x['handle'],x['title'],x['vendor'],r,w))
    elif c['catalog.categoria']=='Lavelli' and not c.get('catalog.sottocategoria'):
        r=sink(x);(plan if r else un).append((x['handle'],x['title'],x['vendor'],(None,None,None,r) if r else None,'materiale' if r else 'lavello senza materiale'))
json.dump(plan,open('plan.json','w'));json.dump(un,open('unclear.json','w'))
if __name__=='__main__':
    ti={r['ruleSet']['rules'][0]['condition'] for r in json.load(open('rules.json'))['data']['collections']['nodes'] if r['ruleSet']}
    print('valori non presenti nelle collezioni:',{v for a in plan for v in a[3] if v and v not in ti})
    print(C.Counter((a[3][2],a[3][3],a[4]) for a in plan));print('fuori:');[print('  ',a[1][:80],'|',a[4],'|',D[a[0]]['description'][:120]) for a in un]
    for k in('miscelatore','cassetto','accessorio cappa','filtro acqua','cestello','scarico','sottovuoto'):
        print('##',k,[(a[1][:48],a[3][3]) for a in plan if a[4]==k and (k!='miscelatore' or a[3][3] in('','Sistemi filtranti','Miscelatori a 3 vie','Miscelatori abbattibili sottofinestra','Miscelatori old style'))][:45])
