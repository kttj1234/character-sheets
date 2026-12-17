/* Print / PDF: fills the official-style blank PDFs with a sheet's values (client side, pdf-lib). */
(function () {
'use strict';

var SPELLMAP = {"0": ["Spells 1014", "Spells 1016", "Spells 1017", "Spells 1018", "Spells 1019", "Spells 1020", "Spells 1021", "Spells 1022"], "1": ["Spells 1015", "Spells 1023", "Spells 1024", "Spells 1025", "Spells 1026", "Spells 1027", "Spells 1028", "Spells 1029", "Spells 1030", "Spells 1031", "Spells 1032", "Spells 1033"], "2": ["Spells 1046", "Spells 1034", "Spells 1035", "Spells 1036", "Spells 1037", "Spells 1038", "Spells 1039", "Spells 1040", "Spells 1041", "Spells 1042", "Spells 1043", "Spells 1044", "Spells 1045"], "3": ["Spells 1048", "Spells 1047", "Spells 1049", "Spells 1050", "Spells 1051", "Spells 1052", "Spells 1053", "Spells 1054", "Spells 1055", "Spells 1056", "Spells 1057", "Spells 1058", "Spells 1059"], "4": ["Spells 1061", "Spells 1060", "Spells 1062", "Spells 1063", "Spells 1064", "Spells 1065", "Spells 1066", "Spells 1067", "Spells 1068", "Spells 1069", "Spells 1070", "Spells 1071", "Spells 1072"], "5": ["Spells 1074", "Spells 1073", "Spells 1075", "Spells 1076", "Spells 1077", "Spells 1078", "Spells 1079", "Spells 1080", "Spells 1081"], "6": ["Spells 1083", "Spells 1082", "Spells 1084", "Spells 1085", "Spells 1086", "Spells 1087", "Spells 1088", "Spells 1089", "Spells 1090"], "7": ["Spells 1092", "Spells 1091", "Spells 1093", "Spells 1094", "Spells 1095", "Spells 1096", "Spells 1097", "Spells 1098", "Spells 1099"], "8": ["Spells 10101", "Spells 10100", "Spells 10102", "Spells 10103", "Spells 10104", "Spells 10105", "Spells 10106"], "9": ["Spells 10108", "Spells 10107", "Spells 10109", "Spells 101010", "Spells 101011", "Spells 101012", "Spells 101013"]};
/* prepared-spell checkbox for each spell line, same order as SPELLMAP */
var BOXMAP = {"1": ["Check Box 251", "Check Box 309", "Check Box 3010", "Check Box 3011", "Check Box 3012", "Check Box 3013", "Check Box 3014", "Check Box 3015", "Check Box 3016", "Check Box 3017", "Check Box 3018", "Check Box 3019"], "2": ["Check Box 313", "Check Box 310", "Check Box 3020", "Check Box 3021", "Check Box 3022", "Check Box 3023", "Check Box 3024", "Check Box 3025", "Check Box 3026", "Check Box 3027", "Check Box 3028", "Check Box 3029", "Check Box 3030"], "3": ["Check Box 315", "Check Box 314", "Check Box 3031", "Check Box 3032", "Check Box 3033", "Check Box 3034", "Check Box 3035", "Check Box 3036", "Check Box 3037", "Check Box 3038", "Check Box 3039", "Check Box 3040", "Check Box 3041"], "4": ["Check Box 317", "Check Box 316", "Check Box 3042", "Check Box 3043", "Check Box 3044", "Check Box 3045", "Check Box 3046", "Check Box 3047", "Check Box 3048", "Check Box 3049", "Check Box 3050", "Check Box 3051", "Check Box 3052"], "5": ["Check Box 319", "Check Box 318", "Check Box 3053", "Check Box 3054", "Check Box 3055", "Check Box 3056", "Check Box 3057", "Check Box 3058", "Check Box 3059"], "6": ["Check Box 321", "Check Box 320", "Check Box 3060", "Check Box 3061", "Check Box 3062", "Check Box 3063", "Check Box 3064", "Check Box 3065", "Check Box 3066"], "7": ["Check Box 323", "Check Box 322", "Check Box 3067", "Check Box 3068", "Check Box 3069", "Check Box 3070", "Check Box 3071", "Check Box 3072", "Check Box 3073"], "8": ["Check Box 325", "Check Box 324", "Check Box 3074", "Check Box 3075", "Check Box 3076", "Check Box 3077", "Check Box 3078"], "9": ["Check Box 327", "Check Box 326", "Check Box 3079", "Check Box 3080", "Check Box 3081", "Check Box 3082", "Check Box 3083"]};

var AB = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
var SKILL_KEYS = ['acrobatics','animal_handling','arcana','athletics','deception','history','insight','intimidation','investigation','medicine','nature','perception','performance','persuasion','religion','sleight_of_hand','stealth','survival'];
var SKILL_FIELDS = ['Acrobatics','Animal','Arcana','Athletics','Deception','History','Insight','Intimidation','Investigation','Medicine','Nature','Perception','Performance','Persuasion','Religion','SleightofHand','Stealth','Survival'];
var SAVE_FIELDS = ['ST Strength','ST Dexterity','ST Constitution','ST Intelligence','ST Wisdom','ST Charisma'];
var SAVE_BOXES = ['Check Box 11','Check Box 18','Check Box 19','Check Box 20','Check Box 21','Check Box 22'];
var MOD_FIELDS = ['STRmod','DEXmod','CONmod','INTmod','WISmod','CHamod'];

/* ---- character sheet: app key -> official PDF field name ---- */
var CHAR_TEXT = {
  name: 'CharacterName', class_level: 'ClassLevel', background: 'Background', player: 'PlayerName', race: 'Race',
  alignment: 'Alignment', xp: 'XP', inspiration: 'Inspiration', prof_bonus: 'ProfBonus', passive_perception: 'Passive',
  ac: 'AC', initiative: 'Initiative', speed: 'Speed', hp_max: 'HPMax', hp_current: 'HPCurrent', hp_temp: 'HPTemp',
  hd_total: 'HDTotal', hd_current: 'HD',
  cp: 'CP', sp: 'SP', ep: 'EP', gp: 'GP', pp: 'PP', equipment: 'Equipment', proficiencies: 'ProficienciesLang',
  personality: 'PersonalityTraits', ideals: 'Ideals', bonds: 'Bonds', flaws: 'Flaws', features: 'Features and Traits',
  /* page 2 */
  age: 'Age', height: 'Height', weight: 'Weight', eyes: 'Eyes', skin: 'Skin', hair: 'Hair',
  allies: 'Allies', faction_name: 'FactionName', backstory: 'Backstory', additional_features: 'Feat+Traits', treasure: 'Treasure',
  /* page 3 */
  spell_class: 'Spellcasting Class 2', spell_ability: 'SpellcastingAbility 2', spell_dc: 'SpellSaveDC 2', spell_attack: 'SpellAtkBonus 2'
};
var CHAR_PAGE2_NAME = 'CharacterName 2';
var ATTACK_ROWS = [['Wpn Name', 'Wpn1 AtkBonus', 'Wpn1 Damage'], ['Wpn Name 2', 'Wpn2 AtkBonus', 'Wpn2 Damage'], ['Wpn Name 3', 'Wpn3 AtkBonus', 'Wpn3 Damage']];
var DEATH_BOXES = { s: ['Check Box 12', 'Check Box 13', 'Check Box 14'], f: ['Check Box 15', 'Check Box 16', 'Check Box 17'] };
var SKILL_BOXES = []; for (var i = 23; i <= 40; i++) SKILL_BOXES.push('Check Box ' + i);
var SLOT_FIELDS = []; for (var n = 19; n <= 27; n++) SLOT_FIELDS.push(['SlotsTotal ' + n, 'SlotsRemaining ' + n]);
var APPEARANCE_BOX = [36, 443, 199, 661]; /* the "character image" frame on page 2: appearance text goes here */

/* ---- familiar sheet ---- */
var FAM_TEXT = {
  name: 'CharacterName', subtitle: 'Subtitle', ac: 'ArmorClass', hp: 'HitPoints', hp_formula: 'HitPointsFormula', speed: 'Speed',
  initiative: 'Initiative', type: 'Type', origin: 'Origin', skills: 'Skills', senses: 'Senses', languages: 'Languages',
  challenge: 'Challenge', trait: 'Trait', actions: 'Actions', bond: 'FamiliarBond', notes: 'Notes'
};
var FAM_BOLD = { CharacterName: 1, Subtitle: 1, ArmorClass: 1, HitPoints: 1, Speed: 1, Initiative: 1, STR_mod: 1, DEX_mod: 1, CON_mod: 1, INT_mod: 1, WIS_mod: 1, CHA_mod: 1,
  STR_score: 1, DEX_score: 1, CON_score: 1, INT_score: 1, WIS_score: 1, CHA_score: 1, Challenge: 1 };

function norm(s) { return String(s).replace(/\s+/g, ' ').trim(); }

/* ---- text helpers ---- */
function makeClean(font) {
  var cs = {};
  try { font.getCharacterSet().forEach(function (c) { cs[c] = 1; }); } catch (e) { cs = null; }
  return function (text, multiline) {
    var s = String(text == null ? '' : text).replace(/\r\n?/g, '\n').replace(/\t/g, ' ');
    if (!multiline) s = s.replace(/\s*\n\s*/g, ' / ');
    var out = '';
    for (var k = 0; k < s.length;) {
      var cp = s.codePointAt(k), ch = String.fromCodePoint(cp);
      k += ch.length;
      if (ch === '\n') { out += ch; continue; }
      if (!cs || cs[cp]) { out += ch; continue; }
      var base = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      if (base && base !== ch && (!cs || cs[base.codePointAt(0)])) out += base;
      else if (ch === '\u2192') out += '->';
      else if (ch === '\u2713' || ch === '\u2714') out += 'x';
      else out += '?';
    }
    return out;
  };
}
function wrap(text, font, size, maxW) {
  var lines = [];
  var paras = text.split('\n');
  for (var p = 0; p < paras.length; p++) {
    var words = paras[p].split(' '), cur = '';
    for (var w = 0; w < words.length; w++) {
      var word = words[w];
      if (font.widthOfTextAtSize(word, size) > maxW) return null; /* single word wider than the box: needs a smaller size */
      var test = cur ? cur + ' ' + word : word;
      if (cur && font.widthOfTextAtSize(test, size) > maxW) { lines.push(cur); cur = word; } else cur = test;
    }
    lines.push(cur);
  }
  return lines;
}
function fitMulti(text, font, w, h, max, min) {
  var inset = 4;
  for (var s = max; s >= min; s -= 0.25) {
    var lines = wrap(text, font, s, w - inset * 2);
    if (lines && lines.length * font.heightAtSize(s) * 1.22 <= h - inset - 2) return s;
  }
  return min;
}
function fitSingle(text, font, w, h, max, min) {
  var cap = Math.min(max, Math.max(min, h - 3));
  for (var s = cap; s >= min; s -= 0.25) {
    if (font.widthOfTextAtSize(text, s) <= w - 5) return s;
  }
  return min;
}

/* ---- filling ---- */
function fillTemplate(PDFLib, pdf, helv, helvB, specs) {
  var form = pdf.getForm();
  var byNorm = {};
  form.getFields().forEach(function (f) { byNorm[norm(f.getName())] = f.getName(); });
  var clean = makeClean(helv);
  var missing = [];
  function actual(name) { var a = byNorm[norm(name)]; if (!a) missing.push(name); return a; }
  specs.texts.forEach(function (t) {
    var val = typeof t.value === 'function' ? t.value() : t.value;
    var a = actual(t.field); if (!a || val == null || String(val) === '') return;
    t.value = val;
    var tf = form.getTextField(a);
    var da = tf.acroField.getDefaultAppearance();
    /* normalise the field's default appearance to "/Helv 0 Tf" (keeping any text colour) so pdf-lib can set the size */
    tf.acroField.setDefaultAppearance(da ? (/\/\S+\s+[\d.]+\s+Tf/.test(da) ? da.replace(/\/\S+\s+[\d.]+\s+Tf/, '/Helv 0 Tf') : '/Helv 0 Tf ' + da) : '/Helv 0 Tf 0 g');
    var rect = tf.acroField.getWidgets()[0].getRectangle();
    var multi = tf.isMultiline();
    var text = clean(t.value, multi);
    if (!text.trim()) return;
    if (t.tight && !multi && helv.widthOfTextAtSize(text, 6.5) > rect.width - 5) {
      /* too long for a tiny box (e.g. "12 (15 with Mage Armor)"): box gets the first word, the full text goes to the notes box */
      specs.extraNotes.push(t.tight + ': ' + text);
      text = text.split(' ')[0];
    }
    var font = t.bold ? helvB : helv;
    if (t.truncate && !multi) {
      /* single-line spell lines: shrink first, and as a last resort cut with "..." (never spill outside the line) */
      var avail = rect.width - 6;
      if (font.widthOfTextAtSize(text, 5) > avail) {
        while (text.length > 1 && font.widthOfTextAtSize(text + '...', 5) > avail) text = text.slice(0, -1);
        text = text.replace(/\s+$/, '') + '...';
      }
    }
    var size = multi ? fitMulti(text, font, rect.width, rect.height, t.max || 11, 4) : fitSingle(text, font, rect.width, rect.height, t.max || 12, 4);
    tf.setText(text);
    tf.setFontSize(size);
    t.font = font;
  });
  specs.checks.forEach(function (c) {
    var a = actual(c.field); if (!a || !c.on) return;
    form.getCheckBox(a).check();
  });
  form.updateFieldAppearances(helv);
  specs.texts.forEach(function (t) {
    if (t.bold && t.font) { var a = byNorm[norm(t.field)]; if (a && t.value != null && String(t.value) !== '') form.getTextField(a).updateAppearances(helvB); }
  });
  return { form: form, missing: missing };
}

/* spell list -> one PDF line per row (row N = line N, so prepared flags stay aligned); extra rows are merged into the last line */
function lineFields(d, level, listKey, texts, checks) {
  var fields = SPELLMAP[level], boxes = BOXMAP[level];
  var raw = d[listKey];
  var rows = raw == null || raw === '' ? [] : String(raw).split(/\r?\n/);
  for (var i = 0; i < fields.length && i < rows.length; i++) {
    var text = rows[i].trim();
    if (i === fields.length - 1 && rows.length > fields.length) {
      text = rows.slice(i).map(function (r) { return r.trim(); }).filter(Boolean).join('; ');
    }
    if (text) texts.push({ field: fields[i], value: text, max: 9, truncate: true });
    if (boxes) {
      var on = false;
      for (var k = i; k < rows.length && (i < fields.length - 1 ? k === i : true); k++) on = on || !!d[listKey + '_prep_' + (k + 1)];
      if (on && text) checks.push({ field: boxes[i], on: true });
    }
  }
}

function buildCharacterSpecs(d) {
  var texts = [], checks = [];
  var TIGHT = { ac: 'AC', initiative: 'Initiative', speed: 'Speed', prof_bonus: 'Proficiency bonus', inspiration: 'Inspiration', passive_perception: 'Passive Perception', hp_max: 'HP max', hp_current: 'Current HP', hp_temp: 'Temp HP', hd_total: 'Hit dice total', hd_current: 'Hit dice' };
  var specs = { texts: texts, checks: checks, extraNotes: [] };
  Object.keys(CHAR_TEXT).forEach(function (k) { texts.push({ field: CHAR_TEXT[k], value: d[k], tight: TIGHT[k], max: /^(equipment|proficiencies|features|personality|ideals|bonds|flaws|allies|backstory|additional_features|treasure)$/.test(k) ? 10 : 12 }); });
  texts.push({ field: CHAR_PAGE2_NAME, value: d.name });
  AB.forEach(function (a, i) {
    texts.push({ field: a.toUpperCase(), value: d[a], max: 18, tight: a.toUpperCase() + ' score' });
    texts.push({ field: MOD_FIELDS[i], value: d[a + '_mod'] });
    texts.push({ field: SAVE_FIELDS[i], value: d['save_' + a + '_v'], max: 8 });
    checks.push({ field: SAVE_BOXES[i], on: !!d['save_' + a + '_p'] });
  });
  SKILL_KEYS.forEach(function (k, i) {
    texts.push({ field: SKILL_FIELDS[i], value: d['skill_' + k + '_v'], max: 8 });
    checks.push({ field: SKILL_BOXES[i], on: !!d['skill_' + k + '_p'] });
  });
  ['s', 'f'].forEach(function (x) { for (var j = 1; j <= 3; j++) checks.push({ field: DEATH_BOXES[x][j - 1], on: !!d['death_' + x + j] }); });
  /* attacks: rows 1-3 into the official rows; rows 4-6 + notes into the Attacks & Spellcasting box */
  var extra = [];
  for (var r = 1; r <= 6; r++) {
    var nm = d['attack_' + r + '_name'] || '', bn = d['attack_' + r + '_bonus'] || '', dm = d['attack_' + r + '_damage'] || '';
    if (r <= 3) {
      texts.push({ field: ATTACK_ROWS[r - 1][0], value: nm, max: 9 });
      texts.push({ field: ATTACK_ROWS[r - 1][1], value: bn, max: 9 });
      texts.push({ field: ATTACK_ROWS[r - 1][2], value: dm, max: 9 });
    } else if (nm || bn || dm) {
      extra.push([nm, bn && (bn + ' to hit'), dm].filter(Boolean).join(', '));
    }
  }
  texts.push({ field: 'AttacksSpellcasting', max: 10, value: function () {
    return extra.concat(specs.extraNotes, d.attacks_notes ? [d.attacks_notes] : []).join('\n');
  } });
  /* spells */
  lineFields(d, '0', 'cantrips', texts, checks);
  for (var L = 1; L <= 9; L++) {
    lineFields(d, String(L), 'spells_' + L, texts, checks);
    texts.push({ field: SLOT_FIELDS[L - 1][0], value: d['slots_' + L + '_total'], max: 11 });
    texts.push({ field: SLOT_FIELDS[L - 1][1], value: d['slots_' + L + '_expended'], max: 11 });
  }
  return specs;
}
function buildFamiliarSpecs(d) {
  var texts = [];
  Object.keys(FAM_TEXT).forEach(function (k) {
    var f = FAM_TEXT[k];
    texts.push({ field: f, value: d[k], bold: !!FAM_BOLD[f], max: /^(Trait|Actions|FamiliarBond|Notes|Skills|Senses)$/.test(f) ? 11 : 16 });
  });
  AB.forEach(function (a) {
    var A = a.toUpperCase();
    texts.push({ field: A + '_score', value: d[a], bold: true, max: 14 });
    texts.push({ field: A + '_mod', value: d[a + '_mod'], bold: true, max: 20 });
  });
  return { texts: texts, checks: [], extraNotes: [] };
}

/* ---- portrait ---- */
/* Familiar sheet: the square frame on the parchment (points from the top-left of the page, inside the thick border). */
var FAM_PORTRAIT = { x: 18.2, top: 18.0, w: 203.2, h: 203.6, bias: 0.35 };
/* Character sheet page 1: the logo + ribbon + name area is covered, and the picture goes there. */
var CHAR_COVER = { x: 7, top: 13, w: 248, h: 107 };
var CHAR_PORTRAIT = { x: 12, top: 17, w: 238, h: 99, bias: 0.25 };

function validPortrait(s) { return typeof s === 'string' && /^data:image\/(jpeg|png|webp|gif);base64,/.test(s) && s.length < 4000000; }

/* crop (cover-fit, centred horizontally, vertical position by "bias" 0=top 1=bottom) to the box's aspect ratio, at ~4 px per point */
function coverJpeg(dataUrl, wPt, hPt, bias) {
  return new Promise(function (resolve, reject) {
    var im = new Image();
    im.onload = function () {
      var sc = Math.min(4, 1800 / Math.max(wPt, hPt));
      var cw = Math.round(wPt * sc), ch = Math.round(hPt * sc);
      var c = document.createElement('canvas'); c.width = cw; c.height = ch;
      var x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, cw, ch);
      var iw = im.naturalWidth, ih = im.naturalHeight;
      var k = Math.max(cw / iw, ch / ih), dw = iw * k, dh = ih * k;
      x.drawImage(im, (cw - dw) / 2, (ch - dh) * bias, dw, dh);
      c.toBlob(function (b) {
        if (!b) { reject(new Error('Could not prepare the portrait')); return; }
        b.arrayBuffer().then(function (ab) { resolve(new Uint8Array(ab)); }, reject);
      }, 'image/jpeg', 0.9);
    };
    im.onerror = function () { reject(new Error('Could not read the portrait image')); };
    im.src = dataUrl;
  });
}

/* The template has the parchment as an image (resource /ParchImg) under everything. To hide the logo/ribbon we paint that same
   image again, clipped to the cover rectangle, so the patch matches the paper exactly. Falls back to a cream rectangle. */
function coverWithParchment(PDFLib, page, x, y, w, h) {
  var ok = false;
  try {
    var res = page.node.Resources();
    var xo = res && res.lookupMaybe(PDFLib.PDFName.of('XObject'), PDFLib.PDFDict);
    ok = !!(xo && xo.has(PDFLib.PDFName.of('ParchImg')));
  } catch (e) { ok = false; }
  if (!ok) { page.drawRectangle({ x: x, y: y, width: w, height: h, color: PDFLib.rgb(0.97, 0.93, 0.82) }); return; }
  page.pushOperators(
    PDFLib.pushGraphicsState(),
    PDFLib.rectangle(x, y, w, h), PDFLib.clip(), PDFLib.endPath(),
    PDFLib.concatTransformationMatrix(page.getWidth(), 0, 0, page.getHeight(), 0, 0),
    PDFLib.drawObject('ParchImg'),
    PDFLib.popGraphicsState()
  );
}

function drawPortrait(PDFLib, pdf, isChar, dataUrl, name, helvB, posY) {
  var rgb = PDFLib.rgb;
  var page = pdf.getPage(0), H = page.getHeight();
  var box = isChar ? CHAR_PORTRAIT : FAM_PORTRAIT;
  var bias = isFinite(posY) ? Math.max(0, Math.min(100, posY)) / 100 : box.bias;
  return coverJpeg(dataUrl, box.w, box.h, bias).then(function (jpg) { return pdf.embedJpg(jpg); }).then(function (img) {
    var y = H - box.top - box.h;
    if (isChar) {
      /* cover the D&D logo, ribbon and "character name" label with clean paper */
      coverWithParchment(PDFLib, page, CHAR_COVER.x, H - CHAR_COVER.top - CHAR_COVER.h, CHAR_COVER.w, CHAR_COVER.h);
    }
    page.drawImage(img, { x: box.x, y: y, width: box.w, height: box.h });
    if (!isChar) return;
    /* sheet-style border: heavy outer line plus a hairline just outside it */
    page.drawRectangle({ x: box.x - 2.2, y: y - 2.2, width: box.w + 4.4, height: box.h + 4.4, borderColor: rgb(0.15, 0.15, 0.15), borderWidth: 0.5 });
    page.drawRectangle({ x: box.x, y: y, width: box.w, height: box.h, borderColor: rgb(0.05, 0.05, 0.05), borderWidth: 1.3 });
    /* name banner over the bottom of the picture */
    var clean = makeClean(helvB), text = clean(name || '', false).trim();
    if (!text) return;
    var bandH = 20, availW = box.w - 16;
    var size = 13;
    while (size > 5 && helvB.widthOfTextAtSize(text, size) > availW) size -= 0.25;
    if (helvB.widthOfTextAtSize(text, size) > availW) {
      while (text.length > 1 && helvB.widthOfTextAtSize(text + '...', size) > availW) text = text.slice(0, -1);
      text = text.replace(/\s+$/, '') + '...';
    }
    page.drawRectangle({ x: box.x, y: y, width: box.w, height: bandH, color: rgb(0.97, 0.93, 0.82), opacity: 0.88 });
    page.drawLine({ start: { x: box.x, y: y + bandH }, end: { x: box.x + box.w, y: y + bandH }, thickness: 0.6, color: rgb(0.05, 0.05, 0.05), opacity: 0.8 });
    var tw = helvB.widthOfTextAtSize(text, size);
    page.drawText(text, { x: box.x + (box.w - tw) / 2, y: y + (bandH - helvB.heightAtSize(size, { descender: false })) / 2 + 1, size: size, font: helvB, color: rgb(0.08, 0.06, 0.05) });
  });
}

function safeName(s) { return String(s || '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80); }

function fetchBytes(url) {
  return fetch(url).then(function (r) { if (!r.ok) throw new Error('Could not load ' + url + ' (' + r.status + ')'); return r.arrayBuffer(); });
}

/* Returns Promise<File> */
function build(sheet) {
  var PDFLib = window.PDFLib;
  if (!PDFLib) return Promise.reject(new Error('pdf-lib is not loaded'));
  var d = sheet.data || {};
  var isChar = sheet.type === 'character';
  var tpl = isChar ? 'assets/sheet-2014.pdf' : 'assets/familiar-sheet.pdf';
  return fetchBytes(tpl).then(function (bytes) {
    return PDFLib.PDFDocument.load(bytes).then(function (pdf) {
      return Promise.all([pdf.embedFont(PDFLib.StandardFonts.Helvetica), pdf.embedFont(PDFLib.StandardFonts.HelveticaBold)]).then(function (fonts) {
        var helv = fonts[0], helvB = fonts[1];
        var portrait = validPortrait(d.portrait) ? d.portrait : null;
        var specs = isChar ? buildCharacterSpecs(d) : buildFamiliarSpecs(d);
        /* with a portrait the name goes on the picture, so page 1's own name field stays empty */
        if (isChar && portrait) specs.texts = specs.texts.filter(function (t) { return t.field !== 'CharacterName'; });
        var res = fillTemplate(PDFLib, pdf, helv, helvB, specs);
        if (isChar && d.appearance && String(d.appearance).trim()) {
          /* the official sheet has a picture frame on page 2; there is no text field for appearance, so write it inside the frame */
          var clean = makeClean(helv), txt = clean(d.appearance, true).trim();
          var bw = APPEARANCE_BOX[2] - APPEARANCE_BOX[0] - 12, bh = APPEARANCE_BOX[3] - APPEARANCE_BOX[1] - 12;
          var size = fitMulti(txt, helv, bw + 8, bh + 4, 10, 4);
          var lines = wrap(txt, helv, size, bw) || [txt];
          var page = pdf.getPage(1), y = APPEARANCE_BOX[3] - 8 - size;
          lines.forEach(function (ln) {
            if (y < APPEARANCE_BOX[1]) return;
            page.drawText(ln, { x: APPEARANCE_BOX[0] + 6, y: y, size: size, font: helv, color: PDFLib.rgb(0, 0, 0) });
            y -= helv.heightAtSize(size) * 1.2;
          });
        }
        res.form.flatten({ updateFieldAppearances: false });
        /* flatten leaves dangling /Annots references for the picture-button fields; drop them so every viewer opens a clean file */
        pdf.getPages().forEach(function (pg) {
          var annots = pg.node.Annots();
          if (!annots) return;
          for (var ai = annots.size() - 1; ai >= 0; ai--) {
            var ref = annots.get(ai);
            if (ref && ref.tag !== undefined && !pdf.context.lookup(ref)) annots.remove(ai);
          }
        });
        pdf.setTitle((d.name || (isChar ? 'Character' : 'Familiar')) + (isChar ? ' - character sheet' : ' - familiar sheet'));
        pdf.setCreator('Character Sheets app');
        return (portrait ? drawPortrait(PDFLib, pdf, isChar, portrait, d.name, helvB, parseFloat(d.portrait_y)) : Promise.resolve()).then(function () { return pdf.save(); }).then(function (out) {
          var name = (safeName(d.name) || (isChar ? 'Character' : 'Familiar')) + (isChar ? ' - character sheet.pdf' : ' - familiar sheet.pdf');
          var file = new File([out], name, { type: 'application/pdf' });
          file.missingFields = res.missing;
          return file;
        });
      });
    });
  });
}

/* ===== v38: spell book PDF (a separate path; the character/familiar sheet output above is unchanged) ===== */
var SB = { W: 612, H: 792, L: 54, R: 558, TOP: 738, BOT: 64 };
var SB_INK = [0.16, 0.11, 0.07], SB_RED = [0.45, 0.12, 0.08], SB_MUTED = [0.36, 0.28, 0.2];
var SB_ATTRIB = 'This work includes material taken from the System Reference Document 5.1 ("SRD 5.1") by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.';
var SB_ORD = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'];

function sbKey(s) {
  return String(s || '').toLowerCase().replace(/[\u2019\u2018\u0060]/g, "'").replace(/^[\s\-\u2013\u2014\u2022*\u00B7]+/, '').split(/\s*[:(\[]|\s[-\u2013\u2014]\s/)[0]
    .replace(/[^a-z' \/]/g, ' ').replace(/\s+/g, ' ').trim();
}
function sbPhbKey(s) { return String(s || '').toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ').trim(); }
/* The player's own note on a spell row: whatever follows the name ("- Fire Bolt: 1d10 fire", "Shield (reaction)"). */
function sbNote(raw) {
  var t = String(raw || '').replace(/^[\s\-\u2013\u2014\u2022*\u00B7]+/, '').trim();
  var m = t.match(/^[^:(\[]*?(\s*[:(\[]|\s[-\u2013\u2014]\s)([\s\S]*)$/);
  if (!m) return '';
  var rest = m[2].trim();
  if (m[1].indexOf('(') >= 0) rest = '(' + rest;
  if (m[1].indexOf('[') >= 0) rest = '[' + rest;
  return rest.replace(/^:\s*/, '');
}
function sbRows(d, k) { return d[k] == null || d[k] === '' ? [] : String(d[k]).split(/\r?\n/); }

/* Collect exactly the cantrips and spells written on this sheet, in sheet order. */
function spellBookEntries(sheet, srd, phb) {
  var d = sheet.data || {}, out = [];
  var srdMap = {}, phbMap = {};
  (srd || []).forEach(function (s) { srdMap[sbKey(s.n)] = s; });
  (phb || []).forEach(function (s) { phbMap[sbPhbKey(s.n)] = s; phbMap[sbKey(s.n)] = s; });
  function add(level, k, prep) {
    sbRows(d, k).forEach(function (raw, i) {
      if (!String(raw).trim()) return;
      var key = sbKey(raw);
      var s = srdMap[key] || srdMap[key.replace(/^[a-z]+'s /, '')] || null;
      var p = s ? null : (phbMap[key] || phbMap[sbPhbKey(String(raw).replace(/^[\s\-\u2013\u2014\u2022*\u00B7]+/, ''))] || null);
      out.push({ level: level, raw: String(raw).trim(), note: sbNote(raw), srd: s, phb: p, prepared: prep && !!d[k + '_prep_' + (i + 1)], prepTracked: prep });
    });
  }
  add(0, 'cantrips', false);
  for (var n = 1; n <= 9; n++) add(n, 'spells_' + n, true);
  return out;
}
function sbName(e) {
  if (e.srd) return e.srd.n;
  if (e.phb) return e.phb.n;
  var t = e.raw.replace(/^[\s\-\u2013\u2014\u2022*\u00B7]+/, '').trim();
  if (e.note) { var i = t.indexOf(e.note); if (i > 0) t = t.slice(0, i).replace(/[\s:\-\u2013\u2014]+$/, '').trim() || t; }
  return t;
}
function sbComponents(c) {
  c = String(c || '').trim();
  var m = c.match(/^([VSM](?:\s*,?\s*[VSM])*)\s*(.*)$/);
  if (!m) return c;
  return m[1].replace(/[,\s]+/g, ', ') + (m[2] ? ' ' + m[2] : '');
}

function sbParchment(PDFLib, pdf) {
  return fetchBytes('assets/sheet-2014.pdf').then(function (bytes) { return PDFLib.PDFDocument.load(bytes); }).then(function (tpl) {
    try {
      var xo = tpl.getPage(0).node.Resources().lookupMaybe(PDFLib.PDFName.of('XObject'), PDFLib.PDFDict);
      var img = xo && xo.lookupMaybe(PDFLib.PDFName.of('ParchImg'), PDFLib.PDFRawStream);
      if (img && img.contents) return pdf.embedJpg(img.contents);
    } catch (e) { /* fall back to a plain cream page */ }
    return null;
  }).catch(function () { return null; });
}

function buildSpellBook(sheet) {
  var PDFLib = window.PDFLib;
  if (!PDFLib) return Promise.reject(new Error('pdf-lib is not loaded'));
  var d = sheet.data || {};
  var pdf;
  return PDFLib.PDFDocument.create().then(function (p) { pdf = p; return Promise.all([
    pdf.embedFont(PDFLib.StandardFonts.TimesRoman), pdf.embedFont(PDFLib.StandardFonts.TimesRomanBold), pdf.embedFont(PDFLib.StandardFonts.TimesRomanItalic),
    pdf.embedFont(PDFLib.StandardFonts.TimesRomanBoldItalic), sbParchment(PDFLib, pdf),
    fetch('assets/srd-spells.json').then(function (r) { if (!r.ok) throw new Error('Could not load the spell list'); return r.json(); }),
    fetch('assets/phb-spells.json').then(function (r) { return r.ok ? r.json() : { spells: [] }; }).catch(function () { return { spells: [] }; })
  ]); }).then(function (r) {
    var F = { n: r[0], b: r[1], i: r[2], bi: r[3] }, parch = r[4];
    var clean = makeClean(F.n);
    var entries = spellBookEntries(sheet, r[5].spells, r[6].spells || []);
    var pages = [], page = null, y = 0;
    var col = function (c) { return PDFLib.rgb(c[0], c[1], c[2]); };
    function newPage() {
      page = pdf.addPage([SB.W, SB.H]); pages.push(page);
      if (parch) page.drawImage(parch, { x: 0, y: 0, width: SB.W, height: SB.H });
      else page.drawRectangle({ x: 0, y: 0, width: SB.W, height: SB.H, color: PDFLib.rgb(0.97, 0.93, 0.82) });
      y = SB.TOP;
    }
    function text(s, x, yy, size, font, c) { page.drawText(clean(s, false), { x: x, y: yy, size: size, font: font, color: col(c || SB_INK) }); }
    function lines(s, font, size, w) { var t = clean(s, true); return wrap(t, font, size, w) || [t]; }
    function rule(yy, c, th) { page.drawLine({ start: { x: SB.L, y: yy }, end: { x: SB.R, y: yy }, thickness: th || 0.8, color: col(c || SB_RED) }); }

    newPage();
    /* header */
    var nm = d.name || 'Character';
    var title = 'Spell Book';
    text(title, (SB.W - F.b.widthOfTextAtSize(title, 26)) / 2, y - 22, 26, F.b, SB_RED); y -= 34;
    var nmc = clean(nm, false), ns = 20; while (ns > 11 && F.b.widthOfTextAtSize(nmc, ns) > SB.R - SB.L) ns -= 0.5;
    text(nm, (SB.W - F.b.widthOfTextAtSize(nmc, ns)) / 2, y - 18, ns, F.b); y -= 30;
    var cl = String(d.class_level || '').trim();
    if (cl) { var clc = clean(cl, false); text(cl, (SB.W - F.i.widthOfTextAtSize(clc, 12)) / 2, y - 12, 12, F.i, SB_MUTED); y -= 22; }
    y -= 4; rule(y, SB_RED, 1.2); y -= 6;
    var stats = [['Spellcasting class', d.spell_class], ['Spellcasting ability', d.spell_ability], ['Spell save DC', d.spell_dc], ['Spell attack bonus', d.spell_attack]];
    var cw = (SB.R - SB.L) / 4;
    stats.forEach(function (st, i) {
      var cx = SB.L + cw * i + cw / 2, lab = st[0].toUpperCase(), val = String(st[1] == null || st[1] === '' ? '\u2014' : st[1]);
      if (val === '\u2014') val = '-';
      text(lab, cx - F.b.widthOfTextAtSize(lab, 7.5) / 2, y - 12, 7.5, F.b, SB_MUTED);
      var vc = clean(val, false), vs = 13; while (vs > 7 && F.b.widthOfTextAtSize(vc, vs) > cw - 8) vs -= 0.5;
      text(val, cx - F.b.widthOfTextAtSize(vc, vs) / 2, y - 28, vs, F.b);
    });
    y -= 36; rule(y, SB_RED, 0.8); y -= 8;

    var curLevel = -1;
    function sectionHead(level, continued) {
      var label = (level === 0 ? 'Cantrips' : SB_ORD[level] + '-level spells') + (continued ? ' (continued)' : '');
      if (y - 30 < SB.BOT) newPage();
      y -= 8;
      text(label, SB.L, y - 15, 16, F.b, SB_RED);
      y -= 21; rule(y, SB_RED, 0.6); y -= 6;
    }
    if (!entries.length) { y -= 20; text('No spells are written on this sheet.', SB.L, y, 12, F.i, SB_MUTED); }

    entries.forEach(function (e) {
      /* lay out the spell as a list of draw ops with heights */
      var ops = [], W = SB.R - SB.L - 8;
      var name = sbName(e);
      var tags = [];
      var s = e.srd, p = e.phb;
      var school = s ? s.s : p ? p.s : '';
      var lvl = e.level;
      var meta1 = (lvl === 0 ? (school ? school + ' cantrip' : 'Cantrip') : SB_ORD[lvl] + '-level' + (school ? ' ' + school.toLowerCase() : ''));
      if ((s && s.ri) || (p && p.r)) tags.push('Ritual');
      if ((s && s.co) || (p && p.c)) tags.push('Concentration');
      if (e.prepared) tags.push('Prepared');
      ops.push({ h: 19, head: true, draw: function (yy) {
        text(name, SB.L, yy - 14, 13.5, F.b);
        var nx = SB.L + F.b.widthOfTextAtSize(clean(name, false), 13.5) + 10;
        var mt = meta1 + (tags.length ? '   [' + tags.join(', ') + ']' : '');
        if (nx + F.i.widthOfTextAtSize(clean(mt, false), 10) > SB.R) { /* long name: meta on its own line handled below */ }
        else text(mt, nx, yy - 13.5, 10, F.i, SB_MUTED);
      } });
      var mtAll = meta1 + (tags.length ? '   [' + tags.join(', ') + ']' : '');
      if (SB.L + F.b.widthOfTextAtSize(clean(name, false), 13.5) + 10 + F.i.widthOfTextAtSize(clean(mtAll, false), 10) > SB.R) {
        ops[0].draw = function (yy) { text(name, SB.L, yy - 14, 13.5, F.b); };
        ops.push({ h: 13, head: true, draw: function (yy) { text(mtAll, SB.L, yy - 10, 10, F.i, SB_MUTED); } });
      }
      function para(str, font, size, indent, c, gapBefore) {
        var ls = lines(str, font, size, W - indent), lh = size * 1.28;
        ls.forEach(function (ln, i) {
          ops.push({ h: lh + (i === 0 ? (gapBefore || 0) : 0), draw: (function (ln, first, gb) { return function (yy) { text(ln, SB.L + 4 + indent, yy - (first ? gb || 0 : 0) - size, size, font, c); }; })(ln, i === 0, gapBefore) });
        });
      }
      if (s) {
        para('Casting Time: ' + s.t + '      Range: ' + s.r, F.n, 10, 0, SB_INK, 2);
        para('Components: ' + sbComponents(s.c) + '      Duration: ' + (s.co && !/^concentration/i.test(s.d) ? 'Concentration, ' : '') + s.d, F.n, 10, 0, SB_INK, 0);
        String(s.x || '').split(/\n\s*\n/).forEach(function (pp, i) { if (pp.trim()) para(pp.trim(), F.n, 10, 0, SB_INK, i === 0 ? 5 : 4); });
        if (s.h && String(s.h).trim()) {
          var hl = lines('At Higher Levels. ' + String(s.h).trim(), F.n, 10, W), lh = 12.8;
          hl.forEach(function (ln, i) {
            ops.push({ h: lh + (i === 0 ? 4 : 0), draw: (function (ln, i) { return function (yy) {
              var yy2 = yy - (i === 0 ? 4 : 0) - 10;
              if (i === 0) {
                var pre = 'At Higher Levels. ';
                text(pre, SB.L + 4, yy2, 10, F.bi);
                text(ln.slice(pre.length), SB.L + 4 + F.bi.widthOfTextAtSize(pre, 10), yy2, 10, F.n);
              } else text(ln, SB.L + 4, yy2, 10, F.n);
            }; })(ln, i) });
          });
        }
        if (e.note) para('Note: ' + e.note, F.i, 10, 0, SB_MUTED, 4);
      } else {
        if (p && p.cl && p.cl.length) para('Classes: ' + p.cl.join(', '), F.n, 10, 0, SB_INK, 2);
        if (e.note) para('Note: ' + e.note, F.i, 10, 0, SB_INK, 4);
        para('See Player\u2019s Handbook', F.bi, 10, 0, SB_RED, 4);
      }
      ops.push({ h: 12, draw: function () {} });

      if (e.level !== curLevel) { curLevel = e.level; sectionHead(curLevel, false); }
      var headH = 0, k = 0;
      while (k < ops.length && ops[k].head) { headH += ops[k].h; k++; }
      var bodyH = 0, bk = 0;
      for (var q = k; q < ops.length - 1 && bk < 3; q++, bk++) bodyH += ops[q].h;
      var total = ops.reduce(function (a, o) { return a + o.h; }, 0);
      var avail = y - SB.BOT, pageH = SB.TOP - SB.BOT;
      /* keep the whole spell together when it fits on one page; otherwise keep the header with the first body lines */
      if (total <= pageH && total > avail) { newPage(); sectionHead(curLevel, true); }
      else if (headH + bodyH > avail) { newPage(); sectionHead(curLevel, true); }
      var started = false;
      ops.forEach(function (o) {
        if (y - o.h < SB.BOT) { newPage(); sectionHead(curLevel, true); text(name + ' (continued)', SB.L, y - 12, 11, F.bi, SB_MUTED); y -= 18; }
        o.draw(y); y -= o.h;
      });
    });

    /* attribution at the end */
    var at = lines(SB_ATTRIB, F.n, 7.5, SB.R - SB.L), ah = at.length * 9.5 + 16;
    if (y - ah < SB.BOT) newPage();
    y -= 10; rule(y, SB_MUTED, 0.5); y -= 4;
    at.forEach(function (ln) { text(ln, SB.L, y - 8, 7.5, F.n, SB_MUTED); y -= 9.5; });

    /* page numbers and running footer */
    var foot = clean((d.name || 'Character') + ' - Spell Book', false);
    pages.forEach(function (pg, i) {
      pg.drawText(foot, { x: SB.L, y: 40, size: 8, font: F.i, color: col(SB_MUTED) });
      var pn = 'Page ' + (i + 1) + ' of ' + pages.length;
      pg.drawText(pn, { x: SB.R - F.i.widthOfTextAtSize(pn, 8), y: 40, size: 8, font: F.i, color: col(SB_MUTED) });
    });
    pdf.setTitle((d.name || 'Character') + ' - spell book');
    pdf.setCreator('Character Sheets app');
    return pdf.save();
  }).then(function (out) {
    return new File([out], (safeName(d.name) || 'Character') + ' - spell book.pdf', { type: 'application/pdf' });
  });
}

window.SheetPrint = { build: build, buildSpellBook: buildSpellBook, spellBookEntries: spellBookEntries };

})();
