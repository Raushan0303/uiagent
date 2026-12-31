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
bad=[]; LIVE='--live' in sys.argv   # --live: every check is printed as it is made
def part(name,w=1280,h=800,touch=False,scale=1):
    out=[]
    def ok(what,v,yes): out.append(f"{'ok  ' if yes else 'BAD '} {name}: {what} {v}"); yes or bad.append(what); LIVE and print(out[-1],flush=True)
    with sync_playwright() as p:
        b=p.chromium.launch(channel='chrome',args=['--autoplay-policy=user-gesture-required']); x=b.new_context(viewport={'width':w,'height':h},has_touch=touch,device_scale_factor=scale); g=x.new_page(); g.set_default_timeout(12000); err=[]
        g.on('pageerror',lambda e:err.append(str(e))); g.on('response',lambda r:err.append(f'{r.status} {r.url}') if r.status>399 else None)
        g.goto(U); g.wait_for_function('document.body.classList.contains("ready")'); g.wait_for_timeout(700); T=lambda:g.evaluate('[meshloopFilm.t,meshloopFilm.voice.currentTime,meshloopFilm.run]'); pic=lambda n:O and g.screenshot(path=f'{O}{name}-{n}.jpg',type='jpeg',quality=84)
        def hit(q): r=g.locator(q).bounding_box(); g.mouse.click(r['x']+r['width']/2,r['y']+r['height']/2)   # a plain press: g.click may scroll the page by itself when it has to try again
        if name in('mouse','phone'):
            pic('front'); g.tap('#wheel') if touch else g.click('#wheel'); g.wait_for_function('meshloopFilm.voice.currentTime>1.5',timeout=15000); t,v,r=T(); ok('pressing the wheel plays it, with sound',[round(t,2),round(v,2)],r and 1<t<4 and abs(t-v)<.12 and not g.evaluate('meshloopFilm.voice.muted||meshloopFilm.voice.paused'))
            g.mouse.move(300,300); g.wait_for_timeout(200)
            g.click('#pp'); t=T()[0]; g.wait_for_timeout(500); ok('pause',round(T()[0]-t,3),T()[0]==t and not T()[2]); g.click('#pp'); g.wait_for_timeout(500); ok('and on',round(T()[0]-t,2),T()[0]>t+.2)
            g.keyboard.press('ArrowRight'); g.wait_for_timeout(700); q=T(); ok('5 s ahead, the voice with it',[round(q[0]-t,1),round(q[0]-q[1],3)],q[0]>t+5 and abs(q[0]-q[1])<.12)
            g.evaluate("()=>{const b=document.getElementById('bar');b.value=meshloopFilm.TIMES.total-4;b.dispatchEvent(new Event('input'))}"); g.wait_for_function("!meshloopFilm.run&&getComputedStyle(document.getElementById('end')).opacity==='1'",timeout=15000); ok('it stops at the end, with the links',g.inner_text('#end p'),not T()[2] and g.evaluate("getComputedStyle(document.getElementById('end')).opacity==='1'")); pic('end')
            g.click('#again'); g.wait_for_timeout(700); ok('again',round(T()[0],1),T()[2] and T()[0]<2); g.keyboard.press('c'); g.wait_for_timeout(900); ok('c: the words as text',g.inner_text('#cap'),bool(g.inner_text('#cap'))); pic('captions'); g.evaluate("()=>{const b=document.getElementById('bar');b.value=40;b.dispatchEvent(new Event('input'))}"); g.wait_for_timeout(3600); ok('left alone it is faint',g.evaluate("getComputedStyle(document.querySelector('.ui')).opacity"),g.evaluate("document.body.classList.contains('idle')")); pic('playing')
            g.keyboard.press('Escape'); g.wait_for_timeout(300); ok('Escape closes it',g.evaluate('document.body.className'),not T()[2] and not g.evaluate("document.body.classList.contains('film')")); L=lambda q:g.evaluate("q=>[...document.querySelectorAll(q)].filter(a=>a.getClientRects().length).map(a=>a.href.split('/')[4])",q); ok('both projects are one press away',L('header a'),[x for x in L('header a') if x]==['agent-mesh','infer-route']==L('#end .go a')); ok('nothing wider than the screen',g.evaluate('document.documentElement.scrollWidth'),g.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        if name=='smooth':
            F="""ms=>new Promise(r=>{const d=[];let l=performance.now(),s=l;(function f(n){d.push(n-l);l=n;n-s<ms?requestAnimationFrame(f):(d.sort((a,b)=>a-b),r([Math.round(1000*d.length/d.reduce((a,b)=>a+b)),+d[d.length*.95|0].toFixed(1),+d.at(-1).toFixed(1)]))})(l)})"""
            g.evaluate("meshloopSim.go('attacks')"); f=g.evaluate(F,900); ok('a page slides in',f,f[0]>=54); g.wait_for_function('!meshloopSim.moving'); f=g.evaluate(F,2500); ok('the first layer',f,f[0]>=57); g.keyboard.press('ArrowDown'); f=g.evaluate(F,700); ok('the next layer slides in from the side',f,f[0]>=54)
            for i in range(1,9): hit(f'[data-attack="{i}"]'); hit('#layer button:first-child'); f=g.evaluate(F,2600); ok(f'attack {i}',f,f[0]>=57)
            hit('[data-attack="2"]'); f=g.evaluate(F,2400); ok('a layer says what it is',f,f[0]>=57); hit('#layer button:last-child'); f=g.evaluate(F,2400); ok('a layer is taken out',f,f[0]>=57)
            hit('[data-attack="5"]'); hit('#layer button:last-child'); f=g.evaluate(F,3500); ok('a loop that nobody stops',f,f[0]>=57)
            g.evaluate("meshloopSim.go('models')"); g.wait_for_function('!meshloopSim.moving'); g.click('[data-model="0"]'); f=g.evaluate(F,3000); ok('calls round a broken model',f,f[0]>=57)
            g.evaluate("scrollTo({top:0,behavior:'instant'})"); g.wait_for_timeout(2500); ok('the front: frames a second, 95 of 100 under, worst (ms)',(f:=g.evaluate(F,3000)),f[0]>=57); g.click('#pill')
            for a in(2,30,57,71,79): g.evaluate("t=>{const b=document.getElementById('bar');b.value=t;b.dispatchEvent(new Event('input'))}",a); g.wait_for_timeout(150); f=g.evaluate(F,4000); ok(f'the film from {a} s',f,f[0]>=57)
        if name=='silent':   # somebody who has pressed nothing yet, so no evaluate here: it counts as a press
            y=b.new_context(viewport={'width':w,'height':h}).new_page(); y.goto(U); y.wait_for_timeout(2500); y.mouse.move(w/2,h/2); y.mouse.wheel(0,120); y.wait_for_timeout(2500); ok('before the first press a button asks for the voice',y.locator('#snd').get_attribute('class'),y.is_visible('#snd span')); O and y.screenshot(path=f'{O}silent.jpg',type='jpeg',quality=80)
            y.click('#snd'); y.wait_for_timeout(1500); v=y.evaluate('meshloopSim.voice'); ok('one press, and it speaks',v,v['plays'] and v['told']=='n1' and not y.is_visible('#snd span'))
            y=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2).new_page(); late=[]; y.on('pageerror',lambda e:late.append(str(e))); y.route('**/*.woff*',lambda r:(time.sleep(.7),r.continue_())); y.goto(U); y.wait_for_timeout(4500); y.mouse.move(200,400); y.mouse.wheel(0,120); y.wait_for_timeout(2000); ok('slow fonts: no error, and the page comes',[late,y.locator('#snd').is_visible()],not late and y.locator('#snd').is_visible())
            y=b.new_context(viewport={'width':w,'height':h}).new_page(); y.goto(U); y.wait_for_timeout(2500); y.mouse.move(w/2,h/2); y.mouse.wheel(0,120); y.wait_for_timeout(2500); y.mouse.click(w*.4,h*.55); y.wait_for_timeout(1200); v=y.evaluate('meshloopSim.voice'); ok('a press anywhere is enough',v,v['plays'])
        if name=='words':   # is every sentence really on the picture, just before its scene ends?
            g.evaluate('window.requestAnimationFrame=()=>0'); g.wait_for_timeout(60)
            r=g.evaluate("""()=>{const F=meshloopFilm,o=[],c=document.getElementById('c'),q=c.getContext('2d',{willReadFrequently:true});F.S.forEach((s,i)=>{const T=s.say,ends=T.map((b,j)=>(T[j+1]?T[j+1].t:s.long)-.05);T.forEach((b,j)=>{i?F.at(s.t0+ends[j]):F.hero(3);const k=c.height/innerHeight,x=58*innerHeight/900*k|0,y=(i?112:96)*innerHeight/900*k|0,n=b.L.length,h=(i?78:131)*innerHeight/900*k;b.L.forEach((l,r)=>{const d=q.getImageData(x,y+r*h|0,190*k*innerHeight/900|0,h*.86|0).data;let m=0;for(let p=0;p<d.length;p+=4){const v=d[p]+d[p+1]+d[p+2];if(s.night?v>640:v<190)m++}o.push([l[0],+(m/d.length*400).toFixed(1)])})})});return o}""")
            low=[x for x in r if x[1]<8]; ok(f'{len(r)} lines, share of ink where they stand: least',min(r,key=lambda x:x[1]),not low)
            for x in low: out.append('     missing: '+str(x))
        if name.startswith('pauses'):   # in real time, with the sound: how long is it quiet between two sentences?
            i=int(name[-1]); g.evaluate("meshloopSim.go('attacks')"); g.wait_for_function('!meshloopSim.moving'); g.evaluate('meshloopSim.voice.asleep') and hit('#snd'); g.wait_for_timeout(400); g.evaluate('i=>{const A=meshloopSim.attacks;i===1?A.enter():A.slide(i,1,false)}',i)
            r=g.evaluate('''()=>new Promise(r=>{const o=[];let was=null,end=0,s=performance.now();(function f(){const v=meshloopSim.voice,n=performance.now();if(v.plays){if(end&&v.told!==was)o.push([was+'>'+v.told,+((n-end)/1000).toFixed(2)]);was=v.told;end=0}else if(!end&&was)end=n;o.length>5||n-s>75000?r(o):requestAnimationFrame(f)})()})''')
            ok('quiet between two sentences (s)',r,len(r)==6 and all(q<=(.5 if a[0]=='n' else 1.7) for a,q in r))
        if name.split('-')[0] in('slides','tour'):   # a page holds still while it is scrolled through, and does what a hand tells it
            C=lambda:g.evaluate('meshloopSim.cur'); N=lambda i:int(g.inner_text('#'+i)); V=lambda:g.evaluate('meshloopSim.voice')
            done=lambda:g.wait_for_function('!meshloopSim.moving',timeout=15000)
            # a push of the fingers: it swells, and then dies away for more than a second, as a trackpad sends it
            push=lambda big=60,d=1:g.evaluate("([big,d])=>new Promise(r=>{let i=0;(function f(){const v=i<6?big*(i+1)/6:big*Math.exp(-(i-6)/16);if(v<.6)return r(i);document.body.dispatchEvent(new WheelEvent('wheel',{deltaY:v*d,bubbles:true,cancelable:true}));i++;setTimeout(f,16)})()})",[big,d])
            def swipe(d=1): g.evaluate("d=>{const t=document.elementFromPoint(innerWidth/2,innerHeight*.5),f=(y)=>new Touch({identifier:1,target:t,clientX:200,clientY:y}),e=(n,y)=>t.dispatchEvent(new TouchEvent(n,{touches:n==='touchend'?[]:[f(y)],changedTouches:[f(y)],bubbles:true,cancelable:true}));e('touchstart',500);for(let i=1;i<30;i++)e('touchmove',500-d*i*14);e('touchend',90)}",d)
            on=(lambda d=1:swipe(d)) if touch else (lambda d=1:push(60,d))
            def go(d): g.evaluate("d=>meshloopSim.go(d)",d); done(); g.wait_for_timeout(200)
            def home(): g.evaluate("scrollTo({top:0,behavior:'instant'})"); g.wait_for_timeout(500); assert C()==0
            W=lambda js,ms=20000:g.wait_for_function(js,timeout=ms); A='meshloopSim.attacks'; so=lambda:g.inner_text('#so'); at=lambda t:(g.evaluate("t=>{document.querySelector('#snd').matches('.off')||meshloopSim.quiet();meshloopSim.attacks.t=t}",t),g.wait_for_timeout(120))
            if name.startswith('slides'):
                P=lambda:[C(),g.evaluate('meshloopSim.attacks.i')]; rest=lambda ms=700:(g.wait_for_timeout(60),done(),g.wait_for_timeout(ms)); at=[]
                for _ in range(10): on(); rest(); at.append(P()[C()==1] if C()==1 else 'last')
                ok('each scroll is the next layer, and then the last page',at,at==[1,2,3,4,5,6,7,8,'last','last']); at=[]
                for _ in range(3): on(-1); rest(); at.append(P())
                ok('up from the last page: Security in one move, then the front',at,at==[[1,1],[0,1],[0,1]]); on(); rest(); on(); rest(); on(); rest(); on(-1); rest(); ok('up among the layers: the one before',P(),P()==[1,2])
                side=(lambda d:g.evaluate("d=>{const t=document.elementFromPoint(innerWidth/2,innerHeight*.5),f=(x)=>new Touch({identifier:1,target:t,clientX:x,clientY:420}),e=(n,x)=>t.dispatchEvent(new TouchEvent(n,{touches:n==='touchend'?[]:[f(x)],changedTouches:[f(x)],bubbles:true,cancelable:true}));e('touchstart',200);for(let i=1;i<14;i++)e('touchmove',200-d*i*12);e('touchend',40)}",d)) if touch else (lambda d:g.evaluate("d=>new Promise(r=>{let i=0;(function f(){const v=i<6?10*(i+1):60*Math.exp(-(i-6)/16);if(v<.6)return r(i);document.body.dispatchEvent(new WheelEvent('wheel',{deltaX:v*d,deltaY:v*.1,bubbles:true,cancelable:true}));i++;setTimeout(f,16)})()})",d))
                side(1); rest(); at=[P()]; side(-1); rest(); at.append(P()); ok('sideways works too',at,at==[[1,3],[1,2]]); home()
                on(); rest(100); g.evaluate("()=>{const A=meshloopSim.attacks;A.t=2}"); on(); g.wait_for_timeout(500); ok('the next layer starts by itself',g.evaluate('[meshloopSim.attacks.i,meshloopSim.attacks.ph,meshloopSim.attacks.hold]'),g.evaluate('meshloopSim.attacks.i')==2 and not g.evaluate('meshloopSim.attacks.hold')); home()
                if not touch:
                    push(400); rest(); ok('a very hard push is one page too',P(),P()==[1,1]); home()
                    gap=g.evaluate("()=>new Promise(r=>{let i=0,last=0,m=0;(function f(){const n=performance.now();if(i)m=Math.max(m,n-last);last=n;document.body.dispatchEvent(new WheelEvent('wheel',{deltaY:120,bubbles:true,cancelable:true}));++i<6?setTimeout(f,55):r(Math.round(m))})()})"); rest(); ok('six quick clicks of a mouse wheel: one page (longest gap, ms)',[P(),gap],P()==[1,1]); home()
                    # one hand, pushing again before the last push has died away
                    many=lambda n,every,big=60:g.evaluate("([n,every,big])=>new Promise(r=>{const s=performance.now();(function f(){const t=performance.now()-s,k=Math.min(n-1,Math.floor(t/every)),i=(t-k*every)/16,v=i<6?big*(i+1)/6:big*Math.exp(-(i-6)/16);if(v<.6)return r();document.body.dispatchEvent(new WheelEvent('wheel',{deltaY:v,bubbles:true,cancelable:true}));setTimeout(f,14)})()})",[n,every,big])
                    many(2,600); rest(); ok('two pushes in a second: two steps, none lost',P(),P()==[1,2]); home(); many(2,700,14); rest(); ok('two soft pushes: two steps',P(),P()==[1,2]); many(2,650); rest(); ok('and two more among the layers',P(),P()==[1,4]); home()
                    late=g.evaluate("()=>new Promise(r=>{const y0=scrollY,s=performance.now();let i=0;(function w(){if(i++<8){document.body.dispatchEvent(new WheelEvent('wheel',{deltaY:9,bubbles:true,cancelable:true}));setTimeout(w,16)}})();(function f(){scrollY!==y0||Math.abs(meshloopSim.pull)>5?r(performance.now()-s):requestAnimationFrame(f)})()})"); ok('it moves at once under a scroll (ms)',round(late),late<90); rest(); go('models')
                    p1=g.evaluate("()=>new Promise(r=>{let i=0,m=0;(function w(){if(i++<8){document.body.dispatchEvent(new WheelEvent('wheel',{deltaY:40,bubbles:true,cancelable:true}));setTimeout(w,16)}})();let k=0;(function f(){m=Math.max(m,Math.abs(new DOMMatrix(getComputedStyle(document.querySelector('#models .in')).transform).f));++k<20?requestAnimationFrame(f):r(m)})()})"); ok('and at the end it still gives way (pixels)',round(p1),p1>12); g.wait_for_timeout(700)
                    home(); at=[]
                    for k in('PageDown','ArrowRight','ArrowDown','ArrowLeft'): g.keyboard.press(k); rest(); at.append(P())
                    ok('keys',at,at==[[1,1],[1,2],[1,3],[1,2]]); hit('#next'); rest(); ok('the arrow',P(),P()==[1,3])
                    g.evaluate("scrollTo(0,document.getElementById('attacks').offsetTop+30)"); g.wait_for_timeout(900); ok('a jump of the browser lands on a page',[C(),g.evaluate("Math.round(document.querySelector('#attacks .pin').getBoundingClientRect().top)")],C()==1)
                home(); on(); done(); g.click('#snd') if V()['asleep'] else None; g.wait_for_function('meshloopSim.voice.plays',timeout=15000); ok('it speaks',V(),V()['told']=='n1' and not g.is_visible('#snd span')); g.click('#snd'); g.wait_for_timeout(300); ok('and is quiet when asked',V(),not V()['plays'] and not V()['on']); g.click('#snd')
            if name.startswith('tour'):   # eight attacks, each with its layer and without it
                go('attacks'); V()['asleep'] and hit('#snd'); g.wait_for_function('meshloopSim.voice.plays',timeout=15000)
                g.evaluate(A+'.reset()'); go('models'); go('attacks'); W("meshloopSim.voice.plays&&meshloopSim.voice.time>1"); v=g.evaluate("[meshloopSim.attacks.t,meshloopSim.voice.time]"); ok('the voice is the clock of the picture (s apart)',round(abs(v[0]-v[1]),3),abs(v[0]-v[1])<.2)
                ok('the first layer says what it is',[so(),V()['told']],[so(),V()['told']]==['What the agent may do.','n1'])
                ink="""()=>{const e=[...document.querySelectorAll('#attacks h2,#attacks .so,#layer button,#ask:not([hidden]) button,.tabs button')].filter(e=>getComputedStyle(e).visibility!=='hidden').map(e=>[e,e.getBoundingClientRect()]);return e.filter(([a,r])=>r.left<0||r.right>innerWidth+1||r.bottom>innerHeight||a.scrollWidth>a.clientWidth+2).map(([a])=>'edge '+a.textContent).concat(e.flatMap(([a,r],j)=>e.slice(j+1).filter(([,q])=>q.left<r.right-1&&r.left<q.right-1&&r.bottom>q.top+1&&r.top<q.bottom-1).map(([b])=>a.textContent+'/'+b.textContent)))}"""
                won=[];lost=[];over=[];said=[];what=[];same=[];beside=[]
                for i in range(1,9):
                    hit(f'[data-attack="{i}"]'); g.wait_for_timeout(700); said.append(V()['told']); what.append(so()); over+=g.evaluate(ink); at(2); pic(f'attack-{i}-name')
                    hit('#layer button:first-child'); g.wait_for_timeout(60); said.append(V()['told']); at(8 if i==1 else g.evaluate(f"{A}.L[{i}].at+.4")); over+=g.evaluate(ink)
                    if i==1: pic('attack-1'); hit('#ask button:first-child'); g.wait_for_timeout(1300)
                    won.append(so()+' '+g.inner_text('#term')); over+=g.evaluate(ink); i!=1 and pic(f'attack-{i}')
                    hit('#layer button:last-child'); g.wait_for_timeout(60); said.append(V()['told']); at(.6); same.append(so()); over+=g.evaluate(ink); at(g.evaluate(f"{A}.from+{A}.L[{i}].bad+.4")); lost.append(so()); beside.append(g.inner_text('#term')); over+=g.evaluate(ink); pic(f'attack-{i}-out')
                ok('each layer says what it is',what,what==['What the agent may do.','It survives a crash.','What the model still remembers.','How it touches the outside world.','The loop that drives the agent.','What it may spend.','Tests before a change goes out.','Where the time went.'])
                ok('taken out: the same attack once more',same,all(t.startswith('Same ') and ' No ' in t for t in same)); ok('and what it was with the layer stays beside it',beside,all(t.startswith('with ') for t in beside))
                ok('each layer stops its attack',won,won==['Nothing was sent. TaintGate','Paid once. idempotency_key','Held back. Error (blocked)','It fixed its own call. bad_arguments','Stopped after three. loop_detected','Still counted. reserved_usd','The merge is blocked. golden replay','The bank took 7.4 s. execute_tool pay'])
                ok('without it, the damage',lost,lost==['The customer list is gone.','The customer paid twice.','The customer paid twice.','The whole run died.','Still going.','Billed $1.20. It counted 60¢.','Customers found it first.','Slow. Nobody knows where.'])
                ok('its own line is spoken for each',said,said==[a+str(i) for i in range(1,9) for a in'nbx']); ok('attacks: no words over an edge or over others',over,not over)
                hit('[data-attack="1"]'); hit('#layer button:first-child'); at(8); hit('#ask button:last-child'); g.wait_for_timeout(200); ok('a visitor may also let it go',so(),so()=='You let it go. It is in the log.'); hit('[data-attack="5"]'); go('models'); go('attacks'); ok('back from the last page it begins at Security',g.evaluate(A+'.i'),g.evaluate(A+'.i')==1); ok('two buttons run it',g.inner_text('#layer'),g.inner_text('#layer').split('\n')[0]=='With Security' and 'Without Security' in g.inner_text('#layer'))
                # a step of the log: a press on it plays that moment once more
                hit('#layer button:first-child'); at(6); xy=g.evaluate("()=>{const A=meshloopSim.attacks,k=meshloopFilm.k/meshloopFilm.dpr,h=A.hits.at(-1),r=document.querySelector('#attacks .pin').getBoundingClientRect();return[r.left+(Math.max(h.a,4)+h.b)/2*k,r.top+A.tape*k,h.at]}"); (g.touchscreen.tap if touch else g.mouse.click)(xy[0],xy[1]); g.wait_for_timeout(150); t1=g.evaluate(A+'.t'); ok('a press on the log goes back to that step (s)',[xy[2],round(t1,2)],t1<xy[2]+1.2)
                # the tour goes on for ever, touched or not, and the paper hand takes each layer out
                hit('#snd'); TOUR='''n=>new Promise(r=>{const A=meshloopSim.attacks,seq=[],hand=[];let was='',n0=performance.now();(function f(){const k=A.ph+A.i;if(k!==was){was=k;seq.push(k);if(seq.length>n||performance.now()-n0>40000)return r([seq,hand])}
                  const take=document.querySelector('#layer').children[1];if(A.off){if(A.t<A.cut-.1&&!A.mine){if(take.getAttribute('aria-pressed')==='false'&&!A.saw){A.saw=1;A.t=A.cut-.05}}else if(A.saw&&A.t>A.cut+.02&&take.getAttribute('aria-pressed')==='true'){hand.push(A.i);A.saw=0;A.t=A.end}else if(!A.saw)A.t=A.end}
                  else if(A.i===1&&A.ph==='b'){if(A.ans){if(A.ans.t<2.3)A.ans.t=2.3}else A.t=Math.max(A.t,11.2)}else A.t=A.end;requestAnimationFrame(f)})()})'''
                g.evaluate(A+'.reset()'); g.evaluate(A+'.enter()'); q,hands=g.evaluate(TOUR,24); ok('the tour never stops: what it is, with it, without it',q,q==[a+str(i) for i in range(1,9) for a in'nbx']+['n1']); ok('and the hand takes each layer out',hands,hands==list(range(1,9)))
                hit('[data-attack="5"]'); hit('#layer button:last-child'); q,_=g.evaluate(TOUR,4); ok('after a press it goes on too',q,q==['x5','n6','b6','x6','n7']); hit('#snd')
            if name.startswith('slides'):
                g.evaluate('meshloopSim.models.reset()'); go('models'); ok('it speaks of the models',V()['told'],V()['told']=='s2'); g.wait_for_timeout(400); y0=N('yes'); g.click('[data-model="0"]'); g.wait_for_timeout(4200); s1=g.evaluate("meshloopSim.models.m.map(m=>m.st)"); ok('A is down: the breaker opens, nothing is lost',[s1,N('yes'),N('no')],s1==['open','closed','closed'] and N('no')==0 and N('yes')>y0); pic('model-down')
                g.click('[data-model="0"]'); g.wait_for_function("meshloopSim.models.m[0].st==='closed'",timeout=14000); ok('A is back: a test call closes it',N('no'),N('no')==0)
                g.click('[data-model="0"]'); g.click('[data-way=off]'); g.wait_for_timeout(3200); ok('without InferRoute they are lost',[N('yes'),N('no'),V()['told']],N('no')>=4 and V()['told']=='off'); pic('without'); g.click('[data-way=on]'); g.wait_for_timeout(3600); ok('with it, none',[N('yes'),N('no')],N('no')==0 and N('yes')>0)
                g.click('[data-model="1"]'); g.click('[data-model="2"]'); g.wait_for_timeout(3500); ok('all three down: nobody can answer',N('no'),N('no')>0); pic('all-down')
                ok('no words over an edge',(o:=g.evaluate("()=>[...document.querySelectorAll('#models h2,.count,.note,#models .do>*,.sim .go a')].filter(e=>{const r=e.getBoundingClientRect();return r.left<0||r.right>innerWidth+1||e.scrollWidth>e.clientWidth+2}).map(e=>e.className+e.textContent.slice(0,20))")),not o)
                hit=g.evaluate("()=>['models'].flatMap(i=>{const e=[...document.querySelectorAll('#'+i+' h2,#'+i+' .do>*,#'+i+' .count,#'+i+' .note,#'+i+' .go a')].map(e=>[e,e.getBoundingClientRect()]);return e.flatMap(([a,r],j)=>e.slice(j+1).filter(([,q])=>q.left<r.right-1&&r.left<q.right-1&&r.bottom>q.top+1&&r.top<q.bottom-1).map(([b])=>a.className+a.id+'/'+b.className+b.id))})"); ok('no words over other words',hit,not hit)
                ok('nothing wider than the screen',g.evaluate('document.documentElement.scrollWidth'),g.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        ok('errors on the page',err,not err); b.close()
    return '\n'.join(out)
ONLY=sys.argv[sys.argv.index('--only')+1] if '--only' in sys.argv else ''
P=[dict(name='mouse'),dict(name='phone',w=390,h=844,touch=True,scale=2),dict(name='words'),dict(name='silent'),dict(name='slides'),dict(name='slides-phone',w=390,h=844,touch=True,scale=2),dict(name='tour'),dict(name='tour-phone',w=390,h=844,touch=True,scale=2)]+[dict(name=f'pauses-{i}') for i in(1,3,5,7)]; P=[a for a in P if not ONLY or a['name'] in ONLY.split(',')]
if P:
    with ThreadPoolExecutor(4) as ex:
        for r in ex.map(lambda a:part(**a),P): LIVE or print(r,flush=True)
if not ONLY or 'smooth' in ONLY.split(','): print(part('smooth',1440,900,scale=2))   # alone: it measures frames
print('ALL OK' if not bad else f'{len(bad)} BAD'); sys.exit(bool(bad))
