"""pictures of the pages under the film: slides.py <prefix> <w> <h> <id:p[:choice:second]>...   p: how far its story has come, 0 to 1"""
import sys,os
rest=sys.argv[1:]
from playwright.sync_api import sync_playwright
o,w,h=rest[0],int(rest[1]),int(rest[2]); U=os.environ.get('PAGE','http://127.0.0.1:4177/')
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome'); g=b.new_page(viewport={'width':w,'height':h}); g.on('pageerror',lambda e:print('ERROR',str(e)[:600])); g.goto(U); g.wait_for_function('document.body.classList.contains("ready")'); g.wait_for_timeout(500)
    for i,x in enumerate(rest[3:]):
        d,q,v,t=(x.split(':')+[None,None])[:4]; g.evaluate("d=>document.getElementById(d).scrollIntoView({behavior:'instant'})",d); g.wait_for_timeout(120); v=int(v) if v and v.isdigit() else v
        g.evaluate("()=>{window.raf??=window.requestAnimationFrame;window.requestAnimationFrame=()=>0}"); g.wait_for_timeout(40); g.evaluate("([d,q,v,t])=>meshloopSim.at(d,q,v,t)",[d,float(q),v,float(t or 9)]); g.screenshot(path=f'{o}{i:02}.jpg',type='jpeg',quality=86)
    b.close()
