// Exercise the normal UI with a deterministic, accelerated animation clock.
() => {
  let now=10,upgrade=0,forks=0,boss='',losses=0;
  const directions=['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'];
  for(let frame=0;frame<60*900;frame++){
    if(frame%60===0){
      for(const code of directions)window.dispatchEvent(new KeyboardEvent('keyup',{code}));
      const code=directions[Math.floor(frame/60)%4];
      window.dispatchEvent(new KeyboardEvent('keydown',{code}));
    }
    window.tick(now+=1000/60);
    const goal=document.querySelector('#objective').textContent;
    if(goal.startsWith('최종 보스 · '))boss=goal.split(' · ')[1];
    if(frame%90===0 && !document.querySelector('#dash').disabled)document.querySelector('#dash').click();
    window.auditLayout?.();
    const title=document.querySelector('#panel:not([hidden]) h2')?.textContent;
    if(boss && document.querySelector('#pause').hidden && document.querySelector('#panel').hidden){
      const role=document.querySelector('select[aria-label="플레이 캐릭터"]')?.value||'0';
      const saved=Number(localStorage.getItem('arcade.duo.roster.v1'));
      if(saved<Math.min(2,Number(role)+1))throw Error('Missing unlock before ending dialogue');
    }
    const buttons=document.querySelectorAll('#choices button');
    if(['전사 수련','마법 수련','친구 선택'].includes(title))buttons[upgrade++%3].click();
    if(title==='기념품 선택')throw Error('Unexpected loot selection');
    if(title==='다음 산책길')buttons[++forks%3].click();
    if(title==='다시 한 번, 멍!'){
      if(++losses>6)throw Error('Expedition did not clear after practice');
      if(!Number(localStorage.getItem('arcade.duo.roster.v1')) && Number(localStorage.getItem('arcade.duo.retrieverPractice.v1'))!==Math.min(losses,5))throw Error('Practice not saved');
      forks=0;boss='';buttons[buttons.length-1].click();
    }
    if(title?.startsWith('오구　')||title?.startsWith('리트리버　'))return {forks,boss,losses,seconds:frame/60};
  }
  throw Error('Expedition exceeded four simulated minutes');
}
