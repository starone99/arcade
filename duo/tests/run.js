// Exercise the normal UI with a deterministic, accelerated animation clock.
() => {
  let now=10,upgrade=0,forks=0,boss='',losses=0;
  const directions=['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'];
  const combo=document.querySelector('#dash').textContent.includes('보내기');
  for(let frame=0;frame<60*900;frame++){
    const turnFrames=boss && combo?420:60;
    if(frame%turnFrames===0){
      for(const code of directions)window.dispatchEvent(new KeyboardEvent('keyup',{code}));
      const code=directions[Math.floor(frame/turnFrames)%4];
      window.dispatchEvent(new KeyboardEvent('keydown',{code}));
    }
    window.tick(now+=1000/60);
    const goal=document.querySelector('#objective').textContent;
    if(goal.startsWith('최종 보스 · '))boss=goal.split(' · ')[1];
    if(!(combo && boss) && frame%90===0 && !document.querySelector('#dash').disabled)document.querySelector('#dash').click();
    window.auditLayout?.();
    const title=document.querySelector('#panel:not([hidden]) h2')?.textContent;
    if(boss && document.querySelector('#pause').hidden && document.querySelector('#panel').hidden){
      const role=document.querySelector('select[aria-label="플레이 캐릭터"]')?.value||'0';
      const saved=Number(localStorage.getItem('arcade.duo.roster.v1'));
      if(saved<Math.min(2,Number(role)+1))throw Error('Missing unlock before ending dialogue');
    }
    const buttons=document.querySelectorAll('#choices button');
    if(['전사 수련','마법 수련','친구 선택'].includes(title)){
      const priorities=['대장 사냥','폭풍 검진','쌍둥이 폭풍','쾌속 검술','묵직한 검날','긴 칼날','찌릿한 목줄'];
      const cards=Array.from(buttons);
      const preferred=priorities.map(name=>cards.find(card=>card.textContent.startsWith(name))).find(Boolean);
      (preferred||buttons[upgrade++%3]).click();
    }
    if(title==='기념품 선택')throw Error('Unexpected loot selection');
    if(title==='다음 산책길')buttons[++forks%3].click();
    if(title==='다시 한 번, 멍!'){
      if(++losses>6)throw Error('Expedition did not clear after practice');
      if(!Number(localStorage.getItem('arcade.duo.roster.v1')) && Number(localStorage.getItem('arcade.duo.retrieverPractice.v1'))!==Math.min(losses,5))throw Error('Practice not saved');
      const prepare=Array.from(buttons).find(button=>button.textContent==='산책 준비');
      if(prepare){
        prepare.click();
        const buy=document.querySelector('#buy');
        while(buy.getClientRects().length && !buy.disabled)buy.click();
        document.querySelector('#book form button').click();
      }
      forks=0;boss='';buttons[buttons.length-1].click();
    }
    if(title?.startsWith('오구　')||title?.startsWith('리트리버　'))return {forks,boss,losses,seconds:frame/60};
  }
  throw Error('Expedition exceeded four simulated minutes');
}
