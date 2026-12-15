
/* v22: DM tools page. Hosts a table session (PeerJS) and shows the party live. Read-only in this stage. */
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
        onChange: function () { renderParty(); }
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
    if (!s) return el('div', { class: 'dmcard', 'data-peer': peerId }, [el('p', { class: 'mmsg', text: 'Player connected, waiting for their character\u2026' })]);
    var hp = (s.hp !== '' ? s.hp : '?') + ' / ' + (s.hpMax !== '' ? s.hpMax : '?') + (s.hpTemp ? ' (+' + s.hpTemp + ' temp)' : '');
    var img = s.portrait && /^data:image\/(jpeg|png|webp|gif);base64,/.test(s.portrait) ? el('img', { class: 'dmportrait', src: s.portrait, alt: '' }) : el('div', { class: 'dmportrait none', 'aria-hidden': 'true', text: (s.name || '?').slice(0, 1) });
    var conds = Array.isArray(s.conditions) ? s.conditions : [];
    var slots = Array.isArray(s.slots) ? s.slots : [];
    return el('div', { class: 'dmcard', 'data-peer': peerId, 'data-sheet': s.id || '' }, [
      el('div', { class: 'dmhead' }, [img, el('div', { class: 'dmname' }, [el('b', { text: s.name || 'Unnamed' }), s.type === 'familiar' ? el('span', { class: 'badge', text: 'Familiar' }) : null])]),
      el('div', { class: 'dmstats' }, [stat('HP', hp, 'hp'), stat('AC', s.ac !== '' && s.ac != null ? s.ac : '\u2014')]),
      el('div', { class: 'dmline' }, [el('small', { text: 'Conditions' }), el('span', { class: 'dmconds' }, conds.length ? conds.map(function (c) { return el('span', { class: 'dmchip', text: String(c) }); }) : [el('span', { class: 'dmmuted', text: 'None' })])]),
      s.type === 'familiar' ? null : el('div', { class: 'dmline' }, [el('small', { text: 'Spell slots used' }), el('span', { class: 'dmslots' }, slots.length ? slots.map(function (x) { return el('span', { class: 'dmslot' + (x.used >= x.max ? ' spent' : ''), text: 'L' + x.l + ': ' + x.used + '/' + x.max }); }) : [el('span', { class: 'dmmuted', text: 'None' })])]),
      s.conc ? el('div', { class: 'dmline conc' }, [el('small', { text: 'Concentrating' }), el('span', { text: String(s.conc) })]) : null
    ]);
  }
  function renderParty() {
    var box = document.getElementById('dm-party'); if (!box || !session) return;
    var ids = Object.keys(session.peers);
    var cnt = document.getElementById('dm-count'); if (cnt) cnt.textContent = ids.length + (ids.length === 1 ? ' player' : ' players');
    if (!ids.length) { box.replaceChildren(el('div', { class: 'empty', id: 'dm-empty' }, [el('b', { text: 'No players yet' }), 'Players turn on Settings \u203a Table connect, tap "Join table" on their character and enter the code or scan the QR.'])); return; }
    box.replaceChildren.apply(box, ids.map(function (id) { return partyCard(id, session.peers[id]); }));
  }
  function render() {
    var bar = el('div', { class: 'bar' }, [el('a', { class: 'back', href: 'index.html', text: '\u2039 Sheets' }), el('h1', { text: 'DM tools' })]);
    var body = el('div', { class: 'home dmbody' });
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
        el('button', { class: 'btn alt', id: 'dm-end', text: 'End session', onclick: endSession })]));
      body.append(el('div', { class: 'dmpartyhd' }, [el('h2', { text: 'Party' }), el('span', { id: 'dm-count', class: 'dmmuted' })]));
      body.append(el('div', { id: 'dm-party', class: 'dmparty' }));
    }
    body.append(el('p', { class: 'appver', text: 'Version ' + (window.APP_VERSION || '') }));
    app.replaceChildren(bar, body);
    paintStatus();
    if (session) renderParty();
  }
  applyTheme();
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme); } catch (e) { /* old Safari */ }
  render();
  var prev = savedCode();
  if (prev) startSession(prev);   // page reloaded during a session: host the same code again
  window.addEventListener('online', function () { /* PeerJS reconnect handled in table.js */ });
  if ('serviceWorker' in navigator) window.addEventListener('load', function () { navigator.serviceWorker.register('service-worker.js').catch(function () {}); });
})();
