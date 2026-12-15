'use strict';

// Keep the last reset separate from the single-step undo used for JSON imports.
const resetKey = key + '.before-reset';
let recentReset = null;
let restoringReset = false;

function openDeskPanel(panel) {
  clearReservation();
  panel.showModal();
  panel.scrollTop = 0;
  syncClocks();
}

function lastReset() {
  const raw = storageFailed ? recentReset : localStorage.getItem(resetKey);
  if (!raw) return null;
  return restore(JSON.parse(raw));
}

function refreshReset() {
  $('resetGame').disabled = $('restoreReset').disabled = !ownsShift;
  if (!ownsShift && $('resetPrompt').open) $('resetPrompt').close();
  $('resetStatus').hidden = ownsShift;
  if (!ownsShift) $('resetStatus').textContent = '근무 중인 탭에서 기록을 바꿀 수 있어요.';
  try { $('restoreReset').hidden = !lastReset(); }
  catch { $('restoreReset').hidden = true; }
}

function resetWarning(message) {
  $('resetStatus').textContent = message;
  $('resetStatus').hidden = false;
}

function requestRestart(recover) {
  if (!ownsShift) return;
  tick();
  let entry;
  try { entry = recover ? lastReset() : game; } catch {}
  if (!entry) return resetWarning('이전 기록을 읽지 못했어요. 지금 기록을 그대로 둘게요.');
  restoringReset = recover;
  $('resetTitle').textContent = recover ? '이전 기록으로 돌아갈까요?' : '첫 배달부터 다시 할까요?';
  $('resetSummary').textContent = (recover ? '복구할 기록' : '지금 기록') + ' · ' + (entry.shifts+1) +
    '일 차 · ' + routeOf(entry).sign + ' · 우표 ' + number(entry.seal + entry.wheel) + '장';
  $('resetCopy').textContent = recover
    ? '지금 플레이 중인 기록을 위 기록으로 바꿔요. 소리와 조작 설정은 유지돼요.'
    : '배달 진행, 강화, 편지와 수집품을 모두 초기화해요. 소리와 조작 설정은 유지돼요. ' +
      (storageFailed ? '이 탭을 닫기 전까지' : '다음 초기화 전까지') + ' 설정에서 이번 기록을 복구할 수 있어요.';
  $('confirmReset').textContent = recover ? '이 기록 복구' : '처음부터 시작';
  $('resetPrompt').showModal();
  $('cancelReset').focus({preventScroll:true});
}

function switchRecord(state, message) {
  clearReservation();
  game = state;
  target = targetOf(game);
  lastReward = '';
  albumRevision = '';
  lastCast = lastSpark = -Infinity;
  clearTimeout(autoGainTimer);
  $('lastStamp').hidden = $('awayReceipt').hidden = $('autoGain').hidden = true;
  $('cast').classList.remove('inking');
  $('spark').textContent = '';
  $('spark').className = '';
  for (const dialog of [$('resetPrompt'),$('settings')]) if (dialog.open) dialog.close();
  $('note').before($('awayReceipt'));
  hint('');
  tick(true);
  render();
  if (message) hint(message);
  (game.mail >= target ? $('finishTitle') : $('cast')).focus({preventScroll:true});
  window.scrollTo(0,0);
}

$('resetGame').onclick = () => requestRestart(false);
$('restoreReset').onclick = () => requestRestart(true);
$('cancelReset').onclick = () => $('resetPrompt').close();
$('confirmReset').onclick = () => {
  if (!ownsShift || !$('resetPrompt').open || !$('settings').open) return;
  tick();
  let replacement;
  try {
    replacement = restoringReset ? lastReset() : initial();
    if (!replacement) throw new Error('No saved shift');
    if (!restoringReset) {
      const snapshot = JSON.stringify(game);
      if (storageFailed) recentReset = snapshot;
      else localStorage.setItem(resetKey, snapshot);
    }
    if (!storageFailed) localStorage.setItem(key, JSON.stringify(replacement));
  } catch {
    $('resetPrompt').close();
    resetWarning('저장 공간을 확인해 주세요. 지금 근무를 그대로 유지했어요.');
    return;
  }
  switchRecord(replacement, restoringReset ? '초기화 전 기록으로 돌아왔어요.' : '');
};
