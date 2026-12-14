import {W,H,walls,gapHalfWidth,arena,camera,trails,bossName} from './engine.js?v=mageboss1';
const ink='#172d30', cream='#fff3d7';
function oval(c,x,y,a,b,color,stroke=true){
  c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fillStyle=color;c.fill();if(stroke)c.stroke();
}
function line(c,points,color,width){
  c.beginPath();c.strokeStyle=color;c.lineWidth=width;
  points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.strokeStyle=ink;c.lineWidth=2;
}
function load(name){
  const image=new Image();image.src=new URL('./media/'+name+'.webp?v='+ (name==='motion'?'rehearsal1':'smile1'),import.meta.url);return image;
}
const cast=load('cast'),meadow=load('meadow'),motion=load('motion');
const loot=new Image();loot.src=new URL('./media/choice-icons.svg?v=loot1',import.meta.url);
export const artReady=Promise.all([loot.decode(),cast.decode(),meadow.decode(),motion.decode()]);
const cells={white:0,dog:1,ogu:2,shadow:2,dust:3,cat:4,poodle:5};
function sprite(c,x,y,scale,type,lift=false,flip=false){
  if(!cast.naturalWidth)return;
  const i=cells[type],size=50*scale;
  c.save();c.translate(x,y);c.scale(flip?-1:1,lift?1.08:1);
  if(type==='shadow')c.filter='brightness(0.12)';
  c.drawImage(cast,(i%3)*256,Math.floor(i/3)*256,256,256,-size/2,-size/2,size,size);
  c.restore();
}
// Grip anchors are in sprite-cell pixels, measured at the forward paw in each pose.
const grips=[[[.22,-.28],[.23,-.38],[.23,-.39],[.33,-.44]],[[.23,-.25],[.28,-.31],[.27,-.3],[.36,-.39]]];
function heldWeapon(c,row,frame,size,swing,tier){
  const [x,y]=grips[row][frame];
  c.save();c.translate(x*size,y*size);c.scale(size/80,size/80);
  c.rotate(row===1?.4+swing*1.05:.26+swing*.3);c.lineJoin='round';c.lineCap='round';
  c.scale(1+tier*.12,1+tier*.09);
  if(row===1){
    c.beginPath();c.moveTo(-3,-4);c.lineTo(-4,-27);c.lineTo(0,-36);c.lineTo(4,-27);c.lineTo(3,-4);c.closePath();
    c.fillStyle=['#d6f0f2','#a8e9fe','#ffd374','#f8a2ff'][tier];c.fill();c.lineWidth=2;c.strokeStyle=ink;c.stroke();
    line(c,[[0,4],[0,-6]],'#8a5745',4);line(c,[[-6,-5],[6,-5]],'#c18a35',4);
  }else{
    line(c,[[0,5],[0,-29]],ink,5);line(c,[[0,5],[0,-29]],'#b08053',2.5);
    c.beginPath();
    for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?4+tier:8+tier;const px=Math.cos(a)*r,py=-29+Math.sin(a)*r;i?c.lineTo(px,py):c.moveTo(px,py);}
    c.closePath();c.fillStyle=['#ffe092','#a8e9fe','#dda3ff','#ff9abb'][tier];c.fill();c.strokeStyle='#70487e';c.lineWidth=2;c.stroke();
  }
  c.restore();
}
// The feet share a baseline in all twelve frames.
function pose(c,row,frame,x,y,size,flip=false,angle=0,stretch=1,armed=false,swing=0,tier=0){
  if(!motion.naturalWidth)return;
  c.save();c.translate(x,y);c.scale(flip?-1:1,1);c.rotate(angle);
  c.scale(stretch,1/stretch);
  if(armed&&row===0)heldWeapon(c,row,frame,size,swing,tier);
  const cellHeight=row===0?231:256;
  c.drawImage(motion,frame*256,row*256,256,cellHeight,-size/2,-size*.90,size,size*cellHeight/256);
  if(armed&&row===1)heldWeapon(c,row,frame,size,swing,tier);
  c.restore();
}
function hero(c,g,row,x,y,size,end){
  const clock=end?g.ending:g.time, stride=Math.floor(clock*8)%2;
  const slash=g.role===0||(g.role===2&&row===0);
  const remaining=.2-(g.time-((slash?g.lastSlash:g.lastCast)??-Infinity));
  const attack=!end && remaining>0;
  const angle=g.role===0?g.clawAngle:g.role===1?g.ballAngle:row===0?g.clawAngle:g.ballAngle;
  const flip=attack && angle!==undefined?Math.cos(angle)<0:g.dx<0;
  const leap=attack?Math.sin(Math.PI*Math.min(1,remaining/.2)):0;
  let frame=0,stretch=1,tilt=0,hop=0;
  if(!end && g.rush>0){
    frame=3;stretch=1.14;
    for(let i=2;i>=1;i--){c.save();c.globalAlpha*=.12*i;
      pose(c,row,frame,x-g.dx*i*10,y-g.dy*i*10,size,flip,0,stretch);c.restore();}
  }else if(attack){frame=3;x+=(flip?-1:1)*leap*(row===0?1:7);tilt=-leap*.07;}
  else if(!end && g.moving){frame=row===0?[1,0,2,0][Math.floor(clock*10)%4]:1+stride;hop=row===0?0:stride?0:3;}
  else {stretch=1+Math.sin(clock*3)*.018;}
  pose(c,row,frame,x,y-hop,size,flip,tilt,stretch,!end,leap,Math.min(3,Math.floor(g.level/2)));
}
export function bossFrame(beat,sinceSlam,defeated){
  if(defeated)return 3;
  if(sinceSlam<.24)return 2;
  return beat<=.65?1:0;
}
function bossPose(c,x,y,size,beat,sinceSlam,end=false){
  const frame=bossFrame(beat,sinceSlam,end);
  const lift=frame===1?Math.min(1,Math.max(0,(.65-beat)/.38)):0;
  const squash=frame===2?1+.13*(1-sinceSlam/.24):1;
  pose(c,2,frame,x,y-lift*9,size,false,-lift*.08,squash);
}
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
function meadowMotion(c,g){
  const t=g.phase==='intro'?g.intro:g.time+3;
  const reduced=reducedMotion.matches;
  c.save();c.lineCap='round';
  for(let i=0;i<(reduced?14:44);i++){
    const x=13+(i*127)%694,y=17+(i*87)%465;
    const breeze=Math.sin(t*2.2-x*.012-y*.008);
    const d=Math.hypot(x-g.x,y-g.y);
    const stepBend=g.moving && d<54?(x-g.x)*(1-d/54)*.42:0;
    const bend=(reduced?.6:3.6)*breeze+stepBend;
    c.strokeStyle=i%3?'#709455':'#849e5f';c.lineWidth=1.4;
    c.beginPath();
    for(let j=-1;j<=1;j++){
      c.moveTo(x,y);c.quadraticCurveTo(x+j*2+bend*.3,y-2,x+j*4+bend,y-5-Math.abs(j));
    }
    c.stroke();
  }
  if(!reduced){
    for(let i=0;i<9;i++){
      const x=((t*(16+i%3*6)+i*103)%(W+36))-18,y=28+(i*73)%(H-55)+Math.sin(t*1.4+i)*7;
      c.save();c.translate(x,y);c.rotate(.3+Math.sin(t*2+i)*.7);
      oval(c,0,0,4.8,1.9,i%3?'#769653':'#e3af77',false);c.restore();
    }
    for(let i=0;i<3;i++){
      const age=(t+i*2.2)%6.6;if(age>2.5)continue;
      const x=age*94+i*160-65,y=54+i*142;
      c.strokeStyle='rgba(255,252,211,'+(.32*Math.sin(Math.PI*age/2.5))+')';
      c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+24,y-9,x+50,y+9,x+79,y-4);c.stroke();
    }
  }
  c.restore();
}
function field(c,wide){
  if(meadow.naturalWidth){
    if(wide)c.drawImage(meadow,arena.left,arena.top,arena.right-arena.left,arena.bottom-arena.top);
    else c.drawImage(meadow,0,0,W,H);
  }
  for(const w of walls){c.fillStyle='#234d4e';c.fillRect(w.x+3,w.y+6,w.w,w.h);c.fillStyle='#b96052';c.fillRect(w.x,w.y,w.w,w.h);
    line(c,[[w.x+6,w.y+4],[w.x+w.w-6,w.y+4]],'#de9070',3);}
}
function drawBossPattern(c,g){
  const b=g.boss;
  if(b.helper){
    const h=b.helper,casting=g.time<h.castingUntil,flip=h.x>g.x;
    oval(c,h.x,h.y+8,21,5,'#51426255',false);
    if(g.role===0)pose(c,0,casting?3:0,h.x,h.y+16,68,flip,0,1,true);
    else pose(c,2,casting?2:0,h.x,h.y+16,68,flip);
  }
  for(const z of b.zones||[]){
    if(z.helper && b.helper && !z.spent){
      const h=b.helper,travel=Math.min(1,(g.time-z.start)/(z.at-z.start));
      const x=h.x+(z.x-h.x)*travel,y=h.y-22+(z.y-h.y+22)*travel-34*Math.sin(travel*Math.PI);
      if(g.role===0){
        c.save();c.textAlign='center';c.fillStyle='#fff0ab';c.strokeStyle='#774690';c.lineWidth=2;
        c.font='bold 17px system-ui';c.strokeText('✦',x,y);c.fillText('✦',x,y);c.restore();
      }else oval(c,x,y,7,5,'#ffa862');
    }
    c.save();c.translate(z.x,z.y);c.rotate(z.angle);
    const progress=Math.min(1,(g.time-z.start)/(z.at-z.start));
    c.beginPath();
    if(z.kind==='lane')c.rect(-z.r,-18,z.r*2,36);
    else{
      c.arc(0,0,z.r,0,2*Math.PI);
      if(z.kind==='donut'){c.moveTo(69,0);c.arc(0,0,69,0,2*Math.PI,true);}
    }
    c.fillStyle=z.spent?'#f9bf64b8':z.helper && g.role===0?'#ac78e368':'#ff885069';c.fill('evenodd');
    c.strokeStyle=z.spent?'#fff3a6':'#783c40';c.lineWidth=z.spent?5:2;c.setLineDash(z.spent?[]:[5,3]);c.stroke();
    if(!z.spent){
      c.setLineDash([]);c.lineWidth=3;c.beginPath();
      if(z.kind==='lane'){const tip=z.r*(2*progress-1);c.moveTo(tip,-18);c.lineTo(tip,18);}
      else c.arc(0,0,z.r,-Math.PI/2,-Math.PI/2+progress*Math.PI*2);
      c.stroke();
    }
    if(z.kind==='star'){c.fillStyle='#fff0ac';c.strokeStyle='#674378';c.font='bold 21px system-ui';c.textAlign='center';c.strokeText('★',0,6);c.fillText('★',0,6);}
    c.restore();
  }
}
function playroom(c,g){
  const t=g.ending, progress=(start,duration)=>Math.min(1,Math.max(0,(t-start)/duration));
  const gentle=reducedMotion.matches, open=progress(.7,1.5), rise=progress(2,1), pass=progress(3.1,1.5);
  const approach=progress(2.7,1.25), dogX=490-approach*68;
  c.fillStyle='#efd6a9';c.fillRect(0,0,W,H);
  for(let y=10;y<H;y+=55)line(c,[[0,y],[W,y]],'#ddb98a',2);
  oval(c,360,305,240,68,'#b2c9a1');
  // The backdrop tips down like a cardboard flat, revealing the edges and its stand.
  const flatHeight=gentle?180:290-open*110;
  c.save();c.translate(360,282);c.rotate(gentle?0:-.07*open);
  c.fillStyle='#9b764e';c.fillRect(-174,-flatHeight+8,354,flatHeight);
  if(meadow.naturalWidth)c.drawImage(meadow,-174,-flatHeight,348,flatHeight);
  line(c,[[-174,0],[174,0]],'#a77c4e',5);c.restore();
  const oguX=248, base=305;
  pose(c,2,rise<.4?3:rise<.85?2:0,oguX,base-(gentle?0:Math.sin(rise*Math.PI)*7),108);
  const walking=approach>0 && approach<1;
  pose(c,1,walking?1+Math.floor(t*7)%2:pass>.9?3:0,dogX,base,92,true);
  pose(c,0,pass>0 && pass<1?3:0,350,base+16,80);
  // A visibly folded paper crown changes hands as the next boss takes a turn.
  const cx=g.role===1?dogX+(335-dogX)*pass:oguX+(dogX-oguX)*pass;
  const cy=base-75+(g.role===1?100*pass:0)-(gentle?0:Math.sin(Math.PI*pass)*46);
  c.save();c.translate(cx,cy);c.rotate(-.13+.26*pass);c.beginPath();
  for(const [i,[x,y]] of [[-18,4],[-21,-12],[-9,-6],[0,-17],[8,-6],[20,-13],[17,4]].entries())
    i?c.lineTo(x,y):c.moveTo(x,y);
  c.closePath();c.fillStyle='#ffda70';c.fill();c.strokeStyle=ink;c.lineWidth=2;c.stroke();c.restore();
  // Toy tea set on the play mat.
  for(const x of [306,365]){
    oval(c,x,343,15,4,'#ffeec8');oval(c,x+9,335,5,4,'#f0ae9c');
    c.fillStyle='#f0ae9c';c.fillRect(x-8,330,16,11);oval(c,x,330,8,3,'#936849');
  }
}
export function paint(c,g,title=false){
  const width=g.viewWidth||W,height=g.viewHeight||H;
  c.save();c.clearRect(0,0,width,height);c.lineWidth=2;c.strokeStyle=ink;
  if(g.phase==='ending' && g.ending>=1){playroom(c,g);c.restore();return;}
  const end=g.phase==='ending',zoom=end?1-Math.min(1,g.ending)*.18:1;
  if(end){c.fillStyle='#cfaa83';c.fillRect(0,0,W,H);for(let y=18;y<H;y+=45)line(c,[[0,y],[W,y]],'#b78e68',2);}
  const wide=!title && !end && g.phase!=='intro',view=camera(g);
  if(wide){c.scale(view.scale,view.scale);c.translate(-view.x,-view.y);}
  c.translate(W/2,H/2);c.scale(zoom,zoom);c.translate(-W/2,-H/2);field(c,wide);
  if(wide&&g.seals){c.save();c.globalAlpha=.12;c.fillStyle=trails[g.trail].tint;c.fillRect(view.x,view.y,width/view.scale,height/view.scale);c.restore();}
  if(!end){
    const x0=wide?Math.floor(view.x/W):0,y0=wide?Math.floor(view.y/H):0;
    const x1=wide?Math.floor((view.x+width/view.scale)/W):0,y1=wide?Math.floor((view.y+height/view.scale)/H):0;
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
      c.save();c.translate(i*W,j*H);
      meadowMotion(c,{...g,x:g.x-i*W,y:g.y-j*H});c.restore();
    }
  }
  if(end){
    for(let y=4;y<H;y+=10)for(const side of [0,W])line(c,[[side,y],[side+(side?9:-9),y+2]],'#dfceb0',3);
    c.fillStyle='#865b48';c.fillRect(130,-70,460,40);
    c.fillStyle='#694839';for(const x of [155,548])c.fillRect(x,-30,13,14);
    for(const w of walls){
      c.strokeStyle='#f5b291';c.setLineDash([4,4]);c.strokeRect(w.x+4,w.y+4,w.w-8,w.h-8);c.setLineDash([]);
    }
  }
  if(!end && g.time>90){
    c.fillStyle='rgba(45,55,115,'+Math.min(.17,(g.time-90)/2400)+')';c.fillRect(view.x,view.y,width/view.scale,height/view.scale);
    for(let i=0;i<9;i++){
      const light=.5+.5*Math.sin(g.time*2+i);
      oval(c,20+(i*89)%690+4*Math.sin(g.time+i),20+(i*131)%460,1+light,1+light,'#ffef9a',false);
    }
  }
  if(g.star){
    const s=g.star,progress=Math.max(0,Math.min(1,1-(s.at-g.time)/1.15));
    c.save();c.translate(s.x,s.y);c.beginPath();c.arc(0,0,40,0,2*Math.PI);
    c.fillStyle='#c34a342a';c.fill();c.strokeStyle='#803e30';c.setLineDash([5,4]);c.stroke();
    c.setLineDash([]);c.beginPath();c.arc(0,0,40*progress,0,2*Math.PI);c.stroke();
    c.font='bold 22px system-ui';c.textAlign='center';c.fillStyle='#773a26';c.fillText('★',0,-48*(1-progress));c.restore();
  }
  if(title||g.phase==='intro'){
    const glow=c.createRadialGradient(360,130,3,360,150,250);
    glow.addColorStop(0,'#fff1a4');glow.addColorStop(1,'#66877500');c.fillStyle=glow;c.fillRect(0,0,W,H);
    const previous=g.intro>=1.25?1.25:.55;
    c.save();c.filter='brightness(.12)';
    if(g.role===1)pose(c,1,3,360,170,130);else bossPose(c,360,170,130,g.intro<.55?.55-g.intro:g.intro<1.25?1.25-g.intro:2,
      g.intro>=previous?g.intro-previous:Infinity);c.restore();
    for(const delay of [.55,1.25]){const r=(g.intro-delay)*220;if(r>1&&r<500){c.strokeStyle='#ffdf83';c.beginPath();c.arc(360,128,r,0,2*Math.PI);c.stroke();}}
    if(g.role!==0)pose(c,0,0,g.role===2?303:360,282,88,false,0,1,true);
    if(g.role!==1)pose(c,1,0,g.role===2?400:360,290,98,false,0,1,true);c.restore();return;
  }
  if(!end)for(const drop of g.drops){
    const bob=reducedMotion.matches?0:2*Math.sin((g.time-drop.at)*4);
    oval(c,drop.x,drop.y+5,13,4,'#47634260',false);
    oval(c,drop.x,drop.y-7+bob,15,15,'#fff5c8');
    c.drawImage(loot,drop.id*32,0,32,32,drop.x-12,drop.y-19+bob,24,24);
  }
  for(const e of g.enemies){
    c.save();if(e.slowUntil>g.time)oval(c,e.x,e.y+7,12,3,'#9ddbe8',false);
    if(e.flashUntil>g.time){
      c.filter="brightness(1.8)";
      const kick=reducedMotion.matches?0:5*(e.flashUntil-g.time)/.09;
      c.translate(Math.cos(e.recoil||0)*kick,Math.sin(e.recoil||0)*kick);
    }
    if(e.elite){
      oval(c,e.x,e.y+12,24,7,trails[e.kind].tint);
      c.fillStyle=ink;c.fillRect(e.x-21,e.y-34,42,5);c.fillStyle='#ffc860';c.fillRect(e.x-20,e.y-33,40*Math.max(0,e.hp)/e.maxHp,3);
    }
    if(e.species==='ram'){
      if(e.windUntil>g.time){c.setLineDash([4,4]);line(c,[[e.x,e.y],[e.ax,e.ay]],'#a74728',3);c.setLineDash([]);}
      for(const dir of [-1,1]){
        c.beginPath();c.moveTo(e.x+dir*5,e.y-4);c.lineTo(e.x+dir*16,e.y-19);c.lineTo(e.x+dir*14,e.y);c.closePath();c.fillStyle='#ffa36e';c.fill();c.stroke();
      }
    }
    if(e.species==='moth')for(const dir of [-1,1])oval(c,e.x+dir*(12+2*Math.sin(g.time*8)),e.y-5,8,11,'#a5d4e9');
    if(e.species==='shell'){oval(c,e.x,e.y-4,18,14,'#91ba89');line(c,[[e.x-11,e.y-10],[e.x,e.y-16],[e.x+10,e.y-10]],'#44674c',2);}
    sprite(c,e.x,e.y+Math.sin(g.time*5+e.x*.05)*1.4,e.elite?1.22:e.tough?.78:.51,'dust',false,e.x>g.x);c.restore();

  }
  if(g.boss && !end)drawBossPattern(c,g);
  if(g.role!==1 && g.boss && !end && g.boss.beat<.65){c.save();c.setLineDash([6,5]);c.strokeStyle='#793d28';c.lineWidth=3;c.beginPath();c.arc(g.boss.x,g.boss.y,40+(1-g.boss.beat/.65)*10,(g.boss.gap||0)+gapHalfWidth,(g.boss.gap||0)+2*Math.PI-gapHalfWidth);c.stroke();c.restore();}
  if(g.boss && g.role===1){
    const b=g.boss;
    if(!end&&b.beat<.65)line(c,[[b.x,b.y],[b.ax,b.ay]],'#cf6841',4);
    pose(c,1,end?0:b.burstUntil>g.time?3:b.beat<.65?2:1,end?320:b.x,end?268:b.y+31,118,!end&&g.x<b.x,0,1,!end,b.burstUntil>g.time?1:0);
  }else if(g.boss){
    const b=g.boss,cast=b.zones?.find(z=>!z.helper && !z.spent);
    const impact=b.zones?.find(z=>!z.helper && z.spent);
    const beat=cast?Math.min(b.beat,(cast.at-g.time)*.55):b.beat;
    if(b.jump && !end){
      const j=b.jump,t=Math.min(1,Math.max(0,(g.time-j.start-.3)/(j.at-j.start-.3)));
      const x=j.x+(j.to.x-j.x)*t,y=j.y+(j.to.y-j.y)*t;
      oval(c,x,y,22,6,'#40352c55',false);
      pose(c,2,1,x,y+31-(reducedMotion.matches?0:68*Math.sin(Math.PI*t)),116);
    }else bossPose(c,end?320:b.x,end?268:b.y+31,116,beat,g.time-Math.max(b.lastSlam??-Infinity,impact?.at??-Infinity),end);
  }
  for(const r of g.rings){c.beginPath();c.strokeStyle='#482a37';c.lineWidth=8;c.arc(r.x,r.y,r.r,r.gap+gapHalfWidth,r.gap+2*Math.PI-gapHalfWidth);c.stroke();c.beginPath();c.strokeStyle='#ffa576';c.lineWidth=5;c.arc(r.x,r.y,r.r,r.gap+gapHalfWidth,r.gap+2*Math.PI-gapHalfWidth);c.stroke();}
  const x=end?420:g.x,y=end?260:g.y;
  if(g.immune>0&&!end)c.globalAlpha=.65;
  const stomp=end && g.ending>3 && g.ending<4 ? Math.abs(Math.sin((g.ending-3)*Math.PI*2))*4 : 0;
  const dog=g.dog;
  if(!end && g.role===2 && dog.state!=='follow'){
    if(dog.state==='out'||dog.state==='wait'){
      const progress=Math.min(1,(g.time-dog.thrownAt)/.25);
      const bx=dog.fromX+(dog.tx-dog.fromX)*progress,by=dog.fromY+(dog.ty-dog.fromY)*progress;
      oval(c,bx,by,6,2,'#223a2540',false);
      oval(c,bx,by-22*Math.sin(Math.PI*progress),6,6,'#f6ed61');
    }
    c.save();c.strokeStyle='#42685799';c.setLineDash([5,9]);c.beginPath();
    c.moveTo(dog.x,dog.y);c.lineTo(g.x,g.y);c.stroke();c.restore();
    const flight=dog.state==='out'||dog.state==='back';
    pose(c,1,dog.state==='back'?3:flight?1+Math.floor(g.time*8)%2:0,dog.x,dog.y+20,80,dog.dir<0,0,1,true);
    if(dog.state==='back')oval(c,dog.x+dog.dir*18,dog.y-2,4,4,'#f6ed61');
  }else if(g.role!==1)hero(c,g,1,end?x-17:g.role===2?dog.x:x,end?y+17-stomp:g.role===2?dog.y+22:y+22,end?62:80,end);
  if(end||g.role!==0)hero(c,g,0,x+(end?13:0),y+26,end?55:71,end);c.globalAlpha=1;
  if(end && g.role!==1 && g.ending>2){
    const pts=[[x-26,y-24],[x-27,y-37],[x-18,y-32],[x-13,y-41],[x-7,y-32],[x,y-38],[x-2,y-24]];
    c.beginPath();pts.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.fillStyle='#ffd968';c.fill();c.stroke();
  }
  if(!end&&g.role===2&&g.skills[0])for(let i=0;i<3;i++){const a=g.time*3+i*2.094;sprite(c,x+Math.cos(a)*49,y+Math.sin(a)*49,.34,'dust');}
  if(!end){
    const colors=['#ffbe52','#bc96ff','#76dfc7'];
    for(const [i,rank] of g.skills.entries()){
      if(!rank || i>=6)continue;
      const a=g.time*.95+i*Math.PI/3, r=37+3*Math.min(4,rank);
      const px=x+r*Math.cos(a),py=y-12+r*.72*Math.sin(a);
      c.save();c.translate(px,py);c.rotate(a);
      const size=3+Math.min(4,rank);
      c.fillStyle=colors[(g.role+i)%3];c.strokeStyle='#654960';c.lineWidth=1.4;
      c.beginPath();c.moveTo(0,-size*1.5);c.lineTo(size,0);c.lineTo(0,size*1.5);c.lineTo(-size,0);c.closePath();c.fill();c.stroke();c.restore();
    }
  }
  for(const s of g.shots){
    const a=s.angle||0;
    line(c,[[s.x-Math.cos(a)*18,s.y-Math.sin(a)*18],[s.x,s.y]],'#ffefa5',3);
    oval(c,s.x,s.y,g.role===1?8+Math.min(6,g.skills[0]):5,g.role===1?8+Math.min(6,g.skills[0]):5,g.role===1?'#b79bff':'#ebfb65');
  }
  for(const f of g.fx){
    if(f.kind==='thorns'){
      c.save();c.strokeStyle='#45775d';c.lineWidth=3;c.globalAlpha=f.t/.25;
      for(let i=0;i<8;i++){const a=i*Math.PI/4;c.beginPath();c.arc(f.x,f.y,76*(1-f.t/.25),a,a+.32);c.stroke();}c.restore();
    }
    if(f.kind==='wave'){
      const r=f.radius*(1-f.t/.48);
      c.save();c.globalAlpha=Math.min(1,f.t*5);c.strokeStyle=['#ffbf54','#ae83ff','#61cebb'][g.role];c.lineWidth=4;
      for(let i=0;i<8;i++){c.beginPath();c.arc(f.x,f.y,r,i*Math.PI/4,i*Math.PI/4+.65);c.stroke();}c.restore();
    }
    if(f.kind==='bolt'){
      const dx=f.tx-f.x,dy=f.ty-f.y;
      const points=[[f.x,f.y],[f.x+.35*dx-.1*dy,f.y+.35*dy+.1*dx],[f.x+.6*dx+.07*dy,f.y+.6*dy-.07*dx],[f.tx,f.ty]];
      line(c,points,'#9272c5',6);line(c,points,'#fff3aa',3);
    }
    if(f.kind==='pulse'){c.save();c.globalAlpha=f.t/.35;c.strokeStyle='#966ad2';c.lineWidth=5;c.beginPath();c.arc(f.x,f.y,f.radius*(1-f.t/.35),0,2*Math.PI);c.stroke();c.restore();}
    if(f.kind==='spark'){
      const life=Math.min(1,f.t/.16),reach=(f.heavy?29:18)*(1.15-life*.55);
      c.save();c.translate(f.x,f.y-5);c.rotate(f.angle||0);c.globalAlpha=Math.min(1,life*2);
      c.beginPath();
      for(let i=0;i<12;i++){const a=i*Math.PI/6,r=i%2?reach*.25:reach;c[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r*.7);}
      c.closePath();c.fillStyle=f.heavy?'#ffe393':'#fffbea';c.fill();c.strokeStyle='#77462c';c.lineWidth=2;c.stroke();c.restore();
    }
    if(f.kind==='starburst'){
      const progress=1-f.t/.29,r=32+progress*20;
      c.save();c.translate(f.x,f.y);c.globalAlpha=1-progress;
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3;line(c,[[r*Math.cos(a),r*Math.sin(a)],[(r+7)*Math.cos(a),(r+7)*Math.sin(a)]],'#fff2aa',3);
      }c.restore();
    }
    if(f.kind==='cat'){const d=(.35-f.t)*1000; sprite(c,f.x+Math.cos(f.a)*d,f.y+Math.sin(f.a)*d,.85,'cat',false,Math.cos(f.a)<0);}
    if(f.kind==='heal'){sprite(c,f.x-30,f.y-24,.64,'poodle');c.fillStyle='#a6f8af';c.font='bold 21px sans-serif';c.fillText('+',f.x,f.y-26);}
    if(f.kind==='claw'){
      c.save();c.translate(f.x,f.y);c.rotate(f.a||0);c.globalAlpha=Math.min(1,f.t*8);
      for(let i=0;i<3;i++){
        c.beginPath();c.arc(4,i*4-4,30+i*5+(g.role===0?Math.min(5,g.skills[0])*5:0),-1.05,1.05-f.t*2);
        c.strokeStyle='#7d5036';c.lineWidth=4;c.stroke();c.strokeStyle='#fff3bf';c.lineWidth=2;c.stroke();
      }c.restore();
    }
  }
  c.restore();
  if(wide && g.lastHit && g.time-g.lastHit.at<.65 && g.noticeUntil<=g.time){
    const age=g.time-g.lastHit.at;
    const px=(g.x-view.x)*view.scale,py=(g.y-view.y)*view.scale;
    c.save();c.textAlign='center';c.font='bold 18px system-ui';c.lineWidth=4;
    const y=Math.max(20,py-38-(reducedMotion.matches?0:age*14));
    c.strokeStyle='#63252d';c.fillStyle='#fff2df';
    c.strokeText('−'+g.lastHit.amount,px,y);c.fillText('−'+g.lastHit.amount,px,y);c.restore();
  }
  const tracked=g.boss||g.keeper;
  if(tracked && wide && tracked.hp>0){
    const sx=(tracked.x-view.x)*view.scale,sy=(tracked.y-view.y)*view.scale;
    if(sx<15||sx>width-15||sy<15||sy>height-15){
      const top=g.boss&&sx>190&&sx<530?70:18;
      c.save();c.translate(Math.max(18,Math.min(width-18,sx)),Math.max(top,Math.min(height-18,sy)));
      c.rotate(Math.atan2(sy-height/2,sx-width/2));c.beginPath();c.moveTo(12,0);c.lineTo(-7,-8);c.lineTo(-7,8);c.closePath();
      c.fillStyle='#ffcf54';c.fill();c.strokeStyle=ink;c.lineWidth=2;c.stroke();c.restore();
    }
  }
  if(g.noticeUntil>g.time && !end){
    c.save();c.font='bold 17px system-ui';c.textAlign='center';c.lineWidth=4;c.strokeStyle=ink;
    const x=Math.max(100,Math.min(width-100,(g.x-view.x)*view.scale)),y=Math.max(75,(g.y-view.y)*view.scale-45);
    c.strokeText(g.notice,x,y);c.fillStyle='#fff0a2';c.fillText(g.notice,x,y);c.restore();
  }
  if(g.phase==='boss'){c.fillStyle=ink;c.fillRect(width/2-150,18,300,10);c.fillStyle='#ff976d';c.fillRect(width/2-150,18,300*Math.max(0,g.boss.hp)/(g.boss.maxHp||220),10);
    c.textAlign='center';c.fillStyle=cream;c.font='bold 16px system-ui';const cue=g.boss.calloutUntil>g.time?g.boss.callout:'최종 보스 · '+bossName(g)+(['  /  지원 몰티즈','  /  지원 오구',''][g.role]);
    c.lineWidth=4;c.strokeStyle='#26342f';c.strokeText(cue,width/2,51);c.fillStyle=g.boss.calloutUntil>g.time?'#ffdf81':cream;c.fillText(cue,width/2,51);}
}
