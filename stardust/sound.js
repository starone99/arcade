'use strict';

const postSound = (() => {
  const toggle = document.getElementById('sound');
  const volume = document.getElementById('volume');
  const Audio = window.AudioContext || window.webkitAudioContext;
  const preferenceKey = 'arcade.moonpost.sound';
  const volumeKey = 'arcade.moonpost.volume';
  const cache = new Map(), takes = new Map(), active = new Set();
  let context, master, enabled = true, level = .65;

  function readSettings() {
    try {
      enabled = localStorage.getItem(preferenceKey) !== 'off';
      const saved = Number(localStorage.getItem(volumeKey));
      level = saved > 0 && saved <= 1 ? saved : .65;
    } catch {}
  }

  function refresh() {
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.title = enabled ? '효과음 끄기' : '효과음 켜기';
    toggle.querySelector('span').textContent = enabled ? '소리 켜짐' : '소리 꺼짐';
    volume.value = enabled ? Math.round(level * 100) : 0;
    volume.nextElementSibling.textContent = enabled ? volume.value + '%' : '꺼짐';
    if (!enabled) stop();
    else if (master) master.gain.setTargetAtTime(level,context.currentTime,.009);
  }

  function stop() {
    if (!context) return;
    for (const voice of active) {
      try { voice.source.stop(); } catch {}
    }
    active.clear();
    try { context.close().catch(() => {}); } catch {}
    master = context = null;
  }

  function unlock() {
    if (!enabled || !Audio || document.hidden) return;
    try {
      if (!context || context.state === 'closed') {
        context = new Audio({latencyHint:'interactive'});
        master = context.createGain();
        master.gain.value = level;
        master.connect(context.destination);
      }
      if (context.state !== 'running') context.resume().catch(() => {});
    } catch { stop(); }
  }

  function soundBuffer(cue) {
    const count = postFoley.clips[cue][2];
    const take = ((takes.get(cue) ?? -1)+1) % count;
    takes.set(cue,take);
    const id = cue+take;
    if (!cache.has(id)) {
      const samples = postFoley.render(cue,take);
      const buffer = context.createBuffer(1,samples.length,postFoley.rate);
      buffer.getChannelData(0).set(samples);
      cache.set(id,buffer);
    }
    return cache.get(id);
  }

  // Never unlock audio on a background timer. Fade out the oldest tail when
  // flipping quickly through a book, leaving headroom for the next action.
  function play(cue,delay=0,gain=1,passive=false) {
    if (!enabled || !Audio || document.hidden || !Object.hasOwn(postFoley.clips,cue)) return;
    if (!passive && (!context || context.state !== 'running')) unlock();
    if (!context || context.state === 'closed' || (passive && context.state !== 'running')) return;
    try {
      const buffer = soundBuffer(cue);
      const now = context.currentTime;
      if (active.size >= 3) {
        const old = active.values().next().value;
        active.delete(old);
        old.level.gain.setTargetAtTime(0,now,.004);
        old.source.stop(now+.022);
      }
      const source = context.createBufferSource();
      source.buffer = buffer;
      const bus = context.createGain();
      bus.gain.value = gain / (1 + active.size * .09);
      source.connect(bus);
      bus.connect(master);
      const voice = {source, level:bus};
      source.onended = () => {
        active.delete(voice);
        source.disconnect();
        bus.disconnect();
      };
      active.add(voice);
      source.start(now+delay);
    } catch { stop(); }
  }

  toggle.onclick = () => {
    enabled = !enabled;
    try { localStorage.setItem(preferenceKey, enabled ? 'on' : 'off'); } catch {}
    refresh();
    if (enabled) play('stamp');
  };
  volume.oninput = () => {
    enabled = Number(volume.value) > 0;
    if (enabled) level = Number(volume.value) / 100;
    try {
      localStorage.setItem(volumeKey, level);
      localStorage.setItem(preferenceKey, enabled ? 'on' : 'off');
    } catch {}
    refresh();
    unlock();
  };
  volume.onchange = () => play('stamp');
  window.addEventListener('storage', event => {
    if (event.key !== preferenceKey && event.key !== volumeKey && event.key !== null) return;
    readSettings();
    refresh();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('pagehide',stop);
  toggle.hidden = volume.parentElement.hidden = !Audio;
  readSettings();
  refresh();
  return {unlock, play};
})();
