"""The page as a visitor uses it: click, listen, pause, jump, close. play.py [url] [--pictures prefix] [--only slides,smooth]. About 40 s; parts run side by side."""
import os,sys,time,http.server,threading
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
            g.evaluate("()=>{const b=document.getElementById('bar');b.value=meshloopFilm.TIMES.total-4;b.dispatchEvent(new Event('input'))}"); g.wait_for_function("!meshloopFilm.run&&getComputedStyle(document.getElementById('end')).opacity==='1'",timeout=15000); ok('it stops at the end, with the links',g.inner_text('#end p'),not T()[2] and g.evaluate("getComputedStyle(document.getElementById('end')).opacity==='1'")); pic('end')
            g.click('#again'); g.wait_for_timeout(700); ok('again',round(T()[0],1),T()[2] and T()[0]<2); g.keyboard.press('c'); g.wait_for_timeout(900); ok('c: the words as text',g.inner_text('#cap'),bool(g.inner_text('#cap'))); pic('captions'); g.evaluate("()=>{const b=document.getElementById('bar');b.value=40;b.dispatchEvent(new Event('input'))}"); g.wait_for_timeout(3600); ok('left alone it is faint',g.evaluate("getComputedStyle(document.querySelector('.ui')).opacity"),g.evaluate("document.body.classList.contains('idle')")); pic('playing')
            g.keyboard.press('Escape'); g.wait_for_timeout(300); ok('Escape closes it',g.evaluate('document.body.className'),not T()[2] and not g.evaluate("document.body.classList.contains('film')")); L=lambda q:g.evaluate("q=>[...document.querySelectorAll(q)].filter(a=>a.getClientRects().length).map(a=>a.href.split('/')[4])",q); ok('both projects are one press away',L('header a'),L('header a')==['agent-mesh','infer-route']==L('#end .go a')); ok('nothing wider than the screen',g.evaluate('document.documentElement.scrollWidth'),g.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        if name=='smooth':
            F="""ms=>new Promise(r=>{const d=[];let l=performance.now(),s=l;(function f(n){d.push(n-l);l=n;n-s<ms?requestAnimationFrame(f):(d.sort((a,b)=>a-b),r([Math.round(1000*d.length/d.reduce((a,b)=>a+b)),+d[d.length*.95|0].toFixed(1),+d.at(-1).toFixed(1)]))})(l)})"""
            g.evaluate("meshloopSim.go('crash')"); f=g.evaluate(F,900); ok('a page slides in',f,f[0]>=54); g.wait_for_function('!meshloopSim.moving'); f=g.evaluate(F,3000); ok('two roads, walking',f,f[0]>=57)
            g.evaluate('meshloopSim.crash.press()'); f=g.evaluate(F,3500); ok('a crash, and what comes after',f,f[0]>=57); g.evaluate('meshloopSim.crash.press()'); f=g.evaluate(F,3500); ok('and once more',f,f[0]>=57)
            g.evaluate("meshloopSim.go('models')"); g.wait_for_function('!meshloopSim.moving'); g.click('[data-model="0"]'); f=g.evaluate(F,3000); ok('calls round a broken model',f,f[0]>=57)
            g.evaluate("scrollTo({top:0,behavior:'instant'})"); g.wait_for_timeout(2500); ok('the front: frames a second, 95 of 100 under, worst (ms)',(f:=g.evaluate(F,3000)),f[0]>=57); g.click('#pill')
            for a in(2,30,57,71,79): g.evaluate("t=>{const b=document.getElementById('bar');b.value=t;b.dispatchEvent(new Event('input'))}",a); g.wait_for_timeout(150); f=g.evaluate(F,4000); ok(f'the film from {a} s',f,f[0]>=57)
        if name=='silent':   # somebody who has pressed nothing yet, so no evaluate here: it counts as a press
            y=b.new_context(viewport={'width':w,'height':h}).new_page(); y.goto(U); y.wait_for_timeout(2500); y.mouse.move(w/2,h/2); y.mouse.wheel(0,120); y.wait_for_timeout(2500); ok('before the first press a button asks for the voice',y.locator('#snd').get_attribute('class'),y.is_visible('#snd span')); O and y.screenshot(path=f'{O}silent.jpg',type='jpeg',quality=80)
            y.click('#snd'); y.wait_for_timeout(1500); v=y.evaluate('meshloopSim.voice'); ok('one press, and it speaks',v,v['plays'] and v['told']=='s1' and not y.is_visible('#snd span'))
            y=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2).new_page(); late=[]; y.on('pageerror',lambda e:late.append(str(e))); y.route('**/*.woff*',lambda r:(time.sleep(.7),r.continue_())); y.goto(U); y.wait_for_timeout(4500); y.mouse.move(200,400); y.mouse.wheel(0,120); y.wait_for_timeout(2000); ok('slow fonts: no error, and the page comes',[late,y.locator('#snd').is_visible()],not late and y.locator('#snd').is_visible())
            y=b.new_context(viewport={'width':w,'height':h}).new_page(); y.goto(U); y.wait_for_timeout(2500); y.mouse.move(w/2,h/2); y.mouse.wheel(0,120); y.wait_for_timeout(2500); y.mouse.click(w*.4,h*.55); y.wait_for_timeout(1200); v=y.evaluate('meshloopSim.voice'); ok('a press anywhere is enough',v,v['plays'])
        if name=='words':   # is every sentence really on the picture, just before its scene ends?
            g.evaluate('window.requestAnimationFrame=()=>0'); g.wait_for_timeout(60)
            r=g.evaluate("""()=>{const F=meshloopFilm,o=[],c=document.getElementById('c'),q=c.getContext('2d',{willReadFrequently:true});F.S.forEach((s,i)=>{const T=s.say,ends=T.map((b,j)=>(T[j+1]?T[j+1].t:s.long)-.05);T.forEach((b,j)=>{i?F.at(s.t0+ends[j]):F.hero(3);const k=c.height/innerHeight,x=58*innerHeight/900*k|0,y=(i?112:96)*innerHeight/900*k|0,n=b.L.length,h=(i?78:131)*innerHeight/900*k;b.L.forEach((l,r)=>{const d=q.getImageData(x,y+r*h|0,190*k*innerHeight/900|0,h*.86|0).data;let m=0;for(let p=0;p<d.length;p+=4){const v=d[p]+d[p+1]+d[p+2];if(s.night?v>640:v<190)m++}o.push([l[0],+(m/d.length*400).toFixed(1)])})})});return o}""")
            low=[x for x in r if x[1]<8]; ok(f'{len(r)} lines, share of ink where they stand: least',min(r,key=lambda x:x[1]),not low)
            for x in low: out.append('     missing: '+str(x))
        if name in('slides','slides-phone'):   # a page holds still while it is scrolled through, and does what a hand tells it
            C=lambda:g.evaluate('meshloopSim.cur'); N=lambda i:int(g.inner_text('#'+i)); V=lambda:g.evaluate('meshloopSim.voice')
            done=lambda:g.wait_for_function('!meshloopSim.moving',timeout=15000)
            # a push of the fingers: it swells, and then dies away for more than a second, as a trackpad sends it
            push=lambda big=60,d=1:g.evaluate("([big,d])=>new Promise(r=>{let i=0;(function f(){const v=i<6?big*(i+1)/6:big*Math.exp(-(i-6)/16);if(v<.6)return r(i);document.body.dispatchEvent(new WheelEvent('wheel',{deltaY:v*d,bubbles:true,cancelable:true}));i++;setTimeout(f,16)})()})",[big,d])
            def swipe(d=1): g.evaluate("d=>{const t=document.elementFromPoint(innerWidth/2,innerHeight*.5),f=(y)=>new Touch({identifier:1,target:t,clientX:200,clientY:y}),e=(n,y)=>t.dispatchEvent(new TouchEvent(n,{touches:n==='touchend'?[]:[f(y)],changedTouches:[f(y)],bubbles:true,cancelable:true}));e('touchstart',500);for(let i=1;i<30;i++)e('touchmove',500-d*i*14);e('touchend',90)}",d)
            on=(lambda d=1:swipe(d)) if touch else (lambda d=1:push(60,d))
            def go(d): g.evaluate("d=>meshloopSim.go(d)",d); done(); g.wait_for_timeout(200)
            def home(): g.evaluate("scrollTo({top:0,behavior:'instant'})"); g.wait_for_timeout(500); assert C()==0
            at=[]
            for _ in range(3): on(); done(); g.wait_for_timeout(200); at.append(C())
            ok('one push, one page, and at the end it stays',at,at==[1,2,2]); at=[]
            for _ in range(3): on(-1); done(); g.wait_for_timeout(200); at.append(C())
            ok('and back',at,at==[1,0,0])
            if not touch:
                push(400); done(); g.wait_for_timeout(200); ok('a very hard push is one page too',C(),C()==1); home()
                g.mouse.move(w/2,h/2); [(g.mouse.wheel(0,120),g.wait_for_timeout(40)) for _ in range(6)]; done(); g.wait_for_timeout(200); ok('six quick clicks of a mouse wheel: one page',C(),C()==1); home()
                # one hand, pushing again before the last push has died away
                many=lambda n,every,big=60:g.evaluate("([n,every,big])=>new Promise(r=>{const s=performance.now();(function f(){const t=performance.now()-s,k=Math.min(n-1,Math.floor(t/every)),i=(t-k*every)/16,v=i<6?big*(i+1)/6:big*Math.exp(-(i-6)/16);if(v<.6)return r();document.body.dispatchEvent(new WheelEvent('wheel',{deltaY:v,bubbles:true,cancelable:true}));setTimeout(f,14)})()})",[n,every,big])
                many(2,600); done(); g.wait_for_timeout(200); ok('two pushes in a second: two pages, none lost',C(),C()==2); home(); many(2,700,14); done(); g.wait_for_timeout(200); ok('two soft pushes: two pages',C(),C()==2); home()
                late=g.evaluate("()=>new Promise(r=>{const y0=scrollY,s=performance.now();let i=0;(function w(){if(i++<8){document.body.dispatchEvent(new WheelEvent('wheel',{deltaY:9,bubbles:true,cancelable:true}));setTimeout(w,16)}})();(function f(){scrollY!==y0||Math.abs(meshloopSim.pull)>5?r(performance.now()-s):requestAnimationFrame(f)})()})"); ok('it moves at once under a scroll (ms)',round(late),late<90); done(); go('models')
                p1=g.evaluate("()=>new Promise(r=>{let i=0,m=0;(function w(){if(i++<8){document.body.dispatchEvent(new WheelEvent('wheel',{deltaY:40,bubbles:true,cancelable:true}));setTimeout(w,16)}})();let k=0;(function f(){m=Math.max(m,Math.abs(new DOMMatrix(getComputedStyle(document.querySelector('#models .in')).transform).f));++k<20?requestAnimationFrame(f):r(m)})()})"); ok('and at the end it still gives way (pixels)',round(p1),p1>12); g.wait_for_timeout(700)
                home(); g.keyboard.press('PageDown'); done(); ok('keys',C(),C()==1); g.click('#next'); done(); ok('the arrow',C(),C()==2)
                g.evaluate("scrollTo(0,document.getElementById('crash').offsetTop+30)"); g.wait_for_timeout(900); ok('a jump of the browser lands on a page',[C(),g.evaluate("Math.round(document.querySelector('#crash .pin').getBoundingClientRect().top)")],C()==1)
            home(); on(); done(); g.click('#snd') if V()['asleep'] else None; g.wait_for_function('meshloopSim.voice.plays',timeout=15000); ok('it speaks',V(),V()['told']=='s1' and not g.is_visible('#snd span')); g.click('#snd'); g.wait_for_timeout(300); ok('and is quiet when asked',V(),not V()['plays'] and not V()['on']); g.click('#snd')
            # crash them: a hand shows it, then the visitor does it
            R="meshloopSim.crash.roads.map(r=>r.st)"; W=lambda js,ms=20000:g.wait_for_function(js,timeout=ms)
            g.evaluate('meshloopSim.crash.reset()'); W("meshloopSim.crash.poke?.hit"); ok('left alone, a hand shows it',g.evaluate(R),g.evaluate(R)==['down','down']); pic('crash-hand')
            W("document.getElementById('w0').textContent==='$40'"); r=[g.inner_text('#w0'),g.inner_text('#w1')]; ok('charged: without meshloop, with it',r,r==['$40','$20']); W("meshloopSim.crash.roads.every(r=>r.st==='done')"); pic('crash-end'); say=g.evaluate("meshloopSim.crash.roads.map(r=>r.say.text)"); ok('and what the customer paid is said',say,say==['The customer|paid 2 times.','The customer|paid once.'])
            W("meshloopSim.crash.roads.every(r=>r.st==='walk')"); g.wait_for_timeout(500); g.touchscreen.tap(w/2,h*.7) if touch else g.mouse.click(w/2,h*.7); g.wait_for_timeout(60); ok('a press crashes both',g.evaluate(R),g.evaluate(R)==['down','down']); W("meshloopSim.crash.roads.every(r=>r.st==='walk')"); g.click('#all'); g.wait_for_timeout(60); ok('and so does the button',g.evaluate(R),g.evaluate(R)==['down','down'])
            # the same thing much longer and faster, counted from the bank's own books
            r=g.evaluate("""()=>{const c=meshloopSim.crash,o=[0,0].map(()=>({rounds:0,wrong:0,most:0,never:0,mails:0,asked:0})),rd=c.round.bind(c);c.round=()=>{c.roads.forEach((r,i)=>{const q=o[i];q.rounds++;q.wrong+=r.paid>1;q.never+=r.paid<1;q.most=Math.max(q.most,r.paid);q.mails=Math.max(q.mails,r.mails);q.asked+=!!r.asked});rd()};let n=1;for(let i=0;i<400000&&o[0].rounds<200;i++){n=(n*16807)%2147483647;if(n%450===0)c.all();c.roads.forEach(r=>{if(r.st==='ask')r.asked=1});c.step(.03)}c.round=rd;c.round();return o}"""); ok('200 bills, crashed at any moment',r,r[0]['rounds']==200 and r[0]['wrong']>40 and r[1]['wrong']==0 and r[1]['never']==0 and r[1]['mails']==1 and r[1]['asked']>3)
            g.evaluate('meshloopSim.models.reset()'); go('models'); ok('it speaks of the models',V()['told'],V()['told']=='s2'); g.wait_for_timeout(400); y0=N('yes'); g.click('[data-model="0"]'); g.wait_for_timeout(4200); s1=g.evaluate("meshloopSim.models.m.map(m=>m.st)"); ok('A is down: the breaker opens, nothing is lost',[s1,N('yes'),N('no')],s1==['open','closed','closed'] and N('no')==0 and N('yes')>y0); pic('model-down')
            g.click('[data-model="0"]'); g.wait_for_function("meshloopSim.models.m[0].st==='closed'",timeout=14000); ok('A is back: a test call closes it',N('no'),N('no')==0)
            g.click('[data-model="0"]'); g.click('[data-way=off]'); g.wait_for_timeout(3200); ok('without InferRoute they are lost',[N('yes'),N('no'),V()['told']],N('no')>=4 and V()['told']=='off'); pic('without'); g.click('[data-way=on]'); g.wait_for_timeout(3600); ok('with it, none',[N('yes'),N('no')],N('no')==0 and N('yes')>0)
            g.click('[data-model="1"]'); g.click('[data-model="2"]'); g.wait_for_timeout(3500); ok('all three down: nobody can answer',N('no'),N('no')>0); pic('all-down')
            ok('no words over an edge',(o:=g.evaluate("()=>[...document.querySelectorAll('.sim h2,.road,.count,.note,.do>*,.sim .go a')].filter(e=>{const r=e.getBoundingClientRect();return r.left<0||r.right>innerWidth+1||e.scrollWidth>e.clientWidth+2}).map(e=>e.className+e.textContent.slice(0,20))")),not o)
            hit=g.evaluate("()=>['crash','models'].flatMap(i=>{const e=[...document.querySelectorAll('#'+i+' h2,#'+i+' .do>*,#'+i+' .road,#'+i+' .count,#'+i+' .note,#'+i+' .go a')].map(e=>[e,e.getBoundingClientRect()]);return e.flatMap(([a,r],j)=>e.slice(j+1).filter(([,q])=>q.left<r.right-1&&r.left<q.right-1&&r.bottom>q.top+1&&r.top<q.bottom-1).map(([b])=>a.className+a.id+'/'+b.className+b.id))})"); ok('no words over other words',hit,not hit)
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
