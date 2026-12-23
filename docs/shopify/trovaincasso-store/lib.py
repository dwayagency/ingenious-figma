import json,subprocess,time
def q(a,v={}):
    for _ in range(5):
        r=json.loads(subprocess.run(['./q.sh',a,json.dumps(v)],capture_output=True,text=True).stdout or '{}')
        if r.get('data') is not None:return r['data']
        if 'THROTTLED' not in str(r):raise SystemExit(str(r)[:600])
        time.sleep(3)
def ok(d,k):
    e=d[k].get('userErrors') or d[k].get('mediaUserErrors') or []
    if e:print('ERR',k,e)
    return d[k]
