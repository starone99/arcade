'use strict';

// A = first full v6-mini take, B = second. The one-minute previews are not in this list.
// The official player is loaded only after an explicit selection. No direct audio URLs.
const postRadio = (() => {
  const records = [
    ['Music Box Garden', ['3a68cb3a-3bc6-4ba9-b9be-fb0bde278892','2:28'],['9a63f927-978e-4fa4-aa10-c776fc758b3e','2:14']],
    ['Lanterns Beneath the Sea',['07ac6bfe-071e-40a2-9f16-bc76f93aa1c4','2:58'],['65eaecb4-31aa-4947-a07d-32f76b94a95e','2:34']],
    ['A Garden of Tiny Wonders',['f3077773-9efc-4d93-8af2-042b7edfcde8','2:50'],['a6fe1498-2e52-4afb-8995-63302d2d226e','2:23']],
    ['The Little Aurora Express',['c5218f42-edc7-4b84-af93-71409dfc8665','2:50'],['375c9931-d4d5-4715-83de-6c3975fb04e5','2:54']],
    ['Letters on the Wind',['1cfa4cbe-9bae-465b-8a48-0b4d8933256d','2:54'],['171520e0-55be-4fe7-888d-0683099c7f4d','2:47']],
    ['The Rainy Little Theater',['212b8648-74e8-4111-b2ce-327fe11d0ee5','2:48'],['2222ca73-2bfb-4d31-85a8-54ddf55b0a7b','2:45']]
  ];
  const el = id => document.getElementById(id);
  const desk = el('musicDesk'), player = el('radioPlayer'), link = el('musicLink');
  const choices = [el('musicA'), el('musicB')];
  const files = new Map();
  const local = new Audio();
  local.controls = true;
  local.volume = .32;
  let area = -1, current = -1, localUrl = '', resume = false, localEnabled = false;
  const regionName = () => area ? outpostRules[area].name : '달밤 우체국';
  const side = i => i === 0 ? 'A면' : 'B면';

  function label() {
    const pair = files.get(area);
    el('musicNow').textContent = regionName() + (current >= 0 ? ' · ' + side(current) : '');
    choices.forEach((button,i) => {
      button.setAttribute('aria-pressed', String(i === current));
      button.querySelector('span').textContent = pair ? '내 파일' : records[area][i+1][1];
      button.title = pair ? pair[i].name : records[area][0] + ' · ' + side(i);
    });
    el('detachPair').hidden = !pair;
    el('choosePair').textContent = pair ? '두 곡 바꾸기' : '두 곡 고르기';
    el('musicStop').hidden = current < 0;
    link.hidden = current < 0 || !!pair;
    el('musicHint').textContent = pair
      ? (current < 0 ? '한 곡을 고르면 두 곡을 번갈아 재생해요.' : side(current)+' · '+pair[current].name)
      : (current < 0 ? 'A면이나 B면을 고르면 Suno 플레이어가 열려요. 인터넷 연결이 필요해요.' :
        '아래에서 재생을 누른 뒤 배달로 돌아가세요.');
  }

  function clearPlayer() {
    resume = false;
    if (localUrl) {
      local.pause();
      local.removeAttribute('src');
      local.load();
      URL.revokeObjectURL(localUrl);
      localUrl = '';
    }
    player.replaceChildren();
    link.removeAttribute('href');
    current = -1;
  }

  function startLocal() {
    const url = localUrl;
    local.play().catch(err => {
      if (localUrl !== url || err.name === 'AbortError') return;
      el('musicHint').textContent = err.name === 'NotAllowedError'
        ? '플레이어에서 재생을 눌러 주세요.' : '이 파일을 재생할 수 없어요. 다른 파일을 골라 주세요.';
    });
  }

  function choose(i) {
    if (current === i) return;
    clearPlayer();
    current = i;
    label();
    const pair = files.get(area);
    if (pair) {
      localEnabled = true;
      localUrl = URL.createObjectURL(pair[i]);
      local.src = localUrl;
      player.append(local);
      startLocal();
      return;
    }
    const id = records[area][i+1][0];
    link.href = 'https://suno.com/song/' + id;
    const frame = document.createElement('iframe');
    frame.title = regionName() + ' ' + side(i) + ' · Suno';
    frame.allow = 'autoplay; encrypted-media; fullscreen';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'no-referrer-when-downgrade';
    frame.loading = 'lazy';
    frame.src = 'https://suno.com/embed/' + id;
    player.append(frame);
    if (!navigator.onLine) el('musicHint').textContent = '인터넷에 연결한 뒤 다시 열어 주세요.';
  }

  function sync(r) {
    if (r !== area) {
      clearPlayer();
      area = r;
      el('radioTheme').textContent = regionName();
      el('radioSong').textContent = records[r][0];
      const cover = el('musicCover');
      if (r) atSea(cover,0,r);
      else {
        delete cover.dataset.area;
        delete cover.dataset.deep;
        cover.style.removeProperty('background-position');
      }
      el('pairNote').hidden = true;
      el('localMusic').open = false;
      label();
      if (files.has(r) && localEnabled && ownsShift && !document.hidden) choose(0);
    }
    if (resume && ownsShift && !document.hidden && localUrl) {
      resume = false;
      startLocal();
    }
  }

  function suspend() {
    if (localUrl) {
      resume = resume || !local.paused;
      local.pause();
    } else if (current >= 0) {
      clearPlayer();
      label();
    }
  }

  choices.forEach((button,i) => { button.onclick = () => choose(i); });
  el('openMusic').onclick = () => openDeskPanel(desk);
  el('musicBack').onclick = () => {
    desk.close();
    el('settings').close();
  };
  function stop() {
    localEnabled = false;
    clearPlayer();
    label();
  }
  el('musicStop').onclick = () => {
    const previous = current;
    stop();
    choices[previous]?.focus();
  };
  local.onended = () => {
    if (localUrl && current >= 0 && ownsShift && !document.hidden) choose(1-current);
  };

  const picker = el('radioFiles');
  el('choosePair').onclick = () => {
    picker.value = '';
    picker.click();
  };
  picker.onchange = () => {
    const pair = Array.from(picker.files);
    picker.value = '';
    if (!pair.length) return;
    const note = el('pairNote');
    if (pair.length !== 2 || pair.some(f=>!f.size || (f.type && !f.type.startsWith('audio/')))) {
      note.textContent = '재생할 음원 파일 두 개를 함께 골라 주세요.';
      note.hidden = false;
      return;
    }
    stop();
    files.set(area,pair);
    note.hidden = true;
    el('localMusic').open = false;
    choose(0);
  };
  el('detachPair').onclick = () => {
    files.delete(area);
    el('pairNote').hidden = true;
    stop();
  };
  return {sync,suspend};
})();
