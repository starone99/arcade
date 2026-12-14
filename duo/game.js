import {createGame,step,upgrade,skills} from './engine.js';
import {paint} from './art.js';
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
let g=createGame(),title=true,paused=false,last=0,carry=0,screen='title',drag=null,dash=false,audio;
const keys=new Set(), descriptions=['주위를 맴돌며 근접 피해','일직선으로 뛰어들어 관통','8초마다 체력 회복'];
function thump(volume){
  if(!audio)return;
  const osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
  osc.frequency.setValueAtTime(95,now);osc.frequency.exponentialRampToValueAtTime(34,now+.14);
  gain.gain.setValueAtTime(volume,now);gain.gain.exponentialRampToValueAtTime(.001,now+.16);
  osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(now+.17);
}
function clearInput(){keys.clear();drag=null;dash=false;}
function start(){
  g=createGame();title=false;paused=false;carry=0;clearInput();
  try{audio??=new AudioContext();audio.resume().catch(()=>{});}catch{}
  sync();
}
function sync(){
  const state=title?'title':paused?'pause':g.phase==='ending'&&g.ending>=3?'reveal':g.phase;
  $('pause').hidden=title||!['intro','wave','boss'].includes(g.phase);
  $('dash').disabled=paused||!['wave','boss'].includes(g.phase)||g.dash>0;
  $('dash').textContent=g.dash>0?'돌진 · '+g.dash.toFixed(1)+'초':'합동 돌진 · Space';
  const t=Math.min(600,Math.floor(g.time));
  $('hud').textContent=title?'멍멍 생존단':Math.floor(t/60)+':'+String(t%60).padStart(2,'0')+'　♥ '+g.hp+'　Lv.'+g.level;
  if(state===screen)return;
  screen=state;clearInput();const panel=$('panel');
  panel.className='panel';panel.hidden=!['choice','lost','pause','reveal'].includes(state);
  if(panel.hidden)return;
  panel.replaceChildren();const h=document.createElement('h2'),p=document.createElement('p'),buttons=document.createElement('div');
  buttons.id='choices';panel.append(h,p,buttons);
  function button(label,action){const b=document.createElement('button');b.textContent=label;b.onclick=action;buttons.append(b);}
  if(state==='choice'){h.textContent='함께할 친구를 골라줘';skills.forEach((s,i)=>button(s+' +1 · '+descriptions[i],()=>{upgrade(g,i);sync();}));}
  if(state==='pause'){h.textContent='잠시 쉬는 중';button('계속하기',()=>{paused=false;sync();});}
  if(state==='lost'){h.textContent='다시 한 번, 멍!';p.textContent=g.kills+'마리 처치';button('다시 도전',start);}
  if(state==='reveal'){
    panel.style.background='linear-gradient(transparent 45%,#102526ee)';panel.style.justifyContent='flex-end';panel.style.paddingBottom='3%';
    h.textContent='“나 이제 일어나도 돼?”';p.textContent='“잠깐. 리트리버도 보스 하고 싶대.”';button('다시 놀기',start);
  }else panel.removeAttribute('style');
  buttons.firstChild?.focus({preventScroll:true});
}
$('start').onclick=start;
$('pause').onclick=()=>{paused=!paused;sync();};
$('dash').onpointerdown=e=>{e.preventDefault();dash=true;};
$('dash').onclick=()=>{dash=true;};
window.addEventListener('keydown',e=>{
  if(title)return;
  if(e.code==='Escape' && ['intro','wave','boss'].includes(g.phase)){if(!e.repeat)$('pause').click();return;}
  if(paused||!['wave','boss'].includes(g.phase))return;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
  keys.add(e.code);if(e.code==='Space'&&!e.repeat)dash=true;
});
window.addEventListener('keyup',e=>keys.delete(e.code));
canvas.onpointerdown=e=>{if(drag)return;canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};};
canvas.onpointermove=e=>{if(drag?.id===e.pointerId){drag.dx=e.clientX-drag.x;drag.dy=e.clientY-drag.y;}};
canvas.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null;};
function suspend(){clearInput();if(!title&&['intro','wave','boss'].includes(g.phase)){paused=true;sync();}}
window.addEventListener('blur',suspend);document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();});
function frame(now){
  const elapsed=last?Math.min(.1,(now-last)/1000):0;last=now;
  if(!title&&!paused){
    carry+=elapsed;
    while(carry>=1/60){
      const x=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
      const y=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
      const touch=drag&&Math.hypot(drag.dx,drag.dy)>5, before=g.ending;
      step(g,1/60,{x:touch?drag.dx:x,y:touch?drag.dy:y,dash});dash=false;carry-=1/60;
      if([3.3,3.9].some(t=>before<t&&g.ending>=t))thump(.13);
    }
  }
  paint(ctx,g,title);sync();requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
