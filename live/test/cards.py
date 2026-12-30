"""the paper cards: cards.py <out prefix> <w> <h> scene:second ..."""
import os,sys,http.server,threading
from playwright.sync_api import sync_playwright
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def translate_path(self,p): p=p.split('?')[0]; return R+('/meshloop/index.html' if p=='/' else p)
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q);threading.Thread(target=s.serve_forever,daemon=True).start()
o,w,h=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome');g=b.new_page(viewport={'width':w,'height':h},reduced_motion='reduce')
    g.on('console',lambda m:print('page:',m.text[:400]) if m.type in('error',) else None);g.on('pageerror',lambda e:print('ERROR',str(e)[:900]))
    g.goto(f'http://127.0.0.1:{s.server_port}/?stills');g.wait_for_timeout(800)
    for a in sys.argv[4:]:
        n,t=a.split(':');ms=g.evaluate("""([n,t])=>{const c=meshloopCards.cards.find(c=>c.id===n);c.el.dataset.still=t;c.t=+t;c.drawn=false;const y=c.el.parentElement.offsetTop+[...c.el.parentElement.children].indexOf(c.el)*(c.el.offsetHeight+parseFloat(getComputedStyle(c.el).marginBottom));scrollTo(0,y-10);meshloopCards.paint(c);const a=performance.now();for(let i=0;i<30;i++){c.t=+t+i/60;meshloopCards.paint(c)}c.g.getImageData(0,0,1,1);const r=(performance.now()-a)/30;c.t=+t;meshloopCards.paint(c);return r}""",[n,t]);g.wait_for_timeout(250);g.screenshot(path=f'{o}{n}-{t}.png');print(n,t,round(ms,1),'ms a frame')
    b.close()
