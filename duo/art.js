import {W,H,walls} from './engine.js';
const ink='#172d30', cream='#fff3d7';
function oval(c,x,y,a,b,color,stroke=true){
  c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fillStyle=color;c.fill();if(stroke)c.stroke();
}
function line(c,points,color,width){
  c.beginPath();c.strokeStyle=color;c.lineWidth=width;
  points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.strokeStyle=ink;c.lineWidth=2;
}
function sprite(c,x,y,scale,type,lift=false){
  c.save();c.translate(x,y);c.scale(scale,scale);c.strokeStyle=ink;c.lineWidth=2;c.lineJoin=c.lineCap='round';
  const ogu=type==='ogu'||type==='shadow',shadow=type==='shadow',dog=type==='dog',col=shadow?ink:dog?'#edb774':cream;
  oval(c,0,14,19,4,'#152c304a',false);
  oval(c,0,5,ogu?18:15,13,col);
  for(const s of [-1,1]){
    oval(c,s*10,15,5,3,ogu&&!shadow?'#f0a255':col);
    if(ogu)oval(c,s*17,lift?-7:5,5,7,col);
  }
  oval(c,0,-6,17,14,col);
  if(!ogu){
    for(const s of [-1,1])oval(c,s*15,-8,dog?5:6,dog?11:7,col);
    if(!dog){oval(c,-6,-18,5,4,col,false);oval(c,1,-19,5,4,col,false);}
    if(dog && lift)for(const s of [-1,1])oval(c,s*16,-4,5,6,col);
    if(dog)line(c,[[-9,6],[0,8],[9,6]],'#d84c43',3);
  }
  if(!shadow){
    for(const s of [-1,1])oval(c,s*6,-8,1.7,2,ink,false);
    oval(c,0,-3,ogu?9:3,ogu?3.5:2,ogu?'#edaa57':ink);
  }else oval(c,0,-3,10,4,ink);
  c.restore();
}
function field(c){
  c.fillStyle='#396968';c.fillRect(0,0,W,H);
  for(let i=-H;i<W;i+=68)line(c,[[i,0],[i+H,H]],'#427371',10);
  for(let x=16;x<W;x+=40)for(let y=15;y<H;y+=38)oval(c,x,y,1.4,1,'#91a98d',false);
  for(const w of walls){c.fillStyle='#234d4e';c.fillRect(w.x+3,w.y+6,w.w,w.h);c.fillStyle='#b96052';c.fillRect(w.x,w.y,w.w,w.h);
    line(c,[[w.x+6,w.y+4],[w.x+w.w-6,w.y+4]],'#de9070',3);}
}
export function paint(c,g,title=false){
  c.save();c.clearRect(0,0,W,H);c.lineWidth=2;c.strokeStyle=ink;
  const end=g.phase==='ending',zoom=end?1-Math.min(1,g.ending/3)*.43:1;
  if(end){c.fillStyle='#cfaa83';c.fillRect(0,0,W,H);for(let y=18;y<H;y+=45)line(c,[[0,y],[W,y]],'#b78e68',2);}
  c.translate(W/2,H/2);c.scale(zoom,zoom);c.translate(-W/2,-H/2);field(c);
  if(end){
    for(let y=4;y<H;y+=10)for(const side of [0,W])line(c,[[side,y],[side+(side?9:-9),y+2]],'#dfceb0',3);
    c.fillStyle='#865b48';c.fillRect(130,-70,460,40);
    c.fillStyle='#694839';for(const x of [155,548])c.fillRect(x,-30,13,14);
    for(const w of walls){
      c.strokeStyle='#f5b291';c.setLineDash([4,4]);c.strokeRect(w.x+4,w.y+4,w.w-8,w.h-8);c.setLineDash([]);
    }
  }
  if(title||g.phase==='intro'){
    const glow=c.createRadialGradient(360,130,3,360,150,250);
    glow.addColorStop(0,'#fff1a4');glow.addColorStop(1,'#66877500');c.fillStyle=glow;c.fillRect(0,0,W,H);
    sprite(c,360,128,2.4,'shadow',true);
    for(const delay of [.55,1.25]){const r=(g.intro-delay)*220;if(r>1&&r<500){c.strokeStyle='#ffdf83';c.beginPath();c.arc(360,128,r,0,2*Math.PI);c.stroke();}}
    sprite(c,303,248,1.5,'white');sprite(c,400,255,1.7,'dog');c.restore();return;
  }
  for(const e of g.enemies){
    c.strokeStyle=ink;oval(c,e.x,e.y,e.tough?13:9,e.tough?12:8,e.tough?'#e39876':'#9fb6ac');
    line(c,[[e.x-6,e.y-8],[e.x-9,e.y-13]],ink,2);oval(c,e.x-3,e.y-1,2,2,ink,false);oval(c,e.x+3,e.y-1,2,2,ink,false);
  }
  if(g.boss)sprite(c,end?320:g.boss.x,end?240:g.boss.y,2,'ogu',!end&&g.boss.beat<.6);
  for(const r of g.rings){c.beginPath();c.strokeStyle='#ffa576';c.lineWidth=5;c.arc(r.x,r.y,r.r,0,2*Math.PI);c.stroke();}
  const x=end?420:g.x,y=end?260:g.y;
  if(g.immune>0&&!end)c.globalAlpha=.65;
  const stomp=end && g.ending>3 && g.ending<4 ? Math.abs(Math.sin((g.ending-3)*Math.PI*2))*4 : 0;
  sprite(c,x-12,y-5-stomp,1,'dog',end&&g.ending>2);sprite(c,x+10,y+6,.88,'white');c.globalAlpha=1;
  if(end && g.ending>2){
    const pts=[[x-26,y-24],[x-27,y-37],[x-18,y-32],[x-13,y-41],[x-7,y-32],[x,y-38],[x-2,y-24]];
    c.beginPath();pts.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.fillStyle='#ffd968';c.fill();c.stroke();
  }
  if(!end&&g.skills[0])for(let i=0;i<3;i++){const a=g.time*3+i*2.094;oval(c,x+Math.cos(a)*49,y+Math.sin(a)*49,5,5,'#dfd8b8');}
  for(const s of g.shots)oval(c,s.x,s.y,5,5,'#ebfb65');
  for(const f of g.fx){
    if(f.kind==='cat'){const d=(.35-f.t)*1000; c.font='26px sans-serif';c.fillText('🐈',f.x+Math.cos(f.a)*d,f.y+Math.sin(f.a)*d);}
    if(f.kind==='heal'){c.fillStyle='#a6f8af';c.font='bold 21px sans-serif';c.fillText('+',f.x,f.y-26);}
    if(f.kind==='claw')for(let i=0;i<3;i++)line(c,[[f.x-22+i*9,f.y+23],[f.x+11+i*9,f.y-24]],'#fff1b3',3);
  }
  c.restore();
  if(g.phase==='boss'){c.fillStyle=ink;c.fillRect(210,18,300,10);c.fillStyle='#ff976d';c.fillRect(210,18,300*Math.max(0,g.boss.hp)/95,10);
    c.textAlign='center';c.fillStyle=cream;c.font='bold 16px system-ui';c.fillText('최종 보스 · 오구',360,51);}
}
