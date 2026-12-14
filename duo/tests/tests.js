import {createGame,step,upgrade,commandDog,camera,arena,pacing,huntQuota,trailReward,chooseTrail,traitRank,rankFor,walls} from '../engine.js';
import {paint,artReady,bossFrame} from '../art.js';
const out=document.querySelector('#results'), failures=[];
function check(condition){if(!condition)throw Error('예상과 다른 결과');}
function test(name,fn){try{fn();out.textContent+='PASS '+name+'\n';}catch(e){failures.push(name);out.textContent+='FAIL '+name+' '+e+'\n';}}
const dt=1/60;
function game(){const g=createGame(()=>.5,'normal',0,0,2);g.phase='wave';g.spawn=100;return g;}
function run(g,n,input){for(let i=0;i<n;i++)step(g,dt,input);}
function enemy(g,offset,hp){const e={x:g.x+offset,y:g.y,hp,speed:1};g.enemies.push(e);return e;}
test('첫 리트리버 도전만 연습 횟수에 따라 완화',()=>{
  const pressure=(role,losses)=>createGame(()=>.5,'normal',0,0,role,losses).pressure;
  check(pressure(0,0)>pressure(0,3) && pressure(0,3)>pressure(0,4));
  check(pressure(0,5)===0 && pressure(0,null)===0 && pressure(1,0)===0 && pressure(2,0)===0);
});
test('성장길 누적 효과는 구매한 단계까지만 적용',()=>{
  function build(level){const g=createGame(()=>.5,'normal',0,0,1,null,-1,level);g.phase='wave';g.spawn=100;return g;}
  const first=build(0),last=build(5);
  for(const g of [first,last]){step(g,dt,{x:1});commandDog(g);}
  check(last.x>first.x && last.blast<first.blast);
  last.phase='choice';last.hp=4;upgrade(last,0);check(last.hp===6);
});
test('장착 특성의 등급·이동·대기·회복',()=>{
  check(traitRank(1,0)===0 && traitRank(6,0)===3 && traitRank(200,2)===3);
  const build=id=>{const g=createGame(()=>.5,'normal',0,18,1,null,id);g.phase='wave';g.spawn=100;return g;};
  const base=build(-1),fast=build(0);step(base,dt,{x:1});step(fast,dt,{x:1});check(fast.x>base.x);
  const focus=build(2);commandDog(focus);check(Math.abs(focus.blast-2.4)<.001);
  const heal=build(1);heal.hp=4;heal.keeper=enemy(heal,60,0);step(heal,dt);check(heal.hp===7);
});
test('특수 적 세 종류와 동시 등장 상한',()=>{
  const g=game();g.time=20;g.claw=g.ball=100;
  for(const species of ['ram','moth','shell']){
    g.enemies=[];g.spawn=0;g.nextSpecial=g.time;step(g,dt);
    const e=g.enemies.find(e=>e.species===species);check(e);
    g.spawn=0;g.nextSpecial=g.time;step(g,dt);check(g.enemies.filter(e=>e.species).length===1);
    if(species==='ram'){e.x=g.x+100;e.y=g.y;step(g,dt);const x=e.x;run(g,25);check(e.x===x&&e.windUntil>g.time);run(g,36);check(e.x<x);}
  }
});
test('발도장마다 서로 다른 특수 적의 동시 상한이 1·2·3마리로 증가',()=>{
  for(const seals of [0,1,2]){
    const g=game();g.time=20;g.seals=seals;g.claw=g.ball=100;
    const active=()=>g.enemies.filter(e=>e.species);
    for(let i=0;i<5;i++){
      g.enemies=active(); // Keep the separate overall wave population cap out of this check.
      g.spawn=0;step(g,dt);const count=active().length;
      check(count===Math.min(i+1,seals+1));
      g.spawn=0;step(g,dt);check(active().length===count);
      g.time+=5;
    }
    check(new Set(active().map(e=>e.species)).size===seals+1);
    active()[0].hp=0;step(g,dt);g.spawn=0;step(g,dt);
    check(active().length===seals+1 && new Set(active().map(e=>e.species)).size===seals+1);
  }
});
test('긴 칼날·대장 사냥·숨 고르기 전투 효과',()=>{
  const g=game();g.role=0;g.dash=2;g.skills[6]=g.skills[7]=g.skills[9]=1;
  const target=enemy(g,98,8);target.elite=true;step(g,dt);
  check(target.hp===0 && g.kills===1 && g.dash<1.85);
});
test('서리 가시의 반격과 둔화는 피격당 한 번',()=>{
  const g=game();g.claw=g.ball=100;g.skills[8]=g.skills[10]=1;
  const e=enemy(g,12,10);step(g,dt);check(e.hp===8 && e.slowUntil>g.time+1);
  step(g,dt);check(e.hp===8);
});
test('추가 수련 조합은 조건 달성 후 세 장 안에 등장',()=>{
  for(const [id,needs] of [[9,[6,7]],[10,[7,8]]]){
    const g=game();g.xp=100;step(g,dt);check(!g.hand.includes(id));
    g.phase='wave';needs.forEach(i=>g.skills[i]=1);step(g,dt);
    check(g.hand.length===3 && g.hand.includes(id));upgrade(g,id);check(g.skills[id]===1);
  }
});
test('실루엣 연출 후 웨이브 시작',()=>{const g=createGame();run(g,179);check(g.phase==='intro');run(g,3);check(g.phase==='wave');});
test('붉은 벽 충돌과 돌진 재사용 대기',()=>{const g=game();g.x=walls[0].x-13;g.y=walls[0].y+8;run(g,24,{x:1,dash:true});check(g.x<=walls[0].x-12&&g.dash>2&&g.rush<=0);});
test('근접 공격 및 공의 연쇄 타격',()=>{const g=game(),a=enemy(g,10,4),b=enemy(g,100,2);run(g,50);check(a.hp<=0&&b.hp<=0&&g.kills===2);});
test('경험치 선택 중 시간 정지 및 중복 선택 방지',()=>{const g=game();g.xp=6;enemy(g,10,2);step(g,dt);const t=g.time;run(g,90);check(g.phase==='choice'&&g.time===t);
  upgrade(g,10);check(g.phase==='choice');const pick=g.hand[0];upgrade(g,pick);upgrade(g,pick);check(g.phase==='wave'&&g.level===2&&g.skills[pick]===1);});
test('수련 교체와 연계 진화',()=>{
  for(let role=0;role<3;role++){
    const g=game();g.role=role;
    function draft(){g.phase='wave';g.xp=100;step(g,dt);check(g.phase==='choice'&&new Set(g.hand).size===3);}
    draft();const first=g.hand.slice();check(!first.includes(5));upgrade(g,first[0]);draft();
    check(g.hand.filter(i=>first.includes(i)).length<=1);
    g.skills[3]=g.skills[4]=1;draft();check(g.hand.includes(5));upgrade(g,5);
    g.phase='wave';g.xp=0;const e=enemy(g,85,25);step(g,dt);
    check(e.hp<25 && ['wave','bolt'].every(kind=>g.fx.some(f=>f.kind===kind)));
  }
});
for(let i=0;i<3;i++)test('지원기 '+(i+1),()=>{const g=game();g.skills[i]=1;g.hp=5;g.claw=g.ball=5;const e=enemy(g,40,5);step(g,dt);check(i===2?g.hp===6:e.hp===4);});
test('접촉 무적과 패배 후 정지',()=>{const g=game();g.rescued=true;g.hp=2;g.claw=g.ball=100;enemy(g,1,100);step(g,dt);const hit=g.lastHit;check(hit.amount===1);run(g,49);check(g.hp===1&&g.lastHit===hit);run(g,50);check(g.phase==='lost');const t=g.time;run(g,30);check(g.time===t);});
test('산책길에서 실제 받을 보상 미리 보기',()=>{
  const g=game();check(trailReward(g,0)==='체력 가득');
  g.hp=9;check(trailReward(g,0)==='체력 +1');
  g.relics=[0,1,2,3,4,5,6];check(trailReward(g,2)==='기념품 모두 보유');
  g.rank=1;check(trailReward(g,2)==='기념품 드롭');
});
test('시간이 지나도 대장 세 마리 격파 전에는 오구가 등장하지 않는다',()=>{
  const g=game();g.time=3600;step(g,dt);check(g.phase==='wave'&&!g.boss);
  for(let i=0;i<3;i++){
    g.hunt=huntQuota(g);step(g,dt);check(g.keeper.elite);
    g.keeper.hp=0;step(g,dt);check(g.seals===i+1);
    if(i<2){check(g.phase==='fork');chooseTrail(g,1);}
  }
  step(g,dt);check(g.phase==='boss'&&!g.enemies.length);
  run(g,170);check(g.rings.length===2);g.boss.hp=1;g.x=g.boss.x;g.y=g.boss.y;g.claw=0;step(g,dt);run(g,200);check(g.phase==='ending'&&g.ending>3);});
test('오구의 예고·착지·회복·패배 프레임',()=>{
  check(bossFrame(.4,1,false)===1 && bossFrame(.6,.05,false)===2);
  check(bossFrame(2,.3,false)===0 && bossFrame(2,.1,true)===3);
});
test('처치 기념품 드롭은 전투를 멈추지 않고 접근해야 한 번 획득',()=>{
  const g=game();g.random=()=>0;g.kills=7;const e=enemy(g,90,0);step(g,dt);
  check(g.phase==='wave' && g.drops.length===1 && g.drops[0].x===e.x);
  run(g,30);check(!g.relics.length);g.x=e.x;step(g,dt);step(g,dt);
  check(g.relics.join()==='0' && !g.drops.length);step(g,dt,{dash:true});check(g.dash===2);
});
test('별무리 보상은 바닥에 남은 기념품과 중복되지 않는다',()=>{
  const g=game();g.random=()=>0;
  for(let i=0;i<2;i++){g.phase='fork';chooseTrail(g,2);}
  check(g.drops.length===2 && g.drops[0].id!==g.drops[1].id && g.relics.length===0);
});
test('첫 치명타는 1 HP와 무적, 그 뒤에는 패배',()=>{
  const g=game();g.hp=1;enemy(g,1,100);g.claw=g.ball=100;step(g,dt);
  check(g.rescued&&g.hp===1&&g.immune>2);run(g,160);check(g.phase==='lost');
});
test('위험 직전 돌진 보상 및 입력 버퍼',()=>{
  const g=game();g.dash=.07;enemy(g,30,100);g.claw=g.ball=9;step(g,dt,{dash:true});run(g,5);
  check(g.perfect===1&&g.rush>0&&g.dash<2.2&&g.hp===10);
});
test('별 낙하 예고 후 이동하면 피해를 피한다',()=>{
  for(const move of [false,true]){
    const g=game();g.time=11.9;step(g,dt);check(!g.star);run(g,7);check(g.star&&g.hp===10);
    run(g,35);run(g,40,move?{x:1}:{});check(!g.star&&g.hp===(move?10:8));
  }
});
test('밤길 승급은 적 밀도와 보스 체력을 높인다',()=>{
  const g=game(),base=pacing(g);g.ascent=2;check(pacing(g).interval<base.interval);
  g.seals=3;step(g,dt);check(g.boss.maxHp===760);
});
test('세 보스전의 지원과 예고 범위, 회피 및 명중',()=>{
  for(const role of [0,1,2]){
    const g=game();g.role=role;g.seals=3;step(g,dt);const b=g.boss;
    check(b.maxHp===[750,800,700][role]);
    b.hp=b.maxHp=10000;b.beat=100;g.claw=g.ball=100;
    for(let i=0;i<3;i++){
      b.nextPattern=g.time;step(g,dt);
      const z=b.zones[0];
      check(Boolean(b.helper)===(role!==2));
      check(z.kind===(role===1?'lane':['star','lane','donut'][i]));
      check(b.calloutUntil>g.time && b.callout.includes(z.helper?(role===1?'오구':'몰티즈'):'오구'));
      g.x=z.x+(z.kind==='donut'?90:0);g.y=z.y;g.immune=0;const hp=g.hp;
      check(z.at>g.time+1);z.at=g.time;step(g,dt);check(g.hp===hp-2 && z.spent);
      g.x=z.x+220;g.y=z.y;b.zones=[{...z,spent:false,at:g.time}];g.immune=0;
      step(g,dt);check(g.hp===hp-2);b.zones=[];
    }
  }
});
test('격앙 뛰어찍기는 착지 예고를 고정하고 회피 후 반격 시간을 준다',()=>{
  for(const dodge of [true,false]){
    const g=game();g.seals=3;step(g,dt);const b=g.boss;
    b.hp=b.maxHp/2;b.nextPattern=g.time;b.beat=100;g.claw=g.ball=100;g.hp=10;
    step(g,dt);const landing=b.jump.to;check(b.enraged && b.zones[0].kind==='leap');
    run(g,72,dodge?{x:1}:{});
    check(!b.jump && b.restUntil>g.time && b.x===landing.x && b.y===landing.y);
    check(g.hp===(dodge?10:7));
  }
});
test('돌진 없이 충격파 틈으로 통과, 바깥쪽은 피해',()=>{
  for(const gap of [0,Math.PI]){
    const g=game();g.phase='boss';g.boss={x:100,y:100,hp:220,beat:2,second:false};
    g.x=300;g.y=100;g.rings=[{x:100,y:100,r:200,gap}];step(g,dt,{x:1});
    check(g.hp===(gap===0?10:9) && g.rush<=0);
  }
});
test('공 위치에서 대기한 리트리버가 이동한 몰티즈에게 귀환하며 적마다 한 번 타격',()=>{
  const g=game();g.claw=g.ball=100;commandDog(g,{x:560,y:260});run(g,90);check(g.dog.state==='wait'&&g.dog.x===560);
  run(g,30,{y:1});const e=enemy(g,100,20);e.y=(g.y+g.dog.y)/2;
  commandDog(g);run(g,65);check(g.dog.state==='follow'&&e.hp===14&&g.x===360&&g.dog.cool>0);
});
test('이전 경계를 지나 이동하고 카메라가 세계 경계에서 멈춘다',()=>{
  const g=game();run(g,300,{x:1});check(g.x>990&&camera(g).x>0);
  run(g,600,{x:1});check(g.x===arena.right-12&&Math.abs(camera(g).x+720/camera(g).scale-arena.right)<.001);
});
test('수첩 도장 해금, 세 갈림길 보상과 중복 선택 방지',()=>{
  check([0,3,8,16].map(rankFor).join()==='0,1,2,3');
  for(let i=0;i<3;i++){const g=game();g.phase='fork';g.hp=4;chooseTrail(g,i);chooseTrail(g,i);
    check(g.trail===i && g.hp===(i===0?7:4) && g.recallBonus===(i===1?2:0));
    if(i===2)check(g.phase==='wave'&&g.drops.length===1&&!g.relics.length);
  }
});
test('전사 검격과 마법사 마탄은 사거리와 수련 효과가 다르다',()=>{
  for(const role of [0,1]){
    const g=createGame(()=>.5,'normal',0,0,role);g.phase='choice';upgrade(g,0);g.spawn=100;
    const e=enemy(g,130,20);step(g,dt);
    if(role===0){check(g.shots.length===0&&e.hp===20);e.x=g.x+65;step(g,dt);check(e.hp===14);}
    else{check(g.shots.length===1);run(g,25);check(e.hp===16);commandDog(g);step(g,dt);check(e.hp===11);}
  }
});
test('몰티즈 마탄은 목표를 잃으면 소멸하고 명중해야 근처 적에게 반사된다',()=>{
  for(const outcome of ['dead','removed','hit','distant']){
    const g=game();g.role=1;
    const first=enemy(g,50,3),next=enemy(g,outcome==='distant'?220:95,20);
    step(g,dt);check(g.shots.length===1 && g.shots[0].target===first);
    g.ball=100;
    if(outcome==='dead')first.hp=0;
    if(outcome==='removed')g.enemies.splice(g.enemies.indexOf(first),1);
    if(outcome==='dead'||outcome==='removed'){step(g,dt);check(g.shots.length===0);}
    run(g,35);
    check(!g.shots.length && next.hp===(outcome==='hit'?17:20));
  }
});
test('이동 중 반대쪽을 찍은 칼 돌진은 조준 방향을 유지한다',()=>{
  const g=createGame();g.phase='wave';g.spawn=99;
  commandDog(g,{x:g.x-80,y:g.y});run(g,8,{x:1});check(g.x<320&&g.dx===-1);
});
test('파동으로 쓰러진 적과 보스는 같은 프레임에 접촉 피해를 주지 않는다',()=>{
  for(const boss of [false,true]){
    const g=createGame(()=>.5,'normal',0,0,1);g.phase=boss?'boss':'wave';g.hp=1;g.rescued=true;g.spawn=99;
    const e={x:g.x+20,y:g.y,hp:3,beat:2};if(boss)g.boss=e;else g.enemies.push(e);
    commandDog(g);step(g,dt);check(g.hp===1 && (boss?g.phase==='ending':g.kills===1));
  }
});
test('엄폐물 근처에서 소환된 보스는 벽 밖에서 시작한다',()=>{
  const g=game();g.x=870;g.y=670;g.seals=3;step(g,dt);
  const b=g.boss;g.claw=g.ball=100;const start=Math.hypot(b.x-g.x,b.y-g.y);run(g,120);check(Math.hypot(b.x-g.x,b.y-g.y)<start-40);check(!walls.some(w=>b.x+10>w.x&&b.x-10<w.x+w.w&&b.y+10>w.y&&b.y-10<w.y+w.h));
});
await artReady;
test('부담이 큰 구간 뒤에는 출현 간격 증가',()=>{const g=game();g.time=34;const peak=pacing(g);g.time=45;check(pacing(g).interval>peak.interval);});
test('난이도 선택 및 저체력 피격 후 회복 시간',()=>{const g=game();g.time=35;g.mode='hard';const hard=pacing(g);g.mode='gentle';check(pacing(g).cap<hard.cap);
  g.hp=4;enemy(g,1,30);step(g,dt);check(g.relief>6);});
test('모든 화면 캔버스 렌더링',()=>{const ctx=document.createElement('canvas').getContext('2d'),g=game();paint(ctx,g,true);for(const phase of ['wave','intro','boss','ending']){g.phase=phase;g.boss={x:80,y:50,hp:95,beat:1};g.ending=4;paint(ctx,g);}});
const frame=document.createElement('iframe');
frame.title='실제 게임 화면';
const loaded=new Promise(resolve=>frame.onload=resolve);frame.src='../';document.body.append(frame);await loaded;
while(frame.contentDocument.querySelector('#start').disabled)await new Promise(resolve=>setTimeout(resolve,20));
test('실제 화면의 시작·일시정지·재개 버튼',()=>{
  const doc=frame.contentDocument;
  doc.querySelector('#start').click();check(doc.querySelector('#panel').hidden);
  doc.querySelector('#pause').click();check(doc.querySelector('#panel h2').textContent==='잠시 쉬는 중');
  doc.querySelector('#choices button').click();check(doc.querySelector('#panel').hidden);
});
frame.remove();
document.body.dataset.result=failures.length?'failed':'passed';
