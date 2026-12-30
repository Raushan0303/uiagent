"""stills of the page: look.py <out prefix> <w> <h> <poster path or -> scene:part ... (scene number 0-13, part 0-1), or 'cards'"""
import os,sys,http.server,threading
from playwright.sync_api import sync_playwright
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def translate_path(self,p): p=p.split('?')[0]; return R+('/meshloop/index.html' if p=='/' else p)
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q);threading.Thread(target=s.serve_forever,daemon=True).start()
o,w,h,poster=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
L=[1,1.5,1.2,1.1,1.3,1.3,1.1,1.1,1.1,1.2,1.4,1.6,1.6,1.8]
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']);c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1 if w>700 else 2,has_touch=w<700,is_mobile=w<700);g=c.new_page()
    g.on('console',lambda m:print('page:',m.text[:400]) if m.type in('error','warning') else None);g.on('pageerror',lambda e:print('ERROR',str(e)[:900]))
    g.goto(f'http://127.0.0.1:{s.server_port}/');g.wait_for_function('window.meshloopWorld',timeout=90000);g.wait_for_timeout(1500)
    if poster!='-':
        g.add_style_tag(content='.band,.top,.cue,.bar{visibility:hidden}.stage:after{display:none}');g.wait_for_timeout(300);g.screenshot(path=poster)
    else:
        g.evaluate('meshloopWorld.w.done')
        for a in sys.argv[5:]:
            i,q=a.split(':');i=int(i);g.evaluate('y=>scrollTo(0,y*innerHeight)',sum(L[:i])+L[i]*float(q));g.wait_for_timeout(1300);g.screenshot(path=f'{o}{i:02d}.png')
    b.close()
