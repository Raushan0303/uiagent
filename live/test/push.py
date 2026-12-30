"""does one push move one sheet, and does an act keep its own speed? push.py [url]"""
import os,sys,http.server,threading,json
from playwright.sync_api import sync_playwright
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def translate_path(self,p): p=p.split('?')[0]; return R+('/meshloop/index.html' if p=='/' else p)
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q);threading.Thread(target=s.serve_forever,daemon=True).start()
url=sys.argv[1] if len(sys.argv)>1 and sys.argv[1].startswith('http') else f'http://127.0.0.1:{s.server_port}/'
bad=0
def is_(n,a,b):
    global bad; ok=a==b; bad+=not ok; print('ok  ' if ok else 'BAD ',n,a,'' if ok else f'(wanted {b})')
def run(name):
    with sync_playwright() as p:
        b=p.chromium.launch(channel='chrome',args=['--use-angle=metal']);g=b.new_page(viewport={'width':1440,'height':900});er=[]
        g.on('pageerror',lambda e:er.append(str(e)[:300])); g.goto(url);g.wait_for_timeout(1500);g.mouse.move(700,450)
        at=lambda:g.evaluate('[meshloopStory.sheet,Math.round(scrollY/innerHeight*100)/100]')
        def flick(top,ms=900):   # a trackpad, inside the page so that the timing is true: quickly up to full strength, then a long tail
            g.evaluate("""([top,ms])=>new Promise(r=>{const s=performance.now(),k=()=>{const t=performance.now()-s;if(t>ms)return r();const v=top*Math.min(1,t/50)*Math.exp(-Math.max(0,t-60)/190)*(.75+.5*Math.random());document.elementFromPoint(700,450).dispatchEvent(new WheelEvent('wheel',{deltaY:Math.sign(top)*Math.max(1,Math.abs(v)),bubbles:true,cancelable:true}));setTimeout(k,4+Math.random()*14)};k()})""",[top,ms])
        if name=='flicks':
            flick(160); is_('a hard flick',at(),[1,1]); g.wait_for_timeout(300); flick(30); is_('a soft flick',at(),[2,2]); g.wait_for_timeout(200)
            flick(420,1500); is_('a very hard flick',at(),[3,3]); g.wait_for_timeout(200); flick(-160); is_('a flick back',at(),[2,2])
            flick(160,560); flick(160); is_('two flicks, the second before the first has died',at(),[4,4])
        if name=='notches':
            g.mouse.wheel(0,100); g.wait_for_timeout(900); is_('one notch of a mouse wheel',at(),[1,1])
            for _ in range(3): g.mouse.wheel(0,100); g.wait_for_timeout(900)
            is_('three more',at(),[4,4]); t0=g.evaluate('meshloopStory.a'); g.wait_for_timeout(2000); is_('seconds of story in two seconds',round(g.evaluate('meshloopStory.a')-t0),2)
        if name=='code':
            g.goto(url+'#code'); g.reload(); g.wait_for_timeout(1500); is_('a link to the code',at(),[13,13]); g.keyboard.press('ArrowUp'); g.wait_for_timeout(1100); is_('a key back into the story',at(),[12,12])
            flick(160); g.wait_for_timeout(400); is_('a flick: the code',at()[0],13); flick(-160); g.wait_for_timeout(400); is_('and back up',at(),[12,12])
            g.keyboard.press('Home'); g.wait_for_timeout(1100); is_('home',at(),[0,0])
        if name=='play':
            g.click('#play'); g.wait_for_timeout(10500); is_('it plays by itself',at()[0],2); g.click('#play')
        if er: is_('errors in the page',er,[])
        b.close()
T=[threading.Thread(target=run,args=(n,)) for n in ['flicks','notches','code','play']]; [t.start() for t in T]; [t.join() for t in T]
if '--frames' in sys.argv:   # alone, so that nothing else is on the graphics chip
    with sync_playwright() as p:
        b=p.chromium.launch(channel='chrome',args=['--use-angle=metal']);g=b.new_page(viewport={'width':1440,'height':900},device_scale_factor=2); g.goto(url); g.wait_for_timeout(2500); g.click('#play')
        f=g.evaluate("""()=>new Promise(r=>{const a=[];let l=performance.now(),s=l;const k=t=>{a.push(t-l);l=t;t-s<20000?requestAnimationFrame(k):r(a.slice(2).sort((x,y)=>x-y))};requestAnimationFrame(k)})""")
        print('frames a second',round(1000*len(f)/sum(f)),'middle',round(f[len(f)//2],1),'95 of 100',round(f[int(len(f)*.95)],1),'worst',round(f[-1],1)); b.close()
sys.exit(bad>0)
