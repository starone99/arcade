'use strict';

const $ = id => document.getElementById(id);
const key = 'arcade.moonpost.v1';
const manual = () => nowStamp(game);
const auto = () => nowAuto(game);
const price = id => costOf(game, id);
let game = initial();
let target = targetOf(game);
let storageFailed = false;
let ownsShift = false;
let lastCast = -Infinity, lastSpark = -Infinity;
let displayedPhase = 0, movingRight = true;
let zoneStart = .58, zoneEnd = .84;
let autoGainTimer, hintTimer;
let clockTimer, drawRequest;
let queued = false;

function storageWarning(message) {
  storageFailed = true;
  $('saveWarning').textContent = message;
  $('saveWarning').hidden = false;
}

function loadGame() {
  if (storageFailed) return;
  try {
    const raw = localStorage.getItem(key);
    game = raw === null ? initial() : restore(JSON.parse(raw));
    target = targetOf(game);
  } catch {
    storageWarning('저장 기록을 읽을 수 없어 이번에는 임시로 플레이합니다. 기존 기록은 보존됩니다.');
  }
}

function save() {
  if (storageFailed) return;
  try { localStorage.setItem(key, JSON.stringify(game)); }
  catch { storageWarning('저장 공간을 사용할 수 없어 현재 탭에서만 진행됩니다.'); }
}

function hint(message) {
  clearTimeout(hintTimer);
  $('note').textContent = message;
  if (message) hintTimer = setTimeout(() => { $('note').textContent = ''; }, 5500);
}

function showGain(message, style = '') {
  lastSpark = performance.now();
  $('spark').className = style;
  $('spark').textContent = message;
}

function finishDelivery(result, returning = false, automatic = false) {
  save();
  render();
  const audible = !returning && !readingDesk();
  if (result.done) {
    hint('');
    if (!returning) {
      if (audible) postSound.play('complete',0,1,automatic);
      celebrate();
    }
  } else if (result.passed.length) {
    const places = result.passed.map(index => routeOf(game).stops[index]).join(' · ');
    hint(places + ' 배달 완료! 특별 수당 ' + result.passed.length * 8 + '냥을 받았어요.');
    if (!returning) for (const index of result.passed) stampStop(stopIds[index]);
    if (audible) postSound.play('checkpoint',automatic ? 0 : .16,.8,automatic);
  }
}

function tick(returning = false) {
  if (!ownsShift) return;
  const previousCoins = game.coins;
  const previousTime = game.time;
  const result = advance(game, Date.now());
  if (!result) return;
  if (returning && (game.time - previousTime >= 2 * cycleMs || result.done)) {
    const receipt = $('awayReceipt');
    if (result.done) document.querySelector('#reward .receipt').after(receipt);
    else $('note').before(receipt);
    receipt.textContent = '자리를 비운 동안 ' + number(result.gain) + '통 배달 · 수당 ' +
      number(game.coins - previousCoins + result.spent) + '냥' +
      (result.spent ? ' · 장비 강화에 ' + number(result.spent) + '냥 사용' : '');
    receipt.hidden = false;
  }
  if (!returning && !result.done && !readingDesk() && game.introLevel>=2) {
    $('autoGain').textContent = '+' + number(result.gain) + '통';
    $('autoGain').hidden = false;
    clearTimeout(autoGainTimer);
    autoGainTimer = setTimeout(() => { $('autoGain').hidden = true; }, 850);
    animateDelivery();
  }
  finishDelivery(result, returning, true);
}

function renderTeam(done) {
  const ready = game.charge === maxCharge && !done && game.introLevel>=2;
  $('maltese').disabled = $('retriever').disabled = done;
  $('stampLabel').textContent = done ? '몰티즈' : '도장 +' + number(manual()) + '통';
  $('partner').textContent = done ? '리트리버' : ready ? '함께! +' + number(partnerGain(game)) + '통' : '자동 +' + number(auto()) + '통';
  $('retriever').classList.toggle('ready', ready);
  $('retriever').setAttribute('aria-label', ready
    ? '리트리버와 함께 배달, ' + number(partnerGain(game)) + '통과 다음 금빛 도장'
    : '리트리버 자동 배달 ' + number(auto()) + '통, 함께 배달까지 ' + (maxCharge - game.charge) + '칸');
  $('paws').hidden = done || ready;
  [...$('paws').children].forEach((dot, index) => dot.classList.toggle('filled', index < game.charge));
  if (done) {
    $('autoGain').hidden = true;
    $('spark').className = 'signed';
    $('spark').textContent = '수취인 · ' + recipientOf(game) + ' ✓';
  } else if ($('spark').classList.contains('signed')) {
    $('spark').className = '';
    $('spark').textContent = '';
  }
}

function renderCastLabel() {
  $('cast').classList.toggle('queued', queued);
  $('castText').textContent = queued ? '예약 취소' : game.together ? '금빛 도장 확정!' :
    $('assist').checked ? '금빛 도장 예약' : '도장 찍기';
  if ($('assist').checked) $('cast').setAttribute('aria-pressed',String(queued));
  else $('cast').removeAttribute('aria-pressed');
}

function clearReservation() {
  if (!queued) return;
  queued = false;
  renderCastLabel();
}

function renderMeter() {
  const width = goldWidth(game);
  const nextZone = routeOf(game).zones[legOf(game)] - (width - .26) / 2;
  if (nextZone !== zoneStart || game.together) $('lastStamp').hidden = true;
  zoneStart = nextZone;
  zoneEnd = zoneStart + width;
  const zone = document.querySelector('.meter i');
  zone.style.left = game.together ? '0%' : zoneStart * 100 + '%';
  zone.style.width = game.together ? '100%' : width * 100 + '%';
  $('work').classList.toggle('together', game.together);
  zone.parentElement.classList.toggle('hasStar',canAimStar(game));
  renderCastLabel();
  const hitsRemaining = 3 - game.streak % 3;
  [...$('combo').children].forEach((dot, index) => {
    dot.className = index < game.streak % 3 ? 'filled' : hitsRemaining === 1 ? 'ready' : '';
  });
  $('chain').textContent = game.streak ? game.streak + '회 연속' : '';
  $('guideText').textContent = game.streak || game.together
    ? '다음 금빛 도장 +' + number(Math.min(previewStamp(game, true).gain, target - game.mail)) + '통' + (game.streak ? ' · 연속 5배' : ' · 3배')
    : canAimStar(game) ? '금빛 3배 · 연속 5배 · ★ 함께 배달 +1칸' : '금빛에 맞추면 3배 · 연속 적중은 5배';
  const bonus = expressBatches(game) * auto() + lightBonus(game);
  $('express').textContent = hitsRemaining === 1 ? '다음 금빛에 ' + (regionOf(game)===1?'등불과 ':'') + '특급 +' + number(bonus) + '통 포함' :
    '특급까지 ' + hitsRemaining + '회 · +' + number(bonus) + '통';
  $('express').classList.toggle('near-express', hitsRemaining === 1);
}

function renderShop() {
  const remaining = idleDuration(game);
  const estimate = remaining === null ? '1년 이상' : secondsLabel(
    Math.ceil(Math.max(1, remaining - Math.max(0, Date.now() - game.time)) / 1000) * 1000
  ).replace('.0초','초');
  $('arrival').textContent = '자동 완주까지 약 ' + estimate + (storageFailed ? '' : ' · 창을 닫아도 배달해요');
  $('income').textContent = '자동 ' + number(auto()) + '통 / 2초';
  $('income').hidden = game.shifts > 0;
  $('plan').hidden = game.shifts === 0;
  if ($('plan').value !== game.plan) $('plan').value = game.plan;
  for (const id of ['wand', 'bag']) {
    const button = $(id);
    const amount = id === 'wand' ? manual() : auto();
    const upgraded = amount + (id === 'wand' ? 2 * stampFactor(game) : autoFactor(game));
    button.querySelector('span').textContent = id === 'wand'
      ? '도장당 ' + number(amount) + ' → ' + number(upgraded) + '통'
      : '2초마다 ' + number(amount) + ' → ' + number(upgraded) + '통';
    button.querySelector('small').textContent = id === 'wand'
      ? (game.streak ? '연속 ' : '금빛 ') + number(previewStamp(game, true).gain) + ' → ' + number(previewStamp(game, true, upgraded).gain) + '통'
      : '특급 보너스 ' + number(amount * expressBatches(game)) + ' → ' + number(upgraded * expressBatches(game)) + '통';
    const cost = price(id), missing = cost - game.coins;
    const reserved = nextItem(game) === id;
    button.querySelector('strong').textContent = reserved ? '자동 · ' + number(cost) + '냥' : number(cost) + '냥';
    button.classList.toggle('reserved', reserved);
    button.setAttribute('aria-disabled', String(missing > 0));
  }
}

// The clock and all input methods keep working during the first delivery.
// A single instruction follows actual actions, never a chain of timed popups.
function firstDelivery(done) {
  const level = game.shifts || game.tour || game.dive || done ? 4 : game.introLevel;
  const gear = level >= 3;
  const onMap = level < 4 && game.mail < 40;
  document.body.dataset.lesson = level;
  $('skipLesson').hidden = !ownsShift || level >= 4;
  $('firstLetter').hidden = level !== 0;
  $('bakeryMap').hidden = !onMap;
  if (onMap) {
    // Follow the bends printed on the first delivery map.
    const ratio = game.mail / 40;
    $('mapMail').style.left = (28 + ratio * 44) + '%';
    $('mapMail').style.top = (54 + 7 * Math.sin(ratio * Math.PI * 4 - .08)) + '%';
    $('bakeryCount').hidden = level === 0;
    $('bakeryCount').textContent = '골목 빵집까지 ' + (40-game.mail) + '통';
  }
  $('supplies').hidden = done || !gear;
  $('arrival').hidden = done || !ownsShift || level < 4;
  $('album').classList.toggle('quiet',!game.letters.length && !game.shifts);
  if (done) return;
  if (level < 2) {
    $('partner').textContent = '리트리버';
    $('retriever').setAttribute('aria-label','리트리버가 편지를 배달해요');
  }
  if (level === 0) {
    $('stampLabel').textContent = '몰티즈';
    $('guideText').textContent = '도장을 찍어 첫 편지를 보내요';
  } else if (level === 1) {
    $('guideText').textContent = $('assist').checked ? '도장을 예약하면 금빛 칸에서 찍어 줘요' :
      '바늘이 금빛 칸에 들어올 때 찍으면 3배!';
  } else if (level === 2) {
    $('guideText').textContent = game.together ? '이번 도장은 언제 찍어도 금빛이에요!' :
      game.charge === maxCharge ? '리트리버를 눌러 함께 배달해 봐요' : '리트리버가 2초마다 한 통씩 배달해요';
  } else if (level === 3 && !game.wand && !game.bag) {
    $('guideText').textContent = '8냥으로 배달 장비를 강화해 봐요';
  } else if (!game.shifts && !game.letters.includes('gull') && game.charge === maxCharge) {
    $('guideText').textContent = '봉투가 찼어요. 리트리버를 눌러 봐요!';
  } else if (level === 3) {
    $('guideText').textContent = '금빛을 3번 연속 맞히면 특급 배달!';
  }
}

$('skipLesson').onclick = () => {
  if (!ownsShift) return;
  game.introLevel = 4;
  save();
  $('help').close();
  render();
  $('cast').focus({preventScroll:true});
};

function render() {
  const done = game.mail >= target;
  postRadio.sync(regionOf(game));
  if (done) clearReservation();
  $('starGuide').hidden = !game.shifts;
  const focusReward = ownsShift && done && $('reward').hidden &&
    (document.activeElement === document.body || document.activeElement.matches('#maltese, #retriever, #work *, #supplies *'));
  if (!$('stampBook').open || !$('albumIndex').hidden) updateAlbum();
  else syncOpenDrawer();
  $('wallet').textContent = number(game.coins) + ' 냥';
  renderStops();
  renderTeam(done);
  if (done) renderReward();
  else {
    renderMeter();
    renderShop();
  }
  $('reward').hidden = !done;
  $('work').hidden = done;
  firstDelivery(done);
  if (focusReward) $('finishTitle').focus({preventScroll:true});
  syncClocks();
}

function visibleAim() {
  return {
    phase:displayedPhase,
    hit:displayedPhase >= zoneStart && displayedPhase <= zoneEnd,
    center:canAimStar(game) && Math.abs(displayedPhase - (zoneStart + zoneEnd) / 2) <= (zoneEnd - zoneStart) / 6,
    early:movingRight ? displayedPhase < zoneStart : displayedPhase > zoneEnd,
    zone:zoneStart
  };
}

function meterPosition(phase, unit = '%') {
  return 'clamp(3px,' + phase * 100 + unit + ',calc(100' + unit + ' - 3px))';
}

const needle = $('needle');
const meterUnits = CSS.supports('width', '1cqw');
function placeNeedle(phase) {
  if (meterUnits) {
    needle.style.transform = 'translateX(' + meterPosition(phase, 'cqw') + ') translateX(-50%)';
  } else {
    needle.style.left = meterPosition(phase);
    needle.style.transform = 'translateX(-50%)';
  }
}

function requestCast(aim = visibleAim()) {
  if (!working() || readingDesk()) return;
  if (queued) {
    clearReservation();
    showGain('예약을 취소했어요');
  } else if ($('assist').checked && (performance.now() - lastCast < stampRecoveryMs || (!aim.hit && !game.together))) {
    postSound.unlock();
    queued = true;
    renderCastLabel();
    showGain('금빛 도장 예약!', 'team');
  } else {
    cast(aim);
  }
}

function cast(aim = visibleAim()) {
  if (!ownsShift || game.mail >= target) return;
  const now = performance.now();
  if (now - lastCast < stampRecoveryMs) return;
  postSound.unlock();
  tick();
  const first = game.introLevel === 0;
  // The opening waybill has no visible needle. A normal press is deterministic.
  const result = stampMail(game, aim.hit && (!first || $('assist').checked), Date.now(), aim.center);
  if (!result) return;
  lastCast = now;
  $('awayReceipt').hidden = true;
  const mark = $('lastStamp');
  mark.style.left = meterPosition(aim.phase);
  mark.className = result.gold ? 'onTarget' : '';
  mark.hidden = first || result.assisted || aim.zone !== zoneStart;
  const label = first ? '첫 편지 출발!' : result.light ? '등불 점등!' : result.cloud ? '순풍 배달!' : result.express ? '특급 배달!' : result.assisted ? '금빛 성공!' :
    result.charged ? (perk(game)?.chargeOnGold ? '함께 +1칸!' : '별 적중!') : result.gold
    ? (game.streak > 1 ? '연속 성공!' : '정확해요!') : aim.early ? '조금 빨랐어요' : '조금 늦었어요';
  showGain(label + ' +' + number(result.gain) + '통', result.gold ? 'gold' : '');
  $('cast').classList.add('inking');
  $('cast').style.setProperty('--ink-ready', '0');
  finishDelivery(result);
  if (!result.done) {
    if (result.light || result.cloud) illuminate();
    postSound.play(result.express ? 'express' : result.gold ? 'hit' : 'stamp');
    animateStamp(result.gold, result.express);
    if (result.charged) celebrateStar();
    if (result.express) animateDelivery();
  }
}

for (const id of ['cast', 'maltese']) {
  let press;
  const button = $(id);
  button.addEventListener('pointerdown', event => {
    if (event.isPrimary && event.button === 0) press = visibleAim();
  });
  button.addEventListener('pointercancel', () => { press = null; });
  button.onclick = event => {
    requestCast(event.detail && press ? press : visibleAim());
    press = null;
  };
}

function partner() {
  if (!ownsShift || game.mail >= target) return;
  postSound.unlock();
  tick();
  if (game.mail >= target) return;
  const result = partnerMail(game, Date.now());
  if (!result) {
    showGain(game.introLevel < 2 ? '편지를 나르고 있어요' : '함께 배달까지 ' + (maxCharge - game.charge) + '칸');
    return;
  }
  $('awayReceipt').hidden = true;
  showGain((regionOf(game)===2 ? '이슬 배달! +' : '함께 배달! +') + number(result.gain) + '통', 'team');
  finishDelivery(result);
  if (!result.done) {
    postSound.play('partner');
    animateDelivery(true);
  }
}
$('retriever').onclick = partner;

$('plan').onchange = () => {
  if (!ownsShift || !game.shifts || game.mail >= target) return;
  const plan = $('plan').value;
  if (!plans.includes(plan)) return;
  tick();
  if (game.mail >= target) return;
  game.plan = plan;
  const spent = supply(game);
  save();
  render();
  hint(plan === 'manual' ? '이제 장비를 직접 골라 강화해요.' :
    $('plan').selectedOptions[0].textContent + (spent ? ' · ' + number(spent) + '냥 사용' : ' · 수당이 모이면 바로 사요.'));
  if (spent) { postSound.unlock(); postSound.play('purchase'); }
};

for (const id of ['bag', 'wand']) $(id).onclick = () => {
  if (!ownsShift) return;
  tick();
  if (!buy(game, id)) return;
  $('awayReceipt').hidden = true;
  postSound.unlock();
  postSound.play(id === 'wand' ? 'ink' : 'bike');
  hint(id === 'bag' ? '자전거를 고쳤어요. 자동 배달 한 번에 ' + number(auto()) + '통!' :
    '인주를 채웠어요. 도장 한 번에 ' + number(manual()) + '통!');
  save();
  render();
  stampStop(id);
};

for (const id of ['seal', 'wheel', 'split']) $(id).onclick = () => {
  if (!ownsShift || game.mail < target) return;
  const next = nextShift(game, id, selectedRoute(), Date.now(), Number($('slices').value));
  if (!next) return;
  const previousRegion = regionOf(game);
  game = next;
  target = targetOf(game);
  $('awayReceipt').hidden = $('lastStamp').hidden = true;
  lastCast = -Infinity;
  $('cast').classList.remove('inking');
  $('spark').textContent = '';
  hint('영구 강화 적용 · 기본 도장 ' + number(manual()) + '통 / 자동 배달 ' + number(auto()) + '통');
  save();
  render();
  postSound.unlock();
  postSound.play('reward');
  const destination = regionOf(game);
  if (destination && destination !== previousRegion) postSound.play(landscapes[destination].id,.22);
  $('cast').focus({preventScroll:true});
  if ($('cast').getBoundingClientRect().top < 0 || $('scene').getBoundingClientRect().bottom < 80) {
    $('scene').scrollIntoView({block:'start'});
  }
};

function readingDesk() {
  return $('help').open || $('settings').open || $('stampBook').open || $('mapDialog').open;
}

function working() {
  return ownsShift && !document.hidden && game.mail < target;
}

function syncClocks() {
  clearTimeout(clockTimer);
  if (!working() || readingDesk()) {
    clearReservation();
    cancelAnimationFrame(drawRequest);
    drawRequest = null;
  } else if (drawRequest == null) {
    drawRequest = requestAnimationFrame(frame);
  }
  if (!working()) return;
  const delay = Math.max(1, Math.min(cycleMs, game.time + cycleMs - Date.now()));
  clockTimer = setTimeout(() => {
    clockTimer = null;
    tick();
    if (clockTimer == null) syncClocks();
  }, delay);
}

function frame(now) {
  drawRequest = null;
  if (!working() || readingDesk()) { clearReservation(); return; }
  if ($('cast').classList.contains('inking')) {
    const recovery = (now - lastCast) / stampRecoveryMs;
    if (recovery >= 1) $('cast').classList.remove('inking');
    else $('cast').style.setProperty('--ink-ready', Math.max(0, recovery));
  }
  const halfCycle = $('slow').checked ? 2000 : 1200;
  const position = (now % (2 * halfCycle)) / halfCycle;
  movingRight = position < 1;
  displayedPhase = 1 - Math.abs(position - 1);
  placeNeedle(displayedPhase);
  if (queued && now-lastCast >= stampRecoveryMs && (game.together || visibleAim().hit)) {
    clearReservation();
    cast();
    if (drawRequest == null && working()) syncClocks();
    return;
  }
  if (now - lastSpark > 1350 && $('spark').textContent) $('spark').textContent = '';
  drawRequest = requestAnimationFrame(frame);
}

let pendingLock, releaseLock;
let lockDenied = false;
function showAccess() {
  $('tabStatus').hidden = ownsShift || document.hidden;
  for (const id of ['maltese','retriever','work','supplies','reward']) $(id).inert = !ownsShift;
  if ($('settings').open) {
    updateBackupAccess();
    refreshReset();
  }
  syncOpenDrawer();
}

function beginShift() {
  ownsShift = true;
  loadGame();
  showAccess();
  tick(true);
  save();
  render();
  if (game.mail >= target && document.activeElement === document.body) $('finishTitle').focus({preventScroll:true});
}

function beginTemporaryShift() {
  lockDenied = true;
  storageWarning('다른 탭의 근무를 확인할 수 없어 이 탭에서만 진행해요. 닫기 전에 설정에서 기록을 파일로 저장하세요.');
  beginShift();
}

async function takeShift() {
  if (document.hidden || ownsShift || pendingLock) return;
  if (lockDenied) return beginShift();
  let locks;
  try { locks = navigator.locks; }
  catch { return beginTemporaryShift(); }
  if (!locks) return beginShift();
  const controller = new AbortController();
  pendingLock = controller;
  let entered = false;
  try {
    await locks.request(key, {signal:controller.signal}, async () => {
      if (controller.signal.aborted || document.hidden) return;
      entered = true;
      beginShift();
      await new Promise(resolve => { releaseLock = resolve; });
    });
  } catch (error) {
    if (entered) throw error;
    if (!controller.signal.aborted && !document.hidden && pendingLock === controller) beginTemporaryShift();
  } finally {
    if (pendingLock === controller) pendingLock = null;
  }
}
function leaveShift() {
  ownsShift = false;
  postRadio.suspend();
  syncClocks();
  pendingLock?.abort();
  pendingLock = null;
  if (releaseLock) releaseLock();
  releaseLock = null;
  showAccess();
}
window.addEventListener('storage', event => {
  if ((event.key === key || event.key === null) && !ownsShift) { loadGame(); render(); }
});
window.addEventListener('pagehide', leaveShift);
window.addEventListener('pageshow', takeShift);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) leaveShift();
  else { showAccess(); takeShift(); }
});

setupDesk();
setupBackups();
for (const dialog of document.querySelectorAll('dialog')) dialog.addEventListener('close',syncClocks);
document.addEventListener('keydown', event => {
  if (!ownsShift || game.mail >= target || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
      document.querySelector('dialog[open]')) return;
  if (event.code === 'KeyR') {
    event.preventDefault();
    if (!event.repeat) partner();
  } else if ((event.code === 'Space' && event.target === document.body) ||
             (['Enter','Space'].includes(event.code) && event.target.matches('#cast,#maltese'))) {
    event.preventDefault();
    if (!event.repeat) requestCast();
  }
});
loadGame();
showAccess();
render();
takeShift();
