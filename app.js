(function () {
'use strict';

/* ---------- constants & schema ---------- */
var PREFIX = 'cs1:';
var FORMAT = 'character-sheets';
var FORMAT_VERSION = 1;

var ABIL = [['str','STR','Strength'],['dex','DEX','Dexterity'],['con','CON','Constitution'],['int','INT','Intelligence'],['wis','WIS','Wisdom'],['cha','CHA','Charisma']];
var SKILLS = [
  ['acrobatics','Acrobatics','DEX'],['animal_handling','Animal Handling','WIS'],['arcana','Arcana','INT'],['athletics','Athletics','STR'],
  ['deception','Deception','CHA'],['history','History','INT'],['insight','Insight','WIS'],['intimidation','Intimidation','CHA'],
  ['investigation','Investigation','INT'],['medicine','Medicine','WIS'],['nature','Nature','INT'],['perception','Perception','WIS'],
  ['performance','Performance','CHA'],['persuasion','Persuasion','CHA'],['religion','Religion','INT'],['sleight_of_hand','Sleight of Hand','DEX'],
  ['stealth','Stealth','DEX'],['survival','Survival','WIS']
];
var LEVELS = [1,2,3,4,5,6,7,8,9];
// number of spell lines on the official 2014 sheet (cantrips = key 0)
var SPELL_MAX = { 0: 8, 1: 12, 2: 13, 3: 13, 4: 13, 5: 9, 6: 9, 7: 9, 8: 7, 9: 7 };

// item kinds: text | num | snum (signed: shows +/- button) | area | abilities | saves | skills | death | attacks | coins | slots
function T(k, l, o) { return Object.assign({ t: 'text', k: k, l: l }, o || {}); }
function N(k, l, o) { return Object.assign({ t: 'num', k: k, l: l }, o || {}); }
function S(k, l, o) { return Object.assign({ t: 'snum', k: k, l: l }, o || {}); }
function A(k, l, rows, o) { return Object.assign({ t: 'area', k: k, l: l, rows: rows || 3, w: 'full' }, o || {}); }

var TYPES = {
  character: {
    label: 'Character',
    newName: 'New character',
    summary: function (d) { return [d.class_level, d.race].filter(Boolean).join(' · '); },
    tabs: [
      { id: 'main', title: 'Main', blocks: [
        { title: 'Portrait', open: true, items: [{ t: 'portrait', w: 'full' }] },
        { title: 'Character', open: true, items: [
          T('name', 'Character name', { w: 'full' }),
          T('class_level', 'Class & level'), T('background', 'Background'),
          T('player', 'Player name'), T('race', 'Race'),
          T('alignment', 'Alignment'), N('xp', 'Experience points')
        ]},
        { title: 'Ability scores', open: true, items: [{ t: 'abilities', w: 'full' }] },
        { title: 'Basics', open: true, items: [
          T('inspiration', 'Inspiration'), S('prof_bonus', 'Proficiency bonus'),
          N('passive_perception', 'Passive Wisdom (Perception)', { w: 'full' })
        ]}
      ]},
      { id: 'skills', title: 'Skills', blocks: [
        { title: 'Saving throws', open: true, items: [{ t: 'saves', w: 'full' }] },
        { title: 'Skills', open: true, items: [{ t: 'skills', w: 'full' }] }
      ]},
      { id: 'combat', title: 'Combat', blocks: [
        { title: 'Combat stats', open: true, items: [
          N('ac', 'Armor class'), S('initiative', 'Initiative'), T('speed', 'Speed')
        ]},
        { title: 'Hit points', open: true, items: [
          N('hp_max', 'Hit point maximum'), N('hp_current', 'Current hit points'),
          N('hp_temp', 'Temporary hit points'), T('hd_total', 'Hit dice total'), T('hd_current', 'Hit dice current')
        ]},
        { title: 'Death saves', open: true, items: [{ t: 'death', w: 'full' }] },
        { title: 'Attacks & spellcasting', open: true, items: [
          { t: 'attacks', n: 6, w: 'full' },
          A('attacks_notes', 'Attacks notes', 3)
        ]},
        { title: 'Equipment', open: true, items: [
          { t: 'coins', w: 'full' }, A('equipment', 'Equipment', 6)
        ]}
      ]},
      { id: 'details', title: 'Details', blocks: [
        { title: 'Proficiencies & languages', open: true, items: [A('proficiencies', 'Other proficiencies & languages', 5)] },
        { title: 'Personality', open: true, items: [
          A('personality', 'Personality traits', 3), A('ideals', 'Ideals', 3), A('bonds', 'Bonds', 3), A('flaws', 'Flaws', 3)
        ]},
        { title: 'Features & traits', open: true, items: [A('features', 'Features & traits', 8)] },
      ]},
      { id: 'page2', title: 'Page 2', blocks: [
        { title: 'Appearance', open: true, items: [
          T('age', 'Age'), T('height', 'Height'), T('weight', 'Weight'),
          T('eyes', 'Eyes'), T('skin', 'Skin'), T('hair', 'Hair'),
          A('appearance', 'Character appearance', 3)
        ]},
        { title: 'Story', open: true, items: [
          T('faction_name', 'Faction / organization name', { w: 'full' }),
          A('allies', 'Allies & organizations', 4), A('backstory', 'Character backstory', 6),
          A('additional_features', 'Additional features & traits', 4), A('treasure', 'Treasure', 3)
        ]}
      ]},
      { id: 'spells', title: 'Page 3', blocks: [
        { title: 'Spellcasting', open: true, items: [
          T('spell_class', 'Spellcasting class'), T('spell_ability', 'Spellcasting ability'),
          N('spell_dc', 'Spell save DC'), S('spell_attack', 'Spell attack bonus')
        ]},
        { title: 'Cantrips (up to 8)', open: true, items: [{ t: 'spellrows', k: 'cantrips', n: 0, prep: false, w: 'full' }] }
      ].concat(LEVELS.map(function (n) {
        return { title: 'Level ' + n + ' spells (up to ' + SPELL_MAX[n] + ')', open: n === 1, items: [{ t: 'slots', n: n, w: 'full' }, { t: 'spellrows', k: 'spells_' + n, n: n, prep: true, w: 'full' }] };
      })) }
    ]
  },
  familiar: {
    label: 'Familiar',
    newName: 'New familiar',
    summary: function (d) { return [d.subtitle, d.type].filter(Boolean).join(' · '); },
    tabs: [
      { id: 'stats', title: 'Stats', blocks: [
        { title: 'Portrait', open: true, items: [{ t: 'portrait', w: 'full' }] },
        { title: 'Familiar', open: true, items: [
          T('name', 'Name', { w: 'full' }), T('subtitle', 'Subtitle', { w: 'full' }),
          T('type', 'Type'), T('origin', 'Origin')
        ]},
        { title: 'Combat', open: true, items: [
          N('ac', 'Armor class'), N('hp', 'Hit points'),
          T('hp_formula', 'HP formula'), T('speed', 'Speed'),
          S('initiative', 'Initiative', { w: 'full' })
        ]},
        { title: 'Ability scores', open: true, items: [{ t: 'abilities', w: 'full' }] },
        { title: 'Senses & more', open: true, items: [
          A('skills', 'Skills', 2), A('senses', 'Senses', 2), A('languages', 'Languages', 2), T('challenge', 'Challenge', { w: 'full' })
        ]}
      ]},
      { id: 'text', title: 'Traits', blocks: [
        { title: 'Traits & actions', open: true, items: [
          A('trait', 'Trait', 5), A('actions', 'Actions', 5), A('bond', 'Familiar bond', 5), A('notes', 'Notes', 6)
        ]}
      ]}
    ]
  }
};

/* ---------- tiny helpers ---------- */
function el(tag, props, kids) {
  var e = document.createElement(tag);
  var p = props || {};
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
var app = document.getElementById('app');
var toastEl = document.getElementById('toast');
var toastTimer;
function toast(msg, ms) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, ms || 2600);
}
function uid() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}
function grow(t) { t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px'; }
function growAll(root) { root.querySelectorAll('textarea').forEach(function (t) { if (t.offsetParent !== null) grow(t); }); }
function fmtDate(ts) {
  try { return new Date(ts).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); }
  catch (e) { return ''; }
}

/* ---------- storage ---------- */
function loadAll() {
  var out = [];
  try {
    for (var i = 0; i < localStorage.length; i++) {
      var key = localStorage.key(i);
      if (key && key.indexOf(PREFIX) === 0) {
        try {
          var s = JSON.parse(localStorage.getItem(key));
          if (s && s.id && TYPES[s.type] && s.data) out.push(s);
        } catch (e) { /* skip corrupt entry */ }
      }
    }
  } catch (e) { /* storage unavailable */ }
  out.sort(function (a, b) { return (b.updated || 0) - (a.updated || 0); });
  return out;
}
function loadOne(id) {
  try {
    var s = JSON.parse(localStorage.getItem(PREFIX + id));
    return s && TYPES[s.type] ? s : null;
  } catch (e) { return null; }
}
var statusEl = null, statusTimer;
function setStatus(kind) {
  if (!statusEl) return;
  statusEl.className = 'status ' + (kind === 'ok' ? '' : kind);
  statusEl.textContent = kind === 'ok' ? 'Saved ✓' : kind === 'saving' ? 'Saving…' : kind === 'err' ? 'NOT SAVED' : '';
  clearTimeout(statusTimer);
  if (kind === 'ok') statusTimer = setTimeout(function () { if (statusEl) statusEl.textContent = 'Saved'; }, 1500);
}
function save(sheet) {
  try {
    localStorage.setItem(PREFIX + sheet.id, JSON.stringify(sheet));
    return true;
  } catch (e) { return false; }
}
function touch(sheet) {
  sheet.updated = Date.now();
  setStatus(save(sheet) ? 'ok' : 'err');
}
function requestPersist() {
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* ignore */ }
}

/* ---------- sheet CRUD ---------- */
function createSheet(type) {
  var now = Date.now();
  var s = { id: uid(), type: type, created: now, updated: now, data: {} };
  if (!save(s)) { toast('Could not save – storage is full or blocked.', 4000); return null; }
  return s;
}
function sheetName(s) { return (s.data.name || '').trim() || 'Unnamed ' + TYPES[s.type].label.toLowerCase(); }

/* ---------- field rendering ---------- */
function bindText(sheet, key, input) {
  input.value = sheet.data[key] == null ? '' : String(sheet.data[key]);
  input.addEventListener('input', function () {
    sheet.data[key] = input.value;
    if (input.tagName === 'TEXTAREA') grow(input);
    if (key === 'name') { var h = document.getElementById('sheet-title'); if (h) h.textContent = sheetName(sheet); }
    touch(sheet);
  });
}
function signBtn(input) {
  return el('button', {
    type: 'button', class: 'sgn', tabindex: '-1', 'aria-label': 'Toggle plus or minus', text: '±',
    onclick: function (ev) {
      ev.preventDefault();
      var v = input.value.trim();
      if (v.charAt(0) === '-') v = '+' + v.slice(1);
      else if (v.charAt(0) === '+') v = '-' + v.slice(1);
      else v = '-' + v;
      input.value = v;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.focus();
    }
  });
}
function textInput(sheet, key, kind, label) {
  var inp = el('input', {
    type: 'text', inputmode: kind === 'text' ? 'text' : 'numeric', autocomplete: 'off', autocorrect: 'off',
    autocapitalize: kind === 'text' ? 'words' : 'off', spellcheck: 'false', enterkeyhint: 'done', 'aria-label': label,
    onkeydown: function (e) { if (e.key === 'Enter') e.target.blur(); }
  });
  bindText(sheet, key, inp);
  if (kind === 'snum') return el('div', { class: 'inw' }, [inp, signBtn(inp)]);
  return inp;
}
function checkbox(sheet, key, label) {
  var c = el('input', { type: 'checkbox', 'aria-label': label });
  c.checked = !!sheet.data[key];
  c.addEventListener('change', function () { sheet.data[key] = c.checked; touch(sheet); });
  return c;
}
function field(sheet, it) {
  var cls = 'f' + (it.w === 'full' ? ' full' : '') + (it.big ? ' big' : '');
  if (it.t === 'area') {
    var ta = el('textarea', { rows: it.rows || 3, autocapitalize: 'sentences', 'aria-label': it.l });
    bindText(sheet, it.k, ta);
    return el('div', { class: cls }, [el('label', {}, [el('span', { class: 'lbl', text: it.l }), ta])]);
  }
  var ctr = it.t !== 'text' ? ' ctr' : '';
  return el('div', { class: cls + ctr }, [el('label', {}, [el('span', { class: 'lbl', text: it.l }), textInput(sheet, it.k, it.t, it.l)])]);
}
function abilities(sheet) {
  var g = el('div', { class: 'grid' });
  ABIL.forEach(function (a) {
    var score = textInput(sheet, a[0], 'num', a[2] + ' score');
    var mod = textInput(sheet, a[0] + '_mod', 'snum', a[2] + ' modifier');
    g.append(el('div', { class: 'ab' }, [
      el('div', { class: 'nm', text: a[1] }),
      el('div', { class: 'two' }, [
        el('div', { class: 'sc' }, [el('div', { class: 'small', text: 'Score' }), score]),
        el('div', {}, [el('div', { class: 'small', text: 'Mod' }), mod])
      ])
    ]));
  });
  return g;
}
function cvRows(sheet, rows) {
  var box = el('div');
  rows.forEach(function (r) {
    box.append(el('div', { class: 'cv' }, [
      checkbox(sheet, r.key + '_p', r.name + ' proficient'),
      el('div', { class: 'nm' }, [r.name, r.ab ? el('small', { text: r.ab }) : null]),
      textInput(sheet, r.key + '_v', 'snum', r.name + ' bonus')
    ]));
  });
  return box;
}
function death(sheet) {
  var g = el('div', { class: 'death' });
  [['Successes', 's'], ['Failures', 'f']].forEach(function (p) {
    var boxes = el('div', { class: 'boxes' });
    [1, 2, 3].forEach(function (i) { boxes.append(checkbox(sheet, 'death_' + p[1] + i, p[0] + ' ' + i)); });
    g.append(el('div', { class: 'lbl', text: p[0] }), boxes);
  });
  return g;
}
function attacks(sheet, n) {
  var box = el('div');
  box.append(el('div', { class: 'atk hd' }, [el('span', { text: 'Name' }), el('span', { text: 'Atk bonus' }), el('span', { text: 'Damage / type' })]));
  for (var i = 1; i <= n; i++) {
    box.append(el('div', { class: 'atk' }, [
      textInput(sheet, 'attack_' + i + '_name', 'text', 'Attack ' + i + ' name'),
      textInput(sheet, 'attack_' + i + '_bonus', 'num', 'Attack ' + i + ' bonus'),
      textInput(sheet, 'attack_' + i + '_damage', 'text', 'Attack ' + i + ' damage and type')
    ]));
  }
  return box;
}
function coins(sheet) {
  var g = el('div', { class: 'coins' });
  ['cp', 'sp', 'ep', 'gp', 'pp'].forEach(function (c) {
    g.append(el('label', {}, [el('span', { class: 'lbl', text: c.toUpperCase() }), textInput(sheet, c, 'num', c.toUpperCase())]));
  });
  return g;
}
function slots(sheet, n) {
  return el('div', { class: 'slots' }, [
    el('label', {}, [el('span', { class: 'lbl', text: 'Slots total' }), textInput(sheet, 'slots_' + n + '_total', 'num', 'Level ' + n + ' slots total')]),
    el('label', {}, [el('span', { class: 'lbl', text: 'Slots expended' }), textInput(sheet, 'slots_' + n + '_expended', 'num', 'Level ' + n + ' slots expended')])
  ]);
}
/* A spell list as rows: [prepared checkbox] [spell name] [remove]. Stored as sheet.data[k] = names joined by newlines,
   and sheet.data[k + '_prep_' + row] = true for prepared rows (row is 1-based). Old textarea data loads as rows unchanged. */
function spellRows(sheet, it) {
  var d = sheet.data, k = it.k, max = SPELL_MAX[it.n];
  var rows = d[k] == null || d[k] === '' ? [] : String(d[k]).split(/\r?\n/);
  var box = el('div', { class: 'sprows' });
  var addBtn;
  function commit() { d[k] = rows.join('\n'); touch(sheet); }
  function prepKey(i) { return k + '_prep_' + (i + 1); }
  function addRow(at) {
    if (rows.length >= max) return;
    // shift prepared flags of the rows after the insertion point
    for (var i = rows.length - 1; i >= at; i--) { if (d[prepKey(i)]) d[prepKey(i + 1)] = true; else delete d[prepKey(i + 1)]; }
    delete d[prepKey(at)];
    rows.splice(at, 0, '');
    commit(); render(at);
  }
  function removeRow(at) {
    for (var i = at; i < rows.length - 1; i++) { if (d[prepKey(i + 1)]) d[prepKey(i)] = true; else delete d[prepKey(i)]; }
    delete d[prepKey(rows.length - 1)];
    rows.splice(at, 1);
    commit(); render();
  }
  function render(focusAt) {
    box.replaceChildren();
    rows.forEach(function (text, i) {
      var inp = el('input', { type: 'text', class: 'spname', inputmode: 'text', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'sentences', spellcheck: 'false', enterkeyhint: 'next', 'aria-label': (it.n ? 'Level ' + it.n + ' spell ' : 'Cantrip ') + (i + 1) });
      inp.value = text;
      inp.addEventListener('input', function () { rows[i] = inp.value; commit(); });
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); if (rows.length < max) addRow(i + 1); else inp.blur(); } });
      var kids = [];
      if (it.prep) {
        var c = el('input', { type: 'checkbox', 'aria-label': 'Prepared: ' + (it.n ? 'level ' + it.n + ' spell ' : '') + (i + 1) });
        c.checked = !!d[prepKey(i)];
        c.addEventListener('change', function () { if (c.checked) d[prepKey(i)] = true; else delete d[prepKey(i)]; touch(sheet); });
        kids.push(c);
      }
      kids.push(inp, el('button', { type: 'button', class: 'sprm', 'aria-label': 'Remove ' + (it.n ? 'level ' + it.n + ' spell ' : 'cantrip ') + (i + 1), text: '×', onclick: function () { removeRow(i); } }));
      box.append(el('div', { class: 'sprow' }, kids));
      if (focusAt === i) setTimeout(function () { inp.focus(); }, 0);
    });
    addBtn = el('button', { type: 'button', class: 'btn alt small spadd', text: rows.length >= max ? 'Sheet is full (' + max + ' lines)' : '+ Add ' + (it.n ? 'spell' : 'cantrip') + ' (' + rows.length + '/' + max + ')', disabled: rows.length >= max, onclick: function () { addRow(rows.length); } });
    if (it.prep && rows.length) box.prepend(el('div', { class: 'sphd' }, [el('span', { text: 'Prepared' }), el('span', { text: 'Spell' })]));
    box.append(addBtn);
  }
  render();
  return box;
}
/* ---------- portrait ---------- */
var PORTRAIT_MAX = 800;        // longest side in pixels
var PORTRAIT_TARGET = 320000;  // aim for a data URL no longer than this many characters
function loadImage(file) {
  // <img> applies the photo's EXIF rotation in current browsers; fall back to createImageBitmap
  return new Promise(function (resolve, reject) {
    var url = URL.createObjectURL(file), im = new Image();
    im.onload = function () { resolve({ src: im, w: im.naturalWidth, h: im.naturalHeight, done: function () { URL.revokeObjectURL(url); } }); };
    im.onerror = function () {
      URL.revokeObjectURL(url);
      if (!window.createImageBitmap) { reject(new Error('decode')); return; }
      createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () { return createImageBitmap(file); }).then(function (bm) {
        resolve({ src: bm, w: bm.width, h: bm.height, done: function () { if (bm.close) bm.close(); } });
      }, function () { reject(new Error('decode')); });
    };
    im.src = url;
  });
}
function compressPhoto(file) {
  return loadImage(file).then(function (img) {
    if (!img.w || !img.h) { img.done(); throw new Error('decode'); }
    var scale = Math.min(1, PORTRAIT_MAX / Math.max(img.w, img.h)), q = 0.85, out = '';
    for (var attempt = 0; attempt < 6; attempt++) {
      var cw = Math.max(1, Math.round(img.w * scale)), ch = Math.max(1, Math.round(img.h * scale));
      var c = document.createElement('canvas'); c.width = cw; c.height = ch;
      var x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, cw, ch);   // transparent PNGs get a white background
      x.imageSmoothingQuality = 'high';
      x.drawImage(img.src, 0, 0, cw, ch);
      out = c.toDataURL('image/jpeg', q);
      if (out.length <= PORTRAIT_TARGET) break;
      if (q > 0.65) q -= 0.1; else scale *= 0.8;
    }
    img.done();
    if (!/^data:image\/jpeg/.test(out)) throw new Error('decode');
    return out;
  });
}
function portraitControl(sheet) {
  var d = sheet.data;
  var wrap = el('div', { class: 'portrait' });
  var file = el('input', { type: 'file', accept: 'image/*', hidden: true, id: 'portrait-file' });
  var thumb = el('div', { class: 'pthumb ' + (sheet.type === 'character' ? 'wide' : 'sq'), id: 'portrait-thumb' });
  var defY = sheet.type === 'character' ? 25 : 35;
  var info = el('div', { class: 'pinfo' });
  function render() {
    thumb.replaceChildren();
    info.replaceChildren();
    if (d.portrait) {
      var pimg = el('img', { src: d.portrait, alt: 'Portrait' });
      var py = isFinite(parseFloat(d.portrait_y)) ? parseFloat(d.portrait_y) : defY;
      pimg.style.objectPosition = '50% ' + py + '%';
      thumb.append(pimg);
      var slider = el('input', { type: 'range', min: '0', max: '100', step: '1', id: 'portrait-y', 'aria-label': 'Move the picture up or down in the printed frame' });
      slider.value = String(py);
      slider.addEventListener('input', function () { d.portrait_y = slider.value; pimg.style.objectPosition = '50% ' + slider.value + '%'; touch(sheet); });
      info.append(
        el('div', { class: 'pbtns' }, [
          el('button', { type: 'button', class: 'btn alt small', id: 'portrait-change', text: 'Change', onclick: function () { file.click(); } }),
          el('button', { type: 'button', class: 'btn danger small', id: 'portrait-remove', text: 'Remove', onclick: function () {
            if (!window.confirm('Remove this portrait?')) return;
            delete d.portrait; delete d.portrait_y; touch(sheet); render();
          } })
        ]),
        el('label', { class: 'pslide' }, [el('span', { class: 'lbl', text: 'Move picture up / down (this is how it prints)' }), slider]),
        el('p', { class: 'phint', text: sheet.type === 'character' ? 'Shown at the top of page 1 when you print, with the name over it.' : 'Printed in the portrait frame on the familiar sheet.' })
      );
    } else {
      thumb.append(el('span', { text: 'No portrait' }));
      info.append(
        el('button', { type: 'button', class: 'btn small', id: 'portrait-choose', text: 'Choose photo', onclick: function () { file.click(); } }),
        el('p', { class: 'phint', text: 'Pick a photo from your library or take one. It is shrunk to fit and stored on this device.' })
      );
    }
  }
  file.addEventListener('change', function () {
    var f = file.files && file.files[0];
    file.value = '';
    if (!f) return;
    thumb.classList.add('busy');
    compressPhoto(f).then(function (url) {
      var old = d.portrait;
      d.portrait = url;
      delete d.portrait_y;
      sheet.updated = Date.now();
      if (!save(sheet)) {
        if (old === undefined) delete d.portrait; else d.portrait = old;
        toast('Not enough storage on this device for that photo. Remove another portrait or export a backup and delete old sheets, then try again.', 6000);
        setStatus('err');
      } else setStatus('ok');
    }, function () {
      toast('Could not read that photo. Try a JPEG or PNG (HEIC only works in browsers that can display it).', 6000);
    }).then(function () { thumb.classList.remove('busy'); render(); });
  });
  render();
  wrap.append(thumb, info, file);
  return wrap;
}
function renderItem(sheet, it) {
  switch (it.t) {
    case 'abilities': return abilities(sheet);
    case 'saves': return cvRows(sheet, ABIL.map(function (a) { return { key: 'save_' + a[0], name: a[2] }; }));
    case 'skills': return cvRows(sheet, SKILLS.map(function (s) { return { key: 'skill_' + s[0], name: s[1], ab: s[2] }; }));
    case 'death': return death(sheet);
    case 'attacks': return attacks(sheet, it.n);
    case 'coins': return coins(sheet);
    case 'slots': return slots(sheet, it.n);
    case 'portrait': return portraitControl(sheet);
    case 'spellrows': return spellRows(sheet, it);
    default: return field(sheet, it);
  }
}
function renderBlock(sheet, blk) {
  var body = el('div', { class: 'body' });
  var grid = el('div', { class: 'grid' });
  var simple = blk.items.every(function (it) { return ['text', 'num', 'snum', 'area'].indexOf(it.t) >= 0; });
  blk.items.forEach(function (it) {
    var node = renderItem(sheet, it);
    if (simple) grid.append(node); else body.append(node);
  });
  if (simple) body.append(grid);
  else {
    // mixed block (special widgets + plain fields): wrap each plain field to full width
    body.querySelectorAll('.f').forEach(function (f) { f.style.marginTop = '10px'; });
  }
  var d = el('details', { class: 'blk', open: !!blk.open }, [el('summary', { text: blk.title }), body]);
  d.addEventListener('toggle', function () { if (d.open) growAll(d); });
  return d;
}

/* ---------- views ---------- */
var lastTab = {};
function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }

function viewList() {
  statusEl = null;
  document.title = 'Character Sheets';
  var sheets = loadAll();
  var home = el('div', { class: 'home' });
  home.append(el('div', { class: 'newrow' }, [
    el('button', { class: 'btn', id: 'new-character', text: '+ New character', onclick: function () { var s = createSheet('character'); if (s) go('#/sheet/' + s.id); } }),
    el('button', { class: 'btn alt', id: 'new-familiar', text: '+ New familiar', onclick: function () { var s = createSheet('familiar'); if (s) go('#/sheet/' + s.id); } })
  ]));
  if (!sheets.length) {
    home.append(el('div', { class: 'empty', id: 'empty' }, [el('b', { text: 'No sheets yet' }), 'Tap “New character” or “New familiar” to start. Everything saves automatically on this device.']));
  }
  sheets.forEach(function (s) {
    var t = TYPES[s.type];
    var sum = t.summary(s.data);
    var card = el('div', { class: 'card', 'data-id': s.id }, [
      el('button', { class: 'open', onclick: function () { go('#/sheet/' + s.id); } }, [
        s.data.portrait ? el('img', { class: 'cardimg', src: s.data.portrait, alt: '' }) : null,
        el('div', { class: 't', text: sheetName(s) }),
        el('div', { class: 'm' }, [el('span', { class: 'badge', text: t.label }), sum]),
        el('div', { class: 'm', text: 'Edited ' + fmtDate(s.updated) })
      ]),
      el('div', { class: 'acts' }, [
        el('button', { class: 'btn alt small dup', text: 'Duplicate', onclick: function () { duplicate(s); } }),
        el('button', { class: 'btn danger small del', text: 'Delete', onclick: function () { remove(s); } })
      ])
    ]);
    home.append(card);
  });
  var fileIn = el('input', { type: 'file', accept: '.json,application/json', hidden: true, id: 'import-file' });
  fileIn.addEventListener('change', function () { if (fileIn.files && fileIn.files[0]) importFile(fileIn.files[0]); fileIn.value = ''; });
  home.append(el('div', { class: 'footer' }, [
    el('h2', { text: 'Backup' }),
    el('p', { text: 'iPhone can clear website data if storage runs low. Export a backup file now and then and keep it in Files or iCloud.' }),
    el('div', { class: 'row' }, [
      el('button', { class: 'btn alt', id: 'export-btn', text: 'Export all', onclick: exportAll }),
      el('button', { class: 'btn alt', id: 'import-btn', text: 'Import', onclick: function () { fileIn.click(); } })
    ]),
    fileIn
  ]));
  app.replaceChildren(el('div', { class: 'bar' }, [el('h1', { text: 'Character Sheets' })]), home);
  window.scrollTo(0, 0);
}

function duplicate(s) {
  var now = Date.now();
  var c = JSON.parse(JSON.stringify(s));
  c.id = uid(); c.created = now; c.updated = now;
  c.data.name = ((c.data.name || '').trim() || TYPES[s.type].newName) + ' (copy)';
  if (save(c)) { toast('Duplicated'); route(); } else toast('Could not save the copy – storage full?', 4000);
}
function remove(s) {
  if (window.confirm('Delete "' + sheetName(s) + '"? This cannot be undone.')) {
    try { localStorage.removeItem(PREFIX + s.id); } catch (e) { /* ignore */ }
    toast('Deleted');
    route();
  }
}

function viewSheet(id) {
  var sheet = loadOne(id);
  if (!sheet) { go('#/'); return; }
  var type = TYPES[sheet.type];
  document.title = sheetName(sheet);
  statusEl = el('div', { class: 'status', 'aria-live': 'polite', text: 'Saved' });
  var bar = el('div', { class: 'bar' }, [
    el('button', { class: 'back', id: 'back-btn', text: '‹ Sheets', onclick: function () { go('#/'); } }),
    el('h1', { id: 'sheet-title', text: sheetName(sheet) }),
    statusEl,
    el('button', { class: 'hdr-pdf', id: 'print-btn-top', 'aria-label': 'Print / PDF', text: 'PDF', onclick: function () { printSheet(sheet); } })
  ]);
  var tabsEl = el('div', { class: 'tabs', role: 'tablist' });
  var panels = [];
  var active = lastTab[id] || type.tabs[0].id;
  if (!type.tabs.some(function (t) { return t.id === active; })) active = type.tabs[0].id;
  var body = el('div', { class: 'sheet' });
  function show(tid) {
    lastTab[id] = tid;
    tabsEl.querySelectorAll('.tab').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.tab === tid)); });
    panels.forEach(function (p) { p.hidden = p.dataset.tab !== tid; });
    var cur = panels.filter(function (p) { return p.dataset.tab === tid; })[0];
    if (cur) growAll(cur);
    window.scrollTo(0, 0);
  }
  type.tabs.forEach(function (tab) {
    tabsEl.append(el('button', { class: 'tab', role: 'tab', 'data-tab': tab.id, text: tab.title, onclick: function () { show(tab.id); } }));
    var panel = el('div', { class: 'panel', 'data-tab': tab.id, role: 'tabpanel' });
    tab.blocks.forEach(function (b) { panel.append(renderBlock(sheet, b)); });
    panels.push(panel);
    body.append(panel);
  });
  body.append(el('div', { class: 'printrow' }, [
    el('button', { class: 'btn', id: 'print-btn', text: 'Print / PDF', onclick: function () { printSheet(sheet); } }),
    el('p', { text: sheet.type === 'character'
      ? 'Makes a PDF of this sheet on the official 2014 character sheet. Print it, save it, or share it.'
      : 'Makes a PDF of this familiar sheet. Print it, save it, or share it.' })
  ]));
  app.replaceChildren(bar, tabsEl, body);
  show(active);
  window.scrollTo(0, 0);
}

/* ---------- backup: export / import ---------- */
function exportAll() {
  var sheets = loadAll();
  if (!sheets.length) { toast('Nothing to export yet.'); return; }
  var payload = { format: FORMAT, version: FORMAT_VERSION, exported: new Date().toISOString(), sheets: sheets };
  var json = JSON.stringify(payload, null, 2);
  var d = new Date();
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var name = 'character-sheets-' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + '.json';
  var file = null;
  try { file = new File([json], name, { type: 'application/json' }); } catch (e) { /* old browser */ }
  if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
    navigator.share({ files: [file], title: 'Character Sheets backup' }).then(function () { toast('Backup shared'); })
      .catch(function (e) { if (e && e.name !== 'AbortError') download(json, name); });
    return;
  }
  download(json, name);
}
function download(json, name) {
  var url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  var a = el('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 2000);
  toast('Backup downloaded');
}
function cleanData(d) {
  var out = {};
  if (!d || typeof d !== 'object' || Array.isArray(d)) return out;
  Object.keys(d).forEach(function (k) {
    var v = d[k];
    if (typeof v === 'boolean') out[k] = v;
    else if (k === 'portrait') { if (typeof v === 'string' && /^data:image\/(jpeg|png|webp|gif);base64,/.test(v) && v.length < 4000000) out[k] = v; }
    else if (typeof v === 'string') out[k] = v;
    else if (typeof v === 'number' && isFinite(v)) out[k] = String(v);
  });
  return out;
}
function importFile(file) {
  var r = new FileReader();
  r.onerror = function () { toast('Could not read that file.', 4000); };
  r.onload = function () {
    var parsed;
    try { parsed = JSON.parse(String(r.result)); } catch (e) { toast('That file is not valid JSON.', 4000); return; }
    var list = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.sheets) ? parsed.sheets : (parsed && parsed.type && parsed.data ? [parsed] : null));
    if (!list) { toast('No sheets found in that file.', 4000); return; }
    var added = 0, updated = 0, skipped = 0, bad = 0, failed = false;
    list.forEach(function (raw) {
      if (!raw || !TYPES[raw.type] || !raw.data || typeof raw.data !== 'object') { bad++; return; }
      var id = typeof raw.id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(raw.id) ? raw.id : uid();
      var now = Date.now();
      var inc = {
        id: id, type: raw.type, data: cleanData(raw.data),
        created: Number(raw.created) || now, updated: Number(raw.updated) || now
      };
      var have = loadOne(id);
      if (have && have.type === inc.type) {
        if (inc.updated > (have.updated || 0)) { if (save(inc)) updated++; else failed = true; } else skipped++;
      } else if (have) {
        inc.id = uid(); if (save(inc)) added++; else failed = true;
      } else if (save(inc)) added++; else failed = true;
    });
    var msg = 'Imported ' + added + ' new' + (updated ? ', ' + updated + ' updated' : '') + (skipped ? ', ' + skipped + ' already up to date' : '') + (bad ? ', ' + bad + ' invalid skipped' : '') + '.';
    if (failed) msg += ' Some could not be saved (storage full?).';
    toast(msg, 4500);
    route();
  };
  r.readAsText(file);
}

/* ---------- print / PDF ---------- */
var scriptP = {};
function loadScript(src) {
  if (!scriptP[src]) {
    scriptP[src] = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src; s.onload = res;
      s.onerror = function () { delete scriptP[src]; rej(new Error('Could not load ' + src + '. Connect once to download it.')); };
      document.head.append(s);
    });
  }
  return scriptP[src];
}
var modalEl = null, modalUrl = null;
function closeModal() {
  if (modalEl) { modalEl.remove(); modalEl = null; }
  if (modalUrl) { var u = modalUrl; modalUrl = null; setTimeout(function () { URL.revokeObjectURL(u); }, 60000); }
}
function openModal(title, kids) {
  if (modalEl) modalEl.remove();
  modalEl = el('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', onclick: function (e) { if (e.target === modalEl) closeModal(); } },
    [el('div', { class: 'mbox' }, [el('h2', { text: title })].concat(kids))]);
  document.body.append(modalEl);
}
function printSheet(sheet) {
  openModal('Preparing PDF…', [el('p', { class: 'mmsg', text: 'Filling in the sheet. This takes a few seconds the first time.' })]);
  var thisModal = modalEl;
  loadScript('vendor/pdf-lib.min.js')
    .then(function () { return loadScript('print.js'); })
    .then(function () { return window.SheetPrint.build(sheet); })
    .then(function (file) {
      if (modalEl !== thisModal) return; // user closed it
      showReady(file);
    })
    .catch(function (err) {
      if (modalEl !== thisModal) return;
      openModal('Could not make the PDF', [
        el('p', { class: 'mmsg', text: String(err && err.message || err) }),
        el('button', { class: 'btn', text: 'Close', onclick: closeModal })
      ]);
    });
}
function showReady(file) {
  modalUrl = URL.createObjectURL(file);
  var url = modalUrl;
  var kids = [el('p', { class: 'mmsg', text: file.name })];
  var canShare = false;
  try { canShare = !!(navigator.canShare && navigator.share && navigator.canShare({ files: [file] })); } catch (e) { canShare = false; }
  if (canShare) {
    kids.push(el('button', { class: 'btn', id: 'pdf-share', text: 'Share / Print…', onclick: function () {
      navigator.share({ files: [file], title: file.name }).catch(function (e) {
        if (e && e.name !== 'AbortError') toast('Sharing failed – try Open or Download.', 3500);
      });
    } }));
  }
  kids.push(el('button', { class: 'btn' + (canShare ? ' alt' : ''), id: 'pdf-open', text: 'Open PDF', onclick: function () {
    var w = null;
    try { w = window.open(url, '_blank'); } catch (e) { w = null; }
    if (!w) toast('Pop-up blocked – use Download instead.', 3500);
  } }));
  kids.push(el('a', { class: 'btn alt linkbtn', id: 'pdf-download', href: url, download: file.name, text: 'Download PDF' }));
  kids.push(el('button', { class: 'btn alt', text: 'Close', onclick: closeModal }));
  openModal('PDF ready', kids);
}

/* ---------- routing & boot ---------- */
function route() {
  var m = /^#\/sheet\/([A-Za-z0-9_-]+)$/.exec(location.hash);
  if (m) viewSheet(m[1]); else viewList();
}
window.addEventListener('hashchange', route);
window.addEventListener('pageshow', function (e) { if (e.persisted) route(); });
requestPersist();
route();

if ('serviceWorker' in navigator) {
  // When a new version of the app takes over, reload once so the new files are used.
  var hadController = !!navigator.serviceWorker.controller, reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (!hadController) { hadController = true; return; }
    if (reloading) return;
    reloading = true;
    location.reload();
  });
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('service-worker.js').then(function (reg) { reg.update().catch(function () {}); }).catch(function () { /* offline cache optional */ });
  });
}
})();
