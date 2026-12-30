"""pictures of the film at given seconds: film.py <out prefix> <w> <h> <second | hN> ...   (h3: the front of the page, 3 seconds in). Without seconds: every 2.5 s"""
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
    g.goto(f'http://127.0.0.1:{s.server_port}/');g.wait_for_timeout(900);g.evaluate('window.requestAnimationFrame=()=>0');g.wait_for_timeout(60)
    T=g.evaluate('meshloopFilm.TIMES.total');slow=[]
    for i,q in enumerate(sys.argv[4:] or [str(x*2.5+1) for x in range(int(T/2.5))]):
        if q[0]=='h': g.evaluate("c=>{document.body.classList.remove('film');meshloopFilm.hero(c)}",float(q[1:]))
        else:
            ms=g.evaluate("""t=>{document.body.classList.add('film');const F=meshloopFilm;F.at(t);document.body.classList.toggle('over',t>F.TIMES.total-3);const g=document.getElementById('c').getContext('2d'),a=performance.now();for(let i=0;i<6;i++)F.at(t);g.getImageData(0,0,1,1);const r=(performance.now()-a)/6;return r}""",float(q))
            slow.append((round(ms,1),q))
        g.wait_for_timeout(30);g.screenshot(path=f'{o}{i:02d}.jpg',type='jpeg',quality=84)
    print('film',T,'s; slowest pictures (ms, second):',sorted(slow,reverse=True)[:4]);b.close()
