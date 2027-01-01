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
      { id: 'page2', title: 'Story', blocks: [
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
      { id: 'spells', title: 'Spells', blocks: [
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
          T('type', 'Type'), T('origin', 'Origin'), { t: 'famspirit', w: 'full' }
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
/* ---------- v21: per-character notes (home screen) ---------- */
var NOTES_KEY = 'home_notes';
/* Old session notes (the removed Notes tab, stored as notes_json) become text in the character's notes. */
function legacyNotesText(raw) {
  var a;
  try { a = JSON.parse(raw || '[]'); } catch (e) { return String(raw || '').trim(); }
  if (!Array.isArray(a)) return '';
  return a.filter(function (n) { return n && typeof n === 'object'; })
    .sort(function (x, y) { return (y.date || '').localeCompare(x.date || '') || (y.created || 0) - (x.created || 0); })
    .map(function (n) {
      var head = [n.date ? fmtDay(n.date) : '', (n.title || '').trim()].filter(Boolean).join(' \u2014 ');
      return [head, String(n.text || '').trim()].filter(Boolean).join('\n');
    }).filter(Boolean).join('\n\n');
}
function migrateNotes(s) {
  if (!s || !s.data || s.data.notes_json == null) return false;
  var old = legacyNotesText(s.data.notes_json), cur = typeof s.data[NOTES_KEY] === 'string' ? s.data[NOTES_KEY] : '';
  delete s.data.notes_json;
  if (old) s.data[NOTES_KEY] = cur.trim() ? cur.replace(/\s+$/, '') + '\n\n' + old : old;
  return true;
}
function migrateAllNotes() {
  loadAll().forEach(function (s) { if (migrateNotes(s)) save(s); });
}
function charNotes(s) { return typeof s.data[NOTES_KEY] === 'string' ? s.data[NOTES_KEY] : ''; }
function saveCharNotes(id, text) {
  var cur = loadOne(id); if (!cur) return false;
  migrateNotes(cur);
  if (text) cur.data[NOTES_KEY] = text; else delete cur.data[NOTES_KEY];
  return save(cur);   // notes do not change "Edited" or the card order
}
var notesEdEl = null;
function closeNotesEditor() { if (notesEdEl) { notesEdEl.remove(); notesEdEl = null; document.body.classList.remove('notesopen'); } }
function openNotesEditor(s) {
  closeNotesEditor();
  var cur = loadOne(s.id) || s;
  if (migrateNotes(cur)) save(cur);
  var ta = el('textarea', { id: 'char-notes-text', 'aria-label': 'Notes for ' + sheetName(cur), placeholder: 'Notes for ' + sheetName(cur) + '\u2026' });
  ta.value = charNotes(cur);
  var st = el('span', { class: 'nedst', id: 'char-notes-status', text: 'Saved automatically' });
  var timer = null;
  function persist() { clearTimeout(timer); timer = null; st.textContent = saveCharNotes(cur.id, ta.value) ? 'Saved \u2713' : 'NOT SAVED \u2013 storage full?'; }
  ta.addEventListener('input', function () { st.textContent = 'Saving\u2026'; clearTimeout(timer); timer = setTimeout(persist, 300); });
  var done = el('button', { type: 'button', class: 'btn', id: 'char-notes-done', text: 'Done', onclick: function () { persist(); closeNotesEditor(); route(); } });
  var ed = el('div', { class: 'notesed', id: 'char-notes-editor', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Notes: ' + sheetName(cur) }, [
    el('div', { class: 'nedbar' }, [el('div', { class: 'nedtitle' }, [el('b', { text: 'Notes' }), el('small', { text: sheetName(cur) })]), done]),
    ta, el('div', { class: 'nedfoot' }, [st])]);
  notesEdEl = ed; document.body.classList.add('notesopen');
  document.body.append(ed);
  setTimeout(function () { try { ta.focus({ preventScroll: true }); } catch (e) { ta.focus(); } }, 50);
}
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
    if (s && TYPES[s.type] && migrateNotes(s)) save(s);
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
    if (equipPopEl && sheet && equipPopSheet && sheet.id === equipPopSheet.id) syncEquipmentPopup(sheet);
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


/* =====================================================================
   v31: official link between a character sheet and a familiar sheet. They stay two separate sheets.
   The link is the familiar's top-level "owner" (the character's sheet id): one owner per familiar,
   a character can have several familiars. Behind Settings > Familiar link (on by default). */
function famLinkOn() { return ST.famlink !== false; }
function ownerOf(f) {
  if (!famLinkOn() || !f || f.type !== 'familiar' || typeof f.owner !== 'string') return null;
  var o = loadOne(f.owner);
  return o && o.type === 'character' ? o : null;
}
function familiarsOf(cid) {
  if (!famLinkOn()) return [];
  return loadAll().filter(function (s) { return s.type === 'familiar' && s.owner === cid; });
}
function setOwner(fam, cid) {
  var f = loadOne(fam.id) || fam;
  if (cid) f.owner = cid; else delete f.owner;
  f.updated = Date.now();
  save(f);
  if (fam !== f) { if (cid) fam.owner = cid; else delete fam.owner; }
}
function clearLinksTo(cid) {   // character deleted: its familiars stay, unlinked
  loadAll().forEach(function (s) { if (s.type === 'familiar' && s.owner === cid) { delete s.owner; save(s); } });
}
function famRowCharacter(ch) {
  var locked = isLocked(ch);
  var fams = familiarsOf(ch.id);
  var kids = [el('span', { class: 'famlbl', text: fams.length > 1 ? 'Familiars' : 'Familiar' })];
  fams.forEach(function (f) {
    kids.push(el('span', { class: 'famitem', 'data-fam': f.id }, [
      el('span', { class: 'famname', text: '\ud83d\udc26 ' + sheetName(f) }),
      el('button', { type: 'button', class: 'btn alt small famopen', text: 'Open', 'aria-label': 'Open ' + sheetName(f), onclick: function () { go('#/sheet/' + f.id); } }),
      el('button', { type: 'button', class: 'btn alt small famunlink', text: 'Unlink', 'aria-label': 'Unlink ' + sheetName(f), disabled: locked, onclick: function () {
        if (isLocked(ch)) return;
        setOwner(f, null); toast('Unlinked ' + sheetName(f)); route();
      } })]));
  });
  var avail = loadAll().filter(function (s) { return s.type === 'familiar' && s.owner !== ch.id; });
  var sel = el('select', { id: 'fam-pick', class: 'fampick', 'aria-label': 'Link a familiar sheet', disabled: locked });
  sel.append(el('option', { value: '', text: fams.length ? '+ Link another familiar\u2026' : 'Choose a familiar\u2026' }));
  avail.forEach(function (f) {
    var o = ownerOf(f);
    sel.append(el('option', { value: f.id, text: sheetName(f) + (o ? ' (familiar of ' + sheetName(o) + ')' : '') }));
  });
  sel.append(el('option', { value: '__new', text: '+ New familiar for ' + sheetName(ch) }));
  sel.addEventListener('change', function () {
    var v = sel.value; sel.value = '';
    if (!v || isLocked(ch)) return;
    if (v === '__new') { newFamiliarStart(ch.id); return; }
    var f = loadOne(v); if (!f) return;
    var o = ownerOf(f);
    if (o && o.id !== ch.id && !window.confirm('"' + sheetName(f) + '" is the familiar of ' + sheetName(o) + '. Make it the familiar of ' + sheetName(ch) + ' instead?')) return;
    setOwner(f, ch.id); toast(sheetName(f) + ' is now the familiar of ' + sheetName(ch)); route();
  });
  kids.push(sel);
  return el('div', { class: 'famrow', id: 'fam-row' }, kids);
}
function famRowFamiliar(f) {
  var o = ownerOf(f);
  if (!o) return null;
  return el('div', { class: 'famrow famof', id: 'fam-of' }, [
    el('span', { class: 'famname', text: 'Familiar of ' + sheetName(o) }),
    el('button', { type: 'button', class: 'btn alt small', id: 'fam-of-open', text: 'Open ' + sheetName(o), onclick: function () { go('#/sheet/' + o.id); } })]);
}
function famHomeTag(s) {
  var o = ownerOf(s);
  return o ? el('div', { class: 'm famtag', text: '\u21b3 ' + sheetName(o) }) : null;
}

/* ---------- sheet CRUD ---------- */
function createSheet(type) {
  var now = Date.now();
  var s = { id: uid(), type: type, created: now, updated: now, data: {} };
  if (!save(s)) { toast('Could not save – storage is full or blocked.', 4000); return null; }
  return s;
}
function sheetName(s) { return (s.data.name || '').trim() || 'Unnamed ' + TYPES[s.type].label.toLowerCase(); }
function sheetRuleset(s) { return s && s.ruleset === '2024' ? '2024' : '2014'; }
function is2024Sheet(s) { return sheetRuleset(s) === '2024'; }
/* v86: Play as a monster. A Custom (Monster) hero stores its monster in data.monster_hero (kept by Export / Import / Backup / Share). */
function isMonsterHero(s) { return !!s && s.type === 'character' && !!s.data && typeof s.data.monster_hero === 'string' && !!s.data.monster_hero; }
function monsterHeroesOn() { return !!ST.monsterHero && !!window.MONSTER_HEROES; }
function monsterHeroList() { return window.MONSTER_HEROES ? window.MONSTER_HEROES.names : []; }
function monsterHeroMini(name) { return String(name || '').toLowerCase().replace(/\s+/g, '-'); }
function monsterHeroSize(name, rs) { var m = window.MONSTER_HEROES && window.MONSTER_HEROES.get(name, rs === '2024' ? '2024' : '2014'); return m ? m.size : ''; }
function sgnNum(n) { return (n >= 0 ? '+' : '\u2212') + Math.abs(n); }
function monsterHeroPrefill(sheet, name, rs) {
  var M = window.MONSTER_HEROES && window.MONSTER_HEROES.get(name, rs);
  if (!M) return false;
  var d = sheet.data, A = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  d.monster_hero = name;
  d.monster_hero_rs = rs === '2024' ? '2024' : '2014';
  d.monster_hero_size = M.size || '';
  if (!String(d.name || '').trim()) d.name = name;
  d.race = name;
  A.forEach(function (a) { var v = M.ab[a]; if (typeof v === 'number') { d[a] = String(v); d[a + '_mod'] = sgnNum(Math.floor((v - 10) / 2)); } });
  d.prof_bonus = sgnNum(M.pb || 2);
  A.forEach(function (a) {
    var base = Math.floor((M.ab[a] - 10) / 2);
    if (M.saves && typeof M.saves[a] === 'number') { d['save_' + a + '_p'] = true; d['save_' + a + '_v'] = sgnNum(M.saves[a]); }
    else { delete d['save_' + a + '_p']; d['save_' + a + '_v'] = sgnNum(base); }
  });
  SKILLS.forEach(function (sk) {
    var ab = sk[2].toLowerCase(), base = Math.floor((M.ab[ab] - 10) / 2);
    if (M.skills && typeof M.skills[sk[0]] === 'number') { d['skill_' + sk[0] + '_p'] = true; d['skill_' + sk[0] + '_v'] = sgnNum(M.skills[sk[0]]); }
    else { delete d['skill_' + sk[0] + '_p']; d['skill_' + sk[0] + '_v'] = sgnNum(base); }
  });
  if (typeof M.pp === 'number') d.passive_perception = String(M.pp);
  d.initiative = sgnNum(Math.floor((M.ab.dex - 10) / 2));
  d.ac = String(M.ac);
  d.hp_max = String(M.hp); d.hp_current = String(M.hp);
  if (M.hd) { d.hd_total = M.hd; d.hd_current = M.hd; }
  d.speed = M.speed || '';
  var atks = M.atk || [];
  for (var i = 1; i <= 6; i++) { delete d['attack_' + i + '_name']; delete d['attack_' + i + '_bonus']; delete d['attack_' + i + '_damage']; }
  atks.slice(0, 6).forEach(function (a, i) { d['attack_' + (i + 1) + '_name'] = a[0]; d['attack_' + (i + 1) + '_bonus'] = String(a[1]).replace('-', '\u2212'); d['attack_' + (i + 1) + '_damage'] = a[2]; });
  if (atks.length > 6) d.attacks_notes = atks.slice(6).map(function (a) { return a[0] + ' ' + a[1] + ' (' + a[2] + ')'; }).join('\n');
  var head = name + ' \u2014 ' + [M.size, M.type].filter(Boolean).join(' ') + (M.cr ? ', CR ' + M.cr : '') + ' (' + (rs === '2024' ? '2024' : '2014') + ' stat block)';
  var fl = [head];
  if (M.senses) fl.push('Senses: ' + M.senses);
  (M.res || []).forEach(function (r) { fl.push(r); });
  (M.feat || []).forEach(function (f) { fl.push(f); });
  d.features = fl.join('\n');
  var pl = ['Size: ' + (M.size || 'Medium')];
  if (M.senses) pl.push('Senses: ' + M.senses);
  pl.push('Languages: ' + (M.lang || '\u2014'));
  d.proficiencies = pl.join('\n');
  if (!d.mini_monster) d.mini_monster = M.mini || monsterHeroMini(name);
  return true;
}
function monsterHeroPicker(sheet) {
  var d = sheet.data, locked = isLocked(sheet), hero = isMonsterHero(sheet);
  var wrap = el('div', { class: 'f full monsterhero', id: 'monster-hero-pick' });
  var rs = d.monster_hero_rs === '2024' ? '2024' : '2014';
  var sel = el('select', { id: 'monster-hero', class: 'monstersel', 'aria-label': 'Monster', disabled: locked },
    [el('option', { value: '', text: hero ? d.monster_hero : '\u2014 Not a monster (normal character) \u2014' })].concat(
    monsterHeroList().map(function (n) { var m = window.MONSTER_HEROES.get(n, '2014'); return el('option', { value: n, text: n + (m && m.size ? ' (' + m.size + ')' : '') }); })));
  if (hero) sel.querySelector('option[value=""]').disabled = true;
  sel.value = hero ? d.monster_hero : '';
  var rsSel = el('select', { id: 'monster-hero-rs', class: 'monstersel', 'aria-label': 'Monster stat block', disabled: locked || hero },
    [el('option', { value: '2014', text: '2014 stat block' }), el('option', { value: '2024', text: '2024 stat block' })]);
  rsSel.value = rs;
  sel.addEventListener('change', function () {
    if (isLocked(sheet)) { route(); return; }
    var n = sel.value;
    if (!n) return;
    if (!isMonsterHero(sheet)) {
      monsterHeroPrefill(sheet, n, rsSel.value === '2024' ? '2024' : '2014');
      touch(sheet); toast(n + ' hero created: Custom (Monster), stats filled in from the stat block', 3500);
    } else {
      d.monster_hero = n; d.race = n;
      var m = window.MONSTER_HEROES.get(n, d.monster_hero_rs);
      d.monster_hero_size = m ? m.size : '';
      d.mini_monster = (m && m.mini) || monsterHeroMini(n);
      touch(sheet); toast('Monster changed to ' + n + '. Stats were left as you edited them.', 3500);
    }
    route();
  });
  wrap.append(el('label', {}, [el('span', { class: 'lbl', text: 'Monster' }), el('div', { class: 'monsterrow' }, [sel, rsSel])]));
  wrap.append(el('p', { class: 'phint', id: 'monster-hero-hint', text: hero
    ? 'Custom (Monster) hero: locked to Custom. The stats calculator and race / class rules don\u2019t apply; edit every field by hand. Changing the monster changes its species and mini only.'
    : 'Play as a monster: pick a monster to make this blank sheet a Custom (Monster) hero. Its stat block is copied in once as a starting point.' }));
  return wrap;
}
function rules24() { return window.RULES_2024 || null; }
function spells24() { return window.SPELLS_2024 || null; }
function fam24() { return window.FAMILIARS_2024 || null; }
function exh24Summary(ex) {
  if (ex >= 6) return 'Death (Exhaustion level 6)';
  return '\u2212' + (ex * 2) + ' to D20 Tests, \u2212' + (ex * 5) + ' ft Speed';
}
function sheetMasteries(sheet) {
  if (!is2024Sheet(sheet) || !rules24()) return [];
  var r24d = rules24(), wm = r24d.weaponMasteries || {}, props = r24d.masteryProps || {};
  var feats = String((sheet.data && sheet.data.features) || '');
  var out = [], seen = {};
  var rx = /Weapon Mastery:\s*([^\n.]+)/gi, m;
  while ((m = rx.exec(feats))) {
    m[1].split(',').forEach(function (part) {
      var pm = /^\s*([^(]+?)(?:\s*\(([^)]+)\))?\s*$/.exec(part);
      if (!pm) return;
      var w = pm[1].trim(), p = (pm[2] || wm[w] || '').trim();
      if (!w) return;
      var k = w.toLowerCase();
      if (seen[k]) return;
      seen[k] = true;
      if (!p) {
        Object.keys(wm).forEach(function (wk) { if (wk.toLowerCase() === k) p = wm[wk]; });
      }
      if (p) out.push({ weapon: w, prop: p, desc: props[p] || '' });
    });
  }
  return out;
}
function findWeaponMastery(sheet, atkName) {
  var nm = String(atkName || '').trim().toLowerCase();
  if (!nm || !is2024Sheet(sheet)) return null;
  var list = sheetMasteries(sheet);
  for (var i = 0; i < list.length; i++) {
    var wl = list[i].weapon.toLowerCase();
    if (nm === wl || nm.indexOf(wl) >= 0) return list[i];
  }
  return null;
}
function bIs2024() { return !!BLD && BLD.ruleset === '2024'; }
function sheetHasTough(d) { return /(?:^|\n)(?:Origin Feat|Versatile Origin Feat|Feat \(level \d+\)):\s*Tough\b/i.test(String((d && d.features) || '')); }
function sheetHasAlert(d) { return /(?:^|\n)(?:Origin Feat|Versatile Origin Feat|Feat \(level \d+\)):\s*Alert\b/i.test(String((d && d.features) || '')); }
function sheetIsDwarf(d) { return /\bdwarf\b/i.test(String((d && d.race) || '')); }
function sheetIsHarengon(d) { return /\bharengon\b/i.test(String((d && d.race) || '')); }
function rulesetSwitchEl(idPrefix, current, onChange, note) {
  var cur = current === '2024' ? '2024' : '2014';
  return el('div', { class: 'ruleset-bar', id: idPrefix + '-bar' }, [
    el('div', { class: 'ruleset-seg', role: 'group', 'aria-label': 'Ruleset' }, [
      el('button', { type: 'button', class: 'ruleset-btn' + (cur === '2014' ? ' on' : ''), id: idPrefix + '-2014', 'aria-pressed': String(cur === '2014'), text: '2014 Rules', onclick: function () { if (cur !== '2014') onChange('2014'); } }),
      el('button', { type: 'button', class: 'ruleset-btn' + (cur === '2024' ? ' on' : ''), id: idPrefix + '-2024', 'aria-pressed': String(cur === '2024'), text: '2024 Rules', onclick: function () { if (cur !== '2024') onChange('2024'); } })
    ]),
    el('p', { class: 'ruleset-note', text: note || 'Locked to this character once created.' })
  ]);
}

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
    if (equipPopEl) syncEquipmentPopup(sheet);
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

/* =====================================================================
   v71: separate Class, Subclass and Level fields on the main character sheet.
   d.class_level stays the stored value ("Wizard 3 (Evocation)"), so print / PDF,
   Play, Home cards, export, Level up and Book Pages keep working unchanged.
   ===================================================================== */
var CSL_CLASSES = ['Barbarian', 'Bard', 'Cleric', 'Druid', 'Fighter', 'Monk', 'Paladin', 'Ranger', 'Rogue', 'Sorcerer', 'Warlock', 'Wizard'];
var CSL_HD = { Barbarian: 12, Bard: 8, Cleric: 8, Druid: 8, Fighter: 10, Monk: 8, Paladin: 10, Ranger: 10, Rogue: 8, Sorcerer: 6, Warlock: 8, Wizard: 6 };
var CSL_CAST = { Bard: 'cha', Cleric: 'wis', Druid: 'wis', Paladin: 'cha', Ranger: 'wis', Sorcerer: 'cha', Warlock: 'cha', Wizard: 'int' };
var CSL_CAST_NAME = { int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
var CSL_UNLOCK_2014 = { Cleric: 1, Sorcerer: 1, Warlock: 1, Druid: 2, Wizard: 2, Barbarian: 3, Bard: 3, Fighter: 3, Monk: 3, Paladin: 3, Ranger: 3, Rogue: 3 };
// third-caster (Eldritch Knight / Arcane Trickster) slots, levels 3-20: [1st, 2nd, 3rd, 4th]
var CSL_THIRD = [[2, 0, 0, 0], [3, 0, 0, 0], [3, 0, 0, 0], [3, 0, 0, 0], [4, 2, 0, 0], [4, 2, 0, 0], [4, 2, 0, 0], [4, 3, 0, 0], [4, 3, 0, 0], [4, 3, 0, 0],
  [4, 3, 2, 0], [4, 3, 2, 0], [4, 3, 2, 0], [4, 3, 3, 0], [4, 3, 3, 0], [4, 3, 3, 0], [4, 3, 3, 1], [4, 3, 3, 1]];
function cslNorm(s) { return String(s == null ? '' : s).toLowerCase().replace(/[\u2019\u2018]/g, "'").replace(/\s+/g, ' ').trim(); }
function cslCoreClass(name) {
  var t = cslNorm(name); if (!t) return null;
  for (var i = 0; i < CSL_CLASSES.length; i++) if (CSL_CLASSES[i].toLowerCase() === t) return CSL_CLASSES[i];
  return null;
}
/* "Wizard 3 (Evocation)" -> { cls, lvl, sub, multi } */
function cslParse(raw) {
  var s = String(raw == null ? '' : raw).trim();
  var out = { cls: '', lvl: '', sub: '', multi: false };
  if (!s) return out;
  var stripped = s.replace(/\([^)]*\)/g, ' ');
  var levels = stripped.match(/\b\d{1,2}\b/g) || [];
  if (/[\/|;+]|\band\b/i.test(stripped) && (levels.length > 1 || /[A-Za-z]\s*[\/|;+]\s*[A-Za-z]/.test(stripped)) || levels.length > 1) { out.multi = true; return out; }
  var subs = [], m, re = /\(([^)]*)\)/g;
  while ((m = re.exec(s))) if (m[1].trim()) subs.push(m[1].trim());
  out.sub = subs.join(', ');
  var body = s.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  var lm = /^(.*?)[\s,]*\b(\d{1,2})\b\s*(?:st|nd|rd|th)?\s*(?:level)?\s*$/i.exec(body);
  if (lm && +lm[2] >= 1 && +lm[2] <= 20) { out.cls = lm[1].replace(/[\s,]+$/, '').trim(); out.lvl = String(+lm[2]); }
  else {
    var fm = /^(?:level\s+)?(\d{1,2})\s+(.+)$/i.exec(body);
    if (fm && +fm[1] >= 1 && +fm[1] <= 20) { out.lvl = String(+fm[1]); out.cls = fm[2].trim(); }
    else out.cls = body;
  }
  out.cls = out.cls.replace(/^level\s+/i, '').trim();
  return out;
}
function cslFormat(cls, lvl, sub) {
  cls = String(cls || '').trim(); sub = String(sub || '').trim(); lvl = String(lvl || '').trim();
  var s = cls;
  if (lvl) s += (s ? ' ' : '') + lvl;
  if (sub) s += (s ? ' ' : '') + '(' + sub + ')';
  return s;
}
function cslUnlock(cls, r24) {
  var c = cslCoreClass(cls); if (!c) return null;
  return r24 ? 3 : CSL_UNLOCK_2014[c];
}
function cslTitle(k) {
  return String(k).replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); }).replace(/(?!^)\b(Of|The)\b/g, function (w) { return w.toLowerCase(); });
}
/* PHB subclass display names for a core class in the sheet's ruleset */
function cslSubList(cls, r24) {
  var B = bookRefs(), c = cslCoreClass(cls);
  if (!B || !c) return [];
  var m = B.data.SUBCLASSES[r24 ? '2024' : '2014'][c] || {};
  return Object.keys(m).sort(function (a, b) { return m[a] - m[b] || a.localeCompare(b); }).map(cslTitle);
}
/* which list entry a stored subclass text means ("Evocation" -> "School of Evocation"), or null */
function cslSubMatch(cls, sub, r24) {
  var list = cslSubList(cls, r24), t = cslNorm(sub), c = cslCoreClass(cls);
  if (!t || !list.length) return null;
  var i;
  for (i = 0; i < list.length; i++) if (cslNorm(list[i]) === t) return list[i];
  var B = bookRefs();
  for (i = 0; i < list.length; i++) {
    var words = cslNorm(list[i]).replace(/^(path of the|college of|school of|circle of the|circle of|way of the|way of|oath of the|oath of|warrior of the|warrior of|the)\s+/, '').replace(/\s+(domain|patron)$/, '');
    if (words === t) return list[i];
  }
  if (B && c) {
    var pg = null;
    try { pg = B.classRefs(c + ' 1 (' + sub + ')', r24); } catch (e) { pg = null; }
    if (pg && pg[0] && pg[0].subPage) {
      var mm = B.data.SUBCLASSES[r24 ? '2024' : '2014'][c];
      for (i = 0; i < list.length; i++) if (mm[cslNorm(list[i])] === pg[0].subPage) {
        // only accept when the text is a genuine alias / containment, not a loose guess
        var k = cslNorm(list[i]);
        if (k.indexOf(t) >= 0 || t.indexOf(k) >= 0 || /^(evoker|abjurer|diviner|illusionist)$/.test(k) || /sorcery$/.test(k)) return list[i];
      }
    }
  }
  return null;
}
/* =====================================================================
   v73: Subclass dropdowns (native select + Custom…) in Level up and Build a character,
   using the ruleset's subclass unlock level for every class.
   ===================================================================== */
/* SRD subclass of cls whose level features match a stored / picked subclass name, e.g.
   "School of Evocation" / "Evoker" -> "Evocation", "Life Domain" -> "Life", "Fiend Patron" -> "Fiend". */
function srdSubFor(cls, name, r24) {
  if (!cls || !cls.sub || !name) return null;
  var t = cslNorm(name), i, s;
  for (i = 0; i < cls.sub.length; i++) { s = cls.sub[i]; if (cslNorm(s.n) === t) return s; }
  for (i = 0; i < cls.sub.length; i++) { s = cls.sub[i]; if (t.indexOf(cslNorm(s.n)) >= 0) return s; }
  var want = cslSubMatch(cls.n, name, r24);
  if (want) for (i = 0; i < cls.sub.length; i++) {
    s = cls.sub[i];
    if (cslSubMatch(cls.n, s.n, r24) === want) return s;
  }
  return null;
}
/* Native <select> of the ruleset's PHB subclasses for cls + a Custom… text box.
   o = { id, cls, r24, value, placeholder, onchange(value) }  -> element (a .bgpick column) */
function subPickEl(o) {
  var list = o.cls ? cslSubList(o.cls, o.r24) : [];
  var val = String(o.value || '').trim();
  var matched = val && o.cls ? cslSubMatch(o.cls, val, o.r24) : null;
  var box = el('div', { class: 'bgpick subpick' });
  var selE = el('select', { id: o.id, 'aria-label': 'Subclass' });
  selE.append(el('option', { value: '', text: o.placeholder || 'Choose subclass\u2026' }));
  list.forEach(function (n) { selE.append(el('option', { value: n, text: n })); });
  selE.append(el('option', { value: '__custom', text: 'Custom\u2026' }));
  var isCustom = o.forceCustom || (!!val && !matched);
  selE.value = isCustom ? '__custom' : (matched ? matched : '');
  var cust = el('input', { type: 'text', id: o.id + '-custom', 'aria-label': 'Custom subclass', placeholder: 'Type a subclass', autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false' });
  cust.value = isCustom ? val : '';
  cust.hidden = !isCustom;
  selE.addEventListener('change', function () {
    var v = selE.value;
    if (v === '__custom') { cust.hidden = false; o.onchange(cust.value.replace(/[()]/g, '').trim(), true); var c2 = document.getElementById(o.id + '-custom'); if (c2) c2.focus(); return; }
    cust.hidden = true;
    o.onchange(v, false);
  });
  cust.addEventListener('input', function () { o.onchange(cust.value.replace(/[()]/g, '').trim(), true); });
  box.append(selE, cust);
  return box;
}
/* =====================================================================
   v74: book page numbers on non-SRD helper notes in Level up and Build a character.
   Always shown (helper text, not tied to the Settings > Playing Book Pages switches).
   ===================================================================== */
function v74Book(r24) { return r24 ? '2024 PHB' : '2014 PHB'; }
/* -> { subPage, classPage, cls } ; pages are null when unknown. Uses the exported BOOK_REFS.classRefs (subclassPage is internal). */
function v74SubRef(clsName, sub, r24) {
  var B = bookRefs(), core = cslCoreClass(clsName), out = { subPage: null, classPage: null, cls: core || String(clsName || '') };
  if (!B || !core) return out;
  try { var cr = B.classRefs(core + (sub ? ' 1 (' + String(sub).replace(/[()]/g, '') + ')' : ''), !!r24);
    if (cr && cr[0]) { if (typeof cr[0].page === 'number') out.classPage = cr[0].page; if (sub && typeof cr[0].subPage === 'number') out.subPage = cr[0].subPage; } } catch (e) {}
  return out;
}
function v74LuSubNote(name, to, clsName, r24) {
  var ref = v74SubRef(clsName, name, r24), head = 'Your ' + name + ' subclass gains a feature at level ' + to;
  if (ref.subPage != null) return head + ' (see ' + v74Book(r24) + ' p. ' + ref.subPage + '). Type it into Features & traits after applying.';
  if (ref.classPage != null) return head + '. It isn\u2019t in the SRD (see your subclass sourcebook; ' + ref.cls + ' is in ' + v74Book(r24) + ' p. ' + ref.classPage + '). Type it into Features & traits after applying.';
  return head + '. It isn\u2019t in the SRD, so type it into Features & traits after applying.';
}
/* Build a character: note for a picked non-SRD subclass ('' when blank or the SRD subclass) */
function v74BuildSubNote(clsObj, sub, r24) {
  var name = String(sub || '').trim();
  if (!clsObj || !name || srdSubFor(clsObj, name, r24)) return '';
  var ref = v74SubRef(clsObj.n, name, r24);
  if (ref.subPage != null) return name + ' isn\u2019t in the SRD \u2014 see ' + v74Book(r24) + ' p. ' + ref.subPage + ' to add its features to Features & traits.';
  if (ref.classPage != null) return name + ' isn\u2019t in the SRD \u2014 see your subclass sourcebook (' + ref.cls + ' is in ' + v74Book(r24) + ' p. ' + ref.classPage + ') and add its features to Features & traits.';
  return name + ' isn\u2019t in the SRD \u2014 add its features to Features & traits from your subclass sourcebook.';
}
/* Feat page note: '' when blank, unknown, or one of the SRD feats whose text the app already has */
function v74FeatNote(txt, r24, srdNames) {
  var B = bookRefs(), raw = String(txt || '').trim();
  if (!B || !raw) return '';
  var name = raw.split(/\n/)[0].replace(/\s*[.:;,\u2014].*$/, '').replace(/\s*\(.*$/, '').trim();
  if (!name) name = raw;
  var low = name.toLowerCase();
  if ((srdNames || []).some(function (n) { return String(n).toLowerCase() === low; })) return '';
  var pg = null;
  try { pg = B.featPage(name, !!r24); } catch (e) { pg = null; }
  if (typeof pg !== 'number') return '';
  return name + ': see ' + v74Book(r24) + ' p. ' + pg + '.';
}
function v74SetNote(id, text) {
  var n = document.getElementById(id);
  if (!n) return;
  n.textContent = text || '';
  n.hidden = !text;
}
/* =====================================================================
   v75: red book-page reminders right at Features & traits and Spells.
   Stored on the sheet as a JSON string in data.book_todos (a string, so Export / Import /
   Backup / Restore keep it like bookNotes). Never written into d.features or spell rows.
   ===================================================================== */
var BOOK_TODOS_KEY = 'book_todos';
function bookTodos(d) {
  var raw = d && d[BOOK_TODOS_KEY], arr = [];
  if (typeof raw !== 'string' || !raw) return [];
  try { arr = JSON.parse(raw); } catch (e) { return []; }
  if (!Array.isArray(arr)) return [];
  return arr.filter(function (t) { return t && (t.spot === 'features' || t.spot === 'spells') && typeof t.text === 'string' && t.text; });
}
function bookTodosWrite(d, list) {
  if (list && list.length) d[BOOK_TODOS_KEY] = JSON.stringify(list.map(function (t) { return { id: t.id, spot: t.spot, text: t.text }; }));
  else delete d[BOOK_TODOS_KEY];
}
function bookTodosAdd(d, add) {
  var list = bookTodos(d), seen = {};
  list.forEach(function (t) { seen[t.spot + '\n' + t.text] = true; });
  (add || []).forEach(function (t) {
    if (!t || !t.text) return;
    var k = t.spot + '\n' + t.text;
    if (seen[k]) return;
    seen[k] = true;
    list.push({ id: 'bt' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), spot: t.spot, text: t.text });
  });
  bookTodosWrite(d, list);
}
function bookTodoDismiss(sheetId, ids) {
  var cur = loadOne(sheetId); if (!cur || isLocked(cur)) return;
  bookTodosWrite(cur.data, bookTodos(cur.data).filter(function (t) { return ids.indexOf(t.id) < 0; }));
  save(cur);
  route();
}
function bookTodoBox(sheet, spot) {
  if (!sheet || sheet.type !== 'character') return null;
  var list = bookTodos(sheet.data).filter(function (t) { return t.spot === spot; });
  if (!list.length) return null;
  var locked = isLocked(sheet);
  var box = el('div', { class: 'booktodo', 'data-spot': spot, role: 'note', 'aria-label': 'Reminders to add from your book' });
  box.append(el('div', { class: 'booktodo-head' }, [el('b', { text: spot === 'features' ? 'Add from your book to Features & traits:' : 'Add from your book to Spells:' })]));
  var ul = el('ul', { class: 'booktodo-list' });
  list.forEach(function (t) {
    var btn = el('button', { type: 'button', class: 'booktodo-done', text: 'Done', 'aria-label': 'Done: ' + t.text, title: locked ? 'Unlock the sheet to clear this reminder' : 'Clear this reminder' });
    if (locked) { btn.disabled = true; btn.setAttribute('aria-disabled', 'true'); }
    else btn.addEventListener('click', function (e) { e.preventDefault(); bookTodoDismiss(sheet.id, [t.id]); });
    ul.append(el('li', { class: 'booktodo-item' }, [el('span', { class: 'booktodo-text', text: t.text }), btn]));
  });
  box.append(ul);
  if (list.length >= 2) {
    var all = el('button', { type: 'button', class: 'booktodo-done booktodo-all', text: 'Clear all' });
    if (locked) { all.disabled = true; all.setAttribute('aria-disabled', 'true'); }
    else all.addEventListener('click', function (e) { e.preventDefault(); bookTodoDismiss(sheet.id, list.map(function (t) { return t.id; })); });
    box.append(el('div', { class: 'booktodo-foot' }, [all]));
  }
  return box;
}
function bookTodoPaintTabs(sheet, tabsEl) {
  if (!tabsEl || !sheet || sheet.type !== 'character') return;
  var list = bookTodos(sheet.data);
  [['details', 'features'], ['spells', 'spells']].forEach(function (pair) {
    var b = tabsEl.querySelector('.tab[data-tab="' + pair[0] + '"]'); if (!b) return;
    var old = b.querySelector('.booktodo-pill'); if (old) old.remove();
    var n = list.filter(function (t) { return t.spot === pair[1]; }).length;
    if (n) b.append(el('span', { class: 'booktodo-pill', 'aria-label': n + ' reminder' + (n > 1 ? 's' : '') + ' to add from your book', text: String(n) }));
  });
}
/* page phrase helpers */
function v75PagePhrase(clsName, sub, r24, prep) {
  var ref = v74SubRef(clsName, sub, r24);
  if (ref.subPage != null) return { from: ' from ' + v74Book(r24) + ' p. ' + ref.subPage, paren: ' (' + v74Book(r24) + ' p. ' + ref.subPage + ')' };
  if (ref.classPage != null) return { from: ' (' + ref.cls + ': ' + v74Book(r24) + ' p. ' + ref.classPage + ')', paren: ' (' + ref.cls + ': ' + v74Book(r24) + ' p. ' + ref.classPage + ')', clsOnly: true };
  return { from: ' from your sourcebook', paren: ' (your sourcebook)' };
}
function v75ClassPage(clsName, r24) {
  var ref = v74SubRef(clsName, '', r24);
  return ref.classPage != null ? ' (' + v74Book(r24) + ' p. ' + ref.classPage + ')' : '';
}
function v75IsThird(clsName, sub) {
  var c = cslCoreClass(clsName);
  return (c === 'Fighter' && /eldritch knight/i.test(sub || '')) || (c === 'Rogue' && /arcane trickster/i.test(sub || ''));
}
var V75_BONUS_CLASSES = ['Cleric', 'Paladin', 'Druid', 'Warlock', 'Ranger', 'Sorcerer', 'Bard'];
// third-caster cantrips / spells known (or prepared, 2024) by character level 3..20
var V75_THIRD_CANTRIPS = [2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3];
var V75_THIRD_SPELLS = [3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13];
function v75ThirdGain(from, to) {
  if (to < 3) return false;
  if (from < 3) return true;
  return V75_THIRD_CANTRIPS[to - 3] > V75_THIRD_CANTRIPS[from - 3] || V75_THIRD_SPELLS[to - 3] > V75_THIRD_SPELLS[from - 3];
}
function v75FeatName(txt) {
  var raw = String(txt || '').trim();
  var name = raw.split(/\n/)[0].replace(/\s*[.:;,\u2014].*$/, '').replace(/\s*\(.*$/, '').trim();
  return name || raw;
}
function v75FeatTodo(txt, r24, srdNames) {
  var B = bookRefs(), name = v75FeatName(txt);
  if (!name) return null;
  var low = name.toLowerCase();
  if ((srdNames || []).some(function (n) { return String(n).toLowerCase() === low; })) return null;
  var pg = null;
  try { pg = B ? B.featPage(name, !!r24) : null; } catch (e) { pg = null; }
  return { spot: 'features', text: 'Add ' + name + ' feat from ' + (typeof pg === 'number' ? v74Book(r24) + ' p. ' + pg : 'your sourcebook') };
}
function v75SubTodos(out, clsName, sub, lvl, r24, isSrd) {
  if (!sub || isSrd) return;
  var pp = v75PagePhrase(clsName, sub, r24);
  out.push({ spot: 'features', text: 'Add your level ' + lvl + ' ' + sub + ' feature' + pp.from });
  var c = cslCoreClass(clsName);
  if (v75IsThird(clsName, sub)) out.push({ spot: 'spells', text: 'Add your ' + sub + ' cantrips & spells' + pp.from });
  else if (c && V75_BONUS_CLASSES.indexOf(c) >= 0) out.push({ spot: 'spells', text: 'Check ' + sub + ' bonus spells' + pp.from });
}
function cslSlotsFor(cls, lvl, sub, r24) {
  var c = cslCoreClass(cls), L = parseInt(lvl, 10);
  if (!c || !(L >= 1 && L <= 20)) return null;
  var out = [0, 0, 0, 0, 0, 0, 0, 0, 0], i;
  var third = (c === 'Fighter' && /eldritch knight/i.test(sub || '')) || (c === 'Rogue' && /arcane trickster/i.test(sub || ''));
  if (third) {
    if (L >= 3) for (i = 0; i < 4; i++) out[i] = CSL_THIRD[L - 3][i];
    return out;
  }
  if (!RULES) return undefined;   // rules not loaded yet
  var base = RULES.classes.filter(function (x) { return x.n === c; })[0];
  if (!base) return null;
  var ci = r24 && rules24() ? rules24().class2024(base) : base;
  var sc = ci.lv[L - 1] && ci.lv[L - 1].sc;
  if (sc) for (i = 1; i <= 9; i++) out[i - 1] = sc[i + 1] || 0;
  return out;
}
function cslReadSlots(d) { var o = []; for (var i = 1; i <= 9; i++) { var v = num(d['slots_' + i + '_total']); o.push(isFinite(v) ? v : 0); } return o; }
function cslSameSlots(a, b) { if (!a || !b) return false; for (var i = 0; i < 9; i++) if ((a[i] || 0) !== (b[i] || 0)) return false; return true; }
function cslWriteSlots(sheet, slots) {
  var d = sheet.data;
  for (var i = 1; i <= 9; i++) {
    var v = slots[i - 1] || 0;
    setVal(sheet, 'slots_' + i + '_total', v ? String(v) : '');
    var e = num(d['slots_' + i + '_expended']);
    if (isFinite(e) && e > v) setVal(sheet, 'slots_' + i + '_expended', v ? String(v) : '');
  }
}
function cslHdParts(v) { var m = /^\s*(\d+)\s*d\s*(\d+)\s*$/i.exec(String(v == null ? '' : v)); return m ? { n: +m[1], die: +m[2] } : null; }
/* Apply a change made in the Class / Subclass / Level fields. prev = parsed state before the change. */
function cslApply(sheet, next, prev, opts) {
  opts = opts || {};
  var d = sheet.data, r24 = is2024Sheet(sheet);
  if (isLocked(sheet)) return;
  var before = { prof: profOf(d), slots: cslReadSlots(d), hdT: String(d.hd_total == null ? '' : d.hd_total), hdC: String(d.hd_current == null ? '' : d.hd_current) };
  var prevCore = cslCoreClass(prev.cls), nextCore = cslCoreClass(next.cls);
  d.class_level = cslFormat(next.cls, next.lvl, next.sub);
  touch(sheet);
  var L = parseInt(next.lvl, 10), PL = parseInt(prev.lvl, 10);
  // hit dice: only when the stored dice look automatic (empty, or count = old level with the old class's die)
  if (L >= 1 && L <= 20 && nextCore) {
    var newHd = L + 'd' + CSL_HD[nextCore], tp = cslHdParts(before.hdT), cp = cslHdParts(before.hdC);
    var autoT = !before.hdT.trim() || (tp && (!PL || tp.n === PL) && (!prevCore || tp.die === CSL_HD[prevCore]));
    if (autoT && before.hdT !== newHd) {
      setVal(sheet, 'hd_total', newHd);
      var autoC = !before.hdC.trim() || before.hdC.trim() === before.hdT.trim() || (cp && tp && cp.n === tp.n && cp.die === tp.die);
      if (autoC) setVal(sheet, 'hd_current', newHd);
      else if (cp && cp.die !== CSL_HD[nextCore]) setVal(sheet, 'hd_current', Math.min(cp.n, L) + 'd' + CSL_HD[nextCore]);
    }
  }
  // spellcasting class / ability text, only when it named the old class
  if (prevCore !== nextCore || cslNorm(prev.cls) !== cslNorm(next.cls)) {
    var spc = String(d.spell_class || '').trim();
    if (spc && cslNorm(spc) === cslNorm(prev.cls)) {
      setVal(sheet, 'spell_class', nextCore && CSL_CAST[nextCore] ? nextCore : (nextCore ? '' : next.cls));
      var spa = String(d.spell_ability || '').trim(), oldAb = prevCore ? CSL_CAST[prevCore] : null;
      if (spa && oldAb && AB_NAMES[oldAb].test(spa)) setVal(sheet, 'spell_ability', nextCore && CSL_CAST[nextCore] ? CSL_CAST_NAME[CSL_CAST[nextCore]] : '');
    }
  }
  // proficiency + derived numbers when Auto-math is off (Auto-math recalculates by itself)
  var newProf = L >= 1 ? Math.ceil(L / 4) + 1 : before.prof;
  if (!ST.auto && L >= 1 && newProf !== before.prof && same(d.prof_bonus, sgn(before.prof))) {
    var pbD = newProf - before.prof, n = function (v) { var x = num(v); return isFinite(x) ? x : null; };
    var bump = function (key, delta) { if (!delta) return; var v = n(d[key]); if (v != null) setVal(sheet, key, sgn(v + delta)); };
    setVal(sheet, 'prof_bonus', sgn(newProf));
    ABIL.forEach(function (a) { bump('save_' + a[0] + '_v', d['save_' + a[0] + '_p'] ? pbD : 0); });
    SKILLS.forEach(function (s) { bump('skill_' + s[0] + '_v', d['skill_' + s[0] + '_p'] ? pbD : 0); });
    if (r24 && (sheetHasAlert(d) || sheetIsHarengon(d))) bump('initiative', pbD);
    bump('passive_perception', d['skill_perception_p'] ? pbD : 0);
    var ca = castAbility(d);
    if (ca) { var dc = n(d.spell_dc); if (dc != null) setVal(sheet, 'spell_dc', String(dc + pbD)); bump('spell_attack', pbD); }
    for (var ai = 1; ai <= 6; ai++) {
      var ab = num(d['attack_' + ai + '_bonus']);
      if (!isFinite(ab)) continue;
      var hit = ['str', 'dex'].some(function (k) { return ab === abilMod(d, k) + before.prof; });
      if (hit) setVal(sheet, 'attack_' + ai + '_bonus', sgn(ab + pbD));
    }
  }
  recalc(sheet);
  // spell slots: update when they are empty or still match the old class / level / subclass table
  var finish = function () {
    var ns = cslSlotsFor(next.cls, next.lvl || '1', next.sub, r24);
    var prevSlots = cslSlotsFor(prev.cls, prev.lvl || '1', prev.sub, r24);
    if (ns === undefined || ns === null) { touch(sheet); if (opts.rerender) cslRefresh(sheet, opts.focus); return; }
    var cur = cslReadSlots(d);
    var empty = cur.every(function (x) { return !x; });
    var wasAuto = prevSlots && prevSlots !== undefined && cslSameSlots(cur, prevSlots);
    if ((empty || wasAuto) && !cslSameSlots(cur, ns)) cslWriteSlots(sheet, ns);
    touch(sheet);   // persist hit dice / proficiency / slot changes before any re-render reloads the sheet
    if (opts.rerender) cslRefresh(sheet, opts.focus);
  };
  if (!RULES) loadRules().then(finish, function () { touch(sheet); if (opts.rerender) cslRefresh(sheet, opts.focus); });
  else finish();
}
function cslRefresh(sheet, focusId) {
  var row = document.getElementById('csl-row');
  if (!row || !row.isConnected) return;
  var fresh = loadOne(sheet.id) || sheet;
  sheet.data = fresh.data;
  var neu = cslField(sheet);
  row.replaceWith(neu);
  var panel = neu.closest('.panel');
  if (panel && isLocked(sheet)) applySheetLock(panel);
  if (focusId) { var f = document.getElementById(focusId); if (f && !f.hidden) { f.focus(); if (f.setSelectionRange && f.value) try { f.setSelectionRange(f.value.length, f.value.length); } catch (e) {} } }
}
function cslField(sheet) {
  var d = sheet.data, r24 = is2024Sheet(sheet), p = cslParse(d.class_level);
  var row = el('div', { class: 'f full cslrow', id: 'csl-row' });
  if (p.multi) {
    var inp = textInput(sheet, 'class_level', 'text', 'Class & level');
    inp.id = 'csl-multi';
    row.append(el('div', { class: 'f full' }, [el('label', {}, [el('span', { class: 'lbl', text: 'Class & level' }, [bookBadgeFor(sheet, 'class_level')]), inp]),
      el('p', { class: 'cslnote', id: 'csl-multi-note', text: 'Multiclass: kept as one line so nothing is lost. Write a single class with its level to use the separate Class, Subclass and Level fields.' })]));
    return row;
  }
  var state = { cls: p.cls, lvl: p.lvl, sub: p.sub };
  var core = cslCoreClass(p.cls);
  function commit(next, o) { var prev = cslParse(d.class_level); cslApply(sheet, next, prev, o); }

  // ---- Class
  var clsSel = el('select', { id: 'csl-class', 'aria-label': 'Class' });
  clsSel.append(el('option', { value: '', text: 'Choose class\u2026' }));
  CSL_CLASSES.forEach(function (c) { clsSel.append(el('option', { value: c, text: c })); });
  clsSel.append(el('option', { value: '__custom', text: 'Custom\u2026' }));
  clsSel.value = core ? core : (p.cls ? '__custom' : '');
  var clsCustom = el('input', { type: 'text', id: 'csl-class-custom', 'aria-label': 'Custom class', placeholder: 'Type a class', autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false' });
  clsCustom.value = core ? '' : p.cls;
  clsCustom.hidden = clsSel.value !== '__custom';
  clsSel.addEventListener('change', function () {
    if (isLocked(sheet) || clsSel.disabled) return;
    var v = clsSel.value, prev = cslParse(d.class_level);
    if (v === '__custom') {
      clsCustom.hidden = false; clsCustom.value = cslCoreClass(prev.cls) ? '' : prev.cls;
      if (cslCoreClass(prev.cls) || !prev.cls) { /* keep stored value until typed */ }
      clsCustom.focus();
      return;
    }
    var nextCls = v;
    var lvl = prev.lvl || (nextCls ? '1' : '');
    var sub = cslNorm(nextCls) === cslNorm(prev.cls) ? prev.sub : '';
    commit({ cls: nextCls, lvl: nextCls ? lvl : prev.lvl, sub: nextCls ? sub : '' }, { rerender: true });
  });
  clsCustom.addEventListener('input', function () {
    if (isLocked(sheet) || clsCustom.readOnly) return;
    var prev = cslParse(d.class_level);
    var wasCore = !!cslCoreClass(prev.cls);
    commit({ cls: clsCustom.value, lvl: prev.lvl || (clsCustom.value.trim() ? '1' : ''), sub: wasCore ? '' : prev.sub }, {});
    cslPaintBadges(sheet);
  });
  clsCustom.addEventListener('change', function () { if (!isLocked(sheet)) cslRefresh(sheet); });

  // ---- Level
  var lvlSel = el('select', { id: 'csl-level', 'aria-label': 'Level' });
  lvlSel.append(el('option', { value: '', text: '\u2014' }));
  for (var i = 1; i <= 20; i++) lvlSel.append(el('option', { value: String(i), text: String(i) }));
  lvlSel.value = p.lvl || '';
  lvlSel.addEventListener('change', function () {
    if (isLocked(sheet) || lvlSel.disabled) return;
    var prev = cslParse(d.class_level);
    commit({ cls: prev.cls, lvl: lvlSel.value, sub: prev.sub }, { rerender: true });
  });

  // ---- Subclass
  var subs = core ? cslSubList(core, r24) : [];
  var matched = core && p.sub ? cslSubMatch(core, p.sub, r24) : null;
  var subSel = el('select', { id: 'csl-sub', 'aria-label': 'Subclass' });
  var unlock = cslUnlock(p.cls, r24), L = parseInt(p.lvl, 10) || 1;
  var ph = unlock && L < unlock ? 'Unlocks at level ' + unlock + ' (optional)' : (core ? 'Choose subclass\u2026' : (p.cls ? 'Custom subclass\u2026' : 'Choose subclass\u2026'));
  subSel.append(el('option', { value: '', text: ph }));
  subs.forEach(function (s) { subSel.append(el('option', { value: s, text: s })); });
  subSel.append(el('option', { value: '__custom', text: 'Custom\u2026' }));
  var isCustomSub = !!p.sub && !matched;
  subSel.value = matched ? matched : (isCustomSub ? '__custom' : '');
  var subCustom = el('input', { type: 'text', id: 'csl-sub-custom', 'aria-label': 'Custom subclass', placeholder: 'Type a subclass', autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false' });
  subCustom.value = isCustomSub ? p.sub : '';
  subCustom.hidden = !(isCustomSub || (!core && subSel.value === '__custom'));
  if (!core && !p.sub) subCustom.hidden = true;
  subSel.addEventListener('change', function () {
    if (isLocked(sheet) || subSel.disabled) return;
    var v = subSel.value, prev = cslParse(d.class_level);
    if (v === '__custom') {
      subCustom.hidden = false;
      if (cslSubMatch(prev.cls, prev.sub, r24) || !prev.sub) subCustom.value = '';
      subCustom.focus();
      return;
    }
    commit({ cls: prev.cls, lvl: prev.lvl, sub: v }, { rerender: true });
  });
  subCustom.addEventListener('input', function () {
    if (isLocked(sheet) || subCustom.readOnly) return;
    var prev = cslParse(d.class_level);
    commit({ cls: prev.cls, lvl: prev.lvl, sub: subCustom.value.replace(/[()]/g, '') }, {});
    cslPaintBadges(sheet);
  });
  subCustom.addEventListener('change', function () { if (!isLocked(sheet)) cslRefresh(sheet); });

  var clsBadge = bookSplitBadge(sheet, 'class'), subBadge = bookSplitBadge(sheet, 'sub');
  row.append(
    el('div', { class: 'f csl-class' }, [el('label', {}, [el('span', { class: 'lbl', text: 'Class' }, clsBadge ? [clsBadge] : null), el('div', { class: 'bgpick' }, [clsSel, clsCustom])])]),
    el('div', { class: 'f csl-sub' }, [el('label', {}, [el('span', { class: 'lbl', text: 'Subclass' }, subBadge ? [subBadge] : null), el('div', { class: 'bgpick' }, [subSel, subCustom])])]),
    el('div', { class: 'f csl-level' }, [el('label', {}, [el('span', { class: 'lbl', text: 'Level' }), lvlSel])])
  );
  return row;
}
function bookSplitBadge(sheet, which) {
  if (!bookBadgesOn() || sheet.type !== 'character') return null;
  var B = bookRefs(); if (!B) return null;
  var r24 = is2024Sheet(sheet), bk = r24 ? 'PHB24' : 'PHB', ab = B.abbr(bk);
  var cs = B.classRefs(sheet.data.class_level, r24);
  if (!cs.length) return null;
  var c = cs[0];
  if (which === 'class') return bookBadgeEl(ab + ' p. ' + c.page, c.cls + ': ' + B.bookName(bk) + ', page ' + c.page, sheet, 'book-badge-class');
  if (!c.sub) return null;
  return bookBadgeEl(c.subPage ? ab + ' p. ' + c.subPage : 'Custom', c.subPage ? c.sub + ': ' + B.bookName(bk) + ', page ' + c.subPage : c.sub + ': not in the ' + B.bookName(bk) + ' subclass list', sheet, 'book-badge-subclass');
}
function cslPaintBadges(sheet) {
  var row = document.getElementById('csl-row'); if (!row) return;
  [['.csl-class', 'class'], ['.csl-sub', 'sub']].forEach(function (pair) {
    var lab = row.querySelector(pair[0] + ' .lbl'); if (!lab) return;
    var old = lab.querySelector('.book-page-badge'); if (old) old.remove();
    var b = bookSplitBadge(sheet, pair[1]); if (b) lab.append(b);
  });
}

function field(sheet, it) {
  var cls = 'f' + (it.w === 'full' ? ' full' : '') + (it.big ? ' big' : '');
  if (it.t === 'area') {
    var ta = el('textarea', { rows: it.rows || 3, autocapitalize: 'sentences', 'aria-label': it.l });
    bindText(sheet, it.k, ta);
    var fb = it.k === 'features' && sheet.type === 'character' ? bookFeatBadges(sheet) : null;
    var fnode = el('div', { class: cls }, [el('label', {}, [el('span', { class: 'lbl', text: it.l }), ta])].concat(fb ? [fb] : []));
    var ftodo = it.k === 'features' && sheet.type === 'character' ? bookTodoBox(sheet, 'features') : null;   // v75
    return ftodo ? el('div', { class: 'booktodo-wrap full' }, [ftodo, fnode]) : fnode;
  }
  if (it.k === 'class_level' && sheet.type === 'character') return cslField(sheet);   // v71: separate Class, Subclass and Level
  if (it.k === 'background' && sheet.type === 'character') return el('div', { class: cls }, [el('label', {}, [el('span', { class: 'lbl', text: it.l }, [bookBadgeFor(sheet, 'background')]), bgField(sheet)])]);
  if (it.k === 'type' && sheet.type === 'familiar') return famSheetTypeField(sheet, it);
  var ctr = it.t !== 'text' ? ' ctr' : '';
  var lbl = (it.k === 'inspiration' && is2024Sheet(sheet)) ? 'Heroic Inspiration' : it.l;
  var inner = textInput(sheet, it.k, it.t, lbl);
  if (ST.dice && (it.k === 'initiative' || it.k === 'spell_attack')) {
    inner = el('div', { class: 'inw' }, [inner, rollBtn(lbl, function () {
      if (it.k === 'initiative') rollPrompt('Initiative', initMod(sheet.data)); else rollPrompt('Spell attack', spellAtkMod(sheet.data));
    })]);
  }
  var bb = sheet.type === 'character' && (it.k === 'race' || it.k === 'class_level') ? bookBadgeFor(sheet, it.k) : null;
  var raceNode = el('div', { class: cls + ctr }, [el('label', {}, [el('span', { class: 'lbl', text: lbl }, bb ? [bb] : null), inner])]);
  if (it.k === 'race' && sheet.type === 'character' && monsterHeroesOn()) {   // v86: Monster drop-down above Race
    return el('div', { class: 'monsterhero-wrap' }, [monsterHeroPicker(sheet), raceNode]);
  }
  return raceNode;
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
  var box = el('div'), dz = ST.dice ? ' dice' : '', r24 = is2024Sheet(sheet);
  box.append(el('div', { class: 'atk hd' + dz }, [el('span', { text: 'Name' }), el('span', { text: 'Atk bonus' }), el('span', { text: 'Damage / type' }), dz ? el('span') : null]));
  for (var i = 1; i <= n; i++) (function (i) {
    var nameInp = textInput(sheet, 'attack_' + i + '_name', 'text', 'Attack ' + i + ' name');
    box.append(el('div', { class: 'atk' + dz }, [
      nameInp,
      textInput(sheet, 'attack_' + i + '_bonus', 'num', 'Attack ' + i + ' bonus'),
      textInput(sheet, 'attack_' + i + '_damage', 'text', 'Attack ' + i + ' damage and type'),
      dz ? rollBtn('attack ' + i, function () {
        var d = sheet.data, b = num(d['attack_' + i + '_bonus']);
        rollPrompt((String(d['attack_' + i + '_name'] || '').trim() || 'Attack ' + i) + ' attack', isFinite(b) ? b : 0, { damage: d['attack_' + i + '_damage'] });
      }) : null
    ]));
    if (r24) {
      var wmRow = el('div', { class: 'wm-atk-row', id: 'atk-wm-' + i, hidden: true });
      function paintWm() {
        var m = findWeaponMastery(sheet, sheet.data['attack_' + i + '_name']);
        if (!m) { wmRow.hidden = true; wmRow.replaceChildren(); return; }
        wmRow.hidden = false;
        wmRow.replaceChildren(
          el('span', { class: 'wm-pill', 'data-mastery': m.prop, title: m.prop + (m.desc ? ': ' + m.desc : ''), text: 'Mastery: ' + m.prop }),
          m.desc ? el('span', { class: 'wm-atk-desc', text: m.desc }) : null
        );
      }
      paintWm();
      nameInp.addEventListener('input', paintWm);
      box.append(wmRow);
    }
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
/* =====================================================================
   v18: searchable spell combo boxes on the Spells tab (2014 Player's Handbook spell lists).
   Data: assets/phb-spells.json holds names, levels, schools, concentration/ritual flags and class lists only.
   ===================================================================== */
var PHB_SPELLS = null, phbP = null;
function loadPhbSpells() {
  if (PHB_SPELLS) return Promise.resolve(PHB_SPELLS);
  if (!phbP) phbP = fetch('assets/phb-spells.json').then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (j) { PHB_SPELLS = j.spells; return PHB_SPELLS; }).catch(function (e) { phbP = null; throw e; });
  return phbP;
}
var SPELL_CLASS_ONLY_KEY = 'cs-spell-class-only';
function spellClassOnly() { try { return localStorage.getItem(SPELL_CLASS_ONLY_KEY) === '1'; } catch (e) { return false; } }
function setSpellClassOnly(v) { try { localStorage.setItem(SPELL_CLASS_ONLY_KEY, v ? '1' : '0'); } catch (e) { /* ignore */ } }
var SPELL_CLASSES = ['Bard', 'Cleric', 'Druid', 'Paladin', 'Ranger', 'Sorcerer', 'Warlock', 'Wizard'];
function sheetSpellClass(d) {
  var txt = String(d.spell_class || '') + ' ' + String(d.class_level || '');
  for (var i = 0; i < SPELL_CLASSES.length; i++) if (new RegExp('\\b' + SPELL_CLASSES[i] + '\\b', 'i').test(txt)) {
    // prefer the spellcasting class field when it names a class
    if (d.spell_class && new RegExp('\\b' + SPELL_CLASSES[i] + '\\b', 'i').test(String(d.spell_class))) return SPELL_CLASSES[i];
  }
  for (var j = 0; j < SPELL_CLASSES.length; j++) if (new RegExp('\\b' + SPELL_CLASSES[j] + '\\b', 'i').test(txt)) return SPELL_CLASSES[j];
  return '';
}
function spellComboNorm(s) { return String(s || '').toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ').trim(); }
var spellPopEl = null, spellPopFor = null;
function closeSpellPop() { if (spellPopEl) { spellPopEl.remove(); spellPopEl = null; spellPopFor = null; } }
document.addEventListener('pointerdown', function (e) {
  if (spellPopEl && !spellPopEl.contains(e.target) && !(spellPopFor && spellPopFor.contains(e.target))) closeSpellPop();
}, true);
window.addEventListener('resize', function () { if (spellPopEl) positionSpellPop(); });
window.addEventListener('scroll', function () { if (spellPopEl) positionSpellPop(); }, true);
function positionSpellPop() {
  if (!spellPopEl || !spellPopFor) return;
  var r = spellPopFor.getBoundingClientRect(), vh = window.innerHeight;
  var below = vh - r.bottom - 8, above = r.top - 8;
  spellPopEl.style.left = Math.max(6, Math.min(r.left, window.innerWidth - r.width - 6)) + 'px';
  spellPopEl.style.width = r.width + 'px';
  if (below >= 180 || below >= above) { spellPopEl.style.top = (r.bottom + 2) + 'px'; spellPopEl.style.bottom = 'auto'; spellPopEl.style.maxHeight = Math.max(120, Math.min(320, below)) + 'px'; }
  else { spellPopEl.style.bottom = (vh - r.top + 2) + 'px'; spellPopEl.style.top = 'auto'; spellPopEl.style.maxHeight = Math.max(120, Math.min(320, above)) + 'px'; }
}
function openSpellPop(sheet, inp, level, filterText) {
  closeSpellPop();
  if (comboLocked(sheet, inp)) return;
  var pop = el('div', { class: 'sppop', role: 'listbox', id: 'spell-pop' });
  spellPopEl = pop; spellPopFor = inp.parentNode;
  document.body.append(pop);
  pop.append(el('div', { class: 'sppopmsg', text: 'Loading spells\u2026' }));
  positionSpellPop();
  loadPhbSpells().then(function (all) {
    if (spellPopEl !== pop) return;
    var list = is2024Sheet(sheet) && spells24() ? spells24().overlayPhbList(all) : all;
    renderSpellPop(sheet, inp, level, filterText, list);
  }, function () {
    if (spellPopEl !== pop) return;
    pop.replaceChildren(el('div', { class: 'sppopmsg', text: 'Spell list unavailable offline until it has been loaded once. You can still type any name.' }));
  });
}
function renderSpellPop(sheet, inp, level, filterText, all) {
  var pop = spellPopEl; if (!pop) return;
  var cls = sheetSpellClass(sheet.data), only = spellClassOnly() && !!cls;
  var q = spellComboNorm(filterText);
  var list = all.filter(function (s) { return s.l === level && (!only || s.cl.indexOf(cls) >= 0); });
  if (q) {
    var starts = list.filter(function (s) { return spellComboNorm(s.n).indexOf(q) === 0; });
    var has = list.filter(function (s) { return spellComboNorm(s.n).indexOf(q) > 0; });
    list = starts.concat(has);
  }
  var kids = [];
  if (only) kids.push(el('div', { class: 'sppopnote', text: cls + ' spells only' }));
  if (!list.length) kids.push(el('div', { class: 'sppopmsg', text: q ? 'No match. Your typed name is kept as is.' : 'No spells to show.' }));
  list.forEach(function (s) {
    var marks = (s.c ? 'C' : '') + (s.r ? 'R' : '');
    var b = el('button', { type: 'button', class: 'spopt', role: 'option', 'data-name': s.n }, [
      el('span', { class: 'spoptn', text: s.n }),
      el('span', { class: 'spopti', text: s.s + (marks ? ' \u00B7 ' + marks.split('').join(' ') : '') })]);
    b.addEventListener('pointerdown', function (e) { e.preventDefault(); });
    b.addEventListener('click', function () { if (comboLocked(sheet, inp)) { closeSpellPop(); return; } inp.value = s.n; inp.dispatchEvent(new Event('input', { bubbles: true })); closeSpellPop(); inp.focus(); });
    kids.push(b);
  });
  pop.replaceChildren.apply(pop, kids);
  positionSpellPop();
}
/* v19: a locked sheet must not open the list or change a spell through it. */
function comboLocked(sheet, inp) { return isLocked(sheet) || !!(inp && (inp.readOnly || inp.disabled)); }
function attachSpellCombo(sheet, inp, wrap, level) {
  var typed = false;
  var btn = el('button', { type: 'button', class: 'spdrop', tabindex: '-1', 'aria-label': 'Show ' + (level ? 'level ' + level + ' spells' : 'cantrips'), text: '\u25BE' });
  btn.addEventListener('pointerdown', function (e) { e.preventDefault(); });
  btn.addEventListener('click', function () {
    if (comboLocked(sheet, inp)) { closeSpellPop(); return; }
    if (spellPopEl && spellPopFor === wrap) { closeSpellPop(); return; }
    typed = false; inp.focus(); openSpellPop(sheet, inp, level, '');
  });
  inp.setAttribute('role', 'combobox'); inp.setAttribute('aria-autocomplete', 'list'); inp.setAttribute('aria-expanded', 'false');
  inp.addEventListener('focus', function () { if (comboLocked(sheet, inp)) return; typed = false; openSpellPop(sheet, inp, level, ''); inp.setAttribute('aria-expanded', 'true'); });
  inp.addEventListener('click', function () { if (comboLocked(sheet, inp)) return; if (!(spellPopEl && spellPopFor === wrap)) { typed = false; openSpellPop(sheet, inp, level, ''); inp.setAttribute('aria-expanded', 'true'); } });
  inp.addEventListener('input', function () { if (comboLocked(sheet, inp)) { closeSpellPop(); return; } typed = true; if (spellPopEl && spellPopFor === wrap && PHB_SPELLS) renderSpellPop(sheet, inp, level, inp.value, is2024Sheet(sheet) && spells24() ? spells24().overlayPhbList(PHB_SPELLS) : PHB_SPELLS); else if (!spellPopEl) openSpellPop(sheet, inp, level, inp.value); });
  inp.addEventListener('blur', function () { inp.setAttribute('aria-expanded', 'false'); setTimeout(function () { if (spellPopFor === wrap && document.activeElement !== inp) closeSpellPop(); }, 150); });
  inp.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSpellPop(); });
  wrap.append(btn);
}
function spellClassToggle(sheet) {
  var c = el('input', { type: 'checkbox', class: 'switch', id: 'spell-class-only', role: 'switch', 'aria-label': "Only my class's spells" });
  c.checked = spellClassOnly();
  c.addEventListener('change', function () { setSpellClassOnly(c.checked); closeSpellPop(); });
  var cls = sheetSpellClass(sheet.data);
  return el('div', { class: 'spcltoggle' }, [
    el('label', { class: 'swrow' }, [el('span', { class: 'swt' }, [el('b', { text: "Only my class's spells" }), el('small', { text: cls ? 'Limits the spell drop-downs to the ' + cls + ' spell list. Off shows every spell.' : 'Limits the spell drop-downs to your class list. This class has no spell list here, so every spell is shown.' })]), c])]);
}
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
      var wrap = el('div', { class: 'spcombo' }, [inp]); attachSpellCombo(sheet, inp, wrap, it.n);
      var spb = bookSpellBadge(sheet, inp, it.n);
      kids.push(wrap);
      if (spb) kids.push(spb);
      kids.push(el('button', { type: 'button', class: 'spinfo', 'aria-label': 'Spell details: ' + (it.n ? 'level ' + it.n + ' spell ' : 'cantrip ') + (i + 1), text: 'i',
        onclick: function () { if (String(rows[i] || '').trim()) showSpell(rows[i], is2024Sheet(sheet)); else toast('Type a spell name first.'); } }), el('button', { type: 'button', class: 'sprm', 'aria-label': 'Remove ' + (it.n ? 'level ' + it.n + ' spell ' : 'cantrip ') + (i + 1), text: '×', onclick: function () { removeRow(i); } }));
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
          artBtn(),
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
        el('div', { class: 'pbtns' }, [el('button', { type: 'button', class: 'btn small', id: 'portrait-choose', text: 'Choose photo', onclick: function () { file.click(); } }), artBtn()]),
        el('p', { class: 'phint', text: 'Pick a photo from your library or take one. It is shrunk to fit and stored on this device.' })
      );
    }
  }
  function applyPhoto(promise) {
    thumb.classList.add('busy');
    promise.then(function (url) {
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
  }
  file.addEventListener('change', function () {
    var f = file.files && file.files[0];
    file.value = '';
    if (!f) return;
    applyPhoto(compressPhoto(f));
  });
  function artBtn() {
    return ST.art ? el('button', { type: 'button', class: 'btn alt small', id: 'portrait-art', text: 'Create art from description', onclick: function () { artDialog(sheet, function (f) { applyPhoto(compressPhoto(f)); }); } }) : null;
  }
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
    case 'mini': return miniControl(sheet);
    case 'famspirit': return famSheetSpiritRow(sheet);
    case 'spellrows': return spellRows(sheet, it);
    case 'conditions': return conditionsBlock(sheet);
    default: return field(sheet, it);
  }
}
function renderBlock(sheet, blk) {
  var body = el('div', { class: 'body' });
  var grid = el('div', { class: 'grid' });
  var simple = blk.items.every(function (it) { return ['text', 'num', 'snum', 'area', 'famspirit'].indexOf(it.t) >= 0; });   // v32: the Spirit row keeps the familiar block in its usual grid layout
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

/* v20: "New character" opens a chooser (blank sheet / step by step / quick character),
   honouring the Builder and Quick character switches. With both off it makes a blank sheet directly. */
/* v62: the New character / New familiar choosers carry a default-visible 2014 | 2024 switch (default 2014),
   so a Blank sheet can be locked to 2024. Build / Quick opened from a 2024 chooser start in 2024. */
var NEW_CHAR_RS = '2014', NEW_FAM_RS = '2014';
function newBlankCharacter(ruleset) { var s = createSheet('character'); if (!s) return; if (ruleset === '2024') { s.ruleset = '2024'; save(s); } go('#/sheet/' + s.id); }
function newChoice(id, icon, title, sub, fn) {
  return el('button', { type: 'button', class: 'newopt', id: id, onclick: function () { closeModal(); fn(); } }, [
    el('span', { class: 'newoptic', 'aria-hidden': 'true', text: icon }),
    el('span', { class: 'newoptt' }, [el('b', { text: title }), el('small', { text: sub })])
  ]);
}
function newCharacterStart(keep) {
  if (!ST.build && !ST.quick) { NEW_CHAR_RS = '2014'; newBlankCharacter(); return; }
  if (keep !== true) NEW_CHAR_RS = '2014';
  var rs = NEW_CHAR_RS === '2024' ? '2024' : '2014';
  var kids = [rulesetSwitchEl('nc-rules', rs, function (m) { NEW_CHAR_RS = m; newCharacterStart(true); }, 'Locked to this character once created. Blank sheets use the ruleset picked here.')];
  kids.push(newChoice('new-blank', '\uD83D\uDCC4', 'Blank sheet', 'Start from an empty character sheet and fill it in yourself.', function () { newBlankCharacter(rs); }));
  if (ST.build) kids.push(newChoice('build-character', '\u2728', 'Step by step', 'Choose race, class, background and more, one step at a time.', function () { BLD = null; if (rs === '2024') { BLD = newBuild(); bSwitchRuleset('2024'); } go('#/build'); }));
  if (ST.quick) kids.push(newChoice('quick-character', '\uD83C\uDFB2', 'Quick character', 'Pick a level and get a ready-to-play character.', function () { if (rs === '2024') QC_LAST.ruleset = '2024'; quickCharacter(); }));
  kids.push(el('button', { type: 'button', class: 'btn alt', id: 'new-cancel', text: 'Cancel', onclick: closeModal }));
  openModal('New character', kids);
  if (modalEl) modalEl.classList.add('newchoose');
}
function viewList() {
  closeNotesEditor();
  migrateAllNotes();
  statusEl = null;
  document.title = 'Character Sheets';
  var sheets = loadAll();
  var home = el('div', { class: 'home' });
  home.append(el('div', { class: 'newrow' }, [
    el('button', { class: 'btn', id: 'new-character', text: '+ New character', onclick: newCharacterStart }),
    el('button', { class: 'btn alt', id: 'new-familiar', text: '+ New familiar', onclick: function () { newFamiliarStart(''); } })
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
        el('div', { class: 't' }, [isLocked(s) ? lockGlyph(true, 'lockglyph cardlock') : null, sheetName(s)]),
        el('div', { class: 'm' }, [el('span', { class: 'badge', text: t.label }), isMonsterHero(s) ? el('span', { class: 'badge rulesetmonster', text: 'Custom (Monster)' }) : is2024Sheet(s) ? el('span', { class: 'badge ruleset2024', text: '2024' }) : null, sum]),
        famHomeTag(s),
        el('div', { class: 'm', text: 'Edited ' + fmtDate(s.updated) })
      ]),
      el('div', { class: 'acts' }, [
        el('button', { class: 'btn alt small dup', text: 'Duplicate', onclick: function () { duplicate(s); } }),
        el('button', { class: 'btn alt small cardnotes' + (charNotes(s).trim() ? ' hasnotes' : ''), 'aria-label': 'Notes for ' + sheetName(s), onclick: function () { openNotesEditor(s); } }, [
          el('span', { 'aria-hidden': 'true', text: '\uD83D\uDCDD' }), ' Notes', charNotes(s).trim() ? el('span', { class: 'notesdot', 'aria-hidden': 'true', title: 'Has notes' }) : null]),
        el('button', { class: 'btn danger small del', text: 'Delete', onclick: function () { remove(s); } })
      ]),
      tableCardControls(s)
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
  home.append(el('p', { class: 'appver', id: 'app-version', text: 'Version ' + APP_VERSION }));
  home.append(el('p', { class: 'srdfoot', id: 'srd-attrib', text: 'This work includes material taken from the System Reference Document 5.1 (\u201cSRD 5.1\u201d) and the System Reference Document 5.2 (\u201cSRD 5.2\u201d) by Wizards of the Coast LLC. The SRD 5.1 and SRD 5.2 are licensed under the Creative Commons Attribution 4.0 International License (CC-BY-4.0).' }));
  app.replaceChildren(el('div', { class: 'bar' }, [el('h1', { text: 'Character Sheets' }), dmLinkRow() || '', aiDmLinkRow() || '', tableDisplayBtn(), tableDisplay2Btn(), helpBtn(), gearBtn()]), home, ST.dice ? fab() : '', ambDock() || '');
  if (ST.table) { tablePaintIndicators(); tableResume(); }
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
  if (isLocked(s)) { openModal('Sheet is locked', [el('p', { class: 'mmsg', id: 'locked-delete-msg', text: '"' + sheetName(s) + '" is locked. Unlock it first (open the sheet and tap the padlock at the top), then delete it.' }), el('button', { class: 'btn alt', text: 'OK', onclick: closeModal })]); return; }
  if (window.confirm('Delete "' + sheetName(s) + '"? This cannot be undone.')) {
    try { localStorage.removeItem(PREFIX + s.id); } catch (e) { /* ignore */ }
    if (s.type === 'character') clearLinksTo(s.id);   // v31: its familiars stay, just unlinked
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
    isMonsterHero(sheet) ? el('span', { class: 'badge rulesetmonster', id: 'sheet-ruleset-badge', text: 'Custom (Monster)' }) : is2024Sheet(sheet) ? el('span', { class: 'badge ruleset2024', id: 'sheet-ruleset-badge', text: '2024' }) : null,
    statusEl,
    gearBtn(),
    lockBtn(sheet),
    el('button', { class: 'hdr-pdf', id: 'print-btn-top', 'aria-label': 'Print / PDF', text: 'PDF', onclick: function () { printSheetTop(sheet); } })
  ]);
  REG = {};
  var condBlk = { title: 'Conditions & concentration', open: false, items: [{ t: 'conditions', w: 'full' }] };
  var tabs = type.tabs.map(function (t) { return Object.assign({}, t, { blocks: t.blocks.slice() }); });
  if (ST.minis) {   // v46: "Table mini" card right under the portrait (Settings > Mini-style tokens)
    var t0 = tabs.filter(function (t) { return t.id === type.tabs[0].id; })[0];
    var pi = t0.blocks.map(function (b) { return b.title; }).indexOf('Portrait');
    t0.blocks.splice(pi + 1, 0, { title: 'Table mini', open: true, items: [{ t: 'mini', w: 'full' }] });
  }
  var playOn = ST.play && sheet.type === 'character';
  if (playOn) tabs.unshift({ id: 'play', title: 'Play', blocks: [], play: true });
  else if (sheet.type === 'character') tabs.filter(function (t) { return t.id === 'combat'; })[0].blocks.splice(2, 0, condBlk);
  else tabs[0].blocks.push(condBlk);
  var tabsEl = el('div', { class: 'tabs', role: 'tablist' });
  var panels = [], playPanel = null, notesPanel = null;
  var active = lastTab[id] || type.tabs[0].id;
  if (!tabs.some(function (t) { return t.id === active; })) active = tabs[0].id;
  var body = el('div', { class: 'sheet' });
  function show(tid) {
    lastTab[id] = tid;
    tabsEl.querySelectorAll('.tab').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.tab === tid)); });
    panels.forEach(function (p) { p.hidden = p.dataset.tab !== tid; });
    var cur = panels.filter(function (p) { return p.dataset.tab === tid; })[0];
    if (cur && cur === playPanel) renderPlay(sheet, playPanel);
    if (cur && cur === notesPanel) renderNotes(sheet, notesPanel);
    if (cur) growAll(cur);
    window.scrollTo(0, 0);
  }
  autoBannerEl = ST.auto && !isMonsterHero(sheet) ? el('div', { class: 'autobanner', id: 'auto-banner' }) : null;   // v86
  if (autoBannerEl) body.append(autoBannerEl);
  var und = sheet.type === 'character' ? getUndo(sheet.id) : null;
  if (und) body.append(el('div', { class: 'autobanner warn', id: 'undo-banner' }, [el('span', { class: 'abtxt', text: und.label + ' applied ' + fmtDate(und.at) + '.' }),
    el('button', { class: 'btn small', id: 'undo-levelup', text: 'Undo', onclick: function () { undoLevelUp(sheet); } }),
    el('button', { class: 'btn alt small', id: 'undo-dismiss', 'aria-label': 'Keep the level up', text: 'Keep', onclick: function () { try { localStorage.removeItem(UNDO_KEY + sheet.id); } catch (e) { /* ignore */ } route(); } })]));
  tabs.forEach(function (tab) {
    tabsEl.append(el('button', { class: 'tab' + (tab.play ? ' playtab' : ''), role: 'tab', 'data-tab': tab.id, text: tab.title, onclick: function () { show(tab.id); } }));
    var panel = el('div', { class: 'panel', 'data-tab': tab.id, role: 'tabpanel' });
    if (tab.play) playPanel = panel;
    if (tab.notes) notesPanel = panel;
    if (tab.id === 'spells') { var stodo = bookTodoBox(sheet, 'spells'); if (stodo) panel.append(stodo); }   // v75
    if (tab.id === 'spells') panel.append(spellClassToggle(sheet));
    if (tab.id === type.tabs[0].id) panel.append(el('div', { class: 'actrow' }, [
      el('button', { class: 'btn alt small', id: 'share-btn', text: 'Share', onclick: function () { shareSheet(sheet); } }),
      ST.level && sheet.type === 'character' ? el('button', { class: 'btn small', id: 'levelup-btn', text: '⬆ Level up', onclick: function () { levelUp(sheet); } }) : null]));
    if (tab.id === type.tabs[0].id && ST.table) panel.append(tableCardControls(sheet));
    if (tab.id === type.tabs[0].id && famLinkOn() && sheet.type === 'character') panel.append(famRowCharacter(sheet));
    if (tab.id === type.tabs[0].id && sheet.type === 'familiar') { var fo = famRowFamiliar(sheet); if (fo) panel.append(fo); }
    tab.blocks.forEach(function (b) { panel.append(renderBlock(sheet, b)); });
    panels.push(panel);
    body.append(panel);
  });
  bookTodoPaintTabs(sheet, tabsEl);   // v75
  var bpRow = bookPagesRow(sheet);
  if (bpRow) body.insertBefore(bpRow, body.firstChild);
  body.append(el('div', { class: 'printrow' }, [
    el('button', { class: 'btn', id: 'print-btn', text: 'Print / PDF', onclick: function () { printSheet(sheet); } }),
    el('p', { text: sheet.type === 'character'
      ? 'Makes a PDF of this sheet on the official 2014 character sheet. Print it, save it, or share it.'
      : 'Makes a PDF of this familiar sheet. Print it, save it, or share it.' })
  ]));
  app.replaceChildren(bar, tabsEl, body, ST.dice ? fab() : '', ambDock() || '', notesFab(sheet) || '');
  var eqb = equipmentFab(sheet); if (eqb) app.append(eqb);   // v88
  if (isLocked(sheet)) {
    body.classList.add('sheetlocked');
    panels.forEach(function (p) { if (p !== playPanel && p !== notesPanel) applySheetLock(p); });
    var lb = lockBanner(); if (autoBannerEl) body.insertBefore(lb, autoBannerEl); else body.insertBefore(lb, body.firstChild);
  }
  if (ST.auto) recalc(sheet);
  show(active);
  if (ST.table) { tablePaintIndicators(); tableResume(); }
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
    var added = 0, updated = 0, skipped = 0, bad = 0, failed = false, remap31 = {};
    var shared = parsed && parsed.kind === 'share';
    if (shared) {
      list.forEach(function (raw) { if (!raw || !TYPES[raw.type] || !raw.data || typeof raw.data !== 'object') { bad++; return; } if (addSharedCopy(raw.type, raw.data, raw.ruleset)) added++; else failed = true; });
      toast(added ? 'Added ' + added + ' shared ' + (added === 1 ? 'sheet' : 'sheets') + ' as new copies.' : 'Nothing could be imported.', 4500);
      route(); return;
    }
    list.forEach(function (raw) {
      if (!raw || !TYPES[raw.type] || !raw.data || typeof raw.data !== 'object') { bad++; return; }
      var id = typeof raw.id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(raw.id) ? raw.id : uid();
      var now = Date.now();
      var inc = {
        id: id, type: raw.type, data: cleanData(raw.data),
        created: Number(raw.created) || now, updated: Number(raw.updated) || now
      };
      if (raw.locked === true) inc.locked = true;
      if (raw.ruleset === '2024') inc.ruleset = '2024';
      if (raw.type === 'familiar' && typeof raw.owner === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(raw.owner)) inc.owner = raw.owner;
      var have = loadOne(id);
      if (have && have.type === inc.type) {
        if (inc.updated > (have.updated || 0)) { if (save(inc)) updated++; else failed = true; } else skipped++;
      } else if (have) {
        inc.id = uid(); remap31[id] = inc.id; if (save(inc)) added++; else failed = true;
      } else if (save(inc)) added++; else failed = true;
    });
    remapOwners31(remap31);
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
  // level up opened via "Unlock and level up" but closed without applying: lock the sheet again
  var relock = Object.keys(LU_RELOCK);
  if (relock.length && !modalEl) { relock.forEach(function (id) { var sh = loadOne(id); if (sh) { sh.locked = true; save(sh); } }); LU_RELOCK = {}; setTimeout(route, 0); }
  if (modalUrl) { var u = modalUrl; modalUrl = null; setTimeout(function () { URL.revokeObjectURL(u); }, 60000); }
}
function openModal(title, kids) {
  if (modalEl) modalEl.remove();
  modalEl = el('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', onclick: function (e) { if (e.target === modalEl) closeModal(); } },
    [el('div', { class: 'mbox' }, [el('h2', { text: title })].concat(kids))]);
  document.body.append(modalEl);
}
/* v38: PDF chooser. When the sheet has at least one cantrip or spell, PDF asks for the character sheet or the spell book. */
function sheetHasSpells(sheet) {
  var d = (sheet && sheet.data) || {};
  var keys = ['cantrips'];
  for (var n = 1; n <= 9; n++) keys.push('spells_' + n);
  return keys.some(function (k) { return String(d[k] == null ? '' : d[k]).split(/\r?\n/).some(function (x) { return x.trim() !== ''; }); });
}
/* v78: the top PDF button always opens the "What do you want to print?" choices, with Book pages added
   (character and familiar sheets, locked or not, whether or not the Book Pages drawer switch is on).
   Spell book still appears only when the sheet has spells. The bottom Print / PDF button is unchanged. */
function printSheetTop(sheet) {
  var kids = [newChoice('pdf-sheet', '\uD83D\uDCC4', sheet.type === 'character' ? 'Character sheet' : 'Familiar sheet', 'The sheet as it prints today.', function () { makeSheetPdf(sheet); })];
  if (sheetHasSpells(sheet)) kids.push(newChoice('pdf-spellbook', '\uD83D\uDCD6', 'Spell book', 'The cantrips and spells on this sheet, with details for each.', function () { makeSpellBookPdf(sheet); }));
  kids.push(newChoice('pdf-book-pages', '\uD83D\uDD16', 'Book pages', 'A printable page-number reference for this ' + (sheet.type === 'familiar' ? 'familiar' : 'character') + '.', function () { makeBookPagesPdf(sheet.id); }));
  kids.push(el('button', { class: 'btn alt', id: 'pdf-cancel', text: 'Cancel', onclick: closeModal }));
  openModal('What do you want to print?', kids);
}
function printSheet(sheet) {
  if (sheetHasSpells(sheet)) { choosePdf(sheet); return; }
  makeSheetPdf(sheet);
}
function choosePdf(sheet) {
  openModal('What do you want to print?', [
    newChoice('pdf-sheet', '\uD83D\uDCC4', sheet.type === 'character' ? 'Character sheet' : 'Familiar sheet', 'The sheet as it prints today.', function () { makeSheetPdf(sheet); }),
    newChoice('pdf-spellbook', '\uD83D\uDCD6', 'Spell book', 'The cantrips and spells on this sheet, with details for each.', function () { makeSpellBookPdf(sheet); }),
    el('button', { class: 'btn alt', id: 'pdf-cancel', text: 'Cancel', onclick: closeModal })
  ]);
}
function makeSpellBookPdf(sheet) {
  openModal('Preparing spell book\u2026', [el('p', { class: 'mmsg', text: 'Writing the spells on this sheet. This takes a few seconds the first time.' })]);
  var thisModal = modalEl;
  loadScript('vendor/pdf-lib.min.js')
    .then(function () { return loadScript('print.js'); })
    .then(function () { return window.SheetPrint.buildSpellBook(sheet); })
    .then(function (file) { if (modalEl !== thisModal) return; showReady(file); })
    .catch(function (err) {
      if (modalEl !== thisModal) return;
      openModal('Could not make the PDF', [
        el('p', { class: 'mmsg', text: String(err && err.message || err) }),
        el('button', { class: 'btn', text: 'Close', onclick: closeModal })
      ]);
    });
}
function makeSheetPdf(sheet) {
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
/* v77: Book Pages PDF. Uses the same "PDF ready" screen (Share / Print, Open PDF, Download PDF) as Print / PDF, so it opens the same way on iPhone and desktop. */
function makeBookPagesPdf(id) {
  var sheet = loadOne(id); if (!sheet || !bookRefs() || !bookRefs().buildPdf) return;
  openModal('Preparing Book Pages PDF\u2026', [el('p', { class: 'mmsg', text: 'Writing the Book Pages reference. This takes a few seconds the first time.' })]);
  var thisModal = modalEl;
  loadScript('vendor/pdf-lib.min.js')
    .then(function () { return bookRefs().buildPdf(sheet); })
    .then(function (file) { if (modalEl !== thisModal) return; showReady(file); })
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
  return normSettings(s);
}
var SCENE_IDS = ['tavern', 'forest', 'dungeon', 'storm', 'campfire', 'ocean', 'market', 'battle'];
function normSettings(s) {
  s = s || {};
  return { play: s.play !== false, dice: s.dice !== false, auto: s.auto === true, build: s.build !== false, quick: s.quick !== false, level: s.level !== false, table: s.table === true, dm: s.dm === true, map: s.map === true, sounds: s.sounds === true, haptics: s.haptics !== false, art: s.art !== false, amb: s.amb === true, notesBtn: s.notesBtn === true, equipBtn: s.equipBtn === true, ambScene: SCENE_IDS.indexOf(s.ambScene) >= 0 ? s.ambScene : 'tavern',
    ambVol: typeof s.ambVol === 'number' && isFinite(s.ambVol) ? Math.max(0, Math.min(1, s.ambVol)) : 0.6, sndVol: typeof s.sndVol === 'number' && isFinite(s.sndVol) ? Math.max(0, Math.min(1, s.sndVol)) : 1,
    theme: s.theme === 'light' || s.theme === 'dark' ? s.theme : 'auto', lock: s.lock !== false, famlink: s.famlink !== false, ghosts: s.ghosts === true, clouds: s.clouds === true, birds: s.birds === true, minis: s.minis === true,
    snow: s.snow === true, rain: s.rain === true, mist: s.mist === true, embers: s.embers === true, tint: s.tint === true, ping: s.ping === true, props: s.props === true, wildlife: s.wildlife === true, maplib: s.maplib === true,
    aoe: s.aoe === true, ruler: s.ruler === true, lights: s.lights === true, pins: s.pins === true, draw: s.draw === true, statuses: s.statuses === true, hazards: s.hazards === true, dragons: s.dragons === true, dmBoard: s.dmBoard === true, bookPagesDrawer: s.bookPagesDrawer === true, bookPageBadges: s.bookPageBadges === true, aiDm: s.aiDm === true, monsterHero: s.monsterHero === true, table2: s.table2 === true, tapRemove: s.tapRemove === true, textBoxes: s.textBoxes === true, zoomView: s.zoomView === true, autoHideBar: s.autoHideBar === true };   // v96: zoom table view and auto-hide table bar, off by default   // v94: map text boxes, off by default   // v89: Table 2 display, off by default   // v86: Play as a monster, off by default   // v80: AI Dungeon Master, off by default   // v70: Book Pages drawer and inline page badges, off by default   // v52: map props and peeking wildlife, off by default   // v51: weather & atmosphere and map ping, off by default   // v41: map add-ons, off by default   // v34: Keep ghost tokens, off by default
}
var ST = getSettings();
function setSettings(s) { ST = normSettings(s); try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(ST)); } catch (e) { /* ignore */ } }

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
  if (equipPopEl) syncEquipmentPopup(sheet);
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
  if (sheet.type !== 'character') { if (isFinite(mods.dex)) out.initiative = sgn(mods.dex); return out; }
  var lvl = charLevel(d), P = lvl ? Math.ceil(lvl / 4) + 1 : num(d.prof_bonus);
  if (lvl) out.prof_bonus = sgn(P);
  if (isFinite(mods.dex)) {
    var initPB = is2024Sheet(sheet) && isFinite(P) && (sheetHasAlert(d) || sheetIsHarengon(d)) ? P : 0;
    out.initiative = sgn(mods.dex + initPB);
  }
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
  if (isMonsterHero(sheet)) return [];   // v86: Custom (Monster) heroes are hand-edited; no auto-math
  if (isLocked(sheet)) { markAuto(sheet); return []; }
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
  if (!ST.auto || isLocked(sheet)) return;
  if (isMonsterHero(sheet)) return;   // v86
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
    addRoll(label, r.detail, r.total); rollFx(r.nat);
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
    var r = rollExpr(dp); addRoll(label + ' damage', r.detail, r.total); rollFx(0);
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
        var only = Object.keys(pool).filter(function (k) { return pool[k]; }); rollFx(only.length === 1 && only[0] === '20' && pool[20] === 1 ? r.total - modv : 0);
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
/* v62: 2024 condition list = the usual conditions plus Surprised, with 2024 wording for changed conditions. */
var COND_2024_TEXT = {
  grappled: 'Speed 0; Disadvantage on attacks against targets other than the grappler.',
  incapacitated: 'No actions, bonus actions, or reactions; Concentration ends; Disadvantage on Initiative.',
  surprised: 'Disadvantage on Initiative rolls (2024 rule; does not skip your first turn).'
};
var SURPRISED_2024 = ['surprised', 'Surprised', COND_2024_TEXT.surprised];
function conditionsFor(sheet) {
  if (!is2024Sheet(sheet)) return CONDITIONS;
  return CONDITIONS.map(function (c) { return COND_2024_TEXT[c[0]] ? [c[0], c[1], COND_2024_TEXT[c[0]]] : c; }).concat([SURPRISED_2024]);
}
function conditionsBlock(sheet, onExChange) {
  var d = sheet.data, r24 = is2024Sheet(sheet), box = el('div', { class: 'conds' });
  var CL = conditionsFor(sheet);
  var active = el('div', { class: 'cactive', id: 'cond-active' });
  function drawActive() {
    var on = CL.filter(function (c) { return d['cond_' + c[0]]; });
    var ex = num(d.cond_exhaustion) || 0;
    var kids = on.map(function (c) { return el('p', {}, [el('b', { text: c[1] + ': ' }), c[2]]); });
    if (ex > 0) kids.push(el('p', { id: 'exh-active' }, [el('b', { text: 'Exhaustion ' + ex + ': ' }), (r24 ? exh24Summary(ex) : EXHAUSTION.slice(1, ex + 1).join('; ')) + '.']));
    active.replaceChildren.apply(active, kids.length ? kids : [el('p', { class: 'mmsg', text: 'No conditions.' })]);
  }
  var chips = el('div', { class: 'chips' }, CL.map(function (c) {
    var b = el('button', { type: 'button', class: 'chip' + (d['cond_' + c[0]] ? ' on' : ''), id: 'cond-' + c[0], 'aria-pressed': String(!!d['cond_' + c[0]]), text: c[1],
      onclick: function () { var v = !d['cond_' + c[0]]; setVal(sheet, 'cond_' + c[0], v); b.classList.toggle('on', v); b.setAttribute('aria-pressed', String(v)); touch(sheet); drawActive(); } });
    return b;
  }));
  var exOut = el('span', { class: 'trmod', id: 'exh-level', text: String(num(d.cond_exhaustion) || 0) });
  function setEx(n) { n = Math.max(0, Math.min(6, n)); setVal(sheet, 'cond_exhaustion', n ? String(n) : ''); exOut.textContent = String(n); touch(sheet); drawActive(); if (onExChange) onExChange(n); }
  var exRow = el('div', { class: 'trrow' }, [el('span', { class: 'lbl', text: r24 ? 'Exhaustion (2024)' : 'Exhaustion' }),
    el('button', { type: 'button', class: 'sgn', id: 'exh-minus', text: '\u2212', onclick: function () { setEx((num(d.cond_exhaustion) || 0) - 1); } }), exOut,
    el('button', { type: 'button', class: 'sgn', id: 'exh-plus', text: '+', onclick: function () { setEx((num(d.cond_exhaustion) || 0) + 1); } }),
    r24 ? el('small', { class: 'exh24hint', text: '\u22122 D20 Tests, \u22125 ft Speed / lv' }) : null]);
  var help = el('details', { class: 'chelp' }, [el('summary', { text: 'What do the conditions do?' })].concat(CL.map(function (c) { return el('p', {}, [el('b', { text: c[1] + ': ' }), c[2]]); }))
    .concat(r24 ? [el('p', { id: 'cond-exh-help' }, [el('b', { text: 'Exhaustion: ' }), '\u22122 to all D20 Tests and \u22125 ft. Speed per level (death at level 6).'])] : []));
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
  // v37: quick "Map" button on the Play tab while this character is in a table session (Table map on)
  kids.push(el('div', { class: 'playmaprow', id: 'play-map-row', 'data-id': sheet.id, hidden: !playMapWanted(sheet) }, [
    el('button', { type: 'button', class: 'btn small', id: 'play-map-btn', text: 'Map', onclick: pmShowFromPlay })]));
  var r24 = is2024Sheet(sheet);
  if (r24) {
    var hiOn = !!String(d.inspiration || '').trim();
    var ex24 = num(d.cond_exhaustion) || 0;
    var baseSpd = parseInt(String(d.speed || ''), 10);
    var effSpd = isFinite(baseSpd) ? Math.max(0, baseSpd - ex24 * 5) : null;
    kids.push(card('Heroic Inspiration', [
      el('div', { class: 'play24bar' }, [
        el('button', { type: 'button', class: 'btn small' + (hiOn ? '' : ' alt'), id: 'play-heroic-btn', 'aria-pressed': String(hiOn),
          text: hiOn ? '\u2605 Heroic Inspiration: Ready' : 'Heroic Inspiration: Off',
          onclick: function () { setVal(sheet, 'inspiration', hiOn ? '' : 'Yes'); touch(sheet); rerender(); } }),
        el('small', { class: 'phint', text: 'Spend to reroll any die immediately after rolling it.' })
      ]),
      ex24 > 0 ? el('p', { class: 'exh24banner', id: 'play-exh-banner', text: 'Exhaustion ' + ex24 + ': ' + exh24Summary(ex24) + (effSpd != null && ex24 < 6 ? ' (Speed: ' + effSpd + ' ft.)' : '') }) : null
    ], 'play-heroic-insp'));
  }
  var max = num(d.hp_max), cur = hpCur(d), temp = num(d.hp_temp) || 0;
  var amt = el('input', { type: 'text', inputmode: 'numeric', id: 'hp-amt', 'aria-label': 'Amount', placeholder: 'Amount', enterkeyhint: 'done' });
  var note = el('div', { class: 'pnote', id: 'hp-note' });
  function amount() { var n = num(amt.value); if (!isFinite(n) || n <= 0) { toast('Type an amount first.'); return 0; } return n; }
  kids.push(card('Hit points', [
    el('div', { class: 'hpbig' }, [el('span', { id: 'hp-cur', class: cur <= 0 ? 'down' : '', text: String(cur) }), el('small', { id: 'hp-max', text: ' / ' + (isFinite(max) ? max : '?') }),
      temp ? el('span', { class: 'tmp', id: 'hp-temp', text: '+' + temp + ' temp' }) : null,
      (r24 && cur > 0 && isFinite(max) && max > 0 && cur <= Math.floor(max / 2)) ? el('span', { class: 'bloodied', id: 'hp-bloodied', title: 'At half HP or less (2024 rule).', text: 'Bloodied' }) : null]),
    el('div', { class: 'hpctl' }, [amt,
      el('button', { class: 'btn danger small', id: 'hp-damage', text: 'Damage', onclick: function () {
        var n = amount(); if (!n) return;
        var t = num(d.hp_temp) || 0, soak = Math.min(t, n), c = Math.max(0, hpCur(d) - (n - soak));
        setVal(sheet, 'hp_temp', t - soak > 0 ? String(t - soak) : ''); setVal(sheet, 'hp_current', String(c)); touch(sheet); actFx('damage'); rerender();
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
        touch(sheet); actFx('heal'); rerender();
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
    : [el('p', { class: 'mmsg', text: 'No spell slots on this sheet (set \u201CSlots total\u201D on the Spells tab).' })], 'play-slots'));
  kids.push(card('Rest', [el('div', { class: 'r2' }, [
    el('button', { class: 'btn alt', id: 'short-rest', text: 'Short rest', onclick: function () { shortRest(sheet, rerender); } }),
    el('button', { class: 'btn', id: 'long-rest', text: 'Long rest', onclick: function () { longRest(sheet, rerender); } })])], 'play-rest'));
  if (ST.dice) {
    var q = [];
    q.push(el('button', { class: 'chip', id: 'qr-init', text: 'Initiative ' + sgn(initMod(d)), onclick: function () { rollPrompt('Initiative', initMod(d)); } }));
    var playWmNotes = [];
    for (var i = 1; i <= 6; i++) (function (i) {
      var nm = String(d['attack_' + i + '_name'] || '').trim(); if (!nm) return;
      var b = num(d['attack_' + i + '_bonus']); b = isFinite(b) ? b : 0;
      var wm = r24 ? findWeaponMastery(sheet, nm) : null;
      if (wm) {
        if (!playWmNotes.some(function (x) { return x.prop === wm.prop; })) playWmNotes.push(wm);
        q.push(el('button', { class: 'chip wm-chip-play', id: 'qr-atk' + i, title: wm.prop + (wm.desc ? ': ' + wm.desc : ''), onclick: function () { rollPrompt(nm + ' attack (' + wm.prop + ')', b, { damage: d['attack_' + i + '_damage'] }); } }, [
          nm + ' ' + sgn(b) + ' ', el('span', { class: 'wm-pill play-wm', 'data-mastery': wm.prop, text: wm.prop })
        ]));
      } else {
        q.push(el('button', { class: 'chip', id: 'qr-atk' + i, text: nm + ' ' + sgn(b), onclick: function () { rollPrompt(nm + ' attack', b, { damage: d['attack_' + i + '_damage'] }); } }));
      }
    })(i);
    if (castAbility(d) || String(d.spell_attack || '').trim()) q.push(el('button', { class: 'chip', id: 'qr-spell', text: 'Spell attack ' + sgn(spellAtkMod(d)), onclick: function () { rollPrompt('Spell attack', spellAtkMod(d)); } }));
    var saves = ABIL.map(function (a) { return el('button', { class: 'chip', id: 'qr-save-' + a[0], text: a[1] + ' ' + sgn(saveMod(d, a[0])), onclick: function () { rollPrompt(a[2] + ' save', saveMod(d, a[0])); } }); });
    var checks = ABIL.map(function (a) { return el('button', { class: 'chip', id: 'qr-check-' + a[0], text: a[1] + ' ' + sgn(abilMod(d, a[0])), onclick: function () { rollPrompt(a[2] + ' check', abilMod(d, a[0])); } }); });
    var skills = SKILLS.map(function (s) { return el('button', { class: 'chip', id: 'qr-skill-' + s[0], text: s[1] + ' ' + sgn(skillMod(d, s)), onclick: function () { rollPrompt(s[1] + ' check', skillMod(d, s)); } }); });
    kids.push(card('Quick rolls', [el('div', { class: 'chips' }, q),
      playWmNotes.length ? el('div', { class: 'wm-play-notes', id: 'play-wm-notes' }, playWmNotes.map(function (w) { return el('p', {}, [el('b', { text: w.prop + ': ' }), w.desc]); })) : null,
      el('div', { class: 'lbl', text: 'Saving throws' }), el('div', { class: 'chips' }, saves),
      el('div', { class: 'lbl', text: 'Ability checks' }), el('div', { class: 'chips' }, checks),
      el('div', { class: 'lbl', text: 'Skills' }), el('div', { class: 'chips' }, skills)], 'play-rolls'));
  }
  kids.push(card('Conditions & concentration', [conditionsBlock(sheet, r24 ? function () { rerender(); } : null)], 'play-conds'));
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
  touch(sheet); actFx('rest'); toast('Long rest done. HP, slots and hit dice restored.'); done();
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
function showSpell(name, is24) {
  openModal('Spell', [el('p', { class: 'mmsg', text: 'Loading\u2026' })]);
  var m0 = modalEl;
  loadSpells().then(function (db) {
    if (modalEl !== m0) return;
    var s24 = is24 && spells24() ? spells24() : null;
    var s = s24 ? s24.find(db.map, name) : findSpell(db, name), kids;
    if (!s) kids = [el('p', { class: 'mmsg', id: 'spell-none', text: 'No details for \u201C' + (spellKey(name) || name) + '\u201D. It may be from a book outside the free SRD, or spelled differently.' })];
    else {
      kids = [el('p', { class: 'spmeta', id: 'spell-meta' }, [
          (s.l ? ordinal(s.l) + '-level ' + s.s.toLowerCase() : s.s + ' cantrip') + (s.ri ? ' (ritual)' : ''),
          s._r24 ? el('span', { class: 'badge ruleset2024', id: 'spell-2024-badge', text: '2024 Rules' }) : null
        ]),
        el('dl', { class: 'spdl' }, [el('dt', { text: 'Casting time' }), el('dd', { text: s.t }), el('dt', { text: 'Range' }), el('dd', { text: s.r }),
          el('dt', { text: 'Components' }), el('dd', { text: s.c }), el('dt', { text: 'Duration' }), el('dd', { id: 'spell-dur', text: s.d })]),
        s.co ? el('p', { class: 'concbadge', id: 'spell-conc', text: '\u25C9 Concentration' }) : null]
        .concat(s.x.split(/\n\n/).map(function (p) { return el('p', { class: 'sptext', text: p }); }))
        .concat(s.h ? [el('p', { class: 'sptext' }, [el('b', { text: 'At higher levels. ' }), s.h])] : [])
        .concat(s.cl && s.cl.length ? [el('p', { class: 'mmsg', text: 'Classes: ' + s.cl.join(', ') })] : []);
    }
    kids.push(el('p', { class: 'attrib', text: (s && s._r24 && s24) ? s24.attribution : db.attribution }), el('button', { class: 'btn alt', text: 'Close', onclick: closeModal }));
    openModal(s ? s.n : 'No details', kids);
    modalEl.classList.add('tall');
  }).catch(function () {
    if (modalEl !== m0) return;
    openModal('Spell details', [el('p', { class: 'mmsg', text: 'Could not load the spell list. Open the app once while online.' }), el('button', { class: 'btn alt', text: 'Close', onclick: closeModal })]);
  });
}

/* ---------- v70: Book page references (Settings > Playing: Book Pages drawer, Inline page badges; both off by default) ---------- */
var BOOK_NOTES_KEY = 'bookNotes';
function bookRefs() { return window.BOOK_REFS || null; }
function bookDrawerOn() { return !!ST.bookPagesDrawer && !!bookRefs(); }
function bookBadgesOn() { return !!ST.bookPageBadges && !!bookRefs(); }
function bookBadgeEl(text, title, sheet, extra) {
  var canOpen = bookDrawerOn() && sheet;
  var b = el(canOpen ? 'button' : 'span', { class: 'book-page-badge' + (canOpen ? ' link' : '') + (extra ? ' ' + extra : ''), title: title });
  b.textContent = text;
  if (canOpen) { b.type = 'button'; b.setAttribute('aria-label', title + '. Open Book Pages'); b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); openBookPages(sheet.id); }); }
  else b.setAttribute('aria-label', title);
  return b;
}
function bookFullTitle(refs) {
  var B = bookRefs();
  return refs.map(function (x) { return B.bookName(x[0]) + ', page ' + x[1]; }).join(' / ');
}
function bookBadgeFor(sheet, key) {
  if (!bookBadgesOn() || sheet.type !== 'character') return null;
  if (isMonsterHero(sheet)) return null;   // v86: Custom (Monster) heroes have no Player's Handbook race / class pages
  var B = bookRefs(), r24 = is2024Sheet(sheet), d = sheet.data, bk = r24 ? 'PHB24' : 'PHB', ab = B.abbr(bk);
  if (key === 'race') {
    var rr = B.raceRef(d.race, r24);
    if (!rr) return null;
    return bookBadgeEl(rr.text, rr.name + ': ' + bookFullTitle(rr.refs) + (rr.note ? ' (' + rr.note + ')' : ''), sheet, 'book-badge-race');
  }
  if (key === 'class_level') {
    var cs = B.classRefs(d.class_level, r24);
    if (!cs.length) return null;
    var txt = cs.map(function (c) { return ab + ' p. ' + c.page; }).join(' / ');
    var title = cs.map(function (c) { return c.cls + ': ' + B.bookName(bk) + ', page ' + c.page + (c.sub ? (c.subPage ? '; ' + c.sub + ': page ' + c.subPage : '; ' + c.sub) : ''); }).join(' / ');
    return bookBadgeEl(txt, title, sheet, 'book-badge-class');
  }
  if (key === 'background') {
    var bg = B.backgroundRef(d.background, r24);
    if (!bg) return null;
    return bookBadgeEl(ab + ' p. ' + bg.page, String(d.background).trim() + ': ' + B.bookName(bk) + ', page ' + bg.page, sheet, 'book-badge-bg');
  }
  return null;
}
function bookFeatBadges(sheet) {
  if (!bookBadgesOn() || sheet.type !== 'character') return null;
  if (isMonsterHero(sheet)) return null;   // v86
  var B = bookRefs(), r24 = is2024Sheet(sheet), bk = r24 ? 'PHB24' : 'PHB';
  var feats = B.featsOnSheet(sheet.data, r24);
  if (!feats.length) return null;
  return el('div', { class: 'book-feat-badges', id: 'book-feat-badges' }, feats.map(function (f) {
    return el('span', { class: 'book-feat-item' }, [el('span', { class: 'book-feat-name', text: f.name }),
      bookBadgeEl(f.page ? B.abbr(bk) + ' p. ' + f.page : 'Custom', f.page ? f.name + ': ' + B.bookName(bk) + ', page ' + f.page : f.name + ': not in the ' + B.bookName(bk) + ' feat list', sheet)]);
  }));
}
function bookSpellBadge(sheet, inp, level) {
  if (!bookBadgesOn() || sheet.type !== 'character') return null;
  var B = bookRefs(), r24 = is2024Sheet(sheet), bk = r24 ? 'PHB24' : 'PHB';
  var holder = el('span', { class: 'book-spell-badge' });
  function paint() {
    var nm = String(inp.value || '').trim();
    holder.replaceChildren();
    holder.hidden = !nm;
    if (!nm) return;
    var pg = B.spellPage(nm, r24);
    holder.append(bookBadgeEl(pg ? B.abbr(bk) + ' p. ' + pg : 'Custom', pg ? nm + ': ' + B.bookName(bk) + ', page ' + pg : nm + ': not in the ' + B.bookName(bk) + ' spell list', sheet));
  }
  inp.addEventListener('input', paint);
  inp.addEventListener('change', paint);
  paint();
  return holder;
}
function bookPagesRow(sheet) {
  if (!bookDrawerOn()) return null;
  return el('div', { class: 'bookpagesrow', id: 'book-pages-row' }, [
    el('button', { type: 'button', class: 'btn alt small', id: 'book-pages-btn', text: '\uD83D\uDCD6 Book Pages', onclick: function () { openBookPages(sheet.id); } })]);
}
function saveBookNotes(id, text) {
  var cur = loadOne(id); if (!cur) return false;
  if (text) cur.data[BOOK_NOTES_KEY] = text; else delete cur.data[BOOK_NOTES_KEY];
  return save(cur);   // like Notes: does not change "Edited" or the card order
}
function openBookPages(id) {
  var sheet = loadOne(id); if (!sheet) return;
  var B = bookRefs(); if (!B) return;
  var r24 = is2024Sheet(sheet), d = sheet.data, bk = r24 ? 'PHB24' : 'PHB', ab = B.abbr(bk), used = {};
  function mark(refs) { refs.forEach(function (x) { used[x[0]] = true; }); }
  var rows = [];
  function row(label, value, refs, note, cls) {
    if (refs) mark(refs);
    rows.push({ label: label, value: value, refs: refs, note: note || '', cls: cls || '' });
  }
  var spellGroups = [];
  if (sheet.type === 'familiar') {
    row('Find Familiar', 'Familiar rules', [[bk, B.familiarPage(r24)]]);
  } else if (isMonsterHero(sheet)) {   // v86
    row('Monster', String(d.monster_hero), [['MM', 0]], 'Custom (Monster) hero: see this monster\u2019s stat block in the Monster Manual');
    rows[rows.length - 1].refs = null;
  } else {
    var rr = B.raceRef(d.race, r24);
    if (String(d.race || '').trim()) row('Race / Species', String(d.race).trim(), rr ? rr.refs : null, rr ? rr.note : 'Custom race');
    var cs = B.classRefs(d.class_level, r24);
    if (cs.length) cs.forEach(function (c) {
      row('Class', c.cls, [[bk, c.page]]);
      if (c.sub) row('Subclass', c.sub, c.subPage ? [[bk, c.subPage]] : null, c.subPage ? '' : 'Not in the ' + B.bookName(bk) + ' subclass list');
    });
    else if (String(d.class_level || '').trim()) row('Class', String(d.class_level).trim(), null, 'Custom class');
    if (String(d.background || '').trim()) {
      var bg = B.backgroundRef(d.background, r24);
      row('Background', String(d.background).trim(), bg ? [[bk, bg.page]] : null, bg ? '' : 'Custom background');
    }
    B.featsOnSheet(d, r24).forEach(function (f) { row('Feat', f.name, f.page ? [[bk, f.page]] : null, f.page ? '' : 'Custom feat'); });
    var sps = B.spellsOnSheet(d), groups = {};
    sps.forEach(function (s) { (groups[s.level] = groups[s.level] || []).push(s); });
    Object.keys(groups).map(Number).sort(function (a, b) { return a - b; }).forEach(function (lv) {
      spellGroups.push({ level: lv, title: lv === 0 ? 'Cantrips' : 'Level ' + lv, items: groups[lv].map(function (s) {
        var pg = B.spellPage(s.name, r24); if (pg) used[bk] = true;
        return { name: s.name, page: pg };
      }) });
    });
  }
  var quick = B.quick(r24); used[bk] = true;
  /* v77: Print PDF - a separate printer-friendly Book Pages reference PDF (works on locked sheets too, like Print / PDF). */
  var printBtn = el('button', { type: 'button', class: 'btn small bpprint', id: 'bp-print', text: 'Print PDF', title: 'Make a printable PDF of these Book Pages',
    'aria-label': 'Print PDF of these Book Pages', onclick: function () { if (timer) persist(); makeBookPagesPdf(sheet.id); } });
  var head = el('div', { class: 'bphead', id: 'book-pages-head' }, [
    el('b', { class: 'bpname', id: 'book-pages-name', text: sheetName(sheet) }),
    el('span', { class: 'badge bookrules' + (r24 ? ' ruleset2024' : ''), id: 'book-pages-ruleset', text: r24 ? '2024 Rules' : '2014 Rules' }),
    printBtn]);
  var legend = el('p', { class: 'bplegend', id: 'book-pages-legend' });
  function list(items) {
    return el('dl', { class: 'bplist' }, items.reduce(function (acc, it) {
      acc.push(el('dt', {}, [el('span', { class: 'bpkind', text: it.label }), el('span', { class: 'bpval', text: it.value })]));
      acc.push(el('dd', {}, [it.refs ? el('span', { class: 'bpref', text: B.refText(it.refs) }) : el('span', { class: 'bpref custom', text: 'Custom' }), it.note ? el('small', { class: 'bpnote', text: it.note }) : null]));
      return acc;
    }, []));
  }
  var kids = [head, legend];
  kids.push(el('section', { class: 'bpsec', id: 'book-pages-main' }, [rows.length ? list(rows) : el('p', { class: 'mmsg', text: 'Fill in Race, Class & level and Background on the sheet to see their pages here.' })]));
  if (sheet.type !== 'familiar') {
    var sk = [el('h3', { text: 'Your Spells' })];
    if (!spellGroups.length) sk.push(el('p', { class: 'mmsg', text: 'No spells on this sheet yet.' }));
    spellGroups.forEach(function (g) {
      sk.push(el('h4', { class: 'bpgroup', text: g.title }));
      sk.push(el('dl', { class: 'bplist bpspells' }, g.items.reduce(function (acc, s) {
        acc.push(el('dt', {}, [el('span', { class: 'bpval', text: s.name })]));
        acc.push(el('dd', {}, [s.page ? el('span', { class: 'bpref', text: ab + ' p. ' + s.page }) : el('span', { class: 'bpref custom', text: 'Custom' })]));
        return acc;
      }, [])));
    });
    kids.push(el('section', { class: 'bpsec', id: 'book-pages-spells' }, sk));
  }
  kids.push(el('section', { class: 'bpsec', id: 'book-pages-quick' }, [el('h3', { text: 'Quick Table Rules' }),
    el('dl', { class: 'bplist' }, quick.reduce(function (acc, q) { acc.push(el('dt', {}, [el('span', { class: 'bpval', text: q[0] })]), el('dd', {}, [el('span', { class: 'bpref', text: ab + ' p. ' + q[1] })])); return acc; }, []))]));
  var ta = el('textarea', { id: 'book-pages-notes', rows: 3, 'aria-label': 'My page notes', placeholder: 'Campaign books, supplements or homebrew pages\u2026' });
  ta.value = typeof d[BOOK_NOTES_KEY] === 'string' ? d[BOOK_NOTES_KEY] : '';
  var st = el('span', { class: 'nedst', id: 'book-pages-notes-status', text: 'Saved automatically' });
  var timer = null;
  function persist() { clearTimeout(timer); timer = null; st.textContent = saveBookNotes(sheet.id, ta.value) ? 'Saved \u2713' : 'NOT SAVED \u2013 storage full?'; }
  ta.addEventListener('input', function () { st.textContent = 'Saving\u2026'; clearTimeout(timer); timer = setTimeout(persist, 300); });
  kids.push(el('section', { class: 'bpsec', id: 'book-pages-notes-sec' }, [el('h3', {}, [el('label', { for: 'book-pages-notes', text: 'My page notes' })]), ta, el('div', { class: 'bpnotesfoot' }, [st])]));
  kids.push(el('button', { class: 'btn alt', id: 'book-pages-close', text: 'Close', onclick: function () { if (timer) persist(); closeModal(); } }));
  legend.textContent = B.legend(used).join(' \u00b7 ');
  openModal('Book Pages', kids);
  modalEl.classList.add('tall', 'bookpagesmodal');
  modalEl.id = 'book-pages-modal';
}

/* ---------- settings ---------- */
/* v43: Settings is organized into sections. The cog opens a section menu; a section opens inside the same modal with a Back button. */
var SETTINGS_VIEW = 'menu', SETTINGS_QUERY = '';
var SETTINGS_SECTIONS = [
  { id: 'sheet', title: 'Sheet & building', desc: 'Builder, Quick character, Level-up, Auto-math, Character art, Familiar link, Play as a monster', keys: ['build', 'quick', 'level', 'auto', 'art', 'famlink', 'monsterHero'] },
  { id: 'playing', title: 'Playing', desc: 'Play mode, Dice roller, Lock mode, Notes button, Book page references', keys: ['play', 'dice', 'lock', 'notesBtn', 'equipBtn', 'bookPagesDrawer', 'bookPageBadges'] },
  { id: 'sound', title: 'Sound & feel', desc: 'Sounds, Ambient soundscapes, Haptics', keys: ['sounds', 'amb', 'haptics'] },
  { id: 'table', title: 'Table & DM', desc: 'Table connect, Table map, DM tools, AI Dungeon Master, Keep ghost tokens, Map add-ons', keys: ['table', 'map', 'dm', 'tapRemove', 'textBoxes', 'zoomView', 'autoHideBar', 'aiDm', 'ghosts', 'dmBoard', 'clouds', 'birds', 'minis', 'snow', 'rain', 'mist', 'embers', 'tint', 'ping', 'props', 'wildlife', 'maplib', 'aoe', 'ruler', 'lights', 'pins', 'draw', 'statuses', 'hazards', 'dragons'] },
  { id: 'backup', title: 'Backup & data', desc: 'Export all / Import, Back up all / Restore', keys: [] }
];
function openSettings() { SETTINGS_VIEW = 'menu'; SETTINGS_QUERY = ''; renderSettings(); }
function settingsCount(sec) { var on = sec.keys.filter(function (k) { return !!ST[k]; }).length; return on + ' of ' + sec.keys.length + ' on'; }
function renderSettings() {
  function sw(id, key, title, desc, after) {
    var c = el('input', { type: 'checkbox', class: 'switch', id: id, role: 'switch', 'aria-label': title });
    c.checked = !!ST[key];
    c.addEventListener('change', function () { var s = Object.assign({}, ST); s[key] = c.checked; setSettings(s); route(); toast(title + (c.checked ? ' on' : ' off')); if (after && c.checked) after(); if (modalEl && modalEl.classList.contains('settingsmodal')) renderSettings(); });
    return el('label', { class: 'swrow' }, [el('span', { class: 'swt' }, [el('b', { text: title }), el('small', { text: desc })]), c]);
  }
  var SW = {
    'set-play': function () { return sw('set-play', 'play', 'Play mode', 'A Play tab on characters: HP, spell slots, hit dice, death saves, rests.'); },
    'set-dice': function () { return sw('set-dice', 'dice', 'Dice roller', 'Tap skills, saves, abilities, initiative and attacks to roll. Adds the dice tray button.'); },
    'set-auto': function () { return sw('set-auto', 'auto', 'Auto-math', 'Calculates modifiers, proficiency, skills, saves, passive Perception, initiative and spell DC/attack. Never overwrites numbers you typed without asking.'); },
    'set-build': function () { return sw('set-build', 'build', 'Character builder', 'A step-by-step "Build a character" button on the home screen (SRD races, classes and spells, or your own).'); },
    'set-quick': function () { return sw('set-quick', 'quick', 'Quick character', 'A "Quick character" button on the home screen: pick a level and get a complete, ready-to-play SRD character in one tap.'); },
    'set-level': function () { return sw('set-level', 'level', 'Level-up helper', 'A Level up button on characters: HP, slots, features, ASI and new spells, with a preview and Undo.'); },
    'set-art': function () { return sw('set-art', 'art', 'Character art', 'A "Create art from description" button next to the portrait photo picker. Uploading your own photo always works.'); },
    'set-sounds': function () { return sw('set-sounds', 'sounds', 'Sounds', 'Dice clatter on every roll, with a flourish for a natural 20 and a low drop for a natural 1. Also damage, heal and long rest. On iPhone the ring/silent switch mutes web sounds.', function () { unlockAudio(); playSound('roll'); }); },
    'set-famlink': function () { return sw('set-famlink', 'famlink', 'Familiar link', 'Link a familiar sheet to its character: a Familiar row on the character, a "Familiar of" line on the familiar, and a tag on the home screen. The sheets stay separate.'); },
    'set-lock': function () { return sw('set-lock', 'lock', 'Lock mode', 'A padlock button on each sheet. A locked sheet keeps its stats read-only so they are not changed by accident; Play, dice, conditions, share and print still work.'); },
    'set-book-pages-drawer': function () { return sw('set-book-pages-drawer', 'bookPagesDrawer', 'Book Pages drawer', 'A Book Pages button on each character sheet (and familiar sheet). It opens a page-number cheat sheet for that character: race, class & subclass, background, feats and spells, using the 2014 or 2024 book that matches the sheet, plus quick table rules pages and your own page notes.'); },
    'set-book-page-badges': function () { return sw('set-book-page-badges', 'bookPageBadges', 'Inline page badges', 'Small muted page tags (for example "PHB p. 112") next to Race, Class & level, Background, feats and each spell on the character sheet. Printed PDFs stay unchanged.'); },
    'set-notesbtn': function () { return sw('set-notesbtn', 'notesBtn', 'Notes button', 'A floating 📝 Notes button on character and familiar screens, next to the Ambient noise button. It opens the same notes as the Notes button on the home-screen card, in a pop-up over the current screen; closing it returns you to where you were.'); },
    'set-equipbtn': function () { return sw('set-equipbtn', 'equipBtn', 'Floating equipment button', 'A floating 🎒 Equipment button on character sheets, next to the Notes button. It opens the same equipment and coins as the Combat tab, and you can edit them even when the sheet is locked.'); },
    'set-haptics': function () { return sw('set-haptics', 'haptics', 'Haptics', 'A buzz on rolls, stronger for a natural 20 or 1.', function () { haptic(HAP.roll); }); },
    'set-table': function () { return sw('set-table', 'table', 'Table connect', 'Adds "Join table" to each character on the home screen: join the DM\u2019s session with a code or QR. Your character shares only a short summary (name, portrait, HP, AC, conditions, spell slots, concentration), never the full sheet or notes.'); },
    'set-map': function () { return sw('set-map', 'map', 'Table map', 'Shows a "Map" button on a character that has joined the table: see the DM’s table map, tokens and fog of war. On the DM page it adds a Map tab.'); },
    'set-dm-board': function () { return sw('set-dm-board', 'dmBoard', 'Movable DM panels (desktop)', 'On a computer, arrange the collapsible DM panels into 2 or 3 columns by dragging a panel by its header. Your layout is saved on that computer, with 2 cols / 3 cols and Reset layout buttons. Phones keep the usual stacked layout. Off: the DM page stays exactly as before.'); },
    'set-ghosts': function () { return sw('set-ghosts', 'ghosts', 'Keep ghost tokens', 'DM map: when a player disconnects or leaves, their token (and their familiar\u2019s) stays on the map as a faded ghost instead of being removed. It comes back to normal when the same character rejoins. Off: tokens are removed as before.'); },
    'set-clouds': function () { return sw('set-clouds', 'clouds', 'Drifting clouds', 'DM map add-on: soft, see-through clouds drift slowly across the map with faint shadows. On the DM page’s Map tab you choose how many, how visible, and whether players see them too.'); },
    'set-birds': function () { return sw('set-birds', 'birds', 'Birds', 'DM map add-on: every so often a small flock or a lone raven glides across the map with a small shadow, then nothing for a while. On the DM page’s Map tab you choose how often, and whether players see them too.'); },
    'set-snow': function () { return sw('set-snow', 'snow', 'Snow & blizzard', 'DM map add-on: drifting snowflakes (Light snow) or wind-swept snow streaks and flurries (Blizzard). On the DM page’s Map tab you choose Off, Light snow or Blizzard for each table.'); },
    'set-rain': function () { return sw('set-rain', 'rain', 'Rain & lightning', 'DM map add-on: slanted rain streaks (Rain), or heavier rain with occasional soft lightning flashes (Storm). On the DM page’s Map tab you choose Off, Rain or Storm for each table.'); },
    'set-mist': function () { return sw('set-mist', 'mist', 'Ground mist', 'DM map add-on: soft, low rolling mist drifts across the map. It is only atmosphere and never hides anything (not the fog of war). On the DM page’s Map tab you turn it on for each table.'); },
    'set-embers': function () { return sw('set-embers', 'embers', 'Embers & fireflies', 'DM map add-on: rising warm glowing sparks (Embers) or lazily drifting glowing fireflies (Fireflies). On the DM page’s Map tab you choose Off, Embers or Fireflies for each table.'); },
    'set-tint': function () { return sw('set-tint', 'tint', 'Day / Night tint', 'DM map add-on: a light color tint over the map: Dusk, Moonlight, Torchlight or Arctic twilight. Tokens and the grid stay readable. On the DM page’s Map tab you choose the tint for each table.'); },
    'set-ping': function () { return sw('set-ping', 'ping', 'Map ping', 'DM map add-on: point at a spot on the map with a pulsing ring that fades after a moment, shown on the DM map, the table display and players’ maps. On the DM page’s Map tab you turn it on for each table and choose DM only or Everyone.'); },
    'set-props': function () { return sw('set-props', 'props', 'Map props', 'DM map add-on: 27 sculpted 3D tabletop scatter props (campfire, tent, wagon, treasure chests, doors, barrels, trees, bushes and more) with no stand underneath, only a soft shadow. On the DM page’s Map tab a “Map props” section lets you add, resize, drag, lock and delete props on each table.'); },
    'set-wildlife': function () { return sw('set-wildlife', 'wildlife', 'Peeking wildlife', 'DM map add-on: every so often a wild animal (fox, arctic fox, rabbit, deer, owl, raccoon or squirrel) pops its head out from behind a bush, tree, rock or other prop, looks around, and ducks back in. On the DM page’s Map tab you turn it Off or On for each table.'); },
    'set-maplib': function () { return sw('set-maplib', 'maplib', 'Map library', 'DM map add-on: adds a “Map library…” button on the DM page’s Map tab with 33 built-in maps (Icewind Dale full region, labeled Ten-Towns map, all 10 Ten-Towns and 21 battle maps across Arctic, Town, Dungeons and Wilderness packs) plus a “My maps” tab where you can upload, name, rename and reuse your own saved maps.'); },
    'set-aoe': function () { return sw('set-aoe', 'aoe', 'Spell templates (AoE)', 'DM map add-on: drop translucent spell area templates (Circle, Cone, Line, Cube) scaled to the grid (5 ft per square) in Fire, Ice, Arcane, Poison or Radiant colors.'); },
    'set-ruler': function () { return sw('set-ruler', 'ruler', 'Distance ruler', 'DM & player map add-on: drag between any two points or tokens to measure exact distance in feet and squares (5 ft per square).'); },
    'set-lights': function () { return sw('set-lights', 'lights', 'Torch & light auras', 'DM map add-on: attach Torch, Lantern, Light cantrip, Campfire or Daylight auras to tokens and props. Cuts bright & dim light pools through Day / Night tint.'); },
    'set-pins': function () { return sw('set-pins', 'pins', 'Map pins & party tracker', 'DM map add-on: drop Party, Town / Quest, Danger or Note pins on the map, with an optional DM-only lock so secret pins never show on the table display or players’ maps.'); },
    'set-draw': function () { return sw('set-draw', 'draw', 'Freehand drawing & routes', 'DM map add-on: sketch travel paths, terrain or secret outlines right on the map in six colors and three line widths, with Undo and Clear.'); },
    'set-statuses': function () { return sw('set-statuses', 'statuses', 'Token status icons', 'DM map add-on: toggle crisp status badges (Concentrating, Prone, Bloodied, Poisoned, Blinded, Incapacitated, Invisible, Stunned) neatly on map tokens.'); },
    'set-hazards': function () { return sw('set-hazards', 'hazards', 'Lingering ground hazards', 'DM map add-on: drop animated floor effects (Fire patch, Poison cloud, Ice slick, Arcane circle, Darkness) that render underneath tokens.'); },
    'set-dragons': function () { return sw('set-dragons', 'dragons', 'Flying dragons', 'DM map add-on: animated colored dragons (White, Red, Black, Blue, Gold and Green) periodically soar across the map with flapping wings, undulating tails and ground shadows.'); },
    'set-minis': function () { return sw('set-minis', 'minis', 'Mini-style tokens', 'DM map add-on: tokens stand up as sculpted 3D tabletop minis on round stands in the token color, with shadows. Characters show their 2014 class mini (Male or Female, chosen on the sheet), monsters their 2014 Monster Manual mini. Monsters can be added by name with their 2014 size (Large takes 2\u00d72 squares, Huge 3\u00d73, Gargantuan 4\u00d74). Off: plain colored circle tokens.'); },
    'set-tap-remove': function () { return sw('set-tap-remove', 'tapRemove', 'Tap to remove on map', 'DM map: with Move tokens selected, click an item on a computer or tap or long-press it on a touch screen to show Remove. Right-click also works. Removes only that spell template, pin, drawing stroke, ground hazard or prop. Tokens stay as they are, and drawing mode still draws. Off: the map works as before.'); },
    'set-text-boxes': function () { return sw('set-text-boxes', 'textBoxes', 'Map text boxes', 'DM map add-on: adds a Text boxes tile to Map overlays & tools. Type a message, pick left, center or right alignment, text size, font, color and an outline, then drag a box on the map to place it. Drag a box to move it and a corner to resize it. Each box can be DM only or shown on the Table, hidden, and revealed with a fade or typewriter effect. Save messages as presets to reuse later. Off: the map works as before.'); },
    'set-zoom-view': function () { return sw('set-zoom-view', 'zoomView', 'Zoom table view', 'DM map: zoom and pan into part of a map, and the Table display shows exactly that view. Each screen of Table 1 and Table 2 keeps its own zoom and pan. Players\u2019 phones keep showing the whole map. Off: the Table always shows the full map.'); },
    'set-auto-hide-bar': function () { return sw('set-auto-hide-bar', 'autoHideBar', 'Auto-hide table display bar', 'Table display: the top bar (Connected, code, Full screen, Leave) and the screen name fade out after about 3 seconds without mouse, touch or key activity, and the mouse cursor hides too. Any movement, tap or key brings them back. Works on Table 1 and Table 2, full screen or not. Off: the bar stays as before.'); },
    'set-table2': function () { return sw('set-table2', 'table2', 'Table 2', 'Adds a second display, Table 2, with its own four screens, controlled from the same DM screen. The home screen top bar gets a "Table 2" button next to "Table 1", and the DM page shows the Table 2 link. A second computer opens it and enters the same join code and Table Passcode. The DM page gets a Table 1 / Table 2 picker to choose which display\u2019s four screens to edit, so both can show different maps and tokens at the same time. Off: the app stays as before, with the one display called Table 1.'); },
    'set-ai-dm': function () { return sw('set-ai-dm', 'aiDm', 'AI Dungeon Master', 'Adds an "AI DM" button next to DM on the home screen. The AI DM hosts a normal table session that players join with the room code; players speak or type their actions on their phones, and the AI DM narrates on this device\u2019s speaker and runs the map, monsters, dice prompts, whispers and loot. Needs your own AI key (a free Google Gemini key works), saved only on this device. Off: the app stays exactly as before.'); },
    'set-dm': function () { return sw('set-dm', 'dm', 'DM tools', 'Shows a "DM tools" link on the home screen: start a session, get a join code and QR, and see the party live.'); },
  };
  function backBtn() {
    return el('button', { type: 'button', class: 'btn alt small setback', id: 'settings-back', text: '\u2039 Back', onclick: function () { SETTINGS_VIEW = 'menu'; SETTINGS_QUERY = ''; renderSettings(); } });
  }
  function themeRow() {
    return el('div', { class: 'swrow themerow' }, [el('span', { class: 'swt' }, [el('b', { text: 'Appearance' }), el('small', { text: 'App screens only — printed PDFs always stay parchment.' })]),
      el('div', { class: 'seg', role: 'radiogroup', 'aria-label': 'Appearance' }, [['light', 'Light'], ['dark', 'Dark'], ['auto', 'Match device']].map(function (t) {
        return el('button', { type: 'button', class: 'segb' + (ST.theme === t[0] ? ' on' : ''), id: 'theme-' + t[0], role: 'radio', 'aria-checked': String(ST.theme === t[0]), text: t[1],
          onclick: function () { setSettings(Object.assign({}, ST, { theme: t[0] })); applyTheme(); renderSettings(); } });
      }))]);
  }
  function backupBlock() {
    var fi = el('input', { type: 'file', accept: '.json,application/json', hidden: true, id: 'settings-import-file' });
    fi.addEventListener('change', function () { if (fi.files && fi.files[0]) importFile(fi.files[0]); fi.value = ''; });
    var ri = el('input', { type: 'file', accept: '.json,application/json', hidden: true, id: 'settings-restore-file' });
    ri.addEventListener('change', function () { if (ri.files && ri.files[0]) restoreFile(ri.files[0]); ri.value = ''; });
    return el('div', { class: 'setbackup', id: 'settings-backup' }, [
      el('h3', { class: 'setsub', text: 'Back up all / Restore' }),
      el('p', { class: 'phint', text: 'Back up everything (all sheets, portraits, play state and settings) to a file, or restore from a backup file.' }),
      el('div', { class: 'row' }, [
        el('button', { class: 'btn', id: 'settings-backup-btn', text: 'Back up all', onclick: backupAll }),
        el('button', { class: 'btn alt', id: 'settings-restore-btn', text: 'Restore\u2026', onclick: function () { ri.click(); } })]),
      el('h3', { class: 'setsub', text: 'Export all / Import' }),
      el('p', { class: 'phint', text: 'Import adds sheets from a file without deleting anything.' }),
      el('div', { class: 'row' }, [
        el('button', { class: 'btn alt', id: 'settings-export-btn', text: 'Export all', onclick: exportAll }),
        el('button', { class: 'btn alt', id: 'settings-import-btn', text: 'Import', onclick: function () { fi.click(); } })]),
      fi, ri]);
  }
  function sectionBody(id) {
    if (id === 'sheet') return [
    sw('set-build', 'build', 'Character builder', 'A step-by-step "Build a character" button on the home screen (SRD races, classes and spells, or your own).'),
    sw('set-quick', 'quick', 'Quick character', 'A "Quick character" button on the home screen: pick a level and get a complete, ready-to-play SRD character in one tap.'),
    sw('set-level', 'level', 'Level-up helper', 'A Level up button on characters: HP, slots, features, ASI and new spells, with a preview and Undo.'),
    sw('set-auto', 'auto', 'Auto-math', 'Calculates modifiers, proficiency, skills, saves, passive Perception, initiative and spell DC/attack. Never overwrites numbers you typed without asking.'),
    sw('set-art', 'art', 'Character art', 'A "Create art from description" button next to the portrait photo picker. Uploading your own photo always works.'),
    sw('set-famlink', 'famlink', 'Familiar link', 'Link a familiar sheet to its character: a Familiar row on the character, a "Familiar of" line on the familiar, and a tag on the home screen. The sheets stay separate.'),
    sw('set-monster-hero', 'monsterHero', 'Play as a monster', 'Make a playable hero whose species is a monster, like an Owlbear. New character > Blank sheet: a Monster drop-down appears above Race on the new sheet. Picking a monster makes a Custom (Monster) character and copies that monster\u2019s stats in once as a starting point; everything stays editable by hand. The Table mini card gets a Monster drop-down above Race. Off: the app stays exactly as before.'),
    ];
    if (id === 'playing') return [
    sw('set-play', 'play', 'Play mode', 'A Play tab on characters: HP, spell slots, hit dice, death saves, rests.'),
    sw('set-dice', 'dice', 'Dice roller', 'Tap skills, saves, abilities, initiative and attacks to roll. Adds the dice tray button.'),
    sw('set-lock', 'lock', 'Lock mode', 'A padlock button on each sheet. A locked sheet keeps its stats read-only so they are not changed by accident; Play, dice, conditions, share and print still work.'),
    sw('set-notesbtn', 'notesBtn', 'Notes button', 'A floating 📝 Notes button on character and familiar screens, next to the Ambient noise button. It opens the same notes as the Notes button on the home-screen card, in a pop-up over the current screen; closing it returns you to where you were.'),
    sw('set-equipbtn', 'equipBtn', 'Floating equipment button', 'A floating 🎒 Equipment button on character sheets, next to the Notes button. It opens the same equipment and coins as the Combat tab, and you can edit them even when the sheet is locked.'),
    sw('set-book-pages-drawer', 'bookPagesDrawer', 'Book Pages drawer', 'A Book Pages button on each character sheet (and familiar sheet). It opens a page-number cheat sheet for that character: race, class & subclass, background, feats and spells, using the 2014 or 2024 book that matches the sheet, plus quick table rules pages and your own page notes.'),
    sw('set-book-page-badges', 'bookPageBadges', 'Inline page badges', 'Small muted page tags (for example "PHB p. 112") next to Race, Class & level, Background, feats and each spell on the character sheet. Printed PDFs stay unchanged.'),
    ];
    if (id === 'sound') return [
    sw('set-sounds', 'sounds', 'Sounds', 'Dice clatter on every roll, with a flourish for a natural 20 and a low drop for a natural 1. Also damage, heal and long rest. On iPhone the ring/silent switch mutes web sounds.', function () { unlockAudio(); playSound('roll'); }),
    ].concat(ambSettingsBlock(), [
    sw('set-haptics', 'haptics', 'Haptics', 'A buzz on rolls, stronger for a natural 20 or 1.', function () { haptic(HAP.roll); }),
      hapticsSupported() ? null : el('p', { class: 'phint', id: 'haptics-note', text: 'This device doesn’t support haptics (iPhone needs iOS 18 or newer; some browsers and desktops have no vibration). The switch is saved but does nothing here.' })]);
    if (id === 'table') return [
    sw('set-table', 'table', 'Table connect', 'Adds "Join table" to each character on the home screen: join the DM\u2019s session with a code or QR. Your character shares only a short summary (name, portrait, HP, AC, conditions, spell slots, concentration), never the full sheet or notes.'),
    sw('set-map', 'map', 'Table map', 'Shows a "Map" button on a character that has joined the table: see the DM’s table map, tokens and fog of war. On the DM page it adds a Map tab.'),
    sw('set-dm', 'dm', 'DM tools', 'Shows a "DM tools" link on the home screen: start a session, get a join code and QR, and see the party live.'),
    sw('set-table2', 'table2', 'Table 2', 'Adds a second display, Table 2, with its own four screens, controlled from the same DM screen. The home screen top bar gets a "Table 2" button next to "Table 1", and the DM page shows the Table 2 link. A second computer opens it and enters the same join code and Table Passcode. The DM page gets a Table 1 / Table 2 picker to choose which display\u2019s four screens to edit, so both can show different maps and tokens at the same time. Off: the app stays as before, with the one display called Table 1.'),
    sw('set-tap-remove', 'tapRemove', 'Tap to remove on map', 'DM map: with Move tokens selected, click an item on a computer or tap or long-press it on a touch screen to show Remove. Right-click also works. Removes only that spell template, pin, drawing stroke, ground hazard or prop. Tokens stay as they are, and drawing mode still draws. Off: the map works as before.'),
    sw('set-text-boxes', 'textBoxes', 'Map text boxes', 'DM map add-on: adds a Text boxes tile to Map overlays & tools. Type a message, pick left, center or right alignment, text size, font, color and an outline, then drag a box on the map to place it. Drag a box to move it and a corner to resize it. Each box can be DM only or shown on the Table, hidden, and revealed with a fade or typewriter effect. Save messages as presets to reuse later. Off: the map works as before.'),
    sw('set-zoom-view', 'zoomView', 'Zoom table view', 'DM map: zoom and pan into part of a map, and the Table display shows exactly that view. Each screen of Table 1 and Table 2 keeps its own zoom and pan. Players\u2019 phones keep showing the whole map. Off: the Table always shows the full map.'),
    sw('set-auto-hide-bar', 'autoHideBar', 'Auto-hide table display bar', 'Table display: the top bar (Connected, code, Full screen, Leave) and the screen name fade out after about 3 seconds without mouse, touch or key activity, and the mouse cursor hides too. Any movement, tap or key brings them back. Works on Table 1 and Table 2, full screen or not. Off: the bar stays as before.'),
    sw('set-ai-dm', 'aiDm', 'AI Dungeon Master', 'Adds an "AI DM" button next to DM on the home screen. The AI DM hosts a normal table session that players join with the room code; players speak or type their actions on their phones, and the AI DM narrates on this device\u2019s speaker and runs the map, monsters, dice prompts, whispers and loot. Needs your own AI key (a free Google Gemini key works), saved only on this device. Off: the app stays exactly as before.'),
    sw('set-ghosts', 'ghosts', 'Keep ghost tokens', 'DM map: when a player disconnects or leaves, their token (and their familiar\u2019s) stays on the map as a faded ghost instead of being removed. It comes back to normal when the same character rejoins. Off: tokens are removed as before.'),
    sw('set-dm-board', 'dmBoard', 'Movable DM panels (desktop)', 'On a computer, arrange the collapsible DM panels into 2 or 3 columns by dragging a panel by its header. Your layout is saved on that computer, with 2 cols / 3 cols and Reset layout buttons. Phones keep the usual stacked layout. Off: the DM page stays exactly as before.'),
      el('h3', { class: 'setsub', id: 'settings-addons-head', text: 'Map add-ons' }),
    sw('set-clouds', 'clouds', 'Drifting clouds', 'DM map add-on: soft, see-through clouds drift slowly across the map with faint shadows. On the DM page’s Map tab you choose how many, how visible, and whether players see them too.'),
    sw('set-birds', 'birds', 'Birds', 'DM map add-on: every so often a small flock or a lone raven glides across the map with a small shadow, then nothing for a while. On the DM page’s Map tab you choose how often, and whether players see them too.'),
    sw('set-minis', 'minis', 'Mini-style tokens', 'DM map add-on: tokens stand up as sculpted 3D tabletop minis on round stands in the token color, with shadows. Characters show their 2014 class mini (Male or Female, chosen on the sheet), monsters their 2014 Monster Manual mini. Monsters can be added by name with their 2014 size (Large takes 2\u00d72 squares, Huge 3\u00d73, Gargantuan 4\u00d74). Off: plain colored circle tokens.'),
    sw('set-snow', 'snow', 'Snow & blizzard', 'DM map add-on: drifting snowflakes (Light snow) or wind-swept snow streaks and flurries (Blizzard). On the DM page’s Map tab you choose Off, Light snow or Blizzard for each table.'),
    sw('set-rain', 'rain', 'Rain & lightning', 'DM map add-on: slanted rain streaks (Rain), or heavier rain with occasional soft lightning flashes (Storm). On the DM page’s Map tab you choose Off, Rain or Storm for each table.'),
    sw('set-mist', 'mist', 'Ground mist', 'DM map add-on: soft, low rolling mist drifts across the map. It is only atmosphere and never hides anything (not the fog of war). On the DM page’s Map tab you turn it on for each table.'),
    sw('set-embers', 'embers', 'Embers & fireflies', 'DM map add-on: rising warm glowing sparks (Embers) or lazily drifting glowing fireflies (Fireflies). On the DM page’s Map tab you choose Off, Embers or Fireflies for each table.'),
    sw('set-tint', 'tint', 'Day / Night tint', 'DM map add-on: a light color tint over the map: Dusk, Moonlight, Torchlight or Arctic twilight. Tokens and the grid stay readable. On the DM page’s Map tab you choose the tint for each table.'),
    sw('set-ping', 'ping', 'Map ping', 'DM map add-on: point at a spot on the map with a pulsing ring that fades after a moment, shown on the DM map, the table display and players’ maps. On the DM page’s Map tab you turn it on for each table and choose DM only or Everyone.'),
    sw('set-props', 'props', 'Map props', 'DM map add-on: 27 sculpted 3D tabletop scatter props (campfire, tent, wagon, treasure chests, doors, barrels, trees, bushes and more) with no stand underneath, only a soft shadow. On the DM page’s Map tab a “Map props” section lets you add, resize, drag, lock and delete props on each table.'),
    sw('set-wildlife', 'wildlife', 'Peeking wildlife', 'DM map add-on: every so often a wild animal (fox, arctic fox, rabbit, deer, owl, raccoon or squirrel) pops its head out from behind a bush, tree, rock or other prop, looks around, and ducks back in. On the DM page’s Map tab you turn it Off or On for each table.'),
    sw('set-maplib', 'maplib', 'Map library', 'DM map add-on: adds a “Map library…” button on the DM page’s Map tab with 33 built-in maps (Icewind Dale full region, labeled Ten-Towns map, all 10 Ten-Towns and 21 battle maps across Arctic, Town, Dungeons and Wilderness packs) plus a “My maps” tab where you can upload, name, rename and reuse your own saved maps.'),
    sw('set-aoe', 'aoe', 'Spell templates (AoE)', 'DM map add-on: drop translucent spell area templates (Circle, Cone, Line, Cube) scaled to the grid (5 ft per square) in Fire, Ice, Arcane, Poison or Radiant colors.'),
    sw('set-ruler', 'ruler', 'Distance ruler', 'DM & player map add-on: drag between any two points or tokens to measure exact distance in feet and squares (5 ft per square).'),
    sw('set-lights', 'lights', 'Torch & light auras', 'DM map add-on: attach Torch, Lantern, Light cantrip, Campfire or Daylight auras to tokens and props. Cuts bright & dim light pools through Day / Night tint.'),
    sw('set-pins', 'pins', 'Map pins & party tracker', 'DM map add-on: drop Party, Town / Quest, Danger or Note pins on the map, with an optional DM-only lock so secret pins never show on the table display or players’ maps.'),
    sw('set-draw', 'draw', 'Freehand drawing & routes', 'DM map add-on: sketch travel paths, terrain or secret outlines right on the map in six colors and three line widths, with Undo and Clear.'),
    sw('set-statuses', 'statuses', 'Token status icons', 'DM map add-on: toggle crisp status badges (Concentrating, Prone, Bloodied, Poisoned, Blinded, Incapacitated, Invisible, Stunned) neatly on map tokens.'),
    sw('set-hazards', 'hazards', 'Lingering ground hazards', 'DM map add-on: drop animated floor effects (Fire patch, Poison cloud, Ice slick, Arcane circle, Darkness) that render underneath tokens.'),
    sw('set-dragons', 'dragons', 'Flying dragons', 'DM map add-on: animated colored dragons (White, Red, Black, Blue, Gold and Green) periodically soar across the map with flapping wings, undulating tails and ground shadows.'),
    ];
    if (id === 'backup') return [backupBlock()];
    return [];
  }
  var kids = [], title = 'Settings';
  var q = SETTINGS_QUERY.trim().toLowerCase();
  if (SETTINGS_VIEW === 'menu') {
    var inp = el('input', { type: 'search', id: 'settings-search', class: 'setsearch', placeholder: 'Search settings\u2026', 'aria-label': 'Search settings', autocomplete: 'off' });
    inp.value = SETTINGS_QUERY;
    inp.addEventListener('input', function () {
      SETTINGS_QUERY = inp.value;
      var pos = inp.selectionStart;
      renderSettings();
      var n = document.getElementById('settings-search'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { /* ignore */ } }
    });
    var clr = el('button', { type: 'button', class: 'btn alt small setclear', id: 'settings-search-clear', 'aria-label': 'Clear search', text: '\u00d7', hidden: !SETTINGS_QUERY,
      onclick: function () { SETTINGS_QUERY = ''; renderSettings(); var n = document.getElementById('settings-search'); if (n) n.focus(); } });
    kids.push(el('div', { class: 'setsearchrow' }, [inp, clr]));
    if (q) {
      var hits = [];
      SETTINGS_SECTIONS.forEach(function (sec) {
        if (sec.id === 'backup') {
          if ('backup data export all import back up restore'.indexOf(q) >= 0 || sec.title.toLowerCase().indexOf(q) >= 0) hits.push(el('h3', { class: 'setsub', text: 'Backup & data' }), backupBlock());
          return;
        }
        var ids = { sheet: ['set-build', 'set-quick', 'set-level', 'set-auto', 'set-art', 'set-famlink'], playing: ['set-play', 'set-dice', 'set-lock', 'set-notesbtn', 'set-equipbtn', 'set-book-pages-drawer', 'set-book-page-badges'], sound: ['set-sounds', 'set-amb', 'set-haptics'], table: ['set-table', 'set-map', 'set-dm', 'set-ai-dm', 'set-table2', 'set-tap-remove', 'set-text-boxes', 'set-zoom-view', 'set-auto-hide-bar', 'set-ghosts', 'set-dm-board', 'set-clouds', 'set-birds', 'set-minis', 'set-snow', 'set-rain', 'set-mist', 'set-embers', 'set-tint', 'set-ping', 'set-props', 'set-wildlife', 'set-maplib', 'set-aoe', 'set-ruler', 'set-lights', 'set-pins', 'set-draw', 'set-statuses', 'set-hazards', 'set-dragons'] }[sec.id];
        ids.forEach(function (sid) {
          var row = sid === 'set-amb' ? ambSettingsBlock()[0] : (SW[sid] ? SW[sid]() : null);
          if (!row) return;
          var txt = (row.textContent || '').toLowerCase();
          if (txt.indexOf(q) >= 0) hits.push(el('p', { class: 'setfrom', text: sec.title + (sid === 'set-clouds' || sid === 'set-birds' || sid === 'set-minis' || /^set-(snow|rain|mist|embers|tint|ping|props|wildlife|maplib|aoe|ruler|lights|pins|draw|statuses|hazards|dragons)$/.test(sid) ? ' \u203a Map add-ons' : '') }), row);
        });
      });
      if ('appearance theme light dark'.indexOf(q) >= 0) hits.push(themeRow());
      kids.push(el('div', { class: 'setresults', id: 'settings-results' }, hits.length ? hits : [el('p', { class: 'mmsg', id: 'settings-noresults', text: 'No settings match \u201c' + SETTINGS_QUERY.trim() + '\u201d.' })]));
    } else {
      kids.push(el('div', { class: 'setmenu', id: 'settings-menu' }, SETTINGS_SECTIONS.map(function (sec) {
        return el('button', { type: 'button', class: 'setsec', id: 'settings-sec-' + sec.id, onclick: function () { SETTINGS_VIEW = sec.id; renderSettings(); } }, [
          el('span', { class: 'setsect' }, [el('b', { text: sec.title }), el('small', { text: sec.desc })]),
          sec.keys.length ? el('span', { class: 'setcount', id: 'settings-count-' + sec.id, text: settingsCount(sec) }) : null,
          el('span', { class: 'setchev', 'aria-hidden': 'true', text: '\u203a' })]);
      })));
      kids.push(themeRow());
      kids.push(el('p', { class: 'mmsg', text: 'Spell details, conditions, sharing, notes (on the home screen) and backups are always available. Settings are saved on this device.' }));
    }
  } else {
    var sec = SETTINGS_SECTIONS.filter(function (x) { return x.id === SETTINGS_VIEW; })[0] || SETTINGS_SECTIONS[0];
    title = sec.title;
    kids.push(el('div', { class: 'setbackrow' }, [backBtn(), sec.keys.length ? el('span', { class: 'setcount', id: 'settings-count-' + sec.id, text: settingsCount(sec) }) : null]));
    kids = kids.concat(sectionBody(sec.id));
  }
  kids.push(el('button', { class: 'btn alt', id: 'settings-close', text: 'Done', onclick: closeModal }));
  openModal(title, kids);
  if (modalEl) modalEl.classList.add('settingsmodal');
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
  var payload = { format: FORMAT, version: FORMAT_VERSION, kind: 'backup', app: 'sheets-v' + APP_VERSION, exported: new Date().toISOString(), settings: ST, rolls: loadRolls(), sheets: sheets };
  shareOrDownload(JSON.stringify(payload), 'character-sheets-backup-' + stamp() + '.json', 'Character Sheets backup', 'Backup shared');
}
function remapOwners31(map) {   // v31: a sheet got a new id on import/restore: point familiar links at the new id
  if (!map || !Object.keys(map).length) return;
  loadAll().forEach(function (s) { if (s.type === 'familiar' && s.owner && map[s.owner]) { s.owner = map[s.owner]; save(s); } });
}
function cleanSheet(raw) {
  if (!raw || !TYPES[raw.type] || !raw.data || typeof raw.data !== 'object') return null;
  var now = Date.now();
  var o = { id: typeof raw.id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(raw.id) ? raw.id : uid(), type: raw.type, data: cleanData(raw.data),
    created: Number(raw.created) || now, updated: Number(raw.updated) || now };
  if (raw.locked === true) o.locked = true;
  if (raw.ruleset === '2024') o.ruleset = '2024';
  if (raw.type === 'familiar' && typeof raw.owner === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(raw.owner)) o.owner = raw.owner;
  return o;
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
  var before = loadAll(), added = 0, updated = 0, skipped = 0, failed = false, remap31 = {};
  if (replace) before.forEach(function (s) { try { localStorage.removeItem(PREFIX + s.id); } catch (e) { /* ignore */ } });
  good.forEach(function (inc) {
    var cur = replace ? null : loadOne(inc.id);
    if (cur && cur.type === inc.type) { if (inc.updated > (cur.updated || 0)) { if (save(inc)) updated++; else failed = true; } else skipped++; }
    else { if (cur) { var old31 = inc.id; inc.id = uid(); remap31[old31] = inc.id; } if (save(inc)) added++; else failed = true; }
  });
  remapOwners31(remap31);
  if (failed && replace) {
    loadAll().forEach(function (s) { try { localStorage.removeItem(PREFIX + s.id); } catch (e) { /* ignore */ } });
    before.forEach(save);
    closeModal(); toast('Restore failed (storage full?). Your sheets were left as they were.', 5000); route(); return;
  }
  if (replace && parsed.settings && typeof parsed.settings === 'object') { setSettings(parsed.settings); applyTheme(); if (!ST.amb) ambPause(); else ambSetVol(ST.ambVol); }
  closeModal();
  toast((replace ? 'Replaced: ' + added + ' sheets restored.' : 'Merged: ' + added + ' added, ' + updated + ' updated' + (skipped ? ', ' + skipped + ' already up to date' : '') + '.') + (failed ? ' Some could not be saved (storage full?).' : ''), 5000);
  route();
}


/* =====================================================================
   v8 features: theme, character builder, level-up helper, share (QR + file), session notes
   ===================================================================== */
var ABN = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
var XP_TABLE = [0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000];
var ALIGNMENTS = ['Lawful good', 'Neutral good', 'Chaotic good', 'Lawful neutral', 'Neutral', 'Chaotic neutral', 'Lawful evil', 'Neutral evil', 'Chaotic evil'];
var RULES = null, rulesP = null;
function loadRules() {
  if (RULES) return Promise.resolve(RULES);
  if (!rulesP) rulesP = fetch('assets/srd-rules.json').then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (j) { RULES = addExtraRaces(addPhbBackgrounds(j)); return j; }).catch(function (e) { rulesP = null; throw e; });
  return rulesP;
}
function spellList(is24) { return loadSpells().then(function (db) { var base = Object.keys(db.map).map(function (k) { return db.map[k]; }); return is24 && spells24() ? spells24().overlayList(base) : base; }); }
function hasClass(sp, cls) { var c = sp.cl; return Array.isArray(c) ? c.indexOf(cls) >= 0 : String(c || '').indexOf(cls) >= 0; }
function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
function modOf(score) { var n = parseInt(score, 10); return isFinite(n) ? Math.floor((n - 10) / 2) : 0; }
function firstSentence(t, max) { t = String(t || '').replace(/\s+/g, ' ').trim(); var m = /^(.+?[.!?])(\s|$)/.exec(t); var s = m ? m[1] : t; max = max || 170; return s.length > max ? s.slice(0, max - 1) + '\u2026' : s; }
/* v13: ability-score picker as buttons, one per pool slot (tracked by slot index, so equal rolled values are separate).
   Slots used by another ability are shown greyed out and disabled; this ability's own pick stays enabled and highlighted. */
function scorePicker(k, pool, chosen, usedBy, onpick, label) {
  var box = el('div', { class: 'spick', role: 'group', id: 'ab-' + k, 'aria-label': label });
  pool.forEach(function (v, j) {
    var mine = chosen[k] === String(j), used = !mine && usedBy.indexOf(String(j)) >= 0;
    var b = el('button', { type: 'button', class: 'spk' + (mine ? ' on' : '') + (used ? ' used' : ''), id: 'ab-' + k + '-' + j,
      'aria-pressed': String(mine), 'aria-label': label + ': ' + v + (used ? ' (already used)' : ''), disabled: used, text: String(v),
      onclick: function () { onpick(mine ? '' : String(j)); } });
    box.append(b);
  });
  if (!pool.length) box.append(el('span', { class: 'spnone', text: 'Roll first' }));
  return box;
}
function sel(id, opts, value, onchange, label) {
  var s = el('select', { id: id, 'aria-label': label || id });
  opts.forEach(function (o) { var v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : o; var op = el('option', { value: String(v), text: t }); if (String(v) === String(value)) op.selected = true; s.append(op); });
  if (onchange) s.addEventListener('change', function () { onchange(s.value); });
  return s;
}
function tin(id, value, oninput, label, ph, tag) {
  var i = el(tag || 'input', tag === 'textarea' ? { id: id, 'aria-label': label || id, placeholder: ph || '', rows: 3 } : { id: id, type: 'text', 'aria-label': label || id, placeholder: ph || '', autocomplete: 'off' });
  i.value = value == null ? '' : value;
  i.addEventListener('input', function () { oninput(i.value); if (i.tagName === 'TEXTAREA') grow(i); });
  return i;
}
function fl(label, ctl) { return el('label', { class: 'fld full' }, [el('span', { class: 'lbl', text: label }), ctl]); }

/* ---------- theme ---------- */
function applyTheme() {
  var t = ST.theme, root = document.documentElement;
  if (t === 'light' || t === 'dark') root.setAttribute('data-theme', t); else root.removeAttribute('data-theme');
  var dark = t === 'dark' || (t !== 'light' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) { m.setAttribute('content', dark ? '#1d1812' : '#f4ead5'); });
}

/* =====================================================================
   v16: all 13 backgrounds of the 2014 rulebook, with their variants.
   Mechanical values (skills, tools, languages, equipment, gold, feature names) follow the 2014 Player's Handbook.
   Feature descriptions are short summaries written for this app, not the book's text.
   ===================================================================== */
var BG_GAMING = ['Dice set', 'Dragonchess set', 'Playing card set', 'Three-Dragon Ante set'];
var BG_ARTISAN = ['Alchemist\u2019s supplies', 'Brewer\u2019s supplies', 'Calligrapher\u2019s supplies', 'Carpenter\u2019s tools', 'Cartographer\u2019s tools', 'Cobbler\u2019s tools', 'Cook\u2019s utensils', 'Glassblower\u2019s tools', 'Jeweler\u2019s tools', 'Leatherworker\u2019s tools', 'Mason\u2019s tools', 'Painter\u2019s supplies', 'Potter\u2019s tools', 'Smith\u2019s tools', 'Tinker\u2019s tools', 'Weaver\u2019s tools', 'Woodcarver\u2019s tools'];
var BG_MUSIC = ['Bagpipes', 'Drum', 'Dulcimer', 'Flute', 'Lute', 'Lyre', 'Horn', 'Pan flute', 'Shawm', 'Viol'];
var PHB_BACKGROUNDS = [
  { n: 'Acolyte', sk: ['insight', 'religion'], langn: 2, gold: 15, tools: [],
    eq: ['Clothes, common', 'Pouch'], eqo: [{ d: 'Holy symbol', o: ['Any Holy Symbols'] }],
    feat: { n: 'Shelter of the Faithful', d: 'Fellow believers respect you and will support you at a modest lifestyle, and temples of your faith offer you and your companions free healing and care.' } },
  { n: 'Charlatan', sk: ['deception', 'sleight_of_hand'], langn: 0, gold: 15, tools: ['Disguise kit', 'Forgery kit'],
    eq: ['Clothes, fine', 'Disguise kit', 'Pouch'], eqo: [{ d: 'Tools of the con', o: ['10 \u00D7 Stoppered bottles filled with colored liquid', 'Set of weighted dice', 'Deck of marked cards', 'Signet ring of an imaginary duke'] }],
    feat: { n: 'False Identity', d: 'You keep a second identity with its own paperwork and disguises, and you can forge documents as long as you have seen an example of the kind.' } },
  { n: 'Criminal', sk: ['deception', 'stealth'], langn: 0, gold: 15, tools: [{ d: 'One gaming set', o: BG_GAMING }, 'Thieves\u2019 tools'],
    eq: ['Crowbar', 'Clothes, common (dark, with a hood)', 'Pouch'], eqo: [],
    feat: { n: 'Criminal Contact', d: 'You have a dependable contact in the criminal underworld who passes messages between you and other criminals, even over long distances.' } },
  { n: 'Criminal (Spy)', sk: ['deception', 'stealth'], langn: 0, gold: 15, tools: [{ d: 'One gaming set', o: BG_GAMING }, 'Thieves\u2019 tools'],
    eq: ['Crowbar', 'Clothes, common (dark, with a hood)', 'Pouch'], eqo: [],
    feat: { n: 'Spy Contact', d: 'You have a trustworthy contact who links you to a network of spies and knows the messengers who can carry word between you, even over long distances.' } },
  { n: 'Entertainer', sk: ['acrobatics', 'performance'], langn: 0, gold: 15, tools: ['Disguise kit', { d: 'One musical instrument', o: BG_MUSIC }],
    eq: ['The favor of an admirer (love letter, lock of hair, or trinket)', 'Costume', 'Pouch'], eqo: [{ d: 'Musical instrument', o: BG_MUSIC }],
    feat: { n: 'By Popular Demand', d: 'You can always find a place to perform, such as an inn or tavern, and get free food and lodging of a modest or comfortable standard while you perform there each night.' } },
  { n: 'Entertainer (Gladiator)', sk: ['acrobatics', 'performance'], langn: 0, gold: 15, tools: ['Disguise kit', { d: 'One musical instrument', o: BG_MUSIC }],
    eq: ['The favor of an admirer (love letter, lock of hair, or trinket)', 'Costume', 'Pouch'], eqo: [{ d: 'Unusual weapon', o: ['Trident', 'Net'] }],
    feat: { n: 'By Popular Demand', d: 'You can always find a place to perform wherever combat is staged for entertainment, such as an arena or fighting pit, and get free food and lodging of a modest or comfortable standard while you perform there each night.' } },
  { n: 'Folk Hero', sk: ['animal_handling', 'survival'], langn: 0, gold: 10, tools: [{ d: 'One type of artisan\u2019s tools', o: BG_ARTISAN }, 'Vehicles (land)'],
    eq: ['Shovel', 'Iron pot', 'Clothes, common', 'Pouch'], eqo: [{ d: 'Artisan\u2019s tools', o: BG_ARTISAN }],
    feat: { n: 'Rustic Hospitality', d: 'Common folk will shelter and hide you from the law or anyone searching for you, though they will not risk their lives for you.' } },
  { n: 'Guild Artisan', sk: ['insight', 'persuasion'], langn: 1, gold: 15, tools: [{ d: 'One type of artisan\u2019s tools', o: BG_ARTISAN }],
    eq: ['Letter of introduction from your guild', 'Clothes, traveler\u2019s', 'Pouch'], eqo: [{ d: 'Artisan\u2019s tools', o: BG_ARTISAN }],
    feat: { n: 'Guild Membership', d: 'Your guild supports you: fellow members provide lodging and food when needed, and can help with legal trouble or funerals, and you pay monthly dues.' } },
  { n: 'Guild Artisan (Guild Merchant)', sk: ['insight', 'persuasion'], langn: 1, gold: 15, tools: [{ d: 'Artisan\u2019s tools, navigator\u2019s tools, or a language', o: BG_ARTISAN.concat(['Navigator\u2019s tools', 'An additional language']) }],
    eq: ['Letter of introduction from your guild', 'Clothes, traveler\u2019s', 'Pouch'], eqo: [{ d: 'Tools or transport', o: BG_ARTISAN.concat(['Mule and cart']) }],
    feat: { n: 'Guild Membership', d: 'Your guild supports you: fellow members provide lodging and food when needed, and can help with legal trouble or funerals, and you pay monthly dues.' } },
  { n: 'Hermit', sk: ['medicine', 'religion'], langn: 1, gold: 5, tools: ['Herbalism kit'],
    eq: ['Scroll case stuffed with notes', 'Winter blanket', 'Clothes, common', 'Herbalism kit'], eqo: [],
    feat: { n: 'Discovery', d: 'Your time in seclusion led you to a unique and powerful discovery, whose exact nature you work out with your DM.' } },
  { n: 'Noble', sk: ['history', 'persuasion'], langn: 1, gold: 25, tools: [{ d: 'One gaming set', o: BG_GAMING }],
    eq: ['Clothes, fine', 'Signet ring', 'Scroll of pedigree', 'Purse'], eqo: [],
    feat: { n: 'Position of Privilege', d: 'People assume you have the right to be wherever you are, and you are welcome in high society; ordinary folk do their best to please you.' } },
  { n: 'Noble (Knight)', sk: ['history', 'persuasion'], langn: 1, gold: 25, tools: [{ d: 'One gaming set', o: BG_GAMING }],
    eq: ['Clothes, fine', 'Signet ring', 'Scroll of pedigree', 'Purse'], eqo: [],
    feat: { n: 'Retainers', d: 'Three loyal retainers serve you, one of them a squire; they do everyday tasks but do not fight and will not follow you into danger.' } },
  { n: 'Outlander', sk: ['athletics', 'survival'], langn: 1, gold: 10, tools: [{ d: 'One musical instrument', o: BG_MUSIC }],
    eq: ['Staff', 'Hunting trap', 'Trophy from an animal you killed', 'Clothes, traveler\u2019s', 'Pouch'], eqo: [],
    feat: { n: 'Wanderer', d: 'You have an excellent memory for maps and terrain, and can find food and fresh water for yourself and up to five others each day, as long as the land offers it.' } },
  { n: 'Sage', sk: ['arcana', 'history'], langn: 2, gold: 10, tools: [],
    eq: ['Ink (1 ounce bottle)', 'Quill', 'Small knife', 'Letter from a dead colleague', 'Clothes, common', 'Pouch'], eqo: [],
    feat: { n: 'Researcher', d: 'When you do not know a piece of lore, you usually know where and from whom to get it, though it may take an adventure to reach.' } },
  { n: 'Sailor', sk: ['athletics', 'perception'], langn: 0, gold: 10, tools: ['Navigator\u2019s tools', 'Vehicles (water)'],
    eq: ['Belaying pin (club)', 'Silk rope (50 feet)', 'Lucky charm', 'Clothes, common', 'Pouch'], eqo: [],
    feat: { n: 'Ship\u2019s Passage', d: 'You can arrange free passage on a sailing ship for yourself and your companions, in exchange for helping the crew, as long as you do not endanger the ship.' } },
  { n: 'Sailor (Pirate)', sk: ['athletics', 'perception'], langn: 0, gold: 10, tools: ['Navigator\u2019s tools', 'Vehicles (water)'],
    eq: ['Belaying pin (club)', 'Silk rope (50 feet)', 'Lucky charm', 'Clothes, common', 'Pouch'], eqo: [],
    feat: { n: 'Bad Reputation', d: 'People fear your reputation, so in settlements you can get away with minor offenses without most folk reporting you to the authorities.' } },
  { n: 'Soldier', sk: ['athletics', 'intimidation'], langn: 0, gold: 10, tools: [{ d: 'One gaming set', o: BG_GAMING }, 'Vehicles (land)'],
    eq: ['Insignia of rank', 'Trophy taken from a fallen enemy', 'Clothes, common', 'Pouch'], eqo: [{ d: 'Gaming set', o: ['Bone dice set', 'Playing card set'] }],
    feat: { n: 'Military Rank', d: 'Soldiers loyal to your former organization recognize your rank and defer to you, and you can call on them for simple help or borrow horses and equipment for a time.' } },
  { n: 'Urchin', sk: ['sleight_of_hand', 'stealth'], langn: 0, gold: 10, tools: ['Disguise kit', 'Thieves\u2019 tools'],
    eq: ['Small knife', 'Map of the city you grew up in', 'Pet mouse', 'Token to remember your parents by', 'Clothes, common', 'Pouch'], eqo: [],
    feat: { n: 'City Secrets', d: 'You know the hidden passages and alleys of cities, and out of combat you and companions you lead can travel through a city twice as fast as normal.' } }
];
/* =====================================================================
   v56: 11 more playable races (2014-era rules) in character creation, matching the 20 playable race minis:
   Kobold, Goliath, Aasimar, Tabaxi, Tortle, Goblin, Firbolg, Kenku, Genasi, Warforged and Harengon.
   Mechanics and names only (short summaries), added to RULES.races for Build a character and Quick character.
   Extra fields: sko = choose sko.n skills (from sko.sk, or any skill if no list); abo2 = a second chosen ability gets +1
   (Harengon: +2 to one chosen ability, +1 to a different one).
   ===================================================================== */
var EXTRA_RACES = [
  {"n": "Kobold", "size": "Small", "spd": 30, "ab": {"dex": 2}, "abo": null, "lang": ["Common", "Draconic"], "langn": 0, "sk": [], "op": [], "spo": null, "tr": [{"n": "Darkvision", "d": "You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You see only shades of gray in darkness."}, {"n": "Grovel, Cower, and Beg", "d": "As an action on your turn, you can cower pathetically to distract nearby foes. Until the end of your next turn, your allies gain advantage on attack rolls against enemies within 10 feet of you that can see you. Once you use this trait, you cannot use it again until you finish a short or long rest."}, {"n": "Pack Tactics", "d": "You have advantage on an attack roll against a creature if at least one of your allies is within 5 feet of the creature and the ally is not incapacitated."}, {"n": "Sunlight Sensitivity", "d": "You have disadvantage on attack rolls and on Wisdom (Perception) checks that rely on sight when you, the target of your attack, or whatever you are trying to perceive is in direct sunlight."}], "sub": [], "age": "", "align": ""},
  {"n": "Goliath", "size": "Medium", "spd": 30, "ab": {"str": 2, "con": 1}, "abo": null, "lang": ["Common", "Giant"], "langn": 0, "sk": ["athletics"], "op": [], "spo": null, "tr": [{"n": "Natural Athlete", "d": "You have proficiency in the Athletics skill."}, {"n": "Stone's Endurance", "d": "You can focus yourself to occasionally shrug off injury. When you take damage, you can use your reaction to roll a d12. Add your Constitution modifier to the number rolled, and reduce the damage by that total. After you use this trait, you cannot use it again until you finish a short or long rest."}, {"n": "Powerful Build", "d": "You count as one size larger when determining your carrying capacity and the weight you can push, drag, or lift."}, {"n": "Mountain Born", "d": "You are acclimated to high altitude, including elevations above 20,000 feet. You are also naturally adapted to cold climates."}], "sub": [], "age": "", "align": ""},
  {"n": "Aasimar", "size": "Medium", "spd": 30, "ab": {"cha": 2}, "abo": null, "lang": ["Common", "Celestial"], "langn": 0, "sk": [], "op": [], "spo": null, "tr": [{"n": "Darkvision", "d": "You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You see only shades of gray in darkness."}, {"n": "Celestial Resistance", "d": "You have resistance to necrotic damage and radiant damage."}, {"n": "Healing Hands", "d": "As an action, you can touch a creature and cause it to regain a number of hit points equal to your level. Once you use this trait, you cannot use it again until you finish a long rest."}, {"n": "Light Bearer", "d": "You know the light cantrip. Charisma is your spellcasting ability for it."}], "sub": [{"n": "Protector Aasimar", "ab": {"wis": 1}, "tr": [{"n": "Radiant Soul", "d": "Starting at 3rd level, you can use your action to unleash the divine energy within yourself, causing your eyes to glimmer and two luminous, incorporeal wings to sprout from your back. Your transformation lasts for 1 minute or until you end it as a bonus action. During it, you have a flying speed of 30 feet, and once on each of your turns, you can deal extra radiant damage to one target when you deal damage to it with an attack or a spell. The extra radiant damage equals your level. Once you use this trait, you cannot use it again until you finish a long rest."}], "sk": [], "op": [], "langn": 0}, {"n": "Scourge Aasimar", "ab": {"con": 1}, "tr": [{"n": "Radiant Consumption", "d": "Starting at 3rd level, you can use your action to unleash the divine energy within yourself, causing a searing light to radiate from you, pour out of your eyes and mouth, and threaten to char you. Your transformation lasts for 1 minute or until you end it as a bonus action. During it, you shed bright light in a 10-foot radius and dim light for an additional 10 feet, and at the end of each of your turns, you and each creature within 10 feet of you take radiant damage equal to half your level (rounded up). Once on each of your turns, you can deal extra radiant damage to one target when you deal damage to it with an attack or a spell. The extra radiant damage equals your level. Once you use this trait, you cannot use it again until you finish a long rest."}], "sk": [], "op": [], "langn": 0}, {"n": "Fallen Aasimar", "ab": {"str": 1}, "tr": [{"n": "Necrotic Shroud", "d": "Starting at 3rd level, you can use your action to unleash the divine energy within yourself, causing your eyes to turn into pools of darkness and two skeletal, ghostly, flightless wings to sprout from your back. The instant you transform, other creatures within 10 feet of you that can see you must each succeed on a Charisma saving throw (DC 8 + your proficiency bonus + your Charisma modifier) or become frightened of you until the end of your next turn. Your transformation lasts for 1 minute or until you end it as a bonus action. During it, once on each of your turns, you can deal extra necrotic damage to one target when you deal damage to it with an attack or a spell. The extra necrotic damage equals your level. Once you use this trait, you cannot use it again until you finish a long rest."}], "sk": [], "op": [], "langn": 0}], "age": "", "align": ""},
  {"n": "Tabaxi", "size": "Medium", "spd": 30, "ab": {"dex": 2, "cha": 1}, "abo": null, "lang": ["Common"], "langn": 1, "sk": ["perception", "stealth"], "op": [], "spo": null, "tr": [{"n": "Darkvision", "d": "You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You see only shades of gray in darkness."}, {"n": "Feline Agility", "d": "Your reflexes and agility allow you to move with a burst of speed. When you move on your turn in combat, you can double your speed until the end of the turn. Once you use this trait, you cannot use it again until you move 0 feet on one of your turns."}, {"n": "Cat's Claws", "d": "Because of your claws, you have a climbing speed of 20 feet. In addition, your claws are natural weapons, which you can use to make unarmed strikes. If you hit with them, you deal slashing damage equal to 1d4 + your Strength modifier, instead of the bludgeoning damage normal for an unarmed strike."}, {"n": "Cat's Talent", "d": "You have proficiency in the Perception and Stealth skills."}], "sub": [], "age": "", "align": ""},
  {"n": "Tortle", "size": "Medium", "spd": 30, "ab": {"str": 2, "wis": 1}, "abo": null, "lang": ["Common", "Aquan"], "langn": 0, "sk": ["survival"], "op": [], "spo": null, "tr": [{"n": "Claws", "d": "Your claws are natural weapons, which you can use to make unarmed strikes. If you hit with them, you deal slashing damage equal to 1d4 + your Strength modifier."}, {"n": "Hold Breath", "d": "You can hold your breath for up to 1 hour at a time."}, {"n": "Natural Armor", "d": "Your shell gives you a base AC of 17 (your Dexterity modifier does not affect this number). You cannot wear armor, but a shield still adds its bonus as normal."}, {"n": "Shell Defense", "d": "You can withdraw into your shell as an action. Until you emerge, you gain a +4 bonus to AC, and you have advantage on Strength and Constitution saving throws. While in your shell, you are prone, your speed is 0 and cannot increase, you have disadvantage on Dexterity saving throws, you cannot take reactions, and the only action you can take is a bonus action to emerge from your shell."}, {"n": "Survival Instinct", "d": "You have proficiency in the Survival skill."}], "sub": [], "age": "", "align": ""},
  {"n": "Goblin", "size": "Small", "spd": 30, "ab": {"dex": 2, "con": 1}, "abo": null, "lang": ["Common", "Goblin"], "langn": 0, "sk": [], "op": [], "spo": null, "tr": [{"n": "Darkvision", "d": "You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You see only shades of gray in darkness."}, {"n": "Fury of the Small", "d": "When you damage a creature with an attack or a spell and the creature’s size is larger than yours, you can cause the attack or spell to deal extra damage to the creature. The extra damage equals your level. Once you use this trait, you cannot use it again until you finish a short or long rest."}, {"n": "Nimble Escape", "d": "You can take the Disengage or Hide action as a bonus action on each of your turns."}], "sub": [], "age": "", "align": ""},
  {"n": "Firbolg", "size": "Medium", "spd": 30, "ab": {"wis": 2, "str": 1}, "abo": null, "lang": ["Common", "Elvish", "Giant"], "langn": 0, "sk": [], "op": [], "spo": null, "tr": [{"n": "Firbolg Magic", "d": "You can cast detect magic and disguise self with this trait, using Wisdom as your spellcasting ability for them. Once you cast either spell, you cannot cast it again with this trait until you finish a short or long rest. When you use this version of disguise self, you can seem up to 3 feet shorter than normal, allowing you to more easily blend in with humans and elves."}, {"n": "Hidden Step", "d": "As a bonus action, you can magically turn invisible until the start of your next turn or until you attack, make a damage roll, or force someone to make a saving throw. Once you use this trait, you cannot use it again until you finish a short or long rest."}, {"n": "Powerful Build", "d": "You count as one size larger when determining your carrying capacity and the weight you can push, drag, or lift."}, {"n": "Speech of Beast and Leaf", "d": "You have the ability to communicate in a limited manner with beasts and plants. They can understand the meaning of your words, though you have no special ability to understand them in return. You have advantage on all Charisma checks you make to influence them."}], "sub": [], "age": "", "align": ""},
  {"n": "Kenku", "size": "Medium", "spd": 30, "ab": {"dex": 2, "wis": 1}, "abo": null, "lang": ["Common", "Auran"], "langn": 0, "sk": [], "op": [], "spo": null, "tr": [{"n": "Expert Forgery", "d": "You can duplicate other creatures’ handwriting and craftwork. You have advantage on all checks made to produce forgeries or duplicates of existing objects."}, {"n": "Kenku Training", "d": "You are proficient in your choice of two of the following skills: Acrobatics, Deception, Sleight of Hand, and Stealth."}, {"n": "Mimicry", "d": "You can mimic sounds you have heard, including voices. A creature that hears the sounds can tell they are imitations with a successful Wisdom (Insight) check opposed by your Charisma (Deception) check."}], "sub": [], "age": "", "align": "", "sko": {"n": 2, "sk": ["acrobatics", "deception", "sleight_of_hand", "stealth"]}},
  {"n": "Genasi", "size": "Medium", "spd": 30, "ab": {"con": 2}, "abo": null, "lang": ["Common", "Primordial"], "langn": 0, "sk": [], "op": [], "spo": null, "tr": [], "sub": [{"n": "Air Genasi", "ab": {"dex": 1}, "tr": [{"n": "Unending Breath", "d": "You can hold your breath indefinitely while you are not incapacitated."}, {"n": "Mingle with the Wind", "d": "You can cast the levitate spell once with this trait, requiring no material components, and you regain the ability to cast it this way when you finish a long rest. Constitution is your spellcasting ability for it."}], "sk": [], "op": [], "langn": 0}, {"n": "Earth Genasi", "ab": {"str": 1}, "tr": [{"n": "Earth Walk", "d": "You can move across difficult terrain made of earth or stone without expending extra movement."}, {"n": "Merge with Stone", "d": "You can cast the pass without trace spell once with this trait, requiring no material components, and you regain the ability to cast it this way when you finish a long rest. Constitution is your spellcasting ability for it."}], "sk": [], "op": [], "langn": 0}, {"n": "Fire Genasi", "ab": {"int": 1}, "tr": [{"n": "Darkvision", "d": "You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light. You see only shades of gray in darkness."}, {"n": "Fire Resistance", "d": "You have resistance to fire damage."}, {"n": "Reach to the Blaze", "d": "You know the produce flame cantrip. Once you reach 3rd level, you can cast the burning hands spell once with this trait as a 1st-level spell, and you regain the ability to cast it this way when you finish a long rest. Constitution is your spellcasting ability for these spells."}], "sk": [], "op": [], "langn": 0}, {"n": "Water Genasi", "ab": {"wis": 1}, "tr": [{"n": "Acid Resistance", "d": "You have resistance to acid damage."}, {"n": "Amphibious", "d": "You can breathe air and water."}, {"n": "Swim", "d": "You have a swimming speed of 30 feet."}, {"n": "Call to the Wave", "d": "You know the shape water cantrip. When you reach 3rd level, you can cast the create or destroy water spell as a 2nd-level spell once with this trait, and you regain the ability to cast it this way when you finish a long rest. Constitution is your spellcasting ability for these spells."}], "sk": [], "op": [], "langn": 0}], "age": "", "align": ""},
  {"n": "Warforged", "size": "Medium", "spd": 30, "ab": {"con": 2}, "abo": {"n": 1, "b": 1, "from": ["str", "dex", "int", "wis", "cha"]}, "lang": ["Common"], "langn": 1, "sk": [], "op": [], "spo": null, "tr": [{"n": "Constructed Resilience", "d": "You were created to have remarkable fortitude, represented by the following benefits: you have advantage on saving throws against being poisoned, and you have resistance to poison damage; you don’t need to eat, drink, or breathe; you are immune to disease; you don’t need to sleep, and magic can’t put you to sleep."}, {"n": "Sentry's Rest", "d": "When you take a long rest, you must spend at least six hours in an inactive, motionless state, rather than sleeping. In this state, you appear inert, but it doesn’t render you unconscious, and you can see and hear as normal."}, {"n": "Integrated Protection", "d": "Your body has built-in defensive layers, which can be enhanced with armor. You gain a +1 bonus to Armor Class. You can don only armor with which you have proficiency. To don armor, you must incorporate it into your body over the course of 1 hour, during which you remain in contact with the armor. To doff armor, you must spend 1 hour removing it. You can rest while donning or doffing armor in this way. While you live, your armor can’t be removed from your body against your will."}, {"n": "Specialized Design", "d": "You gain one skill proficiency and one tool proficiency of your choice."}], "sub": [], "age": "", "align": "", "sko": {"n": 1}},
  {"n": "Harengon", "size": "Medium", "spd": 30, "ab": {}, "abo": {"n": 1, "b": 2, "from": ["str", "dex", "con", "int", "wis", "cha"]}, "lang": ["Common"], "langn": 1, "sk": ["perception"], "op": [], "spo": null, "tr": [{"n": "Hare-Trigger", "d": "You can add your proficiency bonus to your initiative rolls."}, {"n": "Leporine Senses", "d": "You have proficiency in the Perception skill."}, {"n": "Lucky Footwork", "d": "When you fail a Dexterity saving throw, you can use your reaction to roll a d4 and add it to the save, potentially turning the failure into a success. You can’t use this reaction if you’re prone or your speed is 0."}, {"n": "Rabbit Hop", "d": "As a bonus action, you can jump a number of feet equal to five times your proficiency bonus, without provoking opportunity attacks. You can use this trait only if your speed is greater than 0. You can use it a number of times equal to your proficiency bonus, and you regain all expended uses when you finish a long rest."}], "sub": [], "age": "", "align": "", "abo2": true}
];
/* =====================================================================
   v66: Batch 1 - 11 more playable races (2014-era rules), matching the new sculpted minis:
   Aarakocra, Bugbear, Centaur, Changeling, Deep Gnome, Duergar, Eladrin (Autumn/Winter/Spring/Summer),
   Fairy, Hobgoblin, Lizardfolk and Orc. Mechanics and short trait names only.
   mv = full Speed text when the race also has a fly or swim speed.
   ===================================================================== */
var BATCH1_RACES = [
  {"n": "Aarakocra", "size": "Medium", "spd": 25, "mv": "25 ft., fly 50 ft.", "ab": {"dex": 2, "wis": 1}, "abo": null, "lang": ["Common", "Aarakocra", "Auran"], "langn": 0, "sk": [], "op": [], "spo": null, "tr": [{"n": "Flight", "d": "You have a flying speed of 50 feet. To use it, you can't be wearing medium or heavy armor."}, {"n": "Talons", "d": "Your talons are natural weapons for unarmed strikes, dealing 1d4 + your Strength modifier slashing damage on a hit."}], "sub": [], "age": "", "align": ""},
  {"n": "Bugbear", "size": "Medium", "spd": 30, "ab": {"str": 2, "dex": 1}, "abo": null, "lang": ["Common", "Goblin"], "langn": 0, "sk": ["stealth"], "op": [], "spo": null, "tr": [{"n": "Darkvision", "d": "You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light (shades of gray only)."}, {"n": "Long-Limbed", "d": "When you make a melee attack on your turn, your reach for it is 5 feet greater than normal."}, {"n": "Powerful Build", "d": "You count as one size larger when determining your carrying capacity and the weight you can push, drag, or lift."}, {"n": "Sneaky", "d": "You are proficient in the Stealth skill."}, {"n": "Surprise Attack", "d": "If you surprise a creature and hit it with an attack on your first turn in combat, the attack deals an extra 2d6 damage. Once per combat."}], "sub": [], "age": "", "align": ""},
  {"n": "Centaur", "size": "Medium", "spd": 40, "ab": {"str": 2, "wis": 1}, "abo": null, "lang": ["Common", "Sylvan"], "langn": 0, "sk": [], "op": [], "spo": null, "tr": [{"n": "Fey", "d": "Your creature type is fey, rather than humanoid."}, {"n": "Charge", "d": "If you move at least 30 feet straight toward a target and then hit it with a melee weapon attack on the same turn, you can immediately make a Hooves attack as a bonus action."}, {"n": "Hooves", "d": "Your hooves are natural melee weapons for unarmed strikes, dealing 1d4 + your Strength modifier bludgeoning damage on a hit."}, {"n": "Equine Build", "d": "You count as one size larger for carrying capacity. Climbing that needs hands and feet costs 4 extra feet per foot climbed."}, {"n": "Survivor", "d": "You gain proficiency in one of Animal Handling, Medicine, Nature, or Survival."}], "sub": [], "age": "", "align": "", "sko": {"n": 1, "sk": ["animal_handling", "medicine", "nature", "survival"]}},
  {"n": "Changeling", "size": "Medium", "spd": 30, "ab": {"cha": 2}, "abo": {"n": 1, "b": 1, "from": ["str", "dex", "con", "int", "wis"]}, "lang": ["Common"], "langn": 2, "sk": [], "op": [], "spo": null, "tr": [{"n": "Shapechanger", "d": "As an action, you can change your appearance and voice. You determine the specifics, including coloration, hair length, and sex. You can also adjust your height and weight, but not so much that your size changes. You stay in the new form until you use an action to revert or you die."}, {"n": "Changeling Instincts", "d": "You gain proficiency with two of the following skills: Deception, Insight, Intimidation, and Persuasion."}], "sub": [], "age": "", "align": "", "sko": {"n": 2, "sk": ["deception", "insight", "intimidation", "persuasion"]}},
  {"n": "Deep Gnome", "size": "Small", "spd": 25, "ab": {"int": 2, "dex": 1}, "abo": null, "lang": ["Common", "Gnomish", "Undercommon"], "langn": 0, "sk": [], "op": [], "spo": null, "tr": [{"n": "Superior Darkvision", "d": "Your darkvision has a radius of 120 feet."}, {"n": "Gnome Cunning", "d": "You have advantage on Intelligence, Wisdom, and Charisma saving throws against magic."}, {"n": "Stone Camouflage", "d": "You have advantage on Dexterity (Stealth) checks to hide in rocky terrain."}], "sub": [], "age": "", "align": ""},
  {"n": "Duergar", "size": "Medium", "spd": 25, "ab": {"con": 2, "str": 1}, "abo": null, "lang": ["Common", "Dwarvish", "Undercommon"], "langn": 0, "sk": [], "op": [], "spo": null, "tr": [{"n": "Superior Darkvision", "d": "Your darkvision has a radius of 120 feet."}, {"n": "Dwarven Resilience", "d": "You have advantage on saving throws against poison, and you have resistance against poison damage."}, {"n": "Duergar Resilience", "d": "You have advantage on saving throws against illusions and against being charmed or paralyzed."}, {"n": "Duergar Magic", "d": "At 3rd level you can cast enlarge/reduce on yourself; at 5th level you can also cast invisibility on yourself. Each once per long rest, no material components, Intelligence is the spellcasting ability. You can't cast them while in direct sunlight."}, {"n": "Sunlight Sensitivity", "d": "You have disadvantage on attack rolls and on Wisdom (Perception) checks that rely on sight when you, the target, or what you are perceiving is in direct sunlight."}], "sub": [], "age": "", "align": ""},
  {"n": "Eladrin", "size": "Medium", "spd": 30, "ab": {"dex": 2, "cha": 1}, "abo": null, "lang": ["Common", "Elvish"], "langn": 0, "sk": ["perception"], "op": [], "spo": null, "tr": [{"n": "Darkvision", "d": "You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light (shades of gray only)."}, {"n": "Fey Ancestry", "d": "You have advantage on saving throws against being charmed, and magic can't put you to sleep."}, {"n": "Trance", "d": "You don't need to sleep. You meditate semiconscious for 4 hours a day and gain the same benefit a human does from 8 hours of sleep."}, {"n": "Keen Senses", "d": "You have proficiency in the Perception skill."}, {"n": "Fey Step", "d": "As a bonus action, you can teleport up to 30 feet to an unoccupied space you can see. Once used, you can't do so again until you finish a short or long rest. Your season sets an extra effect from 3rd level."}], "sub": [{"n": "Autumn Eladrin", "ab": {}, "sk": [], "op": [], "langn": 0, "tr": [{"n": "Fey Step (Autumn)", "d": "From 3rd level, right after you use Fey Step, up to two creatures of your choice you can see within 10 feet must succeed on a Wisdom save or be charmed by you for 1 minute, or until you or your companions harm them."}]}, {"n": "Winter Eladrin", "ab": {}, "sk": [], "op": [], "langn": 0, "tr": [{"n": "Fey Step (Winter)", "d": "From 3rd level, when you use Fey Step, one creature of your choice you can see within 5 feet before you teleport must succeed on a Wisdom save or be frightened of you until the end of your next turn."}]}, {"n": "Spring Eladrin", "ab": {}, "sk": [], "op": [], "langn": 0, "tr": [{"n": "Fey Step (Spring)", "d": "From 3rd level, when you use Fey Step, you can touch one willing creature within 5 feet and teleport it up to 30 feet to an unoccupied space you can see, instead of teleporting yourself."}]}, {"n": "Summer Eladrin", "ab": {}, "sk": [], "op": [], "langn": 0, "tr": [{"n": "Fey Step (Summer)", "d": "From 3rd level, right after you use Fey Step, each creature of your choice you can see within 5 feet takes fire damage equal to your Charisma modifier (minimum of 1)."}]}], "age": "", "align": ""},
  {"n": "Fairy", "size": "Small", "spd": 30, "mv": "30 ft., fly 30 ft.", "ab": {"dex": 2, "cha": 1}, "abo": null, "lang": ["Common", "Sylvan"], "langn": 0, "sk": [], "op": [], "spo": null, "tr": [{"n": "Fey", "d": "Your creature type is fey, rather than humanoid."}, {"n": "Fairy Magic", "d": "You know the druidcraft cantrip. At 3rd level you can cast faerie fire, and at 5th level enlarge/reduce, each once per long rest. You can also cast them with spell slots. Charisma is your spellcasting ability for these spells."}, {"n": "Flight", "d": "You have a flying speed of 30 feet. To use it, you can't be wearing medium or heavy armor."}], "sub": [], "age": "", "align": ""},
  {"n": "Hobgoblin", "size": "Medium", "spd": 30, "ab": {"con": 2, "int": 1}, "abo": null, "lang": ["Common", "Goblin"], "langn": 0, "sk": [], "op": ["Light armor", "Two martial weapons of your choice"], "spo": null, "tr": [{"n": "Darkvision", "d": "You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light (shades of gray only)."}, {"n": "Martial Training", "d": "You are proficient with two martial weapons of your choice and with light armor."}, {"n": "Saving Face", "d": "If you miss an attack or fail an ability check or save, you can add a bonus equal to the number of allies you can see within 30 feet (maximum +5). Once per short or long rest."}], "sub": [], "age": "", "align": ""},
  {"n": "Lizardfolk", "size": "Medium", "spd": 30, "mv": "30 ft., swim 30 ft.", "ab": {"con": 2, "wis": 1}, "abo": null, "lang": ["Common", "Draconic"], "langn": 0, "sk": [], "op": [], "spo": null, "tr": [{"n": "Bite", "d": "Your fanged maw is a natural weapon for unarmed strikes, dealing 1d6 + your Strength modifier piercing damage on a hit."}, {"n": "Cunning Artisan", "d": "As part of a short rest, you can make a shield, club, javelin, or 1d4 darts or blowgun needles from a slain beast, dragon, monstrosity, or plant of Small size or larger, using bones and hide with a blade."}, {"n": "Hold Breath", "d": "You can hold your breath for up to 15 minutes at a time."}, {"n": "Hunter's Lore", "d": "You gain proficiency with two of Animal Handling, Nature, Perception, Stealth, and Survival."}, {"n": "Natural Armor", "d": "When you aren't wearing armor, your AC is 13 + your Dexterity modifier. You can use your natural armor with a shield."}, {"n": "Hungry Jaws", "d": "As a bonus action, you can make a Bite attack. If it hits, you gain temporary hit points equal to your Constitution modifier (minimum 1). Once per short or long rest."}], "sub": [], "age": "", "align": "", "sko": {"n": 2, "sk": ["animal_handling", "nature", "perception", "stealth", "survival"]}},
  {"n": "Orc", "size": "Medium", "spd": 30, "ab": {"str": 2, "con": 1}, "abo": null, "lang": ["Common", "Orc"], "langn": 0, "sk": ["intimidation"], "op": [], "spo": null, "tr": [{"n": "Darkvision", "d": "You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light (shades of gray only)."}, {"n": "Aggressive", "d": "As a bonus action, you can move up to your speed toward an enemy you can see or hear. You must end this move closer to the enemy than you started."}, {"n": "Menacing", "d": "You are proficient in the Intimidation skill."}, {"n": "Powerful Build", "d": "You count as one size larger when determining your carrying capacity and the weight you can push, drag, or lift."}], "sub": [], "age": "", "align": ""}
];
/* =====================================================================
   v69: Batch 2 - 10 more playable races (2014-era rules), matching the new sculpted minis:
   Githyanki, Githzerai, Minotaur, Satyr, Shadar-kai, Shifter (Beasthide/Longtooth/Swiftstride/Wildhunt),
   Triton, Yuan-ti, Leonin and Owlin. Mechanics and short trait names only.
   ===================================================================== */
var BATCH2_RACES = [
  {"n": "Githyanki", "size": "Medium", "spd": 30, "ab": {"str": 2, "int": 1}, "abo": null, "lang": ["Common", "Gith"], "langn": 1, "sk": [], "op": ["Light armor", "Medium armor", "Shortswords", "Longswords", "Greatswords"], "spo": null, "tr": [{"n": "Decadent Mastery", "d": "You learn one language of your choice, and you gain proficiency with one skill or tool of your choice. After a long rest, you can swap either choice."}, {"n": "Martial Prodigy", "d": "You are proficient with light and medium armor and with shortswords, longswords, and greatswords."}, {"n": "Githyanki Psionics", "d": "You know the mage hand cantrip, and the hand is invisible. At 3rd level you can cast jump, and at 5th level misty step, each once per long rest. Intelligence is your spellcasting ability for these spells."}, {"n": "Psychic Resilience", "d": "You have resistance to psychic damage."}], "sub": [], "age": "", "align": ""},
  {"n": "Githzerai", "size": "Medium", "spd": 30, "ab": {"wis": 2, "int": 1}, "abo": null, "lang": ["Common", "Gith"], "langn": 0, "sk": [], "op": [], "spo": null, "tr": [{"n": "Mental Discipline", "d": "You have advantage on saving throws against being charmed or frightened."}, {"n": "Githzerai Psionics", "d": "You know the mage hand cantrip, and the hand is invisible. At 3rd level you can cast shield, and at 5th level detect thoughts, each once per long rest. Wisdom is your spellcasting ability for these spells."}, {"n": "Psychic Resilience", "d": "You have resistance to psychic damage."}], "sub": [], "age": "", "align": ""},
  {"n": "Minotaur", "size": "Medium", "spd": 30, "ab": {"str": 2, "con": 1}, "abo": null, "lang": ["Common", "Minotaur"], "langn": 0, "sk": [], "op": [], "spo": null, "tr": [{"n": "Horns", "d": "Your horns are natural melee weapons for unarmed strikes, dealing 1d6 + your Strength modifier piercing damage on a hit."}, {"n": "Goring Rush", "d": "When you take the Dash action on your turn, you can make one Horns attack as a bonus action."}, {"n": "Hammering Horns", "d": "Right after you hit a creature with a melee attack on your turn, you can use a bonus action to try to shove it with your horns. It must be within 5 feet and no more than one size larger than you."}, {"n": "Labyrinthine Recall", "d": "You can perfectly recall any path you have traveled."}, {"n": "Imposing Presence", "d": "You have proficiency in the Intimidation or Persuasion skill."}], "sub": [], "age": "", "align": "", "sko": {"n": 1, "sk": ["intimidation", "persuasion"]}},
  {"n": "Satyr", "size": "Medium", "spd": 35, "ab": {"cha": 2, "dex": 1}, "abo": null, "lang": ["Common", "Sylvan"], "langn": 0, "sk": ["performance", "persuasion"], "op": [], "spo": null, "tr": [{"n": "Fey", "d": "Your creature type is fey, rather than humanoid."}, {"n": "Ram", "d": "Your ram horns are natural melee weapons for unarmed strikes, dealing 1d4 + your Strength modifier bludgeoning damage on a hit."}, {"n": "Magic Resistance", "d": "You have advantage on saving throws against spells and other magical effects."}, {"n": "Mirthful Leaps", "d": "When you make a long or high jump, you can roll a d8 and add it to the distance, even with a standing jump."}, {"n": "Reveler", "d": "You have proficiency in Performance and Persuasion, and with one musical instrument of your choice."}], "sub": [], "age": "", "align": ""},
  {"n": "Shadar-kai", "size": "Medium", "spd": 30, "ab": {"dex": 2, "con": 1}, "abo": null, "lang": ["Common", "Elvish"], "langn": 0, "sk": ["perception"], "op": [], "spo": null, "tr": [{"n": "Darkvision", "d": "You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light (shades of gray only)."}, {"n": "Keen Senses", "d": "You have proficiency in the Perception skill."}, {"n": "Fey Ancestry", "d": "You have advantage on saving throws against being charmed, and magic can't put you to sleep."}, {"n": "Trance", "d": "You don't need to sleep. You meditate semiconscious for 4 hours a day and gain the same benefit a human does from 8 hours of sleep."}, {"n": "Necrotic Resistance", "d": "You have resistance to necrotic damage."}, {"n": "Blessing of the Raven Queen", "d": "As a bonus action, you can teleport up to 30 feet to an unoccupied space you can see. Once per long rest. From 3rd level, you also gain resistance to all damage until the start of your next turn."}], "sub": [], "age": "", "align": ""},
  {"n": "Shifter", "size": "Medium", "spd": 30, "ab": {"dex": 2, "wis": 1}, "abo": null, "lang": ["Common"], "langn": 0, "sk": ["perception"], "op": [], "spo": null, "tr": [{"n": "Darkvision", "d": "You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light (shades of gray only)."}, {"n": "Keen Senses", "d": "You have proficiency in the Perception skill."}, {"n": "Shifting", "d": "As a bonus action, you can shift for 1 minute: you gain temporary hit points equal to your level + your Constitution modifier (minimum 1), plus your subrace's benefit. Once per short or long rest."}], "sub": [{"n": "Beasthide Shifter", "ab": {}, "sk": [], "op": [], "langn": 0, "tr": [{"n": "Shifting (Beasthide)", "d": "While shifted, you gain 1d6 extra temporary hit points and a +1 bonus to AC."}]}, {"n": "Longtooth Shifter", "ab": {}, "sk": [], "op": [], "langn": 0, "tr": [{"n": "Shifting (Longtooth)", "d": "While shifted, you can use a bonus action to make a bite attack: 1d6 + your Strength modifier piercing damage."}]}, {"n": "Swiftstride Shifter", "ab": {}, "sk": [], "op": [], "langn": 0, "tr": [{"n": "Swiftstride", "d": "Your walking speed increases by 5 feet."}, {"n": "Shifting (Swiftstride)", "d": "While shifted, you can use your reaction to move up to 10 feet when a creature ends its turn within 5 feet of you, without provoking opportunity attacks."}]}, {"n": "Wildhunt Shifter", "ab": {}, "sk": [], "op": [], "langn": 0, "tr": [{"n": "Shifting (Wildhunt)", "d": "While shifted, you have advantage on Wisdom checks, and no creature within 30 feet of you can make an attack roll with advantage against you unless you are incapacitated."}]}], "age": "", "align": ""},
  {"n": "Triton", "size": "Medium", "spd": 30, "mv": "30 ft., swim 30 ft.", "ab": {"str": 1, "con": 1, "cha": 1}, "abo": null, "lang": ["Common", "Primordial"], "langn": 0, "sk": [], "op": [], "spo": null, "tr": [{"n": "Amphibious", "d": "You can breathe air and water."}, {"n": "Control Air and Water", "d": "You can cast fog cloud. At 3rd level you can cast gust of wind, and at 5th level wall of water, each once per long rest. Charisma is your spellcasting ability for these spells."}, {"n": "Emissary of the Sea", "d": "You can communicate simple ideas with beasts that can breathe water."}, {"n": "Guardians of the Depths", "d": "You have resistance to cold damage, and you ignore the effects of deep-water pressure."}, {"n": "Darkvision", "d": "You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light (shades of gray only)."}], "sub": [], "age": "", "align": ""},
  {"n": "Yuan-ti", "size": "Medium", "spd": 30, "ab": {"cha": 2, "int": 1}, "abo": null, "lang": ["Common", "Abyssal", "Draconic"], "langn": 0, "sk": [], "op": [], "spo": null, "tr": [{"n": "Darkvision", "d": "You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light (shades of gray only)."}, {"n": "Innate Spellcasting", "d": "You know the poison spray cantrip. You can cast animal friendship an unlimited number of times, but only on snakes. At 3rd level you can cast suggestion once per long rest. Charisma is your spellcasting ability for these spells."}, {"n": "Magic Resistance", "d": "You have advantage on saving throws against spells and other magical effects."}, {"n": "Poison Resilience", "d": "You have advantage on saving throws against poison, and you have resistance to poison damage."}], "sub": [], "age": "", "align": ""},
  {"n": "Leonin", "size": "Medium", "spd": 35, "ab": {"con": 2, "str": 1}, "abo": null, "lang": ["Common", "Leonin"], "langn": 0, "sk": [], "op": [], "spo": null, "tr": [{"n": "Darkvision", "d": "You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light (shades of gray only)."}, {"n": "Claws", "d": "Your claws are natural weapons for unarmed strikes, dealing 1d4 + your Strength modifier slashing damage on a hit."}, {"n": "Hunter's Instincts", "d": "You have proficiency in one of Athletics, Intimidation, Perception, or Survival."}, {"n": "Daunting Roar", "d": "As a bonus action, creatures of your choice within 10 feet that can hear you must succeed on a Wisdom save or be frightened of you until the end of your next turn. Once per short or long rest."}], "sub": [], "age": "", "align": "", "sko": {"n": 1, "sk": ["athletics", "intimidation", "perception", "survival"]}},
  {"n": "Owlin", "size": "Medium", "spd": 30, "mv": "30 ft., fly 30 ft.", "ab": {"dex": 2, "wis": 1}, "abo": null, "lang": ["Common"], "langn": 1, "sk": ["stealth"], "op": [], "spo": null, "tr": [{"n": "Darkvision", "d": "You can see in dim light within 120 feet of you as if it were bright light, and in darkness as if it were dim light (shades of gray only)."}, {"n": "Flight", "d": "You have a flying speed equal to your walking speed. To use it, you can't be wearing medium or heavy armor."}, {"n": "Silent Feathers", "d": "You have proficiency in the Stealth skill."}], "sub": [], "age": "", "align": ""},
];
/* =====================================================================
   v79: Batch 3 - 13 more playable races (2014-era rules), matching the new sculpted minis:
   Loxodon, Kalashtar, Vedalken, Simic Hybrid, Kender, Grung, Locathah, Astral Elf, Autognome,
   Giff, Hadozee, Plasmoid and Thri-kreen. Mechanics and short trait names only.
   flex = +2/+1 to two different abilities, or +1 to three different abilities (builder choice).
   ===================================================================== */
var BATCH3_RACES = [
  {"n": "Loxodon", "size": "Medium", "spd": 30, "ab": {"con": 2, "wis": 1}, "abo": null, "lang": ["Common", "Loxodon"], "langn": 0, "sk": [], "op": [], "spo": null, "tr": [{"n": "Powerful Build", "d": "You count as one size larger when determining your carrying capacity and the weight you can push, drag, or lift."}, {"n": "Loxodon Serenity", "d": "You have advantage on saving throws against being charmed or frightened."}, {"n": "Natural Armor", "d": "When you aren't wearing armor, your AC is 12 + your Constitution modifier. You can use your natural armor with a shield."}, {"n": "Trunk", "d": "You can grasp things with your trunk, which has a reach of 5 feet and can lift up to 5 times your Strength score in pounds. It can lift, drop, hold, push, or pull objects or creatures, open or close a door or container, grapple a creature, or make an unarmed strike (1d6 + Strength modifier bludgeoning). It can't wield weapons or shields or do anything that needs fine control."}, {"n": "Keen Smell", "d": "You have advantage on Wisdom (Perception), Wisdom (Survival), and Intelligence (Investigation) checks that rely on smell."}], "sub": [], "age": "", "align": ""},
  {"n": "Kalashtar", "size": "Medium", "spd": 30, "ab": {"wis": 2, "cha": 1}, "abo": null, "lang": ["Common", "Quori"], "langn": 1, "sk": [], "op": [], "spo": null, "tr": [{"n": "Dual Mind", "d": "You have advantage on all Wisdom saving throws."}, {"n": "Mental Discipline", "d": "You have resistance to psychic damage."}, {"n": "Mind Link", "d": "As an action, you can speak telepathically with one creature you can see within 60 feet (or a number of feet equal to 10 times your level, if higher). You can keep the link for up to 1 hour, and if the creature shares a language with you it can reply telepathically. Once used, you can't use it again until you finish a long rest, unless you spend 1 hour meditating to regain it."}, {"n": "Severed from Dreams", "d": "Kalashtar sleep, but they don't dream, and magic can't put them to sleep or contact them through dreams."}], "sub": [], "age": "", "align": ""},
  {"n": "Vedalken", "size": "Medium", "spd": 30, "ab": {"int": 2, "wis": 1}, "abo": null, "lang": ["Common", "Vedalken"], "langn": 1, "sk": [], "op": [], "spo": null, "tr": [{"n": "Vedalken Dispassion", "d": "You have advantage on Intelligence, Wisdom, and Charisma saving throws."}, {"n": "Tireless Precision", "d": "You are proficient in one skill and one tool of your choice, and whenever you make an ability check with either, you can roll a d4 and add it to the total."}, {"n": "Partially Amphibious", "d": "You can breathe air and water, but you must submerge yourself at least once a day for at least 1 minute to avoid suffocating."}], "sub": [], "age": "", "align": "", "sko": {"n": 1, "sk": null}},
  {"n": "Simic Hybrid", "size": "Medium", "spd": 30, "ab": {"con": 2}, "abo": {"n": 1, "b": 1, "from": ["str", "dex", "int", "wis", "cha"]}, "lang": ["Common"], "langn": 1, "sk": [], "op": [], "spo": null, "tr": [{"n": "Darkvision", "d": "You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light (shades of gray only)."}, {"n": "Animal Enhancement (1st level)", "d": "Choose one: Manta Glide (fall up to 100 feet without taking falling damage and glide up to 2 feet horizontally per foot fallen), Nimble Climber (climbing speed equal to your walking speed), or Underwater Adaptation (swimming speed equal to your walking speed, and you can breathe air and water)."}, {"n": "Animal Enhancement (5th level)", "d": "At 5th level, choose one more: Grappling Appendages (two appendages that make unarmed strikes for 1d6 + Strength modifier bludgeoning and can grapple), Carapace (+1 AC when not wearing heavy armor), or Acid Spit (bonus action ranged acid attack, 30/90 feet, 1d10 acid plus extra dice at higher levels, Constitution modifier uses per long rest)."}], "sub": [], "age": "", "align": ""},
  {"n": "Kender", "size": "Small", "spd": 30, "ab": {}, "abo": {"n": 1, "b": 2, "from": ["str", "dex", "con", "int", "wis", "cha"]}, "lang": ["Common"], "langn": 1, "sk": [], "op": [], "spo": null, "tr": [{"n": "Fearless", "d": "You have advantage on saving throws you make to avoid or end the frightened condition on yourself."}, {"n": "Kender Aptitude", "d": "You gain proficiency in one skill of your choice: Insight, Investigation, Sleight of Hand, Stealth, or Survival."}, {"n": "Taunt", "d": "As a bonus action, one creature within 60 feet that can hear and understand you must succeed on a Wisdom save (DC 8 + proficiency bonus + Charisma modifier) or have disadvantage on attack rolls against targets other than you until the start of your next turn. You can use this a number of times equal to your proficiency bonus per long rest."}], "sub": [], "age": "", "align": "", "abo2": true, "flex": true, "sko": {"n": 1, "sk": ["insight", "investigation", "sleight_of_hand", "stealth", "survival"]}},
  {"n": "Grung", "size": "Small", "spd": 25, "mv": "25 ft., climb 25 ft.", "ab": {"dex": 2, "con": 1}, "abo": null, "lang": ["Grung"], "langn": 0, "sk": ["perception"], "op": [], "spo": null, "tr": [{"n": "Arboreal Alertness", "d": "You have proficiency in the Perception skill."}, {"n": "Amphibious", "d": "You can breathe air and water."}, {"n": "Poison Immunity", "d": "You are immune to poison damage and the poisoned condition."}, {"n": "Poisonous Skin", "d": "A creature that touches you or hits you with a melee attack while grappling you must succeed on a DC 12 Constitution save or be poisoned for 1 minute. Applying your skin poison to a piercing or slashing weapon or 3 pieces of ammunition takes 1 minute and lasts until you finish a short or long rest."}, {"n": "Standing Leap", "d": "Your long jump is up to 25 feet and your high jump up to 15 feet, with or without a running start."}, {"n": "Water Dependency", "d": "If you fail to immerse yourself in water for at least 1 hour during a day, you suffer one level of exhaustion at the end of that day, and you recover from this exhaustion only by immersing yourself for at least 1 hour."}], "sub": [], "age": "", "align": ""},
  {"n": "Locathah", "size": "Medium", "spd": 30, "mv": "30 ft., swim 30 ft.", "ab": {"str": 2, "dex": 1}, "abo": null, "lang": ["Aquan", "Common"], "langn": 0, "sk": ["athletics", "perception"], "op": [], "spo": null, "tr": [{"n": "Natural Armor", "d": "You have tough skin. When you aren't wearing armor, your AC is 12 + your Dexterity modifier. You can use your natural armor with a shield."}, {"n": "Observant & Athletic", "d": "You have proficiency in the Athletics and Perception skills."}, {"n": "Leviathan Will", "d": "You have advantage on saving throws against being charmed, frightened, paralyzed, poisoned, stunned, or put to sleep."}, {"n": "Limited Amphibiousness", "d": "You can breathe air and water, but you need to be submerged at least once every 4 hours to avoid suffocating."}], "sub": [], "age": "", "align": ""},
  {"n": "Astral Elf", "size": "Medium", "spd": 30, "ab": {}, "abo": {"n": 1, "b": 2, "from": ["str", "dex", "con", "int", "wis", "cha"]}, "lang": ["Common"], "langn": 1, "sk": ["perception"], "op": [], "spo": null, "tr": [{"n": "Darkvision", "d": "You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light (shades of gray only)."}, {"n": "Astral Fire", "d": "You know one cantrip of your choice: dancing lights, light, or sacred flame. Intelligence, Wisdom, or Charisma is your spellcasting ability for it (choose when you pick this race)."}, {"n": "Fey Ancestry", "d": "You have advantage on saving throws against being charmed, and magic can't put you to sleep."}, {"n": "Keen Senses", "d": "You have proficiency in the Perception skill."}, {"n": "Starlight Step", "d": "As a bonus action, you can teleport up to 30 feet to an unoccupied space you can see. You can use this a number of times equal to your proficiency bonus per long rest."}, {"n": "Astral Trance", "d": "You don't need to sleep and finish a long rest in 4 hours of trance. After each trance, you gain proficiency in two skills or tools of your choice (or one of each), which last until your next trance."}], "sub": [], "age": "", "align": "", "abo2": true, "flex": true},
  {"n": "Autognome", "size": "Small", "spd": 30, "ab": {}, "abo": {"n": 1, "b": 2, "from": ["str", "dex", "con", "int", "wis", "cha"]}, "lang": ["Common"], "langn": 1, "sk": [], "op": [], "spo": null, "tr": [{"n": "Armored Casing", "d": "You are encased in thin metal or some other durable material. While you aren't wearing armor, your AC is 13 + your Dexterity modifier. You can use a shield and still gain this benefit."}, {"n": "Built for Success", "d": "You can add a d4 to one attack roll, ability check, or saving throw you make, after seeing the d20 roll but before the outcome. You can use this a number of times equal to your proficiency bonus per long rest."}, {"n": "Healing Machine", "d": "If the mending spell is cast on you, you can spend a Hit Die, roll it, and regain hit points equal to the roll plus your Constitution modifier. You can also be repaired with smith's tools as if you were an object."}, {"n": "Mechanical Nature", "d": "You are a construct, not a humanoid. You have resistance to poison damage and immunity to disease, you have advantage on saves against being paralyzed or poisoned, and you don't need to eat, drink, or breathe."}, {"n": "Sentry's Rest", "d": "When you take a long rest, you spend at least 6 hours in an inactive, motionless state, instead of sleeping. You remain conscious during this rest."}, {"n": "Specialized Design", "d": "You gain two tool proficiencies of your choice, and one of them can be a musical instrument."}], "sub": [], "age": "", "align": "", "abo2": true, "flex": true},
  {"n": "Giff", "size": "Medium", "spd": 30, "mv": "30 ft., swim 30 ft.", "ab": {}, "abo": {"n": 1, "b": 2, "from": ["str", "dex", "con", "int", "wis", "cha"]}, "lang": ["Common"], "langn": 1, "sk": [], "op": ["Firearms"], "spo": null, "tr": [{"n": "Astral Spark", "d": "Once on each of your turns when you hit a creature with a weapon attack, you can cause the attack to deal extra force damage equal to your proficiency bonus."}, {"n": "Firearms Mastery", "d": "You have proficiency with all firearms, ignore the loading property of firearms, and attacking at long range or within 5 feet of a hostile creature doesn't impose disadvantage on your firearm attack rolls."}, {"n": "Hippo Build", "d": "You have advantage on Strength-based ability checks and Strength saving throws, and you count as one size larger when determining your carrying capacity and the weight you can push, drag, or lift."}], "sub": [], "age": "", "align": "", "abo2": true, "flex": true},
  {"n": "Hadozee", "size": "Small or Medium", "spd": 30, "mv": "30 ft., climb 30 ft.", "ab": {}, "abo": {"n": 1, "b": 2, "from": ["str", "dex", "con", "int", "wis", "cha"]}, "lang": ["Common"], "langn": 1, "sk": [], "op": [], "spo": null, "tr": [{"n": "Dexterous Feet", "d": "As a bonus action, you can use your feet to manipulate an object, open or close a door or container, or pick up or set down a Tiny object."}, {"n": "Glide", "d": "If you are not incapacitated or wearing heavy armor, you can extend your skin membranes to glide. While gliding, you fall up to 100 feet per round without taking falling damage and move up to 2 feet horizontally per foot you descend, and you land on your feet unless incapacitated."}, {"n": "Hadozee Dodge", "d": "When you take damage, you can use your reaction to roll a d6 and reduce the damage by the number rolled plus your proficiency bonus. You can use this a number of times equal to your proficiency bonus per long rest."}], "sub": [], "age": "", "align": "", "abo2": true, "flex": true},
  {"n": "Plasmoid", "size": "Small or Medium", "spd": 30, "ab": {}, "abo": {"n": 1, "b": 2, "from": ["str", "dex", "con", "int", "wis", "cha"]}, "lang": ["Common"], "langn": 1, "sk": [], "op": [], "spo": null, "tr": [{"n": "Darkvision", "d": "You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light (shades of gray only)."}, {"n": "Amorphous", "d": "You can squeeze through a space as narrow as 1 inch wide, provided you are wearing and carrying nothing, and you have advantage on checks to initiate or escape a grapple."}, {"n": "Hold Breath", "d": "You can hold your breath for 1 hour."}, {"n": "Natural Resilience", "d": "You have resistance to acid and poison damage, and you have advantage on saving throws against being poisoned."}, {"n": "Shape Self", "d": "As an action, you can reshape your body to give yourself a head, one or two arms, one or two legs, and makeshift hands and feet, or revert to a limbless blob. You are an ooze, not a humanoid."}], "sub": [], "age": "", "align": "", "abo2": true, "flex": true},
  {"n": "Thri-kreen", "size": "Small or Medium", "spd": 30, "ab": {}, "abo": {"n": 1, "b": 2, "from": ["str", "dex", "con", "int", "wis", "cha"]}, "lang": ["Common"], "langn": 1, "sk": [], "op": [], "spo": null, "tr": [{"n": "Darkvision", "d": "You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light (shades of gray only)."}, {"n": "Chameleon Carapace", "d": "While you aren't wearing armor, your AC is 13 + your Dexterity modifier. You can use a shield and still gain this benefit. As an action, you can change your carapace's color to match your surroundings, gaining advantage on Dexterity (Stealth) checks to hide."}, {"n": "Secondary Arms", "d": "You have two slightly smaller secondary arms below your primary pair. They can manipulate objects, open or close doors or containers, pick up or set down Tiny objects, or wield a light weapon, but not other weapons, and they can't wield a shield."}, {"n": "Sleepless Revitalization", "d": "You don't need to sleep and magic can't put you to sleep. You remain conscious during a long rest, staying inactive and alert for 6 hours. You are a monstrosity, not a humanoid."}, {"n": "Telepathy", "d": "You can speak telepathically with any creature within 120 feet that you can see, if it understands at least one language; it can't reply telepathically unless it also has telepathy."}], "sub": [], "age": "", "align": "", "abo2": true, "flex": true}
];
function addExtraRaces(R) {
  if (!R || !R.races || R.racesX) return R;
  EXTRA_RACES.forEach(function (x) { if (!R.races.some(function (r) { return r.n === x.n; })) R.races.push(JSON.parse(JSON.stringify(x))); });
  BATCH1_RACES.forEach(function (x) { if (!R.races.some(function (r) { return r.n === x.n; })) R.races.push(JSON.parse(JSON.stringify(x))); });
  BATCH2_RACES.forEach(function (x) { if (!R.races.some(function (r) { return r.n === x.n; })) R.races.push(JSON.parse(JSON.stringify(x))); });
  BATCH3_RACES.forEach(function (x) { if (!R.races.some(function (r) { return r.n === x.n; })) R.races.push(JSON.parse(JSON.stringify(x))); });
  ['Aquan', 'Auran', 'Aarakocra', 'Gith', 'Minotaur', 'Leonin', 'Loxodon', 'Quori', 'Vedalken', 'Grung'].forEach(function (l) { if (R.languages && R.languages.indexOf(l) < 0) R.languages.push(l); });
  R.racesX = true;
  return R;
}
function addPhbBackgrounds(R) {
  if (!R || R.bgAll) return R;
  var aco = R.backgrounds.filter(function (b) { return b.n === 'Acolyte'; })[0];
  R.backgrounds = PHB_BACKGROUNDS.map(function (b) { return b.n === 'Acolyte' && aco ? aco : b; });
  R.bgAll = true;
  return R;
}
function bgToolChoices() { var b = bBg(); return b && b.tools ? b.tools.map(function (t, i) { return typeof t === 'string' ? null : i; }).filter(function (i) { return i != null; }) : []; }
function bgToolPick(i) { var b = bBg(), t = b.tools[i]; return (BLD.bgtools && BLD.bgtools[i]) || t.o[0]; }
function bgExtraLang() { var b = bBg(); if (!b || !b.tools) return 0; var n = 0; b.tools.forEach(function (t, i) { if (typeof t !== 'string' && bgToolPick(i) === 'An additional language') n++; }); return n; }
function bgToolText() {
  var b = bBg(); if (!b || !b.tools) return [];
  return b.tools.map(function (t, i) { return typeof t === 'string' ? t : bgToolPick(i); }).filter(function (x) { return x !== 'An additional language'; });
}
function bgRaceOverlapN() {
  var r = bRace(), s = bSub(), got = {}, list = [];
  if (r) list = list.concat(r.sk); if (s) list = list.concat(s.sk);
  list.forEach(function (k) { got[k] = true; });
  var bsk = bBg() ? bBg().sk : (BLD.bg === '__custom' ? [BLD.bgsk1, BLD.bgsk2] : []);
  return bsk.filter(function (k, i) { return k && got[k] && bsk.indexOf(k) === i; }).length;
}

/* =====================================================================
   v17: Background picker on the sheet, with optional "Apply" of the new background's grants.
   Source tracking: characters made by the builder or Quick character store bg_src (JSON) listing what the background gave them.
   ===================================================================== */
var BG_SRC_KEY = 'bg_src';
function bgByName(n) { return RULES ? (RULES.backgrounds.filter(function (b) { return b.n === n; })[0] || null) : null; }
function bgNames() { return PHB_BACKGROUNDS.map(function (b) { return b.n; }); }
function bgNorm(s) { return String(s || '').replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase(); }
function bgEsc(s) { return s.replace(/[.*+?^()|[\]\\]/g, '\\$&'); }
function bgReadSrc(d) { try { var o = JSON.parse(d[BG_SRC_KEY] || 'null'); return o && typeof o === 'object' ? o : null; } catch (e) { return null; } }
function bgAbility(k) { var s = SKILLS.filter(function (x) { return x[0] === k; })[0]; return s ? s[2].toLowerCase() : 'str'; }
function bgScoreMod(d, ab) { var m = num(d[ab + '_mod']); if (isFinite(m)) return m; m = num(d[ab]); return isFinite(m) ? Math.floor((m - 10) / 2) : 0; }
function bgPB(d) { var p = profOf(d); return isFinite(p) ? p : 2; }
function bgRaceFixed(raceText) {
  var t = bgNorm(raceText), out = [];
  if (!RULES) return out;
  RULES.races.forEach(function (r) {
    if (bgNorm(r.n) === t) out = out.concat(r.sk);
    r.sub.forEach(function (s) { if (bgNorm(s.n) === t) out = out.concat(r.sk, s.sk); });
  });
  return out;
}
/* what the builder / generator gave from the background, recorded on the new sheet */
function bgRecordSource() {
  var b = bBg(); if (!b) return null;
  var rf = bgRaceFixed(raceName()), skills = b.sk.filter(function (k) { return rf.indexOf(k) < 0; });
  var tools = bgToolText().concat(b.op || []);
  var n = (b.langn || 0) + bgExtraLang();
  var langs = n ? BLD.langs.slice(Math.max(0, BLD.langs.length - n)) : [];
  return JSON.stringify({ name: b.n, skills: skills, tools: tools, langs: langs, feat: typeof b.feat === 'string' ? b.feat : (b.feat ? b.feat.n : ''), repl: [] });
}
function bgLines(t) { return String(t || '').split('\n'); }
function bgSplitLang(text) {
  var lines = bgLines(text), idx = -1;
  for (var i = 0; i < lines.length; i++) if (/^\s*languages\s*:/i.test(lines[i])) idx = i;
  return { lines: lines, idx: idx };
}
function bgLangList(text) {
  var s = bgSplitLang(text); if (s.idx < 0) return [];
  return s.lines[s.idx].replace(/^\s*languages\s*:/i, '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
}
function bgSetLangs(text, list) {
  var s = bgSplitLang(text), line = 'Languages: ' + list.join(', ');
  if (s.idx < 0) return (String(text || '').replace(/\s+$/, '') + (String(text || '').trim() ? '\n\n' : '') + line);
  s.lines[s.idx] = line; return s.lines.join('\n');
}
function bgRemoveLangs(text, names) {
  var list = bgLangList(text), gone = [];
  names.forEach(function (n) { var i = list.map(bgNorm).indexOf(bgNorm(n)); if (i >= 0) { list.splice(i, 1); gone.push(n); } });
  return { text: gone.length ? bgSetLangs(text, list) : text, gone: gone };
}
function bgAddLangs(text, names) {
  var list = bgLangList(text);
  names.forEach(function (n) { if (list.map(bgNorm).indexOf(bgNorm(n)) < 0) list.push(n); });
  return bgSetLangs(text, list);
}
function bgRemoveTools(text, names) {
  var s = bgSplitLang(text), end = s.idx < 0 ? s.lines.length : s.idx, gone = [];
  names.forEach(function (nm) {
    var want = bgNorm(nm);
    for (var i = 0; i < end; i++) {
      if (s.lines[i] == null) continue;
      var m = /^(\s*[^:]*:\s*)?(.*)$/.exec(s.lines[i]), head = m[1] || '', items = m[2].split(/,\s*|;\s*/);
      var j = items.map(bgNorm).indexOf(want);
      if (j < 0) continue;
      items.splice(j, 1); gone.push(nm);
      var rest = items.join(', ').trim();
      if (!rest && /^(\s*(also|tools|background tools)\s*:)/i.test(head)) s.lines[i] = null; else s.lines[i] = head + rest;
      break;
    }
  });
  s.lines = s.lines.filter(function (l) { return l !== null; });
  return { text: s.lines.join('\n'), gone: gone };
}
function bgAddTools(text, names) {
  if (!names.length) return text;
  var s = bgSplitLang(text), add = 'Background tools: ' + names.join(', ');
  if (s.idx < 0) return String(text || '').replace(/\s+$/, '') + (String(text || '').trim() ? '\n' : '') + add;
  var before = s.lines.slice(0, s.idx), after = s.lines.slice(s.idx);
  while (before.length && !before[before.length - 1].trim()) before.pop();
  return before.concat(before.length ? [''] : [], [add], [''], after).join('\n');
}
function bgRemoveFeature(text, featName) {
  var lines = bgLines(text), hit = false, pre = bgNorm(featName) + ' (background)';
  var out = lines.filter(function (l) { if (!hit && bgNorm(l).indexOf(pre) === 0) { hit = true; return false; } return true; });
  return { text: out.join('\n'), gone: hit };
}
function bgOldGrants(d) {
  var src = bgReadSrc(d), name = d.background || '';
  if (src && src.name) return { known: true, name: src.name, skills: src.skills || [], tools: src.tools || [], langs: src.langs || [], feat: src.feat || '', repl: src.repl || [], tracked: true };
  var b = bgByName(name);
  if (!b) return { known: false, name: name, skills: [], tools: [], langs: [], feat: '', repl: [] };
  var tools = (b.op || []).slice(), present = bgNorm(d.proficiencies);
  (b.tools || []).forEach(function (t) {
    if (typeof t === 'string') tools.push(t);
    else t.o.forEach(function (o) { if (o !== 'An additional language' && new RegExp('(^|[,;:\\n]\\s*)' + bgEsc(bgNorm(o)) + '\\s*(,|;|\\n|$)').test(present)) tools.push(o); });
  });
  var rf = bgRaceFixed(d.race);
  return { known: true, name: b.n, skills: b.sk.filter(function (k) { return rf.indexOf(k) < 0; }), tools: tools, langs: [], feat: b.feat.n, repl: [], tracked: false };
}
function bgPlanSkills(d, oldSkills, newBg) {
  var prof = {}; SKILLS.forEach(function (s) { prof[s[0]] = !!d['skill_' + s[0] + '_p']; });
  var remove = oldSkills.filter(function (k) { return prof[k]; });
  remove.forEach(function (k) { prof[k] = false; });
  var add = [], overlaps = 0;
  newBg.sk.forEach(function (k) { if (prof[k]) overlaps++; else { prof[k] = true; add.push(k); } });
  return { remove: remove, add: add, overlaps: overlaps, profAfter: prof };
}
function bgSetSkill(d, k, on) {
  var ab = bgAbility(k), m = bgScoreMod(d, ab), pb = bgPB(d), key = 'skill_' + k;
  var was = num(d[key + '_v']), exp = d[key + '_p'] && isFinite(was) && was === m + 2 * pb;
  if (on) { d[key + '_p'] = true; d[key + '_v'] = sgn(m + pb); }
  else if (exp) { d[key + '_v'] = sgn(m + pb); }   // expertise: keep proficiency, drop the doubling
  else { delete d[key + '_p']; d[key + '_v'] = sgn(m); }
  if (k === 'perception') { var v = num(d[key + '_v']); if (isFinite(v)) d.passive_perception = String(10 + v); }
}
function bgGearLines(nb) {
  var out = nb.eq.slice();
  nb.eqo.forEach(function (o) { out.push(o.o[0]); });
  return out.map(function (s) { return /^any holy symbol/i.test(s) ? 'Holy symbol' : s; });
}
function bgAppendGear(d, nb) {
  var add = bgGearLines(nb), cur = String(d.equipment || '').replace(/\s+$/, '');
  d.equipment = (cur ? cur + '\n' : '') + add.join('\n');
}
function bgField(sheet) {
  var d = sheet.data, cur = d.background == null ? '' : String(d.background), names = bgNames();
  var match = names.indexOf(cur) >= 0;
  var selEl = el('select', { id: 'bg-pick', 'aria-label': 'Background' });
  selEl.append(el('option', { value: '', text: '\u2014' }));
  names.forEach(function (n) { selEl.append(el('option', { value: n, text: n })); });
  selEl.append(el('option', { value: '__custom', text: 'Custom\u2026' }));
  function selFor(b) { return names.indexOf(b) >= 0 ? b : (b ? '__custom' : ''); }
  selEl.value = selFor(cur);
  var custom = el('input', { type: 'text', id: 'bg-custom', 'aria-label': 'Custom background', placeholder: 'Type a background', autocomplete: 'off' });
  custom.value = match ? '' : cur;
  var wrap = el('div', { class: 'bgpick' }, [selEl, custom]);
  function showCustom() { custom.hidden = selEl.value !== '__custom'; }
  showCustom();
  custom.addEventListener('input', function () { if (isLocked(sheet) || custom.readOnly) return; sheet.data.background = custom.value; touch(sheet); });
  selEl.addEventListener('change', function () {
    if (isLocked(sheet) || selEl.disabled) { selEl.value = selFor(sheet.data.background == null ? '' : String(sheet.data.background)); showCustom(); return; }
    var v = selEl.value, before = sheet.data.background == null ? '' : String(sheet.data.background);
    if (v === '__custom') {
      if (names.indexOf(before) < 0 && before) { showCustom(); return; }
      showCustom(); custom.value = ''; custom.focus();
      if (names.indexOf(before) >= 0) loadRules().then(function () { bgAskChange(sheet, before, '', function () { selEl.value = selFor(before); showCustom(); }); }, function () { toast('Could not load the background list. Check your connection and try again.', 4000); selEl.value = selFor(before); showCustom(); });
      return;
    }
    if (v === before) { showCustom(); return; }
    loadRules().then(function () {
      bgAskChange(sheet, before, v, function () { selEl.value = selFor(before); showCustom(); custom.value = names.indexOf(before) >= 0 ? '' : before; });
    }, function () { toast('Could not load the background list. Check your connection and try again.', 4000); selEl.value = selFor(before); showCustom(); });
  });
  return wrap;
}
function bgAskChange(sheet, oldName, newName, revert) {
  var d = sheet.data, nb = newName ? bgByName(newName) : null;
  var gear = el('input', { type: 'checkbox', id: 'bg-add-gear' });
  var toolSels = [], langSels = [], replSels = [], extraSel = null;
  var old = bgOldGrants(d);
  var plan = nb ? bgPlanSkills(d, old.skills.concat(old.repl || []), nb) : null;
  var kids = [];
  kids.push(el('p', { class: 'mmsg', id: 'bg-confirm-msg', text: 'Change background' + (oldName ? ' from \u201C' + oldName + '\u201D' : '') + ' to ' + (nb ? '\u201C' + nb.n + '\u201D' : 'a custom background') + '?' }));
  if (nb) {
    kids.push(el('p', { class: 'mmsg', text: 'Apply also swaps the skills, tools, languages and feature that came from the old background for those of ' + nb.n + '. Equipment and gold are not changed.' }));
    (nb.tools || []).forEach(function (t, i) {
      if (typeof t === 'string') return;
      var s = sel('bg-tool-' + i, t.o, t.o[0], null, t.d); toolSels.push(s);
      kids.push(fl(t.d, s));
    });
    for (var q = 0; q < (nb.langn || 0); q++) {
      var have = bgLangList(d.proficiencies).map(bgNorm);
      var opts = [['', 'Choose\u2026']].concat(RULES.languages.filter(function (l) { return have.indexOf(bgNorm(l)) < 0; }).map(function (l) { return [l, l]; }));
      var ls = sel('bg-lang-' + q, opts, '', null, 'Language ' + (q + 1)); langSels.push(ls); kids.push(fl('Language ' + (q + 1) + ' of ' + nb.langn, ls));
    }
    if ((nb.tools || []).some(function (t) { return typeof t !== 'string' && t.o.indexOf('An additional language') >= 0; })) {
      extraSel = sel('bg-extra-lang', [['', 'Choose\u2026']].concat(RULES.languages.map(function (l) { return [l, l]; })), '', null, 'Additional language');
      kids.push(fl('Additional language (only if you chose that tool option)', extraSel));
    }
    if (plan.overlaps) {
      for (var r = 0; r < plan.overlaps; r++) {
        var free = SKILLS.filter(function (s) { return !plan.profAfter[s[0]]; }).map(function (s) { return [s[0], s[1]]; });
        var rs = sel('bg-repl-' + r, [['', 'Choose\u2026']].concat(free), '', null, 'Replacement skill'); replSels.push(rs);
        kids.push(fl('Replacement skill (a background skill is already yours)', rs));
      }
    }
    if (!old.known && oldName) kids.push(el('p', { class: 'phint', text: 'The old background \u201C' + oldName + '\u201D is not one of the listed backgrounds, so nothing is removed for it.' }));
    else if (!old.tracked && old.name) kids.push(el('p', { class: 'phint', text: 'This sheet does not record where its proficiencies came from, so only exact matches of ' + old.name + '\u2019s grants are removed. Languages from the old background can\u2019t be identified and are kept.' }));
    kids.push(el('label', { class: 'skrow', id: 'bg-gear-row' }, [gear, el('span', { text: ' Add starting gear of ' + nb.n + ' (adds to your equipment; nothing is removed)' })]));
  } else {
    kids.push(el('p', { class: 'mmsg', text: 'Apply removes the skills, tools, languages and feature that came from the old background, where they can be identified. Then type your own background name.' }));
  }
  var err = el('p', { class: 'pnote', id: 'bg-err', hidden: true });
  kids.push(err);
  function done() { closeModal(); route(); }
  kids.push(el('button', { class: 'btn', id: 'bg-apply', text: 'Apply', onclick: function () {
    if (isLocked(sheet)) { done(); return; }
    var langs = langSels.map(function (s) { return s.value; }), repl = replSels.map(function (s) { return s.value; });
    var tools = toolSels.map(function (s) { return s.value; });
    if (extraSel && tools.indexOf('An additional language') >= 0) { if (!extraSel.value) langs = langs.concat(['']); else langs = langs.concat([extraSel.value]); }
    if (langs.some(function (x) { return !x; }) || repl.some(function (x) { return !x; })) { err.textContent = 'Choose the languages and replacement skills, or use \u201CJust change the name\u201D.'; err.hidden = false; return; }
    if (new Set(langs).size !== langs.length || new Set(repl).size !== repl.length) { err.textContent = 'Choose different ones for each.'; err.hidden = false; return; }
    bgApply(sheet, nb ? nb.n : '', { langs: langs, repl: repl, tools: tools, gear: gear.checked });
    done(); toast('Background applied');
  } }));
  kids.push(el('button', { class: 'btn alt', id: 'bg-name-only', text: 'Just change the name', onclick: function () {
    if (isLocked(sheet)) { done(); return; }
    sheet.data.background = nb ? nb.n : oldName;
    if (nb && gear.checked) bgAppendGear(sheet.data, nb);
    touch(sheet); done();
  } }));
  kids.push(el('button', { class: 'btn alt', id: 'bg-cancel', text: 'Cancel', onclick: function () { closeModal(); revert(); } }));
  openModal('Change background', kids);
}
function bgApply(sheet, newName, o) {
  var d = sheet.data, nb = newName ? bgByName(newName) : null, old = bgOldGrants(d);
  if (old.known) {
    old.skills.concat(old.repl || []).forEach(function (k) { if (d['skill_' + k + '_p']) bgSetSkill(d, k, false); });
    if (old.tools.length && d.proficiencies) d.proficiencies = bgRemoveTools(d.proficiencies, old.tools).text;
    if (old.langs.length && d.proficiencies) d.proficiencies = bgRemoveLangs(d.proficiencies, old.langs).text;
    if (old.feat && d.features) d.features = bgRemoveFeature(d.features, old.feat).text;
  }
  var src = null;
  if (nb) {
    var plan = bgPlanSkills(d, [], nb);
    plan.add.forEach(function (k) { bgSetSkill(d, k, true); });
    o.repl.forEach(function (k) { bgSetSkill(d, k, true); });
    var tools = [], ti = 0;
    (nb.tools || []).forEach(function (t) { if (typeof t === 'string') tools.push(t); else { var v = o.tools[ti++]; if (v !== 'An additional language') tools.push(v); } });
    tools = tools.concat(nb.op || []);
    if (tools.length) d.proficiencies = bgAddTools(d.proficiencies, tools);
    if (o.langs.length) d.proficiencies = bgAddLangs(d.proficiencies, o.langs);
    var line = nb.feat.n + ' (background). ' + firstSentence(nb.feat.d);
    var f = String(d.features || '').replace(/\s+$/, '');
    d.features = (f ? f + '\n' : '') + line;
    if (o.gear) bgAppendGear(d, nb);
    src = { name: nb.n, skills: plan.add, repl: o.repl, tools: tools, langs: o.langs, feat: nb.feat.n };
    d.background = nb.n;
  } else d.background = d.background || '';
  if (src) d[BG_SRC_KEY] = JSON.stringify(src); else delete d[BG_SRC_KEY];
  touch(sheet);
}

/* ---------- character builder ---------- */
var BLD = null;
function newBuild() {
  return { step: 0, ruleset: '2014', name: '', player: '', align: '', alignCustom: '', race: '', raceCustom: '', speed: '30', cab2: 'con', cab1: 'dex', rtraits: '', sub: '', subCustom: '', abo: [], abo2: '', flexMode: '21', humanFeat: '',
    cls: '', clsCustom: '', hd: '8', save1: 'str', save2: 'con', cast: '', cfeat: '', subclass: '', masteries: [], fightStyle: '', divineOrder: '', primalOrder: '', invocation: '', bg: '', bgCustom: '', bgsk1: 'insight', bgsk2: 'perception', bgFeat: '', bgLangn: '0', bgEq: '', bgGold: '10', bgtools: [], bgAbMode: '21', bgAb2: '', bgAb1: '',
    method: 'array', arr: { str: '', dex: '', con: '', int: '', wis: '', cha: '' }, pb: { str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 }, rolls: [], rollAs: { str: '', dex: '', con: '', int: '', wis: '', cha: '' }, man: { str: '10', dex: '10', con: '10', int: '10', wis: '10', cha: '10' },
    skills: [], tools: null, langs: [], langCustom: '', eqo: {}, bgeqo: {}, eqCustom: '', cantrips: [], spells: [], cantripsCustom: '', spellsCustom: '', spellsDB: null };
}
function bRacesList() { return bIs2024() && rules24() ? rules24().species : (RULES ? RULES.races : []); }
function bBgsList() { return bIs2024() && rules24() ? rules24().backgrounds : (RULES ? RULES.backgrounds : []); }
function bRace() { return bRacesList().filter(function (r) { return r.n === BLD.race; })[0] || null; }
function bSub() { var r = bRace(); return r && r.sub.filter(function (s) { return s.n === BLD.sub; })[0] || null; }
function bCls() {
  var base = RULES && RULES.classes.filter(function (c) { return c.n === BLD.cls; })[0] || null;
  return base && bIs2024() && rules24() ? rules24().class2024(base) : base;
}
function bBg() { return bBgsList().filter(function (b) { return b.n === BLD.bg; })[0] || null; }
function bBgDefaults(b) {
  if (!b || !b.ab || b.ab.length < 2) return;
  if (b.ab.indexOf(BLD.bgAb2) < 0) BLD.bgAb2 = b.ab[0];
  if (b.ab.indexOf(BLD.bgAb1) < 0 || BLD.bgAb1 === BLD.bgAb2) BLD.bgAb1 = b.ab.filter(function (k) { return k !== BLD.bgAb2; })[0] || b.ab[1];
}
function bOriginFeats() {
  if (!bIs2024()) return [];
  var out = [], b = bBg(), r = bRace();
  if (b && typeof b.feat === 'string' && b.feat) out.push(b.feat);
  if (r && r.versatile && BLD.humanFeat && out.indexOf(BLD.humanFeat) < 0) out.push(BLD.humanFeat);
  return out;
}
function bHasFeat(name) { return bOriginFeats().indexOf(name) >= 0; }
function bMasteryCount() { return bIs2024() && rules24() && BLD.cls ? (rules24().masteryCount[BLD.cls] || 0) : 0; }
function bSwitchRuleset(mode) {
  BLD.ruleset = mode === '2024' ? '2024' : '2014';
  BLD.sub = ''; BLD.subCustom = ''; BLD.abo = []; BLD.abo2 = ''; BLD.flexMode = '21'; BLD.humanFeat = (BLD.ruleset === '2024' && BLD.race === 'Human') ? 'Tough' : '';
  BLD.subclass = ''; BLD.masteries = (BLD.ruleset === '2024' && rules24() && rules24().masteryDefaults[BLD.cls]) ? rules24().masteryDefaults[BLD.cls].slice() : [];
  BLD.bg = ''; BLD.bgtools = []; BLD.bgeqo = {}; BLD.bgAbMode = '21'; BLD.bgAb2 = ''; BLD.bgAb1 = '';
  BLD.skills = []; BLD.tools = null; BLD.langs = []; BLD.eqo = {}; BLD.cantrips = []; BLD.spells = [];
}
function raceBonus() {
  var out = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };
  if (bIs2024()) {
    var b = bBg();
    if (b && b.ab && b.ab.length >= 3) {
      bBgDefaults(b);
      if (BLD.bgAbMode === '111') { b.ab.forEach(function (k) { out[k] += 1; }); }
      else { if (BLD.bgAb2) out[BLD.bgAb2] += 2; if (BLD.bgAb1 && BLD.bgAb1 !== BLD.bgAb2) out[BLD.bgAb1] += 1; }
    } else if (BLD.bg === '__custom') {
      if (BLD.cab2) out[BLD.cab2] += 2;
      if (BLD.cab1 && BLD.cab1 !== BLD.cab2) out[BLD.cab1] += 1;
    }
    return out;
  }
  var r = bRace(), s = bSub();
  if (BLD.race === '__custom') { out[BLD.cab2] += 2; if (BLD.cab1) out[BLD.cab1] += 1; return out; }
  if (r) { Object.keys(r.ab).forEach(function (k) { out[k] += r.ab[k]; }); if (r.flex && BLD.flexMode === '111') { BLD.abo.forEach(function (k) { out[k] += 1; }); } else { if (r.abo) BLD.abo.forEach(function (k) { out[k] += r.abo.b; }); if (r.abo2 && BLD.abo2 && BLD.abo.indexOf(BLD.abo2) < 0) out[BLD.abo2] += 1; } }
  if (s) Object.keys(s.ab).forEach(function (k) { out[k] += s.ab[k]; });
  return out;
}
var PB_COST = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
function baseScores() {
  var o = {};
  ABIL.forEach(function (a) {
    var k = a[0], v;
    if (BLD.method === 'array') v = BLD.arr[k] === '' ? NaN : [15, 14, 13, 12, 10, 8][+BLD.arr[k]];
    else if (BLD.method === 'point') v = BLD.pb[k];
    else if (BLD.method === 'roll') v = BLD.rollAs[k] === '' ? NaN : BLD.rolls[+BLD.rollAs[k]];
    else v = parseInt(BLD.man[k], 10);
    o[k] = v;
  });
  return o;
}
function finalScores() { var b = baseScores(), rb = raceBonus(), o = {}; ABIL.forEach(function (a) { o[a[0]] = isFinite(b[a[0]]) ? b[a[0]] + rb[a[0]] + (BLD.asi ? BLD.asi[a[0]] || 0 : 0) : NaN; }); return o; }
function clsInfo() {
  var c = bCls();
  if (c) return { name: c.n, hd: c.hd, saves: c.saves, cast: c.cast, style: c.style, sc: c.lv[0].sc, skN: c.sk ? c.sk.n : 2, skFrom: c.sk ? c.sk.sk : null, c: c };
  if (BLD.cls === '__custom') return { name: BLD.clsCustom.trim() || 'Custom class', hd: +BLD.hd, saves: [BLD.save1, BLD.save2], cast: BLD.cast || null, style: BLD.cast ? 'custom' : null, sc: null, skN: 2, skFrom: null, c: null };
  return null;
}
function raceName() {
  if (BLD.race === '__custom') return BLD.raceCustom.trim();
  if (BLD.sub === '__custom') return (BLD.subCustom.trim() ? BLD.subCustom.trim() + ' ' : '') + BLD.race;
  return BLD.sub || BLD.race;
}
function fixedSkills() {
  var o = {}, r = bRace(), s = bSub(), b = bBg();
  if (r) r.sk.forEach(function (k) { o[k] = r.n; });
  if (s) s.sk.forEach(function (k) { o[k] = s.n; });
  if (b) b.sk.forEach(function (k) { o[k] = 'background'; });
  if (BLD.bg === '__custom') [BLD.bgsk1, BLD.bgsk2].forEach(function (k) { if (k) o[k] = 'background'; });
  return o;
}
function anySkillN() { var r = bRace(), n = 0; if (r) n = r.n === 'Half-Elf' ? 2 : (r.sko ? r.sko.n : (r.spo && r.spo.sk ? r.spo.n : 0)); return n + bgRaceOverlapN() + (bHasFeat('Skilled') ? 3 : 0); }
function raceSkillFrom() { var r = bRace(); return r && r.sko && r.sko.sk ? r.sko.sk : null; }   // v56: Kenku picks from a short list
function langNeeded() { var r = bRace(), s = bSub(), b = bBg(); return (r ? r.langn : 0) + (s ? s.langn : 0) + (b ? b.langn : (BLD.bg === '__custom' ? (+BLD.bgLangn || 0) : 0)) + bgExtraLang(); }
function fixedLangs() { var r = bRace(); return r ? r.lang.slice() : (BLD.race === '__custom' ? ['Common'] : []); }
function bOrderChoice() {
  if (!BLD) return '';
  if (BLD.cls === 'Cleric') return BLD.divineOrder || 'Protector';
  if (BLD.cls === 'Druid') return BLD.primalOrder || 'Warden';
  return '';
}
function bFightStyleOn() {
  if (!bIs2024() || !BLD.cls) return false;
  var L = BLD.level || 1;
  return BLD.cls === 'Fighter' ? L >= 1 : ((BLD.cls === 'Paladin' || BLD.cls === 'Ranger') && L >= 2);
}
/* v62: 2024 class choice pickers on the builder's Class step (2024 only). */
function bPick24(c, rer, id, label, list, key, dflt) {
  if (!BLD[key] || !list.some(function (x) { return x.n === BLD[key]; })) BLD[key] = dflt;
  var cur = list.filter(function (x) { return x.n === BLD[key]; })[0];
  var box = el('div', { class: 'pick24', id: id + '-box' }, [
    fl(label, sel(id, list.map(function (x) { return [x.n, x.n]; }), BLD[key], function (v) { BLD[key] = v; rer(); }, label)),
    cur ? el('p', { class: 'phint', id: id + '-desc', text: cur.d }) : null
  ]);
  c.append(box);
}
function bClassPickers24(c, rer, cl) {
  var r = rules24(); if (!r || !cl) return;
  if (bFightStyleOn() && r.fightingStyles) bPick24(c, rer, 'b-fighting-style', 'Fighting Style feat', r.fightingStyles, 'fightStyle', 'Defense');
  if (cl.n === 'Cleric' && r.divineOrders) bPick24(c, rer, 'b-divine-order', 'Divine Order', r.divineOrders, 'divineOrder', 'Protector');
  if (cl.n === 'Druid' && r.primalOrders) bPick24(c, rer, 'b-primal-order', 'Primal Order', r.primalOrders, 'primalOrder', 'Warden');
  if (cl.n === 'Warlock' && r.invocationsL1) bPick24(c, rer, 'b-invocation', 'Eldritch Invocation (level 1)', r.invocationsL1, 'invocation', 'Pact of the Tome');
}
function defaultTools() {
  var c = bCls(), r = bRace(), s = bSub(), b = bBg(), parts = [];
  var arm = c ? c.prof.slice() : [];
  if (c && bIs2024() && rules24() && rules24().orderProfs) rules24().orderProfs(c.n, bOrderChoice()).forEach(function (x) { if (arm.indexOf(x) < 0) arm.push(x); });
  if (arm.length) parts.push('Armor & weapons: ' + arm.join(', '));
  var other = [].concat(r ? r.op : [], s ? s.op : [], (b && b.op) || [], bgToolText());
  if (other.length) parts.push('Also: ' + other.join(', '));
  if (c && c.tools.length) parts.push('Tools: ' + c.tools.map(function (t) { return t.d; }).join('; '));
  if (r && r.n === 'Dwarf') parts.push('Tools: one of smith\u2019s, brewer\u2019s or mason\u2019s tools');
  if (r && r.n === 'Warforged') parts.push('Tools: one tool of your choice (Specialized Design)');
  return parts.join('\n');
}
function chosenEquipment() {
  var c = bCls(), b = bBg(), out = [];
  if (c) { out = out.concat(c.eq); c.eqo.forEach(function (o, i) { var j = BLD.eqo[i] == null ? 0 : BLD.eqo[i]; out.push(o.o[j]); }); }
  if (b) { out = out.concat(b.eq); b.eqo.forEach(function (o, i) { var j = BLD.bgeqo[i] == null ? 0 : BLD.bgeqo[i]; out.push(o.o[j]); }); }
  if (BLD.bg === '__custom' && BLD.bgEq.trim()) out = out.concat(BLD.bgEq.split(/\n|,\s*/).filter(Boolean));
  if (BLD.eqCustom.trim()) out = out.concat(BLD.eqCustom.split(/\n/).filter(Boolean));
  return out.map(function (s) { s = s.trim(); return BLD.quick ? qcResolveEq(s) : s; }).filter(Boolean);
}
function spellCounts() {
  var ci = clsInfo(); if (!ci || !ci.c || !ci.sc) return null;
  var c0 = ci.sc[0], s1 = ci.sc[2], n;
  if (ci.style === 'spellbook') n = 6; else if (ci.style === 'known') n = ci.sc[1]; else if (ci.style === 'prepared') n = Math.max(1, modOf(finalScores()[ci.cast]) + 1); else n = 0;
  if (!s1) n = 0;
  if (!c0 && !n) return null;
  return { c: c0, n: n };
}
function r0IsHarengon() { var r = bRace(); return !!r && r.n === 'Harengon'; }   // v56: Hare-Trigger adds the proficiency bonus to initiative
function buildData() {
  var d = {}, ci = clsInfo(), fs = finalScores(), L = BLD.level || 1, pb = (ci && ci.c && ci.c.lv[L - 1]) ? ci.c.lv[L - 1].pb : 2 + Math.floor((L - 1) / 4);
  d.name = BLD.name.trim(); if (BLD.player.trim()) d.player = BLD.player.trim();
  var al = BLD.align === '__custom' ? BLD.alignCustom.trim() : BLD.align; if (al) d.alignment = al;
  d.race = raceName();
  d.class_level = ci.name + ' ' + L + (BLD.subclass.trim() ? ' (' + BLD.subclass.trim() + ')' : '');
  d.background = BLD.bg === '__custom' ? BLD.bgCustom.trim() : BLD.bg;
  d.xp = String(XP_TABLE[L - 1] || 0);
  var mods = {};
  ABIL.forEach(function (a) { var k = a[0]; d[k] = String(fs[k]); mods[k] = modOf(fs[k]); d[k + '_mod'] = sgn(mods[k]); });
  d.prof_bonus = '+' + pb;
  ABIL.forEach(function (a) { var k = a[0], p = ci.saves.indexOf(k) >= 0; if (p) d['save_' + k + '_p'] = true; d['save_' + k + '_v'] = sgn(mods[k] + (p ? pb : 0)); });
  var fx = fixedSkills(), have = {};
  Object.keys(fx).concat(BLD.skills).forEach(function (k) { have[k] = true; });
  SKILLS.forEach(function (s) { var ab = s[2].toLowerCase(), p = !!have[s[0]]; if (p) d['skill_' + s[0] + '_p'] = true; d['skill_' + s[0] + '_v'] = sgn(mods[ab] + (p ? pb : 0)); });
  if (bIs2024() && rules24()) {   // v62: Thaumaturge / Magician add the Wisdom modifier (minimum +1) to two skills
    var ordB = ci.name === 'Cleric' ? (BLD.divineOrder || 'Protector') : ci.name === 'Druid' ? (BLD.primalOrder || 'Warden') : '';
    var ordSk = ordB === 'Thaumaturge' ? ['arcana', 'religion'] : ordB === 'Magician' ? ['arcana', 'nature'] : [];
    ordSk.forEach(function (k) { var sk = SKILLS.filter(function (x) { return x[0] === k; })[0]; var ab = sk[2].toLowerCase(); d['skill_' + k + '_v'] = sgn(mods[ab] + (have[k] ? pb : 0) + Math.max(1, mods.wis)); });
  }
  d.passive_perception = String(10 + mods.wis + (have.perception ? pb : 0));
  d.initiative = sgn(mods.dex + ((r0IsHarengon() || bHasFeat('Alert')) ? pb : 0));
  var r = bRace(), subSp = bSub(); d.speed = (r && r.mv && !(subSp && subSp.spd)) ? r.mv : ((subSp && subSp.spd) || (r ? r.spd : (parseInt(BLD.speed, 10) || 30))) + ' ft.';   // v66: mv keeps fly / swim speeds
  var hpPerLv24 = bIs2024() ? ((bHasFeat('Tough') ? 2 : 0) + (r && r.hpPerLevel ? r.hpPerLevel : 0)) : 0;
  var hp = Math.max(1, ci.hd + mods.con); for (var hl = 2; hl <= L; hl++) hp += Math.max(1, Math.floor(ci.hd / 2) + 1 + mods.con); hp += ((BLD.hpPerLevel || 0) + hpPerLv24) * L; d.hp_max = String(hp); d.hp_current = String(hp); d.hd_total = L + 'd' + ci.hd; d.hd_current = L + 'd' + ci.hd;
  var eq = chosenEquipment(), eqTxt = eq.join('\n');
  // armor class from equipment
  var ac = 10 + mods.dex, armorName = null;
  if (RULES) Object.keys(RULES.armor).forEach(function (n) {
    var a = RULES.armor[n]; if (n === 'Shield' || a.cat === 'Shield') return;
    if (new RegExp('(^|[^a-z])' + n.toLowerCase().replace(/[^a-z ]/g, '.') + '([^a-z]|$)').test(eqTxt.toLowerCase())) { armorName = n; ac = a.b + (a.dex ? (a.max ? Math.min(a.max, mods.dex) : mods.dex) : 0); }
  });
  if (!armorName && ci.name === 'Monk') ac = 10 + mods.dex + mods.wis;
  if (!armorName && ci.name === 'Barbarian') ac = 10 + mods.dex + mods.con;
  if (r && r.n === 'Tortle' && !armorName) ac = 17;   // v56: Tortle Natural Armor, base AC 17
  if (r && r.n === 'Lizardfolk' && !armorName) ac = Math.max(ac, 13 + mods.dex);   // v66: Lizardfolk Natural Armor, 13 + Dex
  if (r && r.n === 'Loxodon' && !armorName) ac = Math.max(ac, 12 + mods.con);   // v79: Loxodon Natural Armor, 12 + Con
  if (r && r.n === 'Locathah' && !armorName) ac = Math.max(ac, 12 + mods.dex);   // v79: Locathah Natural Armor, 12 + Dex
  if (r && (r.n === 'Autognome' || r.n === 'Thri-kreen') && !armorName) ac = Math.max(ac, 13 + mods.dex);   // v79: Armored Casing / Chameleon Carapace, 13 + Dex
  if (/\bshield\b/i.test(eqTxt)) ac += 2;
  if (r && r.n === 'Warforged') ac += 1;   // v56: Integrated Protection
  if (bFightStyleOn() && (BLD.fightStyle || 'Defense') === 'Defense' && armorName) ac += 1;   // v62: 2024 Defense Fighting Style
  d.ac = String(ac);
  // attacks from weapons in the equipment
  var profTxt = ((ci.c ? ci.c.prof.join(', ') : '') + ' ' + (r ? r.op.join(', ') : '') + ' ' + (bSub() ? bSub().op.join(', ') : '')).toLowerCase();
  var atk = 0;
  if (RULES) Object.keys(RULES.weapons).forEach(function (n) {
    if (atk >= 3) return;
    var w = RULES.weapons[n], low = n.toLowerCase();
    if (!new RegExp('(^|[^a-z])' + low.replace(/[^a-z ]/g, '.') + 's?([^a-z]|$)').test(eqTxt.toLowerCase())) return;
    var m = w.fin ? Math.max(mods.str, mods.dex) : w.r === 'Ranged' ? mods.dex : mods.str;
    var prof = profTxt.indexOf((w.c || '').toLowerCase() + ' weapons') >= 0 || profTxt.indexOf(low) >= 0;
    atk++;
    d['attack_' + atk + '_name'] = n; d['attack_' + atk + '_bonus'] = sgn(m + (prof ? pb : 0)); d['attack_' + atk + '_damage'] = w.dm + (m ? (m > 0 ? '+' : '') + m : '') + ' ' + w.ty;
  });
  d.equipment = eqTxt;
  var b = bBg(); var gold = b ? b.gold : (BLD.bg === '__custom' ? parseInt(BLD.bgGold, 10) || 0 : 0); if (gold) d.gp = String(gold);
  var tools = BLD.tools == null ? defaultTools() : BLD.tools;
  var langs = fixedLangs().concat(BLD.langs).concat(BLD.langCustom.split(/,\s*|\n/).map(function (x) { return x.trim(); }).filter(Boolean));
  d.proficiencies = (tools ? tools + '\n\n' : '') + 'Languages: ' + langs.filter(function (x, i) { return langs.indexOf(x) === i; }).join(', ');
  var feats = [];
  var s = bSub();
  if (r) r.tr.forEach(function (t) { feats.push(t.n + ' (' + r.n + '). ' + firstSentence(t.d)); });
  if (s) s.tr.forEach(function (t) { feats.push(t.n + ' (' + s.n + '). ' + firstSentence(t.d)); });
  if (BLD.race === '__custom' && BLD.rtraits.trim()) feats.push(BLD.rtraits.trim());
  if (BLD.sub === '__custom' && BLD.subCustom.trim()) feats.push('(' + BLD.subCustom.trim() + ' traits: type them here)');
  function getFeatDef(fi) { return (bIs2024() && rules24() && rules24().feature(fi)) || RULES.features[fi]; }
  if (ci.c) {
    for (var fli = 0; fli < L; fli++) ci.c.lv[fli].f.forEach(function (fi) { var f = getFeatDef(fi); if (f) feats.push(f.n + '. ' + firstSentence(f.d)); });
    var sc = BLD.subclass.trim() ? srdSubFor(ci.c, BLD.subclass.trim(), bIs2024()) : null;
    if (sc) for (var sli = 1; sli <= L; sli++) (sc.lv[String(sli)] || []).forEach(function (fi) { var f = getFeatDef(fi); if (f) feats.push(f.n + ' (' + sc.n + '). ' + firstSentence(f.d)); });
  } else if (BLD.cfeat.trim()) feats.push(BLD.cfeat.trim());
  if (bIs2024() && rules24()) {
    var r24d = rules24();
    if (b && typeof b.feat === 'string' && r24d.originFeats[b.feat]) {
      var of1 = r24d.originFeats[b.feat];
      feats.push('Origin Feat: ' + of1.n + '. ' + of1.d);
    }
    if (r && r.versatile && BLD.humanFeat && r24d.originFeats[BLD.humanFeat]) {
      var of2 = r24d.originFeats[BLD.humanFeat];
      feats.push('Versatile Origin Feat: ' + of2.n + '. ' + of2.d);
    }
    if (BLD.masteries && BLD.masteries.length) {
      var mList = BLD.masteries.map(function (w) { var p = r24d.weaponMasteries[w]; return p ? w + ' (' + p + ')' : w; });
      feats.push('Weapon Mastery: ' + mList.join(', ') + '.');
    }
    // v62: 2024 class choices
    if (bFightStyleOn() && r24d.fightingStyles) {
      var fsn = BLD.fightStyle || 'Defense', fsd = r24d.fightingStyles.filter(function (x) { return x.n === fsn; })[0];
      if (fsd) feats.push('Fighting Style: ' + fsd.n + '. ' + fsd.d + (fsd.n === 'Defense' && armorName ? ' (+1 AC counted.)' : ''));
    }
    if (ci.name === 'Cleric' && r24d.divineOrders) {
      var dvn = BLD.divineOrder || 'Protector', dvo = r24d.divineOrders.filter(function (x) { return x.n === dvn; })[0];
      if (dvo) feats.push('Divine Order: ' + dvo.n + '. ' + dvo.d);
    }
    if (ci.name === 'Druid' && r24d.primalOrders) {
      var prn = BLD.primalOrder || 'Warden', pro = r24d.primalOrders.filter(function (x) { return x.n === prn; })[0];
      if (pro) feats.push('Primal Order: ' + pro.n + '. ' + pro.d);
    }
    if (ci.name === 'Warlock' && r24d.invocationsL1) {
      var ivn = BLD.invocation || 'Pact of the Tome', ivo = r24d.invocationsL1.filter(function (x) { return x.n === ivn; })[0];
      if (ivo) feats.push('Eldritch Invocation: ' + ivo.n + '. ' + ivo.d);
    }
  } else if (b) {
    feats.push(b.feat.n + ' (background). ' + firstSentence(b.feat.d));
  }
  var bsrc = bgRecordSource(); if (bsrc) d.bg_src = bsrc;
  if (BLD.bg === '__custom' && BLD.bgFeat.trim()) feats.push(BLD.bgFeat.trim());
  d.features = feats.join('\n');
  if (ci.cast) {
    d.spell_class = ci.name; d.spell_ability = ABN[ci.cast];
    d.spell_dc = String(8 + pb + mods[ci.cast]); d.spell_attack = sgn(pb + mods[ci.cast]);
    if (BLD.quick && ci.c) { var qs = ci.c.lv[L - 1].sc || []; for (var sn = 1; sn <= 9; sn++) if (qs[sn + 1]) d['slots_' + sn + '_total'] = String(qs[sn + 1]); } else if (ci.sc && ci.sc[2]) d.slots_1_total = String(ci.sc[2]);
    var can = BLD.cantrips.concat(BLD.cantripsCustom.split('\n').map(function (x) { return x.trim(); }).filter(Boolean)).slice(0, SPELL_MAX[0]);
    var sp = BLD.spells.concat(BLD.spellsCustom.split('\n').map(function (x) { return x.trim(); }).filter(Boolean)).slice(0, SPELL_MAX[1]);
    if (can.length) d.cantrips = can.join('\n');
    if (sp.length) { d.spells_1 = sp.join('\n'); if (ci.style === 'prepared' || ci.style === 'known') sp.forEach(function (x, i) { d['spells_1_prep_' + (i + 1)] = true; }); }
    if (BLD.quick && BLD.spellsByLv) Object.keys(BLD.spellsByLv).forEach(function (k) { var lst = BLD.spellsByLv[k].slice(0, SPELL_MAX[k]); if (!lst.length) return; d['spells_' + k] = lst.join('\n'); lst.forEach(function (x, i) { if (BLD.prepSet && BLD.prepSet[x]) d['spells_' + k + '_prep_' + (i + 1)] = true; }); });
  }
  Object.keys(d).forEach(function (k) { if (d[k] === '' || d[k] === 'NaN') delete d[k]; });
  return d;
}
function v75BuildTodos() {
  var out = [], ci = clsInfo(), r24 = bIs2024(), L = BLD.level || 1;
  if (!ci) return out;
  var sub = String(BLD.subclass || '').trim();
  if (ci.c && sub) {
    var unlock = cslUnlock(ci.c.n, r24) || 1;
    var lvls = (ci.c.subl || []).filter(function (x) { return x <= L; });
    var lvl = L >= unlock ? (lvls.length ? lvls[lvls.length - 1] : L) : unlock;
    v75SubTodos(out, ci.c.n, sub, lvl, r24, !!srdSubFor(ci.c, sub, r24));
  }
  if (BLD.bg === '__custom' && String(BLD.bgFeat || '').trim() && !r24) {
    var bf = v75FeatTodo(BLD.bgFeat, r24, []);
    if (bf) out.push(bf);
  }
  var sc = ci.cast ? spellCounts() : null;
  if (sc && ci.c) {
    var cp = v75ClassPage(ci.c.n, r24);
    var gotC = BLD.cantrips.length + BLD.cantripsCustom.split('\n').filter(function (x) { return x.trim(); }).length;
    var gotS = BLD.spells.length + BLD.spellsCustom.split('\n').filter(function (x) { return x.trim(); }).length;
    if (sc.c > 0 && gotC < sc.c) { var m1 = sc.c - gotC; out.push({ spot: 'spells', text: 'Add ' + m1 + ' ' + ci.c.n + ' cantrip' + (m1 > 1 ? 's' : '') + cp }); }
    if (sc.n > 0 && gotS < sc.n) {
      var m2 = sc.n - gotS;
      out.push({ spot: 'spells', text: (ci.style === 'prepared' ? 'Prepare ' : 'Add ') + m2 + ' level 1 ' + ci.c.n + ' spell' + (m2 > 1 ? 's' : '') + (ci.style === 'spellbook' ? ' in your spellbook' : '') + cp });
    }
  }
  return out;
}
var BSTEPS = ['Name', 'Race', 'Class', 'Background', 'Ability scores', 'Skills & tools', 'Languages', 'Equipment', 'Spells', 'Summary'];
function bStepOn(i) { return i !== 8 || !!spellCounts() || (BLD.cls === '__custom' && !!BLD.cast); }
function viewBuild() {
  statusEl = null;
  document.title = 'New character';
  if (!BLD) BLD = newBuild();
  var body = el('div', { class: 'home build', id: 'builder' }, [el('p', { class: 'mmsg', text: 'Loading rules\u2026' })]);
  app.replaceChildren(el('div', { class: 'bar' }, [
    el('button', { class: 'back', id: 'back-btn', text: '\u2039 Sheets', onclick: function () { go('#/'); } }),
    el('h1', { text: 'New character' }), gearBtn()]), body);
  loadRules().then(function () { return loadSpells().then(function () {}, function () {}); }).then(function () { renderBuild(body); })
    .catch(function () { body.replaceChildren(el('p', { class: 'mmsg', text: 'Could not load the rules data. Check your connection and try again.' }), el('button', { class: 'btn', text: 'Retry', onclick: route })); });
}
function renderBuild(body) {
  var i = BLD.step, kids = [];
  kids.push(rulesetSwitchEl('b-rules', BLD.ruleset || '2014', function (m) { bSwitchRuleset(m); renderBuild(body); }));
  var shown = BSTEPS.map(function (t, j) { return j; }).filter(bStepOn);
  var pos = shown.indexOf(i);
  var stepName = (i === 1 && bIs2024()) ? 'Species' : BSTEPS[i];
  kids.push(el('div', { class: 'bprog' }, [el('span', { id: 'b-step', text: 'Step ' + (pos + 1) + ' of ' + shown.length + ': ' + stepName }),
    el('div', { class: 'bbar' }, [el('i', { style: 'width:' + Math.round((pos + 1) / shown.length * 100) + '%' })])]));
  var card = el('div', { class: 'pcard bcard' });
  var err = el('p', { class: 'pnote', id: 'b-err', hidden: true });
  var rer = function () { renderBuild(body); };
  STEPR[i](card, rer);
  kids.push(card, err);
  function nav(d) {
    var j = i + d; while (j >= 0 && j < BSTEPS.length && !bStepOn(j)) j += d;
    if (j < 0) { go('#/'); return; }
    if (d > 0) { var m = bValidate(i); if (m) { err.textContent = m; err.hidden = false; return; } }
    BLD.step = j; renderBuild(body); window.scrollTo(0, 0);
  }
  var navRow = el('div', { class: 'r2 bnav' }, [
    el('button', { class: 'btn alt', id: 'b-back', text: i === 0 ? 'Cancel' : '\u2039 Back', onclick: function () { if (i === 0) { BLD = null; go('#/'); } else nav(-1); } }),
    i === BSTEPS.length - 1 ? el('button', { class: 'btn', id: 'b-create', text: 'Create character', onclick: bCreate }) : el('button', { class: 'btn', id: 'b-next', text: 'Next \u203A', onclick: function () { nav(1); } })
  ]);
  if (i === 4 && (BLD.method === 'roll' || BLD.method === 'array') && bValidate(4)) { var nb = navRow.querySelector('#b-next'); if (nb) { nb.disabled = true; nb.title = bValidate(4); } }
  kids.push(navRow);
  if (RULES) kids.push(el('p', { class: 'attrib', text: RULES.attribution }));
  body.replaceChildren.apply(body, kids);
  growAll(body);
}
function bValidate(i) {
  if (i === 0 && !BLD.name.trim()) return 'Give your character a name.';
  if (i === 1) {
    if (!BLD.race) return bIs2024() ? 'Pick a species, or Custom.' : 'Pick a race, or Custom.';
    if (BLD.race === '__custom' && !BLD.raceCustom.trim()) return bIs2024() ? 'Type your custom species.' : 'Type your custom race.';
    var r = bRace();
    if (!bIs2024()) {
      if (r && r.flex && BLD.flexMode === '111') { if (BLD.abo.length !== 3) return 'Choose 3 different abilities for your +1 bonuses.'; }
      else if (r && r.abo && BLD.abo.length !== r.abo.n) return 'Choose ' + r.abo.n + ' abilit' + (r.abo.n === 1 ? 'y' : 'ies') + ' for your +' + r.abo.b + ' bonus.';
      if (r && r.abo2 && !(r.flex && BLD.flexMode === '111') && (!BLD.abo2 || BLD.abo.indexOf(BLD.abo2) >= 0)) return 'Choose a different ability for your +1 bonus.';
    }
  }
  if (i === 2) { if (!BLD.cls) return 'Pick a class, or Custom.'; if (BLD.cls === '__custom' && !BLD.clsCustom.trim()) return 'Type your custom class.'; }
  if (i === 3) {
    if (!BLD.bg) return 'Pick a background, or Custom.';
    if (BLD.bg === '__custom' && !BLD.bgCustom.trim()) return 'Type your custom background.';
    if (bIs2024() && BLD.bg !== '__custom' && BLD.bgAbMode === '21' && (!BLD.bgAb2 || !BLD.bgAb1 || BLD.bgAb2 === BLD.bgAb1)) return 'Choose two different abilities for your +2 and +1 background bonuses.';
  }
  if (i === 4) {
    var b = baseScores(); if (ABIL.some(function (a) { return !isFinite(b[a[0]]); })) return 'Every ability needs a score.';
    if (BLD.method === 'array') { var vals = ABIL.map(function (a) { return BLD.arr[a[0]]; }); if (vals.some(function (v, j) { return vals.indexOf(v) !== j; })) return 'Use each standard-array number once.'; }
    if (BLD.method === 'roll') { var r2 = ABIL.map(function (a) { return BLD.rollAs[a[0]]; }); if (r2.some(function (v, j) { return r2.indexOf(v) !== j; })) return 'Use each rolled score once.'; }
    if (BLD.method === 'point' && pbSpent() > 27) return 'That spends more than 27 points.';
  }
  if (i === 5) { var need = clsInfo().skN + anySkillN(); if (BLD.skills.length !== need) return 'Choose ' + need + ' skill' + (need === 1 ? '' : 's') + ' (' + BLD.skills.length + ' chosen).'; }
  return '';
}
function pbSpent() { return ABIL.reduce(function (t, a) { return t + PB_COST[BLD.pb[a[0]]]; }, 0); }
function bCreate() {
  var d = buildData();
  var s = createSheet('character'); if (!s) return;
  if (bIs2024()) s.ruleset = '2024';
  s.data = cleanData(d);
  try { bookTodosAdd(s.data, v75BuildTodos()); } catch (e) { /* reminders are optional */ }   // v75
  touch(s);
  BLD = null; toast('Character created'); go('#/sheet/' + s.id);
}
var STEPR = [
  function (c) {
    c.append(el('h3', { text: 'Who are you playing?' }),
      fl('Character name', tin('b-name', BLD.name, function (v) { BLD.name = v; }, 'Character name')),
      fl('Player name (optional)', tin('b-player', BLD.player, function (v) { BLD.player = v; }, 'Player name')),
      fl('Alignment (optional)', sel('b-align', [['', '\u2014']].concat(ALIGNMENTS).concat([['__custom', 'Custom\u2026']]), BLD.align, function (v) { BLD.align = v; route(); }, 'Alignment')));
    if (BLD.align === '__custom') c.append(fl('Custom alignment', tin('b-align-custom', BLD.alignCustom, function (v) { BLD.alignCustom = v; }, 'Custom alignment')));
    c.append(el('p', { class: 'phint' }, ['Prefer to fill everything in yourself? ', el('button', { class: 'linkish', id: 'b-blank', text: 'Start a blank sheet instead', onclick: function () { var rs = bIs2024() ? '2024' : '2014'; BLD = null; newBlankCharacter(rs); } })]));
  },
  function (c, rer) {
    var r24 = bIs2024(), rLab = r24 ? 'Species' : 'Race';
    c.append(el('h3', { text: rLab }), fl(rLab, sel('b-race', [['', 'Choose\u2026']].concat(bRacesList().map(function (r) { return r.n; })).concat([['__custom', r24 ? 'Custom species\u2026' : 'Custom race\u2026']]), BLD.race, function (v) { BLD.race = v; BLD.sub = ''; BLD.abo = []; BLD.abo2 = ''; BLD.flexMode = '21'; BLD.humanFeat = (r24 && v === 'Human') ? 'Tough' : ''; BLD.skills = []; BLD.langs = []; rer(); }, rLab)));
    var r = bRace();
    if (BLD.race === '__custom') {
      c.append(fl(rLab + ' name', tin('b-race-custom', BLD.raceCustom, function (v) { BLD.raceCustom = v; }, 'Custom ' + rLab.toLowerCase() + ' name', 'e.g. Aasimar')),
        fl('Speed (ft.)', tin('b-speed', BLD.speed, function (v) { BLD.speed = v; }, 'Speed')),
        !r24 ? el('div', { class: 'r2' }, [fl('+2 to', sel('b-cab2', ABIL.map(function (a) { return [a[0], a[2]]; }), BLD.cab2, function (v) { BLD.cab2 = v; }, '+2 ability')),
          fl('+1 to', sel('b-cab1', [['', 'None']].concat(ABIL.map(function (a) { return [a[0], a[2]]; })), BLD.cab1, function (v) { BLD.cab1 = v; }, '+1 ability'))]) : null,
        fl(r24 ? 'Species traits' : 'Racial traits', tin('b-rtraits', BLD.rtraits, function (v) { BLD.rtraits = v; }, r24 ? 'Species traits' : 'Racial traits', 'Darkvision, resistances\u2026', 'textarea')));
    } else if (r) {
      var subLab = r24 ? 'Lineage / ancestry' : 'Subrace';
      if (r.sub.length) {
        c.append(fl(subLab, sel('b-subrace', [['', 'None']].concat(r.sub.map(function (s) { return s.n; })).concat([['__custom', 'Custom\u2026']]), BLD.sub, function (v) { BLD.sub = v; rer(); }, subLab)));
        if (BLD.sub === '__custom') c.append(fl(subLab + ' name', tin('b-sub-custom', BLD.subCustom, function (v) { BLD.subCustom = v; }, 'Custom ' + subLab.toLowerCase(), 'e.g. Wood')));
      } else {
        c.append(fl(subLab + ' (optional)', sel('b-subrace', [['', 'None'], ['__custom', 'Custom\u2026']], BLD.sub, function (v) { BLD.sub = v; rer(); }, subLab)));
        if (BLD.sub === '__custom') c.append(fl(subLab + ' name', tin('b-sub-custom', BLD.subCustom, function (v) { BLD.subCustom = v; }, 'Custom ' + subLab.toLowerCase())));
      }
      if (!r24 && r.abo) {
        var three = !!r.flex && BLD.flexMode === '111';   // v79: flexible +2/+1 or +1/+1/+1
        if (r.flex) {
          var fm = el('div', { class: 'chips', id: 'b-flexmode' });
          [['21', '+2 and +1'], ['111', '+1, +1 and +1']].forEach(function (m) {
            fm.append(el('button', { type: 'button', class: 'chip' + ((BLD.flexMode === '111') === (m[0] === '111') ? ' on' : ''), id: 'b-flexmode-' + m[0], text: m[1], onclick: function () { BLD.flexMode = m[0]; BLD.abo = []; BLD.abo2 = ''; rer(); } }));
          });
          c.append(el('div', { class: 'lbl', text: 'Ability bonuses' }), fm);
        }
        var aboN = three ? 3 : r.abo.n;
        var box = el('div', { class: 'chips', id: 'b-abo' });
        r.abo.from.forEach(function (k) {
          var on = BLD.abo.indexOf(k) >= 0;
          box.append(el('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), id: 'b-abo-' + k, text: ABN[k], onclick: function () {
            if (on) BLD.abo = BLD.abo.filter(function (x) { return x !== k; }); else if (BLD.abo.length < aboN) BLD.abo.push(k); if (BLD.abo2 && BLD.abo.indexOf(BLD.abo2) >= 0) BLD.abo2 = ''; rer(); } }));
        });
        c.append(el('div', { class: 'lbl', text: three ? 'Choose 3 different abilities for +1' : 'Choose ' + r.abo.n + ' abilit' + (r.abo.n === 1 ? 'y' : 'ies') + ' for +' + r.abo.b }), box);
        if (r.abo2 && !three) {
          var box2 = el('div', { class: 'chips', id: 'b-abo2' });
          ABIL.forEach(function (a) {
            var k = a[0], on2 = BLD.abo2 === k, taken = BLD.abo.indexOf(k) >= 0;
            box2.append(el('button', { type: 'button', class: 'chip' + (on2 ? ' on' : ''), id: 'b-abo2-' + k, disabled: taken, text: ABN[k], onclick: function () { BLD.abo2 = on2 ? '' : k; rer(); } }));
          });
          c.append(el('div', { class: 'lbl', text: 'Choose a different ability for +1' }), box2);
        }
      }
      if (r24 && r.versatile && rules24()) {
        if (!BLD.humanFeat) BLD.humanFeat = 'Tough';
        var hfList = rules24().originFeatList;
        c.append(fl('Versatile \u2014 bonus Origin Feat', sel('b-human-feat', hfList, BLD.humanFeat, function (v) { BLD.humanFeat = v; BLD.skills = []; rer(); }, 'Versatile Origin Feat')));
        var hfd = rules24().originFeats[BLD.humanFeat];
        if (hfd) c.append(el('p', { class: 'phint', id: 'b-human-feat-desc', text: hfd.n + ': ' + hfd.d }));
      }
      var rb = raceBonus(), bon = r24 ? 'Chosen in Background (2024 rules)' : (ABIL.filter(function (a) { return rb[a[0]]; }).map(function (a) { return a[1] + ' +' + rb[a[0]]; }).join(', ') || '\u2014');
      var s = bSub(), spd = (s && s.spd) || r.spd;
      c.append(el('dl', { class: 'spdl' }, [el('dt', { text: 'Abilities' }), el('dd', { text: bon }), el('dt', { text: 'Speed' }), el('dd', { text: spd + ' ft.' }), el('dt', { text: 'Size' }), el('dd', { text: r.size }),
        el('dt', { text: 'Languages' }), el('dd', { text: r.lang.join(', ') + (langNeeded() ? ' + ' + langNeeded() + ' of your choice' : '') })]));
      var tr = r.tr.concat(s ? s.tr : []);
      if (tr.length) c.append(el('div', { class: 'lbl', text: 'Traits' }), el('div', {}, tr.map(function (t) { return el('details', { class: 'chelp' }, [el('summary', { text: t.n }), el('p', { text: t.d })]); })));
    }
  },
  function (c, rer) {
    var r24 = bIs2024();
    c.append(el('h3', { text: 'Class (level 1)' }), fl('Class', sel('b-class', [['', 'Choose\u2026']].concat(RULES.classes.map(function (x) { return x.n; })).concat([['__custom', 'Custom class\u2026']]), BLD.cls, function (v) { BLD.cls = v; BLD.subclass = ''; BLD.subPickCustom = false; BLD.fightStyle = ''; BLD.divineOrder = ''; BLD.primalOrder = ''; BLD.invocation = ''; BLD.masteries = (r24 && rules24() && rules24().masteryDefaults[v]) ? rules24().masteryDefaults[v].slice() : []; BLD.skills = []; BLD.eqo = {}; BLD.cantrips = []; BLD.spells = []; BLD.tools = null; rer(); }, 'Class')));
    var cl = bCls();
    if (BLD.cls === '__custom') {
      var abo = ABIL.map(function (a) { return [a[0], a[2]]; });
      c.append(fl('Class name', tin('b-class-custom', BLD.clsCustom, function (v) { BLD.clsCustom = v; }, 'Custom class name', 'e.g. Blood Hunter')),
        fl('Hit die', sel('b-hd', [['6', 'd6'], ['8', 'd8'], ['10', 'd10'], ['12', 'd12']], BLD.hd, function (v) { BLD.hd = v; }, 'Hit die')),
        el('div', { class: 'r2' }, [fl('Save proficiency 1', sel('b-save1', abo, BLD.save1, function (v) { BLD.save1 = v; }, 'Save 1')), fl('Save proficiency 2', sel('b-save2', abo, BLD.save2, function (v) { BLD.save2 = v; }, 'Save 2'))]),
        fl('Spellcasting ability', sel('b-cast', [['', 'Not a spellcaster']].concat(abo), BLD.cast, function (v) { BLD.cast = v; }, 'Spellcasting ability')),
        fl('Level 1 features', tin('b-cfeat', BLD.cfeat, function (v) { BLD.cfeat = v; }, 'Class features', 'Type your level 1 features', 'textarea')));
    } else if (cl) {
      if (r24) {
        BLD.subclass = '';
        c.append(el('p', { class: 'phint', id: 'b-sub-lvl3-note', text: 'Subclass unlocks at Level 3 in 2024 rules (prompted automatically when you level up to 3).' }));
      } else {
        var bUnlock = cslUnlock(cl.n, false) || cl.subl[0];
        var bPh = bUnlock === 1 ? 'Choose subclass\u2026' : 'Unlocks at level ' + bUnlock + ' (optional)';
        c.append(fl('Subclass', subPickEl({ id: 'b-subclass', cls: cl.n, r24: false, value: BLD.subclass, placeholder: bPh, onchange: function (v, custom) { BLD.subclass = v; BLD.subPickCustom = !!custom; v74SetNote('b-subnote', v74BuildSubNote(cl, v, false)); }, forceCustom: !!BLD.subPickCustom })));
        var bsn = v74BuildSubNote(cl, BLD.subclass, false);
        c.append(el('p', { class: 'phint', id: 'b-subnote', text: bsn, hidden: !bsn }));
      }
      var l1 = cl.lv[0];
      c.append(el('dl', { class: 'spdl' }, [el('dt', { text: 'Hit die' }), el('dd', { text: 'd' + cl.hd }), el('dt', { text: 'Saves' }), el('dd', { text: cl.saves.map(function (k) { return ABN[k]; }).join(', ') }),
        el('dt', { text: 'Proficiencies' }), el('dd', { text: cl.prof.join(', ') || '\u2014' }), el('dt', { text: 'Spellcasting' }), el('dd', { text: cl.cast ? ABN[cl.cast] : 'None' })]));
      var wmMax = bMasteryCount();
      if (r24 && wmMax && rules24()) {
        var wm = rules24().weaponMasteries, wmProps = rules24().masteryProps;
        var wmBox = el('div', { class: 'wm-grid', id: 'b-masteries' });
        Object.keys(wm).forEach(function (wName) {
          var prop = wm[wName], on = BLD.masteries.indexOf(wName) >= 0;
          wmBox.append(el('button', { type: 'button', class: 'wm-chip' + (on ? ' on' : ''), id: 'wm-' + slug(wName), disabled: !on && BLD.masteries.length >= wmMax, text: wName + ' (' + prop + ')', onclick: function () {
            if (on) BLD.masteries = BLD.masteries.filter(function (x) { return x !== wName; });
            else if (BLD.masteries.length < wmMax) BLD.masteries.push(wName);
            rer();
          } }));
        });
        c.append(el('div', { class: 'lbl', text: 'Weapon Mastery \u2014 choose up to ' + wmMax + ' (' + BLD.masteries.length + '/' + wmMax + ')' }), wmBox);
        if (BLD.masteries.length) {
          var usedP = [];
          BLD.masteries.forEach(function (w) { var p = wm[w]; if (p && usedP.indexOf(p) < 0) usedP.push(p); });
          c.append(el('p', { class: 'phint', text: usedP.map(function (p) { return p + ': ' + wmProps[p]; }).join(' ') }));
        }
      }
      if (r24 && rules24()) bClassPickers24(c, rer, cl);
      if (l1.f.length) c.append(el('div', { class: 'lbl', text: 'Level 1 features' }), el('div', {}, l1.f.map(function (fi) { var f = (r24 && rules24() && rules24().feature(fi)) || RULES.features[fi]; return f ? el('details', { class: 'chelp' }, [el('summary', { text: f.n }), el('p', { class: 'sptext', text: f.d })]) : null; })));
    }
  },
  function (c, rer) {
    var r24 = bIs2024();
    c.append(el('h3', { text: 'Background' }), fl('Background', sel('b-bg', [['', 'Choose\u2026']].concat(bBgsList().map(function (x) { return x.n; })).concat([['__custom', 'Custom background\u2026']]), BLD.bg, function (v) { BLD.bg = v; BLD.bgAbMode = '21'; BLD.bgAb2 = ''; BLD.bgAb1 = ''; BLD.skills = []; BLD.langs = []; BLD.tools = null; BLD.bgtools = []; BLD.bgeqo = {}; rer(); }, 'Background')));
    c.append(el('p', { class: 'phint', text: r24 ? 'All 16 core 2024 backgrounds \u2014 each grants ability boosts (+2/+1 or +1/+1/+1) and an Origin Feat.' : 'All 13 backgrounds from the 2014 rulebook, plus their variants. Pick Custom to make your own.' }));
    var b = bBg(), sk = SKILLS.map(function (s) { return [s[0], s[1]]; });
    if (BLD.bg === '__custom') {
      c.append(fl('Background name', tin('b-bg-custom', BLD.bgCustom, function (v) { BLD.bgCustom = v; }, 'Custom background', 'e.g. Sage')),
        r24 ? el('div', { class: 'r2' }, [fl('+2 to', sel('b-cab2', ABIL.map(function (a) { return [a[0], a[2]]; }), BLD.cab2, function (v) { BLD.cab2 = v; }, '+2 ability')),
          fl('+1 to', sel('b-cab1', [['', 'None']].concat(ABIL.map(function (a) { return [a[0], a[2]]; })), BLD.cab1, function (v) { BLD.cab1 = v; }, '+1 ability'))]) : null,
        el('div', { class: 'r2' }, [fl('Skill 1', sel('b-bgsk1', sk, BLD.bgsk1, function (v) { BLD.bgsk1 = v; BLD.skills = []; }, 'Background skill 1')), fl('Skill 2', sel('b-bgsk2', sk, BLD.bgsk2, function (v) { BLD.bgsk2 = v; BLD.skills = []; }, 'Background skill 2'))]),
        el('div', { class: 'r2' }, [fl('Extra languages', sel('b-bg-langn', ['0', '1', '2'], BLD.bgLangn, function (v) { BLD.bgLangn = v; }, 'Extra languages')), fl('Starting gold', tin('b-bg-gold', BLD.bgGold, function (v) { BLD.bgGold = v; }, 'Starting gold'))]),
        fl(r24 ? 'Origin Feat / Feature' : 'Feature', tin('b-bg-feat', BLD.bgFeat, function (v) { BLD.bgFeat = v; }, 'Background feature', 'e.g. Researcher. When you attempt to learn\u2026', 'textarea')),
        fl('Equipment', tin('b-bg-eq', BLD.bgEq, function (v) { BLD.bgEq = v; }, 'Background equipment', 'One item per line', 'textarea')));
    } else if (b) {
      if (r24 && b.ab && rules24()) {
        bBgDefaults(b);
        var abOpts = b.ab.map(function (k) { return [k, ABN[k]]; });
        var asiBox = el('div', { class: 'bg-asi-box', id: 'b-bg-asi' }, [
          el('div', { class: 'lbl', text: 'Ability score boosts (' + b.ab.map(function (k) { return ABN[k]; }).join(', ') + ')' }),
          el('div', { class: 'chips' }, [
            el('button', { type: 'button', class: 'chip' + (BLD.bgAbMode !== '111' ? ' on' : ''), id: 'b-bg-mode-21', text: '+2 / +1', onclick: function () { BLD.bgAbMode = '21'; bBgDefaults(b); rer(); } }),
            el('button', { type: 'button', class: 'chip' + (BLD.bgAbMode === '111' ? ' on' : ''), id: 'b-bg-mode-111', text: '+1 / +1 / +1', onclick: function () { BLD.bgAbMode = '111'; rer(); } })
          ])
        ]);
        if (BLD.bgAbMode === '111') {
          asiBox.append(el('p', { class: 'cnote', id: 'b-bg-111-txt', text: '+1 to ' + b.ab.map(function (k) { return ABN[k]; }).join(', ') + '.' }));
        } else {
          asiBox.append(el('div', { class: 'r2' }, [
            fl('+2 ability', sel('b-bg-ab2', abOpts, BLD.bgAb2, function (v) { BLD.bgAb2 = v; if (BLD.bgAb1 === v) BLD.bgAb1 = b.ab.filter(function (k) { return k !== v; })[0]; rer(); }, '+2 ability')),
            fl('+1 ability', sel('b-bg-ab1', abOpts.filter(function (o) { return o[0] !== BLD.bgAb2; }), BLD.bgAb1, function (v) { BLD.bgAb1 = v; rer(); }, '+1 ability'))
          ]));
        }
        c.append(asiBox);
        var ofObj = rules24().originFeats[b.feat];
        c.append(el('dl', { class: 'spdl' }, [
          el('dt', { text: 'Origin Feat' }), el('dd', { id: 'b-bg-feat-name', text: b.feat }),
          el('dt', { text: 'Skills' }), el('dd', { text: b.sk.map(function (k) { return SKILLS.filter(function (s) { return s[0] === k; })[0][1]; }).join(', ') }),
          el('dt', { text: 'Tool' }), el('dd', { text: (b.tools || []).join(', ') || 'None' }),
          el('dt', { text: 'Equipment' }), el('dd', { text: b.eq.join(', ') + ', ' + b.gold + ' gp' })
        ]));
        if (ofObj) c.append(el('details', { class: 'chelp', open: true }, [el('summary', { text: 'Origin Feat: ' + ofObj.n }), el('p', { class: 'sptext', text: ofObj.d })]));
      } else {
        c.append(el('dl', { class: 'spdl' }, [el('dt', { text: 'Skills' }), el('dd', { text: b.sk.map(function (k) { return SKILLS.filter(function (s) { return s[0] === k; })[0][1]; }).join(', ') }),
          el('dt', { text: 'Tools' }), el('dd', { text: (b.tools || []).map(function (t) { return typeof t === 'string' ? t : t.d; }).join(', ') || (b.op || []).join(', ') || 'None' }),
          el('dt', { text: 'Languages' }), el('dd', { text: b.langn ? b.langn + ' of your choice' : 'None' }), el('dt', { text: 'Equipment' }), el('dd', { text: b.eq.concat(b.eqo.map(function (o) { return o.o.length > 6 ? 'your choice of ' + o.d.toLowerCase() : o.o.join(' or '); })).join(', ') + ', ' + b.gold + ' gp' })]),
          el('details', { class: 'chelp' }, [el('summary', { text: 'Feature: ' + b.feat.n }), el('p', { class: 'sptext', text: b.feat.d })]));
        bgToolChoices().forEach(function (i) {
          var t = b.tools[i];
          c.append(fl(t.d, sel('b-bgtool-' + i, t.o, bgToolPick(i), function (v) { BLD.bgtools[i] = v; BLD.tools = null; BLD.langs = []; rer(); }, t.d)));
        });
      }
      if (bgRaceOverlapN()) c.append(el('p', { class: 'phint', id: 'bg-overlap', text: 'One of these background skills is already granted by your ' + (r24 ? 'species' : 'race') + ', so you may pick a replacement skill of your choice on the Skills step.' }));
    }
  },
  function (c, rer) {
    c.append(el('h3', { text: 'Ability scores' }));
    var ms = el('div', { class: 'chips', role: 'tablist' });
    [['array', 'Standard array'], ['point', 'Point buy'], ['roll', 'Roll 4d6'], ['manual', 'Custom']].forEach(function (m) {
      ms.append(el('button', { type: 'button', class: 'chip' + (BLD.method === m[0] ? ' on' : ''), id: 'm-' + m[0], text: m[1], onclick: function () { BLD.method = m[0]; rer(); } }));
    });
    c.append(ms);
    var rb = raceBonus(), fs = finalScores(), pick = BLD.method === 'array' || BLD.method === 'roll', grid = el('div', { class: 'abtbl' + (pick ? ' absep' : '') });
    var hd = pick ? el('div', { class: 'abrow abhead' }) : grid;
    hd.append(el('b', { text: 'Ability' }), el('b', { text: 'Base' }), el('b', { text: bIs2024() ? 'Background' : 'Race' }), el('b', { text: 'Score' }));
    if (pick) grid.append(hd);
    var arr = [15, 14, 13, 12, 10, 8];
    ABIL.forEach(function (a) {
      var k = a[0], ctl;
      if (BLD.method === 'array') ctl = scorePicker(k, arr, BLD.arr, ABIL.map(function (x) { return BLD.arr[x[0]]; }), function (v) { BLD.arr[k] = v; rer(); }, a[2] + ' base score');
      else if (BLD.method === 'point') ctl = el('div', { class: 'trrow' }, [
        el('button', { type: 'button', class: 'sgn', id: 'pb-' + k + '-minus', 'aria-label': 'Lower ' + a[2], text: '\u2212', disabled: BLD.pb[k] <= 8, onclick: function () { BLD.pb[k]--; rer(); } }),
        el('span', { class: 'trmod', id: 'pb-' + k, text: String(BLD.pb[k]) }),
        el('button', { type: 'button', class: 'sgn', id: 'pb-' + k + '-plus', 'aria-label': 'Raise ' + a[2], text: '+', disabled: BLD.pb[k] >= 15 || pbSpent() - PB_COST[BLD.pb[k]] + PB_COST[BLD.pb[k] + 1] > 27, onclick: function () { BLD.pb[k]++; rer(); } })]);
      else if (BLD.method === 'roll') ctl = scorePicker(k, BLD.rolls, BLD.rollAs, ABIL.map(function (x) { return BLD.rollAs[x[0]]; }), function (v) { BLD.rollAs[k] = v; rer(); }, a[2] + ' base score');
      else { ctl = tin('ab-' + k, BLD.man[k], function (v) { BLD.man[k] = v; var o = document.getElementById('fs-' + k), f = finalScores()[k]; if (o) o.textContent = isFinite(f) ? f + ' (' + sgn(modOf(f)) + ')' : '—'; }, a[2] + ' base score'); ctl.setAttribute('inputmode', 'numeric'); }
      var row = pick ? el('div', { class: 'abrow', 'data-ab': k }) : grid;
      row.append(el('span', { class: 'abname', text: a[2] }), ctl, el('span', { text: rb[k] ? '+' + rb[k] : '' }), el('b', { id: 'fs-' + k, text: isFinite(fs[k]) ? fs[k] + ' (' + sgn(modOf(fs[k])) + ')' : '\u2014' }));
      if (pick) grid.append(row);
    });
    if (BLD.method === 'point') c.append(el('p', { class: 'cnote', id: 'pb-left', text: 'Points left: ' + (27 - pbSpent()) + ' of 27' }));
    if (BLD.method === 'array') c.append(el('p', { class: 'phint', text: 'Assign 15, 14, 13, 12, 10 and 8, one each. Tap a number for each ability; numbers already used are greyed out. Tap a chosen number again to clear it.' }));
    if (BLD.method === 'roll') {
      c.append(el('button', { class: 'btn alt', id: 'roll-scores', text: BLD.rolls.length ? 'Roll again' : 'Roll 6 scores (4d6, drop lowest)', onclick: function () {
        BLD.rolls = []; BLD.rollAs = { str: '', dex: '', con: '', int: '', wis: '', cha: '' };
        for (var j = 0; j < 6; j++) { var ds = [rnd(6), rnd(6), rnd(6), rnd(6)].sort(function (x, y) { return y - x; }); var t = ds[0] + ds[1] + ds[2]; BLD.rolls.push(t); addRoll('Ability score', '4d6[' + ds.join(',') + '] drop ' + ds[3], t); }
        rollFx(0); rer(); } }));
      if (BLD.rolls.length) c.append(el('p', { class: 'pool', id: 'rolled', text: BLD.rolls.join(', ') }), el('p', { class: 'phint', text: 'Tap a number for each ability. Each rolled number can be used once; numbers already used are greyed out. Tap a chosen number again to clear it.' }));
    }
    if (BLD.method === 'manual') c.append(el('p', { class: 'phint', text: 'Type any scores (e.g. from a table roll or your DM\u2019s method).' }));
    c.append(grid);
  },
  function (c, rer) {
    var ci = clsInfo(), fx = fixedSkills(), any = anySkillN(), need = ci.skN + any;
    var allowAll = any > 0 || !ci.skFrom || (ci.skFrom && ci.skFrom.some(function (k) { return fx[k]; }));
    c.append(el('h3', { text: 'Skills & tools' }), el('p', { class: 'cnote', id: 'sk-count', text: 'Choose ' + need + ' skill' + (need === 1 ? '' : 's') + ' (' + BLD.skills.length + ' chosen)' + (ci.skFrom ? ' from your class list' + (allowAll ? ' (any skill allowed to replace overlaps / racial picks)' : '') : '') + '.' }));
    var g = el('div', { class: 'skgrid' });
    SKILLS.forEach(function (s) {
      var k = s[0], fixed = fx[k], on = !!fixed || BLD.skills.indexOf(k) >= 0, inList = !ci.skFrom || ci.skFrom.indexOf(k) >= 0;
      var c2 = el('input', { type: 'checkbox', id: 'sk-' + k, 'aria-label': s[1] });
      var rfrom = raceSkillFrom(), okRace = !rfrom || bgRaceOverlapN() > 0 || rfrom.indexOf(k) >= 0 || (inList && !!ci.skFrom);
      c2.checked = on; c2.disabled = !!fixed || (!on && (BLD.skills.length >= need || (!inList && !allowAll) || !okRace));
      c2.addEventListener('change', function () { if (c2.checked) BLD.skills.push(k); else BLD.skills = BLD.skills.filter(function (x) { return x !== k; }); rer(); });
      g.append(el('label', { class: 'skrow' + (inList ? ' inlist' : '') }, [c2, el('span', { text: s[1] + ' ' }), el('small', { text: fixed ? '(' + fixed + (bgRaceOverlapN() && fixed !== 'background' && (bBg() ? bBg().sk : BLD.bg === '__custom' ? [BLD.bgsk1, BLD.bgsk2] : []).indexOf(k) >= 0 ? ' + background' : '') + ')' : s[2] })]));
    });
    c.append(g, fl('Armor, weapon & tool proficiencies (edit freely)', tin('b-tools', BLD.tools == null ? defaultTools() : BLD.tools, function (v) { BLD.tools = v; }, 'Other proficiencies', '', 'textarea')));
  },
  function (c, rer) {
    var need = langNeeded(), fixed = fixedLangs();
    c.append(el('h3', { text: 'Languages' }), el('p', { class: 'cnote', text: 'You know ' + (fixed.join(', ') || '\u2014') + '. ' + (need ? 'Choose ' + need + ' more (' + BLD.langs.length + ' chosen).' : 'No extra languages to choose \u2014 add any your DM allows below.') }));
    var box = el('div', { class: 'chips' });
    RULES.languages.filter(function (l) { return fixed.indexOf(l) < 0; }).forEach(function (l) {
      var on = BLD.langs.indexOf(l) >= 0;
      box.append(el('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), id: 'lang-' + slug(l), text: l, onclick: function () { if (on) BLD.langs = BLD.langs.filter(function (x) { return x !== l; }); else BLD.langs.push(l); rer(); } }));
    });
    c.append(box, fl('Other languages (comma separated)', tin('b-lang-custom', BLD.langCustom, function (v) { BLD.langCustom = v; }, 'Custom languages', 'e.g. Thieves\u2019 Cant')));
  },
  function (c) {
    var cl = bCls(), b = bBg();
    c.append(el('h3', { text: 'Starting equipment' }));
    function groups(list, store, pre) {
      list.forEach(function (o, i) {
        var g = el('fieldset', { class: 'eqgrp' }, [el('legend', { text: o.d || 'Choose one' })]);
        o.o.forEach(function (t, j) {
          var r = el('input', { type: 'radio', name: pre + i, id: pre + i + '-' + j }); r.checked = (store[i] == null ? 0 : store[i]) === j;
          r.addEventListener('change', function () { store[i] = j; });
          g.append(el('label', { class: 'skrow' }, [r, el('span', { text: t })]));
        });
        c.append(g);
      });
    }
    if (cl) { c.append(el('p', { class: 'cnote', text: 'You get: ' + (cl.eq.join(', ') || 'nothing fixed') + '.' })); groups(cl.eqo, BLD.eqo, 'eq-'); }
    if (b) { c.append(el('p', { class: 'cnote', text: 'From your background: ' + b.eq.join(', ') + ', ' + b.gold + ' gp.' })); groups(b.eqo, BLD.bgeqo, 'bgeq-'); }
    c.append(fl('Other equipment (one per line)', tin('b-eq-custom', BLD.eqCustom, function (v) { BLD.eqCustom = v; }, 'Custom equipment', BLD.cls === '__custom' ? 'Your class\u2019s starting gear' : 'Anything else', 'textarea')));
  },
  function (c, rer) {
    var ci = clsInfo(), cnt = spellCounts();
    c.append(el('h3', { text: 'Spells' }));
    if (!cnt) {
      c.append(el('p', { class: 'cnote', text: 'Type your cantrips and level 1 spells, one per line.' }));
    } else {
      var note = ci.style === 'spellbook' ? 'Your spellbook starts with 6 level 1 spells.' : ci.style === 'prepared' ? 'You prepare ' + cnt.n + ' spells a day (level + ' + ABN[ci.cast] + ' modifier) from the whole list; pick today\u2019s.' : 'You know ' + cnt.n + ' level 1 spell' + (cnt.n === 1 ? '' : 's') + '.';
      c.append(el('p', { class: 'cnote', text: 'Choose ' + cnt.c + ' cantrips (' + BLD.cantrips.length + ' chosen)' + (cnt.n ? ' and ' + cnt.n + ' level 1 spells (' + BLD.spells.length + ' chosen). ' + note : '.') }));
      var srch = tin('sp-search', BLD.spq || '', function (v) { BLD.spq = v; filt(); }, 'Search spells', 'Search spells');
      c.append(srch);
      var lists = el('div');
      c.append(lists);
      spellList(bIs2024()).then(function (all) {
        function grp(lv, store, max, pre) {
          var items = all.filter(function (s) { return s.l === lv && hasClass(s, ci.name); }).sort(function (a, b) { return a.n < b.n ? -1 : 1; });
          var g = el('div', { class: 'spgrid' });
          items.forEach(function (s) {
            var key = store === 'cantrips' ? BLD.cantrips : BLD.spells, on = key.indexOf(s.n) >= 0;
            var cb = el('input', { type: 'checkbox', id: pre + slug(s.n), 'aria-label': s.n }); cb.checked = on; cb.disabled = !on && key.length >= max;
            cb.addEventListener('change', function () { if (cb.checked) key.push(s.n); else key.splice(key.indexOf(s.n), 1); rer(); });
            g.append(el('label', { class: 'skrow sprowpick', 'data-n': s.n.toLowerCase() }, [cb, el('span', { text: s.n + ' ' }), el('small', { text: s.s }),
              el('button', { type: 'button', class: 'spinfo', 'aria-label': 'Spell details: ' + s.n, text: 'i', onclick: function (e) { e.preventDefault(); showSpell(s.n, bIs2024()); } })]));
          });
          return g;
        }
        if (cnt.c) lists.append(el('div', { class: 'lbl', text: 'Cantrips' }), grp(0, 'cantrips', cnt.c, 'spc-'));
        if (cnt.n) lists.append(el('div', { class: 'lbl', text: 'Level 1 spells' }), grp(1, 'spells', cnt.n, 'sp1-'));
        filt();
      }, function () { lists.append(el('p', { class: 'cnote', text: 'Spell list unavailable offline \u2014 type them below.' })); });
      function filt() { var q = (BLD.spq || '').toLowerCase(); lists.querySelectorAll('.sprowpick').forEach(function (r) { r.hidden = q && r.dataset.n.indexOf(q) < 0; }); }
    }
    c.append(fl('Other cantrips (one per line)', tin('b-cantrips-custom', BLD.cantripsCustom, function (v) { BLD.cantripsCustom = v; }, 'Custom cantrips', 'e.g. from your race', 'textarea')),
      fl('Other level 1 spells (one per line)', tin('b-spells-custom', BLD.spellsCustom, function (v) { BLD.spellsCustom = v; }, 'Custom spells', '', 'textarea')));
  },
  function (c) {
    var d = buildData();
    c.append(el('h3', { text: 'Summary' }), el('p', { class: 'cnote', text: 'Check it over. You can change anything on the sheet afterwards.' }));
    var rows = [['Name', d.name], ['Race', d.race], ['Class', d.class_level], ['Background', d.background], ['Alignment', d.alignment],
      ['Abilities', ABIL.map(function (a) { return a[1] + ' ' + d[a[0]] + ' (' + d[a[0] + '_mod'] + ')'; }).join(', ')],
      ['HP', d.hp_max + ' (hit die ' + d.hd_total + ')'], ['AC', d.ac], ['Initiative', d.initiative], ['Speed', d.speed], ['Proficiency', d.prof_bonus],
      ['Saves', ABIL.filter(function (a) { return d['save_' + a[0] + '_p']; }).map(function (a) { return a[2] + ' ' + d['save_' + a[0] + '_v']; }).join(', ')],
      ['Skills', SKILLS.filter(function (s) { return d['skill_' + s[0] + '_p']; }).map(function (s) { return s[1] + ' ' + d['skill_' + s[0] + '_v']; }).join(', ')],
      ['Passive Perception', d.passive_perception],
      ['Attacks', [1, 2, 3].filter(function (i) { return d['attack_' + i + '_name']; }).map(function (i) { return d['attack_' + i + '_name'] + ' ' + d['attack_' + i + '_bonus'] + ', ' + d['attack_' + i + '_damage']; }).join('; ')],
      ['Equipment', (d.equipment || '').split('\n').join(', ') + (d.gp ? '; ' + d.gp + ' gp' : '')],
      ['Proficiencies', d.proficiencies], ['Features', d.features],
      ['Spellcasting', d.spell_ability ? d.spell_ability + ', DC ' + d.spell_dc + ', attack ' + d.spell_attack + (d.slots_1_total ? ', ' + d.slots_1_total + ' level 1 slots' : '') : ''],
      ['Cantrips', (d.cantrips || '').split('\n').join(', ')], ['Level 1 spells', (d.spells_1 || '').split('\n').join(', ')]];
    c.append(el('dl', { class: 'spdl bsum', id: 'b-summary' }, rows.filter(function (r) { return r[1]; }).reduce(function (a, r) { return a.concat([el('dt', { text: r[0] }), el('dd', { text: r[1] })]); }, [])));
  }
];

/* ---------- level-up helper ---------- */
var UNDO_KEY = 'cs-undo:';
var LU_RELOCK = {};   // sheets unlocked just for a level up: lock again after applying (or leaving)
function getUndo(id) { try { return JSON.parse(localStorage.getItem(UNDO_KEY + id)); } catch (e) { return null; } }
function classParts(cl) { var out = [], re = /([A-Za-z][A-Za-z'\u2019 -]*?)\s+(\d{1,2})\b/g, m; while ((m = re.exec(String(cl || '')))) { var n = +m[2]; if (n >= 1 && n <= 20) out.push({ name: m[1].trim(), level: n, index: m.index }); } return out; }
function levelUp(sheet) {
  if (isMonsterHero(sheet)) {   // v86: the level-up helper follows class rules, which don't apply to Custom (Monster) heroes
    openModal('Level up', [el('p', { class: 'mmsg', id: 'lu-monster', text: '\u201c' + sheetName(sheet) + '\u201d is a Custom (Monster) hero. The Level up helper uses class rules, which don\u2019t apply to monster heroes \u2014 update HP, attacks and features on the sheet by hand.' }), el('button', { class: 'btn alt', text: 'Close', onclick: closeModal })]);
    return;
  }
  if (isLocked(sheet)) {
    openModal('Sheet is locked', [el('p', { class: 'mmsg', id: 'locked-levelup-msg', text: '"' + sheetName(sheet) + '" is locked. Unlock it to level up? It will be locked again afterwards.' }),
      el('button', { class: 'btn', id: 'lu-unlock', text: 'Unlock and level up', onclick: function () { closeModal(); setLocked(sheet, false); LU_RELOCK[sheet.id] = true; levelUp(sheet); } }),
      el('button', { class: 'btn alt', id: 'lu-unlock-cancel', text: 'Cancel', onclick: closeModal })]);
    return;
  }
  loadRules().then(function (R) { return spellList(is2024Sheet(sheet)).then(function (sp) { return [R, sp]; }, function () { return [R, []]; }); }).then(function (x) { luStart(sheet, x[0], x[1]); })
    .catch(function () { toast('Could not load the rules data. Check your connection.', 4000); });
}
function luStart(sheet, R, allSpells) {
  var d = sheet.data, parts = classParts(d.class_level);
  if (!parts.length) { openModal('Level up', [el('p', { class: 'mmsg', text: 'Type your class and level on the Main tab first (for example "Wizard 2").' }), el('button', { class: 'btn alt', text: 'Close', onclick: closeModal })]); return; }
  if (parts.length > 1) { openModal('Level up', [el('p', { class: 'mmsg', id: 'lu-multi', text: 'The level-up helper handles one class at a time. Multiclass characters (' + d.class_level + ') aren\u2019t supported yet \u2014 please update the sheet by hand.' }), el('button', { class: 'btn alt', text: 'Close', onclick: closeModal })]); return; }
  var p = parts[0], from = p.level, to = from + 1;
  if (from >= 20) { openModal('Level up', [el('p', { class: 'mmsg', text: 'Already level 20.' }), el('button', { class: 'btn alt', text: 'Close', onclick: closeModal })]); return; }
  var r24 = is2024Sheet(sheet) && !!rules24();
  var baseCls = R.classes.filter(function (c) { return c.n.toLowerCase() === p.name.toLowerCase().split(' ').pop() || p.name.toLowerCase().indexOf(c.n.toLowerCase()) >= 0; })[0] || null;
  var cls = baseCls && r24 ? rules24().class2024(baseCls) : baseCls;
  function luFeat(fi) { return (r24 && rules24().feature(fi)) || R.features[fi]; }
  var hpBonus24 = r24 ? ((sheetHasTough(d) ? 2 : 0) + (sheetIsDwarf(d) ? 1 : 0)) : 0;
  var subM = /\(([^)]+)\)/.exec(d.class_level || ''), subName = subM ? subM[1].trim() : '';
  var srdSub = cls && subName ? srdSubFor(cls, subName, r24) : null;
  var subUnlock = cls ? (cslUnlock(cls.n, r24) || (cls.subl && cls.subl[0]) || 3) : null;
  var hdm = /d(\d+)/i.exec(d.hd_total || ''), hd = cls ? cls.hd : (hdm ? +hdm[1] : 8);
  var conM = abilMod(d, 'con');
  var isEpic24 = r24 && to === 19;
  var gFeats24 = r24 && rules24().generalFeats ? rules24().generalFeats : [];
  var eBoons24 = r24 && rules24().epicBoons ? rules24().epicBoons : [];
  var L = {
    hpMode: 'avg', roll: null,
    asiMode: isEpic24 ? 'boon' : '2',
    asiA: 'str', asiB: 'dex', feat: '', subclass: '', cantrips: [], spells: [], featTxt: '',
    featPick: gFeats24.length ? gFeats24[0].n : '__custom',
    featAb: gFeats24.length ? gFeats24[0].ab[0] : 'str',
    boonPick: eBoons24.length ? eBoons24[0].n : '',
    boonAb: 'str'
  };
  var newLv = cls ? cls.lv[to - 1] : null, oldLv = cls ? cls.lv[from - 1] : null;
  var pbOld = cls ? oldLv.pb : Math.ceil(from / 4) + 1, pbNew = cls ? newLv.pb : Math.ceil(to / 4) + 1;
  var asi = cls ? newLv.asi : [4, 8, 12, 16, 19].indexOf(to) >= 0;
  var maxSlot = 0; if (newLv && newLv.sc) for (var q = 9; q >= 1; q--) if (newLv.sc[q + 1]) { maxSlot = q; break; }
  var newCantrips = newLv && newLv.sc && oldLv.sc ? Math.max(0, newLv.sc[0] - oldLv.sc[0]) : 0;
  var newSpells = !cls || !newLv.sc ? 0 : cls.style === 'spellbook' ? 2 : cls.style === 'known' ? Math.max(0, newLv.sc[1] - (oldLv.sc ? oldLv.sc[1] : 0)) : 0;
  function render() {
    var k = [];
    k.push(el('p', { class: 'mmsg', id: 'lu-head', text: (cls ? cls.n : p.name) + ' ' + from + ' \u2192 ' + to + '. XP needed for level ' + to + ': ' + XP_TABLE[to - 1].toLocaleString() + (d.xp ? ' (sheet shows ' + d.xp + ')' : '') + '.' }));
    if (!cls) k.push(el('p', { class: 'pnote', text: '"' + p.name + '" isn\u2019t an SRD class, so slots and features aren\u2019t known \u2014 HP, hit dice and proficiency are still handled.' }));
    // HP
    var avg = Math.floor(hd / 2) + 1;
    k.push(el('h3', { text: 'Hit points' }), el('div', { class: 'r2' }, [
      el('button', { class: 'btn' + (L.hpMode === 'avg' ? '' : ' alt'), id: 'lu-hp-avg', text: 'Average: ' + avg, onclick: function () { L.hpMode = 'avg'; render(); } }),
      el('button', { class: 'btn' + (L.hpMode === 'roll' ? '' : ' alt'), id: 'lu-hp-roll', text: L.roll ? 'Rolled ' + L.roll + ' (reroll)' : 'Roll d' + hd, onclick: function () { L.roll = rnd(hd); rollFx(0); addRoll('Level ' + to + ' HP', 'd' + hd + '[' + L.roll + ']', L.roll); L.hpMode = 'roll'; render(); } })]),
      el('p', { class: 'cnote', id: 'lu-hp', text: '+' + hpGain() + ' HP (' + (L.hpMode === 'roll' && L.roll ? L.roll : avg) + ' ' + sgn(conM) + ' CON' + (r24 && sheetHasTough(d) ? ' +2 Tough' : '') + (r24 && sheetIsDwarf(d) ? ' +1 Dwarven Toughness' : '') + ', minimum 1)' }));
    k.push(el('p', { class: 'cnote', text: 'Proficiency bonus: ' + sgn(pbOld) + (pbNew !== pbOld ? ' \u2192 ' + sgn(pbNew) : ' (no change)') }));
    if (newLv && newLv.sc) {
      var sl = []; for (var i = 1; i <= 9; i++) if (newLv.sc[i + 1]) sl.push('L' + i + ': ' + newLv.sc[i + 1]);
      k.push(el('p', { class: 'cnote', id: 'lu-slots', text: 'Spell slots: ' + sl.join(', ') }));
    }
    // features
    var fl2 = [];
    if (cls) newLv.f.forEach(function (fi) { var f = luFeat(fi); if (f) fl2.push({ n: f.n, d: f.d }); });
    var needSub = !!subUnlock && !subName && (to === subUnlock || to > subUnlock);
    var showSubPick = !!subUnlock && (to === subUnlock || (to > subUnlock && !subName));
    var pickedSub = L.subclass.trim();
    // v74: a subclass just picked in the Level up dropdown wins over the one already on the sheet
    var userPicked = showSubPick && (!!pickedSub || !!L.subCustom);
    var effName = userPicked ? pickedSub : (subName || pickedSub);
    var effSrd = effName && cls ? srdSubFor(cls, effName, r24) : null;
    var subNoteEl = null;
    if (cls && cls.subl.indexOf(to) >= 0) {
      if (effSrd && effSrd.lv[String(to)]) effSrd.lv[String(to)].forEach(function (fi) { var f = luFeat(fi); if (f) fl2.push({ n: f.n + ' (' + effSrd.n + ')', d: f.d }); });
      else if (effName && !effSrd) subNoteEl = el('p', { class: 'pnote', id: 'lu-subnote', text: v74LuSubNote(effName, to, cls.n, r24) });
    }
    if (subNoteEl && !showSubPick) k.push(subNoteEl);
    if (showSubPick) {
      var subHead = to === subUnlock ? 'Subclass' : 'Subclass (chosen at level ' + subUnlock + ')';
      k.push(el('h3', { text: subHead }));
      if (subName) k.push(el('p', { class: 'cnote', id: 'lu-sub-have', text: 'Current subclass: ' + subName + '. Leave it as it is, or pick a different one.' }));
      k.push(subPickEl({ id: 'lu-subclass', cls: cls.n, r24: r24, value: L.subCustom ? pickedSub : (pickedSub || subName), forceCustom: !!L.subCustom, placeholder: 'Choose subclass\u2026',
        onchange: function (v, custom) { L.subclass = v; L.subCustom = !!custom; render(); if (custom) { var c3 = document.getElementById('lu-subclass-custom'); if (c3 && document.activeElement !== c3) c3.focus(); } } }));
      if (!subName && !pickedSub && to > subUnlock) k.push(el('p', { class: 'phint', id: 'lu-sub-missing', text: 'No subclass is set yet. Pick one now, or leave it blank and set it later on the Main tab.' }));
      if (subNoteEl) k.push(subNoteEl);   // v74: right under the Subclass dropdown
    }
    k.push(el('h3', { text: 'New features' }));
    if (fl2.length) fl2.forEach(function (f) { k.push(el('details', { class: 'chelp' }, [el('summary', { text: f.n }), el('p', { class: 'sptext', text: f.d })])); });
    else k.push(el('p', { class: 'cnote', id: 'lu-nofeat', text: cls ? 'No new class features at level ' + to + '.' : 'Type any new features into Features & traits.' }));
    // ASI / 2024 General Feats & Level-19 Epic Boons
    if (asi) {
      var ab = ABIL.map(function (a) { return [a[0], a[2]]; });
      var abName = function (code) { var f = ABIL.filter(function (a) { return a[0] === code; })[0]; return f ? f[2] : code.toUpperCase(); };
      if (r24) {
        var modeOpts = isEpic24
          ? [['boon', 'Epic Boon Feat (+1 ability, max 30)'], ['feat', '2024 General Feat (+1 ability)'], ['2', '+2 to one ability'], ['11', '+1 to two abilities']]
          : [['2', '+2 to one ability'], ['11', '+1 to two abilities'], ['feat', '2024 General Feat (+1 ability)']];
        k.push(el('h3', { text: isEpic24 ? 'Epic Boon (Level 19)' : 'Ability Score Improvement or 2024 Feat' }),
          sel('lu-asi-mode', modeOpts, L.asiMode, function (v) { L.asiMode = v; render(); }, 'ASI or Feat choice'));
        if (L.asiMode === 'boon' && eBoons24.length) {
          var bObj = eBoons24.filter(function (b) { return b.n === L.boonPick; })[0] || eBoons24[0];
          if (bObj.ab.indexOf(L.boonAb) < 0) L.boonAb = bObj.ab[0];
          k.push(
            sel('lu-boon-pick', eBoons24.map(function (b) { return [b.n, b.n]; }), bObj.n, function (v) {
              L.boonPick = v;
              var nb = eBoons24.filter(function (b) { return b.n === v; })[0];
              if (nb && nb.ab.indexOf(L.boonAb) < 0) L.boonAb = nb.ab[0];
              render();
            }, 'Epic Boon'),
            sel('lu-boon-ab', bObj.ab.map(function (c) { return [c, '+1 ' + abName(c) + ' (max 30)']; }), L.boonAb, function (v) { L.boonAb = v; }, 'Epic Boon ability boost'),
            el('p', { class: 'cnote', id: 'lu-boon-desc', text: bObj.d })
          );
        } else if (L.asiMode === 'feat') {
          var fOpts = gFeats24.map(function (f) { return [f.n, f.n]; }).concat([['__custom', 'Custom feat\u2026']]);
          k.push(sel('lu-feat-pick', fOpts, L.featPick, function (v) {
            L.featPick = v;
            var nf = gFeats24.filter(function (f) { return f.n === v; })[0];
            if (nf && nf.ab.indexOf(L.featAb) < 0) L.featAb = nf.ab[0];
            render();
          }, '2024 General Feat'));
          var fObj = gFeats24.filter(function (f) { return f.n === L.featPick; })[0] || null;
          if (fObj) {
            if (fObj.ab.indexOf(L.featAb) < 0) L.featAb = fObj.ab[0];
            k.push(
              sel('lu-feat-ab', fObj.ab.map(function (c) { return [c, '+1 ' + abName(c) + ' (max 20)']; }), L.featAb, function (v) { L.featAb = v; }, 'Feat ability boost'),
              el('p', { class: 'cnote', id: 'lu-feat-desc', text: fObj.d })
            );
          } else {
            k.push(
              tin('lu-feat', L.featTxt, function (v) { L.featTxt = v; v74SetNote('lu-feat-note', v74FeatNote(v, true, [])); }, 'Custom feat', 'Feat name and what it does'),
              sel('lu-feat-ab', [['', 'No ability boost']].concat(ab.map(function (x) { return [x[0], '+1 ' + x[1] + ' (max 20)']; })), L.featAb, function (v) { L.featAb = v; }, 'Feat ability boost')
            );
            var fn24 = v74FeatNote(L.featTxt, true, []);
            k.push(el('p', { class: 'phint', id: 'lu-feat-note', text: fn24, hidden: !fn24 }));
          }
        } else {
          k.push(el('div', { class: 'r2' }, [sel('lu-asi-a', ab, L.asiA, function (v) { L.asiA = v; }, 'Ability A'), L.asiMode === '11' ? sel('lu-asi-b', ab, L.asiB, function (v) { L.asiB = v; }, 'Ability B') : el('span')]));
        }
      } else {
        k.push(el('h3', { text: 'Ability Score Improvement' }), sel('lu-asi-mode', [['2', '+2 to one ability'], ['11', '+1 to two abilities'], ['feat', 'Take a feat instead']], L.asiMode, function (v) { L.asiMode = v; render(); }, 'ASI choice'));
        if (L.asiMode === 'feat') {
          var srdFeatNames14 = (R.feats || []).map(function (f) { return f.n; });
          k.push(tin('lu-feat', L.featTxt, function (v) { L.featTxt = v; v74SetNote('lu-feat-note', v74FeatNote(v, false, srdFeatNames14)); }, 'Feat', 'Feat name and what it does (SRD: ' + srdFeatNames14.join(', ') + ')'));
          var fn14 = v74FeatNote(L.featTxt, false, srdFeatNames14);
          k.push(el('p', { class: 'phint', id: 'lu-feat-note', text: fn14, hidden: !fn14 }));
        }
        else k.push(el('div', { class: 'r2' }, [sel('lu-asi-a', ab, L.asiA, function (v) { L.asiA = v; }, 'Ability A'), L.asiMode === '11' ? sel('lu-asi-b', ab, L.asiB, function (v) { L.asiB = v; }, 'Ability B') : el('span')]));
      }
    }
    // spells
    function pick(title, lvMax, lvMin, n, store, pre) {
      var items = allSpells.filter(function (s) { return s.l >= lvMin && s.l <= lvMax && hasClass(s, cls.n); }).sort(function (a, b) { return a.l - b.l || (a.n < b.n ? -1 : 1); });
      var have = {}; ['cantrips'].concat(LEVELS.map(function (x) { return 'spells_' + x; })).forEach(function (kk) { String(d[kk] || '').split('\n').forEach(function (s) { if (s.trim()) have[spellKey(s)] = true; }); });
      items = items.filter(function (s) { return !have[spellKey(s.n)]; });
      var g = el('div', { class: 'spgrid lu-pick' });
      items.forEach(function (s) {
        var on = store.indexOf(s.n) >= 0, cb = el('input', { type: 'checkbox', id: pre + slug(s.n), 'aria-label': s.n }); cb.checked = on; cb.disabled = !on && store.length >= n;
        cb.addEventListener('change', function () { if (cb.checked) store.push(s.n); else store.splice(store.indexOf(s.n), 1); render(); });
        g.append(el('label', { class: 'skrow' }, [cb, el('span', { text: s.n + ' ' }), el('small', { text: s.l ? 'L' + s.l : 'cantrip' })]));
      });
      k.push(el('h3', { text: title + ' (' + store.length + '/' + n + ')' }), g);
    }
    if (cls && newCantrips && allSpells.length) pick('New cantrips', 0, 0, newCantrips, L.cantrips, 'lu-c-');
    if (cls && newSpells && allSpells.length) pick(cls.style === 'spellbook' ? 'Two spells for your spellbook' : 'New spells known', maxSlot, 1, newSpells, L.spells, 'lu-s-');
    if (cls && cls.style === 'prepared') k.push(el('p', { class: 'phint', text: 'You prepare spells each day from the whole ' + cls.n + ' list, so there are no new spells to learn.' }));
    k.push(el('button', { class: 'btn', id: 'lu-preview', text: 'Preview changes', onclick: preview }), el('button', { class: 'btn alt', text: 'Cancel', onclick: closeModal }));
    if (R.attribution) k.push(el('p', { class: 'attrib', text: R.attribution }));
    openModal('Level up to ' + to, k);
    modalEl.classList.add('tall');
  }
  function hpGain() { var base = L.hpMode === 'roll' && L.roll ? L.roll : Math.floor(hd / 2) + 1; return Math.max(1, base + conM) + hpBonus24; }
  function changes() {
    var ch = {}, n = function (v) { var x = parseInt(String(v == null ? '' : v).replace(/^\+/, ''), 10); return isFinite(x) ? x : null; };
    function set(key, val) { val = val == null ? '' : String(val); if (String(d[key] == null ? '' : d[key]) !== val) ch[key] = val; }
    var cl = String(d.class_level);
    cl = cl.slice(0, p.index) + cl.slice(p.index).replace(/(\d{1,2})\b/, String(to));
    var pick = L.subclass.trim().replace(/[()]/g, '').trim();
    if (pick && cslNorm(pick) !== cslNorm(subName)) {
      var pc = cslParse(cl);
      cl = pc.multi ? cl.replace(/\s*$/, ' (' + pick + ')') : cslFormat(pc.cls || p.name, pc.lvl || String(to), pick);
    }
    set('class_level', cl);
    var finalSub = (pick && cslNorm(pick) !== cslNorm(subName)) ? pick : subName;
    var g = hpGain(), conDelta = 0;
    // ASI / 2024 General Feats / Epic Boons
    var inc = {}, abCap = 20, extraHp24 = 0, extraSpd24 = 0, saveProf24 = '';
    var chosenFeat24 = null, chosenBoon24 = null;
    if (asi) {
      if (r24 && L.asiMode === 'boon' && eBoons24.length) {
        chosenBoon24 = eBoons24.filter(function (b) { return b.n === L.boonPick; })[0] || eBoons24[0];
        abCap = chosenBoon24.max || 30;
        if (L.boonAb) inc[L.boonAb] = 1;
        if (chosenBoon24.hp) extraHp24 += chosenBoon24.hp;
        if (chosenBoon24.speed) extraSpd24 += chosenBoon24.speed;
      } else if (r24 && L.asiMode === 'feat') {
        chosenFeat24 = gFeats24.filter(function (f) { return f.n === L.featPick; })[0] || null;
        if (L.featAb) inc[L.featAb] = 1;
        if (chosenFeat24 && chosenFeat24.speed) extraSpd24 += chosenFeat24.speed;
        if (chosenFeat24 && chosenFeat24.saveProf && L.featAb) saveProf24 = L.featAb;
      } else if (L.asiMode !== 'feat' && L.asiMode !== 'boon') {
        inc[L.asiA] = (inc[L.asiA] || 0) + (L.asiMode === '2' ? 2 : 1);
        if (L.asiMode === '11') inc[L.asiB] = (inc[L.asiB] || 0) + 1;
      }
    }
    var modDelta = {};
    Object.keys(inc).forEach(function (a) {
      var old = n(d[a]); if (old == null) return; var nv = Math.min(abCap, old + inc[a]);
      set(a, nv); var md = modOf(nv) - modOf(old); modDelta[a] = md; if (md) set(a + '_mod', sgn(modOf(nv)));
    });
    if (saveProf24) {
      ch['save_' + saveProf24 + '_p'] = true;
      var svOld = n(d['save_' + saveProf24 + '_v']);
      if (!d['save_' + saveProf24 + '_p'] && svOld != null) set('save_' + saveProf24 + '_v', sgn(svOld + pbNew + (modDelta[saveProf24] || 0)));
    }
    if (extraSpd24) {
      var spM = /^(\s*)(\d+)(.*)$/.exec(String(d.speed || ''));
      if (spM) set('speed', spM[1] + (parseInt(spM[2], 10) + extraSpd24) + spM[3]);
    }
    conDelta = modDelta.con || 0;
    var hpAdd = g + conDelta * to + extraHp24; // a higher CON raises HP retroactively; Boon of Fortitude adds +40
    if (n(d.hp_max) != null) set('hp_max', n(d.hp_max) + hpAdd);
    if (n(d.hp_current) != null) set('hp_current', n(d.hp_current) + hpAdd);
    var hdT = /^\s*(\d+)\s*d\s*(\d+)/i.exec(d.hd_total || '');
    set('hd_total', (hdT ? +hdT[1] + 1 : to) + 'd' + hd);
    var hdC = /^\s*(\d+)\s*d/i.exec(d.hd_current || '');
    set('hd_current', (hdC ? +hdC[1] + 1 : to) + 'd' + hd);
    var pbD = pbNew - pbOld;
    if (pbD) set('prof_bonus', sgn(pbNew));
    // keep bonuses consistent when Auto-math is off (Auto-math recalculates on its own)
    if (!ST.auto) {
      var bump = function (key, delta) { if (!delta) return; var v = n(ch[key] != null ? ch[key] : d[key]); if (v != null) set(key, sgn(v + delta)); };
      ABIL.forEach(function (a) { bump('save_' + a[0] + '_v', (d['save_' + a[0] + '_p'] ? pbD : 0) + (modDelta[a[0]] || 0)); });
      SKILLS.forEach(function (s) { bump('skill_' + s[0] + '_v', (d['skill_' + s[0] + '_p'] ? pbD : 0) + (modDelta[s[2].toLowerCase()] || 0)); });
      var initDelta = (modDelta.dex || 0) + (r24 && pbD && (sheetHasAlert(d) || sheetIsHarengon(d)) ? pbD : 0);
      if (initDelta) bump('initiative', initDelta);
      var pp = n(d.passive_perception), ppd = (d.skill_perception_p ? pbD : 0) + (modDelta.wis || 0); if (pp != null && ppd) set('passive_perception', pp + ppd);
      var ca = cls && cls.cast ? cls.cast : castAbility(d), cd = pbD + (ca ? (modDelta[ca] || 0) : 0);
      if (cd) { var dc = n(d.spell_dc); if (dc != null) set('spell_dc', dc + cd); bump('spell_attack', cd); }
    }
    if (newLv && newLv.sc) for (var i = 1; i <= 9; i++) { var t = newLv.sc[i + 1]; if (t || d['slots_' + i + '_total']) set('slots_' + i + '_total', t ? t : d['slots_' + i + '_total']); }
    if (cls && !(newLv && newLv.sc) && finalSub) {
      var tsNew = cslSlotsFor(cls.n, String(to), finalSub, r24), tsOld = cslSlotsFor(cls.n, String(from), subName, r24);
      if (tsNew && tsNew.some(function (x) { return x; })) {
        var curS = cslReadSlots(d), emptyS = curS.every(function (x) { return !x; });
        if (emptyS || (tsOld && cslSameSlots(curS, tsOld))) for (var j = 1; j <= 9; j++) { var tv = tsNew[j - 1]; if (tv || d['slots_' + j + '_total']) set('slots_' + j + '_total', tv ? String(tv) : ''); }
      }
    }
    var add = [];
    if (cls) newLv.f.forEach(function (fi) { var f = luFeat(fi); if (f) add.push(f.n + ' (' + cls.n + ' ' + to + '). ' + firstSentence(f.d)); });
    var sub2 = finalSub && cls ? srdSubFor(cls, finalSub, r24) : null;   // v73: the subclass the sheet will have after this level up
    if (cls && sub2 && sub2.lv[String(to)]) sub2.lv[String(to)].forEach(function (fi) { var f = luFeat(fi); if (f) add.push(f.n + ' (' + sub2.n + ' ' + to + '). ' + firstSentence(f.d)); });
    if (asi && r24 && chosenBoon24) {
      add.push('Epic Boon (level ' + to + '): ' + chosenBoon24.n + ' (+1 ' + L.boonAb.toUpperCase() + '). ' + chosenBoon24.d);
    } else if (asi && r24 && chosenFeat24) {
      add.push('Feat (level ' + to + '): ' + chosenFeat24.n + ' (+1 ' + L.featAb.toUpperCase() + '). ' + chosenFeat24.d);
    } else if (asi && L.asiMode === 'feat' && L.featTxt.trim()) {
      add.push('Feat (level ' + to + '): ' + L.featTxt.trim() + (r24 && L.featAb ? ' (+1 ' + L.featAb.toUpperCase() + ')' : ''));
    }
    if (add.length) set('features', (String(d.features || '').replace(/\s+$/, '') + (d.features ? '\n' : '') + add.join('\n')));
    if (L.cantrips.length) { var cr = String(d.cantrips || '').split('\n').filter(function (s) { return s.trim(); }); set('cantrips', cr.concat(L.cantrips).slice(0, SPELL_MAX[0]).join('\n')); }
    if (L.spells.length) {
      var byLv = {}; L.spells.forEach(function (nm) { var s = allSpells.filter(function (x) { return x.n === nm; })[0]; var lv = s ? s.l : 1; (byLv[lv] = byLv[lv] || []).push(nm); });
      Object.keys(byLv).forEach(function (lv) { var key = 'spells_' + lv, rows = String(d[key] || '').split('\n').filter(function (s) { return s.trim(); }); set(key, rows.concat(byLv[lv]).slice(0, SPELL_MAX[lv]).join('\n')); });
    }
    return ch;
  }
  function v75LevelUpTodos() {
    var out = [];
    if (!cls) return out;
    var pick = L.subclass.trim().replace(/[()]/g, '').trim();
    var changed = !!pick && cslNorm(pick) !== cslNorm(subName);
    var finalSub = changed ? pick : subName;
    var subl = cls.subl || [];
    if (finalSub) {
      var isSrd = !!srdSubFor(cls, finalSub, r24);
      var atFeat = subl.indexOf(to) >= 0;
      if (!isSrd && (atFeat || (changed && to >= (subUnlock || 1)))) v75SubTodos(out, cls.n, finalSub, to, r24, false);
      else if (v75IsThird(cls.n, finalSub) && (changed ? to >= 3 : v75ThirdGain(from, to))) {
        var pp = v75PagePhrase(cls.n, finalSub, r24);
        out.push({ spot: 'spells', text: 'Add your ' + finalSub + ' cantrips & spells' + pp.from });
      }
    }
    if (asi && L.asiMode === 'feat' && L.featTxt.trim() && !(r24 && gFeats24.filter(function (f) { return f.n === L.featPick; }).length)) {
      var ft = v75FeatTodo(L.featTxt, r24, r24 ? [] : (R.feats || []).map(function (f) { return f.n; }));
      if (ft) out.push(ft);
    }
    if (newCantrips > 0 && L.cantrips.length < newCantrips) {
      var mc = newCantrips - L.cantrips.length;
      out.push({ spot: 'spells', text: 'Add ' + mc + ' new ' + cls.n + ' cantrip' + (mc > 1 ? 's' : '') + v75ClassPage(cls.n, r24) });
    }
    if (newSpells > 0 && L.spells.length < newSpells) {
      var ms = newSpells - L.spells.length;
      out.push({ spot: 'spells', text: 'Add ' + ms + ' new ' + cls.n + ' spell' + (ms > 1 ? 's' : '') + (cls.style === 'spellbook' ? ' to your spellbook' : '') + v75ClassPage(cls.n, r24) });
    }
    if (cls.style === 'prepared' && ['Cleric', 'Druid', 'Paladin'].indexOf(cls.n) >= 0) {
      function maxSlotOf(lv) { var m = 0; if (lv && lv.sc) for (var q = 9; q >= 1; q--) if (lv.sc[q + 1]) { m = q; break; } return m; }
      var mo = maxSlotOf(oldLv), mn = maxSlotOf(newLv);
      if (mn > mo) out.push({ spot: 'spells', text: 'Prepare new level ' + mn + ' ' + cls.n + ' spells' + v75ClassPage(cls.n, r24) });
    }
    return out;
  }
  function preview() {
    if (needSubCheck()) return;
    var ch = changes(), keys = Object.keys(ch);
    var list = el('div', { class: 'rvlist', id: 'lu-changes' }, keys.map(function (k2) {
      var o = d[k2] == null ? '' : String(d[k2]), nv = ch[k2];
      var long = o.length > 40 || nv.length > 40 || /\n/.test(nv);
      var lm = /^spells_(\d)$/.exec(k2), lab = lm ? 'Level ' + lm[1] + ' spells' : k2 === 'cantrips' ? 'Cantrips' : k2 === 'features' ? 'Features & traits' : fieldLabel(k2);
      return el('div', { class: 'rvrow lu-row', 'data-key': k2 }, [el('span', { class: 'rvn', text: lab }),
        el('span', { class: 'rvv' }, long ? [el('small', { text: '+ ' + nv.slice(o.length).replace(/^\n/, '').split('\n').join(' \u00B7 ') })] : [el('s', { text: o || '\u2014' }), ' \u2192 ', el('b', { text: nv || '\u2014' })])]);
    }));
    openModal('Preview: level ' + to, [el('p', { class: 'mmsg', text: keys.length + ' field' + (keys.length === 1 ? '' : 's') + ' will change. Nothing is saved until you apply.' }), list,
      el('button', { class: 'btn', id: 'lu-apply', text: 'Apply level ' + to, onclick: function () { apply(ch); } }),
      el('button', { class: 'btn alt', id: 'lu-back', text: '\u2039 Back', onclick: render })]);
    modalEl.classList.add('tall');
  }
  function needSubCheck() { return false; }
  function apply(ch) {
    var prev = {};
    Object.keys(ch).forEach(function (k2) { prev[k2] = d.hasOwnProperty(k2) ? d[k2] : null; d[k2] = ch[k2]; if (ch[k2] === '') delete d[k2]; });
    prev[BOOK_TODOS_KEY] = d.hasOwnProperty(BOOK_TODOS_KEY) ? d[BOOK_TODOS_KEY] : null;   // v75: undo also removes the reminders this level up added
    try { bookTodosAdd(d, v75LevelUpTodos()); } catch (e) { /* reminders are optional */ }
    try { localStorage.setItem(UNDO_KEY + sheet.id, JSON.stringify({ at: Date.now(), label: 'Level ' + to, prev: prev })); } catch (e) { /* ignore */ }
    touch(sheet);
    var relk = !!LU_RELOCK[sheet.id]; delete LU_RELOCK[sheet.id];
    closeModal();
    if (relk) { setLocked(sheet, true); toast('Now level ' + to + '. The sheet is locked again. Undo is at the top of the sheet.', 4000); }
    else toast('Now level ' + to + '. Undo is at the top of the sheet.', 4000);
    route();
  }
  render();
}
function undoLevelUp(sheet) {
  if (isLocked(sheet)) {
    if (!window.confirm('This sheet is locked. Unlock it to undo the level up? It will be locked again afterwards.')) return;
    setLocked(sheet, false);
    undoLevelUp(sheet); setLocked(sheet, true); route(); return;
  }
  var u = getUndo(sheet.id); if (!u) return;
  var cur = loadOne(sheet.id) || sheet;
  Object.keys(u.prev).forEach(function (k) { if (u.prev[k] == null) delete cur.data[k]; else cur.data[k] = u.prev[k]; });
  try { localStorage.removeItem(UNDO_KEY + sheet.id); } catch (e) { /* ignore */ }
  touch(cur); toast('Level up undone'); route();
}

/* ---------- share: QR + file ---------- */
var QR_MAX = 2000; // characters in the link; beyond this a phone camera struggles to read the code
function b64u(bytes) { var s = '', i; for (i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function unb64u(str) { var s = atob(str.replace(/-/g, '+').replace(/_/g, '/')); var b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
function packShare(sheet) {
  var d = {}; Object.keys(sheet.data).forEach(function (k) { if (k !== 'portrait' && k !== 'notes_json' && k !== NOTES_KEY && k !== 'automath_last') d[k] = sheet.data[k]; });
  var payload = { v: 1, t: sheet.type, d: d }; if (sheet.ruleset === '2024') payload.r = '2024'; var json = JSON.stringify(payload);
  var bytes = new TextEncoder().encode(json);
  if (!window.CompressionStream) return Promise.resolve('j' + b64u(bytes));
  return new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer().then(function (ab) { return 'z' + b64u(new Uint8Array(ab)); });
}
function unpackShare(p) {
  var kind = p.charAt(0), bytes = unb64u(p.slice(1));
  var txt = kind === 'z' ? new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : Promise.resolve(new TextDecoder().decode(bytes));
  return txt.then(function (t) { var o = JSON.parse(t); if (!o || !TYPES[o.t] || !o.d) throw new Error('bad'); return o; });
}
function shareLink(p) { return location.origin + location.pathname + '#/import/' + p; }
function shareSheet(sheet) {
  openModal('Share ' + sheetName(sheet), [el('p', { class: 'mmsg', text: 'Making the QR code\u2026' })]);
  var m0 = modalEl;
  Promise.all([packShare(sheet), loadScript('vendor/qrcode.js')]).then(function (x) {
    if (modalEl !== m0) return;
    var link = shareLink(x[0]), kids = [];
    var omitted = [sheet.data.portrait ? 'portrait' : null, charNotes(sheet).trim() ? 'notes' : null].filter(Boolean);
    if (link.length > QR_MAX) {
      kids.push(el('p', { class: 'pnote', id: 'share-too-big', text: 'This sheet is too big for a QR code a phone can read (' + link.length + ' characters). Use Share as file instead \u2014 it includes everything.' }));
    } else {
      var qr = window.qrcode(0, 'L'); qr.addData(link, 'Byte'); qr.make();
      var n = qr.getModuleCount(), cell = Math.max(2, Math.floor(600 / (n + 8)));
      kids.push(el('div', { class: 'qrbox' }, [el('img', { id: 'share-qr', src: qr.createDataURL(cell, cell * 4), alt: 'QR code to import ' + sheetName(sheet), 'data-link-length': String(link.length) })]),
        el('p', { class: 'mmsg', text: 'Scan with a phone camera to open the app and add a copy of this character.' + (omitted.length ? ' The QR leaves out the ' + omitted.join(' and ') + ' to fit \u2014 Share as file includes everything.' : '') }));
      if (navigator.clipboard) kids.push(el('button', { class: 'btn alt', id: 'share-copy', text: 'Copy link', onclick: function () { navigator.clipboard.writeText(link).then(function () { toast('Link copied'); }, function () { toast('Could not copy'); }); } }));
    }
    kids.push(el('button', { class: 'btn', id: 'share-file', text: 'Share as file', onclick: function () { shareFile(sheet); } }), el('button', { class: 'btn alt', text: 'Close', onclick: closeModal }));
    openModal('Share ' + sheetName(sheet), kids);
    modalEl.classList.add('tall');
  }).catch(function (e) { openModal('Share', [el('p', { class: 'mmsg', text: 'Could not make the QR code (' + (e && e.message || e) + '). Share as file still works.' }), el('button', { class: 'btn', id: 'share-file', text: 'Share as file', onclick: function () { shareFile(sheet); } }), el('button', { class: 'btn alt', text: 'Close', onclick: closeModal })]); });
}
function shareFile(sheet) {
  var cur = loadOne(sheet.id) || sheet;
  var payload = { format: FORMAT, version: FORMAT_VERSION, kind: 'share', exported: new Date().toISOString(), sheets: [{ type: cur.type, created: cur.created, updated: cur.updated, data: cur.data }] };
  var nm = (sheetName(cur).replace(/[^A-Za-z0-9 _-]+/g, '').trim().replace(/\s+/g, '-') || 'character') + '.json';
  shareOrDownload(JSON.stringify(payload), nm, sheetName(cur), 'Shared');
}
function addSharedCopy(type, data, ruleset) {
  var names = loadAll().map(function (s) { return (s.data.name || '').trim(); });
  var s = createSheet(type); if (!s) return null;
  if (ruleset === '2024') s.ruleset = '2024';
  s.data = cleanData(data);
  if (s.data.name && names.indexOf(s.data.name.trim()) >= 0) s.data.name = s.data.name.trim() + ' (shared copy)';
  touch(s); return s;
}
function importShared(p) {
  viewList();
  unpackShare(p).then(function (o) {
    var nm = (o.d.name || '').trim() || 'Unnamed ' + TYPES[o.t].label.toLowerCase();
    openModal('Add shared ' + TYPES[o.t].label.toLowerCase() + '?', [
      el('p', { class: 'mmsg', id: 'share-import-msg', text: nm + (o.d.class_level ? ' \u2014 ' + o.d.class_level : '') + '. This adds a new copy to this device; nothing already here is changed. (Portraits and notes don\u2019t travel by QR.)' }),
      el('button', { class: 'btn', id: 'share-import-ok', text: 'Add to my sheets', onclick: function () { var s = addSharedCopy(o.t, o.d, o.r); closeModal(); if (s) { history.replaceState(null, '', '#/sheet/' + s.id); toast('Added'); route(); } } }),
      el('button', { class: 'btn alt', id: 'share-import-cancel', text: 'Cancel', onclick: function () { closeModal(); history.replaceState(null, '', '#/'); route(); } })]);
  }).catch(function () { history.replaceState(null, '', '#/'); toast('That share link is damaged or incomplete.', 4000); route(); });
}

/* ---------- session notes ---------- */
function getNotes(sheet) { try { var a = JSON.parse(sheet.data.notes_json || '[]'); return Array.isArray(a) ? a.filter(function (n) { return n && typeof n === 'object'; }) : []; } catch (e) { return []; } }
function setNotes(sheet, list) { if (list.length) sheet.data.notes_json = JSON.stringify(list); else delete sheet.data.notes_json; touch(sheet); }
function today() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
function fmtDay(s) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); if (!m) return s || ''; try { return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' }); } catch (e) { return s; } }
function renderNotes(sheet, panel, state) {
  state = state || { q: '', edit: null };
  var notes = getNotes(sheet).sort(function (a, b) { return (b.date || '').localeCompare(a.date || '') || (b.created || 0) - (a.created || 0); });
  var kids = [];
  var rer = function () { renderNotes(sheet, panel, state); };
  var search = el('input', { type: 'search', id: 'notes-search', 'aria-label': 'Search notes', placeholder: 'Search notes', value: state.q });
  search.addEventListener('input', function () { state.q = search.value; drawList(); });
  kids.push(el('div', { class: 'notebar' }, [search, el('button', { class: 'btn', id: 'note-add', text: '+ Add note', onclick: function () { state.edit = 'new'; rer(); } })]));
  function form(n) {
    var date = el('input', { type: 'date', id: 'note-date', 'aria-label': 'Note date', value: n ? n.date : today() });
    var title = el('input', { type: 'text', id: 'note-title', 'aria-label': 'Note title', placeholder: 'Title (e.g. Session 4: The crypt)', value: n ? n.title || '' : '' });
    var text = el('textarea', { id: 'note-text', 'aria-label': 'Note text', rows: 6, placeholder: 'What happened, loot, NPCs, open threads\u2026' });
    text.value = n ? n.text || '' : ''; text.addEventListener('input', function () { grow(text); });
    return el('div', { class: 'pcard noteform' }, [el('h3', { text: n ? 'Edit note' : 'New note' }), fl('Date', date), fl('Title', title), fl('Notes', text),
      el('div', { class: 'r2' }, [el('button', { class: 'btn alt', id: 'note-cancel', text: 'Cancel', onclick: function () { state.edit = null; rer(); } }),
        el('button', { class: 'btn', id: 'note-save', text: 'Save note', onclick: function () {
          if (!title.value.trim() && !text.value.trim()) { toast('Add a title or some text.'); return; }
          var all = getNotes(sheet), now = Date.now();
          if (n) all = all.map(function (x) { return x.id === n.id ? Object.assign({}, x, { date: date.value || today(), title: title.value.trim(), text: text.value, updated: now }) : x; });
          else all.push({ id: uid(), date: date.value || today(), title: title.value.trim(), text: text.value, created: now, updated: now });
          setNotes(sheet, all); state.edit = null; rer(); toast('Note saved'); } })])]);
  }
  if (state.edit === 'new') kids.push(form(null));
  var listEl = el('div', { class: 'notes', id: 'notes-list' });
  kids.push(listEl);
  function drawList() {
    var q = state.q.trim().toLowerCase();
    var shown = notes.filter(function (n) { return !q || ((n.title || '') + ' ' + (n.text || '') + ' ' + (n.date || '') + ' ' + fmtDay(n.date)).toLowerCase().indexOf(q) >= 0; });
    listEl.replaceChildren();
    if (!notes.length) listEl.append(el('div', { class: 'empty', id: 'notes-empty' }, [el('b', { text: 'No session notes yet' }), 'Keep track of each session: what happened, loot, names and open threads. Notes are kept in backups and shared files, and never printed.']));
    else if (!shown.length) listEl.append(el('p', { class: 'cnote', id: 'notes-none', text: 'No notes match \u201C' + state.q + '\u201D.' }));
    shown.forEach(function (n) {
      if (state.edit === n.id) { listEl.append(form(n)); return; }
      listEl.append(el('article', { class: 'pcard note', 'data-id': n.id }, [
        el('div', { class: 'notedate', text: fmtDay(n.date) }), n.title ? el('h3', { class: 'notetitle', text: n.title }) : null,
        n.text ? el('p', { class: 'notetext', text: n.text }) : null,
        el('div', { class: 'acts' }, [el('button', { class: 'btn alt small note-edit', text: 'Edit', onclick: function () { state.edit = n.id; rer(); } }),
          el('button', { class: 'btn danger small note-del', text: 'Delete', onclick: function () {
            if (!window.confirm('Delete the note "' + (n.title || fmtDay(n.date)) + '"?')) return;
            setNotes(sheet, getNotes(sheet).filter(function (x) { return x.id !== n.id; })); rer(); toast('Note deleted'); } })])]));
    });
  }
  drawList();
  panel.replaceChildren.apply(panel, kids);
  growAll(panel);
  var f = panel.querySelector('#note-title'); if (f && state.edit === 'new') f.focus();
}


/* =====================================================================
   v9: sounds, haptics, character art
   ===================================================================== */
var AC = null;
function audioCtx() {
  if (!AC) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; try { AC = new C(); } catch (e) { return null; } }
  return AC;
}
function unlockAudio() {
  var c = audioCtx(); if (!c) return;
  try {
    if (c.state !== 'running' && c.resume) c.resume();
    var b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0);   // silent blip: unlocks iOS audio
  } catch (e) { /* ignore */ }
}
['pointerdown', 'touchend', 'click', 'keydown'].forEach(function (ev) {
  document.addEventListener(ev, function () { if (ST.sounds && (!AC || AC.state !== 'running')) unlockAudio(); }, true);
});
var noiseBuf = null;
function noise(c) {
  if (!noiseBuf) { noiseBuf = c.createBuffer(1, Math.floor(c.sampleRate * 0.06), c.sampleRate); var a = noiseBuf.getChannelData(0); for (var i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  return noiseBuf;
}
function sTone(c, f, t, dur, type, gain, slideTo) {
  var o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain = gain * sndVolF();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
}
function sClack(c, t, gain) {
  var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noise(c); f.type = 'bandpass'; f.frequency.value = 1500 + Math.random() * 2800; f.Q.value = 2.5;
  gain = Math.max(gain * sndVolF(), 0.0002);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  s.connect(f); f.connect(g); g.connect(c.destination); s.start(t); s.stop(t + 0.06);
}
function clatter(c, t) { var x = t; for (var i = 0; i < 6; i++) { sClack(c, x, 0.5 - i * 0.05); x += 0.035 + i * 0.012 + Math.random() * 0.02; } return x; }
function sndVolF() { return ST.sndVol == null ? 1 : ST.sndVol; }
function playSound(kind) {
  if (!ST.sounds) return;
  var c = audioCtx(); if (!c) return;
  try {
    if (c.state === 'suspended' && c.resume) c.resume();
    var t = c.currentTime + 0.02, e;
    if (kind === 'roll' || kind === 'roll20' || kind === 'roll1') {
      e = clatter(c, t);
      if (kind === 'roll20') [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { sTone(c, f, e + 0.04 + i * 0.09, 0.35, 'triangle', 0.16); });
      if (kind === 'roll1') sTone(c, 260, e + 0.05, 0.55, 'sawtooth', 0.07, 90);
    } else if (kind === 'damage') { sTone(c, 150, t, 0.2, 'sine', 0.3, 45); sClack(c, t, 0.35); }
    else if (kind === 'heal') { sTone(c, 660, t, 0.25, 'sine', 0.12); sTone(c, 880, t + 0.11, 0.35, 'sine', 0.12); }
    else if (kind === 'rest') [392, 494, 587.33].forEach(function (f, i) { sTone(c, f, t + i * 0.12, 1.1, 'sine', 0.09); });
  } catch (err) { /* sound is optional */ }
}
var HAPTIC_EL = null;
function iosVersion() {
  var ua = navigator.userAgent || '';
  if (!/iP(hone|ad|od)/.test(ua) && !(/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 0;
  var m = /OS (\d+)[_.]/.exec(ua) || /Version\/(\d+)/.exec(ua);
  return m ? +m[1] : 0;
}
function hapticsSupported() { return typeof navigator.vibrate === 'function' || iosVersion() >= 18; }
function iosTick() {
  try {
    if (!HAPTIC_EL) {
      var inp = el('input', { type: 'checkbox', tabindex: '-1' }); inp.setAttribute('switch', '');
      HAPTIC_EL = el('label', { 'aria-hidden': 'true', class: 'hapt' }, [inp]);
      document.body.append(HAPTIC_EL);
    }
    HAPTIC_EL.click();
  } catch (e) { /* ignore */ }
}
function haptic(pattern) {
  if (!ST.haptics) return;
  var p = [].concat(pattern);
  try {
    if (typeof navigator.vibrate === 'function') { navigator.vibrate(p); return; }
    if (iosVersion() >= 18) {   // iOS has no vibrate(): a hidden switch gives a system tick for each "on" part of the pattern
      var t = 0, n = 0;
      p.forEach(function (ms, i) { if (i % 2 === 0 && n < 6) { n++; if (t === 0) iosTick(); else setTimeout(iosTick, t); } t += ms; });
    }
  } catch (e) { /* ignore */ }
}
var HAP = { roll: [14, 40, 14], roll20: [30, 50, 30, 50, 90], roll1: [140, 70, 140], tick: [18], rest: [40, 60, 40] };
/* one call per roll: nat = the natural d20 result (20 or 1 get their own sound and buzz) */
function rollFx(nat) { var k = nat === 20 ? 'roll20' : nat === 1 ? 'roll1' : 'roll'; playSound(k); haptic(HAP[k]); }
function actFx(kind) { playSound(kind); haptic(kind === 'rest' ? HAP.rest : HAP.tick); }

/* ---------- character art ---------- */
var ART_STYLES = [['fantasy', 'Fantasy painting', 'fantasy oil painting, rich colors, dramatic lighting'], ['ink', 'Ink sketch', 'black ink sketch, pen and ink illustration, crosshatching'],
  ['water', 'Watercolor', 'soft watercolor illustration, painterly'], ['comic', 'Comic book', 'comic book art, bold outlines, vivid colors']];
var ART_HOST = 'https://image.pollinations.ai/prompt/';
function artSuggestion(sheet) {
  var d = sheet.data, out;
  if (sheet.type === 'familiar') {
    var sub = String(d.subtitle || '').replace(/,\s*(lawful|neutral|chaotic|unaligned)[^,]*$/i, '').trim();
    out = [sub, d.type, 'creature'].filter(Boolean).join(', ');
    return out === 'creature' ? 'a small magical creature' : out;
  }
  var cls = String(d.class_level || '').replace(/\([^)]*\)/g, '').replace(/\d+/g, '').replace(/\//g, ' and ').replace(/\s+/g, ' ').trim();
  var gm = /\b(non-?binary|female|male|woman|man|girl|boy)\b/i.exec([d.gender, d.appearance].join(' ')), g = d.gender && d.gender.trim() ? d.gender.trim() : gm ? gm[1].toLowerCase() : '';
  var parts = [['a', g, d.race, cls].filter(Boolean).join(' ')];
  if (d.age && /^\D*\d{1,2}\b\D*$/.test(d.age)) parts.push(d.age.trim() + ' years old');
  if (d.eyes) parts.push(d.eyes.trim() + ' eyes'); if (d.hair) parts.push(d.hair.trim() + ' hair'); if (d.skin) parts.push(d.skin.trim() + ' skin');
  if (d.appearance) parts.push(String(d.appearance).replace(/\s+/g, ' ').trim().slice(0, 200));
  return parts.filter(function (x) { return x && x !== 'a'; }).join(', ') || 'a fantasy adventurer';
}
function artDialog(sheet, onUse) {
  var desc = el('textarea', { id: 'art-desc', rows: 4, 'aria-label': 'Describe the picture', maxlength: '500' });
  desc.value = artSuggestion(sheet); desc.addEventListener('input', function () { grow(desc); });
  var style = sel('art-style', ART_STYLES.map(function (s) { return [s[0], s[1]]; }), 'fantasy', null, 'Art style');
  var status = el('p', { class: 'mmsg', id: 'art-status', 'aria-live': 'polite' }), stage = el('div', { class: 'artstage', id: 'art-stage', hidden: true });
  var go = el('button', { class: 'btn', id: 'art-generate', text: 'Generate', onclick: function () { run(); } });
  var again = el('button', { class: 'btn alt', id: 'art-retry', text: 'Try again', hidden: true, onclick: function () { run(); } });
  var use = el('button', { class: 'btn', id: 'art-use', text: 'Use as portrait', hidden: true });
  var box = null, ctl = null, blob = null, objUrl = null, me = null, busy = false;
  function freeUrl() { if (objUrl) { URL.revokeObjectURL(objUrl); objUrl = null; } }
  function run() {
    if (busy) return;
    var text = desc.value.replace(/\s+/g, ' ').trim();
    if (!text) { status.textContent = 'Describe the picture first.'; return; }
    if (navigator.onLine === false) { status.textContent = 'You\u2019re offline. Art needs an internet connection \u2014 try again when you\u2019re back online. (Choose photo works offline.)'; return; }
    var st = ART_STYLES.filter(function (s) { return s[0] === style.value; })[0];
    var prompt = (text + ', ' + st[2] + ', portrait, head and shoulders, no text, no watermark').slice(0, 700);
    var seed = rnd(999999), url = ART_HOST + encodeURIComponent(prompt) + '?width=768&height=768&seed=' + seed + '&nologo=true&safe=true';
    busy = true; go.disabled = again.disabled = use.disabled = true; use.hidden = true;
    status.textContent = 'Painting\u2026 this usually takes 5\u201320 seconds.'; status.className = 'mmsg loading';
    var attempt = 0;
    function tryFetch() {
      ctl = new AbortController(); var to = setTimeout(function () { ctl.abort(); }, 60000);
      return fetch(url, { signal: ctl.signal, mode: 'cors', referrerPolicy: 'no-referrer' }).then(function (r) {
        clearTimeout(to);
        if (!r.ok) { var er = new Error('HTTP ' + r.status); er.status = r.status; er.retryAfter = parseInt(r.headers.get('Retry-After'), 10) || 0; throw er; }
        return r.blob();
      }, function (e) { clearTimeout(to); throw e; });
    }
    function wait(sec, why) {
      return new Promise(function (resolve) {
        var left = sec;
        (function tick() {
          if (me !== modalEl) { resolve(); return; }
          status.textContent = why + ' Trying again in ' + left + ' s\u2026';
          if (left-- <= 0) resolve(); else setTimeout(tick, 1000);
        })();
      });
    }
    function attemptFetch() {
      return tryFetch().catch(function (e) {
        if (me !== modalEl || attempt >= 2) throw e;
        if (e && (e.status === 402 || e.status === 429)) { attempt++; return wait(Math.min(Math.max(e.retryAfter, 3), 50) + 1, 'The free art service allows about one picture every 45 seconds.').then(attemptFetch); }
        if (e && e.status >= 500) { attempt++; return wait(3, 'The art service hiccuped.').then(attemptFetch); }
        throw e;
      });
    }
    attemptFetch()
      .then(function (b) {
        if (me !== modalEl) return;
        if (!/^image\//.test(b.type) || b.size < 2000) throw new Error('not an image');
        blob = b; freeUrl(); objUrl = URL.createObjectURL(b);
        stage.replaceChildren(el('img', { id: 'art-img', src: objUrl, alt: 'Generated art preview' })); stage.hidden = false;
        status.textContent = 'Happy with it? Use it, or try again for a different picture. You can still move it up/down afterwards.'; status.className = 'mmsg';
        use.hidden = false; again.hidden = false; go.hidden = true;
      }).catch(function (e) {
        if (me !== modalEl) return;
        var msg = e && e.name === 'AbortError' ? 'That took too long (over a minute). The free art service may be busy \u2014 try again in a bit.'
          : e && (e.status === 429 || e.status === 402) ? 'The free art service only allows about one picture every 45 seconds per device. Wait a moment and press Try again.'
          : e && e.status ? 'The art service had a problem (' + e.status + '). Try again in a bit.'
          : 'Couldn\u2019t reach the art service. Check your connection and try again.';
        status.textContent = msg; status.className = 'mmsg err'; again.hidden = false; go.hidden = true;
      }).then(function () { busy = false; go.disabled = again.disabled = use.disabled = false; });
  }
  use.addEventListener('click', function () {
    if (!blob) return;
    var f = null; try { f = new File([blob], 'art.jpg', { type: blob.type || 'image/jpeg' }); } catch (e) { f = blob; }
    var b2 = blob; closeModal(); freeUrl(); onUse(f || b2);
  });
  openModal('Create art from description', [
    el('p', { class: 'mmsg', text: 'Edit the description, pick a style, and generate a portrait.' }),
    fl('Description', desc), fl('Style', style), go, stage, status, el('div', { class: 'r2' }, [again, use]),
    el('p', { class: 'attrib', id: 'art-privacy', text: 'The description is sent to an outside free image service (Pollinations) to make the picture. Don\u2019t include anything private. The picture is AI-generated and is saved only on this device.' }),
    el('button', { class: 'btn alt', id: 'art-cancel', text: 'Cancel', onclick: function () { if (ctl) ctl.abort(); closeModal(); freeUrl(); } })]);
  me = modalEl; modalEl.classList.add('tall'); grow(desc);
}


/* =====================================================================
   v10: ambient soundscapes
   ===================================================================== */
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
var AMB_DELAY = 1105 / 44100;   // MP3 encoder delay left in by decodeAudioData; loop points skip it
var AMB_FADE = 2.5;             // crossfade seconds
var AMB = { voices: [], playing: false, scene: null, master: null, loading: null, err: '', wantPlay: false, unlocked: false, bufs: {}, interrupted: false };
function sceneOf(id) { return SCENES.filter(function (s) { return s.id === id; })[0] || SCENES[0]; }
function ambVol() { return Math.max(0, Math.min(1, ST.ambVol == null ? 0.6 : ST.ambVol)); }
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
  var copy = buf.slice(0);   // copy now: decodeAudioData detaches buf before the async put runs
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
  id = id || ST.ambScene;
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
    ambMediaSession(); ambSync();
  }).catch(function (e) {
    if (AMB.loading !== token) return;
    AMB.loading = null; AMB.wantPlay = false;
    AMB.err = e && e.offline ? 'You\u2019re offline and this scene hasn\u2019t been downloaded yet. Scenes you\u2019ve played before work offline.' : 'Couldn\u2019t load this scene. Check your connection and try again.';
    if (!AMB.voices.length) AMB.playing = false;
    ambSync();
  });
}
function ambPause() {
  AMB.wantPlay = false; AMB.loading = null; AMB.interrupted = false;
  ambStopAll(0.6); AMB.playing = false;
  ambMediaSession(); ambSync();
}
function ambSetScene(id) {
  setSettings(Object.assign({}, ST, { ambScene: id }));
  if (AMB.playing || AMB.wantPlay) ambPlay(id); else { AMB.scene = id; ambSync(); }
}
function ambSetVol(v) {
  setSettings(Object.assign({}, ST, { ambVol: v }));
  if (AMB.master) { var c = audioCtx(); AMB.master.gain.cancelScheduledValues(c.currentTime); AMB.master.gain.setTargetAtTime(ambVol(), c.currentTime, 0.03); }
  ambSync();
}
function ambSetDiceVol(v) { setSettings(Object.assign({}, ST, { sndVol: v })); }
function ambMediaSession() {
  try {
    if (!navigator.mediaSession) return;
    if (window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: sceneOf(ST.ambScene).name + ' ambience', artist: 'Character Sheets' });
    navigator.mediaSession.playbackState = AMB.playing ? 'playing' : 'paused';
    navigator.mediaSession.setActionHandler('play', function () { if (ST.amb) ambPlay(); });
    navigator.mediaSession.setActionHandler('pause', function () { ambPause(); });
  } catch (e) { /* optional */ }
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
['pointerdown', 'touchend', 'click'].forEach(function (ev) { document.addEventListener(ev, function () { if (ST.amb && AMB.wantPlay) ambResumeIfNeeded(); }, true); });

/* ---------- UI ---------- */
var ambBtnEl = null;
function ambIcon() { return AMB.loading ? '\u2026' : AMB.playing ? '\uD83C\uDFB5' : '\uD83C\uDFB6'; }
/* v39: floating Notes button (Settings > Notes button, off by default). Opens the same per-character notes as the home-card Notes button. */
function notesFab(sheet, onMap) {
  if (!ST.notesBtn || !sheet) return null;
  var cls = 'ambbtn notesfab' + (ST.amb && !onMap ? ' nextamb' : '') + (onMap ? ' mapnotes' : '');
  return el('button', { type: 'button', class: cls, id: onMap ? 'map-notes-fab' : 'notes-fab', 'aria-label': 'Notes for ' + sheetName(sheet), title: 'Notes',
    text: '\uD83D\uDCDD', onclick: function () { openNotesPopup(sheet.id); } });
}
var notesPopEl = null;
function closeNotesPopup() { if (notesPopEl) { notesPopEl.remove(); notesPopEl = null; } }
function openNotesPopup(id) {
  closeNotesPopup();
  var cur = loadOne(id); if (!cur) return;
  if (migrateNotes(cur)) save(cur);
  var ta = el('textarea', { id: 'notes-pop-text', 'aria-label': 'Notes for ' + sheetName(cur), placeholder: 'Notes for ' + sheetName(cur) + '\u2026' });
  ta.value = charNotes(cur);
  var st = el('span', { class: 'nedst', id: 'notes-pop-status', text: 'Saved automatically' });
  var timer = null;
  function persist() { clearTimeout(timer); timer = null; st.textContent = saveCharNotes(cur.id, ta.value) ? 'Saved \u2713' : 'NOT SAVED \u2013 storage full?'; }
  ta.addEventListener('input', function () { st.textContent = 'Saving\u2026'; clearTimeout(timer); timer = setTimeout(persist, 300); });
  var done = el('button', { type: 'button', class: 'btn', id: 'notes-pop-done', text: 'Done', onclick: function () { persist(); closeNotesPopup(); } });
  var pop = el('div', { class: 'modal notespop', id: 'notes-popup', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Notes: ' + sheetName(cur),
    onclick: function (e) { if (e.target === pop) { persist(); closeNotesPopup(); } } }, [
    el('div', { class: 'mbox' }, [
      el('div', { class: 'nedbar' }, [el('div', { class: 'nedtitle' }, [el('h2', { text: 'Notes' }), el('small', { text: sheetName(cur) })]), done]),
      ta, el('div', { class: 'nedfoot' }, [st])])]);
  notesPopEl = pop;
  document.body.append(pop);
  setTimeout(function () { try { ta.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }, 50);
}
/* v88: floating Equipment button (Settings > Playing > Floating equipment button, off by default).
   Edits the same Combat > Equipment data. Like floating Notes, this pop-up stays editable on a locked sheet. */
var equipPopEl = null, equipPopSheet = null, equipPopInputs = {};
function equipmentBlock(sheet) {
  if (!sheet || !TYPES[sheet.type]) return null;
  var found = null;
  TYPES[sheet.type].tabs.forEach(function (t) {
    t.blocks.forEach(function (b) {
      if (!found && b.items.some(function (it) { return it.k === 'equipment'; })) found = b;
    });
  });
  return found;
}
function equipmentFields(sheet) {
  var blk = equipmentBlock(sheet), out = [];
  if (!blk) return out;
  blk.items.forEach(function (it) {
    if (it.t === 'coins') ['cp', 'sp', 'ep', 'gp', 'pp'].forEach(function (c) { out.push({ k: c, l: c.toUpperCase(), coin: true }); });
    else if (it.k) out.push({ k: it.k, l: it.l, rows: it.rows, area: it.t === 'area' });
  });
  return out;
}
function equipmentFab(sheet) {
  if (!ST.equipBtn || !equipmentBlock(sheet)) return null;
  var slot = (ST.amb ? 1 : 0) + (ST.notesBtn ? 1 : 0);
  return el('button', { type: 'button', class: 'ambbtn equipfab slot' + slot, id: 'equipment-fab', 'aria-label': 'Equipment for ' + sheetName(sheet), title: 'Equipment',
    text: '\uD83C\uDF92', onclick: function () { openEquipmentPopup(sheet); } });
}
function syncEquipmentPopup(sheet) {
  if (!equipPopEl || !equipPopSheet || !sheet || sheet.id !== equipPopSheet.id) return;
  Object.keys(equipPopInputs).forEach(function (k) {
    if (!Object.prototype.hasOwnProperty.call(sheet.data, k) && sheet !== equipPopSheet) return;
    var v = sheet.data[k] == null ? '' : String(sheet.data[k]);
    if (equipPopInputs[k].value !== v) equipPopInputs[k].value = v;
    if (sheet !== equipPopSheet) equipPopSheet.data[k] = v;
  });
}
function closeEquipmentPopup() {
  if (!equipPopEl) return;
  equipPopEl.remove();
  equipPopEl = null; equipPopSheet = null; equipPopInputs = {};
}
function openEquipmentPopup(sheet) {
  if (!ST.equipBtn || !equipmentBlock(sheet)) return;
  closeEquipmentPopup();
  var stored = loadOne(sheet.id); if (!stored) return;
  var fields = equipmentFields(sheet), coinBox = el('div', { class: 'coins' }), body = el('div', { class: 'equippopbody' });
  var st = el('span', { class: 'nedst', id: 'equipment-pop-status', text: 'Saved automatically' });
  equipPopSheet = sheet;
  var first = null;
  fields.forEach(function (f) {
    var inp;
    if (f.area) inp = el('textarea', { id: 'equipment-pop-' + f.k, rows: f.rows || 3, autocapitalize: 'sentences', 'aria-label': f.l });
    else inp = el('input', { id: 'equipment-pop-' + f.k, type: 'text', inputmode: f.coin ? 'numeric' : 'text', autocomplete: 'off', autocorrect: 'off',
      autocapitalize: f.coin ? 'off' : 'words', spellcheck: 'false', enterkeyhint: 'done', 'aria-label': f.l,
      onkeydown: function (e) { if (e.key === 'Enter') e.target.blur(); } });
    inp.value = sheet.data[f.k] == null ? '' : String(sheet.data[f.k]);
    equipPopInputs[f.k] = inp;
    inp.addEventListener('input', function () {
      if (!ST.equipBtn || equipPopSheet !== sheet) return;
      if (!equipmentFields(sheet).some(function (x) { return x.k === f.k; })) return;
      var latest = loadOne(sheet.id);
      if (!latest) { st.textContent = 'NOT SAVED \u2013 sheet not found'; return; }
      var v = inp.value;
      sheet.data[f.k] = v;
      // Floating Notes and Book Pages save their text separately; keep the open sheet in step.
      [NOTES_KEY, BOOK_NOTES_KEY].forEach(function (nk) {
        if (Object.prototype.hasOwnProperty.call(latest.data, nk)) sheet.data[nk] = latest.data[nk];
        else delete sheet.data[nk];
      });
      // Save only this equipment field onto the latest stored sheet, preserving notes and the lock.
      latest.data[f.k] = v;
      latest.updated = Date.now();
      sheet.updated = latest.updated;
      var ok = save(latest);
      setStatus(ok ? 'ok' : 'err');
      st.textContent = ok ? 'Saved \u2713' : 'NOT SAVED \u2013 storage full?';
      (REG[f.k] || []).forEach(function (n) {
        if (n.value !== v) { n.value = v; if (n.tagName === 'TEXTAREA' && n.offsetParent !== null) grow(n); }
      });
    });
    if (f.coin) {
      if (!coinBox.parentNode) body.append(coinBox);
      coinBox.append(el('label', {}, [el('span', { class: 'lbl', text: f.l }), inp]));
    } else {
      body.append(el('div', { class: 'f full equippopfield' }, [el('label', {}, [el('span', { class: 'lbl', text: f.l }), inp])]));
      if (!first) first = inp;
    }
  });
  function close() {
    closeEquipmentPopup();
    var b = document.getElementById('equipment-fab');
    if (b) { try { b.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  }
  var done = el('button', { type: 'button', class: 'btn', id: 'equipment-pop-done', text: 'Done', onclick: close });
  var pop = el('div', { class: 'modal notespop equippop', id: 'equipment-popup', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Equipment: ' + sheetName(sheet),
    onclick: function (e) { if (e.target === pop) close(); },
    onkeydown: function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === 'Tab') {
        var items = Array.prototype.slice.call(pop.querySelectorAll('button, input, textarea'));
        if (!items.length) return;
        var a = items[0], z = items[items.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    } }, [
    el('div', { class: 'mbox' }, [
      el('div', { class: 'nedbar' }, [el('div', { class: 'nedtitle' }, [el('h2', { text: 'Equipment' }), el('small', { text: sheetName(sheet) })]), done]),
      body, el('div', { class: 'nedfoot' }, [st])])]);
  equipPopEl = pop;
  document.body.append(pop);
  setTimeout(function () { try { if (equipPopEl === pop && first && !pop.contains(document.activeElement)) first.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }, 50);   // v90: don't take focus from a field the player already chose
}

function ambDock() {
  if (!ST.amb) return null;
  ambBtnEl = el('button', { class: 'ambbtn', id: 'amb-btn', 'aria-label': 'Soundscapes', title: 'Soundscapes', onclick: ambPanel });
  ambSyncBtn();
  return ambBtnEl;
}
function ambSyncBtn() {
  if (!ambBtnEl || !ambBtnEl.isConnected) return;
  var sc = sceneOf(AMB.playing || AMB.wantPlay ? (AMB.scene || ST.ambScene) : ST.ambScene);
  ambBtnEl.textContent = ambIcon();
  ambBtnEl.classList.toggle('on', !!AMB.playing);
  ambBtnEl.setAttribute('aria-label', 'Soundscapes: ' + sc.name + (AMB.playing ? ', playing' : ', paused'));
}
var ambPanels = [];
function ambSync() { ambSyncBtn(); ambPanels = ambPanels.filter(function (p) { return p.isConnected; }); ambPanels.forEach(function (p) { p.refresh(); }); }
function ambControls(compact) {
  var box = el('div', { class: 'ambctl' + (compact ? ' compact' : '') });
  var chips = el('div', { class: 'ambscenes', id: compact ? 'amb-scenes-panel' : 'amb-scenes' });
  var play = el('button', { class: 'btn', id: compact ? 'amb-play-panel' : 'amb-play' });
  var vol = el('input', { type: 'range', min: '0', max: '100', step: '1', id: compact ? 'amb-vol-panel' : 'amb-vol', 'aria-label': 'Soundscape volume' });
  var stat = el('p', { class: 'ambstat', id: compact ? 'amb-status-panel' : 'amb-status', 'aria-live': 'polite' });
  vol.addEventListener('input', function () { ambSetVol(+vol.value / 100); });
  play.addEventListener('click', function () { if (AMB.playing || AMB.wantPlay) ambPause(); else ambPlay(); });
  SCENES.forEach(function (s) {
    chips.append(el('button', { type: 'button', class: 'chip ambchip', id: (compact ? 'ambp-' : 'amb-') + s.id, 'data-scene': s.id, text: s.icon + ' ' + s.name, onclick: function () { ambSetScene(s.id); } }));
  });
  box.append(chips, el('div', { class: 'ambrow' }, [play, el('label', { class: 'ambvol' }, [el('span', { class: 'lbl', text: 'Volume' }), vol])]), stat);
  box.refresh = function () {
    var sel = AMB.playing || AMB.wantPlay ? (AMB.scene && AMB.loading ? ST.ambScene : ST.ambScene) : ST.ambScene;
    chips.querySelectorAll('.ambchip').forEach(function (b) { b.classList.toggle('on', b.dataset.scene === sel); b.setAttribute('aria-pressed', String(b.dataset.scene === sel)); });
    play.textContent = AMB.playing || AMB.wantPlay ? '\u23F8 Pause' : '\u25B6 Play';
    if (document.activeElement !== vol) vol.value = String(Math.round(ambVol() * 100));
    var sc = sceneOf(ST.ambScene);
    stat.textContent = AMB.err ? AMB.err : AMB.loading ? 'Loading ' + sc.name + '\u2026' : AMB.playing ? 'Playing: ' + sceneOf(AMB.scene || ST.ambScene).name : 'Paused';
    stat.classList.toggle('err', !!AMB.err);
  };
  box.refresh();
  ambPanels.push(box);
  return box;
}
function ambPanel() {
  var ctl = ambControls(true);
  openModal('Soundscapes', [ctl,
    el('p', { class: 'attrib', text: 'Change scenes, volume and the on/off switch in Settings \u2699\uFE0E.' }),
    el('button', { class: 'btn alt', id: 'amb-close', text: 'Close', onclick: closeModal })]);
}
function ambSettingsBlock() {
  var on = !!ST.amb;
  var c = el('input', { type: 'checkbox', class: 'switch', id: 'set-amb', role: 'switch', 'aria-label': 'Ambient soundscapes' });
  c.checked = on;
  c.addEventListener('change', function () {
    setSettings(Object.assign({}, ST, { amb: c.checked }));
    if (c.checked) { unlockAudio(); ambPlay(ST.ambScene); } else ambPause();
    route(); renderSettings();
  });
  var kids = [el('label', { class: 'swrow' }, [el('span', { class: 'swt' }, [el('b', { text: 'Ambient soundscapes' }), el('small', { text: 'Looping background scenes (tavern, forest, storm\u2026) with a small player button on every screen.' })]), c])];
  if (on) {
    kids.push(ambControls(false));
    var dv = el('input', { type: 'range', min: '0', max: '100', step: '1', id: 'snd-vol', 'aria-label': 'Dice sounds volume' });
    dv.value = String(Math.round((ST.sndVol == null ? 1 : ST.sndVol) * 100));
    dv.addEventListener('input', function () { ambSetDiceVol(+dv.value / 100); });
    dv.addEventListener('change', function () { if (ST.sounds) { unlockAudio(); playSound('roll'); } });
    kids.push(el('label', { class: 'ambvol dicevol' }, [el('span', { class: 'lbl', text: 'Dice sounds volume' }), dv]));
    kids.push(el('p', { class: 'phint', text: 'On iPhone, sound starts only after a tap, and the ring/silent switch mutes it. Audio may stop when the screen locks or you switch apps; it picks up again when you return (tap the screen if it doesn\u2019t).' }));
    kids.push(el('p', { class: 'attrib', id: 'amb-credits' }, ['Soundscapes: recordings from Wikimedia Commons that are CC0 or public domain (cafe ambience by Marble Toast; cave drips by Bojan Maru\u0161i\u010D; market by Aishatu98; waves by Dsw4; forest and storm from PD/CC0 sources), trimmed and looped. Campfire adds synthesized crackle and rumble; Battle adds synthesized sword clashes and drums over a CC0 crowd recording. Full credits: ', el('a', { href: 'SOUND-CREDITS.md', target: '_blank', rel: 'noopener', text: 'SOUND-CREDITS.md' }), '.']));
  }
  return kids;
}

// v35: Help button, always shown, next to the DM button
function helpBtn() { return el('a', { class: 'hdr-pdf gear helpbtn', id: 'help-btn', href: 'help.html', 'aria-label': 'Help', title: 'Help', text: '?' }); }
// v45: always-on Table display button on the home header, just before Help (no Settings switch)
function tableDisplayBtn() { return el('a', { class: 'hdr-pdf gear dmhdr tdhdr', id: 'table-display-btn', href: 'table.html', 'aria-label': 'Table 1 display', title: 'Table 1 display', text: 'Table 1' }); }
// v89: optional Table 2 display button, right next to Table 1, only while Settings > Table & DM > Table 2 is on
function tableDisplay2Btn() { return ST.table2 ? el('a', { class: 'hdr-pdf gear dmhdr tdhdr tdhdr2', id: 'table-display-btn-2', href: 'table.html?table=2', 'aria-label': 'Table 2 display', title: 'Table 2 display', text: 'Table 2' }) : ''; }
function gearBtn() { return el('button', { class: 'hdr-pdf gear', id: 'settings-btn', 'aria-label': 'Settings', text: '\u2699\uFE0E', onclick: openSettings }); }
function fab() { return el('button', { class: 'fab', id: 'dice-fab', 'aria-label': 'Dice tray', text: '\uD83C\uDFB2', onclick: diceTray }); }

/* =====================================================================
   v12: lock mode
   ===================================================================== */
/* Lock state is a top-level flag on the sheet (sheet.locked), so it never touches sheet data or print output. */
function lockOn() { return ST.lock !== false; }
function isLocked(sheet) { return lockOn() && !!sheet && sheet.locked === true; }
function setLocked(sheet, v) {
  var cur = loadOne(sheet.id) || sheet;
  if (v) { cur.locked = true; sheet.locked = true; } else { delete cur.locked; delete sheet.locked; }
  return save(cur);
}
var LOCK_SVG_CLOSED = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 0 1 6 0v3H9zm3 4a1.6 1.6 0 0 1 .8 3v1.6a.8.8 0 0 1-1.6 0V17A1.6 1.6 0 0 1 12 14z"/></svg>';
var LOCK_SVG_OPEN = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 2a5 5 0 0 0-5 5v1h2V7a3 3 0 0 1 6 0v3h-1H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5zm0 12a1.6 1.6 0 0 1 .8 3v1.6a.8.8 0 0 1-1.6 0V17A1.6 1.6 0 0 1 12 14z"/></svg>';
function lockGlyph(locked, cls) { var s = el('span', { class: cls || 'lockglyph', 'aria-hidden': 'true' }); s.innerHTML = locked ? LOCK_SVG_CLOSED : LOCK_SVG_OPEN; return s; }
function lockBtn(sheet) {
  if (!lockOn()) return null;
  var locked = isLocked(sheet);
  var b = el('button', { class: 'hdr-pdf lockbtn' + (locked ? ' locked' : ''), id: 'lock-btn', type: 'button',
    'aria-label': locked ? 'Sheet locked. Tap to unlock' : 'Sheet unlocked. Tap to lock', 'aria-pressed': String(locked), title: locked ? 'Locked' : 'Unlocked' });
  b.append(lockGlyph(locked));
  b.addEventListener('click', function () {
    if (isLocked(sheet)) {
      if (!window.confirm('Unlock "' + sheetName(sheet) + '" so it can be edited?')) return;
      setLocked(sheet, false); toast('Unlocked');
    } else { closeSpellPop(); setLocked(sheet, true); toast('Locked. Stats are read-only; Play, dice and conditions still work.'); }
    route();
  });
  return b;
}
/* Make every stat control read-only, except conditions & concentration (class .conds), which stay usable. */
function applySheetLock(panel) {
  panel.classList.add('locked');
  panel.querySelectorAll('input, textarea, select').forEach(function (n) {
    if (n.closest('.conds')) return;
    if (n.tagName === 'SELECT') { n.disabled = true; n.setAttribute('aria-disabled', 'true'); n.classList.add('lk'); return; }
    if (n.type === 'checkbox' || n.type === 'radio' || n.type === 'range' || n.type === 'file') {
      n.disabled = true; n.setAttribute('aria-disabled', 'true'); n.classList.add('lk');
    } else { n.readOnly = true; n.setAttribute('aria-readonly', 'true'); n.classList.add('lk'); }
  });
  panel.querySelectorAll('button').forEach(function (b) {
    if (b.closest('.conds') || b.classList.contains('rollb') || b.classList.contains('rollnm') || b.classList.contains('spinfo')) return;
    if (b.classList.contains('sgn') || b.classList.contains('sprm') || b.classList.contains('spdrop') || b.classList.contains('spadd') || /^portrait-/.test(b.id)) {
      b.disabled = true; b.classList.add('lk');
    }
  });
}
function lockBanner() {
  return el('div', { class: 'lockbanner', id: 'lock-banner' }, [lockGlyph(true), el('span', { text: 'Locked: stats are read-only. Play, dice and conditions still work. Tap the padlock at the top to unlock.' })]);
}

/* =====================================================================
   v15: Quick character (ready-to-play generator, SRD only)
   Builds a level 1-20 single-class character by filling the same builder state (BLD) and calling buildData(),
   so it stores exactly the keys a hand-built character uses.
   ===================================================================== */
var QC_LAST = { level: 1, race: '', cls: '', scores: 'mix', ruleset: '2014' };
var QC_RACES = ['Dragonborn', 'Dwarf', 'Elf', 'Gnome', 'Half-Elf', 'Half-Orc', 'Halfling', 'Human', 'Tiefling', 'Aasimar', 'Firbolg', 'Genasi', 'Goblin', 'Goliath', 'Harengon', 'Kenku', 'Kobold', 'Tabaxi', 'Tortle', 'Warforged', 'Aarakocra', 'Bugbear', 'Centaur', 'Changeling', 'Deep Gnome', 'Duergar', 'Eladrin', 'Fairy', 'Hobgoblin', 'Lizardfolk', 'Orc', 'Githyanki', 'Githzerai', 'Minotaur', 'Satyr', 'Shadar-kai', 'Shifter', 'Triton', 'Yuan-ti', 'Leonin', 'Owlin', 'Loxodon', 'Kalashtar', 'Vedalken', 'Simic Hybrid', 'Kender', 'Grung', 'Locathah', 'Astral Elf', 'Autognome', 'Giff', 'Hadozee', 'Plasmoid', 'Thri-kreen'];
var QC_CLASSES = ['Barbarian', 'Bard', 'Cleric', 'Druid', 'Fighter', 'Monk', 'Paladin', 'Ranger', 'Rogue', 'Sorcerer', 'Warlock', 'Wizard'];
var QC_PRI = {
  Barbarian: ['str', 'con', 'dex', 'wis', 'cha', 'int'], Bard: ['cha', 'dex', 'con', 'wis', 'int', 'str'], Cleric: ['wis', 'con', 'str', 'cha', 'dex', 'int'],
  Druid: ['wis', 'con', 'dex', 'int', 'cha', 'str'], Fighter: ['str', 'con', 'dex', 'wis', 'cha', 'int'], Monk: ['dex', 'wis', 'con', 'str', 'int', 'cha'],
  Paladin: ['str', 'cha', 'con', 'wis', 'dex', 'int'], Ranger: ['dex', 'wis', 'con', 'str', 'int', 'cha'], Rogue: ['dex', 'con', 'cha', 'wis', 'int', 'str'],
  Sorcerer: ['cha', 'con', 'dex', 'wis', 'int', 'str'], Warlock: ['cha', 'con', 'dex', 'wis', 'int', 'str'], Wizard: ['int', 'con', 'dex', 'wis', 'cha', 'str']
};
/* Spells worth taking first (cantrips and leveled spells in one list; anything not listed is picked at random afterwards). */
var QC_PREF = {
  Wizard: ['Fire Bolt', 'Mage Hand', 'Light', 'Prestidigitation', 'Ray of Frost', 'Minor Illusion', 'Shocking Grasp', 'Magic Missile', 'Shield', 'Mage Armor', 'Sleep', 'Find Familiar', 'Detect Magic', 'Identify', 'Misty Step', 'Scorching Ray', 'Web', 'Invisibility', 'Mirror Image', 'Hold Person', 'Fireball', 'Counterspell', 'Fly', 'Haste', 'Dispel Magic', 'Greater Invisibility', 'Dimension Door', 'Polymorph', 'Ice Storm', 'Wall of Force', 'Cone of Cold', 'Telekinesis', 'Hold Monster', 'Disintegrate', 'Chain Lightning', 'Globe of Invulnerability', 'Teleport', 'Finger of Death', 'Forcecage', 'Mind Blank', 'Power Word Stun', 'Wish', 'Time Stop', 'Meteor Swarm', 'Power Word Kill'],
  Sorcerer: ['Fire Bolt', 'Ray of Frost', 'Prestidigitation', 'Mage Hand', 'Minor Illusion', 'Shocking Grasp', 'Light', 'Magic Missile', 'Shield', 'Mage Armor', 'Sleep', 'Burning Hands', 'Misty Step', 'Scorching Ray', 'Invisibility', 'Hold Person', 'Fireball', 'Counterspell', 'Haste', 'Fly', 'Dimension Door', 'Polymorph', 'Greater Invisibility', 'Cone of Cold', 'Hold Monster', 'Disintegrate', 'Chain Lightning', 'Globe of Invulnerability', 'Teleport', 'Finger of Death', 'Power Word Stun', 'Meteor Swarm', 'Wish'],
  Warlock: ['Eldritch Blast', 'Minor Illusion', 'Mage Hand', 'Prestidigitation', 'Chill Touch', 'Poison Spray', 'Hex', 'Armor of Agathys', 'Hellish Rebuke', 'Charm Person', 'Misty Step', 'Hold Person', 'Darkness', 'Invisibility', 'Counterspell', 'Fear', 'Fly', 'Dispel Magic', 'Banishment', 'Dimension Door', 'Hold Monster', 'Dominate Person', 'Eyebite', 'Circle of Death', 'Finger of Death', 'Power Word Stun'],
  Bard: ['Vicious Mockery', 'Minor Illusion', 'Prestidigitation', 'Mage Hand', 'Light', 'Healing Word', 'Dissonant Whispers', 'Faerie Fire', 'Heroism', 'Sleep', 'Hold Person', 'Invisibility', 'Shatter', 'Enhance Ability', 'Hypnotic Pattern', 'Dispel Magic', 'Fear', 'Counterspell', 'Greater Invisibility', 'Dimension Door', 'Polymorph', 'Dominate Person', 'Hold Monster', 'Heal', 'Mass Suggestion', 'Power Word Stun', 'Foresight'],
  Cleric: ['Sacred Flame', 'Guidance', 'Spare the Dying', 'Light', 'Thaumaturgy', 'Resistance', 'Cure Wounds', 'Bless', 'Healing Word', 'Shield of Faith', 'Sanctuary', 'Command', 'Hold Person', 'Prayer of Healing', 'Spirit Guardians', 'Dispel Magic', 'Mass Healing Word', 'Banishment', 'Freedom of Movement', 'Flame Strike', 'Greater Restoration', 'Mass Cure Wounds', 'Heal', 'Planar Ally', 'Word of Recall', 'Regenerate', 'Holy Aura'],
  Druid: ['Produce Flame', 'Shillelagh', 'Guidance', 'Druidcraft', 'Poison Spray', 'Resistance', 'Cure Wounds', 'Entangle', 'Faerie Fire', 'Healing Word', 'Goodberry', 'Thunderwave', 'Moonbeam', 'Pass without Trace', 'Lesser Restoration', 'Spike Growth', 'Call Lightning', 'Conjure Animals', 'Dispel Magic', 'Sleet Storm', 'Polymorph', 'Wall of Fire', 'Ice Storm', 'Conjure Woodland Beings', 'Greater Restoration', 'Mass Cure Wounds', 'Heal', 'Fire Storm'],
  Paladin: ['Bless', 'Shield of Faith', 'Cure Wounds', 'Command', 'Divine Favor', 'Heroism', 'Lesser Restoration', 'Branding Smite', 'Find Steed', 'Dispel Magic', 'Aura of Vitality', 'Staggering Smite', 'Banishment', 'Death Ward', 'Destructive Wave'],
  Ranger: ['Hunter\u2019s Mark', 'Cure Wounds', 'Goodberry', 'Fog Cloud', 'Pass without Trace', 'Spike Growth', 'Lesser Restoration', 'Conjure Animals', 'Protection from Energy', 'Freedom of Movement', 'Stoneskin']
};
/* Always-prepared spells: [class level, spell]. Cleric/Life domain, Paladin/Devotion oath, Druid/Land (forest) circle. */
var QC_ALWAYS = {
  Cleric: [[1, 'Bless'], [1, 'Cure Wounds'], [3, 'Lesser Restoration'], [3, 'Spiritual Weapon'], [5, 'Beacon of Hope'], [5, 'Revivify'], [7, 'Death Ward'], [7, 'Guardian of Faith'], [9, 'Mass Cure Wounds'], [9, 'Raise Dead']],
  Paladin: [[3, 'Protection from Evil and Good'], [3, 'Sanctuary'], [5, 'Lesser Restoration'], [5, 'Zone of Truth'], [9, 'Beacon of Hope'], [9, 'Dispel Magic'], [13, 'Freedom of Movement'], [13, 'Guardian of Faith'], [17, 'Commune'], [17, 'Flame Strike']],
  Druid: [[3, 'Barkskin'], [3, 'Spider Climb'], [5, 'Call Lightning'], [5, 'Plant Growth'], [7, 'Divination'], [7, 'Freedom of Movement'], [9, 'Commune with Nature'], [9, 'Tree Stride']]
};
var QC_INV = ['Agonizing Blast', 'Armor of Shadows', 'Repelling Blast', 'Devil\u2019s Sight', 'Fiendish Vigor', 'Beguiling Influence', 'Mask of Many Faces', 'Eldritch Sight', 'Eldritch Spear', 'Misty Visions'];
var QC_DRAGONS = [['Black', 'acid', '5 by 30 ft. line (Dex save)'], ['Blue', 'lightning', '5 by 30 ft. line (Dex save)'], ['Brass', 'fire', '5 by 30 ft. line (Dex save)'], ['Bronze', 'lightning', '5 by 30 ft. line (Dex save)'],
  ['Copper', 'acid', '5 by 30 ft. line (Dex save)'], ['Gold', 'fire', '15 ft. cone (Dex save)'], ['Green', 'poison', '15 ft. cone (Con save)'], ['Red', 'fire', '15 ft. cone (Dex save)'], ['Silver', 'cold', '15 ft. cone (Con save)'], ['White', 'cold', '15 ft. cone (Con save)']];
var QC_NAMES = {
  dwarf: [['Bor', 'Dur', 'Gar', 'Hel', 'Kra', 'Mor', 'Thra', 'Vor', 'Brun', 'Dag'], ['in', 'ga', 'dok', 'mir', 'na', 'rik', 'da', 'grim', 'hild', 'win'], ['Stone', 'Iron', 'Deep', 'Anvil', 'Coal', 'Gold', 'Rock', 'Hammer'], ['helm', 'forge', 'beard', 'hand', 'fist', 'delver', 'shield', 'heart']],
  elf: [['Ael', 'Cal', 'Ere', 'Fae', 'Ili', 'Lor', 'Syl', 'Thae', 'Ysa', 'Nim'], ['andra', 'anor', 'ivel', 'wen', 'orin', 'alis', 'eth', 'riel', 'ian', 'ael'], ['Moon', 'Star', 'Silver', 'Dawn', 'Leaf', 'Wind', 'Night', 'Oak'], ['whisper', 'song', 'glade', 'bough', 'dancer', 'shade', 'brook', 'weaver']],
  halfling: [['Ber', 'Cor', 'Fin', 'Mer', 'Per', 'Ros', 'Tob', 'Wil', 'Pip', 'Lil'], ['ric', 'ry', 'nie', 'bo', 'la', 'wick', 'dy', 'sey', 'ton', 'ra'], ['Green', 'Under', 'Good', 'Tea', 'Brush', 'Hill', 'Tall', 'Apple'], ['bottle', 'hill', 'barrel', 'foot', 'leaf', 'burrow', 'glen', 'wood']],
  human: [['Al', 'Bren', 'Cass', 'Dar', 'Edr', 'Gwen', 'Hal', 'Jor', 'Mar', 'Tam'], ['ric', 'don', 'andra', 'wyn', 'ith', 'ia', 'ard', 'en', 'ora', 'us'], ['Ash', 'Black', 'Cross', 'Fair', 'Hart', 'Marsh', 'Rook', 'Thorn'], ['ford', 'wood', 'field', 'brook', 'mere', 'ward', 'vale', 'stead']],
  dragonborn: [['Ar', 'Bal', 'Dra', 'Kor', 'Med', 'Nal', 'Rhog', 'Sha', 'Tor', 'Vel'], ['jhan', 'asar', 'ghesh', 'rax', 'dar', 'thar', 'kris', 'ora', 'nex', 'vyn'], ['Kar', 'Dra', 'Ven', 'Ther', 'Mor', 'Syn', 'Ghes', 'Zar'], ['nathal', 'dendrian', 'rhylon', 'thyr', 'ixis', 'osk', 'valar', 'imbar']],
  gnome: [['Bim', 'Dim', 'Fiz', 'Nim', 'Pip', 'Zan', 'Wiz', 'Tin', 'Orr', 'Gim'], ['ble', 'ni', 'kin', 'wick', 'ra', 'bo', 'zel', 'fo', 'li', 'bit'], ['Cog', 'Spark', 'Tinker', 'Gear', 'Brass', 'Lantern', 'Bright', 'Fizz'], ['wheel', 'spring', 'whistle', 'bolt', 'gizmo', 'nut', 'dazzle', 'sprocket']],
  halforc: [['Gro', 'Hag', 'Kru', 'Mog', 'Org', 'Rak', 'Thok', 'Uk', 'Yar', 'Zug'], ['ash', 'nar', 'gash', 'duk', 'ra', 'gar', 'mok', 'tha', 'nak', 'ul'], ['Skull', 'Bone', 'Iron', 'Blood', 'Storm', 'Ash', 'Wolf', 'Rend'], ['crusher', 'fist', 'tusk', 'breaker', 'howl', 'render', 'jaw', 'hide']],
  tiefling: [['Ash', 'Dam', 'Eri', 'Kal', 'Mal', 'Nem', 'Rho', 'Sar', 'Vel', 'Zeph'], ['ael', 'akos', 'ia', 'eth', 'ira', 'os', 'ine', 'uun', 'ara', 'ix'], ['Hope', 'Ember', 'Sorrow', 'Glory', 'Mercy', 'Verse', 'Torment', 'Zeal'], ['']]
};
function qcPick(a) { return a[rnd(a.length) - 1]; }
function qcName(raceName) {
  var k = raceName.toLowerCase().replace(/[^a-z]/g, '');
  if (k === 'halfelf') k = rnd(2) === 1 ? 'elf' : 'human';
  var t = QC_NAMES[k] || QC_NAMES[/dwarf/.test(k) ? 'dwarf' : /elf/.test(k) ? 'elf' : /halfling/.test(k) ? 'halfling' : /gnome/.test(k) ? 'gnome' : 'human'];
  return qcPick(t[0]) + qcPick(t[1]) + ' ' + qcPick(t[2]) + qcPick(t[3]);
}
function qcScoreSet(method) {
  if (method === 'mix') method = rnd(2) === 1 ? 'array' : 'roll';
  if (method === 'roll') {
    for (var t = 0; t < 60; t++) {
      var v = [], i;
      for (i = 0; i < 6; i++) { var ds = [rnd(6), rnd(6), rnd(6), rnd(6)].sort(function (x, y) { return y - x; }); v.push(ds[0] + ds[1] + ds[2]); }
      v.sort(function (x, y) { return y - x; });
      var tot = v.reduce(function (a, x) { return a + modOf(x); }, 0);
      if (v[0] >= 14 && tot >= 2) return { vals: v, method: '4d6, drop lowest' };
    }
  }
  return { vals: [15, 14, 13, 12, 10, 8], method: 'standard array' };
}
/* turn an "Any ..." equipment option from the SRD into something concrete */
function qcResolveEq(s) {
  var t = s.toLowerCase();
  if (!/^any\b/.test(t)) return s;
  if (/holy symbol/.test(t)) return 'Holy symbol (amulet)';
  if (/druidic/.test(t)) return 'Druidic focus (sprig of mistletoe)';
  if (/arcane focus/.test(t)) return 'Arcane focus (crystal)';
  if (/musical instrument/.test(t)) return 'Flute';
  if (/martial weapon \+ shield/.test(t)) return (BLD.qcDex ? 'Rapier' : 'Longsword') + ' + Shield';
  if (/two martial weapons/.test(t)) return 'Longsword + Shortsword';
  if (/martial melee/.test(t)) return 'Battleaxe';
  if (/two simple melee/.test(t)) return '2 \u00D7 Handaxe';
  if (/simple/.test(t)) return 'Spear';
  return s.replace(/^any\s+(any\s+)?/i, '');
}
function qcDistribute(n, levels, cap) {
  // spread n picks over the given spell levels (highest first), respecting how many each level can supply
  var out = {}, left = n, guard = 0;
  levels.forEach(function (l) { out[l] = 0; });
  while (left > 0 && guard++ < 500) {
    var gave = false;
    for (var i = 0; i < levels.length && left > 0; i++) { var l = levels[i]; if (out[l] < cap[l]) { out[l]++; left--; gave = true; } }
    if (!gave) break;
  }
  return out;
}
function qcSpells(cls, lvl, fin, allSpells) {
  var sc = cls.lv[lvl - 1].sc; if (!sc || !cls.cast) return null;
  var maxSlot = 0; for (var q = 9; q >= 1; q--) if (sc[q + 1]) { maxSlot = q; break; }
  var pool = allSpells.filter(function (s) { return hasClass(s, cls.n); });
  var pref = {}; (QC_PREF[cls.n] || []).forEach(function (nm, i) { pref[spellKey(nm)] = i; });
  var jitter = {};
  function rank(s) { var k = spellKey(s.n); if (jitter[k] == null) jitter[k] = rnd(6); var p = pref[k]; return (p == null ? 200 : p) + jitter[k]; }
  function byRank(a, b) { return rank(a) - rank(b); }
  var res = { cantrips: [], byLv: {}, prep: {}, always: [] };
  res.cantrips = pool.filter(function (s) { return s.l === 0; }).sort(byRank).slice(0, sc[0]).map(function (s) { return s.n; });
  if (!maxSlot) return res;
  var always = (QC_ALWAYS[cls.n] || []).filter(function (a) { return a[0] <= lvl; }).map(function (a) { var s = allSpells.filter(function (x) { return spellKey(x.n) === spellKey(a[1]); })[0]; return s && s.l <= maxSlot ? s : null; }).filter(Boolean);
  var have = {}; always.forEach(function (s) { have[spellKey(s.n)] = true; });
  var learn;   // how many spells to choose, by style
  var mod = modOf(fin[cls.cast]);
  if (cls.style === 'known') learn = sc[1];
  else if (cls.style === 'spellbook') learn = 6 + 2 * (lvl - 1);
  else learn = Math.max(1, mod + (cls.n === 'Paladin' ? Math.floor(lvl / 2) : lvl));
  var levels = []; for (var l2 = maxSlot; l2 >= 1; l2--) levels.push(l2);
  var cand = {}, cap = {};
  levels.forEach(function (l) { cand[l] = pool.filter(function (s) { return s.l === l && !have[spellKey(s.n)]; }).sort(byRank); cap[l] = Math.min(cand[l].length, Math.max(0, SPELL_MAX[l] - always.filter(function (s) { return s.l === l; }).length)); });
  var cnt = qcDistribute(learn, levels, cap);
  var chosen = [];
  levels.forEach(function (l) { cand[l].slice(0, cnt[l]).forEach(function (s) { chosen.push(s); }); });
  // spellbook casters prepare only some of the book
  var prepN = cls.style === 'spellbook' ? Math.max(1, mod + lvl) : 1e9;
  var order = chosen.slice().sort(byRank);
  order.forEach(function (s, i) { if (i < prepN) res.prep[s.n] = true; });
  always.forEach(function (s) { res.prep[s.n] = true; res.always.push(s.n); chosen.push(s); });
  chosen.forEach(function (s) { (res.byLv[s.l] = res.byLv[s.l] || []).push(s.n); });
  Object.keys(res.byLv).forEach(function (l) { res.byLv[l].sort(function (a, b) { return rank({ n: a }) - rank({ n: b }); }); });
  return res;
}
function qcResources(cls, L, mods, pb) {
  var n = cls.n, out = [], cha = Math.max(1, mods.cha);
  if (n === 'Barbarian') out.push('Rage: ' + (L >= 20 ? 'unlimited' : [2, 2, 3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 6, 6, 6][L - 1]) + ' uses per long rest, +' + (L >= 16 ? 4 : L >= 9 ? 3 : 2) + ' damage.');
  if (n === 'Bard') out.push('Bardic Inspiration: d' + (L >= 15 ? 12 : L >= 10 ? 10 : L >= 5 ? 8 : 6) + ', ' + cha + ' uses per ' + (L >= 5 ? 'short or long rest' : 'long rest') + '.');
  if (n === 'Cleric' && L >= 2) out.push('Channel Divinity: ' + (L >= 18 ? 3 : L >= 6 ? 2 : 1) + ' use' + (L >= 6 ? 's' : '') + ' per short or long rest.');
  if (n === 'Druid' && L >= 2) out.push('Wild Shape: 2 uses per short rest, max CR ' + (L >= 8 ? '1 (flying allowed)' : L >= 4 ? '1/2 (no flying)' : '1/4 (no flying or swimming)') + '.');
  if (n === 'Fighter') {
    out.push('Second Wind: heal 1d10+' + L + ' once per short rest.');
    if (L >= 2) out.push('Action Surge: ' + (L >= 17 ? 2 : 1) + ' use per short rest.');
    if (L >= 9) out.push('Indomitable: ' + (L >= 17 ? 3 : L >= 13 ? 2 : 1) + ' use' + (L >= 13 ? 's' : '') + ' per long rest.');
  }
  if (n === 'Monk') out.push('Martial Arts die: d' + (L >= 17 ? 10 : L >= 11 ? 8 : L >= 5 ? 6 : 4) + '.' + (L >= 2 ? ' Ki points: ' + L + ' (save DC ' + (8 + pb + mods.wis) + ').' : ''));
  if (n === 'Paladin') { out.push('Lay on Hands: pool of ' + (5 * L) + ' HP.'); if (L >= 3) out.push('Channel Divinity: 1 use per short or long rest.'); }
  if (n === 'Rogue') out.push('Sneak Attack: ' + Math.ceil(L / 2) + 'd6 once per turn.');
  if (n === 'Sorcerer' && L >= 2) out.push('Sorcery points: ' + L + ' per long rest.');
  if (n === 'Wizard') out.push('Arcane Recovery: after a short rest recover slots totalling up to ' + Math.ceil(L / 2) + ' levels (once per day).');
  return out;
}
function qcHeader(d) {
  var o = [], k, i;
  for (i = 1; i <= 9; i++) if (d['slots_' + i + '_total']) o.push('L' + i + ': ' + d['slots_' + i + '_total']);
  return o.join('  ');
}
function qcAsi(pri, fin, asi) {
  var out = [];
  function add(k, n) { if (n > 0) { fin[k] += n; asi[k] += n; out.push('+' + n + ' ' + k.toUpperCase()); } }
  var k0 = pri.filter(function (k) { return fin[k] < 20; })[0];
  if (!k0) return '';
  var k1 = pri.filter(function (k) { return k !== k0 && fin[k] < 20; })[0];
  if (fin[k0] % 2 === 1 && k1) { add(k0, 1); add(k1, 1); }
  else { var n0 = Math.min(2, 20 - fin[k0]); add(k0, n0); if (n0 < 2 && k1) add(k1, 2 - n0); }
  return out.join(', ');
}
function qcGenerate(R, allSpells, level, opts) {
  opts = opts || {};
  var saved = BLD;
  try {
    RULES = RULES || R;
    BLD = newBuild(); BLD.quick = true; BLD.level = level; BLD.ruleset = opts.ruleset === '2024' ? '2024' : '2014';
    var r24 = bIs2024() && !!rules24();
    var rList = bRacesList(), bgList = bBgsList();
    var race = opts.race ? rList.filter(function (r) { return r.n === opts.race; })[0] : qcPick(rList);
    var baseCls = opts.cls ? R.classes.filter(function (c) { return c.n === opts.cls; })[0] : qcPick(R.classes);
    var cls = r24 ? rules24().class2024(baseCls) : baseCls;
    var bg = opts.bg ? (bgList.filter(function (x) { return x.n === opts.bg; })[0] || qcPick(bgList)) : qcPick(bgList);
    var pri = QC_PRI[cls.n].slice();
    BLD.qcDex = cls.n === 'Fighter' && rnd(4) === 1;
    if (BLD.qcDex) pri = ['dex', 'con', 'str', 'wis', 'cha', 'int'];
    BLD.race = race.n; BLD.sub = race.sub.length ? qcPick(race.sub).n : '';
    if (!r24) {
      if (race.abo) BLD.abo = pri.filter(function (k) { return race.abo.from.indexOf(k) >= 0; }).slice(0, race.abo.n);
      BLD.abo2 = race.abo2 ? (pri.filter(function (k) { return BLD.abo.indexOf(k) < 0; })[0] || '') : '';
    } else {
      if (race.versatile) BLD.humanFeat = bg.feat === 'Tough' ? 'Alert' : 'Tough';
      var rankedBg = pri.filter(function (k) { return bg.ab.indexOf(k) >= 0; });
      BLD.bgAbMode = '21';
      BLD.bgAb2 = rankedBg[0] || bg.ab[0];
      BLD.bgAb1 = rankedBg[1] || bg.ab.filter(function (k) { return k !== BLD.bgAb2; })[0];
      if (rules24().masteryDefaults[cls.n]) BLD.masteries = rules24().masteryDefaults[cls.n].slice();
      // v62: sensible 2024 class choice defaults
      BLD.fightStyle = (BLD.qcDex || cls.n === 'Ranger') ? 'Archery' : 'Defense';
      BLD.divineOrder = 'Protector'; BLD.primalOrder = 'Warden'; BLD.invocation = 'Pact of the Tome';
    }
    BLD.cls = cls.n; BLD.bg = bg.n; BLD.method = 'manual';
    BLD.bgtools = [];
    (bg.tools || []).forEach(function (t, i) { if (typeof t !== 'string') BLD.bgtools[i] = qcPick(t.o); });
    (bg.eqo || []).forEach(function (o, i) { BLD.bgeqo[i] = rnd(o.o.length) - 1; });
    BLD.subclass = level >= cls.subl[0] ? cls.sub[0].n : '';
    BLD.align = qcPick(ALIGNMENTS);
    BLD.name = qcName(race.n);
    // ability scores: array or 4d6 assigned by class priority, + racial bonuses, + ASIs (no feats)
    var set = qcScoreSet(opts.scores || 'mix');
    pri.forEach(function (k, i) { BLD.man[k] = String(set.vals[i]); });
    var fin = finalScores(), asi = {}, asiLog = [];
    ABIL.forEach(function (a) { asi[a[0]] = 0; });
    for (var L = 1; L <= level; L++) if (cls.lv[L - 1].asi) { var got = qcAsi(pri, fin, asi); asiLog.push('level ' + L + ': ' + (got || 'no change, all scores at 20')); }
    BLD.asi = asi;
    var mods = {}; ABIL.forEach(function (a) { mods[a[0]] = modOf(fin[a[0]]); });
    // skills: best-fitting class skills, plus any "choose any" skills from the race
    var fx = fixedSkills();
    function skScore(k) { var s = SKILLS.filter(function (x) { return x[0] === k; })[0]; return mods[s[2].toLowerCase()] * 10 + rnd(15); }
    var chosenSk = cls.sk.sk.filter(function (k) { return !fx[k]; }).sort(function (a, b) { return skScore(b) - skScore(a); }).slice(0, cls.sk.n);
    var extraN = anySkillN();
    if (extraN) {
      var rfrom = raceSkillFrom(), bgN = bgRaceOverlapN();
      var poolX = SKILLS.map(function (s) { return s[0]; }).filter(function (k) { return !fx[k] && chosenSk.indexOf(k) < 0; }).sort(function (a, b) { return skScore(b) - skScore(a); });
      if (rfrom && !bgN) poolX = poolX.filter(function (k) { return rfrom.indexOf(k) >= 0; });
      chosenSk = chosenSk.concat(poolX.slice(0, extraN));
    }
    BLD.skills = chosenSk;
    // languages
    var need = langNeeded(), fixedL = fixedLangs(), std = R.languages.slice(0, 8), exo = R.languages.slice(8);
    var poolL = std.concat(exo).filter(function (x) { return fixedL.indexOf(x) < 0; }), langs = [];
    while (langs.length < need && poolL.length) { var pick = poolL.splice(rnd(Math.min(poolL.length, langs.length < 1 ? 7 : 12)) - 1, 1)[0]; langs.push(pick); }
    BLD.langs = langs;
    // equipment choices (first option, except where a better one is obvious)
    cls.eqo.forEach(function (o, i) { BLD.eqo[i] = 0; });
    if (cls.n === 'Cleric') BLD.eqo[1] = 2;                                   // Life domain: chain mail
    if (BLD.qcDex) { BLD.eqo[0] = 1; BLD.eqo[1] = 0; BLD.eqo[2] = 1; }         // leather armor + longbow, martial weapon + shield, handaxes
    var tools = defaultTools();
    if (cls.tools.length) {
      var tl = cls.tools[0], line = 'Tools: ' + cls.tools.map(function (t) { return t.d; }).join('; ');
      var picked = tl.o.length ? tl.o.slice().sort(function () { return rnd(3) - 2; }).slice(0, tl.n).join(', ') : 'Flute';
      tools = tools.replace(line, 'Tools: ' + picked);
    }
    tools = tools.replace(/Tools: one of smith.*tools/, 'Tools: Smith\u2019s tools');
    if (cls.n === 'Cleric') tools += '\nHeavy armor (Life Domain)';
    BLD.tools = tools;
    // spells
    var spPool = bIs2024() && spells24() ? spells24().overlayList(allSpells) : allSpells;
    var sp = spPool && spPool.length ? qcSpells(cls, level, fin, spPool) : null;
    if (sp) { BLD.cantrips = sp.cantrips; BLD.spellsByLv = sp.byLv; BLD.prepSet = sp.prep; }
    BLD.hpPerLevel = (cls.n === 'Sorcerer' ? 1 : 0) + (BLD.sub === 'Hill Dwarf' ? 1 : 0);
    var d = buildData();
    var pb = num(d.prof_bonus), feats = d.features ? d.features.split('\n') : [];
    // fighting style, expertise and other choices the SRD leaves to the player
    var style = null;
    if ((cls.n === 'Fighter') || (cls.n === 'Paladin' && level >= 2) || (cls.n === 'Ranger' && level >= 2)) style = (BLD.qcDex || cls.n === 'Ranger') ? 'Archery' : 'Defense';
    if (style === 'Defense') { if (!r24) d.ac = String(num(d.ac) + 1); if (!r24 || !feats.some(function (x) { return x.indexOf('Fighting Style: Defense') === 0; })) feats.push('Fighting Style: Defense. +1 AC while wearing armor (already counted).'); }
    if (style === 'Archery') {
      for (var ai = 1; ai <= 3; ai++) { var an = d['attack_' + ai + '_name']; if (an && RULES.weapons[an] && RULES.weapons[an].r === 'Ranged') d['attack_' + ai + '_bonus'] = sgn(num(d['attack_' + ai + '_bonus']) + 2); }
      if (!r24 || !feats.some(function (x) { return x.indexOf('Fighting Style: Archery') === 0; })) feats.push('Fighting Style: Archery. +2 to attack rolls with ranged weapons (already counted).');
    }
    if (cls.n === 'Sorcerer') { d.ac = String(13 + mods.dex); var dr = qcPick(QC_DRAGONS); feats.push('Draconic Ancestry: ' + dr[0] + ' dragon (' + dr[1] + ' damage). Draconic Resilience: +1 HP per level (counted) and AC 13 + Dex while unarmored (counted).'); }
    if (cls.n === 'Monk') {
      var slot = 1; while (slot <= 3 && d['attack_' + slot + '_name']) slot++; if (slot > 3) slot = 3;
      var md = level >= 17 ? 10 : level >= 11 ? 8 : level >= 5 ? 6 : 4, um = Math.max(mods.str, mods.dex);
      d['attack_' + slot + '_name'] = 'Unarmed strike'; d['attack_' + slot + '_bonus'] = sgn(um + pb); d['attack_' + slot + '_damage'] = '1d' + md + (um ? (um > 0 ? '+' : '') + um : '') + ' bludgeoning';
      if (level >= 2) { var bonus = level >= 18 ? 30 : level >= 14 ? 25 : level >= 10 ? 20 : level >= 6 ? 15 : 10; d.speed = (num(d.speed) + bonus) + ((/^\s*\d+(.*)$/.exec(String(d.speed || '')) || ['', ' ft.'])[1] || ' ft.'); }
    }
    if (cls.n === 'Barbarian' && level >= 5) d.speed = (num(d.speed) + 10) + ((/^\s*\d+(.*)$/.exec(String(d.speed || '')) || ['', ' ft.'])[1] || ' ft.');
    var exN = (cls.n === 'Rogue' ? (level >= 6 ? 4 : 2) : cls.n === 'Bard' ? (level >= 10 ? 4 : level >= 3 ? 2 : 0) : 0);
    if (exN) {
      var prof = SKILLS.map(function (s) { return s[0]; }).filter(function (k) { return d['skill_' + k + '_p']; });
      var fav = cls.n === 'Rogue' ? ['stealth', 'perception', 'acrobatics', 'sleight_of_hand', 'investigation'] : ['persuasion', 'performance', 'deception', 'insight'];
      prof.sort(function (a, b) { var ia = fav.indexOf(a), ib = fav.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || rnd(3) - 2; });
      var ex = prof.slice(0, exN);
      ex.forEach(function (k) { d['skill_' + k + '_v'] = sgn(num(d['skill_' + k + '_v']) + pb); if (k === 'perception') d.passive_perception = String(num(d.passive_perception) + pb); });
      feats.push('Expertise: ' + ex.map(function (k) { return SKILLS.filter(function (s) { return s[0] === k; })[0][1]; }).join(', ') + (cls.n === 'Rogue' ? ' (double proficiency, counted).' : ' (double proficiency, counted).'));
    }
    if (cls.n === 'Ranger') {
      var en = level >= 14 ? 3 : level >= 6 ? 2 : 1, tr = level >= 10 ? 3 : level >= 6 ? 2 : 1;
      feats.push('Favored enemy: ' + ['Beasts', 'Undead', 'Giants'].slice(0, en).join(', ') + '. Favored terrain: ' + ['Forest', 'Mountain', 'Swamp'].slice(0, tr).join(', ') + '.');
    }
    if (cls.n === 'Warlock') {
      var invN = [0, 2, 2, 2, 3, 3, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7, 7, 8, 8, 8][level - 1], hasEB = (sp && sp.cantrips.indexOf('Eldritch Blast') >= 0);
      var inv = QC_INV.filter(function (x) { return hasEB || !/Blast|Spear/.test(x); }).slice(0, invN);
      if (level >= 3) feats.push('Pact Boon: Pact of the Chain (you can cast Find Familiar as a ritual; the familiar can be an imp, pseudodragon, quasit or sprite).');
      if (inv.length) feats.push('Eldritch Invocations: ' + inv.join(', ') + '.');
      for (var wi = 9; wi >= 1; wi--) if (d['slots_' + wi + '_total']) { feats.push('Pact Magic: ' + d['slots_' + wi + '_total'] + ' spell slot' + (+d['slots_' + wi + '_total'] > 1 ? 's' : '') + ' of level ' + wi + ', all regained on a short or long rest.'); break; }
    }
    if (cls.n === 'Sorcerer' && level >= 3) feats.push('Metamagic: ' + ['Quickened Spell', 'Twinned Spell', 'Subtle Spell', 'Careful Spell'].slice(0, level >= 17 ? 4 : level >= 10 ? 3 : 2).join(', ') + '.');
    if (cls.n === 'Druid' && level >= 2) feats.push('Druid Circle: Land (Forest). Circle spells are always prepared.');
    if (race.n === 'Dragonborn') { var dg = qcPick(QC_DRAGONS); feats.push('Draconic Ancestry: ' + dg[0] + ' dragon. Breath weapon: ' + (level >= 16 ? 5 : level >= 11 ? 4 : level >= 6 ? 3 : 2) + 'd6 ' + dg[1] + ', ' + dg[2] + ', DC ' + (8 + mods.con + pb) + ', once per short or long rest. Resistance to ' + dg[1] + ' damage.'); }
    if (BLD.sub === 'High Elf' && allSpells && allSpells.length) {
      var has = (d.cantrips || '').split('\n').map(spellKey);
      var wc = allSpells.filter(function (s) { return s.l === 0 && hasClass(s, 'Wizard') && has.indexOf(spellKey(s.n)) < 0; });
      if (wc.length) { var hc = qcPick(wc).n; d.cantrips = (d.cantrips ? d.cantrips + '\n' : '') + hc; feats.push('High Elf Cantrip: ' + hc + ' (Intelligence is the spellcasting ability for it).'); }
    }
    if (asiLog.length) feats.push('Ability score improvements (+2 total each): ' + asiLog.join('; ') + '.');
    qcResources(cls, level, mods, pb).forEach(function (x) { feats.push('At your level: ' + x); });
    d.features = feats.join('\n');
    d.alignment = BLD.align;
    var info = { name: d.name, race: d.race, cls: cls.n, level: level, scoresMethod: set.method, fin: fin, mods: mods, d: d };
    return info;
  } finally { BLD = saved; }
}
var QC_PROMISE = null;
function qcLoad() {
  if (!QC_PROMISE) QC_PROMISE = loadRules().then(function (R) { return spellList().then(function (sp) { return [R, sp]; }, function () { return [R, []]; }); }).catch(function (e) { QC_PROMISE = null; throw e; });
  return QC_PROMISE;
}
function quickCharacter() {
  qcLoad().catch(function () { /* handled on Go */ });
  var curRules = QC_LAST.ruleset === '2024' ? '2024' : '2014';
  var r24 = curRules === '2024';
  var lv = el('input', { type: 'text', inputmode: 'numeric', id: 'qc-level', class: 'qclevel', 'aria-label': 'Level, 1 to 20', maxlength: '2', autocomplete: 'off', enterkeyhint: 'go' });
  lv.value = String(QC_LAST.level);
  function setLv(n) { n = Math.max(1, Math.min(20, n)); lv.value = String(n); err.hidden = true; }
  var err = el('p', { class: 'pnote', id: 'qc-err', hidden: true });
  var goBtn = el('button', { class: 'btn', id: 'qc-go', text: 'Generate', onclick: function () {
    var n = parseInt(lv.value, 10);
    if (!isFinite(n) || n < 1 || n > 20) { err.textContent = 'Pick a level from 1 to 20.'; err.hidden = false; return; }
    QC_LAST.level = n; QC_LAST.ruleset = curRules;
    var qo = { level: n, race: race.value, cls: cls.value, bg: bgSel.value, scores: scores.value, ruleset: curRules };
    goBtn.disabled = true; goBtn.textContent = 'Generating\u2026';
    qcLoad().then(function (x) { quickPreview(x[0], x[1], qo); })
      .catch(function () { goBtn.disabled = false; goBtn.textContent = 'Generate'; err.textContent = 'Could not load the rules data. Check your connection and try again.'; err.hidden = false; });
  } });
  lv.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); goBtn.click(); } });
  var race = sel('qc-race', [['', r24 ? 'Any species' : 'Any race']].concat(QC_RACES.map(function (x) { return [x, x]; })), '', null, r24 ? 'Species' : 'Race');
  var cls = sel('qc-class', [['', 'Any class']].concat(QC_CLASSES.map(function (x) { return [x, x]; })), '', null, 'Class');
  var bgList = (r24 && rules24()) ? rules24().backgrounds : PHB_BACKGROUNDS;
  var bgSel = sel('qc-bg', [['', 'Any background']].concat(bgList.map(function (x) { return [x.n, x.n]; })), '', null, 'Background');
  var scores = sel('qc-scores', [['mix', 'Random (standard array or 4d6)'], ['array', 'Standard array'], ['roll', 'Roll 4d6, drop lowest']], 'mix', null, 'Ability scores');
  openModal('Quick character', [
    rulesetSwitchEl('qc-rules', curRules, function (m) { QC_LAST.ruleset = m; quickCharacter(); }),
    el('p', { class: 'mmsg', text: 'Pick a level and go. You get a complete, ready-to-play character from the free SRD rules: ' + (r24 ? 'species, class, 2024 background, origin feat, stats, gear and spells.' : 'race, class, background, stats, gear and spells.') }),
    el('div', { class: 'qcrow' }, [
      el('button', { type: 'button', class: 'sgn qcstep', id: 'qc-minus', 'aria-label': 'Lower level', text: '\u2212', onclick: function () { setLv((parseInt(lv.value, 10) || 1) - 1); } }),
      el('label', { class: 'qclab' }, [el('span', { class: 'lbl', text: 'Level' }), lv]),
      el('button', { type: 'button', class: 'sgn qcstep', id: 'qc-plus', 'aria-label': 'Raise level', text: '+', onclick: function () { setLv((parseInt(lv.value, 10) || 0) + 1); } })]),
    err,
    el('details', { class: 'chelp qcopts', id: 'qc-opts' }, [el('summary', { text: 'Options (optional)' }), fl(r24 ? 'Species' : 'Race', race), fl('Class', cls), fl('Background', bgSel), fl('Ability scores', scores)]),
    goBtn,
    el('button', { class: 'btn alt', id: 'qc-cancel', text: 'Cancel', onclick: closeModal })]);
  lv.select();
}
function quickPreview(R, sp, o) {
  var info;
  try { info = qcGenerate(R, sp, o.level, { race: o.race, cls: o.cls, bg: o.bg, scores: o.scores, ruleset: o.ruleset }); }
  catch (e) { toast('Could not generate a character. Try again.', 4000); closeModal(); return; }
  var d = info.d, abil = ABIL.map(function (a) { return a[1] + ' ' + info.fin[a[0]] + ' (' + sgn(info.mods[a[0]]) + ')'; }).join('   ');
  var sk = SKILLS.filter(function (s) { return d['skill_' + s[0] + '_p']; }).map(function (s) { return s[1]; }).join(', ');
  var slots = qcHeader(d);
  openModal(info.name, [
    el('p', { class: 'mmsg', id: 'qc-sum-head' }, [el('b', { text: 'Level ' + info.level + ' ' + d.race + ' ' + info.cls + (/\(/.test(d.class_level) ? ' ' + /\(.*\)/.exec(d.class_level)[0] : '') }), o.ruleset === '2024' ? el('span', { class: 'badge ruleset2024', text: '2024' }) : null]),
    el('p', { class: 'cnote', id: 'qc-sum-vitals', text: 'HP ' + d.hp_max + '   AC ' + d.ac + '   Speed ' + d.speed + '   Proficiency ' + d.prof_bonus + '   Initiative ' + d.initiative }),
    el('p', { class: 'cnote', id: 'qc-sum-abil', text: abil }),
    sk ? el('p', { class: 'cnote', text: 'Skills: ' + sk }) : null,
    slots ? el('p', { class: 'cnote', id: 'qc-sum-slots', text: 'Spell slots: ' + slots }) : null,
    el('p', { class: 'phint', text: 'Scores: ' + info.scoresMethod + (o.ruleset === '2024' ? ' with 2024 background bonuses' : ' with racial bonuses') + (info.level >= 4 ? ' and ability score improvements' : '') + '. Everything can be edited on the sheet afterwards.' }),
    el('button', { class: 'btn', id: 'qc-save', text: 'Open character', onclick: function () {
      var s = createSheet('character'); if (!s) return;
      if (o.ruleset === '2024') s.ruleset = '2024';
      s.data = cleanData(d); touch(s);
      closeModal(); toast('Ready to play!', 3500); go('#/sheet/' + s.id);
    } }),
    el('button', { class: 'btn alt', id: 'qc-reroll', text: '\uD83C\uDFB2 Reroll', onclick: function () { quickPreview(R, sp, o); } }),
    el('button', { class: 'btn alt', id: 'qc-back', text: '\u2039 Change level', onclick: quickCharacter })]);
}

/* 2014 rules only (Kyle): 2014 PHB Find Familiar list and Pact of the Chain forms, 2014 Monster Manual stat blocks. Never 2024/2025 versions. */

/* =====================================================================
   v32: New familiar chooser (Blank / Step by step / Quick familiar), familiar Type combo with
   stat fill, Spirit drop-down, familiar wizard and quick familiar. Uses the existing Builder and
   Quick character switches, like "New character". */
// 2014 rules only: forms from the 2014 Player's Handbook (Find Familiar, Pact of the Chain) with 2014 Monster Manual stat blocks. No 2024 PHB / 2025 MM content.
var FAM_FORMS = [
  { k: 'bat', n: 'Bat', size: 'Tiny', ac: '12', hp: '1', hpf: '1d4 - 1', speed: '5 ft., fly 30 ft.', ab: [2, 15, 8, 2, 12, 4], skills: '', senses: 'Blindsight 60 ft., passive Perception 11', languages: '\u2014', cr: '0',
    traits: ['Echolocation: blindsight does not work while deafened.', 'Keen Hearing: advantage on hearing-based Perception checks.'] },
  { k: 'cat', n: 'Cat', size: 'Tiny', ac: '12', hp: '2', hpf: '1d4', speed: '40 ft., climb 30 ft.', ab: [3, 15, 10, 3, 12, 7], skills: 'Perception +3, Stealth +4', senses: 'Passive Perception 13', languages: '\u2014', cr: '0',
    traits: ['Keen Smell: advantage on smell-based Perception checks.'] },
  { k: 'crab', n: 'Crab', size: 'Tiny', ac: '11', hp: '2', hpf: '1d4', speed: '20 ft., swim 20 ft.', ab: [2, 11, 10, 1, 8, 2], skills: 'Stealth +2', senses: 'Blindsight 30 ft., passive Perception 9', languages: '\u2014', cr: '0',
    traits: ['Amphibious: can breathe air and water.'] },
  { k: 'frog', n: 'Frog (toad)', size: 'Tiny', ac: '11', hp: '1', hpf: '1d4 - 1', speed: '20 ft., swim 20 ft.', ab: [1, 13, 8, 1, 8, 3], skills: 'Perception +1, Stealth +3', senses: 'Darkvision 30 ft., passive Perception 11', languages: '\u2014', cr: '0',
    traits: ['Amphibious: can breathe air and water.', 'Standing Leap: long jump up to 10 ft., high jump up to 5 ft., no running start needed.'] },
  { k: 'hawk', n: 'Hawk', size: 'Tiny', ac: '13', hp: '1', hpf: '1d4 - 1', speed: '10 ft., fly 60 ft.', ab: [5, 16, 8, 2, 14, 6], skills: 'Perception +4', senses: 'Passive Perception 14', languages: '\u2014', cr: '0',
    traits: ['Keen Sight: advantage on sight-based Perception checks.'] },
  { k: 'lizard', n: 'Lizard', size: 'Tiny', ac: '10', hp: '2', hpf: '1d4', speed: '20 ft., climb 20 ft.', ab: [2, 11, 10, 1, 8, 3], skills: '', senses: 'Darkvision 30 ft., passive Perception 9', languages: '\u2014', cr: '0', traits: [] },
  { k: 'octopus', n: 'Octopus', size: 'Small', ac: '12', hp: '3', hpf: '1d6', speed: '5 ft., swim 30 ft.', ab: [4, 15, 11, 3, 10, 4], skills: 'Perception +2, Stealth +4', senses: 'Darkvision 30 ft., passive Perception 12', languages: '\u2014', cr: '0',
    traits: ['Hold Breath: can hold its breath for 30 minutes out of water.', 'Underwater Camouflage: advantage on Stealth checks while underwater.', 'Water Breathing: can breathe only underwater.'],
    actions: ['Ink Cloud (recharge 6): while underwater, releases ink in a 5-ft. radius; the area is heavily obscured for 1 minute, then the octopus can Dash as a bonus action.'] },
  { k: 'owl', n: 'Owl', size: 'Tiny', ac: '11', hp: '1', hpf: '1d4 - 1', speed: '5 ft., fly 60 ft.', ab: [3, 13, 8, 2, 12, 7], skills: 'Perception +3, Stealth +3', senses: 'Darkvision 120 ft., passive Perception 13', languages: '\u2014', cr: '0',
    traits: ['Flyby: flying away does not provoke opportunity attacks.', 'Keen Hearing and Sight: advantage on hearing- and sight-based Perception checks.'] },
  { k: 'snake', n: 'Poisonous snake', size: 'Tiny', ac: '13', hp: '2', hpf: '1d4', speed: '30 ft., swim 30 ft.', ab: [2, 16, 11, 1, 10, 3], skills: '', senses: 'Blindsight 10 ft., passive Perception 10', languages: '\u2014', cr: '1/8',
    actions: ['Bite: +5 to hit, reach 5 ft.; 1 piercing damage, plus 5 (2d4) poison damage (DC 10 Constitution save for half).'] },
  { k: 'quipper', n: 'Fish (quipper)', size: 'Tiny', ac: '13', hp: '1', hpf: '1d4 - 1', speed: '0 ft., swim 40 ft.', ab: [2, 16, 9, 1, 7, 2], skills: '', senses: 'Darkvision 60 ft., passive Perception 8', languages: '\u2014', cr: '0',
    traits: ['Blood Frenzy: advantage on attacks against creatures that do not have all their hit points.', 'Water Breathing: can breathe only underwater.'] },
  { k: 'rat', n: 'Rat', size: 'Tiny', ac: '10', hp: '1', hpf: '1d4 - 1', speed: '20 ft.', ab: [2, 11, 9, 2, 10, 4], skills: '', senses: 'Darkvision 30 ft., passive Perception 10', languages: '\u2014', cr: '0',
    traits: ['Keen Smell: advantage on smell-based Perception checks.'] },
  { k: 'raven', n: 'Raven', size: 'Tiny', ac: '12', hp: '1', hpf: '1d4 - 1', speed: '10 ft., fly 50 ft.', ab: [2, 14, 8, 2, 12, 6], skills: 'Perception +3', senses: 'Passive Perception 13', languages: '\u2014', cr: '0',
    traits: ['Mimicry: can mimic simple sounds it has heard; a listener can tell it is mimicry with a DC 10 Insight check.'] },
  { k: 'seahorse', n: 'Sea horse', size: 'Tiny', ac: '11', hp: '1', hpf: '1d4 - 1', speed: '0 ft., swim 20 ft.', ab: [1, 12, 8, 1, 10, 2], skills: '', senses: 'Passive Perception 10', languages: '\u2014', cr: '0',
    traits: ['Water Breathing: can breathe only underwater.'] },
  { k: 'spider', n: 'Spider', size: 'Tiny', ac: '12', hp: '1', hpf: '1d4 - 1', speed: '20 ft., climb 20 ft.', ab: [2, 14, 8, 1, 10, 2], skills: 'Stealth +4', senses: 'Darkvision 30 ft., passive Perception 12', languages: '\u2014', cr: '0',
    traits: ['Spider Climb: can climb difficult surfaces, including ceilings, without a check.', 'Web Sense: while touching a web, knows the exact location of anything else touching it.', 'Web Walker: ignores movement restrictions from webs.'] },
  { k: 'weasel', n: 'Weasel', size: 'Tiny', ac: '13', hp: '1', hpf: '1d4 - 1', speed: '30 ft.', ab: [3, 16, 8, 2, 12, 3], skills: 'Perception +3, Stealth +5', senses: 'Passive Perception 13', languages: '\u2014', cr: '0',
    traits: ['Keen Hearing and Smell: advantage on hearing- and smell-based Perception checks.'] },
  { k: 'imp', n: 'Imp', pact: true, size: 'Tiny', ac: '13', hp: '10', hpf: '3d4 + 3', speed: '20 ft., fly 40 ft.', ab: [6, 17, 13, 11, 12, 14], skills: 'Deception +4, Insight +3, Persuasion +4, Stealth +5', senses: 'Darkvision 120 ft., passive Perception 11', languages: 'Infernal, Common', cr: '1',
    traits: ['Shapechanger: can turn into a rat, raven or spider, or back to its true form.', "Devil's Sight: magical darkness does not block its darkvision.", 'Magic Resistance: advantage on saves against spells and magical effects.'],
    actions: ['Sting: +5 to hit, reach 5 ft.; 5 (1d4 + 3) piercing damage plus 10 (3d6) poison damage (DC 11 Constitution save for half).', 'Invisibility: turns invisible until it attacks or loses concentration.'] },
  { k: 'pseudodragon', n: 'Pseudodragon', pact: true, size: 'Tiny', ac: '13', hp: '7', hpf: '2d4 + 2', speed: '15 ft., fly 60 ft.', ab: [6, 15, 13, 10, 12, 10], skills: 'Perception +3, Stealth +4', senses: 'Blindsight 10 ft., Darkvision 60 ft., passive Perception 13', languages: 'Understands Common and Draconic but cannot speak', cr: '1/4',
    traits: ['Keen Senses: advantage on sight-, hearing- and smell-based Perception checks.', 'Magic Resistance: advantage on saves against spells and magical effects.', 'Limited Telepathy: can share simple ideas, emotions and images with a creature within 100 ft.'],
    actions: ['Bite: +4 to hit, reach 5 ft.; 4 (1d4 + 2) piercing damage.', 'Sting: +4 to hit, reach 5 ft.; 4 (1d4 + 2) piercing damage; DC 11 Constitution save or poisoned for 1 hour (fail by 5 or more: unconscious, wakes if damaged or shaken).'] },
  { k: 'quasit', n: 'Quasit', pact: true, size: 'Tiny', ac: '13', hp: '7', hpf: '3d4', speed: '40 ft.', ab: [5, 17, 10, 7, 10, 10], skills: 'Stealth +5', senses: 'Darkvision 120 ft., passive Perception 10', languages: 'Abyssal, Common', cr: '1',
    traits: ['Shapechanger: can turn into a bat, centipede or toad, or back to its true form.', 'Magic Resistance: advantage on saves against spells and magical effects.'],
    actions: ['Claw: +4 to hit, reach 5 ft.; 5 (1d4 + 3) piercing damage; DC 10 Constitution save or poisoned for 1 minute.', 'Scare (1/day): one creature within 20 ft. makes a DC 10 Wisdom save or is frightened for 1 minute.', 'Invisibility: turns invisible until it attacks or loses concentration.'] },
  { k: 'sprite', n: 'Sprite', pact: true, size: 'Tiny', ac: '15', hp: '2', hpf: '1d4', speed: '10 ft., fly 40 ft.', ab: [3, 18, 10, 14, 13, 11], skills: 'Perception +3, Stealth +8', senses: 'Passive Perception 13', languages: 'Common, Elvish, Sylvan', cr: '1/4',
    traits: ['Heart Sight: touch a creature to learn its emotional state; DC 10 Charisma save or know its alignment and learn its emotional state; celestials, fiends and undead automatically fail.'],
    actions: ['Longsword: +2 to hit, reach 5 ft.; 1 slashing damage.', 'Shortbow: +6 to hit, range 40/160 ft.; 1 piercing damage; DC 10 Constitution save or poisoned for 1 minute (fail by 5 or more: unconscious, wakes if damaged or shaken).', 'Invisibility: turns invisible until it attacks or loses concentration.'] }
];

// 2014 rules only: Homunculus, 2014 Monster Manual (construct; the 2014 MM says a homunculus can be a familiar). No 2024 PHB / 2025 MM content.
var FAM_HOMUNCULUS = { k: 'homunculus', n: 'Homunculus', dmok: true, size: 'Tiny', ac: '13', hp: '5', hpf: '2d4', speed: '20 ft., fly 40 ft.', ab: [4, 15, 11, 10, 10, 7], skills: '', senses: 'Darkvision 60 ft., passive Perception 10', languages: "Understands the languages of its creator but can't speak", cr: '0',
  traits: ['Telepathic Bond: while on the same plane as its master, shares what it senses and communicates telepathically.'],
  actions: ["Bite: +4 to hit, reach 5 ft.; 1 piercing damage; DC 10 Constitution save or poisoned for 1 minute (fail by 5 or more: poisoned for 5 (1d10) minutes and unconscious while poisoned)."] };
// 2014 rules only: the other beasts of the 2014 Monster Manual (SRD 5.1 list), mechanics only. Shown only on the blank familiar sheet ("Other animals"). No 2024 PHB / 2025 MM content.
var FAM_OTHER = [
  { k: 'ape', n: 'Ape', other: true, size: 'Medium', ac: '12', hp: '19', hpf: '3d8 + 6', speed: '30 ft., climb 30 ft.', ab: [16, 14, 14, 6, 12, 7], skills: 'Athletics +5, Perception +3', senses: 'passive Perception 13', languages: '—', cr: '1/2',
    actions: ['Multiattack: two fist attacks.', 'Fist: +5 to hit, reach 5 ft.; 6 (1d6 + 3) bludgeoning damage.', 'Rock: +5 to hit, range 25/50 ft.; 6 (1d6 + 3) bludgeoning damage.'] },
  { k: 'axe-beak', n: 'Axe Beak', other: true, size: 'Large', ac: '11', hp: '19', hpf: '3d10 + 3', speed: '50 ft.', ab: [14, 12, 12, 2, 10, 5], skills: '', senses: 'passive Perception 10', languages: '—', cr: '1/4',
    actions: ['Beak: +4 to hit, reach 5 ft.; 6 (1d8 + 2) slashing damage.'] },
  { k: 'baboon', n: 'Baboon', other: true, size: 'Small', ac: '12', hp: '3', hpf: '1d6', speed: '30 ft., climb 30 ft.', ab: [8, 14, 11, 4, 12, 6], skills: '', senses: 'passive Perception 11', languages: '—', cr: '0',
    traits: ['Pack Tactics: advantage on attacks while an ally is within 5 ft. of the target.'],
    actions: ['Bite: +1 to hit, reach 5 ft.; 1 (1d4 - 1) piercing damage.'] },
  { k: 'badger', n: 'Badger', other: true, size: 'Tiny', ac: '10', hp: '3', hpf: '1d4 + 1', speed: '20 ft., burrow 5 ft.', ab: [4, 11, 12, 2, 12, 5], skills: '', senses: 'Darkvision 30 ft., passive Perception 11', languages: '—', cr: '0',
    traits: ['Keen Smell: advantage on smell-based Perception checks.'],
    actions: ['Bite: +2 to hit, reach 5 ft.; 1 piercing damage.'] },
  { k: 'black-bear', n: 'Black Bear', other: true, size: 'Medium', ac: '11', hp: '19', hpf: '3d8 + 6', speed: '40 ft., climb 30 ft.', ab: [15, 10, 14, 2, 12, 7], skills: '', senses: 'passive Perception 13', languages: '—', cr: '1/2',
    traits: ['Keen Smell: advantage on smell-based Perception checks.'],
    actions: ['Multiattack: two attacks: one with its bite and one with its claws.', 'Bite: +3 to hit, reach 5 ft.; 5 (1d6 + 2) piercing damage.', 'Claws: +3 to hit, reach 5 ft.; 7 (2d4 + 2) slashing damage.'] },
  { k: 'blood-hawk', n: 'Blood Hawk', other: true, size: 'Small', ac: '12', hp: '7', hpf: '2d6', speed: '10 ft., fly 60 ft.', ab: [6, 14, 10, 3, 14, 5], skills: 'Perception +4', senses: 'passive Perception 14', languages: '—', cr: '1/8',
    traits: ['Keen Sight: advantage on sight-based Perception checks.', 'Pack Tactics: advantage on attacks while an ally is within 5 ft. of the target.'],
    actions: ['Beak: +4 to hit, reach 5 ft.; 4 (1d4 + 2) piercing damage.'] },
  { k: 'boar', n: 'Boar', other: true, size: 'Medium', ac: '11', hp: '11', hpf: '2d8 + 2', speed: '40 ft.', ab: [13, 11, 12, 2, 9, 5], skills: '', senses: 'passive Perception 9', languages: '—', cr: '1/4',
    traits: ['Charge: after moving 20 ft. straight toward a target and hitting with a melee attack, the target takes an extra 3 (1d6) slashing damage and, if it is a creature, makes a DC 11 Strength save or falls prone.', 'Relentless (recharge after a short or long rest): when reduced to 0 HP by damage of 7 or less, drops to 1 HP instead.'],
    actions: ['Tusk: +3 to hit, reach 5 ft.; 4 (1d6 + 1) slashing damage.'] },
  { k: 'brown-bear', n: 'Brown Bear', other: true, size: 'Large', ac: '11', hp: '34', hpf: '4d10 + 12', speed: '40 ft., climb 30 ft.', ab: [19, 10, 16, 2, 13, 7], skills: 'Perception +3', senses: 'passive Perception 13', languages: '—', cr: '1',
    traits: ['Keen Smell: advantage on smell-based Perception checks.'],
    actions: ['Multiattack: two attacks: one with its bite and one with its claws.', 'Bite: +5 to hit, reach 5 ft.; 8 (1d8 + 4) piercing damage.', 'Claws: +5 to hit, reach 5 ft.; 11 (2d6 + 4) slashing damage.'] },
  { k: 'camel', n: 'Camel', other: true, size: 'Large', ac: '9', hp: '15', hpf: '2d10 + 4', speed: '50 ft.', ab: [16, 8, 14, 2, 8, 5], skills: '', senses: 'passive Perception 9', languages: '—', cr: '1/8',
    actions: ['Bite: +5 to hit, reach 5 ft.; 2 (1d4) bludgeoning damage.'] },
  { k: 'constrictor-snake', n: 'Constrictor Snake', other: true, size: 'Large', ac: '12', hp: '13', hpf: '2d10 + 2', speed: '30 ft., swim 30 ft.', ab: [15, 14, 12, 1, 10, 3], skills: '', senses: 'Blindsight 10 ft., passive Perception 10', languages: '—', cr: '1/4',
    actions: ['Bite: +4 to hit, reach 5 ft.; 5 (1d6 + 2) piercing damage.', 'Constrict: +4 to hit, reach 5 ft.; 6 (1d8 + 2) bludgeoning damage.'] },
  { k: 'crocodile', n: 'Crocodile', other: true, size: 'Large', ac: '12', hp: '19', hpf: '3d10 + 3', speed: '20 ft., swim 20 ft.', ab: [15, 10, 13, 2, 10, 5], skills: 'Stealth +2', senses: 'passive Perception 10', languages: '—', cr: '1/2',
    traits: ['Hold Breath: can hold its breath for 15 minutes.'],
    actions: ['Bite: +4 to hit, reach 5 ft.; 7 (1d10 + 2) piercing damage.'] },
  { k: 'deer', n: 'Deer', other: true, size: 'Medium', ac: '13', hp: '4', hpf: '1d8', speed: '50 ft.', ab: [11, 16, 11, 2, 14, 5], skills: '', senses: 'passive Perception 12', languages: '—', cr: '0',
    actions: ['Bite: +2 to hit, reach 5 ft.; 2 (1d4) piercing damage.'] },
  { k: 'dire-wolf', n: 'Dire Wolf', other: true, size: 'Large', ac: '14', hp: '37', hpf: '5d10 + 10', speed: '50 ft.', ab: [17, 15, 15, 3, 12, 7], skills: 'Perception +3, Stealth +4', senses: 'passive Perception 13', languages: '—', cr: '1',
    traits: ['Keen Hearing and Smell: advantage on hearing- and smell-based Perception checks.', 'Pack Tactics: advantage on attacks while an ally is within 5 ft. of the target.'],
    actions: ['Bite: +5 to hit, reach 5 ft.; 10 (2d6 + 3) piercing damage; DC 13 Strength save or knocked prone.'] },
  { k: 'draft-horse', n: 'Draft Horse', other: true, size: 'Large', ac: '10', hp: '19', hpf: '3d10 + 3', speed: '40 ft.', ab: [18, 10, 12, 2, 11, 7], skills: '', senses: 'passive Perception 10', languages: '—', cr: '1/4',
    actions: ['Hooves: +6 to hit, reach 5 ft.; 9 (2d4 + 4) bludgeoning damage.'] },
  { k: 'eagle', n: 'Eagle', other: true, size: 'Small', ac: '12', hp: '3', hpf: '1d6', speed: '10 ft., fly 60 ft.', ab: [6, 15, 10, 2, 14, 7], skills: 'Perception +4', senses: 'passive Perception 14', languages: '—', cr: '0',
    traits: ['Keen Sight: advantage on sight-based Perception checks.'],
    actions: ['Talons: +4 to hit, reach 5 ft.; 4 (1d4 + 2) slashing damage.'] },
  { k: 'elephant', n: 'Elephant', other: true, size: 'Huge', ac: '12', hp: '76', hpf: '8d12 + 24', speed: '40 ft.', ab: [22, 9, 17, 3, 11, 6], skills: '', senses: 'passive Perception 10', languages: '—', cr: '4',
    traits: ['Trampling Charge: after moving 20 ft. straight toward a creature and hitting with a melee attack, DC 12 Strength save or knocked prone, then a bonus-action attack against the prone creature.'],
    actions: ['Gore: +8 to hit, reach 5 ft.; 19 (3d8 + 6) piercing damage.', 'Stomp: +8 to hit, reach 5 ft.; 22 (3d10 + 6) bludgeoning damage.'] },
  { k: 'elk', n: 'Elk', other: true, size: 'Large', ac: '10', hp: '13', hpf: '2d10 + 2', speed: '50 ft.', ab: [16, 10, 12, 2, 10, 6], skills: '', senses: 'passive Perception 10', languages: '—', cr: '1/4',
    traits: ['Charge: after moving 20 ft. straight toward a target and hitting with a melee attack, the target takes an extra 7 (2d6) damage and, if it is a creature, makes a DC 13 Strength save or falls prone.'],
    actions: ['Ram: +5 to hit, reach 5 ft.; 6 (1d6 + 3) bludgeoning damage.', 'Hooves: +5 to hit, reach 5 ft.; 8 (2d4 + 3) bludgeoning damage.'] },
  { k: 'flying-snake', n: 'Flying Snake', other: true, size: 'Tiny', ac: '14', hp: '5', hpf: '2d4', speed: '30 ft., fly 60 ft., swim 30 ft.', ab: [4, 18, 11, 2, 12, 5], skills: '', senses: 'Blindsight 10 ft., passive Perception 11', languages: '—', cr: '1/8',
    traits: ['Flyby: flying away does not provoke opportunity attacks.'],
    actions: ['Bite: +6 to hit, reach 5 ft.; 1 piercing damage plus 7 (3d4) poison damage.'] },
  { k: 'giant-ape', n: 'Giant Ape', other: true, size: 'Huge', ac: '12', hp: '157', hpf: '15d12 + 60', speed: '40 ft., climb 40 ft.', ab: [23, 14, 18, 7, 12, 7], skills: 'Athletics +9, Perception +4', senses: 'passive Perception 14', languages: '—', cr: '7',
    actions: ['Multiattack: two fist attacks.', 'Fist: +9 to hit, reach 10 ft.; 22 (3d10 + 6) bludgeoning damage.', 'Rock: +9 to hit, range 50/100 ft.; 30 (7d6 + 6) bludgeoning damage.'] },
  { k: 'giant-badger', n: 'Giant Badger', other: true, size: 'Medium', ac: '10', hp: '13', hpf: '2d8 + 4', speed: '30 ft., burrow 10 ft.', ab: [13, 10, 15, 2, 12, 5], skills: '', senses: 'Darkvision 30 ft., passive Perception 11', languages: '—', cr: '1/4',
    traits: ['Keen Smell: advantage on smell-based Perception checks.'],
    actions: ['Multiattack: two attacks: one with its bite and one with its claws.', 'Bite: +3 to hit, reach 5 ft.; 4 (1d6 + 1) piercing damage.', 'Claws: +3 to hit, reach 5 ft.; 6 (2d4 + 1) slashing damage.'] },
  { k: 'giant-bat', n: 'Giant Bat', other: true, size: 'Large', ac: '13', hp: '22', hpf: '4d10', speed: '10 ft., fly 60 ft.', ab: [15, 16, 11, 2, 12, 6], skills: '', senses: 'Blindsight 60 ft., passive Perception 11', languages: '—', cr: '1/4',
    traits: ['Echolocation: blindsight does not work while deafened.', 'Keen Hearing: advantage on hearing-based Perception checks.'],
    actions: ['Bite: +4 to hit, reach 5 ft.; 5 (1d6 + 2) piercing damage.'] },
  { k: 'giant-boar', n: 'Giant Boar', other: true, size: 'Large', ac: '12', hp: '42', hpf: '5d10 + 15', speed: '40 ft.', ab: [17, 10, 16, 2, 7, 5], skills: '', senses: 'passive Perception 8', languages: '—', cr: '2',
    traits: ['Charge: after moving 20 ft. straight toward a target and hitting with a melee attack, the target takes an extra 7 (2d6) slashing damage and, if it is a creature, makes a DC 13 Strength save or falls prone.', 'Relentless (recharge after a short or long rest): when reduced to 0 HP by damage of 10 or less, drops to 1 HP instead.'],
    actions: ['Tusk: +5 to hit, reach 5 ft.; 10 (2d6 + 3) slashing damage.'] },
  { k: 'giant-centipede', n: 'Giant Centipede', other: true, size: 'Small', ac: '13', hp: '4', hpf: '1d6 + 1', speed: '30 ft., climb 30 ft.', ab: [5, 14, 12, 1, 7, 3], skills: '', senses: 'Blindsight 30 ft., passive Perception 8', languages: '—', cr: '1/4',
    actions: ['Bite: +4 to hit, reach 5 ft.; 4 (1d4 + 2) piercing damage; DC 11 Constitution save or poisoned'] },
  { k: 'giant-constrictor-snake', n: 'Giant Constrictor Snake', other: true, size: 'Huge', ac: '12', hp: '60', hpf: '8d12 + 8', speed: '30 ft., swim 30 ft.', ab: [19, 14, 12, 1, 10, 3], skills: 'Perception +2', senses: 'Blindsight 10 ft., passive Perception 12', languages: '—', cr: '2',
    actions: ['Bite: +6 to hit, reach 10 ft.; 11 (2d6 + 4) piercing damage.', 'Constrict: +6 to hit, reach 5 ft.; 13 (2d8 + 4) bludgeoning damage.'] },
  { k: 'giant-crab', n: 'Giant Crab', other: true, size: 'Medium', ac: '15', hp: '13', hpf: '3d8', speed: '30 ft., swim 30 ft.', ab: [13, 15, 11, 1, 9, 3], skills: 'Stealth +4', senses: 'Blindsight 30 ft., passive Perception 9', languages: '—', cr: '1/8',
    traits: ['Amphibious: can breathe air and water.'],
    actions: ['Claw: +3 to hit, reach 5 ft.; 4 (1d6 + 1) bludgeoning damage.'] },
  { k: 'giant-crocodile', n: 'Giant Crocodile', other: true, size: 'Huge', ac: '14', hp: '85', hpf: '9d12 + 27', speed: '30 ft., swim 50 ft.', ab: [21, 9, 17, 2, 10, 7], skills: 'Stealth +5', senses: 'passive Perception 10', languages: '—', cr: '5',
    traits: ['Hold Breath: can hold its breath for 30 minutes.'],
    actions: ['Multiattack: two attacks: one with its bite and one with its tail.', 'Bite: +8 to hit, reach 5 ft.; 21 (3d10 + 5) piercing damage.', 'Tail: +8 to hit, reach 10 ft.; 14 (2d8 + 5) bludgeoning damage; DC 16 Strength save or knocked prone.'] },
  { k: 'giant-eagle', n: 'Giant Eagle', other: true, size: 'Large', ac: '13', hp: '26', hpf: '4d10 + 4', speed: '10 ft., fly 80 ft.', ab: [16, 17, 13, 8, 14, 10], skills: 'Perception +4', senses: 'passive Perception 14', languages: "Giant Eagle, understands Common and Auran but can't speak", cr: '1',
    traits: ['Keen Sight: advantage on sight-based Perception checks.'],
    actions: ['Multiattack: two attacks: one with its beak and one with its talons.', 'Beak: +5 to hit, reach 5 ft.; 6 (1d6 + 3) piercing damage.', 'Talons: +5 to hit, reach 5 ft.; 10 (2d6 + 3) slashing damage.'] },
  { k: 'giant-elk', n: 'Giant Elk', other: true, size: 'Huge', ac: '14', hp: '42', hpf: '5d12 + 10', speed: '60 ft.', ab: [19, 16, 14, 7, 14, 10], skills: 'Perception +4', senses: 'passive Perception 14', languages: "Giant Elk, understands Common, Elvish, and Sylvan but can't speak", cr: '2',
    traits: ['Charge: after moving 20 ft. straight toward a target and hitting with a melee attack, the target takes an extra 7 (2d6) damage and, if it is a creature, makes a DC 14 Strength save or falls prone.'],
    actions: ['Ram: +6 to hit, reach 10 ft.; 11 (2d6 + 4) bludgeoning damage.', 'Hooves: +6 to hit, reach 5 ft.; 22 (4d8 + 4) bludgeoning damage.'] },
  { k: 'giant-fire-beetle', n: 'Giant Fire Beetle', other: true, size: 'Small', ac: '13', hp: '4', hpf: '1d6 + 1', speed: '30 ft.', ab: [8, 10, 12, 1, 7, 3], skills: '', senses: 'Blindsight 30 ft., passive Perception 8', languages: '—', cr: '0',
    traits: ['Illumination: sheds bright light in a 10 ft. radius and dim light for 10 ft. more.'],
    actions: ['Bite: +1 to hit, reach 5 ft.; 2 (1d6 - 1) slashing damage.'] },
  { k: 'giant-frog', n: 'Giant Frog', other: true, size: 'Medium', ac: '11', hp: '18', hpf: '4d8', speed: '30 ft., swim 30 ft.', ab: [12, 13, 11, 2, 10, 3], skills: 'Perception +2, Stealth +3', senses: 'Darkvision 30 ft., passive Perception 12', languages: '—', cr: '1/4',
    traits: ['Amphibious: can breathe air and water.', 'Standing Leap: long jump up to 20 ft., high jump up to 10 ft., no running start needed.'],
    actions: ['Bite: +3 to hit, reach 5 ft.; 4 (1d6 + 1) piercing damage.', 'Swallow: bites a grappled target of the right size; on a hit it is swallowed (blinded and restrained).'] },
  { k: 'giant-goat', n: 'Giant Goat', other: true, size: 'Large', ac: '11', hp: '19', hpf: '3d10 + 3', speed: '40 ft.', ab: [17, 11, 12, 3, 12, 6], skills: '', senses: 'passive Perception 11', languages: '—', cr: '1/2',
    traits: ['Charge: after moving 20 ft. straight toward a target and hitting with a melee attack, the target takes an extra 5 (2d4) bludgeoning damage and, if it is a creature, makes a DC 13 Strength save or falls prone.', 'Sure-Footed: advantage on Strength and Dexterity saves against being knocked prone.'],
    actions: ['Ram: +5 to hit, reach 5 ft.; 8 (2d4 + 3) bludgeoning damage.'] },
  { k: 'giant-hyena', n: 'Giant Hyena', other: true, size: 'Large', ac: '12', hp: '45', hpf: '6d10 + 12', speed: '50 ft.', ab: [16, 14, 14, 2, 12, 7], skills: 'Perception +3', senses: 'passive Perception 13', languages: '—', cr: '1',
    traits: ['Rampage: bonus-action move up to half its speed and a bite after reducing a creature to 0 HP.'],
    actions: ['Bite: +5 to hit, reach 5 ft.; 10 (2d6 + 3) piercing damage.'] },
  { k: 'giant-lizard', n: 'Giant Lizard', other: true, size: 'Large', ac: '12', hp: '19', hpf: '3d10 + 3', speed: '30 ft., climb 30 ft.', ab: [15, 12, 13, 2, 10, 5], skills: '', senses: 'Darkvision 30 ft., passive Perception 10', languages: '—', cr: '1/4',
    actions: ['Bite: +4 to hit, reach 5 ft.; 6 (1d8 + 2) piercing damage.'] },
  { k: 'giant-octopus', n: 'Giant Octopus', other: true, size: 'Large', ac: '11', hp: '52', hpf: '8d10 + 8', speed: '10 ft., swim 60 ft.', ab: [17, 13, 13, 4, 10, 4], skills: 'Perception +4, Stealth +5', senses: 'Darkvision 60 ft., passive Perception 14', languages: '—', cr: '1',
    traits: ['Hold Breath: can hold its breath for 1 hour.', 'Underwater Camouflage: advantage on Stealth checks while underwater.', 'Water Breathing: can breathe only underwater.'],
    actions: ['Tentacles: +5 to hit, reach 15 ft.; 10 (2d6 + 3) bludgeoning damage.', 'Ink Cloud (recharge 6): while underwater, releases ink in a 20 ft. radius; the area is heavily obscured for 1 minute, then it can Dash as a bonus action.'] },
  { k: 'giant-owl', n: 'Giant Owl', other: true, size: 'Large', ac: '12', hp: '19', hpf: '3d10 + 3', speed: '5 ft., fly 60 ft.', ab: [13, 15, 12, 8, 13, 10], skills: 'Perception +5, Stealth +4', senses: 'Darkvision 120 ft., passive Perception 15', languages: "Giant Owl, understands Common, Elvish, and Sylvan but can't speak", cr: '1/4',
    traits: ['Flyby: flying away does not provoke opportunity attacks.', 'Keen Hearing and Sight: advantage on hearing- and sight-based Perception checks.'],
    actions: ['Talons: +3 to hit, reach 5 ft.; 8 (2d6 + 1) slashing damage.'] },
  { k: 'giant-poisonous-snake', n: 'Giant Poisonous Snake', other: true, size: 'Medium', ac: '14', hp: '11', hpf: '2d8 + 2', speed: '30 ft., swim 30 ft.', ab: [10, 18, 13, 2, 10, 3], skills: 'Perception +2', senses: 'Blindsight 10 ft., passive Perception 12', languages: '—', cr: '1/4',
    actions: ['Bite: +6 to hit, reach 10 ft.; 6 (1d4 + 4) piercing damage; DC 11 Constitution save, half as much on a success'] },
  { k: 'giant-rat', n: 'Giant Rat', other: true, size: 'Small', ac: '12', hp: '7', hpf: '2d6', speed: '30 ft.', ab: [7, 15, 11, 2, 10, 4], skills: '', senses: 'Darkvision 60 ft., passive Perception 10', languages: '—', cr: '1/8',
    traits: ['Keen Smell: advantage on smell-based Perception checks.', 'Pack Tactics: advantage on attacks while an ally is within 5 ft. of the target.'],
    actions: ['Bite: +4 to hit, reach 5 ft.; 4 (1d4 + 2) piercing damage.'] },
  { k: 'giant-rat-diseased', n: 'Giant Rat (Diseased)', other: true, size: 'Small', ac: '12', hp: '7', hpf: '2d6', speed: '30 ft.', ab: [7, 15, 11, 2, 10, 4], skills: '', senses: 'Darkvision 60 ft., passive Perception 10', languages: '—', cr: '1/8',
    traits: ['Keen Smell: advantage on smell-based Perception checks.', 'Pack Tactics: advantage on attacks while an ally is within 5 ft. of the target.'],
    actions: ['Bite: +4 to hit, reach 5 ft.; 4 (1d4 + 2) piercing damage; DC 10 Constitution save or contract a disease'] },
  { k: 'giant-scorpion', n: 'Giant Scorpion', other: true, size: 'Large', ac: '15', hp: '52', hpf: '7d10 + 14', speed: '40 ft.', ab: [15, 13, 15, 1, 9, 3], skills: '', senses: 'Blindsight 60 ft., passive Perception 9', languages: '—', cr: '3',
    actions: ['Multiattack: three attacks: two with its claws and one with its sting.', 'Claw: +4 to hit, reach 5 ft.; 6 (1d8 + 2) bludgeoning damage.', 'Sting: +4 to hit, reach 5 ft.; 7 (1d10 + 2) piercing damage; DC 12 Constitution save, half as much on a success'] },
  { k: 'giant-sea-horse', n: 'Giant Sea Horse', other: true, size: 'Large', ac: '13', hp: '16', hpf: '3d10', speed: '0 ft., swim 40 ft.', ab: [12, 15, 11, 2, 12, 5], skills: '', senses: 'passive Perception 11', languages: '—', cr: '1/2',
    traits: ['Charge: after moving 20 ft. straight toward a target and hitting with a melee attack, the target takes an extra 7 (2d6) bludgeoning damage and, if it is a creature, makes a Strength save or falls prone.', 'Water Breathing: can breathe only underwater.'],
    actions: ['Ram: +3 to hit, reach 5 ft.; 4 (1d6 + 1) bludgeoning damage.'] },
  { k: 'giant-shark', n: 'Giant Shark', other: true, size: 'Huge', ac: '13', hp: '126', hpf: '11d12 + 55', speed: '0 ft., swim 50 ft.', ab: [23, 11, 21, 1, 10, 5], skills: 'Perception +3', senses: 'Blindsight 60 ft., passive Perception 13', languages: '—', cr: '5',
    traits: ['Blood Frenzy: advantage on attacks against creatures that do not have all their hit points.', 'Water Breathing: can breathe only underwater.'],
    actions: ['Bite: +9 to hit, reach 5 ft.; 22 (3d10 + 6) piercing damage.'] },
  { k: 'giant-spider', n: 'Giant Spider', other: true, size: 'Large', ac: '14', hp: '26', hpf: '4d10 + 4', speed: '30 ft., climb 30 ft.', ab: [14, 16, 12, 2, 11, 4], skills: 'Stealth +7', senses: 'Blindsight 10 ft., Darkvision 60 ft., passive Perception 10', languages: '—', cr: '1',
    traits: ['Spider Climb: can climb difficult surfaces, including ceilings, without a check.', 'Web Sense: while touching a web, knows the exact location of anything else touching it.', 'Web Walker: ignores movement restrictions from webs.'],
    actions: ['Bite: +5 to hit, reach 5 ft.; 7 (1d8 + 3) piercing damage; DC 11 Constitution save or poisoned', 'Web: +5 to hit, range 30/60 ft.'] },
  { k: 'giant-toad', n: 'Giant Toad', other: true, size: 'Large', ac: '11', hp: '39', hpf: '6d10 + 6', speed: '20 ft., swim 40 ft.', ab: [15, 13, 13, 2, 10, 3], skills: '', senses: 'Darkvision 30 ft., passive Perception 10', languages: '—', cr: '1',
    traits: ['Amphibious: can breathe air and water.', 'Standing Leap: long jump up to 20 ft., high jump up to 10 ft., no running start needed.'],
    actions: ['Bite: +4 to hit, reach 5 ft.; 7 (1d10 + 2) piercing damage plus 5 (1d10) poison damage.', 'Swallow: bites a grappled target of the right size; on a hit it is swallowed (blinded and restrained).'] },
  { k: 'giant-vulture', n: 'Giant Vulture', other: true, size: 'Large', ac: '10', hp: '22', hpf: '3d10 + 6', speed: '10 ft., fly 60 ft.', ab: [15, 10, 15, 6, 12, 7], skills: 'Perception +3', senses: 'passive Perception 13', languages: "Understands Common but can't speak", cr: '1',
    traits: ['Keen Sight and Smell: advantage on sight- and smell-based Perception checks.', 'Pack Tactics: advantage on attacks while an ally is within 5 ft. of the target.'],
    actions: ['Multiattack: two attacks: one with its beak and one with its talons.', 'Beak: +4 to hit, reach 5 ft.; 7 (2d4 + 2) piercing damage.', 'Talons: +4 to hit, reach 5 ft.; 9 (2d6 + 2) slashing damage.'] },
  { k: 'giant-wasp', n: 'Giant Wasp', other: true, size: 'Medium', ac: '12', hp: '13', hpf: '3d8', speed: '10 ft., fly 50 ft., swim 50 ft.', ab: [10, 14, 10, 1, 10, 3], skills: '', senses: 'passive Perception 10', languages: '—', cr: '1/2',
    actions: ['Sting: +4 to hit, reach 5 ft.; 5 (1d6 + 2) piercing damage; DC 11 Constitution save or poisoned'] },
  { k: 'giant-weasel', n: 'Giant Weasel', other: true, size: 'Medium', ac: '13', hp: '9', hpf: '2d8', speed: '40 ft.', ab: [11, 16, 10, 4, 12, 5], skills: 'Perception +3, Stealth +5', senses: 'Darkvision 60 ft., passive Perception 13', languages: '—', cr: '1/8',
    traits: ['Keen Hearing and Smell: advantage on hearing- and smell-based Perception checks.'],
    actions: ['Bite: +5 to hit, reach 5 ft.; 5 (1d4 + 3) piercing damage.'] },
  { k: 'giant-wolf-spider', n: 'Giant Wolf Spider', other: true, size: 'Medium', ac: '13', hp: '11', hpf: '2d8 + 2', speed: '40 ft., climb 40 ft.', ab: [12, 16, 13, 3, 12, 4], skills: 'Perception +3, Stealth +7', senses: 'Blindsight 10 ft., Darkvision 60 ft., passive Perception 13', languages: '—', cr: '1/4',
    traits: ['Spider Climb: can climb difficult surfaces, including ceilings, without a check.', 'Web Sense: while touching a web, knows the exact location of anything else touching it.', 'Web Walker: ignores movement restrictions from webs.'],
    actions: ['Bite: +3 to hit, reach 5 ft.; 4 (1d6 + 1) piercing damage; DC 11 Constitution save or poisoned'] },
  { k: 'goat', n: 'Goat', other: true, size: 'Medium', ac: '10', hp: '4', hpf: '1d8', speed: '40 ft.', ab: [12, 10, 11, 2, 10, 5], skills: '', senses: 'passive Perception 10', languages: '—', cr: '0',
    traits: ['Charge: after moving 20 ft. straight toward a target and hitting with a melee attack, the target takes an extra 2 (1d4) bludgeoning damage and, if it is a creature, makes a DC 10 Strength save or falls prone.', 'Sure-Footed: advantage on Strength and Dexterity saves against being knocked prone.'],
    actions: ['Ram: +3 to hit, reach 5 ft.; 3 (1d4 + 1) bludgeoning damage.'] },
  { k: 'hunter-shark', n: 'Hunter Shark', other: true, size: 'Large', ac: '12', hp: '45', hpf: '6d10 + 12', speed: '0 ft., swim 40 ft.', ab: [18, 13, 15, 1, 10, 4], skills: 'Perception +2', senses: 'Darkvision 30 ft., passive Perception 12', languages: '—', cr: '2',
    traits: ['Blood Frenzy: advantage on attacks against creatures that do not have all their hit points.', 'Water Breathing: can breathe only underwater.'],
    actions: ['Bite: +6 to hit, reach 5 ft.; 13 (2d8 + 4) piercing damage.'] },
  { k: 'hyena', n: 'Hyena', other: true, size: 'Medium', ac: '11', hp: '5', hpf: '1d8 + 1', speed: '50 ft.', ab: [11, 13, 12, 2, 12, 5], skills: 'Perception +3', senses: 'passive Perception 13', languages: '—', cr: '0',
    traits: ['Pack Tactics: advantage on attacks while an ally is within 5 ft. of the target.'],
    actions: ['Bite: +2 to hit, reach 5 ft.; 3 (1d6) piercing damage.'] },
  { k: 'jackal', n: 'Jackal', other: true, size: 'Small', ac: '12', hp: '3', hpf: '1d6', speed: '40 ft.', ab: [8, 15, 11, 3, 12, 6], skills: 'Perception +3', senses: 'passive Perception 13', languages: '—', cr: '0',
    traits: ['Keen Hearing and Smell: advantage on hearing- and smell-based Perception checks.', 'Pack Tactics: advantage on attacks while an ally is within 5 ft. of the target.'],
    actions: ['Bite: +1 to hit, reach 5 ft.; 1 (1d4 - 1) piercing damage.'] },
  { k: 'killer-whale', n: 'Killer Whale', other: true, size: 'Huge', ac: '12', hp: '90', hpf: '12d12 + 12', speed: '0 ft., swim 60 ft.', ab: [19, 10, 13, 3, 12, 7], skills: 'Perception +3', senses: 'Blindsight 120 ft., passive Perception 13', languages: '—', cr: '3',
    traits: ['Echolocation: blindsight does not work while deafened.', 'Hold Breath: can hold its breath for 30 minutes.', 'Keen Hearing: advantage on hearing-based Perception checks.'],
    actions: ['Bite: +6 to hit, reach 5 ft.; 21 (5d6 + 4) piercing damage.'] },
  { k: 'lion', n: 'Lion', other: true, size: 'Large', ac: '12', hp: '26', hpf: '4d10 + 4', speed: '50 ft.', ab: [17, 15, 13, 3, 12, 8], skills: 'Perception +3, Stealth +6', senses: 'passive Perception 13', languages: '—', cr: '1',
    traits: ['Keen Smell: advantage on smell-based Perception checks.', 'Pack Tactics: advantage on attacks while an ally is within 5 ft. of the target.', 'Pounce: after moving 20 ft. straight toward a creature and hitting with a claw, DC 13 Strength save or knocked prone, then a bonus-action bite.', 'Running Leap: with a 10 ft. running start, long jump up to 25 ft., high jump up to ? ft.'],
    actions: ['Bite: +5 to hit, reach 5 ft.; 7 (1d8 + 3) piercing damage.', 'Claw: +5 to hit, reach 5 ft.; 6 (1d6 + 3) slashing damage.'] },
  { k: 'mammoth', n: 'Mammoth', other: true, size: 'Huge', ac: '13', hp: '126', hpf: '11d12 + 55', speed: '40 ft.', ab: [24, 9, 21, 3, 11, 6], skills: '', senses: 'passive Perception 10', languages: '—', cr: '6',
    traits: ['Trampling Charge: after moving 20 ft. straight toward a creature and hitting with a melee attack, DC 18 Strength save or knocked prone, then a bonus-action attack against the prone creature.'],
    actions: ['Gore: +10 to hit, reach 10 ft.; 25 (4d8 + 7) piercing damage.', 'Stomp: +10 to hit, reach 5 ft.; 29 (4d10 + 7) bludgeoning damage.'] },
  { k: 'mastiff', n: 'Mastiff', other: true, size: 'Medium', ac: '12', hp: '5', hpf: '1d8 + 1', speed: '40 ft.', ab: [13, 14, 12, 3, 12, 7], skills: 'Perception +3', senses: 'passive Perception 13', languages: '—', cr: '1/8',
    traits: ['Keen Hearing and Smell: advantage on hearing- and smell-based Perception checks.'],
    actions: ['Bite: +3 to hit, reach 5 ft.; 4 (1d6 + 1) piercing damage; DC 11 Strength save or knocked prone.'] },
  { k: 'mule', n: 'Mule', other: true, size: 'Medium', ac: '10', hp: '11', hpf: '2d8 + 2', speed: '40 ft.', ab: [14, 10, 13, 2, 10, 5], skills: '', senses: 'passive Perception 10', languages: '—', cr: '1/8',
    traits: ['Beast of Burden: counts as Large for carrying capacity.', 'Sure-Footed: advantage on Strength and Dexterity saves against being knocked prone.'],
    actions: ['Hooves: +2 to hit, reach 5 ft.; 4 (1d4 + 2) bludgeoning damage.'] },
  { k: 'panther', n: 'Panther', other: true, size: 'Medium', ac: '12', hp: '13', hpf: '3d8', speed: '50 ft., climb 40 ft.', ab: [14, 15, 10, 3, 14, 7], skills: 'Perception +4, Stealth +6', senses: 'passive Perception 14', languages: '—', cr: '1/4',
    traits: ['Keen Smell: advantage on smell-based Perception checks.', 'Pounce: after moving 20 ft. straight toward a creature and hitting with a claw, DC 12 Strength save or knocked prone, then a bonus-action bite.'],
    actions: ['Bite: +4 to hit, reach 5 ft.; 5 (1d6 + 2) piercing damage.', 'Claw: +4 to hit, reach 5 ft.; 4 (1d4 + 2) slashing damage.'] },
  { k: 'plesiosaurus', n: 'Plesiosaurus', other: true, size: 'Large', ac: '13', hp: '68', hpf: '8d10 + 24', speed: '20 ft., swim 40 ft.', ab: [18, 15, 16, 2, 12, 5], skills: 'Perception +3, Stealth +4', senses: 'passive Perception 13', languages: '—', cr: '2',
    traits: ['Hold Breath: can hold its breath for 1 hour.'],
    actions: ['Bite: +6 to hit, reach 10 ft.; 14 (3d6 + 4) piercing damage.'] },
  { k: 'polar-bear', n: 'Polar Bear', other: true, size: 'Large', ac: '12', hp: '42', hpf: '5d10 + 15', speed: '40 ft., swim 30 ft.', ab: [20, 10, 16, 2, 13, 7], skills: 'Perception +3', senses: 'passive Perception 13', languages: '—', cr: '2',
    traits: ['Keen Smell: advantage on smell-based Perception checks.'],
    actions: ['Multiattack: two attacks: one with its bite and one with its claws.', 'Bite: +7 to hit, reach 5 ft.; 9 (1d8 + 5) piercing damage.', 'Claws: +7 to hit, reach 5 ft.; 12 (2d6 + 5) slashing damage.'] },
  { k: 'pony', n: 'Pony', other: true, size: 'Medium', ac: '10', hp: '11', hpf: '2d8 + 2', speed: '40 ft.', ab: [15, 10, 13, 2, 11, 7], skills: '', senses: 'passive Perception 10', languages: '—', cr: '1/8',
    actions: ['Hooves: +4 to hit, reach 5 ft.; 7 (2d4 + 2) bludgeoning damage.'] },
  { k: 'reef-shark', n: 'Reef Shark', other: true, size: 'Medium', ac: '12', hp: '22', hpf: '4d8 + 4', speed: '0 ft., swim 40 ft.', ab: [14, 13, 13, 1, 10, 4], skills: 'Perception +2', senses: 'Blindsight 30 ft., passive Perception 12', languages: '—', cr: '1/2',
    traits: ['Pack Tactics: advantage on attacks while an ally is within 5 ft. of the target.', 'Water Breathing: can breathe only underwater.'],
    actions: ['Bite: +4 to hit, reach 5 ft.; 6 (1d8 + 2) piercing damage.'] },
  { k: 'rhinoceros', n: 'Rhinoceros', other: true, size: 'Large', ac: '11', hp: '45', hpf: '6d10 + 12', speed: '40 ft.', ab: [21, 8, 15, 2, 12, 6], skills: '', senses: 'passive Perception 11', languages: '—', cr: '2',
    traits: ['Charge: after moving 20 ft. straight toward a target and hitting with a melee attack, the target takes an extra 9 (2d8) bludgeoning damage and, if it is a creature, makes a DC 15 Strength save or falls prone.'],
    actions: ['Gore: +7 to hit, reach 5 ft.; 14 (2d8 + 5) bludgeoning damage.'] },
  { k: 'riding-horse', n: 'Riding Horse', other: true, size: 'Large', ac: '10', hp: '13', hpf: '2d10 + 2', speed: '60 ft.', ab: [16, 10, 12, 2, 11, 7], skills: '', senses: 'passive Perception 10', languages: '—', cr: '1/4',
    actions: ['Hooves: +5 to hit, reach 5 ft.; 8 (2d4 + 3) bludgeoning damage.'] },
  { k: 'saber-toothed-tiger', n: 'Saber-Toothed Tiger', other: true, size: 'Large', ac: '12', hp: '52', hpf: '7d10 + 14', speed: '40 ft.', ab: [18, 14, 15, 3, 12, 8], skills: 'Perception +3, Stealth +6', senses: 'passive Perception 13', languages: '—', cr: '2',
    traits: ['Keen Smell: advantage on smell-based Perception checks.', 'Pounce: after moving 20 ft. straight toward a creature and hitting with a claw, DC 14 Strength save or knocked prone, then a bonus-action bite.'],
    actions: ['Bite: +6 to hit, reach 5 ft.; 10 (1d10 + 5) piercing damage.', 'Claw: +6 to hit, reach 5 ft.; 12 (2d6 + 5) slashing damage.'] },
  { k: 'scorpion', n: 'Scorpion', other: true, size: 'Tiny', ac: '11', hp: '1', hpf: '1d4 - 1', speed: '10 ft.', ab: [2, 11, 8, 1, 8, 2], skills: '', senses: 'Blindsight 10 ft., passive Perception 9', languages: '—', cr: '0',
    actions: ['Sting: +2 to hit, reach 5 ft.; 1 piercing damage; DC 9 Constitution save, half as much on a success'] },
  { k: 'stirge', n: 'Stirge', other: true, size: 'Tiny', ac: '14', hp: '2', hpf: '1d4', speed: '10 ft., fly 40 ft.', ab: [4, 16, 11, 2, 8, 6], skills: '', senses: 'Darkvision 60 ft., passive Perception 9', languages: '—', cr: '1/8',
    actions: ['Blood Drain: +5 to hit, reach 5 ft.; 5 (1d4 + 3) piercing damage; attaches to the target and drains blood'] },
  { k: 'tiger', n: 'Tiger', other: true, size: 'Large', ac: '12', hp: '37', hpf: '5d10 + 10', speed: '40 ft.', ab: [17, 15, 14, 3, 12, 8], skills: 'Perception +3, Stealth +6', senses: 'Darkvision 60 ft., passive Perception 13', languages: '—', cr: '1',
    traits: ['Keen Smell: advantage on smell-based Perception checks.', 'Pounce: after moving 20 ft. straight toward a creature and hitting with a claw, DC 13 Strength save or knocked prone, then a bonus-action bite.'],
    actions: ['Bite: +5 to hit, reach 5 ft.; 8 (1d10 + 3) piercing damage.', 'Claw: +5 to hit, reach 5 ft.; 7 (1d8 + 3) slashing damage.'] },
  { k: 'triceratops', n: 'Triceratops', other: true, size: 'Huge', ac: '13', hp: '95', hpf: '10d12 + 30', speed: '50 ft.', ab: [22, 9, 17, 2, 11, 5], skills: '', senses: 'passive Perception 10', languages: '—', cr: '5',
    traits: ['Trampling Charge: after moving 20 ft. straight toward a creature and hitting with a melee attack, DC 13 Strength save or knocked prone, then a bonus-action attack against the prone creature.'],
    actions: ['Gore: +9 to hit, reach 5 ft.; 24 (4d8 + 6) piercing damage.', 'Stomp: +9 to hit, reach 5 ft.; 22 (3d10 + 6) bludgeoning damage.'] },
  { k: 'tyrannosaurus-rex', n: 'Tyrannosaurus Rex', other: true, size: 'Huge', ac: '13', hp: '136', hpf: '13d12 + 52', speed: '50 ft.', ab: [25, 10, 19, 2, 12, 9], skills: 'Perception +4', senses: 'passive Perception 14', languages: '—', cr: '8',
    actions: ["Multiattack: two attacks: one with its bite and one with its tail. It can't make both attacks against the same target.", 'Bite: +10 to hit, reach 10 ft.; 33 (4d12 + 7) piercing damage.', 'Tail: +10 to hit, reach 10 ft.; 20 (3d8 + 7) bludgeoning damage.'] },
  { k: 'vulture', n: 'Vulture', other: true, size: 'Medium', ac: '10', hp: '5', hpf: '1d8 + 1', speed: '10 ft., fly 50 ft.', ab: [7, 10, 13, 2, 12, 4], skills: 'Perception +3', senses: 'passive Perception 13', languages: '—', cr: '0',
    traits: ['Keen Sight and Smell: advantage on sight- and smell-based Perception checks.', 'Pack Tactics: advantage on attacks while an ally is within 5 ft. of the target.'],
    actions: ['Beak: +2 to hit, reach 5 ft.; 2 (1d4) piercing damage.'] },
  { k: 'warhorse', n: 'Warhorse', other: true, size: 'Large', ac: '11', hp: '19', hpf: '3d10 + 3', speed: '60 ft.', ab: [18, 12, 13, 2, 12, 7], skills: '', senses: 'passive Perception 11', languages: '—', cr: '1/2',
    traits: ['Trampling Charge: after moving 20 ft. straight toward a creature and hitting with a melee attack, DC 14 Strength save or knocked prone, then a bonus-action attack against the prone creature.'],
    actions: ['Hooves: +6 to hit, reach 5 ft.; 11 (2d6 + 4) bludgeoning damage.'] },
  { k: 'wolf', n: 'Wolf', other: true, size: 'Medium', ac: '13', hp: '11', hpf: '2d8 + 2', speed: '40 ft.', ab: [12, 15, 12, 3, 12, 6], skills: 'Perception +3, Stealth +4', senses: 'passive Perception 13', languages: '—', cr: '1/4',
    traits: ['Keen Hearing and Smell: advantage on hearing- and smell-based Perception checks.', 'Pack Tactics: advantage on attacks while an ally is within 5 ft. of the target.'],
    actions: ['Bite: +4 to hit, reach 5 ft.; 7 (2d4 + 2) piercing damage; DC 11 Strength save or knocked prone.'] },
];
// Forms the 2014 Monster Manual lets any spellcaster use as a familiar with the DM's permission (variant familiar rule), plus the homunculus.
var FAM_DMOK = ['homunculus', 'imp', 'quasit', 'pseudodragon'];
function famAllForms() { return FAM_FORMS.concat([FAM_HOMUNCULUS], FAM_OTHER); }
var FAM_SPIRITS = [['', 'No spirit type'], ['celestial', 'Celestial'], ['fey', 'Fey'], ['fiend', 'Fiend']];
var FAM_NAMES = ['Ash', 'Bramble', 'Cinder', 'Dusk', 'Ember', 'Fable', 'Glimmer', 'Hazel', 'Ink', 'Jinx', 'Kestrel', 'Lumen', 'Mochi', 'Nib', 'Onyx', 'Pip', 'Quill', 'Rue', 'Sable', 'Thistle', 'Umbra', 'Vesper', 'Wisp', 'Yarrow', 'Zephyr'];
function famForm(k) { return famAllForms().filter(function (f) { return f.k === k; })[0] || null; }
function famFormByName(n) {
  n = String(n || '').trim().toLowerCase();
  return famAllForms().filter(function (f) { return f.n.toLowerCase() === n || f.k === n; })[0] || null;
}
function famTypeText(form, spirit, typed) {
  var base = form ? form.n : String(typed || '').trim();
  if (!spirit) return base;
  var sp = spirit.charAt(0).toUpperCase() + spirit.slice(1);
  var formName = form ? form.n.replace(/\s*\(.*\)/, '').replace(/^Fish \(quipper\)$/i, 'quipper') : base;
  if (form || base) return (form ? form.size : 'Tiny') + ' ' + spirit + ' (' + String(formName).toLowerCase() + ' form)';
  return sp;
}
function famStats(form, spirit, typed) {
  var d = { type: famTypeText(form, spirit, typed) };
  if (spirit) d.spirit = spirit;
  if (!form) return d;
  d.ac = form.ac; d.hp = form.hp; d.hp_formula = form.hpf; d.speed = form.speed;
  ['str', 'dex', 'con', 'int', 'wis', 'cha'].forEach(function (a, i) { d[a] = String(form.ab[i]); d[a + '_mod'] = sgn(Math.floor((form.ab[i] - 10) / 2)); });
  d.skills = form.skills; d.senses = form.senses; d.languages = form.languages; d.challenge = form.cr;
  d.trait = (form.traits || []).join('\n');
  d.actions = (form.actions || []).join('\n');
  return d;
}
function famPreviewLines(form, spirit) {
  if (!form) return [];
  var L = ['Type: ' + famTypeText(form, spirit), 'AC ' + form.ac + '   HP ' + form.hp + ' (' + form.hpf + ')   Speed ' + form.speed,
    ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'].map(function (a, i) { return a + ' ' + form.ab[i]; }).join('  ')];
  if (form.skills) L.push('Skills: ' + form.skills);
  L.push('Senses: ' + form.senses + '   Challenge ' + form.cr);
  var t = (form.traits || []).concat(form.actions || []).map(function (x) { return x.split(':')[0]; });
  if (t.length) L.push('Traits & actions: ' + t.join(', '));
  return L;
}
function famPreviewBox(id) { return el('div', { class: 'fampreview', id: id || 'fam-preview', hidden: true }); }
function famShowPreview(box, form, spirit) {
  var L = famPreviewLines(form, spirit);
  box.hidden = !L.length;
  box.replaceChildren.apply(box, L.map(function (x) { return el('p', { class: 'cnote', text: x }); }));
}

/* searchable type combo: text input + list with groups; free text allowed */
var famPopEl = null, famPopFor = null;
function closeFamPop() { if (famPopEl) famPopEl.remove(); if (famPopFor) famPopFor.setAttribute('aria-expanded', 'false'); famPopEl = null; famPopFor = null; }
function openFamPop(inp, onPick, filter, opts) {
  opts = opts || {};
  closeFamPop(); closeSpellPop && closeSpellPop();
  var q = String(filter || '').trim().toLowerCase();
  var pop = el('div', { class: 'sppop fampop', role: 'listbox', id: 'fam-type-list' });
  var any = false;
  function addBtn(f, label, key, cls) {
    any = true;
    var b = el('button', { type: 'button', class: 'spopt' + (cls ? ' ' + cls : ''), role: 'option', 'data-form': key, text: label });
    b.addEventListener('pointerdown', function (e) { e.preventDefault(); });
    b.addEventListener('click', function () { closeFamPop(); onPick(f); });
    pop.append(b);
  }
  function addGroup(title, items, labelFn, keyFn) {
    items = items.filter(function (f) { return !q || f.n.toLowerCase().indexOf(q) >= 0 || (labelFn && labelFn(f).toLowerCase().indexOf(q) >= 0); });
    if (!items.length) return;
    pop.append(el('div', { class: 'fampopgrp', text: title }));
    items.forEach(function (f) { addBtn(f, labelFn ? labelFn(f) : f.n, keyFn ? keyFn(f) : f.k); });
  }
  // Blank familiar sheet only: "Custom…" at the top lets you type anything and fills no stats.
  if (opts.blank && opts.onCustom && (!q || 'custom'.indexOf(q) === 0)) {
    any = true;
    var cb = el('button', { type: 'button', class: 'spopt famcustom', role: 'option', 'data-form': 'custom', text: 'Custom\u2026 (type your own, no stats filled)' });
    cb.addEventListener('pointerdown', function (e) { e.preventDefault(); });
    cb.addEventListener('click', function () { closeFamPop(); opts.onCustom(); });
    pop.append(cb);
  }
  if (opts.ruleset === '2024' && fam24()) {
    var f24 = fam24().forms;
    addGroup('Find Familiar (CR 0 Beasts)', f24.filter(function (f) { return !f.pact && !f.dmok; }));
    addGroup('Pact of the Chain (2024)', f24.filter(function (f) { return f.pact; }));
    addGroup("Other / Homunculus", f24.filter(function (f) { return f.dmok; }));
    if (opts.blank) addGroup('Other animals', FAM_OTHER);
  } else {
    addGroup('Find Familiar forms', FAM_FORMS.filter(function (f) { return !f.pact; }));
    addGroup('Pact of the Chain', FAM_FORMS.filter(function (f) { return f.pact; }));
    // 2014 MM variant familiar rule: homunculus, imp, quasit and pseudodragon can serve any caster with the DM's OK.
    addGroup("DM's OK", FAM_DMOK.map(famForm), function (f) { return f.n + " (DM's OK)"; }, function (f) { return 'dm-' + f.k; });
    if (opts.blank) addGroup('Other animals', FAM_OTHER);
  }
  if (!any) pop.append(el('div', { class: 'fampopgrp', text: 'No match. You can keep your own text.' }));
  (inp.closest('.modal') || document.body).append(pop);   // inside a dialog so it stays clickable
  var r = inp.getBoundingClientRect();
  pop.style.left = Math.round(Math.max(6, Math.min(window.innerWidth - pop.offsetWidth - 6, r.left))) + 'px';
  var below = window.innerHeight - r.bottom - 8, above = r.top - 8;
  if (below < 180 && above > below) { pop.style.maxHeight = Math.round(Math.min(320, above)) + 'px'; pop.style.top = Math.round(Math.max(6, r.top - 2 - pop.offsetHeight)) + 'px'; }
  else { pop.style.maxHeight = Math.round(Math.min(320, Math.max(120, below))) + 'px'; pop.style.top = Math.round(r.bottom + 2) + 'px'; }
  pop.style.minWidth = Math.round(r.width) + 'px';
  famPopEl = pop; famPopFor = inp; inp.setAttribute('aria-expanded', 'true');
}
document.addEventListener('pointerdown', function (e) { if (famPopEl && !famPopEl.contains(e.target) && e.target !== famPopFor) closeFamPop(); }, true);
window.addEventListener('resize', closeFamPop);

function famTypeCombo(value, onPick, onText, locked, id, opts) {
  opts = opts || {};
  var inp = el('input', { type: 'text', class: 'famtypeinp', id: id || 'fam-type-inp', autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false',
    placeholder: 'Type or pick a familiar', 'aria-label': 'Type', role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': 'false' });
  inp.value = value || '';
  if (locked) { inp.readOnly = true; inp.disabled = true; }
  var typed = false;
  function pick(f) { inp.value = f.n; onPick(f); }
  function popts() { return { blank: !!opts.blank, ruleset: opts.ruleset, onCustom: opts.blank ? function () { inp.focus(); inp.select(); } : null }; }
  inp.addEventListener('focus', function () { if (locked) return; typed = false; openFamPop(inp, pick, '', popts()); });
  inp.addEventListener('click', function () { if (locked) return; if (famPopFor !== inp) { typed = false; openFamPop(inp, pick, '', popts()); } });
  inp.addEventListener('input', function () { if (locked) return; typed = true; openFamPop(inp, pick, inp.value, popts()); if (onText) onText(inp.value); });
  inp.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeFamPop(); if (e.key === 'Enter') { e.preventDefault(); closeFamPop(); inp.blur(); } });
  return inp;
}
function famSpiritSelect(value, onChange, locked, id) {
  var s = el('select', { id: id || 'fam-spirit', class: 'famspirit', 'aria-label': 'Spirit' });
  FAM_SPIRITS.forEach(function (o) { var op = el('option', { value: o[0], text: o[1] }); if (o[0] === (value || '')) op.selected = true; s.append(op); });
  if (locked) s.disabled = true;
  s.addEventListener('change', function () { if (!locked) onChange(s.value); });
  return s;
}

/* ----- on the familiar sheet ----- */
var FAM_STAT_KEYS = ['ac', 'hp', 'hp_formula', 'speed', 'str', 'dex', 'con', 'int', 'wis', 'cha', 'skills', 'senses', 'languages', 'challenge', 'trait', 'actions'];
function famHasStats(d) { return FAM_STAT_KEYS.some(function (k) { return d[k] != null && String(d[k]).trim() !== ''; }); }
function famApplyToSheet(sheet, form, spirit, fillStats) {
  var d = sheet.data;
  if (fillStats && form) {
    var st = famStats(form, spirit, '');
    Object.keys(st).forEach(function (k) { d[k] = st[k]; });
  } else {
    d.type = famTypeText(form, spirit, d.type);
    if (spirit) d.spirit = spirit; else delete d.spirit;
  }
  sheet.updated = Date.now();
  touch(sheet);
  route();
}
function famSheetTypeField(sheet, it) {
  var d = sheet.data, locked = isLocked(sheet);
  var inp = famTypeCombo(d.type || '', function (f) {
    if (isLocked(sheet)) return;
    // Kyle: stats are filled only during creation. On a sheet, only the first pick on a brand-new blank
    // familiar that still has no stats fills them. On any other (existing) familiar, picking a Type only
    // changes the Type text and never touches the stats, and there is no overwrite prompt.
    var cur = loadOne(sheet.id) || sheet;
    var fill = cur.famnew === true && !famHasStats(d);
    if (cur.famnew) { delete cur.famnew; delete sheet.famnew; save(cur); }
    famApplyToSheet(sheet, f, d.spirit || '', fill);
  }, function (v) { d.type = v; touch(sheet); }, locked, 'fam-type-inp', { blank: true });
  inp.classList.add('famtype-sheet');
  return el('div', { class: 'f' }, [el('label', {}, [el('span', { class: 'lbl', text: it.l }), inp])]);
}
function famSheetSpiritRow(sheet) {
  var d = sheet.data, locked = isLocked(sheet);
  var s = famSpiritSelect(d.spirit || '', function (v) {
    if (isLocked(sheet)) return;
    var form = famFormByName(String(d.type || '').replace(/^.*\((.*?) form\)$/, '$1')) || famFormByName(d.type);
    if (!form) { var m = /\((.+?) form\)/i.exec(String(d.type || '')); if (m) form = famFormByName(m[1] === 'quipper' ? 'Fish (quipper)' : m[1]); }
    if (v) d.spirit = v; else delete d.spirit;
    if (form) d.type = famTypeText(form, v);
    else if (v && !String(d.type || '').trim()) d.type = v.charAt(0).toUpperCase() + v.slice(1);
    sheet.updated = Date.now(); touch(sheet); route();
  }, locked, 'fam-spirit');
  return el('div', { class: 'f famspiritrow', id: 'fam-spirit-row' }, [el('label', {}, [el('span', { class: 'lbl', text: 'Spirit' }), s])]);
}

/* ----- chooser ----- */
function newBlankFamiliar(ownerId, ruleset) {
  var s = createSheet('familiar'); if (!s) return;
  if (ruleset === '2024') s.ruleset = '2024';
  s.famnew = true; save(s);   // brand-new blank familiar: its first Type pick may fill stats (only while it has none)
  if (ownerId) setOwner(s, ownerId);
  go('#/sheet/' + s.id);
}
function newFamiliarStart(ownerId, keep) {
  if (ownerId && !famLinkOn()) ownerId = '';
  if (!ST.build && !ST.quick) { NEW_FAM_RS = '2014'; newBlankFamiliar(ownerId); return; }
  if (keep !== true) NEW_FAM_RS = '2014';
  var rs = NEW_FAM_RS === '2024' ? '2024' : '2014';
  var kids = [rulesetSwitchEl('nf-rules', rs, function (m) { NEW_FAM_RS = m; newFamiliarStart(ownerId, true); }, 'Locked to this familiar once created. Blank sheets use the ruleset picked here.')];
  kids.push(newChoice('new-fam-blank', '\uD83D\uDCC4', 'Blank sheet', 'Start from an empty familiar sheet and fill it in yourself.', function () { newBlankFamiliar(ownerId, rs); }));
  if (ST.build) kids.push(newChoice('build-familiar', '\u2728', 'Step by step', 'Choose a type, spirit, owner and portrait, one step at a time.', function () { FBLD = { step: 0, ruleset: rs, name: '', form: '', typed: '', spirit: '', owner: ownerId || '', portrait: '' }; go('#/familiar'); }));
  if (ST.quick) kids.push(newChoice('quick-familiar', '\uD83C\uDFB2', 'Quick familiar', 'Pick a type and spirit and get a ready-to-play familiar.', function () { quickFamiliar(ownerId, rs); }));
  kids.push(el('button', { type: 'button', class: 'btn alt', id: 'new-fam-cancel', text: 'Cancel', onclick: closeModal }));
  openModal('New familiar', kids);
  if (modalEl) modalEl.classList.add('newchoose');
}
function famOwnerSelect(value, id) {
  var s = el('select', { id: id, class: 'famowner', 'aria-label': 'Link to character' });
  s.append(el('option', { value: '', text: 'No character' }));
  loadAll().filter(function (x) { return x.type === 'character'; }).forEach(function (c) { var o = el('option', { value: c.id, text: sheetName(c) }); if (c.id === value) o.selected = true; s.append(o); });
  return s;
}
function famFormFor(k, r24) {
  if (r24 && fam24()) return fam24().byKey(k) || null;
  return famForm(k);
}
function famFormByNameFor(name, r24) {
  if (r24 && fam24()) return fam24().byName(name) || null;
  return famFormByName(name);
}
function famCreate(o) {
  var s = createSheet('familiar'); if (!s) return null;
  var r24 = o && o.ruleset === '2024';
  if (r24) s.ruleset = '2024';
  var form = famFormFor(o.form, r24);
  var d = form ? famStats(form, o.spirit, '') : famStats(null, o.spirit, o.typed);
  if (o.name && o.name.trim()) d.name = o.name.trim();
  if (o.portrait) d.portrait = o.portrait;
  s.data = cleanData(d);
  if (d.spirit) s.data.spirit = d.spirit;
  touch(s);
  if (o.owner && famLinkOn()) setOwner(s, o.owner);
  return s;
}

/* ----- quick familiar ----- */
function quickFamiliar(ownerId, ruleset) {
  var st = { ruleset: ruleset === '2024' ? '2024' : '2014', form: '', typed: '', spirit: '' };
  var comboOpts = { ruleset: st.ruleset };
  var combo = famTypeCombo('', function (f) { st.form = f.k; st.typed = ''; prev(); }, function (v) { st.typed = v; st.form = (famFormByNameFor(v, st.ruleset === '2024') || {}).k || ''; prev(); }, false, 'qf-type', comboOpts);
  var spirit = famSpiritSelect('', function (v) { st.spirit = v; prev(); }, false, 'qf-spirit');
  var name = el('input', { type: 'text', id: 'qf-name', autocomplete: 'off', autocapitalize: 'words', 'aria-label': 'Name', placeholder: 'Name' });
  var rnd_ = el('button', { type: 'button', class: 'btn alt small', id: 'qf-random', text: '\uD83C\uDFB2 Random name', onclick: function () { name.value = FAM_NAMES[Math.floor(Math.random() * FAM_NAMES.length)]; } });
  var owner = famLinkOn() ? famOwnerSelect(ownerId || '', 'qf-owner') : null;
  var prev = function () { famShowPreview(box, famFormFor(st.form, st.ruleset === '2024'), st.spirit); };
  var box = famPreviewBox('qf-preview');
  var swWrap = el('div');
  function renderSw() {
    swWrap.replaceChildren(rulesetSwitchEl('qf-rules', st.ruleset, function (m) {
      st.ruleset = m;
      comboOpts.ruleset = m;
      closeFamPop();
      var matched = famFormFor(st.form, m === '2024') || famFormByNameFor(combo.value, m === '2024');
      if (matched) { st.form = matched.k; combo.value = matched.n; st.typed = ''; }
      else if (st.form) { st.form = ''; combo.value = ''; st.typed = ''; }
      renderSw();
      prev();
    }, 'Locked to this familiar once created.'));
  }
  renderSw();
  openModal('Quick familiar', [
    swWrap,
    el('p', { class: 'mmsg', text: 'Pick a type and go. The familiar gets its stats and traits, ready to play.' }),
    el('label', { class: 'f' }, [el('span', { class: 'lbl', text: 'Type' }), combo]),
    el('label', { class: 'f' }, [el('span', { class: 'lbl', text: 'Spirit' }), spirit]),
    el('div', { class: 'qfnamerow' }, [el('label', { class: 'f' }, [el('span', { class: 'lbl', text: 'Name' }), name]), rnd_]),
    owner ? el('label', { class: 'f' }, [el('span', { class: 'lbl', text: 'Link to character (optional)' }), owner]) : null,
    box,
    el('button', { class: 'btn', id: 'qf-create', text: 'Create familiar', onclick: function () {
      var s = famCreate({ ruleset: st.ruleset, form: st.form, typed: combo.value, spirit: st.spirit, name: name.value, owner: owner ? owner.value : '' });
      if (!s) return; closeModal(); go('#/sheet/' + s.id);
    } }),
    el('button', { class: 'btn alt', id: 'qf-cancel', text: 'Cancel', onclick: closeModal })]);
  if (modalEl) modalEl.classList.add('quickfam');
}

/* ----- step by step ----- */
var FBLD = null;
var FSTEPS = ['Name', 'Type', 'Spirit', 'Link to character', 'Portrait', 'Done'];
function viewFamBuild() {
  statusEl = null;
  document.title = 'New familiar';
  if (!FBLD) FBLD = { step: 0, ruleset: '2014', name: '', form: '', typed: '', spirit: '', owner: '', portrait: '' };
  var body = el('div', { class: 'home build', id: 'fam-builder' });
  app.replaceChildren(el('div', { class: 'bar' }, [
    el('button', { class: 'back', id: 'back-btn', text: '\u2039 Sheets', onclick: function () { FBLD = null; go('#/'); } }),
    el('h1', { text: 'New familiar' }), gearBtn()]), body);
  renderFamBuild(body);
}
function fbSteps() { return FSTEPS.filter(function (t) { return t !== 'Link to character' || famLinkOn(); }); }
function renderFamBuild(body) {
  var r24 = FBLD.ruleset === '2024';
  var steps = fbSteps(), name = steps[FBLD.step] || 'Name';
  var kids = [
    rulesetSwitchEl('fb-rules', FBLD.ruleset || '2014', function (m) {
      FBLD.ruleset = m;
      closeFamPop();
      var matched = famFormFor(FBLD.form, m === '2024') || famFormByNameFor(FBLD.typed, m === '2024');
      if (matched) { FBLD.form = matched.k; FBLD.typed = ''; }
      else if (FBLD.form) { FBLD.form = ''; }
      renderFamBuild(body);
    }, 'Locked to this familiar once created.'),
    el('div', { class: 'bprog' }, [el('span', { id: 'fb-step', text: 'Step ' + (FBLD.step + 1) + ' of ' + steps.length + ': ' + name }),
    el('div', { class: 'bbar' }, [el('i', { style: 'width:' + Math.round((FBLD.step + 1) / steps.length * 100) + '%' })])])];
  var card = el('div', { class: 'pcard bcard' });
  var form = famFormFor(FBLD.form, r24);
  if (name === 'Name') {
    var inp = el('input', { type: 'text', id: 'fb-name', autocomplete: 'off', autocapitalize: 'words', placeholder: 'Familiar name' });
    inp.value = FBLD.name; inp.addEventListener('input', function () { FBLD.name = inp.value; });
    card.append(el('h2', { text: 'What is your familiar called?' }), el('label', { class: 'f' }, [el('span', { class: 'lbl', text: 'Name' }), inp]));
  } else if (name === 'Type') {
    var box = famPreviewBox('fb-preview');
    var combo = famTypeCombo(form ? form.n : FBLD.typed, function (f) { FBLD.form = f.k; FBLD.typed = ''; famShowPreview(box, f, FBLD.spirit); }, function (v) { FBLD.typed = v; FBLD.form = (famFormByNameFor(v, r24) || {}).k || ''; famShowPreview(box, famFormFor(FBLD.form, r24), FBLD.spirit); }, false, 'fb-type', { ruleset: r24 ? '2024' : '2014' });
    card.append(el('h2', { text: 'Pick a type' }), el('p', { class: 'phint', text: 'Pick from the list to fill its stats, or type your own.' }), el('label', { class: 'f' }, [el('span', { class: 'lbl', text: 'Type' }), combo]), box);
    famShowPreview(box, form, FBLD.spirit);
  } else if (name === 'Spirit') {
    var box2 = famPreviewBox('fb-preview');
    var sp = famSpiritSelect(FBLD.spirit, function (v) { FBLD.spirit = v; famShowPreview(box2, form, v); if (!form) box2.hidden = true; }, false, 'fb-spirit');
    card.append(el('h2', { text: 'Celestial, fey or fiend?' }), el('p', { class: 'phint', text: 'Find Familiar spirits take the form of a beast. This sets the creature type, for example "Tiny fey (raven form)".' }),
      el('label', { class: 'f' }, [el('span', { class: 'lbl', text: 'Spirit' }), sp]), box2);
    famShowPreview(box2, form, FBLD.spirit);
  } else if (name === 'Link to character') {
    var os = famOwnerSelect(FBLD.owner, 'fb-owner');
    os.addEventListener('change', function () { FBLD.owner = os.value; });
    card.append(el('h2', { text: 'Whose familiar is it?' }), el('p', { class: 'phint', text: 'Optional. You can link or unlink it later on the character sheet.' }), el('label', { class: 'f' }, [el('span', { class: 'lbl', text: 'Link to character' }), os]));
  } else if (name === 'Portrait') {
    card.append(el('h2', { text: 'Add a portrait?' }), fbPortrait(FBLD, function () { renderFamBuild(body); }));
  } else {
    card.append(el('h2', { text: FBLD.name.trim() || 'New familiar' }));
    var own = FBLD.owner ? loadOne(FBLD.owner) : null;
    card.append(el('p', { class: 'cnote', text: 'Type: ' + (famTypeText(form, FBLD.spirit, FBLD.typed) || '\u2014') + (own ? '   \u00b7   Familiar of ' + sheetName(own) : '') }));
    famPreviewLines(form, FBLD.spirit).slice(1).forEach(function (x) { card.append(el('p', { class: 'cnote', text: x })); });
    if (FBLD.portrait) card.append(el('img', { class: 'fbdonepic', src: FBLD.portrait, alt: '' }));
  }
  kids.push(card);
  var last = FBLD.step === steps.length - 1;
  kids.push(el('div', { class: 'r2 bnav' }, [
    el('button', { class: 'btn alt', id: 'fb-back', text: FBLD.step === 0 ? 'Cancel' : '\u2039 Back', onclick: function () { if (FBLD.step === 0) { FBLD = null; go('#/'); } else { FBLD.step--; renderFamBuild(body); window.scrollTo(0, 0); } } }),
    last ? el('button', { class: 'btn', id: 'fb-create', text: 'Create familiar', onclick: function () {
      var s = famCreate(FBLD); FBLD = null; if (s) go('#/sheet/' + s.id);
    } }) : el('button', { class: 'btn', id: 'fb-next', text: 'Next \u203A', onclick: function () { FBLD.step++; renderFamBuild(body); window.scrollTo(0, 0); } })]));
  body.replaceChildren.apply(body, kids);
}
function fbPortrait(W, rerender) {
  var wrap = el('div', { class: 'portrait' });
  var file = el('input', { type: 'file', accept: 'image/*', hidden: true, id: 'portrait-file' });
  var thumb = el('div', { class: 'pthumb sq', id: 'portrait-thumb' });
  if (W.portrait) thumb.append(el('img', { src: W.portrait, alt: 'Portrait' })); else thumb.append(el('span', { text: 'No portrait' }));
  function take(p) { thumb.classList.add('busy'); p.then(function (u) { W.portrait = u; }, function () { toast('Could not read that photo.', 4000); }).then(rerender); }
  file.addEventListener('change', function () { var f = file.files && file.files[0]; file.value = ''; if (f) take(compressPhoto(f)); });
  var btns = [el('button', { type: 'button', class: 'btn small', id: 'portrait-choose', text: W.portrait ? 'Change photo' : 'Choose photo', onclick: function () { file.click(); } })];
  if (ST.art) btns.push(el('button', { type: 'button', class: 'btn alt small', id: 'portrait-art', text: 'Create art from description', onclick: function () {
    artDialog({ type: 'familiar', data: { name: W.name, type: (famFormFor(W.form, W.ruleset === '2024') || {}).n || W.typed } }, function (f) { take(compressPhoto(f)); });
  } }));
  if (W.portrait) btns.push(el('button', { type: 'button', class: 'btn danger small', id: 'portrait-remove', text: 'Remove', onclick: function () { W.portrait = ''; rerender(); } }));
  wrap.append(thumb, el('div', { class: 'pinfo' }, [el('div', { class: 'pbtns' }, btns), el('p', { class: 'phint', text: 'Optional. Pick a photo from your library or take one.' })]), file);
  return wrap;
}

/* ---------- routing & boot ---------- */
function route() {
  if (equipPopEl) closeEquipmentPopup();
  var h = location.hash, m = /^#\/sheet\/([A-Za-z0-9_-]+)$/.exec(h), im = /^#\/import\/([A-Za-z0-9_-]+)$/.exec(h);
  if (m) viewSheet(m[1]);
  else if (im) importShared(im[1]);
  else if (h === '#/build' && ST.build) viewBuild();
  else if (h === '#/familiar' && ST.build) viewFamBuild();
  else { viewList(); if (h.indexOf('#/join/') === 0) tableHandleJoinLink(); }
}


/* =====================================================================
   v22: Table connect (player side). Only active when Settings > Table connect is on.
   Sends a small session summary of one character to the DM device. Never full sheets or notes.
   ===================================================================== */
var tableConn = null, tableSheetId = null, tableStatus = '';
function tableWanted() {
  try { var o = JSON.parse(sessionStorage.getItem('cs-table-join') || 'null'); return o && o.code && o.id ? o : null; } catch (e) { return null; }
}
function tableRemember(o) { try { if (o) sessionStorage.setItem('cs-table-join', JSON.stringify(o)); else sessionStorage.removeItem('cs-table-join'); } catch (e) { /* ignore */ } }
function loadTableLib() {
  if (window.CSTable) return Promise.resolve();
  return loadScript('table.js').then(function () {
    if (window.CS_TABLE_MOCK || window.Peer) return;
    return loadScript('vendor/peerjs.min.js');
  });
}
function tableSummary(s) {
  var d = s.data, out = { v: 1, id: s.id, type: s.type, name: sheetName(s) };
  var hpMax = s.type === 'familiar' ? d.hp : d.hp_max;
  out.hp = d.hp_current != null && d.hp_current !== '' ? String(d.hp_current) : (hpMax != null ? String(hpMax) : '');
  out.hpMax = hpMax != null ? String(hpMax) : '';
  out.hpTemp = d.hp_temp ? String(d.hp_temp) : '';
  out.ac = d.ac != null ? String(d.ac) : '';
  var conds = conditionsFor(s).filter(function (c) { return d['cond_' + c[0]]; }).map(function (c) { return c[1]; });
  var ex = num(d.cond_exhaustion) || 0; if (ex > 0) conds.push('Exhaustion ' + ex);
  out.conditions = conds;
  out.slots = [];
  if (s.type === 'character') LEVELS.forEach(function (n) {
    var t = num(d['slots_' + n + '_total']);
    if (isFinite(t) && t > 0) out.slots.push({ l: n, used: Math.max(0, num(d['slots_' + n + '_expended']) || 0), max: t });
  });
  out.conc = String(d.conc_spell || '').trim();
  if (typeof d.portrait === 'string' && /^data:image\//.test(d.portrait)) out.portrait = d.portrait;
  miniSummary(s, out);   // v46: which 3D mini stands for this sheet on the DM map
  var fam = broughtFamiliar(s);
  if (fam) {
    var fs = tableSummaryRaw(fam);
    out.familiar = { id: fam.id, name: fs.name, hp: fs.hp, hpMax: fs.hpMax, ac: fs.ac, portrait: fs.portrait || '', ftype: fs.ftype || '', mini: fs.mini || '' };
  }
  return out;
}
/* =====================================================================
   v46: the sheet's table mini. With Settings > Mini-style tokens on, the DM map shows each character as a
   sculpted 3D mini of its 2014 class (Male or Female) and each familiar as its Find Familiar form.
   Saved on the sheet (mini_sex, mini_class, mini_fam) and sent in the table summary. Locked sheets can't change it. */
var MINI_CLASS_KEYS = ['barbarian', 'bard', 'cleric', 'druid', 'fighter', 'monk', 'paladin', 'ranger', 'rogue', 'sorcerer', 'warlock', 'wizard'];
var MINI_RACES = [['human', 'Human'], ['elf', 'Elf'], ['dwarf', 'Dwarf'], ['halfling', 'Halfling'], ['dragonborn', 'Dragonborn'], ['gnome', 'Gnome'], ['half-elf', 'Half-Elf'], ['half-orc', 'Half-Orc'], ['tiefling', 'Tiefling'], ['kobold', 'Kobold'], ['goliath', 'Goliath'], ['aasimar', 'Aasimar'], ['tabaxi', 'Tabaxi'], ['tortle', 'Tortle'], ['goblin', 'Goblin'], ['firbolg', 'Firbolg'], ['kenku', 'Kenku'], ['genasi', 'Genasi'], ['warforged', 'Warforged'], ['harengon', 'Harengon'], ['aarakocra', 'Aarakocra'], ['bugbear', 'Bugbear'], ['centaur', 'Centaur'], ['changeling', 'Changeling'], ['deep-gnome', 'Deep Gnome'], ['duergar', 'Duergar'], ['eladrin', 'Eladrin'], ['fairy', 'Fairy'], ['hobgoblin', 'Hobgoblin'], ['lizardfolk', 'Lizardfolk'], ['orc', 'Orc'], ['githyanki', 'Githyanki'], ['githzerai', 'Githzerai'], ['minotaur', 'Minotaur'], ['satyr', 'Satyr'], ['shadar-kai', 'Shadar-kai'], ['shifter', 'Shifter'], ['triton', 'Triton'], ['yuan-ti', 'Yuan-ti'], ['leonin', 'Leonin'], ['owlin', 'Owlin'], ['loxodon', 'Loxodon'], ['kalashtar', 'Kalashtar'], ['vedalken', 'Vedalken'], ['simic-hybrid', 'Simic Hybrid'], ['kender', 'Kender'], ['grung', 'Grung'], ['locathah', 'Locathah'], ['astral-elf', 'Astral Elf'], ['autognome', 'Autognome'], ['giff', 'Giff'], ['hadozee', 'Hadozee'], ['plasmoid', 'Plasmoid'], ['thri-kreen', 'Thri-kreen']];
var MINI_RACE_KEYS = MINI_RACES.map(function (r) { return r[0]; });
function miniRaceLabel(k) { for (var i = 0; i < MINI_RACES.length; i++) if (MINI_RACES[i][0] === k) return MINI_RACES[i][1]; return miniCap(String(k || '')); }
function miniRaceOf(txt) {
  var s = String(txt || '').toLowerCase();
  if (/\bhalf[\s-]?elf\b/.test(s)) return 'half-elf';
  if (/\bhalf[\s-]?orc\b/.test(s)) return 'half-orc';
  // v69: Batch 2 races; Shadar-kai / Yuan-ti checked before 'elf', with space or hyphen variants.
  if (/\bshadar[\s-]?kai\b/.test(s)) return 'shadar-kai';
  if (/\byuan[\s-]?ti\b/.test(s)) return 'yuan-ti';
  var order2 = ['githyanki', 'githzerai', 'minotaur', 'satyr', 'shifter', 'triton', 'leonin', 'owlin'];
  for (var q2 = 0; q2 < order2.length; q2++) if (new RegExp('\\b' + order2[q2] + '\\b').test(s)) return order2[q2];
  // v79: Batch 3 races; Astral Elf / Simic Hybrid checked before 'elf' and the rest, with space or hyphen variants.
  if (/\bastral[\s-]?elf\b/.test(s)) return 'astral-elf';
  if (/\bsimic[\s-]?hybrid\b/.test(s)) return 'simic-hybrid';
  if (/\bthri[\s-]?kreen\b/.test(s)) return 'thri-kreen';
  var order3 = ['loxodon', 'kalashtar', 'vedalken', 'kender', 'grung', 'locathah', 'autognome', 'giff', 'hadozee', 'plasmoid'];
  for (var q3 = 0; q3 < order3.length; q3++) if (new RegExp('\\b' + order3[q3] + '\\b').test(s)) return order3[q3];
  // v66: Batch 1 races, checked before 'gnome' / 'elf' so "Deep Gnome" never maps to gnome.
  if (/\bdeep[\s-]?gnome\b|\bsvirfneblin\b/.test(s)) return 'deep-gnome';
  if (/\beladrin\b/.test(s)) return 'eladrin';
  var order = ['aarakocra', 'bugbear', 'centaur', 'changeling', 'duergar', 'fairy', 'hobgoblin', 'lizardfolk', 'orc', 'dragonborn', 'warforged', 'tiefling', 'halfling', 'harengon', 'goliath', 'aasimar', 'firbolg', 'tabaxi', 'tortle', 'goblin', 'genasi', 'kobold', 'dwarf', 'gnome', 'kenku', 'human', 'elf'];
  for (var i = 0; i < order.length; i++) if (new RegExp('\\b' + order[i] + '\\b').test(s)) return order[i];
  return '';
}
function miniOkRace(v) { return MINI_RACE_KEYS.indexOf(v) >= 0; }
var MINI_FAM_FORMS = [['bat', 'Bat'], ['cat', 'Cat'], ['crab', 'Crab'], ['frog', 'Frog (toad)'], ['hawk', 'Hawk'], ['lizard', 'Lizard'], ['octopus', 'Octopus'], ['owl', 'Owl'],
  ['quipper', 'Quipper (fish)'], ['rat', 'Rat'], ['raven', 'Raven'], ['sea-horse', 'Sea horse'], ['snake', 'Snake (Poisonous / Venomous)'], ['spider', 'Spider'], ['weasel', 'Weasel'],
  ['badger', 'Badger'], ['deer', 'Deer'], ['eagle', 'Eagle'], ['goat', 'Goat'], ['scorpion', 'Scorpion'], ['vulture', 'Vulture'],
  ['imp', 'Imp', 'imp'], ['pseudodragon', 'Pseudodragon'], ['quasit', 'Quasit', 'quasit'], ['skeleton', 'Skeleton', 'skeleton'],
  ['slaad-tadpole', 'Slaad Tadpole'], ['sphinx-of-wonder', 'Sphinx of Wonder'], ['sprite', 'Sprite', 'sprite'], ['homunculus', 'Homunculus']];
function miniFamVal(f) { return f[2] || ('fam-' + f[0]); }
function miniCap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function miniClassOf(txt) {
  var s = String(txt || '').toLowerCase(), best = '', at = 1e9;
  MINI_CLASS_KEYS.forEach(function (c) { var m = new RegExp('\\b' + c + '\\b').exec(s); if (m && m.index < at) { at = m.index; best = c; } });
  return best;
}
function miniFamOf(txt) {
  var s = String(txt || '').toLowerCase();
  var alias = [
    ['sphinx of wonder', 'sphinx-of-wonder'], ['sphinx', 'sphinx-of-wonder'],
    ['slaad tadpole', 'slaad-tadpole'], ['slaad', 'slaad-tadpole'],
    ['pseudodragon', 'pseudodragon'], ['homunculus', 'homunculus'],
    ['venomous snake', 'snake'], ['poisonous snake', 'snake'],
    ['sea horse', 'sea-horse'], ['seahorse', 'sea-horse'], ['quipper', 'quipper'], ['fish', 'quipper'],
    ['toad', 'frog'], ['crow', 'raven'], ['snake', 'snake'], ['serpent', 'snake']
  ];
  for (var i = 0; i < alias.length; i++) if (s.indexOf(alias[i][0]) >= 0) return alias[i][1];
  for (var j = 0; j < MINI_FAM_FORMS.length; j++) {
    if (new RegExp('\\b' + MINI_FAM_FORMS[j][0].replace(/-/g, '[\\s-]+') + 's?\\b').test(s)) return MINI_FAM_FORMS[j][0];
  }
  return '';
}
function miniFamEntry(k) {
  for (var i = 0; i < MINI_FAM_FORMS.length; i++) if (MINI_FAM_FORMS[i][0] === k) return MINI_FAM_FORMS[i];
  return null;
}
function miniOkClass(v) { return MINI_CLASS_KEYS.indexOf(v) >= 0 || v === 'adventurer'; }
function miniOkFam(v) { return MINI_FAM_FORMS.some(function (f) { return miniFamVal(f) === v; }); }
function miniSheetMonster(sheet) {   // v86: monster mini chosen on the sheet (or the monster hero's own monster)
  var d = sheet.data || {};
  if (sheet.type !== 'character') return '';
  if (typeof d.mini_monster === 'string' && d.mini_monster && monsterHeroList().some(function (n) { return monsterHeroMini(n) === d.mini_monster; })) return d.mini_monster;
  if (isMonsterHero(sheet)) return monsterHeroMini(d.monster_hero);
  return '';
}
function miniSheetKey(sheet) {
  var d = sheet.data || {};
  if (sheet.type === 'familiar') {
    if (miniOkFam(d.mini_fam)) return d.mini_fam;
    var fe = miniFamEntry(miniFamOf(d.type) || miniFamOf(d.name) || 'owl');
    return fe ? miniFamVal(fe) : 'fam-owl';
  }
  var mm = miniSheetMonster(sheet);
  if (mm) return mm;   // v86
  var c = miniOkClass(d.mini_class) ? d.mini_class : (miniClassOf(d.class_level) || 'adventurer');
  var sx = d.mini_sex === 'f' ? 'f' : 'm';
  if (c === 'adventurer') return 'adventurer-' + sx;
  var r = (miniOkRace(d.mini_race) ? d.mini_race : miniRaceOf(d.race)) || 'human';
  return r + '-' + c + '-' + sx;
}
function miniSummary(s, out) {
  var d = s.data || {};
  if (s.type === 'familiar') {
    out.ftype = String(d.type || '').slice(0, 40);
    if (miniOkFam(d.mini_fam)) out.mini = d.mini_fam;
  } else {
    out.cls = miniClassOf(d.class_level);
    out.sex = d.mini_sex === 'f' ? 'f' : 'm';
    if (miniOkClass(d.mini_class)) out.mini = d.mini_class;
    var mmk = miniSheetMonster(s);   // v86: monster mini + creature size for the DM map
    if (mmk) { out.mmini = mmk; var msz = monsterHeroSize(mmk.replace(/-/g, ' '), isMonsterHero(s) ? d.monster_hero_rs : '2014'); if (msz) out.msize = msz; }
    out.race = miniRaceOf(d.race);
    if (miniOkRace(d.mini_race)) out.miniRace = d.mini_race;
  }
  return out;
}
function miniControl(sheet) {
  var d = sheet.data, wrap = el('div', { class: 'minictl', id: 'mini-ctl' });
  function render() {
    var locked = isLocked(sheet), key = miniSheetKey(sheet);
    var pv = el('div', { class: 'minipv', 'aria-hidden': 'true' }, [el('span', { class: 'minipvstand' }),
      el('img', { class: 'minipvimg', id: 'mini-preview', src: 'minis/' + key + '.webp', alt: '', 'data-key': key, draggable: 'false' })]);
    var kids = [];
    if (sheet.type === 'familiar') {
      var fk = miniFamOf(d.type) || miniFamOf(d.name);
      var fsel = el('select', { id: 'mini-fam', class: 'minisel', 'aria-label': 'Familiar mini', disabled: locked },
        [el('option', { value: '', text: 'Auto: ' + (fk && miniFamEntry(fk) ? miniFamEntry(fk)[1] : 'Owl') + ' (from Type)' })].concat(
        MINI_FAM_FORMS.map(function (f) { return el('option', { value: miniFamVal(f), text: f[1] }); })));
      fsel.value = miniOkFam(d.mini_fam) ? d.mini_fam : '';
      fsel.addEventListener('change', function () { if (isLocked(sheet)) { render(); return; } if (fsel.value) d.mini_fam = fsel.value; else delete d.mini_fam; touch(sheet); render(); });
      kids.push(el('label', { class: 'minifld' }, [el('span', { class: 'lbl', text: 'Mini' }), fsel]));
    } else {
      var sx = d.mini_sex === 'f' ? 'f' : 'm';
      kids.push(el('div', { class: 'minifld' }, [el('span', { class: 'lbl', text: 'Mini figure' }),
        el('div', { class: 'seg minisex', role: 'radiogroup', 'aria-label': 'Mini: male or female' }, [['m', 'Male'], ['f', 'Female']].map(function (o) {
          return el('button', { type: 'button', class: 'segb' + (sx === o[0] ? ' on' : ''), id: 'mini-sex-' + o[0], role: 'radio', 'aria-checked': String(sx === o[0]), text: o[1], disabled: locked,
            onclick: function () { if (isLocked(sheet) || sx === o[0]) return; d.mini_sex = o[0]; touch(sheet); render(); } });
        }))]));
      if (monsterHeroesOn()) {   // v86: Monster drop-down above Race
        var curM = typeof d.mini_monster === 'string' ? d.mini_monster : '';
        var autoM = isMonsterHero(sheet) ? monsterHeroMini(d.monster_hero) : '';
        var msel = el('select', { id: 'mini-monster', class: 'minisel', 'aria-label': 'Monster mini', disabled: locked },
          [el('option', { value: '', text: autoM ? 'Auto: ' + d.monster_hero + ' (this hero\u2019s monster)' : 'None (use Race below)' })].concat(
          monsterHeroList().map(function (n) { return el('option', { value: monsterHeroMini(n), text: n }); })));
        msel.value = curM && monsterHeroList().some(function (n) { return monsterHeroMini(n) === curM; }) ? curM : '';
        msel.addEventListener('change', function () {
          if (isLocked(sheet)) { render(); return; }
          if (msel.value) d.mini_monster = msel.value; else if (isMonsterHero(sheet)) d.mini_monster = monsterHeroMini(d.monster_hero); else delete d.mini_monster;
          touch(sheet); render();
        });
        kids.push(el('label', { class: 'minifld' }, [el('span', { class: 'lbl', text: 'Monster' }), msel]));
      }
      var rk = miniRaceOf(d.race);
      var rsel = el('select', { id: 'mini-race', class: 'minisel', 'aria-label': 'Race mini', disabled: locked },
        [el('option', { value: '', text: 'Auto: ' + (rk ? miniRaceLabel(rk) : 'Human') + ' (from race)' })].concat(
        MINI_RACES.map(function (r) { return el('option', { value: r[0], text: r[1] }); })));
      rsel.value = miniOkRace(d.mini_race) ? d.mini_race : '';
      rsel.addEventListener('change', function () { if (isLocked(sheet)) { render(); return; } if (rsel.value) d.mini_race = rsel.value; else delete d.mini_race; touch(sheet); render(); });
      kids.push(el('label', { class: 'minifld' }, [el('span', { class: 'lbl', text: 'Race' }), rsel]));
      var ck = miniClassOf(d.class_level);
      var csel = el('select', { id: 'mini-class', class: 'minisel', 'aria-label': 'Class mini', disabled: locked },
        [el('option', { value: '', text: 'Auto: ' + (ck ? miniCap(ck) : 'Adventurer') + ' (from class)' })].concat(
        MINI_CLASS_KEYS.concat(['adventurer']).map(function (c) { return el('option', { value: c, text: miniCap(c) }); })));
      csel.value = miniOkClass(d.mini_class) ? d.mini_class : '';
      csel.addEventListener('change', function () { if (isLocked(sheet)) { render(); return; } if (csel.value) d.mini_class = csel.value; else delete d.mini_class; touch(sheet); render(); });
      kids.push(el('label', { class: 'minifld' }, [el('span', { class: 'lbl', text: 'Class mini' }), csel]));
    }
    kids.push(el('p', { class: 'phint', text: locked ? 'This sheet is locked. Unlock it to change its mini.' : 'How this ' + (sheet.type === 'familiar' ? 'familiar' : 'character') + ' stands on the DM\u2019s battle map when Mini-style tokens are on. The DM picks the stand color and size.' }));
    wrap.replaceChildren(pv, el('div', { class: 'miniopts' }, kids));
  }
  render();
  return wrap;
}
function tableSummaryRaw(s) {   // summary without the familiar part
  var keep = tableFamSent; tableFamSent = false;
  try { return tableSummary(s); } finally { tableFamSent = keep; }
}
var tableFamSent = true;   // v31: false while building the familiar's own summary
function broughtFamiliar(s) {
  if (!tableFamSent || !ST.table || !s || s.type !== 'character') return null;
  var w = tableWanted();
  if (!w || w.id !== s.id || !w.fam) return null;
  var f = loadOne(w.fam);
  return f && f.type === 'familiar' ? f : null;
}
function linkedFamiliarOf(s) {
  if (!s || s.type !== 'character') return null;
  var f = loadAll().filter(function (x) { return x.type === 'familiar' && x.owner === s.id; })[0];
  return f || null;
}
var tableLastSent = '', tableTimer = null, tableBeat = 0;
function tableSendSummary(force) {
  if (!tableConn || !tableSheetId || tableStatus !== 'connected') return;
  var s = loadOne(tableSheetId);
  if (!s) { tableLeave(); return; }
  var sum = tableSummary(s), js = JSON.stringify(sum);
  if (!force && js === tableLastSent) return;
  tableLastSent = js;
  tableConn.send({ type: 'summary', s: sum });
}
function tableStartWatch() {
  clearInterval(tableTimer);
  tableTimer = setInterval(function () { tableBeat++; if (tableBeat % 5 === 0) tableLastSent = ''; tableSendSummary(false); famTablePaint(); tablePaintIndicators();
    if (tableConn && tableStatus === 'connected' && tableBeat % 5 === 2) { try { tableConn.send({ type: 'ping' }); } catch (e) { /* ignore */ } } }, 1000);
}
function tableJoin(sheetId, code, famId) {
  code = window.CSTable.codeFromText(code);
  if (code.length < 4) { toast('Enter the join code from the DM.'); return; }
  if (tableConn) tableLeave(true);
  tableSheetId = sheetId; tableLastSent = '';
  if (famId === undefined) { var pw = tableWanted(); famId = pw && pw.id === sheetId && pw.code === code ? pw.fam : ''; }   // v31: resuming after a reload keeps the familiar
  tableRemember(famId ? { code: code, id: sheetId, fam: famId } : { code: code, id: sheetId });
  tableConn = window.CSTable.join(code, {
    onStatus: function (st) { tableStatus = st; tablePaintIndicators(); },
    onConnected: function () { tableLastSent = ''; tableSendSummary(true); if (ST.map && tableConn) tableConn.send({ type: 'mapneed' }); toast('Joined the table'); },
    onData: function (d) {
      if (d && d.type === 'famremoved') {   // v31: the DM removed the familiar on its own
        var w = tableWanted(); if (w && w.fam && (!d.id || w.fam === d.id)) { delete w.fam; tableRemember(w); tableLastSent = ''; toast('The DM removed your familiar from the table.', 4000); route(); }
        return;
      }
      pmOnData(d);
    },
    onKicked: function () { tableConn = null; tableSheetId = null; tableRemember(null); tableStatus = ''; pmReset(); toast('The DM ended your connection.'); route(); },
    onRemoved: function (d) {   // v25: removed or table reset by the DM; not a ban, can rejoin with the code
      tableConn = null; tableSheetId = null; tableRemember(null); tableStatus = ''; clearInterval(tableTimer); pmReset();
      toast(d && d.type === 'reset' ? 'The DM reset the table. You can join again with the code.' : 'The DM removed you from the table', 4500); route();
    }
  });
  tableStartWatch();
  tablePaintIndicators();
}
function tableLeave(silent) {
  if (tableConn) { try { tableConn.close(); } catch (e) { /* ignore */ } }
  tableConn = null; tableSheetId = null; tableStatus = ''; tableLastSent = '';
  clearInterval(tableTimer);
  tableRemember(null);
  pmReset();
  if (!silent) toast('Left the table');
  tablePaintIndicators();
}
function tableStatusText() {
  return tableStatus === 'connected' ? 'Connected to the table' : tableStatus === 'notfound' ? 'No table with that code yet, retrying\u2026' : tableStatus === 'reconnecting' ? 'Reconnecting\u2026' : 'Connecting\u2026';
}
function tablePaintIndicators() {
  document.querySelectorAll('.tableind').forEach(function (n) {
    var id = n.getAttribute('data-id');
    var mine = tableConn && id === tableSheetId;
    n.hidden = !mine;
    if (mine) { n.className = 'tableind ' + (tableStatus === 'connected' ? 'ok' : 'wait'); n.querySelector('.tabletxt').textContent = tableStatusText(); }
  });
  document.querySelectorAll('.tablejoin').forEach(function (b) {
    var id = b.getAttribute('data-id');
    b.hidden = !!(tableConn && id === tableSheetId);
  });
  document.querySelectorAll('.tableleave').forEach(function (b) { b.hidden = !(tableConn && b.getAttribute('data-id') === tableSheetId); });
  document.querySelectorAll('.tablemap').forEach(function (b) { b.hidden = !(ST.map && tableConn && b.getAttribute('data-id') === tableSheetId); });
  famTablePaint();
  document.querySelectorAll('#play-map-row').forEach(function (r) { r.hidden = !playMapWanted(loadOne(r.getAttribute('data-id'))); });
  if (!tableConn) pmFromPlay = '';
  if (pmOpen && !tableConn) pmClose();
  var ps = document.getElementById('pm-status'); if (ps) { ps.textContent = tableStatusText(); ps.className = 'tableind pmstat ' + (tableStatus === 'connected' ? 'ok' : 'wait'); }
}
function tableIndicator(id) {
  return el('div', { class: 'tableind', 'data-id': id, hidden: true, role: 'status' }, [el('span', { class: 'tabledot', 'aria-hidden': 'true' }), el('span', { class: 'tabletxt' })]);
}
function tableJoinDialog(sheetId) {
  var s = loadOne(sheetId); if (!s) return;
  var inp = el('input', { type: 'text', id: 'join-code', 'aria-label': 'Join code', placeholder: 'Join code', autocapitalize: 'characters', autocomplete: 'off', maxlength: '60', class: 'joincode' });
  var scanBox = el('div', { class: 'scanbox', id: 'join-scan', hidden: true });
  var stream = null, raf = 0;
  function stopScan() { cancelAnimationFrame(raf); if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; } scanBox.hidden = true; }
  var bring = null, linked = ST.table ? linkedFamiliarOf(s) : null;
  function doJoin(code) { var fid = bring && bring.checked && linked ? linked.id : ''; stopScan(); closeModal(); loadTableLib().then(function () { tableJoin(sheetId, code, fid); route(); }, function () { toast('Could not load table connect. Check your connection once.', 4000); }); }
  var kids = [el('p', { class: 'mmsg', text: 'Join as ' + sheetName(s) + '. Enter the code shown on the DM screen, or scan its QR code.' }), inp];
  if (linked) {
    bring = el('input', { type: 'checkbox', id: 'join-bring-fam', class: 'mapchk' }); bring.checked = false;
    kids.push(el('label', { class: 'bringfam', for: 'join-bring-fam' }, [bring, el('span', { text: 'Bring ' + sheetName(linked) + ' (familiar)' })]));
  }
  kids.push(el('button', { class: 'btn', id: 'join-go', text: 'Join', onclick: function () { doJoin(inp.value); } }));
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.BarcodeDetector) {
    kids.push(el('button', { class: 'btn alt', id: 'join-scan-btn', text: 'Scan QR code', onclick: function () {
      scanBox.hidden = false;
      var video = el('video', { playsinline: true, muted: true, autoplay: true });
      scanBox.replaceChildren(video);
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(function (st) {
        stream = st; video.srcObject = st; video.play().catch(function () {});
        var det = new window.BarcodeDetector({ formats: ['qr_code'] });
        (function tick() {
          if (!stream) return;
          det.detect(video).then(function (codes) {
            if (codes && codes.length) { inp.value = window.CSTable.codeFromText(codes[0].rawValue); doJoin(inp.value); return; }
            raf = requestAnimationFrame(tick);
          }, function () { raf = requestAnimationFrame(tick); });
        })();
      }, function () { scanBox.replaceChildren(el('p', { class: 'pnote', text: 'Camera not available. Type the code instead, or scan the QR with your phone camera.' })); });
    } }));
  } else {
    kids.push(el('p', { class: 'phint', text: 'You can also scan the DM\u2019s QR code with your phone camera; it opens this app with the code filled in.' }));
  }
  kids.push(scanBox, el('button', { class: 'btn alt', id: 'join-cancel', text: 'Cancel', onclick: function () { stopScan(); closeModal(); } }));
  openModal('Join table', kids);
}
function tableCardControls(s) {
  if (!ST.table) return null;
  return el('div', { class: 'tablerow', 'data-id': s.id }, [
    el('button', { type: 'button', class: 'btn alt small tablejoin', 'data-id': s.id, text: 'Join table', onclick: function () { tableJoinDialog(s.id); } }),
    tableIndicator(s.id),
    ST.map ? el('button', { type: 'button', class: 'btn alt small tablemap', 'data-id': s.id, text: 'Map', hidden: true, onclick: pmShow }) : null,
    el('button', { type: 'button', class: 'btn alt small tableleave', 'data-id': s.id, text: 'Leave table', onclick: function () { tableLeave(); } }),
    famTableBtn(s)]);
}
function famTableBtn(s) {
  var linked = linkedFamiliarOf(s); if (!linked) return null;
  var w = tableWanted();
  var brought = !!(w && w.id === s.id && w.fam);
  return el('button', { type: 'button', class: 'btn alt small tablefam', 'data-id': s.id, 'data-fam': linked.id, hidden: !(tableConn && tableSheetId === s.id),
    text: brought ? 'Remove ' + sheetName(linked) : 'Bring ' + sheetName(linked),
    onclick: function () {
      var w = tableWanted(); if (!w || !tableConn || tableSheetId !== s.id) return;
      if (w.fam) { delete w.fam; tableRemember(w); toast(sheetName(linked) + ' removed from the table'); }
      else { w.fam = linked.id; tableRemember(w); toast(sheetName(linked) + ' joins the table'); }
      tableLastSent = ''; tableSendSummary(true);
      route();
    } });
}
function famTablePaint() {
  document.querySelectorAll('.tablefam').forEach(function (b) {
    var id = b.getAttribute('data-id');
    b.hidden = !(tableConn && id === tableSheetId);
    var w = tableWanted(), f = loadOne(b.getAttribute('data-fam'));
    if (f) b.textContent = (w && w.id === id && w.fam ? 'Remove ' : 'Bring ') + sheetName(f);
  });
}
function tableResume() {
  if (!ST.table || tableConn) return;
  var w = tableWanted(); if (!w || !loadOne(w.id)) return;
  loadTableLib().then(function () { if (!tableConn) tableJoin(w.id, w.code); }, function () { /* offline */ });
}
function tableHandleJoinLink() {
  var m = /^#\/join\/([A-Za-z0-9]{4,8})$/.exec(location.hash);
  if (!m) return false;
  history.replaceState(null, '', location.pathname + location.search + '#/');
  if (!ST.table) { toast('Turn on Settings \u203a Table connect to join a table.', 4500); return false; }
  var code = m[1].toUpperCase();
  setTimeout(function () {
    var sheets = loadAll();
    if (!sheets.length) { toast('Create a character first, then join.'); return; }
    var sel = el('select', { id: 'join-who', 'aria-label': 'Join as' });
    sheets.forEach(function (s) { sel.append(el('option', { value: s.id, text: sheetName(s) })); });
    openModal('Join table ' + code, [el('p', { class: 'mmsg', text: 'Which character is joining?' }), sel,
      el('button', { class: 'btn', id: 'join-who-go', text: 'Join', onclick: function () { var id = sel.value; closeModal(); loadTableLib().then(function () { tableJoin(id, code); route(); }); } }),
      el('button', { class: 'btn alt', text: 'Cancel', onclick: closeModal })]);
  }, 0);
  return false;
}
function dmLinkRow() {
  if (!ST.dm) return null;
  // v26: header button next to the Settings cog, same size and shape as the cog
  return el('a', { class: 'hdr-pdf gear dmhdr', id: 'dm-tools-link', href: 'dm.html', 'aria-label': 'DM tools', title: 'DM tools', text: 'DM' });
}
function aiDmLinkRow() {
  // v80: AI DM button right next to the DM button, only while Settings > Table & DM > AI Dungeon Master is on
  if (!ST.aiDm) return null;
  return el('a', { class: 'hdr-pdf gear dmhdr aidmhdr', id: 'ai-dm-link', href: 'dm.html?aidm=1', 'aria-label': 'AI Dungeon Master', title: 'AI Dungeon Master', text: 'AI DM' });
}
window.addEventListener('hashchange', route);
window.addEventListener('pageshow', function (e) { if (e.persisted) route(); });
requestPersist();
applyTheme();
try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme); } catch (e) { /* old Safari */ }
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
  window.__sheetsAudio = function () { return { AMB: AMB, AC: AC }; };
/* =====================================================================
   v23: player map view. Only when Settings > Table map is on and this character is joined.
   Receives the map, tokens and the fog players may see from the DM. Can move only its own token,
   and only while the DM allows it. Never changes the sheet. */
var pmState = null, pmImg = '', pmImgId = '', pmRx = null, pmOpen = false,
  pmFamState = null, pmFamImg = '', pmFamRx = null, pmSel = 'me';   // v31: the familiar's table when it is elsewhere, and which token is being moved
var pmCanvas = null, pmBox = null, pmDrag = null, pmLibP = null;
function pmWanted() { return ST.map && !!tableConn; }
function pmLoad() {
  if (window.CSMap) return Promise.resolve();
  if (!pmLibP) pmLibP = loadScript('map.js').then(function () { return loadScript('map-addons.js').catch(function () {}); }).then(function () { return loadScript('fx.js').catch(function () { /* add-ons optional */ }); });
  return pmLibP;
}
function pmReset() { pmState = null; pmImg = ''; pmImgId = ''; pmRx = null; pmFamState = null; pmFamImg = ''; pmFamRx = null; pmSel = 'me'; if (pmOpen) pmClose(); }
function pmOnData(d) {
  if (d && typeof d === 'object' && typeof d.type === 'string' && d.type.indexOf('aidm') === 0) { if (window.CSAIPlayer) { try { window.CSAIPlayer.onData(d); } catch (e) { /* ignore */ } } return; }   // v80: AI DM messages
  if (ST.map && d && typeof d === 'object' && d.type === 'mappin') { pmPingIn(d); return; }   // v51
  if (!ST.map || !d || typeof d !== 'object' || (d.type !== 'mapimg' && d.type !== 'mapstate' && d.type !== 'mapfamstate')) return;
  pmLoad().then(function () {
    var imageDone = true;
    if (d.fam && d.type === 'mapimg') {
      if (d.n === 0) { pmFamImg = ''; }
      else { if (!pmFamRx) pmFamRx = new window.CSMap.ImageRx(); var gf = pmFamRx.add(d); if (gf) pmFamImg = gf.img; imageDone = !!gf; }
    } else if (d.type === 'mapfamstate') {
      pmFamState = d;
    } else if (d.type === 'mapimg') {
      if (d.n === 0) { pmImg = ''; pmImgId = ''; }
      else { if (!pmRx) pmRx = new window.CSMap.ImageRx(); var got = pmRx.add(d); if (got) { pmImg = got.img; pmImgId = got.id; } imageDone = !!got; }
    } else { pmState = d; if (!d.fam) pmFamState = null; }
    if (d.type === 'mapimg' && !imageDone && d.n > 28) return;
    tablePaintIndicators();
    if (pmOpen) pmDraw();
  }, function () { /* offline */ });
}
function pmHasFam() { return !!(pmState && pmState.fam); }
function pmView() {   // v31: the table shown: the familiar's own table only while "Moving: familiar" is selected and it is elsewhere
  if (pmHasFam() && pmSel === 'fam' && pmFamState) return { st: pmFamState, img: pmFamImg };
  return { st: pmState, img: pmImg };
}
function pmTokens() {
  var v = pmView(), st = v.st;
  return (st && st.tokens || []).map(function (t) {
    var c = {}; Object.keys(t).forEach(function (k) { c[k] = t[k]; });
    c.mine = !!(st.me && t.kind === 'pc' && (t.sheetId === st.me || (st.fam && t.sheetId === st.fam)));
    return c;
  });
}
function pmSelSheet() {
  if (!pmState) return '';
  return pmHasFam() && pmSel === 'fam' ? pmState.fam : pmState.me;
}
function pmMovingBar() {
  var bar = document.getElementById('pm-moving');
  if (!pmHasFam()) { if (bar) bar.remove(); return; }
  var host = document.getElementById('pmap'); if (!host) return;
  if (!bar) {
    bar = el('div', { class: 'pmmoving', id: 'pm-moving' }, [el('span', { class: 'pmmovinglbl', text: 'Moving:' }),
      el('div', { class: 'seg', role: 'radiogroup', 'aria-label': 'Moving' }, [['me', 'pm-move-me'], ['fam', 'pm-move-fam']].map(function (k) {
        return el('button', { type: 'button', class: 'segb', id: k[1], role: 'radio', onclick: function () { pmSel = k[0]; pmDraw(); } });
      }))]);
    var box = document.getElementById('pm-box'); host.insertBefore(bar, box);
  }
  var ft = pmFamToken();
  var names = { me: pmOwnName(pmState.me), fam: ft ? ft.name : 'Familiar' };
  bar.querySelector('#pm-move-me').textContent = names.me;
  bar.querySelector('#pm-move-fam').textContent = names.fam;
  ['me', 'fam'].forEach(function (k) { var b = bar.querySelector(k === 'me' ? '#pm-move-me' : '#pm-move-fam'); b.classList.toggle('on', pmSel === k); b.setAttribute('aria-checked', String(pmSel === k)); });
}
function pmFamToken() {
  var all = ((pmState && pmState.tokens) || []).concat((pmFamState && pmFamState.tokens) || []);
  return all.filter(function (t) { return pmState && t.sheetId === pmState.fam; })[0] || null;
}
function pmOwnName(sid) {
  var s = sid ? loadOne(sid) : null;
  if (s) return sheetName(s);
  var t = ((pmState && pmState.tokens) || []).filter(function (q) { return q.sheetId === sid; })[0];
  return t ? t.name : 'Me';
}
function pmDraw() {
  if (!pmOpen || !pmCanvas || !window.CSMap) return;
  var msg = document.getElementById('pm-msg'), hint = document.getElementById('pm-hint');
  if (!pmState) {
    if (msg) { msg.hidden = false; msg.textContent = tableStatus === 'connected' ? 'Waiting for the DM to share a map\u2026' : tableStatusText(); }
    pmCanvas.hidden = true; if (hint) hint.textContent = '';
    return;
  }
  if (msg) msg.hidden = true;
  pmCanvas.hidden = false;
  var v = pmView(), vs = v.st;
  window.CSMap.fitCanvas(pmCanvas, pmBox, vs.w, vs.h);
  window.CSMap.draw(pmCanvas, { img: v.img, grid: vs.grid, cols: vs.cols, fog: vs.fogOn ? vs.fog : null, tokens: pmTokens(), dm: false, redraw: pmDraw, minis: !!vs.minis, props: vs.props || null,
    aoe: vs.aoe || null, pins: vs.pins || null, strokes: vs.strokes || null, hazards: vs.hazards || null, statusesOn: vs.statusesOn !== false, ruler: pmRulerDrag, texts: vs.texts || null });   // v52 + v63 + v94
  if (window.CSFx) window.CSFx.attach(pmCanvas, vs.fx || null);   // v41: the DM decides which add-ons players see
  pmPingTool();   // v51
  pmRulerTool();   // v63
  pmCanvas.setAttribute('data-map', JSON.stringify({ img: v.img.length, imgId: vs.imgId, grid: !!vs.grid, fogOn: !!vs.fogOn, allowMove: !!vs.allowMove, me: vs.me, fam: pmState.fam || '', sel: pmSelSheet(), table: vs.table, tokens: vs.tokens }));
  if (hint) hint.textContent = pmAllowMove() ? (pmHasFam() ? 'Drag the selected token (gold ring) to move it.' : 'Drag your token (gold ring) to move it.') : 'The DM moves the tokens.';
  pmMovingBar();
  pmPaintName();
}
function pmPaintName() {   // v27: show which table this player is on
  var n = document.getElementById('pm-table'); if (!n) return;
  var vs = pmView().st;
  var nm = vs && vs.tableName ? String(vs.tableName) : '';
  n.textContent = nm; n.hidden = !nm;
}
/* v33: "Players can move their own token" also lets a player move their linked familiar. When the familiar
   is on another table, the permission counts if it is on for the familiar's table OR for the owner's table. */
function pmAllowMove() {
  var vs = pmView().st;
  if (!vs) return false;
  if (vs.allowMove) return true;
  return !!(pmHasFam() && pmSel === 'fam' && pmFamState && pmState && pmState.allowMove);
}
function pmViewTokens() { var vs = pmView().st; return (vs && vs.tokens) || []; }
function pmMine() {
  var sel = pmSelSheet();
  var list = pmTokens().filter(function (t) { return t.mine; });
  if (pmHasFam()) { var s = list.filter(function (t) { return t.sheetId === sel; })[0]; if (s) return s; if (pmSel === 'fam') return null; }
  return list.filter(function (t) { return t.sheetId === pmState.me; })[0] || list[0];
}
var pmRulerMode = false, pmRulerDrag = null;
function pmRulerAllowed() { var vs = pmView().st; return !!(pmState && vs && vs.ruler === true && window.CSAddons); }
function pmRulerTool() {
  var bar = document.getElementById('pm-ruler-bar'), host = document.getElementById('pmap');
  if (!pmRulerAllowed()) { if (bar) bar.remove(); pmRulerMode = false; pmRulerDrag = null; return; }
  if (!bar && host) {
    bar = el('div', { class: 'pmmoving pmrulerbar', id: 'pm-ruler-bar' }, [
      el('button', { type: 'button', class: 'btn alt small', id: 'pm-ruler-tool', 'aria-pressed': 'false', text: '📏 Measure', onclick: function () { pmRulerMode = !pmRulerMode; if (pmRulerMode) { pmPingMode = false; pmPingTool(); } pmRulerDrag = null; pmRulerTool(); pmDraw(); } }),
      el('span', { class: 'phint', id: 'pm-ruler-hint', text: 'Drag on the map to measure distance in feet.' })]);
    var box = document.getElementById('pm-box'); host.insertBefore(bar, box);
  }
  var b = document.getElementById('pm-ruler-tool');
  if (b) { b.classList.toggle('on', pmRulerMode); b.setAttribute('aria-pressed', String(pmRulerMode)); }
}
function pmDown(e) {
  if (pmRulerMode && pmRulerAllowed()) {
    e.preventDefault();
    var rp = window.CSMap.pos(pmCanvas, e);
    pmRulerDrag = { x0: rp.x, y0: rp.y, x1: rp.x, y1: rp.y };
    try { pmCanvas.setPointerCapture(e.pointerId); } catch (x) {}
    pmDraw();
    return;
  }
  if (pmPingDown(e)) return;   // v51: pinging instead of moving
  if (!pmState || !pmAllowMove()) return;
  var me = pmMine(); if (!me) return;
  var p = window.CSMap.pos(pmCanvas, e);
  var rad = 1.2 / Math.max(2, pmView().st.cols || 20);
  if (Math.hypot(me.x - p.x, me.y - p.y) > rad) return;
  e.preventDefault(); pmDrag = me.id;
  try { pmCanvas.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
}
function pmMove(e) {
  if (pmRulerDrag && pmState) {
    e.preventDefault();
    var rp = window.CSMap.pos(pmCanvas, e);
    pmRulerDrag.x1 = rp.x; pmRulerDrag.y1 = rp.y;
    pmDraw();
    return;
  }
  pmPingMove(e);
  if (!pmDrag || !pmState) return;
  e.preventDefault();
  var p = window.CSMap.pos(pmCanvas, e);
  pmViewTokens().forEach(function (t) { if (t.id === pmDrag) { t.x = p.x; t.y = p.y; } });   // v33: the shown table (the familiar's own table when it is elsewhere)
  pmDraw();
}
function pmUp(e) {
  if (pmRulerDrag) { pmRulerDrag = null; pmDraw(); return; }
  if (pmPingUp(e)) return;
  if (!pmDrag || !pmState) { pmDrag = null; return; }
  var t = pmViewTokens().filter(function (q) { return q.id === pmDrag; })[0];
  pmDrag = null;
  if (t && tableConn && tableStatus === 'connected') {
    var mv = { type: 'tokenmove', x: t.x, y: t.y };
    if (pmHasFam() && t.sheetId && t.sheetId !== pmState.me) mv.sheet = t.sheetId;
    tableConn.send(mv);
  }
}
/* v51: map ping on the player map. Only when the DM allows players to ping on this table (state.ping). */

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
var pmPingMode = false, pmLpT = null, pmLp = null, pmLpFired = false;
function pmPingAllowed() { var vs = pmView().st; return !!(pmState && vs && vs.ping === true && window.CSFx && window.CSFx.ping); }
function pmPingIn(d) {
  if (!pmOpen || !pmCanvas || !window.CSFx || !window.CSFx.ping) return;
  var vs = pmView().st; if (!vs) return;
  if (d.table != null && vs.table != null && Number(d.table) !== Number(vs.table)) return;
  window.CSFx.ping(pmCanvas, d.x, d.y, d.label || '');
}
function pmPingSend(x, y) {
  if (!pmPingAllowed()) return;
  x = Math.max(0, Math.min(1, x)); y = Math.max(0, Math.min(1, y));
  window.CSFx.ping(pmCanvas, x, y, pmOwnName(pmState.me));
  clearMapSel();   // v53
  if (tableConn && tableStatus === 'connected') {
    var m = { type: 'mappin', x: x, y: y };
    if (pmHasFam() && pmSel === 'fam' && pmFamState) m.fam = true;
    try { tableConn.send(m); } catch (e) { /* ignore */ }
  }
}
function pmPingTool() {
  var bar = document.getElementById('pm-ping-bar'), host = document.getElementById('pmap');
  if (!pmPingAllowed()) { if (bar) bar.remove(); pmPingMode = false; return; }
  if (!bar && host) {
    bar = el('div', { class: 'pmmoving pmpingbar', id: 'pm-ping-bar' }, [
      el('button', { type: 'button', class: 'btn alt small', id: 'pm-ping-tool', 'aria-pressed': 'false', text: '\u25ce Ping', onclick: function () { pmPingMode = !pmPingMode; if (pmPingMode) { pmRulerMode = false; pmRulerDrag = null; pmRulerTool(); } pmPingTool(); } }),
      el('span', { class: 'phint', id: 'pm-ping-hint', text: 'Tap \u201c\u25ce Ping\u201d then a spot, or press and hold an empty spot, to point it out to everyone.' })]);
    var box = document.getElementById('pm-box'); host.insertBefore(bar, box);
  }
  var b = document.getElementById('pm-ping-tool');
  if (b) { b.classList.toggle('on', pmPingMode); b.setAttribute('aria-pressed', String(pmPingMode)); }
  if (pmCanvas) pmCanvas.classList.toggle('pingmode', pmPingMode);
}
function pmPingCancel() { clearTimeout(pmLpT); pmLpT = null; pmLp = null; }
function pmPingMove(e) { if (pmLp && Math.hypot(e.clientX - pmLp.cx, e.clientY - pmLp.cy) > 8) pmPingCancel(); }
function pmPingDown(e) {
  pmLpFired = false;
  if (!pmState || !pmCanvas || !pmPingAllowed()) return false;
  var p = window.CSMap.pos(pmCanvas, e);
  if (pmPingMode || e.shiftKey) {
    e.preventDefault();
    pmLp = { ping: true };
    pmPingSend(p.x, p.y);
    return true;
  }
  pmPingCancel();
  var onMine = false, me = pmAllowMove() ? pmMine() : null;
  if (me) { var rad = 1.2 / Math.max(2, pmView().st.cols || 20); onMine = Math.hypot(me.x - p.x, me.y - p.y) <= rad; }
  if (onMine) return false;
  pmLp = { x: p.x, y: p.y, cx: e.clientX, cy: e.clientY };
  pmLpT = setTimeout(function () { pmLpT = null; if (!pmLp) return; pmLpFired = true; pmPingSend(pmLp.x, pmLp.y); pmLp = null; }, 550);
  return false;
}
function pmPingUp(e) {
  var wasTap = pmLp && pmLp.ping;
  pmPingCancel();
  if (wasTap) return true;
  if (pmLpFired) { pmLpFired = false; return true; }
  return false;
}
function pmClose() {
  if (window.CSFx && pmCanvas) { window.CSFx.detach(pmCanvas); if (window.CSFx.pingDetach) window.CSFx.pingDetach(pmCanvas); }
  pmPingMode = false; pmPingCancel();
  pmOpen = false; pmCanvas = null; pmBox = null; pmDrag = null;
  var o = document.getElementById('pmap'); if (o) o.remove();
  document.body.classList.remove('pmapopen');
}
/* v37: Play <-> Map shortcuts, only while in a table session */
var pmFromPlay = '';   // character whose Play tab opened the map ('' = opened elsewhere)
function playMapWanted(sheet) {
  return !!(ST.table && ST.map && ST.play && tableConn && sheet && sheet.type === 'character' && tableSheetId === sheet.id);
}
function pmShowFromPlay() {
  var sid = tableSheetId;
  pmShow();
  pmFromPlay = sid || '';
}
function pmBackToPlay() {
  var sid = pmFromPlay || tableSheetId;
  pmFromPlay = '';
  pmClose();
  if (!sid || !loadOne(sid)) { route(); return; }
  lastTab[sid] = 'play';
  if (location.hash === '#/sheet/' + sid) route(); else location.hash = '#/sheet/' + sid;
}
function pmShow() {
  pmFromPlay = '';
  if (!pmWanted()) return;
  pmLoad().then(function () {
    pmClose();
    pmOpen = true;
    pmCanvas = el('canvas', { id: 'pm-canvas', 'aria-label': 'Table map' });
    pmBox = el('div', { class: 'pmbox', id: 'pm-box' }, [pmCanvas, el('p', { class: 'tdmsg', id: 'pm-msg' })]);
    pmCanvas.addEventListener('pointerdown', pmDown); pmCanvas.addEventListener('pointermove', pmMove);
    pmCanvas.addEventListener('pointerup', pmUp); pmCanvas.addEventListener('pointercancel', pmUp);
    noSelectMap(pmCanvas);   // v53
    var o = el('div', { class: 'pmap', id: 'pmap', role: 'dialog', 'aria-label': 'Table map' }, [
      el('div', { class: 'bar pmbar' }, [el('button', { type: 'button', class: 'back', id: 'pm-close', text: '\u2039 Back', onclick: pmClose }), pmFromPlay && ST.play ? el('button', { type: 'button', class: 'btn small pmbackplay', id: 'pm-back-play', text: 'Back to Play', onclick: pmBackToPlay }) : null, el('h1', { text: 'Table map' }), el('span', { class: 'pmtname', id: 'pm-table', hidden: true }),
        el('span', { class: 'tableind pmstat ' + (tableStatus === 'connected' ? 'ok' : 'wait'), id: 'pm-status', text: tableStatusText() })]),
      pmBox,
      el('p', { class: 'phint pmhint', id: 'pm-hint' })]);
    document.body.append(o); document.body.classList.add('pmapopen');
    // v37: the floating dice button, same as on sheets, only when the Dice roller switch is on
    if (ST.dice) o.append(el('button', { type: 'button', class: 'fab mapfab', id: 'pm-dice-fab', 'aria-label': 'Dice tray', text: '\uD83C\uDFB2', onclick: diceTray }));
    // v39: the floating Notes button on the player map too
    var nfb = notesFab(loadOne(tableSheetId), true); if (nfb) o.append(nfb);
    if (tableConn && tableStatus === 'connected') tableConn.send({ type: 'mapneed' });
    pmDraw();
  }, function () { toast('Could not load the map. Connect to the internet once.'); });
}
window.addEventListener('resize', function () { if (pmOpen) pmDraw(); });
/* v80: small bridge so the AI DM player bar (ai-dm.js) can use the table connection and this sheet's own numbers. */
window.CSSheets = {
  send: function (d) { if (tableConn) { try { tableConn.send(d); } catch (e) { /* ignore */ } } },
  connected: function () { return !!(tableConn && tableStatus === 'connected'); },
  sheetId: function () { return tableSheetId; },
  sheet: function () { return tableSheetId ? loadOne(tableSheetId) : null; },
  locked: function (s) { return isLocked(s); },
  save: function (s) { touch(s); },
  refresh: function () { try { route(); } catch (e) { /* ignore */ } },
  ruleset: function (s) { return sheetRuleset(s); },
  level: function (d) { return charLevel(d); },
  rollMod: function (s, kind, ability, skill) {
    var d = s.data, ab = String(ability || '').toLowerCase().slice(0, 3);
    if (kind === 'save') return saveMod(d, ab || 'dex');
    if (kind === 'skill' && skill) {
      var k = String(skill).toLowerCase().replace(/\s+/g, '_');
      for (var i = 0; i < SKILLS.length; i++) if (SKILLS[i][0] === k || SKILLS[i][1].toLowerCase() === String(skill).toLowerCase()) return skillMod(d, SKILLS[i]);
    }
    if (kind === 'initiative') return initMod(d);
    if (kind === 'spell') return spellAtkMod(d);
    if (ab) return abilMod(d, ab) + (kind === 'attack' ? profOf(d) : 0);
    return 0;
  },
  stats: function (s) {
    var d = s.data, o = { ruleset: sheetRuleset(s), level: charLevel(d), classLevel: String(d.class_level || ''), race: String(d.race || '') };
    ['str', 'dex', 'con', 'int', 'wis', 'cha'].forEach(function (a) { o[a] = abilMod(d, a); o['save_' + a] = saveMod(d, a); });
    o.initiative = initMod(d);
    o.speed = String(d.speed || '');   // v84: AI DM combat movement limit
    return o;
  }
};
})();

