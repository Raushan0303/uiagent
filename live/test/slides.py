"""pictures of the slides: slides.py <prefix> <w> <h> <id:choice:second>..."""
import sys,os
sys.argv,rest=[sys.argv[0]],sys.argv[1:]
from playwright.sync_api import sync_playwright
o,w,h=rest[0],int(rest[1]),int(rest[2]); U=os.environ.get('PAGE','http://127.0.0.1:4177/')
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome'); g=b.new_page(viewport={'width':w,'height':h}); g.on('pageerror',lambda e:print('ERROR',str(e)[:600])); g.goto(U); g.wait_for_function('document.body.classList.contains("ready")'); g.wait_for_timeout(500)
    for i,x in enumerate(rest[3:]):
        d,v,t=x.split(':'); g.evaluate("d=>document.getElementById(d).scrollIntoView({behavior:'instant'})",d); g.wait_for_timeout(250); v=int(v) if v.isdigit() else v
        g.evaluate("()=>{window.raf??=window.requestAnimationFrame;window.requestAnimationFrame=()=>0}"); g.wait_for_timeout(40); g.evaluate("([d,v,t])=>meshloopSim.at(d,v,t)",[d,v,float(t)]); g.screenshot(path=f'{o}{i}.jpg',type='jpeg',quality=86)
    b.close()
