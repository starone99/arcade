from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME_PATH'))
 for w,h in [(320,568),(390,844),(568,320),(844,390),(768,1024),(1280,720),(1440,900)]:
  page=b.new_page(viewport={'width':w,'height':h},has_touch=w<1000,is_mobile=w<1000)
  page.add_init_script("""let seed=31;Math.random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);window.requestAnimationFrame=cb=>{window.tick=cb;return 1};localStorage.setItem('arcade.duo.roster.v1','2');localStorage.setItem('arcade.duo.relics.v1','[0,1,2,3,4,5]')""")
  page.goto(os.environ.get('DUO_URL','http://127.0.0.1:8741/duo/'));page.wait_for_function("!document.querySelector('#start').disabled",polling=50)
  page.evaluate("""()=>{window.checked=new Set();window.auditLayout=()=>{
   const panel=document.querySelector('#panel'),active=!panel.hidden,state=active?(panel.querySelector('h2,h1')?.textContent||'title'):'battle';
   if(!active&&document.querySelector('#pause').hidden)return;
   if(checked.has(state))return;checked.add(state);
   const canvas=document.querySelector('canvas').getBoundingClientRect();
   if(document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight+1)throw Error(state+' viewport overflow '+JSON.stringify([innerWidth,innerHeight,document.documentElement.scrollWidth,document.documentElement.scrollHeight,canvas.width,canvas.height]));
   if(state==='battle' && (innerWidth<=600||innerHeight<=500) && canvas.width*canvas.height<innerWidth*innerHeight*.62)throw Error('arena too small');
   if(panel.classList.contains('title') && (innerWidth<=600 || innerHeight<=500)){
     const art=getComputedStyle(panel,'::before'),box=panel.getBoundingClientRect();
     if(art.backgroundSize!=='contain'||parseFloat(art.height)<60||panel.scrollHeight>panel.clientHeight+1||box.bottom>innerHeight+1)throw Error('opening artwork or menu cropped');
   }
   const buttons=active?[...panel.querySelectorAll('button,select')]:['#pause','#pad','#dash'].map(x=>document.querySelector(x));
   for(const btn of buttons){
     if(!btn.getClientRects().length)continue;
     const r=btn.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
     if(r.top<0||r.bottom>innerHeight+1||r.left<0||r.right>innerWidth+1||!btn.contains(hit))throw Error(state+' hidden '+btn.textContent);
     if(!active && innerHeight>500 && btn.closest('footer') && r.left<canvas.right && r.right>canvas.left && r.top<canvas.bottom && r.bottom>canvas.top)throw Error('control covers arena');
   }
  };auditLayout()}""")
  page.locator('#start').click()
  script=Path(__file__).with_name('run.js').read_text()
  page.evaluate(script)
  print('PASS', w, h, page.evaluate('Array.from(checked)'))
  page.close()
