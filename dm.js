
/* v22: DM tools page. v23: optional Map tab (Settings > Table map). Hosts a table session (PeerJS) and shows the party live. Read-only in this stage. */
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
    var dark = t === 'dark' || (t !== 'light' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) { m.setAttribute('content', dark ? '#1d1812' : '#f4ead5'); });
  }
  var toastEl = document.getElementById('toast'), toastT;
  function toast(msg) { toastEl.textContent = msg; toastEl.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('show'); }, 2500); }
  var scriptP = {};
  function loadScript(src) {
    if (!scriptP[src]) scriptP[src] = new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = src; s.onload = res;
      s.onerror = function () { delete scriptP[src]; rej(new Error('Could not load ' + src)); };
      document.head.append(s);
    });
    return scriptP[src];
  }
  var SESSION_KEY = 'cs-dm-session';
  var session = null; // host handle
  var hostStatus = '';
  function savedCode() { try { return sessionStorage.getItem(SESSION_KEY) || ''; } catch (e) { return ''; } }
  function saveCode(c) { try { if (c) sessionStorage.setItem(SESSION_KEY, c); else sessionStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ } }
  function joinLink(code) {
    var base = location.href.replace(/dm\.html.*$/, '').replace(/[?#].*$/, '');
    return base + 'index.html#/join/' + code;
  }
  function loadLibs() {
    return loadScript('table.js').then(function () {
      var jobs = [loadScript('vendor/qrcode.js')];
      if (!window.CS_TABLE_MOCK && !window.Peer) jobs.push(loadScript('vendor/peerjs.min.js'));
      return Promise.all(jobs);
    });
  }
  function startSession(code) {
    loadLibs().then(function () {
      if (session) return;
      session = window.CSTable.host({
        code: code || '',
        onReady: function (c) { saveCode(c); render(); },
        onStatus: function (s) { hostStatus = s; paintStatus(); },
        onChange: function () { renderParty(); if (MAP_ON && M) { syncTokens(); renderTokenList(); drawMap(); broadcastMap(); } },
        onMessage: function (id, d, p) { onMsg25(id, d, p); if (MAP_ON) onPeerMessage(id, d, p); if (d && d.type !== 'ping') refreshSoon(); },
        onLeave: function (id, p) { var sid = sheetOf(p); if (sid) removeTokenFor(sid); if (MAP_ON) onPeerGone(id); refreshSoon(); }
      });
      render();
    }, function () { toast('Could not load the connection code. Connect to the internet once.'); });
  }
  function endSession() {
    if (!window.confirm('End the session? Players will be disconnected.')) return;
    if (session) { Object.keys(session.peers).forEach(function (id) { try { session.peers[id].send({ type: 'kicked' }); } catch (e) { /* ignore */ } }); session.close(); }
    session = null; saveCode(''); render();
  }
  function statusText() {
    if (!session) return '';
    if (hostStatus === 'ready') return 'Session open';
    if (hostStatus === 'reconnecting') return 'Reconnecting to the relay\u2026';
    if (hostStatus.indexOf('error') === 0) return 'Connection problem. Check the internet connection.';
    return 'Starting\u2026';
  }
  function paintStatus() { var n = document.getElementById('dm-status'); if (n) { n.textContent = statusText(); n.className = 'tableind ' + (hostStatus === 'ready' ? 'ok' : 'wait'); } }

  function stat(label, value, cls) {
    return el('div', { class: 'dmstat' + (cls ? ' ' + cls : '') }, [el('small', { text: label }), el('b', { text: value })]);
  }
  function partyCard(peerId, p) {
    var s = p.summary;
    var dc0 = isDisconnected(p);
    if (!s) return el('div', { class: 'dmcard' + (dc0 ? ' dc' : ''), 'data-peer': peerId }, [el('p', { class: 'mmsg', text: 'Player connected, waiting for their character\u2026' }),
      el('div', { class: 'dmcardfoot' }, [dc0 ? el('span', { class: 'dcbadge', text: 'Disconnected' }) : null, removeBtn(peerId, 'player')])]);
    var hp = (s.hp !== '' ? s.hp : '?') + ' / ' + (s.hpMax !== '' ? s.hpMax : '?') + (s.hpTemp ? ' (+' + s.hpTemp + ' temp)' : '');
    var img = s.portrait && /^data:image\/(jpeg|png|webp|gif);base64,/.test(s.portrait) ? el('img', { class: 'dmportrait', src: s.portrait, alt: '' }) : el('div', { class: 'dmportrait none', 'aria-hidden': 'true', text: (s.name || '?').slice(0, 1) });
    var conds = Array.isArray(s.conditions) ? s.conditions : [];
    var slots = Array.isArray(s.slots) ? s.slots : [];
    var dc = isDisconnected(p);
    return el('div', { class: 'dmcard' + (dc ? ' dc' : ''), 'data-peer': peerId, 'data-sheet': s.id || '' }, [
      el('div', { class: 'dmhead' }, [img, el('div', { class: 'dmname' }, [el('b', { text: s.name || 'Unnamed' }), s.type === 'familiar' ? el('span', { class: 'badge', text: 'Familiar' }) : null])]),
      el('div', { class: 'dmstats' }, [stat('HP', hp, 'hp'), stat('AC', s.ac !== '' && s.ac != null ? s.ac : '\u2014')]),
      el('div', { class: 'dmline' }, [el('small', { text: 'Conditions' }), el('span', { class: 'dmconds' }, conds.length ? conds.map(function (c) { return el('span', { class: 'dmchip', text: String(c) }); }) : [el('span', { class: 'dmmuted', text: 'None' })])]),
      s.type === 'familiar' ? null : el('div', { class: 'dmline' }, [el('small', { text: 'Spell slots used' }), el('span', { class: 'dmslots' }, slots.length ? slots.map(function (x) { return el('span', { class: 'dmslot' + (x.used >= x.max ? ' spent' : ''), text: 'L' + x.l + ': ' + x.used + '/' + x.max }); }) : [el('span', { class: 'dmmuted', text: 'None' })])]),
      s.conc ? el('div', { class: 'dmline conc' }, [el('small', { text: 'Concentrating' }), el('span', { text: String(s.conc) })]) : null,
      el('div', { class: 'dmcardfoot' }, [dc ? el('span', { class: 'dcbadge', text: 'Disconnected' }) : null, removeBtn(peerId, s.name || 'player')])
    ]);
  }
  function renderParty() {
    var box = document.getElementById('dm-party'); if (!box || !session) return;
    var ids = Object.keys(session.peers).filter(function (id) { return !(MAP_ON && isViewer(session.peers[id])); });
    var cnt = document.getElementById('dm-count'); if (cnt) cnt.textContent = ids.length + (ids.length === 1 ? ' player' : ' players');
    if (!ids.length) { box.replaceChildren(el('div', { class: 'empty', id: 'dm-empty' }, [el('b', { text: 'No players yet' }), 'Players turn on Settings \u203a Table connect, tap "Join table" on their character and enter the code or scan the QR.'])); return; }
    box.replaceChildren.apply(box, ids.map(function (id) { return partyCard(id, session.peers[id]); }));
  }
  function render() {
    var bar = el('div', { class: 'bar' }, [el('a', { class: 'back', href: 'index.html', text: '\u2039 Sheets' }), el('h1', { text: 'DM tools' })]);
    var body = el('div', { class: 'home dmbody' });
    mapCanvas = null;
    if (session && MAP_ON) body.append(tabBar());
    var showMap = !!(session && MAP_ON && dmTab === 'map');
    if (!session) {
      body.append(el('div', { class: 'pcard dmstart' }, [
        el('h2', { text: 'Start a session' }),
        el('p', { class: 'mmsg', text: 'Players join with a short code or by scanning a QR code. You see each joined character live: HP, AC, conditions, spell slots and concentration. Keep this page open during the game.' }),
        el('button', { class: 'btn', id: 'dm-start', text: 'Start session', onclick: function () { startSession(''); } })]));
    } else {
      var code = session.code || '\u2026\u2026\u2026';
      var qrBox = el('div', { class: 'dmqr', id: 'dm-qr' });
      if (session.code && window.qrcode) {
        var qr = window.qrcode(0, 'M'); qr.addData(joinLink(session.code), 'Byte'); qr.make();
        qrBox.innerHTML = qr.createSvgTag({ cellSize: 5, margin: 2, scalable: true });
      }
      body.append(el('div', { class: 'pcard dmcode' }, [
        el('div', { class: 'dmcodehead' }, [el('div', {}, [el('small', { text: 'Join code' }), el('div', { class: 'dmcodeval', id: 'dm-code', text: code })]),
          el('span', { id: 'dm-status', class: 'tableind', role: 'status' })]),
        qrBox,
        el('p', { class: 'phint', text: 'Players: Settings \u203a Table connect on, then "Join table" on their character. Scanning the QR with the phone camera opens the app with the code filled in.' }),
        el('div', { class: 'dmbtnrow' }, [resetBtn(), el('button', { class: 'btn alt', id: 'dm-end', text: 'End session', onclick: endSession })])]));
      if (showMap) body.append(el('div', { id: 'dm-map', class: 'dmmap' }));
      else {
        body.append(el('div', { class: 'dmpartyhd' }, [el('h2', { text: 'Party' }), el('span', { id: 'dm-count', class: 'dmmuted' })]));
        body.append(el('div', { id: 'dm-party', class: 'dmparty' }));
        body.append(screensCard());
      }
    }
    body.append(el('p', { class: 'appver', text: 'Version ' + (window.APP_VERSION || '') }));
    app.replaceChildren(bar, body);
    paintStatus();
    if (showMap) renderMapTab();
    else if (session) { renderParty(); renderScreens(); }
  }
  window.addEventListener('resize', function () { drawMapSafe(); });
  function drawMapSafe() { if (MAP_ON && mapCanvas) drawMap(); }
  /* =====================================================================
     v23: Map tab (only when Settings > Table map is on). The map picture stays on this device;
     players and the table display get the picture, token positions and only the fog they may see. */
  var MAP_ON = settings().map === true;
  var dmTab = 'party';
  try { dmTab = sessionStorage.getItem('cs-dm-tab') === 'map' ? 'map' : 'party'; } catch (e) { /* ignore */ }
  var M = null;            // map state
  var mapTool = 'move', brushSize = 0.06, monsterN = 0;
  var mapCanvas = null, mapBox = null, drag = null, saveT = null;
  var MKEY = 'dm';
  function defaultMap() {
    return { v: 1, img: '', imgId: '', w: 4, h: 3, grid: false, cols: 20, allowMove: false, tokens: [], fogOn: false,
      fog: { cols: 48, rows: 36, cells: window.CSMap.newFog(48, 36, 0) } };
  }
  function fixMap(m) {
    var d = defaultMap();
    if (!m || typeof m !== 'object') return d;
    Object.keys(d).forEach(function (k) { if (m[k] !== undefined) d[k] = m[k]; });
    if (!d.fog || !Array.isArray(d.fog.cells) || d.fog.cells.length !== d.fog.cols * d.fog.rows) d.fog = { cols: 48, rows: window.CSMap.fogRows(48, d.h / d.w * 48), cells: [] };
    if (!d.fog.cells.length) d.fog.cells = window.CSMap.newFog(d.fog.cols, d.fog.rows, 0);
    if (!Array.isArray(d.tokens)) d.tokens = [];
    return d;
  }
  function saveMap() { clearTimeout(saveT); saveT = setTimeout(function () { if (M && window.CSMap) window.CSMap.save(MKEY, M); }, 250); }
  function loadMapLib() {
    return loadScript('map.js');
  }
  function uid() { return Math.random().toString(36).slice(2, 9); }

  function isViewer(p) { return p && p.role === 'viewer'; }
  function syncTokens() {
    // one portrait token per joined character
    if (!M || !session) return false;
    var changed = false, live = {};
    Object.keys(session.peers).forEach(function (pid) {
      var p = session.peers[pid]; if (isViewer(p) || !p.summary) return;
      var s = p.summary, sid = String(s.id || pid); live[sid] = true;
      var t = M.tokens.filter(function (x) { return x.kind === 'pc' && x.sheetId === sid; })[0];
      if (!t) {
        var n = M.tokens.filter(function (x) { return x.kind === 'pc'; }).length;
        t = { id: 'pc-' + sid, kind: 'pc', sheetId: sid, x: 0.08 + (n % 6) * 0.07, y: 0.9, name: '', portrait: '' };
        M.tokens.push(t); changed = true;
      }
      if (t.peerId !== pid) { t.peerId = pid; changed = true; }
      if (!t.online) { t.online = true; changed = true; }
      if (t.name !== (s.name || 'Unnamed')) { t.name = s.name || 'Unnamed'; changed = true; }
      var por = typeof s.portrait === 'string' && /^data:image\//.test(s.portrait) ? s.portrait : '';
      if (t.portrait !== por) { t.portrait = por; changed = true; }
    });
    M.tokens.forEach(function (t) {
      if (t.kind === 'pc' && !live[t.sheetId] && t.online) { t.online = false; changed = true; }
    });
    if (changed) saveMap();
    return changed;
  }

  function fogCopy() { return { cols: M.fog.cols, rows: M.fog.rows, cells: M.fog.cells.slice() }; }
  function publicTokens(forSheet) {
    return M.tokens.filter(function (t) {
      if (forSheet && t.kind === 'pc' && t.sheetId === forSheet) return true;   // you always see your own token
      if (t.hidden) return false;
      return !(M.fogOn && window.CSMap.isFogged(M.fog, t.x, t.y));
    }).map(function (t) {
      return { id: t.id, kind: t.kind, sheetId: t.sheetId || '', name: t.name, portrait: t.portrait || '', color: t.color || '', x: t.x, y: t.y };
    });
  }
  function mapStateFor(p) {
    var sheet = !isViewer(p) && p.summary ? String(p.summary.id || '') : '';
    return { type: 'mapstate', on: true, imgId: M.img ? M.imgId : '', w: M.w, h: M.h, grid: !!M.grid, cols: M.cols,
      allowMove: !!M.allowMove && !!sheet, me: sheet, fogOn: !!M.fogOn,
      fog: M.fogOn ? fogCopy() : null, tokens: publicTokens(sheet) };
  }
  function sendMapTo(pid) {
    if (!session || !MAP_ON || !M) return;
    var p = session.peers[pid]; if (!p) return;
    if (!isViewer(p) && !p.summary) return;   // wait until we know who this is
    if (M.img && p.mapImg !== M.imgId) { p.mapImg = M.imgId; window.CSMap.sendImage(function (d) { session.send(pid, d); }, M.imgId, M.img); }
    if (!M.img) session.send(pid, { type: 'mapimg', id: '', part: -1, n: 0 });
    session.send(pid, mapStateFor(p));
  }
  var bcT = null;
  function broadcastMap() {
    if (!session || !MAP_ON || !M) return;
    clearTimeout(bcT);
    bcT = setTimeout(function () { if (session) Object.keys(session.peers).forEach(sendMapTo); }, 60);
  }
  function onPeerMessage(pid, d, p) {
    if (!MAP_ON || !d || typeof d !== 'object') return;
    if (d.type === 'summary' || d.type === 'hello' || d.type === 'viewer' || d.type === 'mapneed') {
      if (!M) return;
      syncTokens();
      if (d.type === 'mapneed' && p) p.mapImg = null;
      sendMapTo(pid);
      if (dmTab === 'map') drawMap();
      renderTokenList();
    } else if (d.type === 'tokenmove' && M && p && p.summary && !isViewer(p)) {
      if (!M.allowMove) return;
      var sid = String(p.summary.id || ''), x = Number(d.x), y = Number(d.y);
      if (!isFinite(x) || !isFinite(y)) return;
      var t = M.tokens.filter(function (q) { return q.kind === 'pc' && q.sheetId === sid; })[0];
      if (!t) return;
      t.x = Math.max(0, Math.min(1, x)); t.y = Math.max(0, Math.min(1, y));
      saveMap(); drawMap(); broadcastMap();
    }
  }
  function onPeerGone(pid) {
    if (!MAP_ON || !M) return;
    syncTokens(); broadcastMap(); renderTokenList(); drawMap();
  }

  /* ---------------- map drawing (DM) ---------------- */
  function drawMap() {
    if (!mapCanvas || !M || dmTab !== 'map') return;
    window.CSMap.fitCanvas(mapCanvas, mapBox, M.w, M.h);
    window.CSMap.draw(mapCanvas, { img: M.img, grid: M.grid, cols: M.cols, fog: M.fogOn ? M.fog : null, tokens: M.tokens, dm: true,
      previewRect: drag && drag.kind === 'rect' ? drag : null, redraw: drawMap });
  }
  function aspect() { return (M.h || 3) / (M.w || 4); }
  function onDown(e) {
    if (!M) return;
    e.preventDefault();
    var p = window.CSMap.pos(mapCanvas, e);
    try { mapCanvas.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
    if (mapTool === 'move') {
      var t = window.CSMap.tokenAt(M.tokens, p.x, p.y, M.cols, 1 / aspect());
      drag = t ? { kind: 'token', t: t } : null;
      if (t) { t.x = p.x; t.y = p.y; drawMap(); }
      selectToken(t ? t.id : null);
    } else if (mapTool === 'rect-reveal' || mapTool === 'rect-hide') {
      drag = { kind: 'rect', x0: p.x, y0: p.y, x1: p.x, y1: p.y, val: mapTool === 'rect-hide' ? 1 : 0 };
    } else {
      drag = { kind: 'brush', val: mapTool === 'hide' ? 1 : 0 };
      window.CSMap.fogBrush(M.fog, p.x, p.y, brushSize, drag.val); drawMap();
    }
  }
  function onMove(e) {
    if (!drag || !M) return;
    e.preventDefault();
    var p = window.CSMap.pos(mapCanvas, e);
    if (drag.kind === 'token') { drag.t.x = p.x; drag.t.y = p.y; drawMap(); }
    else if (drag.kind === 'rect') { drag.x1 = p.x; drag.y1 = p.y; drawMap(); }
    else { window.CSMap.fogBrush(M.fog, p.x, p.y, brushSize, drag.val); drawMap(); }
  }
  function onUp(e) {
    if (!drag || !M) { drag = null; return; }
    if (drag.kind === 'rect') window.CSMap.fogRect(M.fog, drag.x0, drag.y0, drag.x1, drag.y1, drag.val);
    drag = null; drawMap(); saveMap(); broadcastMap(); renderFogInfo();
  }
  var selectedTok = null;
  function selectToken(id) { selectedTok = id; renderTokenList(); }

  function setFog(on) { M.fogOn = on; saveMap(); drawMap(); broadcastMap(); renderMapTools(); }
  function pickMap(file) {
    if (!file) return;
    window.CSMap.compressMap(file).then(function (r) {
      M.img = r.img; M.w = r.w; M.h = r.h; M.imgId = uid();
      var rows = window.CSMap.fogRows(48, r.h / r.w * 48);
      if (rows !== M.fog.rows) M.fog = { cols: 48, rows: rows, cells: window.CSMap.newFog(48, rows, M.fogOn ? 1 : 0) };
      if (session) Object.keys(session.peers).forEach(function (pid) { session.peers[pid].mapImg = null; });
      saveMap(); renderMapTab(); broadcastMap();
    }, function () { toast('Could not read that picture.'); });
  }
  function addMonster() {
    var inp = document.getElementById('map-monster-name');
    var name = (inp && inp.value.trim()) || '';
    monsterN++;
    if (!name) name = 'Monster ' + monsterN;
    var n = M.tokens.filter(function (x) { return x.kind === 'monster'; }).length;
    M.tokens.push({ id: 'm-' + uid(), kind: 'monster', name: name.slice(0, 20), color: window.CSMap.COLORS[n % window.CSMap.COLORS.length], x: 0.5 + ((n % 5) - 2) * 0.06, y: 0.15, hidden: false });
    if (inp) inp.value = '';
    saveMap(); drawMap(); broadcastMap(); renderTokenList();
  }

  function toolBtn(id, label) {
    return el('button', { type: 'button', class: 'btn alt small maptool' + (mapTool === id ? ' on' : ''), id: 'map-tool-' + id, 'aria-pressed': mapTool === id ? 'true' : 'false', text: label,
      onclick: function () { mapTool = id; renderMapTools(); } });
  }
  function renderMapTools() {
    var box = document.getElementById('map-tools'); if (!box || !M) return;
    var fogTools = M.fogOn ? [
      el('div', { class: 'maprow' }, [toolBtn('reveal', 'Reveal brush'), toolBtn('hide', 'Hide brush'), toolBtn('rect-reveal', 'Reveal rectangle'), toolBtn('rect-hide', 'Hide rectangle')]),
      el('div', { class: 'maprow' }, [el('label', { class: 'maplbl', for: 'map-brush', text: 'Brush size' }),
        el('input', { type: 'range', id: 'map-brush', min: '0.02', max: '0.2', step: '0.01', value: String(brushSize), oninput: function (e) { brushSize = Number(e.target.value); } }),
        el('button', { type: 'button', class: 'btn alt small', id: 'map-reveal-all', text: 'Reveal all', onclick: function () { window.CSMap.fogFill(M.fog, 0); saveMap(); drawMap(); broadcastMap(); renderFogInfo(); } }),
        el('button', { type: 'button', class: 'btn alt small', id: 'map-hide-all', text: 'Hide all', onclick: function () { window.CSMap.fogFill(M.fog, 1); saveMap(); drawMap(); broadcastMap(); renderFogInfo(); } })]),
      el('p', { class: 'phint', id: 'map-fog-info' })
    ] : [];
    box.replaceChildren.apply(box, [el('div', { class: 'maprow' }, [toolBtn('move', 'Move tokens')])].concat(fogTools));
    renderFogInfo();
  }
  function renderFogInfo() {
    var n = document.getElementById('map-fog-info'); if (!n || !M) return;
    var pct = Math.round(100 * window.CSMap.fogCount(M.fog) / M.fog.cells.length);
    n.textContent = pct + '% of the map is covered by fog. Players and the table display see covered areas as solid fog, and tokens standing in fog are not sent to them.';
  }
  function renderTokenList() {
    var box = document.getElementById('map-tokens'); if (!box || !M) return;
    if (!M.tokens.length) { box.replaceChildren(el('p', { class: 'phint', text: 'No tokens yet. Joined characters get a token automatically.' })); return; }
    box.replaceChildren.apply(box, M.tokens.map(function (t) {
      return el('div', { class: 'maptok' + (t.id === selectedTok ? ' sel' : ''), 'data-token': t.id }, [
        el('span', { class: 'maptokname', text: t.name + (t.kind === 'pc' && !t.online ? ' (offline)' : '') }),
        el('button', { type: 'button', class: 'btn alt small', text: t.hidden ? 'Show' : 'Hide', 'aria-label': (t.hidden ? 'Show ' : 'Hide ') + t.name, onclick: function () { t.hidden = !t.hidden; saveMap(); drawMap(); broadcastMap(); renderTokenList(); } }),
        t.kind === 'pc' && t.peerId && session && session.peers[t.peerId] ? removeBtn(t.peerId, t.name, 'mapremove') :
        t.kind === 'pc' ? el('button', { type: 'button', class: 'btn alt small danger dmremove', text: 'Remove', 'aria-label': 'Remove ' + t.name + ' from the table', onclick: function () { if (window.confirm('Remove ' + t.name + ' from the table? They can rejoin anytime with the same code.')) { removeTokenFor(t.sheetId); refreshAll(); } } }) :
        t.kind === 'monster' ? el('button', { type: 'button', class: 'btn alt small danger', text: 'Remove', 'aria-label': 'Remove ' + t.name, onclick: function () { M.tokens = M.tokens.filter(function (x) { return x !== t; }); saveMap(); drawMap(); broadcastMap(); renderTokenList(); } }) : null]);
    }));
  }
  function chk(id, label, checked, onchange) {
    var i = el('input', { type: 'checkbox', id: id, class: 'mapchk' }); i.checked = !!checked; i.addEventListener('change', function () { onchange(i.checked); });
    return el('label', { class: 'mapcheck', for: id }, [i, el('span', { text: label })]);
  }
  function renderMapTab() {
    var box = document.getElementById('dm-map'); if (!box || !M) return;
    var file = el('input', { type: 'file', id: 'map-file', accept: 'image/*', hidden: true, onchange: function (e) { pickMap(e.target.files && e.target.files[0]); e.target.value = ''; } });
    mapCanvas = el('canvas', { id: 'map-canvas', 'aria-label': 'Table map' });
    mapBox = el('div', { class: 'mapbox', id: 'map-box' }, [mapCanvas]);
    mapCanvas.addEventListener('pointerdown', onDown); mapCanvas.addEventListener('pointermove', onMove);
    mapCanvas.addEventListener('pointerup', onUp); mapCanvas.addEventListener('pointercancel', onUp);
    box.replaceChildren(
      el('div', { class: 'pcard mapcard' }, [
        el('div', { class: 'maprow' }, [
          el('button', { type: 'button', class: 'btn small', id: 'map-pick', text: M.img ? 'Change map image' : 'Choose map image', onclick: function () { file.click(); } }), file,
          M.img ? el('button', { type: 'button', class: 'btn alt small', id: 'map-remove', text: 'Remove image', onclick: function () { M.img = ''; M.imgId = ''; saveMap(); renderMapTab(); broadcastMap(); } }) : null]),
        el('p', { class: 'phint', text: 'The map picture is kept on this device only. Players and the table display get a copy while they are connected.' }),
        mapBox,
        M.img ? null : el('p', { class: 'phint', text: 'No map image yet. Tokens can still be placed on the plain board.' }),
        el('div', { class: 'maprow' }, [
          chk('map-grid', 'Grid', M.grid, function (v) { M.grid = v; saveMap(); drawMap(); broadcastMap(); }),
          el('label', { class: 'maplbl', for: 'map-cols', text: 'Columns' }),
          (function () { var i = el('input', { type: 'number', id: 'map-cols', min: '4', max: '60', value: String(M.cols), class: 'mapcols' }); i.addEventListener('change', function () { M.cols = Math.max(4, Math.min(60, Math.round(Number(i.value) || 20))); i.value = String(M.cols); saveMap(); drawMap(); broadcastMap(); }); return i; })(),
          chk('map-fog', 'Fog of war', M.fogOn, function (v) { setFog(v); }),
          chk('map-allow', 'Players can move their own token', M.allowMove, function (v) { M.allowMove = v; saveMap(); broadcastMap(); })]),
        el('div', { id: 'map-tools', class: 'maptools' })
      ]),
      el('div', { class: 'pcard' }, [
        el('h2', { text: 'Tokens' }),
        el('div', { class: 'maprow' }, [el('input', { type: 'text', id: 'map-monster-name', placeholder: 'Monster name', maxlength: '20', 'aria-label': 'Monster name', class: 'mapmonster' }),
          el('button', { type: 'button', class: 'btn small', id: 'map-add-monster', text: 'Add monster', onclick: addMonster })]),
        el('div', { id: 'map-tokens', class: 'maptokens' }),
        el('p', { class: 'phint', text: 'Drag tokens on the map with "Move tokens" selected. "Hide" keeps a token off players\' screens even outside fog.' })]),
      el('div', { class: 'pcard' }, [
        el('h2', { text: 'Table display' }),
        el('p', { class: 'mmsg', text: 'Show the map on a tablet or TV in the middle of the table. Open this address there and enter the join code:' }),
        el('p', { class: 'mapurl', id: 'map-display-url', text: location.href.replace(/dm\.html.*$/, '').replace(/[?#].*$/, '') + 'table.html' }),
        session && session.code ? el('a', { class: 'btn alt small', id: 'map-display-open', href: 'table.html#/' + session.code, target: '_blank', rel: 'noopener', text: 'Open table display here' }) : null]));
    renderMapTools(); renderTokenList(); drawMap();
  }
  function setTab(t) {
    dmTab = t; try { sessionStorage.setItem('cs-dm-tab', t); } catch (e) { /* ignore */ }
    render();
  }
  function tabBar() {
    return el('div', { class: 'dmtabs', role: 'tablist' }, [
      el('button', { type: 'button', role: 'tab', class: 'dmtab' + (dmTab === 'party' ? ' on' : ''), id: 'dm-tab-party', 'aria-selected': dmTab === 'party' ? 'true' : 'false', text: 'Party', onclick: function () { setTab('party'); } }),
      el('button', { type: 'button', role: 'tab', class: 'dmtab' + (dmTab === 'map' ? ' on' : ''), id: 'dm-tab-map', 'aria-selected': dmTab === 'map' ? 'true' : 'false', text: 'Map', onclick: function () { setTab('map'); } })]);
  }
  /* =====================================================================
     v25: removing players, reset table, ghost cleanup, screens list. */
  var GHOST_FAST = window.CS_GHOST_FAST ? 1 : 0;
  var DISC_MS = GHOST_FAST ? 4000 : 25000;      // silent this long -> Disconnected
  var REMOVE_MS = GHOST_FAST ? 12000 : 120000;  // silent this long -> removed, token too
  var dmLoadedAt = Date.now();
  function now() { return Date.now(); }
  function peerName(p) { return p && p.summary ? (p.summary.name || 'Unnamed') : (isViewer(p) ? 'Table display' : 'Player'); }
  function sheetOf(p) { return p && p.summary && p.summary.id ? String(p.summary.id) : ''; }
  function isDisconnected(p) {
    if (!p) return false;
    if (p.linkDown) return true;
    return !!p.lastSeen && now() - p.lastSeen > DISC_MS;
  }
  function touch(p) { if (p) { p.lastSeen = now(); if (p.linkDown && !p.summary) p.linkDown = false; } }

  function removeTokenFor(sid) {
    if (!M || !sid) return;
    var n = M.tokens.length;
    M.tokens = M.tokens.filter(function (t) { return !(t.kind === 'pc' && t.sheetId === sid); });
    if (M.tokens.length !== n) saveMap();
  }
  function dropPeer(pid) { if (session && session.drop) session.drop(pid); }
  function removePeer(pid, tell) {
    if (!session) return;
    var p = session.peers[pid]; if (!p) return;
    var sid = sheetOf(p);
    if (tell && !p.linkDown) { try { p.send({ type: 'removed' }); } catch (e) { /* ignore */ } }
    try { p.close(); } catch (e) { /* ignore */ }
    dropPeer(pid);
    if (sid) {
      // also drop any older duplicate entries of the same character
      Object.keys(session.peers).forEach(function (o) { if (o !== pid && sheetOf(session.peers[o]) === sid) { try { session.peers[o].close(); } catch (e) { /* ignore */ } dropPeer(o); } });
      removeTokenFor(sid);
    }
    refreshAll();
  }
  function confirmRemove(pid) {
    if (!session) return;
    var p = session.peers[pid]; if (!p) return;
    var what = isViewer(p) ? 'this table display' : peerName(p);
    if (!window.confirm('Remove ' + what + ' from the table? They can rejoin anytime with the same code.')) return;
    removePeer(pid, true);
    toast('Removed ' + what);
  }
  function removeBtn(pid, name, cls) {
    return el('button', { type: 'button', class: 'btn alt small danger dmremove' + (cls ? ' ' + cls : ''), 'data-peer': pid, text: 'Remove', 'aria-label': 'Remove ' + name + ' from the table',
      onclick: function (e) { e.stopPropagation(); confirmRemove(pid); } });
  }
  function refreshAll() {
    if (!session) return;
    renderParty(); renderScreens();
    if (MAP_ON && M) { syncTokens(); renderTokenList(); drawMap(); broadcastMap(); }
  }

  /* dedupe: one entry per character; a reconnecting character replaces its old entry (same card and token) */
  function dedupe(pid, p) {
    if (!session || !p) return;
    if (isViewer(p)) {
      if (!p.vid) return;
      Object.keys(session.peers).forEach(function (o) {
        var q = session.peers[o];
        if (o !== pid && isViewer(q) && q.vid === p.vid) { if (!q.linkDown) { try { q.send({ type: 'reset', dup: true }); } catch (e) { /* ignore */ } } try { q.close(); } catch (e) { /* ignore */ } delete session.peers[o]; }
      });
      return;
    }
    var sid = sheetOf(p); if (!sid) return;
    Object.keys(session.peers).forEach(function (o) {
      var q = session.peers[o];
      if (o !== pid && !isViewer(q) && sheetOf(q) === sid) { if (!q.linkDown) { try { q.send({ type: 'removed', dup: true }); } catch (e) { /* ignore */ } } try { q.close(); } catch (e) { /* ignore */ } delete session.peers[o]; }
    });
  }
  function onMsg25(pid, d, p) {
    if (!session || !d || typeof d !== 'object') return;
    if (resetting && session.peers[pid]) { delete session.peers[pid]; return; }
    if (d.type === 'leave') {
      // left on purpose: remove right away, token too
      var sid = sheetOf(p);
      if (sid) removeTokenFor(sid);
      setTimeout(refreshAll, 0);
      return;
    }
    if (p) { p.lastSeen = now(); p.linkDown = false; }
    if (d.type === 'viewer' && p) p.vid = String(d.vid || '');
    if (d.type === 'summary' || d.type === 'hello' || d.type === 'viewer') dedupe(pid, p);
    if (d.type === 'ping') { if (MAP_ON && M && p && !isViewer(p) && p.summary) { /* heartbeat only */ } }
  }

  /* periodic ghost check */
  var ghostTimer = null, lastSig = '';
  function ghostCheck() {
    if (!session) return;
    var changed = false;
    Object.keys(session.peers).forEach(function (pid) {
      var p = session.peers[pid];
      if (!p.lastSeen) p.lastSeen = now();
      var silent = now() - p.lastSeen;
      if (silent > REMOVE_MS) {
        var sid = sheetOf(p);
        try { p.close(); } catch (e) { /* ignore */ }
        delete session.peers[pid];
        if (sid) removeTokenFor(sid);
        changed = true;
      }
    });
    // tokens of characters that are not connected (e.g. left before a DM reload): remove after the same delay
    if (MAP_ON && M) {
      var live = {};
      Object.keys(session.peers).forEach(function (pid) { var s = sheetOf(session.peers[pid]); if (s) live[s] = true; });
      var before = M.tokens.length;
      M.tokens = M.tokens.filter(function (t) {
        if (t.kind !== 'pc' || live[t.sheetId]) { if (t.kind === 'pc') delete t.goneAt; return true; }
        if (!t.goneAt) { t.goneAt = now(); return true; }
        return now() - t.goneAt < REMOVE_MS;
      });
      if (M.tokens.length !== before) { changed = true; saveMap(); }
    }
    var sig = session ? Object.keys(session.peers).map(function (pid) { return pid + (isDisconnected(session.peers[pid]) ? 'd' : 'c'); }).join(',') : '';
    if (changed || sig !== lastSig) { lastSig = sig; refreshAll(); }
  }
  function startGhostTimer() { clearInterval(ghostTimer); ghostTimer = setInterval(ghostCheck, GHOST_FAST ? 500 : 3000); }

  /* screens list */
  function renderScreens() {
    var box = document.getElementById('dm-screens'); if (!box || !session) return;
    var ids = Object.keys(session.peers).filter(function (id) { return isViewer(session.peers[id]); });
    var wrap = document.getElementById('dm-screens-card'); if (wrap) wrap.hidden = false;
    if (!ids.length) { box.replaceChildren(el('p', { class: 'phint', id: 'dm-screens-empty', text: 'No table displays connected.' })); return; }
    box.replaceChildren.apply(box, ids.map(function (id, i) {
      var p = session.peers[id], dc = isDisconnected(p);
      return el('div', { class: 'dmscreen' + (dc ? ' dc' : ''), 'data-peer': id }, [
        el('span', { class: 'dmscreenname', text: 'Table display ' + (i + 1) }),
        dc ? el('span', { class: 'dcbadge', text: 'Disconnected' }) : el('span', { class: 'tableind ok', text: 'Connected' }),
        removeBtn(id, 'table display ' + (i + 1))]);
    }));
  }
  function screensCard() {
    return el('div', { class: 'pcard dmscreens', id: 'dm-screens-card' }, [el('h2', { text: 'Screens' }), el('div', { id: 'dm-screens' })]);
  }

  /* reset table */
  function resetDialog() {
    if (!session) return;
    var old = document.getElementById('dm-reset-dlg'); if (old) old.remove();
    var keep = el('input', { type: 'checkbox', id: 'reset-keep-map', class: 'mapchk' }); keep.checked = true;
    var keepRow = MAP_ON ? el('label', { class: 'mapcheck', for: 'reset-keep-map' }, [keep, el('span', { text: 'Keep the map image' })]) : null;
    function close() { var d = document.getElementById('dm-reset-dlg'); if (d) d.remove(); }
    var dlg = el('div', { class: 'dmoverlay', id: 'dm-reset-dlg', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Reset table' }, [
      el('div', { class: 'dmoverlaybox pcard' }, [
        el('h2', { text: 'Reset table?' }),
        el('p', { class: 'mmsg', text: 'Removes every player and table display, all character and monster tokens, and the fog. Everyone connected is told. Players can rejoin with the code.' }),
        keepRow,
        el('button', { class: 'btn', id: 'reset-same', text: 'Reset and keep the code ' + (session.code || ''), onclick: function () { close(); resetTable(keep.checked, false); } }),
        el('button', { class: 'btn alt', id: 'reset-new', text: 'Reset and start a new code', onclick: function () { close(); resetTable(keep.checked, true); } }),
        el('button', { class: 'btn alt', id: 'reset-cancel', text: 'Cancel', onclick: close })])]);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
    document.body.append(dlg);
  }
  function clearSavedMapState(keepImg) {
    if (!MAP_ON || !M) return Promise.resolve();
    var img = keepImg ? M.img : '', imgId = keepImg ? M.imgId : '', w = keepImg ? M.w : 4, h = keepImg ? M.h : 3;
    var grid = M.grid, cols = M.cols, allow = M.allowMove;
    M = defaultMap();
    M.img = img; M.imgId = imgId; M.w = w; M.h = h; M.grid = grid; M.cols = cols; M.allowMove = allow;
    M.fog = { cols: 48, rows: window.CSMap.fogRows(48, h / w * 48), cells: window.CSMap.newFog(48, window.CSMap.fogRows(48, h / w * 48), 0) };
    monsterN = 0;
    clearTimeout(saveT);
    return window.CSMap.save(MKEY, M);
  }
  var resetting = false;
  function resetTable(keepImg, newCode) {
    if (!session) return;
    var code = session.code;
    Object.keys(session.peers).forEach(function (id) {
      var p = session.peers[id];
      try { p.send({ type: 'reset', newCode: !!newCode }); } catch (e) { /* ignore */ }
    });
    var old = session;
    resetting = true;
    Object.keys(old.peers).forEach(function (id) { delete old.peers[id]; });   // gone from the table before the map is cleared, so no token is re-created
    clearSavedMapState(keepImg).then(function () {
      setTimeout(function () {
        if (newCode) {
          try { old.close(); } catch (e) { /* ignore */ }
          session = null; saveCode('');
          startSession('');
        } else {
          Object.keys(old.peers).forEach(function (id) { try { old.peers[id].close(); } catch (e) { /* ignore */ } delete old.peers[id]; });
          saveCode(code);
        }
        try { sessionStorage.removeItem('cs-dm-tab'); } catch (e) { /* ignore */ }
        dmTab = 'party';
        resetting = false;
        render(); refreshAll();
        toast(newCode ? 'Table reset. New join code.' : 'Table reset. Same join code.');
      }, 250);
    });
  }
  function resetBtn() { return el('button', { class: 'btn alt', id: 'dm-reset', text: 'Reset table', onclick: resetDialog }); }
  applyTheme();
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme); } catch (e) { /* old Safari */ }
  render();
  var prev = savedCode();
  if (MAP_ON) loadMapLib().then(function () {
    return window.CSMap.load(MKEY);
  }).then(function (m) { M = fixMap(m); if (prev) startSession(prev); render(); }, function () { M = null; MAP_ON = false; if (prev) startSession(prev); });
  else if (prev) startSession(prev);   // page reloaded during a session: host the same code again
  window.addEventListener('online', function () { /* PeerJS reconnect handled in table.js */ });
  startGhostTimer();
  var soonT = null;
  function refreshSoon() { clearTimeout(soonT); soonT = setTimeout(refreshAll, 30); }
  if ('serviceWorker' in navigator) window.addEventListener('load', function () { navigator.serviceWorker.register('service-worker.js').catch(function () {}); });
})();
