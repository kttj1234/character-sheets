
/* v24: passcode gate for every page. One passcode for the link, checked against the salted
   PBKDF2-SHA256 hash in gate-config.js. A correct entry is remembered on this device, keyed to
   the current salt and hash, so a new passcode makes every device ask again.
   A light privacy gate, not encryption. */
(function () {
  'use strict';
  var root = document.documentElement;
  var KEY = 'cs-gate-ok', OLD = 'cs-passcode';
  try { localStorage.removeItem(OLD); } catch (e) { /* ignore */ }   // v22 per-device passcode, no longer used
  root.classList.add('gate-pending');
  var cfg = window.CS_GATE;
  function token() { return cfg ? cfg.salt + ':' + cfg.hash : ''; }
  function remembered() { try { return !!cfg && localStorage.getItem(KEY) === token(); } catch (e) { return false; } }
  function remember() { try { localStorage.setItem(KEY, token()); } catch (e) { /* ignore */ } }
  function hex(buf) { var a = new Uint8Array(buf), s = ''; for (var i = 0; i < a.length; i++) s += (a[i] < 16 ? '0' : '') + a[i].toString(16); return s; }
  function unhex(h) { var a = new Uint8Array(h.length / 2); for (var i = 0; i < a.length; i++) a[i] = parseInt(h.substr(i * 2, 2), 16); return a; }
  function derive(code) {
    if (!window.crypto || !crypto.subtle || !crypto.subtle.importKey) return Promise.reject(new Error('nocrypto'));
    var enc = new TextEncoder();
    return crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']).then(function (k) {
      return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(cfg.salt), iterations: cfg.iter | 0 }, k, 256);
    }).then(hex);
  }
  function same(a, b) { if (a.length !== b.length) return false; var d = 0; for (var i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
  function applyTheme() {
    var t = ''; try { t = (JSON.parse(localStorage.getItem('cs-settings') || '{}') || {}).theme || ''; } catch (e) { /* ignore */ }
    if (t === 'light' || t === 'dark') root.setAttribute('data-theme', t);
  }
  function unlock() {
    root.classList.remove('gate-pending'); root.classList.remove('gate-locked'); root.classList.add('gate-open');
    var g = document.getElementById('gate'); if (g) g.remove();
  }
  if (remembered()) { unlock(); return; }

  function show() {
    if (document.getElementById('gate')) return;
    applyTheme();
    var inp = document.createElement('input');
    inp.type = 'password'; inp.id = 'gate-code'; inp.className = 'pinin gatein'; inp.autocomplete = 'off';
    inp.setAttribute('aria-label', 'Passcode'); inp.placeholder = 'Passcode'; inp.setAttribute('autocapitalize', 'off'); inp.spellcheck = false;
    var err = document.createElement('p'); err.className = 'pnote gateerr'; err.id = 'gate-err'; err.hidden = true; err.setAttribute('role', 'alert');
    var btn = document.createElement('button'); btn.type = 'submit'; btn.className = 'btn'; btn.id = 'gate-unlock'; btn.textContent = 'Unlock';
    var form = document.createElement('form'); form.className = 'passbox gatebox'; form.id = 'gate-form';
    var h = document.createElement('h1'); h.className = 'gatetitle'; h.textContent = 'Character Sheets';
    var m = document.createElement('p'); m.className = 'mmsg'; m.textContent = 'Enter the table passcode to open.';
    form.append(h, m, inp, err, btn);
    var g = document.createElement('div'); g.className = 'passlock gate'; g.id = 'gate'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-modal', 'true'); g.setAttribute('aria-label', 'Passcode');
    g.append(form);
    var busy = false;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy) return;
      if (!cfg) { err.textContent = 'The passcode settings could not be loaded. Connect to the internet once.'; err.hidden = false; return; }
      busy = true; btn.disabled = true;
      derive(inp.value).then(function (hh) {
        busy = false; btn.disabled = false;
        if (same(hh, cfg.hash)) { remember(); unlock(); }
        else { err.textContent = 'Wrong passcode.'; err.hidden = false; inp.value = ''; inp.focus(); }
      }, function () {
        busy = false; btn.disabled = false;
        err.textContent = 'This browser cannot check the passcode here. Open the https:// link in Safari or Chrome.'; err.hidden = false;
      });
    });
    document.body.append(g);
    root.classList.remove('gate-pending'); root.classList.add('gate-locked');
    try { inp.focus(); } catch (e) { /* ignore */ }
  }
  if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
})();
