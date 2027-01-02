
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
        onChange: function () { renderParty(); if (MAP_ON && M) { onDisp(1, syncTokens); renderTokenList(); renderTabCounts(); drawMap(); broadcastMap(); } },
        onMessage: function (id, d, p) { if (window.CSAIDMHost && d && typeof d.type === 'string' && d.type.indexOf('aidm') === 0) { try { window.CSAIDMHost.onMessage(id, d, p); } catch (e) { /* ignore */ } } onMsg25(id, d, p); if (MAP_ON) onPeerMessage(id, d, p); if (d && d.type !== 'ping') refreshSoon(); },
        onLeave: function (id, p) { var sid = sheetOf(p); if (sid) { if (ghostsOn()) ghostFor(sid); else removeTokenFor(sid); } if (MAP_ON) onPeerGone(id); refreshSoon(); }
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
      el('div', { class: 'dmcardfoot' }, [dc ? el('span', { class: 'dcbadge', text: 'Disconnected' }) : null, MAP_ON && TBL && s.id ? withDisp(1, function () { return tablePicker(String(s.id), s.name || 'player', 'partypick'); }) : null, removeBtn(peerId, s.name || 'player')]),
      famSubCard(peerId, p)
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
    if (trSel || trPress) trClose();
    var bar = el('div', { class: 'bar' }, [el('a', { class: 'back', href: 'index.html', text: '\u2039 Sheets' }), el('h1', { text: 'DM tools' }), window.CSDmSound ? (window.CSDmSound.headerBtn() || '') : '', el('a', { class: 'hdr-pdf gear helpbtn', id: 'help-btn', href: 'help.html', 'aria-label': 'Help', title: 'Help', text: '?' })]);
    var body = el('div', { class: 'home dmbody' });
    mapCanvas = null;
    if (session && MAP_ON) body.append(tabBar());
    if (session && MAP_ON && T2_ON) body.append(dispPicker());   // v89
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
    body.append(backupCard());
    body.append(el('p', { class: 'appver', text: 'Version ' + (window.APP_VERSION || '') }));
    app.replaceChildren(bar, body);
    paintStatus();
    if (showMap) renderMapTab();
    else if (session) { renderParty(); renderScreens(); }
    setupFolds();   // v51
  }

  /* =====================================================================
     v51: collapsible DM sections. Every card / section on the DM page gets a chevron in its header.
     Tapping the chevron, or the section title, minimizes / maximizes it. The state is kept per
     section in localStorage (cs-dm-fold); everything starts expanded. */
  var FOLD_KEY = 'cs-dm-fold';
  function foldState() { try { var o = JSON.parse(localStorage.getItem(FOLD_KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function foldSave(o) { try { localStorage.setItem(FOLD_KEY, JSON.stringify(o)); } catch (e) { /* ignore */ } }
  function foldSections() {
    var body = app.querySelector('.dmbody'); if (!body) return [];
    var out = [];
    [].forEach.call(body.children, function (c) {
      if (c.classList.contains('dmmap')) [].forEach.call(c.children, function (k) {
        if (k.classList.contains('pcard')) out.push({ node: k });
        else if (k.classList.contains('dmboard')) boardFoldSecs(k, out);   // v65
      });
      else if (c.classList.contains('dmboard')) boardFoldSecs(c, out);   // v65
      else if (c.classList.contains('pcard')) out.push({ node: c });
      else if (c.classList.contains('dmpartyhd')) out.push({ node: c, extra: c.nextElementSibling && c.nextElementSibling.id === 'dm-party' ? c.nextElementSibling : null });
    });
    return out;
  }
  function foldHead(sec) {
    var n = sec.node;
    if (sec.extra) return { head: n, title: n.querySelector('h2') };
    if (n.classList.contains('dmmap')) return null;
    if (n.classList.contains('tblswitch')) { var nl = n.querySelector('.nowlbl'); return { head: nl || n.querySelector(':scope > .tbltabs'), title: nl }; }
    var h = n.querySelector(':scope > h2, :scope > .helphd, :scope > .dmcodehead');
    if (h) return { head: h, title: h.matches('h2') ? h : (h.querySelector('h2') || h) };
    // map card: its first row (map image buttons) is the header
    var row = n.querySelector(':scope > .maprow');
    if (n.classList.contains('mapcard') && row) return { head: row, title: null, name: 'Map image & grid' };
    return null;
  }
  function foldKey(sec, info) {
    var n = sec.node;
    if (sec.extra) return 'party';
    if (n.id) return n.id;
    if (n.classList.contains('dmstart')) return 'dmstart';
    if (n.classList.contains('dmcode')) return 'dmcode';
    if (n.classList.contains('mapcard')) return 'mapcard';
    if (n.classList.contains('tblswitch')) return 'tblswitch';
    var t = info && info.title ? info.title.textContent : '';
    return 'sec-' + t.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
  }
  function foldName(sec, info, key) {
    if (info && info.name) return info.name;
    if (key === 'tbl-switch') return 'Tables';
    if (key === 'dmcode') return 'Join code';
    var t = '';
    if (info && info.title) { var c = info.title.cloneNode(true); c.querySelectorAll('.dmfoldbtn, .helpq, .tableind').forEach(function (x) { x.remove(); }); t = c.textContent.trim(); }
    return t || 'section';
  }
  function setFolded(sec, info, key, name, folded) {
    var nodes = [sec.node].concat(sec.extra ? [sec.extra] : []);
    nodes.forEach(function (n) { n.classList.toggle('dmfolded', folded); });
    sec.node.setAttribute('data-fold', key);
    var btn = info.head.querySelector(':scope > .dmfoldbtn');
    if (btn) {
      btn.setAttribute('aria-expanded', String(!folded));
      btn.setAttribute('aria-label', (folded ? 'Maximize ' : 'Minimize ') + name);
      btn.title = (folded ? 'Maximize ' : 'Minimize ') + name;
      btn.textContent = folded ? '\u25b8' : '\u25be';
    }
  }
  function toggleFold(key, sec, info, name) {
    var st = foldState(), folded = !st[key];
    if (folded) st[key] = true; else delete st[key];
    foldSave(st);
    setFolded(sec, info, key, name, folded);
    if (!folded && key === 'mapcard') drawMapSafe();
    updateFoldAll();
  }
  function setupFolds() {
    var secs = foldSections();
    var st = foldState();
    secs.forEach(function (sec) {
      var info = foldHead(sec); if (!info) return;
      var key = foldKey(sec, info), name = foldName(sec, info, key);
      sec.key = key;
      if (!info.head.querySelector(':scope > .dmfoldbtn')) {
        var btn = el('button', { type: 'button', class: 'dmfoldbtn', 'aria-expanded': 'true' });
        btn.addEventListener('click', function (e) { e.stopPropagation(); toggleFold(key, sec, info, name); });
        info.head.classList.add('dmfoldhd');
        info.head.append(btn);
        var tapTarget = info.title;
        if (tapTarget) {
          tapTarget.classList.add('dmfoldtap');
          tapTarget.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a,button,input,select,label')) return; toggleFold(key, sec, info, name); });
        }
      }
      setFolded(sec, info, key, name, st[key] === true);
    });
    // Collapse all / Expand all on the Map tab
    var mapBoxEl = document.getElementById('dm-map');
    if (mapBoxEl && !document.getElementById('dm-fold-all')) {
      var bar = el('div', { class: 'dmfoldall', id: 'dm-fold-bar' }, [
        el('button', { type: 'button', class: 'btn alt small', id: 'dm-fold-all', text: 'Collapse all', onclick: function () { foldAll(true); } }),
        el('button', { type: 'button', class: 'btn alt small', id: 'dm-expand-all', text: 'Expand all', onclick: function () { foldAll(false); } })]);
      mapBoxEl.insertBefore(bar, mapBoxEl.firstChild);
    }
    updateFoldAll();
    boardSync();   // v65
  }
  function foldAll(folded) {
    var st = foldState();
    foldSections().forEach(function (sec) {
      var info = foldHead(sec); if (!info) return;
      var key = foldKey(sec, info);
      if (folded) st[key] = true; else delete st[key];
    });
    foldSave(st);
    setupFolds();
    if (!folded) drawMapSafe();
  }
  function updateFoldAll() {
    var c = document.getElementById('dm-fold-all'), x = document.getElementById('dm-expand-all'); if (!c) return;
    var st = foldState(), keys = [];
    foldSections().forEach(function (sec) { var info = foldHead(sec); if (info) keys.push(foldKey(sec, info)); });
    c.disabled = keys.length > 0 && keys.every(function (k) { return st[k] === true; });
    x.disabled = !keys.some(function (k) { return st[k] === true; });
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
    return { v: 1, img: '', imgId: '', mapSlug: '', mapName: '', w: 4, h: 3, grid: false, cols: 20, allowMove: false, tokens: [], fogOn: false,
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
  /* v35: remember where each character / familiar token is on its table, so a token that is
     re-created (for example a familiar whose token was dropped while its owner reconnected after a DM
     reload) comes back at its last position instead of the default bottom corner. */
  function rememberSpots() {
    if (!TBL) return;
    TBL.tables.forEach(function (TB, i) { TB.tokens.forEach(function (t) {
      if (t.kind !== 'pc' || !t.sheetId || !isFinite(t.x) || !isFinite(t.y)) return;
      if (!TBL.spots[t.sheetId]) TBL.spots[t.sheetId] = {};
      TBL.spots[t.sheetId][i] = { x: t.x, y: t.y };
    }); });
  }
  function saveMap() { queueAddonToolsSync(); rememberSpots(); clearTimeout(saveT); saveT = setTimeout(flushMaps, 250); }
  function flushMaps() {   // v89: saves the edited display, and Table 2's bundle too when Table 2 is on
    if (!window.CSMap) return;
    if (M && TBL) { rememberSpots(); window.CSMap.save(editDisp === 2 ? M2KEY : MKEY, bundle()); }
    if (T2_ON && T2PARK && T2PARK.TBL) withDisp(editDisp === 2 ? 1 : 2, function () { rememberSpots(); window.CSMap.save(editDisp === 2 ? M2KEY : MKEY, bundle()); });
  }
  function loadMapLib() {
    return loadScript('map.js').then(function () { return loadScript('map-addons.js').catch(function () {}); }).then(function () { return loadScript('fx.js').catch(function () { /* add-ons optional */ }); });
  }
  function uid() { return Math.random().toString(36).slice(2, 9); }

  function isViewer(p) { return p && p.role === 'viewer'; }
  function syncTokens() {
    if (T2_ON && editDisp !== 1) return withDisp(1, syncTokens);   // v89
    // one portrait token per joined character, on the table that player is on (v27)
    if (!M || !session || resetting) return false;
    var changed = false, live = {};
    Object.keys(session.peers).forEach(function (pid) {
      var p = session.peers[pid]; if (isViewer(p) || !p.summary) return;
      var s = p.summary, sid = String(s.id || pid); live[sid] = true;
      var fm = famOf(p); if (fm) live[fm.id] = true;
      var ti = tableOfSheet(sid), TB = TBL.tables[ti];
      var mine = findPc(sid).filter(function (f) { return f.i === ti; })[0];
      findPc(sid).forEach(function (f) { if (f.i !== ti) { f.T.tokens = f.T.tokens.filter(function (x) { return x !== f.t; }); changed = true; } });
      var t = mine ? mine.t : null;
      if (!t) {
        t = newPcToken(TB, sid); changed = true;
      }
      if (t.peerId !== pid) { t.peerId = pid; changed = true; }
      if (!t.online) { t.online = true; changed = true; }
      if (t.ghost) { delete t.ghost; changed = true; }   // v34: the same character reclaims its ghost (same spot, same table)
      if (t.name !== (s.name || 'Unnamed')) { t.name = s.name || 'Unnamed'; changed = true; }
      var por = typeof s.portrait === 'string' && /^data:image\//.test(s.portrait) ? s.portrait : '';
      if (t.portrait !== por) { t.portrait = por; changed = true; }
      if (syncMiniFromSummary(t, s, false)) changed = true;   // v46: class, Male / Female and mini choice from the sheet
      if (syncFamToken(p, pid, fm)) changed = true;
    });
    // v31: a familiar the player stopped bringing (or the DM removed) leaves the map
    TBL.tables.forEach(function (TB) {
      var n = TB.tokens.length;
      TB.tokens = TB.tokens.filter(function (t) {
        if (!(t.kind === 'pc' && t.fam && !live[t.sheetId])) return true;
        // v35: the owner is connected but its familiar is not (yet) in its summary: keep the familiar token
        // where it is (a reconnecting owner can send its summary before the familiar is known). It is
        // removed as before once the owner has gone, or when the owner stopped bringing it (below).
        if (t.ownerId && live[t.ownerId] && !ownerStoppedFam(t.ownerId, t.sheetId)) return true;
        // v34: a familiar ghost stays until it is brought again (or the DM removes / clears it)
        return !!(ghostsOn() && t.ghost);
      });
      if (TB.tokens.length !== n) changed = true;
    });
    TBL.tables.forEach(function (TB) { TB.tokens.forEach(function (t) {
      if (t.kind === 'pc' && !live[t.sheetId] && t.online) { t.online = false; changed = true; }
      if (t.kind === 'pc' && live[t.sheetId] && t.ghost) { delete t.ghost; changed = true; }   // v34 reclaim
    }); });
    if (changed) saveMap();
    return changed;
  }

  function fogCopy(MM) { MM = MM || M; return { cols: MM.fog.cols, rows: MM.fog.rows, cells: MM.fog.cells.slice() }; }
  function publicTokens(forSheet, MM) {
    MM = MM || M;
    return MM.tokens.filter(function (t) {
      if (forSheet && t.kind === 'pc' && t.sheetId === forSheet) return true;   // you always see your own token
      if (forSheet && t.kind === 'pc' && t.fam && t.ownerId === forSheet) return true;   // v31: and your familiar
      if (t.hidden) return false;
      return !(MM.fogOn && window.CSMap.isFogged(MM.fog, t.x, t.y));
    }).map(function (t) {
      var o = { id: t.id, kind: t.kind, sheetId: t.sheetId || '', name: t.name, portrait: t.portrait || '', color: t.color || '', x: t.x, y: t.y };
      if (t.fam) { o.fam = true; o.ownerId = t.ownerId || ''; }
      if (t.ghost && ghostsOn()) o.ghost = true;   // v34
      var pk = tokenPick(t); if (pk) o.pick = pk;   // v30
      if (t.size) o.size = window.CSMap.normSize(t.size);   // v44
      miniFields(t, o);   // v46: which bundled 3D mini the token shows
      if (addonMaster('statuses') && Array.isArray(t.statuses) && t.statuses.length) o.statuses = t.statuses.slice();   // v63
      return o;
    });
  }
  function mapStateFor(p, ti) {
    var sheet = !isViewer(p) && p.summary ? String(p.summary.id || '') : '';
    if (ti == null) ti = tableForPeer(p);
    var MM = TBL.tables[ti];
    return { type: 'mapstate', on: true, imgId: MM.img ? MM.imgId : '', w: MM.w, h: MM.h, grid: !!MM.grid, cols: MM.cols,
      allowMove: !!MM.allowMove && !!sheet, me: sheet, fogOn: !!MM.fogOn,
      fog: MM.fogOn ? fogCopy(MM) : null, tokens: publicTokens(sheet, MM), table: ti, tableName: fullName(ti),
      fx: fxTable(MM, isViewer(p)),   // v41/v42: this table's add-ons, if the master switch allows
      minis: minisFor(MM, isViewer(p)),   // v44: mini-style tokens for this viewer on this table
      ping: isViewer(p) ? pingDm(MM) : pingPlayers(MM),   // v51: may this viewer ping on this table
      props: propsFor(MM, isViewer(p)),   // v52: map props (players never get DM-hidden props)
      aoe: aoeFor(MM),   // v63: spell templates
      pins: pinsFor(MM, false),   // v63: public map pins ONLY (never dmOnly!)
      strokes: strokesFor(MM),   // v63: freehand strokes
      hazards: hazardsFor(MM),   // v63: lingering ground hazards
      texts: textsFor(MM, false),   // v94: text boxes shown on the Table ONLY (never DM-only or hidden ones)
      statusesOn: addonMaster('statuses'),   // v63: token status icons
      view: viewFor(MM, isViewer(p)),   // v96: zoom/pan of this screen, Table displays only, and only while Zoom table view is on
      autoHide: settings().autoHideBar === true,   // v96: table display bar auto-hide
      ruler: addonMaster('ruler') };   // v63: distance ruler
  }
  function sendMapTo(pid) {
    if (!session || !MAP_ON || !M) return;
    var p = session.peers[pid]; if (!p) return;
    if (isViewer(p) && dispForPeer(p) !== editDisp) { withDisp(dispForPeer(p), function () { sendMapTo(pid); }); return; }   // v89
    if (!isViewer(p) && !p.summary) return;   // wait until we know who this is
    var ti = tableForPeer(p, pid), MM = TBL.tables[ti];
    if (MM.img && p.mapImg !== MM.imgId) { p.mapImg = MM.imgId; window.CSMap.sendImage(function (d) { session.send(pid, d); }, MM.imgId, MM.img); }
    if (!MM.img && p.mapImg !== '') { p.mapImg = ''; session.send(pid, { type: 'mapimg', id: '', part: -1, n: 0 }); }
    var st = mapStateFor(p, ti);
    var fm = !isViewer(p) ? famOf(p) : null;
    if (fm) {
      st.fam = fm.id;
      var fi = tableOfSheet(fm.id);
      if (fi !== ti) {
        var FM = TBL.tables[fi];
        if (FM.img && p.mapImgF !== FM.imgId) { p.mapImgF = FM.imgId; window.CSMap.sendImage(function (d) { d.fam = true; session.send(pid, d); }, FM.imgId, FM.img); }
        if (!FM.img && p.mapImgF !== '') { p.mapImgF = ''; session.send(pid, { type: 'mapimg', id: '', part: -1, n: 0, fam: true }); }
        var fs = mapStateFor(p, fi); fs.type = 'mapfamstate'; fs.fam = fm.id;
        // v33: the familiar may be moved if its own table allows player moves, or the owner's table does
        fs.allowMove = (!!TBL.tables[fi].allowMove || !!MM.allowMove) && !!(p.summary && p.summary.id);
        session.send(pid, st);
        session.send(pid, fs);
        return;
      }
    } else if (p.mapImgF) { p.mapImgF = null; }
    session.send(pid, st);
  }
  var bcT = null;
  function broadcastMap() {
    queueAddonToolsSync();
    if (!session || !MAP_ON || !M) return;
    clearTimeout(bcT);
    bcT = setTimeout(function () { if (session) Object.keys(session.peers).forEach(sendMapTo); }, 60);
    drawLocalDisplay();
  }
  function onPeerMessage(pid, d, p) {
    if (T2_ON && editDisp !== 1) { onDisp(1, function () { onPeerMessage(pid, d, p); }); return; }   // v89
    if (!MAP_ON || !d || typeof d !== 'object') return;
    if (d.type === 'summary' || d.type === 'hello' || d.type === 'viewer' || d.type === 'mapneed') {
      if (!M) return;
      syncTokens();
      if (d.type === 'mapneed' && p) { p.mapImg = null; p.mapImgF = null; }
      sendMapTo(pid);
      if (dmTab === 'map') drawMap();
      renderTokenList();
    } else if (d.type === 'mappin' && M && p && p.summary && !isViewer(p)) {   // v51: a player pings
      var psid = String(p.summary.id || ''), pti = tableOfSheet(psid);
      var pfm = famOf(p); if (d.fam && pfm) pti = tableOfSheet(String(pfm.id));
      var PTB = TBL.tables[pti];
      if (!pingPlayers(PTB)) return;
      var px = Number(d.x), py = Number(d.y);
      if (!isFinite(px) || !isFinite(py)) return;
      relayPing(pti, Math.max(0, Math.min(1, px)), Math.max(0, Math.min(1, py)), String(p.summary.name || 'Player').slice(0, 20), pid);
    } else if (d.type === 'tokenmove' && M && p && p.summary && !isViewer(p)) {
      var own = String(p.summary.id || ''), sid = own, x = Number(d.x), y = Number(d.y), movingFam = false;
      if (d.sheet && String(d.sheet) !== sid) {   // v31: moving the familiar
        var fm = famOf(p);
        if (!fm || String(d.sheet) !== fm.id) return;
        sid = fm.id; movingFam = true;
      }
      var PT = TBL.tables[tableOfSheet(sid)];
      // v33: "Players can move their own token" also covers the player's linked familiar, on the same table or another one.
      // A familiar on another table may move if that table allows player moves or the owner's table does.
      if (!PT.allowMove && !(movingFam && TBL.tables[tableOfSheet(own)].allowMove)) return;
      if (!isFinite(x) || !isFinite(y)) return;
      var t = PT.tokens.filter(function (q) { return q.kind === 'pc' && q.sheetId === sid; })[0];
      if (!t) return;
      t.x = Math.max(0, Math.min(1, x)); t.y = Math.max(0, Math.min(1, y));
      saveMap(); drawMap(); broadcastMap();
    }
  }
  function onPeerGone(pid) {
    if (T2_ON && editDisp !== 1) { onDisp(1, function () { onPeerGone(pid); }); return; }   // v89
    if (!MAP_ON || !M) return;
    syncTokens(); broadcastMap(); renderTokenList(); drawMap();
  }


  /* =====================================================================
     v51: map ping. Pings are live events (not saved): the DM relays each one to every player and
     display on that table, and shows it on the DM map and the in-tab table display. */
  var lpTimer = null, lpInfo = null, lpFired = false;
  function refreshSeg(id, v) {
    var g = document.getElementById(id + '-' + v); if (!g || !g.parentNode) return;
    g.parentNode.querySelectorAll('.segb').forEach(function (b) { var on = b === g; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
  }
  function peerTableIdx(pid) {
    var p = session && session.peers[pid]; if (!p) return -1;
    if (isViewer(p) && dispForPeer(p) !== editDisp) return withDisp(dispForPeer(p), function () { return tableForPeer(p, pid); });   // v89
    return tableForPeer(p, pid);
  }
  function relayPing(ti, x, y, label, exceptPid) {
    showPingLocal(ti, x, y, label);
    if (!session) return;
    Object.keys(session.peers).forEach(function (pid) {
      if (pid === exceptPid) return;
      var p = session.peers[pid];
      var on = peerTableIdx(pid) === ti;
      if (isViewer(p) && dispForPeer(p) !== editDisp) on = false;   // v89: a ping stays on the display it was made on
      if (!isViewer(p) && editDisp === 2) on = false;   // v89: players are on Table 1
      if (!on && !isViewer(p) && p.summary) { var fm = famOf(p); if (fm && tableOfSheet(String(fm.id)) === ti) on = true; }
      if (on) { try { session.send(pid, { type: 'mappin', x: x, y: y, label: label, table: ti }); } catch (e) { /* ignore */ } }
    });
  }
  function showPingLocal(ti, x, y, label) {
    if (!window.CSFx || !TBL) return;
    if (mapCanvas && dmTab === 'map' && TBL.tables[ti] === M && pingDm(M)) window.CSFx.ping(mapCanvas, x, y, label);
    if (ldCanvas && ldIdx != null && okIdx(ldIdx) === ti && pingDm(TBL.tables[ti])) window.CSFx.ping(ldCanvas, x, y, label);
  }
  function dmPing(x, y) {
    if (!M || !pingDm(M)) return;
    relayPing(okIdx(TBL.sel), Math.max(0, Math.min(1, x)), Math.max(0, Math.min(1, y)), 'DM', null);
    clearMapSel();   // v53
  }
  function lpCancel() { clearTimeout(lpTimer); lpTimer = null; lpInfo = null; }
  function lpStart(e, p) {
    lpCancel(); lpFired = false;
    if (!pingDm(M) || (e.pointerType === 'mouse' && e.button !== 0)) return;
    var onTok = !!window.CSMap.tokenAt(M.tokens, p.x, p.y, M.cols, 1 / aspect(), null, minisDm(M));
    if (onTok) return;   // only on an empty spot, so holding a token still drags it
    lpInfo = { x: p.x, y: p.y, cx: e.clientX, cy: e.clientY, tool: mapTool, fogBefore: mapTool !== 'move' && M.fogOn ? M.fog.cells.slice() : null };
    lpTimer = setTimeout(function () {
      lpTimer = null;
      if (!lpInfo || !M) return;
      if (lpInfo.fogBefore && lpInfo.fogBefore.length === M.fog.cells.length) { M.fog.cells = lpInfo.fogBefore.slice(); }   // undo the brush dot from the press
      if (drag && drag.kind === 'token') { drag = null; }
      drag = null;
      lpFired = true;
      dmPing(lpInfo.x, lpInfo.y); clearMapSel();   // v53
      drawMap();
    }, 550);
  }
  function lpMove(e) {
    if (!lpInfo) return;
    if (Math.hypot(e.clientX - lpInfo.cx, e.clientY - lpInfo.cy) > 8) lpCancel();
  }


  /* v53: keep iPhone Safari from selecting the map canvas when pinging (long-press callout / selection). */
  function noSelectMap(cv) {
    if (!cv) return;
    cv.setAttribute('draggable', 'false');
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    cv.addEventListener('selectstart', function (e) { e.preventDefault(); });
    cv.addEventListener('dragstart', function (e) { e.preventDefault(); });
  }
  function clearMapSel() {
    try {
      var s = window.getSelection();
      if (!s || !s.rangeCount) return;
      var a = s.anchorNode; if (a && a.nodeType !== 1) a = a.parentNode;
      if (a && a.closest && a.closest('input, textarea, [contenteditable]')) return;   // never touch a selection inside a text field
      if (s.toString() !== '') return;   // only clear a canvas / element selection, never selected text the DM or player chose
      s.removeAllRanges();
    } catch (_) { /* ignore */ }
  }
  /* ---------------- map drawing (DM) ---------------- */
  /* v63: 8 new map add-ons helpers */
  function addonMaster(k) { return settings()[k] === true; }
  function aoeOf(TB) { if (!TB) return []; if (!Array.isArray(TB.aoe)) TB.aoe = []; return TB.aoe; }
  function pinsOf(TB) { if (!TB) return []; if (!Array.isArray(TB.pins)) TB.pins = []; return TB.pins; }
  function strokesOf(TB) { if (!TB) return []; if (!Array.isArray(TB.strokes)) TB.strokes = []; return TB.strokes; }
  function hazardsOf(TB) { if (!TB) return []; if (!Array.isArray(TB.hazards)) TB.hazards = []; return TB.hazards; }
  function aoeFor(TB) { return addonMaster('aoe') && TB && Array.isArray(TB.aoe) && TB.aoe.length ? TB.aoe.slice() : []; }
  function pinsFor(TB, isDm) {
    if (!addonMaster('pins') || !TB || !Array.isArray(TB.pins) || !TB.pins.length) return [];
    return isDm ? TB.pins.slice() : TB.pins.filter(function (p) { return p && !p.dmOnly; });
  }
  function strokesFor(TB) { return addonMaster('draw') && TB && Array.isArray(TB.strokes) && TB.strokes.length ? TB.strokes.slice() : []; }
  function hazardsFor(TB) { return addonMaster('hazards') && TB && Array.isArray(TB.hazards) && TB.hazards.length ? TB.hazards.slice() : []; }
  function lightsFor(TB, isDm) {
    if (!addonMaster('lights') || !TB || !window.CSAddons || !window.CSAddons.LIGHT_PRESETS) return [];
    var P = window.CSAddons.LIGHT_PRESETS, out = [];
    (TB.tokens || []).forEach(function (t) {
      if (!t || !t.light || !P[t.light] || t.light === 'off') return;
      if (!isDm && (t.hidden || (TB.fogOn && window.CSMap.isFogged(TB.fog, t.x, t.y)))) return;
      var d = P[t.light];
      out.push({ x: t.x, y: t.y, preset: t.light, bright: d.bright, dim: d.dim, rgb: d.rgb, flicker: d.flicker });
    });
    if (propsMaster()) {
      (TB.props || []).forEach(function (p) {
        if (!p || !p.light || !P[p.light] || p.light === 'off') return;
        if (!isDm && (TB.fogOn && window.CSMap.isFogged(TB.fog, p.x, p.y))) return;
        var d = P[p.light];
        out.push({ x: p.x, y: p.y, preset: p.light, bright: d.bright, dim: d.dim, rgb: d.rgb, flicker: d.flicker });
      });
    }
    return out;
  }
  var aoeCfg = { shape: 'circle', ft: 20, color: 'fire' };
  var pinCfg = { kind: 'party', label: 'Party is here', dmOnly: false };
  var drawCfg = { color: '#f5b82e', width: 'medium' };
  var hazCfg = { kind: 'fire', ft: 15 };
  var lastRulerText = '';

  function drawMap() {
    queueAddonToolsSync();
    trSync();
    queueFxTileSync();
    drawLocalDisplay();
    if (!mapCanvas || !M || dmTab !== 'map') return;
    window.CSMap.fitCanvas(mapCanvas, mapBox, M.w, M.h);
    window.CSMap.draw(mapCanvas, { img: M.img, grid: M.grid, cols: M.cols, fog: M.fogOn ? M.fog : null, tokens: M.tokens.map(withPick), dm: true,
      previewRect: drag && drag.kind === 'rect' ? drag : (zmDrag && zmDrag.box && typeof zmDrag.box === 'object' ? zmDrag.box : null), redraw: drawMap, minis: minisDm(M), props: propsDm(M), propSel: selectedProp,
      aoe: aoeFor(M), aoePreview: drag && drag.kind === 'aoe' ? drag : null,
      pins: pinsFor(M, true),
      strokes: strokesFor(M), liveStroke: drag && drag.kind === 'draw' ? drag.stroke : null,
      hazards: hazardsFor(M),
      statusesOn: addonMaster('statuses'),
      texts: textsFor(M, true), textSel: tbSel || '', textHandles: true,   // v94
      textPreview: drag && drag.kind === 'textnew' ? drag : null,
      ruler: drag && drag.kind === 'ruler' ? drag : null });
    fxUpdate();
    zmApply(mapCanvas, M, true);   // v96
  }
  /* v41: overlay add-ons. The DM's own map previews whatever is on; displays and players get what their setting allows. */
  /* v42: add-ons are per table. Master switches (Settings) gate everything. */
  var WX_KEYS = ['snow', 'rain', 'mist', 'embers', 'tint', 'ping', 'wildlife', 'dragons'];   // v51 master switches (+ v52 peeking wildlife, + v63 flying dragons)
  function fxMasters() {
    var st = settings(), o = { clouds: st.clouds === true, birds: st.birds === true };
    WX_KEYS.forEach(function (k) { o[k] = st[k] === true; });
    return o;
  }
  function cleanPing(p) { p = p && typeof p === 'object' ? p : {}; return { on: p.on === true, who: p.who === 'all' ? 'all' : 'dm' }; }
  function pingOf(TB) { return cleanPing(TB && TB.ping); }
  function pingDm(TB) { return !!(settings().ping === true && TB && pingOf(TB).on); }
  function pingPlayers(TB) { return pingDm(TB) && pingOf(TB).who === 'all'; }
  function fxTableRaw(TB) {
    if (!window.CSFx) return null;
    if (!TB.fx) TB.fx = window.CSFx.clean(null);
    return TB.fx;
  }
  function fxGated(TB) {
    var F = fxTableRaw(TB); if (!F) return null;
    var m = fxMasters(), o = JSON.parse(JSON.stringify(F));
    o.clouds.on = !!F.clouds.on && m.clouds; o.birds.on = !!F.birds.on && m.birds;
    // v51: weather needs its own master switch
    if (!m.snow) o.snow = 'off';
    if (!m.rain) o.rain = 'off';
    if (!m.mist) o.mist = false;
    if (!m.embers) o.embers = 'off';
    if (!m.tint) o.tint = 'off';
    o.wildlife = !!F.wildlife && m.wildlife;   // v52
    o.dragons = !!F.dragons && m.dragons;   // v63
    return o;
  }
  function fxTable(TB, isDisplay) {
    var o = fxGated(TB);
    var c = o ? window.CSFx.forClient(o, isDisplay) : null;
    if (c && c.wildlife) c.cover = coverFor(TB, isDisplay);   // v52
    if (c) {
      c.cols = TB ? TB.cols : 20;
      var lts = lightsFor(TB, false);
      if (lts.length) c.lights = lts;
    }
    return c;
  }
  function fxFor(kind, TB) {
    if (!window.CSFx || !TBL) return null;
    TB = TB || M;
    if (!TB) return null;
    if (kind === 'dm') {
      var g = fxGated(TB);
      if (g && g.wildlife) g.cover = coverFor(TB, true);   // v52
      if (g) {
        g.cols = TB.cols || 20;
        var dlts = lightsFor(TB, true);
        if (dlts.length) g.lights = dlts;
      }
      return g;
    }
    return fxTable(TB, kind === 'display');
  }
  function fxUpdate() {
    if (!window.CSFx) return;
    if (mapCanvas) window.CSFx.attach(mapCanvas, dmTab === 'map' ? fxFor('dm', M) : null);
    if (ldCanvas) window.CSFx.attach(ldCanvas, ldIdx == null ? null : fxFor('display', TBL.tables[ldIdx]));
  }
  function fxChanged() { saveMap(); fxUpdate(); broadcastMap(); drawLocalDisplay(); queueFxTileSync(); }
  function aspect() { return (M.h || 3) / (M.w || 4); }

  /* =====================================================================
     v94: optional Map text boxes (Settings > Table & DM > Map text boxes, off by default). */
  var tbSel = null;          // id of the selected text box on the edited map
  var tbCfg = { text: '', align: 'center', size: 4, font: 'medieval', color: '#2b1a0e', outline: false, dmOnly: false, reveal: 'none', typeSpeed: 22, autoScroll: false, scrollSpeed: 0.5, scrollLoop: true };
  var TB_STYLE = ['align', 'size', 'font', 'color', 'outline', 'reveal', 'typeSpeed', 'autoScroll', 'scrollSpeed', 'scrollLoop'];
  function tbMotion(t) {
    var ts = Number(t.typeSpeed), ss = Number(t.scrollSpeed);
    return {
      typeSpeed: t.typeSpeed != null && isFinite(ts) ? Math.max(5, Math.min(120, ts)) : 22,
      autoScroll: t.autoScroll === true,
      scrollSpeed: t.scrollSpeed != null && isFinite(ss) ? Math.max(0.2, Math.min(3, ss)) : 0.5,
      scrollLoop: t.scrollLoop !== false
    };
  }
  function tbCopyMotion(from, to) { var m = tbMotion(from); Object.keys(m).forEach(function (k) { to[k] = m[k]; }); }
  var TB_PRESET_KEY = 'cs-text-presets';
  function textBoxesOn() { return settings().textBoxes === true; }
  function textsOf(TB) { if (!TB) return []; if (!Array.isArray(TB.texts)) TB.texts = []; return TB.texts; }
  function textsFor(TB, isDm) {
    if (!textBoxesOn() || !TB || !Array.isArray(TB.texts) || !TB.texts.length) return [];
    return isDm ? TB.texts.slice() : TB.texts.filter(function (t) { return t && !t.dmOnly && !t.hidden; });
  }
  function tbFind(id) { return textsOf(M).filter(function (t) { return t.id === id; })[0] || null; }
  function tbSelected() { var t = tbSel ? tbFind(tbSel) : null; if (!t) tbSel = null; return t; }
  function tbPresets() { try { var a = JSON.parse(localStorage.getItem(TB_PRESET_KEY) || '[]'); return Array.isArray(a) ? a.filter(function (p) { return p && typeof p.name === 'string'; }) : []; } catch (e) { return []; } }
  function tbSavePresets(a) { try { localStorage.setItem(TB_PRESET_KEY, JSON.stringify(a)); return true; } catch (e) { toast('Could not save the preset on this device.'); return false; } }
  function tbChanged(rerender) {
    saveMap(); drawMap(); broadcastMap();
    if (rerender) renderAddonsToolsCard();
  }
  function tbLoadIntoCfg(t) {
    tbCfg.text = t.text; tbCfg.align = t.align; tbCfg.size = t.size; tbCfg.font = t.font; tbCfg.color = t.color;
    tbCfg.outline = !!t.outline; tbCfg.dmOnly = !!t.dmOnly; tbCfg.reveal = t.reveal;
    tbCopyMotion(t, tbCfg);
  }
  function tbSelect(id) {
    var t = id ? tbFind(id) : null;
    tbSel = t ? t.id : null;
    if (t) tbLoadIntoCfg(t);
    drawMap(); renderAddonsToolsCard();
  }
  // Applies one editor field: to the selected box, or to the settings for the next box.
  function tbSet(field, value) {
    tbCfg[field] = value;
    var t = tbSelected();
    if (!t) return;
    if (field === 'dmOnly') {
      if (!!t.dmOnly !== !!value) { t.dmOnly = !!value; if (!t.dmOnly && !t.hidden) t.rev = (t.rev || 0) + 1; }
    } else {
      t[field] = value;
      if (field === 'autoScroll' && value) t.rev = (t.rev || 0) + 1;
      if (field === 'scrollLoop') t.rev = (t.rev || 0) + 1;
    }
    tbChanged(field !== 'text');
  }
  function tbNewBox(x, y, w, h) {
    var t = { id: 'tb-' + uid(), text: tbCfg.text || '', x: x, y: y, w: w, h: h, align: tbCfg.align, size: tbCfg.size, font: tbCfg.font,
      color: tbCfg.color, outline: !!tbCfg.outline, dmOnly: !!tbCfg.dmOnly, hidden: false, reveal: tbCfg.reveal, rev: 1 };
    tbCopyMotion(tbCfg, t);
    textsOf(M).push(t);
    tbSel = t.id;
    return t;
  }
  function tbHitAt(p) {
    var list = textsOf(M);
    for (var i = list.length - 1; i >= 0; i--) {
      var t = list[i];
      if (p.x >= t.x && p.x <= t.x + t.w && p.y >= t.y && p.y <= t.y + t.h) return t;
    }
    return null;
  }
  function tbCornerAt(t, p) {
    if (!t || !mapCanvas) return null;
    var r = mapCanvas.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    var tolX = 16 / r.width, tolY = 16 / r.height;
    var cs = [['nw', t.x, t.y], ['ne', t.x + t.w, t.y], ['sw', t.x, t.y + t.h], ['se', t.x + t.w, t.y + t.h]];
    for (var i = 0; i < 4; i++) if (Math.abs(p.x - cs[i][1]) <= tolX && Math.abs(p.y - cs[i][2]) <= tolY) return cs[i][0];
    return null;
  }
  function tbClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  // Returns true when the pointer down belongs to the text box tool or moves / resizes a box.
  function tbDown(e, p) {
    if (!textBoxesOn() || !M) return false;
    if (e.pointerType === 'mouse' && e.button !== 0) return false;
    var sel = tbSelected();
    if (mapTool === 'text') {
      var corner = tbCornerAt(sel, p);
      if (corner) { drag = { kind: 'textresize', t: sel, corner: corner }; return true; }
      var hit = tbHitAt(p);
      if (hit) {
        if (hit !== sel) { tbSel = hit.id; tbLoadIntoCfg(hit); renderAddonsToolsCard(); }
        drag = { kind: 'textmove', t: hit, dx: p.x - hit.x, dy: p.y - hit.y, moved: false };
        drawMap();
        return true;
      }
      drag = { kind: 'textnew', x0: p.x, y0: p.y, x1: p.x, y1: p.y };
      drawMap();
      return true;
    }
    if (mapTool === 'move') {
      var corner2 = tbCornerAt(sel, p);
      var hit2 = corner2 ? sel : tbHitAt(p);
      if (!hit2) return false;
      if (window.CSMap.tokenAt(M.tokens, p.x, p.y, M.cols, 1 / aspect(), null, minisDm(M))) return false;   // tokens keep priority
      if (corner2) drag = { kind: 'textresize', t: sel, corner: corner2 };
      else {
        if (hit2 !== sel) { tbSel = hit2.id; tbLoadIntoCfg(hit2); renderAddonsToolsCard(); }
        drag = { kind: 'textmove', t: hit2, dx: p.x - hit2.x, dy: p.y - hit2.y, moved: false, sx: e.clientX, sy: e.clientY };
      }
      drawMap();
      return true;
    }
    return false;
  }
  function tbMove(p) {
    if (!drag) return false;
    if (drag.kind === 'textnew') { drag.x1 = p.x; drag.y1 = p.y; drawMap(); return true; }
    if (drag.kind === 'textmove') {
      var t = drag.t;
      t.x = tbClamp(p.x - drag.dx, 0, 1 - t.w); t.y = tbClamp(p.y - drag.dy, 0, 1 - t.h); drag.moved = true;
      drawMap(); return true;
    }
    if (drag.kind === 'textresize') {
      var b = drag.t, c = drag.corner, min = 0.02;
      var left = b.x, top = b.y, right = b.x + b.w, bottom = b.y + b.h;
      var px = tbClamp(p.x, 0, 1), py = tbClamp(p.y, 0, 1);
      if (c === 'nw' || c === 'sw') left = Math.min(px, right - min); else right = Math.max(px, left + min);
      if (c === 'nw' || c === 'ne') top = Math.min(py, bottom - min); else bottom = Math.max(py, top + min);
      b.x = left; b.y = top; b.w = right - left; b.h = bottom - top;
      drawMap(); return true;
    }
    return false;
  }
  function tbUp() {
    if (!drag) return false;
    if (drag.kind === 'textnew') {
      var d = drag, x = Math.min(d.x0, d.x1), y = Math.min(d.y0, d.y1), w = Math.abs(d.x1 - d.x0), h = Math.abs(d.y1 - d.y0);
      drag = null;
      if (w < 0.02 || h < 0.02) {   // a tap: a default-size box centred on the tap
        w = 0.36; h = 0.18; x = tbClamp(d.x0 - w / 2, 0, 1 - w); y = tbClamp(d.y0 - h / 2, 0, 1 - h);
      }
      tbNewBox(x, y, w, h);
      tbChanged(true);
      return true;
    }
    if (drag.kind === 'textmove' || drag.kind === 'textresize') { drag = null; tbChanged(false); return true; }
    return false;
  }
  function tbTile() {
    var list = textsOf(M), sel = tbSelected();
    var kids = [];
    var badge = el('span', { class: 'addonscount', text: list.length ? String(list.length) : '', hidden: !list.length, role: 'img', 'aria-label': list.length + ' on this map', title: list.length + ' on this map' });
    var tbHead = el('h3', { class: 'fxh', id: 'tb-title' }, [el('span', { class: 'addonsicon', 'aria-hidden': 'true', text: '\uD83D\uDCDC' }), el('span', { class: 'addonsname', text: 'Text boxes' }), badge]);
    tbHead.addEventListener('click', function () { var b = document.getElementById('tb-place'); if (b) b.click(); });
    kids.push(tbHead);
    kids.push(el('p', { class: 'phint tbhint', id: 'tb-editing', text: sel ? 'Editing the selected text box. Changes show right away.' : 'Type a message, choose its style, then press Place text box and drag a box on the map. Tap a box on the map to select it.' }));
    var ta = el('textarea', { id: 'tb-text', class: 'tbtext', rows: '4', maxlength: '2000', placeholder: 'Type your message (several lines are fine)', 'aria-label': 'Text box message' });
    ta.value = tbCfg.text;
    ta.addEventListener('input', function () { tbSet('text', ta.value.slice(0, 2000)); });
    kids.push(ta);
    var alignRow = el('div', { class: 'maprow tbalign', role: 'group', 'aria-label': 'Text alignment' }, [['left', 'Left'], ['center', 'Center'], ['right', 'Right']].map(function (a) {
      return el('button', { type: 'button', class: 'btn alt small' + (tbCfg.align === a[0] ? ' on' : ''), id: 'tb-align-' + a[0], 'aria-pressed': String(tbCfg.align === a[0]), text: a[1], onclick: function () { tbSet('align', a[0]); renderAddonsToolsCard(); } });
    }));
    kids.push(alignRow);
    var size = el('input', { type: 'range', id: 'tb-size', min: '1', max: '14', step: '0.25', value: String(tbCfg.size), 'aria-label': 'Text size' });
    var sizeOut = el('output', { id: 'tb-size-out', for: 'tb-size', text: String(tbCfg.size) });
    size.addEventListener('input', function () { sizeOut.textContent = size.value; tbSet('size', Number(size.value)); });
    kids.push(el('div', { class: 'maprow' }, [el('label', { class: 'maplbl', for: 'tb-size', text: 'Text size' }), size, sizeOut]));
    var A = window.CSAddons;
    var font = el('select', { id: 'tb-font', class: 'mapsizesel', 'aria-label': 'Font' }, A.TEXT_FONT_ORDER.map(function (k) { var o = el('option', { value: k, text: A.TEXT_FONTS[k].label }); if (tbCfg.font === k) o.selected = true; return o; }));
    font.addEventListener('change', function () { tbSet('font', font.value); });
    var color = el('input', { type: 'color', id: 'tb-color', class: 'tbcolor', value: tbCfg.color, 'aria-label': 'Text color' });
    color.addEventListener('input', function () { tbSet('color', color.value); });
    kids.push(el('div', { class: 'maprow' }, [el('label', { class: 'maplbl', for: 'tb-font', text: 'Font' }), font, el('label', { class: 'maplbl', for: 'tb-color', text: 'Color' }), color]));
    var vis = el('select', { id: 'tb-visibility', class: 'mapsizesel', 'aria-label': 'Visibility' }, [['table', 'Show on Table'], ['dm', 'DM only']].map(function (v) { var o = el('option', { value: v[0], text: v[1] }); if ((tbCfg.dmOnly ? 'dm' : 'table') === v[0]) o.selected = true; return o; }));
    vis.addEventListener('change', function () { tbSet('dmOnly', vis.value === 'dm'); renderAddonsToolsCard(); });
    var rev = el('select', { id: 'tb-reveal', class: 'mapsizesel', 'aria-label': 'Reveal effect' }, [['none', 'None'], ['fade', 'Fade in'], ['type', 'Typewriter']].map(function (v) { var o = el('option', { value: v[0], text: v[1] }); if (tbCfg.reveal === v[0]) o.selected = true; return o; }));
    rev.addEventListener('change', function () { tbSet('reveal', rev.value); renderAddonsToolsCard(); });
    kids.push(el('div', { class: 'maprow' }, [
      chk('tb-outline', 'Outline / shadow', tbCfg.outline, function (v) { tbSet('outline', v); }),
      el('label', { class: 'maplbl', for: 'tb-visibility', text: 'Visibility' }), vis,
      el('label', { class: 'maplbl', for: 'tb-reveal', text: 'Reveal' }), rev]));
    // v95: typing and automatic scrolling speeds, saved per box and in presets.
    if (tbCfg.reveal === 'type') {
      var typeLabel = function (v) { return Number(v) === 22 ? '22 characters/s (Normal)' : v + ' characters/s'; };
      var typing = el('input', { type: 'range', id: 'tb-type-speed', min: '5', max: '120', step: '1', value: String(tbCfg.typeSpeed), 'aria-label': 'Typing speed' });
      var typingOut = el('output', { id: 'tb-type-speed-out', for: 'tb-type-speed', class: 'tbspeedout', text: typeLabel(tbCfg.typeSpeed) });
      typing.addEventListener('input', function () { typingOut.textContent = typeLabel(typing.value); tbSet('typeSpeed', Number(typing.value)); });
      kids.push(el('div', { class: 'maprow', id: 'tb-type-speed-row' }, [el('label', { class: 'maplbl', for: 'tb-type-speed', text: 'Typing speed' }), typing, typingOut]));
    }
    kids.push(el('div', { class: 'maprow', id: 'tb-scroll-row' }, [
      chk('tb-autoscroll', 'Auto scroll', tbCfg.autoScroll, function (v) { tbSet('autoScroll', v); renderAddonsToolsCard(); }),
      tbCfg.autoScroll ? chk('tb-scroll-loop', 'Loop', tbCfg.scrollLoop, function (v) { tbSet('scrollLoop', v); renderAddonsToolsCard(); }) : null
    ]));
    if (tbCfg.autoScroll) {
      var scroll = el('input', { type: 'range', id: 'tb-scroll-speed', min: '0.2', max: '3', step: '0.1', value: String(tbCfg.scrollSpeed), 'aria-label': 'Auto scroll speed' });
      var scrollOut = el('output', { id: 'tb-scroll-speed-out', for: 'tb-scroll-speed', class: 'tbspeedout', text: tbCfg.scrollSpeed + ' lines/s' });
      scroll.addEventListener('input', function () { scrollOut.textContent = scroll.value + ' lines/s'; tbSet('scrollSpeed', Number(scroll.value)); });
      kids.push(el('div', { class: 'maprow', id: 'tb-scroll-speed-row' }, [el('label', { class: 'maplbl', for: 'tb-scroll-speed', text: 'Auto scroll speed' }), scroll, scrollOut]));
      kids.push(el('p', { class: 'phint tbhint', id: 'tb-scroll-hint', text: 'Text longer than the box scrolls upward on the Table and players\u2019 phones. ' + (tbCfg.scrollLoop ? 'It pauses at the end, then starts again.' : 'It stops at the end.') + ' Your DM map shows a still preview.' }));
    }
    kids.push(el('div', { class: 'maprow' }, [
      el('button', { type: 'button', class: 'btn alt small' + (mapTool === 'text' ? ' on' : ''), id: 'tb-place', 'aria-pressed': String(mapTool === 'text'), text: mapTool === 'text' ? 'Placing text box\u2026' : 'Place text box', onclick: function () { mapTool = mapTool === 'text' ? 'move' : 'text'; renderMapTools(); renderAddonsToolsCard(); } }),
      sel ? el('button', { type: 'button', class: 'btn alt small', id: 'tb-deselect', text: 'New message', onclick: function () { tbSel = null; tbCfg.text = ''; drawMap(); renderAddonsToolsCard(); } }) : null,
      sel && (sel.reveal !== 'none' || sel.autoScroll) ? el('button', { type: 'button', class: 'btn alt small', id: 'tb-replay', text: sel.autoScroll ? 'Replay' : 'Replay reveal', onclick: function () { sel.rev = (sel.rev || 0) + 1; tbChanged(false); } }) : null,
      el('button', { type: 'button', class: 'btn alt small', id: 'tb-undo', text: 'Undo', disabled: !list.length && !trCanUndo(M, 'texts'), onclick: function () { tbSel = null; trUndoOverlay('texts', textsOf(M)); } }),
      el('button', { type: 'button', class: 'btn alt small danger', id: 'tb-clear', text: 'Clear', disabled: !list.length, onclick: function () { M.texts = []; tbSel = null; tbChanged(true); } })
    ]));
    if (mapTool === 'text') kids.push(el('p', { class: 'phint', id: 'tb-place-hint', text: 'Drag on the map to draw a text box, or tap to drop a default-size one. Drag a box to move it; drag a corner handle to resize it.' }));
    if (list.length) {
      kids.push(el('div', { class: 'pinlist tblist', id: 'tb-list' }, list.map(function (t, i) {
        var label = (t.text || '').trim().split('\n')[0].slice(0, 40) || '(empty)';
        var vsel = el('select', { class: 'mapsizesel tbrowvis', 'aria-label': 'Visibility of text box ' + (i + 1), 'data-tb-vis': t.id }, [['table', 'Show on Table'], ['dm', 'DM only']].map(function (v) { var o = el('option', { value: v[0], text: v[1] }); if ((t.dmOnly ? 'dm' : 'table') === v[0]) o.selected = true; return o; }));
        vsel.addEventListener('change', function () {
          var dm = vsel.value === 'dm';
          if (t.dmOnly !== dm) { t.dmOnly = dm; if (!dm && !t.hidden) t.rev = (t.rev || 0) + 1; }
          if (tbSel === t.id) tbCfg.dmOnly = dm;
          tbChanged(true);
        });
        return el('div', { class: 'pinrow tbrow' + (tbSel === t.id ? ' on' : ''), 'data-tb': t.id }, [
          el('span', { class: 'pinrowname', text: (i + 1) + '. ' + label + (t.hidden ? ' (hidden)' : t.dmOnly ? ' (DM only)' : '') }),
          el('button', { type: 'button', class: 'btn alt small', 'data-tb-edit': t.id, text: tbSel === t.id ? 'Editing' : 'Edit', onclick: function () { tbSelect(t.id); } }),
          vsel,
          el('button', { type: 'button', class: 'btn alt small', 'data-tb-hide': t.id, text: t.hidden ? 'Show' : 'Hide', onclick: function () { t.hidden = !t.hidden; if (!t.hidden) t.rev = (t.rev || 0) + 1; tbChanged(true); } }),
          el('button', { type: 'button', class: 'btn alt small danger', 'data-tb-del': t.id, text: 'Delete', onclick: function () { M.texts = textsOf(M).filter(function (q) { return q !== t; }); if (tbSel === t.id) tbSel = null; tbChanged(true); } })
        ]);
      })));
    }
    // Saved messages (presets), kept in this browser.
    var presets = tbPresets();
    var pname = el('input', { type: 'text', id: 'tb-preset-name', class: 'mapin', maxlength: '40', placeholder: 'Preset name', 'aria-label': 'Preset name' });
    var psel = el('select', { id: 'tb-preset-pick', class: 'mapsizesel', 'aria-label': 'Saved messages' }, [el('option', { value: '', text: presets.length ? 'Saved messages\u2026' : 'No saved messages yet' })].concat(presets.map(function (p) { return el('option', { value: p.id, text: p.name }); })));
    kids.push(el('h4', { class: 'tbpresetshd', text: 'Saved messages' }));
    kids.push(el('div', { class: 'maprow tbpresets' }, [
      pname,
      el('button', { type: 'button', class: 'btn alt small', id: 'tb-preset-save', text: 'Save as preset', onclick: function () {
        var name = pname.value.trim().slice(0, 40);
        if (!name) { toast('Give the preset a name first.'); return; }
        var src = tbSelected();
        var st = src || tbCfg;
        var item = { id: 'tp-' + uid(), name: name, text: src ? src.text : tbCfg.text, align: st.align, size: st.size, font: st.font, color: st.color, outline: !!st.outline, dmOnly: !!st.dmOnly, reveal: st.reveal };
        tbCopyMotion(st, item);
        var all = tbPresets().filter(function (p) { return p.name !== name; });
        all.push(item);
        if (tbSavePresets(all)) { toast('Saved \u201c' + name + '\u201d'); renderAddonsToolsCard(); }
      } }),
      psel,
      el('button', { type: 'button', class: 'btn alt small', id: 'tb-preset-load', text: 'Use preset', disabled: !presets.length, onclick: function () {
        var p = tbPresets().filter(function (q) { return q.id === psel.value; })[0];
        if (!p) { toast('Pick a saved message first.'); return; }
        tbCfg.text = String(p.text || ''); tbCfg.align = p.align || 'center'; tbCfg.size = Number(p.size) || 4; tbCfg.font = p.font || 'medieval';
        tbCfg.color = p.color || '#2b1a0e'; tbCfg.outline = !!p.outline; tbCfg.dmOnly = !!p.dmOnly; tbCfg.reveal = p.reveal || 'none';
        tbCopyMotion(p, tbCfg);
        var t = tbSelected();
        if (t) {
          t.text = tbCfg.text; TB_STYLE.forEach(function (k) { t[k] = tbCfg[k]; });
          if (!!t.dmOnly !== tbCfg.dmOnly) { t.dmOnly = tbCfg.dmOnly; }
          if (!t.dmOnly && !t.hidden) t.rev = (t.rev || 0) + 1;
          tbChanged(true);
        } else {
          mapTool = 'text'; renderMapTools(); renderAddonsToolsCard();
          toast('Preset loaded. Drag a box on the map to place it.');
        }
      } }),
      el('button', { type: 'button', class: 'btn alt small danger', id: 'tb-preset-delete', text: 'Delete preset', disabled: !presets.length, onclick: function () {
        if (!psel.value) { toast('Pick a saved message first.'); return; }
        tbSavePresets(tbPresets().filter(function (q) { return q.id !== psel.value; }));
        renderAddonsToolsCard();
      } })
    ]));
    var tile = el('div', { class: 'addonstile tbaddontile' + (mapTool === 'text' ? ' on' : ''), role: 'group', 'aria-label': 'Text boxes', 'data-addon': 'text' }, kids);
    tile._tbMap = M; tile._tbData = tbData(M); tile._tbTool = mapTool; tile._tbSel = tbSel || '';
    return tile;
  }
  function tbData(m) { return JSON.stringify([m && Array.isArray(m.texts) ? m.texts : [], tbSel || '']); }

  /* =====================================================================
     v92: optional Tap to remove on map. DM map only; tokens always keep priority. */
  var trPress = null, trSel = null, trUndo = new WeakMap();
  var TR_NAMES = { aoe: 'Spell template', pins: 'Map pin', strokes: 'Drawing', hazards: 'Ground hazard', props: 'Map prop', texts: 'Text box' };
  function trOn() { return settings().tapRemove === true; }
  function trList(m, key) { return m && Array.isArray(m[key]) ? m[key] : []; }
  function trStack(m, key) {
    if (!m) return [];
    var o = trUndo.get(m);
    if (!o) { o = {}; trUndo.set(m, o); }
    if (!o[key]) o[key] = [];
    return o[key];
  }
  function trCanUndo(m, key) { return trOn() && !!m && trUndo.has(m) && !!(trUndo.get(m)[key] || []).length; }
  function trSegDist(x, y, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
    var t = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l)) : 0;
    return Math.hypot(x - (a[0] + t * dx), y - (a[1] + t * dy));
  }
  function trHit(p, touch) {
    if (!M || !mapCanvas || !window.CSMap) return null;
    if (window.CSMap.tokenAt(M.tokens, p.x, p.y, M.cols, 1 / aspect(), null, minisDm(M))) return null;
    var W = mapCanvas.width, H = mapCanvas.height, r = mapCanvas.getBoundingClientRect();
    if (!W || !H || !r.width) return null;
    var scale = W / r.width, tol = (touch ? 12 : 7) * scale;
    var x = p.x * W, y = p.y * H, cols = Math.max(2, M.cols || 20), cell = W / cols;
    var A = window.CSAddons;
    function find(key, list, test) {
      for (var i = list.length - 1; i >= 0; i--) {
        if (list[i] && test(list[i])) {
          var original = trList(M, key).filter(function (q) { return q === list[i] || (q && q.id === list[i].id); })[0] || list[i];
          return { key: key, item: original, map: M, disp: editDisp, x: p.x, y: p.y, canvas: mapCanvas };
        }
      }
      return null;
    }
    var pinBase = Math.max(12, Math.min(26, Math.round(W / Math.max(24, cols) * 1.4))), pr = pinBase * 0.72;
    var hit = find('pins', pinsFor(M, true), function (q) {
      var qx = q.x * W, qy = q.y * H;
      return Math.hypot(x - qx, y - (qy - pr * 1.65)) <= pr + tol ||
        trSegDist(x, y, [qx, qy], [qx, qy - pr * 1.65]) <= tol + pr * 0.35;
    });
    if (hit) return hit;
    hit = find('strokes', strokesFor(M), function (q) {
      var pts = q.pts || [], lw = Math.max(1.5, ((A && A.DRAW_WIDTHS[q.width]) || 0.0055) * Math.min(W, H));
      for (var i = 1; i < pts.length; i++) {
        if (trSegDist(x, y, [pts[i - 1][0] * W, pts[i - 1][1] * H], [pts[i][0] * W, pts[i][1] * H]) <= tol + lw / 2) return true;
      }
      return false;
    });
    if (hit) return hit;
    // Props are physical objects; prefer a prop standing inside a large spell or hazard area.
    if (propsMaster()) {
      var prop = window.CSMap.propAt(propsOf(M), p.x, p.y, M.cols, 1 / aspect());
      if (prop) {
        hit = find('props', [prop], function () { return true; });
        if (hit) return hit;
      }
    }
    hit = find('texts', textsFor(M, true), function (q) {   // v94
      return x >= q.x * W - tol && x <= (q.x + q.w) * W + tol && y >= q.y * H - tol && y <= (q.y + q.h) * H + tol;
    });
    if (hit) return hit;
    hit = find('aoe', aoeFor(M), function (a) {
      var dx = x - a.x * W, dy = y - a.y * H, dist = (a.ft / 5) * cell, ang = a.angle || 0;
      var along = dx * Math.cos(ang) + dy * Math.sin(ang), across = -dx * Math.sin(ang) + dy * Math.cos(ang);
      if (a.shape === 'cube') return Math.abs(dx) <= dist / 2 + 2 && Math.abs(dy) <= dist / 2 + 2;
      if (a.shape === 'line') return along >= -tol && along <= dist + tol && Math.abs(across) <= cell / 2 + tol / 2;
      if (a.shape === 'cone') {
        var d = Math.hypot(dx, dy);
        if (d <= tol) return true;
        var delta = Math.atan2(dy, dx) - ang;
        delta = Math.atan2(Math.sin(delta), Math.cos(delta));
        return d <= dist + 2 && Math.abs(delta) <= Math.atan(0.5);
      }
      return Math.hypot(dx, dy) <= dist + 2;
    });
    if (hit) return hit;
    return find('hazards', hazardsFor(M), function (h) {
      return Math.hypot(x - h.x * W, y - h.y * H) <= (h.ft / 5) * cell + 2;
    });
  }
  function trCancelPress() {
    if (trPress) { clearTimeout(trPress.timer); clearTimeout(trPress.previewTimer); }
    trPress = null;
  }
  function trClose() {
    trCancelPress();
    ['map-tap-remove', 'map-tap-highlight'].forEach(function (id) { var n = document.getElementById(id); if (n) n.remove(); });
    if (trSel && trSel.undoTimer) clearTimeout(trSel.undoTimer);
    trSel = null;
  }
  function trValid(s) {
    if (!s || !trOn() || !mapCanvas || s.canvas !== mapCanvas || !mapCanvas.isConnected || dmTab !== 'map') return false;
    if (s.map !== M || s.disp !== editDisp) return false;
    if (s.removed) return true;
    return trList(M, s.key).indexOf(s.item) >= 0;
  }
  function trName(s) {
    var q = s.item, A = window.CSAddons;
    if (s.key === 'pins') return 'Pin: ' + (q.label || (A && A.PIN_KINDS[q.kind] ? A.PIN_KINDS[q.kind].label : 'Pin'));
    if (s.key === 'props') return 'Prop: ' + (q.label || window.CSMap.propLabel(q.key));
    if (s.key === 'hazards') return 'Hazard: ' + (A && A.HAZARD_KINDS[q.kind] ? A.HAZARD_KINDS[q.kind].label : 'Ground hazard');
    if (s.key === 'aoe') return 'Spell template (' + q.ft + ' ft)';
    if (s.key === 'texts') return 'Text box: ' + ((q.text || '').trim().split('\n')[0].slice(0, 30) || '(empty)');
    return TR_NAMES[s.key];
  }
  function trHighlight(s) {
    var old = document.getElementById('map-tap-highlight'); if (old) old.remove();
    if (!s || !mapBox || !mapCanvas) return;
    var NS = 'http://www.w3.org/2000/svg', W = mapCanvas.width, H = mapCanvas.height;
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('id', 'map-tap-highlight');
    svg.setAttribute('class', 'maptaphighlight');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('data-item', s.item.id || '');
    svg.setAttribute('data-kind', s.key);
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('preserveAspectRatio', 'none');
    var q = s.item, cols = Math.max(2, M.cols || 20), cell = W / cols, node;
    function shape(tag, attrs) {
      var n = document.createElementNS(NS, tag);
      Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
      return n;
    }
    var x = (q.x || 0) * W, y = (q.y || 0) * H;
    if (s.key === 'strokes') {
      var pts = q.pts || [], d = pts.length ? 'M ' + pts[0][0] * W + ' ' + pts[0][1] * H : '';
      for (var i = 1; i < pts.length - 1; i++) d += ' Q ' + pts[i][0] * W + ' ' + pts[i][1] * H + ' ' + (pts[i][0] + pts[i + 1][0]) * W / 2 + ' ' + (pts[i][1] + pts[i + 1][1]) * H / 2;
      if (pts.length > 1) d += ' L ' + pts[pts.length - 1][0] * W + ' ' + pts[pts.length - 1][1] * H;
      node = shape('path', { d: d, fill: 'none', 'class': 'tapstroke' });
      var lw = Math.max(1.5, ((window.CSAddons && window.CSAddons.DRAW_WIDTHS[q.width]) || 0.0055) * Math.min(W, H));
      var rect = mapCanvas.getBoundingClientRect();
      node.style.strokeWidth = String(lw + 9 * W / Math.max(1, rect.width));
    } else if (s.key === 'pins') {
      var base = Math.max(12, Math.min(26, Math.round(W / Math.max(24, cols) * 1.4))), rr = base * 0.72;
      node = shape('ellipse', { cx: x, cy: y - rr * 1.25, rx: rr * 1.65, ry: rr * 2.35 });
    } else if (s.key === 'props') {
      var g = window.CSMap.propBox(q, W, H, cols), pad = cell * 0.12;
      node = shape('rect', { x: g.left - pad, y: g.top - pad, width: g.iw + pad * 2, height: Math.max(g.bot, g.y + cell * g.n * 0.5) - g.top + pad * 2, rx: pad });
    } else if (s.key === 'texts') {
      node = shape('rect', { x: q.x * W, y: q.y * H, width: q.w * W, height: q.h * H });
    } else if (s.key === 'aoe' && q.shape === 'cube') {
      var side = (q.ft / 5) * cell;
      node = shape('rect', { x: x - side / 2, y: y - side / 2, width: side, height: side });
    } else if (s.key === 'aoe' && (q.shape === 'cone' || q.shape === 'line')) {
      var dist = (q.ft / 5) * cell, ang = q.angle || 0, points = [];
      if (q.shape === 'cone') {
        points.push([x, y]);
        var half = Math.atan(0.5);
        for (var j = 0; j <= 24; j++) { var a = ang - half + 2 * half * j / 24; points.push([x + Math.cos(a) * dist, y + Math.sin(a) * dist]); }
      } else {
        [[0, -cell / 2], [dist, -cell / 2], [dist, cell / 2], [0, cell / 2]].forEach(function (v) {
          points.push([x + v[0] * Math.cos(ang) - v[1] * Math.sin(ang), y + v[0] * Math.sin(ang) + v[1] * Math.cos(ang)]);
        });
      }
      node = shape('polygon', { points: points.map(function (v) { return v.join(','); }).join(' ') });
    } else {
      node = shape('circle', { cx: x, cy: y, r: (q.ft / 5) * cell });
    }
    svg.appendChild(node);
    mapBox.classList.add('maptapbox');
    mapBox.appendChild(svg);
    trPosition();
  }
  function trPosition() {
    if (!mapCanvas || !mapBox) return;
    var c = mapCanvas.getBoundingClientRect(), b = mapBox.getBoundingClientRect();
    var left = c.left - b.left - mapBox.clientLeft, top = c.top - b.top - mapBox.clientTop;
    var svg = document.getElementById('map-tap-highlight');
    if (svg) {
      svg.style.left = left + 'px'; svg.style.top = top + 'px';
      svg.style.width = c.width + 'px'; svg.style.height = c.height + 'px';
    }
    var pop = document.getElementById('map-tap-remove');
    if (pop && trSel && !trSel.removed) {
      var pw = pop.offsetWidth, ph = pop.offsetHeight;
      var px = left + trSel.x * c.width - pw / 2;
      var py = top + trSel.y * c.height + 22;
      if (py + ph > left + c.height - 4) py = top + trSel.y * c.height - ph - 22;
      px = Math.max(left + 4, Math.min(left + c.width - pw - 4, px));
      py = Math.max(top + 4, Math.min(top + c.height - ph - 4, py));
      pop.style.left = px + 'px'; pop.style.top = py + 'px';
    }
  }
  function trPopup(s, children) {
    var old = document.getElementById('map-tap-remove'); if (old) old.remove();
    var pop = el('div', { id: 'map-tap-remove', class: 'maptapremove', role: 'dialog', 'aria-label': trName(s), 'data-kind': s.key, 'data-item': s.item.id || '' }, children);
    pop.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    mapBox.classList.add('maptapbox');
    mapBox.appendChild(pop);
    trPosition();
  }
  function trOpen(s) {
    if (!trValid(s)) { trClose(); return; }
    var existing = document.getElementById('map-tap-highlight');
    trSel = s;
    s.opened = Date.now();
    if (!existing || existing.getAttribute('data-item') !== (s.item.id || '') || existing.getAttribute('data-kind') !== s.key) trHighlight(s);
    var remove = el('button', { type: 'button', class: 'maptapbtn danger', id: 'map-tap-remove-btn', text: 'Remove', 'aria-label': 'Remove ' + trName(s), onclick: function (e) {
      e.stopPropagation();
      if (Date.now() - s.opened < 250 && e.detail !== 0) return;
      trRemove(s);
    } });
    var cancel = el('button', { type: 'button', class: 'maptapbtn', id: 'map-tap-cancel', text: '\u00d7', 'aria-label': 'Cancel removal', onclick: function (e) { e.stopPropagation(); trClose(); } });
    trPopup(s, [el('span', { class: 'maptapname', text: trName(s) }), remove, cancel]);
  }
  function trChanged() {
    saveMap(); drawMap(); broadcastMap(); renderAddonsToolsCard(); renderPropsCard();
  }
  function trRestore(s) {
    if (!s || !s.removed || M !== s.map || editDisp !== s.disp) return false;
    var list = trList(M, s.key);
    if (list.indexOf(s.item) < 0) list.splice(Math.min(s.index, list.length), 0, s.item);
    M[s.key] = list;
    s.removed = false;
    var stack = trStack(M, s.key), at = stack.indexOf(s);
    if (at >= 0) stack.splice(at, 1);
    if (s.key === 'props') selectedProp = s.item.id;
    return true;
  }
  function trRemove(s) {
    if (!trValid(s) || s.removed) { trClose(); return; }
    var key = s.key;
    if (!Object.prototype.hasOwnProperty.call(TR_NAMES, key)) { trClose(); return; }
    var list = trList(M, key), idx = list.indexOf(s.item);
    if (idx < 0) { trClose(); return; }
    s.index = idx;
    list.splice(idx, 1);
    s.removed = true;
    s.remaining = list.slice();
    trStack(M, key).push(s);
    if (key === 'props' && selectedProp === s.item.id) selectedProp = null;
    // Keep the selection object so the on-map Undo can restore pins and props as well.
    ['map-tap-remove', 'map-tap-highlight'].forEach(function (id) { var n = document.getElementById(id); if (n) n.remove(); });
    trSel = s;
    trChanged();
    if (trSel !== s) return;
    var undo = el('button', { type: 'button', class: 'maptapbtn', id: 'map-tap-undo', text: 'Undo', onclick: function (e) {
      e.stopPropagation();
      if (!trValid(s)) { trClose(); return; }
      trRestore(s); s.restored = true; trClose(); trChanged();
    } });
    trPopup(s, [el('span', { class: 'maptapname', text: 'Removed ' + trName(s) }), undo]);
    // Keep the temporary Undo notice out of the way of nearby map items.
    var notice = document.getElementById('map-tap-remove');
    notice.classList.add('maptapnotice');
    notice.style.left = ''; notice.style.top = '';
    document.body.appendChild(notice);
    s.undoTimer = setTimeout(function () { if (trSel === s) trClose(); }, 6000);
  }
  function trUndoOverlay(key, captured) {
    if (trCanUndo(M, key)) {
      var stack = trStack(M, key), s = stack[stack.length - 1], list = trList(M, key);
      var last = list[list.length - 1];
      // A newer item added after this removal is undone first, preserving the existing Undo behavior.
      if (last && s.remaining.indexOf(last) < 0) {
        list.pop();
      } else {
        trRestore(s);
      }
      if (trSel === s || (trSel && trSel.map === M)) trClose();
      trChanged();
      return;
    }
    captured.pop();
    saveMap(); drawMap(); broadcastMap(); renderAddonsToolsCard();
  }
  // Returns true when the event belongs entirely to the removal gesture.
  function trDown(e, p) {
    if (!trOn()) return false;
    trClose();
    if (e.isPrimary === false) return false;
    if (mapTool === 'ping' || (e.shiftKey && pingDm(M))) return false;
    var touch = e.pointerType === 'touch' || e.pointerType === 'pen';
    var right = e.pointerType === 'mouse' && e.button === 2;
    if (e.pointerType === 'mouse' && e.button !== 0 && !right) return false;
    if (!right && e.button !== 0 && e.pointerType !== 'touch') return false;
    // Drawing, placing, measuring and fog tools keep their primary gestures. Desktop right-click can still select an item.
    if (mapTool !== 'move' && !right) return false;
    var hit = trHit(p, touch);
    if (!hit) return false;
    trPress = { hit: hit, id: e.pointerId, cx: e.clientX, cy: e.clientY, right: right, touch: touch, opened: false, moved: false };
    var press = trPress;
    if (right) {
      e.preventDefault();
      drag = null; lpCancel();
      try { mapCanvas.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
      press.opened = true;
      trOpen(hit);
      return true;
    }
    press.previewTimer = setTimeout(function () {
      if (trPress === press && !press.moved && trValid(hit)) trHighlight(hit);
    }, 140);
    if (touch) press.timer = setTimeout(function () {
      if (trPress !== press || press.moved) return;
      if (!trValid(hit)) { trClose(); return; }
      lpCancel(); lpFired = false;
      drag = null;
      press.opened = true;
      trOpen(hit);
    }, 500);
    return false;
  }
  function trMove(e) {
    if (!trPress || (e.pointerId !== trPress.id)) return false;
    if (trPress.opened) { e.preventDefault(); return true; }
    if (Math.hypot(e.clientX - trPress.cx, e.clientY - trPress.cy) > 8) {
      trClose();
    }
    return false;
  }
  function trUp(e) {
    if (!trPress) return false;
    if (e && e.pointerId != null && e.pointerId !== trPress.id) return false;
    var press = trPress;
    trCancelPress();
    if (press.opened) {
      lpCancel(); lpFired = false; drag = null;
      drawMap();
      return true;
    }
    if (e && e.type === 'pointercancel') { trClose(); return false; }
    if (!press.moved && e && Math.hypot(e.clientX - press.cx, e.clientY - press.cy) <= 8) {
      press.release = true;
      trPending = press.hit;
    } else trClose();
    return false;
  }
  var trPending = null;

  // Close the popup when the DM leaves this map, changes tools, or turns the switch off.
  var trSyncQueued = false;
  function trSync() {
    if ((!trSel && !trPress) || trSyncQueued) return;
    trSyncQueued = true;
    Promise.resolve().then(function () {
      trSyncQueued = false;
      if (trPress && !trValid(trPress.hit)) { trClose(); return; }
      if (trSel) {
        if (!trValid(trSel)) { trClose(); return; }
        trPosition();
      }
    });
  }
  document.addEventListener('pointerdown', function (e) {
    if (!trSel && !trPress) return;
    if (e.target && e.target.closest && (e.target.closest('#map-tap-remove') || e.target === mapCanvas)) return;
    trClose();
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && (trSel || trPress)) trClose(); });

  /* =====================================================================
     v96: Zoom table view (Settings > Table & DM > Zoom table view, off by default).
     Each screen of Table 1 and Table 2 keeps its own zoom and pan in TB.view; the Table display shows the same view. */
  function zoomOn() { return settings().zoomView === true; }
  function viewOf(TB) {
    var v = window.CSMap && window.CSMap.cleanView ? window.CSMap.cleanView(TB && TB.view) : { z: 1, cx: 0.5, cy: 0.5 };
    return v;
  }
  function viewFor(TB, isDisplay) { return zoomOn() && isDisplay && TB ? viewOf(TB) : null; }
  function zmApply(canvas, TB, isDisplay) {
    if (!canvas || !window.CSMap || !window.CSMap.applyView) return;
    window.CSMap.applyView(canvas, viewFor(TB, isDisplay));
  }
  var zmPts = new Map(), zmPinch = null, zmDrag = null, zmSaveT = null, zmUiT = null;
  function zmCommit(live) {
    if (!M) return;
    M.view = viewOf(M);
    drawMap();
    clearTimeout(zmSaveT);
    zmSaveT = setTimeout(function () { saveMap(); broadcastMap(); }, live ? 90 : 0);
    if (!live) { clearTimeout(zmSaveT); saveMap(); broadcastMap(); }
    zmUi();
  }
  function zmSet(z, cx, cy, live) {
    if (!M || !zoomOn()) return;
    var cur = viewOf(M);
    M.view = window.CSMap.cleanView({ z: z == null ? cur.z : z, cx: cx == null ? cur.cx : cx, cy: cy == null ? cur.cy : cy });
    zmCommit(live);
  }
  // Zoom keeping the map point under (fx, fy) (fractions of the canvas box) fixed on screen.
  function zmZoomAt(nz, fx, fy, live) {
    if (!M) return;
    var v = viewOf(M);
    nz = Math.max(1, Math.min(window.CSMap.VIEW_MAX || 6, nz));
    var mx = v.cx + (fx - 0.5) / v.z, my = v.cy + (fy - 0.5) / v.z;
    zmSet(nz, mx - (fx - 0.5) / nz, my - (fy - 0.5) / nz, live);
  }
  function zmFrac(e) {
    var c = mapCanvas, r = c.getBoundingClientRect(), v = viewOf(M);
    var w = c.clientWidth, h = c.clientHeight;
    // The transformed rect's centre is the layout centre shifted by the pan translation.
    var tx = v.z > 1.0001 ? -(v.cx - 0.5) * v.z * w : 0, ty = v.z > 1.0001 ? -(v.cy - 0.5) * v.z * h : 0;
    var lx = r.left + r.width / 2 - tx, ly = r.top + r.height / 2 - ty;
    return { x: (e.clientX - lx) / (w || 1) + 0.5, y: (e.clientY - ly) / (h || 1) + 0.5, w: w, h: h };
  }
  function zmPanBy(dxPx, dyPx, start) {
    var v = start.v, w = mapCanvas.clientWidth, h = mapCanvas.clientHeight;
    zmSet(v.z, start.cx - dxPx / (w * v.z), start.cy - dyPx / (h * v.z), true);
  }
  function zmDown(e) {
    if (!zoomOn() || !M || !mapCanvas) return false;
    // A new primary pointer means any earlier pointer of the same kind was released elsewhere.
    if (e.isPrimary) { zmPts.clear(); zmPinch = null; }
    zmPts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (zmPts.size === 2) {
      var pts = Array.from(zmPts.values());
      var d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      var mid = { clientX: (pts[0].x + pts[1].x) / 2, clientY: (pts[0].y + pts[1].y) / 2 };
      var f = zmFrac(mid), v = viewOf(M);
      zmPinch = { d: d, z: v.z, mx: v.cx + (f.x - 0.5) / v.z, my: v.cy + (f.y - 0.5) / v.z };
      zmDrag = null; drag = null; lpCancel();
      e.preventDefault();
      return true;
    }
    var panGesture = mapTool === 'pan' || mapTool === 'zbox' || (e.pointerType === 'mouse' && e.button === 1) || (e.shiftKey && e.button === 0);
    if (!panGesture || zmPts.size > 2) return false;
    if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 1) return false;
    e.preventDefault();
    try { mapCanvas.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
    var v0 = viewOf(M);
    zmDrag = { id: e.pointerId, x: e.clientX, y: e.clientY, v: v0, cx: v0.cx, cy: v0.cy, box: mapTool === 'zbox' && e.button !== 1 && !e.shiftKey };
    if (mapTool === 'zbox') {
      var p = window.CSMap.pos(mapCanvas, e);
      zmDrag.box = { x0: p.x, y0: p.y, x1: p.x, y1: p.y };
    }
    return true;
  }
  function zmMove(e) {
    if (!zoomOn()) return false;
    if (zmPts.has(e.pointerId)) zmPts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (zmPinch && zmPts.size >= 2) {
      var pts = Array.from(zmPts.values());
      var d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (zmPinch.d > 0) {
        var nz = Math.max(1, Math.min(window.CSMap.VIEW_MAX || 6, zmPinch.z * d / zmPinch.d));
        var mid = { clientX: (pts[0].x + pts[1].x) / 2, clientY: (pts[0].y + pts[1].y) / 2 };
        var f = zmFrac(mid);
        zmSet(nz, zmPinch.mx - (f.x - 0.5) / nz, zmPinch.my - (f.y - 0.5) / nz, true);
      }
      e.preventDefault();
      return true;
    }
    if (zmDrag && e.pointerId === zmDrag.id) {
      e.preventDefault();
      if (zmDrag.box && typeof zmDrag.box === 'object') {
        var p = window.CSMap.pos(mapCanvas, e);
        zmDrag.box.x1 = p.x; zmDrag.box.y1 = p.y;
        drawMap();
        return true;
      }
      zmPanBy(e.clientX - zmDrag.x, e.clientY - zmDrag.y, zmDrag);
      return true;
    }
    return false;
  }
  function zmUp(e) {
    if (e && e.pointerId != null) zmPts.delete(e.pointerId);
    if (zmPinch) {
      if (zmPts.size < 2) { zmPinch = null; zmCommit(false); }
      return true;
    }
    if (zmDrag && (!e || e.pointerId == null || e.pointerId === zmDrag.id)) {
      var zd = zmDrag; zmDrag = null;
      if (zd.box && typeof zd.box === 'object') {
        var b = zd.box, w = Math.abs(b.x1 - b.x0), h = Math.abs(b.y1 - b.y0);
        if (w > 0.01 && h > 0.01) {
          // box is in map fractions; fit it into the canvas
          var nz = Math.max(1, Math.min(window.CSMap.VIEW_MAX || 6, Math.min(1 / w, 1 / h)));
          zmSet(nz, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, false);
        } else drawMap();
        return true;
      }
      zmCommit(false);
      return true;
    }
    return false;
  }
  function zmWheel(e) {
    if (!zoomOn() || !M || !mapCanvas) return;
    e.preventDefault();
    var f = zmFrac(e), v = viewOf(M);
    var factor = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0018));
    zmZoomAt(v.z * factor, Math.max(0, Math.min(1, f.x)), Math.max(0, Math.min(1, f.y)), true);
    clearTimeout(zmUiT); zmUiT = setTimeout(function () { saveMap(); broadcastMap(); }, 250);
  }
  function zmUi() {
    var out = document.getElementById('zm-level');
    if (out && M) out.textContent = Math.round(viewOf(M).z * 100) + '%';
    var sl = document.getElementById('zm-slider');
    if (sl && M && document.activeElement !== sl) sl.value = String(viewOf(M).z);
    else if (sl && M) sl.value = String(viewOf(M).z);
  }
  function zoomBar() {
    if (!zoomOn() || !M) return null;
    var v = viewOf(M);
    var sl = el('input', { type: 'range', id: 'zm-slider', min: '1', max: String(window.CSMap.VIEW_MAX || 6), step: '0.05', value: String(v.z), 'aria-label': 'Zoom level' });
    sl.addEventListener('input', function () { zmSet(Number(sl.value), null, null, true); });
    sl.addEventListener('change', function () { zmCommit(false); });
    return el('div', { class: 'maprow zmbar', id: 'zm-bar', role: 'group', 'aria-label': 'Zoom table view' }, [
      el('span', { class: 'maplbl', text: '\uD83D\uDD0D Zoom' }),
      el('button', { type: 'button', class: 'btn alt small', id: 'zm-out', 'aria-label': 'Zoom out', text: '\u2212', onclick: function () { zmSet(viewOf(M).z / 1.25, null, null, false); } }),
      sl,
      el('button', { type: 'button', class: 'btn alt small', id: 'zm-in', 'aria-label': 'Zoom in', text: '+', onclick: function () { zmSet(viewOf(M).z * 1.25, null, null, false); } }),
      el('output', { id: 'zm-level', for: 'zm-slider', text: Math.round(v.z * 100) + '%' }),
      toolBtn('pan', '\u270B Pan'),
      toolBtn('zbox', '\u2b1a Box zoom'),
      el('button', { type: 'button', class: 'btn alt small', id: 'zm-reset', text: 'Reset / Fit whole map', onclick: function () { zmSet(1, 0.5, 0.5, false); } }),
      el('span', { class: 'phint zmhint', text: 'The Table shows this same view of this screen. Pan: choose Pan and drag, or Shift+drag / middle-drag with Move tokens. Wheel zooms on a computer; pinch zooms on a touch screen.' })
    ]);
  }
  function onDown(e) {
    if (!M) return;
    if (zmDown(e)) return;   // v96
    e.preventDefault();
    var p = window.CSMap.pos(mapCanvas, e);
    trPending = null;
    if (trOn() && trDown(e, p)) return;
    if (tbDown(e, p)) {   // v94: text boxes
      try { mapCanvas.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
      return;
    }
    if (pingDm(M) && (mapTool === 'ping' || e.shiftKey)) {   // v51: Ping tool or Shift+click
      drag = { kind: 'ping', x: p.x, y: p.y };
      try { mapCanvas.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
      return;
    }
    lpStart(e, p);   // v51: long-press on an empty spot pings
    if (trPress) lpCancel();   // v92: holding a placed item opens Remove instead of pinging
    try { mapCanvas.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
    if (mapTool === 'aoe' && addonMaster('aoe')) {
      drag = { kind: 'aoe', shape: aoeCfg.shape, ft: aoeCfg.ft, color: aoeCfg.color, x: p.x, y: p.y, angle: 0 };
      drawMap();
      return;
    }
    if (mapTool === 'ruler' && addonMaster('ruler')) {
      drag = { kind: 'ruler', x0: p.x, y0: p.y, x1: p.x, y1: p.y };
      drawMap();
      return;
    }
    if (mapTool === 'pin' && addonMaster('pins')) {
      drag = { kind: 'pin', x: p.x, y: p.y };
      return;
    }
    if (mapTool === 'draw' && addonMaster('draw')) {
      drag = { kind: 'draw', stroke: { id: 'st-' + uid(), color: drawCfg.color, width: drawCfg.width, pts: [[p.x, p.y]] } };
      drawMap();
      return;
    }
    if (mapTool === 'hazard' && addonMaster('hazards')) {
      drag = { kind: 'hazard', x: p.x, y: p.y };
      return;
    }
    if (mapTool === 'move') {
      var t = window.CSMap.tokenAt(M.tokens, p.x, p.y, M.cols, 1 / aspect(), null, minisDm(M));
      if (!t && propsMaster() && propsOf(M).length) {   // v52: no token here -> maybe a prop (tokens win when they overlap)
        var pr = window.CSMap.propAt(propsOf(M), p.x, p.y, M.cols, 1 / aspect());
        if (pr) pr = propsOf(M).filter(function (q) { return q.id === pr.id; })[0] || null;
        if (pr) {
          selectedProp = pr.id;
          drag = pr.lock ? null : { kind: 'prop', p: pr, dx: pr.x - p.x, dy: pr.y - p.y };
          drawMap(); renderPropsCard();
          return;
        }
        if (selectedProp) { selectedProp = null; renderPropsCard(); }
      }
      drag = t ? { kind: 'token', t: t, dx: minisDm(M) ? t.x - p.x : 0, dy: minisDm(M) ? t.y - p.y : 0 } : null;
      if (t && !minisDm(M)) { t.x = p.x; t.y = p.y; drawMap(); }
      selectToken(t ? t.id : null);
    } else if (mapTool === 'rect-reveal' || mapTool === 'rect-hide') {
      drag = { kind: 'rect', x0: p.x, y0: p.y, x1: p.x, y1: p.y, val: mapTool === 'rect-hide' ? 1 : 0 };
    } else {
      drag = { kind: 'brush', val: mapTool === 'hide' ? 1 : 0 };
      window.CSMap.fogBrush(M.fog, p.x, p.y, brushSize, drag.val); drawMap();
    }
  }
  function onMove(e) {
    if (zmMove(e)) return;   // v96
    if (trPress && trMove(e)) return;
    if (drag && (drag.kind === 'textnew' || drag.kind === 'textmove' || drag.kind === 'textresize')) { e.preventDefault(); tbMove(window.CSMap.pos(mapCanvas, e)); return; }   // v94
    lpMove(e);
    if (drag && drag.kind === 'ping') return;
    if (!drag || !M) return;
    e.preventDefault();
    var p = window.CSMap.pos(mapCanvas, e);
    if (drag.kind === 'token') { drag.t.x = Math.max(0, Math.min(1, p.x + (drag.dx || 0))); drag.t.y = Math.max(0, Math.min(1, p.y + (drag.dy || 0))); drawMap(); }
    else if (drag.kind === 'prop') { drag.p.x = Math.max(0, Math.min(1, p.x + (drag.dx || 0))); drag.p.y = Math.max(0, Math.min(1, p.y + (drag.dy || 0))); drawMap(); }
    else if (drag.kind === 'rect') { drag.x1 = p.x; drag.y1 = p.y; drawMap(); }
    else if (drag.kind === 'aoe') {
      if (drag.shape === 'cone' || drag.shape === 'line') {
        if (Math.hypot(p.x - drag.x, p.y - drag.y) > 0.008) drag.angle = Math.atan2((p.y - drag.y) * aspect(), p.x - drag.x);
      } else { drag.x = p.x; drag.y = p.y; }
      drawMap();
    } else if (drag.kind === 'ruler') {
      drag.x1 = p.x; drag.y1 = p.y;
      if (window.CSAddons && window.CSAddons.measureDist && mapCanvas) {
        var rm = window.CSAddons.measureDist(drag.x0, drag.y0, drag.x1, drag.y1, M.cols, mapCanvas.width, mapCanvas.height);
        lastRulerText = rm.label;
        var ro = document.getElementById('map-ruler-readout'); if (ro) ro.textContent = 'Measured: ' + rm.label;
      }
      drawMap();
    } else if (drag.kind === 'draw') {
      var pts = drag.stroke.pts, prev = pts[pts.length - 1];
      if (!prev || Math.hypot(p.x - prev[0], p.y - prev[1]) >= 0.004) pts.push([p.x, p.y]);
      drawMap();
    } else if (drag.kind === 'pin' || drag.kind === 'hazard') {
      drag.x = p.x; drag.y = p.y;
    } else { window.CSMap.fogBrush(M.fog, p.x, p.y, brushSize, drag.val); drawMap(); }
  }
  function onUp(e) {
    if (zmUp(e)) return;   // v96
    if (trPress) {
      if (trUp(e)) return;
      if (trPending) {
        var removalHit = trPending; trPending = null;
        Promise.resolve().then(function () { if (trValid(removalHit) && !trSel) trOpen(removalHit); });
      }
    }
    lpCancel();
    if (drag && (drag.kind === 'textnew' || drag.kind === 'textmove' || drag.kind === 'textresize')) { tbUp(); return; }   // v94
    if (drag && drag.kind === 'ping') {
      drag = null;
      if (e && e.type !== 'pointercancel' && M) { var p = window.CSMap.pos(mapCanvas, e); dmPing(p.x, p.y); }
      return;
    }
    if (lpFired) { lpFired = false; drag = null; drawMap(); saveMap(); broadcastMap(); renderFogInfo(); return; }
    if (!drag || !M) { drag = null; return; }
    if (drag.kind === 'rect') window.CSMap.fogRect(M.fog, drag.x0, drag.y0, drag.x1, drag.y1, drag.val);
    if (drag.kind === 'aoe') {
      aoeOf(M).push({ id: 'aoe-' + uid(), shape: drag.shape, ft: drag.ft, color: drag.color, x: drag.x, y: drag.y, angle: Math.round((drag.angle || 0) * 1000) / 1000 });
    } else if (drag.kind === 'ruler') {
      drag = null; drawMap(); return;
    } else if (drag.kind === 'pin') {
      var pLbl = (document.getElementById('pin-label') ? document.getElementById('pin-label').value : pinCfg.label) || '';
      pinsOf(M).push({ id: 'pin-' + uid(), kind: pinCfg.kind, label: pLbl.trim().slice(0, 36), x: drag.x, y: drag.y, dmOnly: !!pinCfg.dmOnly });
    } else if (drag.kind === 'draw') {
      var st = drag.stroke;
      if (st.pts.length === 1) st.pts.push([Math.min(1, st.pts[0][0] + 0.004), st.pts[0][1]]);
      strokesOf(M).push(st);
    } else if (drag.kind === 'hazard') {
      hazardsOf(M).push({ id: 'haz-' + uid(), kind: hazCfg.kind, ft: hazCfg.ft, x: drag.x, y: drag.y });
    }
    var wasProp = drag.kind === 'prop';
    var wasAddon = drag.kind === 'aoe' || drag.kind === 'pin' || drag.kind === 'draw' || drag.kind === 'hazard';
    drag = null; drawMap(); saveMap(); broadcastMap(); renderFogInfo();
    if (wasProp) renderPropsCard();
    if (wasAddon) renderAddonsToolsCard();
  }
  var selectedTok = null;
  function selectToken(id) { selectedTok = id; renderTokenList(); }

  function setFog(on) { M.fogOn = on; saveMap(); drawMap(); broadcastMap(); renderMapTools(); }
  function applyMapImage(r) {
    if (!M || !r || !r.img) return;
    M.img = r.img; M.w = r.w; M.h = r.h; M.imgId = uid();
    var rows = window.CSMap.fogRows(48, r.h / r.w * 48);
    if (rows !== M.fog.rows) M.fog = { cols: 48, rows: rows, cells: window.CSMap.newFog(48, rows, M.fogOn ? 1 : 0) };
    if (session) Object.keys(session.peers).forEach(function (pid) { session.peers[pid].mapImg = null; });
    saveMap(); renderMapTab(); broadcastMap();
  }
  function pickMap(file) {
    if (!file) return;
    var startedOn = editDisp;
    window.CSMap.compressMap(file).then(function (r) {
      withDisp(startedOn, function () { applyMapImage(r); });
    }, function () { toast('Could not read that picture.'); });
  }
  /* =====================================================================
     v57/v58: Map library. Master switch Settings > Table & DM > Map add-ons > "Map library" (off by default).
     Bundles 33 original maps (Icewind Dale region + labeled Ten-Towns map + all 10 Ten-Towns + 21 battle maps
     across Arctic, Town, Dungeons and Wilderness packs) and stores custom uploaded maps in IndexedDB ('cs-map', key 'maplib'). */
  var MAPLIB_KEY = 'maplib';
  var BATTLE_PACKS = [
    { id: 'all', label: 'All' },
    { id: 'arctic', label: 'Arctic' },
    { id: 'town', label: 'Town' },
    { id: 'dungeons', label: 'Dungeons' },
    { id: 'wilderness', label: 'Wilderness' }
  ];
  var BUNDLED_MAPS = [
    // Icewind Dale (12)
    { slug: 'icewind-dale-region', name: 'Icewind Dale (Full Region)', cat: 'icewind', tag: 'Regional', desc: 'Frozen tundra valley, Ten-Towns lakes, Kelvin’s Cairn, Spine of the World & Reghed Glacier.' },
    { slug: 'icewind-dale-labeled', name: 'Icewind Dale (Labeled)', cat: 'icewind', tag: 'Regional', desc: 'Full Icewind Dale regional map with all Ten-Towns, lakes, Kelvin’s Cairn and Spine of the World clearly labeled.' },
    { slug: 'bryn-shander', name: 'Bryn Shander', cat: 'icewind', tag: 'Town', desc: 'Walled circular hilltop trade town with radiating snowy streets and central market.' },
    { slug: 'easthaven', name: 'Easthaven', cat: 'icewind', tag: 'Town', desc: 'Lakeside frontier town with ferry docks, town hall plaza and timber palisade.' },
    { slug: 'targos', name: 'Targos', cat: 'icewind', tag: 'Town', desc: 'Fortified crescent harbor fishing town with shipyard and long fishing piers.' },
    { slug: 'bremen', name: 'Bremen', cat: 'icewind', tag: 'Town', desc: 'Quiet snowy fishing village where a frozen winding river meets the icy lake.' },
    { slug: 'termalaine', name: 'Termalaine', cat: 'icewind', tag: 'Town', desc: 'Scenic lakeside mining and fishing town backed by snow-laden pines and a hillside mine.' },
    { slug: 'lonelywood', name: 'Lonelywood', cat: 'icewind', tag: 'Town', desc: 'Snowy logging and fishing town nestled against dark pine forest on Maer Dualdon.' },
    { slug: 'caer-dineval', name: 'Caer-Dineval', cat: 'icewind', tag: 'Town', desc: 'Lakeside cliff town crowned by a weathered stone keep overlooking Lac Dinneshere and harbor.' },
    { slug: 'caer-konig', name: 'Caer-Konig', cat: 'icewind', tag: 'Town', desc: 'Rugged lakeside outpost with a ruined stone keep overlooking terraced snowy cabins.' },
    { slug: 'good-mead', name: 'Good Mead', cat: 'icewind', tag: 'Town', desc: 'Cozy woodland village with a glowing timber mead hall, apiary sheds and icy dock.' },
    { slug: 'dougans-hole', name: 'Dougan’s Hole', cat: 'icewind', tag: 'Town', desc: 'Small rugged snowy fishing settlement on Redwaters with timber huts, docks and standing stones.' },
    // Battle maps — Arctic (6)
    { slug: 'snowy-tundra-road', name: 'Snowy Tundra Road', cat: 'battle', pack: 'arctic', tag: 'Arctic', desc: 'Winding snow-packed road, frozen creek with wooden footbridge, pines and boulders.' },
    { slug: 'frozen-lake-cavern', name: 'Frozen Lake & Ice Cavern', cat: 'battle', pack: 'arctic', tag: 'Arctic', desc: 'Cracked translucent blue ice shore leading into a glowing crystalline ice cavern.' },
    { slug: 'yeti-ice-cave', name: 'Yeti & Ice Cave', cat: 'battle', pack: 'arctic', tag: 'Arctic', desc: 'Glacial cavern with jagged blue ice ledges, frozen pool, snowy entrance and scattered bones.' },
    { slug: 'frozen-river-crossing', name: 'Frozen River Crossing', cat: 'battle', pack: 'arctic', tag: 'Arctic', desc: 'Icy river gorge with cracked blue floes, weathered timber-and-stone bridge and snowbanks.' },
    { slug: 'mountain-pass-glacier', name: 'Mountain Pass & Glacier', cat: 'battle', pack: 'arctic', tag: 'Arctic', desc: 'Narrow snowy alpine cliff trail winding between towering blue glacial walls and ice bridge.' },
    { slug: 'snowy-outpost-mine', name: 'Snowy Outpost & Mine', cat: 'battle', pack: 'arctic', tag: 'Arctic', desc: 'Timber palisade frontier fort in deep snow beside a dark mine tunnel entrance and ore carts.' },
    // Battle maps — Town & Interiors (5)
    { slug: 'cozy-tavern', name: 'Cozy Tavern', cat: 'battle', pack: 'town', tag: 'Town', desc: 'Warm medieval tavern interior with plank floors, bar, hearth, tables, kitchen and booths.' },
    { slug: 'town-square-market', name: 'Town Square & Market', cat: 'battle', pack: 'town', tag: 'Town', desc: 'Cobblestone town plaza with central stone fountain, colorful market stalls and alleyways.' },
    { slug: 'harbor-docks', name: 'Harbor Docks', cat: 'battle', pack: 'town', tag: 'Town', desc: 'Busy wooden piers, moored sailing ships, stacked cargo crates, stone quay and warehouses.' },
    { slug: 'castle-keep-hall', name: 'Castle Keep & Great Hall', cat: 'battle', pack: 'town', tag: 'Town', desc: 'Stone great hall interior with banquet tables, raised throne dais, pillars and staircases.' },
    { slug: 'underground-sewers', name: 'Underground Sewers', cat: 'battle', pack: 'town', tag: 'Town', desc: 'Subterranean brick sewer junction with murky green channels, walkways, grates and alcoves.' },
    // Battle maps — Dungeons & Boss Arenas (5)
    { slug: 'stone-dungeon-crypt', name: 'Stone Dungeon Crypt', cat: 'battle', pack: 'dungeons', tag: 'Dungeon', desc: 'Weathered flagstone corridors, central pillared chamber, sarcophagi alcoves and braziers.' },
    { slug: 'ruined-temple', name: 'Ruined Temple', cat: 'battle', pack: 'dungeons', tag: 'Dungeon', desc: 'Crumbling ancient marble temple interior with broken columns, stepped altar dais and vines.' },
    { slug: 'dragon-boss-lair', name: 'Dragon’s Lair', cat: 'battle', pack: 'dungeons', tag: 'Dungeon', desc: 'Volcanic cavern boss arena with glowing lava fissures, rocky bridge and gleaming treasure hoard.' },
    { slug: 'underdark-cavern-chasm', name: 'Underdark Cavern Chasm', cat: 'battle', pack: 'dungeons', tag: 'Dungeon', desc: 'Subterranean abyss crossed by narrow stone bridges lit by glowing bioluminescent mushrooms.' },
    { slug: 'cultist-ritual-chamber', name: 'Ritual Chamber', cat: 'battle', pack: 'dungeons', tag: 'Dungeon', desc: 'Circular subterranean sanctum with glowing arcane runes, central dais, pillars and braziers.' },
    // Battle maps — Wilderness & Travel (5)
    { slug: 'forest-clearing-camp', name: 'Forest Clearing & Camp', cat: 'battle', pack: 'wilderness', tag: 'Wilderness', desc: 'Woodland clearing with curving dirt trail, campfire, bedrolls and stepping-stone stream.' },
    { slug: 'crossroads-ambush', name: 'Crossroads Ambush', cat: 'battle', pack: 'wilderness', tag: 'Wilderness', desc: 'Dirt road crossroads with wooden signpost surrounded by boulders, tall trees and brush cover.' },
    { slug: 'river-bridge-waterfall', name: 'River Bridge & Waterfall', cat: 'battle', pack: 'wilderness', tag: 'Wilderness', desc: 'Rushing forest river with mossy arched stone bridge, cascading waterfall and rocky plunge pool.' },
    { slug: 'misty-swamp', name: 'Misty Swamp', cat: 'battle', pack: 'wilderness', tag: 'Wilderness', desc: 'Murky green bog with gnarled cypress trees, winding wooden boardwalks and mossy islets.' },
    { slug: 'sailing-ship-deck', name: 'Sailing Ship Deck', cat: 'battle', pack: 'wilderness', tag: 'Wilderness', desc: 'Three-masted wooden sailing galleon deck on open ocean water with helm, cannons and cargo hatch.' },
    { slug: 'ship-lower-deck', name: 'Ship Lower Deck', cat: 'battle', pack: 'wilderness', tag: 'Wilderness', desc: 'Inside lower gun deck of a wooden sailing ship hull with cannons, hammocks, galley stove, mess table, grated hatch and captain’s cabin.' },
    { slug: 'ship-cargo-hold', name: 'Ship Cargo Hold', cat: 'battle', pack: 'wilderness', tag: 'Wilderness', desc: 'Deep lower hull cargo hold of a wooden sailing ship with stacked crates, supply barrels, folded sails, coiled ropes, ladder and iron-barred ship brig.' }
  ];
  var mapLibTab = 'icewind';
  var mapLibPack = 'all';
  var customMapsCache = null;
  function maplibMaster() { return settings().maplib === true; }
  function cleanCustomMaps(raw) {
    if (!Array.isArray(raw)) return [];
    return raw.filter(function (x) { return x && typeof x.id === 'string' && typeof x.img === 'string' && x.img.indexOf('data:image/') === 0; }).map(function (x) {
      return { id: x.id, name: String(x.name || 'Saved map').slice(0, 60), img: x.img, w: Number(x.w) || 1200, h: Number(x.h) || 900, added: Number(x.added) || 0 };
    });
  }
  function loadCustomMaps() {
    if (customMapsCache) return Promise.resolve(customMapsCache);
    if (!window.CSMap || !window.CSMap.load) return Promise.resolve([]);
    return window.CSMap.load(MAPLIB_KEY).then(function (raw) {
      customMapsCache = cleanCustomMaps(raw);
      return customMapsCache;
    }, function () { customMapsCache = []; return customMapsCache; });
  }
  function saveCustomMaps(list) {
    customMapsCache = cleanCustomMaps(list);
    if (!window.CSMap || !window.CSMap.save) return Promise.resolve();
    return window.CSMap.save(MAPLIB_KEY, customMapsCache);
  }
  function useBundledMap(item, btn) {
    if (btn) { btn.disabled = true; btn.textContent = 'Loading…'; }
    var startedOn = editDisp;
    return fetch('maps/' + item.slug + '.webp')
      .then(function (res) { if (!res.ok) throw new Error('fetch'); return res.blob(); })
      .then(function (blob) { return window.CSMap.compressMap(blob, true); })
      .then(function (r) {
        withDisp(startedOn, function () {
          applyMapImage(r);
          if (M) { M.mapSlug = item.slug; M.mapName = item.name; M.name = item.name.slice(0, 24); saveMap(); }
        });
        closeDmDlg('map-lib-modal');
        toast('Loaded ' + item.name);
      })
      .catch(function () {
        if (btn) { btn.disabled = false; btn.textContent = 'Use map'; }
        toast('Could not load ' + item.name + '.');
      });
  }
  function openMapLibrary() {
    closeDmDlg('map-lib-modal');
    var activeTab = mapLibTab || 'icewind';
    var pendingFile = null;
    var renamingId = null;

    var iceCount = BUNDLED_MAPS.filter(function (m) { return m.cat === 'icewind'; }).length;
    var batCount = BUNDLED_MAPS.filter(function (m) { return m.cat === 'battle'; }).length;
    var tabIce = el('button', { type: 'button', class: 'segb', id: 'map-lib-tab-icewind', role: 'tab', text: 'Icewind Dale (' + iceCount + ')' });
    var tabBat = el('button', { type: 'button', class: 'segb', id: 'map-lib-tab-battle', role: 'tab', text: 'Battle maps (' + batCount + ')' });
    var tabCus = el('button', { type: 'button', class: 'segb', id: 'map-lib-tab-custom', role: 'tab', text: 'My maps (0)' });
    var body = el('div', { class: 'maplibbody', id: 'map-lib-body' });

    function close() { closeDmDlg('map-lib-modal'); document.removeEventListener('keydown', onKey); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);

    function setActiveTab(t) {
      activeTab = mapLibTab = t;
      [[tabIce, 'icewind'], [tabBat, 'battle'], [tabCus, 'custom']].forEach(function (pair) {
        var on = pair[1] === activeTab;
        pair[0].classList.toggle('on', on);
        pair[0].setAttribute('aria-selected', String(on));
      });
      renderBody();
    }
    tabIce.addEventListener('click', function () { setActiveTab('icewind'); });
    tabBat.addEventListener('click', function () { setActiveTab('battle'); });
    tabCus.addEventListener('click', function () { setActiveTab('custom'); });

    function updateCustomCount(list) {
      tabCus.textContent = 'My maps (' + list.length + ')';
    }

    function bundledCard(item) {
      var useBtn = el('button', { type: 'button', class: 'btn small maplib-use', 'data-use-bundled': item.slug, text: 'Use map' });
      useBtn.addEventListener('click', function () { useBundledMap(item, useBtn); });
      return el('div', { class: 'maplibcard', 'data-map-slug': item.slug }, [
        el('div', { class: 'maplibthumb' }, [
          el('img', { src: 'maps/' + item.slug + '.webp', alt: item.name, decoding: 'async' }),
          el('span', { class: 'maplibtag', text: item.tag })
        ]),
        el('div', { class: 'maplibmeta' }, [
          el('div', { class: 'maplibtitle', text: item.name }),
          el('p', { class: 'maplibdesc', text: item.desc }),
          el('div', { class: 'maplibacts' }, [useBtn])
        ])
      ]);
    }

    function renderCustomTab(list) {
      updateCustomCount(list);
      var nameInp = el('input', { type: 'text', id: 'map-lib-name', class: 'maplibinp', placeholder: 'Map name (optional)', maxlength: '60', 'aria-label': 'Map name' });
      var pickedLbl = el('span', { id: 'map-lib-picked', class: 'phint maplibpicked', text: pendingFile ? pendingFile.name : 'No file chosen yet.' });
      var saveBtn = el('button', { type: 'button', class: 'btn small', id: 'map-lib-save', text: 'Save to My maps' });
      var fileInp = el('input', { type: 'file', id: 'map-lib-file', accept: 'image/*', hidden: true });
      fileInp.addEventListener('change', function () {
        pendingFile = (fileInp.files && fileInp.files[0]) || null;
        pickedLbl.textContent = pendingFile ? pendingFile.name : 'No file chosen yet.';
        if (pendingFile && !nameInp.value.trim()) {
          nameInp.value = pendingFile.name.replace(/.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 60);
        }
      });
      var chooseBtn = el('button', { type: 'button', class: 'btn alt small', id: 'map-lib-choose', text: 'Choose image…', onclick: function () { fileInp.click(); } });
      saveBtn.addEventListener('click', function () {
        var f = pendingFile || (fileInp.files && fileInp.files[0]);
        if (!f) { toast('Choose an image first.'); return; }
        saveBtn.disabled = true; saveBtn.textContent = 'Saving…';
        window.CSMap.compressMap(f).then(function (r) {
          var nm = nameInp.value.trim() || f.name.replace(/.[^.]+$/, '').replace(/[_-]+/g, ' ') || 'Saved map';
          var entry = { id: 'cmap-' + uid(), name: nm.slice(0, 60), img: r.img, w: r.w, h: r.h, added: Date.now() };
          var next = [entry].concat(list);
          pendingFile = null;
          return saveCustomMaps(next).then(function () {
            toast('Saved "' + entry.name + '" to My maps');
            renderBody();
          });
        }, function () {
          saveBtn.disabled = false; saveBtn.textContent = 'Save to My maps';
          toast('Could not read that picture.');
        });
      });

      var saveCurBtn = M && M.img ? el('button', { type: 'button', class: 'btn alt small', id: 'map-lib-save-cur', text: 'Save current table map', onclick: function () {
        var nm = nameInp.value.trim() || (tableName(TBL.sel) + ' map');
        var entry = { id: 'cmap-' + uid(), name: nm.slice(0, 60), img: M.img, w: M.w, h: M.h, added: Date.now() };
        saveCustomMaps([entry].concat(list)).then(function () {
          toast('Saved "' + entry.name + '" to My maps');
          renderBody();
        });
      } }) : null;

      var upBox = el('div', { class: 'maplibup', id: 'map-lib-upload' }, [
        el('div', { class: 'maplibuphd', text: 'Upload & save your own map' }),
        el('div', { class: 'maprow' }, [chooseBtn, fileInp, nameInp, saveBtn]),
        el('div', { class: 'maprow maplibupfoot' }, [pickedLbl, saveCurBtn])
      ]);

      var cards = list.map(function (item) {
        var metaKids = [];
        if (renamingId === item.id) {
          var rin = el('input', { type: 'text', class: 'maplibinp maplibreninp', value: item.name, maxlength: '60', 'aria-label': 'New map name' });
          var rsave = el('button', { type: 'button', class: 'btn small maplib-ren-save', text: 'Save', onclick: function () {
            var nv = rin.value.trim(); if (!nv) { toast('Enter a name.'); return; }
            var next = list.map(function (x) { return x.id === item.id ? Object.assign({}, x, { name: nv.slice(0, 60) }) : x; });
            renamingId = null;
            saveCustomMaps(next).then(function () { toast('Renamed map'); renderBody(); });
          } });
          var rcan = el('button', { type: 'button', class: 'btn alt small maplib-ren-cancel', text: 'Cancel', onclick: function () { renamingId = null; renderBody(); } });
          metaKids.push(el('div', { class: 'maplibren' }, [rin, rsave, rcan]));
        } else {
          metaKids.push(el('div', { class: 'maplibtitle', text: item.name }));
        }
        var useBtn = el('button', { type: 'button', class: 'btn small maplib-use', text: 'Use map', onclick: function () {
          applyMapImage({ img: item.img, w: item.w, h: item.h });
          close();
          toast('Loaded ' + item.name);
        } });
        var renBtn = el('button', { type: 'button', class: 'btn alt small maplib-ren', text: 'Rename', onclick: function () {
          renamingId = item.id; renderBody();
          var boxEl = document.querySelector('[data-custom-id="' + item.id + '"] .maplibreninp');
          if (boxEl) { boxEl.focus(); boxEl.select(); }
        } });
        var delBtn = el('button', { type: 'button', class: 'btn alt small danger maplib-del', text: 'Delete', onclick: function () {
          var next = list.filter(function (x) { return x.id !== item.id; });
          if (renamingId === item.id) renamingId = null;
          saveCustomMaps(next).then(function () { toast('Deleted "' + item.name + '"'); renderBody(); });
        } });
        metaKids.push(el('div', { class: 'maplibacts' }, [useBtn, renBtn, delBtn]));
        return el('div', { class: 'maplibcard', 'data-custom-id': item.id }, [
          el('div', { class: 'maplibthumb' }, [
            el('img', { src: item.img, alt: item.name, decoding: 'async' }),
            el('span', { class: 'maplibtag', text: 'Custom' })
          ]),
          el('div', { class: 'maplibmeta' }, metaKids)
        ]);
      });

      var listEl = cards.length
        ? el('div', { class: 'maplibgrid', id: 'map-lib-custom-grid' }, cards)
        : el('p', { class: 'phint', id: 'map-lib-empty', text: 'No saved maps yet. Upload an image above (or save the map currently on this table) to reuse it anytime.' });
      body.replaceChildren(upBox, listEl);
    }

    function renderBody() {
      if (activeTab === 'icewind') {
        var iceItems = BUNDLED_MAPS.filter(function (m) { return m.cat === 'icewind'; });
        body.replaceChildren(el('div', { class: 'maplibgrid', id: 'map-lib-grid-icewind' }, iceItems.map(bundledCard)));
      } else if (activeTab === 'battle') {
        var allBattle = BUNDLED_MAPS.filter(function (m) { return m.cat === 'battle'; });
        var pills = el('div', { class: 'maplibpills', id: 'map-lib-battle-filters', role: 'group', 'aria-label': 'Battle map packs' }, BATTLE_PACKS.map(function (pk) {
          var cnt = pk.id === 'all' ? allBattle.length : allBattle.filter(function (m) { return m.pack === pk.id; }).length;
          var on = mapLibPack === pk.id;
          return el('button', {
            type: 'button',
            class: 'maplibpill' + (on ? ' on' : ''),
            id: 'map-lib-pack-' + pk.id,
            'data-pack': pk.id,
            'aria-pressed': String(on),
            text: pk.label + ' (' + cnt + ')',
            onclick: function () { mapLibPack = pk.id; renderBody(); }
          });
        }));
        var filtered = mapLibPack === 'all' ? allBattle : allBattle.filter(function (m) { return m.pack === mapLibPack; });
        body.replaceChildren(pills, el('div', { class: 'maplibgrid', id: 'map-lib-grid-battle' }, filtered.map(bundledCard)));
      } else {
        loadCustomMaps().then(renderCustomTab);
      }
    }

    var dlg = el('div', { class: 'dmoverlay', id: 'map-lib-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Map library' }, [
      el('div', { class: 'dmoverlaybox pcard maplibbox' }, [
        el('div', { class: 'maplibhd' }, [
          el('h2', { text: 'Map library' }),
          el('button', { type: 'button', class: 'btn alt small', id: 'map-lib-close', text: 'Close', onclick: close })
        ]),
        el('div', { class: 'seg maplibtabs', role: 'tablist', 'aria-label': 'Map library categories' }, [tabIce, tabBat, tabCus]),
        body
      ])
    ]);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
    document.body.append(dlg);
    loadCustomMaps().then(updateCustomCount);
    setActiveTab(activeTab);
  }
  /* =====================================================================
     v44: mini-style tokens. Master switch Settings > Table & DM > Map add-ons > "Mini-style tokens" (off by default).
     Each table has its own "Mini-style tokens on this table" and "Show on" (table display only / players' maps too). */
  var MONSTERS_2014 = [['Goblin', 'Small'], ['Kobold', 'Small'], ['Giant Rat', 'Small'], ['Sprite', 'Tiny'], ['Wolf', 'Medium'], ['Skeleton', 'Medium'],
    ['Zombie', 'Medium'], ['Orc', 'Medium'], ['Bandit', 'Medium'], ['Cultist', 'Medium'], ['Guard', 'Medium'], ['Hobgoblin', 'Medium'], ['Gnoll', 'Medium'],
    ['Lizardfolk', 'Medium'], ['Ghoul', 'Medium'], ['Bugbear', 'Medium'], ['Worg', 'Large'], ['Dire Wolf', 'Large'], ['Brown Bear', 'Large'], ['Polar Bear', 'Large'],
    ['Ogre', 'Large'], ['Owlbear', 'Large'], ['Troll', 'Large'], ['Yeti', 'Large'], ['Griffon', 'Large'], ['Minotaur', 'Large'], ['Wyvern', 'Large'],
    ['Frost Giant', 'Huge'], ['Fire Giant', 'Huge'], ['Hill Giant', 'Huge'], ['Mammoth', 'Huge'], ['Remorhaz', 'Huge'], ['Young White Dragon', 'Large'],
    ['Adult White Dragon', 'Huge'], ['Ancient White Dragon', 'Gargantuan'], ['Adult Red Dragon', 'Huge'], ['Ancient Red Dragon', 'Gargantuan'], ['Kraken', 'Gargantuan'],
    // v49: Arctic / Icewind Dale pack (2014 Monster Manual sizes)
    ['Winter Wolf', 'Large'], ['Ice Mephit', 'Small'], ['Saber-Toothed Tiger', 'Large'], ['Giant Elk', 'Huge'],
    ['Giant Owl', 'Large'], ['Duergar', 'Medium'], ['Ghost', 'Medium'], ['Wraith', 'Medium'],
    ['Animated Armor', 'Medium'], ['Rug of Smothering', 'Large'], ['Gargoyle', 'Medium'], ['Awakened Tree', 'Huge'],
    ['Invisible Stalker', 'Medium'], ['Water Elemental', 'Large'], ['Young Remorhaz', 'Large'], ['Abominable Yeti', 'Huge'],
    // v50: Classic Dungeon pack (2014 Monster Manual sizes; Kobold was already bundled)
    ['Mimic', 'Medium'], ['Gelatinous Cube', 'Large'], ['Giant Spider', 'Large'], ['Drow', 'Medium'],
    ['Rust Monster', 'Medium'], ['Stirge', 'Tiny'], ['Basilisk', 'Medium'], ['Manticore', 'Large'],
    ['Chimera', 'Large'], ['Wight', 'Medium'], ['Banshee', 'Medium'], ['Vampire', 'Medium'],
    ['Lich', 'Medium'], ['Stone Golem', 'Large'], ['Iron Golem', 'Large'], ['Flesh Golem', 'Medium'],
    ['Air Elemental', 'Large'], ['Earth Elemental', 'Large'], ['Fire Elemental', 'Large'],
    // v50: Big Bosses & Fiends pack (2014 Monster Manual sizes)
    ['Adult Black Dragon', 'Huge'], ['Adult Blue Dragon', 'Huge'], ['Adult Green Dragon', 'Huge'], ['Adult Gold Dragon', 'Huge'],
    ['Adult Silver Dragon', 'Huge'], ['Imp', 'Tiny'], ['Quasit', 'Tiny'], ['Hell Hound', 'Medium'],
    ['Succubus', 'Medium'], ['Pit Fiend', 'Large'], ['Balor', 'Huge'], ['Hydra', 'Huge'],
    ['Purple Worm', 'Gargantuan'], ['Treant', 'Huge'], ['Beholder', 'Large'], ['Mind Flayer', 'Medium'], ['Tarrasque', 'Gargantuan'],
    // v68: Monster Batch 1 - Dungeon Crawlers & Oozes (2014 Monster Manual sizes)
    ['Displacer Beast', 'Large'], ['Carrion Crawler', 'Large'], ['Cloaker', 'Large'], ['Roper', 'Large'], ['Darkmantle', 'Small'], ['Piercer', 'Medium'],
    ['Umber Hulk', 'Large'], ['Hook Horror', 'Large'], ['Gibbering Mouther', 'Medium'], ['Intellect Devourer', 'Tiny'], ['Grick', 'Medium'], ['Grell', 'Medium'],
    ['Chuul', 'Large'], ['Nothic', 'Medium'], ['Spectator', 'Medium'], ['Otyugh', 'Large'], ['Black Pudding', 'Large'], ['Ochre Jelly', 'Large'],
    ['Gray Ooze', 'Medium'], ['Flying Sword', 'Small'], ['Helmed Horror', 'Medium'], ['Shield Guardian', 'Large'], ['Clay Golem', 'Large'], ['Bulette', 'Large']];
  /* v52: map props. Master switch Settings > Table & DM > Map add-ons > "Map props" (off by default). */
  var selectedProp = null;
  var propAddKey = 'prop-campfire', propAddN = 0;
  function propsMaster() { return settings().props === true; }
  function propsOf(TB) { if (!TB) return []; if (!Array.isArray(TB.props)) TB.props = []; return TB.props; }
  function propsDm(TB) { return propsMaster() && TB ? propsOf(TB) : null; }
  function propsFor(TB, isDisplay) {
    if (!propsMaster() || !TB) return null;
    return propsOf(TB).filter(function (p) { return isDisplay || !p.hidden; }).map(function (p) { var o = { id: p.id, key: p.key, x: p.x, y: p.y, n: p.n }; if (p.hidden) o.hidden = true; return o; });
  }
  function coverFor(TB, isDisplay) {
    if (!propsMaster() || !TB) return [];
    return propsOf(TB).filter(function (p) { return window.CSMap.PROP_COVER[p.key] && (isDisplay || !p.hidden); })
      .map(function (p) { return { key: p.key, x: p.x, y: p.y, n: window.CSMap.propN(p.n), cols: TB.cols || 20 }; });
  }
  function propChanged() { saveMap(); drawMap(); broadcastMap(); renderPropsCard(); }
  function minisMaster() { return settings().minis === true; }
  function minisOf(TB) {
    var m = TB && TB.minis && typeof TB.minis === 'object' ? TB.minis : {};
    return { on: m.on === true, where: m.where === 'players' ? 'players' : 'display' };
  }
  function minisDm(TB) { return !!(minisMaster() && TB && minisOf(TB).on); }
  function minisFor(TB, isDisplay) {
    if (!minisDm(TB)) return false;
    return isDisplay ? true : minisOf(TB).where === 'players';
  }
  function cleanMinis(m) { m = m && typeof m === 'object' ? m : {}; return { on: m.on === true, where: m.where === 'players' ? 'players' : 'display' }; }
  function monsterSize(name) {
    var n = String(name || '').trim().toLowerCase().replace(/\s+\d+$/, '');
    for (var i = 0; i < MONSTERS_2014.length; i++) if (MONSTERS_2014[i][0].toLowerCase() === n) return MONSTERS_2014[i][1];
    return '';
  }
  var monRuleset = '2014';
  function monsterStat(name, ruleset) {
    return window.MONSTERS_2024 ? window.MONSTERS_2024.get(name, ruleset || '2014') : null;
  }
  /* v97: shared centered modal for DM monster/NPC Stats and Statuses. */
  function dmTokenModal(o) {
    var previous = o.returnFocus || document.activeElement;
    var returnSelector = o.selector || '';
    var downTarget = null;
    var dlg;
    function close() {
      if (!dlg || !dlg.isConnected) return;
      dlg.remove();
      var target = previous && previous.isConnected ? previous : null;
      if (!target && returnSelector) target = document.querySelector(returnSelector);
      if (target && target.focus) { try { target.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
    }
    var x = el('button', { type: 'button', class: 'dm-token-modal-x' + (o.status ? ' tokpopx' : ''), 'aria-label': o.closeLabel || 'Close', title: 'Close', text: '\u00d7', onclick: close });
    var head = el('div', { class: 'dm-token-modal-hd' + (o.status ? ' tokpophd' : '') }, [el('h2', { text: o.title }), x]);
    var boxProps = { class: 'mbox dm-token-modal-box' + (o.status ? ' tokstatuspop tokstatuscentered' : '') };
    if (o.status) { boxProps.id = 'tok-status-pop'; boxProps['data-token'] = o.token; }
    var box = el('div', boxProps, [head].concat(o.body));
    dlg = el('div', { class: 'modal dm-token-modal', id: o.id, role: 'dialog', 'aria-modal': 'true', 'aria-label': o.label }, [box]);
    dlg._dmClose = close;
    dlg.addEventListener('pointerdown', function (e) { downTarget = e.target; });
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg && (!downTarget || downTarget === dlg)) close();
      downTarget = null;
    });
    document.body.append(dlg);
    x.focus({ preventScroll: true });
    return dlg;
  }
  function cssTokenId(id) { return window.CSS && CSS.escape ? CSS.escape(String(id)) : String(id); }
  document.addEventListener('keydown', function (e) {
    var open = document.querySelectorAll('.dm-token-modal');
    if (!open.length) return;
    var dlg = open[open.length - 1];
    if (e.key === 'Escape') {
      e.preventDefault(); e.stopImmediatePropagation();
      dlg._dmClose();
    } else if (e.key === 'Tab') {
      var items = Array.prototype.filter.call(dlg.querySelectorAll('button:not([disabled]), select:not([disabled]), input:not([disabled]), a[href], [tabindex="0"]'), function (n) { return n.offsetParent !== null; });
      if (!items.length) return;
      var first = items[0], last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || !dlg.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || !dlg.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
    }
  }, true);

  function openMonsterStats(t) {
    closeDmDlg('dm-monster-stats');
    var origin = document.activeElement, focusedSwap = false;
    var rs = t.ruleset === '2024' ? '2024' : '2014';
    function draw(curRs) {
      closeDmDlg('dm-monster-stats');
      var st = monsterStat(t.name, curRs);
      var body = [];
      if (st) {
        body.push(
          el('div', { class: 'dmmonmeta' }, [
            el('span', { class: 'badge' + (curRs === '2024' ? ' ruleset2024' : ''), id: 'dm-mon-rs-badge', text: curRs + ' Rules' }),
            el('span', { text: st.size + ' ' + st.type + ' \u00B7 CR ' + st.cr })
          ]),
          el('div', { class: 'dmmonstats', id: 'dm-mon-stat-grid' }, [
            stat('AC', String(st.ac)),
            stat('HP', String(st.hp), 'hp'),
            stat('Init', String(st.init)),
            stat('Speed', st.speed)
          ]),
          el('p', { class: 'dmmontraits', id: 'dm-mon-traits', text: st.traits })
        );
      } else {
        body.push(el('p', { class: 'phint', text: 'Custom monster (' + (t.size || 'Medium') + ', ' + curRs + ' rules). No bundled stat block.' }));
      }
      var altRs = curRs === '2024' ? '2014' : '2024';
      var swapping = focusedSwap;
      var dlg = dmTokenModal({
        id: 'dm-monster-stats', title: t.name, label: t.name + ' stats', closeLabel: 'Close stats',
        returnFocus: origin, selector: '[data-monster-stats="' + cssTokenId(t.id) + '"]',
        body: body.concat([
          el('div', { class: 'dmmonfoot' }, [
            el('button', { type: 'button', class: 'btn alt small', id: 'dm-mon-swap-rs', text: 'Use ' + altRs + ' stats', onclick: function () {
              t.ruleset = altRs;
              focusedSwap = true;
              saveMap(); renderTokenList(); draw(altRs);
            } })
          ])
        ])
      });
      if (swapping) { var sw = dlg.querySelector('#dm-mon-swap-rs'); if (sw) sw.focus({ preventScroll: true }); }
    }
    draw(rs);
  }
  function addNamedMonster() {
    var inp = document.getElementById('map-monster-pick'), sz = document.getElementById('map-monster-size');
    var name = (inp && inp.value.trim()) || '';
    var pick = minisMaster() ? monAddMini : '';
    if (!name && pick) name = anyMiniName(pick, 'm').slice(0, 20);   // v55: blank name -> name from the chosen mini
    if (!name) { toast('Type or pick a monster name.'); return; }
    var size = sz && sz.value && sz.value !== 'auto' ? sz.value : (monsterSize(name) || 'Medium');
    var n = M.tokens.filter(function (x) { return x.kind === 'monster'; }).length;
    var same = M.tokens.filter(function (x) { return x.kind === 'monster' && String(x.name).replace(/\s+\d+$/, '') === name.slice(0, 20); }).length;
    var label = (same ? name + ' ' + (same + 1) : name).slice(0, 20);
    var tok = { id: 'm-' + uid(), kind: 'monster', name: label, color: window.CSMap.COLORS[n % window.CSMap.COLORS.length], x: 0.12 + (n % 4) * 0.25, y: 0.2 + (Math.floor(n / 4) % 3) * 0.27, hidden: false, size: window.CSMap.normSize(size), monster: true };
    if (monRuleset === '2024') tok.ruleset = '2024';
    M.tokens.push(tok);
    if (pick) {
      tok.mini = pick;
      if (/-(m|f)$/.test(pick) && !/^fam-/.test(pick)) tok.sex = /-f$/.test(pick) ? 'f' : 'm';
    }
    if (inp) inp.value = '';
    if (sz) sz.value = 'auto';
    var pv = document.getElementById('map-monster-preview'); if (pv) { pv.hidden = true; pv.textContent = ''; }
    saveMap(); drawMap(); broadcastMap(); renderTokenList();
  }
  function monsterAddRow() {
    var dl = el('datalist', { id: 'map-monster-list' }, MONSTERS_2014.map(function (m) { return el('option', { value: m[0], label: m[0] + ' (' + m[1] + ')' }); }));
    var inp = el('input', { type: 'text', id: 'map-monster-pick', list: 'map-monster-list', placeholder: 'Monster name (e.g. Owlbear)', maxlength: '20', 'aria-label': 'Monster name', class: 'mapmonster', autocomplete: 'off' });
    var sz = el('select', { id: 'map-monster-size', class: 'mapsizesel', 'aria-label': 'Monster size' }, [el('option', { value: 'auto', text: 'Size: by name' })].concat(
      window.CSMap.SIZES.map(function (z) { return el('option', { value: z, text: z }); })));
    var pv = el('div', { class: 'mapmonpv', id: 'map-monster-preview', hidden: true });
    function updatePreview() {
      var z = monsterSize(inp.value);
      sz.options[0].textContent = z ? 'Size: ' + z : 'Size: by name';
      var st = monsterStat(inp.value, monRuleset);
      if (st) {
        pv.hidden = false;
        pv.textContent = monRuleset + ' \u00B7 AC ' + st.ac + ' \u00B7 HP ' + st.hp + ' \u00B7 Init ' + st.init + ' \u00B7 CR ' + st.cr + ' (' + st.type + ')';
      } else {
        pv.hidden = true;
        pv.textContent = '';
      }
    }
    var b14 = el('button', { type: 'button', class: 'ruleset-btn' + (monRuleset === '2014' ? ' on' : ''), id: 'map-monster-ruleset-2014', 'aria-pressed': String(monRuleset === '2014'), text: '2014' });
    var b24 = el('button', { type: 'button', class: 'ruleset-btn' + (monRuleset === '2024' ? ' on' : ''), id: 'map-monster-ruleset-2024', 'aria-pressed': String(monRuleset === '2024'), text: '2024' });
    function setRs(rs) {
      monRuleset = rs;
      b14.classList.toggle('on', rs === '2014'); b14.setAttribute('aria-pressed', String(rs === '2014'));
      b24.classList.toggle('on', rs === '2024'); b24.setAttribute('aria-pressed', String(rs === '2024'));
      updatePreview();
    }
    b14.onclick = function () { setRs('2014'); };
    b24.onclick = function () { setRs('2024'); };
    var rsSeg = el('div', { class: 'ruleset-seg dm-mon-rs', id: 'map-monster-ruleset', role: 'group', 'aria-label': 'Monster ruleset' }, [b14, b24]);
    inp.addEventListener('input', updatePreview);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); addNamedMonster(); } });
    return el('div', { class: 'maprow mapmonsterrow', id: 'map-monster-add' }, [inp, dl, sz, rsSeg,
      el('button', { type: 'button', class: 'btn small', id: 'map-add-named-monster', text: 'Add monster', onclick: addNamedMonster })].concat(
      minisMaster() ? [anyPickBtn('monster'), anyChip('monster')] : [], [pv]));
  }
  /* =====================================================================
     v46: bundled sculpted 3D minis (minis/*.webp) replace v44's painted standee art.
     Characters show their 2014 class mini (Male / Female); monsters their 2014 Monster Manual mini;
     familiars their Find Familiar form. The DM can override per token; players choose on their sheet. */
  function miniFields(t, o) {
    if (typeof t.cls === 'string' && window.CSMap.MINI_CLASSES.indexOf(t.cls) >= 0) o.cls = t.cls;
    if (t.sex === 'm' || t.sex === 'f') o.sex = t.sex;
    if (typeof t.race === 'string' && window.CSMap.MINI_RACE_KEYS.indexOf(t.race) >= 0) o.race = t.race;
    if (typeof t.miniRace === 'string' && window.CSMap.MINI_RACE_KEYS.indexOf(t.miniRace) >= 0) o.miniRace = t.miniRace;
    if (typeof t.mini === 'string' && (window.CSMap.MINI_META[t.mini] || window.CSMap.MINI_META[t.mini + '-m'])) o.mini = t.mini;
    if (t.npc === true) o.npc = true;
    if (t.anyMini === true) o.anyMini = true;   // v55
    if (typeof t.ftype === 'string' && t.ftype) o.ftype = t.ftype.slice(0, 40);
    if (t.kind === 'pc' && typeof t.mmini === 'string' && window.CSMap.MINI_META[t.mmini]) o.mmini = t.mmini;   // v86: monster mini from the sheet
    if (t.kind === 'pc' && typeof t.msize === 'string' && t.msize) o.msize = window.CSMap.normSize(t.msize);   // v86
    return o;
  }
  function syncMiniFromSummary(t, s, fam) {
    var changed = false;
    if (fam) {
      var ft = typeof s.ftype === 'string' ? s.ftype.slice(0, 40) : '';
      if ((t.ftype || '') !== ft) { if (ft) t.ftype = ft; else delete t.ftype; changed = true; }
    } else {
      var ck = window.CSMap.classKey(s.cls);
      if ((t.cls || '') !== ck) { if (ck) t.cls = ck; else delete t.cls; changed = true; }
      var rk = window.CSMap.raceKey(s.race);
      if ((t.race || '') !== rk) { if (rk) t.race = rk; else delete t.race; changed = true; }
      var mr = typeof s.miniRace === 'string' && window.CSMap.MINI_RACE_KEYS.indexOf(s.miniRace) >= 0 ? s.miniRace : '';
      if ((t.miniRaceSeen || '') !== mr) { t.miniRaceSeen = mr; if (mr) t.miniRace = mr; else delete t.miniRace; changed = true; }
      var sx = s.sex === 'f' ? 'f' : 'm';
      if (t.sexSeen !== sx) { t.sexSeen = sx; t.sex = sx; changed = true; }   // the latest change wins (sheet or DM)
    }
    if (!fam) {   // v86: monster mini and creature size chosen on the sheet (Play as a monster)
      var mmn = typeof s.mmini === 'string' && window.CSMap.MINI_META[s.mmini] ? s.mmini : '';
      if ((t.mmini || '') !== mmn) { if (mmn) t.mmini = mmn; else delete t.mmini; changed = true; }
      var msz = typeof s.msize === 'string' && s.msize ? window.CSMap.normSize(s.msize) : '';
      if ((t.msizeSeen || '') !== msz) {   // the sheet's monster changed: follow its size (the DM can still change Size afterwards)
        t.msizeSeen = msz;
        if (msz) { t.msize = msz; t.size = msz; } else { delete t.msize; }
        changed = true;
      }
    }
    var mn = typeof s.mini === 'string' ? s.mini : '';
    if (mn && !(fam ? window.CSMap.MINI_META[mn] : window.CSMap.MINI_META[mn + '-m'])) mn = '';
    if ((t.miniSeen || '') !== mn) { t.miniSeen = mn; if (mn) t.mini = mn; else delete t.mini; changed = true; }
    return changed;
  }
  function miniChanged() { saveMap(); drawMap(); broadcastMap(); renderTokenList(); }
  function isNpcToken(t) {
    if (!t || t.kind !== 'monster') return false;
    if (typeof t.mini === 'string' && /^npc-/.test(t.mini)) return true;
    if (t.npc === true && (t.anyMini === true || !(typeof t.mini === 'string' && t.mini && !/^npc-/.test(t.mini)))) return true;   // v55: NPCs with an "any mini" pick stay NPCs
    return !t.monster && !t.mini && (!window.CSMap.monsterKey(t.name) && !!window.CSMap.npcKey(t.name));
  }
  function miniOpts(t) {   // [key, label, image key] for this token's Mini menu
    var C = window.CSMap;
    if (t.kind === 'monster') return MONSTERS_2014.map(function (m) { var k = m[0].toLowerCase().replace(/\s+/g, '-'); return [k, m[0], k]; }).concat([['monster', 'Generic monster', 'monster']]);
    if (t.fam) return C.MINI_FAMILIARS.map(function (f) { var mk = f[2] || ('fam-' + f[0]); return [mk, f[1], mk]; });
    var sx = t.sex === 'f' ? '-f' : '-m';
    var r = (typeof t.miniRace === 'string' && C.MINI_RACE_KEYS.indexOf(t.miniRace) >= 0 ? t.miniRace : C.raceKey(t.race)) || 'human';
    return C.MINI_CLASSES.map(function (c) { var k = r + '-' + c + sx; return [c, C.capName(c), C.MINI_META[k] ? k : c + sx]; }).concat([['adventurer', 'Adventurer', 'adventurer' + sx]]);
  }
  function miniLabel(t) {
    var C = window.CSMap, key = C.miniKey(t);
    if (t.anyMini === true && t.mini) return anyMiniLabel(t.mini);
    if (/^npc-/.test(key)) return C.npcLabel(key) + (t.mini ? '' : ' (auto)');
    var o = miniOpts(t).filter(function (x) { return x[2] === key; })[0];
    return (o ? o[1] : key) + (t.mini ? '' : ' (auto)');
  }
  function closeMiniPop() { var p = document.getElementById('tok-mini-pop'); if (p) p.remove(); var b = document.getElementById('tok-mini-back'); if (b) b.remove(); }
  /* v55: any bundled sculpted mini (NPCs, Heroes = 54 races x 12 classes x M/F, Monsters, Familiars). */
  function anyMiniCatalog() {
    var C = window.CSMap, out = { npcs: [], heroes: [], monsters: [], fams: [] };
    C.MINI_NPC_GROUPS.forEach(function (g) { g[1].forEach(function (r) { out.npcs.push({ v: 'npc-' + r[0], label: r[1], short: r[2], group: g[0], cat: 'npcs' }); }); });
    C.MINI_RACES.forEach(function (r) { C.MINI_CLASSES.forEach(function (c) { ['m', 'f'].forEach(function (sx) {
      var k = r[0] + '-' + c + '-' + sx;
      if (C.MINI_META[k]) out.heroes.push({ v: k, label: r[1] + ' ' + C.capName(c), race: r[0], cls: c, sex: sx, cat: 'heroes' });
    }); }); });
    MONSTERS_2014.forEach(function (m) { var k = m[0].toLowerCase().replace(/\s+/g, '-'); out.monsters.push({ v: k, label: m[0], size: m[1], cat: 'monsters' }); });
    out.monsters.push({ v: 'monster', label: 'Generic monster', cat: 'monsters' });
    C.MINI_FAMILIARS.forEach(function (f) { var mk = f[2] || ('fam-' + f[0]); out.fams.push({ v: mk, label: f[1], cat: 'familiars' }); });
    return out;
  }
  function anyMiniInfo(v) {
    if (!v) return null;
    var cat = anyMiniCatalog(), all = cat.npcs.concat(cat.heroes, cat.monsters, cat.fams), i;
    for (i = 0; i < all.length; i++) if (all[i].v === v) return all[i];
    // gendered NPC key saved in full, or a legacy class key
    var m = /^(npc-.+)-(m|f)$/.exec(v);
    if (m) { for (i = 0; i < cat.npcs.length; i++) if (cat.npcs[i].v === m[1]) return { v: v, label: cat.npcs[i].label, short: cat.npcs[i].short, sex: m[2], cat: 'npcs' }; }
    return { v: v, label: window.CSMap.capName(String(v).replace(/-/g, ' ')), cat: '' };
  }
  function anyMiniImg(v, sex) {
    if (/^npc-/.test(v) && !/-(m|f)$/.test(v)) return v + '-' + (sex === 'f' ? 'f' : 'm');
    return v;
  }
  function anyMiniLabel(v, sex) {
    var o = anyMiniInfo(v); if (!o) return 'Auto / Default';
    if (o.cat === 'heroes') return o.label + ' (' + (o.sex === 'f' ? 'F' : 'M') + ')';
    if (o.cat === 'npcs') return (o.short || o.label) + ' (' + ((o.sex || sex) === 'f' ? 'F' : 'M') + ')';
    return o.label;
  }
  function anyMiniName(v, sex) {   // short name used to auto-name a token
    var o = anyMiniInfo(v); if (!o) return '';
    return o.cat === 'npcs' ? (o.short || o.label) : o.label;
  }
  function swapSex(v, sex) {   // gendered hero / full NPC key follows Male / Female
    if (typeof v !== 'string' || !/-(m|f)$/.test(v) || /^fam-/.test(v)) return v;
    var k = v.replace(/-(m|f)$/, '-' + (sex === 'f' ? 'f' : 'm'));
    return window.CSMap.MINI_META[k] ? k : v;
  }
  function normQ(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  function openAnyMiniPicker(opts) {
    // opts: { title, tab, cur, sex, anchor, modal, pick(v) }
    closeMiniPop(); closeColorPop();
    var C = window.CSMap, cat = anyMiniCatalog();
    var tab = opts.tab || 'npcs', sex = opts.sex === 'f' ? 'f' : 'm', q = '';
    var race = 'all', cls = 'all', hsex = 'all';
    var cur = opts.cur || '';
    var curBase = cur.replace(/^(npc-.+)-(m|f)$/, '$1');
    var TABS = [['npcs', 'NPCs'], ['heroes', 'Heroes'], ['monsters', 'Monsters'], ['familiars', 'Familiars']];
    var body = el('div', { class: 'minipopbody anymbody' });
    var tabsEl = el('div', { class: 'seg tokseg minitabs anymtabs', role: 'tablist', 'aria-label': 'Mini category' });
    var search = el('input', { type: 'search', class: 'anymsearch', id: 'anym-search', placeholder: 'Search all minis (e.g. goblin fighter)', 'aria-label': 'Search all minis', autocomplete: 'off' });
    var filters = el('div', { class: 'anymfilters', id: 'anym-filters' });
    function choose(v) { closeMiniPop(); opts.pick(v); }
    function btn(o, imgKey, label, group) {
      var on = o.v === cur || o.v === curBase;
      return el('button', { type: 'button', class: 'minipick' + (on ? ' on' : ''), 'data-mini': o.v, 'data-cat': o.cat, title: label,
        'aria-label': label + (group ? ', ' + group : ''), onclick: function () { choose(o.v); } }, [
        el('img', { src: C.miniSrc(imgKey), alt: '', loading: 'lazy', draggable: 'false' }),
        el('span', { text: label })]);
    }
    function autoBtn() {
      return el('button', { type: 'button', class: 'minipick anyminauto' + (cur ? '' : ' on'), 'data-mini': '', title: 'Auto / Default',
        'aria-label': 'Auto / Default (pick the mini from the name, role or class)', onclick: function () { choose(''); } }, [
        el('img', { class: 'anymautoimg', src: C.miniSrc(opts.autoKey || 'monster'), alt: '', draggable: 'false' }),
        el('span', { class: 'anymautoic', 'aria-hidden': 'true', text: '\u21ba' }), el('span', { text: 'Auto / Default' })]);
    }
    function itemBtn(o) {
      if (o.cat === 'npcs') return btn(o, o.v + '-' + sex, (o.short || o.label) + ' (' + (sex === 'f' ? 'F' : 'M') + ')');
      if (o.cat === 'heroes') return btn(o, o.v, o.label + ' (' + (o.sex === 'f' ? 'F' : 'M') + ')');
      return btn(o, o.v, o.label);
    }
    function matches(o, words) {
      var hay = normQ(o.label + ' ' + (o.short || '') + ' ' + o.v.replace(/-/g, ' ') + ' ' + (o.cat === 'familiars' ? 'familiar ' : o.cat === 'heroes' ? 'hero ' + (o.sex === 'f' ? 'female' : 'male') + ' ' : o.cat === 'npcs' ? 'npc ' : 'monster '));
      if (o.cat === 'npcs') hay += ' male female m f';
      return words.every(function (w) { return (' ' + hay + ' ').indexOf(' ' + w) >= 0 || hay.indexOf(w) >= 0; });
    }
    function sel(id, label, options, val, onset) {
      var s = el('select', { id: id, class: 'mapsizesel anymsel', 'aria-label': label }, options.map(function (o) { return el('option', { value: o[0], text: o[1] }); }));
      s.value = val; s.addEventListener('change', function () { onset(s.value); paint(); });
      return s;
    }
    function paintFilters() {
      if (tab !== 'heroes' || q) { filters.replaceChildren(); filters.hidden = true; return; }
      filters.hidden = false;
      var sxBox = el('div', { class: 'seg tokseg anymsex', role: 'radiogroup', 'aria-label': 'Hero minis: male, female or both' }, [['all', 'Both'], ['m', 'Male'], ['f', 'Female']].map(function (o) {
        return el('button', { type: 'button', class: 'segb' + (hsex === o[0] ? ' on' : ''), role: 'radio', 'aria-checked': String(hsex === o[0]), 'data-sex': o[0], text: o[1],
          onclick: function () { hsex = o[0]; paint(); } });
      }));
      filters.replaceChildren(
        sel('anym-race', 'Hero race', [['all', 'Race: All']].concat(C.MINI_RACES.map(function (r) { return [r[0], r[1]]; })), race, function (v) { race = v; }),
        sel('anym-class', 'Hero class', [['all', 'Class: All']].concat(C.MINI_CLASSES.map(function (c) { return [c, C.capName(c)]; })), cls, function (v) { cls = v; }),
        sxBox);
    }
    function grid(items) { return el('div', { class: 'minipicks' }, items); }
    function paint() {
      Array.prototype.forEach.call(tabsEl.children, function (b) {
        var on = b.getAttribute('data-tab') === tab && !q;
        b.className = 'segb' + (on ? ' on' : ''); b.setAttribute('aria-selected', String(on));
      });
      paintFilters();
      var nodes = [];
      if (q) {
        var words = normQ(q).split(' ').filter(Boolean);
        nodes.push(el('div', { class: 'minipicks' }, [autoBtn()]));
        var total = 0;
        [['npcs', 'NPCs', cat.npcs], ['heroes', 'Heroes', cat.heroes], ['monsters', 'Monsters', cat.monsters], ['familiars', 'Familiars', cat.fams]].forEach(function (g) {
          var hits = g[2].filter(function (o) { return matches(o, words); });
          if (!hits.length) return;
          total += hits.length;
          nodes.push(el('div', { class: 'minigroup', 'data-group': g[0], text: g[1] + ' (' + hits.length + ')' }));
          nodes.push(grid(hits.map(itemBtn)));
        });
        if (!total) nodes.push(el('p', { class: 'phint anymnone', text: 'No minis match \u201c' + q + '\u201d.' }));
      } else if (tab === 'npcs') {
        nodes.push(el('div', { class: 'minipicks' }, [autoBtn()]));
        C.MINI_NPC_GROUPS.forEach(function (g) {
          nodes.push(el('div', { class: 'minigroup', text: g[0] }));
          nodes.push(grid(cat.npcs.filter(function (o) { return o.group === g[0]; }).map(itemBtn)));
        });
      } else if (tab === 'heroes') {
        var hs = cat.heroes.filter(function (o) { return (race === 'all' || o.race === race) && (cls === 'all' || o.cls === cls) && (hsex === 'all' || o.sex === hsex); });
        nodes.push(el('div', { class: 'minipicks' }, [autoBtn()]));
        nodes.push(el('div', { class: 'minigroup anymcount', text: 'Heroes (' + hs.length + ')' }));
        nodes.push(grid(hs.map(itemBtn)));
      } else if (tab === 'monsters') {
        nodes.push(el('div', { class: 'minipicks' }, [autoBtn()].concat(cat.monsters.map(itemBtn))));
      } else {
        nodes.push(el('div', { class: 'minipicks' }, [autoBtn()].concat(cat.fams.map(itemBtn))));
      }
      var st = body.scrollTop;
      body.replaceChildren.apply(body, nodes);
      body.scrollTop = st;
    }
    TABS.forEach(function (o) {
      tabsEl.append(el('button', { type: 'button', role: 'tab', class: 'segb', 'data-tab': o[0], text: o[1], onclick: function () { tab = o[0]; if (q) { q = ''; search.value = ''; } body.scrollTop = 0; paint(); } }));
    });
    search.addEventListener('input', function () { q = search.value.trim(); body.scrollTop = 0; paint(); });
    var pop = el('div', { class: 'tokpop minipop anyminipop' + (opts.modal ? ' anymmodal' : ''), id: 'tok-mini-pop', role: 'dialog', 'aria-label': opts.title }, [
      el('div', { class: 'tokpophd' }, [el('span', { text: opts.title }),
        el('button', { type: 'button', class: 'tokpopx', 'aria-label': 'Close mini picker', text: '\u00d7', onclick: closeMiniPop })]),
      search, tabsEl, filters, body]);
    pop.addEventListener('click', function (e) { e.stopPropagation(); });   // inner re-renders detach the clicked button; don't treat that as an outside click
    paint();
    if (opts.modal) {
      var back = el('div', { class: 'anymback', id: 'tok-mini-back', onclick: closeMiniPop });
      document.body.append(back);
      document.body.append(pop);
      return;
    }
    document.body.append(pop);
    var a = opts.anchor.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
    var left = Math.max(6, Math.min(window.innerWidth - pw - 6, a.right - pw));
    var top = a.bottom + 6 + ph > window.innerHeight && a.top - ph - 6 > 0 ? a.top - ph - 6 : a.bottom + 6;
    if (top + ph > window.innerHeight + window.scrollY) top = Math.max(6, window.innerHeight - ph - 6);
    pop.style.left = Math.round(left + window.scrollX) + 'px'; pop.style.top = Math.round(Math.max(6 + window.scrollY, top + window.scrollY)) + 'px';
  }
  function openMiniPop(t, anchor) {
    var was = document.getElementById('tok-mini-pop'), same = was && was.getAttribute('data-token') === t.id;
    closeMiniPop();
    if (same) return;
    var C = window.CSMap;
    if (t.kind === 'monster') {
      openAnyMiniPicker({ title: 'Mini of ' + t.name, tab: isNpcToken(t) ? 'npcs' : 'monsters', cur: typeof t.mini === 'string' ? t.mini : '', autoKey: C.miniKey({ kind: t.kind, fam: t.fam, npc: t.npc, name: t.name, cls: t.cls, race: t.race, miniRace: t.miniRace, ftype: t.ftype, sex: t.sex }),
        sex: t.sex, anchor: anchor, modal: window.innerWidth < 700, pick: function (v) {
          var npc = isNpcToken(t);
          if (v) {
            t.mini = v;
            var gendered = /-(m|f)$/.test(v) && !/^fam-/.test(v);
            if (/^npc-/.test(v)) { t.npc = true; delete t.monster; delete t.anyMini; if (t.sex !== 'm' && t.sex !== 'f') t.sex = 'm'; }
            else if (npc) { t.npc = true; t.anyMini = true; }
            else { delete t.npc; delete t.anyMini; t.monster = true; }
            if (gendered) t.sex = /-f$/.test(v) ? 'f' : 'm';
          } else { delete t.mini; delete t.anyMini; }
          miniChanged();
        } });
      var p0 = document.getElementById('tok-mini-pop'); if (p0) p0.setAttribute('data-token', t.id);
      return;
    }
    // characters and familiars keep their own class / familiar-form picker
    var cur = typeof t.mini === 'string' ? t.mini : '';
    function choose(v) {
      closeMiniPop();
      if (v) t.mini = v; else delete t.mini;
      miniChanged();
    }
    var auto = C.miniKey({ kind: t.kind, fam: t.fam, npc: t.npc, name: t.name, cls: t.cls, race: t.race, miniRace: t.miniRace, ftype: t.ftype, sex: t.sex });
    function makeBtn(o) {
      return el('button', { type: 'button', class: 'minipick' + (cur === o[0] ? ' on' : ''), 'data-mini': o[0], title: o[1],
        'aria-label': o[1] + (o[0] ? '' : ' (from ' + (t.fam ? 'the familiar\u2019s Type' : 'the class') + ')'),
        onclick: function () { choose(o[0]); } }, [
        el('img', { src: C.miniSrc(o[2]), alt: '', loading: 'lazy', draggable: 'false' }),
        el('span', { text: o[1] })]);
    }
    var items = [['', 'Auto', auto]].concat(miniOpts(t)).map(makeBtn);
    var body = el('div', { class: 'minipopbody' }, [el('div', { class: 'minipicks' }, items)]);
    var pop = el('div', { class: 'tokpop minipop', id: 'tok-mini-pop', role: 'dialog', 'aria-label': 'Mini of ' + t.name, 'data-token': t.id }, [
      el('div', { class: 'tokpophd' }, [el('span', { text: 'Mini of ' + t.name }),
        el('button', { type: 'button', class: 'tokpopx', 'aria-label': 'Close mini picker', text: '\u00d7', onclick: closeMiniPop })]), body]);
    document.body.append(pop);
    var a = anchor.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
    var left = Math.max(6, Math.min(window.innerWidth - pw - 6, a.left));
    var top = a.bottom + 6 + ph > window.innerHeight && a.top - ph - 6 > 0 ? a.top - ph - 6 : a.bottom + 6;
    pop.style.left = Math.round(left + window.scrollX) + 'px'; pop.style.top = Math.round(top + window.scrollY) + 'px';
  }
  document.addEventListener('click', function (e) {
    var p = document.getElementById('tok-mini-pop');
    if (p && !p.contains(e.target) && !(e.target.closest && e.target.closest('.tokmini, .anypickbtn'))) closeMiniPop();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMiniPop(); });
  function miniPickFor(t) {
    // a button (not a <select>) so the row's text stays just the token's own name and controls
    return el('button', { type: 'button', class: 'btn alt small tokmini', 'data-token': t.id, 'data-mini-key': window.CSMap.miniKey(t), 'aria-haspopup': 'dialog',
      'aria-label': 'Mini of ' + t.name + ': ' + miniLabel(t), title: 'Mini: ' + miniLabel(t), text: 'Mini \u25be',
      onclick: function (e) { e.stopPropagation(); openMiniPop(t, e.currentTarget); } });
  }
  function sexSeg(t) {
    var cur = t.sex === 'f' ? 'f' : 'm';
    return el('div', { class: 'seg tokseg toksex', role: 'radiogroup', 'aria-label': 'Mini of ' + t.name + ': male or female', 'data-token': t.id }, [['m', 'Male'], ['f', 'Female']].map(function (o) {
      return el('button', { type: 'button', class: 'segb' + (cur === o[0] ? ' on' : ''), role: 'radio', 'aria-checked': String(cur === o[0]), 'data-sex': o[0], 'data-token': t.id, text: o[1],
        onclick: function () { if (t.sex === o[0]) return; t.sex = o[0]; if (t.kind === 'monster' && typeof t.mini === 'string') t.mini = swapSex(t.mini, o[0]); miniChanged(); } });
    }));
  }
  function miniControls(t) {
    if (!minisMaster()) return null;
    var sizeSel = el('select', { class: 'mapsizesel toksize', 'aria-label': 'Size of ' + t.name, 'data-token': t.id }, window.CSMap.SIZES.map(function (z) {
      return el('option', { value: z, text: z + (window.CSMap.footprint(z) > 1 ? ' (' + window.CSMap.footprint(z) + '\u00d7' + window.CSMap.footprint(z) + ')' : '') });
    }));
    sizeSel.value = t.size ? window.CSMap.normSize(t.size) : (t.fam ? 'Tiny' : 'Medium');
    sizeSel.addEventListener('change', function () { t.size = window.CSMap.normSize(sizeSel.value); saveMap(); drawMap(); broadcastMap(); renderTokenList(); });
    var kids = [sizeSel];
    if (t.kind === 'pc' && !t.fam) {
      var C = window.CSMap, rk = C.raceKey(t.race);
      var rsel = el('select', { class: 'mapsizesel tokrace', 'aria-label': 'Race of ' + t.name, 'data-token': t.id },
        [el('option', { value: '', text: 'Auto: ' + (rk ? C.raceLabel(rk) : 'Human') })].concat(
        C.MINI_RACES.map(function (r) { return el('option', { value: r[0], text: r[1] }); })));
      rsel.value = typeof t.miniRace === 'string' && C.MINI_RACE_KEYS.indexOf(t.miniRace) >= 0 ? t.miniRace : '';
      rsel.addEventListener('change', function () { if (rsel.value) t.miniRace = rsel.value; else delete t.miniRace; miniChanged(); });
      kids.push(rsel, sexSeg(t));
    } else if (isNpcToken(t) || (t.kind === 'monster' && typeof t.mini === 'string' && /-(m|f)$/.test(t.mini) && !/^fam-/.test(t.mini) && window.CSMap.MINI_META[t.mini])) {
      kids.push(sexSeg(t));
    }
    kids.push(miniPickFor(t));
    return kids;
  }

  var npcAddSex = 'm';
  /* v55: "Pick mini…" on the Add NPC and Add monster rows: choose any bundled mini. */
  var npcAddMini = '', monAddMini = '';
  function anyPickBtn(which) {
    return el('button', { type: 'button', class: 'btn alt small anypickbtn', id: which === 'npc' ? 'map-npc-pick-mini' : 'map-monster-pick-mini',
      'aria-haspopup': 'dialog', text: 'Pick mini…', title: 'Use any mini in the app (NPCs, Heroes, Monsters, Familiars)',
      onclick: function (e) {
        e.stopPropagation();
        var anchor = e.currentTarget;
        openAnyMiniPicker({ title: which === 'npc' ? 'Mini for the new NPC' : 'Mini for the new monster', tab: which === 'npc' ? 'npcs' : 'monsters',
          cur: which === 'npc' ? npcAddMini : monAddMini, sex: which === 'npc' ? npcAddSex : 'm', anchor: anchor, modal: window.innerWidth < 700,
          pick: function (v) {
            if (which === 'npc') {
              npcAddMini = v;
              if (v) { var rs = document.getElementById('map-npc-role'); if (rs) rs.value = ''; }
              if (/-(m|f)$/.test(v) && !/^fam-/.test(v)) setNpcAddSex(/-f$/.test(v) ? 'f' : 'm');
            } else monAddMini = v;
            refreshAnyChips();
          } });
      } });
  }
  function setNpcAddSex(sx) {
    npcAddSex = sx === 'f' ? 'f' : 'm';
    var box = document.getElementById('map-npc-sex'); if (!box) return;
    Array.prototype.forEach.call(box.querySelectorAll('.segb'), function (b) {
      var on = b.getAttribute('data-sex') === npcAddSex;
      b.className = 'segb' + (on ? ' on' : ''); b.setAttribute('aria-checked', String(on));
    });
  }
  function anyChip(which) {
    return el('span', { class: 'anymchip', id: which === 'npc' ? 'map-npc-mini-chip' : 'map-monster-mini-chip', hidden: true });
  }
  function refreshAnyChips() {
    [['npc', npcAddMini], ['monster', monAddMini]].forEach(function (p) {
      var c = document.getElementById(p[0] === 'npc' ? 'map-npc-mini-chip' : 'map-monster-mini-chip'); if (!c) return;
      var v = p[1];
      if (!v) { c.hidden = true; c.replaceChildren(); return; }
      var sx = p[0] === 'npc' ? npcAddSex : 'm';
      c.hidden = false;
      c.replaceChildren(
        el('img', { src: window.CSMap.miniSrc(anyMiniImg(v, sx)), alt: '', draggable: 'false' }),
        el('span', { class: 'anymchiplbl', text: anyMiniLabel(v, sx) }),
        el('button', { type: 'button', class: 'anymchipx', 'aria-label': 'Clear chosen mini (back to ' + (p[0] === 'npc' ? 'Role / Auto' : 'Auto') + ')', title: 'Clear', text: '×',
          onclick: function () { if (p[0] === 'npc') npcAddMini = ''; else monAddMini = ''; refreshAnyChips(); } }));
    });
  }
  function npcAddRow() {
    var inp = el('input', { type: 'text', id: 'map-monster-name', placeholder: 'NPC name', maxlength: '20', 'aria-label': 'NPC name', class: 'mapmonster' });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); addMonster(); } });
    var btn = el('button', { type: 'button', class: 'btn small', id: 'map-add-monster', text: 'Add NPC', onclick: addMonster });
    if (!minisMaster()) return el('div', { class: 'maprow' }, [inp, btn]);
    var roleSel = el('select', { id: 'map-npc-role', class: 'mapsizesel mapnpcrole', 'aria-label': 'NPC role' },
      [el('option', { value: '', text: 'Role: Auto' })].concat(
        window.CSMap.MINI_NPC_GROUPS.map(function (g) {
          return el('optgroup', { label: g[0] }, g[1].map(function (r) {
            return el('option', { value: 'npc-' + r[0], text: r[1] });
          }));
        })
      ));
    var sexBox = el('div', { class: 'seg tokseg', id: 'map-npc-sex', role: 'radiogroup', 'aria-label': 'NPC mini: male or female' }, [['m', 'Male'], ['f', 'Female']].map(function (o) {
      return el('button', { type: 'button', class: 'segb' + (npcAddSex === o[0] ? ' on' : ''), role: 'radio', 'aria-checked': String(npcAddSex === o[0]), 'data-sex': o[0], text: o[1],
        onclick: function () {
          npcAddSex = o[0];
          if (npcAddMini) npcAddMini = swapSex(npcAddMini, npcAddSex);   // v55
          Array.prototype.forEach.call(sexBox.querySelectorAll('.segb'), function (b) {
            var on = b.getAttribute('data-sex') === npcAddSex;
            b.className = 'segb' + (on ? ' on' : '');
            b.setAttribute('aria-checked', String(on));
          });
          refreshAnyChips();
        } });
    }));
    roleSel.addEventListener('change', function () { if (npcAddMini) { npcAddMini = ''; refreshAnyChips(); } });   // v55: choosing a Role clears an "any mini" pick
    return el('div', { class: 'maprow mapnpcrow', id: 'map-npc-add' }, [inp, roleSel, sexBox, anyPickBtn('npc'), anyChip('npc'), btn]);
  }

  function addMonster() {
    var inp = document.getElementById('map-monster-name');
    var roleSel = document.getElementById('map-npc-role');
    var role = roleSel && roleSel.value ? roleSel.value : '';
    var name = (inp && inp.value.trim()) || '';
    var n = M.tokens.filter(function (x) { return x.kind === 'monster'; }).length;
    var tok = { id: 'm-' + uid(), kind: 'monster', name: '', color: window.CSMap.COLORS[n % window.CSMap.COLORS.length], x: 0.5 + ((n % 5) - 2) * 0.06, y: 0.15 + (Math.floor(n / 5) % 3) * 0.18, hidden: false };
    if (npcAddMini && minisMaster()) {
      var pickN = npcAddMini;
      var bn = name || anyMiniName(pickN, npcAddSex) || 'NPC';
      if (!name) {
        var sameN = M.tokens.filter(function (x) { return x.kind === 'monster' && String(x.name).replace(/\s+\d+$/, '') === bn.slice(0, 20); }).length;
        tok.name = (sameN ? bn + ' ' + (sameN + 1) : bn).slice(0, 20);
      } else tok.name = bn.slice(0, 20);
      tok.npc = true;
      tok.mini = pickN;
      if (!/^npc-/.test(pickN)) tok.anyMini = true;
      if (/-(m|f)$/.test(pickN) && !/^fam-/.test(pickN)) tok.sex = /-f$/.test(pickN) ? 'f' : 'm';
      else tok.sex = npcAddSex === 'f' ? 'f' : 'm';
    } else if (role && minisMaster()) {
      var info = window.CSMap.MINI_NPCS.filter(function (r) { return r[0] === role; })[0];
      var baseName = name || (info ? info[2] : 'NPC');
      if (!name) {
        var same = M.tokens.filter(function (x) { return x.kind === 'monster' && String(x.name).replace(/\s+\d+$/, '') === baseName.slice(0, 20); }).length;
        tok.name = (same ? baseName + ' ' + (same + 1) : baseName).slice(0, 20);
      } else {
        tok.name = baseName.slice(0, 20);
      }
      tok.npc = true;
      tok.mini = role;
      tok.sex = npcAddSex === 'f' ? 'f' : 'm';
    } else {
      monsterN++;
      if (!name) name = 'NPC ' + monsterN;
      tok.name = name.slice(0, 20);
      if (minisMaster() && !window.CSMap.monsterKey(tok.name)) {
        tok.npc = true;
        tok.sex = npcAddSex === 'f' ? 'f' : 'm';
        var nk = window.CSMap.npcKey(tok.name);
        if (nk) tok.mini = nk;
      }
    }
    M.tokens.push(tok);
    if (inp) inp.value = '';
    saveMap(); drawMap(); broadcastMap(); renderTokenList();
  }

  function toolBtn(id, label) {
    return el('button', { type: 'button', class: 'btn alt small maptool' + (mapTool === id ? ' on' : ''), id: 'map-tool-' + id, 'aria-pressed': mapTool === id ? 'true' : 'false', text: label,
      onclick: function () { mapTool = (id !== 'move' && mapTool === id) ? 'move' : id; if (mapTool !== 'ruler') lastRulerText = ''; renderMapTools(); renderAddonsToolsCard(); } });
  }
  var trTool = null;
  function renderMapTools() {
    if ((trSel || trPress) && trTool !== mapTool) trClose();
    trTool = mapTool;
    queueAddonToolsSync();
    var box = document.getElementById('map-tools'); if (!box || !M) return;
    var fogTools = M.fogOn ? [
      el('div', { class: 'maprow' }, [toolBtn('reveal', 'Reveal brush'), toolBtn('hide', 'Hide brush'), toolBtn('rect-reveal', 'Reveal rectangle'), toolBtn('rect-hide', 'Hide rectangle')]),
      el('div', { class: 'maprow' }, [el('label', { class: 'maplbl', for: 'map-brush', text: 'Brush size' }),
        el('input', { type: 'range', id: 'map-brush', min: '0.02', max: '0.2', step: '0.01', value: String(brushSize), oninput: function (e) { brushSize = Number(e.target.value); } }),
        el('button', { type: 'button', class: 'btn alt small', id: 'map-reveal-all', text: 'Reveal all', onclick: function () { window.CSMap.fogFill(M.fog, 0); saveMap(); drawMap(); broadcastMap(); renderFogInfo(); } }),
        el('button', { type: 'button', class: 'btn alt small', id: 'map-hide-all', text: 'Hide all', onclick: function () { window.CSMap.fogFill(M.fog, 1); saveMap(); drawMap(); broadcastMap(); renderFogInfo(); } })]),
      el('p', { class: 'phint', id: 'map-fog-info' })
    ] : [];
    if (mapTool === 'ping' && !pingDm(M)) mapTool = 'move';
    if (mapTool === 'aoe' && !addonMaster('aoe')) mapTool = 'move';
    if (mapTool === 'ruler' && !addonMaster('ruler')) mapTool = 'move';
    if (mapTool === 'pin' && !addonMaster('pins')) mapTool = 'move';
    if (mapTool === 'draw' && !addonMaster('draw')) mapTool = 'move';
    if (mapTool === 'hazard' && !addonMaster('hazards')) mapTool = 'move';
    if (mapTool === 'text' && !textBoxesOn()) mapTool = 'move';   // v94
    var extraTools = [];
    if (pingDm(M)) extraTools.push(toolBtn('ping', '\u25ce Ping'));
    if (addonMaster('ruler')) extraTools.push(toolBtn('ruler', '\uD83D\uDCCF Measure'));
    if (addonMaster('aoe')) extraTools.push(toolBtn('aoe', '\uD83D\uDD25 Spell AoE'));
    if (addonMaster('pins')) extraTools.push(toolBtn('pin', '\uD83D\uDCCD Drop pin'));
    if (addonMaster('draw')) extraTools.push(toolBtn('draw', '\u270F\uFE0F Draw'));
    if (addonMaster('hazards')) extraTools.push(toolBtn('hazard', '\u2728 Hazard'));
    if (textBoxesOn()) extraTools.push(toolBtn('text', '\uD83D\uDCDC Text box'));   // v94
    var rulerInfo = addonMaster('ruler') && mapTool === 'ruler' ? [el('p', { class: 'phint', id: 'map-ruler-readout', text: lastRulerText ? ('Measured: ' + lastRulerText) : 'Drag between any two spots on the map to measure distance in feet (5 ft per square).' })] : [];
    box.replaceChildren.apply(box, [el('div', { class: 'maprow' }, [toolBtn('move', 'Move tokens')].concat(extraTools))].concat(rulerInfo, fogTools));
    if (pingDm(M) && !document.getElementById('map-ping-hint')) box.append(el('p', { class: 'phint', id: 'map-ping-hint', text: 'Ping: choose \u201c\u25ce Ping\u201d and tap the map, or Shift+click / press and hold an empty spot. Everyone on this table sees a pulsing ring.' }));
    if (!pingDm(M)) { var ph = document.getElementById('map-ping-hint'); if (ph) ph.remove(); }
    if ((mapTool === 'pan' || mapTool === 'zbox') && !zoomOn()) mapTool = 'move';   // v96
    var zs = document.getElementById('zm-slot'); if (zs) { var zb = zoomBar(); zs.replaceChildren.apply(zs, zb ? [zb] : []); }   // v96
    renderFogInfo();
  }
  function renderFogInfo() {
    var n = document.getElementById('map-fog-info'); if (!n || !M) return;
    var pct = Math.round(100 * window.CSMap.fogCount(M.fog) / M.fog.cells.length);
    n.textContent = pct + '% of the map is covered by fog. Players and the table display see covered areas as solid fog, and tokens standing in fog are not sent to them.';
  }

  /* =====================================================================
     v30: token colors. The DM taps the dot next to a token's name to choose its fill.
     NPC colors are kept on the token (t.pick). Player colors are kept per character id
     (TBL.pcolors), so they survive moving tables, reconnecting and Reset all tables. */
  var SWATCHES = [['Red', '#d32f2f'], ['Orange', '#f57c00'], ['Yellow', '#fbc02d'], ['Green', '#388e3c'], ['Teal', '#00897b'],
    ['Blue', '#1976d2'], ['Purple', '#7b1fa2'], ['Pink', '#e0508f'], ['Brown', '#795548'], ['Gray', '#757575'], ['Black', '#1c1c1c'], ['White', '#f5f5f5']];
  function tokenPick(t) {
    if (!t) return '';
    if (t.kind === 'pc') { var c = TBL && TBL.pcolors ? TBL.pcolors[t.sheetId] : ''; return window.CSMap.validColor(c) ? c : ''; }
    return window.CSMap.validColor(t.pick) ? t.pick : '';
  }
  function tokenFill(t) { return tokenPick(t) || (t.kind === 'monster' ? (t.color || '#b3261e') : '#e9dcc0'); }
  function setTokenColor(t, c) {
    if (t.kind === 'pc') {
      if (!TBL.pcolors) TBL.pcolors = {};
      if (c) TBL.pcolors[t.sheetId] = c; else delete TBL.pcolors[t.sheetId];
    } else { if (c) t.pick = c; else delete t.pick; }
    saveMap(); drawMap(); broadcastMap(); renderTokenList();
  }
  function closeColorPop() { var p = document.getElementById('tok-color-pop'); if (p) p.remove(); }
  function colorDot(t) {
    var pick = tokenPick(t);
    return el('button', { type: 'button', class: 'tokdot' + (pick ? ' picked' : ''), 'data-token': t.id, 'aria-label': 'Color of ' + t.name, title: 'Color of ' + t.name,
      'aria-haspopup': 'dialog', style: 'background:' + tokenFill(t),
      onclick: function (e) { e.stopPropagation(); openColorPop(t, e.currentTarget); } });
  }
  function openColorPop(t, anchor) {
    var was = document.getElementById('tok-color-pop');
    var same = was && was.getAttribute('data-token') === t.id;
    closeColorPop();
    if (same) return;
    var cur = tokenPick(t);
    function choose(c) { closeColorPop(); setTokenColor(t, c); }
    var sw = SWATCHES.map(function (s) {
      return el('button', { type: 'button', class: 'toksw' + (cur && cur.toLowerCase() === s[1] ? ' on' : ''), 'data-color': s[1], 'aria-label': s[0], title: s[0],
        style: 'background:' + s[1], onclick: function () { choose(s[1]); } });
    });
    var custom = el('input', { type: 'color', id: 'tok-color-custom', class: 'tokcustom', 'aria-label': 'Custom color', value: cur || tokenFill(t) });
    custom.addEventListener('change', function () { choose(custom.value.toLowerCase()); });
    var pop = el('div', { class: 'tokpop', id: 'tok-color-pop', role: 'dialog', 'aria-label': 'Color of ' + t.name, 'data-token': t.id }, [
      el('div', { class: 'tokpophd' }, [el('span', { text: 'Color of ' + t.name }),
        el('button', { type: 'button', class: 'tokpopx', 'aria-label': 'Close color picker', text: '\u00d7', onclick: closeColorPop })]),
      el('div', { class: 'toksws' }, sw),
      el('div', { class: 'tokpoprow' }, [
        el('label', { class: 'tokcustomlbl' }, [custom, el('span', { text: 'Custom' })]),
        el('button', { type: 'button', class: 'btn alt small', id: 'tok-color-default', text: 'Default color', onclick: function () { choose(''); } })])]);
    document.body.append(pop);
    var a = anchor.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
    var left = Math.max(6, Math.min(window.innerWidth - pw - 6, a.left));
    var top = a.bottom + 6 + ph > window.innerHeight && a.top - ph - 6 > 0 ? a.top - ph - 6 : a.bottom + 6;
    pop.style.left = Math.round(left + window.scrollX) + 'px'; pop.style.top = Math.round(top + window.scrollY) + 'px';
  }
  document.addEventListener('click', function (e) {
    var p = document.getElementById('tok-color-pop');
    if (p && !p.contains(e.target) && !(e.target.closest && e.target.closest('.tokdot'))) closeColorPop();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeColorPop(); });
  function withPick(t) { var c = {}, pk = tokenPick(t); Object.keys(t).forEach(function (k) { c[k] = t[k]; }); if (pk) c.pick = pk; else delete c.pick; return c; }
  function closeStatusPop() {
    var d = document.getElementById('tok-status-modal');
    if (d && d._dmClose) { d._dmClose(); return; }
    var p = document.getElementById('tok-status-pop'); if (p) p.remove();
  }
  function openStatusPop(t, anchor) {
    var was = document.getElementById('tok-status-pop');
    var same = was && was.getAttribute('data-token') === t.id;
    closeStatusPop();
    if (same || !window.CSAddons) return;
    var A = window.CSAddons;
    function curList() { return Array.isArray(t.statuses) ? t.statuses : []; }
    var btns = A.STATUS_ORDER.map(function (k) {
      var d = A.STATUS_DEFS[k], on = curList().indexOf(k) >= 0;
      return el('button', { type: 'button', class: 'btn alt small tokstopt' + (on ? ' on' : ''), 'data-status': k, 'aria-pressed': String(on),
        text: d.sym + ' ' + d.label,
        onclick: function (ev) {
          var arr = curList().slice(), idx = arr.indexOf(k);
          if (idx >= 0) arr.splice(idx, 1); else arr.push(k);
          if (arr.length) t.statuses = arr; else delete t.statuses;
          ev.currentTarget.classList.toggle('on', idx < 0);
          ev.currentTarget.setAttribute('aria-pressed', String(idx < 0));
          saveMap(); drawMap(); broadcastMap(); renderTokenList();
        } });
    });
    dmTokenModal({
      id: 'tok-status-modal', status: true, token: t.id, title: 'Statuses: ' + t.name,
      label: 'Statuses for ' + t.name, closeLabel: 'Close statuses', returnFocus: anchor,
      selector: '[data-token-statuses="' + cssTokenId(t.id) + '"]',
      body: [
        el('div', { class: 'tokstgrid' }, btns),
        el('div', { class: 'tokpoprow' }, [el('button', { type: 'button', class: 'btn alt small', id: 'tok-status-clear', text: 'Clear all', onclick: function () { delete t.statuses; closeStatusPop(); saveMap(); drawMap(); broadcastMap(); renderTokenList(); } })])]
    });
  }
  document.addEventListener('click', function (e) {
    var p = document.getElementById('tok-status-pop');
    if (p && !p.contains(e.target) && !(e.target.closest && e.target.closest('.tokstatusbtn'))) closeStatusPop();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeStatusPop(); });
  function tokenAddonControls(t) {
    var out = [], A = window.CSAddons;
    if (!A) return out;
    if (addonMaster('lights')) {
      var lsel = el('select', { class: 'mapsizesel toklight', 'aria-label': 'Light aura for ' + t.name, 'data-token-light': t.id },
        A.LIGHT_ORDER.map(function (k) {
          var o = el('option', { value: k === 'off' ? '' : k, text: A.LIGHT_PRESETS[k].label });
          if ((t.light || '') === (k === 'off' ? '' : k)) o.selected = true;
          return o;
        }));
      lsel.addEventListener('change', function () {
        if (lsel.value) t.light = lsel.value; else delete t.light;
        saveMap(); drawMap(); broadcastMap();
      });
      out.push(lsel);
    }
    if (addonMaster('statuses')) {
      var cnt = Array.isArray(t.statuses) ? t.statuses.length : 0;
      out.push(el('button', { type: 'button', class: 'btn alt small tokstatusbtn' + (cnt ? ' on' : ''), 'data-token-statuses': t.id, 'aria-haspopup': 'dialog',
        text: cnt ? ('Statuses (' + cnt + ')') : 'Statuses',
        onclick: function (e) { e.stopPropagation(); openStatusPop(t, e.currentTarget); } }));
    }
    return out;
  }
  function renderTokenList() {
    var box = document.getElementById('map-tokens'); if (!box || !M) return;
    var cg = document.getElementById('map-clear-ghosts');
    if (cg) { var gn = ghostCount(); cg.disabled = !gn; cg.textContent = 'Clear all ghosts' + (gn ? ' (' + gn + ')' : ''); }
    if (!M.tokens.length) { box.replaceChildren(el('p', { class: 'phint', text: 'No tokens yet. Joined characters get a token automatically.' })); return; }
    box.replaceChildren.apply(box, M.tokens.map(function (t) {
      return el('div', { class: 'maptok' + (t.id === selectedTok ? ' sel' : ''), 'data-token': t.id }, [
        MAP_ON && TBL ? colorDot(t) : null,
        el('span', { class: 'maptokname' + (t.ghost && ghostsOn() ? ' maptokghost' : ''), text: t.name + (t.ghost && ghostsOn() ? ' (ghost)' : t.kind === 'pc' && !t.online ? ' (offline)' : '') }),
        t.kind === 'monster' && t.ruleset === '2024' ? el('span', { class: 'badge ruleset2024 maptok24', text: '2024' }) : null,
        t.kind === 'monster' && monsterStat(t.name, t.ruleset || '2014') ? el('button', { type: 'button', class: 'btn alt small maptokstat', 'data-monster-stats': t.id, text: 'Stats', onclick: function () { openMonsterStats(t); } }) : null,
        ].concat(miniControls(t) || [], tokenAddonControls(t), [
        el('button', { type: 'button', class: 'btn alt small', text: t.hidden ? 'Show' : 'Hide', 'aria-label': (t.hidden ? 'Show ' : 'Hide ') + t.name, onclick: function () { t.hidden = !t.hidden; saveMap(); drawMap(); broadcastMap(); renderTokenList(); } }),
        t.kind === 'pc' ? tablePicker(t.sheetId, t.name, 'mappick') : null,
        t.kind === 'pc' && t.fam ? el('button', { type: 'button', class: 'btn alt small danger dmremove famremove', text: 'Remove', 'aria-label': 'Remove ' + t.name + ' from the table', onclick: function () { if (window.confirm('Remove ' + t.name + ' from the table? The player can bring it again.')) { removeFamiliar(t.sheetId); } } }) :
        t.kind === 'pc' && t.peerId && session && session.peers[t.peerId] ? removeBtn(t.peerId, t.name, 'mapremove') :
        t.kind === 'pc' ? el('button', { type: 'button', class: 'btn alt small danger dmremove', text: 'Remove', 'aria-label': 'Remove ' + t.name + ' from the table', onclick: function () { if (window.confirm('Remove ' + t.name + ' from the table? They can rejoin anytime with the same code.')) { removeTokenFor(t.sheetId); refreshAll(); } } }) :
        t.kind === 'monster' ? el('button', { type: 'button', class: 'btn alt small danger', text: 'Remove', 'aria-label': 'Remove ' + t.name, onclick: function () { M.tokens = M.tokens.filter(function (x) { return x !== t; }); saveMap(); drawMap(); broadcastMap(); renderTokenList(); } }) : null]));
    }));
  }
  function chk(id, label, checked, onchange) {
    var i = el('input', { type: 'checkbox', id: id, class: 'mapchk' }); i.checked = !!checked; i.addEventListener('change', function () { onchange(i.checked); });
    return el('label', { class: 'mapcheck', for: id }, [i, el('span', { text: label })]);
  }
  /* v41: DM controls for the clouds / birds add-ons. Each card only appears when its Settings switch is on. */
  function segPick(id, label, opts, cur, onpick) {
    return el('div', { class: 'fxseg' }, [el('span', { class: 'maplbl', text: label }),
      el('div', { class: 'seg', role: 'radiogroup', 'aria-label': label }, opts.map(function (o) {
        return el('button', { type: 'button', class: 'segb' + (cur === o[0] ? ' on' : ''), id: id + '-' + o[0], role: 'radio', 'aria-checked': String(cur === o[0]), text: o[1],
          onclick: function () { onpick(o[0]); } });
      }))]);
  }
  function fxCard() {
    if (!window.CSFx || !TBL || !M) return null;
    var ms = fxMasters();
    ms.minis = minisMaster();
    if (!(ms.clouds || ms.birds || ms.minis || WX_KEYS.some(function (k) { return ms[k]; }))) return null;
    var F = fxTableRaw(M), sel = okIdx(TBL.sel);
    var kids = [el('h2', { id: 'fx-card-title' }, [el('span', { text: 'Map add-ons' })]),
      el('p', { class: 'fxfor', id: 'fx-card-for', text: 'Add-ons for ' + fullName(sel) }),
      el('p', { class: 'phint', text: 'Each table has its own add-ons. Visual only: clouds and birds never block taps, drags or fog painting, and never hide tokens. The Settings switches \u201cDrifting clouds\u201d, \u201cBirds\u201d and \u201cMini-style tokens\u201d turn each add-on on or off for every table.' })];
    function redo() { fxChanged(); renderMapTab(); }
    var WHERE = [['display', 'Table display only'], ['players', 'Players\u2019 maps too']];
    function wxRedo() { fxChanged(); }
    if (ms.clouds) {
      kids.push(el('h3', { class: 'fxh', text: 'Drifting clouds' }));
      kids.push(chk('fx-clouds-on', 'Clouds on this table', F.clouds.on, function (v) { F.clouds.on = v; redo(); }));
      if (F.clouds.on) {
        kids.push(segPick('fx-clouds-count', 'How many', [['few', 'Few'], ['some', 'Some'], ['lots', 'Lots']], F.clouds.count, function (v) { F.clouds.count = v; redo(); }));
        var rg = el('input', { type: 'range', id: 'fx-clouds-opacity', min: '10', max: '70', step: '5', value: String(Math.round(F.clouds.opacity * 100)), 'aria-label': 'Cloud see-through' });
        var rv = el('span', { class: 'fxval', id: 'fx-clouds-opacity-val', text: Math.round(F.clouds.opacity * 100) + '%' });
        rg.addEventListener('input', function () { F.clouds.opacity = Number(rg.value) / 100; rv.textContent = rg.value + '%'; fxChanged(); });
        kids.push(el('label', { class: 'fxseg', for: 'fx-clouds-opacity' }, [el('span', { class: 'maplbl', text: 'How visible' }), rg, rv]));
        kids.push(segPick('fx-clouds-where', 'Show on', WHERE, F.clouds.where, function (v) { F.clouds.where = v; redo(); }));
      }
    }
    if (ms.birds) {
      kids.push(el('h3', { class: 'fxh', text: 'Birds' }));
      kids.push(chk('fx-birds-on', 'Birds on this table', F.birds.on, function (v) { F.birds.on = v; redo(); }));
      if (F.birds.on) {
        kids.push(segPick('fx-birds-freq', 'How often', [['rarely', 'Rarely'], ['sometimes', 'Sometimes'], ['often', 'Often']], F.birds.freq, function (v) { F.birds.freq = v; redo(); }));
        kids.push(segPick('fx-birds-where', 'Show on', WHERE, F.birds.where, function (v) { F.birds.where = v; redo(); }));
      }
    }
    /* v51: weather & atmosphere and map ping */
    if (ms.snow) {
      kids.push(el('h3', { class: 'fxh', text: 'Snow & blizzard' }));
      kids.push(segPick('fx-snow', 'Snow on this table', [['off', 'Off'], ['light', 'Light snow'], ['blizzard', 'Blizzard']], F.snow, function (v) { F.snow = v; wxRedo(); refreshSeg('fx-snow', v); }));
    }
    if (ms.rain) {
      kids.push(el('h3', { class: 'fxh', text: 'Rain & lightning' }));
      kids.push(segPick('fx-rain', 'Rain on this table', [['off', 'Off'], ['rain', 'Rain'], ['storm', 'Storm']], F.rain, function (v) { F.rain = v; wxRedo(); refreshSeg('fx-rain', v); }));
    }
    if (ms.mist) {
      kids.push(el('h3', { class: 'fxh', text: 'Ground mist' }));
      kids.push(chk('fx-mist-on', 'Ground mist on this table', F.mist, function (v) { F.mist = v; wxRedo(); }));
    }
    if (ms.embers) {
      kids.push(el('h3', { class: 'fxh', text: 'Embers & fireflies' }));
      kids.push(segPick('fx-embers', 'Embers or fireflies on this table', [['off', 'Off'], ['embers', 'Embers'], ['fireflies', 'Fireflies']], F.embers, function (v) { F.embers = v; wxRedo(); refreshSeg('fx-embers', v); }));
    }
    if (ms.tint) {
      kids.push(el('h3', { class: 'fxh', text: 'Day / Night tint' }));
      kids.push(segPick('fx-tint', 'Tint on this table', [['off', 'Daylight (Off)'], ['dusk', 'Dusk'], ['moonlight', 'Moonlight'], ['torchlight', 'Torchlight'], ['arctic', 'Arctic twilight']], F.tint, function (v) { F.tint = v; wxRedo(); refreshSeg('fx-tint', v); }));
    }
    if (ms.ping) {
      var PG = pingOf(M);
      kids.push(el('h3', { class: 'fxh', text: 'Map ping' }));
      kids.push(chk('fx-ping-on', 'Map ping on this table', PG.on, function (v) { M.ping = pingOf(M); M.ping.on = v; saveMap(); broadcastMap(); renderMapTab(); }));
      if (PG.on) {
        kids.push(segPick('fx-ping-who', 'Who can ping', [['dm', 'DM only'], ['all', 'Everyone']], PG.who, function (v) { M.ping = pingOf(M); M.ping.who = v; saveMap(); broadcastMap(); renderMapTab(); }));
        kids.push(el('p', { class: 'phint', text: 'Use the \u201c\u25ce Ping\u201d tool above the map, or Shift+click / press and hold an empty spot, to drop a pulsing ring that everyone on this table sees.' }));
      }
    }
    if (ms.wildlife) {   // v52
      kids.push(el('h3', { class: 'fxh', text: 'Peeking wildlife' }));
      kids.push(segPick('fx-wildlife', 'Peeking wildlife on this table', [['off', 'Off'], ['on', 'On']], F.wildlife ? 'on' : 'off', function (v) { F.wildlife = v === 'on'; fxChanged(); refreshSeg('fx-wildlife', v); }));
      if (F.wildlife) kids.push(el('p', { class: 'phint', text: 'Every so often a fox, rabbit, deer, owl, raccoon or squirrel pops its head out from behind a bush, tree, rock or other prop, looks around, and ducks back in. With no props it peeks from a little tuft near the edge of the map.' }));
    }
    if (ms.dragons) {   // v63: Flying dragons (single switch, 6 colored styles)
      kids.push(el('h3', { class: 'fxh', text: 'Flying dragons' }));
      kids.push(chk('fx-dragons-on', 'Flying dragons on this table', F.dragons, function (v) { F.dragons = v; redo(); }));
      if (F.dragons) kids.push(el('p', { class: 'phint', text: 'Randomly sends White, Red, Black, Blue, Gold and Green dragons soaring across the map with flapping wings, undulating tails and drifting ground shadows.' }));
    }
    if (ms.minis) {
      var MN = minisOf(M);
      kids.push(el('h3', { class: 'fxh', text: 'Mini-style tokens' }));
      kids.push(chk('fx-minis-on', 'Mini-style tokens on this table', MN.on, function (v) { M.minis = minisOf(M); M.minis.on = v; redo(); }));
      if (MN.on) kids.push(segPick('fx-minis-where', 'Show on', WHERE, MN.where, function (v) { M.minis = minisOf(M); M.minis.where = v; redo(); }));
    }
    /* v93: box each add-on like the Map overlays & tools tiles. */
    var icons = {
      'Drifting clouds': ['clouds', '☁️'], 'Birds': ['birds', '🐦'], 'Snow & blizzard': ['snow', '❄️'],
      'Rain & lightning': ['rain', '🌧️'], 'Ground mist': ['mist', '🌫️'], 'Embers & fireflies': ['embers', '✨'],
      'Day / Night tint': ['tint', '🌙'], 'Map ping': ['ping', '📍'], 'Peeking wildlife': ['wildlife', '🦊'],
      'Flying dragons': ['dragons', '🐉'], 'Mini-style tokens': ['minis', '♟️']
    };
    var top = [], tiles = [], tile = null;
    kids.forEach(function (k) {
      if (!k) return;
      if (k.tagName === 'H3' && icons[k.textContent]) {
        var name = k.textContent, def = icons[name];
        k.replaceChildren(el('span', { class: 'addonsicon', 'aria-hidden': 'true', text: def[1] }),
          el('span', { class: 'addonsname', text: name }));
        tile = el('div', { class: 'addonstile fxtile' + (fxTileActive(M, def[0]) ? ' on' : ''), role: 'group', 'aria-label': name, 'data-fx': def[0] }, [k]);
        tiles.push(tile);
      } else if (tile) tile.append(k);
      else top.push(k);
    });
    top.push(el('div', { class: 'addonstiles' }, tiles));
    var card = el('div', { class: 'pcard fxcard', id: 'fx-card', 'data-table': String(sel) }, top);
    return card;
  }
  function fxTileActive(m, key) {
    if (!m) return false;
    if (key === 'ping') return !!pingOf(m).on;
    if (key === 'minis') return !!minisOf(m).on;
    var f = m.fx || {};
    if (key === 'clouds' || key === 'birds') return !!(f[key] && f[key].on);
    if (key === 'mist' || key === 'wildlife' || key === 'dragons') return !!f[key];
    return !!f[key] && f[key] !== 'off';
  }
  var fxTileSyncQueued = false;
  function queueFxTileSync() {
    if (fxTileSyncQueued) return;
    fxTileSyncQueued = true;
    Promise.resolve().then(function () {
      fxTileSyncQueued = false;
      var card = document.getElementById('fx-card');
      if (!card || !M) return;
      card.querySelectorAll('.fxtile').forEach(function (t) {
        t.classList.toggle('on', fxTileActive(M, t.getAttribute('data-fx')));
      });
    });
  }
  /* v52: "Map props" card on the DM Map tab (only when the Map props master switch is on). */
  function propsCard() {
    if (!propsMaster() || !TBL || !M || !window.CSMap.PROP_GROUPS) return null;
    var list = propsOf(M);
    var sel = el('select', { id: 'prop-pick', class: 'mapsizesel proppick', 'aria-label': 'Map prop' },
      window.CSMap.PROP_GROUPS.map(function (g) { return el('optgroup', { label: g[0] }, g[1].map(function (r) {
        var o = el('option', { value: r[0], text: r[1] }); if (r[0] === propAddKey) o.selected = true; return o; })); }));
    sel.addEventListener('change', function () {
      propAddKey = sel.value;
      var d = window.CSMap.propDef(propAddKey);
      if (d && !propAddN) { var sz = document.getElementById('prop-size'); if (sz) sz.value = String(d[2]); }
    });
    var d0 = window.CSMap.propDef(propAddKey);
    var curN = propAddN || (d0 ? d0[2] : 1);
    var sizeSel = el('select', { id: 'prop-size', class: 'mapsizesel', 'aria-label': 'Prop size' }, [1, 2, 3].map(function (n) {
      var o = el('option', { value: String(n), text: n + '\u00d7' + n }); if (n === curN) o.selected = true; return o; }));
    sizeSel.addEventListener('change', function () { propAddN = window.CSMap.propN(sizeSel.value); });
    var addBtn = el('button', { type: 'button', class: 'btn small', id: 'prop-add', text: 'Add prop', onclick: function () {
      var d = window.CSMap.propDef(propAddKey); if (!d) return;
      var n = window.CSMap.propN(sizeSel.value);
      var k = list.length, x = 0.5 + ((k % 5) - 2) * 0.06, y = 0.5 + (Math.floor(k / 5) % 4) * 0.07;
      var p = { id: 'prop-' + uid(), key: propAddKey, x: Math.max(0.03, Math.min(0.97, x)), y: Math.max(0.03, Math.min(0.97, y)), n: n };
      list.push(p); selectedProp = p.id; propChanged();
    } });
    var kids = [el('h2', { id: 'props-card-title' }, [el('span', { text: 'Map props' })]),
      el('p', { class: 'fxfor', id: 'props-card-for', text: 'Props on ' + fullName(okIdx(TBL.sel)) }),
      el('p', { class: 'phint', text: 'Sculpted 3D scatter props with no stand underneath. Pick a prop and a size, then Add prop. Drag props on the map with "Move tokens" selected (tokens are grabbed first when they overlap). Props sit underneath tokens and show on the table display and players\u2019 maps.' }),
      el('div', { class: 'maprow propaddrow', id: 'prop-add-row' }, [sel, sizeSel, addBtn])];
    var rows = list.map(function (p, i) {
      var same = list.slice(0, i).filter(function (q) { return q.key === p.key; }).length;
      var nm = window.CSMap.propLabel(p.key) + (same ? ' ' + (same + 1) : '');
      var img = el('img', { class: 'propthumb', src: 'minis/' + p.key + '.webp', alt: '', loading: 'lazy' });
      var ss = el('select', { class: 'mapsizesel propsize', 'aria-label': 'Size of ' + nm, 'data-prop': p.id }, [1, 2, 3].map(function (n) {
        var o = el('option', { value: String(n), text: n + '\u00d7' + n }); if (n === window.CSMap.propN(p.n)) o.selected = true; return o; }));
      ss.addEventListener('change', function () { p.n = window.CSMap.propN(ss.value); propChanged(); });
      var lock = el('button', { type: 'button', class: 'btn alt small proplock' + (p.lock ? ' on' : ''), 'aria-pressed': String(!!p.lock), 'aria-label': (p.lock ? 'Unlock ' : 'Lock ') + nm, text: p.lock ? '\ud83d\udd12 Locked' : 'Lock',
        onclick: function () { if (p.lock) delete p.lock; else p.lock = true; propChanged(); } });
      var del = el('button', { type: 'button', class: 'btn alt small danger propdel', 'aria-label': 'Delete ' + nm, text: 'Delete',
        onclick: function () { M.props = propsOf(M).filter(function (q) { return q !== p; }); if (selectedProp === p.id) selectedProp = null; propChanged(); } });
      var name = el('button', { type: 'button', class: 'propname', text: nm, 'aria-label': 'Select ' + nm, onclick: function () { selectedProp = selectedProp === p.id ? null : p.id; drawMap(); renderPropsCard(); } });
      var pLight = null;
      if (addonMaster('lights') && window.CSAddons) {
        var A0 = window.CSAddons;
        pLight = el('select', { class: 'mapsizesel proplight', 'aria-label': 'Light aura for ' + nm, 'data-prop-light': p.id },
          A0.LIGHT_ORDER.map(function (k) {
            var o = el('option', { value: k === 'off' ? '' : k, text: A0.LIGHT_PRESETS[k].label });
            if ((p.light || '') === (k === 'off' ? '' : k)) o.selected = true;
            return o;
          }));
        pLight.addEventListener('change', function () {
          if (pLight.value) p.light = pLight.value; else delete p.light;
          propChanged();
        });
      }
      return el('div', { class: 'proprow' + (selectedProp === p.id ? ' sel' : ''), 'data-prop': p.id, 'data-key': p.key }, [img, name, ss, pLight, lock, del]);
    });
    kids.push(el('div', { class: 'proplist', id: 'prop-list' }, rows.length ? rows : [el('p', { class: 'phint', id: 'prop-none', text: 'No props on this table yet.' })]));
    if (rows.length) kids.push(el('div', { class: 'maprow' }, [el('button', { type: 'button', class: 'btn alt small danger', id: 'prop-clear', text: 'Remove all props', onclick: function () {
      if (window.confirm('Remove all ' + list.length + ' props from "' + fullName(TBL.sel) + '"?')) { M.props = []; selectedProp = null; propChanged(); } } })]));
    return el('div', { class: 'pcard propscard', id: 'props-card' }, kids);
  }
  function renderPropsCard() {
    var old = document.getElementById('props-card'); if (!old) return;
    var c = propsCard(); if (c) { old.replaceWith(c); setupFolds(); }
  }
  /* v63: Collapsible "Map tools & overlays" card for AoE, Map pins, Freehand drawing, and Ground hazards */
  function addonsToolsCard() {
    if (!TBL || !M || !window.CSAddons) return null;
    var onAoe = addonMaster('aoe'), onPins = addonMaster('pins'), onDraw = addonMaster('draw'), onHaz = addonMaster('hazards');
    var onText = textBoxesOn();   // v94
    if (!(onAoe || onPins || onDraw || onHaz || onText)) return null;
    var A = window.CSAddons;
    var kids = [el('h2', { id: 'addons-tools-title' }, [el('span', { text: 'Map overlays & tools' })])];
    if (onAoe) {
      var aoeList = aoeOf(M);
      var shSel = el('select', { id: 'aoe-shape', class: 'mapsizesel', 'aria-label': 'AoE shape' }, A.AOE_SHAPES.map(function (s) { var o = el('option', { value: s[0], text: s[1] }); if (aoeCfg.shape === s[0]) o.selected = true; return o; }));
      shSel.addEventListener('change', function () { aoeCfg.shape = shSel.value; });
      var ftSel = el('select', { id: 'aoe-size', class: 'mapsizesel', 'aria-label': 'AoE size' }, A.AOE_SIZES.map(function (n) { var o = el('option', { value: String(n), text: n + ' ft' }); if (aoeCfg.ft === n) o.selected = true; return o; }));
      ftSel.addEventListener('change', function () { aoeCfg.ft = Number(ftSel.value); });
      var colSel = el('select', { id: 'aoe-color', class: 'mapsizesel', 'aria-label': 'AoE color' }, Object.keys(A.AOE_COLORS).map(function (k) { var o = el('option', { value: k, text: A.AOE_COLORS[k].label }); if (aoeCfg.color === k) o.selected = true; return o; }));
      colSel.addEventListener('change', function () { aoeCfg.color = colSel.value; });
      kids.push(el('h3', { class: 'fxh', text: 'Spell templates (AoE)' }));
      kids.push(el('div', { class: 'maprow' }, [
        shSel, ftSel, colSel,
        el('button', { type: 'button', class: 'btn alt small' + (mapTool === 'aoe' ? ' on' : ''), id: 'aoe-place', 'aria-pressed': String(mapTool === 'aoe'), text: mapTool === 'aoe' ? 'Placing AoE…' : 'Place template', onclick: function () { mapTool = mapTool === 'aoe' ? 'move' : 'aoe'; renderMapTools(); renderAddonsToolsCard(); } }),
        el('button', { type: 'button', class: 'btn alt small', id: 'aoe-undo', text: 'Undo', disabled: !aoeList.length && !trCanUndo(M, 'aoe'), onclick: function () { trUndoOverlay('aoe', aoeList); } }),
        el('button', { type: 'button', class: 'btn alt small danger', id: 'aoe-clear', text: 'Clear', disabled: !aoeList.length, onclick: function () { M.aoe = []; saveMap(); drawMap(); broadcastMap(); renderAddonsToolsCard(); } })
      ]));
    }
    if (onPins) {
      var pList = pinsOf(M);
      var kSel = el('select', { id: 'pin-kind', class: 'mapsizesel', 'aria-label': 'Pin type' }, A.PIN_ORDER.map(function (k) { var o = el('option', { value: k, text: A.PIN_KINDS[k].label }); if (pinCfg.kind === k) o.selected = true; return o; }));
      kSel.addEventListener('change', function () { pinCfg.kind = kSel.value; });
      var lblIn = el('input', { type: 'text', id: 'pin-label', class: 'mapin', placeholder: 'Pin label (e.g. Party is here)', maxlength: '36', value: pinCfg.label });
      lblIn.addEventListener('input', function () { pinCfg.label = lblIn.value; });
      kids.push(el('h3', { class: 'fxh', text: 'Map pins & party tracker' }));
      kids.push(el('div', { class: 'maprow' }, [
        kSel, lblIn,
        chk('pin-dm-only', 'DM only (hidden from players/table)', pinCfg.dmOnly, function (v) { pinCfg.dmOnly = v; }),
        el('button', { type: 'button', class: 'btn alt small' + (mapTool === 'pin' ? ' on' : ''), id: 'pin-drop', 'aria-pressed': String(mapTool === 'pin'), text: mapTool === 'pin' ? 'Dropping pin…' : 'Drop pin', onclick: function () { mapTool = mapTool === 'pin' ? 'move' : 'pin'; renderMapTools(); renderAddonsToolsCard(); } }),
        pList.length ? el('button', { type: 'button', class: 'btn alt small danger', id: 'pin-clear', text: 'Clear pins', onclick: function () { M.pins = []; saveMap(); drawMap(); broadcastMap(); renderAddonsToolsCard(); } }) : null
      ]));
      if (pList.length) {
        kids.push(el('div', { class: 'pinlist', id: 'pin-list' }, pList.map(function (p) {
          var kd = A.PIN_KINDS[p.kind] || A.PIN_KINDS.note;
          return el('div', { class: 'pinrow', 'data-pin': p.id }, [
            el('span', { class: 'pinrowname', text: kd.glyph + ' ' + (p.label || kd.label) + (p.dmOnly ? ' (DM only)' : '') }),
            el('button', { type: 'button', class: 'btn alt small', text: p.dmOnly ? 'Make public' : 'DM only', onclick: function () { p.dmOnly = !p.dmOnly; saveMap(); drawMap(); broadcastMap(); renderAddonsToolsCard(); } }),
            el('button', { type: 'button', class: 'btn alt small danger', text: 'Delete', onclick: function () { M.pins = pinsOf(M).filter(function (q) { return q !== p; }); saveMap(); drawMap(); broadcastMap(); renderAddonsToolsCard(); } })
          ]);
        })));
      }
    }
    if (onDraw) {
      var stList = strokesOf(M);
      var sws = el('div', { class: 'drawsws', id: 'draw-colors' }, A.DRAW_COLORS.map(function (c) {
        return el('button', { type: 'button', class: 'toksw' + (drawCfg.color === c[1] ? ' on' : ''), 'data-draw-color': c[1], 'aria-label': c[0], title: c[0], style: 'background:' + c[1],
          onclick: function () { drawCfg.color = c[1]; renderAddonsToolsCard(); } });
      }));
      var wSel = el('select', { id: 'draw-width', class: 'mapsizesel', 'aria-label': 'Stroke width' }, [['thin', 'Thin'], ['medium', 'Medium'], ['thick', 'Thick']].map(function (w) { var o = el('option', { value: w[0], text: w[1] }); if (drawCfg.width === w[0]) o.selected = true; return o; }));
      wSel.addEventListener('change', function () { drawCfg.width = wSel.value; });
      kids.push(el('h3', { class: 'fxh', text: 'Freehand drawing & routes' }));
      kids.push(el('div', { class: 'maprow' }, [
        sws, wSel,
        el('button', { type: 'button', class: 'btn alt small' + (mapTool === 'draw' ? ' on' : ''), id: 'draw-toggle', 'aria-pressed': String(mapTool === 'draw'), text: mapTool === 'draw' ? 'Drawing…' : 'Draw', onclick: function () { mapTool = mapTool === 'draw' ? 'move' : 'draw'; renderMapTools(); renderAddonsToolsCard(); } }),
        el('button', { type: 'button', class: 'btn alt small', id: 'draw-undo', text: 'Undo', disabled: !stList.length && !trCanUndo(M, 'strokes'), onclick: function () { trUndoOverlay('strokes', stList); } }),
        el('button', { type: 'button', class: 'btn alt small danger', id: 'draw-clear', text: 'Clear', disabled: !stList.length, onclick: function () { M.strokes = []; saveMap(); drawMap(); broadcastMap(); renderAddonsToolsCard(); } })
      ]));
    }
    if (onHaz) {
      var hList = hazardsOf(M);
      var hkSel = el('select', { id: 'haz-kind', class: 'mapsizesel', 'aria-label': 'Hazard type' }, A.HAZARD_ORDER.map(function (k) { var o = el('option', { value: k, text: A.HAZARD_KINDS[k].label }); if (hazCfg.kind === k) o.selected = true; return o; }));
      hkSel.addEventListener('change', function () { hazCfg.kind = hkSel.value; });
      var hfSel = el('select', { id: 'haz-size', class: 'mapsizesel', 'aria-label': 'Hazard radius' }, A.HAZARD_SIZES.map(function (n) { var o = el('option', { value: String(n), text: n + ' ft' }); if (hazCfg.ft === n) o.selected = true; return o; }));
      hfSel.addEventListener('change', function () { hazCfg.ft = Number(hfSel.value); });
      kids.push(el('h3', { class: 'fxh', text: 'Lingering ground hazards' }));
      kids.push(el('div', { class: 'maprow' }, [
        hkSel, hfSel,
        el('button', { type: 'button', class: 'btn alt small' + (mapTool === 'hazard' ? ' on' : ''), id: 'haz-place', 'aria-pressed': String(mapTool === 'hazard'), text: mapTool === 'hazard' ? 'Placing hazard…' : 'Place hazard', onclick: function () { mapTool = mapTool === 'hazard' ? 'move' : 'hazard'; renderMapTools(); renderAddonsToolsCard(); } }),
        el('button', { type: 'button', class: 'btn alt small', id: 'haz-undo', text: 'Undo', disabled: !hList.length && !trCanUndo(M, 'hazards'), onclick: function () { trUndoOverlay('hazards', hList); } }),
        el('button', { type: 'button', class: 'btn alt small danger', id: 'haz-clear', text: 'Clear', disabled: !hList.length, onclick: function () { M.hazards = []; saveMap(); drawMap(); broadcastMap(); renderAddonsToolsCard(); } })
      ]));
    }
    /* v91: each overlay/tool sits in its own outlined tile, like the monsters in Tokens. */
    var root = kids[0], tiles = [], tile = null;
    kids.slice(1).forEach(function (k) {
      if (!k) return;
      if (k.tagName === 'H3') {
        var def = ADDON_TILES.filter(function (d) { return k.textContent.indexOf(d.name) === 0; })[0];
        if (def) {
          var n = addonTileCount(M, def);
          var badge = el('span', { class: 'addonscount', text: n ? String(n) : '', hidden: !n });
          badge.setAttribute('role', 'img');
          badge.setAttribute('aria-label', n + ' on this map');
          badge.title = n + ' on this map';
          k.replaceChildren(el('span', { class: 'addonsicon', 'aria-hidden': 'true', text: def.icon }),
            el('span', { class: 'addonsname', text: def.name }), badge);
          var active = mapTool === def.tool;
          tile = el('div', { class: 'addonstile' + (active ? ' on' : ''), role: 'group', 'aria-label': def.name, 'data-addon': def.tool }, [k]);
          k.addEventListener('click', function () { var b = document.getElementById(def.button); if (b) b.click(); });
          tiles.push(tile);
          return;
        }
      }
      if (tile) tile.append(k);
    });
    if (onText) tiles.push(tbTile());   // v94
    var card = el('div', { class: 'pcard addonstoolscard', id: 'map-addons-tools-card', 'data-display': String(editDisp) },
      [root, el('div', { class: 'addonstiles' }, tiles)]);
    card._addonMap = M;
    card._addonData = addonData(M);
    card._addonTool = mapTool;
    return card;
  }
  var ADDON_TILES = [
    { tool: 'aoe', key: 'aoe', name: 'Spell templates (AoE)', button: 'aoe-place', icon: '🔥' },
    { tool: 'pin', key: 'pins', name: 'Map pins & party tracker', button: 'pin-drop', icon: '📍' },
    { tool: 'draw', key: 'strokes', name: 'Freehand drawing & routes', button: 'draw-toggle', icon: '✏️' },
    { tool: 'hazard', key: 'hazards', name: 'Lingering ground hazards', button: 'haz-place', icon: '✨' }
  ];
  function addonTileCount(m, d) { return m && Array.isArray(m[d.key]) ? m[d.key].length : 0; }
  function addonData(m) {
    if (!m) return '';
    return JSON.stringify(ADDON_TILES.map(function (d) { return Array.isArray(m[d.key]) ? m[d.key] : []; }));
  }
  function renderAddonsToolsCard() {
    var old = document.getElementById('map-addons-tools-card'); if (!old) return;
    var c = addonsToolsCard(); if (c) { old.replaceWith(c); setupFolds(); }
  }
  /* Update counts in place without interrupting someone typing a pin label.
     Deferred until the current operation ends, because AI DM and sync code briefly swap to the other table. */
  var addonSyncQueued = false;
  function queueAddonToolsSync() {
    if (addonSyncQueued) return;
    addonSyncQueued = true;
    Promise.resolve().then(function () {
      addonSyncQueued = false;
      var card = document.getElementById('map-addons-tools-card');
      if (!card || !M || !TBL) return;
      var data = addonData(M);
      var tbTileEl = card.querySelector('.tbaddontile');   // v94
      var tbStale = textBoxesOn() ? (!tbTileEl || tbTileEl._tbMap !== M || tbTileEl._tbData !== tbData(M) || tbTileEl._tbTool !== mapTool) : !!tbTileEl;
      if (tbStale || card._addonMap !== M || card._addonData !== data || card._addonTool !== mapTool || card.getAttribute('data-display') !== String(editDisp)) {
        var focused = document.activeElement;
        var fid = focused && card.contains(focused) ? focused.id : '';
        var start = null, end = null;
        if (fid === 'pin-label' || fid === 'tb-text' || fid === 'tb-preset-name') { try { start = focused.selectionStart; end = focused.selectionEnd; } catch (e) { /* ignore */ } }
        renderAddonsToolsCard();
        if (fid) {
          var next = document.getElementById(fid);
          if (next && !next.disabled) {
            next.focus({ preventScroll: true });
            if ((fid === 'pin-label' || fid === 'tb-text' || fid === 'tb-preset-name') && start != null) { try { next.setSelectionRange(start, end); } catch (e) { /* ignore */ } }
          }
        }
      }
    });
  }

  function renderMapTab() {
    var box = document.getElementById('dm-map'); if (!box || !M) return;
    trClose();
    boardRescue();   // v65: move the Table backup card back out before #dm-map is rebuilt
    var file = el('input', { type: 'file', id: 'map-file', accept: 'image/*', hidden: true, onchange: function (e) { pickMap(e.target.files && e.target.files[0]); e.target.value = ''; } });
    mapCanvas = el('canvas', { id: 'map-canvas', 'aria-label': 'Table map' });
    mapBox = el('div', { class: 'mapbox', id: 'map-box' }, [mapCanvas]);
    mapCanvas.addEventListener('pointerdown', onDown); mapCanvas.addEventListener('pointermove', onMove);
    mapCanvas.addEventListener('pointerup', onUp); mapCanvas.addEventListener('pointercancel', onUp);
    mapCanvas.addEventListener('wheel', zmWheel, { passive: false });   // v96
    noSelectMap(mapCanvas);   // v53
    box.replaceChildren.apply(box, [tableSwitcher()].concat([
      el('div', { class: 'pcard mapcard' }, [
        el('div', { class: 'maprow' }, [
          el('button', { type: 'button', class: 'btn small', id: 'map-pick', text: M.img ? 'Change map image' : 'Choose map image', onclick: function () { file.click(); } }), file,
          maplibMaster() ? el('button', { type: 'button', class: 'btn alt small', id: 'map-lib-btn', text: 'Map library…', onclick: openMapLibrary }) : null,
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
        el('div', { id: 'map-tools', class: 'maptools' }),
        el('div', { id: 'zm-slot' })
      ]),
      el('div', { class: 'pcard' }, [
        el('div', { class: 'helphd' }, [el('h2', { text: 'Tokens' }), el('a', { class: 'helpq', id: 'help-tokens', href: 'help.html#map-tokens', 'aria-label': 'Help: Map & tokens', title: 'Help', text: '?' })]),
        npcAddRow(),
        minisMaster() ? monsterAddRow() : null,
        el('div', { id: 'map-tokens', class: 'maptokens' }),
        ghostsOn() ? el('div', { class: 'maprow ghostrow' }, [el('button', { type: 'button', class: 'btn alt small', id: 'map-clear-ghosts', text: 'Clear all ghosts' + (ghostCount() ? ' (' + ghostCount() + ')' : ''), disabled: !ghostCount(),
          onclick: function () { if (window.confirm('Remove all ghost tokens from every table?')) { clearGhosts(); toast('Ghosts cleared'); } } })]) : null,
        el('p', { class: 'phint', text: 'Drag tokens on the map with "Move tokens" selected. "Hide" keeps a token off players\' screens even outside fog.' })]),
      addonsToolsCard(),
      fxCard(),
      propsCard(),
      el('div', { class: 'pcard' }, [
        el('h2', { text: T2_ON ? 'Table 1 display' : 'Table display' }),
        el('p', { class: 'mmsg', text: 'Show the map on a tablet or TV in the middle of the table. Open this address there and enter the join code:' }),
        el('p', { class: 'mapurl', id: 'map-display-url', text: location.href.replace(/dm\.html.*$/, '').replace(/[?#].*$/, '') + 'table.html' }),
        T2_ON ? el('h2', { class: 't2urlhd', text: 'Table 2 display' }) : null,
        T2_ON ? el('p', { class: 'mmsg', text: 'A second display computer. Open this address there and enter the same join code. Table 2 has its own four screens, chosen with the Table 1 / Table 2 picker at the top of this page:' }) : null,
        T2_ON ? el('p', { class: 'mapurl', id: 'map-display-url-2', text: t2Url() }) : null,
        session && session.code ? el('button', { type: 'button', class: 'btn alt small', id: 'map-display-open', text: T2_ON ? 'Open Table ' + editDisp + ' display here' : 'Open table display here', onclick: openLocalDisplay }) : null, el('p', { class: 'phint', text: 'Shows the display full screen in this tab, so the session keeps running. For a separate tablet or TV, use the address above.' })]),
      el('div', { class: 'pcard', id: 'map-clear-card' }, [
        el('h2', { text: 'Clear this table' }),
        el('p', { class: 'phint', text: 'Removes the NPC tokens and fog from "' + fullName(TBL.sel) + '" only. Players stay where they are.' }),
        el('button', { type: 'button', class: 'btn alt small danger', id: 'map-clear-table', text: 'Clear this table\u2026', onclick: clearDialog })])
    ]));
    renderMapTools(); renderTokenList(); drawMap();
    refreshAnyChips();   // v55
    setupFolds();   // v51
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

  /* =====================================================================
     v34: "Keep ghost tokens" (Settings, off by default). When on, a player who disconnects, leaves or
     times out leaves their token (and their brought familiar's token) where it is, marked as a ghost.
     The same character (same sheet id) reclaims it on rejoin. DM Remove / kick still deletes the token. */
  function ghostsOn() { return settings().ghosts === true; }
  function ghostFor(sid) {
    if (T2_ON && editDisp !== 1) { onDisp(1, function () { ghostFor(sid); }); return; }   // v89
    if (!M || !sid || !ghostsOn()) return;
    var changed = false;
    TBL.tables.forEach(function (TB) { TB.tokens.forEach(function (t) {
      if (t.kind === 'pc' && (t.sheetId === sid || (t.fam && t.ownerId === sid)) && !t.ghost) { t.ghost = true; t.online = false; delete t.goneAt; changed = true; }
    }); });
    if (changed) saveMap();
  }
  function clearGhosts() {
    if (!TBL) return;
    var ids = {};
    TBL.tables.forEach(function (TB) { TB.tokens.forEach(function (t) { if (t.ghost && t.sheetId) ids[t.sheetId] = true; }); TB.tokens = TB.tokens.filter(function (t) { return !t.ghost; }); });
    Object.keys(ids).forEach(function (sid) {
      var still = TBL.tables.some(function (TB) { return TB.tokens.some(function (t) { return t.kind === 'pc' && t.sheetId === sid; }); });
      if (!still) { delete TBL.where[sid]; delete TBL.spots[sid]; }
    });
    saveMap(); refreshAll();
  }
  function ghostCount() { var n = 0; if (TBL) TBL.tables.forEach(function (TB) { TB.tokens.forEach(function (t) { if (t.ghost) n++; }); }); return n; }
  function removeTokenFor(sid) {
    if (T2_ON && editDisp !== 1) { onDisp(1, function () { removeTokenFor(sid); }); return; }   // v89
    if (!M || !sid) return;
    var changed = false;
    TBL.tables.forEach(function (TB) {
      var n = TB.tokens.length;
      TB.tokens = TB.tokens.filter(function (t) { return !(t.kind === 'pc' && t.sheetId === sid); });
      if (TB.tokens.length !== n) changed = true;
    });
    if (TBL.where[sid] !== undefined) { delete TBL.where[sid]; changed = true; }
    if (TBL.spots[sid]) { delete TBL.spots[sid]; changed = true; }
    TBL.tables.forEach(function (TB) {
      var n = TB.tokens.length;
      TB.tokens = TB.tokens.filter(function (t) { return !(t.kind === 'pc' && t.fam && t.ownerId === sid); });
      if (TB.tokens.length !== n) changed = true;
    });
    if (changed) saveMap();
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
    if (MAP_ON && M) { syncTokens(); renderTokenList(); renderTabCounts(); drawMap(); broadcastMap(); }
  }


  /* =====================================================================
     v31: a player can bring a linked familiar. It rides on the owner's connection as
     summary.familiar and gets its own token keyed by the familiar's sheet id. */
  function cleanFam(f) {
    if (!f || typeof f !== 'object' || typeof f.id !== 'string' || !f.id) return null;
    return { id: String(f.id).slice(0, 64), name: String(f.name || 'Familiar').slice(0, 60), hp: f.hp != null ? String(f.hp).slice(0, 12) : '',
      hpMax: f.hpMax != null ? String(f.hpMax).slice(0, 12) : '', ac: f.ac != null ? String(f.ac).slice(0, 12) : '',
      portrait: typeof f.portrait === 'string' && /^data:image\//.test(f.portrait) ? f.portrait : '',
      ftype: typeof f.ftype === 'string' ? f.ftype.slice(0, 40) : '', mini: typeof f.mini === 'string' && /^(?:fam-[a-z-]{1,24}|imp|quasit|sprite|skeleton)$/.test(f.mini) ? f.mini : '' };
  }
  function noteFamiliar(p, s) {
    if (!p) return;
    var f = s && typeof s === 'object' ? cleanFam(s.familiar) : null;
    if (!f) p.famOff = null;                       // player stopped bringing it: a later bring is allowed again
    p.fam = f && p.famOff !== f.id ? f : null;     // the DM removed this familiar on its own
  }
  function famOf(p) { return p && !isViewer(p) && p.summary && p.fam ? p.fam : null; }
  // v35: true when the connected owner explicitly is not bringing this familiar (stopped bringing it,
  // or the DM removed it). Unknown owners count as stopped, so old behaviour is kept.
  function ownerStoppedFam(oid, fid) {
    if (!session) return true;
    var found = false, stopped = true;
    Object.keys(session.peers).forEach(function (pid) {
      var p = session.peers[pid];
      if (isViewer(p) || sheetOf(p) !== oid) return;
      found = true;
      var fm = famOf(p);
      if (fm && fm.id === fid) stopped = false;
      else if (p.famOff === fid) stopped = true;
      else if (p.summary && !cleanFam(p.summary.familiar)) stopped = true;
      else stopped = false;   // summary not received yet
    });
    return !found || stopped;
  }
  function syncFamToken(p, pid, fm) {
    if (!fm) return false;
    var changed = false, fid = fm.id;
    var ti = tableOfSheet(fid), TB = TBL.tables[ti];
    var mine = findPc(fid).filter(function (x) { return x.i === ti; })[0];
    findPc(fid).forEach(function (x) { if (x.i !== ti) { x.T.tokens = x.T.tokens.filter(function (q) { return q !== x.t; }); changed = true; } });
    var t = mine ? mine.t : null;
    if (!t) { t = newPcToken(TB, fid); changed = true; }
    if (!t.fam) { t.fam = true; changed = true; }
    if (t.ghost) { delete t.ghost; changed = true; }   // v34: brought again -> reclaim the familiar ghost
    var oid = sheetOf(p); if (t.ownerId !== oid) { t.ownerId = oid; changed = true; }
    if (t.peerId !== pid) { t.peerId = pid; changed = true; }
    var on = !isDisconnected(p); if (!!t.online !== on || t.online === undefined) { t.online = on; changed = true; }
    if (t.name !== fm.name) { t.name = fm.name; changed = true; }
    if ((t.portrait || '') !== fm.portrait) { t.portrait = fm.portrait; changed = true; }
    if (syncMiniFromSummary(t, fm, true)) changed = true;   // v46
    return changed;
  }
  function ownerPeerOfFam(fid) {
    if (!session) return null;
    var out = null;
    Object.keys(session.peers).forEach(function (pid) { var p = session.peers[pid]; if (!out && p.fam && p.fam.id === fid) out = pid; });
    return out;
  }
  function removeFamiliar(fid) {
    var pid = ownerPeerOfFam(fid);
    if (pid) { var p = session.peers[pid]; p.famOff = fid; p.fam = null; try { p.send({ type: 'famremoved', id: fid }); } catch (e) { /* ignore */ } }
    removeTokenFor(fid);
    refreshAll();
  }
  function famSubCard(pid, p) {
    var fm = famOf(p); if (!fm) return null;
    var img = fm.portrait ? el('img', { class: 'dmportrait dmfamportrait', src: fm.portrait, alt: '' }) : el('div', { class: 'dmportrait dmfamportrait none', 'aria-hidden': 'true', text: (fm.name || '?').slice(0, 1) });
    var hp = (fm.hp !== '' ? fm.hp : '?') + ' / ' + (fm.hpMax !== '' ? fm.hpMax : '?');
    return el('div', { class: 'dmfam', 'data-fam': fm.id }, [
      img,
      el('div', { class: 'dmfamname' }, [el('b', { text: '\ud83d\udc26 ' + fm.name }), el('span', { class: 'dmfamstats', text: 'HP ' + hp + ' \u00b7 AC ' + (fm.ac !== '' ? fm.ac : '\u2014') })]),
      MAP_ON && TBL ? withDisp(1, function () { return tablePicker(fm.id, fm.name, 'fampick'); }) : null,
      el('button', { type: 'button', class: 'btn alt small danger dmremove famremove', text: 'Remove', 'aria-label': 'Remove ' + fm.name + ' from the table',
        onclick: function () { if (window.confirm('Remove ' + fm.name + ' from the table? The player can bring it again.')) { removeFamiliar(fm.id); toast('Removed ' + fm.name); } } })]);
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
    if (resetting) {   // v27: also drop peers re-adopted from a late message, so no token comes back
      if (session.peers[pid]) { try { session.peers[pid].close(); } catch (e) { /* ignore */ } delete session.peers[pid]; }
      return;
    }
    if (d.type === 'leave') {
      // left on purpose: remove right away, token too
      var sid = sheetOf(p);
      if (sid) { if (ghostsOn()) ghostFor(sid); else removeTokenFor(sid); }
      setTimeout(refreshAll, 0);
      return;
    }
    if (p) { p.lastSeen = now(); p.linkDown = false; }
    if (d.type === 'viewer' && p) { p.vid = String(d.vid || ''); p.display = Number(d.display) === 2 ? 2 : 1; }   // v89: Table 2 displays say display: 2
    if (d.type === 'summary' && p) noteFamiliar(p, d.s);
    if (d.type === 'summary' || d.type === 'hello' || d.type === 'viewer') dedupe(pid, p);
    if (d.type === 'ping') { if (MAP_ON && M && p && !isViewer(p) && p.summary) { /* heartbeat only */ } }
  }

  /* periodic ghost check */
  var ghostTimer = null, lastSig = '';
  function ghostCheck() {
    if (T2_ON && editDisp !== 1) { onDisp(1, ghostCheck); return; }   // v89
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
        if (sid) { if (ghostsOn()) ghostFor(sid); else removeTokenFor(sid); }
        changed = true;
      }
    });
    // tokens of characters that are not connected (e.g. left before a DM reload): remove after the same delay
    if (MAP_ON && M) {
      var live = {};
      Object.keys(session.peers).forEach(function (pid) { var s = sheetOf(session.peers[pid]); if (s) live[s] = true; var fm = famOf(session.peers[pid]); if (fm) live[fm.id] = true; });
      TBL.tables.forEach(function (TB) {
        var before = TB.tokens.length;
        var madeGhost = false;
        TB.tokens = TB.tokens.filter(function (t) {
          if (t.kind === 'pc' && t.fam && t.ownerId && live[t.ownerId]) { delete t.goneAt; return true; }
          if (t.kind !== 'pc' || live[t.sheetId]) { if (t.kind === 'pc') delete t.goneAt; return true; }
          if (t.ghost) return ghostsOn();   // v34: ghosts stay (until reclaimed, removed by the DM or cleared)
          if (!t.goneAt) { t.goneAt = now(); return true; }
          if (now() - t.goneAt < REMOVE_MS) return true;
          if (ghostsOn() && t.kind === 'pc') { t.ghost = true; t.online = false; delete t.goneAt; madeGhost = true; return true; }   // v34
          return false;
        });
        if (madeGhost) saveMap();
        if (TB.tokens.length !== before) { changed = true; saveMap(); }
      });
    }
    var sig = session ? Object.keys(session.peers).map(function (pid) { return pid + (isDisconnected(session.peers[pid]) ? 'd' : 'c'); }).join(',') : '';
    if (changed || sig !== lastSig) { lastSig = sig; refreshAll(); }
  }
  function startGhostTimer() { clearInterval(ghostTimer); ghostTimer = setInterval(ghostCheck, GHOST_FAST ? 500 : 3000); }

  /* screens list */
  function renderScreens() {
    if (MAP_ON && TBL) renderNow();
    var box = document.getElementById('dm-screens'); if (!box || !session) return;
    var ids = Object.keys(session.peers).filter(function (id) { return isViewer(session.peers[id]); });
    var wrap = document.getElementById('dm-screens-card'); if (wrap) wrap.hidden = false;
    if (!ids.length) { box.replaceChildren(el('p', { class: 'phint', id: 'dm-screens-empty', text: 'No table displays connected.' })); return; }
    var cnt = { 1: 0, 2: 0 };
    box.replaceChildren.apply(box, ids.map(function (id, i) {
      var p = session.peers[id], dc = isDisconnected(p), dg = dispForPeer(p);
      cnt[dg]++;
      var nm = T2_ON ? 'Table ' + dg + ' display' + (cnt[dg] > 1 ? ' ' + cnt[dg] : '') : 'Table display ' + (i + 1);
      return el('div', { class: 'dmscreen' + (dc ? ' dc' : ''), 'data-peer': id, 'data-disp': String(dg) }, [
        el('span', { class: 'dmscreenname', text: nm }),
        dc ? el('span', { class: 'dcbadge', text: 'Disconnected' }) : el('span', { class: 'tableind ok', text: 'Connected' }),
        MAP_ON && TBL ? withDisp(dg, function () { return screenPicker(id, i); }) : null,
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
    var dlg = el('div', { class: 'dmoverlay', id: 'dm-reset-dlg', role: 'dialog', 'aria-modal': 'true', 'aria-label': MAP_ON ? 'Reset all tables' : 'Reset table' }, [
      el('div', { class: 'dmoverlaybox pcard' }, [
        el('h2', { text: MAP_ON ? 'Reset all tables?' : 'Reset table?' }),
        el('p', { class: 'mmsg', text: (MAP_ON ? 'Resets all four tables. ' : '') + 'Removes every player and table display, all character and NPC tokens, and the fog. Everyone connected is told. Players can rejoin with the code.' }),
        keepRow,
        el('button', { class: 'btn', id: 'reset-same', text: 'Reset and keep the code ' + (session.code || ''), onclick: function () { close(); resetTable(keep.checked, false); } }),
        el('button', { class: 'btn alt', id: 'reset-new', text: 'Reset and start a new code', onclick: function () { close(); resetTable(keep.checked, true); } }),
        el('button', { class: 'btn alt', id: 'reset-cancel', text: 'Cancel', onclick: close })])]);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
    document.body.append(dlg);
  }
  function clearOneTable(TB, keepImg) {
    var img = keepImg ? TB.img : '', imgId = keepImg ? TB.imgId : '', w = keepImg ? TB.w : 4, h = keepImg ? TB.h : 3;
    var grid = TB.grid, cols = TB.cols, allow = TB.allowMove, name = TB.name;
    var d = defaultMap();
    Object.keys(d).forEach(function (k) { TB[k] = d[k]; });
    TB.name = name;
    TB.img = img; TB.imgId = imgId; TB.w = w; TB.h = h; TB.grid = grid; TB.cols = cols; TB.allowMove = allow;
    if (propsMaster()) TB.props = [];   // v52: "Clear this table" also removes its props (kept while the Map props switch is off)
    var rows = window.CSMap.fogRows(48, h / w * 48);
    TB.fog = { cols: 48, rows: rows, cells: window.CSMap.newFog(48, rows, 0) };
  }
  function clearSavedMapState(keepImg) {
    if (!MAP_ON || !M) return Promise.resolve();
    TBL.tables.forEach(function (TB) { clearOneTable(TB, keepImg); });
    TBL.where = {}; TBL.spots = {}; TBL.screens = {}; TBL.show = 0; TBL.sel = 0; M = TBL.tables[0];
    if (T2_ON && T2PARK && T2PARK.TBL) withDisp(editDisp === 2 ? 1 : 2, function () {   // v89: reset clears Table 2's screens too
      TBL.tables.forEach(function (TB) { clearOneTable(TB, keepImg); });
      TBL.where = {}; TBL.spots = {}; TBL.screens = {}; TBL.show = 0; TBL.sel = 0; M = TBL.tables[0];
    });
    monsterN = 0;
    clearTimeout(saveT);
    flushMaps();
    return Promise.resolve();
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
        closeLocalDisplay();
        render(); refreshAll();
        toast(newCode ? 'Table reset. New join code.' : 'Table reset. Same join code.');
      }, 250);
    });
  }
  function resetBtn() { return el('button', { class: 'btn alt', id: 'dm-reset', text: MAP_ON ? 'Reset all tables' : 'Reset table', onclick: resetDialog }); }
  /* =====================================================================
     v27: four tables (maps). Main + Table 2..4, each with its own map, grid, fog, tokens and settings.
     Players start on Main; the DM moves them. Each player and display only receives its own table. */
  var TBL = null;
  var DEFAULT_NAMES = ['Screen 1', 'Screen 2', 'Screen 3', 'Screen 4'];
  var OLD_DEFAULT_NAMES = ['Main', 'Table 2', 'Table 3', 'Table 4'];
  // v90: rename only old default slot names, once. Custom names stay as they are.
  function needsScreenMigration(m) { return !!(m && typeof m === 'object' && m.screenNames !== 90); }
  function migrateScreenName(name) {
    var old = OLD_DEFAULT_NAMES.indexOf(name);
    return old >= 0 ? DEFAULT_NAMES[old] : name;
  }
  function migrateArchiveNames(a) {
    if (a && typeof a === 'object') Object.keys(a).forEach(function (k) {
      if (a[k] && typeof a[k] === 'object' && typeof a[k].name === 'string') a[k].name = migrateScreenName(a[k].name);
    });
  }
  /* =====================================================================
     v89: Table 2. A second display-only computer (table.html?table=2) with its own independent set of four screens
     (map slots), controlled from this same DM screen through the Table 1 / Table 2 picker. Off by default
     (Settings > Table & DM > Table 2). Table 1 keeps the original bundle ('dm'); Table 2 is saved as 'dm2'.
     TBL / M always point at the display being edited; the other display's bundle is parked in T2PARK. */
  var T2_ON = settings().table2 === true;
  var M2KEY = 'dm2';
  var editDisp = 1;
  var T2PARK = null;   // { TBL, M, ld }
  function dispForPeer(p) { return T2_ON && p && isViewer(p) && Number(p.display) === 2 ? 2 : 1; }
  function swapDisp(n) {
    if (!T2_ON || !T2PARK || !T2PARK.TBL || n === editDisp) return false;
    var t = TBL, m = M, ld = ldIdx;
    TBL = T2PARK.TBL; M = T2PARK.M; ldIdx = T2PARK.ld;
    T2PARK = { TBL: t, M: m, ld: ld };
    editDisp = n;
    if (TBL && (!M || TBL.tables.indexOf(M) < 0)) M = TBL.tables[TBL.sel] || TBL.tables[0];
    return true;
  }
  function withDisp(n, fn) {
    var prev = editDisp;
    var did = swapDisp(n);
    try { return fn(); }
    finally { if (did) swapDisp(prev); }
  }
  function onDisp(n, fn) {   // run fn in display n's context, then redraw the edited display if it was swapped away
    if (!T2_ON || !T2PARK || editDisp === n) return fn();
    var r = withDisp(n, fn);
    try { if (dmTab === 'map') drawMap(); drawLocalDisplay(); } catch (e) { /* ignore */ }
    return r;
  }
  function setEditDisp(n) {
    n = n === 2 ? 2 : 1;
    if (!T2_ON || n === editDisp) return;
    swapDisp(n);
    selectedTok = null; selectedProp = null; drag = null;
    try { sessionStorage.setItem('cs-dm-edit-disp', String(n)); } catch (e) { /* ignore */ }
    render();
    toast('Editing Table ' + n + ' (its own four screens)');
  }
  function dispPicker() {
    if (!T2_ON || !session) return null;
    var kids = [el('span', { class: 't2picklbl', text: 'Controlling' })];
    [1, 2].forEach(function (n) {
      kids.push(el('button', { type: 'button', role: 'tab', class: 't2pickbtn' + (editDisp === n ? ' on' : ''), id: 'dm-disp-' + n, 'aria-selected': editDisp === n ? 'true' : 'false',
        text: 'Table ' + n, onclick: function () { setEditDisp(n); } }));
    });
    kids.push(el('span', { class: 'phint t2pickhint', text: editDisp === 2 ? 'Editing Table 2’s own four screens. Players stay on Table 1.' : 'Editing Table 1’s four screens (players and the AI DM use Table 1).' }));
    return el('div', { class: 't2pick', id: 'dm-disp-pick', role: 'tablist', 'aria-label': 'Which table display to control' }, kids);
  }
  function t2Url() { return location.href.replace(/dm\.html.*$/, '').replace(/[?#].*$/, '') + 'table.html?table=2'; }

  function loadBundle(m) {
    var b = { v: 2, sel: 0, tables: [], where: {}, spots: {}, screens: {}, pcolors: {}, mapArchive: {} };
    var multi = !!(m && m.v === 2 && Array.isArray(m.tables));
    var src = multi ? m.tables : [m];   // v26 saved a single map: it becomes Main
    for (var i = 0; i < 4; i++) {
      var s = src[i], d = fixMap(s);
      d.name = s && typeof s.name === 'string' && s.name.trim() ? s.name.trim().slice(0, 24) : DEFAULT_NAMES[i];
      if (needsScreenMigration(m)) d.name = migrateScreenName(d.name);
      d.minis = cleanMinis(s && s.minis);   // v44: missing (older saves) = off
      d.ping = cleanPing(s && s.ping);   // v51
      d.props = window.CSMap.cleanProps ? window.CSMap.cleanProps(s && s.props) : [];   // v52
      d.aoe = window.CSAddons ? window.CSAddons.cleanAoe(s && s.aoe) : [];   // v63
      d.pins = window.CSAddons ? window.CSAddons.cleanPins(s && s.pins) : [];   // v63
      d.strokes = window.CSAddons ? window.CSAddons.cleanStrokes(s && s.strokes) : [];   // v63
      d.hazards = window.CSAddons ? window.CSAddons.cleanHazards(s && s.hazards) : [];   // v63
      d.texts = window.CSAddons && window.CSAddons.cleanTexts ? window.CSAddons.cleanTexts(s && s.texts) : [];   // v94
      if (s && s.view && window.CSMap && window.CSMap.cleanView) { var zv = window.CSMap.cleanView(s.view); if (zv.z > 1) d.view = zv; }   // v96
      b.tables.push(d);
    }
    if (multi) {
      if (m.sel >= 0 && m.sel < 4) b.sel = m.sel;
      if (m.where && typeof m.where === 'object') b.where = m.where;
      if (m.spots && typeof m.spots === 'object') b.spots = m.spots;
      if (m.screens && typeof m.screens === 'object') b.screens = m.screens;
      if (m.mapArchive && typeof m.mapArchive === 'object') {
        b.mapArchive = m.mapArchive;
        if (needsScreenMigration(m)) migrateArchiveNames(b.mapArchive);
      }
    }
    if (m && m.pcolors && typeof m.pcolors === 'object') Object.keys(m.pcolors).forEach(function (k) { if (window.CSMap.validColor(m.pcolors[k])) b.pcolors[k] = m.pcolors[k]; });
    if (multi) {
      if (m.show >= 0 && m.show < 4) b.show = m.show;   // v29: table the displays show by default
    }
    if (window.CSFx) {
      // v42: add-ons per table. v41 saved one global fx: copy it to every table that has none of its own.
      var legacy = m && m.fx && typeof m.fx === 'object' ? window.CSFx.clean(m.fx) : null;
      for (var j = 0; j < 4; j++) {
        var tj = multi ? src[j] : (j === 0 ? m : null);
        if (tj && tj.fx && typeof tj.fx === 'object') b.tables[j].fx = window.CSFx.clean(tj.fx);
        else if (legacy) b.tables[j].fx = JSON.parse(JSON.stringify(legacy));
        else b.tables[j].fx = window.CSFx.clean(null);
      }
      if (legacy) b.legacyFx = legacy;   // v41 file: its on flags were the master switches
      if (!legacy && !b.tables.some(function (T, j) { var tj = multi ? src[j] : (j === 0 ? m : null); return tj && tj.fx && typeof tj.fx === 'object'; })) {
        // saved before v42 and never saved add-on settings: a master switch that is on meant the add-on showed on every table
        var mst = fxMasters();
        if (m && mst.clouds) b.tables.forEach(function (T) { T.fx.clouds.on = true; });
        if (m && mst.birds) b.tables.forEach(function (T) { T.fx.birds.on = true; });
      }
    }
    return b;
  }
  function fxStoreSettings(F) {
    try { var st = settings(); st.clouds = !!(F && F.clouds && F.clouds.on); st.birds = !!(F && F.birds && F.birds.on); localStorage.setItem('cs-settings', JSON.stringify(st)); } catch (e) { /* ignore */ }
  }
  function bundle() {
    // tables[0] (Main) is also mirrored at the top level
    var o = { v: 2, screenNames: 90, sel: TBL.sel, tables: TBL.tables, where: TBL.where, spots: TBL.spots, screens: TBL.screens, show: showDefault(), pcolors: TBL.pcolors || {}, mapArchive: TBL.mapArchive || {} };
    var main = TBL.tables[0];
    ['img', 'imgId', 'w', 'h', 'grid', 'cols', 'allowMove', 'tokens', 'fogOn', 'fog'].forEach(function (k) { o[k] = main[k]; });
    return o;
  }
  function okIdx(i) { i = Number(i); return i >= 0 && i < 4 && i === Math.floor(i) ? i : 0; }
  function tableName(i) { return TBL && TBL.tables[i] ? TBL.tables[i].name : DEFAULT_NAMES[i] || ''; }
  function fullName(i) { return T2_ON ? 'Table ' + editDisp + ' · ' + tableName(i) : tableName(i); }
  function tableOfSheet(sid) { if (!TBL || !sid) return 0; var i = TBL.where[sid]; return i === undefined ? 0 : okIdx(i); }
  function screenKey(p, pid) { return p && p.vid ? 'v:' + p.vid : 'p:' + pid; }
  function tableForPeer(p, pid) {
    if (!TBL || !p) return 0;
    if (isViewer(p)) {
      var k = screenKey(p, pid), i = TBL.screens[k];
      if (i === undefined && p.vid) i = TBL.screens['p:' + pid];
      if (i === undefined) return showDefault();   // v29: a display with no pick of its own shows the "Currently displaying" table
      return okIdx(i);
    }
    return tableOfSheet(sheetOf(p));
  }
  function findPc(sid) {
    var out = [];
    if (!TBL) return out;
    TBL.tables.forEach(function (T, i) { T.tokens.forEach(function (t) { if (t.kind === 'pc' && t.sheetId === sid) out.push({ i: i, T: T, t: t }); }); });
    return out;
  }
  function defaultSpot(T) { var n = T.tokens.filter(function (x) { return x.kind === 'pc'; }).length; return { x: 0.08 + (n % 6) * 0.07, y: 0.9 }; }
  function newPcToken(T, sid) {
    var ti = TBL.tables.indexOf(T);
    var sp = TBL.spots[sid] && TBL.spots[sid][ti];
    var d = sp || defaultSpot(T);
    var t = { id: 'pc-' + sid, kind: 'pc', sheetId: sid, x: d.x, y: d.y, name: '', portrait: '' };
    T.tokens.push(t); return t;
  }
  function moveSheetTo(sid, to) {
    if (!TBL || !sid) return;
    to = okIdx(to);
    var found = findPc(sid);
    var tok = null;
    found.forEach(function (f) {
      if (!TBL.spots[sid]) TBL.spots[sid] = {};
      TBL.spots[sid][f.i] = { x: f.t.x, y: f.t.y };
      if (!tok) tok = f.t;
      f.T.tokens = f.T.tokens.filter(function (x) { return x !== f.t; });
    });
    if (to === 0) delete TBL.where[sid]; else TBL.where[sid] = to;
    if (tok) {
      var T = TBL.tables[to], sp = TBL.spots[sid] && TBL.spots[sid][to];
      var d = sp || defaultSpot(T);
      tok.x = d.x; tok.y = d.y;
      T.tokens.push(tok);
    }
    saveMap();
    refreshAll();
    if (session) Object.keys(session.peers).forEach(function (pid) { if (sheetOf(session.peers[pid]) === sid) { session.peers[pid].mapImg = null; sendMapTo(pid); } });
  }
  function tableOptions(cur) {
    return [0, 1, 2, 3].map(function (i) { var o = el('option', { value: String(i), text: fullName(i) }); if (i === cur) o.selected = true; return o; });
  }
  function tablePicker(sid, name, cls) {
    var s = el('select', { class: 'dmtpick ' + (cls || ''), 'data-sheet': sid, 'aria-label': 'Table for ' + name, title: 'Which table ' + name + ' is on' }, tableOptions(tableOfSheet(sid)));
    s.addEventListener('change', function () { var to = okIdx(s.value); var nm = ''; withDisp(1, function () { moveSheetTo(sid, to); nm = fullName(to); }); toast(name + ' moved to ' + nm); });
    s.addEventListener('click', function (e) { e.stopPropagation(); });
    return el('label', { class: 'dmtpickwrap' }, [el('span', { class: 'dmtpicklbl', text: 'Table' }), s]);
  }
  function screenPicker(pid, i) {
    var p = session.peers[pid], cur = tableForPeer(p, pid);
    var dgS = dispForPeer(session.peers[pid]);
    var s = el('select', { class: 'dmtpick screenpick', 'data-peer': pid, 'aria-label': 'Table shown on table display ' + (i + 1) }, tableOptions(cur));
    s.addEventListener('change', function () { if (dgS !== editDisp) { withDisp(dgS, function () { screenPickChange(s, pid); }); renderScreens(); return; } screenPickChange(s, pid); });
    return el('label', { class: 'dmtpickwrap' }, [el('span', { class: 'dmtpicklbl', text: 'Shows' }), s]);
  }
  function screenPickChange(s, pid) {
    var p = session.peers[pid]; if (!p) return;
    {
      var k = screenKey(p, pid), to = okIdx(s.value);
      TBL.screens[k] = to;   // v29: stored even for table 0, because the default may be another table
      if (p.vid) delete TBL.screens['p:' + pid];
      p.mapImg = null;
      agreeShow();
      saveMap(); sendMapTo(pid); renderScreens();
    }
  }
  function playersOn(i) {
    if (!session) return 0;
    return Object.keys(session.peers).filter(function (pid) { var p = session.peers[pid]; return !isViewer(p) && p.summary && tableOfSheet(sheetOf(p)) === i; }).length;
  }
  function renderTabCounts() {
    [0, 1, 2, 3].forEach(function (i) { var n = document.querySelector('#tbl-tab-' + i + ' .tbltabn'); if (n) { var c = playersOn(i); n.textContent = String(c); n.setAttribute('aria-label', c + (c === 1 ? ' player' : ' players')); } });
  }
  function selectTable(i) {
    TBL.sel = okIdx(i); M = TBL.tables[TBL.sel]; selectedTok = null; selectedProp = null; drag = null;
    saveMap(); renderMapTab();
  }
  function tableSwitcher() {
    var tabs = el('div', { class: 'tbltabs', id: 'tbl-tabs', role: 'tablist', 'aria-label': 'Tables' }, [0, 1, 2, 3].map(function (i) {
      var n = playersOn(i);
      return el('button', { type: 'button', role: 'tab', class: 'tbltab' + (TBL.sel === i ? ' on' : ''), id: 'tbl-tab-' + i, 'aria-selected': TBL.sel === i ? 'true' : 'false',
        onclick: function () { selectTable(i); } }, [T2_ON ? el('span', { class: 'tbltabdisp', text: 'Table ' + editDisp + ' ·' }) : null, el('span', { class: 'tbltabname', text: tableName(i) }), el('span', { class: 'tbltabn', text: String(n), 'aria-label': n + (n === 1 ? ' player' : ' players') })]);
    }));
    var inp = el('input', { type: 'text', id: 'tbl-name', class: 'tblname', maxlength: '24', 'aria-label': 'Name of this table', value: tableName(TBL.sel) });
    inp.addEventListener('change', function () {
      var v = inp.value.trim().slice(0, 24) || DEFAULT_NAMES[TBL.sel];
      TBL.tables[TBL.sel].name = v; inp.value = v;
      saveMap(); renderMapTab(); renderParty(); renderScreens(); broadcastMap();
    });
    return el('div', { class: 'pcard tblswitch', id: 'tbl-switch' }, [nowDisplaying(), tabs,
      el('div', { class: 'maprow tblnamerow' }, [el('label', { class: 'maplbl', for: 'tbl-name', text: 'Screen name' }), inp])]);
  }

  /* =====================================================================
     v29: "Currently displaying" toggles above the table tabs. One tap switches every table display
     (each connected table.html display and the in-tab "Open table display here" view) to that table.
     The table tabs below only choose which table the DM edits. */
  function showDefault() { return TBL && TBL.show !== undefined ? okIdx(TBL.show) : 0; }
  function viewerIds() { return session ? Object.keys(session.peers).filter(function (id) { var p = session.peers[id]; return isViewer(p) && dispForPeer(p) === editDisp; }) : []; }   // v89: only the edited display's viewers
  function shownSet() {   // tables that some display shows right now; with no display, the saved default
    var set = {}, ids = viewerIds();
    ids.forEach(function (pid) { set[tableForPeer(session.peers[pid], pid)] = true; });
    if (ldIdx != null) set[okIdx(ldIdx)] = true;
    if (!ids.length && ldIdx == null) set[showDefault()] = true;
    return set;
  }
  function agreeShow() {   // if every display shows the same table, that becomes the default for displays that join later
    var ks = Object.keys(shownSet());
    if (ks.length === 1) TBL.show = okIdx(ks[0]);
  }
  function setAllDisplays(i) {
    if (!TBL) return;
    i = okIdx(i);
    TBL.show = i;
    viewerIds().forEach(function (pid) {
      var p = session.peers[pid];
      TBL.screens[screenKey(p, pid)] = i;
      if (p.vid) delete TBL.screens['p:' + pid];
      p.mapImg = null; sendMapTo(pid);
    });
    if (ldIdx != null) ldIdx = i;
    saveMap(); renderScreens(); renderNow(); drawLocalDisplay();
    toast((T2_ON ? 'Display now shows "' : 'Displays now show "') + fullName(i) + '"');
  }
  function nowDisplaying() {
    var set = shownSet(), mixed = Object.keys(set).length > 1;
    var grid = el('div', { class: 'nowgrid', id: 'now-grid', role: 'group', 'aria-label': 'Currently displaying' }, [0, 1, 2, 3].map(function (i) {
      var on = !!set[i];
      return el('button', { type: 'button', class: 'nowtog' + (on ? ' on' : '') + (on && mixed ? ' mixed' : ''), id: 'now-tog-' + i, 'aria-pressed': on ? 'true' : 'false',
        'aria-label': 'Show ' + fullName(i) + ' on the displays', title: 'Show ' + fullName(i) + ' on the displays',
        onclick: function () { setAllDisplays(i); } }, [
        el('span', { class: 'nowic', 'aria-hidden': 'true', text: '\ud83d\udcfa' }),
        el('span', { class: 'nowslot', 'aria-hidden': 'true', text: fullName(i) }),
        el('span', { class: 'nowtxt', text: on ? (mixed ? 'Shown' : 'On screen') : 'Show' })]);
    }));
    return el('div', { class: 'nowdisp', id: 'now-disp' }, [
      el('div', { class: 'nowlbl', id: 'now-lbl' }, [el('span', { text: T2_ON ? 'Currently displaying on Table ' + editDisp : 'Currently displaying' }), el('a', { class: 'helpq', id: 'help-tables', href: 'help.html#dm-page', 'aria-label': 'Help: Tables and Currently displaying', title: 'Help', text: '?' }),
        mixed ? el('span', { class: 'nowmixed', id: 'now-mixed', text: ' \u00b7 displays differ' }) : null]),
      grid]);
  }
  function renderNow() {
    var old = document.getElementById('now-disp'); if (!old || !TBL) return;
    old.replaceWith(nowDisplaying());
    setupFolds();   // v51: the new header needs its chevron again
  }
  function clearDialog() {
    if (!M) return;
    var old = document.getElementById('dm-clear-dlg'); if (old) old.remove();
    var idx = TBL.sel;
    var keep = el('input', { type: 'checkbox', id: 'clear-keep-map', class: 'mapchk' }); keep.checked = true;
    function close() { var d = document.getElementById('dm-clear-dlg'); if (d) d.remove(); }
    var dlg = el('div', { class: 'dmoverlay', id: 'dm-clear-dlg', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Clear this table' }, [
      el('div', { class: 'dmoverlaybox pcard' }, [
        el('h2', { text: 'Clear "' + fullName(idx) + '"?' }),
        el('p', { class: 'mmsg', text: 'Removes the NPC tokens and fog from this table only. Players on it stay, and the other tables are not changed.' }),
        el('label', { class: 'mapcheck', for: 'clear-keep-map' }, [keep, el('span', { text: 'Keep the map image' })]),
        el('button', { class: 'btn', id: 'clear-go', text: 'Clear this table', onclick: function () { close(); clearTable(idx, keep.checked); } }),
        el('button', { class: 'btn alt', id: 'clear-cancel', text: 'Cancel', onclick: close })])]);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
    document.body.append(dlg);
  }
  function clearTable(idx, keepImg) {
    var TB = TBL.tables[idx];
    var pcs = TB.tokens.filter(function (t) { return t.kind === 'pc'; });
    clearOneTable(TB, keepImg);
    TB.tokens = pcs;
    if (session) Object.keys(session.peers).forEach(function (pid) { if (tableForPeer(session.peers[pid], pid) === idx) session.peers[pid].mapImg = null; });
    saveMap(); renderMapTab(); broadcastMap();
    toast('Cleared "' + fullName(idx) + '"');
  }
  /* =====================================================================
     v28: "Open table display here" shows the display inside the DM tab, drawn from the DM's own
     state (no network). Opening table.html in a new tab on the same device sends the DM tab to the
     background, where phones and tablets suspend it, so that display could never reach the host. */
  var ldIdx = null, ldCanvas = null, ldStage = null;
  function openLocalDisplay() {
    if (!TBL) return;
    ldIdx = showDefault();
    renderLocalDisplay();
    renderNow();
  }
  function closeLocalDisplay() {
    if (window.CSFx && ldCanvas) window.CSFx.detach(ldCanvas);
    ldIdx = null; ldCanvas = null; ldStage = null;
    var o = document.getElementById('dm-local-display'); if (o) o.remove();
    document.body.classList.remove('ldopen');
    if (MAP_ON && TBL) renderNow();
  }
  function renderLocalDisplay() {
    var old = document.getElementById('dm-local-display'); if (old) old.remove();
    if (ldIdx == null) return;
    ldCanvas = el('canvas', { id: 'ld-canvas', 'aria-label': 'Table display' });
    ldStage = el('div', { class: 'tdstage ldstage', id: 'ld-stage' }, [ldCanvas, el('span', { class: 'tdtname', id: 'ld-table' })]);
    var pick = el('select', { id: 'ld-pick', class: 'ldpick', 'aria-label': 'Table shown on this display' }, tableOptions(ldIdx));
    pick.addEventListener('change', function () { ldIdx = okIdx(pick.value); agreeShow(); saveMap(); drawLocalDisplay(); renderNow(); });
    var o = el('div', { class: 'ldoverlay', id: 'dm-local-display', role: 'dialog', 'aria-label': 'Table display' }, [
      ldStage,
      el('div', { class: 'tdbar ldbar', id: 'ld-bar' }, [
        el('button', { type: 'button', class: 'btn alt small', id: 'ld-close', text: '\u2039 Close', onclick: closeLocalDisplay }),
        el('span', { class: 'ldlbl', text: 'Shows' }), pick])]);
    document.body.append(o); document.body.classList.add('ldopen');
    drawLocalDisplay();
  }
  function drawLocalDisplay() {
    if (ldIdx == null || !ldCanvas || !TBL || !window.CSMap) return;
    var pick = document.getElementById('ld-pick');
    if (pick) { pick.replaceChildren.apply(pick, tableOptions(ldIdx)); }
    var MM = TBL.tables[ldIdx];
    window.CSMap.fitCanvas(ldCanvas, ldStage, MM.w, MM.h);
    var toks = publicTokens('', MM);
    var pubPins = pinsFor(MM, false), pubAoe = aoeFor(MM), pubStr = strokesFor(MM), pubHaz = hazardsFor(MM), pubTxt = textsFor(MM, false);
    ldCanvas.setAttribute('data-map', JSON.stringify({ img: (MM.img || '').length, imgId: MM.imgId, grid: !!MM.grid, fogOn: !!MM.fogOn, tokens: toks, aoe: pubAoe, pins: pubPins, strokes: pubStr, hazards: pubHaz, texts: pubTxt }));
    window.CSMap.draw(ldCanvas, { img: MM.img, grid: MM.grid, cols: MM.cols, fog: MM.fogOn ? MM.fog : null, tokens: toks, dm: false, redraw: drawLocalDisplay, minis: minisFor(MM, true), props: propsFor(MM, true),
      aoe: pubAoe, pins: pubPins, strokes: pubStr, hazards: pubHaz, statusesOn: addonMaster('statuses'), texts: pubTxt });
    if (window.CSFx) window.CSFx.attach(ldCanvas, fxFor('display', MM));
    zmApply(ldCanvas, MM, true);   // v96
    var n = document.getElementById('ld-table'); if (n) n.textContent = fullName(ldIdx);
  }
  window.addEventListener('resize', function () { drawLocalDisplay(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ldIdx != null) closeLocalDisplay(); });
  applyTheme();
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme); } catch (e) { /* old Safari */ }
  render();
  var prev = savedCode();
  if (MAP_ON) loadMapLib().then(function () {
    return window.CSMap.load(MKEY);
  }).then(function (m) { TBL = loadBundle(m); M = TBL.tables[TBL.sel];
    if (m && (needsScreenMigration(m) || (window.CSFx && !(m.v === 2 && Array.isArray(m.tables) && m.tables.length && m.tables.every(function (t) { return t && t.fx; }))))) window.CSMap.save(MKEY, bundle());   // v42 / v90: persist migrations
    if (!T2_ON) {
      // v90: also migrate saved Table 2 data while that display is switched off, changing only slot names
      window.CSMap.load(M2KEY).then(function (m2) {
        if (!needsScreenMigration(m2) || !Array.isArray(m2.tables)) return;
        m2.tables.forEach(function (t) { if (t && typeof t.name === 'string') t.name = migrateScreenName(t.name); });
        migrateArchiveNames(m2.mapArchive);
        m2.screenNames = 90;
        window.CSMap.save(M2KEY, m2);
      }, function () {});
      return null;
    }
    return window.CSMap.load(M2KEY).then(function (m2) {   // v89: Table 2's own four screens
      T2PARK = { TBL: loadBundle(m2), M: null, ld: null };
      T2PARK.M = T2PARK.TBL.tables[T2PARK.TBL.sel];
      if (needsScreenMigration(m2)) { var b2 = bundleOf(T2PARK.TBL); b2.mapArchive = T2PARK.TBL.mapArchive || {}; window.CSMap.save(M2KEY, b2); }
      var want = 1; try { want = Number(sessionStorage.getItem('cs-dm-edit-disp')) === 2 ? 2 : 1; } catch (e) { /* ignore */ }
      if (want === 2) swapDisp(2);
    }, function () { T2PARK = { TBL: loadBundle(null), M: null, ld: null }; T2PARK.M = T2PARK.TBL.tables[0]; });
  }).then(function () { if (prev) startSession(prev); render(); }, function () { M = null; MAP_ON = false; if (prev) startSession(prev); });
  else if (prev) startSession(prev);   // page reloaded during a session: host the same code again
  window.addEventListener('online', function () { /* PeerJS reconnect handled in table.js */ });
  startGhostTimer();
  var soonT = null;
  function refreshSoon() { clearTimeout(soonT); soonT = setTimeout(refreshAll, 30); }
  if ('serviceWorker' in navigator) window.addEventListener('load', function () { navigator.serviceWorker.register('service-worker.js').catch(function () {}); });
  /* =====================================================================
     v40: Back up tables / Restore tables (DM page only).
     The backup holds the DM bundle saved in IndexedDB cs-map (all tables, tokens, ghosts, spots,
     "Currently displaying", allowMove) and optionally this device's character sheets.
     It never holds the session join code or the passcode/gate state. */
  var DM_BACKUP_FORMAT = 'cs-dm-tables-backup';
  function dmStamp() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function dmSheets() {
    var out = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var key = localStorage.key(i);
        if (key && key.indexOf('cs1:') === 0) { try { var s = JSON.parse(localStorage.getItem(key)); if (s && s.id && (s.type === 'character' || s.type === 'familiar') && s.data) out.push(s); } catch (e) { /* skip */ } }
      }
    } catch (e) { /* ignore */ }
    return out;
  }
  function dmShareOrDownload(json, name) {
    var file = null;
    try { file = new File([json], name, { type: 'application/json' }); } catch (e) { file = null; }
    var can = false;
    try { can = !!(file && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })); } catch (e) { can = false; }
    function dl() {
      var a = document.createElement('a'), url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      toast('Backup saved: ' + name, 4000);
    }
    if (can) { navigator.share({ files: [file], title: 'DM tables backup' }).then(function () { toast('Backup shared'); }).catch(function (e) { if (e && e.name !== 'AbortError') dl(); }); return; }
    dl();
  }
  function dmLib() { return window.CSMap ? Promise.resolve() : loadMapLib(); }
  function backupDialog() {
    closeDmDlg('dm-backup-dlg');
    var chk = el('input', { type: 'checkbox', id: 'dm-backup-sheets', class: 'mapchk' });
    var dlg = el('div', { class: 'dmoverlay', id: 'dm-backup-dlg', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Back up tables' }, [
      el('div', { class: 'dmoverlaybox pcard' }, [
        el('h2', { text: 'Back up tables' }),
        el('p', { class: 'mmsg', text: 'Saves all four tables: names, map pictures, grid, fog, every token (players, familiars, NPCs, ghosts, colors and positions), last spots, "Currently displaying" and the move setting. The join code and passcode are not included.' }),
        el('label', { class: 'mapcheck', for: 'dm-backup-sheets' }, [chk, el('span', { text: 'Also include this device\u2019s character sheets' })]),
        el('button', { class: 'btn', id: 'dm-backup-go', text: 'Back up', onclick: function () { var withSheets = chk.checked; closeDmDlg('dm-backup-dlg'); doTableBackup(withSheets); } }),
        el('button', { class: 'btn alt', id: 'dm-backup-cancel', text: 'Cancel', onclick: function () { closeDmDlg('dm-backup-dlg'); } })])]);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) closeDmDlg('dm-backup-dlg'); });
    document.body.append(dlg);
  }
  function closeDmDlg(id) { var d = document.getElementById(id); if (d) { if (d._dmClose) d._dmClose(); else d.remove(); } }
  function doTableBackup(withSheets) {
    dmLib().then(function () {
      clearTimeout(saveT);
      if (TBL) rememberSpots();
      return TBL ? window.CSMap.save(MKEY, bundle()).then(function () { return bundle(); }) : window.CSMap.load(MKEY).then(function (m) { return bundleOf(loadBundle(m)); });
    }).then(function (b) {
      var copy = JSON.parse(JSON.stringify(b));
      (copy.tables || []).forEach(function (T) { (T.tokens || []).forEach(function (t) { delete t.peerId; }); });
      var payload = { format: DM_BACKUP_FORMAT, version: 1, app: 'sheets-v' + (window.APP_VERSION || ''), exported: new Date().toISOString(), bundle: copy };
      if (withSheets) {
        var st = settings(), rolls = [];
        try { rolls = JSON.parse(localStorage.getItem('cs-rolls') || '[]'); } catch (e) { rolls = []; }
        payload.sheetsBackup = { format: 'character-sheets', version: 1, kind: 'backup', app: payload.app, exported: payload.exported, settings: st, rolls: rolls, sheets: dmSheets() };
      }
      dmShareOrDownload(JSON.stringify(payload), 'dm-tables-backup-' + dmStamp() + '.json');
    }).catch(function () { toast('Could not make the backup.', 4000); });
  }
  function bundleOf(b) {
    var o = { v: 2, screenNames: 90, sel: b.sel, tables: b.tables, where: b.where, spots: b.spots, screens: b.screens, show: b.show == null ? 0 : b.show, pcolors: b.pcolors || {} };
    var main = b.tables[0];
    ['img', 'imgId', 'w', 'h', 'grid', 'cols', 'allowMove', 'tokens', 'fogOn', 'fog'].forEach(function (k) { o[k] = main[k]; });
    return o;
  }

  /* ---- validation / sanitizing ---- */
  function cleanStr(s, max) {
    s = String(s == null ? '' : s);
    s = s.replace(/<\s*\/?\s*[a-z!][^>]*>/gi, '').replace(/javascript\s*:/gi, '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
    return s.slice(0, max || 200);
  }
  function cleanId(s) { return typeof s === 'string' && /^[A-Za-z0-9_:.\-]{1,80}$/.test(s) ? s : ''; }
  function num(v, d, lo, hi) { v = Number(v); if (!isFinite(v)) return d; return Math.max(lo, Math.min(hi, v)); }
  function cleanImg(s) { return typeof s === 'string' && /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+\/=]+$/.test(s) && s.length < 12000000 ? s : ''; }
  function cleanToken(t) {
    if (!t || typeof t !== 'object' || (t.kind !== 'pc' && t.kind !== 'monster')) return null;
    var o = { id: cleanId(t.id) || ('t-' + uid()), kind: t.kind, x: num(t.x, 0.5, 0, 1), y: num(t.y, 0.5, 0, 1) };
    if (t.kind === 'pc') {
      o.sheetId = cleanId(t.sheetId); if (!o.sheetId) return null;
      o.name = cleanStr(t.name, 80); o.portrait = cleanImg(t.portrait); o.color = '';
      if (t.fam) { o.fam = true; o.ownerId = cleanId(t.ownerId); }
    } else {
      o.name = cleanStr(t.name, 40);
      o.color = typeof t.color === 'string' && /^#[0-9a-f]{6}$/i.test(t.color) ? t.color : '#b3261e';
    }
    if (window.CSMap.validColor(t.pick)) o.pick = t.pick;
    if (t.size) o.size = window.CSMap.normSize(t.size);   // v44
    miniFields(t, o);   // v46
    if (t.sexSeen === 'm' || t.sexSeen === 'f') o.sexSeen = t.sexSeen;
    if (typeof t.miniSeen === 'string' && /^[a-z-]{0,30}$/.test(t.miniSeen)) o.miniSeen = t.miniSeen;
    if (typeof t.miniRaceSeen === 'string' && /^[a-z-]{0,20}$/.test(t.miniRaceSeen)) o.miniRaceSeen = t.miniRaceSeen;
    if (typeof t.msizeSeen === 'string' && /^[A-Za-z]{0,12}$/.test(t.msizeSeen)) o.msizeSeen = t.msizeSeen;   // v86
    if (typeof t.miniArt === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(t.miniArt) && t.miniArt.length < 200000) o.miniArt = t.miniArt;
    if (t.artMode === 'portrait' || t.artMode === 'mini') o.artMode = t.artMode;
    if (t.monster === true) o.monster = true;
    if (t.hidden === true) o.hidden = true;
    if (t.ghost === true) { o.ghost = true; o.online = false; }
    return o;
  }
  function cleanTable(s, i) {
    var d = defaultMap();
    if (!s || typeof s !== 'object') s = {};
    d.img = cleanImg(s.img); d.imgId = d.img ? (cleanId(s.imgId) || uid()) : '';
    d.w = num(s.w, 4, 1, 20000); d.h = num(s.h, 3, 1, 20000);
    d.grid = s.grid === true; d.cols = Math.round(num(s.cols, 20, 2, 200)); d.allowMove = s.allowMove === true;
    d.fogOn = s.fogOn === true;
    var f = s.fog, cols = 48, rows = window.CSMap.fogRows(48, d.h / d.w * 48);
    if (f && typeof f === 'object' && f.cols >= 4 && f.cols <= 96 && f.rows >= 4 && f.rows <= 96 && Array.isArray(f.cells) && f.cells.length === Math.round(f.cols) * Math.round(f.rows)) {
      cols = Math.round(f.cols); rows = Math.round(f.rows);
      d.fog = { cols: cols, rows: rows, cells: f.cells.map(function (c) { return c ? 1 : 0; }) };
    } else d.fog = { cols: cols, rows: rows, cells: window.CSMap.newFog(cols, rows, 0) };
    d.tokens = (Array.isArray(s.tokens) ? s.tokens.slice(0, 300) : []).map(cleanToken).filter(Boolean);
    d.name = typeof s.name === 'string' && cleanStr(s.name, 24).trim() ? cleanStr(s.name, 24).trim() : DEFAULT_NAMES[i];
    d.minis = cleanMinis(s.minis);   // v44
    d.ping = cleanPing(s.ping);   // v51 (weather lives in fx, cleaned by CSFx.clean)
    d.props = window.CSMap.cleanProps ? window.CSMap.cleanProps(s.props) : [];   // v52
    if (window.CSAddons && window.CSAddons.cleanTexts && Array.isArray(s.texts)) d.texts = window.CSAddons.cleanTexts(s.texts);   // v94
    if (s.view && window.CSMap && window.CSMap.cleanView) { var zv2 = window.CSMap.cleanView(s.view); if (zv2.z > 1) d.view = zv2; }   // v96
    return d;
  }
  function idx4(v) { v = Number(v); return v >= 0 && v < 4 && v === Math.floor(v) ? v : null; }
  function cleanBundle(m) {
    if (!m || typeof m !== 'object' || !Array.isArray(m.tables) || !m.tables.length) return null;
    if (!m.tables.some(function (t) { return t && typeof t === 'object'; })) return null;
    var b = { v: 2, screenNames: 90, sel: idx4(m.sel) || 0, tables: [], where: {}, spots: {}, screens: {}, pcolors: {} };
    for (var i = 0; i < 4; i++) {
      var ct = cleanTable(m.tables[i], i);
      if (needsScreenMigration(m)) ct.name = migrateScreenName(ct.name);
      b.tables.push(ct);
    }
    if (m.where && typeof m.where === 'object') Object.keys(m.where).slice(0, 500).forEach(function (k) { var id = cleanId(k), v = idx4(m.where[k]); if (id && v !== null) b.where[id] = v; });
    if (m.spots && typeof m.spots === 'object') Object.keys(m.spots).slice(0, 500).forEach(function (k) {
      var id = cleanId(k), sp = m.spots[k]; if (!id || !sp || typeof sp !== 'object') return;
      var o = {};
      Object.keys(sp).forEach(function (ti) { var v = idx4(ti), p = sp[ti]; if (v !== null && p && typeof p === 'object' && isFinite(Number(p.x)) && isFinite(Number(p.y))) o[v] = { x: num(p.x, 0.5, 0, 1), y: num(p.y, 0.5, 0, 1) }; });
      if (Object.keys(o).length) b.spots[id] = o;
    });
    if (m.screens && typeof m.screens === 'object') Object.keys(m.screens).slice(0, 100).forEach(function (k) { var v = idx4(m.screens[k]); if (/^[vp]:[A-Za-z0-9_:.\-]{1,80}$/.test(k) && v !== null) b.screens[k] = v; });
    if (m.pcolors && typeof m.pcolors === 'object') Object.keys(m.pcolors).slice(0, 500).forEach(function (k) { var id = cleanId(k); if (id && window.CSMap.validColor(m.pcolors[k])) b.pcolors[id] = m.pcolors[k]; });
    b.show = idx4(m.show) || 0;
    if (window.CSFx) {
      var legacy = m.fx && typeof m.fx === 'object' ? window.CSFx.clean(m.fx) : null;
      var anyOwn = m.tables.some(function (t) { return t && typeof t === 'object' && t.fx && typeof t.fx === 'object'; });
      for (var j = 0; j < 4; j++) {
        var tj = m.tables[j];
        if (tj && typeof tj === 'object' && tj.fx && typeof tj.fx === 'object') b.tables[j].fx = window.CSFx.clean(tj.fx);
        else if (legacy && !anyOwn) b.tables[j].fx = JSON.parse(JSON.stringify(legacy));
        else b.tables[j].fx = window.CSFx.clean(null);
      }
      if (legacy && !anyOwn) b.legacyFx = legacy;
    }
    return b;
  }
  function cleanSheetDm(raw) {
    if (!raw || (raw.type !== 'character' && raw.type !== 'familiar') || !raw.data || typeof raw.data !== 'object' || Array.isArray(raw.data)) return null;
    var now = Date.now(), data = {};
    Object.keys(raw.data).forEach(function (k) {
      if (!/^[A-Za-z0-9_]{1,64}$/.test(k) || k === '__proto__') return;
      var v = raw.data[k];
      if (typeof v === 'boolean') data[k] = v;
      else if (k === 'portrait') { if (typeof v === 'string' && /^data:image\/(jpeg|png|webp|gif);base64,/.test(v) && v.length < 4000000) data[k] = v; }
      else if (typeof v === 'string') data[k] = v;
      else if (typeof v === 'number' && isFinite(v)) data[k] = String(v);
    });
    var o = { id: typeof raw.id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(raw.id) ? raw.id : uid(), type: raw.type, data: data, created: Number(raw.created) || now, updated: Number(raw.updated) || now };
    if (raw.locked === true) o.locked = true;
    if (raw.type === 'familiar' && typeof raw.owner === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(raw.owner)) o.owner = raw.owner;
    return o;
  }
  function dmLoadOne(id) { try { var s = JSON.parse(localStorage.getItem('cs1:' + id) || 'null'); return s && s.id ? s : null; } catch (e) { return null; } }
  /* same merge as the app's Restore > Merge: newer copy wins; id clashes of another type get a new id, familiar owners follow */
  function mergeSheetsDm(good) {
    var added = 0, updated = 0, skipped = 0, remap = {};
    good.forEach(function (inc) {
      var cur = dmLoadOne(inc.id);
      if (cur && cur.type === inc.type) { if (inc.updated > (cur.updated || 0)) { localStorage.setItem('cs1:' + inc.id, JSON.stringify(inc)); updated++; } else skipped++; }
      else { if (cur) { var old = inc.id; inc.id = uid(); remap[old] = inc.id; } localStorage.setItem('cs1:' + inc.id, JSON.stringify(inc)); added++; }
    });
    if (Object.keys(remap).length) dmSheets().forEach(function (s) { if (s.type === 'familiar' && s.owner && remap[s.owner]) { s.owner = remap[s.owner]; localStorage.setItem('cs1:' + s.id, JSON.stringify(s)); } });
    return { added: added, updated: updated, skipped: skipped };
  }

  function restoreTablesFile(file) {
    var r = new FileReader();
    r.onerror = function () { toast('Could not read that file. Nothing was changed.', 4500); };
    r.onload = function () {
      dmLib().then(function () {
        var parsed;
        try { parsed = JSON.parse(String(r.result)); } catch (e) { toast('That file is not a DM tables backup (not valid JSON). Nothing was changed.', 5000); return; }
        if (!parsed || typeof parsed !== 'object' || parsed.format !== DM_BACKUP_FORMAT) { toast('That file is not a DM tables backup. Nothing was changed.', 5000); return; }
        var b = cleanBundle(parsed.bundle);
        if (!b) { toast('That backup has no valid tables. Nothing was changed.', 5000); return; }
        var sheets = [];
        var sb = parsed.sheetsBackup;
        if (sb && Array.isArray(sb.sheets)) sheets = sb.sheets.map(cleanSheetDm).filter(Boolean);
        restoreDialog(b, sheets, parsed.exported);
      }).catch(function () { toast('Could not open the map storage. Nothing was changed.', 5000); });
    };
    r.readAsText(file);
  }
  function screenLabelForRestore(name) { return T2_ON ? 'Table ' + editDisp + ' · ' + name : name; }
  function restoreDialog(b, sheets, exported) {
    closeDmDlg('dm-restore-dlg');
    var when = exported && !isNaN(Date.parse(exported)) ? new Date(exported).toLocaleString() : 'an unknown date';
    var src = el('select', { id: 'dm-restore-src', class: 'dmtpick', 'aria-label': 'Table in the backup' }, [0, 1, 2, 3].map(function (i) { return el('option', { value: String(i), text: b.tables[i].name }); }));
    var dst = el('select', { id: 'dm-restore-dst', class: 'dmtpick', 'aria-label': 'Table slot to put it in' }, [0, 1, 2, 3].map(function (i) { return el('option', { value: String(i), text: TBL ? fullName(i) : screenLabelForRestore(DEFAULT_NAMES[i]) }); }));
    var oneBox = el('div', { class: 'dmrestoreone', id: 'dm-restore-one', hidden: true }, [
      el('label', { class: 'dmrestorelbl' }, [el('span', { text: 'Table in the backup' }), src]),
      el('label', { class: 'dmrestorelbl' }, [el('span', { text: 'Put it in' }), dst]),
      el('button', { class: 'btn', id: 'dm-restore-one-go', text: 'Restore this table', onclick: function () { applyRestore(b, sheets, 'one', Number(src.value), Number(dst.value)); } })]);
    var dlg = el('div', { class: 'dmoverlay', id: 'dm-restore-dlg', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Restore tables' }, [
      el('div', { class: 'dmoverlaybox pcard' }, [
        el('h2', { text: 'Restore tables' }),
        el('p', { class: 'mmsg', id: 'dm-restore-info', text: 'Backup from ' + when + '. Tables: ' + b.tables.map(function (t) { return t.name; }).join(', ') + '.' + (sheets.length ? ' It also has ' + sheets.length + ' character sheet' + (sheets.length > 1 ? 's' : '') + ', which will be merged (the newer copy wins).' : '') }),
        el('button', { class: 'btn danger', id: 'dm-restore-all', text: 'Replace all tables', onclick: function () {
          if (window.confirm('Replace all four tables on this device with the backup?')) applyRestore(b, sheets, 'all');
        } }),
        el('button', { class: 'btn', id: 'dm-restore-one-btn', text: 'Restore one table', onclick: function () { oneBox.hidden = !oneBox.hidden; } }),
        oneBox,
        el('button', { class: 'btn alt', id: 'dm-restore-cancel', text: 'Cancel', onclick: function () { closeDmDlg('dm-restore-dlg'); } })])]);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) closeDmDlg('dm-restore-dlg'); });
    document.body.append(dlg);
  }
  function applyRestore(b, sheets, mode, src, dst) {
    var before = TBL ? JSON.parse(JSON.stringify(bundle())) : null;
    var sheetsBefore = null;
    try {
      if (mode === 'all') {
        TBL = loadBundle(JSON.parse(JSON.stringify(b)));
        if (window.CSFx && b.legacyFx) fxStoreSettings(b.legacyFx);   // v41 backup: restored add-on master switches
      } else {
        if (!TBL) TBL = loadBundle(null);
        src = idx4(src) || 0; dst = idx4(dst) || 0;
        var copy = JSON.parse(JSON.stringify(b.tables[src]));
        TBL.tables[dst] = copy;
        // players / familiars whose token is on the restored table now belong to the destination slot
        var ids = {};
        copy.tokens.forEach(function (t) { if (t.kind === 'pc' && t.sheetId) ids[t.sheetId] = true; });
        Object.keys(ids).forEach(function (sid) {
          TBL.tables.forEach(function (T, i) { if (i !== dst) T.tokens = T.tokens.filter(function (t) { return !(t.kind === 'pc' && t.sheetId === sid); }); });
          if (dst === 0) delete TBL.where[sid]; else TBL.where[sid] = dst;
          var sp = b.spots[sid] && b.spots[sid][src];
          if (sp) { if (!TBL.spots[sid]) TBL.spots[sid] = {}; TBL.spots[sid][dst] = { x: sp.x, y: sp.y }; }
          if (b.pcolors[sid]) { if (!TBL.pcolors) TBL.pcolors = {}; TBL.pcolors[sid] = b.pcolors[sid]; }
        });
      }
      TBL.sel = idx4(TBL.sel) || 0;
      M = TBL.tables[TBL.sel];
      var sheetMsg = '';
      if (sheets.length) {
        sheetsBefore = {};
        for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('cs1:') === 0) sheetsBefore[k] = localStorage.getItem(k); }
        var r = mergeSheetsDm(JSON.parse(JSON.stringify(sheets)));
        sheetMsg = ' Sheets merged: ' + r.added + ' added, ' + r.updated + ' updated' + (r.skipped ? ', ' + r.skipped + ' already up to date' : '') + '.';
      }
      clearTimeout(saveT);
      window.CSMap.save(editDisp === 2 ? M2KEY : MKEY, bundle());
    } catch (e) {
      if (before) { TBL = loadBundle(before); M = TBL.tables[TBL.sel]; }
      if (sheetsBefore) {
        try {
          var keys = []; for (var j = 0; j < localStorage.length; j++) { var kk = localStorage.key(j); if (kk && kk.indexOf('cs1:') === 0) keys.push(kk); }
          keys.forEach(function (x) { localStorage.removeItem(x); });
          Object.keys(sheetsBefore).forEach(function (x) { localStorage.setItem(x, sheetsBefore[x]); });
        } catch (e2) { /* ignore */ }
      }
      closeDmDlg('dm-restore-dlg');
      toast('Restore failed. Your tables were left as they were.', 5000);
      render(); return;
    }
    closeDmDlg('dm-restore-dlg');
    mapTool = 'move';
    render();
    if (session && MAP_ON) {
      syncTokens();
      Object.keys(session.peers).forEach(function (pid) { session.peers[pid].mapImg = null; session.peers[pid].mapImgF = null; });
      refreshAll();
      broadcastMap();
      drawLocalDisplay();
    }
    toast((mode === 'all' ? 'All tables restored.' : 'Table restored into ' + fullName(dst) + '.') + sheetMsg, 5000);
  }
  function backupCard() {
    var inp = el('input', { type: 'file', accept: 'application/json,.json', id: 'dm-restore-file', hidden: true });
    inp.addEventListener('change', function () { var f = inp.files && inp.files[0]; inp.value = ''; if (f) restoreTablesFile(f); });
    return el('div', { class: 'pcard dmbackup', id: 'dm-backup-card' }, [
      el('h2', { text: 'Table backup' }),
      el('p', { class: 'mmsg', text: 'Save all four tables (maps, fog, tokens and settings) to a file, or restore them from a backup.' }),
      el('div', { class: 'dmbtnrow' }, [
        el('button', { class: 'btn alt', id: 'dm-backup-tables', text: 'Back up tables', onclick: backupDialog }),
        el('button', { class: 'btn alt', id: 'dm-restore-tables', text: 'Restore tables', onclick: function () { inp.click(); } })]),
      inp]);
  }

  /* =====================================================================
     v65: desktop snap-to-columns DM board. Only when Settings > Table & DM > "Movable DM panels (desktop)"
     (dmBoard) is on AND the viewport is at least 901px wide. Otherwise the DM page is exactly as before.
     Panels can be dragged by their header into 2 or 3 columns; the layout is saved per tab in
     localStorage (cs-dm-board-layout). */
  var BOARD_KEY = 'cs-dm-board-layout';
  var boardMQ = window.matchMedia ? window.matchMedia('(min-width: 901px)') : null;
  var boardCanon = { map: null, party: null };
  function boardEnabled() { return settings().dmBoard === true && !!boardMQ && boardMQ.matches && !!session; }
  function boardTab() { return (MAP_ON && dmTab === 'map' && document.getElementById('dm-map')) ? 'map' : 'party'; }
  function boardLoad() { try { var o = JSON.parse(localStorage.getItem(BOARD_KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function boardStore(o) { try { localStorage.setItem(BOARD_KEY, JSON.stringify(o)); } catch (e) { /* ignore */ } }
  function boardDefaultCols() { return window.innerWidth >= 1200 ? 3 : 2; }
  function boardCols(tab) { var t = boardLoad()[tab]; return t && (t.cols === 2 || t.cols === 3) ? t.cols : boardDefaultCols(); }
  function boardItemKey(n) {
    if (n.id) return n.id;
    if (n.classList.contains('dmcode')) return 'dmcode';
    if (n.classList.contains('mapcard')) return 'mapcard';
    if (n.classList.contains('dmpartyhd')) return 'party';
    var h = n.querySelector('h2'), t = '';
    if (h) { var c = h.cloneNode(true); c.querySelectorAll('.dmfoldbtn, .dm-drag-handle, .helpq, .tableind').forEach(function (x) { x.remove(); }); t = c.textContent; }
    return 'sec-' + t.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }
  function boardFoldSecs(b, out) {
    [].forEach.call(b.querySelectorAll(':scope > .dm-col'), function (col) {
      [].forEach.call(col.children, function (k) {
        if (k.classList.contains('pcard')) out.push({ node: k });
        else if (k.classList.contains('dmpartyhd')) out.push({ node: k, extra: k.nextElementSibling && k.nextElementSibling.id === 'dm-party' ? k.nextElementSibling : null });
      });
    });
  }
  function boardRescue() {
    var bk = document.getElementById('dm-backup-card'), mapBox = document.getElementById('dm-map');
    if (bk && mapBox && mapBox.contains(bk)) { var body = bk.closest('.dmbody'); if (body) body.insertBefore(bk, body.querySelector(':scope > .appver')); }
    var dc = mapBox && mapBox.querySelector('.dmcode');
    if (dc && mapBox) { var body2 = mapBox.closest('.dmbody'); if (body2) body2.insertBefore(dc, mapBox); }
  }
  function boardTeardown() {
    var body = app.querySelector('.dmbody'); if (!body) return;
    boardRescue();
    [].forEach.call(body.querySelectorAll('.dm-board-bar'), function (x) { if (x.id !== 'dm-fold-bar') x.remove(); });
    [].forEach.call(body.querySelectorAll('.dmboardctl'), function (x) { x.remove(); });
    var boards = [].slice.call(body.querySelectorAll('.dmboard'));
    boards.forEach(function (b) {
      var tab = b.getAttribute('data-tab');
      var items = [].slice.call(b.querySelectorAll(':scope > .dm-col > *')).filter(function (k) { return !k.classList.contains('dm-drop-ph'); });
      var canon = boardCanon[tab] || [];
      var mapBox = document.getElementById('dm-map');
      var seq = [];
      canon.forEach(function (key) {
        var node = items.filter(function (k) { return !k.classList.contains('dmparty') && boardItemKey(k) === key; })[0];
        if (node && seq.indexOf(node) < 0) { seq.push(node); if (key === 'party') { var pl = items.filter(function (k) { return k.id === 'dm-party'; })[0]; if (pl) seq.push(pl); } }
      });
      items.forEach(function (k) { if (seq.indexOf(k) < 0) seq.push(k); });
      if (tab === 'map' && mapBox) {
        seq.forEach(function (k) {
          if (k.id === 'dm-backup-card') body.insertBefore(k, body.querySelector(':scope > .appver'));
          else if (k.classList.contains('dmcode')) body.insertBefore(k, mapBox);
          else mapBox.append(k);
        });
      } else {
        var anchor = body.querySelector(':scope > .appver');
        seq.forEach(function (k) { body.insertBefore(k, anchor); });
      }
      b.remove();
    });
    [].forEach.call(body.querySelectorAll('.dm-drag-handle'), function (x) { x.remove(); });
    [].forEach.call(body.querySelectorAll('.dm-dragsrc'), function (x) { x.classList.remove('dm-dragsrc'); });
    document.body.classList.remove('dmboardon');
  }
  function boardItems(tab, body) {
    var out = [];
    if (tab === 'map') {
      var mapBox = document.getElementById('dm-map'); if (!mapBox) return out;
      var scan = function (parent) {
        [].forEach.call(parent.children, function (k) {
          if (k.classList.contains('dmboard')) [].forEach.call(k.querySelectorAll(':scope > .dm-col'), scan);
          else if (k.classList.contains('pcard') && !k.classList.contains('tblswitch')) out.push(k);
        });
      };
      scan(mapBox);
      var dc = body.querySelector(':scope > .dmcode') || body.querySelector('.dmboard .dmcode'); if (dc && out.indexOf(dc) < 0) out.unshift(dc);
      var bk = document.getElementById('dm-backup-card'); if (bk && out.indexOf(bk) < 0) out.push(bk);
    } else {
      var scan2 = function (parent) {
        [].forEach.call(parent.children, function (k) {
          if (k.classList.contains('dmboard')) [].forEach.call(k.querySelectorAll(':scope > .dm-col'), scan2);
          else if (k.classList.contains('pcard') || k.classList.contains('dmpartyhd') || k.id === 'dm-party') out.push(k);
        });
      };
      scan2(body);
    }
    return out;
  }
  function boardDefaults(tab, cols, keys) {
    var d;
    if (tab === 'map') {
      if (cols === 3) d = [['dmcode', 'sec-tokens', 'map-addons-tools-card'], ['mapcard'], ['fx-card', 'props-card', 'sec-table-display', 'map-clear-card', 'dm-backup-card']];
      else d = [['mapcard'], ['dmcode', 'sec-tokens', 'map-addons-tools-card', 'fx-card', 'props-card', 'sec-table-display', 'map-clear-card', 'dm-backup-card']];
    } else {
      if (cols === 3) d = [['dmcode'], ['party'], ['dm-screens-card', 'dm-backup-card']];
      else d = [['party'], ['dmcode', 'dm-screens-card', 'dm-backup-card']];
    }
    return d;
  }
  function boardSync() {
    var body = app.querySelector('.dmbody'); if (!body) return;
    if (!boardEnabled()) { if (body.querySelector('.dmboard') || document.body.classList.contains('dmboardon')) { boardTeardown(); setupFoldsAfterBoard(); } return; }
    var tab = boardTab();
    document.body.classList.add('dmboardon');
    var cols = boardCols(tab);
    var items = boardItems(tab, body);
    if (!items.length) return;
    var board = body.querySelector('.dmboard');
    var fresh = !board;
    if (!board) {
      boardCanon[tab] = items.filter(function (k) { return k.id !== 'dm-party'; }).map(boardItemKey);
      board = el('div', { class: 'dmboard', 'data-tab': tab });
      if (tab === 'map') document.getElementById('dm-map').append(board);
      else body.insertBefore(board, items[0]);
    }
    // columns
    var colEls = [].slice.call(board.querySelectorAll(':scope > .dm-col'));
    while (colEls.length < cols) { var c = el('div', { class: 'dm-col' }); board.append(c); colEls.push(c); }
    while (colEls.length > cols) { var last = colEls.pop(); while (last.firstChild) colEls[colEls.length - 1].append(last.firstChild); last.remove(); }
    board.setAttribute('data-cols', String(cols));
    var byKey = {}, partyList = null;
    items.forEach(function (k) { if (k.id === 'dm-party') partyList = k; else byKey[boardItemKey(k)] = k; });
    var keys = Object.keys(byKey);
    var saved = boardLoad()[tab], layout = saved && saved.layouts && saved.layouts[String(cols)];
    var plan = [], placed = {};
    for (var i = 0; i < cols; i++) plan.push([]);
    if (layout && Array.isArray(layout)) {
      layout.slice(0, cols).forEach(function (arr, ci) { (arr || []).forEach(function (k) { if (byKey[k] && !placed[k]) { plan[ci].push(k); placed[k] = true; } }); });
    } else {
      boardDefaults(tab, cols).forEach(function (arr, ci) { if (ci < cols) arr.forEach(function (k) { if (byKey[k] && !placed[k]) { plan[ci].push(k); placed[k] = true; } }); });
    }
    // extras / newly enabled panels: saved layout -> shortest column; defaults -> their default column if known, else shortest
    var canon = boardCanon[tab] || keys;
    canon.concat(keys).forEach(function (k) {
      if (!byKey[k] || placed[k]) return;
      var best = 0;
      for (var j = 1; j < cols; j++) if (plan[j].length < plan[best].length) best = j;
      plan[best].push(k); placed[k] = true;
    });
    plan.forEach(function (arr, ci) {
      arr.forEach(function (k) {
        var n = byKey[k];
        colEls[ci].append(n);
        if (k === 'party' && partyList) colEls[ci].append(partyList);
      });
    });
    // wide column = the one holding the map
    colEls.forEach(function (c) { c.classList.toggle('dm-col-wide', !!c.querySelector('.mapcard')); });
    board.classList.toggle('dm-has-map', !!board.querySelector('.mapcard'));
    boardHandles(items);
    boardToolbar(tab, body, cols);
    if (tab === 'map') requestAnimationFrame(function () { drawMapSafe(); });
  }
  function setupFoldsAfterBoard() { /* folds were set up before teardown; headers keep their chevrons */ }
  function boardHandles(items) {
    items.forEach(function (n) {
      if (n.id === 'dm-party') return;
      var head = n.classList.contains('dmpartyhd') ? n : (n.querySelector(':scope > .dmfoldhd') || (n.classList.contains('tblswitch') ? n.querySelector('.dmfoldhd') : null));
      if (!head || head.querySelector(':scope > .dm-drag-handle')) return;
      var h = el('span', { class: 'dm-drag-handle', title: 'Drag to move panel', 'aria-hidden': 'true', text: '\u22ee\u22ee' });
      head.classList.add('dm-dragsrc');
      head.insertBefore(h, head.firstChild);
    });
  }
  function boardToolbar(tab, body, cols) {
    var bar = document.getElementById('dm-fold-bar');
    if (!bar && tab === 'party') {
      bar = el('div', { class: 'dmfoldall dm-board-bar', id: 'dm-fold-bar' });
      var board = body.querySelector('.dmboard'); body.insertBefore(bar, board);
    }
    if (!bar || bar.querySelector('.dmboardctl')) { boardToolbarState(cols); return; }
    var ctl = el('div', { class: 'dmboardctl', id: 'dm-board-ctl' }, [
      el('span', { class: 'dmboardhint', text: 'Drag a panel by its header to move it' }),
      el('div', { class: 'dmboardseg', role: 'group', 'aria-label': 'Board columns' }, [
        el('button', { type: 'button', class: 'dmboardsegbtn', id: 'dm-board-2', text: '2 cols', onclick: function () { boardSetCols(2); } }),
        el('button', { type: 'button', class: 'dmboardsegbtn', id: 'dm-board-3', text: '3 cols', onclick: function () { boardSetCols(3); } })]),
      el('button', { type: 'button', class: 'btn alt small', id: 'dm-board-reset', text: 'Reset layout', onclick: boardReset })]);
    bar.insertBefore(ctl, bar.firstChild);
    boardToolbarState(cols);
  }
  function boardToolbarState(cols) {
    var b2 = document.getElementById('dm-board-2'), b3 = document.getElementById('dm-board-3'); if (!b2) return;
    b2.classList.toggle('on', cols === 2); b2.setAttribute('aria-pressed', String(cols === 2));
    b3.classList.toggle('on', cols === 3); b3.setAttribute('aria-pressed', String(cols === 3));
  }
  function boardSetCols(n) {
    var tab = boardTab(), o = boardLoad(); o[tab] = o[tab] || {}; o[tab].cols = n; boardStore(o);
    boardSync(); drawMapSafe();
  }
  function boardReset() {
    var tab = boardTab(), o = boardLoad(); delete o[tab]; boardStore(o);
    boardSync(); drawMapSafe(); toast('Layout reset');
  }
  function boardSaveCurrent() {
    var board = app.querySelector('.dmboard'); if (!board) return;
    var tab = board.getAttribute('data-tab'), cols = board.querySelectorAll(':scope > .dm-col').length;
    var layouts = [].map.call(board.querySelectorAll(':scope > .dm-col'), function (c) {
      return [].filter.call(c.children, function (k) { return !k.classList.contains('dm-drop-ph') && k.id !== 'dm-party'; }).map(boardItemKey);
    });
    var o = boardLoad(); o[tab] = o[tab] || {}; o[tab].cols = cols; o[tab].layouts = o[tab].layouts || {}; o[tab].layouts[String(cols)] = layouts; boardStore(o);
  }
  /* drag by header (pointer events, mouse / pen) */
  var boardDrag = null, boardSuppressClick = false;
  function boardUnit(n) { var u = [n]; if (n.classList.contains('dmpartyhd') && n.nextElementSibling && n.nextElementSibling.id === 'dm-party') u.push(n.nextElementSibling); return u; }
  document.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || e.pointerType === 'touch' || !document.body.classList.contains('dmboardon')) return;
    var head = e.target.closest && e.target.closest('.dm-dragsrc'); if (!head) return;
    var onHandle = !!e.target.closest('.dm-drag-handle');
    if (!onHandle && e.target.closest('button, input, select, textarea, a, label, canvas')) return;
    var n = head.classList.contains('dmpartyhd') ? head : head.closest('.pcard');
    if (!n || !n.closest('.dm-col')) return;
    boardDrag = { n: n, x: e.clientX, y: e.clientY, on: false, ph: null, id: e.pointerId, head: head };
  });
  document.addEventListener('pointermove', function (e) {
    var d = boardDrag; if (!d || e.pointerId !== d.id) return;
    if (!d.on) {
      if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) < 6) return;
      d.on = true;
      d.ph = el('div', { class: 'dm-drop-ph', 'aria-hidden': 'true' });
      d.ph.style.height = Math.min(120, Math.max(44, d.n.offsetHeight)) + 'px';
      d.n.parentNode.insertBefore(d.ph, d.n);
      boardUnit(d.n).forEach(function (k) { k.classList.add('dm-dragging'); });
      document.body.classList.add('dmboarddragging');
    }
    e.preventDefault();
    var board = d.n.closest('.dmboard');
    var cols = [].slice.call(board.querySelectorAll(':scope > .dm-col'));
    var col = null;
    cols.forEach(function (c) { var r = c.getBoundingClientRect(); if (e.clientX >= r.left && e.clientX <= r.right) col = c; });
    if (!col) { var br = board.getBoundingClientRect(); col = e.clientX < br.left + br.width / 2 ? cols[0] : cols[cols.length - 1]; }
    cols.forEach(function (c) { c.classList.toggle('dm-col-over', c === col); });
    var before = null;
    [].forEach.call(col.children, function (k) {
      if (before || k === d.ph || k.classList.contains('dm-dragging') || k.id === 'dm-party') return;
      var r = k.getBoundingClientRect();
      if (e.clientY < r.top + r.height / 2) before = k;
    });
    if (before) col.insertBefore(d.ph, before); else col.append(d.ph);
    if (e.clientY < 60) window.scrollBy(0, -14); else if (e.clientY > window.innerHeight - 60) window.scrollBy(0, 14);
  });
  function boardDragEnd(e, cancel) {
    var d = boardDrag; if (!d || (e && e.pointerId !== d.id)) return;
    boardDrag = null;
    if (!d.on) return;
    boardSuppressClick = true; setTimeout(function () { boardSuppressClick = false; }, 0);
    var unit = boardUnit(d.n);
    if (!cancel && d.ph.parentNode) { var p = d.ph.parentNode; unit.forEach(function (k) { p.insertBefore(k, d.ph); }); }
    if (d.ph.parentNode) d.ph.remove();
    unit.forEach(function (k) { k.classList.remove('dm-dragging'); });
    document.body.classList.remove('dmboarddragging');
    [].forEach.call(document.querySelectorAll('.dm-col-over'), function (c) { c.classList.remove('dm-col-over'); });
    if (!cancel) boardSaveCurrent();
    var board = d.n.closest('.dmboard');
    if (board) [].forEach.call(board.querySelectorAll(':scope > .dm-col'), function (c) { c.classList.toggle('dm-col-wide', !!c.querySelector('.mapcard')); });
    requestAnimationFrame(function () { drawMapSafe(); requestAnimationFrame(function () { drawMapSafe(); }); });
  }
  document.addEventListener('pointerup', function (e) { boardDragEnd(e, false); });
  document.addEventListener('pointercancel', function (e) { boardDragEnd(e, true); });
  document.addEventListener('click', function (e) { if (boardSuppressClick && e.target.closest && e.target.closest('.dm-dragsrc')) { e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener('dragstart', function (e) { if (e.target.closest && e.target.closest('.dm-dragsrc') && document.body.classList.contains('dmboardon')) e.preventDefault(); });
  if (boardMQ) { var boardMQfn = function () { boardSync(); drawMapSafe(); }; try { boardMQ.addEventListener('change', boardMQfn); } catch (e) { boardMQ.addListener(boardMQfn); } }
  window.addEventListener('storage', function (e) { if (e.key === 'cs-settings' || e.key === BOARD_KEY) { boardSync(); drawMapSafe(); if (e.key === 'cs-settings') {
      var before = {}, after = {};
      try { before = JSON.parse(e.oldValue || '{}') || {}; after = JSON.parse(e.newValue || '{}') || {}; } catch (x) { /* ignore */ }
      if ((before.zoomView === true) !== (after.zoomView === true) || (before.autoHideBar === true) !== (after.autoHideBar === true)) {
        try { renderMapTools(); } catch (x) { /* ignore */ }
        broadcastMap();
      }
    } } });   // v96: settings changed in another tab reach the Table

  /* v80: control hooks for the AI Dungeon Master panel (ai-dm.js). Only used when dm.html?aidm=1 and the AI DM switch is on. */
  var CSDM_API = {
    session: function () { return session; },
    startSession: function (cb) { if (!session) startSession(''); var n = 0, t = setInterval(function () { n++; if ((session && session.code) || n > 100) { clearInterval(t); if (cb) cb(session); } }, 100); },
    code: function () { return session ? session.code : ''; },
    mapOn: function () { return !!(MAP_ON && M && TBL); },
    map: function () { return M; },
    peers: function () {
      if (!session) return [];
      return Object.keys(session.peers).filter(function (id) { return !isViewer(session.peers[id]); }).map(function (id) { var p = session.peers[id]; return { id: id, summary: p.summary || null, down: !!p.linkDown }; });
    },
    send: function (id, d) { if (session) session.send(id, d); },
    broadcast: function (d) { if (session) Object.keys(session.peers).forEach(function (id) { session.send(id, d); }); },
    snapshot: function () {   // v89: includes Table 2's screens so Undo last turn restores them too
      return withDisp(1, function () {
        if (!TBL) return null;
        var b = JSON.parse(JSON.stringify(bundle()));
        if (T2_ON && T2PARK && T2PARK.TBL) withDisp(2, function () { b.table2Bundle = JSON.parse(JSON.stringify(bundle())); });
        return b;
      });
    },
    restore: function (b) {
      if (!MAP_ON || !b) return;
      withDisp(1, function () {   // v89: the AI DM works on Table 1
        TBL = loadBundle(JSON.parse(JSON.stringify(b))); M = TBL.tables[TBL.sel];
        if (ldIdx != null) ldIdx = showDefault();
        if (b.table2Bundle && T2_ON && T2PARK) withDisp(2, function () { TBL = loadBundle(JSON.parse(JSON.stringify(b.table2Bundle))); M = TBL.tables[TBL.sel]; if (ldIdx != null) ldIdx = showDefault(); });
      });
      if (session) Object.keys(session.peers).forEach(function (pid) { session.peers[pid].mapImg = null; session.peers[pid].mapImgF = null; });
      saveMap(); render(); drawLocalDisplay(); broadcastMap();
    },
    refresh: function () { if (!M) return; saveMap(); drawMap(); broadcastMap(); renderTokenList(); },
    showMapTab: function () { if (MAP_ON && session && dmTab !== 'map') setTab('map'); },
    bundledMaps: function () { return BUNDLED_MAPS.map(function (m) { return { slug: m.slug, name: m.name }; }); },
    /* v85: multi-map scene helpers (each table slot preserves its own tokens, monsters, props & fog; extra maps archive cleanly) */
    activeTableIndex: function () { return TBL ? TBL.sel : 0; },
    tableOfSheet: function (sid) { return tableOfSheet(sid); },
    tableInfo: function (i) {
      if (!TBL) return null;
      i = okIdx(i); var T = TBL.tables[i];
      return { idx: i, name: T.mapName || T.name || DEFAULT_NAMES[i], slug: T.mapSlug || '', map: T };
    },
    tables: function () {
      if (!TBL) return [];
      return TBL.tables.map(function (T, i) {
        return {
          idx: i,
          name: T.mapName || T.name || DEFAULT_NAMES[i],
          mapName: T.mapName || '',
          mapSlug: T.mapSlug || '',
          hasMap: !!(T.img || T.mapSlug),
          active: i === TBL.sel,
          pcs: T.tokens.filter(function (t) { return t.kind === 'pc' && !t.fam; }).map(function (t) { return { name: t.name, sheetId: t.sheetId, x: t.x, y: t.y }; }),
          monsters: T.tokens.filter(function (t) { return t.kind === 'monster'; }).map(function (t) { return { id: t.id, name: t.name, x: t.x, y: t.y }; }),
          props: propsOf(T).map(function (p) { return { id: p.id, key: p.key, label: p.label || '', x: p.x, y: p.y, n: p.n || 1 }; })
        };
      });
    },
    showTable: function (i) {
      if (!TBL) return false;
      i = okIdx(i);
      TBL.sel = i; M = TBL.tables[i];
      selectedTok = null; selectedProp = null; drag = null;
      TBL.show = i;
      viewerIds().forEach(function (pid) {
        var p = session.peers[pid];
        TBL.screens[screenKey(p, pid)] = i;
        if (p.vid) delete TBL.screens['p:' + pid];
        p.mapImg = null; sendMapTo(pid);
      });
      if (ldIdx != null) ldIdx = i;
      saveMap();
      if (dmTab === 'map') renderMapTab(); else { drawMap(); renderTokenList(); }
      renderScreens(); renderNow(); drawLocalDisplay(); broadcastMap();
      return true;
    },
    allMonsters: function () {
      if (!TBL) return [];
      var out = [];
      TBL.tables.forEach(function (T, i) {
        var mn = T.mapName || T.name || DEFAULT_NAMES[i];
        T.tokens.forEach(function (t) {
          if (t.kind === 'monster') out.push({ id: t.id, name: t.name, x: t.x, y: t.y, tableIdx: i, mapName: mn, mapSlug: T.mapSlug || '', token: t, map: T });
        });
      });
      return out;
    },
    allProps: function () {
      if (!TBL) return [];
      var out = [];
      TBL.tables.forEach(function (T, i) {
        var mn = T.mapName || T.name || DEFAULT_NAMES[i];
        propsOf(T).forEach(function (p) {
          out.push({ id: p.id, key: p.key, label: p.label || '', x: p.x, y: p.y, n: p.n || 1, tableIdx: i, mapName: mn, mapSlug: T.mapSlug || '', map: T });
        });
      });
      return out;
    },
    findPcAny: function (sheetIdOrName) {
      if (!TBL || !sheetIdOrName) return null;
      var q = String(sheetIdOrName).toLowerCase().trim();
      var byId = null, exact = null, partial = null;
      TBL.tables.forEach(function (T, i) {
        T.tokens.forEach(function (t) {
          if (t.kind !== 'pc' || t.fam) return;
          if (t.sheetId && String(t.sheetId).toLowerCase() === q) byId = { token: t, tableIdx: i, map: T };
          else if (String(t.name || '').toLowerCase() === q && !exact) exact = { token: t, tableIdx: i, map: T };
          else if (q && String(t.name || '').toLowerCase().indexOf(q) >= 0 && !partial) partial = { token: t, tableIdx: i, map: T };
        });
      });
      return byId || exact || partial;
    },
    findTokenAny: function (name) {
      if (!TBL || !name) return null;
      var q = String(name).toLowerCase().trim();
      var order = [TBL.sel].concat([0, 1, 2, 3].filter(function (i) { return i !== TBL.sel; }));
      for (var pass = 0; pass < 3; pass++) {
        for (var k = 0; k < order.length; k++) {
          var i = order[k], T = TBL.tables[i];
          var m1 = /^(.*\S)\s+1$/.exec(q);
          for (var j = 0; j < T.tokens.length; j++) {
            var t = T.tokens[j], nm = String(t.name || '').toLowerCase();
            if (pass === 0 && (nm === q || (m1 && nm === m1[1] && !T.tokens.some(function (x) { return String(x.name || '').toLowerCase() === q; })))) return { token: t, tableIdx: i, map: T };
            if (pass === 1 && q && nm.indexOf(q) === 0) return { token: t, tableIdx: i, map: T };
            if (pass === 2 && q && nm.indexOf(q) >= 0) return { token: t, tableIdx: i, map: T };
          }
        }
      }
      return null;
    },
    resolveMap: function (nameOrSlug) {
      var q = String(nameOrSlug || '').toLowerCase().trim();
      if (!q) return null;
      var aliases = {
        'main deck': 'sailing-ship-deck', 'top deck': 'sailing-ship-deck', 'upper deck': 'sailing-ship-deck', 'ship deck': 'sailing-ship-deck', 'ship main deck': 'sailing-ship-deck',
        'lower deck': 'ship-lower-deck', 'gun deck': 'ship-lower-deck', 'ship hull': 'ship-lower-deck', 'inside ship': 'ship-lower-deck', 'below deck': 'ship-lower-deck',
        'cargo hold': 'ship-cargo-hold', 'cargo deck': 'ship-cargo-hold', 'cargo': 'ship-cargo-hold', 'ship brig': 'ship-cargo-hold', 'bottom deck': 'ship-cargo-hold', 'hold': 'ship-cargo-hold'
      };
      if (aliases[q]) {
        var aliased = BUNDLED_MAPS.filter(function (m) { return m.slug === aliases[q]; })[0];
        if (aliased) return aliased;
      }
      return BUNDLED_MAPS.filter(function (m) { return m.slug === q || m.name.toLowerCase() === q; })[0] ||
        BUNDLED_MAPS.filter(function (m) { return m.slug.indexOf(q) >= 0 || m.name.toLowerCase().indexOf(q) >= 0 || q.indexOf(m.name.toLowerCase()) >= 0; })[0] || null;
    },
    ensureMapTable: function (nameOrSlug) {
      if (!TBL || !M) return Promise.resolve(null);
      var item = this.resolveMap(nameOrSlug);
      if (!item) return Promise.resolve(null);
      // 1. Already loaded in one of the 4 table slots?
      for (var i = 0; i < 4; i++) {
        var Ti = TBL.tables[i];
        if (Ti.mapSlug === item.slug || (Ti.mapName && Ti.mapName.toLowerCase() === item.name.toLowerCase())) {
          if (!Ti.mapSlug) Ti.mapSlug = item.slug;
          return Promise.resolve({ idx: i, item: item, map: Ti });
        }
      }
      // 2. Choose target slot: current empty slot -> any empty slot -> non-active slot with 0 PCs -> any slot with 0 PCs -> non-active slot
      var pcCount = function (idx) { return TBL.tables[idx].tokens.filter(function (t) { return t.kind === 'pc' && !t.fam; }).length; };
      var isEmpty = function (idx) { var T = TBL.tables[idx]; return !T.img && !T.mapSlug && !T.tokens.some(function (t) { return t.kind === 'monster'; }) && !propsOf(T).length; };
      var target = -1;
      if (isEmpty(TBL.sel)) target = TBL.sel;
      if (target < 0) { for (var e = 0; e < 4; e++) { if (isEmpty(e)) { target = e; break; } } }
      if (target < 0) { for (var n = 0; n < 4; n++) { if (n !== TBL.sel && pcCount(n) === 0) { target = n; break; } } }
      if (target < 0) { for (var z = 0; z < 4; z++) { if (pcCount(z) === 0) { target = z; break; } } }
      if (target < 0) target = (TBL.sel + 1) % 4;
      // Archive existing map in target slot if it had one
      var dst = TBL.tables[target];
      if (!TBL.mapArchive) TBL.mapArchive = {};
      if (dst.mapSlug && dst.mapSlug !== item.slug) {
        TBL.mapArchive[dst.mapSlug] = {
          mapSlug: dst.mapSlug, mapName: dst.mapName || dst.name, name: dst.name,
          img: dst.img, imgId: dst.imgId, w: dst.w, h: dst.h, grid: dst.grid, cols: dst.cols,
          fogOn: dst.fogOn, fog: fogCopy(dst),
          tokens: JSON.parse(JSON.stringify(dst.tokens.filter(function (t) { return t.kind !== 'pc'; }))),
          props: JSON.parse(JSON.stringify(propsOf(dst)))
        };
      }
      // Restore from archive if previously visited
      var arch = TBL.mapArchive[item.slug];
      if (arch && arch.img) {
        var keepPcs = dst.tokens.filter(function (t) { return t.kind === 'pc'; });
        dst.img = arch.img; dst.imgId = arch.imgId || ('m' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5));
        dst.w = arch.w || 4; dst.h = arch.h || 3; dst.grid = !!arch.grid; dst.cols = arch.cols || 20;
        dst.fogOn = !!arch.fogOn; dst.fog = arch.fog ? JSON.parse(JSON.stringify(arch.fog)) : { cols: 48, rows: window.CSMap.fogRows(48, dst.h / dst.w * 48), cells: window.CSMap.newFog(48, window.CSMap.fogRows(48, dst.h / dst.w * 48), 0) };
        dst.tokens = keepPcs.concat(JSON.parse(JSON.stringify(arch.tokens || [])));
        dst.props = JSON.parse(JSON.stringify(arch.props || []));
        dst.mapSlug = item.slug; dst.mapName = item.name; dst.name = item.name.slice(0, 24);
        if (session) Object.keys(session.peers).forEach(function (pid) { session.peers[pid].mapImg = null; });
        saveMap();
        return Promise.resolve({ idx: target, item: item, map: dst });
      }
      // Otherwise fetch bundled WebP and apply to target slot
      return fetch('maps/' + item.slug + '.webp').then(function (res) { if (!res.ok) throw new Error('fetch'); return res.blob(); })
        .then(function (blob) { return window.CSMap.compressMap(blob, true); })
        .then(function (r) { return withDisp(1, function () {   // v89: AI DM map loads land on Table 1
          var keepPcs2 = dst.tokens.filter(function (t) { return t.kind === 'pc'; });
          dst.img = r.img; dst.w = r.w; dst.h = r.h;
          dst.imgId = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
          dst.mapSlug = item.slug; dst.mapName = item.name; dst.name = item.name.slice(0, 24);
          dst.tokens = keepPcs2;
          dst.props = [];
          dst.fogOn = false;
          var fr = window.CSMap.fogRows(48, dst.h / dst.w * 48);
          dst.fog = { cols: 48, rows: fr, cells: window.CSMap.newFog(48, fr, 0) };
          if (session) Object.keys(session.peers).forEach(function (pid) { session.peers[pid].mapImg = null; });
          saveMap();
          return { idx: target, item: item, map: dst };
        }); }, function () { return null; });
    },
    setMap: function (nameOrSlug, opts) {
      if (!TBL || !M) return Promise.resolve(false);
      var self = this;
      // Check if the party is already split across multiple tables
      var pcTables = {};
      TBL.tables.forEach(function (T, i) { if (T.tokens.some(function (t) { return t.kind === 'pc' && !t.fam; })) pcTables[i] = true; });
      var split = Object.keys(pcTables).length > 1;
      return self.ensureMapTable(nameOrSlug).then(function (res) { return withDisp(1, function () {
        if (!res) return false;
        if (!split || (opts && opts.party === true)) {
          // Move all PCs (and their familiars) to the destination map when traveling as a whole party
          var sids = [];
          TBL.tables.forEach(function (T) { T.tokens.forEach(function (t) { if (t.kind === 'pc' && t.sheetId && sids.indexOf(t.sheetId) < 0) sids.push(t.sheetId); }); });
          sids.forEach(function (sid) { if (tableOfSheet(sid) !== res.idx) moveSheetTo(sid, res.idx); });
        }
        self.showTable(res.idx);
        return res.item.name;
      }); });
    },
    moveToMap: function (targetName, mapNameOrSlug, xFrac, yFrac) {
      if (!TBL || !M) return Promise.resolve(null);
      var self = this;
      return self.ensureMapTable(mapNameOrSlug).then(function (res) { return withDisp(1, function () {
        if (!res) return null;
        var toIdx = res.idx, dst = res.map;
        var pcHit = self.findPcAny(targetName);
        if (pcHit && pcHit.token && pcHit.token.sheetId) {
          var sid = pcHit.token.sheetId, fromIdx = pcHit.tableIdx;
          if (fromIdx !== toIdx) {
            moveSheetTo(sid, toIdx);
            // Also bring any familiar owned by this player that was on the same source table
            TBL.tables[fromIdx].tokens.slice().forEach(function (ft) {
              if (ft.kind === 'pc' && ft.fam && ft.ownerId === sid && ft.sheetId) moveSheetTo(ft.sheetId, toIdx);
            });
          }
          var moved = dst.tokens.filter(function (t) { return t.kind === 'pc' && !t.fam && t.sheetId === sid; })[0];
          if (moved) {
            if (xFrac != null && isFinite(xFrac)) moved.x = Math.max(0.02, Math.min(0.98, xFrac));
            if (yFrac != null && isFinite(yFrac)) moved.y = Math.max(0.02, Math.min(0.98, yFrac));
          }
          self.showTable(toIdx);
          return { kind: 'pc', name: moved ? moved.name : pcHit.token.name, sheetId: sid, mapName: res.item.name, mapSlug: res.item.slug, tableIdx: toIdx };
        }
        var tokHit = self.findTokenAny(targetName);
        if (tokHit && tokHit.token && tokHit.token.kind === 'monster') {
          var mt = tokHit.token;
          if (tokHit.tableIdx !== toIdx) {
            tokHit.map.tokens = tokHit.map.tokens.filter(function (x) { return x !== mt; });
            dst.tokens.push(mt);
          }
          mt.x = xFrac != null && isFinite(xFrac) ? Math.max(0.02, Math.min(0.98, xFrac)) : (mt.x || 0.5);
          mt.y = yFrac != null && isFinite(yFrac) ? Math.max(0.02, Math.min(0.98, yFrac)) : (mt.y || 0.5);
          self.showTable(toIdx);
          return { kind: 'monster', name: mt.name, mapName: res.item.name, mapSlug: res.item.slug, tableIdx: toIdx };
        }
        return null;
      }); });
    },
    revealFog: function (x, y, radius) {
      if (!M) return;
      if (!M.fogOn) { M.fogOn = true; window.CSMap.fogFill(M.fog, 1); }
      window.CSMap.fogBrush(M.fog, x, y, radius, 0);
      this.refresh();
    },
    coverFog: function () { if (!M) return; M.fogOn = true; window.CSMap.fogFill ? window.CSMap.fogFill(M.fog, 1) : M.fog.cells.forEach(function (v, i, a) { a[i] = 1; }); this.refresh(); },
    findToken: function (name) {
      if (!M) return null;
      var q = String(name || '').toLowerCase().trim();
      var m1 = /^(.*\S)\s+1$/.exec(q);
      if (m1 && !M.tokens.some(function (t) { return String(t.name || '').toLowerCase() === q; })) {
        var base = M.tokens.filter(function (t) { return String(t.name || '').toLowerCase() === m1[1]; })[0];
        if (base) return base;
      }
      var exact = M.tokens.filter(function (t) { return String(t.name || '').toLowerCase() === q; })[0];
      if (exact) return exact;
      return M.tokens.filter(function (t) { return q && String(t.name || '').toLowerCase().indexOf(q) === 0; })[0] ||
        M.tokens.filter(function (t) { return q && String(t.name || '').toLowerCase().indexOf(q) >= 0; })[0] || null;
    },
    spawnMonster: function (name, x, y, ruleset) {
      if (!M) return null;
      name = String(name || 'Monster').slice(0, 20);
      var n = M.tokens.filter(function (t) { return t.kind === 'monster'; }).length;
      var same = M.tokens.filter(function (t) { return t.kind === 'monster' && String(t.name).replace(/\s+\d+$/, '') === name; }).length;
      var label = (same ? name + ' ' + (same + 1) : name).slice(0, 20);
      var tok = { id: 'm-' + uid(), kind: 'monster', name: label, color: window.CSMap.COLORS[n % window.CSMap.COLORS.length], x: x, y: y, hidden: false, size: window.CSMap.normSize(monsterSize(name) || 'Medium'), monster: true };
      if (ruleset === '2024') tok.ruleset = '2024';
      M.tokens.push(tok); this.refresh();
      return tok;
    },
    removeToken: function (t) { if (!M) return; M.tokens = M.tokens.filter(function (x) { return x !== t; }); this.refresh(); },
    monsterStats: function (name, ruleset) { try { return monsterStat(name, ruleset); } catch (e) { return null; } },
    /* v84: AI DM map props. The 27 bundled sculpted props, and add / remove on the current table. */
    propsOn: function () { return propsMaster(); },
    enableProps: function () {
      if (propsMaster()) return false;
      var s = settings(); s.props = true;
      try { localStorage.setItem('cs-settings', JSON.stringify(s)); } catch (e) { /* ignore */ }
      render(); return true;
    },
    propList: function () {
      var out = [];
      ((window.CSMap && window.CSMap.PROP_GROUPS) || []).forEach(function (g) { g[1].forEach(function (r) { out.push({ key: r[0], name: r[1], size: r[2], group: g[0] }); }); });
      return out;
    },
    props: function () { return M ? propsOf(M).slice() : []; },
    addProp: function (key, x, y, n, label) {
      if (!M || !window.CSMap.PROP_META[key]) return null;
      var p = { id: 'prop-' + uid(), key: key, x: Math.max(0.01, Math.min(0.99, x)), y: Math.max(0.01, Math.min(0.99, y)), n: window.CSMap.propN(n) };
      if (label) p.label = String(label).slice(0, 60);
      propsOf(M).push(p); propChanged();
      return p;
    },
    removeProps: function (ids) {
      if (!M) return 0;
      var before = propsOf(M).length;
      M.props = propsOf(M).filter(function (p) { return ids.indexOf(p.id) < 0; });
      propChanged();
      return before - M.props.length;
    }
  };
  /* v89: every AI DM hook runs against Table 1, even while the DM is editing Table 2. Promise results are
     delivered back in Table 1's context too, and the edited display is redrawn afterwards. */
  window.CSDM = {};
  Object.keys(CSDM_API).forEach(function (k) {
    var f = CSDM_API[k];
    if (typeof f !== 'function' || k === 'snapshot' || k === 'restore') { window.CSDM[k] = f; return; }
    window.CSDM[k] = function () {
      var self = this, args = arguments;
      if (!T2_ON || !T2PARK || editDisp === 1) return f.apply(self, args);
      var r = withDisp(1, function () { return f.apply(self, args); });
      if (r && typeof r.then === 'function') {
        return r.then(function (v) {
          if (editDisp === 1) return v;
          var w = withDisp(1, function () { return v; });
          try { if (dmTab === 'map') drawMap(); drawLocalDisplay(); } catch (e) { /* ignore */ }
          return w;
        });
      }
      try { if (dmTab === 'map') drawMap(); drawLocalDisplay(); } catch (e) { /* ignore */ }
      return r;
    };
  });
})();
