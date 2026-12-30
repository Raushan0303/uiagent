"""The page as a visitor uses it: click, listen, pause, jump, close. play.py [url] [--pictures prefix] [--only smooth]. About 40 s; parts run side by side."""
import os,sys,http.server,threading
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def translate_path(self,p): p=p.split('?')[0]; return R+('/meshloop/index.html' if p=='/' else p)
class Q(Q):   # parts of a file, as a real server gives them: without it a browser cannot jump in a sound
    def do_GET(self):
        r=self.headers.get('Range'); f=self.translate_path(self.path)
        if not r or not os.path.isfile(f): return super().do_GET()
        d=open(f,'rb').read(); a,_,b=r[6:].partition('-'); a=int(a or 0); b=min(int(b or len(d)-1),len(d)-1); self.send_response(206); self.send_header('Content-Type',self.guess_type(f)); self.send_header('Accept-Ranges','bytes'); self.send_header('Content-Range',f'bytes {a}-{b}/{len(d)}'); self.send_header('Content-Length',str(b-a+1)); self.end_headers()
        try: self.wfile.write(d[a:b+1])
        except OSError: pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q);threading.Thread(target=s.serve_forever,daemon=True).start()
U=next((a for a in sys.argv[1:] if a.startswith('http')),f'http://127.0.0.1:{s.server_port}/'); O=sys.argv[sys.argv.index('--pictures')+1] if '--pictures' in sys.argv else None
bad=[]
def part(name,w=1280,h=800,touch=False,scale=1):
    out=[]
    def ok(what,v,yes): out.append(f"{'ok  ' if yes else 'BAD '} {name}: {what} {v}"); yes or bad.append(what)
    with sync_playwright() as p:
        b=p.chromium.launch(channel='chrome',args=['--autoplay-policy=user-gesture-required']); x=b.new_context(viewport={'width':w,'height':h},has_touch=touch,device_scale_factor=scale); g=x.new_page(); err=[]
        g.on('pageerror',lambda e:err.append(str(e))); g.on('response',lambda r:err.append(f'{r.status} {r.url}') if r.status>399 else None)
        g.goto(U); g.wait_for_function('document.body.classList.contains("ready")'); g.wait_for_timeout(700); T=lambda:g.evaluate('[meshloopFilm.t,meshloopFilm.voice.currentTime,meshloopFilm.run]'); pic=lambda n:O and g.screenshot(path=f'{O}{name}-{n}.jpg',type='jpeg',quality=84)
        if name in('mouse','phone'):
            pic('front'); g.tap('#wheel') if touch else g.click('#wheel'); g.wait_for_timeout(3000); t,v,r=T(); ok('pressing the wheel plays it, with sound',[round(t,2),round(v,2)],r and 1<t<4 and abs(t-v)<.12 and not g.evaluate('meshloopFilm.voice.muted||meshloopFilm.voice.paused'))
            g.mouse.move(300,300); g.wait_for_timeout(200)
            g.click('#pp'); t=T()[0]; g.wait_for_timeout(500); ok('pause',round(T()[0]-t,3),T()[0]==t and not T()[2]); g.click('#pp'); g.wait_for_timeout(500); ok('and on',round(T()[0]-t,2),T()[0]>t+.2)
            g.keyboard.press('ArrowRight'); g.wait_for_timeout(700); q=T(); ok('5 s ahead, the voice with it',[round(q[0]-t,1),round(q[0]-q[1],3)],q[0]>t+5 and abs(q[0]-q[1])<.12)
            g.evaluate("()=>{const b=document.getElementById('bar');b.value=meshloopFilm.TIMES.total-4;b.dispatchEvent(new Event('input'))}"); g.wait_for_timeout(5200); ok('it stops at the end, with the links',g.inner_text('#end p'),not T()[2] and g.evaluate("getComputedStyle(document.getElementById('end')).opacity==='1'")); pic('end')
            g.click('#again'); g.wait_for_timeout(700); ok('again',round(T()[0],1),T()[2] and T()[0]<2); g.keyboard.press('c'); g.wait_for_timeout(900); ok('c: the words as text',g.inner_text('#cap'),bool(g.inner_text('#cap'))); pic('captions'); g.evaluate("()=>{const b=document.getElementById('bar');b.value=40;b.dispatchEvent(new Event('input'))}"); g.wait_for_timeout(3600); ok('left alone it is faint',g.evaluate("getComputedStyle(document.querySelector('.ui')).opacity"),g.evaluate("document.body.classList.contains('idle')")); pic('playing')
            g.keyboard.press('Escape'); g.wait_for_timeout(300); ok('Escape closes it',g.evaluate('document.body.className'),not T()[2] and not g.evaluate("document.body.classList.contains('film')")); L=lambda q:g.evaluate("q=>[...document.querySelectorAll(q)].filter(a=>a.getClientRects().length).map(a=>a.href.split('/')[4])",q); ok('both projects are one press away',L('header a'),L('header a')==['agent-mesh','infer-route']==L('#end .go a')); ok('nothing wider than the screen',g.evaluate('document.documentElement.scrollWidth'),g.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        if name=='smooth':
            F="""ms=>new Promise(r=>{const d=[];let l=performance.now(),s=l;(function f(n){d.push(n-l);l=n;n-s<ms?requestAnimationFrame(f):(d.sort((a,b)=>a-b),r([Math.round(1000*d.length/d.reduce((a,b)=>a+b)),+d[d.length*.95|0].toFixed(1),+d.at(-1).toFixed(1)]))})(l)})"""
            for d in('kill','part','cash'): g.evaluate("d=>document.getElementById(d).scrollIntoView({behavior:'instant'})",d); g.wait_for_timeout(700); f=g.evaluate(F,3500); ok('slide '+d,f,f[0]>=57)
            g.evaluate("scrollTo({top:0,behavior:'instant'})"); g.wait_for_timeout(2500); ok('the front: frames a second, 95 of 100 under, worst (ms)',(f:=g.evaluate(F,3000)),f[0]>=57); g.click('#pill')
            for a in(2,30,57,71,79): g.evaluate("t=>{const b=document.getElementById('bar');b.value=t;b.dispatchEvent(new Event('input'))}",a); g.wait_for_timeout(150); f=g.evaluate(F,4000); ok(f'the film from {a} s',f,f[0]>=57)
        if name=='words':   # is every sentence really on the picture, just before its scene ends?
            g.evaluate('window.requestAnimationFrame=()=>0'); g.wait_for_timeout(60)
            r=g.evaluate("""()=>{const F=meshloopFilm,o=[],c=document.getElementById('c'),q=c.getContext('2d',{willReadFrequently:true});F.S.forEach((s,i)=>{const T=s.say,ends=T.map((b,j)=>(T[j+1]?T[j+1].t:s.long)-.05);T.forEach((b,j)=>{i?F.at(s.t0+ends[j]):F.hero(3);const k=c.height/innerHeight,x=58*innerHeight/900*k|0,y=(i?112:96)*innerHeight/900*k|0,n=b.L.length,h=(i?78:131)*innerHeight/900*k;b.L.forEach((l,r)=>{const d=q.getImageData(x,y+r*h|0,190*k*innerHeight/900|0,h*.86|0).data;let m=0;for(let p=0;p<d.length;p+=4){const v=d[p]+d[p+1]+d[p+2];if(s.night?v>640:v<190)m++}o.push([l[0],+(m/d.length*400).toFixed(1)])})})});return o}""")
            low=[x for x in r if x[1]<8]; ok(f'{len(r)} lines, share of ink where they stand: least',min(r,key=lambda x:x[1]),not low)
            for x in low: out.append('     missing: '+str(x))
        if name in('slides','slides-phone'):   # one swipe, one slide; every control does what it says
            Q=lambda i:g.inner_text('#'+i); go=lambda d:(g.evaluate("d=>document.getElementById(d).scrollIntoView({behavior:'instant'})",d),g.wait_for_timeout(350))
            if not touch:
                for n,d in enumerate(('kill','part','cash')): g.mouse.move(w/2,h/2); g.mouse.wheel(0,420); g.wait_for_timeout(1300); ok(f'a turn of the wheel goes to {d}',(y:=g.evaluate("d=>Math.round(document.getElementById(d).getBoundingClientRect().top)",d)),abs(y)<3)
            go('kill'); a=Q('why'); [g.wait_for_timeout(400) for _ in range(30) if Q('why')==a]; ok('it goes on by itself',Q('at')[:40],Q('why')!=a)
            g.fill('#cut','26'); ok('kill 26: the email',Q('at')+' '+Q('why'),'Kill 26 of 106' in Q('at') and 'asks a person' in Q('why')); g.fill('#cut','20'); ok('kill 20: the charge','',"same key" in Q('why')); g.wait_for_timeout(5600); ok('after a hand on it, it waits',Q('at')[:20],'Kill 20' in Q('at')); pic('kill')
            go('part')
            for k,v in dict(log='86 of 86',ask='8 of 106',key='24 of 106',lease='103 of 106').items(): g.click(f'[data-part={k}]'); g.wait_for_timeout(1900); ok('without '+k,Q('wrong'),Q('wrong')==v); pic('part-'+k)
            g.click('[data-part=lease]'); g.wait_for_timeout(300); ok('put back',Q('wrong'),Q('wrong')=='0 of 106')
            go('cash'); g.click('[data-way=naive]'); g.wait_for_timeout(2900); ok('check, then charge',Q('got'),Q('got')=='1,000 get in'); pic('naive'); g.click('[data-way=hold]'); g.wait_for_timeout(2900); ok('hold first',Q('got'),Q('got')=='100 get in'); pic('hold')
            ok('no words over an edge',(o:=g.evaluate("()=>[...document.querySelectorAll('.txt,.end,.keys button,#cash .go a')].filter(e=>{const r=e.getBoundingClientRect();return r.left<0||r.right>innerWidth+1||e.scrollWidth>e.clientWidth+2}).map(e=>e.className+e.textContent.slice(0,20))")),not o)
            hit=g.evaluate("()=>['kill','part','cash'].flatMap(i=>{const s=document.getElementById(i),t=s.querySelector('.txt').lastElementChild.getBoundingClientRect();return [...s.querySelectorAll('.box')].flatMap(e=>{const b=e.getBoundingClientRect();return b.left<t.right&&t.left<b.right&&t.bottom>b.top+1&&t.top<b.bottom?[i+' '+Math.round(t.bottom-b.top)]:[]})})"); ok('no words over a picture',hit,not hit)
            ok('nothing wider than the screen',g.evaluate('document.documentElement.scrollWidth'),g.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        ok('errors on the page',err,not err); b.close()
    return '\n'.join(out)
ONLY=sys.argv[sys.argv.index('--only')+1] if '--only' in sys.argv else ''
with ThreadPoolExecutor(5) as ex:
    for r in ex.map(lambda a:part(**a),[dict(name='mouse'),dict(name='phone',w=390,h=844,touch=True,scale=2),dict(name='words'),dict(name='slides'),dict(name='slides-phone',w=390,h=844,touch=True,scale=2)] if not ONLY else []): print(r,flush=True)
print(part('smooth',1440,900,scale=2)); print('ALL OK' if not bad else f'{len(bad)} BAD'); sys.exit(bool(bad))
