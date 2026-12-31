/* v84: AI DM places / removes map props (place_prop, remove_prop) and can move player tokens
   (move_player / move_token) with a combat Speed limit and the host toggle "Let AI move player tokens".
   v82: Voice output selector (Host computer / Table screen / Individual phones).
   v80: AI Dungeon Master (optional, Settings > Table & DM > AI Dungeon Master, off by default).
   Host side: dm.html?aidm=1 shows the AI DM panel on top of the normal DM tools. It hosts the normal table
   session, asks an AI provider for structured turns (narration + dialogue + table actions), speaks on this
   device's speaker, and drives the DM map, monsters, fog, Soundscapes, dice prompts, whispers and loot.
   Player side: index.html shows a compact AI DM bar on a sheet that has joined an AI DM table.
   API keys are kept only in this browser's localStorage and are never exported. */
(function () {
  'use strict';
  var IS_DM = /dm\.html$/i.test(location.pathname) || !!document.body && document.body.classList.contains('dmpage');
  function settings() { try { return JSON.parse(localStorage.getItem('cs-settings') || '{}') || {}; } catch (e) { return {}; } }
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
  function toast(msg, ms) {
    var t = document.getElementById('toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, ms || 2600);
  }
  function lsGet(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function clone(o) { return JSON.parse(JSON.stringify(o == null ? null : o)); }
  function uid() { return Math.random().toString(36).slice(2, 9); }
  function clean(s, max) { return String(s == null ? '' : s).replace(/<\s*\/?\s*[a-z!][^>]*>/gi, '').slice(0, max || 4000); }
  function download(text, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name;
    document.body.append(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* =====================================================================
     PLAYER SIDE
     ===================================================================== */
  if (!IS_DM) { playerSide(); return; }

  function playerSide() {
    var S = null;            // window.CSSheets
    var active = false, state = null;
    var bar = null, logOpen = false, transcript = '', listening = false, recog = null;
    var rolls = [], whispers = [], loots = [], log = [];
    var applied = lsGet('cs-aidm-applied', {});   // loot ids already added on this device
    // v82: Individual phones voice output. This phone speaks AI DM narration + NPC dialogue only when the host
    // picked "Individual phones" and this player has not muted voice on this phone. Secret whispers are never spoken.
    var pMuted = lsGet('cs-aidm-player-voice-muted', false) === true;
    var pUnlocked = false, pPending = null, seenSpeak = {};
    var PSTYLES = {
      narrator: { pitch: 1, rate: 1 }, gruff: { pitch: 0.6, rate: 0.9 }, sly: { pitch: 1.2, rate: 1.08 }, regal: { pitch: 0.85, rate: 0.88 },
      mystical: { pitch: 1.35, rate: 0.82 }, jovial: { pitch: 1.1, rate: 1.12 }, nervous: { pitch: 1.45, rate: 1.18 }, ancient: { pitch: 0.5, rate: 0.78 }
    };
    function pVoices() { try { return window.speechSynthesis ? speechSynthesis.getVoices() || [] : []; } catch (e) { return []; } }
    function pScore(v) {
      var n = (v.name || '') + ' ' + (v.voiceURI || ''), s = 0;
      if (/natural/i.test(n)) s += 50;
      if (/online/i.test(n)) s += 10;
      if (/enhanced|premium|siri/i.test(n)) s += 40;
      if (/google/i.test(n)) s += 30;
      if (/^en/i.test(v.lang || '')) s += 20;
      if (/en-US/i.test(v.lang || '')) s += 3;
      return s;
    }
    function pStop() { pPending = null; try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* ignore */ } }
    function pSpeak(segs, rate, narrator) {
      if (pMuted || !window.speechSynthesis || !Array.isArray(segs)) return;
      try { speechSynthesis.cancel(); } catch (e) { /* ignore */ }
      var rv = pVoices().slice().sort(function (a, b) { return pScore(b) - pScore(a); });
      var started = false;
      segs.forEach(function (sg) {
        if (!sg || !sg.text) return;
        var u = new SpeechSynthesisUtterance(clean(sg.text, 2000));
        var st = PSTYLES[sg.style] || PSTYLES.narrator;
        var v = null;
        if (sg.npc && rv.length) v = sg.voice ? (rv.filter(function (x) { return x.name === sg.voice; })[0] || rv[(sg.voiceIdx || 0) % rv.length]) : rv[(sg.voiceIdx || 0) % rv.length];
        else if (!sg.npc && narrator) v = rv.filter(function (x) { return x.name === narrator; })[0];
        if (!v && rv.length) v = rv[0];
        if (v) { try { u.voice = v; u.lang = v.lang; } catch (e) { /* v82: ignore voices the browser will not accept */ } }
        u.pitch = st.pitch; u.rate = Math.max(0.3, Math.min(2.5, (Number(rate) || 1) * st.rate));
        u.addEventListener('start', function () { started = true; pUnlocked = true; hideEnable(); });
        u.addEventListener('error', function (ev) { if (ev && ev.error === 'not-allowed') { pUnlocked = false; pPending = [segs, rate, narrator]; showEnable(); } });
        try { speechSynthesis.speak(u); } catch (e) { /* ignore */ }
      });
      // phones often block speech until the player taps the page: offer a one-tap enable pill
      if (!pUnlocked) setTimeout(function () { if (!pUnlocked && !started && !pMuted) { pPending = [segs, rate, narrator]; showEnable(); } }, 1200);
    }
    var enablePill = null;
    function showEnable() {
      if (enablePill && enablePill.isConnected) return;
      enablePill = el('button', { type: 'button', class: 'aidmvoicepill', id: 'aidm-voice-enable', text: '\uD83D\uDD0A Tap to enable AI DM voice' });
      enablePill.addEventListener('click', function () {
        pUnlocked = true; hideEnable();
        var q = pPending; pPending = null;
        if (q) pSpeak(q[0], q[1], q[2]);
        else { try { var u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) { /* ignore */ } }
      });
      document.body.append(enablePill);
    }
    function hideEnable() { if (enablePill) { enablePill.remove(); enablePill = null; } }
    ['pointerdown', 'touchend', 'keydown'].forEach(function (ev) { document.addEventListener(ev, function () { pUnlocked = true; }, true); });
    function phonesMode() { return !!(state && state.voiceOut === 'phones'); }
    function sheets() { return window.CSSheets; }
    function send(d) { var s = sheets(); if (s) s.send(d); }
    function mySheet() { var s = sheets(); return s ? s.sheet() : null; }

    function hello() {
      var s = sheets(), sh = mySheet(); if (!s || !sh) return;
      var st = {}; try { st = s.stats(sh); } catch (e) { st = {}; }
      send({ type: 'aidmhello', stats: st, locked: !!s.locked(sh) });
    }

    window.CSAIPlayer = { onData: onData, state: function () { return { active: active, rolls: rolls, whispers: whispers, loots: loots, log: log }; } };

    function onData(d) {
      if (d.type === 'aidm') {
        var was = active;
        active = !!d.on;
        if (active) { state = d; if (Array.isArray(d.log)) log = d.log; if (!was) hello(); }
        else { rolls = []; pStop(); hideEnable(); }
        if (!phonesMode()) hideEnable();
        render();
        return;
      }
      if (d.type === 'aidm-speak') {
        if (d.target !== 'phones' || !phonesMode()) return;   // host / table output: phones stay silent
        if (d.id && seenSpeak[d.id]) return; seenSpeak[d.id] = 1;
        pSpeak(d.segments, d.rate, d.narrator);
        return;
      }
      if (d.type === 'aidm-stop-speak') { pStop(); hideEnable(); return; }
      if (!active && d.type !== 'aidm') active = true;
      if (d.type === 'aidmroll') { rolls = rolls.filter(function (r) { return r.id !== d.id; }); rolls.push(d); }
      else if (d.type === 'aidmwhisper') { whispers.push({ id: d.id || uid(), text: clean(d.text, 1500), from: clean(d.from || 'AI DM', 60) }); }
      else if (d.type === 'aidmloot') { loots = loots.filter(function (l) { return l.id !== d.id; }); loots.push(d); }
      else if (d.type === 'aidmhp') applyHp(d);
      else if (d.type === 'aidmcond') applyCond(d);
      else if (d.type === 'aidmundo') undoLoot(d);
      render();
    }

    function hpNow(sh) { var d = sh.data, c = parseInt(d.hp_current, 10); if (isFinite(c)) return c; c = parseInt(sh.type === 'familiar' ? d.hp : d.hp_max, 10); return isFinite(c) ? c : 0; }
    function applyHp(d) {
      var sh = mySheet(); if (!sh) return;
      var dd = sh.data;
      if (d.set != null) { dd.hp_current = String(Math.max(0, d.set | 0)); if (d.temp != null) dd.hp_temp = d.temp ? String(d.temp) : ''; }
      else if (d.heal) { var mx = parseInt(sh.type === 'familiar' ? dd.hp : dd.hp_max, 10), c = hpNow(sh) + (d.heal | 0); if (isFinite(mx)) c = Math.min(c, mx); dd.hp_current = String(c); }
      else if (d.damage) {
        var n = d.damage | 0, t = parseInt(dd.hp_temp, 10) || 0, soak = Math.min(t, n);
        if (t) dd.hp_temp = t - soak > 0 ? String(t - soak) : '';
        dd.hp_current = String(Math.max(0, hpNow(sh) - (n - soak)));
      }
      sheets().save(sh); sheets().refresh();
      send({ type: 'aidmhpack', hp: hpNow(sh) });
    }
    function condKey(name) { return String(name || '').toLowerCase().replace(/[^a-z]/g, ''); }
    function applyCond(d) {
      var sh = mySheet(); if (!sh) return;
      var k = 'cond_' + condKey(d.condition);
      if (d.add === false) delete sh.data[k]; else sh.data[k] = true;
      sheets().save(sh); sheets().refresh();
    }

    function num(v) { var n = parseInt(v, 10); return isFinite(n) ? n : 0; }
    function addLoot(l) {
      var sh = mySheet(); if (!sh || sheets().locked(sh)) return;
      var d = sh.data;
      ['cp', 'sp', 'ep', 'gp', 'pp'].forEach(function (c) { if (l[c]) d[c] = String(num(d[c]) + num(l[c])); });
      if (l.gold) d.gp = String(num(d.gp) + num(l.gold));
      var items = Array.isArray(l.items) ? l.items : [];
      if (items.length) { var cur = String(d.treasure || '').replace(/\s+$/, ''); d.treasure = (cur ? cur + '\n' : '') + items.map(function (x) { return clean(x, 120); }).join('\n'); }
      if (l.xp) d.xp = String(num(d.xp) + num(l.xp));
      if (l.levelUp) d.ai_levelup = String(clean(l.levelUp === true ? 'Milestone level-up awarded by the AI DM' : l.levelUp, 200));
      sheets().save(sh);
      applied[l.id] = { cp: l.cp, sp: l.sp, ep: l.ep, gp: l.gp, pp: l.pp, gold: l.gold, items: items, xp: l.xp };
      lsSet('cs-aidm-applied', applied);
      l.added = true;
      send({ type: 'aidmlootack', id: l.id });
      toast('Added to your sheet');
      sheets().refresh(); render();
    }
    function undoLoot(d) {
      var ids = Array.isArray(d.lootIds) ? d.lootIds : [];
      ids.forEach(function (id) {
        var a = applied[id]; if (!a) return;
        var sh = mySheet(); if (!sh) return;
        var dd = sh.data;
        ['cp', 'sp', 'ep', 'gp', 'pp'].forEach(function (c) { if (a[c]) dd[c] = String(num(dd[c]) - num(a[c])); });
        if (a.gold) dd.gp = String(num(dd.gp) - num(a.gold));
        if (a.xp) dd.xp = String(num(dd.xp) - num(a.xp));
        if (a.items && a.items.length) {
          var lines = String(dd.treasure || '').split('\n');
          a.items.forEach(function (it) { var i = lines.lastIndexOf(clean(it, 120)); if (i >= 0) lines.splice(i, 1); });
          dd.treasure = lines.join('\n');
        }
        delete applied[id]; sheets().save(sh);
      });
      if (ids.length) { lsSet('cs-aidm-applied', applied); loots = loots.filter(function (l) { return ids.indexOf(l.id) < 0; }); sheets().refresh(); }
    }

    function submitRoll(r, total, breakdown, mode) {
      send({ type: 'aidmrollresult', id: r.id, total: total, breakdown: breakdown, mode: mode });
      rolls = rolls.filter(function (x) { return x.id !== r.id; });
      render();
    }
    function rollInApp(r) {
      var sh = mySheet(), mod = 0;
      if (sh) { try { mod = sheets().rollMod(sh, r.kind, r.ability, r.skill) || 0; } catch (e) { mod = 0; } }
      var die = 1 + Math.floor(Math.random() * 20);
      submitRoll(r, die + mod, 'd20: ' + die + ' ' + (mod < 0 ? '- ' + (-mod) : '+ ' + mod) + ' = ' + (die + mod), 'app');
    }

    function SR() { return window.SpeechRecognition || window.webkitSpeechRecognition; }
    function startListen(onText) {
      var R = SR(); if (!R) { toast('Voice input is not available in this browser. Type your action instead.', 4000); return; }
      try { recog = new R(); } catch (e) { return; }
      recog.lang = 'en-US'; recog.interimResults = true; recog.continuous = false;
      listening = true;
      recog.onresult = function (e) { var t = ''; for (var i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; transcript = t; onText(t); };
      recog.onend = function () { listening = false; render(); };
      recog.onerror = function () { listening = false; render(); };
      try { recog.start(); } catch (e) { listening = false; }
      render();
    }
    function stopListen() { if (recog) { try { recog.stop(); } catch (e) { /* ignore */ } } }

    function sendAction(text) {
      text = String(text || '').trim(); if (!text) return;
      send({ type: 'aidmaction', text: text.slice(0, 1000) });
      log = log.concat([{ who: 'You', text: text, mine: true }]);
      transcript = '';
      toast('Sent to the AI DM');
      render();
    }

    function rollCard(r) {
      var ABN = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
      var abn = ABN[String(r.ability || '').toLowerCase().slice(0, 3)] || r.ability || '';
      var what = (r.kind === 'save' ? abn + ' saving throw' : r.kind === 'attack' ? 'attack roll' : (r.skill ? r.skill + ' check' : abn + ' check')).trim();
      var phys = el('input', { type: 'number', class: 'aidmphys', id: 'aidm-phys-' + r.id, inputmode: 'numeric', placeholder: 'Total', 'aria-label': 'Physical dice total' });
      return el('div', { class: 'aidmcard aidmroll', 'data-roll': r.id, role: 'dialog', 'aria-label': 'Roll prompt' }, [
        el('b', { class: 'aidmcardhd', text: '\uD83C\uDFB2 The AI DM asks you to roll' }),
        el('p', { class: 'aidmrollwhat', text: 'Roll ' + (r.dc ? 'a DC ' + r.dc + ' ' : 'a ') + what + (r.reason ? ' \u2014 ' + r.reason : '') }),
        el('div', { class: 'aidmrow' }, [
          el('button', { type: 'button', class: 'btn aidm-roll-app', text: 'Roll in app', onclick: function () { rollInApp(r); } }),
          phys,
          el('button', { type: 'button', class: 'btn alt aidm-roll-phys', text: 'Rolled physical dice', onclick: function () {
            var v = parseInt(phys.value, 10); if (!isFinite(v)) { toast('Type your dice total first.'); return; }
            submitRoll(r, v, 'physical dice: ' + v, 'physical');
          } })
        ])
      ]);
    }
    function whisperCard(w) {
      return el('div', { class: 'aidmcard aidmwhisper', 'data-whisper': w.id, role: 'status' }, [
        el('b', { class: 'aidmcardhd', text: '\uD83E\uDD2B Secret whisper (only you can see this)' }),
        el('p', { text: w.text }),
        el('button', { type: 'button', class: 'btn alt small', text: 'Dismiss', onclick: function () { whispers = whispers.filter(function (x) { return x !== w; }); render(); } })
      ]);
    }
    function lootText(l) {
      var bits = [];
      if (l.gold) bits.push(l.gold + ' gp');
      ['pp', 'ep', 'sp', 'cp'].forEach(function (c) { if (l[c]) bits.push(l[c] + ' ' + c); });
      (l.items || []).forEach(function (i) { bits.push(String(i)); });
      if (l.xp) bits.push(l.xp + ' XP');
      if (l.levelUp) bits.push('Milestone level-up!');
      return bits.join(', ') || 'A reward';
    }
    function lootCard(l) {
      var sh = mySheet(), locked = !!(sh && sheets().locked(sh));
      var added = l.added || !!applied[l.id];
      var btn = el('button', { type: 'button', class: 'btn aidm-loot-add', text: added ? 'Added \u2713' : 'Add to sheet', disabled: added || locked, onclick: function () { addLoot(l); } });
      return el('div', { class: 'aidmcard aidmloot', 'data-loot': l.id }, [
        el('b', { class: 'aidmcardhd', text: '\uD83D\uDCB0 Loot & XP from the AI DM' }),
        el('p', { text: lootText(l) }),
        el('div', { class: 'aidmrow' }, [btn, el('button', { type: 'button', class: 'btn alt small', text: 'Close', onclick: function () { loots = loots.filter(function (x) { return x !== l; }); render(); } })]),
        locked && !added ? el('p', { class: 'aidmnote aidm-loot-locked', text: '\uD83D\uDD12 This sheet is locked. Unlock it with the padlock to add this to your sheet.' }) : null
      ]);
    }

    function ensureBar() {
      if (bar && bar.isConnected) return bar;
      bar = el('div', { class: 'aidmbar', id: 'aidm-player-bar', role: 'region', 'aria-label': 'AI Dungeon Master' });
      document.body.append(bar);
      return bar;
    }
    var typed = '';
    var barParts = null;
    function buildBar(b) {
      var hdSlot = el('div', { class: 'aidmbarhd' });
      var logSlot = el('div', { class: 'aidmlogslot' });
      var talk = el('button', { type: 'button', class: 'btn aidm-talk', id: 'aidm-talk', text: '\uD83C\uDF99 Hold to talk' });
      var prev = el('input', { type: 'text', class: 'aidmtranscript', id: 'aidm-transcript', placeholder: 'Your spoken action appears here (edit if needed)', 'aria-label': 'Spoken action transcript' });
      prev.addEventListener('input', function () { transcript = prev.value; });
      var down = function (e) { e.preventDefault(); startListen(function (t) { prev.value = t; }); };
      talk.addEventListener('pointerdown', down);
      talk.addEventListener('pointerup', stopListen);
      talk.addEventListener('pointercancel', stopListen);
      var typeIn = el('input', { type: 'text', class: 'aidmtype', id: 'aidm-type', placeholder: 'Type action', 'aria-label': 'Type action' });
      typeIn.addEventListener('input', function () { typed = typeIn.value; });
      typeIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var v = typeIn.value; typed = ''; typeIn.value = ''; sendAction(v); } });
      var sendSpoken = el('button', { type: 'button', class: 'btn small', id: 'aidm-send-spoken', text: 'Send action', onclick: function () { var v = prev.value || transcript; transcript = ''; prev.value = ''; sendAction(v); } });
      var sendTyped = el('button', { type: 'button', class: 'btn small', id: 'aidm-send-typed', text: 'Send', onclick: function () { var v = typeIn.value; typed = ''; typeIn.value = ''; sendAction(v); } });
      b.replaceChildren(
        hdSlot,
        logSlot,
        el('div', { class: 'aidmrow' }, [talk, prev, sendSpoken]),
        el('div', { class: 'aidmrow' }, [typeIn, sendTyped])
      );
      barParts = { b: b, hdSlot: hdSlot, logSlot: logSlot, talk: talk, prev: prev, typeIn: typeIn };
      return barParts;
    }
    function render() {
      var s = sheets();
      var show = active && s && s.connected();
      if (!show) { if (bar) { bar.remove(); bar = null; barParts = null; } document.body.classList.remove('aidmplayer'); cards(false); return; }
      document.body.classList.add('aidmplayer');
      var b = ensureBar();
      var parts = (barParts && barParts.b === b) ? barParts : buildBar(b);
      var turn = state && state.turn;
      var mine = !!(state && state.yourTurn);
      parts.talk.className = 'btn aidm-talk' + (listening ? ' on' : '');
      parts.talk.textContent = listening ? '\u25CF Listening\u2026' : '\uD83C\uDF99 Hold to talk';
      if (document.activeElement !== parts.prev && parts.prev.value !== transcript) parts.prev.value = transcript;
      if (document.activeElement !== parts.typeIn && parts.typeIn.value !== typed) parts.typeIn.value = typed;
      parts.hdSlot.replaceChildren.apply(parts.hdSlot, [
        el('b', { text: '\uD83E\uDDD9 AI DM' }),
        el('span', { class: 'aidmturn' + (mine ? ' mine' : ''), id: 'aidm-turn', text: mine ? 'Your turn!' : (turn ? 'Turn: ' + turn : (state && state.combat ? 'In combat' : 'Exploration')) }),
        el('button', { type: 'button', class: 'btn alt small', id: 'aidm-log-toggle', text: logOpen ? 'Hide story' : 'Story log', onclick: function () { logOpen = !logOpen; render(); } }),
        phonesMode() ? el('button', { type: 'button', class: 'btn alt small aidm-voice-toggle' + (pMuted ? ' muted' : ''), id: 'aidm-voice-toggle', 'aria-pressed': String(pMuted), 'aria-label': pMuted ? 'Unmute AI DM voice on this phone' : 'Mute AI DM voice on this phone', title: pMuted ? 'AI DM voice muted on this phone' : 'AI DM voice on this phone', text: pMuted ? '\uD83D\uDD07' : '\uD83D\uDD0A', onclick: function () {
          pMuted = !pMuted; lsSet('cs-aidm-player-voice-muted', pMuted); if (pMuted) { pStop(); hideEnable(); } render();
        } }) : null
      ].filter(Boolean));
      var logNode = logOpen ? el('div', { class: 'aidmlog', id: 'aidm-player-log' }, log.slice(-30).map(logLine)) : (log.length ? el('div', { class: 'aidmlatest', id: 'aidm-latest' }, log.slice(-3).map(logLine)) : null);
      if (logNode) parts.logSlot.replaceChildren(logNode); else parts.logSlot.replaceChildren();
      cards(true);
    }
    function logLine(x) {
      return el('p', { class: 'aidmlogline' + (x.mine ? ' mine' : '') }, [el('b', { text: (x.who || 'AI DM') + ': ' }), x.text || '']);
    }
    var cardsEl = null, lastCardsSig = '';
    function cards(show) {
      if (!show || !(rolls.length || whispers.length || loots.length)) { if (cardsEl) { cardsEl.remove(); cardsEl = null; lastCardsSig = ''; } return; }
      var sig = JSON.stringify([whispers.map(function(x){return x.id;}), rolls.map(function(x){return x.id;}), loots.map(function(x){return x.id;})]);
      if (cardsEl && cardsEl.isConnected && sig === lastCardsSig && cardsEl.contains(document.activeElement)) return;
      lastCardsSig = sig;
      if (!cardsEl || !cardsEl.isConnected) { cardsEl = el('div', { class: 'aidmcards', id: 'aidm-cards' }); document.body.append(cardsEl); }
      cardsEl.replaceChildren.apply(cardsEl, whispers.map(whisperCard).concat(rolls.map(rollCard), loots.map(lootCard)));
    }
    setInterval(function () {
      var s = sheets(); if (!s) return;
      var show = active && s.connected();
      if (show && (!bar || !bar.isConnected)) render();
      if (!show && bar) render();
      if (show && state) { /* keep stats fresh for lock changes */ }
    }, 1000);
    // tell the host our stats again after reconnects
    setInterval(function () { if (active && sheets() && sheets().connected()) hello(); }, 8000);
  }

  /* =====================================================================
     HOST SIDE
     ===================================================================== */
  var wantAI = /[?&]aidm=1/.test(location.search);
  if (!wantAI || settings().aiDm !== true) return;   // normal DM page, exactly as before

  var PROVIDERS = {
    gemini: { name: 'Google Gemini (Free tier)', model: 'gemini-3.5-flash-lite', link: 'https://aistudio.google.com/apikey', linkText: 'Get a free Gemini key' },
    groq: { name: 'Groq (Free tier)', model: 'llama-3.3-70b-versatile', url: 'https://api.groq.com/openai/v1/chat/completions', link: 'https://console.groq.com/keys', linkText: 'Get a free Groq key' },
    openai: { name: 'OpenAI', model: 'gpt-4o-mini', url: 'https://api.openai.com/v1/chat/completions', link: 'https://platform.openai.com/api-keys', linkText: 'Get an OpenAI key' },
    xai: { name: 'xAI Grok', model: 'grok-3-mini', url: 'https://api.x.ai/v1/chat/completions', link: 'https://console.x.ai', linkText: 'Get an xAI key' },
    custom: { name: 'Custom OpenAI-compatible endpoint', model: 'local-model', url: 'http://localhost:11434/v1/chat/completions' }
  };
  var CFG_KEY = 'cs-aidm-config', CAMP_KEY = 'cs-aidm-campaign', VOICE_KEY = 'cs-aidm-voice';
  var cfg = Object.assign({ provider: 'gemini', models: {}, keys: {}, endpoint: PROVIDERS.custom.url }, lsGet(CFG_KEY, {}));
  // v82: where the AI DM voice plays: 'host' (this computer, default), 'table' (shared Table display) or 'phones' (players' phones)
  var T2_ON = (function () { try { return (JSON.parse(localStorage.getItem('cs-settings') || '{}') || {}).table2 === true; } catch (e) { return false; } })();
  // v89: with Table 2 on, the Table screen choices are Table 1 screen, Table 2 screen, or both
  var VOICE_OUTS = T2_ON ? [['host', 'Host computer'], ['table', 'Table 1 screen'], ['table2', 'Table 2 screen'], ['both', 'Table 1 + Table 2 screens'], ['phones', 'Individual phones']]
    : [['host', 'Host computer'], ['table', 'Table screen'], ['phones', 'Individual phones']];
  function voiceOut() {
    var v = cfg.voiceOut;
    if (v === 'table' || v === 'phones') return v;
    if (T2_ON && (v === 'table2' || v === 'both')) return v;
    if (v === 'table2' || v === 'both') return 'table';   // v89: Table 2 switched off later: fall back to the Table 1 screen
    return 'host';
  }
  if (cfg.voiceOut !== voiceOut()) { cfg.voiceOut = 'host'; }
  if (cfg.models && cfg.models.gemini === 'gemini-2.5-flash') { cfg.models.gemini = 'gemini-3.5-flash-lite'; lsSet(CFG_KEY, cfg); }
  function saveCfg() { lsSet(CFG_KEY, cfg); }
  // v84: may the AI DM move player character tokens? Default on.
  function movePlayersOn() { return cfg.movePlayers !== false; }
  function movePlayersCheck(where) {
    return el('label', { class: 'aidmcheck', id: 'aidm-move-players-wrap-' + where, title: 'When on, the AI DM can move player character tokens on the map. In combat it moves a player at most their Speed (double with a Dash). Players can always drag their own tokens.' }, [
      el('input', { type: 'checkbox', id: 'aidm-move-players', checked: movePlayersOn(), onchange: function (e) { cfg.movePlayers = !!e.target.checked; saveCfg(); renderPanel(); } }),
      ' Let AI move player tokens']);
  }
  var voiceCfg = Object.assign({ narrator: '', rate: 1, muted: false }, lsGet(VOICE_KEY, {}));

  var QUESTS = [
    { id: 'pinebrook', title: 'Goblin Ambush at Pinebrook Bridge', levels: 'Lv 1\u20132', map: 'river-bridge-waterfall', sound: 'forest',
      opening: 'The old stone bridge over the Pinebrook river is the only crossing for miles. As the party reaches the middle, arrows whistle out of the willows on the far bank, and a merchant\u2019s cart lies overturned beside the road.',
      hooks: ['Goblin raiders hide in the willows.', 'The merchant Bram is trapped under his cart.', 'A crude map in the goblin camp points to a cave upstream.'] },
    { id: 'lantern', title: 'Crypt of the Whispering Lantern', levels: 'Lv 2\u20133', map: 'stone-dungeon-crypt', sound: 'dungeon',
      opening: 'Beneath the ruined chapel of Saint Vell, cold air rises from a stair of worn steps. At the bottom, a lantern burns with a pale blue flame and whispers names of the dead.',
      hooks: ['Skeletons guard the burial niches.', 'The lantern speaks a riddle that opens the sealed vault.', 'Something stole the chapel\u2019s relic and left claw marks.'] },
    { id: 'tavern', title: 'Siege of the Sunken Tavern', levels: 'Lv 3\u20134', map: 'cozy-tavern', sound: 'tavern',
      opening: 'Rain hammers the roof of the Drowned Gull tavern, built on stilts over the marsh. The regulars bar the doors: bandits from the Sunken Crew are coming across the boardwalk to collect a debt.',
      hooks: ['Defend the tavern through the night.', 'The innkeeper Mira hides a secret ledger.', 'A smuggler offers a way to turn the crew against its captain.'] },
    { id: 'starlight', title: 'Adrift in the Starlight Wreck', levels: 'Lv 4\u20135', map: 'sailing-ship-deck', sound: 'ocean',
      opening: 'The party wakes on the deck of a galleon drifting through a sea of stars. The sails shimmer like nebulae, the crew is gone, and something moves below deck.',
      hooks: ['Find out what happened to the crew.', 'Repair the star-compass to steer home.', 'A stowaway automaton asks for help.'] }
  ];

  var camp = null;          // campaign state
  var undoStack = [];
  var queue = [];           // pending player actions {peer, name, text}
  var busy = false, paused = false, autoRun = false, autoDelay = 0, autoT = null;
  var stats = {};           // peerId -> extra stats
  var monsterHp = {};       // token id -> {hp, max, ac, conditions:[]}
  var panel = null, started = false;
  var lastSpoken = null;

  function newCampaign(mode, opts) {
    return { v: 1, mode: mode, title: opts.title || 'AI DM adventure', ruleset: opts.ruleset === '2024' ? '2024' : '2014', tone: opts.tone || 'Classic Fantasy', difficulty: opts.difficulty || 'Standard',
      notes: opts.notes || '', prompt: opts.prompt || '', quest: opts.quest || '', summary: '', npcs: [], log: [], combat: null, created: Date.now(), sound: '' };
  }
  function saveCamp() { if (camp) lsSet(CAMP_KEY, camp); }

  /* ---------- voices ---------- */
  function voices() { try { return window.speechSynthesis ? speechSynthesis.getVoices() || [] : []; } catch (e) { return []; } }
  function voiceScore(v) {
    var n = (v.name || '') + ' ' + (v.voiceURI || '');
    var s = 0;
    if (/natural/i.test(n)) s += 50;
    if (/online/i.test(n)) s += 10;
    if (/enhanced|premium|siri/i.test(n)) s += 40;
    if (/google/i.test(n)) s += 30;
    if (/^en/i.test(v.lang || '')) s += 20;
    if (/en-US/i.test(v.lang || '')) s += 3;
    return s;
  }
  function rankedVoices() { return voices().slice().sort(function (a, b) { return voiceScore(b) - voiceScore(a); }); }
  var STYLES = {
    narrator: { pitch: 1, rate: 1 }, gruff: { pitch: 0.6, rate: 0.9 }, sly: { pitch: 1.2, rate: 1.08 }, regal: { pitch: 0.85, rate: 0.88 },
    mystical: { pitch: 1.35, rate: 0.82 }, jovial: { pitch: 1.1, rate: 1.12 }, nervous: { pitch: 1.45, rate: 1.18 }, ancient: { pitch: 0.5, rate: 0.78 }
  };
  var STYLE_NAMES = Object.keys(STYLES);
  function npcFor(name, style) {
    if (!camp) return null;
    var n = camp.npcs.filter(function (x) { return x.name.toLowerCase() === String(name).toLowerCase(); })[0];
    if (!n) {
      var idx = camp.npcs.length;
      n = { name: clean(name, 60), style: STYLES[style] ? style : STYLE_NAMES[1 + (idx % (STYLE_NAMES.length - 1))], voiceIdx: idx + 1 };
      camp.npcs.push(n);
    } else if (style && STYLES[style] && !n.manualStyle) n.style = style;
    return n;
  }
  /* v82: resolve each segment to plain data (text, npc, style, voice index) so the Table screen or phones can speak it the same way */
  function packSegments(segs) {
    return segs.filter(function (sg) { return sg && sg.text; }).map(function (sg) {
      var o = { text: clean(sg.text, 2000), style: sg.style || 'narrator' };
      if (sg.npc) { var n = npcFor(sg.npc, sg.style); o.npc = clean(sg.npc, 60); if (n) { o.style = n.style || o.style; o.voiceIdx = n.voiceIdx || 0; if (n.voice) o.voice = n.voice; } }
      return o;
    });
  }
  function broadcastAll(d) { var dm = DM(); if (dm && dm.broadcast) { try { dm.broadcast(d); } catch (e) { /* ignore */ } } }
  function remoteSpeak(segs, target) {
    var packed = packSegments(segs);
    if (!packed.length) return;
    var npcVoices = {};
    (camp && camp.npcs || []).forEach(function (n) { npcVoices[n.name] = { style: n.style, voiceIdx: n.voiceIdx, voice: n.voice || '' }; });
    broadcastAll({ type: 'aidm-speak', target: target, id: uid() + Date.now().toString(36), narration: packed.filter(function (x) { return !x.npc; }).map(function (x) { return x.text; }).join(' '),
      dialogue: packed.filter(function (x) { return x.npc; }).map(function (x) { return { speaker: x.npc, line: x.text, voiceStyle: x.style }; }),
      segments: packed, rate: voiceCfg.rate || 1, narrator: voiceCfg.narrator || '', npcVoices: npcVoices });
  }
  function speakSegments(segs) {
    lastSpoken = segs;
    var out = voiceOut();
    if (out !== 'host') {   // v82: the host stays silent; the chosen device(s) speak
      stopSpeaking();
      if (voiceCfg.muted) return;
      remoteSpeak(segs, out);
      return;
    }
    if (voiceCfg.muted || !window.speechSynthesis) return;
    try { speechSynthesis.cancel(); } catch (e) { /* ignore */ }
    var rv = rankedVoices();
    segs.forEach(function (sg) {
      if (!sg.text) return;
      var u = new SpeechSynthesisUtterance(sg.text);
      var st = STYLES[sg.style] || STYLES.narrator;
      var v = null;
      if (sg.npc) { var n = npcFor(sg.npc, sg.style); if (n && rv.length) v = n.voice ? rv.filter(function (x) { return x.name === n.voice; })[0] : rv[n.voiceIdx % rv.length]; if (n && STYLES[n.style]) st = STYLES[n.style]; }
      else if (voiceCfg.narrator) v = rv.filter(function (x) { return x.name === voiceCfg.narrator; })[0];
      if (!v && rv.length) v = rv[0];
      if (v) { try { u.voice = v; u.lang = v.lang; } catch (e) { /* v82: ignore voices the browser will not accept */ } }
      u.pitch = st.pitch; u.rate = Math.max(0.3, Math.min(2.5, (voiceCfg.rate || 1) * st.rate));
      try { speechSynthesis.speak(u); } catch (e) { /* ignore */ }
    });
  }
  function stopSpeaking() {
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* ignore */ }
    if (voiceOut() !== 'host') broadcastAll({ type: 'aidm-stop-speak' });   // v82
  }

  /* ---------- provider ---------- */
  function modelOf(p) { return (cfg.models && cfg.models[p]) || PROVIDERS[p].model; }
  function callAI(messages) {
    var p = cfg.provider || 'gemini', key = (cfg.keys && cfg.keys[p]) || '';
    if (p === 'gemini') {
      return fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(modelOf(p)) + ':generateContent?key=' + encodeURIComponent(key), {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: messages[0].content }] }, contents: messages.slice(1).map(function (m) { return { role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }; }),
          generationConfig: { responseMimeType: 'application/json', temperature: 0.8 } })
      }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error((j.error && j.error.message) || ('HTTP ' + r.status)); return j.candidates[0].content.parts.map(function (x) { return x.text || ''; }).join(''); }); });
    }
    var url = p === 'custom' ? (cfg.endpoint || PROVIDERS.custom.url) : PROVIDERS[p].url;
    var headers = { 'Content-Type': 'application/json' };
    if (key) headers.Authorization = 'Bearer ' + key;
    return fetch(url, { method: 'POST', headers: headers, body: JSON.stringify({ model: modelOf(p), messages: messages, temperature: 0.8, response_format: { type: 'json_object' } }) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error((j.error && j.error.message) || ('HTTP ' + r.status)); return j.choices[0].message.content; }); });
  }
  function parseTurn(txt) {
    txt = String(txt || '').trim().replace(/^`{3}(json)?/i, '').replace(/`{3}$/, '').trim();
    var j;
    try { j = JSON.parse(txt); } catch (e) { var a = txt.indexOf('{'), b = txt.lastIndexOf('}'); if (a >= 0 && b > a) j = JSON.parse(txt.slice(a, b + 1)); else throw e; }
    if (!j || typeof j !== 'object') throw new Error('bad turn');
    j.narration = clean(j.narration || '', 4000);
    j.dialogue = Array.isArray(j.dialogue) ? j.dialogue.filter(function (d) { return d && d.line; }) : [];
    j.actions = Array.isArray(j.actions) ? j.actions.filter(function (a) { return a && typeof a.type === 'string'; }) : [];
    return j;
  }

  /* ---------- party ---------- */
  function DM() { return window.CSDM; }
  function party() {
    var dm = DM(); if (!dm) return [];
    return dm.peers().filter(function (p) { return p.summary; }).map(function (p) {
      var s = p.summary, x = stats[p.id] || {};
      return { peer: p.id, sheetId: String(s.id || ''), name: s.name || 'Unnamed', hp: s.hp, hpMax: s.hpMax, ac: s.ac, conditions: s.conditions || [], slots: s.slots || [],
        level: x.level, classLevel: x.classLevel, race: x.race, ruleset: x.ruleset, mods: x, type: s.type };
    }).filter(function (p) { return p.type !== 'familiar'; });
  }
  function findPlayer(name) {
    var q = String(name || '').toLowerCase().trim(); if (!q) return null;
    var ps = party();
    return ps.filter(function (p) { return p.name.toLowerCase() === q; })[0] || ps.filter(function (p) { return p.name.toLowerCase().indexOf(q) >= 0 || q.indexOf(p.name.toLowerCase()) >= 0; })[0] || null;
  }
  function monsters() {
    var dm = DM(); if (!dm) return [];
    var activeIdx = dm.activeTableIndex ? dm.activeTableIndex() : 0;
    if (dm.allMonsters) {
      return dm.allMonsters().map(function (x) {
        var h = monsterHp[x.id] || {};
        return { id: x.id, name: x.name, hp: h.hp, hpMax: h.max, ac: h.ac, conditions: h.conditions || [], x: gx(x, x.map), y: gy(x, x.map), map: x.mapName, tableIdx: x.tableIdx, onActiveMap: x.tableIdx === activeIdx };
      });
    }
    var m = dm.map(); if (!m) return [];
    return m.tokens.filter(function (t) { return t.kind === 'monster'; }).map(function (t) {
      var h = monsterHp[t.id] || {};
      return { id: t.id, name: t.name, hp: h.hp, hpMax: h.max, ac: h.ac, conditions: h.conditions || [], x: gx(t, m), y: gy(t, m), map: m.mapName || '', tableIdx: 0, onActiveMap: true };
    });
  }


  /* ---------- v84: grid helpers, props, player movement ---------- */
  function mapCols(m) { return (m && m.cols) || 20; }
  function mapRows(m) { var c = mapCols(m); return Math.max(1, Math.round(c * ((m && m.h) || 3) / ((m && m.w) || 4))); }
  // grid square numbers (1 = first column / row, square centers at n - 0.5) <-> 0..1 fractions
  function gx(t, m) { return Math.round(t.x * mapCols(m) * 10) / 10; }
  function gy(t, m) { return Math.round(t.y * mapRows(m) * 10) / 10; }
  function toFracX(v, m) { v = Number(v); var c = mapCols(m); if (!isFinite(v)) return 0.5; if (v >= 0 && v <= 1 && !Number.isInteger(v)) return v; return Math.max(0.02, Math.min(0.98, (v - 0.5) / c)); }
  function toFracY(v, m) { v = Number(v); var r = mapRows(m); if (!isFinite(v)) return 0.5; if (v >= 0 && v <= 1 && !Number.isInteger(v)) return v; return Math.max(0.02, Math.min(0.98, (v - 0.5) / r)); }
  function normName(x) { return String(x == null ? '' : x).toLowerCase().replace(/^prop-/, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function propCatalog() { var dm = DM(); return dm && dm.propList ? dm.propList() : []; }
  var PROP_ALIASES = { wagon: 'prop-wagon', cart: 'prop-wagon', chest: 'prop-chest-closed', 'treasure chest': 'prop-chest-closed', 'open chest': 'prop-chest-open', door: 'prop-wooden-door', gate: 'prop-iron-gate', portcullis: 'prop-iron-gate',
    brazier: 'prop-brazier-altar', altar: 'prop-brazier-altar', trap: 'prop-floor-trap', bones: 'prop-bones', skeleton: 'prop-bones', portal: 'prop-arcane-portal', barrel: 'prop-barrels', barrels: 'prop-barrels', crate: 'prop-crates', crates: 'prop-crates',
    table: 'prop-tavern-table', bookshelf: 'prop-bookshelf', shelf: 'prop-bookshelf', anvil: 'prop-anvil-forge', forge: 'prop-anvil-forge', stall: 'prop-market-stall', lantern: 'prop-lantern-post', lamp: 'prop-lantern-post', rock: 'prop-boulder', boulder: 'prop-boulder',
    log: 'prop-fallen-log', tree: 'prop-forest-tree', pine: 'prop-snowy-pine', bush: 'prop-bush', shrub: 'prop-bush', crystal: 'prop-ice-spire', ice: 'prop-ice-spire', fire: 'prop-campfire', campfire: 'prop-campfire', supplies: 'prop-supply-pile', boat: 'prop-rowboat', sled: 'prop-dogsled' };
  function matchProp(q) {
    var list = propCatalog(), n = normName(q); if (!n) return null;
    var hit = list.filter(function (p) { return p.key === q || normName(p.key) === n || normName(p.name) === n; })[0];
    if (hit) return hit;
    if (PROP_ALIASES[n]) return list.filter(function (p) { return p.key === PROP_ALIASES[n]; })[0] || null;
    hit = list.filter(function (p) { var k = normName(p.key), l = normName(p.name); return k.indexOf(n) >= 0 || l.indexOf(n) >= 0 || n.indexOf(k) >= 0; })[0];
    if (hit) return hit;
    var words = n.split(' ').filter(function (w) { return w.length > 2; });
    for (var i = 0; i < words.length; i++) { var w = words[i].replace(/s$/, ''); if (PROP_ALIASES[w] || PROP_ALIASES[words[i]]) { var kk = PROP_ALIASES[words[i]] || PROP_ALIASES[w]; return list.filter(function (p) { return p.key === kk; })[0] || null; } }
    for (var j = 0; j < words.length; j++) { var ww = words[j]; hit = list.filter(function (p) { return normName(p.key).indexOf(ww) >= 0 || normName(p.name).indexOf(ww) >= 0; })[0]; if (hit) return hit; }
    return null;
  }
  function propsOnMap() {
    var dm = DM(), m = dm && dm.map(); if (!m || !dm.props) return [];
    return dm.props().map(function (p) { return { id: p.id, key: p.key, prop: window.CSMap.propLabel(p.key), label: p.label || '', x: gx(p, m), y: gy(p, m), size: p.n || 1 }; });
  }
  function pcTokens() { var dm = DM(), m = dm && dm.map(); return m ? m.tokens.filter(function (t) { return t.kind === 'pc' && !t.fam; }) : []; }
  function pcTokenFor(name) {
    var q = String(name || '').toLowerCase().trim(); if (!q) return null;
    var toks = pcTokens();
    var pl = findPlayer(name);
    if (pl && pl.sheetId) { var byId = toks.filter(function (t) { return t.sheetId === pl.sheetId; })[0]; if (byId) return byId; }
    return toks.filter(function (t) { return String(t.name || '').toLowerCase() === q; })[0] || toks.filter(function (t) { return q && String(t.name || '').toLowerCase().indexOf(q) >= 0; })[0] || null;
  }
  function speedOf(tok) {
    var pl = party().filter(function (p) { return p.sheetId === tok.sheetId; })[0];
    var raw = pl && pl.mods ? pl.mods.speed : '';
    var n = parseInt(String(raw || '').replace(/[^\d]/g, ' ').trim().split(/\s+/)[0], 10);
    return isFinite(n) && n > 0 ? n : 30;
  }
  function partyPositions() {
    var dm = DM(), m = dm && dm.map();
    var activeIdx = dm && dm.activeTableIndex ? dm.activeTableIndex() : 0;
    return party().map(function (p) {
      var o = clone(p); delete o.peer; delete o.sheetId;
      var sp = parseInt(String((p.mods && p.mods.speed) || '').replace(/[^\d]/g, ' ').trim().split(/\s+/)[0], 10);
      sp = isFinite(sp) && sp > 0 ? sp : 30;
      o.speed = sp + ' ft'; o.speedSquares = Math.max(1, Math.floor(sp / 5));
      var hit = dm && dm.findPcAny ? (dm.findPcAny(p.sheetId) || dm.findPcAny(p.name)) : null;
      if (hit && hit.token) {
        o.map = hit.map.mapName || hit.map.name || 'Screen 1';
        o.x = gx(hit.token, hit.map); o.y = gy(hit.token, hit.map);
        o.onActiveMap = hit.tableIdx === activeIdx;
      } else {
        var t = m ? m.tokens.filter(function (x) { return x.kind === 'pc' && !x.fam && x.sheetId === p.sheetId; })[0] : null;
        if (!t) t = m ? m.tokens.filter(function (x) { return x.kind === 'pc' && !x.fam && String(x.name || '').toLowerCase() === p.name.toLowerCase(); })[0] : null;
        if (t) { o.map = m.mapName || m.name || 'Screen 1'; o.x = gx(t, m); o.y = gy(t, m); o.onActiveMap = true; }
        else { o.map = null; o.x = null; o.y = null; o.onMap = false; }
      }
      delete o.mods;
      return o;
    });
  }
  function focusMapForCombatant(entry) {
    var dm = DM(); if (!dm || !dm.showTable || !entry) return false;
    var activeIdx = dm.activeTableIndex ? dm.activeTableIndex() : 0;
    var hit = null;
    if (entry.kind === 'pc' && dm.findPcAny) hit = (entry.sheetId && dm.findPcAny(entry.sheetId)) || dm.findPcAny(entry.name);
    else if (dm.findTokenAny) hit = dm.findTokenAny(entry.name);
    if (hit && hit.tableIdx != null && hit.tableIdx !== activeIdx) {
      dm.showTable(hit.tableIdx);
      return true;
    }
    return false;
  }

  function systemPrompt() {
    var dm = DM();
    var maps = dm ? dm.bundledMaps().map(function (m) { return m.name; }).join('; ') : '';
    var c = camp;
    var mode = c.mode === 'quest' ? 'Quick Quest: ' + c.title + '. Stay faithful to this quest.' : c.mode === 'own' ? 'The human host provided their own adventure notes. Follow their plot, NPCs, locations and secrets. NEVER reveal DM secrets or upcoming twists to the players; use secret whispers for private information.' : 'Improvised adventure from the host prompt: ' + c.prompt;
    return [
      'You are the Dungeon Master of a tabletop fantasy role-playing game using the ' + c.ruleset + ' rules. Tone: ' + c.tone + '. Difficulty: ' + c.difficulty + '.',
      mode,
      c.notes ? 'ADVENTURE NOTES (DM only):\n' + c.notes.slice(0, 24000) : '',
      'Reply ONLY with one JSON object of this shape:',
      '{"narration":"what the players hear","dialogue":[{"speaker":"NPC name","voiceStyle":"gruff|sly|regal|mystical|jovial|nervous|ancient","line":"..."}],"actions":[...],"summaryUpdate":"short rolling campaign summary"}',
      'Allowed actions:',
      '{"type":"set_map","map":"map name","party":true} (change scene map for the whole party, or switch view; available maps: ' + maps + ')',
      '{"type":"move_to_map","target":"character or monster name","map":"map name","x":10,"y":8} (move ONE character or monster to a different map — e.g. from Sailing Ship Deck down to Ship Lower Deck or Ship Cargo Hold — while leaving other party members on their current maps; automatically displays the destination map)',
      '{"type":"set_soundscape","mood":"tavern|forest|dungeon|storm|campfire|ocean|market|battle"}',
      '{"type":"reveal_fog","x":10,"y":8,"radius":4} (grid squares, radius in squares)',
      '{"type":"spawn_monster","name":"Goblin","count":2,"x":12,"y":6}',
      '{"type":"move_token","target":"Goblin 1","x":9,"y":6,"dash":false}',
      '{"type":"move_player","target":"character name","x":5,"y":8,"dash":false} (moves that player\'s token to the square; in combat limited to their Speed, doubled with dash)',
      '{"type":"place_prop","prop":"prop name","label":"optional name","x":8,"y":5,"size":1} (size 1, 2 or 3 squares; available props: ' + propCatalog().map(function (p) { return p.name; }).join('; ') + ')',
      '{"type":"remove_prop","target":"prop label or prop name"}',
      '{"type":"remove_monster","target":"Goblin 1"}',
      '{"type":"damage","target":"character or monster name","amount":5,"damageType":"piercing"}',
      '{"type":"heal","target":"name","amount":7}',
      '{"type":"condition","target":"name","condition":"Prone","add":true}',
      '{"type":"start_combat"} {"type":"next_turn"} {"type":"end_combat"}',
      '{"type":"request_roll","player":"character name","kind":"check|save|attack","ability":"DEX","skill":"Stealth","dc":14,"reason":"..."}',
      '{"type":"whisper","player":"character name","text":"secret only that player learns"}',
      '{"type":"award_loot","player":"character name or all","gold":25,"items":["Potion of Healing"],"xp":100,"levelUp":false}',
      'Whenever the scene features a notable object that matches an available prop (such as a wagon, campfire, chest, barrel, table, boulder, door, tree, etc.), place it on the map with place_prop so players see it on screen! Remove props with remove_prop when they are destroyed, taken or left behind. Do not place the same prop twice in the same spot.',
      'Grid coordinates are square numbers: x is the column from 1 to cols (left to right), y is the row from 1 to rows (top to bottom). The live state gives each player, monster and prop’s current map and exact (x, y), so move tokens relative to those positions (e.g. next to the wagon). When the party splits across maps (such as ship decks: Sailing Ship Deck, Ship Lower Deck, Ship Cargo Hold), ALWAYS use move_to_map for the moving character instead of set_map so other characters stay on their own maps. Each map preserves its own tokens, monsters, props and fog of war, and the displayed map switches automatically on each combatant’s turn.',
      movePlayersOn() ? 'When a player says they move somewhere (walk to the wagon, back up behind the trees, step through the door), move their token there with move_player. In combat a player can move at most their speedSquares per turn (twice that with dash true).' : 'The host has turned off AI movement of player tokens: do not try to move player tokens; players move their own minis.',
      'Use the exact live party and monster numbers given in the state. Ask for rolls instead of deciding uncertain outcomes. Keep narration to 2-5 sentences. Address characters by their exact names.'
    ].filter(Boolean).join('\n');
  }
  function stateText() {
    var dm = DM(), m = dm && dm.map();
    var activeMaps = dm && dm.tables ? dm.tables().filter(function (t) { return t.hasMap || t.pcs.length || t.monsters.length || t.props.length; }).map(function (t) {
      return { name: t.name, screen: (T2_ON ? 'Table 1 · ' : '') + 'Screen ' + (t.idx + 1), active: t.active, players: t.pcs.map(function (p) { return p.name; }), monsters: t.monsters.map(function (x) { return x.name; }), props: t.props.map(function (p) { return p.label || window.CSMap.propLabel(p.key); }) };
    }) : [];
    return JSON.stringify({ party: partyPositions(), monsters: monsters().map(function (x) { var o = clone(x); delete o.tableIdx; return o; }),
      props: propsOnMap().map(function (p) { return { prop: p.prop, label: p.label || undefined, x: p.x, y: p.y, size: p.size }; }),
      activeMaps: activeMaps,
      availableProps: propCatalog().map(function (p) { return p.name; }),
      aiMovesPlayers: movePlayersOn(),
      map: m ? { name: m.mapName || (m.img ? 'custom map' : 'blank'), cols: mapCols(m), rows: mapRows(m), grid: mapCols(m) + ' x ' + mapRows(m), fogOn: !!m.fogOn, tokens: m.tokens.map(function (t) { return { name: t.name, kind: t.kind, x: gx(t, m), y: gy(t, m) }; }) } : null,
      combat: camp.combat, summary: camp.summary, npcs: camp.npcs.map(function (n) { return n.name; }) });
  }

  /* ---------- sync to players ---------- */
  function publicLog() { return camp ? camp.log.filter(function (x) { return !x.secret; }).slice(-40).map(function (x) { return { who: x.who, text: x.text }; }) : []; }
  function syncPlayers() {
    var dm = DM(); if (!dm || !camp) return;
    var cur = camp.combat && camp.combat.order.length ? camp.combat.order[camp.combat.idx] : null;
    dm.peers().forEach(function (p) {
      var nm = p.summary ? p.summary.name : '';
      dm.send(p.id, { type: 'aidm', voiceOut: voiceOut(), on: true, combat: !!camp.combat, turn: cur ? cur.name : '', yourTurn: !!(cur && nm && cur.name.toLowerCase() === nm.toLowerCase()) || (!camp.combat && !!camp.openTurn && camp.openTurn === nm), log: publicLog(), paused: paused });
    });
  }
  var helloT = null;
  function syncSoon() { clearTimeout(helloT); helloT = setTimeout(syncPlayers, 150); }

  /* ---------- messages from players ---------- */
  window.CSAIDMHost = { onMessage: function (id, d, p) {
    if (!camp) { if (d.type === 'aidmhello') stats[id] = d.stats || {}; return; }
    if (d.type === 'aidmhello') { stats[id] = d.stats || {}; syncSoon(); return; }
    var name = p && p.summary ? p.summary.name : 'Player';
    if (d.type === 'aidmaction') {
      var text = clean(d.text, 1000).trim(); if (!text) return;
      queue.push({ peer: id, name: name, text: text });
      camp.log.push({ who: name, text: text }); saveCamp(); renderPanel();
      if (autoDelay > 0 && !paused) { clearTimeout(autoT); autoT = setTimeout(function () { if (queue.length && !busy && !paused) runTurn('players'); }, autoDelay * 1000); }
    } else if (d.type === 'aidmrollresult') {
      var r = pendingRolls[d.id];
      var line = name + ' rolled ' + clean(d.breakdown || String(d.total), 120) + (r ? ' for ' + r.label : '');
      if (r && r.dc) line += ' vs DC ' + r.dc + (Number(d.total) >= r.dc ? ' \u2014 success' : ' \u2014 failure');
      camp.log.push({ who: 'Roll', text: line }); delete pendingRolls[d.id];
      queue.push({ peer: id, name: name, text: '[Roll result] ' + line });
      saveCamp(); renderPanel();
    } else if (d.type === 'aidmlootack') {
      camp.log.push({ who: 'Loot', text: name + ' added the reward to their sheet.', secret: true }); saveCamp();
    }
  } };
  var pendingRolls = {};

  /* ---------- applying actions ---------- */
  function gridToFrac(v, cols) { v = Number(v); if (!isFinite(v)) return 0.5; if (v >= 0 && v <= 1) return v; return Math.max(0.02, Math.min(0.98, (v - 0.5) / (cols || 20))); }
  function snapshot(label) {
    var dm = DM();
    var hp = {};
    party().forEach(function (p) { hp[p.sheetId] = { peer: p.peer, hp: p.hp, name: p.name }; });
    undoStack.push({ label: label || '', map: dm ? dm.snapshot() : null, camp: clone(camp), monsterHp: clone(monsterHp), hp: hp, lootIds: [], hpPeers: [] });
    if (undoStack.length > 20) undoStack.shift();
  }
  function logHost(who, text, secret) { camp.log.push({ who: who, text: text, secret: !!secret }); }

  function applyActions(actions, snap) {
    var dm = DM(), chain = Promise.resolve(), notes = [];
    actions.forEach(function (a) {
      chain = chain.then(function () {
        var m = dm && dm.map(), cols = m ? (m.cols || 20) : 20;
        var t = a.type;
        if (t === 'set_map' && dm) return dm.setMap(a.map || a.name, { party: a.party === true }).then(function (ok) { notes.push(ok ? 'Map: ' + ok : 'Map not found: ' + (a.map || a.name)); });
        if (t === 'move_to_map' && dm && dm.moveToMap) {
          var targetName = a.target || a.player || a.name;
          var destMap = a.map || a.to;
          var xf = a.x != null ? toFracX(a.x, m) : null;
          var yf = a.y != null ? toFracY(a.y, m) : null;
          return dm.moveToMap(targetName, destMap, xf, yf).then(function (res) {
            notes.push(res ? 'Moved ' + res.name + ' to ' + res.mapName : 'Could not move ' + clean(targetName, 60) + ' to ' + clean(destMap, 60));
          });
        }
        if (t === 'set_soundscape') {
          var mood = String(a.mood || a.scene || '').toLowerCase();
          var ids = ['tavern', 'forest', 'dungeon', 'storm', 'campfire', 'ocean', 'market', 'battle'];
          var id = ids.filter(function (x) { return mood.indexOf(x) >= 0; })[0] || (/rain|thunder/.test(mood) ? 'storm' : /cave|crypt/.test(mood) ? 'dungeon' : /sea|ship|harbor/.test(mood) ? 'ocean' : /fight|combat/.test(mood) ? 'battle' : /inn/.test(mood) ? 'tavern' : /city|town/.test(mood) ? 'market' : /wood/.test(mood) ? 'forest' : '');
          if (id) { camp.sound = id; if (window.CSDmSound && window.CSDmSound.setScene) { try { window.CSDmSound.setScene(id); } catch (e) { /* ignore */ } } notes.push('Soundscape: ' + id); }
          return;
        }
        if (t === 'reveal_fog' && dm && m) { var rad = Number(a.radius) || 3; dm.revealFog(gridToFrac(a.x, cols), gridToFrac(a.y, cols), rad / cols); notes.push('Revealed fog'); return; }
        if (t === 'spawn_monster' && dm && m) {
          var count = Math.max(1, Math.min(12, Number(a.count) || 1));
          for (var i = 0; i < count; i++) {
            var tok = dm.spawnMonster(a.name || 'Monster', Math.min(0.98, toFracX(a.x == null ? 10 : a.x, m) + (i % 3) / mapCols(m)), Math.min(0.98, toFracY(a.y == null ? 6 : a.y, m) + Math.floor(i / 3) / mapRows(m)), camp.ruleset);
            if (tok) { var st = dm.monsterStats(a.name, camp.ruleset); var hp = st && parseInt(st.hp, 10); monsterHp[tok.id] = { hp: isFinite(hp) ? hp : 10, max: isFinite(hp) ? hp : 10, ac: st ? st.ac : '', conditions: [] }; notes.push('Spawned ' + tok.name); }
          }
          return;
        }
        if ((t === 'move_token' || t === 'move_player') && dm && m) {
          var pcTok = pcTokenFor(a.target || a.player);
          var tk = t === 'move_player' ? null : dm.findToken(a.target);
          if (t === 'move_token' && tk && tk.kind === 'pc' && !tk.fam) { pcTok = tk; tk = null; }
          if (t === 'move_token' && !tk && !pcTok) tk = null;
          if (pcTok && (t === 'move_player' || !tk || tk === pcTok)) {
            if (!movePlayersOn()) { notes.push('AI move of ' + (pcTok.name || 'player') + ' skipped (Let AI move player tokens is off)'); return; }
            var tx = toFracX(a.x, m), ty = toFracY(a.y, m);
            if (camp.combat) {
              var C = mapCols(m), Rw = mapRows(m);
              var dx = (tx - pcTok.x) * C, dy = (ty - pcTok.y) * Rw;
              var dist = Math.max(Math.abs(dx), Math.abs(dy));
              var sp = speedOf(pcTok), maxSq = Math.max(1, Math.floor(sp / 5)) * (a.dash === true || a.dash === 'true' ? 2 : 1);
              if (dist > maxSq + 0.01) {
                var k = maxSq / dist;
                tx = pcTok.x + (tx - pcTok.x) * k; ty = pcTok.y + (ty - pcTok.y) * k;
                notes.push('Moved ' + pcTok.name + ' ' + maxSq + ' squares (limited to ' + sp + ' ft' + (maxSq > Math.floor(sp / 5) ? ' with Dash' : '') + ' in combat)');
              } else notes.push('Moved ' + pcTok.name);
            } else notes.push('Moved ' + pcTok.name);
            pcTok.x = Math.max(0.01, Math.min(0.99, tx)); pcTok.y = Math.max(0.01, Math.min(0.99, ty));
            dm.refresh();
            return;
          }
          if (t === 'move_player') { notes.push('Player not found on the map: ' + clean(a.target || a.player, 60)); return; }
          if (tk) { tk.x = toFracX(a.x, m); tk.y = toFracY(a.y, m); dm.refresh(); notes.push('Moved ' + tk.name); }
          return;
        }
        if (t === 'place_prop' && dm && m && dm.addProp) {
          var pd = matchProp(a.prop || a.name || a.key);
          if (!pd) { notes.push('Unknown prop: ' + clean(a.prop || a.name, 60)); return; }
          if (dm.enableProps && dm.enableProps()) notes.push('Turned on Map props so props show on the map');
          var d0 = window.CSMap.propDef(pd.key);
          var pn = a.size != null ? window.CSMap.propN(a.size) : (d0 ? d0[2] : 1);
          var pp = dm.addProp(pd.key, toFracX(a.x == null ? Math.ceil(mapCols(m) / 2) : a.x, m), toFracY(a.y == null ? Math.ceil(mapRows(m) / 2) : a.y, m), pn, a.label ? clean(a.label, 60) : '');
          if (pp) notes.push('Placed ' + (pp.label || pd.name) + ' at (' + gx(pp, dm.map()) + ', ' + gy(pp, dm.map()) + ')');
          return;
        }
        if (t === 'remove_prop' && dm && m && dm.removeProps) {
          var q = normName(a.target || a.prop || a.label || a.name);
          var all = dm.props();
          var hits = all.filter(function (p) { return p.label && normName(p.label) === q; });
          if (!hits.length) hits = all.filter(function (p) { return p.label && q && (normName(p.label).indexOf(q) >= 0 || q.indexOf(normName(p.label)) >= 0); });
          if (!hits.length) { var rp = matchProp(a.target || a.prop || a.label || a.name); if (rp) hits = all.filter(function (p) { return p.key === rp.key; }); }
          if (/^(all|all props|everything)$/.test(q)) hits = all.slice();
          if (hits.length) { dm.removeProps(hits.map(function (p) { return p.id; })); notes.push('Removed ' + hits.map(function (p) { return p.label || window.CSMap.propLabel(p.key); }).join(', ')); }
          else notes.push('Prop not found: ' + clean(a.target || a.prop, 60));
          return;
        }
        if (t === 'remove_monster' && dm && m) { var tr = dm.findToken(a.target); if (tr && tr.kind === 'monster') { dm.removeToken(tr); notes.push('Removed ' + tr.name); } return; }
        if (t === 'damage' || t === 'heal') {
          var amt = Math.max(0, Math.abs(Number(a.amount) || 0));
          var pl = findPlayer(a.target);
          if (pl) {
            if (snap && snap.hpPeers.indexOf(pl.peer) < 0) snap.hpPeers.push(pl.peer);
            dm.send(pl.peer, t === 'damage' ? { type: 'aidmhp', damage: amt } : { type: 'aidmhp', heal: amt });
            notes.push((t === 'damage' ? 'Damage ' : 'Heal ') + amt + ' \u2192 ' + pl.name);
          } else if (dm && m) {
            var mt = dm.findToken(a.target);
            if (mt) { var h = monsterHp[mt.id] || (monsterHp[mt.id] = { hp: 10, max: 10, conditions: [] }); h.hp = t === 'damage' ? Math.max(0, h.hp - amt) : Math.min(h.max, h.hp + amt); notes.push((t === 'damage' ? 'Damage ' : 'Heal ') + amt + ' \u2192 ' + mt.name + ' (' + h.hp + '/' + h.max + ')'); if (h.hp <= 0) { dm.removeToken(mt); notes.push(mt.name + ' is defeated'); } }
          }
          return;
        }
        if (t === 'condition') {
          var pc = findPlayer(a.target);
          if (pc) { dm.send(pc.peer, { type: 'aidmcond', condition: a.condition, add: a.add !== false }); notes.push(pc.name + (a.add === false ? ' loses ' : ' gains ') + a.condition); }
          else if (dm) { var mc = dm.findToken(a.target); if (mc) { var hh = monsterHp[mc.id] || (monsterHp[mc.id] = { hp: 10, max: 10, conditions: [] }); hh.conditions = hh.conditions || []; if (a.add === false) hh.conditions = hh.conditions.filter(function (x) { return x !== a.condition; }); else if (hh.conditions.indexOf(a.condition) < 0) hh.conditions.push(a.condition); notes.push(mc.name + ': ' + a.condition); } }
          return;
        }
        if (t === 'start_combat') { startCombat(); notes.push('Combat started'); return; }
        if (t === 'next_turn') { nextTurn(); return; }
        if (t === 'end_combat') { camp.combat = null; notes.push('Combat ended'); return; }
        if (t === 'request_roll') {
          var targets = /^(all|party|everyone)$/i.test(a.player || '') ? party() : [findPlayer(a.player)].filter(Boolean);
          targets.forEach(function (p) {
            var id = uid();
            var label = (a.kind === 'save' ? (a.ability || '') + ' save' : a.skill ? a.skill + ' check' : (a.ability || '') + ' ' + (a.kind || 'check')) + (a.reason ? ' (' + a.reason + ')' : '');
            pendingRolls[id] = { label: label, dc: a.dc, peer: p.peer };
            dm.send(p.peer, { type: 'aidmroll', id: id, kind: a.kind || 'check', ability: a.ability || '', skill: a.skill || '', dc: a.dc || null, reason: clean(a.reason || '', 300) });
            notes.push('Asked ' + p.name + ' to roll ' + label + (a.dc ? ' DC ' + a.dc : ''));
          });
          return;
        }
        if (t === 'whisper') {
          var pw = findPlayer(a.player);
          if (pw) { dm.send(pw.peer, { type: 'aidmwhisper', id: uid(), text: clean(a.text, 1500) }); logHost('Whisper to ' + pw.name, clean(a.text, 1500), true); }
          return;
        }
        if (t === 'award_loot') {
          var rec = /^(all|party|everyone)$/i.test(a.player || '') ? party() : [findPlayer(a.player)].filter(Boolean);
          rec.forEach(function (p) {
            var id = uid();
            var l = { type: 'aidmloot', id: id, gold: Number(a.gold) || 0, items: Array.isArray(a.items) ? a.items.map(function (x) { return clean(x, 120); }) : (a.items ? [clean(a.items, 120)] : []), xp: Number(a.xp) || 0, levelUp: a.levelUp || a.milestone || false };
            ['cp', 'sp', 'ep', 'pp'].forEach(function (c) { if (a[c]) l[c] = Number(a[c]) || 0; });
            dm.send(p.peer, l);
            if (snap) snap.lootIds.push({ peer: p.peer, id: id });
            logHost('Loot', p.name + ': ' + [l.gold ? l.gold + ' gp' : '', l.items.join(', '), l.xp ? l.xp + ' XP' : '', l.levelUp ? 'milestone level-up' : ''].filter(Boolean).join(', '), true);
          });
          return;
        }
      });
    });
    return chain.then(function () { return notes; });
  }

  function startCombat() {
    var order = party().map(function (p) { var init = p.mods && isFinite(p.mods.initiative) ? Number(p.mods.initiative) : 0; return { name: p.name, sheetId: p.sheetId, kind: 'pc', init: 1 + Math.floor(Math.random() * 20) + init }; });
    monsters().forEach(function (m) { order.push({ name: m.name, kind: 'monster', init: 1 + Math.floor(Math.random() * 20) + 1 }); });
    order.sort(function (a, b) { return b.init - a.init; });
    camp.combat = { order: order, idx: 0, round: 1 };
    if (order[0]) focusMapForCombatant(order[0]);
    logHost('Combat', 'Initiative: ' + order.map(function (o) { return o.name + ' ' + o.init; }).join(', '));
  }
  function nextTurn() {
    if (!camp.combat || !camp.combat.order.length) return;
    camp.combat.idx++;
    if (camp.combat.idx >= camp.combat.order.length) { camp.combat.idx = 0; camp.combat.round++; }
    var cur = camp.combat.order[camp.combat.idx];
    if (cur) focusMapForCombatant(cur);
    if (cur && cur.kind === 'monster' && autoRun && !paused) setTimeout(function () { if (!busy) runTurn('monster'); }, 800);
  }

  /* ---------- turns ---------- */
  function runTurn(kind, extra) {
    if (!camp || busy) return;
    if (paused && kind !== 'nudge') { toast('The AI DM is paused. Resume it or send a nudge.'); return; }
    var user;
    if (kind === 'start') user = 'Begin the adventure. Set the opening scene, load a fitting map and Soundscape, and introduce the situation.';
    else if (kind === 'nudge') user = 'DM NUDGE / OVERRIDE FROM THE HUMAN HOST (follow it): ' + extra;
    else if (kind === 'monster') {
      var cur = camp.combat && camp.combat.order[camp.combat.idx];
      if (cur) focusMapForCombatant(cur);
      user = 'It is the monster turn of ' + (cur ? cur.name : 'the monsters') + '. Run the monsters\u2019 turns using their real stats, then call next_turn.';
    } else {
      var acts = queue.splice(0, queue.length);
      if (!acts.length && !extra) { toast('No player actions waiting.'); return; }
      // v85: switch displayed map to the acting player's map before running their turn
      if (acts.length) {
        var actor = findPlayer(acts[0].name);
        focusMapForCombatant({ kind: 'pc', name: acts[0].name, sheetId: actor ? actor.sheetId : '' });
      }
      user = 'Player actions:\n' + acts.map(function (a) { return '- ' + a.name + ': ' + a.text; }).join('\n') + (extra ? '\n' + extra : '');
    }
    snapshot(kind);
    var snap = undoStack[undoStack.length - 1];
    busy = true; setStatus('The AI DM is thinking\u2026'); renderPanel();
    var msgs = [{ role: 'system', content: systemPrompt() }, { role: 'user', content: 'LIVE STATE: ' + stateText() },
      { role: 'user', content: 'RECENT STORY:\n' + camp.log.slice(-16).map(function (x) { return x.who + ': ' + x.text; }).join('\n') },
      { role: 'user', content: user }];
    callAI(msgs).then(parseTurn).then(function (turn) {
      if (turn.narration) logHost('AI DM', turn.narration);
      turn.dialogue.forEach(function (d) { npcFor(d.speaker || 'NPC', d.voiceStyle); logHost(clean(d.speaker || 'NPC', 60), clean(d.line, 1500)); });
      if (turn.summaryUpdate) camp.summary = clean(turn.summaryUpdate, 6000);
      return applyActions(turn.actions, snap).then(function (notes) {
        if (notes.length) logHost('Table', notes.join(' \u00b7 '), true);
        var segs = [{ text: turn.narration, style: 'narrator' }].concat(turn.dialogue.map(function (d) { return { text: clean(d.line, 1500), npc: d.speaker || 'NPC', style: d.voiceStyle }; }));
        speakSegments(segs);
        saveCamp(); syncPlayers();
      });
    }).catch(function (e) {
      undoStack.pop();
      logHost('Error', 'The AI DM could not respond: ' + clean(e && e.message || e, 200), true);
      setStatus('AI error: ' + clean(e && e.message || e, 200));
    }).then(function () { busy = false; if (/thinking/.test(statusMsg)) statusMsg = ''; renderPanel(); });
  }

  function undoLast() {
    var dm = DM();
    var snap = undoStack.pop();
    if (!snap) { toast('Nothing to undo yet.'); return; }
    stopSpeaking();
    if (dm && snap.map) dm.restore(snap.map);
    camp = snap.camp; monsterHp = snap.monsterHp || {};
    snap.hpPeers.forEach(function (peer) {
      var before = null;
      Object.keys(snap.hp).forEach(function (sid) { if (snap.hp[sid].peer === peer) before = snap.hp[sid].hp; });
      if (before != null && before !== '') dm.send(peer, { type: 'aidmhp', set: parseInt(before, 10) || 0 });
    });
    var byPeer = {};
    snap.lootIds.forEach(function (x) { (byPeer[x.peer] = byPeer[x.peer] || []).push(x.id); });
    Object.keys(byPeer).forEach(function (peer) { dm.send(peer, { type: 'aidmundo', lootIds: byPeer[peer] }); });
    logHost('Host', 'Undid the last AI DM turn.', true);
    saveCamp(); syncPlayers(); renderPanel(); toast('Last AI DM turn undone');
  }

  /* ---------- UI ---------- */
  var statusMsg = '';
  function setStatus(s) { statusMsg = s; var n = document.getElementById('aidm-status'); if (n) n.textContent = s; }
  function buildPanel() {
    if (panel) return;
    panel = el('section', { class: 'aidmpanel', id: 'aidm-panel', 'aria-label': 'AI Dungeon Master' });
    var app = document.getElementById('app');
    app.parentNode.insertBefore(panel, app);
    document.body.classList.add('aidmhost');
    var h = document.querySelector('#app .bar h1'); if (h) h.textContent = 'AI Dungeon Master';
    document.title = 'AI Dungeon Master \u00b7 Character Sheets';
  }
  function field(label, input) { return el('label', { class: 'aidmfield' }, [el('span', { class: 'lbl', text: label }), input]); }

  function renderSetup() {
    var mode = renderSetup.mode || 'quest';
    var tabs = el('div', { class: 'seg aidmmodes', role: 'tablist', 'aria-label': 'Adventure mode' }, [['quest', 'Quick Quest'], ['own', 'Your Own Adventure'], ['improv', 'Improvise']].map(function (m) {
      return el('button', { type: 'button', class: 'segb' + (mode === m[0] ? ' on' : ''), id: 'aidm-mode-' + m[0], role: 'tab', 'aria-selected': String(mode === m[0]), text: m[1], onclick: function () { renderSetup.mode = m[0]; renderPanel(); } });
    }));
    var body = [];
    var rs = renderSetup.rs || '2014';
    var rsSel = el('div', { class: 'seg', role: 'radiogroup', 'aria-label': 'Ruleset', id: 'aidm-ruleset' }, ['2014', '2024'].map(function (r) {
      return el('button', { type: 'button', class: 'segb' + (rs === r ? ' on' : ''), id: 'aidm-rs-' + r, role: 'radio', 'aria-checked': String(rs === r), text: r, onclick: function () { renderSetup.rs = r; renderPanel(); } });
    }));
    if (mode === 'quest') {
      var pick = renderSetup.quest || QUESTS[0].id;
      body.push(el('div', { class: 'aidmquests', id: 'aidm-quests' }, QUESTS.map(function (q) {
        return el('button', { type: 'button', class: 'aidmquest' + (pick === q.id ? ' on' : ''), 'data-quest': q.id, onclick: function () { renderSetup.quest = q.id; renderPanel(); } }, [
          el('b', { text: q.title }), el('small', { text: q.levels }), el('span', { text: q.opening })]);
      })));
    } else if (mode === 'own') {
      var ta = el('textarea', { id: 'aidm-notes', rows: 8, placeholder: 'Paste your campaign notes, module outline, NPCs and secrets here\u2026', 'aria-label': 'Adventure notes' });
      ta.value = renderSetup.notes || '';
      ta.addEventListener('input', function () { renderSetup.notes = ta.value; });
      var fi = el('input', { type: 'file', id: 'aidm-notes-file', accept: '.txt,.md,text/plain,text/markdown', 'aria-label': 'Upload adventure notes' });
      fi.addEventListener('change', function () { var f = fi.files && fi.files[0]; if (!f) return; f.text().then(function (t) { renderSetup.notes = t; renderPanel(); }); });
      body.push(field('Adventure notes', ta), field('Or upload a .txt / .md file', fi));
    } else {
      var pr = el('input', { type: 'text', id: 'aidm-prompt', placeholder: 'The party wakes up on a drifting Spelljammer ship', 'aria-label': 'One-line adventure prompt', maxlength: '400' });
      pr.value = renderSetup.prompt || '';
      pr.addEventListener('input', function () { renderSetup.prompt = pr.value; });
      var tone = el('select', { id: 'aidm-tone', 'aria-label': 'Tone' }, ['Classic Fantasy', 'Lighthearted', 'Gritty', 'Family-Friendly'].map(function (t) { return el('option', { value: t, text: t }); }));
      tone.value = renderSetup.tone || 'Classic Fantasy'; tone.addEventListener('change', function () { renderSetup.tone = tone.value; });
      var diff = el('select', { id: 'aidm-difficulty', 'aria-label': 'Difficulty' }, ['Easy', 'Standard', 'Deadly'].map(function (t) { return el('option', { value: t, text: t }); }));
      diff.value = renderSetup.difficulty || 'Standard'; diff.addEventListener('change', function () { renderSetup.difficulty = diff.value; });
      body.push(field('One-line prompt', pr), el('div', { class: 'aidmrow' }, [field('Tone', tone), field('Difficulty', diff)]));
    }
    var saved = lsGet(CAMP_KEY, null);
    var kids = [
      el('h2', { text: '\uD83E\uDDD9 AI Dungeon Master' }),
      el('p', { class: 'phint', text: 'The AI DM hosts a normal table session. Players join with the room code on their phones, then speak or type their actions. Narration plays on this device\u2019s speaker.' }),
      providerBlock(),
      el('h3', { class: 'setsub', text: 'Choose an adventure' }),
      tabs
    ].concat(body, [
      field('Ruleset', rsSel),
      el('div', { class: 'aidmrow', id: 'aidm-setup-voice-out' }, [voiceOutSelect()]),
      el('div', { class: 'aidmrow', id: 'aidm-setup-move-players' }, [movePlayersCheck('setup')]),
      el('div', { class: 'aidmrow' }, [
        el('button', { type: 'button', class: 'btn', id: 'aidm-begin', text: 'Begin adventure', onclick: function () { begin(mode); } }),
        saved ? el('button', { type: 'button', class: 'btn alt', id: 'aidm-resume', text: 'Resume saved campaign: ' + (saved.title || ''), onclick: function () { camp = saved; startHost(false); } }) : null
      ]),
      importBlock()
    ]);
    panel.replaceChildren.apply(panel, kids);
  }
  function providerBlock() {
    var sel = el('select', { id: 'aidm-provider', 'aria-label': 'AI provider' }, Object.keys(PROVIDERS).map(function (k) { return el('option', { value: k, text: PROVIDERS[k].name }); }));
    sel.value = cfg.provider; sel.addEventListener('change', function () { cfg.provider = sel.value; saveCfg(); renderPanel(); });
    var P = PROVIDERS[cfg.provider] || PROVIDERS.gemini;
    var model = el('input', { type: 'text', id: 'aidm-model', 'aria-label': 'Model', value: modelOf(cfg.provider) });
    model.addEventListener('change', function () { cfg.models = cfg.models || {}; cfg.models[cfg.provider] = model.value.trim() || P.model; saveCfg(); });
    var key = el('input', { type: 'password', id: 'aidm-key', 'aria-label': 'API key', autocomplete: 'off', placeholder: cfg.provider === 'custom' ? 'API key (optional for local models)' : 'Paste your API key' });
    key.value = (cfg.keys && cfg.keys[cfg.provider]) || '';
    key.addEventListener('change', function () { cfg.keys = cfg.keys || {}; cfg.keys[cfg.provider] = key.value.trim(); saveCfg(); });
    var rows = [el('div', { class: 'aidmrow' }, [field('AI provider', sel), field('Model', model)]), field('API key (saved only on this device)', key)];
    if (cfg.provider === 'custom') {
      var ep = el('input', { type: 'url', id: 'aidm-endpoint', 'aria-label': 'Custom endpoint URL', value: cfg.endpoint || P.url });
      ep.addEventListener('change', function () { cfg.endpoint = ep.value.trim(); saveCfg(); });
      rows.push(field('Endpoint URL (OpenAI-compatible, e.g. local Ollama)', ep));
    }
    if (P.link) rows.push(el('p', { class: 'phint' }, [el('a', { href: P.link, target: '_blank', rel: 'noopener', id: 'aidm-key-link', text: P.linkText })]));
    return el('div', { class: 'aidmprovider', id: 'aidm-provider-block' }, rows);
  }
  function importBlock() {
    var fi = el('input', { type: 'file', id: 'aidm-import-file', accept: '.json,application/json', hidden: true });
    fi.addEventListener('change', function () {
      var f = fi.files && fi.files[0]; if (!f) return;
      f.text().then(function (t) { try { var j = JSON.parse(t); if (j && j.campaign) j = j.campaign; if (!j || !Array.isArray(j.log)) throw new Error('bad'); camp = j; saveCamp(); startHost(false); } catch (e) { toast('That file is not an AI DM campaign.'); } });
    });
    return el('div', { class: 'aidmrow' }, [el('button', { type: 'button', class: 'btn alt small', id: 'aidm-import', text: 'Import campaign JSON\u2026', onclick: function () { fi.click(); } }), fi]);
  }

  function begin(mode) {
    var rs = renderSetup.rs || '2014';
    if (mode === 'quest') {
      var q = QUESTS.filter(function (x) { return x.id === (renderSetup.quest || QUESTS[0].id); })[0];
      camp = newCampaign('quest', { title: q.title, ruleset: rs, quest: q.id, notes: 'Quest: ' + q.title + ' (' + q.levels + ')\nOpening: ' + q.opening + '\nHooks:\n- ' + q.hooks.join('\n- ') });
      camp.questMap = q.map; camp.questSound = q.sound;
    } else if (mode === 'own') {
      if (!String(renderSetup.notes || '').trim()) { toast('Paste or upload your adventure notes first.'); return; }
      camp = newCampaign('own', { title: 'Your own adventure', ruleset: rs, notes: renderSetup.notes });
    } else {
      if (!String(renderSetup.prompt || '').trim()) { toast('Type a one-line prompt first.'); return; }
      camp = newCampaign('improv', { title: renderSetup.prompt.slice(0, 80), ruleset: rs, prompt: renderSetup.prompt, tone: renderSetup.tone, difficulty: renderSetup.difficulty });
    }
    saveCamp();
    startHost(true);
  }
  function startHost(fresh) {
    started = true;
    var dm = DM();
    if (dm && !dm.session()) dm.startSession(function () { afterSession(fresh); });
    else afterSession(fresh);
  }
  function afterSession(fresh) {
    var dm = DM();
    if (dm && dm.mapOn()) dm.showMapTab();
    renderPanel();
    syncPlayers();
    if (fresh) {
      var chain = Promise.resolve();
      if (camp.questMap && dm && dm.mapOn()) chain = dm.setMap(camp.questMap);
      chain.then(function () {
        if (camp.questSound && window.CSDmSound && window.CSDmSound.setScene) { try { window.CSDmSound.setScene(camp.questSound); camp.sound = camp.questSound; } catch (e) { /* ignore */ } }
        runTurn('start');
      });
    }
  }

  function voiceOutLabel(short) {
    var v = voiceOut();
    if (v === 'host') return 'AI DM voice plays on this computer';
    if (v === 'phones') return 'AI DM voice plays on players\u2019 phones';
    if (v === 'table2') return 'AI DM voice plays on the Table 2 screen';
    if (v === 'both') return 'AI DM voice plays on the Table 1 and Table 2 screens';
    return T2_ON ? 'AI DM voice plays on the Table 1 screen' : 'AI DM voice plays on the Table screen';
  }
  function voiceOutSelect() {
    var sel = el('select', { id: 'aidm-voice-out', 'aria-label': 'Voice output' }, VOICE_OUTS.map(function (o) { return el('option', { value: o[0], text: o[1] }); }));
    sel.value = voiceOut();
    sel.addEventListener('change', function () {
      var was = voiceOut();
      cfg.voiceOut = sel.value === 'table' || sel.value === 'phones' || (T2_ON && (sel.value === 'table2' || sel.value === 'both')) ? sel.value : 'host'; saveCfg();
      try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* ignore */ }
      if (was !== 'host' || cfg.voiceOut !== 'host') broadcastAll({ type: 'aidm-stop-speak' });
      syncPlayers(); renderPanel();
      toast(voiceOutLabel(true));
    });
    return field('Voice output', sel);
  }

  function voiceBlock() {
    var rv = rankedVoices();
    var sel = el('select', { id: 'aidm-narrator-voice', 'aria-label': 'Narrator voice' }, [el('option', { value: '', text: 'Best available' })].concat(rv.map(function (v) { return el('option', { value: v.name, text: v.name + ' (' + v.lang + ')' }); })));
    sel.value = voiceCfg.narrator || '';
    sel.addEventListener('change', function () { voiceCfg.narrator = sel.value; lsSet(VOICE_KEY, voiceCfg); });
    var rate = el('input', { type: 'range', id: 'aidm-rate', min: '0.5', max: '1.8', step: '0.05', 'aria-label': 'Speaking speed' });
    rate.value = String(voiceCfg.rate || 1);
    rate.addEventListener('input', function () { voiceCfg.rate = Number(rate.value); lsSet(VOICE_KEY, voiceCfg); });
    var npcRows = (camp.npcs || []).map(function (n, i) {
      var st = el('select', { 'aria-label': 'Voice style for ' + n.name, 'data-npc': n.name }, STYLE_NAMES.map(function (s) { return el('option', { value: s, text: s }); }));
      st.value = n.style;
      st.addEventListener('change', function () { n.style = st.value; n.manualStyle = true; saveCamp(); });
      var vs = el('select', { 'aria-label': 'Voice for ' + n.name }, [el('option', { value: '', text: 'Auto' })].concat(rv.map(function (v) { return el('option', { value: v.name, text: v.name }); })));
      vs.value = n.voice || '';
      vs.addEventListener('change', function () { n.voice = vs.value; saveCamp(); });
      return el('div', { class: 'aidmrow aidmnpc', 'data-npc': n.name }, [el('b', { text: n.name }), st, vs, el('button', { type: 'button', class: 'btn alt small', text: 'Test', onclick: function () { speakSegments([{ text: 'Well met, travelers. I am ' + n.name + '.', npc: n.name }]); } })]);
    });
    var addN = el('input', { type: 'text', id: 'aidm-npc-name', placeholder: 'NPC name', 'aria-label': 'NPC name' });
    return el('details', { class: 'aidmbox', id: 'aidm-voices' }, [el('summary', { text: 'Voices (table speaker)' }),
      el('div', { class: 'aidmrow' }, [voiceOutSelect(), field('Narrator voice', sel), field('Speed', rate)]),
      el('p', { class: 'phint', id: 'aidm-voice-out-hint', text: (function () { var v = voiceOut(), tap = ' If the Table screen shows “Tap to enable AI DM voice”, tap it once.'; if (v === 'host') return 'Voice output: this computer (connect it to the table speaker).'; if (v === 'phones') return 'Voice output: each player’s phone. This computer and the Table screen stay silent; each player can mute their own phone.'; if (v === 'table2') return 'Voice output: the Table 2 screen (table.html?table=2 joined with the room code). This computer and Table 1 stay silent.' + tap; if (v === 'both') return 'Voice output: both the Table 1 and Table 2 screens. This computer stays silent.' + tap; return 'Voice output: the ' + (T2_ON ? 'Table 1' : 'Table') + ' screen (table.html joined with the room code). This computer stays silent.' + (T2_ON ? ' Table 2 stays silent.' : '') + tap; })() }),
      el('div', { class: 'aidmrow' }, [
        el('button', { type: 'button', class: 'btn alt small', id: 'aidm-mute', text: voiceCfg.muted ? 'Unmute' : 'Mute / Stop speaking', onclick: function () { voiceCfg.muted = !voiceCfg.muted; lsSet(VOICE_KEY, voiceCfg); stopSpeaking(); renderPanel(); } }),
        el('button', { type: 'button', class: 'btn alt small', id: 'aidm-stop', text: 'Stop speaking', onclick: stopSpeaking }),
        el('button', { type: 'button', class: 'btn alt small', id: 'aidm-replay', text: 'Replay last line', onclick: function () { if (lastSpoken) { var m = voiceCfg.muted; voiceCfg.muted = false; speakSegments(lastSpoken); voiceCfg.muted = m; } } })
      ]),
      el('h4', { text: 'NPC voices' }),
      npcRows.length ? el('div', { id: 'aidm-npc-list' }, npcRows) : el('p', { class: 'phint', text: 'NPCs get their own voice automatically when they speak.' }),
      el('div', { class: 'aidmrow' }, [addN, el('button', { type: 'button', class: 'btn alt small', id: 'aidm-npc-add', text: 'Add NPC', onclick: function () { if (addN.value.trim()) { npcFor(addN.value.trim()); saveCamp(); renderPanel(); } } })])
    ]);
  }

  function renderLive() {
    var dm = DM();
    var code = dm ? dm.code() : '';
    var logBox = el('div', { class: 'aidmstory', id: 'aidm-story-log', 'aria-live': 'polite' }, camp.log.slice(-80).map(function (x) {
      var cls = 'aidmstoryline' + (/^(AI DM)$/.test(x.who) ? ' narr' : '') + (x.secret ? ' host' : '') + (camp.npcs.some(function (n) { return n.name === x.who; }) ? ' npc' : '');
      return el('p', { class: cls }, [el('b', { text: x.who + ': ' }), x.text]);
    }));
    setTimeout(function () { logBox.scrollTop = logBox.scrollHeight; }, 0);
    var qBox = el('div', { class: 'aidmqueue', id: 'aidm-queue' }, queue.length ? queue.map(function (q) { return el('p', { class: 'aidmstoryline' }, [el('b', { text: q.name + ': ' }), q.text]); }) : [el('p', { class: 'phint', text: 'No player actions waiting.' })]);
    var auto = el('select', { id: 'aidm-auto', 'aria-label': 'Auto-respond' }, [['0', 'Manual'], ['5', 'After 5 s'], ['10', 'After 10 s'], ['20', 'After 20 s']].map(function (o) { return el('option', { value: o[0], text: o[1] }); }));
    auto.value = String(autoDelay); auto.addEventListener('change', function () { autoDelay = Number(auto.value) || 0; });
    var nudge = el('input', { type: 'text', id: 'aidm-nudge', placeholder: 'DM nudge / override, e.g. Actually the goblin missed', 'aria-label': 'DM nudge or override' });
    var combat = camp.combat;
    var initBox = combat ? el('div', { class: 'aidminit', id: 'aidm-initiative' }, [el('b', { text: 'Initiative \u00b7 round ' + combat.round })].concat(combat.order.map(function (o, i) {
      return el('span', { class: 'aidminititem' + (i === combat.idx ? ' on' : ''), text: o.name + ' ' + o.init });
    }))) : null;
    var mons = monsters();
    var kids = [
      el('div', { class: 'aidmhead' }, [el('h2', { text: '\uD83E\uDDD9 ' + camp.title }), el('span', { class: 'badge', id: 'aidm-camp-rules', text: camp.ruleset }), el('span', { class: 'aidmcode', id: 'aidm-code', text: code ? 'Room code: ' + code : 'Starting session\u2026' })]),
      el('div', { class: 'aidmoverride', id: 'aidm-override-bar' }, [
        el('button', { type: 'button', class: 'btn alt', id: 'aidm-undo', text: '\u21B6 Undo last turn', disabled: !undoStack.length, onclick: undoLast }),
        el('button', { type: 'button', class: 'btn alt' + (paused ? ' on' : ''), id: 'aidm-pause', text: paused ? '\u25B6 Resume AI' : '\u23F8 Pause AI', onclick: function () { paused = !paused; if (paused) stopSpeaking(); syncPlayers(); renderPanel(); } }),
        nudge,
        el('button', { type: 'button', class: 'btn', id: 'aidm-nudge-send', text: 'Send nudge', onclick: function () { var v = nudge.value.trim(); if (v) { nudge.value = ''; runTurn('nudge', v); } } })
      ]),
      el('div', { class: 'aidmrow', id: 'aidm-live-move-players' }, [movePlayersCheck('live')]),
      el('p', { class: 'aidmstatus', id: 'aidm-status', role: 'status', text: statusMsg || (paused ? 'AI paused. Use the normal DM tools below to adjust anything.' : '') }),
      el('div', { class: 'aidmcols' }, [
        el('div', { class: 'aidmcol' }, [el('h3', { class: 'setsub', text: 'Story log' }), logBox]),
        el('div', { class: 'aidmcol' }, [
          el('h3', { class: 'setsub', text: 'Player actions' }), qBox,
          el('div', { class: 'aidmrow' }, [el('button', { type: 'button', class: 'btn', id: 'aidm-ask', text: 'Ask AI DM now', disabled: busy, onclick: function () { runTurn('players'); } }), field('Auto-respond', auto)]),
          initBox,
          el('div', { class: 'aidmrow' }, [
            el('button', { type: 'button', class: 'btn alt small', id: 'aidm-start-combat', text: combat ? 'End combat' : 'Start combat', onclick: function () { snapshot('combat'); if (combat) camp.combat = null; else startCombat(); saveCamp(); syncPlayers(); renderPanel(); } }),
            combat ? el('button', { type: 'button', class: 'btn alt small', id: 'aidm-next-turn', text: 'Next turn', onclick: function () { nextTurn(); saveCamp(); syncPlayers(); renderPanel(); } }) : null,
            combat ? el('button', { type: 'button', class: 'btn alt small', id: 'aidm-monster-turn', text: 'Run monster turn', onclick: function () { runTurn('monster'); } }) : null,
            combat ? el('label', { class: 'aidmcheck' }, [el('input', { type: 'checkbox', id: 'aidm-autorun', checked: autoRun, onchange: function (e) { autoRun = e.target.checked; } }), ' Auto-run monster turns']) : null
          ]),
          (function () {
            var activeList = dm && dm.tables ? dm.tables().filter(function (t) { return t.hasMap; }) : [];
            var multi = activeList.length > 1;
            return mons.length ? el('div', { class: 'aidmmons', id: 'aidm-monsters' }, [el('b', { text: 'Monsters' })].concat(mons.map(function (m) {
              return el('button', { type: 'button', class: 'aidmmon aidmchip' + (m.onActiveMap ? '' : ' offmap'), 'data-monster': m.name, 'data-map': m.map || '',
                title: multi && m.map ? 'Click to view ' + m.map : m.name,
                onclick: function () { if (dm && dm.showTable && m.tableIdx != null) { dm.showTable(m.tableIdx); renderPanel(); } },
                text: m.name + (m.hp != null ? ' · HP ' + m.hp + '/' + m.hpMax : '') + (m.conditions && m.conditions.length ? ' · ' + m.conditions.join(', ') : '') + (multi && m.map ? ' · ' + m.map : '') });
            }))) : null;
          })(),
          (function () {
            var activeList = dm && dm.tables ? dm.tables().filter(function (t) { return t.hasMap; }) : [];
            var multi = activeList.length > 1;
            return el('div', { class: 'aidmparty', id: 'aidm-party' }, [el('b', { text: 'Party' })].concat(party().map(function (p) {
              var hit = dm && dm.findPcAny ? (dm.findPcAny(p.sheetId) || dm.findPcAny(p.name)) : null;
              var mn = hit ? (hit.map.mapName || hit.map.name || '') : '';
              var onCur = !hit || !dm.activeTableIndex || hit.tableIdx === dm.activeTableIndex();
              return el('button', { type: 'button', class: 'aidmpc aidmchip' + (onCur ? '' : ' offmap'), 'data-player': p.name, 'data-map': mn,
                title: multi && mn ? 'Click to view ' + mn : p.name,
                onclick: function () { if (dm && dm.showTable && hit) { dm.showTable(hit.tableIdx); renderPanel(); } },
                text: p.name + ' · HP ' + p.hp + '/' + p.hpMax + ' · AC ' + p.ac + (multi && mn ? ' · ' + mn : '') });
            })));
          })()
        ])
      ]),
      mapPreview(),
      voiceBlock(),
      el('details', { class: 'aidmbox', id: 'aidm-campaign' }, [el('summary', { text: 'Campaign save / resume' }),
        camp.summary ? el('p', { class: 'aidmsummary', id: 'aidm-summary', text: camp.summary }) : null,
        el('div', { class: 'aidmrow' }, [
          el('button', { type: 'button', class: 'btn alt small', id: 'aidm-save', text: 'Save campaign', onclick: function () { saveCamp(); toast('Campaign saved on this device'); } }),
          el('button', { type: 'button', class: 'btn alt small', id: 'aidm-export', text: 'Export campaign JSON', onclick: exportCamp }),
          el('button', { type: 'button', class: 'btn alt small', id: 'aidm-new', text: 'New adventure\u2026', onclick: function () { if (confirm('Start a new adventure? Export the current campaign first if you want to keep it.')) { saveCamp(); camp = null; started = false; renderPanel(); } } })
        ]),
        providerBlock()
      ])
    ];
    panel.replaceChildren.apply(panel, kids.filter(Boolean));
  }
  function exportCamp() {
    saveCamp();
    var out = { kind: 'ai-dm-campaign', v: 1, campaign: clone(camp), monsterHp: clone(monsterHp) };
    download(JSON.stringify(out, null, 2), 'ai-dm-campaign-' + new Date().toISOString().slice(0, 10) + '.json');
  }
  function mapPreview() {
    var dm = DM(), m = dm && dm.map();
    if (!m || !window.CSMap) return null;
    var c = el('canvas', { class: 'aidmmapcanvas', id: 'aidm-map-preview', 'aria-label': 'Live table map' });
    c.width = 1100; c.height = Math.round(1100 * (m.h || 3) / (m.w || 4));
    setTimeout(function () {
      var go = function (img) { try { window.CSMap.draw(c, { img: img, grid: m.grid, cols: m.cols, fog: m.fogOn ? m.fog : null, tokens: m.tokens, dm: true, minis: settings().minis === true, props: dm.propsOn && dm.propsOn() ? (m.props || []) : null }); } catch (e) { /* preview only */ } };
      go(m.img || null);
    }, 0);
    var mons = m.tokens.filter(function (t) { return t.kind === 'monster'; }).length, pcs = m.tokens.filter(function (t) { return t.kind === 'pc'; }).length;
    var activeTables = dm.tables ? dm.tables().filter(function (t) { return t.hasMap; }) : [];
    var switcher = activeTables.length > 1 ? el('div', { class: 'aidmmaptabs', id: 'aidm-map-tabs', role: 'tablist', 'aria-label': 'Active maps' }, activeTables.map(function (t) {
      return el('button', { type: 'button', role: 'tab', class: 'btn alt small aidmmaptab' + (t.active ? ' on' : ''), 'data-map-slug': t.mapSlug, 'aria-selected': t.active ? 'true' : 'false',
        onclick: function () { dm.showTable(t.idx); renderPanel(); },
        text: (T2_ON ? 'Table 1 · ' : '') + t.name + ' (' + t.pcs.length + ')' });
    })) : null;
    return el('div', { class: 'aidmbox aidmmapbox', id: 'aidm-map-box' }, [el('h3', { class: 'setsub', text: 'Live map' + (m.mapName ? ': ' + m.mapName : '') + ' · ' + pcs + ' character token' + (pcs === 1 ? '' : 's') + ', ' + mons + ' monster' + (mons === 1 ? '' : 's') + (m.fogOn ? ' · fog of war on' : '') }), switcher, c,
      el('p', { class: 'phint', text: 'The full DM map tools are below. While the AI is paused you can move tokens, edit the map and change fog yourself.' })]);
  }
  function renderPanel() {
    buildPanel();
    if (!camp || !started) renderSetup(); else renderLive();
  }

  function boot() {
    if (!window.CSDM) { setTimeout(boot, 100); return; }
    renderPanel();
    if (window.speechSynthesis) { try { speechSynthesis.onvoiceschanged = function () { if (panel && camp && started) { /* refresh voice lists lazily */ } }; } catch (e) { /* ignore */ } }
    setInterval(function () { if (camp && started) { var c = document.getElementById('aidm-code'); var code = window.CSDM.code(); if (c && code && c.textContent.indexOf(code) < 0) c.textContent = 'Room code: ' + code; syncPlayers(); } }, 3000);
    // re-title after DM re-renders
    new MutationObserver(function () { var h = document.querySelector('#app .bar h1'); if (h && h.textContent !== 'AI Dungeon Master') h.textContent = 'AI Dungeon Master'; }).observe(document.getElementById('app'), { childList: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  window.CSAIDM = { campaign: function () { return camp; }, queue: function () { return queue; }, undoDepth: function () { return undoStack.length; }, monsters: monsters, exportData: function () { return { kind: 'ai-dm-campaign', v: 1, campaign: clone(camp) }; } };
})();
