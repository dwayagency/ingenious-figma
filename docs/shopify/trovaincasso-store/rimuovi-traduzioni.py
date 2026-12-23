import json,sys,concurrent.futures as F
from lib import *
import time
KEEP={'Search','Orders','Profile','Main menu','Footer menu','Customer account main menu','Home page'}
wrong=[];same=[]
for t in('COLLECTION','LINK','MENU','PAGE','ONLINE_STORE_THEME_JSON_TEMPLATE','ONLINE_STORE_THEME_SECTION_GROUP','METAFIELD','PRODUCT'):
    for r in json.load(open(f'bk/trad-{t}.json')):
        o={a['key']:a['value'] for a in r['translatableContent']}
        ks=[y['key'] for y in r['translations'] if o.get(y['key']) not in KEEP]
        if not ks:continue
        bad=any((o.get(y['key']) or '')!=(y['value'] or '') for y in r['translations'])
        (wrong if bad else same).append((r['resourceId'],ks))
L=wrong if sys.argv[1]=='wrong' else same
print(sys.argv[1],len(L),flush=True)
def go(b):
    v={};s='';p=''
    for i,(r,k) in enumerate(b):
        p+=f'$r{i}:ID!,$k{i}:[String!]!,';s+=f'a{i}:translationsRemove(resourceId:$r{i},translationKeys:$k{i},locales:["it"]){{userErrors{{message}}}} ';v[f'r{i}']=r;v[f'k{i}']=k
    for _ in range(40):
        try:d=q('mutation('+p+'){'+s+'}',v)
        except SystemExit as e:return [str(e)[:200]]
        if d:break
        time.sleep(2)
    else:return ['limite']
    return [x['userErrors'] if x else 'nullo' for x in d.values() if not x or x['userErrors']]
B=[L[i:i+20] for i in range(0,len(L),20)];er=[]
with F.ThreadPoolExecutor(3) as ex:
    for n,e in enumerate(ex.map(go,B)):
        er+=e
        if n%50==0:print(n,'/',len(B),flush=True)
print('fatto',len(L),'errori',len(er),er[:3],flush=True)
