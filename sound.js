/* v72: Soundscapes on the DM side (dm.html). Same ambient engine, scenes, cache and saved
   scene/volume as the character sheets page (app.js v10), shown only when
   Settings > Sound & feel > Ambient soundscapes is on. Adds a Soundscapes button to the
   DM tools header (standard DM screen and the desktop DM board, Party and Map tabs). */
(function () {
  'use strict';
  var SCENES = [
    { id: 'tavern', name: 'Tavern', icon: '\uD83C\uDF7A', sec: 75 },
    { id: 'forest', name: 'Forest', icon: '\uD83C\uDF32', sec: 56 },
    { id: 'dungeon', name: 'Dungeon / cave', icon: '\uD83D\uDD73\uFE0E', sec: 75 },
    { id: 'storm', name: 'Storm & rain', icon: '\u26C8\uFE0E', sec: 71 },
    { id: 'campfire', name: 'Campfire', icon: '\uD83D\uDD25', sec: 60 },
    { id: 'ocean', name: 'Ocean & harbor', icon: '\uD83C\uDF0A', sec: 75 },
    { id: 'market', name: 'City market', icon: '\uD83C\uDFEA', sec: 75 },
    { id: 'battle', name: 'Battle', icon: '\u2694\uFE0E', sec: 75 }
  ];
  var AMB_CACHE = 'sheets-ambience';
  var AMB_DELAY = 1105 / 44100;
  var AMB_FADE = 2.5;
  var AC = null;
  var AMB = { voices: [], playing: false, scene: null, master: null, loading: null, err: '', wantPlay: false, bufs: {} };
  function el(tag, props, kids) {
    var e = document.createElement(tag), p = props || {};
    Object.keys(p).forEach(function (k) {
      var v = p[k];
      if (v === false || v == null) return;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    });
    [].concat(kids || []).forEach(function (c) { if (c != null) e.append(c); });
    return e;
  }
  function settings() { try { return JSON.parse(localStorage.getItem('cs-settings') || '{}') || {}; } catch (e) { return {}; } }
  function saveSettings(patch) {
    var s = settings(); Object.keys(patch).forEach(function (k) { s[k] = patch[k]; });
    try { localStorage.setItem('cs-settings', JSON.stringify(s)); } catch (e) { /* ignore */ }
  }
  function ambOn() { return settings().amb === true; }
  function sceneId() { var id = settings().ambScene; return SCENES.some(function (s) { return s.id === id; }) ? id : 'tavern'; }
  function sceneOf(id) { return SCENES.filter(function (s) { return s.id === id; })[0] || SCENES[0]; }
  function ambVol() { var v = settings().ambVol; return Math.max(0, Math.min(1, v == null ? 0.6 : +v)); }
  function audioCtx() {
    if (!AC) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; try { AC = new C(); } catch (e) { return null; } }
    return AC;
  }
  function unlockAudio() {
    var c = audioCtx(); if (!c) return;
    try {
      if (c.state !== 'running' && c.resume) c.resume();
      var b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0);
    } catch (e) { /* ignore */ }
  }
  function ambMaster() {
    var c = audioCtx(); if (!c) return null;
    if (!AMB.master || AMB.master.context !== c) { AMB.master = c.createGain(); AMB.master.gain.value = ambVol(); AMB.master.connect(c.destination); }
    return AMB.master;
  }
  function ambCacheGet(url) {
    if (!window.caches) return Promise.resolve(null);
    return caches.open(AMB_CACHE).then(function (c) { return c.match(url); }).then(function (r) { return r ? r.arrayBuffer() : null; }).catch(function () { return null; });
  }
  function ambCachePut(url, buf) {
    if (!window.caches) return;
    var copy = buf.slice(0);
    caches.open(AMB_CACHE).then(function (c) { return c.put(url, new Response(copy, { headers: { 'Content-Type': 'audio/mpeg' } })); }).catch(function () { /* ignore */ });
  }
  function ambLoad(id) {
    if (AMB.bufs[id]) return Promise.resolve(AMB.bufs[id]);
    var c = audioCtx(); if (!c) return Promise.reject(new Error('no audio'));
    var url = 'assets/sound/' + id + '.mp3';
    return ambCacheGet(url).then(function (hit) {
      if (hit) return hit;
      if (navigator.onLine === false) { var e = new Error('offline'); e.offline = true; throw e; }
      return fetch(url).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); }).then(function (b) { ambCachePut(url, b); return b; });
    }).then(function (buf) {
      return new Promise(function (res, rej) { c.decodeAudioData(buf, res, rej); });
    }).then(function (audio) { AMB.bufs[id] = audio; return audio; });
  }
  function ambStartVoice(id, buf, fadeIn) {
    var c = audioCtx(), sc = sceneOf(id), g = c.createGain(), src = c.createBufferSource();
    src.buffer = buf; src.loop = true;
    var start = Math.min(AMB_DELAY, buf.duration / 4);
    src.loopStart = start; src.loopEnd = Math.min(buf.duration, start + sc.sec);
    src.connect(g); g.connect(ambMaster());
    var t = c.currentTime;
    if (fadeIn) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + AMB_FADE); } else g.gain.setValueAtTime(1, t);
    src.start(t, start);
    var v = { id: id, src: src, gain: g };
    AMB.voices.push(v);
    return v;
  }
  function ambStopVoice(v, fade) {
    var c = audioCtx(), t = c.currentTime;
    try {
      if (fade) { v.gain.gain.cancelScheduledValues(t); v.gain.gain.setValueAtTime(v.gain.gain.value, t); v.gain.gain.linearRampToValueAtTime(0.0001, t + fade); v.src.stop(t + fade + 0.05); }
      else v.src.stop();
    } catch (e) { /* already stopped */ }
    if (!fade) AMB.voices = AMB.voices.filter(function (x) { return x !== v; });
    if (fade && !v.fading) { v.fading = true; v.src.onended = function () { AMB.voices = AMB.voices.filter(function (x) { return x !== v; }); }; }
  }
  function ambStopAll(fade) { AMB.voices.slice().forEach(function (v) { ambStopVoice(v, fade); }); }
  function ambPlay(id) {
    id = id || sceneId();
    var c = audioCtx(); if (!c) { AMB.err = 'This browser cannot play audio.'; ambSync(); return; }
    unlockAudio();
    AMB.wantPlay = true; AMB.err = '';
    var token = {}; AMB.loading = token;
    ambSync();
    ambLoad(id).then(function (buf) {
      if (AMB.loading !== token || !AMB.wantPlay) return;
      AMB.loading = null;
      var current = AMB.voices.filter(function (v) { return v.id === id && !v.fading; });
      if (!(AMB.playing && current.length)) {
        var others = AMB.voices.filter(function (v) { return !v.fading; });
        ambStartVoice(id, buf, others.length > 0 || AMB.playing);
        others.forEach(function (v) { ambStopVoice(v, AMB_FADE); });
      }
      AMB.playing = true; AMB.scene = id;
      ambSync();
    }).catch(function (e) {
      if (AMB.loading !== token) return;
      AMB.loading = null; AMB.wantPlay = false;
      AMB.err = e && e.offline ? 'You\u2019re offline and this scene hasn\u2019t been downloaded yet. Scenes you\u2019ve played before work offline.' : 'Couldn\u2019t load this scene. Check your connection and try again.';
      if (!AMB.voices.length) AMB.playing = false;
      ambSync();
    });
  }
  function ambPause() {
    AMB.wantPlay = false; AMB.loading = null;
    ambStopAll(0.6); AMB.playing = false;
    ambSync();
  }
  function ambSetScene(id) {
    saveSettings({ ambScene: id });
    if (AMB.playing || AMB.wantPlay) ambPlay(id); else { AMB.scene = id; ambSync(); }
  }
  function ambSetVol(v) {
    saveSettings({ ambVol: v });
    if (AMB.master) { var c = audioCtx(); AMB.master.gain.cancelScheduledValues(c.currentTime); AMB.master.gain.setTargetAtTime(ambVol(), c.currentTime, 0.03); }
    ambSync();
  }
  /* iPhone can stop audio when the screen locks or the app goes to the background: resume when it comes back */
  function ambResumeIfNeeded() {
    if (!AC) return;
    if (AMB.wantPlay && AC.state !== 'running' && AC.resume) {
      AC.resume().then(function () { ambSync(); }).catch(function () { ambSync(); });
    }
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') ambResumeIfNeeded(); });
  window.addEventListener('pageshow', ambResumeIfNeeded);
  window.addEventListener('focus', ambResumeIfNeeded);
  ['pointerdown', 'touchend', 'click'].forEach(function (ev) { document.addEventListener(ev, function () { if (ambOn() && AMB.wantPlay) ambResumeIfNeeded(); }, true); });

  /* ---------- UI ---------- */
  var btnEl = null, panels = [], modal = null;
  function ambSyncBtn() {
    if (!btnEl || !btnEl.isConnected) return;
    var sc = sceneOf(AMB.playing || AMB.wantPlay ? (AMB.scene || sceneId()) : sceneId());
    btnEl.textContent = AMB.loading ? '\u2026' : AMB.playing ? '\uD83C\uDFB5' : '\uD83C\uDFB6';
    btnEl.classList.toggle('on', !!AMB.playing);
    btnEl.setAttribute('aria-label', 'Soundscapes: ' + sc.name + (AMB.playing ? ', playing' : ', paused'));
  }
  function ambSync() { ambSyncBtn(); panels = panels.filter(function (p) { return p.isConnected; }); panels.forEach(function (p) { p.refresh(); }); }
  function ambControls() {
    var box = el('div', { class: 'ambctl compact' });
    var chips = el('div', { class: 'ambscenes', id: 'dm-amb-scenes' });
    var play = el('button', { class: 'btn', id: 'dm-amb-play', type: 'button' });
    var vol = el('input', { type: 'range', min: '0', max: '100', step: '1', id: 'dm-amb-vol', 'aria-label': 'Soundscape volume' });
    var stat = el('p', { class: 'ambstat', id: 'dm-amb-status', 'aria-live': 'polite' });
    vol.addEventListener('input', function () { ambSetVol(+vol.value / 100); });
    play.addEventListener('click', function () { if (AMB.playing || AMB.wantPlay) ambPause(); else ambPlay(); });
    SCENES.forEach(function (s) {
      chips.append(el('button', { type: 'button', class: 'chip ambchip', id: 'dm-amb-' + s.id, 'data-scene': s.id, text: s.icon + ' ' + s.name, onclick: function () { ambSetScene(s.id); } }));
    });
    box.append(chips, el('div', { class: 'ambrow' }, [play, el('label', { class: 'ambvol' }, [el('span', { class: 'lbl', text: 'Volume' }), vol])]), stat);
    box.refresh = function () {
      var sel = sceneId();
      chips.querySelectorAll('.ambchip').forEach(function (b) { b.classList.toggle('on', b.dataset.scene === sel); b.setAttribute('aria-pressed', String(b.dataset.scene === sel)); });
      play.textContent = AMB.playing || AMB.wantPlay ? '\u23F8 Pause' : '\u25B6 Play';
      if (document.activeElement !== vol) vol.value = String(Math.round(ambVol() * 100));
      var sc = sceneOf(sel);
      stat.textContent = AMB.err ? AMB.err : AMB.loading ? 'Loading ' + sc.name + '\u2026' : AMB.playing ? 'Playing: ' + sceneOf(AMB.scene || sel).name : 'Paused';
      stat.classList.toggle('err', !!AMB.err);
    };
    box.refresh();
    panels.push(box);
    return box;
  }
  function closePanel() { if (modal) { modal.remove(); modal = null; } }
  function ambPanel() {
    closePanel();
    unlockAudio();
    var ctl = ambControls();
    modal = el('div', { class: 'modal', id: 'dm-amb-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Soundscapes', onclick: function (e) { if (e.target === modal) closePanel(); } },
      [el('div', { class: 'mbox' }, [el('h2', { text: 'Soundscapes' }), ctl,
        el('p', { class: 'attrib', text: 'Turn Soundscapes on or off in Settings \u2699\uFE0E \u203a Sound & feel on the Sheets page.' }),
        el('button', { class: 'btn alt', id: 'dm-amb-close', type: 'button', text: 'Close', onclick: closePanel })])]);
    document.body.append(modal);
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal) closePanel(); });

  /* Header button: only while the Ambient soundscapes switch is on. */
  function headerBtn() {
    if (!ambOn()) { btnEl = null; return null; }
    btnEl = el('button', { type: 'button', class: 'hdr-pdf gear dmambbtn', id: 'dm-amb-btn', 'aria-label': 'Soundscapes', title: 'Soundscapes', onclick: ambPanel });
    ambSyncBtn();
    return btnEl;
  }
  function syncFromSettings() {
    if (!ambOn() && (AMB.playing || AMB.wantPlay)) { ambPause(); closePanel(); }
    if (AMB.master && AC) { try { AMB.master.gain.setTargetAtTime(ambVol(), AC.currentTime, 0.03); } catch (e) { /* ignore */ } }
    ambSync();
  }
  window.addEventListener('storage', function (e) {
    if (e.key !== 'cs-settings' && e.key !== null) return;
    var bar = document.querySelector('#app .bar');
    if (bar) {
      var has = !!document.getElementById('dm-amb-btn');
      if (ambOn() && !has) { var h = document.getElementById('help-btn'); var b = headerBtn(); if (b) bar.insertBefore(b, h || null); }
      if (!ambOn() && has) document.getElementById('dm-amb-btn').remove();
    }
    syncFromSettings();
  });
  window.CSDmSound = { setScene: function (id) { if (!SCENES.some(function (x) { return x.id === id; })) return false; ambSetScene(id); if (ambOn() && !(AMB.playing || AMB.wantPlay)) ambPlay(id); return true; }, scene: sceneId, scenes: function () { return SCENES.map(function (x) { return x.id; }); }, headerBtn: headerBtn, state: function () { return { AMB: AMB, AC: AC }; } };
})();
