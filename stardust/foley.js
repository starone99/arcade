'use strict';

// Close-up foley at the wooden counter. All times below are in seconds.
// Noise bursts, friction and the damped resonances of the objects are rendered
// once per take. No recorded audio, timers, or changes to the game's random state.
const postFoley = (() => {
  const rate = 24000, tau = 2 * Math.PI;
  // clip length, loudest 50 ms (RMS before the player's volume control), takes
  const clips = {
    stamp:[.20,.111,4], hit:[.30,.119,4], express:[.43,.122,3],
    partner:[.46,.092,3], checkpoint:[.32,.063,2], complete:[.77,.133,2],
    reward:[.49,.103,2], ink:[.26,.089,2], bike:[.40,.073,2], purchase:[.25,.068,2],
    album:[.41,.068,2], page:[.26,.052,4], envelope:[.39,.060,3],
    drawer:[.42,.079,2], shut:[.27,.076,2], pin:[.14,.068,2],
    peek:[.32,.063,2], secret:[.56,.084,2], map:[.51,.065,2],
    deep:[.70,.068,2], dew:[.52,.066,2], ice:[.76,.072,2],
    cloud:[.67,.062,2], rain:[.80,.059,2]
  };

  function render(name,take=0) {
    const [seconds,level] = clips[name];
    const out = new Float32Array(Math.round(seconds * rate));
    let seed = 0x74696e79 + 77131 * take;
    for (const c of name) seed = Math.imul(seed ^ c.charCodeAt(0),16777619);
    function rand() {
      seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
      return (seed >>> 0) / 4294967296;
    }
    const between = (a,b) => a + rand() * (b-a);
    const scale = between(.958,1.042);
    const at = t => Math.round(t * rate);

    // Short, inharmonic modes with an optional pressure-dependent pitch bend.
    // decay is the time it takes a vibration to fall to 1/e of its amplitude.
    function mode(start,hz,decay,amp,bend=0,rise=.00045) {
      const from = at(start), end = Math.min(out.length,from+at(decay*7));
      const speed = tau * hz * scale / rate;
      const loss = Math.exp(-1 / (decay * rate));
      const settle = Math.exp(-1 / (decay * rate * .64));
      const attack = 1 / (rise*rate);
      let phase=0;
      for (let i=from;i<end;i++) {
        phase += speed * (1+bend);
        out[i] += Math.sin(phase) * amp * Math.min(1,(i-from)*attack);
        bend *= settle;
        amp *= loss;
      }
    }

    // A difference of two one-pole filters. Normalize the noise variance so that
    // the creases of a letter can be bright without drowning out the wooden desk.
    function rub(start,length,low,high,amp,attack=.1,roughness=0) {
      const from=at(start), count=at(length), end=Math.min(out.length,from+count);
      const a=Math.exp(-tau*low*scale/rate), b=Math.exp(-tau*high*scale/rate);
      const variance=(1-a)/(1+a)+(1-b)/(1+b)-2*(1-a)*(1-b)/(1-a*b);
      const gain=amp/Math.sqrt(variance/3);
      const peak=Math.max(1,count*attack);
      let lo=0,hi=0,grain=1,dg=0;
      for (let i=from;i<end;i++) {
        const n=i-from, x=rand()*2-1;
        lo = a*lo+(1-a)*x;
        hi = b*hi+(1-b)*x;
        if (roughness && n%84===0) dg=(1+roughness*(rand()*2-1)-grain)/84;
        grain+=dg;
        const env=n<peak ? n/peak : (count-n)/(count-peak);
        out[i] += (hi-lo)*gain*env*env*grain;
      }
    }

    function wood(t,weight,force) {
      rub(t,.026,490,3050,.14*force,.035);
      rub(t+.001,.081,65,470,.135*force,.055);
      mode(t,172*weight,.021,.43*force,.21);
      mode(t,289*weight,.013,.26*force,-.06);
      mode(t,477*weight,.009,.17*force);
      mode(t,926*weight,.005,.15*force);
      mode(t,1547*weight,.003,.10*force);
    }

    function metal(t,size,amp,tail=.026) {
      rub(t,.013,1500,7200,.11*amp,.04);
      mode(t,1373*size,tail,.21*amp);
      mode(t+.0006,1411*size,tail*.66,.092*amp);
      mode(t,2636*size,tail*.53,.11*amp);
      mode(t,3918*size,tail*.27,.06*amp);
    }

    function paper(t,len,amp) {
      rub(t,len,510,2550,.078*amp,.39,.85);
      rub(t+len*.12,len*.78,2150,6100,.032*amp,.41,.7);
      rub(t+len*.44,len*.55,150,1100,.111*amp,.23,.6);
      for(let i=0;i<16;i++) {
        const p=between(.04,.89);
        rub(t+p*len,between(.003,.020),1000,between(2200,5500),
          amp*between(.015,.069)*Math.sin(Math.PI*p),.12);
      }
      rub(t+len*.77,len*.19,420,2900,.068*amp,.06);
    }

    function stamp(amp) {
      // Handle, compressed rubber, the slab, then the lip lifting off the paper.
      wood(.001,.99,amp);
      rub(0,.018,950,6100,.11*amp,.03);
      mode(.004,112,.023,.22*amp,.42);
      rub(.012,.042,120,850,.115*amp,.09);
      const release=between(.059,.081);
      rub(release,.061,630,2450,.055*amp,.16,.51);
      mode(release+.002,513,.007,.076*amp,-.48);
      rub(release+.009,.024,260,1100,.063*amp,.09);
    }

    function flight(t,amp) {
      rub(t,.24,130,830,.16*amp,.4,.31);
      rub(t+.039,.213,750,3900,.075*amp,.28,.28);
      paper(t+.055,.125,amp*.78);
    }

    function coins(t,amp) {
      for(const [dt,size,f] of [[0,1,.84],[.033,.83,.63],[.046,1,.31],[.099,.87,.45],[.127,.87,.15]]) {
        metal(t+dt,size,amp*f,.018);
        wood(t+dt,2.1,amp*f*.24);
      }
    }

    function drop(t,amp,size) {
      rub(t,.018,1200,6100,.064*amp,.04);
      mode(t,1040*size,.014,.34*amp,-.64);
      mode(t+.002,1780*size,.009,.12*amp,-.57);
      rub(t+.003,.037,260,1360,.038*amp,.08);
    }

    function slide(t,len,amp) {
      rub(t,len,90,600,.15*amp,.27,.86);
      rub(t,len,610,2300,.051*amp,.54,.65);
      for(let i=0;i<9;i++) wood(t+len*between(.07,.87),between(.7,1.4),.065*amp);
    }

    switch(name) {
      case 'stamp': case 'hit': case 'express':
        stamp(1);
        if(name!=='stamp') {
          metal(.032,1.19,.69,.039);
          metal(.043,1.34,.29,.019);
        }
        if(name==='express') flight(.071,1.08);
        break;
      case 'partner':
        // Two pairs of padded pawfalls, a loose collar tag and a mailbag.
        for(const [t,f] of [[0,.87],[.057,.51],[.168,.96],[.219,.52]]) {
          wood(t,between(.80,1.17),f*.62);
          rub(t,.056,110,740,.12*f,.13);
        }
        metal(.069,1.33,.51,.021);
        metal(.084,1.1,.38,.018);
        metal(.222,1.24,.36,.023);
        flight(.206,.59);
        break;
      case 'checkpoint':
        paper(0,.214,1);
        wood(.13,1.67,.41);
        metal(.136,.65,.42,.024);
        wood(.176,1.55,.17);
        break;
      case 'complete':
        stamp(.83);
        paper(.047,.24,.91);
        wood(.156,1.5,.43);
        // Spring plunger hitting a small counter bell, with its case resonance.
        metal(.163,.86,1.02,.104);
        mode(.164,1175,.114,.103);
        mode(.165,3207,.043,.081);
        mode(.163,4678,.022,.047);
        rub(.19,.38,620,2700,.019,.12,.72);
        break;
      case 'reward':
        paper(0,.245,.98);
        coins(.108,.76);
        rub(.18,.262,125,1340,.112,.22,.6);
        wood(.273,.94,.54);
        break;
      case 'ink':
        wood(.001,1.9,.57);
        metal(.007,.93,.27,.015);
        rub(.046,.145,340,1680,.17,.44,.62);
        mode(.114,380,.015,.205,-.55);
        wood(.139,.81,.54);
        break;
      case 'bike': {
        rub(0,.378,190,1240,.07,.18,.4);
        let t=.001;
        for (let i=0;i<11;i++) {
          const f=(1-i/12)*between(.8,1.12);
          metal(t,between(1.1,1.21),f*.62,.008);
          wood(t,2.5,f*.23);
          t+=.016+i*.0029;
        }
        break;
      }
      case 'purchase': coins(0,1); break;
      case 'album':
        wood(.001,1.27,.34);
        rub(.009,.23,190,1310,.089,.36,.91);
        paper(.054,.23,.9);
        paper(.099,.205,.72);
        wood(.244,.81,.53);
        break;
      case 'page': paper(.001,.221,1); break;
      case 'envelope':
        rub(.001,.12,1350,5800,.066,.52,.88);
        for(let i=0;i<12;i++) rub(.012+rand()*.075,.009,770,4500,between(.03,.09),.07);
        mode(.08,610,.006,.1,-.5);
        paper(.09,.267,1.24);
        break;
      case 'drawer':
        wood(0,1.4,.4);
        slide(.018,.273,1);
        wood(.247,.72,.84);
        wood(.286,1.48,.18);
        metal(.293,1.26,.18,.025);
        break;
      case 'shut':
        slide(.001,.149,1);
        wood(.12,.8,.91);
        wood(.14,1.21,.28);
        break;
      case 'pin':
        rub(0,.049,1270,4100,.114,.28);
        wood(.022,2.82,.4);
        metal(.024,1.34,.37,.012);
        break;
      case 'peek':
        paper(.002,.144,.85);
        rub(.015,.105,760,3300,.08,.62,.96);
        mode(.092,705,.011,.23,-.68);
        metal(.115,1.42,.34,.026);
        break;
      case 'secret':
        wood(0,2,.41);
        metal(.017,1.12,.68,.046);
        paper(.057,.35,.91);
        metal(.16,1.19,.41,.058);
        break;
      case 'map':
        paper(.001,.27,.97);
        paper(.104,.35,.87);
        rub(.271,.184,130,920,.13,.3,.5);
        break;
      case 'deep':
        rub(.002,.61,80,510,.056,.38,.73);
        for(const [t,a,s] of [[.03,.72,.61],[.079,.32,.86],[.132,.17,1.23],[.225,.84,.45],[.289,.38,.69],[.453,.35,.84],[.512,.2,1.36]])
          drop(t+rand()*.014,a,s);
        break;
      case 'dew':
        rub(0,.242,720,3980,.044,.38,.73);
        drop(.104,1,1.16);
        drop(.156,.24,1.57);
        rub(.217,.24,410,2350,.04,.18,.8);
        break;
      case 'ice':
        rub(.006,.69,515,3440,.075,.21,.36);
        rub(.01,.47,145,820,.089,.46,.47);
        for(const [t,a] of [[0,.75],[.047,.51],[.231,.56],[.272,.41],[.423,.26],[.46,.19]]) {
          wood(t,1.42,a*.66);
          metal(t+.001,.72,a*.78,.023);
        }
        break;
      case 'cloud':
        rub(0,.622,114,720,.109,.35,.34);
        for(const [t,a] of [[.01,.86],[.139,.73],[.255,.53],[.363,.36]]) {
          rub(t,.131,175,910,.22*a,.28,.35);
          rub(t+.011,.115,1160,5700,.094*a,.49,.74);
        }
        break;
      case 'rain':
        rub(.001,.777,960,5500,.038,.36,.5);
        for(let i=0;i<31;i++) {
          const t=rand()*.66, f=between(.13,.65)*Math.sin(Math.PI*t/.72);
          rub(t,.037,980,5550,.12*f,.04);
          mode(t,between(485,1760),.007,.27*f,-.41);
        }
        drop(.058,.38,.86);
        rub(.083,.155,480,1950,.056,.4,.79);
        drop(.379,.46,.71);
        break;
    }

    // Short early reflections; leave space for the next button press.
    const taps = [at(.0083),at(.0147),at(.0249)];
    let energy=0, peakEnergy=0, prev=0, hp=0;
    const windowSize=at(.05);
    for (let i=0;i<out.length;i++) {
      const x=out[i]+.084*(out[i-taps[0]]||0)-.064*(out[i-taps[1]]||0)+.045*(out[i-taps[2]]||0);
      hp=x-prev+.986*hp;
      prev=x;
      out[i]=hp;
      energy+=hp*hp - (i>=windowSize ? out[i-windowSize]**2 : 0);
      peakEnergy=Math.max(energy,peakEnergy);
    }
    const gain=level*Math.sqrt(windowSize/Math.max(1e-9,peakEnergy));
    for(let i=0;i<out.length;i++) {
      const fade = Math.min(1, i/6, (out.length-1-i)/at(.012));
      out[i]=.74*Math.tanh(out[i]*gain/.74)*fade;
    }
    return out;
  }
  return {rate,clips,render};
})();
