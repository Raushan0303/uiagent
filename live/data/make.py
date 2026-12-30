"""Turns the recorded runs into public/meshloop/runs.js. Recorded with record.py (meshloop's own chaos agent, killed with SIGKILL at every crash
point, whole and with one protection switched off by tests/chaos/ablation.py) and limit.py (InferRoute's budget ledger on a real Redis)."""
import json,os,re,sys
S=sys.argv[1].rstrip('/')+'/'; J=lambda n:json.load(open(S+n)); w=J('whole.json'); full=w['full']
snake=lambda n:re.sub(r'(?<!^)([A-Z])',r'_\1',n).lower()
def line(r):
    k,name,cid,turn,out,rep,stop=r; m=re.match(r'(\w+)-(\d)',cid or ''); what=f'{m[1]} #{m[2]}' if m else ''
    if k=='ToolFinished' and rep: what='by a person'
    if k in('ModelRequested','ModelResponded'): what=f'turn {turn}'
    return [snake(k),what]
seen={}; pts=[]
for r in w['runs']:
    lab=w['labels'][r['p']-1]; key=json.dumps(lab); seen[key]=seen.get(key,0)+1; after=seen[key]>1; b=r['before']; last=b[-1] if b else None; k=last and last[0]
    if lab[0]=='write': at=f"{'after' if after else 'before'} the write of {snake(lab[1])}"
    elif lab[0]=='model': at='while the model answers' if after else 'before the model is asked'
    else: at=f"{'after' if after else 'before'} the {lab[1]} goes out"
    if not b: why='Nothing was written yet, so the run starts from the top.'
    elif not r['after']: why='The run was over. It is answered from its log.'
    elif k=='ModelRequested': why='The model\'s reply was lost. Asking again changes nothing outside, so it asks again.'
    elif k=='ToolStarted' and last[1]=='charge': why='The charge has a start and no result. It is idempotent, so it runs again with the same key.'; assert r['asked']==0
    elif k=='ToolStarted': why=f'The {last[1]} has a start and no result. It may have gone out. So the run stops, and asks a person.'; assert r['asked']==1
    else: why='The last step has its result. It is read from the log, and the run goes on.'
    n=len(b); pts.append(dict(at=at,why=why,n=n,b=[line(x) for x in b[-5:]],a=[line(x) for x in r['after'][:5]],ask=r['asked'])); assert not r['wrong']
off={}
for k in('log','ask','key','lease'): off[k]=''.join('1' if r['wrong'] else '0' for r in J(f'abl-{k}.json')['runs'])
assert not any(r['wrong'] for r in J('abl-rivals.json')['runs'])
ir=J('ir.json'); assert all((x['naive_in'],x['naive_spent'],x['held'],x['refused'],x['reserved'])==(1000,10.0,100,900,1.0) for x in ir)
o=dict(kills=pts,off=off,limit=dict(calls=1000,naive=1000,held=100))
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/meshloop/runs.js'),'w').write('/* real runs, recorded on 30 December 2026: see live/data */\nwindow.meshloopRuns = '+json.dumps(o,separators=(',',':'))+';\n')
print(len(pts),'kills; asked',sum(p['ask'] for p in pts),{k:(v.count('1'),len(v)) for k,v in off.items()})
