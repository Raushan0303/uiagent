"""rec.py <tree> <out.json> [rivals]: kill the chaos agent at every crash point; keep what its log held then, and what came after."""
import asyncio,json,os,sys,tempfile,shutil,inspect
from pathlib import Path
from tests.chaos import harness as H, world as W
from tests.chaos.world import World,Points
out=sys.argv[2]; rivals='rivals' in sys.argv; base=Path(tempfile.mkdtemp(prefix='rec-',dir=os.path.dirname(out)))
def brief(r):
    e=r.event; d=e.model_dump(mode='json'); k=type(e).__name__
    return [k,d.get('name') or '',d.get('call_id') or '',d.get('turn') if isinstance(d.get('turn'),int) else None,(d.get('output') or '')[:60],bool(d.get('reported')),(d.get('stop_reason') or '')]
def load(t):
    try: return [brief(r) for r in asyncio.run(H.open_journal(t.kind,t.folder).load(t.run_id))]
    except Exception as x: return [['unreadable',type(x).__name__,'',None,'',False,'']]
real=Points.__call__
def labelled(self):
    f=inspect.currentframe().f_back; n=f.f_code.co_name; l=f.f_locals
    if n=='append': s=['write',type(l['record'].event).__name__,l['record'].seq]
    elif n=='complete': s=['model','',l['turn']]
    else: s=['effect',n,l.get('order')]
    fd=os.open(LAB,os.O_WRONLY|os.O_APPEND|os.O_CREAT,0o600); os.write(fd,json.dumps(s).encode()+b'\n'); os.close(fd); real(self)
def trial(p):
    folder=Path(tempfile.mkdtemp(dir=base)); return H.Trial('jsonl',folder,f'chaos-{folder.name}',rivals=rivals)
LAB=str(base/'labels'); W.Points.__call__=labelled; t=trial(0); t.advance(); full=load(t); wrong0=t.finish(); W.Points.__call__=real
labels=[json.loads(x) for x in open(LAB)]
runs=[]; p=0
while True:
    p+=1; t=trial(p); how=t.advance(stop_at=p)
    if how!='killed': break
    before=load(t); books={b:len(World(t.folder).read(b)) for b in('model','lookup','charge','email','refund')}
    wrong=t.finish(); after=load(t); end={b:len(World(t.folder).read(b)) for b in books}
    runs.append(dict(p=p,before=before,after=after[len(before):],books=books,end=end,asked=t.asked,cut=t.cut_off,wrong=wrong))
    if p>200: break
json.dump(dict(labels=labels,full=full,wrong0=wrong0,runs=runs),open(out,'w'))
bad=[r for r in runs if r['wrong']]
print(os.path.basename(out),'labels',len(labels),'records',len(full),'points killed',len(runs),'wrong',len(bad),'asked',sum(r['asked'] for r in runs), '|', (bad[0]['wrong'] if bad else '')); shutil.rmtree(base)
