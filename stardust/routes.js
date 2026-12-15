'use strict';

const number = value => value.toLocaleString('ko-KR');
const stopIds = ['bakery', 'observatory', 'lighthouse'];
const secondsLabel = ms => {
  const seconds = Math.max(.1, Math.ceil(ms / 100) / 10);
  if (seconds < 60) return seconds.toFixed(1) + '초';
  const minutes = Math.floor(seconds / 60 % 60);
  const rest = Math.floor(seconds % 60);
  if (seconds >= 3600) return Math.floor(seconds / 3600) + '시간' + (minutes ? ' ' + minutes + '분' : '');
  return minutes + '분' + (rest ? ' ' + rest + '초' : '');
};

function setPicture(element, index) {
  element.classList.remove('seaStop');
  if (element.dataset.tile === String(index)) return;
  element.dataset.tile = index;
  const sheet = index < 3 ? 0 : index < 12 ? 1 : index < 21 ? 2 : 3;
  const tile = index - [0,3,12,21][sheet];
  const columns = sheet === 0 ? 2 : 3;
  const rows = sheet === 3 ? 4 : columns;
  element.dataset.sheet = sheet;
  element.style.backgroundPosition = (tile % columns) * 100 / (columns - 1) + '% ' +
    Math.floor(tile / columns) * 100 / (rows - 1) + '%';
}

const starTile = (stars, stop) => 12 + (stars % starTrips.length) * 3 + stop;
const storyTile = page => starTile(page, 2 - rounds(page));
const nextStory = () => Math.min((game.storyPage ?? -1) + 1, unlockedStories(game) - 1);

function setDiaryArt(element, entry) {
  element.style.backgroundPosition = (entry % 2 ? 'right' : 'left') + ' ' + Math.floor(entry / 2) * 50 + '%';
}

function renderStars(done) {
  $('constellation').hidden = !game.tour;
  if (!game.tour) return;
  const order = game.stars % starTrips.length;
  const count = order + Number(done);
  const nodes = [...$('skyDots').children];
  const line = nodes.slice(0, count);
  if (count === nodes.length) line.push(nodes[3]);
  $('skyPath').setAttribute('points', line.map(dot => dot.getAttribute('cx') + ',' + dot.getAttribute('cy')).join(' '));
  nodes.forEach((node, i) => {
    node.classList.toggle('lit', i < count);
    node.classList.toggle('current', i === order && !done);
  });
  const full = count === nodes.length;
  $('skyTitle').textContent = full ? '북두칠성 완성!' : '별자리 배달 · ' + (order + 1) + ' / 7';
  $('skyPerk').textContent = full ? '매 근무 첫 도장이 금빛으로 시작해요' : done
    ? '북두칠성까지 별 ' + (nodes.length - count) + '개 남았어요' : perk(game).effect;
}

function renderStops() {
  const leg = legOf(game);
  const route = routeOf(game);
  const done = game.mail === target;
  renderStars(done);
  const scene = done ? 'dawn' : String(game.route);
  if ($('scene').dataset.route !== scene) $('scene').dataset.route = scene;
  renderDepth(done);
  if (game.tour) {
    const view = done ? 7 : game.stars % starTrips.length;
    $('scene').dataset.sky = Math.floor(view / 4);
    $('scene').style.backgroundPosition = (view % 2 ? 'right' : 'left') + (view % 4 < 2 ? ' top' : ' bottom');
  } else if ($('scene').hasAttribute('data-sky')) {
    delete $('scene').dataset.sky;
    $('scene').style.removeProperty('background-position');
  }
  $('place').textContent = done ? (regionOf(game)===1 ? '등불을 켰어요' : game.dive ? '편지 도착!' : '아침이 왔어요') : route.sign;
  $('chapter').textContent = game.dive ? route.name+' · ' + (diveLeg(game)+1) + '/8' : number(1 + game.shifts) + '일 차 · ' + (game.tour ? '별자리' : route.name);
  $('stampPrize').textContent = '우표 +' + payoutOf(game) + '장';
  $('road').max = target;
  $('road').value = game.mail;
  $('distance').textContent = number(game.mail) + ' / ' + number(target) + '통';
  const remaining = (leg + 1) * target / 3 - game.mail;
  $('distance').parentElement.classList.toggle('long', target >= 10000);
  $('goal').textContent = done ? route.stops[2] + ' 수취 완료' : route.stops[leg] + '까지 ' + number(remaining) + '통';
  stopIds.forEach((id, index) => {
    const stop = $(id);
    const threshold = (index + 1) * target / 3;
    const arrived = game.mail >= threshold;
    const status = arrived ? 'arrived' : index === leg ? 'next' : '';
    const stopKey = route.sign + '/' + target;
    if (stop.dataset.route === stopKey && stop.className === status) return;
    stop.dataset.route = stopKey;
    stop.className = status;
    stop.querySelector('b').textContent = route.stops[index];
    const picture = stop.querySelector('i');
    if (game.dive) {
      picture.classList.add('seaStop');
      delete picture.dataset.tile;
      delete picture.dataset.sheet;
      picture.style.removeProperty('background-position');
      picture.dataset.stop = index;
    } else setPicture(picture, game.tour ? starTile(game.stars, index) : game.route * 3 + index);
    stop.querySelector('small').textContent = arrived
      ? (index === 2 ? '✓ 수취 완료' : '✓ 수당 +8냥')
      : number(threshold) + '통 도착';
  });
}

let albumRevision = '';
function updateAlbum(force = false) {
  const revision = [ownsShift, game.route, game.tour, game.dive, regionOf(game), game.regionVisits.join(), game.regionPages.join(), letterTotal(), completedDives(game), game.divePage, game.seal, game.wheel, completedStars(game), game.storyPage, game.favorite, game.letters.join(), game.unread.join(), game.seen.join()].join('/');
  if (!force && albumRevision === revision) return;
  albumRevision = revision;
  renderOceanMail();
  const stamps = game.seal + game.wheel;
  const unread = game.unread.length;
  const pages = availablePages(game);
  const fresh = pages.filter(entry => !game.seen.includes(entry.id));
  const nextPage = diary.find(entry => !pages.includes(entry));
  $('diaryTab').disabled = pages.length === 0;
  $('diaryTab').classList.toggle('new', fresh.length > 0);
  $('diaryCount').textContent = '동네 일기 ' + pages.length + ' / ' + diary.length + (fresh.length ? ' · 새 일기 ' + fresh.length + '장' : '');
  setDiaryArt($('diaryTab').querySelector('i'), diary.indexOf(fresh[0] || pages[0] || diary[0]));
  updateDrawerCover();
  $('diaryHint').textContent = nextPage ? nextPage.hint : '마지막 장까지 모았어요. 다시 읽어 볼까요?';
  $('newDiary').hidden = game.dive || !fresh.length;
  $('newDiary').textContent = '새 일기 ' + fresh.length + '장 보기 ›';
  const beginning = !game.shifts && !pages.length && !game.tour && !game.dive;
  $('stampCount').textContent = beginning ? '우표첩' : '기념우표첩 · ' + number(stamps) + '장';
  $('firstPost').hidden = !beginning || !!game.letters.length;
  $('diaryTab').hidden = beginning;
  $('albumIndex').querySelector('.records').hidden = !stamps;
  $('collection').hidden = beginning;
  $('sealRecord').textContent = number(game.seal) + '장 · 도장당 +' + number(game.seal * 2) + '통';
  $('wheelRecord').textContent = number(game.wheel) + '장 · 2초마다 +' + number(game.wheel) + '통';
  const stars = completedStars(game);
  const preview = nextStory();
  const offerStory = game.tour && game.mail === target && stars <= starStories.length;
  $('storyTab').hidden = preview < 0;
  $('storyGuide').hidden = !game.letters.includes('moon');
  $('storyLink').hidden = !offerStory;
  if (preview >= 0) {
    const bookmark = game.storyPage ?? 0;
    setPicture($('storyTab').querySelector('.stamp'), storyTile(bookmark));
    $('storyName').textContent = '별편지 · ' + storyBooks[rounds(bookmark)];
    $('storyHint').textContent = (game.storyPage === null ? '첫 편 읽기' : '읽던 곳') + '  ·  ' + starStories[bookmark].title;
    $('storyLink').textContent = (preview === stars-1 ? '별편지 · ' : '이어서 읽기 · ') + starStories[preview].title + ' ›';
  }
  $('skyRecord').hidden = !game.letters.includes('moon');
  $('skyRecord').textContent = rounds(stars) ? '북두칠성 ' + number(rounds(stars)) + '회 완성 · 첫 도장 금빛 확정' :
    '북두칠성 ' + stars + ' / 7 · 완성하면 첫 도장이 항상 금빛이에요.';
  $('lettersCount').textContent = game.letters.length + ' / ' + letters.length;
  $('collection').textContent = game.letters.length === letters.length
    ? '열두 통을 모두 모았어요! 다음 근무부터 8냥을 받고 시작해요.'
    : '답장 열두 통을 모으면 매 근무를 8냥으로 시작해요.';
  $('album').classList.toggle('unread', !!(unread || fresh.length));
  $('albumCount').textContent = unread ? '새 답장 ' + unread : fresh.length ? '새 일기 ' + fresh.length : number(stamps) + '장';
  $('album').setAttribute('aria-label', '우표첩 ' + number(stamps) + '장, 새 답장 ' + unread + '통, 새 일기 ' + fresh.length + '장');
  $('allRead').hidden = !ownsShift || !unread;
  $('newMail').hidden = game.dive || !unread || (offerStory && fresh.length > 0);
  $('newMail').textContent = '새 답장 ' + unread + '통 읽기 ›';
  const missing = letter => !game.letters.includes(letter.id);
  const nextLetter = letters.slice(game.route * 3, game.route * 3 + 3).find(missing) || letters.find(missing);
  $('waitingLetters').hidden = !nextLetter;
  $('nextLetter').textContent = $('firstPost').hidden ? nextLetter?.condition ?? '' : '';
  for (const letter of letters) {
    const row = $('mail-' + letter.id);
    const unlocked = !missing(letter);
    const list = $(unlocked ? 'receivedLetters' : 'lockedLetters');
    if (row.parentElement !== list) list.append(row);
    row.classList.toggle('locked', !unlocked);
    row.querySelector('button').disabled = !unlocked;
    const unreadLetter = game.unread.includes(letter.id);
    row.classList.toggle('fresh', unreadLetter);
    const heading = letter.from + (unlocked ? ' · ' + letter.writer : '');
    row.querySelector('b').textContent = heading + (unlocked ? ' ›' : '');
    row.querySelector('button').setAttribute('aria-label', (unreadLetter ? '새 답장 · ' : '') + heading +
      (unlocked ? ' 읽기' : ' · ' + letter.condition));
    row.querySelector('small').textContent = unlocked ? letter.body : letter.condition;
  }
  if ($('stampBook').open && !$('albumIndex').hidden) {
    mailbox = [...$('receivedLetters').children].map(row => Number(row.dataset.index));
  }
}

let openedFrom;
let reading = 0;
let mailbox = [];
let readingKind = '답장';
let savedScroll = 0;
function readPostcard(index) {
  if (!mailbox.length) return;
  const readingDiary = readingKind === '일기';
  const story = readingKind === '별편지';
  if (story && (index < 0 || index >= mailbox.length)) return;
  const opening = $('postcard').hidden;
  if (opening) savedScroll = $('stampBook').scrollTop;
  reading = (index + mailbox.length) % mailbox.length;
  const entry = mailbox[reading];
  const letter = story ? starStories[entry] : readingDiary ? diary[entry] : letters[entry];
  $('stampBook').setAttribute('aria-labelledby','sender');
  $('albumIndex').hidden = true;
  $('postcard').hidden = false;
  $('drawer').hidden = true;
  $('letterArt').hidden = readingDiary;
  $('diaryArt').hidden = !readingDiary;
  $(readingDiary ? 'diaryArt' : 'letterArt').append($('authorStamp'));
  showResident($('authorStamp'), letter.writer);
  $('pageNumber').hidden = !(readingDiary || story);
  if (readingDiary) {
    setDiaryArt($('diaryArt'), entry);
    $('diaryArt').setAttribute('aria-label', letter.art);
    $('pageNumber').textContent = '동네 일기 · ' + (entry === diary.length - 1 ? '마지막 장' : (entry + 1) + '장');
  } else {
    setPicture($('letterArt'), story ? storyTile(entry) : entry);
    if (story) $('pageNumber').textContent = storyBooks[rounds(entry)] + ' · ' + (entry % starTrips.length + 1) + '화';
  }
  $('sender').textContent = story ? letter.title : letter.from;
  $('postcard').dataset.ink = letter.ink || 'clay';
  $('byline').textContent = readingDiary ? letter.writer : letter.to;
  $('signOff').hidden = readingDiary;
  $('signOff').textContent = readingDiary ? '' : '― ' + letter.sign;
  $('letterBody').textContent = letter.body;
  $('inside').hidden = readingDiary;
  if (!readingDiary) setEnclosure(story ? 'star-' + entry : letter.id);
  $('letterNum').textContent = (reading + 1) + ' / ' + mailbox.length;
  $('leaf').hidden = mailbox.length < 2;
  $('storyJump').hidden = !story || mailbox.length <= starTrips.length;
  $('letterNum').hidden = !$('storyJump').hidden;
  if (!$('storyJump').hidden) {
    $('storyJump').value = String(reading);
    $('storyCaption').textContent = $('storyJump').selectedOptions[0].text;
  }
  for (const [id,dir] of [['earlier','이전'],['later','다음']]) {
    $(id).setAttribute('aria-label', dir + ' ' + readingKind);
    $(id).setAttribute('aria-disabled', String(story && reading === (id === 'earlier' ? 0 : mailbox.length - 1)));
  }
  if (ownsShift && (story ? game.storyPage !== entry : readingDiary ? !game.seen.includes(letter.id) : game.unread.includes(letter.id))) {
    if (story) game.storyPage = entry;
    else if (readingDiary) game.seen.push(letter.id);
    else game.unread = game.unread.filter(id => id !== letter.id);
    save();
    updateAlbum();
  }
  if (!document.activeElement.closest('#leaf')) $('letterList').focus({preventScroll:true});
  $('stampBook').scrollTop = 0;
  postSound.play(opening && !readingDiary ? 'envelope' : 'page');
}

function openDiary() {
  readingKind = '일기';
  mailbox = availablePages(game).map(entry => diary.indexOf(entry));
  const unread = mailbox.findIndex(index => !game.seen.includes(diary[index].id));
  readPostcard(Math.max(0, unread));
}

function openStories(resume) {
  readingKind = '별편지';
  mailbox = Array.from({length:unlockedStories(game)}, (_, i) => i);
  $('storyJump').replaceChildren();
  if (mailbox.length > starTrips.length) {
    let group;
    for (const page of mailbox) {
      if (page % starTrips.length === 0) {
        group = document.createElement('optgroup');
        group.label = storyBooks[rounds(page)];
        $('storyJump').append(group);
      }
      group.append(new Option((page % starTrips.length + 1) + '화 · ' + starStories[page].title, String(page)));
    }
  }
  readPostcard(resume ? game.storyPage ?? 0 : nextStory());
}

function showIndex() {
  $('deepBook').hidden = true;
  readingKind = '답장';
  $('stampBook').setAttribute('aria-labelledby', 'stampCount');
  $('albumIndex').hidden = false;
  $('postcard').hidden = true;
  $('drawer').hidden = true;
  updateAlbum(true);
  const list = $('receivedLetters');
  const rank = row => game.unread.includes(row.id.slice(5)) ? 0 : 1;
  const rows = [...list.children].sort((a, b) => rank(a) - rank(b) || a.dataset.index - b.dataset.index);
  list.append(...rows);
  mailbox = rows.map(row => Number(row.dataset.index));
}

function openAlbum(event) {
  clearReservation();
  openedFrom = event.currentTarget;
  $('waitingLetters').open = false;
  $('friendBook').open = false;
  showIndex();
  $('stampBook').showModal();
  $('stampBook').scrollTop = 0;
  postSound.unlock();
  if (openedFrom === $('newMail')) readPostcard(0);
  else if (openedFrom === $('diveLink')) { chartScroll=0; bookArea=regionOf(game); readDive(unlockedRegion(game,bookArea)-1); }
  else if (openedFrom === $('newDiary')) openDiary();
  else if (openedFrom === $('storyLink')) openStories(false);
  else postSound.play('album');
}

function setupDesk() {
  setupDepths();
  setupDrawer();
  letters.forEach((letter, index) => {
    const row = document.createElement('li');
    row.id = 'mail-' + letter.id;
    row.dataset.index = index;
    const picture = document.createElement('i');
    picture.className = 'stamp';
    setPicture(picture, index);
    const resident = document.createElement('i');
    resident.className = 'resident';
    resident.setAttribute('aria-hidden', 'true');
    showResident(resident, letter.writer);
    const button = document.createElement('button');
    const copy = document.createElement('span');
    copy.append(document.createElement('b'), document.createElement('small'));
    button.append(picture, resident, copy);
    button.onclick = () => readPostcard(mailbox.indexOf(index));
    row.append(button);
    $('lockedLetters').append(row);
  });
  routes.forEach((route, index) => {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'nextRoute';
    input.value = index;
    const picture = document.createElement('i');
    picture.className = 'stamp';
    setPicture(picture, index * 3 + 2);
    const prize = document.createElement('span');
    prize.textContent = '완주 시 ' + route.payout + '장';
    label.append(input, picture, route.name + ' · ' + number(route.target) + '통', prize);
    $('tourOption').before(label);
  });
  $('routes').onchange = updateDeparture;
  $('moreRoutes').onclick = () => {
    $('moreRoutes').setAttribute('aria-expanded', String($('moreRoutes').getAttribute('aria-expanded') !== 'true'));
    showRoutes();
  };
  $('share').onclick = () => {
    if (!ownsShift || game.mail !== target || payoutOf(game) < 2) return;
    setAllocation($('allocation').hidden);
  };
  $('slices').oninput = updateAllocation;
  $('album').onclick = openAlbum;
  $('newMail').onclick = openAlbum;
  $('newDiary').onclick = openAlbum;
  $('storyLink').onclick = openAlbum;
  $('storyTab').onclick = () => openStories(true);
  $('storyJump').onchange = event => readPostcard(Number(event.target.value));
  $('diaryTab').onclick = openDiary;
  $('letterList').onclick = () => {
    const last = readingKind === '일기' ? $('diaryTab') : readingKind === '별편지' ? $('storyTab') :
      $('mail-' + letters[mailbox[reading]].id).querySelector('button');
    showIndex();
    $('stampBook').scrollTop = savedScroll;
    last.focus();
    postSound.play('page');
  };
  $('earlier').onclick = () => readPostcard(reading - 1);
  $('later').onclick = () => readPostcard(reading + 1);
  $('stampBook').onkeydown = event => {
    if (!$('drawer').hidden) return handleDrawerKey(event);
    if ($('postcard').hidden || event.target === $('storyJump') || mailbox.length < 2 || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    readPostcard(reading + (event.key === 'ArrowRight' ? 1 : -1));
  };
  $('allRead').onclick = () => {
    if (!ownsShift) return;
    game.unread = [];
    save();
    showIndex();
    $('stampBook').querySelector('form button').focus();
  };
  $('stampBook').onclose = () => {
    updateAlbum(true);
    if (openedFrom?.hidden && !$('reward').hidden) $('finishTitle').focus({preventScroll:true});
  };
  $('guide').onclick = () => openDeskPanel($('help'));
  $('settingsButton').onclick = () => {
    prepareBackups();
    refreshReset();
    openDeskPanel($('settings'));
  };
  for (const id of ['slow','assist']) {
    const setting = 'arcade.moonpost.' + id;
    const input = $(id);
    try { input.checked = localStorage.getItem(setting) === 'on'; } catch {}
    input.onchange = () => {
      try { localStorage.setItem(setting, input.checked ? 'on' : 'off'); } catch {}
      clearReservation();
      renderCastLabel();
      firstDelivery(game.mail >= target);
    };
    window.addEventListener('storage', event => {
      if (event.key !== setting && event.key !== null) return;
      input.checked = event.newValue === 'on';
      clearReservation();
      renderCastLabel();
    });
  }
}

let lastReward = '';
function setAllocation(visible) {
  $('allocation').hidden = !visible;
  $('single').hidden = visible;
  $('share').textContent = visible ? '몰아 쓰기' : '나눠 쓰기';
  $('share').setAttribute('aria-expanded', String(visible));
}

const selectedRoute = () => Number($('routes').querySelector('input:checked')?.value ?? game.route);
const firstLabel = preview => '첫 금빛 +' + number(preview.firstGold) + '통';
const idleLabel = preview => preview.idleTime === null ? '자동 1년 이상' :
  '자동 완주 ' + secondsLabel(preview.idleTime).replace('.0초', '초');

function updateAllocation() {
  const seal = Number($('slices').value);
  const wheel = payoutOf(game) - seal;
  const next = previewShift(game, 'split', selectedRoute(), seal);
  if (!next) return;
  $('toSeal').textContent = '황금 도장 ' + seal + '장';
  $('toWheel').textContent = '달빛 바퀴 ' + wheel + '장';
  $('slices').setAttribute('aria-valuetext', $('toSeal').textContent + ', ' + $('toWheel').textContent);
  $('slices').style.setProperty('--share', ((seal-1) / Math.max(1,payoutOf(game)-2) * 100) + '%');
  $('sealPreview').textContent = '도장당 ' + number(next.stamp) + '통';
  $('wheelPreview').textContent = '2초마다 ' + number(next.auto) + '통';
  $('splitEffect').textContent = firstLabel(next) + ' · ' + idleLabel(next);
}

function showRoutes() {
  const more = $('moreRoutes');
  const expanded = more.getAttribute('aria-expanded') === 'true';
  const hasTour = game.letters.includes('moon') || canDive(game);
  const next = hasTour ? routes.length : game.route + 1;
  const chosen = selectedRoute();
  const second = !game.tour && !game.dive && chosen === next ? game.route : chosen;
  let extra = false;
  for (const input of $('routes').querySelectorAll('input')) {
    const index = Number(input.value);
    // Show just one expansion ticket. The map selects its destination.
    const world = input.id === 'regionRoute';
    const locked = world ? ticketArea<2 || !canVisit(game,ticketArea) :
      input.id === 'dive' ? !canDive(game) || ticketArea!==1 :
      input.id === 'tour' ? !hasTour : index > game.unlocked;
    const primary = index === next || index === second || input.id === 'dive' || world;
    if (!locked && !primary) extra = true;
    input.parentElement.hidden = input.disabled = locked || (!expanded && !primary);
  }
  more.hidden = !extra;
  more.textContent = expanded ? '접기 ▴' : '다른 노선 ▾';
}

function updateDeparture() {
  const stars = completedStars(game);
  const route = selectedRoute();
  const r = route-routes.length;
  $('tourDetail').hidden = route<routes.length;
  $('tourDetail').textContent = r>0
    ? number(regionTarget(r,completedRegion(game,r))) + '통 · ' + landscapes[r].rule
    : number(starTarget(stars)) + '통 · ' + effectOf(stars).effect;
  const active = previewShift(game, 'seal', route);
  const idle = previewShift(game, 'wheel', route);
  if (!active || !idle) return;
  $('seal').querySelector('span').textContent = '도장당 ' + number(idle.stamp) + ' → ' + number(active.stamp) + '통';
  $('wheel').querySelector('span').textContent = '2초마다 ' + number(active.auto) + ' → ' + number(idle.auto) + '통';
  $('seal').querySelector('em').textContent = firstLabel(active);
  $('wheel').querySelector('em').textContent = idleLabel(idle);
  const bonus = game.letters.length === letters.length ? ' 답장 보너스 8냥으로 시작해요.' : '';
  const plan = game.plan === 'manual' ? '' : ' ' + $('plan').querySelector('[value="' + game.plan + '"]').textContent + ' 유지.';
  $('startHint').textContent = '선택하면 장비와 수당을 초기화하고 출발해요.' + bonus + plan;
  if (!$('share').hidden) updateAllocation();
}

function renderReward() {
  const route = routeOf(game);
  const payout = payoutOf(game);
  const stars = completedStars(game);
  const id = [game.shifts, game.route, game.started, game.tour, regionOf(game), visits(game)].join('/');
  const icon = document.querySelector('#reward .receipt .stamp');
  if (game.dive) {
    delete icon.dataset.sheet;
    delete icon.dataset.tile;
    icon.classList.add('underwater');
    atSea(icon,diveLeg(game));
  } else {
    if (icon.hasAttribute('data-deep')) delete icon.dataset.tile;
    delete icon.dataset.deep;
    icon.classList.remove('underwater');
    setPicture(icon,game.tour ? starTile(game.stars, 2) : game.route * 3 + 2);
  }
  $('finishTitle').textContent = route.stops[2] + ' 배달 완료!';
  $('summary').textContent = (game.tour ? route.sign : game.dive ? route.name : route.name + ' 노선') + ' · ' + number(target) + '통 배달 · 우표 ' + payout + '장';
  $('record').hidden = game.duration === null;
  if (game.duration !== null) {
    const best = game.best[game.route] ?? game.duration;
    $('record').textContent = secondsLabel(game.duration) + (game.dive ? ' · ' + landscapes[regionOf(game)].mail+' ' + unlockedRegion(game) + '/8' : game.tour ? ' · 별 ' + number(stars) + '개 누적' :
      best === game.duration ? ' · 이 노선 최고 기록!' : ' · 최고 ' + secondsLabel(best));
  }
  const next = routes[game.route + 1];
  $('unlock').textContent = next ? next.name + ' 노선에서 ' + next.stops[2] + '까지 갈 수 있어요.' : '별자리 배달이 열렸어요. 첫 목적지는 반딧불 숲이에요.';
  $('unlock').hidden = game.tour || game.dive || (next ? !!game.best[game.route + 1] : stars > 0);
  if (!game.shifts && !game.route) $('unlock').textContent = '해안이 열렸어요. 노선을 고르고 우표로 강화해요.';
  if (game.tour && stars===starStories.length && !game.dives) {
    $('unlock').hidden = false;
    $('unlock').textContent = '세 권을 모두 모았어요. 이제 등불해구로 잠수할 수 있어요.';
  } else if (regionOf(game)===1 && completedDives(game)===deepLetters.length) {
    $('unlock').hidden = false;
    $('unlock').textContent = '등불이 모두 켜졌어요! 다섯 지역 지도에서 새 배달지를 골라 보세요.';
  }
  if (regionOf(game)>1 && completedRegion(game)===8) {
    $('unlock').hidden = false;
    $('unlock').textContent = letterTotal()===40 ? '다섯 지역의 편지 40통을 모두 모았어요!' :
      landscapes[regionOf(game)].end+' 편지첩에서 약속을 찾아보세요.';
  }
  $('openMap').hidden = !canVisit(game,2);
  $('mapCount').textContent = letterTotal()+' / 40통 ›';
  renderDiveTicket();
  $('tourTitle').textContent = '별 ' + (stars % starTrips.length + 1) + ' · ' + tripOf(stars).sign;
  setPicture($('tourOption').querySelector('.stamp'), starTile(stars, 2));
  $('tourPrize').textContent = '완주 시 ' + starPayout(stars) + '장';
  if (id !== lastReward || $('reward').hidden) {
    ticketArea = regionOf(game) || 1;
    if (ticketArea>1) showRegionChoice(ticketArea);
    $('moreRoutes').setAttribute('aria-expanded','false');
    $('routes').querySelector('input[value="' + (game.dive ? routes.length + regionOf(game) : game.tour ? routes.length : game.route) + '"]').checked = true;
    $('share').hidden = payout < 2;
    $('slices').max = Math.max(1, payout - 1);
    $('slices').value = Math.max(1, Math.ceil(payout / 2));
    setAllocation(false);
  }
  showRoutes();
  lastReward = id;
  updateDeparture();
  $('payout').textContent = '우표 ' + payout + '장으로 영구 강화';
}
