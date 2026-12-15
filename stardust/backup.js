'use strict';

const backupKey = 'arcade.moonpost.previous';
let pendingImport, memoryBackup;

function prepareBackups() {
  pendingImport = null;
  $('confirmLoad').hidden = true;
  $('backupMessage').textContent = '';
  updateBackupAccess();
}

function updateBackupAccess() {
  $('previous').hidden = !memoryBackup;
  try { $('previous').hidden = !memoryBackup && !localStorage.getItem(backupKey); } catch {}
  $('upload').disabled = $('previous').disabled = $('replaceSave').disabled = !ownsShift;
  $('backupAccess').hidden = ownsShift;
}

function previewBackup(raw) {
  const record = JSON.parse(raw);
  if (record?.format !== key || !record.state) throw new Error('Unknown backup');
  const loaded = restore(record.state);
  const route = routeOf(loaded);
  const location = loaded.dive ? route.name + ' · ' + route.sign + ' ' + (diveLeg(loaded) + 1) + '/' + deepLetters.length :
    loaded.tour ? route.sign + ' ' + (loaded.stars % starTrips.length + 1) + '/7' : route.name;
  let deepMail = canDive(loaded) ? ' · 해저 편지 ' + unlockedDives(loaded) + '통' : '';
  for (const r of otherOutposts) {
    const count = unlockedRegion(loaded,r);
    if (count) deepMail += ' · ' + outpostRules[r].name + ' ' + count + '통';
  }
  pendingImport = loaded;
  $('backupMessage').textContent = '불러올 기록 · ' + location + ' ' + number(loaded.mail) + '/' +
    number(targetOf(loaded)) + '통 · 우표 ' + number(loaded.seal + loaded.wheel) + '장 · 답장 ' +
    loaded.letters.length + '통 · 추억 ' + pocketRows(loaded).flat().filter(Boolean).length +
    '개' + deepMail + '. 교체 전 기록은 한 번 되돌릴 수 있어요.';
  $('confirmLoad').hidden = false;
  $('cancelImport').focus();
}

function saveReplacement(previous, replacement) {
  if (lockDenied) {
    memoryBackup = previous;
    return;
  }
  try {
    if (storageFailed) {
      const raw = localStorage.getItem(key);
      if (raw) localStorage.setItem('arcade.moonpost.recovery', raw);
    }
    localStorage.setItem(backupKey, previous);
    localStorage.setItem(key, JSON.stringify(replacement));
    memoryBackup = null;
    storageFailed = false;
    $('saveWarning').hidden = true;
  } catch {
    memoryBackup = previous;
    storageWarning('기록을 임시로 불러왔어요. 저장 공간을 쓸 수 없어 이 탭에서만 유지되니 닫기 전에 파일로 저장해 주세요.');
  }
}

function setupBackups() {
  $('download').onclick = () => {
    if (ownsShift) tick();
    const data = JSON.stringify({format:key, state:game});
    const file = new Blob([data], {type:'application/json'});
    const link = document.createElement('a');
    link.download = 'moonpost-' + (game.shifts + 1) + '-' + game.mail + '.json';
    link.href = URL.createObjectURL(file);
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  };
  $('upload').onclick = () => {
    if (!ownsShift) return;
    prepareBackups();
    $('file').value = '';
    $('file').click();
  };
  $('file').onchange = async () => {
    const file = $('file').files?.[0];
    $('file').value = '';
    if (!file) return;
    try {
      if (file.size > 100000) throw new Error('File too large');
      const data = await file.text();
      if ($('settings').open) previewBackup(data);
    } catch {
      prepareBackups();
      $('backupMessage').textContent = '달밤 우체국에서 저장한 기록 파일인지 확인해 주세요. 현재 근무는 그대로예요.';
    }
  };
  $('previous').onclick = () => {
    if (!ownsShift) return;
    try { previewBackup(memoryBackup ?? localStorage.getItem(backupKey)); }
    catch { prepareBackups(); $('backupMessage').textContent = '이전 기록을 읽을 수 없어요.'; }
  };
  $('replaceSave').onclick = () => {
    if (!ownsShift || !pendingImport) return;
    tick();
    saveReplacement(JSON.stringify({format:key,state:game}), pendingImport);
    const incoming = pendingImport;
    pendingImport = null;
    switchRecord(incoming, '저장 기록을 불러왔어요.');
  };
  $('cancelImport').onclick = () => {
    prepareBackups();
    $('upload').focus();
  };
  $('settings').addEventListener('close', () => { pendingImport = null; });
}
