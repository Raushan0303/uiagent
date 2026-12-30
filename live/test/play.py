"""The page as a visitor uses it: click, listen, pause, jump, close. play.py [url] [--pictures prefix] [--only slides,smooth]. About 40 s; parts run side by side."""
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
        b=p.chromium.launch(channel='chrome',args=['--autoplay-policy=user-gesture-required']); x=b.new_context(viewport={'width':w,'height':h},has_touch=touch,device_scale_factor=scale); g=x.new_page(); g.set_default_timeout(12000); err=[]
        g.on('pageerror',lambda e:err.append(str(e))); g.on('response',lambda r:err.append(f'{r.status} {r.url}') if r.status>399 else None)
        g.goto(U); g.wait_for_function('document.body.classList.contains("ready")'); g.wait_for_timeout(700); T=lambda:g.evaluate('[meshloopFilm.t,meshloopFilm.voice.currentTime,meshloopFilm.run]'); pic=lambda n:O and g.screenshot(path=f'{O}{name}-{n}.jpg',type='jpeg',quality=84)
        if name in('mouse','phone'):
            pic('front'); g.tap('#wheel') if touch else g.click('#wheel'); g.wait_for_function('meshloopFilm.voice.currentTime>1.5',timeout=15000); t,v,r=T(); ok('pressing the wheel plays it, with sound',[round(t,2),round(v,2)],r and 1<t<4 and abs(t-v)<.12 and not g.evaluate('meshloopFilm.voice.muted||meshloopFilm.voice.paused'))
            g.mouse.move(300,300); g.wait_for_timeout(200)
            g.click('#pp'); t=T()[0]; g.wait_for_timeout(500); ok('pause',round(T()[0]-t,3),T()[0]==t and not T()[2]); g.click('#pp'); g.wait_for_timeout(500); ok('and on',round(T()[0]-t,2),T()[0]>t+.2)
            g.keyboard.press('ArrowRight'); g.wait_for_timeout(700); q=T(); ok('5 s ahead, the voice with it',[round(q[0]-t,1),round(q[0]-q[1],3)],q[0]>t+5 and abs(q[0]-q[1])<.12)
            g.evaluate("()=>{const b=document.getElementById('bar');b.value=meshloopFilm.TIMES.total-4;b.dispatchEvent(new Event('input'))}"); g.wait_for_timeout(5200); ok('it stops at the end, with the links',g.inner_text('#end p'),not T()[2] and g.evaluate("getComputedStyle(document.getElementById('end')).opacity==='1'")); pic('end')
            g.click('#again'); g.wait_for_timeout(700); ok('again',round(T()[0],1),T()[2] and T()[0]<2); g.keyboard.press('c'); g.wait_for_timeout(900); ok('c: the words as text',g.inner_text('#cap'),bool(g.inner_text('#cap'))); pic('captions'); g.evaluate("()=>{const b=document.getElementById('bar');b.value=40;b.dispatchEvent(new Event('input'))}"); g.wait_for_timeout(3600); ok('left alone it is faint',g.evaluate("getComputedStyle(document.querySelector('.ui')).opacity"),g.evaluate("document.body.classList.contains('idle')")); pic('playing')
            g.keyboard.press('Escape'); g.wait_for_timeout(300); ok('Escape closes it',g.evaluate('document.body.className'),not T()[2] and not g.evaluate("document.body.classList.contains('film')")); L=lambda q:g.evaluate("q=>[...document.querySelectorAll(q)].filter(a=>a.getClientRects().length).map(a=>a.href.split('/')[4])",q); ok('both projects are one press away',L('header a'),L('header a')==['agent-mesh','infer-route']==L('#end .go a')); ok('nothing wider than the screen',g.evaluate('document.documentElement.scrollWidth'),g.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        if name=='smooth':
            F="""ms=>new Promise(r=>{const d=[];let l=performance.now(),s=l;(function f(n){d.push(n-l);l=n;n-s<ms?requestAnimationFrame(f):(d.sort((a,b)=>a-b),r([Math.round(1000*d.length/d.reduce((a,b)=>a+b)),+d[d.length*.95|0].toFixed(1),+d.at(-1).toFixed(1)]))})(l)})"""
            g.evaluate("meshloopSim.go('kill')"); g.wait_for_function('!meshloopSim.moving'); worst={}
            for n in range(2,g.evaluate('meshloopSim.STEPS.length')): g.keyboard.press('PageDown'); f=g.evaluate(F,2600); g.wait_for_function('!meshloopSim.moving'); worst[n]=f
            TR="ms=>new Promise(r=>{const o=[],s=performance.now();(function f(n){o.push([n,meshloopSim.kill.x,.74*(1-.44*meshloopSim.kill.far)]);n-s<ms?requestAnimationFrame(f):r(o)})(s)})"
            def even(o): d=[abs(b[1]-a[1])*b[2]/max(4,b[0]-a[0])*16.7 for a,b in zip(o,o[1:])]; j=[abs(b-a) for a,b in zip(d,d[1:])]; return [round(max(d),1),round(sorted(j)[int(len(j)*.98)],1)]
            g.evaluate("meshloopSim.go('part')"); g.wait_for_function('!meshloopSim.moving'); g.evaluate("meshloopSim.go('kill',2)"); g.wait_for_timeout(1000); e=even(g.evaluate(TR,4800)); ok('the 106 kills glide: most pixels in a frame, most change between two',e,e[0]<30 and e[1]<4); g.wait_for_function('!meshloopSim.moving'); g.wait_for_timeout(600)
            g.evaluate("()=>{const c=document.getElementById('cut'),s=performance.now();(function f(n){const q=Math.min(1,(n-s)/2500);c.value=1-q*.8;c.dispatchEvent(new Event('input'));q<1?requestAnimationFrame(f):c.dispatchEvent(new Event('change'))})(s)}"); e=even(g.evaluate(TR,2400)); ok('and so does a drag',e,e[0]<45 and e[1]<4); f=g.evaluate(F,5000); ok('and the kill after it, frames a second',f,f[0]>=57)
            low=min(worst.values()); ok(f'{len(worst)} steps, the slowest',low,low[0]>=54); ok('all steps together, frames a second',round(sum(x[0] for x in worst.values())/len(worst),1),sum(x[0] for x in worst.values())/len(worst)>=57.5)
            g.evaluate("scrollTo({top:0,behavior:'instant'})"); g.wait_for_timeout(2500); ok('the front: frames a second, 95 of 100 under, worst (ms)',(f:=g.evaluate(F,3000)),f[0]>=57); g.click('#pill')
            for a in(2,30,57,71,79): g.evaluate("t=>{const b=document.getElementById('bar');b.value=t;b.dispatchEvent(new Event('input'))}",a); g.wait_for_timeout(150); f=g.evaluate(F,4000); ok(f'the film from {a} s',f,f[0]>=57)
        if name=='silent':   # somebody who has pressed nothing yet, so no evaluate here: it counts as a press
            y=b.new_context(viewport={'width':w,'height':h}).new_page(); y.goto(U); y.wait_for_timeout(2500); y.mouse.move(w/2,h/2); y.mouse.wheel(0,120); y.wait_for_timeout(2500); ok('before the first press a button asks for the voice',y.locator('#snd').get_attribute('class'),y.is_visible('#snd span')); O and y.screenshot(path=f'{O}silent.jpg',type='jpeg',quality=80)
            y.click('#snd'); y.wait_for_timeout(1500); v=y.evaluate('meshloopSim.voice'); ok('one press, and it speaks',v,v['plays'] and v['told']=='k1' and not y.is_visible('#snd span'))
            y=b.new_context(viewport={'width':w,'height':h}).new_page(); y.goto(U); y.wait_for_timeout(2500); y.mouse.move(w/2,h/2); y.mouse.wheel(0,120); y.wait_for_timeout(2500); y.mouse.click(w*.4,h*.45); y.wait_for_timeout(1200); v=y.evaluate('meshloopSim.voice'); ok('a press anywhere is enough',v,v['plays'])
        if name=='words':   # is every sentence really on the picture, just before its scene ends?
            g.evaluate('window.requestAnimationFrame=()=>0'); g.wait_for_timeout(60)
            r=g.evaluate("""()=>{const F=meshloopFilm,o=[],c=document.getElementById('c'),q=c.getContext('2d',{willReadFrequently:true});F.S.forEach((s,i)=>{const T=s.say,ends=T.map((b,j)=>(T[j+1]?T[j+1].t:s.long)-.05);T.forEach((b,j)=>{i?F.at(s.t0+ends[j]):F.hero(3);const k=c.height/innerHeight,x=58*innerHeight/900*k|0,y=(i?112:96)*innerHeight/900*k|0,n=b.L.length,h=(i?78:131)*innerHeight/900*k;b.L.forEach((l,r)=>{const d=q.getImageData(x,y+r*h|0,190*k*innerHeight/900|0,h*.86|0).data;let m=0;for(let p=0;p<d.length;p+=4){const v=d[p]+d[p+1]+d[p+2];if(s.night?v>640:v<190)m++}o.push([l[0],+(m/d.length*400).toFixed(1)])})})});return o}""")
            low=[x for x in r if x[1]<8]; ok(f'{len(r)} lines, share of ink where they stand: least',min(r,key=lambda x:x[1]),not low)
            for x in low: out.append('     missing: '+str(x))
        if name in('slides','slides-phone'):   # a page holds still while it is scrolled through, and does what a hand tells it
            Q=lambda i:' '.join(g.inner_text('#'+i).split()); C=lambda:g.evaluate('meshloopSim.cur'); N=g.evaluate('meshloopSim.STEPS.length')
            done=lambda:g.wait_for_function('!meshloopSim.moving',timeout=30000)
            # a push of the fingers: it swells, and then dies away for more than a second, as a trackpad sends it
            push=lambda big=60,d=1:g.evaluate("([big,d])=>new Promise(r=>{let i=0;(function f(){const v=i<6?big*(i+1)/6:big*Math.exp(-(i-6)/16);if(v<.6)return r(i);document.body.dispatchEvent(new WheelEvent('wheel',{deltaY:v*d,bubbles:true,cancelable:true}));i++;setTimeout(f,16)})()})",[big,d])
            def swipe(d=1): g.evaluate("d=>{const t=document.elementFromPoint(innerWidth/2,innerHeight*.5),f=(y)=>new Touch({identifier:1,target:t,clientX:200,clientY:y}),e=(n,y)=>t.dispatchEvent(new TouchEvent(n,{touches:n==='touchend'?[]:[f(y)],changedTouches:[f(y)],bubbles:true,cancelable:true}));e('touchstart',500);for(let i=1;i<30;i++)e('touchmove',500-d*i*14);e('touchend',90)}",d)
            on=(lambda:swipe()) if touch else (lambda:push())
            def go(d,k=0): g.evaluate("([d,k])=>meshloopSim.go(d,k)",[d,k]); done(); g.wait_for_timeout(120)
            say=[]; at=[]
            for n in range(1,N): on(); done(); g.wait_for_timeout(200); at.append(C()); say.append([Q('at'),Q('harm'),Q('got')]); (O and g.screenshot(path=f'{O}{name}-step{n:02}.jpg',type='jpeg',quality=80))
            ok('one push, one step, to the end',at,at==list(range(1,N)))
            want=[(1,0,'It dies while it pays.'),(2,0,'A new one goes on. Paid once.'),(3,0,'106 kills. 0 went wrong.'),(4,1,'No log: 86 of 86 go wrong.'),(5,1,'Two drive: 103 of 106 go wrong.'),(6,2,'All 1,000 get in.'),(7,2,'InferRoute lets 100 in.')]
            miss=[(n,x,say[n-1][k]) for n,k,x in want if say[n-1][k]!=x]; ok('and every step says its own thing',miss or len(want),not miss)
            on(); done(); ok('after the last one it stays',C(),C()==N-1); ok('a short way: no more than 9 scrolls',N-1,N-1<=9)
            V=lambda:g.evaluate('meshloopSim.voice')
            go('kill'); g.click('#snd') if V()['asleep'] else None; g.wait_for_function('meshloopSim.voice.plays',timeout=15000); ok('then it speaks',V(),V()['told']=='k1' and not g.is_visible('#snd span')); g.click('#snd'); g.wait_for_timeout(300); ok('and is quiet when asked',V(),not V()['plays'] and not V()['on']); g.click('#snd'); g.wait_for_function('meshloopSim.voice.plays',timeout=15000); on(); g.wait_for_timeout(600); ok('the next step has its own words',V()['told'],V()['told']=='k2'); done()
            if not touch:
                go('part'); go('kill'); push(400); done(); ok('a very hard push is one step too',C(),C()==2); g.wait_for_timeout(300)
                g.mouse.move(w/2,h/2); [g.mouse.wheel(0,120) for _ in range(6)]; done(); ok('six clicks of a mouse wheel in a row: one step',C(),C()==3); g.wait_for_timeout(300); push(60,-1); done(); ok('and back',C(),C()==2); g.wait_for_timeout(300)
                push(); g.wait_for_timeout(200); push(); a=g.evaluate('meshloopSim.moving'); done(); ok('a second push only hurries the step',C(),C()==3); g.keyboard.press('PageDown'); done(); ok('keys',C(),C()==4); g.click('#next'); done(); ok('the arrow',C(),C()==5)
                g.evaluate("scrollTo(0,document.getElementById('part').offsetTop+30)"); g.wait_for_timeout(900); ok('a jump of the browser lands on a step',[C(),g.evaluate("Math.round(document.querySelector('#part .pin').getBoundingClientRect().top)")],C()==4)
            else: c0=C(); swipe(-1); done(); ok('and back',C(),C()==c0-1)
            go('kill',2); g.wait_for_timeout(700)
            r=g.evaluate("(()=>{const r=document.getElementById('cut').getBoundingClientRect();return [r.left,r.top+r.height/2,r.width]})()"); X=lambda k:r[0]+8+(r[2]-16)*g.evaluate('k=>meshloopSim.value(k)',k); put=lambda k:g.evaluate("k=>{const c=document.getElementById('cut');c.value=meshloopSim.value(k);c.dispatchEvent(new Event('input'));c.dispatchEvent(new Event('change'))}",k)
            if not touch:
                g.mouse.move(X(1),r[1]); g.mouse.down(); g.mouse.move(X(14),r[1],steps=6); g.mouse.move(X(52),r[1],steps=12); g.wait_for_timeout(500); ok('drag: it says where you are',Q('at'),Q('at').startswith('Kill it ') and Q('try1')=='Let go'); pic('drag'); g.mouse.up(); g.wait_for_timeout(1900); ok('let go: it dies there',Q('at'),Q('at').startswith('Killed')); g.wait_for_timeout(4000)
            put(26); g.wait_for_timeout(1900); ok('kill 26: it says where',Q('at'),Q('at')=='Killed after the email went out.'); g.wait_for_timeout(4200); ok('and a person is asked, aloud too',[Q('at'),V()['told']],Q('at')=='It asks a person.' and V()['told']=='ask'); pic('kill'); g.evaluate("document.getElementById('now').click()"); g.wait_for_timeout(1500); ok('the button kills it again',Q('at'),Q('at')=='Killed after the email went out.')
            c0=C(); on(); done(); g.wait_for_timeout(200); ok('scrolling on, the story goes on',C(),C()==c0+1)
            go('part'); on(); done()
            for k,v in dict(log='No log: 86 of 86 go wrong.',ask='It guesses: 8 of 106 go wrong.',key='New key: 24 of 106 go wrong.',lease='Two drive: 103 of 106 go wrong.').items(): g.click(f'[data-part={k}]') if Q('harm')!=v else None; g.wait_for_timeout(2700); ok('without '+k,Q('harm'),Q('harm')==v); pic('part-'+k)
            g.click('[data-part=lease]'); g.wait_for_timeout(300); ok('put back',[Q('harm'),V()['told']],Q('harm')=='All four in: 0 of 106 go wrong.' and V()['told']=='on')
            go('cash'); on(); done()
            g.click('[data-way=naive]'); g.wait_for_timeout(3300); ok('check, then charge',Q('got'),Q('got')=='All 1,000 get in.'); pic('naive'); g.click('[data-way=hold]'); g.wait_for_timeout(3000); ok('hold first',Q('got'),Q('got')=='InferRoute lets 100 in.'); pic('hold')
            ok('no words over an edge',(o:=g.evaluate("()=>[...document.querySelectorAll('.txt,.end,.keys button,#now,#cash .go a')].filter(e=>{const r=e.getBoundingClientRect();return r.left<0||r.right>innerWidth+1||e.scrollWidth>e.clientWidth+2}).map(e=>e.className+e.textContent.slice(0,20))")),not o)
            hit=g.evaluate("()=>['kill','part','cash'].flatMap(i=>{const s=document.getElementById(i),t=s.querySelector('.txt').lastElementChild.getBoundingClientRect();return [...s.querySelectorAll('.box')].flatMap(e=>{const b=e.getBoundingClientRect();return b.left<t.right&&t.left<b.right&&t.bottom>b.top+1&&t.top<b.bottom?[i+' '+Math.round(t.bottom-b.top)]:[]})})"); ok('no words over a picture',hit,not hit)
            ok('nothing wider than the screen',g.evaluate('document.documentElement.scrollWidth'),g.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        ok('errors on the page',err,not err); b.close()
    return '\n'.join(out)
ONLY=sys.argv[sys.argv.index('--only')+1] if '--only' in sys.argv else ''
P=[dict(name='mouse'),dict(name='phone',w=390,h=844,touch=True,scale=2),dict(name='words'),dict(name='silent'),dict(name='slides'),dict(name='slides-phone',w=390,h=844,touch=True,scale=2)]; P=[a for a in P if not ONLY or a['name'] in ONLY.split(',')]
if P:
    with ThreadPoolExecutor(6) as ex:
        for r in ex.map(lambda a:part(**a),P): print(r,flush=True)
if not ONLY or 'smooth' in ONLY.split(','): print(part('smooth',1440,900,scale=2))   # alone: it measures frames
print('ALL OK' if not bad else f'{len(bad)} BAD'); sys.exit(bool(bad))
