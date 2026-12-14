// Original eight-bar themes. Each entry is one eighth note; zero leaves a rest.
const walk=[
  [76,0,79,81,79,0,74,0],[72,76,0,74,71,0,0,0],
  [74,0,77,79,77,0,72,0],[71,74,0,72,67,0,0,0],
  [76,0,79,84,83,0,79,0],[81,79,0,76,74,0,0,0],
  [77,0,74,71,74,0,79,0],[76,74,0,72,0,0,0,0]
];
const chase=[
  [69,0,72,71,69,64,0,67],[69,72,74,0,76,0,72,0],
  [74,0,77,76,74,69,0,72],[71,74,0,71,68,0,64,0],
  [69,72,76,0,81,79,76,0],[77,0,74,72,74,77,0,74],
  [76,0,71,68,71,74,76,0],[81,0,76,72,69,0,0,0]
];
const walkRoots=[48,45,50,43,48,45,41,43],bossRoots=[45,45,50,40,45,50,40,45];
export function createMusic(ctx){
  let scene='',bus=null,next=0,tick=0;
  function note(pitch,at,length,level,type){
    const voice=ctx.createOscillator(),env=ctx.createGain();
    voice.type=type;voice.frequency.value=440*2**((pitch-69)/12);
    env.gain.setValueAtTime(.0001,at);
    env.gain.exponentialRampToValueAtTime(level,at+.015);
    env.gain.exponentialRampToValueAtTime(.0001,at+length);
    voice.connect(env);env.connect(bus);voice.start(at);voice.stop(at+length+.015);
    voice.onended=()=>{voice.disconnect();env.disconnect();};
  }
  return function play(wanted){
    const now=ctx.currentTime;
    if(scene!==wanted){
      if(bus){
        const old=bus;old.gain.setTargetAtTime(.0001,now,.018);
        setTimeout(()=>old.disconnect(),180);
      }
      scene=wanted;bus=null;tick=0;next=now+.025;
      if(scene){bus=ctx.createGain();bus.gain.value=.60;bus.connect(ctx.destination);}
    }
    if(!scene||ctx.state!=='running')return;
    const boss=scene==='boss',box=scene==='ending',beat=30/(box?76:boss?146:112);
    if(next<now)next=now+.015;
    while(next<now+.16){
      const bar=Math.floor(tick/8)%8,step=tick%8;
      const pitch=(boss?chase:walk)[bar][step],root=(boss?bossRoots:walkRoots)[bar];
      if(pitch){
        note(pitch+(box?12:0),next,beat*(box?2.6:1.35),box?.068:.095,box?'sine':'triangle');
        if(box)note(pitch+24,next,beat*.7,.014,'sine');
      }
      if(step%4===0 || (boss&&step%2===0))
        note(root+(step===4?7:0),next,beat*(box?2.8:1.7),.083,'sine');
      if(!box && step%4===2)note(root+19,next,beat*.8,.033,'triangle');
      tick++;next+=beat;
    }
  };
}
