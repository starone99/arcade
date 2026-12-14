import {createMusic} from './music.js?v=1';
import {createGame,step,upgrade,levelCost,relics,takeRelic,commandDog,camera,W,H,trails,trailReward,keepers,huntQuota,chooseTrail,rankFor,roster,bossName,training,evolutions,road,traits,traitRank,relicEffect} from './engine.js?v=combatfeel1';
import {paint,artReady} from './art.js?v=combatfeel1';
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
let g=createGame(),title=true,paused=false,last=0,carry=0,screen='title',drag=null,audio;
const touchUI=matchMedia('(pointer:coarse)').matches;
$('hint').textContent=touchUI?'드래그 이동 · 탭 보내기':'WASD 이동 · 클릭 보내기 · Space 호출';
const keys=new Set();
const collectionKey='arcade.duo.relics.v1';
let collection=[];
try{
  const saved=JSON.parse(localStorage.getItem(collectionKey));
  if(Array.isArray(saved))collection=[...new Set(saved)].filter(i=>Number.isInteger(i)&&i>=0&&i<relics.length);
}catch{}
function remember(id){
  if(collection.includes(id))return;
  collection.push(id);
  try{localStorage.setItem(collectionKey,JSON.stringify(collection));}catch{}
}
const relicIcons=['ribbon','tennis','bell','claw','bottle','badge','shoe','clockwork','snack','whistle-long'];
const trainingIcons=[
  ['blade','swift','shield','wave','chain','storm','longblade','clockwork','thorns','hunt','frost'],
  ['crystal','cast','pulse','wave','chain','storm','mirror','clockwork','thorns','hunt','frost'],
  ['friend0','friend1','friend2','wave','chain','storm','leash','clockwork','thorns','hunt','frost']
];
function choiceIcon(element,name){
  if(name.startsWith('friend') || name==='play'){element.dataset.symbol=name;return;}
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg'),use=document.createElementNS(ns,'use');
  svg.setAttribute('aria-hidden','true');svg.setAttribute('class','choiceIcon');
  use.setAttribute('href','media/choice-icons.svg?v=growthroad1#'+name);svg.append(use);element.prepend(svg);
}
const ascentKey='arcade.duo.ascent.v1';
let unlockedAscent=0;
try{unlockedAscent=Math.min(5,Math.max(0,parseInt(localStorage.getItem(ascentKey),10)||0));}catch{}
const roleKey='arcade.duo.roster.v1';
let unlockedRole=unlockedAscent>0?1:0;
try{unlockedRole=Math.max(unlockedRole,Math.min(2,parseInt(localStorage.getItem(roleKey),10)||0));}catch{}
function roleMenu(selected){
  const menu=document.createElement('select');menu.setAttribute('aria-label','플레이 캐릭터');
  roster.slice(0,unlockedRole+1).forEach((name,i)=>menu.add(new Option(name,String(i))));
  menu.value=String(selected);return menu;
}
const practiceKey='arcade.duo.retrieverPractice.v1';
let losses=0;
try{losses=Math.max(0,Math.min(5,parseInt(localStorage.getItem(practiceKey),10)||0));}catch{}
const openingRole=roleMenu(0);

const stampKey='arcade.duo.stamps.v1';
function readStamps(){
  try{return Math.max(0,parseInt(localStorage.getItem(stampKey),10)||0);}catch{return 0;}
}
let stamps=readStamps(),credited=0;
function album(){
  const rank=rankFor(stamps),next=[3,8,16][rank];
  return '산책 수첩 · '+(next?stamps+'/'+next+' 도장':'완성 ★')+(next?' · 다음 '+relics[7+rank][0]:'');
}
const traitKey='arcade.duo.trait.v1';
let equipped=-1;
try{const saved=Number(localStorage.getItem(traitKey)??-1);if(traitRank(stamps,saved))equipped=saved;}catch{}
// Separate counters let two open games credit kills without overwriting each other.
const killPrefix='arcade.duo.kills.v1.';
const ledgerKey=killPrefix+(globalThis.crypto?.randomUUID?.()??Date.now().toString(36)+Math.random().toString(36).slice(2));
const roadKey='arcade.duo.road.v1';
let pageKills=0,creditedKills=0,bought=0;
function roadState(){
  let total=pageKills;
  try{
    for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i);
      if(key?.startsWith(killPrefix) && key!==ledgerKey)total+=Math.max(0,parseInt(localStorage.getItem(key),10)||0);
    }
    bought=Math.max(bought,Math.min(road.length,parseInt(localStorage.getItem(roadKey),10)||0));
  }catch{}
  const spent=road.slice(0,bought).reduce((sum,step)=>sum+step.cost,0);
  return {total,balance:Math.max(0,total-spent),level:bought};
}
function renderRoad(){
  const {total,balance,level}=roadState();
  $('road').hidden=total<road[0].cost && !level;
  $('balance').textContent='사용 가능 '+balance+'처치';
  $('steps').replaceChildren(...road.map((step,i)=>{
    const li=document.createElement('li');
    li.textContent=(i<level?'✓ ':'')+step.name+' · '+step.effect;
    li.className=i<level?'owned':i===level?'next':'later';return li;
  }));
  const buy=$('buy'),next=road[level];
  buy.hidden=!next;
  if(next){
    buy.textContent=next.cost+'처치로 강화';buy.setAttribute('aria-label',next.name+' · '+buy.textContent);buy.disabled=balance<next.cost;
    buy.onclick=()=>{
      const current=roadState();
      if(current.level===level && current.balance>=next.cost){
        bought=level+1;try{localStorage.setItem(roadKey,String(bought));}catch{}
      }
      renderRoad();
    };
  }
}
const resetKey='arcade.duo.reset.v1';
function resetSave(){
  if(!window.confirm('이 브라우저의 캐릭터 해금, 기념품, 도장, 처치 수와 강화를 모두 지우고 처음부터 시작할까?'))return;
  try{
    const progressKeys=[collectionKey,ascentKey,roleKey,practiceKey,stampKey,traitKey,roadKey];
    for(const key of Object.keys(localStorage)){
      if(progressKeys.includes(key)||key.startsWith(killPrefix))localStorage.removeItem(key);
    }
    localStorage.setItem(resetKey,ledgerKey);
  }catch{
    window.alert('저장소에 접근할 수 없어. 브라우저의 사이트 데이터 설정을 확인해 줘.');return;
  }
  location.reload();
}
function manageSave(){
  $('saveManager').querySelector('details').open=false;
  $('saveManager').showModal();
}
$('manageSave').onclick=manageSave;
$('resetSave').onclick=resetSave;
window.addEventListener('storage',e=>{if(e.key===resetKey)location.reload();});
function canPrepare(){
  return unlockedRole>0 || collection.length>0 || traitRank(stamps,0)>0 || roadState().total>=road[0].cost;
}
function showBook(role,kit){
  const setup=$('loadout');setup.replaceChildren();
  if(unlockedRole)setup.append(role);
  if(collection.length)setup.append(kit);
  const picker=$('trait');
  $('traitGroup').hidden=!traitRank(stamps,0);
  picker.replaceChildren(new Option('장착 안 함','-1'));
  traits.forEach((trait,id)=>{
    const rank=traitRank(stamps,id);if(!rank)return;
    picker.add(new Option(trait.name+' Lv.'+rank+' · '+trait.effect(rank),String(id)));
  });
  picker.value=String(equipped);
  picker.onchange=()=>{equipped=Number(picker.value);try{localStorage.setItem(traitKey,String(equipped));}catch{}};
  $('bookProgress').hidden=!collection.length;
  $('bookProgress').textContent=album()+' · 발견 '+collection.length+'/'+relics.length;
  function listRelics(){
    $('entries').replaceChildren(...collection.map(i=>{
      const entry=document.createElement('li');
      entry.textContent=relics[i][0]+' · '+relicEffect(Number(role.value),i);
      choiceIcon(entry,relicIcons[i]);return entry;
    }));
  }
  role.onchange=listRelics;listRelics();renderRoad();
  $('book').showModal();$('book').querySelector('h2').focus({preventScroll:true});$('book').scrollTop=0;
}
$('album').textContent='산책 준비';
function starterMenu(){
  const select=document.createElement('select');
  select.setAttribute('aria-label','시작 기념품');
  select.add(new Option('빈손으로 출발',''));
  for(const id of collection) select.add(new Option(relics[id][0],String(id)));
  return select;
}
const openingKit=starterMenu();
$('album').hidden=!canPrepare();
$('album').onclick=()=>showBook(openingRole,openingKit);
let music, musicOn=true, background=false;
try{musicOn=localStorage.getItem('arcade.duo.music')!=='off';}catch{}
function musicScene(){
  if(!musicOn || title || paused || background || document.hidden || g.phase==='lost')return '';
  return g.phase==='ending'?'ending':g.phase==='boss'?'boss':'walk';
}
function thump(volume,pitch=95,type='sine'){
  if(!audio)return;
  const osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
  osc.type=type;osc.frequency.setValueAtTime(pitch,now);osc.frequency.exponentialRampToValueAtTime(34,now+.14);
  gain.gain.setValueAtTime(volume,now);gain.gain.exponentialRampToValueAtTime(.001,now+.16);
  osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(now+.17);
}
function clearInput(){keys.clear();drag=null;$('stick').hidden=true;}
function start(kit=openingKit,role=openingRole){
  g=createGame(Math.random,'normal',0,stamps,Math.min(unlockedRole,Number(role.value)),unlockedRole===0?losses:null,equipped,roadState().level);creditedKills=0;credited=0;if(kit.value && collection.includes(Number(kit.value)))g.relics.push(Number(kit.value));
  const action=g.role===2?'보내기·회수':['돌진','파동'][g.role];
  $('hint').textContent=(touchUI?'드래그 이동 · 자동 공격 · 탭 ':'방향키/WASD 이동 · 자동 공격 · Space ')+action;
  title=false;paused=false;background=false;carry=0;clearInput();
  try{audio??=new AudioContext();music??=createMusic(audio);audio.resume().catch(()=>{});}catch{}
  sync();
}
function sync(){
  music?.(musicScene());
  const state=title?'title':paused?'pause':g.phase==='ending'&&g.ending>=4.9?'reveal':g.phase;
  $('pause').hidden=title||!['intro','wave','boss'].includes(g.phase);
  const dog=g.dog;
  const cooldown=g.role===2?dog.cool:g.role===1?g.blast:g.dash;
  $('dash').disabled=paused||!['wave','boss'].includes(g.phase)||cooldown>0||(g.role===2&&dog.state==='back');
  $('dash').textContent=cooldown>0?'준비 '+cooldown.toFixed(1)+'초':g.role===0?'칼 돌진':g.role===1?'별빛 파동':dog.state==='back'?'귀환':dog.state==='follow'?'보내기':'부르기';
  $('dash').dataset.symbol=g.role===0?'item5':g.role===1?'item1':dog.state==='follow'?'ball':'whistle';
  if(g.kills>creditedKills){
    pageKills+=g.kills-creditedKills;creditedKills=g.kills;
    try{localStorage.setItem(ledgerKey,String(pageKills));}catch{}
  }
  const earned=g.seals+(g.phase==='ending'?2:0);
  if(earned>credited){
    if(g.phase==='ending' && g.role+1>unlockedRole && g.role<2){
      unlockedRole=g.role+1;g.newRole=unlockedRole;
      try{localStorage.setItem(roleKey,String(unlockedRole));}catch{}
    }
    stamps=Math.max(stamps,readStamps())+earned-credited;credited=earned;
    try{localStorage.setItem(stampKey,String(stamps));}catch{}
  }
  $('mission').hidden=title||g.phase==='intro';
  $('objective').textContent=g.seals===3?'최종 보스 · '+bossName(g):g.keeper?keepers[g.trail]+' 격파':trails[g.trail].name+' · 먼지 '+Math.min(g.hunt,huntQuota(g))+'/'+huntQuota(g);
  $('seals').textContent='발도장 '+g.seals+'/3';
  const t=Math.floor(g.time);
  $('hud').hidden=title;
  $('timer').textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
  $('life').textContent=(g.hp<=3?'! ':'')+g.hp;
  $('life').classList.toggle('critical',g.hp<=3);$('level').textContent='Lv.'+g.level;
  $('meters').hidden=title;$('health').value=g.hp;$('xp').max=levelCost(g.level);$('xp').value=g.xp;
  if(state===screen)return;
  screen=state;clearInput();const panel=$('panel');
  panel.className='panel';panel.hidden=!['choice','treasure','fork','lost','pause','reveal'].includes(state);
  if(panel.hidden)return;
  panel.replaceChildren();const h=document.createElement('h2'),p=document.createElement('p'),buttons=document.createElement('div');
  buttons.id='choices';panel.append(h,p,buttons);
  function button(label,action,symbol){const b=document.createElement('button');b.textContent=label;b.onclick=action;if(symbol!==undefined)choiceIcon(b,symbol);buttons.append(b);}
  if(state==='choice'){
    h.textContent=['전사 수련','마법 수련','친구 선택'][g.role];
    g.hand.forEach(i=>{
      const [name,detail]=training[g.role][i];
      const rank=g.skills[i];
      button(name+' · '+(rank?'Lv.'+(rank+1):evolutions[i]?'진화':'신규')+' · '+detail,()=>{upgrade(g,i);sync();},
        trainingIcons[g.role][i]);
    });
    for(const [id,needs] of Object.entries(evolutions)){
      const missing=needs.filter(key=>!g.skills[key]);
      if(missing.length===1 && g.hand.includes(missing[0])){
        p.textContent=training[g.role][missing[0]][0]+' 습득 시 '+training[g.role][id][0]+' 개방';break;
      }
    }
  }
  if(state==='fork'){
    h.textContent='다음 산책길';p.textContent='발도장 '+g.seals+'/3';
    trails.forEach((trail,i)=>button(trail.name+' · '+trailReward(g,i)+' · '+trail.hazard,()=>{chooseTrail(g,i);sync();},['meadow','wind','stars'][i]));
  }
  if(state==='treasure'){
    h.textContent='기념품 선택';
    p.textContent='발견한 기념품은 다음 판에 선택 가능';
    for(const id of g.offers)button(relics[id][0]+' · '+relicEffect(g.role,id),()=>{takeRelic(g,id);remember(id);sync();},relicIcons[id]);
  }
  if(state==='pause'){p.textContent=g.relics.map(i=>relics[i][0]).join(' · ');h.textContent='잠시 쉬는 중';button('계속하기',()=>{paused=false;sync();},'play');
    const toggle=document.createElement('button');
    function label(){toggle.textContent='♫ 배경음악 '+(musicOn?'켜짐':'꺼짐');toggle.setAttribute('aria-pressed',String(musicOn));}
    toggle.onclick=()=>{musicOn=!musicOn;try{localStorage.setItem('arcade.duo.music',musicOn?'on':'off');}catch{}label();};
    label();buttons.append(toggle);button('기록 관리',manageSave);
  }
  if(state==='lost' && unlockedRole===0 && !g.lossCounted){
    g.lossCounted=true;losses=Math.min(5,losses+1);
    try{localStorage.setItem(practiceKey,String(losses));}catch{}
  }
  if(state==='lost'){h.textContent='다시 한 번, 멍!';p.textContent=g.kills+'마리 처치 · 아슬아슬 회피 '+g.perfect+'회';if(unlockedRole===0)p.append(document.createElement('br'),'연습 도장 '+losses+'/5 · 다음 도전에 적용');}
  if(state==='reveal'){
    panel.style.background='linear-gradient(transparent 45%,#102526ee)';panel.classList.add('ending');panel.style.color='white';panel.style.paddingBottom='3%';
    h.textContent=g.role===1?'리트리버　“다음엔 같이 놀자!”':'오구　“나 이제 일어나도 돼?”';
    p.textContent=g.role===1?'몰티즈　“응, 이번엔 한 팀이야.”':'몰티즈　“잠깐. 리트리버도 보스 하고 싶대.”';
    if(g.newRole)p.append(document.createElement('br'),roster[g.newRole]+' 해금');

  }else panel.removeAttribute('style');
  if(state==='lost'||state==='reveal'){
    const kit=starterMenu();
    const role=roleMenu(state==='reveal'?Math.min(2,g.role+1):g.role);
    if(canPrepare())button('산책 준비',()=>showBook(role,kit));
    else button('기록 관리',manageSave);
    button(state==='lost'?'다시 도전':'다시 놀기',()=>start(kit,role),'play');
  }
  buttons.firstChild?.focus({preventScroll:true});
}
const startButton=$('start');
startButton.onclick=()=>start();
artReady.then(()=>{startButton.disabled=false;}).catch(()=>{
  startButton.textContent='그림 다시 불러오기';
  startButton.disabled=false;
  startButton.onclick=()=>location.reload();
});
$('pause').onclick=()=>{paused=!paused;sync();};
$('dash').onpointerdown=e=>{e.preventDefault();if(!paused)commandDog(g);};
$('dash').onclick=e=>{if(e.detail===0&&!paused)commandDog(g);};
window.addEventListener('keydown',e=>{
  if(title)return;
  if($('saveManager').open)return;
  if(e.code==='Escape' && ['intro','wave','boss'].includes(g.phase)){if(!e.repeat)$('pause').click();return;}
  if(paused||!['wave','boss'].includes(g.phase))return;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
  keys.add(e.code);
  if((e.code==='Space'||(g.role===0 && e.code==='ShiftLeft' && !e.target.closest?.('button,select,a')))&&!e.repeat)commandDog(g);
});
window.addEventListener('keyup',e=>keys.delete(e.code));
for(const surface of [canvas,$('pad')]){
  surface.onpointerdown=e=>{
    if(drag || paused || !['wave','boss'].includes(g.phase))return;
    surface.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};
    const stick=$('stick');stick.hidden=false;stick.style.left=e.clientX+'px';stick.style.top=e.clientY+'px';
    stick.style.setProperty('--dx','0px');stick.style.setProperty('--dy','0px');
  };
  surface.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    drag.dx=e.clientX-drag.x;drag.dy=e.clientY-drag.y;
    const scale=Math.max(1,Math.hypot(drag.dx,drag.dy)/13);
    $('stick').style.setProperty('--dx',drag.dx/scale+'px');$('stick').style.setProperty('--dy',drag.dy/scale+'px');
  };
  surface.onlostpointercapture=e=>{if(drag?.id===e.pointerId){drag=null;$('stick').hidden=true;}};
}
const taps=new Map();
function fieldCommand(e){
  const rect=canvas.getBoundingClientRect(),view=camera(g);
  commandDog(g,{x:view.x+(e.clientX-rect.left)*canvas.width/rect.width/view.scale,
                y:view.y+(e.clientY-rect.top)*canvas.height/rect.height/view.scale});
}
canvas.addEventListener('pointerdown',e=>{
  if(paused)return;
  if(drag && drag.id!==e.pointerId){fieldCommand(e);return;}
  taps.set(e.pointerId,{x:e.clientX,y:e.clientY});
});
canvas.addEventListener('pointercancel',e=>taps.delete(e.pointerId));
canvas.addEventListener('pointerup',e=>{
  const start=taps.get(e.pointerId);taps.delete(e.pointerId);
  if(start&&!paused&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<=7)fieldCommand(e);
});
function suspend(){background=true;music?.('');clearInput();if(!title&&['intro','wave','boss'].includes(g.phase)){paused=true;sync();}}
window.addEventListener('focus',()=>{background=false;});
window.addEventListener('blur',suspend);document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();});
function frame(now){
  const elapsed=last?Math.min(.1,(now-last)/1000):0;last=now;
  if(!title&&!paused && now>=(g.hitPauseUntil||0)){
    carry+=elapsed;
    while(carry>=1/60){
      const x=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
      const y=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
      const perfect=g.perfect,rescued=g.rescued,impact=g.impactAt;
      const touch=drag&&Math.hypot(drag.dx,drag.dy)>5, before=g.ending;
      step(g,1/60,{x:touch?drag.dx:x,y:touch?drag.dy:y});carry-=1/60;
      if(g.rescued!==rescued)thump(.12,250);
      else if(g.perfect!==perfect)thump(.095,420);
      else if(g.impactAt!==impact && g.time-(g.lastImpactSound??-1)>.14){
        const heavy=g.heavyAt===g.time;
        thump(heavy?.115:.075,g.role===1?370:185,heavy?'triangle':'sine');
        if(heavy && g.time-(g.lastAccent??-1)>.30 && ['wave','boss'].includes(g.phase)){
          g.lastAccent=g.time;g.hitPauseUntil=now+40;carry=0;
        }
        g.lastImpactSound=g.time;
      }
      if([3.3,3.9].some(t=>before<t&&g.ending>=t))thump(.13);
    }
  }
  if(!title){
    const mobile=matchMedia('(max-width:600px), (max-height:500px) and (orientation:landscape)').matches;
    const flexible=mobile && !['intro','ending','reveal'].includes(g.phase);
    const w=flexible?canvas.clientWidth:W,h=flexible?canvas.clientHeight:H;
    if(w && h){
      g.viewWidth=w;g.viewHeight=h;
      if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
      paint(ctx,g);
    }
  }
  sync();requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
