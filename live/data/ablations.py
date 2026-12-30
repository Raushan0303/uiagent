import os,shutil,subprocess,sys
from pathlib import Path
from tests.chaos import ablation as A
SP=Path(sys.argv[1]); want={'log':"a side effect's start is logged",'ask':'a cut-off side effect waits','key':'a call that starts again keeps','lease':'both: the lease and that rule','rivals':'nothing, with two processes'}
ps=[]
for k,name in want.items():
    pr=next(p for p in A.PROTECTIONS if p.name.startswith(name)); t=SP/('abl-'+k); shutil.rmtree(t,ignore_errors=True); shutil.copytree(SP/'ml',t,ignore=shutil.ignore_patterns('__pycache__')); A.switch_off(pr,t)
    e={**os.environ,'PYTHONPATH':f'{t}/src:{t}','PYTHONDONTWRITEBYTECODE':'1'}
    ps.append(subprocess.Popen([sys.executable,str(SP/'rec.py'),str(t),str(SP/f'abl-{k}.json'),*(['rivals'] if '--rivals' in pr.how else [])],cwd=t,env=e))
[p.wait() for p in ps]
