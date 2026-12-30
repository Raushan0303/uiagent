"""stills of the live world: shot.py <out prefix> <w> <h> s1:120 s2:40 ... (frame in the shot). Also times 90 frames of each."""
import sys,time,http.server,threading,functools,os,json
from playwright.sync_api import sync_playwright
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def translate_path(self,p): p=p.split('?')[0]; return R+('live/test/shot.html' if p=='/t' else 'public'+p)
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q);threading.Thread(target=s.serve_forever,daemon=True).start()
o,w,h=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);L=[x.split(':') for x in sys.argv[4:]];names=list(dict.fromkeys(x[0] for x in L))
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']);g=b.new_page(viewport={'width':w,'height':h})
    g.on('console',lambda m:print('page:',m.text[:1500]) if m.type in('error','warning','log') else None);g.on('pageerror',lambda e:print('ERROR',str(e)[:1500]))
    g.goto(f'http://127.0.0.1:{s.server_port}/t');t=time.time()
    g.evaluate("async a=>{window.w=await createWorld(document.getElementById('c'),{first:a});w.size(innerWidth,innerHeight);return 1}",names);print('ready',round(time.time()-t,2),'s',g.evaluate('w.gpu'))
    for n,f in L:
        print(n,f,g.evaluate("([n,f])=>new Promise(r=>requestAnimationFrame(()=>{w.info.autoReset=false;w.info.reset();w.draw(n,+f,{clock:3,under:+(window.U||0)});const i={calls:w.info.render.calls,tris:w.info.render.triangles};w.info.autoReset=true;setTimeout(()=>r(i),60)}))",[n,f]))
        g.evaluate("([n,f])=>new Promise(r=>requestAnimationFrame(()=>{w.draw(n,+f,{clock:3,under:+(window.U||0)});r()}))",[n,f]);g.screenshot(path=f'{o}{n}-{f}.png')
        print('   ms a frame',g.evaluate("([n,f])=>{const gl=w.R.getContext(),px=new Uint8Array(4),t=performance.now();let c=0;for(let i=0;i<40;i++){const a=performance.now();w.draw(n,Math.min(w.frames(n)-1,+f+i*.5),{clock:i/60});c+=performance.now()-a}gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return [((performance.now()-t)/40).toFixed(1),(c/40).toFixed(1)]}",[n,f]))
    b.close()
