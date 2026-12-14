// Coordinates use a fixed arena so touch and keyboard share the same rules.
export const W = 720, H = 500;
export const arena={left:-920,right:1640,top:-650,bottom:1150};
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
export function camera(g){
  const width=g.viewWidth||W,height=g.viewHeight||H;
  const scale=Math.max(.84,width/(arena.right-arena.left),height/(arena.bottom-arena.top)),w=width/scale,h=height/scale;
  return {scale,x:clamp(g.x-w/2,arena.left,arena.right-w),y:clamp(g.y-h/2,arena.top,arena.bottom-h)};
}
export const walls = [{x:-140,y:85,w:105,h:24},{x:840,y:480,w:105,h:24}];
export const skills = ['먼지씨 궤도', '치즈냥 돌격', '푸들이의 응원'];
export const training=[
  [['묵직한 검날','검격 피해 +1'],['쾌속 검술','검격 간격 단축'],['방패 자세','피격 후 보호 연장']],
  [['별빛 결정','마탄 피해 +1'],['속성 주문','시전 간격 단축'],['파동 증폭','파동 범위·피해 증가']],
  skills.map((name,i)=>[name,['궤도 피해','직선 관통','체력 회복'][i]])
];
const advancedTraining=[
  ['대지 가르기','벼락 검술','폭풍 검진'],
  ['달빛 파문','연쇄 번개','별자리 폭풍'],
  ['발바닥 파문','찌릿한 목줄','쌍둥이 폭풍']
];
for(const [role,names] of advancedTraining.entries()){
  training[role].push([names[0],'주변에 충격파'],[names[1],'두 적을 잇는 번개'],[names[2],'충격파에 번개 추가']);
}
const specialties=[
  ['긴 칼날','검격 범위 +14'],['거울 수정','마탄 반사 +1'],['넓은 목줄','귀환 타격 폭 +12']
];
for(const [role,cards] of training.entries()){
  cards.push(specialties[role],['숨 고르기','처치마다 기술 대기 감소'],['가시 방패','피격 시 주변에 반격'],
    ['대장 사냥','대장·보스 타격 시 추가 피해'],['서리 가시','반격한 일반 적을 둔화']);
}
export const road=[
  {cost:20,name:'가벼운 발걸음',effect:'이동 속도 +5%'},
  {cost:45,name:'고른 호흡',effect:'기술 대기 −0.2초'},
  {cost:75,name:'든든한 간식',effect:'레벨업 회복 +1'},
  {cost:110,name:'침착한 회피',effect:'피격 후 보호 +0.2초'},
  {cost:150,name:'단단한 앞발',effect:'기본 공격 피해 +1'}
];
export const traits=[
  {name:'발놀림',cost:2,effect:rank=>'이동 +'+5*rank+'%'},
  {name:'응급 처치',cost:4,effect:rank=>'대장 격파 시 체력 +'+rank},
  {name:'집중력',cost:6,effect:rank=>'기술 대기 −'+(rank*.2).toFixed(1)+'초'}
];
export function traitRank(stamps,id){
  const trait=traits[id];
  return trait?Math.min(3,Math.floor(Math.max(0,stamps)/trait.cost)):0;
}
export const evolutions={5:[3,4],9:[6,7],10:[7,8]};
function draftTraining(g){
  const fresh=[],repeat=[];
  for(let i=0;i<training[g.role].length;i++){
    if(evolutions[i]?.some(id=>!g.skills[id]))continue;
    (g.hand.includes(i)?repeat:fresh).push(i);
  }
  const draw=pool=>pool.splice(Math.floor(g.random()*pool.length),1)[0];
  g.hand=Array.from({length:3},()=>draw(fresh.length?fresh:repeat));
  const newlyOpen=Object.keys(evolutions).map(Number).find(id=>
    !g.previewed.includes(id) && evolutions[id].every(key=>g.skills[key]));
  if(newlyOpen!==undefined){
    if(!g.hand.includes(newlyOpen))g.hand[2]=newlyOpen;
    g.previewed.push(newlyOpen);
  }
}
export const relicEffect=(role,id)=>[
  ['기술 대기 −1초','검격 피해 +1','검격 가속','검격 범위 +20','회복 +1','돌진 피해 +3','이동 +15%','검격 가속','대장 회복','돌진 폭 증가'],
  ['기술 대기 −1초','마탄 반사 +1','시전 가속','파동 범위 +20','회복 +1','파동 피해 +4','이동 +15%','시전 가속','대장 회복','파동 범위 증가'],
  ['대기 −1초','반사 +1','지원 가속','범위 +20','회복 +1','귀환 피해 +4','이동 +15%','공 발사 가속','대장 회복','귀환 폭 +50%']
][role][id];
export const roster=['리트리버 · 전사','몰티즈 · 마법사','몰티즈 & 리트리버'];
export const bossName=g=>g.role===1?'리트리버':'오구';
export const trails=[
  {name:'꽃밭',hazard:'적 증원',tint:'#ffe5a5'},
  {name:'돌개길',hazard:'빠른 적',tint:'#b4e9ec'},
  {name:'별무리',hazard:'낙하별',tint:'#d5c2ff'}
];
export const keepers=['꽃가루 대장','돌개 대장','별먼지 대장'];
export const huntQuota=g=>[15,22,30][Math.min(g.seals,2)];
export const rankFor=stamps=>[3,8,16].filter(n=>stamps>=n).length;
export function chooseTrail(g,id){
  if(g.phase!=='fork'||!Number.isInteger(id)||!trails[id])return;
  g.trail=id;g.hunt=0;g.keeper=null;g.phase='wave';
  if(id===0)g.hp=Math.min(10,g.hp+3);
  if(id===1)g.recallBonus+=2;
  if(id===2)dropRelic(g,g.x+g.dx*54,g.y+g.dy*54);
}
export const relics=[
  ['매듭 리본','다시 공을 던질 때까지 1초 덜 기다린다.'],
  ['별 테니스공','공이 한 번 더 튕긴다.'],
  ['고양이 방울','지원 공격의 발동 간격이 짧아진다.'],
  ['달빛 발톱','근접 공격 범위가 20 늘어난다.'],
  ['보온 물병','레벨업할 때 체력을 1 더 회복한다.'],
  ['용기의 배지','리트리버의 귀환 피해가 6에서 10으로 오른다.'],
  ['산책 운동화','이동 속도 +15%'],['태엽 공','공 발사 간격 −25%'],
  ['달빛 간식','대장 격파 시 체력 +3'],['긴 호루라기','귀환 공격 폭 +50%']
];
function availableRelics(g){
  return relics.map((_,i)=>i).filter(i=>!g.relics.includes(i) && !g.drops.some(drop=>drop.id===i) && i<7+g.rank);
}
export function trailReward(g,id){
  if(id===0)return g.hp>=10?'체력 가득':'체력 +'+Math.min(3,10-g.hp);
  if(id===1)return ['돌진','파동','귀환'][g.role]+' 피해 +2';
  return availableRelics(g).length?'기념품 드롭':g.drops.length?'남은 기념품은 전장에':'기념품 모두 보유';
}
function dropRelic(g,x,y){
  const pool=availableRelics(g);
  if(!pool.length)return;
  const id=pool[Math.floor(g.random()*pool.length)];
  g.drops.push({id,...spawnPosition(x,y,14),at:g.time});
}
function pickupRelics(g){
  for(let i=g.drops.length-1;i>=0;i--){
    const drop=g.drops[i];
    if(g.time-drop.at<.35 || distance(g,drop)>28)continue;
    g.drops.splice(i,1);g.relics.push(drop.id);
    notice(g,relics[drop.id][0]+' · '+relicEffect(g.role,drop.id));
  }
}
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const modes={gentle:.60,normal:1.03,hard:1.22};
export const levelCost=level=>7+2*(level-1);
export function pacing(g){
  const progress=g.seals/2;
  const cycle=g.time%55;
  const rest=g.time<14 || cycle>43 || g.relief>0;
  const density=(rest?.62:cycle>29?1.55:1)*(modes[g.mode]||1)*(1+.08*g.ascent);
  return {interval:1/((1.65+1.5*progress)*density), cap:Math.ceil((12+36*progress)*density)};
}
export function createGame(random = Math.random,mode='normal',ascent=0,stamps=0,role=0,firstRunLosses=null,traitId=-1,roadLevel=0) {
  const practicePressure=[.96,.875,.79,.705,.34,0];
  const pressure=role===0 ? practicePressure[firstRunLosses]||0 : 0;
  return {role,roadLevel,pressure,traitId,traitRank:traitRank(stamps,traitId),nextSpecial:9,specialCount:0,blast:0,pulse:false,seals:0,hunt:0,trail:0,keeper:null,recallBonus:0,rank:rankFor(stamps),random,mode,ascent,starHits:0,relief:0,moving:false,phase:'intro',intro:0,time:0,x:360,y:260,dx:1,dy:0,hp:10,
    dog:{x:336,y:252,state:'follow',cool:0,dir:1,hits:new Set()},relics:[],drops:[],nextDrop:8,level:1,xp:0,kills:0,hand:[],previewed:[],skills:Array(training[role].length).fill(0),enemies:[],shots:[],fx:[],rings:[],
    rescued:false,perfect:0,dashBuffer:0,noticeUntil:0,nextStar:12,star:null,impactAt:-1,spawn:0,claw:0,ball:0,dash:0,rush:0,immune:0,support:0,boss:null,ending:0};
}
function clearOfWalls(x,y,r){
  return !walls.some(w=>x+r>w.x && x-r<w.x+w.w && y+r>w.y && y-r<w.y+w.h);
}
function spawnPosition(x,y,r){
  x=clamp(x,arena.left+r,arena.right-r);y=clamp(y,arena.top+r,arena.bottom-r);
  if(clearOfWalls(x,y,r))return {x,y};
  const candidates=walls.flatMap(w=>[
    {x:w.x-r,y},{x:w.x+w.w+r,y},{x,y:w.y-r},{x,y:w.y+w.h+r}
  ]);
  return candidates.filter(p=>clearOfWalls(p.x,p.y,r)&&p.x>=arena.left+r&&p.x<=arena.right-r&&p.y>=arena.top+r&&p.y<=arena.bottom-r)
    .sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];
}
function bossEntrance(player){
  // Keep the first approach clear across the full collision radius.
  for(let i=0;i<8;i++){
    const angle=-Math.PI/2+i*Math.PI/4,dx=Math.cos(angle)*180,dy=Math.sin(angle)*180;
    const x=player.x+dx,y=player.y+dy;
    if(x<arena.left+10||x>arena.right-10||y<arena.top+10||y>arena.bottom-10)continue;
    let open=true;
    for(let n=1;n<=24&&open;n++)open=clearOfWalls(player.x+dx*n/24,player.y+dy*n/24,10);
    if(open)return {x,y};
  }
  return spawnPosition(player.x,player.y-180,10);
}
function move(p,dx,dy,r) {
  const x = clamp(p.x+dx,arena.left+r,arena.right-r), y = clamp(p.y+dy,arena.top+r,arena.bottom-r);
  if(clearOfWalls(x,p.y,r)) p.x=x;
  if(clearOfWalls(p.x,y,r)) p.y=y;
}
function skillCooldown(g){
  return (g.relics.includes(0)?2:3)-(g.traitId===2?.2*g.traitRank:0)-(g.roadLevel>=2?.2:0);
}
export function commandDog(g,point){
  if(!['wave','boss'].includes(g.phase))return;
  if(g.role!==2){
    if(g.role===0 && g.dash<=0){
      g.aimedRush=point?Math.atan2(point.y-g.y,point.x-g.x):null;
      g.dashBuffer=.14;
    }
    if(g.role===1 && g.blast<=0){g.pulse=true;g.blast=skillCooldown(g);}
    return;
  }
  const d=g.dog;
  if(d.state==='out'||d.state==='wait'){
    d.state='back';d.hits.clear();return;
  }
  if(d.state!=='follow'||d.cool>0)return;
  const dest=point||{x:g.x+g.dx*230,y:g.y+g.dy*230};
  d.tx=clamp(dest.x,arena.left+14,arena.right-14);
  d.ty=clamp(dest.y,arena.top+14,arena.bottom-14);
  d.thrownAt=g.time;d.fromX=g.x;d.fromY=g.y;d.state='out';
}
function advanceDog(g,dt,targets){
  const d=g.dog;
  d.cool=Math.max(0,d.cool-dt);
  if(d.state==='wait')return;
  const back=d.state==='back',follow=d.state==='follow';
  const x=follow?g.x-26:back?g.x:d.tx,y=follow?g.y-7:back?g.y:d.ty;
  const dx=x-d.x,dy=y-d.y,len=Math.hypot(dx,dy),speed=back?560:follow?235:350;
  const fraction=len?Math.min(1,speed*dt/len):1;
  if(Math.abs(dx)>1)d.dir=Math.sign(dx);
  d.x+=dx*fraction;d.y+=dy*fraction;
  if(back){
    for(const e of targets)if(distance(e,d)<((g.relics.includes(9)?45:30)+12*g.skills[6]) && !d.hits.has(e)){
      e.hp-=(g.relics.includes(5)?10:6)+g.recallBonus;d.hits.add(e);impact(g,e);
    }
  }
  if(fraction===1&&!follow){
    d.state=back?'follow':'wait';
    if(back){d.cool=skillCooldown(g);d.hits.clear();}
  }
}
export function upgrade(g,i) {
  if(g.phase!=='choice' || !Number.isInteger(i) || i<0 || i>=g.skills.length || (g.hand.length && !g.hand.includes(i))) return;
  g.skills[i]++; g.level++; g.hp=Math.min(10,g.hp+(g.relics.includes(4)?2:1)+Number(g.roadLevel>=3)); g.phase='wave';
}
function spawn(g,keeper=false) {
  const side=Math.floor(g.random()*4), t=g.random(), tough=g.random()<.12+g.seals*.1;
  const e={x:side<2?side*(W-20)+10:t*W,y:side>=2?(side-2)*(H-20)+10:t*H,
    hp:(tough?6:2)+g.seals*(tough?3:1),speed:(tough?34:38+g.random()*18)*(1+.16*g.seals)*(g.trail===1?1.22:1),tough};
  const view=camera(g),width=(g.viewWidth||W)/view.scale,height=(g.viewHeight||H)/view.scale;
  e.x=clamp(view.x+(side<2?side*width:t*width),arena.left+10,arena.right-10);
  e.y=clamp(view.y+(side>=2?(side-2)*height:t*height),arena.top+10,arena.bottom-10);
  if(distance(e,g)<95){e.x=view.x+width/2;e.y=view.y+height/2;}
  if(!keeper && g.time>=g.nextSpecial){
    const active=new Set(g.enemies.map(other=>other.species).filter(Boolean));
    const stage=Math.min(g.seals,2);
    if(active.size<1+stage){
      const species=['ram','moth','shell'];
      const start=(g.specialCount+g.trail)%species.length;
      for(let offset=0;offset<species.length;offset++){
        const candidate=species[(start+offset)%species.length];
        if(active.has(candidate))continue;
        e.species=candidate;g.specialCount+=offset+1;break;
      }
      g.nextSpecial=g.time+5-stage;
      if(e.species==='shell'){e.hp*=2;e.speed*=.6;}
    }
  }
  if(keeper){
    e.kind=g.trail;e.elite=true;e.hp=24+12*g.seals+4*g.ascent;
    e.maxHp=e.hp;e.speed=42;e.special=g.time+2;g.keeper=e;
  }
  e.speed*=1+1.3*g.pressure;
  e.hp=Math.ceil(e.hp*(1+4.2*g.pressure));
  if(keeper)e.maxHp=e.hp;
  Object.assign(e,spawnPosition(e.x,e.y,10));
  g.enemies.push(e);
}
function notice(g,text){
  g.notice=text;g.noticeUntil=g.time+1.05;
}
function impact(g,target){
  if(g.skills[9] && (target.elite || target===g.boss) && !(target.huntMark>g.time)){
    target.hp-=3*g.skills[9];target.huntMark=g.time+.8;
  }
  target.flashUntil=g.time+.09;
  g.impactAt=g.time;
  const heavy=target.hp<=0||target.elite||target===g.boss||g.rush>0;
  if(heavy)g.heavyAt=g.time;
  target.recoil=Math.atan2(target.y-g.y,target.x-g.x);
  g.fx.push({kind:'spark',x:target.x,y:target.y,t:.16,angle:target.recoil,heavy});
}
function hit(g,damage=1) {
  if(g.immune>0 || g.rush>0) return;
  if(g.skills[8]){
    for(const e of g.boss?[g.boss]:g.enemies)if(distance(e,g)<=76){
      e.hp-=2*g.skills[8];
      if(g.skills[10] && !e.elite && e!==g.boss)e.slowUntil=g.time+1.5*g.skills[10];
    }
    g.fx.push({kind:'thorns',x:g.x,y:g.y,t:.25});
  }
  g.lastHit={at:g.time,amount:Math.min(g.hp,damage)};
  g.hp=Math.max(0,g.hp-damage); g.immune=1.2+(g.roadLevel>=4?.2:0)-.45*g.pressure+(g.role===0?.18*g.skills[2]:0); if(g.hp<=4)g.relief=7;
  if(g.hp===0 && !g.rescued){
    g.rescued=true;g.hp=1;g.immune=2.5;notice(g,'친구가 지켜줬어!  ♥ 1');
  }else if(g.hp===0)g.phase='lost';
}
export const gapHalfWidth=.40;
export function inRingGap(r,p){
  const angle=Math.atan2(p.y-r.y,p.x-r.x)-r.gap;
  return Math.cos(angle)>Math.cos(gapHalfWidth);
}
// Each warning stores its final footprint. A dash is optional for every shape.
function bossPattern(g,b){
  if(!b.zones)return;
  if(g.role!==1 && !b.enraged && b.hp<=b.maxHp*.5){
    b.enraged=true;b.pattern=3;b.nextPattern=Math.min(b.nextPattern,g.time+.35);
  }
  if(g.time>=b.nextPattern && !b.zones.some(z=>!z.spent)){
    const index=b.pattern%(g.role===1?3:4);
    const soloMove=g.role===2 || (g.role===0 && index!==0);
    const aim=Math.atan2(g.y-b.y,g.x-b.x);
    const from=g.role===2?b:spawnPosition(g.x+Math.cos(aim+1.9)*110,g.y+Math.sin(aim+1.9)*110,12);
    if(!soloMove)b.helper={x:from.x,y:from.y,castingUntil:g.time+1.4};
    const warn=(kind,x,y,r,angle=0,delay=1.15)=>{
      b.zones.push({kind,x,y,r,angle,helper:!soloMove,start:g.time,at:g.time+delay});
    };
    const move=['star','lane','donut','leap'][index];
    if(g.role===0 && !soloMove){
      b.callout=b.hp<b.maxHp*.5?'몰티즈 · 두 번의 별낙하':'몰티즈 · 별낙하';
      warn('star',g.x,g.y,39);
      if(b.hp<b.maxHp*.5)warn('star',g.x+52*g.dx,g.y+52*g.dy,34,0,1.65);
    }else if(g.role===1){
      b.callout='오구 · 가로 휩쓸기';
      // Ogu sweeps across the retriever's approach, leaving both ends open.
      warn('lane',g.x,g.y,110,aim+Math.PI/2);
    }else{
      if(b.helper)b.helper.castingUntil=0;
      b.callout={star:'오구 · 별찍기',lane:'오구 · 십자 휩쓸기',donut:'오구 · 고리 폭발',leap:b.enraged?'오구 격앙 · 뛰어찍기':'오구 · 뛰어찍기'}[move];
      switch(index){
        case 0: warn('star',g.x,g.y,44);break;
        case 1: warn('lane',g.x,g.y,125,aim);warn('lane',g.x,g.y,125,aim+Math.PI/2,1.75);break;
        case 2: warn('donut',b.x,b.y,126);break;
        case 3:{
          const landing=spawnPosition(g.x+(g.moving?g.dx*44:0),g.y+(g.moving?g.dy*44:0),10);
          warn('leap',landing.x,landing.y,b.enraged?60:50,0,1.15);
          b.jump={x:b.x,y:b.y,to:landing,start:g.time,at:g.time+1.15};
          break;
        }
      }
    }
    b.calloutUntil=g.time+1.85;
    b.pattern++;
    b.nextPattern=g.time+(g.role===1?4.7:b.hp<b.maxHp*.5?3.1:3.8);
  }
  for(const z of b.zones){
    if(z.spent || g.time<z.at)continue;
    z.spent=true;
    const dx=g.x-z.x,dy=g.y-z.y,d=Math.hypot(dx,dy);
    const c=Math.cos(z.angle),s=Math.sin(z.angle);
    const inside=z.kind==='lane'?Math.abs(dx*c+dy*s)<=z.r && Math.abs(dy*c-dx*s)<=18:
      d<=z.r && (z.kind!=='donut'||d>=69);
    if(z.kind==='leap'){
      b.x=z.x;b.y=z.y;b.jump=null;b.lastSlam=g.time;b.restUntil=g.time+.8;
    }
    if(inside)hit(g,z.kind==='leap'?3:2);
  }
  b.zones=b.zones.filter(z=>g.time<z.at+.24);
}
export function step(g,dt,input={}) {
  if(g.phase==='intro') {g.intro+=dt;if(g.intro>=3) g.phase='wave';return;}
  if(g.phase==='ending') {g.ending+=dt;return;}
  if(!['wave','boss'].includes(g.phase)) return;
  g.time+=dt;
  for(const k of ['blast','dash','rush','dashBuffer','relief','immune','spawn','claw','ball','support']) g[k]-=dt;
  let x=input.x||0,y=input.y||0,n=Math.hypot(x,y);
  g.moving=Boolean(n || g.rush>0);
  if(n && g.rush<=0){g.dx=x/n;g.dy=y/n;}
  if(input.dash){g.dashBuffer=.14;g.aimedRush=null;}
  if(g.dashBuffer>0 && g.dash<=0){
    if(g.aimedRush!=null){g.dx=Math.cos(g.aimedRush);g.dy=Math.sin(g.aimedRush);g.aimedRush=null;}
    const danger=g.enemies.some(e=>distance(e,g)<32) ||
      g.rings.some(r=>!r.hit && !inRingGap(r,g) && Math.abs(distance(r,g)-r.r)<16) ||
      (g.star && g.star.at-g.time<.18 && distance(g.star,g)<40);
    g.dashBuffer=0;g.rush=.22;g.dash=skillCooldown(g);
    if(danger && g.immune<=0){g.perfect++;g.dash-=.85;notice(g,'아슬아슬 회피!');}
  }
  if(g.rush>0) move(g,g.dx*480*dt,g.dy*480*dt,12);
  else if(n){
    const speed=(g.relics.includes(6)?152:132)*(1+(g.roadLevel>=1?.05:0)+(g.traitId===0?.05*g.traitRank:0));
    move(g,x/n*speed*dt,y/n*speed*dt,12);
  }
  if(g.drops.length)pickupRelics(g);
  if(g.phase==='wave' && g.seals===3){
    g.hp=Math.min(10,g.hp+3);g.phase='boss';g.star=null;g.enemies=[];g.shots=[];
    const scaledHp=Math.round(((g.role===1?400:g.role===0?375:350)+15*g.ascent)*(1+.75*g.pressure));
    const bossHp=scaledHp*2;
    g.boss={...bossEntrance(g),hp:bossHp,maxHp:bossHp,beat:2,second:false,zones:[],pattern:0,nextPattern:g.time+.35};
  }
  if(g.phase==='wave' && g.hunt>=huntQuota(g) && !g.keeper)spawn(g,true);
  if(g.phase==='wave' && g.spawn<=0){
    const wave=pacing(g);
    if(g.enemies.length<wave.cap)spawn(g);
    g.spawn=wave.interval;
  }
  if(g.phase==='wave' && !g.star && g.time>=g.nextStar){
    g.star={x:g.x,y:g.y,at:g.time+1.15};
    g.nextStar=g.time+(g.mode==='gentle'?14:g.mode==='hard'?7:9)-Math.min(4,g.starHits);
  }
  if(g.star && g.time>=g.star.at){
    const star=g.star;g.star=null;
    g.fx.push({kind:'starburst',x:star.x,y:star.y,t:.29});
    if(distance(star,g)<40 && g.immune<=0 && g.rush<=0){
      hit(g,2+Math.min(3,g.starHits));g.starHits++;
    }else g.starHits=0;
    if(g.phase==='lost')return;
  }
  const k=g.keeper;
  if(k && k.hp>0 && g.time>=k.special){
    k.special=g.time+4;
    if(k.kind===0){if(g.enemies.length<40)spawn(g);}
    if(k.kind===1){k.burstUntil=g.time+.85;k.ax=g.x;k.ay=g.y;}
    if(k.kind===2&&!g.star)g.star={x:g.x,y:g.y,at:g.time+1.15};
  }
  const airborne=g.boss?.jump && g.time>g.boss.jump.start+.3;
  const targets=airborne?[]:g.boss?[g.boss]:g.enemies;
  if(g.role===2)advanceDog(g,dt,targets);
  if(g.role===1 && g.pulse){
    const radius=(g.relics.includes(9)?230:185)+12*g.skills[2]+(g.relics.includes(3)?20:0);
    for(const e of targets)if(distance(g,e)<radius){e.hp-=5+2*g.skills[2]+g.recallBonus+(g.relics.includes(5)?4:0);impact(g,e);}
    g.fx.push({kind:'pulse',x:g.x,y:g.y,t:.35,radius});g.pulse=false;
  }
  for(const e of targets){
    if(e.hp<=0)continue;
    const d=Math.max(1,distance(e,g)),speed=(e.speed||(e===g.boss && g.role!==1?(e.enraged?47:36):23))*(e.slowUntil>g.time?.5:1);
    if(e===g.boss && (e.jump || e.restUntil>g.time))continue;
    if(e===g.boss && g.role===1 && e.beat<.65 && !(e.burstUntil>g.time))continue;
    if(e.species==='ram' && d<155 && !(e.readyAt>g.time)){
      e.readyAt=g.time+3.8;e.windUntil=g.time+.8;e.ax=g.x;e.ay=g.y;e.burstUntil=e.windUntil+.6;
    }
    if(e.burstUntil>g.time && !(e.windUntil>g.time)){
      const bx=e.ax-e.x,by=e.ay-e.y,scale=Math.min(1,(e===g.boss?430:190)*(e.slowUntil>g.time?.5:1)*dt/Math.max(1,Math.hypot(bx,by)));
      move(e,bx*scale,by*scale,10);
    }else if(!(e.windUntil>g.time)){
      const side=e.species==='moth' && d>40?.8*Math.sin(g.time*3):0;
      const dx=(g.x-e.x)/d,dy=(g.y-e.y)/d;
      move(e,(dx-side*dy)*speed*dt,(dy+side*dx)*speed*dt,10);
    }
    if(d<23) hit(g,e.species==='shell'||(e===g.boss && g.role!==1)?2:1);
    if(g.rush>0 && d<(g.role===0&&g.relics.includes(9)?55:37)){
      if(!e.rushed || g.time-e.rushed>.3){e.hp-=(g.relics.includes(5)?6:3)+g.recallBonus;e.rushed=g.time;impact(g,e);}
    }
  }
  if(g.phase==='lost') return;
  const nearest=targets.reduce((best,e)=>e.hp>0&&(!best||distance(e,g)<distance(best,g))?e:best,null);
  if(nearest && g.time>=(g.nextMagic||0) && (g.skills[3] || g.skills[4])){
    const radius=98+12*g.skills[3]+14*g.skills[5];
    if(g.skills[3]){
      for(const e of targets)if(distance(g,e)<radius)e.hp-=2+g.skills[3]+g.skills[5];
      g.fx.push({kind:'wave',x:g.x,y:g.y,radius,t:.48});
    }
    if(g.skills[4]){
      let from=g;
      const victims=targets.filter(e=>e.hp>0);
      for(let n=0;n<2+g.skills[5] && victims.length;n++){
        victims.sort((a,b)=>distance(from,a)-distance(from,b));
        const e=victims.shift();
        if(distance(from,e)>210)break;
        e.hp-=1+g.skills[4]+g.skills[5];
        g.fx.push({kind:'bolt',x:from.x,y:from.y,tx:e.x,ty:e.y,t:.32});
        from=e;
      }
    }
    g.nextMagic=g.time+1.85/(1+.2*g.skills[5]);
  }
  const reach=(g.role===0?90+14*g.skills[6]:63)+(g.relics.includes(3)?20:0);
  if(g.role!==1 && nearest && g.claw<=0 && distance(nearest,g)<reach){
    for(const e of targets) if(distance(e,g)<reach){e.hp-=(g.role===0?5+g.skills[0]+Number(g.relics.includes(1)):2)+Number(g.roadLevel>=5);impact(g,e);}
    g.lastSlash=g.time;g.clawAngle=Math.atan2(nearest.y-g.y,nearest.x-g.x);
    g.fx.push({kind:'claw',x:g.x,y:g.y,a:g.clawAngle,t:.2});g.claw=g.role===0?.32/(1+.15*g.skills[1]+.2*Number(g.relics.includes(2))+.3*Number(g.relics.includes(7))):.45;
  }
  if(g.role!==0 && nearest && g.ball<=0 && g.dog.state==='follow'){g.lastCast=g.time;g.ballAngle=Math.atan2(nearest.y-g.y,nearest.x-g.x);g.shots.push({x:g.role===1?g.x:g.dog.x,y:g.role===1?g.y:g.dog.y,target:nearest,used:[],bounces:1+(g.role===1?g.skills[6]:0)+Number(g.relics.includes(1))+Math.floor(g.level/5)});g.ball=(g.role===1?.62/(1+.14*g.skills[1]+.2*Number(g.relics.includes(2))):.92)*(g.relics.includes(7)?.75:1);}
  for(const s of g.shots){
    if(!targets.includes(s.target)||s.target.hp<=0){
      if(g.role===1){s.done=true;continue;}
      s.target=targets.find(e=>e.hp>0&&!s.used.includes(e));
    }
    if(!s.target){s.done=true;continue;}
    const d=distance(s,s.target);
    if(d<=350*dt+8){s.target.hp-=(g.role===1?3+g.skills[0]:2)+Number(g.roadLevel>=5);impact(g,s.target);
      s.used.push(s.target);
      s.target=null;
      if(s.bounces--<=0)s.done=true;
      else if(g.role===1){
        let closest=100;
        for(const candidate of targets){
          if(candidate.hp<=0 || s.used.includes(candidate))continue;
          const range=distance(candidate,s);
          if(range<=closest){s.target=candidate;closest=range;}
        }
        if(!s.target)s.done=true;
      }
    }
    else {s.angle=Math.atan2(s.target.y-s.y,s.target.x-s.x);s.x+=(s.target.x-s.x)/d*350*dt;s.y+=(s.target.y-s.y)/d*350*dt;}
  }
  g.shots=g.shots.filter(s=>!s.done);
  if(g.role===2 && g.support<=0){
    g.support=g.relics.includes(2)?.48:.65;
    for(const e of targets) if(g.skills[0] && distance(e,g)<70)e.hp-=Math.sqrt(g.skills[0]);
    if(nearest && g.skills[1]) {
      const a=Math.atan2(nearest.y-g.y,nearest.x-g.x),cx=Math.cos(a),cy=Math.sin(a);
      g.fx.push({kind:'cat',x:g.x,y:g.y,a,t:.35});
      for(const e of targets){const dx=e.x-g.x,dy=e.y-g.y;
        if(dx*cx+dy*cy>=0 && Math.abs(dx*cy-dy*cx)<18)e.hp-=Math.sqrt(g.skills[1]);}
    }
    if(g.skills[2] && g.time>=(g.nextHeal||0)){
      g.nextHeal=g.time+14/Math.sqrt(g.skills[2]);g.hp=Math.min(10,g.hp+Math.min(2,g.skills[2]));
      g.fx.push({kind:'heal',x:g.x,y:g.y,t:.55});
    }
  }
  g.fx=g.fx.filter(f=>(f.t-=dt)>0);
  if(g.boss){
    const b=g.boss;
    if(b.hp<=0){g.kills++;g.phase='ending';g.rings=[];b.zones=[];b.helper=null;return;}
    bossPattern(g,b);
    if(g.phase==='lost')return;
    if(g.role===1){
      if((b.beat>.65 && !(b.burstUntil>g.time)) || b.ax===undefined){b.ax=g.x;b.ay=g.y;}
      b.beat-=dt;
      if(b.beat<=0){b.burstUntil=g.time+.7;b.beat=2.8;}
      return;
    }
    if(b.jump || b.restUntil>g.time)b.beat=Math.max(b.beat,.7);
    // Alternate the escape side and lock it before the first slam.
    if(b.gap===undefined || (!b.second && b.beat<=.65 && !b.aimed)){
      b.gap=Math.atan2(g.y-b.y,g.x-b.x)+(b.leftGap?-.95:.95);b.aimed=b.beat<=.65;
    }
    if((b.beat-=dt)<=0){b.lastSlam=g.time;g.rings.push({x:b.x,y:b.y,r:0,gap:b.gap});if(b.second){b.aimed=false;b.leftGap=!b.leftGap;}b.beat=b.second?(b.enraged?2.5:3.3):.66;b.second=!b.second;}
    for(const r of g.rings){r.r+=(b.enraged?148:122)*dt;if(!r.hit && !inRingGap(r,g) && Math.abs(distance(r,g)-r.r)<7){r.hit=true;hit(g,b.enraged?2:1);}}
    g.rings=g.rings.filter(r=>r.r<850);
  } else {
    const alive=g.enemies.filter(e=>e.hp>0), dead=g.enemies.length-alive.length;
    if(dead && g.skills[7]){
      const cut=.18*dead*g.skills[7];g.dash-=cut;g.blast-=cut;g.dog.cool=Math.max(0,g.dog.cool-cut);
    }
    if(dead && g.kills+dead>=g.nextDrop){
      const source=g.enemies.find(e=>e.hp<=0);
      dropRelic(g,source.x,source.y);g.nextDrop+=20;
    }
    g.kills+=dead;g.xp+=dead;g.hunt+=dead;g.enemies=alive;
    if(g.keeper && g.keeper.hp<=0){
      g.seals++;g.keeper=null;g.enemies=[];g.shots=[];g.star=null;
      g.hp=Math.min(10,g.hp+(g.relics.includes(8)?3:0)+(g.traitId===1?g.traitRank:0));
      if(g.seals<3)g.phase='fork';
      return;
    }
    const cost=levelCost(g.level);
    if(g.xp>=cost){g.xp-=cost;draftTraining(g);g.phase='choice';}
  }
}
