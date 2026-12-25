
/* v23: table display. Joins the DM's session as a viewer and shows the map full-screen with fog applied.
   Read-only: it never sends anything except "I am a viewer". */
(function () {
  'use strict';
  var app = document.getElementById('app');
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
  function applyTheme() {
    var t = settings().theme, root = document.documentElement;
    if (t === 'light' || t === 'dark') root.setAttribute('data-theme', t); else root.removeAttribute('data-theme');
  }
  var scriptP = {};
  function loadScript(src) {
    if (!scriptP[src]) scriptP[src] = new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = src; s.onload = res;
      s.onerror = function () { delete scriptP[src]; rej(new Error('Could not load ' + src)); };
      document.head.append(s);
    });
    return scriptP[src];
  }
  var KEY = 'cs-table-display';
  var conn = null, status = '', code = '', state = null, img = '', imgId = '', rx = null;
  var canvas = null, box = null, wake = null;
  function saved() { try { return sessionStorage.getItem(KEY) || ''; } catch (e) { return ''; } }
  function save(c) { try { if (c) sessionStorage.setItem(KEY, c); else sessionStorage.removeItem(KEY); } catch (e) { /* ignore */ } }

  function onData(d) {
    if (!d || typeof d !== 'object') return;
    if (d.type === 'mapimg') {
      if (!rx) rx = new window.CSMap.ImageRx();
      if (d.n === 0) { img = ''; imgId = ''; draw(); return; }
      var got = rx.add(d);
      if (got) { img = got.img; imgId = got.id; draw(); }
    } else if (d.type === 'mapstate') {
      state = d; draw();
    } else if (d.type === 'mappin') {   // v51: map ping from the DM or a player
      if (canvas && state && window.CSFx && window.CSFx.ping && (d.table == null || state.table == null || Number(d.table) === Number(state.table))) window.CSFx.ping(canvas, d.x, d.y, d.label || '');
    }
  }
  function draw() {
    if (!conn) return;
    var stage = document.getElementById('td-stage');
    if (!stage) return;
    var msg = document.getElementById('td-msg');
    if (!state || !state.on) {
      if (msg) { msg.hidden = false; msg.textContent = status === 'connected' ? 'Waiting for the DM to share a map\u2026' : statusText(); }
      if (canvas) canvas.hidden = true;
      return;
    }
    if (msg) msg.hidden = true;
    canvas.hidden = false;
    window.CSMap.fitCanvas(canvas, stage, state.w, state.h);
    canvas.setAttribute('data-map', JSON.stringify({ img: img.length, grid: !!state.grid, fogOn: !!state.fogOn, tokens: state.tokens, aoe: state.aoe || [], pins: state.pins || [], strokes: state.strokes || [], hazards: state.hazards || [] }));
    window.CSMap.draw(canvas, { img: img, grid: state.grid, cols: state.cols, fog: state.fogOn ? state.fog : null, tokens: state.tokens, dm: false, redraw: draw, minis: !!state.minis, props: state.props || null,
      aoe: state.aoe || null, pins: state.pins || null, strokes: state.strokes || null, hazards: state.hazards || null, statusesOn: state.statusesOn !== false });   // v52 + v63
    if (window.CSFx) window.CSFx.attach(canvas, state.fx || null);   // v41
    paintName();
    paintStatus();
  }
  /* v28: after a while without reaching the DM, say why instead of an endless "Reconnecting\u2026" */
  var UNREACH_MS = window.CS_DISPLAY_FAST ? 3000 : 15000;
  var downSince = 0, unreachT = null;
  var UNREACH_MSG = 'Can\u2019t reach the DM. Keep DM tools open on the DM device.';
  function unreachable() { return !!conn && status !== 'connected' && downSince && Date.now() - downSince >= UNREACH_MS; }
  function noteStatus() {
    if (!conn || status === 'connected') { downSince = 0; clearTimeout(unreachT); unreachT = null; return; }
    if (!downSince) downSince = Date.now();
    if (!unreachT) unreachT = setTimeout(function () { unreachT = null; paintStatus(); draw(); }, Math.max(50, UNREACH_MS - (Date.now() - downSince)) + 20);
  }
  function statusText() {
    if (unreachable()) return UNREACH_MSG;
    return status === 'connected' ? 'Connected' : status === 'notfound' ? 'No table with that code yet, retrying\u2026' : status === 'reconnecting' ? 'Reconnecting\u2026' : 'Connecting\u2026';
  }
  function paintName() {   // v27: table name, small, in a corner
    var n = document.getElementById('td-table'); if (!n) return;
    var nm = state && state.on && state.tableName ? String(state.tableName) : '';
    n.textContent = nm; n.hidden = !nm;
  }
  function paintStatus() {
    var n = document.getElementById('td-status'); if (!n) return;
    n.textContent = statusText(); n.className = 'tableind tdstatus ' + (status === 'connected' ? 'ok' : 'wait');
  }
  setInterval(function () { if (conn && status === 'connected') { try { conn.send({ type: 'ping' }); } catch (e) { /* ignore */ } } }, 5000);
  function viewerId() {
    var v = ''; try { v = sessionStorage.getItem('cs-table-display-id') || ''; } catch (e) { /* ignore */ }
    if (!v) { v = 'v' + Math.random().toString(36).slice(2, 10); try { sessionStorage.setItem('cs-table-display-id', v); } catch (e) { /* ignore */ } }
    return v;
  }
  function keepAwake() {
    if (!navigator.wakeLock) return;
    navigator.wakeLock.request('screen').then(function (w) { wake = w; }, function () { /* not allowed */ });
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && conn) keepAwake(); });

  function join(c) {
    c = window.CSTable ? window.CSTable.normCode(c) : String(c || '').toUpperCase();
    if (c.length < 4) return;
    code = c; save(c); state = null; img = '';
    conn = window.CSTable.join(code, {
      onStatus: function (s) { status = s; noteStatus(); paintStatus(); if (s !== 'connected') draw(); },
      onConnected: function () { conn.send({ type: 'viewer', vid: viewerId() }); conn.send({ type: 'mapneed' }); paintStatus(); },
      onData: onData,
      onKicked: function () { conn = null; save(''); status = ''; render(); },
      onRemoved: function (d) { conn = null; save(''); status = ''; state = null; render(); }
    });
    noteStatus();
    render(); keepAwake();
  }
  function leave() {
    if (conn) { try { conn.close(); } catch (e) { /* ignore */ } }
    conn = null; save(''); status = ''; state = null; noteStatus();
    try { if (wake) wake.release(); } catch (e) { /* ignore */ }
    render();
  }
  function fullscreen() {
    var d = document.documentElement;
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (d.requestFullscreen) d.requestFullscreen().catch(function () {});
      else if (d.webkitRequestFullscreen) d.webkitRequestFullscreen();
    } catch (e) { /* ignore */ }
  }
  function render() {
    if (!conn) {
      var inp = el('input', { type: 'text', id: 'td-code', 'aria-label': 'Join code', placeholder: 'Join code', autocapitalize: 'characters', autocomplete: 'off', maxlength: '8', class: 'joincode' });
      var pre = /^#\/?([A-Za-z0-9]{4,8})$/.exec(location.hash); if (pre) inp.value = pre[1].toUpperCase();
      app.replaceChildren(
        el('div', { class: 'bar' }, [el('a', { class: 'back', href: 'index.html', text: '\u2039 Sheets' }), el('h1', { text: 'Table display' })]),
        el('div', { class: 'home' }, [el('div', { class: 'pcard dmstart' }, [
          el('h2', { text: 'Show the table map' }),
          el('p', { class: 'mmsg', text: 'For a tablet or TV in the middle of the table. Enter the join code from the DM screen. This display only watches: it shows the map, tokens and fog, and cannot change anything.' }),
          inp,
          el('button', { class: 'btn', id: 'td-join', text: 'Show map', onclick: function () { join(inp.value); } })]),
          el('p', { class: 'appver', text: 'Version ' + (window.APP_VERSION || '') })]));
      return;
    }
    canvas = el('canvas', { id: 'td-canvas', 'aria-label': 'Table map' });
    box = el('div', { class: 'tdstage', id: 'td-stage' }, [canvas, el('p', { class: 'tdmsg', id: 'td-msg' }), el('span', { class: 'tdtname', id: 'td-table', hidden: true })]);
    app.replaceChildren(
      el('div', { class: 'tdbar', id: 'td-bar' }, [
        el('span', { class: 'tableind tdstatus', id: 'td-status', role: 'status' }),
        el('span', { class: 'tdcode', text: 'Code ' + code }),
        el('button', { type: 'button', class: 'btn alt small', id: 'td-full', text: 'Full screen', onclick: fullscreen }),
        el('button', { type: 'button', class: 'btn alt small', id: 'td-leave', text: 'Leave', onclick: leave })]),
      box);
    paintStatus(); draw();
  }
  function libs() {
    return loadScript('table.js').then(function () {
      var jobs = [loadScript('map.js').then(function () { return loadScript('map-addons.js').catch(function () {}); }).then(function () { return loadScript('fx.js').catch(function () { /* add-ons optional */ }); })];
      if (!window.CS_TABLE_MOCK && !window.Peer) jobs.push(loadScript('vendor/peerjs.min.js'));
      return Promise.all(jobs);
    });
  }
  applyTheme();
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme); } catch (e) { /* old Safari */ }
  render();
  window.addEventListener('resize', function () { draw(); });
  libs().then(function () {
    var prev = saved();
    var link = /^#\/?([A-Za-z0-9]{4,8})$/.exec(location.hash);
    if (prev) join(prev);
    else if (link) render();
  }, function () { /* offline */ });
  if ('serviceWorker' in navigator) window.addEventListener('load', function () { navigator.serviceWorker.register('service-worker.js').catch(function () {}); });
})();
