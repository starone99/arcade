// Exercise the normal UI with a deterministic, accelerated animation clock.
() => {
  let now=10,upgrade=0,forks=0;
  const directions=['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'];
  for(let frame=0;frame<60*240;frame++){
    if(frame%60===0){
      for(const code of directions)window.dispatchEvent(new KeyboardEvent('keyup',{code}));
      const code=directions[Math.floor(frame/60)%4];
      window.dispatchEvent(new KeyboardEvent('keydown',{code}));
    }
    window.tick(now+=1000/60);
    const title=document.querySelector('#panel:not([hidden]) h2')?.textContent;
    const buttons=document.querySelectorAll('#choices button');
    if(title==='친구 선택')buttons[upgrade++%3].click();
    if(title==='기념품 선택')buttons[0].click();
    if(title==='다음 산책길')buttons[++forks%3].click();
    if(title==='다시 한 번, 멍!')throw Error('Expedition ended before Ogu');
    if(title==='“나 이제 일어나도 돼?”')return {forks,seconds:frame/60};
  }
  throw Error('Expedition exceeded four simulated minutes');
}
