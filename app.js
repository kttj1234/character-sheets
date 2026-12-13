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
  reg(key, input);
  input.addEventListener('input', function () {
    sheet.data[key] = input.value;
    if (input.tagName === 'TEXTAREA') grow(input);
    if (key === 'name') { var h = document.getElementById('sheet-title'); if (h) h.textContent = sheetName(sheet); }
    touch(sheet);
    afterEdit(sheet, key);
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
  reg(key, c);
  c.addEventListener('change', function () { sheet.data[key] = c.checked; touch(sheet); afterEdit(sheet, key); });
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
  var inner = textInput(sheet, it.k, it.t, it.l);
  if (ST.dice && (it.k === 'initiative' || it.k === 'spell_attack')) {
    inner = el('div', { class: 'inw' }, [inner, rollBtn(it.l, function () {
      if (it.k === 'initiative') rollPrompt('Initiative', initMod(sheet.data)); else rollPrompt('Spell attack', spellAtkMod(sheet.data));
    })]);
  }
  return el('div', { class: cls + ctr }, [el('label', {}, [el('span', { class: 'lbl', text: it.l }), inner])]);
}
function abilities(sheet) {
  var g = el('div', { class: 'grid' });
  ABIL.forEach(function (a) {
    var score = textInput(sheet, a[0], 'num', a[2] + ' score');
    var mod = textInput(sheet, a[0] + '_mod', 'snum', a[2] + ' modifier');
    g.append(el('div', { class: 'ab' }, [
      ST.dice ? el('button', { type: 'button', class: 'nm rollnm', 'aria-label': 'Roll ' + a[2] + ' check', text: a[1] + ' \uD83C\uDFB2', onclick: function () { rollPrompt(a[2] + ' check', abilMod(sheet.data, a[0])); } })
        : el('div', { class: 'nm', text: a[1] }),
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
      ST.dice ? el('button', { type: 'button', class: 'nm rollnm', 'aria-label': 'Roll ' + r.name + (r.ab ? ' check' : ' save'), onclick: function () {
          var d = sheet.data;
          if (r.ab) { var sk = SKILLS.filter(function (x) { return 'skill_' + x[0] === r.key; })[0]; rollPrompt(r.name + ' check', skillMod(d, sk)); }
          else rollPrompt(r.name + ' save', saveMod(d, r.key.slice(5)));
        } }, [r.name, r.ab ? el('small', { text: r.ab }) : null, el('span', { class: 'dz', text: ' \uD83C\uDFB2' })])
        : el('div', { class: 'nm' }, [r.name, r.ab ? el('small', { text: r.ab }) : null]),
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
  var box = el('div'), dz = ST.dice ? ' dice' : '';
  box.append(el('div', { class: 'atk hd' + dz }, [el('span', { text: 'Name' }), el('span', { text: 'Atk bonus' }), el('span', { text: 'Damage / type' }), dz ? el('span') : null]));
  for (var i = 1; i <= n; i++) (function (i) {
    box.append(el('div', { class: 'atk' + dz }, [
      textInput(sheet, 'attack_' + i + '_name', 'text', 'Attack ' + i + ' name'),
      textInput(sheet, 'attack_' + i + '_bonus', 'num', 'Attack ' + i + ' bonus'),
      textInput(sheet, 'attack_' + i + '_damage', 'text', 'Attack ' + i + ' damage and type'),
      dz ? rollBtn('attack ' + i, function () {
        var d = sheet.data, b = num(d['attack_' + i + '_bonus']);
        rollPrompt((String(d['attack_' + i + '_name'] || '').trim() || 'Attack ' + i) + ' attack', isFinite(b) ? b : 0, { damage: d['attack_' + i + '_damage'] });
      }) : null
    ]));
  })(i);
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
      kids.push(inp, el('button', { type: 'button', class: 'spinfo', 'aria-label': 'Spell details: ' + (it.n ? 'level ' + it.n + ' spell ' : 'cantrip ') + (i + 1), text: 'i',
        onclick: function () { if (String(rows[i] || '').trim()) showSpell(rows[i]); else toast('Type a spell name first.'); } }), el('button', { type: 'button', class: 'sprm', 'aria-label': 'Remove ' + (it.n ? 'level ' + it.n + ' spell ' : 'cantrip ') + (i + 1), text: '×', onclick: function () { removeRow(i); } }));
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
    case 'conditions': return conditionsBlock(sheet);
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
  var restIn = el('input', { type: 'file', accept: '.json,application/json', hidden: true, id: 'restore-file' });
  restIn.addEventListener('change', function () { if (restIn.files && restIn.files[0]) restoreFile(restIn.files[0]); restIn.value = ''; });
  home.append(el('div', { class: 'footer' }, [
    el('h2', { text: 'Backup' }),
    el('p', { text: 'iPhone can clear website data if storage runs low. Back up everything now and then (all sheets, portraits, play state and settings) and keep the file in Files, iCloud or Google Drive.' }),
    el('div', { class: 'row' }, [
      el('button', { class: 'btn', id: 'backup-btn', text: 'Back up all', onclick: backupAll }),
      el('button', { class: 'btn alt', id: 'restore-btn', text: 'Restore…', onclick: function () { restIn.click(); } })
    ]),
    el('p', { text: 'Export / Import work as before: Import adds sheets from a file without deleting anything.' }),
    el('div', { class: 'row' }, [
      el('button', { class: 'btn alt', id: 'export-btn', text: 'Export all', onclick: exportAll }),
      el('button', { class: 'btn alt', id: 'import-btn', text: 'Import', onclick: function () { fileIn.click(); } })
    ]),
    fileIn, restIn
  ]));
  app.replaceChildren(el('div', { class: 'bar' }, [el('h1', { text: 'Character Sheets' }), gearBtn()]), home, ST.dice ? fab() : '');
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
    gearBtn(),
    el('button', { class: 'hdr-pdf', id: 'print-btn-top', 'aria-label': 'Print / PDF', text: 'PDF', onclick: function () { printSheet(sheet); } })
  ]);
  REG = {};
  var condBlk = { title: 'Conditions & concentration', open: false, items: [{ t: 'conditions', w: 'full' }] };
  var tabs = type.tabs.map(function (t) { return Object.assign({}, t, { blocks: t.blocks.slice() }); });
  var playOn = ST.play && sheet.type === 'character';
  if (playOn) tabs.unshift({ id: 'play', title: 'Play', blocks: [], play: true });
  else if (sheet.type === 'character') tabs.filter(function (t) { return t.id === 'combat'; })[0].blocks.splice(2, 0, condBlk);
  else tabs[0].blocks.push(condBlk);
  var tabsEl = el('div', { class: 'tabs', role: 'tablist' });
  var panels = [], playPanel = null;
  var active = lastTab[id] || type.tabs[0].id;
  if (!tabs.some(function (t) { return t.id === active; })) active = tabs[0].id;
  var body = el('div', { class: 'sheet' });
  function show(tid) {
    lastTab[id] = tid;
    tabsEl.querySelectorAll('.tab').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.tab === tid)); });
    panels.forEach(function (p) { p.hidden = p.dataset.tab !== tid; });
    var cur = panels.filter(function (p) { return p.dataset.tab === tid; })[0];
    if (cur && cur === playPanel) renderPlay(sheet, playPanel);
    if (cur) growAll(cur);
    window.scrollTo(0, 0);
  }
  autoBannerEl = ST.auto ? el('div', { class: 'autobanner', id: 'auto-banner' }) : null;
  if (autoBannerEl) body.append(autoBannerEl);
  tabs.forEach(function (tab) {
    tabsEl.append(el('button', { class: 'tab' + (tab.play ? ' playtab' : ''), role: 'tab', 'data-tab': tab.id, text: tab.title, onclick: function () { show(tab.id); } }));
    var panel = el('div', { class: 'panel', 'data-tab': tab.id, role: 'tabpanel' });
    if (tab.play) playPanel = panel;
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
  app.replaceChildren(bar, tabsEl, body, ST.dice ? fab() : '');
  if (ST.auto) recalc(sheet);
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


/* =====================================================================
   v7 features: settings, auto-math, dice, play mode, conditions, spells, backup
   ===================================================================== */
var SETTINGS_KEY = 'cs-settings', ROLLS_KEY = 'cs-rolls';
function getSettings() {
  var s = {};
  try { s = JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}; } catch (e) { s = {}; }
  return { play: s.play !== false, dice: s.dice !== false, auto: s.auto === true };
}
var ST = getSettings();
function setSettings(s) { ST = { play: !!s.play, dice: !!s.dice, auto: !!s.auto }; try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(ST)); } catch (e) { /* ignore */ } }

/* registry of inputs on the open sheet, so a change made in one place shows everywhere */
var REG = {};
function reg(key, node) { (REG[key] = REG[key] || []).push(node); }
function setVal(sheet, key, val) {
  if (typeof val === 'boolean') { if (val) sheet.data[key] = true; else delete sheet.data[key]; }
  else sheet.data[key] = val == null ? '' : String(val);
  (REG[key] || []).forEach(function (n) {
    if (n.type === 'checkbox') n.checked = !!sheet.data[key];
    else if (n.value !== sheet.data[key]) { n.value = sheet.data[key]; if (n.tagName === 'TEXTAREA') grow(n); }
  });
}
function num(v) { if (v == null) return NaN; var m = /[-+\u2212]?\s*\d+/.exec(String(v)); return m ? parseInt(m[0].replace(/\u2212/g, '-').replace(/\s/g, ''), 10) : NaN; }
function sgn(n) { return (n >= 0 ? '+' : '') + n; }
function same(a, b) {
  var x = String(a == null ? '' : a).trim(), y = String(b == null ? '' : b).trim();
  if (x === y) return true;
  if (/^[-+]?\d+$/.test(x) && /^[-+]?\d+$/.test(y)) return parseInt(x, 10) === parseInt(y, 10);
  return false;
}
function charLevel(d) {
  var t = 0, m, re = /(\d+)/g, s = String(d.class_level || '');
  while ((m = re.exec(s))) { var n = parseInt(m[1], 10); if (n >= 1 && n <= 20) t += n; }
  return Math.min(t, 20);
}
function scoreMod(d, ab) { var s = num(d[ab]); return isFinite(s) ? Math.floor((s - 10) / 2) : NaN; }
function abilMod(d, ab) { var m = num(d[ab + '_mod']); if (isFinite(m)) return m; m = scoreMod(d, ab); return isFinite(m) ? m : 0; }
function profOf(d) { var p = num(d.prof_bonus); if (isFinite(p)) return p; var l = charLevel(d); return l ? Math.ceil(l / 4) + 1 : 0; }
var AB_NAMES = { str: /^(str|strength)/i, dex: /^(dex|dexterity)/i, con: /^(con|constitution)/i, int: /^(int|intelligence)/i, wis: /^(wis|wisdom)/i, cha: /^(cha|charisma)/i };
var CLASS_AB = [[/wizard|artificer|eldritch knight|arcane trickster/i, 'int'], [/cleric|druid|ranger|monk/i, 'wis'], [/bard|sorcerer|warlock|paladin/i, 'cha']];
function castAbility(d) {
  var t = String(d.spell_ability || '').trim();
  for (var k in AB_NAMES) if (AB_NAMES[k].test(t)) return k;
  var c = String(d.spell_class || '') + ' ' + String(d.class_level || '');
  for (var i = 0; i < CLASS_AB.length; i++) if (CLASS_AB[i][0].test(c)) return CLASS_AB[i][1];
  return null;
}
function skillMod(d, s) { var v = num(d['skill_' + s[0] + '_v']); if (isFinite(v)) return v; return abilMod(d, s[2].toLowerCase()) + (d['skill_' + s[0] + '_p'] ? profOf(d) : 0); }
function saveMod(d, ab) { var v = num(d['save_' + ab + '_v']); if (isFinite(v)) return v; return abilMod(d, ab) + (d['save_' + ab + '_p'] ? profOf(d) : 0); }
function initMod(d) { var v = num(d.initiative); return isFinite(v) ? v : abilMod(d, 'dex'); }
function spellAtkMod(d) { var v = num(d.spell_attack); if (isFinite(v)) return v; var a = castAbility(d); return profOf(d) + (a ? abilMod(d, a) : 0); }

/* ---------- auto-math ---------- */
var DERIVED_CHAR = ABIL.map(function (a) { return a[0] + '_mod'; }).concat(['prof_bonus'], ABIL.map(function (a) { return 'save_' + a[0] + '_v'; }),
  SKILLS.map(function (s) { return 'skill_' + s[0] + '_v'; }), ['passive_perception', 'initiative', 'spell_dc', 'spell_attack']);
var DERIVED_FAM = ABIL.map(function (a) { return a[0] + '_mod'; }).concat(['initiative']);
function derivedKeys(sheet) { return sheet.type === 'character' ? DERIVED_CHAR : DERIVED_FAM; }
function derive(sheet) {
  var d = sheet.data, out = {}, mods = {};
  ABIL.forEach(function (a) {
    var m = scoreMod(d, a[0]);
    if (isFinite(m)) { out[a[0] + '_mod'] = sgn(m); mods[a[0]] = m; }
    else { var t = num(d[a[0] + '_mod']); if (isFinite(t)) mods[a[0]] = t; }
  });
  if (isFinite(mods.dex)) out.initiative = sgn(mods.dex);
  if (sheet.type !== 'character') return out;
  var lvl = charLevel(d), P = lvl ? Math.ceil(lvl / 4) + 1 : num(d.prof_bonus);
  if (lvl) out.prof_bonus = sgn(P);
  ABIL.forEach(function (a) {
    var p = !!d['save_' + a[0] + '_p'];
    if (isFinite(mods[a[0]]) && (!p || isFinite(P))) out['save_' + a[0] + '_v'] = sgn(mods[a[0]] + (p ? P : 0));
  });
  SKILLS.forEach(function (s) {
    var ab = s[2].toLowerCase(), p = !!d['skill_' + s[0] + '_p'];
    if (isFinite(mods[ab]) && (!p || isFinite(P))) out['skill_' + s[0] + '_v'] = sgn(mods[ab] + (p ? P : 0));
  });
  if (out.skill_perception_v != null) out.passive_perception = String(10 + parseInt(out.skill_perception_v, 10));
  var ca = castAbility(d);
  if (ca && isFinite(mods[ca]) && isFinite(P)) { out.spell_dc = String(8 + P + mods[ca]); out.spell_attack = sgn(P + mods[ca]); }
  return out;
}
function autoLast(sheet) { try { return JSON.parse(sheet.data.automath_last || '{}') || {}; } catch (e) { return {}; } }
function markAuto(sheet) {
  derivedKeys(sheet).forEach(function (k) {
    (REG[k] || []).forEach(function (n) {
      n.classList.toggle('autof', ST.auto && !sheet.data['auto_keep_' + k]);
      n.classList.toggle('keptf', ST.auto && !!sheet.data['auto_keep_' + k]);
    });
  });
}
/* Fill calculated fields. A field is only overwritten if it is empty, already equal, or still holds the value auto-math
   wrote last time. Anything else is a value the user typed: it is reported as a conflict and left alone. */
function recalc(sheet) {
  if (!ST.auto) return [];
  var d = sheet.data, der = derive(sheet), last = autoLast(sheet), conflicts = [], changed = false;
  Object.keys(der).forEach(function (k) {
    if (d['auto_keep_' + k]) return;
    var cur = d[k];
    if (cur == null || String(cur).trim() === '' || same(cur, der[k]) || (last[k] != null && same(cur, last[k]))) {
      if (cur !== der[k]) { setVal(sheet, k, der[k]); changed = true; }
      if (last[k] !== der[k]) { last[k] = der[k]; changed = true; }
    } else conflicts.push(k);
  });
  if (changed) { d.automath_last = JSON.stringify(last); touch(sheet); }
  markAuto(sheet);
  updateAutoBanner(sheet, conflicts);
  return conflicts;
}
function afterEdit(sheet, key) {
  if (!ST.auto) return;
  if (derivedKeys(sheet).indexOf(key) >= 0) {
    var der = derive(sheet);
    if (!same(sheet.data[key], der[key])) { sheet.data['auto_keep_' + key] = true; touch(sheet); }
    markAuto(sheet); updateAutoBanner(sheet, []);
  } else recalc(sheet);
}
function fieldLabel(k) { var n = (REG[k] || [])[0]; return (n && n.getAttribute('aria-label')) || k; }
var autoBannerEl = null;
function updateAutoBanner(sheet, conflicts) {
  if (!autoBannerEl) return;
  var kept = derivedKeys(sheet).filter(function (k) { return sheet.data['auto_keep_' + k]; });
  autoBannerEl.replaceChildren(
    el('div', { class: 'abtxt' }, [el('b', { text: 'Auto-math is on. ' }),
      conflicts.length ? conflicts.length + ' field' + (conflicts.length > 1 ? 's' : '') + ' you typed differ from the calculation and were left alone.'
        : 'Tinted fields are calculated. If you type over one, your number is kept (dashed outline).']),
    (conflicts.length || kept.length) ? el('button', { class: 'btn alt small', id: 'auto-review', text: conflicts.length ? 'Review ' + conflicts.length : 'Review kept (' + kept.length + ')',
      onclick: function () { reviewAuto(sheet, conflicts.concat(kept)); } }) : null
  );
  autoBannerEl.classList.toggle('warn', conflicts.length > 0);
}
function reviewAuto(sheet, keys) {
  var der = derive(sheet), boxes = [];
  var rows = keys.filter(function (k) { return der[k] != null && !same(sheet.data[k], der[k]); }).map(function (k) {
    var c = el('input', { type: 'checkbox', 'data-key': k, 'aria-label': 'Use calculated value for ' + fieldLabel(k) });
    boxes.push([k, c]);
    return el('label', { class: 'rvrow' }, [c, el('span', { class: 'rvn', text: fieldLabel(k) }),
      el('span', { class: 'rvv' }, [el('s', { text: String(sheet.data[k] || '-') }), ' \u2192 ', el('b', { text: der[k] })])]);
  });
  if (!rows.length) { toast('Everything already matches the calculation.'); return; }
  openModal('Auto-math review', [
    el('p', { class: 'mmsg', text: 'Tick the fields that should use the calculated value. Unticked fields keep what you typed and won\u2019t be changed.' }),
    el('div', { class: 'rvlist' }, rows),
    el('button', { class: 'btn', id: 'auto-apply', text: 'Save choices', onclick: function () {
      var last = autoLast(sheet);
      boxes.forEach(function (b) {
        if (b[1].checked) { delete sheet.data['auto_keep_' + b[0]]; setVal(sheet, b[0], der[b[0]]); last[b[0]] = der[b[0]]; }
        else sheet.data['auto_keep_' + b[0]] = true;
      });
      sheet.data.automath_last = JSON.stringify(last); touch(sheet); closeModal(); recalc(sheet);
    } }),
    el('button', { class: 'btn alt', text: 'Cancel', onclick: closeModal })
  ]);
  modalEl.classList.add('tall');
}

/* ---------- dice ---------- */
function rnd(n) { var a = new Uint32Array(1); crypto.getRandomValues(a); return (a[0] % n) + 1; }
function loadRolls() { try { var h = JSON.parse(localStorage.getItem(ROLLS_KEY)); return Array.isArray(h) ? h.slice(0, 20) : []; } catch (e) { return []; } }
function addRoll(label, detail, total) {
  var h = loadRolls(); h.unshift({ l: String(label).slice(0, 60), x: String(detail).slice(0, 120), v: total, t: Date.now() });
  try { localStorage.setItem(ROLLS_KEY, JSON.stringify(h.slice(0, 20))); } catch (e) { /* ignore */ }
}
function histList(n) {
  var h = loadRolls().slice(0, n || 6);
  if (!h.length) return el('p', { class: 'mmsg', text: 'No rolls yet.' });
  return el('ol', { class: 'hist', id: 'roll-history' }, h.map(function (r) { return el('li', {}, [el('b', { text: String(r.v) }), ' ' + r.l + ' ', el('small', { text: r.x })]); }));
}
function modTxt(mod) { return mod < 0 ? '\u2212 ' + (-mod) : '+ ' + mod; }
function rollD20(mod, mode) {
  var a = rnd(20), b = rnd(20), pick = mode === 'adv' ? Math.max(a, b) : mode === 'dis' ? Math.min(a, b) : a;
  var detail = (mode ? '[' + a + ', ' + b + '] ' + (mode === 'adv' ? 'adv' : 'dis') + ' \u2192 ' + pick : 'd20 ' + a) + ' ' + modTxt(mod);
  return { total: pick + mod, nat: pick, detail: detail };
}
function parseDice(expr) {
  var s = String(expr || '').replace(/\u2212/g, '-');
  var head = /^\s*[+-]?\s*\d*\s*d\s*\d+(\s*[+-]\s*(\d*\s*d\s*\d+|\d+))*/i.exec(s);
  if (!head) return null;
  var re = /([+-])?\s*(\d*)\s*d\s*(\d+)|([+-])?\s*(\d+)/gi, m, terms = [], k = 0;
  while ((m = re.exec(head[0]))) {
    if (m[3]) { var c = m[2] ? parseInt(m[2], 10) : 1; if (c > 0 && c <= 100) terms.push({ n: c, d: parseInt(m[3], 10), neg: m[1] === '-' }); }
    else if (m[5]) k += (m[4] === '-' ? -1 : 1) * parseInt(m[5], 10);
  }
  return terms.length ? { terms: terms, k: k } : null;
}
function rollExpr(p) {
  var total = p.k, parts = [];
  p.terms.forEach(function (t) {
    var rs = []; for (var i = 0; i < t.n; i++) rs.push(rnd(t.d));
    var s = rs.reduce(function (a, b) { return a + b; }, 0);
    total += t.neg ? -s : s; parts.push((t.neg ? '\u2212' : '') + t.n + 'd' + t.d + '[' + rs.join(',') + ']');
  });
  if (p.k) parts.push(modTxt(p.k));
  return { total: total, detail: parts.join(' ') };
}
/* tap-to-roll dialog for a d20 roll with a modifier; opts.damage = damage text for an attack */
function rollPrompt(label, mod, opts) {
  opts = opts || {};
  var res = el('div', { class: 'rollres', id: 'roll-result', 'aria-live': 'polite' }), hist = el('div');
  function refresh() { hist.replaceChildren(el('div', { class: 'lbl', text: 'Recent rolls' }), histList(5)); }
  function go(mode) {
    var r = rollD20(mod, mode);
    addRoll(label, r.detail, r.total);
    res.replaceChildren(el('div', { class: 'rbig' + (r.nat === 20 ? ' crit' : r.nat === 1 ? ' fumble' : ''), id: 'roll-total', text: String(r.total) }),
      el('div', { class: 'rdet', id: 'roll-detail', text: r.detail + (r.nat === 20 ? ' \u2014 natural 20!' : r.nat === 1 ? ' \u2014 natural 1' : '') }));
    refresh();
  }
  var kids = [el('p', { class: 'mmsg', id: 'roll-mod', 'data-mod': String(mod), text: 'd20 ' + modTxt(mod) }), res,
    el('div', { class: 'r3' }, [
      el('button', { class: 'btn alt', id: 'roll-dis', text: 'Disadv.', onclick: function () { go('dis'); } }),
      el('button', { class: 'btn', id: 'roll-normal', text: 'Roll', onclick: function () { go(''); } }),
      el('button', { class: 'btn alt', id: 'roll-adv', text: 'Adv.', onclick: function () { go('adv'); } })
    ])];
  var dp = opts.damage ? parseDice(opts.damage) : null;
  if (dp) kids.push(el('button', { class: 'btn alt', id: 'roll-damage', text: 'Roll damage (' + String(opts.damage).trim() + ')', onclick: function () {
    var r = rollExpr(dp); addRoll(label + ' damage', r.detail, r.total);
    res.replaceChildren(el('div', { class: 'rbig', id: 'roll-total', text: String(r.total) }), el('div', { class: 'rdet', id: 'roll-detail', text: 'Damage: ' + r.detail }));
    refresh();
  } }));
  kids.push(hist, el('button', { class: 'btn alt', text: 'Close', onclick: closeModal }));
  openModal(label, kids);
  refresh();
}
var TRAY_DICE = [4, 6, 8, 10, 12, 20, 100];
function diceTray() {
  var pool = {}, modv = 0;
  var poolEl = el('div', { class: 'pool', id: 'tray-pool' }), res = el('div', { class: 'rollres', id: 'tray-result' }), hist = el('div');
  var modOut = el('span', { class: 'trmod', id: 'tray-mod', text: '+0' });
  function expr() {
    var p = TRAY_DICE.filter(function (d) { return pool[d]; }).map(function (d) { return pool[d] + 'd' + d; }).join(' + ');
    return p ? p + (modv ? ' ' + modTxt(modv) : '') : '';
  }
  function draw() { poolEl.textContent = expr() || 'Tap dice to add them'; modOut.textContent = sgn(modv); }
  function refresh() { hist.replaceChildren(el('div', { class: 'lbl', text: 'Recent rolls' }), histList(8)); }
  var grid = el('div', { class: 'dgrid' }, TRAY_DICE.map(function (d) {
    return el('button', { class: 'die', id: 'die-d' + d, text: 'd' + d, onclick: function () { pool[d] = Math.min(20, (pool[d] || 0) + 1); draw(); } });
  }));
  openModal('Dice', [grid,
    el('div', { class: 'trrow' }, [el('span', { class: 'lbl', text: 'Modifier' }),
      el('button', { class: 'sgn', id: 'tray-minus', text: '\u2212', onclick: function () { modv--; draw(); } }), modOut,
      el('button', { class: 'sgn', id: 'tray-plus', text: '+', onclick: function () { modv++; draw(); } })]),
    poolEl, res,
    el('div', { class: 'r2' }, [
      el('button', { class: 'btn alt', id: 'tray-clear', text: 'Clear', onclick: function () { pool = {}; modv = 0; draw(); res.replaceChildren(); } }),
      el('button', { class: 'btn', id: 'tray-roll', text: 'Roll', onclick: function () {
        var e = expr(); if (!e) { toast('Add some dice first.'); return; }
        var r = rollExpr(parseDice(e)); addRoll(e, r.detail, r.total);
        res.replaceChildren(el('div', { class: 'rbig', id: 'tray-total', text: String(r.total) }), el('div', { class: 'rdet', text: r.detail }));
        refresh();
      } })]),
    hist, el('button', { class: 'btn alt', text: 'Close', onclick: closeModal })]);
  modalEl.classList.add('tall');
  draw(); refresh();
}
function rollBtn(label, fn) { return el('button', { type: 'button', class: 'rollb', 'aria-label': 'Roll ' + label, text: '\uD83C\uDFB2', onclick: function (e) { e.preventDefault(); fn(); } }); }

/* ---------- conditions & concentration ---------- */
var CONDITIONS = [
  ['blinded', 'Blinded', 'Can\u2019t see; auto-fails checks that need sight. Attacks against you have advantage; your attacks have disadvantage.'],
  ['charmed', 'Charmed', 'Can\u2019t attack or target the charmer with harmful effects. The charmer has advantage on social checks with you.'],
  ['deafened', 'Deafened', 'Can\u2019t hear; auto-fails checks that need hearing.'],
  ['frightened', 'Frightened', 'Disadvantage on checks and attacks while the source is in sight. Can\u2019t willingly move closer to it.'],
  ['grappled', 'Grappled', 'Speed 0. Ends if the grappler is incapacitated or you\u2019re moved out of reach.'],
  ['incapacitated', 'Incapacitated', 'Can\u2019t take actions or reactions.'],
  ['invisible', 'Invisible', 'Can\u2019t be seen without magic or special senses. Your attacks have advantage; attacks against you have disadvantage.'],
  ['paralyzed', 'Paralyzed', 'Incapacitated, can\u2019t move or speak. Auto-fail STR and DEX saves. Attacks against you have advantage; hits within 5 ft are crits.'],
  ['petrified', 'Petrified', 'Turned to stone: incapacitated, unaware. Resistance to all damage. Auto-fail STR/DEX saves; attacks against you have advantage.'],
  ['poisoned', 'Poisoned', 'Disadvantage on attack rolls and ability checks.'],
  ['prone', 'Prone', 'Crawl only; standing costs half your speed. Your attacks have disadvantage. Attacks within 5 ft have advantage, farther ones disadvantage.'],
  ['restrained', 'Restrained', 'Speed 0. Your attacks and DEX saves have disadvantage; attacks against you have advantage.'],
  ['stunned', 'Stunned', 'Incapacitated, can\u2019t move, speaks falteringly. Auto-fail STR/DEX saves; attacks against you have advantage.'],
  ['unconscious', 'Unconscious', 'Incapacitated, drop what you hold, fall prone. Auto-fail STR/DEX saves. Attacks have advantage; hits within 5 ft are crits.']
];
var EXHAUSTION = ['None', 'Disadvantage on ability checks', 'Speed halved', 'Disadvantage on attacks and saves', 'Hit point maximum halved', 'Speed 0', 'Death'];
function concDC(dmg) { return Math.max(10, Math.floor(dmg / 2)); }
function conditionsBlock(sheet) {
  var d = sheet.data, box = el('div', { class: 'conds' });
  var active = el('div', { class: 'cactive', id: 'cond-active' });
  function drawActive() {
    var on = CONDITIONS.filter(function (c) { return d['cond_' + c[0]]; });
    var ex = num(d.cond_exhaustion) || 0;
    var kids = on.map(function (c) { return el('p', {}, [el('b', { text: c[1] + ': ' }), c[2]]); });
    if (ex > 0) kids.push(el('p', {}, [el('b', { text: 'Exhaustion ' + ex + ': ' }), EXHAUSTION.slice(1, ex + 1).join('; ') + '.']));
    active.replaceChildren.apply(active, kids.length ? kids : [el('p', { class: 'mmsg', text: 'No conditions.' })]);
  }
  var chips = el('div', { class: 'chips' }, CONDITIONS.map(function (c) {
    var b = el('button', { type: 'button', class: 'chip' + (d['cond_' + c[0]] ? ' on' : ''), id: 'cond-' + c[0], 'aria-pressed': String(!!d['cond_' + c[0]]), text: c[1],
      onclick: function () { var v = !d['cond_' + c[0]]; setVal(sheet, 'cond_' + c[0], v); b.classList.toggle('on', v); b.setAttribute('aria-pressed', String(v)); touch(sheet); drawActive(); } });
    return b;
  }));
  var exOut = el('span', { class: 'trmod', id: 'exh-level', text: String(num(d.cond_exhaustion) || 0) });
  function setEx(n) { n = Math.max(0, Math.min(6, n)); setVal(sheet, 'cond_exhaustion', n ? String(n) : ''); exOut.textContent = String(n); touch(sheet); drawActive(); }
  var exRow = el('div', { class: 'trrow' }, [el('span', { class: 'lbl', text: 'Exhaustion' }),
    el('button', { type: 'button', class: 'sgn', id: 'exh-minus', text: '\u2212', onclick: function () { setEx((num(d.cond_exhaustion) || 0) - 1); } }), exOut,
    el('button', { type: 'button', class: 'sgn', id: 'exh-plus', text: '+', onclick: function () { setEx((num(d.cond_exhaustion) || 0) + 1); } })]);
  var help = el('details', { class: 'chelp' }, [el('summary', { text: 'What do the conditions do?' })].concat(CONDITIONS.map(function (c) { return el('p', {}, [el('b', { text: c[1] + ': ' }), c[2]]); })));
  var conc = el('input', { type: 'text', id: 'conc-spell', 'aria-label': 'Concentrating on (spell)', placeholder: 'Not concentrating', autocomplete: 'off', autocapitalize: 'words', enterkeyhint: 'done' });
  conc.value = d.conc_spell || '';
  reg('conc_spell', conc);
  var concInfo = el('div', { class: 'cinfo' });
  var dmgIn = el('input', { type: 'text', inputmode: 'numeric', id: 'conc-dmg', 'aria-label': 'Damage taken', placeholder: 'Damage taken' });
  var dcOut = el('span', { class: 'dcout', id: 'conc-dc' });
  function drawConc() {
    var on = !!String(d.conc_spell || '').trim();
    box.classList.toggle('concon', on);
    concInfo.replaceChildren(on ? el('p', { class: 'cnote', id: 'conc-note' }, [el('b', { text: '\u25C9 Concentrating on ' + d.conc_spell + '. ' }), 'When you take damage, make a CON save: DC 10 or half the damage, whichever is higher.']) : '');
  }
  conc.addEventListener('input', function () { d.conc_spell = conc.value; touch(sheet); drawConc(); });
  dmgIn.addEventListener('input', function () { var n = num(dmgIn.value); dcOut.textContent = isFinite(n) && n > 0 ? 'CON save DC ' + concDC(n) : ''; });
  var concKids = [el('div', { class: 'lbl', text: 'Concentration' }),
    el('div', { class: 'inw' }, [conc, el('button', { type: 'button', class: 'btn alt small', id: 'conc-clear', text: 'End', onclick: function () { setVal(sheet, 'conc_spell', ''); touch(sheet); drawConc(); } })]),
    concInfo,
    el('div', { class: 'dcrow' }, [dmgIn, dcOut,
      ST.dice ? el('button', { type: 'button', class: 'btn alt small', id: 'conc-roll', text: 'Roll CON save', onclick: function () { rollPrompt('Concentration (CON save)', saveMod(d, 'con')); } }) : null])];
  box.append(el('div', { class: 'lbl', text: 'Conditions' }), chips, exRow, active, help, el('div', { class: 'concbox' }, concKids));
  drawActive(); drawConc();
  return box;
}

/* ---------- play mode ---------- */
function hdParse(s) {
  var out = {}, m, re = /(\d+)\s*d\s*(\d+)/gi, any = false;
  while ((m = re.exec(String(s || '')))) { out[m[2]] = (out[m[2]] || 0) + parseInt(m[1], 10); any = true; }
  return any ? out : null;
}
function hdState(d) {
  var total = hdParse(d.hd_total) || {}, dice = Object.keys(total).sort(function (a, b) { return b - a; });
  var curRaw = String(d.hd_current == null ? '' : d.hd_current).trim(), cur = hdParse(curRaw), rem = {};
  dice.forEach(function (k) { rem[k] = total[k]; });
  if (cur) dice.forEach(function (k) { rem[k] = Math.min(total[k], cur[k] || 0); });
  else if (/^\d+$/.test(curRaw) && dice.length === 1) rem[dice[0]] = Math.min(total[dice[0]], parseInt(curRaw, 10));
  return { total: total, dice: dice, rem: rem, plain: /^\d+$/.test(curRaw) };
}
function hdWrite(sheet, st) {
  var v = st.plain && st.dice.length === 1 ? String(st.rem[st.dice[0]]) : st.dice.map(function (k) { return st.rem[k] + 'd' + k; }).join(' + ');
  setVal(sheet, 'hd_current', v);
}
function hpCur(d) { var c = num(d.hp_current), m = num(d.hp_max); return isFinite(c) ? c : (isFinite(m) ? m : 0); }
function slotInfo(d, n) { var t = num(d['slots_' + n + '_total']), e = num(d['slots_' + n + '_expended']); t = isFinite(t) ? Math.max(0, Math.min(t, 9)) : 0; e = isFinite(e) ? Math.max(0, Math.min(e, t)) : 0; return { t: t, e: e }; }
function setExpended(sheet, n, e) { setVal(sheet, 'slots_' + n + '_expended', e > 0 ? String(e) : ''); }
function wizardLevel(d) {
  var s = String(d.class_level || ''), m = /wizard\D{0,20}?(\d{1,2})/i.exec(s);
  if (m) return parseInt(m[1], 10);
  return /wizard/i.test(s + ' ' + (d.spell_class || '')) ? charLevel(d) : 0;
}
function renderPlay(sheet, panel) {
  var d = sheet.data;
  REG.conc_spell = (REG.conc_spell || []).filter(function (n) { return !panel.contains(n); });
  function rerender() { renderPlay(sheet, panel); }
  function card(title, kids, id) { return el('section', { class: 'pcard', id: id }, [el('h3', { text: title })].concat(kids)); }
  var kids = [];
  var max = num(d.hp_max), cur = hpCur(d), temp = num(d.hp_temp) || 0;
  var amt = el('input', { type: 'text', inputmode: 'numeric', id: 'hp-amt', 'aria-label': 'Amount', placeholder: 'Amount', enterkeyhint: 'done' });
  var note = el('div', { class: 'pnote', id: 'hp-note' });
  function amount() { var n = num(amt.value); if (!isFinite(n) || n <= 0) { toast('Type an amount first.'); return 0; } return n; }
  kids.push(card('Hit points', [
    el('div', { class: 'hpbig' }, [el('span', { id: 'hp-cur', class: cur <= 0 ? 'down' : '', text: String(cur) }), el('small', { id: 'hp-max', text: ' / ' + (isFinite(max) ? max : '?') }),
      temp ? el('span', { class: 'tmp', id: 'hp-temp', text: '+' + temp + ' temp' }) : null]),
    el('div', { class: 'hpctl' }, [amt,
      el('button', { class: 'btn danger small', id: 'hp-damage', text: 'Damage', onclick: function () {
        var n = amount(); if (!n) return;
        var t = num(d.hp_temp) || 0, soak = Math.min(t, n), c = Math.max(0, hpCur(d) - (n - soak));
        setVal(sheet, 'hp_temp', t - soak > 0 ? String(t - soak) : ''); setVal(sheet, 'hp_current', String(c)); touch(sheet); rerender();
        var msg = [], concOn = !!String(d.conc_spell || '').trim();
        if (concOn) msg.push('Concentration check! CON save DC ' + concDC(n) + ' to keep ' + d.conc_spell + '.');
        if (c === 0) msg.push('You\u2019re at 0 HP \u2014 make death saving throws.');
        if (msg.length) { var nn = panel.querySelector('#hp-note'); nn.textContent = msg.join(' '); if (ST.dice && concOn) nn.append(' ', el('button', { class: 'btn alt small', id: 'hp-conc-roll', text: 'Roll CON save', onclick: function () { rollPrompt('Concentration (CON save)', saveMod(d, 'con')); } })); }
      } }),
      el('button', { class: 'btn small', id: 'hp-heal', text: 'Heal', onclick: function () {
        var n = amount(); if (!n) return;
        var c0 = hpCur(d), c = c0 + n; if (isFinite(num(d.hp_max))) c = Math.min(c, num(d.hp_max));
        setVal(sheet, 'hp_current', String(c));
        if (c0 <= 0 && c > 0) ['s', 'f'].forEach(function (p) { [1, 2, 3].forEach(function (i) { setVal(sheet, 'death_' + p + i, false); }); });
        touch(sheet); rerender();
      } }),
      el('button', { class: 'btn alt small', id: 'hp-settemp', text: 'Temp', onclick: function () {
        var n = amount(); if (!n) return; setVal(sheet, 'hp_temp', String(Math.max(n, num(d.hp_temp) || 0))); touch(sheet); rerender();
      } })]),
    note], 'play-hp'));
  var ds = el('div', { class: 'death' });
  [['Successes', 's'], ['Failures', 'f']].forEach(function (p) {
    ds.append(el('div', { class: 'lbl', text: p[0] }), el('div', { class: 'pips' }, [1, 2, 3].map(function (i) {
      var k = 'death_' + p[1] + i;
      return el('button', { type: 'button', class: 'pip ' + p[1] + (d[k] ? ' on' : ''), id: 'pd-' + p[1] + i, 'aria-label': p[0] + ' ' + i, 'aria-pressed': String(!!d[k]),
        onclick: function () { setVal(sheet, k, !d[k]); touch(sheet); rerender(); } });
    })));
  });
  kids.push(card('Death saves', [ds, ST.dice ? el('button', { class: 'btn alt small', id: 'death-roll', text: 'Roll death save', onclick: function () { rollPrompt('Death saving throw', 0); } }) : null], 'play-death'));
  var hs = hdState(d);
  kids.push(card('Hit dice', hs.dice.length ? [el('div', { class: 'hdline', id: 'hd-line' }, hs.dice.map(function (k) { return el('span', { text: hs.rem[k] + ' / ' + hs.total[k] + ' d' + k }); })),
    el('p', { class: 'phint', text: 'Spend them during a short rest.' })]
    : [el('p', { class: 'mmsg', text: 'Enter \u201CHit dice total\u201D on the Combat tab (for example 2d6).' })], 'play-hd'));
  var slotRows = LEVELS.map(function (n) {
    var s = slotInfo(d, n); if (!s.t) return null;
    var pips = [];
    for (var i = 0; i < s.t; i++) (function (i) {
      var avail = i < s.t - s.e;
      pips.push(el('button', { type: 'button', class: 'pip slot' + (avail ? ' on' : ''), 'data-level': String(n), 'aria-label': 'Level ' + n + ' slot ' + (i + 1) + (avail ? ' available' : ' used'),
        onclick: function () { var s2 = slotInfo(d, n); setExpended(sheet, n, avail ? s2.e + 1 : s2.e - 1); touch(sheet); rerender(); } }));
    })(i);
    return el('div', { class: 'slotrow', id: 'slots-' + n }, [el('span', { class: 'slv', text: 'Lv ' + n }), el('div', { class: 'pips' }, pips), el('span', { class: 'slc', text: (s.t - s.e) + '/' + s.t })]);
  }).filter(Boolean);
  kids.push(card('Spell slots', slotRows.length ? [el('p', { class: 'phint', text: 'Tap a filled pip to use a slot, an empty one to get it back.' })].concat(slotRows)
    : [el('p', { class: 'mmsg', text: 'No spell slots on this sheet (set \u201CSlots total\u201D on the Page 3 tab).' })], 'play-slots'));
  kids.push(card('Rest', [el('div', { class: 'r2' }, [
    el('button', { class: 'btn alt', id: 'short-rest', text: 'Short rest', onclick: function () { shortRest(sheet, rerender); } }),
    el('button', { class: 'btn', id: 'long-rest', text: 'Long rest', onclick: function () { longRest(sheet, rerender); } })])], 'play-rest'));
  if (ST.dice) {
    var q = [];
    q.push(el('button', { class: 'chip', id: 'qr-init', text: 'Initiative ' + sgn(initMod(d)), onclick: function () { rollPrompt('Initiative', initMod(d)); } }));
    for (var i = 1; i <= 6; i++) (function (i) {
      var nm = String(d['attack_' + i + '_name'] || '').trim(); if (!nm) return;
      var b = num(d['attack_' + i + '_bonus']); b = isFinite(b) ? b : 0;
      q.push(el('button', { class: 'chip', id: 'qr-atk' + i, text: nm + ' ' + sgn(b), onclick: function () { rollPrompt(nm + ' attack', b, { damage: d['attack_' + i + '_damage'] }); } }));
    })(i);
    if (castAbility(d) || String(d.spell_attack || '').trim()) q.push(el('button', { class: 'chip', id: 'qr-spell', text: 'Spell attack ' + sgn(spellAtkMod(d)), onclick: function () { rollPrompt('Spell attack', spellAtkMod(d)); } }));
    var saves = ABIL.map(function (a) { return el('button', { class: 'chip', id: 'qr-save-' + a[0], text: a[1] + ' ' + sgn(saveMod(d, a[0])), onclick: function () { rollPrompt(a[2] + ' save', saveMod(d, a[0])); } }); });
    var checks = ABIL.map(function (a) { return el('button', { class: 'chip', id: 'qr-check-' + a[0], text: a[1] + ' ' + sgn(abilMod(d, a[0])), onclick: function () { rollPrompt(a[2] + ' check', abilMod(d, a[0])); } }); });
    var skills = SKILLS.map(function (s) { return el('button', { class: 'chip', id: 'qr-skill-' + s[0], text: s[1] + ' ' + sgn(skillMod(d, s)), onclick: function () { rollPrompt(s[1] + ' check', skillMod(d, s)); } }); });
    kids.push(card('Quick rolls', [el('div', { class: 'chips' }, q), el('div', { class: 'lbl', text: 'Saving throws' }), el('div', { class: 'chips' }, saves),
      el('div', { class: 'lbl', text: 'Ability checks' }), el('div', { class: 'chips' }, checks),
      el('div', { class: 'lbl', text: 'Skills' }), el('div', { class: 'chips' }, skills)], 'play-rolls'));
  }
  kids.push(card('Conditions & concentration', [conditionsBlock(sheet)], 'play-conds'));
  panel.replaceChildren.apply(panel, kids);
}
function shortRest(sheet, done) {
  var d = sheet.data, log = el('div', { class: 'rlog', id: 'sr-log' }), area = el('div');
  function draw() {
    var hs = hdState(d), kids = [el('p', { class: 'mmsg', id: 'sr-hp', text: 'HP ' + hpCur(d) + ' / ' + (isFinite(num(d.hp_max)) ? num(d.hp_max) : '?') + '. Spend hit dice to heal (die + CON modifier ' + sgn(abilMod(d, 'con')) + ').' })];
    hs.dice.forEach(function (k) {
      kids.push(el('button', { class: 'btn alt', id: 'sr-spend-d' + k, disabled: hs.rem[k] <= 0, text: 'Spend a d' + k + ' (' + hs.rem[k] + ' left)', onclick: function () {
        var st = hdState(d); if (st.rem[k] <= 0) return;
        var r = rnd(parseInt(k, 10)), gain = Math.max(0, r + abilMod(d, 'con'));
        var c = hpCur(d) + gain; if (isFinite(num(d.hp_max))) c = Math.min(c, num(d.hp_max));
        st.rem[k]--; hdWrite(sheet, st); setVal(sheet, 'hp_current', String(c)); touch(sheet);
        addRoll('Hit die d' + k, 'd' + k + ' ' + r + ' ' + modTxt(abilMod(d, 'con')), gain);
        log.prepend(el('p', { text: 'd' + k + ': rolled ' + r + ' \u2192 +' + gain + ' HP (now ' + c + ')' }));
        draw();
      } }));
    });
    if (!hs.dice.length) kids.push(el('p', { class: 'mmsg', text: 'No hit dice set on the Combat tab.' }));
    var wl = wizardLevel(d);
    if (wl) {
      if (d.play_arcane_used) kids.push(el('p', { class: 'mmsg', id: 'ar-used', text: 'Arcane Recovery already used \u2014 it comes back after a long rest.' }));
      else {
        var budget = Math.ceil(wl / 2), pick = {}, lv = [1, 2, 3, 4, 5].filter(function (n) { return slotInfo(d, n).e > 0; });
        if (lv.length) {
          var sumEl = el('span', { class: 'mmsg', id: 'ar-sum' });
          var used = function () { return lv.reduce(function (a, n) { return a + n * pick[n]; }, 0); };
          var upd = function () { sumEl.textContent = 'Using ' + used() + ' of ' + budget + ' slot levels'; };
          var rows = lv.map(function (n) {
            pick[n] = 0; var out = el('span', { class: 'trmod', id: 'ar-n-' + n, text: '0' });
            return el('div', { class: 'trrow' }, [el('span', { class: 'lbl', text: 'Level ' + n + ' (' + slotInfo(d, n).e + ' used)' }),
              el('button', { class: 'sgn', id: 'ar-minus-' + n, text: '\u2212', onclick: function () { pick[n] = Math.max(0, pick[n] - 1); out.textContent = pick[n]; upd(); } }), out,
              el('button', { class: 'sgn', id: 'ar-plus-' + n, text: '+', onclick: function () { if (pick[n] < slotInfo(d, n).e && used() + n <= budget) pick[n]++; out.textContent = pick[n]; upd(); } })]);
          });
          kids.push(el('div', { class: 'arbox' }, [el('h3', { text: 'Arcane Recovery' }), el('p', { class: 'mmsg', text: 'Once per day: recover expended slots with a combined level up to ' + budget + ' (none 6th level or higher).' })].concat(rows,
            [sumEl, el('button', { class: 'btn alt', id: 'ar-apply', text: 'Recover slots', onclick: function () {
              var u = used(); if (!u) { toast('Pick slots to recover.'); return; }
              lv.forEach(function (n) { if (pick[n]) setExpended(sheet, n, slotInfo(d, n).e - pick[n]); });
              d.play_arcane_used = true; touch(sheet);
              log.prepend(el('p', { text: 'Arcane Recovery: recovered ' + u + ' slot level(s).' })); draw();
            } })])));
          upd();
        }
      }
    }
    area.replaceChildren.apply(area, kids);
  }
  openModal('Short rest', [area, log, el('button', { class: 'btn', id: 'sr-done', text: 'Done', onclick: function () { closeModal(); done(); } })]);
  modalEl.classList.add('tall');
  draw();
}
function longRest(sheet, done) {
  var d = sheet.data;
  if (!window.confirm('Take a long rest? This restores HP and spell slots, regains half your hit dice and clears temp HP and death saves.')) return;
  if (isFinite(num(d.hp_max))) setVal(sheet, 'hp_current', String(num(d.hp_max)));
  setVal(sheet, 'hp_temp', '');
  LEVELS.forEach(function (n) { if (String(d['slots_' + n + '_expended'] || '').trim()) setExpended(sheet, n, 0); });
  var st = hdState(d);
  if (st.dice.length) {
    var tot = st.dice.reduce(function (a, k) { return a + st.total[k]; }, 0), back = Math.max(1, Math.floor(tot / 2));
    st.dice.forEach(function (k) { var g = Math.min(back, st.total[k] - st.rem[k]); st.rem[k] += g; back -= g; });
    hdWrite(sheet, st);
  }
  ['s', 'f'].forEach(function (p) { [1, 2, 3].forEach(function (i) { setVal(sheet, 'death_' + p + i, false); }); });
  delete d.play_arcane_used;
  var ex = num(d.cond_exhaustion) || 0; if (ex > 0) setVal(sheet, 'cond_exhaustion', ex - 1 ? String(ex - 1) : '');
  touch(sheet); toast('Long rest done. HP, slots and hit dice restored.'); done();
}

/* ---------- spell details (SRD 5.1) ---------- */
var spellDB = null;
function spellKey(s) {
  return String(s || '').toLowerCase().replace(/[\u2019\u2018\u0060]/g, "'").replace(/^[\s\-\u2013\u2014\u2022*\u00B7]+/, '').split(/\s*[:(\[]|\s[-\u2013\u2014]\s/)[0]
    .replace(/[^a-z' \/]/g, ' ').replace(/\s+/g, ' ').trim();
}
function loadSpells() {
  if (!spellDB) spellDB = fetch('assets/srd-spells.json').then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (j) {
    var map = {}; j.spells.forEach(function (s) { map[spellKey(s.n)] = s; }); return { map: map, attribution: j.attribution };
  }).catch(function (e) { spellDB = null; throw e; });
  return spellDB;
}
function findSpell(db, name) { var k = spellKey(name); return db.map[k] || db.map[k.replace(/^[a-z]+'s /, '')] || null; }
function ordinal(n) { return n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'); }
function showSpell(name) {
  openModal('Spell', [el('p', { class: 'mmsg', text: 'Loading\u2026' })]);
  var m0 = modalEl;
  loadSpells().then(function (db) {
    if (modalEl !== m0) return;
    var s = findSpell(db, name), kids;
    if (!s) kids = [el('p', { class: 'mmsg', id: 'spell-none', text: 'No details for \u201C' + (spellKey(name) || name) + '\u201D. It may be from a book outside the free SRD 5.1, or spelled differently.' })];
    else {
      kids = [el('p', { class: 'spmeta', id: 'spell-meta', text: (s.l ? ordinal(s.l) + '-level ' + s.s.toLowerCase() : s.s + ' cantrip') + (s.ri ? ' (ritual)' : '') }),
        el('dl', { class: 'spdl' }, [el('dt', { text: 'Casting time' }), el('dd', { text: s.t }), el('dt', { text: 'Range' }), el('dd', { text: s.r }),
          el('dt', { text: 'Components' }), el('dd', { text: s.c }), el('dt', { text: 'Duration' }), el('dd', { id: 'spell-dur', text: s.d })]),
        s.co ? el('p', { class: 'concbadge', id: 'spell-conc', text: '\u25C9 Concentration' }) : null]
        .concat(s.x.split(/\n\n/).map(function (p) { return el('p', { class: 'sptext', text: p }); }))
        .concat(s.h ? [el('p', { class: 'sptext' }, [el('b', { text: 'At higher levels. ' }), s.h])] : [])
        .concat(s.cl && s.cl.length ? [el('p', { class: 'mmsg', text: 'Classes: ' + s.cl.join(', ') })] : []);
    }
    kids.push(el('p', { class: 'attrib', text: db.attribution }), el('button', { class: 'btn alt', text: 'Close', onclick: closeModal }));
    openModal(s ? s.n : 'No details', kids);
    modalEl.classList.add('tall');
  }).catch(function () {
    if (modalEl !== m0) return;
    openModal('Spell details', [el('p', { class: 'mmsg', text: 'Could not load the spell list. Open the app once while online.' }), el('button', { class: 'btn alt', text: 'Close', onclick: closeModal })]);
  });
}

/* ---------- settings ---------- */
function openSettings() {
  function sw(id, key, title, desc) {
    var c = el('input', { type: 'checkbox', class: 'switch', id: id, role: 'switch', 'aria-label': title });
    c.checked = !!ST[key];
    c.addEventListener('change', function () { var s = Object.assign({}, ST); s[key] = c.checked; setSettings(s); route(); toast(title + (c.checked ? ' on' : ' off')); });
    return el('label', { class: 'swrow' }, [el('span', { class: 'swt' }, [el('b', { text: title }), el('small', { text: desc })]), c]);
  }
  openModal('Settings', [
    sw('set-play', 'play', 'Play mode', 'A Play tab on characters: HP, spell slots, hit dice, death saves, rests.'),
    sw('set-dice', 'dice', 'Dice roller', 'Tap skills, saves, abilities, initiative and attacks to roll. Adds the dice tray button.'),
    sw('set-auto', 'auto', 'Auto-math', 'Calculates modifiers, proficiency, skills, saves, passive Perception, initiative and spell DC/attack. Never overwrites numbers you typed without asking.'),
    el('p', { class: 'mmsg', text: 'Spell details, conditions and backups are always available. Settings are saved on this device.' }),
    el('button', { class: 'btn alt', id: 'settings-close', text: 'Done', onclick: closeModal })
  ]);
}

/* ---------- full backup / restore ---------- */
function stamp() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
function shareOrDownload(json, name, title, okMsg) {
  var file = null;
  try { file = new File([json], name, { type: 'application/json' }); } catch (e) { file = null; }
  var can = false;
  try { can = !!(file && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })); } catch (e) { can = false; }
  if (can) {
    navigator.share({ files: [file], title: title }).then(function () { toast(okMsg || 'Shared'); })
      .catch(function (e) { if (e && e.name !== 'AbortError') download(json, name); });
    return;
  }
  download(json, name);
}
function backupAll() {
  var sheets = loadAll();
  if (!sheets.length) { toast('Nothing to back up yet.'); return; }
  var payload = { format: FORMAT, version: FORMAT_VERSION, kind: 'backup', app: 'sheets-v7', exported: new Date().toISOString(), settings: ST, rolls: loadRolls(), sheets: sheets };
  shareOrDownload(JSON.stringify(payload), 'character-sheets-backup-' + stamp() + '.json', 'Character Sheets backup', 'Backup shared');
}
function cleanSheet(raw) {
  if (!raw || !TYPES[raw.type] || !raw.data || typeof raw.data !== 'object') return null;
  var now = Date.now();
  return { id: typeof raw.id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(raw.id) ? raw.id : uid(), type: raw.type, data: cleanData(raw.data),
    created: Number(raw.created) || now, updated: Number(raw.updated) || now };
}
function restoreFile(file) {
  var r = new FileReader();
  r.onerror = function () { toast('Could not read that file.', 4000); };
  r.onload = function () {
    var parsed;
    try { parsed = JSON.parse(String(r.result)); } catch (e) { toast('That file is not valid JSON.', 4000); return; }
    var list = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.sheets) ? parsed.sheets : null);
    if (!list) { toast('No sheets found in that backup.', 4000); return; }
    var good = list.map(cleanSheet).filter(Boolean);
    if (!good.length) { toast('No valid sheets in that backup.', 4000); return; }
    var have = loadAll();
    var when = parsed.exported ? fmtDate(Date.parse(parsed.exported)) : 'an unknown date';
    openModal('Restore backup', [
      el('p', { class: 'mmsg', text: 'Backup from ' + when + ' with ' + good.length + ' sheet' + (good.length > 1 ? 's' : '') + '. This device has ' + have.length + '.' }),
      el('p', { class: 'mmsg', text: 'Merge keeps your sheets and adds or updates the ones in the backup (the newer copy wins). Replace deletes every sheet on this device first.' }),
      el('button', { class: 'btn', id: 'restore-merge', text: 'Merge', onclick: function () { doRestore(good, parsed, false); } }),
      el('button', { class: 'btn danger', id: 'restore-replace', text: 'Replace everything', onclick: function () {
        if (window.confirm('Delete all ' + have.length + ' sheets on this device and replace them with the backup?')) doRestore(good, parsed, true);
      } }),
      el('button', { class: 'btn alt', text: 'Cancel', onclick: closeModal })
    ]);
  };
  r.readAsText(file);
}
function doRestore(good, parsed, replace) {
  var before = loadAll(), added = 0, updated = 0, skipped = 0, failed = false;
  if (replace) before.forEach(function (s) { try { localStorage.removeItem(PREFIX + s.id); } catch (e) { /* ignore */ } });
  good.forEach(function (inc) {
    var cur = replace ? null : loadOne(inc.id);
    if (cur && cur.type === inc.type) { if (inc.updated > (cur.updated || 0)) { if (save(inc)) updated++; else failed = true; } else skipped++; }
    else { if (cur) inc.id = uid(); if (save(inc)) added++; else failed = true; }
  });
  if (failed && replace) {
    loadAll().forEach(function (s) { try { localStorage.removeItem(PREFIX + s.id); } catch (e) { /* ignore */ } });
    before.forEach(save);
    closeModal(); toast('Restore failed (storage full?). Your sheets were left as they were.', 5000); route(); return;
  }
  if (replace && parsed.settings && typeof parsed.settings === 'object') setSettings({ play: parsed.settings.play !== false, dice: parsed.settings.dice !== false, auto: parsed.settings.auto === true });
  closeModal();
  toast((replace ? 'Replaced: ' + added + ' sheets restored.' : 'Merged: ' + added + ' added, ' + updated + ' updated' + (skipped ? ', ' + skipped + ' already up to date' : '') + '.') + (failed ? ' Some could not be saved (storage full?).' : ''), 5000);
  route();
}

function gearBtn() { return el('button', { class: 'hdr-pdf gear', id: 'settings-btn', 'aria-label': 'Settings', text: '\u2699\uFE0E', onclick: openSettings }); }
function fab() { return el('button', { class: 'fab', id: 'dice-fab', 'aria-label': 'Dice tray', text: '\uD83C\uDFB2', onclick: diceTray }); }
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
