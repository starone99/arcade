'use strict';

// Reading this collection is passive. Only choosing a cover changes the save.
function keptItems(state) {
  let tile = 0;
  return pocketRows(state).map((row, group) => row.map((id, slot) => {
    const art = tile++;
    if (!id) return null;
    const letter = id.startsWith('star-') ? starStories[Number(id.slice(5))] : letters.find(entry => entry.id === id);
    return {id, art, group, slot, letter, ...drawers[group].slips[slot]};
  }));
}

const writerOf = item => item.letter?.writer ?? drawers[item.group].guest;

// Each portrait has the same slot as its keepsake, including the last
// guest in each drawer. A returning diarist reuses that portrait.
const residentArt = new Map();
for (const [group, {slips, guest}] of drawers.entries()) {
  const local = group < routes.length;
  const pages = local ? letters : starStories;
  const start = (local ? group : group - routes.length) * (slips.length - 1);
  const writers = pages.slice(start, start + slips.length - 1).map(page => page.writer);
  for (const writer of [...writers, guest]) residentArt.set(writer, residentArt.size);
}

function showResident(element, writer) {
  const tile = residentArt.get(writer);
  element.dataset.resident = tile;
  element.dataset.sheet = Math.floor(tile / 8);
  element.style.backgroundPosition = (tile % 4) * 100 / 3 + '% ' + (tile % 8 < 4 ? '0%' : '100%');
}

function pairedNote(state, id) {
  const exchange = exchanges.find(notes => Object.hasOwn(notes, id));
  if (!exchange) return null;
  const items = keptItems(state).flat().filter(Boolean);
  if (!items.some(entry => entry.id === id)) return null;
  const other = Object.keys(exchange).find(key => key !== id);
  const match = items.find(entry => entry.id === other);
  return match ? {match, reply:exchange[other]} : null;
}

function setTrace(expanded, following = false) {
  $('trace').hidden = !expanded;
  for (const button of [$('peek'),$('inspectArt')]) button.setAttribute('aria-expanded', String(expanded));
  if (!expanded) return;
  $('traceLine').textContent = currentItem.trace;
  const note = pairedNote(game, currentItem.id);
  $('postscript').hidden = !note;
  if (note) {
    showResident($('postscript').querySelector('i'), writerOf(note.match));
    $('otherWriter').textContent = writerOf(note.match) + '의 덧붙임';
    $('postscript').setAttribute('aria-label', $('otherWriter').textContent + ' · ' + note.match.name + ' 사연 열기');
    $('answer').textContent = note.reply;
  }
  if (following) return;
  $('trace').scrollIntoView({block:'nearest'});
  $('drawerStatus').textContent = currentItem.trace + (note ? ' ' + $('otherWriter').textContent + '. ' + note.reply : '');
}

function showObject(el, item) {
  const sheet = Math.floor(item.art / 16);
  const spot = item.art % 16;
  // Small offsets leave clear space between the illustrated rows.
  const top = sheet === 2 ? [0,100] : [0.7,34.1,66.7,100];
  el.dataset.sheet = sheet;
  el.style.backgroundPosition = (spot % 4) * 100 / 3 + '% ' + top[Math.floor(spot / 4)] + '%';
}

// Only lay out collected portraits when the reader opens the list. The
// order of existing entries is stable, so a delivery needn't steal focus.
function updateFriends(items) {
  const book = $('friendBook');
  book.hidden = !items.length;
  $('friendCount').textContent = items.length + '마리';
  if (!book.open) return;
  const grid = $('friendGrid');
  const known = new Set(items.map(item => item.id));
  for (const cell of [...grid.children]) {
    if (!known.has(cell.dataset.key)) cell.remove();
  }
  items.forEach((item, index) => {
    if (grid.children[index]?.dataset.key === item.id) return;
    const writer = writerOf(item);
    const [species, name] = writer.split(' ');
    const button = document.createElement('button');
    button.dataset.key = item.id;
    button.setAttribute('aria-label', writer + ' · ' + item.name + ' 사연 열기');
    button.title = item.name;
    const picture = document.createElement('i');
    picture.className = 'resident';
    picture.setAttribute('aria-hidden', 'true');
    showResident(picture, writer);
    const label = document.createElement('small');
    label.textContent = species;
    button.append(picture, label, name);
    button.onclick = openDrawer;
    grid.insertBefore(button, grid.children[index] || null);
  });
}

function updateDrawerCover() {
  const items = keptItems(game).flat().filter(Boolean);
  updateFriends(items);
  const tab = $('drawerTab');
  tab.hidden = !items.length;
  if (tab.hidden) return;
  const cover = items.find(item => item.id === game.favorite) || items[0];
  showObject(tab.querySelector('i'), cover);
  $('coverHint').textContent = game.favorite ? '♥ ' + cover.name + ' · 총 ' + items.length + '개' :
    '편지와 함께 모인 물건 ' + items.length + '개';
  tab.dataset.cover = cover.id;
}

function setEnclosure(id) {
  const item = keptItems(game).flat().find(item => item?.id === id);
  $('inside').hidden = !item;
  if (!item) return;
  $('inside').dataset.key = id;
  showObject($('inside').querySelector('i'), item);
  $('insideName').textContent = item.name;
}

let drawerOrigin, drawerScroll = 0, currentItem, lastDrawerData = '';
const drawerData = () => [game.letters.join(),unlockedStories(game)].join('/');

function updatePin() {
  const pinned = currentItem.id === game.favorite;
  const button = $('favorite');
  button.disabled = !ownsShift;
  button.setAttribute('aria-pressed', String(pinned));
  button.title = pinned ? '표지에서 빼기' : '우표첩 표지에 꽂기';
  button.querySelector('span').textContent = pinned ? '선택됨' : '표지로';
}

function selectItem(item) {
  currentItem = item;
  for (const button of $('trinkets').querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(item.id === button.dataset.key));
  }
  $('memoTitle').textContent = item.name;
  $('memoAuthor').textContent = writerOf(item);
  $('memoPaper').textContent = item.paper;
  showResident($('inspectArt').querySelector('i'), writerOf(item));
  $('memoText').textContent = item.tale;
  $('peek').querySelector('span').textContent = item.action;
  setTrace(false);
  $('inspectArt').setAttribute('aria-label', writerOf(item) + '의 ' + item.name + ' 살펴보기');
  $('sourceLetter').open = false;
  $('sourceLetter').hidden = !item.letter;
  if (item.letter) {
    $('sourceLetter').querySelector('summary').textContent = '함께 온 편지 · ' + item.letter.writer;
    $('sourceLetter').querySelector('p').textContent = item.letter.to + '\n' + item.letter.body + '\n― ' + item.letter.sign;
  }
  updatePin();
  $('drawerStatus').textContent = item.name + ' · ' + $('memoAuthor').textContent + ' · ' + item.paper;
}

function fillTray(row, selected, refreshing) {
  const tray = $('trinkets');
  const group = selected.group;
  const last = row.length - 1;
  if (!refreshing) tray.replaceChildren();
  row.forEach((item, slot) => {
    const old = tray.children[slot];
    if (old && old.dataset.key === item?.id) return;
    const cell = document.createElement(item ? 'button' : 'span');
    const final = slot === last;
    if (final) cell.className = 'special';
    if (item) {
      cell.dataset.key = item.id;
      const label = item.name + (final ? ' · 숨은 사연' : '');
      cell.setAttribute('aria-label', label);
      cell.title = label;
      cell.setAttribute('aria-pressed', String(item.id === selected.id));
      const picture = document.createElement('i');
      picture.className = 'souvenir';
      showObject(picture, item);
      cell.append(picture);
      cell.onclick = () => {
        if (item.id === currentItem.id) return;
        selectItem(item);
        postSound.play('page');
      };
    } else {
      cell.setAttribute('role', 'img');
      cell.setAttribute('aria-label', final ? '모두 모으면 열리는 봉투' : '아직 도착하지 않은 편지');
      cell.append(document.createElement('i'));
    }
    if (old) old.replaceWith(cell);
    else tray.append(cell);
  });
  $('trayHint').hidden = !!row[last];
  $('trayHint').textContent = group < routes.length ? '이곳의 답장 세 통이 모이면 마지막 봉투가 열려요.' : '이 이야기 일곱 편이 모이면 마지막 봉투가 열려요.';
  if (!refreshing) selectItem(selected);
}

function renderDrawer(id, refresh = false) {
  const rows = keptItems(game);
  const all = rows.flat().filter(Boolean);
  if (!all.length) {
    showIndex();
    $('stampBook').querySelector('form button').focus();
    return;
  }
  const item = all.find(entry => entry.id === id) || all[0];
  lastDrawerData = drawerData();
  const menu = $('trayJump');
  const oneGroup = rows.filter(row => row.some(Boolean)).length === 1;
  menu.hidden = $('prevTray').hidden = $('nextTray').hidden = oneGroup;
  $('onlyTray').hidden = !oneGroup;
  menu.replaceChildren();
  rows.forEach((row, index) => {
    const count = row.filter(Boolean).length;
    if (!count) return;
    const name = drawers[index].label + '   ' + count + '/' + row.length;
    menu.add(new Option(name, String(index)));
    if (oneGroup) $('onlyTray').textContent = name;
  });
  menu.value = String(item.group);
  $('trayCaption').textContent = menu.selectedOptions[0].text;
  $('drawer').dataset.group = item.group;
  fillTray(rows[item.group], item, refresh && id === item.id);
}

// An automatic delivery can add a keepsake during reading. Only fill the
// empty slots, preserving the reader's selection, scroll and folded notes.
function syncOpenDrawer() {
  if (!$('stampBook').open || $('drawer').hidden || !currentItem) return;
  if (lastDrawerData !== drawerData()) renderDrawer(currentItem.id, true);
  updatePin();
}

function openDrawer(event) {
  drawerOrigin = event.currentTarget;
  const book = $('stampBook');
  drawerScroll = book.scrollTop;
  const back = drawerOrigin === $('inside') ? readingKind : drawerOrigin.closest('#friendGrid') ? '친구들' : '우표첩';
  $('drawerBack').textContent = '‹ ' + back;
  $('albumIndex').hidden = $('postcard').hidden = true;
  $('drawer').hidden = false;
  book.setAttribute('aria-labelledby','drawerTitle');
  renderDrawer(drawerOrigin.dataset.key || drawerOrigin.dataset.cover);
  $('drawerBack').focus({preventScroll:true});
  book.scrollTop = 0;
  postSound.play('drawer');
}

function changeTray(group) {
  const row = keptItems(game)[group];
  const pick = row.find(item => item && item.id === game.favorite) || row.find(Boolean);
  if (!pick) return;
  renderDrawer(pick.id);
  postSound.play('drawer');
}

function handleDrawerKey(event) {
  if (event.altKey || event.metaKey || event.ctrlKey || event.target === $('trayJump')) return;
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  const found = [...$('trinkets').querySelectorAll('button')];
  if (found.length <= 1) return;
  event.preventDefault();
  const index = found.findIndex(button => button.dataset.key === currentItem.id);
  const next = found[(index + (event.key === 'ArrowLeft' ? -1 : 1) + found.length) % found.length];
  next.focus();
  next.click();
}

function setupDrawer() {
  $('friendBook').ontoggle = () => {
    const book = $('friendBook');
    if (!book.open) return;
    updateFriends(keptItems(game).flat().filter(Boolean));
    book.scrollIntoView({block:'start'});
  };
  $('drawerTab').onclick = $('inside').onclick = openDrawer;
  $('drawerBack').onclick = () => {
    $('drawer').hidden = true;
    if (drawerOrigin === $('inside') && pocketRows(game).flat().includes(drawerOrigin.dataset.key)) {
      $('postcard').hidden = false;
      $('stampBook').setAttribute('aria-labelledby','sender');
    } else {
      showIndex();
      if (!drawerOrigin.isConnected || !drawerOrigin.closest('#friendGrid')) drawerOrigin = $('drawerTab');
    }
    $('stampBook').scrollTop = drawerScroll;
    drawerOrigin.focus({preventScroll:true});
    postSound.play('shut');
  };
  const menu = $('trayJump');
  menu.onchange = () => changeTray(Number(menu.value));
  for (const [id, direction] of [['prevTray',-1],['nextTray',1]]) {
    $(id).onclick = () => {
      const option = menu.options[(menu.selectedIndex + direction + menu.length) % menu.length];
      changeTray(Number(option.value));
    };
  }
  $('favorite').onclick = () => {
    if (!ownsShift || !pocketRows(game).flat().includes(currentItem.id)) return;
    game.favorite = game.favorite === currentItem.id ? null : currentItem.id;
    save();
    updatePin();
    updateDrawerCover();
    postSound.play('pin');
    $('drawerStatus').textContent = currentItem.name + (game.favorite ? ' · 우표첩 표지에 꽂았어요.' : ' · 표지에서 뺐어요.');
  };
  $('peek').onclick = $('inspectArt').onclick = () => {
    setTrace($('trace').hidden);
    postSound.play($('trace').hidden ? 'page' : 'peek');
  };
  // A reply doubles as the way back. Never move the original letter's bookmark.
  $('postscript').onclick = () => {
    const note = pairedNote(game, currentItem.id);
    if (!note) return;
    renderDrawer(note.match.id);
    setTrace(true, true);
    $('stampBook').scrollTop = 0;
    $('trinkets').querySelector('[aria-pressed=true]').focus({preventScroll:true});
    postSound.play('envelope');
  };
}
