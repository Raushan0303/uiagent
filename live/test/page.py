"""the page itself: page.py <out prefix> <w> <h> [dpr] [stills]  scrolls it like a person and reports every slow frame"""
import os,sys,time,http.server,threading
from playwright.sync_api import sync_playwright
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def translate_path(self,p): p=p.split('?')[0]; return R+('/meshloop/index.html' if p=='/' else p)
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q);threading.Thread(target=s.serve_forever,daemon=True).start()
o,w,h=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);dpr=float(sys.argv[4]) if len(sys.argv)>4 else 1;mode=sys.argv[5] if len(sys.argv)>5 else ''
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']);c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr,has_touch=w<700,is_mobile=w<700);g=c.new_page()
    g.on('console',lambda m:print('page:',m.text[:400]) if m.type in('error','warning') else None);g.on('pageerror',lambda e:print('ERROR',str(e)[:900]));g.on('response',lambda r:print(r.status,r.url) if r.status>=400 else None)
    t=time.time();g.goto(f'http://127.0.0.1:{s.server_port}/'+(f'?{mode}' if mode else ''))
    if mode!='stills':
        g.wait_for_function('window.meshloopWorld',timeout=60000);print('world on screen after',round(time.time()-t,2),'s');g.evaluate('meshloopWorld.w.done');g.wait_for_timeout(300);print('all loaded after',round(time.time()-t,2),'s')
    g.wait_for_timeout(700)
    H=g.evaluate("document.getElementById('film').offsetHeight-innerHeight")
    # one steady scroll through the film, timed frame by frame
    r=g.evaluate("""([H,sec])=>new Promise(done=>{const L=[],t0=performance.now();let last=t0;const f=t=>{L.push([t-last,scrollY/innerHeight]);last=t;const k=(t-t0)/1000/sec;scrollTo(0,H*k);k<1?requestAnimationFrame(f):done(L)};requestAnimationFrame(f)})""",[H,26])
    d=sorted(x[0] for x in r[2:]);n=len(d);print(f'{n} frames in 26 s = {n/26:.0f} a second; middle {d[n//2]:.1f} ms, 95th {d[int(n*.95)]:.1f}, 99th {d[int(n*.99)]:.1f}, worst {d[-1]:.0f}; over 25 ms: {sum(x>25 for x in d)}');print('slow at',[(round(x[1],1),round(x[0])) for x in r[2:] if x[0]>34][:20]); 
    if mode!='stills': print('size level',g.evaluate('meshloopWorld.level'),g.evaluate("[document.getElementById('c').width,document.getElementById('c').height]"))
    L=[1,1.5,1.2,1.1,1.3,1.3,1.1,1.1,1.1,1.2,1.4,1.6,1.6,1.8];a=0
    for i,x in enumerate(L):
        g.evaluate('y=>scrollTo(0,y*innerHeight)',a+x*.55);g.wait_for_timeout(1500);g.screenshot(path=f'{o}{i:02d}.png');a+=x
    b.close()
