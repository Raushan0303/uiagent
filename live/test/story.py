"""scenes at given seconds: story.py <out prefix> <w> <h> scene:second ..."""
import os,sys,http.server,threading
from playwright.sync_api import sync_playwright
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def translate_path(self,p): p=p.split('?')[0]; return R+('/meshloop/index.html' if p=='/' else p)
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q);threading.Thread(target=s.serve_forever,daemon=True).start()
o,w,h=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome');g=b.new_page(viewport={'width':w,'height':h})
    g.on('console',lambda m:print('page:',m.text[:400]) if m.type=='error' else None);g.on('pageerror',lambda e:print('ERROR',str(e)[:900]))
    g.goto(f'http://127.0.0.1:{s.server_port}/');g.wait_for_timeout(700)
    g.evaluate('window.requestAnimationFrame=()=>0');g.wait_for_timeout(60)
    for i,a in enumerate(sys.argv[4:]):   # scene:second
        n,q=a.split(':');ms=g.evaluate("""([n,q])=>{const S=meshloopStory;document.body.classList.toggle('dark',!!S.S[n].night);const e=document.getElementById('end');e.style.transition='none';e.classList.toggle('on',n===S.S.length-1);S.paint(n,q,q);const a=performance.now();for(let i=0;i<12;i++)S.paint(n,q+i/60,q+i/60);document.getElementById('c').getContext('2d').getImageData(0,0,1,1);const r=(performance.now()-a)/12;S.paint(n,q,q);return r}""",[int(n),float(q)]);g.wait_for_timeout(30);g.screenshot(path=f'{o}{i:02d}.jpg',type='jpeg',quality=84);print(a,round(ms,1),end=' | ')
    b.close()
