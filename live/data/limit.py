import asyncio,json,sys,time
import redis.asyncio as R
from app.budget.ledger import BudgetLedger,BudgetExceeded,budget_scopes
N,CAP,COST=1000,1.0,0.01
async def main():
    r=R.from_url('redis://127.0.0.1:6497/0',decode_responses=True,max_connections=100); r2=R.Redis(connection_pool=R.BlockingConnectionPool.from_url('redis://127.0.0.1:6497/1',decode_responses=True,max_connections=100,timeout=60)); await r.ping()
    import inspect; print(inspect.signature(budget_scopes)); out=[]
    for go in range(5):
        # the usual way: read what is spent, call the provider, add the cost
        k=f'naive{go}'; got=[0]*N
        async def naive(i):
            s=int(await r2.get(k) or 0)
            if s+1>100: return
            got[i]=1; await asyncio.sleep(.8); await r2.incrby(k,1)
        await asyncio.gather(*(naive(i) for i in range(N))); spent=int(await r2.get(k))/100
        led=BudgetLedger(R.Redis(connection_pool=R.BlockingConnectionPool.from_url('redis://127.0.0.1:6497/0',decode_responses=True,max_connections=100,timeout=60)),timeout_s=30)
        sc=budget_scopes(f't{go}',None,tenant_monthly_usd=CAP,**{p:None for p in inspect.signature(budget_scopes).parameters if p not in('tenant_id','key_id','tenant_monthly_usd') and inspect.signature(budget_scopes).parameters[p].default is inspect._empty})
        order=[]
        async def one(i):
            try: await led.reserve(sc,COST); order.append((i,1))
            except BudgetExceeded: order.append((i,0))
        t=time.perf_counter(); await asyncio.gather(*(one(i) for i in range(N))); ms=(time.perf_counter()-t)*1000
        b=(await led.balances(sc))[0]; out.append(dict(naive_in=sum(got),naive_spent=spent,held=sum(x for _,x in order),refused=sum(1-x for _,x in order),reserved=b.reserved_usd if hasattr(b,'reserved_usd') else None,ms=round(ms),inside=sorted(i for i,x in order if x))); print({k:v for k,v in out[-1].items() if k!='inside'})
    json.dump(out,open(sys.argv[1],'w'))
asyncio.run(main())
