'use strict';

// The chart is its own book. It never changes the mainland's mailbox,
// favorites, reading position or unread flags.
let chartScroll = 0, deepIndex = 0;
function illuminate() {
  motion('#lights', [{filter:'brightness(1)'},{filter:'brightness(1.8) drop-shadow(0 0 8px #ffda76)', offset:.25},{filter:'brightness(1)'}],900);
  motion('#diveTrack .deepFriend', [{transform:'translateY(0)'},{transform:'translateY(-6px) rotate(-10deg)'},{transform:'translateY(0)'}],560);
}

const allRegions = [1,2,3,4,5];
let bookArea = 1;
let ticketArea = 1;
const letterTotal = () => allRegions.reduce((n,r) => n + unlockedRegion(game,r),0);

function atSea(el, index, r = regionOf(game)) {
  const sea = r===1;
  el.dataset.area = landscapes[r].id;
  el.dataset.deep = sea ? Math.floor(index / 4) : 'land';
  const x = sea ? index%2 * 100 : index%4 * 100/3;
  el.style.backgroundPosition = x + '% ' + ((sea ? index%4 : index) < (sea ? 2 : 4) ? '0%' : '100%');
  if (el.id==='scene') el.style.setProperty('--seascape',el.style.backgroundPosition);
}

function deepIcon(el, index, r = 1) {
  el.dataset.area = landscapes[r].id;
  const gift = el.classList.contains('deepGift') && r>1;
  const row = Math.floor(index / 4) + (gift && r%2 ? 2 : 0);
  el.style.backgroundPosition = index%4*100/3 + '% ' + row*100/(gift ? 3 : 1) + '%';
}

function renderDepth(done) {
  const scene = $('scene');
  const r = regionOf(game);
  document.body.classList.toggle('diving',game.dive);
  document.body.dataset.land = r ? landscapes[r].id : '';
  $('diveTrack').hidden = !game.dive;
  if (!game.dive) {
    if (scene.hasAttribute('data-deep')) {
      delete scene.dataset.deep;
      delete scene.dataset.area;
      scene.style.removeProperty('background-position');
      scene.style.removeProperty('--seascape');
      scene.classList.remove('lit');
    }
    return;
  }
  const index = diveLeg(game);
  const letter = regionLetters(r)[index];
  const area = landscapes[r];
  delete scene.dataset.sky;
  atSea(scene,index,r);
  scene.classList.toggle('lit',done);
  deepIcon($('diveTrack').querySelector('i'),index,r);
  $('diveDepth').textContent = letter.writer + (r===1?' · ' + number(letter.depth) + ' m':'');
  const tip = r===1 ? '금빛 3연속마다 등불 +' + number(lightBonus(game)) + '통' :
    r===2 ? '함께 배달하면 이슬 +' + number(dewBonus(game))+'통' :
    r===4 ? '금빛 2연속마다 바람 +' + number(cloudBonus(game))+'통' : area.rule;
  $('diveTip').textContent = done ? (index===7 ? area.badge+' 여덟 개를 모두 모았어요' :
    area.badge+' '+(index+1)+' / 8') : tip;
  const count = index + Number(done);
  $('lights').setAttribute('aria-label',count + ' / 8');
  [...$('lights').children].forEach((light,i)=>{
    light.className = i<count ? 'burning' : i===index ? 'flicker' : '';
  });
}

function renderOceanMail() {
  const current = regionOf(game);
  const pages = current && unlockedRegion(game,current);
  const newPage = current && game.mail === target && completedRegion(game,current) <= 8;
  $('deepGuide').hidden = !canDive(game);
  $('regionGuide').hidden = !canVisit(game,2);
  $('diveLink').hidden = !newPage;
  if (newPage) $('diveLink').textContent = landscapes[current].mail + ' · ' + regionLetters(current)[pages-1].title + ' ›';
  $('diveTab').hidden = !unlockedDives(game);
  if ($('diveTab').hidden) return;
  const r = pages ? current : 1;
  const last = bookmarkOf(game,r);
  deepIcon($('diveTab').querySelector('i'),last ?? unlockedRegion(game,r)-1,r);
  const many = letterTotal()>8;
  $('diveTab').querySelector('b').textContent = many ? '다섯 지역 편지첩' : '등불해구';
  $('diveCount').textContent = many ? letterTotal()+' / 40 · '+outpostRules[r].name :
    (unlockedDives(game)===8 ? '등불을 모두 켰어요' : '해저 편지 ' + unlockedDives(game) + ' / 8') +
    (last===null ? '' : ' · ' + deepLetters[last].title);
}

function renderDiveTicket() {
  const idx = completedDives(game) % deepLetters.length;
  const letter = deepLetters[idx];
  const option = $('diveOption');
  deepIcon(option.querySelector('i'),idx);
  option.classList.toggle('invitation',completedDives(game)===0);
  $('diveDest').textContent = letter.from + ' · ' + number(letter.depth) + ' m';
  $('divePrize').textContent = completedDives(game)===0 ? '새 항로' : '우표 ' + divePayout(completedDives(game)) + '장';
}

function showRegionChoice(r) {
  const n = completedRegion(game,r);
  const letter = regionLetters(r)[n%8];
  $('regionRoute').value = routes.length + r;
  $('regionOption').dataset.area = landscapes[r].id;
  deepIcon($('regionOption').querySelector('i'),n%8,r);
  $('regionName').textContent = outpostRules[r].name;
  const name = document.createElement('small');
  name.textContent = letter.from + ' · ' + (n%8+1) + '/8';
  $('regionName').append(name);
  $('regionPrize').textContent = '우표 '+regionPayout(r,n)+'장';
}

function openRegionMap() {
  if (!ownsShift || game.mail !== target || !canVisit(game,2)) return;
  const grid = $('mapGrid');
  grid.replaceChildren();
  const chosen = selectedRoute() - routes.length;
  for (const r of allRegions) {
    const index = completedRegion(game,r)%8;
    const pages = unlockedRegion(game,r);
    const destination = regionLetters(r)[index];
    const ticket = document.createElement('button');
    ticket.type='button';
    ticket.dataset.region = r;
    ticket.dataset.area = landscapes[r].id;
    ticket.setAttribute('aria-pressed',String(chosen===r));
    const view = document.createElement('i');
    view.className='underwater';
    atSea(view,index,r);
    const friend = document.createElement('i');
    friend.className = 'deepFriend';
    deepIcon(friend,index,r);
    view.append(friend);
    const copy = document.createElement('span');
    const title = document.createElement('b');
    title.textContent = outpostRules[r].name;
    const tally = document.createElement('small');
    tally.textContent = pages===8 ? '✓ 8 / 8' : pages+' / 8';
    const place = document.createElement('strong');
    place.textContent = destination.from+'  ›';
    const tip = document.createElement('span');
    tip.textContent = landscapes[r].rule;
    copy.append(title,tally,place,tip);
    ticket.append(view,copy);
    ticket.onclick = () => {
      if (!ownsShift || !canVisit(game,r) || game.mail!==target) return;
      ticketArea = r;
      if (r!==1) showRegionChoice(r);
      const choice = r===1 ? $('dive') : $('regionRoute');
      choice.checked = true;
      $('moreRoutes').setAttribute('aria-expanded','false');
      showRoutes();
      updateDeparture();
      $('mapDialog').close();
      choice.focus({preventScroll:true});
      $('tourDetail').scrollIntoView({block:'nearest'});
      postSound.play('page');
    };
    grid.append(ticket);
  }
  $('mapIntro').textContent = '지역을 고른 뒤 우표로 강화하면 출발해요.  ·  '+letterTotal()+' / 40통';
  $('mapEnding').hidden = letterTotal()!==40;
  $('mapEnding').textContent = '다섯 지역의 편지를 모두 모았어요. 우표첩에서 약속 다섯 줄을 찾아보세요.';
  openDeskPanel($('mapDialog'));
  postSound.play('map');
}

function enterSeaBook() {
  $('albumIndex').hidden = $('postcard').hidden = $('drawer').hidden = true;
  $('deepBook').hidden = false;
  $('stampBook').setAttribute('aria-labelledby','deepTitle');
}

function drawChart(returning = false) {
  enterSeaBook();
  const r = bookArea;
  const area = landscapes[r];
  $('deepBook').dataset.area = area.id;
  $('deepBack').textContent = '‹ 우표첩';
  $('deepTitle').textContent = outpostRules[r].name;
  $('deepReader').hidden = true;
  $('deepChart').hidden = false;
  const pages = unlockedRegion(game,r);
  const selector = $('bookRegion');
  selector.replaceChildren();
  for (const id of allRegions) {
    const count = unlockedRegion(game,id);
    if (count) selector.add(new Option(outpostRules[id].name+'  '+count+'/8',id,false,id===r));
  }
  selector.hidden = selector.options.length<2;
  $('deepIntro').textContent = pages===8 ? area.end : area.intro;
  $('secret').hidden = pages!==8;
  $('secret').setAttribute('aria-expanded','false');
  $('promise').hidden = true;
  const list = $('deepList');
  list.replaceChildren();
  regionLetters(r).forEach((letter,i)=>{
    const button = document.createElement('button');
    button.dataset.index = i;
    button.disabled = i >= pages;
    const portrait = document.createElement('i');
    portrait.setAttribute('aria-hidden','true');
    if (!button.disabled) {
      portrait.className = 'deepFriend';
      deepIcon(portrait,i,r);
      button.onclick = () => readDive(i);
      if (i === bookmarkOf(game,r)) button.setAttribute('aria-current','page');
    }
    const title = document.createElement('b');
    title.textContent = button.disabled ? letter.from : letter.title;
    const caption = document.createElement('small');
    caption.textContent = (r===1 ? number(letter.depth)+' m' : (i+1)+'번째') + (button.disabled ? ' · 배달 전' : ' · '+letter.writer);
    button.append(portrait,title,caption);
    list.append(button);
  });
  $('stampBook').scrollTop = returning ? chartScroll : 0;
  if (returning) list.children[deepIndex]?.focus();
  else $('deepBack').focus({preventScroll:true});
  postSound.play('page');
}

function readDive(index) {
  const r = bookArea;
  const total = unlockedRegion(game,r);
  if (index<0 || index>=total) return;
  const opening = $('deepBook').hidden || $('deepReader').hidden;
  if (!$('deepChart').hidden && !$('deepBook').hidden) chartScroll = $('stampBook').scrollTop;
  enterSeaBook();
  $('deepBook').dataset.area = landscapes[r].id;
  $('bookRegion').hidden = true;
  deepIndex = index;
  const letter = regionLetters(r)[index];
  $('deepBack').textContent = r===1 ? '‹ 해구 지도' : '‹ '+outpostRules[r].name;
  $('deepChart').hidden = true;
  $('deepReader').hidden = false;
  $('deepTitle').textContent = letter.title;
  atSea($('deepView'),index,r);
  deepIcon($('deepView').querySelector('i'),index,r);
  $('deepPlace').textContent = letter.from + (r===1 ? ' · 수심 ' + number(letter.depth)+' m' : ' · '+letter.writer);
  $('deepTo').textContent = letter.to;
  $('deepBody').textContent = letter.body;
  $('deepSign').textContent = '― ' + letter.sign;
  deepIcon($('deepPeek').querySelector('i'),index,r);
  $('giftName').textContent = letter.name;
  $('giftAction').textContent = letter.action;
  $('deepPeek').setAttribute('aria-expanded','false');
  $('deepTrace').hidden = true;
  $('deepTale').textContent = letter.tale;
  $('deepClue').textContent = letter.trace;
  $('deepPage').textContent = (index+1) + ' / ' + total;
  $('deepNav').hidden = total===1;
  $('deepPrev').disabled = !index;
  $('deepNext').disabled = index+1===total;
  if (ownsShift && bookmarkOf(game,r)!==index && markRegion(game,r,index)) {
    save();
    renderOceanMail();
  }
  if (!document.activeElement.closest('#deepNav')) $('deepBack').focus({preventScroll:true});
  $('stampBook').scrollTop = 0;
  postSound.play(opening ? 'envelope' : 'page');
}

function setupDepths() {
  for (let i=0;i<8;i++) $('lights').append(document.createElement('i'));
  $('diveLink').onclick = openAlbum;
  $('diveTab').onclick = () => {
    bookArea = regionOf(game) && unlockedRegion(game) ? regionOf(game) : 1;
    chartScroll = 0;
    drawChart();
  };
  $('bookRegion').onchange = event => {
    bookArea = Number(event.target.value);
    chartScroll = 0;
    drawChart();
    $('bookRegion').focus({preventScroll:true});
  };
  $('openMap').onclick = openRegionMap;
  $('deepBack').onclick = () => {
    if (!$('deepReader').hidden) return drawChart(true);
    showIndex();
    $('stampBook').scrollTop = 0;
    $('diveTab').focus();
    postSound.play('page');
  };
  $('deepPeek').onclick = () => {
    const opening = $('deepTrace').hidden;
    $('deepTrace').hidden = !opening;
    $('deepPeek').setAttribute('aria-expanded',String(opening));
    if (opening) $('deepTrace').scrollIntoView({block:'nearest'});
    postSound.play(opening ? landscapes[bookArea].id : 'page');
  };
  $('deepPrev').onclick = () => readDive(deepIndex-1);
  $('deepNext').onclick = () => readDive(deepIndex+1);
  $('deepBook').onkeydown = event => {
    if (event.altKey || event.metaKey || event.ctrlKey || $('deepReader').hidden) return;
    if (event.key==='ArrowRight' || event.key==='ArrowLeft') {
      event.preventDefault();
      readDive(deepIndex + (event.key==='ArrowRight' ? 1 : -1));
    }
  };
  $('secret').onclick = () => {
    $('promise').textContent = regionPromise(bookArea);
    $('promise').hidden = !$('promise').hidden;
    $('secret').setAttribute('aria-expanded',String(!$('promise').hidden));
    if (!$('promise').hidden) $('promise').scrollIntoView({block:'nearest'});
    postSound.play($('promise').hidden ? 'page' : 'secret');
  };
}
