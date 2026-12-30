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
seen={}; pts=[]; was={}
for r in w['runs']:
    lab=w['labels'][r['p']-1]; key=json.dumps(lab); seen[key]=seen.get(key,0)+1; after=seen[key]>1; b=r['before']; last=b[-1] if b else None; k=last and last[0]
    if lab[0]=='write': at=f"{'after' if after else 'before'} the write of {snake(lab[1])}"
    elif lab[0]=='model': at='while the model answers' if after else 'before the model is asked'
    else: after=r['books'][lab[1]]>was[lab[1]]; at=f"{'after' if after else 'before'} the {lab[1]} goes out"   # two charges in a turn are copies: only the books tell them apart
    fx=0   # had the effect of the step it died in already happened, outside?
    if k=='ToolStarted': n0=sum(x[0]=='ToolFinished' and x[1]==last[1] for x in b); fx=int(r['books'][last[1]]>n0)
    said=next((x[4] for x in r['after'] if x[5]),None); was=r['books']
    if not b: why='Nothing was written yet, so the run starts from the top.'; kind='start'
    elif not r['after']: why='The run was over. It is answered from its log.'; kind='over'
    elif k=='ModelRequested': why='The model\'s reply was lost. Asking again changes nothing outside, so it asks again.'; kind='lost'
    elif k=='ToolStarted' and last[1]=='charge': why='The charge has a start and no result. It is idempotent, so it runs again with the same key.'; kind='key'; assert r['asked']==0
    elif k=='ToolStarted': why=f'The {last[1]} has a start and no result. It may have gone out. So the run stops, and asks a person.'; kind='ask'; assert said and (' done' in said)==bool(fx); assert r['asked']==1
    else: why='The last step has its result. It is read from the log, and the run goes on.'; kind='seen'
    n=len(b); pts.append(dict(at=at,why=why,n=n,b=[line(x) for x in b[-5:]],a=[line(x) for x in r['after'][:5]],ask=r['asked'],kind=kind,fx=fx)); assert not r['wrong']
off={}
for k in('log','ask','key','lease'): off[k]=''.join('1' if r['wrong'] else '0' for r in J(f'abl-{k}.json')['runs'])
assert not any(r['wrong'] for r in J('abl-rivals.json')['runs'])
ir=J('ir.json'); assert all((x['naive_in'],x['naive_spent'],x['held'],x['refused'],x['reserved'])==(1000,10.0,100,900,1.0) for x in ir)
# the places on the way: what the agent does there, its first and its last crash point
path=[]; L=w['labels']; op=None
for i,l in enumerate(L,1):
    n=l[1]; first=l[0]=='write' and (i==1 or L[i-2]!=l)
    if first and n in('RunStarted','ModelRequested','ToolStarted','ApprovalRequested','RunFinished') or first and n=='ToolFinished' and op=='ModelRequested': op=n; path.append([n,i,i])
    path[-1][2]=i
for q in path:
    eff=next((l[1] for l in L[q[1]-1:q[2]] if l[0]=='effect'),None); q[0]={'RunStarted':'start','ModelRequested':'model','ToolFinished':'lookup','ApprovalRequested':'approval','RunFinished':'end'}.get(q[0],eff)
assert [q[0] for q in path]==['start']+['model','lookup','charge','charge','email']*3+['model','approval','refund','model','end'],path
o=dict(path=path,kills=pts,off=off,limit=dict(calls=1000,naive=1000,held=100))
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/meshloop/runs.js'),'w').write('/* real runs, recorded on 30 December 2026: see live/data */\nwindow.meshloopRuns = '+json.dumps(o,separators=(',',':'))+';\n')
print(len(pts),'kills; asked',sum(p['ask'] for p in pts),{k:(v.count('1'),len(v)) for k,v in off.items()})
