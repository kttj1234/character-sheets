
/* v23: table map. Shared by the DM page, the player map view and the table display.
   Coordinates are fractions of the map (0..1). Fog is a grid of cells: 1 = covered.
   Loaded only when Settings > Table map is on (or on the table display page). */
(function () {
  'use strict';
  var FOG_COLS = 48;
  var COLORS = ['#b3261e', '#7a1f1f', '#3b5b2a', '#5a2a6b', '#8a4b08', '#1f4f6b'];

  function fogRows(w, h) { return Math.max(4, Math.min(96, Math.round(FOG_COLS * (h || 3) / (w || 4)))); }
  function newFog(cols, rows, fill) { var a = []; for (var i = 0; i < cols * rows; i++) a.push(fill ? 1 : 0); return a; }
  function fogIndex(fog, x, y) {
    var cx = Math.max(0, Math.min(fog.cols - 1, Math.floor(x * fog.cols)));
    var cy = Math.max(0, Math.min(fog.rows - 1, Math.floor(y * fog.rows)));
    return cy * fog.cols + cx;
  }
  function isFogged(fog, x, y) { return !!(fog && fog.cells && fog.cells[fogIndex(fog, x, y)]); }
  function fogBrush(fog, x, y, r, val) {
    // r is a fraction of map width
    var changed = false, ar = fog.rows / fog.cols;   // cells are square, so height in width-units = ar
    for (var cy = 0; cy < fog.rows; cy++) for (var cx = 0; cx < fog.cols; cx++) {
      var px = (cx + 0.5) / fog.cols, py = (cy + 0.5) / fog.rows;
      var dx = px - x, dy = (py - y) * ar;
      if (dx * dx + dy * dy <= r * r) { var i = cy * fog.cols + cx; if (fog.cells[i] !== val) { fog.cells[i] = val; changed = true; } }
    }
    return changed;
  }
  function fogRect(fog, x0, y0, x1, y1, val) {
    var changed = false;
    var ax = Math.min(x0, x1), bx = Math.max(x0, x1), ay = Math.min(y0, y1), by = Math.max(y0, y1);
    for (var cy = 0; cy < fog.rows; cy++) for (var cx = 0; cx < fog.cols; cx++) {
      var px = (cx + 0.5) / fog.cols, py = (cy + 0.5) / fog.rows;
      if (px >= ax && px <= bx && py >= ay && py <= by) { var i = cy * fog.cols + cx; if (fog.cells[i] !== val) { fog.cells[i] = val; changed = true; } }
    }
    return changed;
  }
  function fogFill(fog, val) { for (var i = 0; i < fog.cells.length; i++) fog.cells[i] = val; }
  function fogCount(fog) { var n = 0; if (fog) fog.cells.forEach(function (c) { n += c ? 1 : 0; }); return n; }

  /* v30: token colors chosen by the DM */
  function validColor(c) { return typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c); }
  function inkFor(c) {   // dark initials on light fills, light initials on dark fills
    var n = parseInt(c.slice(1), 16), R = n >> 16, G = (n >> 8) & 255, B = n & 255;
    return (0.2126 * R + 0.7152 * G + 0.0722 * B) > 150 ? '#2b2118' : '#fff8ea';
  }

  /* image cache for drawing */
  var imgs = {};
  function getImg(src, onload) {
    if (!src) return null;
    var e = imgs[src];
    if (!e) { e = imgs[src] = { img: new Image(), ok: false }; e.img.onload = function () { e.ok = true; if (e.cb) e.cb(); }; e.img.src = src; }
    if (onload && !e.ok) e.cb = onload;   // only redraw when it finishes loading (never synchronously)
    return e.ok ? e.img : null;
  }


  /* v44: mini-style standee tokens. view.minis = true draws standees instead of flat circles.
     Sizes are 2014 D&D creature sizes; the footprint is in grid squares. */
  var SIZES = ['Tiny', 'Small', 'Medium', 'Large', 'Huge', 'Gargantuan'];
  var FOOT = { Tiny: 1, Small: 1, Medium: 1, Large: 2, Huge: 3, Gargantuan: 4 };
  function normSize(s) {
    s = String(s || '').trim().toLowerCase();
    for (var i = 0; i < SIZES.length; i++) if (SIZES[i].toLowerCase() === s) return SIZES[i];
    return 'Medium';
  }
  function footprint(s) { return FOOT[normSize(s)]; }
  function rgba(c, a) {
    if (!validColor(c)) c = '#b3261e';
    var n = parseInt(c.slice(1), 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function silhouette(ctx, x, top, w, h, fill) {
    // upright miniature silhouette: head, shoulders, arms, torso, legs
    ctx.save(); ctx.fillStyle = fill; ctx.strokeStyle = fill; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    var hr = w * 0.19, hy = top + hr * 1.05;
    ctx.beginPath(); ctx.arc(x, hy, hr, 0, Math.PI * 2); ctx.fill();
    var sh = hy + hr * 1.25;           // shoulder line
    var hip = top + h * 0.62;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.2, sh - hr * 0.2);
    ctx.quadraticCurveTo(x - w * 0.46, sh + h * 0.02, x - w * 0.44, top + h * 0.5);
    ctx.lineTo(x - w * 0.3, top + h * 0.5);
    ctx.lineTo(x - w * 0.27, hip);
    ctx.lineTo(x - w * 0.25, top + h);
    ctx.lineTo(x - w * 0.05, top + h);
    ctx.lineTo(x, hip + h * 0.12);
    ctx.lineTo(x + w * 0.05, top + h);
    ctx.lineTo(x + w * 0.25, top + h);
    ctx.lineTo(x + w * 0.27, hip);
    ctx.lineTo(x + w * 0.3, top + h * 0.5);
    ctx.lineTo(x + w * 0.44, top + h * 0.5);
    ctx.quadraticCurveTo(x + w * 0.46, sh + h * 0.02, x + w * 0.2, sh - hr * 0.2);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  /* v46: bundled sculpted 3D minis. minis/<key>.webp are transparent cut-outs (no base, no frame) that stand
     on a colored round stand drawn here in the token's color. Characters: one mini per 2014 PHB class, male and
     female; monsters: one per 2014 Monster Manual name in the Add monster list (generic "monster" otherwise);
     familiars: the 2014 Find Familiar forms. META: key -> [width, height, feet x as a fraction of the width]. */
  var MINI_CLASSES = ['barbarian', 'bard', 'cleric', 'druid', 'fighter', 'monk', 'paladin', 'ranger', 'rogue', 'sorcerer', 'warlock', 'wizard'];
  var MINI_RACES = [['human', 'Human'], ['elf', 'Elf'], ['dwarf', 'Dwarf'], ['halfling', 'Halfling'], ['dragonborn', 'Dragonborn'], ['gnome', 'Gnome'], ['half-elf', 'Half-Elf'], ['half-orc', 'Half-Orc'], ['tiefling', 'Tiefling'], ['kobold', 'Kobold'], ['goliath', 'Goliath'], ['aasimar', 'Aasimar'], ['tabaxi', 'Tabaxi'], ['tortle', 'Tortle'], ['goblin', 'Goblin'], ['firbolg', 'Firbolg'], ['kenku', 'Kenku'], ['genasi', 'Genasi'], ['warforged', 'Warforged'], ['harengon', 'Harengon'], ['aarakocra', 'Aarakocra'], ['bugbear', 'Bugbear'], ['centaur', 'Centaur'], ['changeling', 'Changeling'], ['deep-gnome', 'Deep Gnome'], ['duergar', 'Duergar'], ['eladrin', 'Eladrin'], ['fairy', 'Fairy'], ['hobgoblin', 'Hobgoblin'], ['lizardfolk', 'Lizardfolk'], ['orc', 'Orc'], ['githyanki', 'Githyanki'], ['githzerai', 'Githzerai'], ['minotaur', 'Minotaur'], ['satyr', 'Satyr'], ['shadar-kai', 'Shadar-kai'], ['shifter', 'Shifter'], ['triton', 'Triton'], ['yuan-ti', 'Yuan-ti'], ['leonin', 'Leonin'], ['owlin', 'Owlin'], ['loxodon', 'Loxodon'], ['kalashtar', 'Kalashtar'], ['vedalken', 'Vedalken'], ['simic-hybrid', 'Simic Hybrid'], ['kender', 'Kender'], ['grung', 'Grung'], ['locathah', 'Locathah'], ['astral-elf', 'Astral Elf'], ['autognome', 'Autognome'], ['giff', 'Giff'], ['hadozee', 'Hadozee'], ['plasmoid', 'Plasmoid'], ['thri-kreen', 'Thri-kreen']];
  var MINI_RACE_KEYS = MINI_RACES.map(function (r) { return r[0]; });
  var MINI_FAMILIARS = [['bat', 'Bat'], ['cat', 'Cat'], ['crab', 'Crab'], ['frog', 'Frog (toad)'], ['hawk', 'Hawk'], ['lizard', 'Lizard'], ['octopus', 'Octopus'], ['owl', 'Owl'],
    ['quipper', 'Quipper (fish)'], ['rat', 'Rat'], ['raven', 'Raven'], ['sea-horse', 'Sea horse'], ['snake', 'Snake (Poisonous / Venomous)'], ['spider', 'Spider'], ['weasel', 'Weasel'],
    ['badger', 'Badger'], ['deer', 'Deer'], ['eagle', 'Eagle'], ['goat', 'Goat'], ['scorpion', 'Scorpion'], ['vulture', 'Vulture'],
    ['imp', 'Imp', 'imp'], ['pseudodragon', 'Pseudodragon'], ['quasit', 'Quasit', 'quasit'], ['skeleton', 'Skeleton', 'skeleton'],
    ['slaad-tadpole', 'Slaad Tadpole'], ['sphinx-of-wonder', 'Sphinx of Wonder'], ['sprite', 'Sprite', 'sprite'], ['homunculus', 'Homunculus']];
  /* v48: 40 sculpted 3D NPC minis (20 roles x Male & Female) in 4 categories. */
  var MINI_NPC_GROUPS = [
    ['Town & Village', [
      ['townsfolk', 'Townsfolk', 'Townsfolk'],
      ['farmer', 'Farmer', 'Farmer'],
      ['blacksmith', 'Blacksmith', 'Blacksmith'],
      ['fisherman', 'Fisherman / Dockworker', 'Fisherman'],
      ['beggar', 'Beggar / Urchin', 'Beggar']
    ]],
    ['Tavern & Shops', [
      ['shopkeeper', 'Shopkeeper / Merchant', 'Shopkeeper'],
      ['innkeeper', 'Innkeeper / Barkeep', 'Innkeeper'],
      ['tavern-server', 'Tavern Server', 'Tavern Server'],
      ['alchemist', 'Alchemist / Apothecary', 'Alchemist'],
      ['entertainer', 'Street Entertainer / Minstrel', 'Entertainer']
    ]],
    ['Law & Nobility', [
      ['town-guard', 'Town Guard', 'Town Guard'],
      ['watch-captain', 'Watch Captain', 'Watch Captain'],
      ['noble', 'Noble (Lord & Lady)', 'Noble'],
      ['mayor', 'Mayor / Magistrate', 'Mayor'],
      ['messenger', 'Messenger / Courier', 'Messenger']
    ]],
    ['Temple, Scholars & Travel', [
      ['priest', 'Priest / Healer', 'Priest'],
      ['sage', 'Sage / Scholar', 'Sage'],
      ['traveler', 'Traveler / Pilgrim', 'Traveler'],
      ['sailor', 'Sailor / Caravan Driver', 'Sailor'],
      ['hooded-stranger', 'Hooded Stranger / Informant', 'Hooded Stranger']
    ]]
  ];
  var MINI_NPCS = [];
  MINI_NPC_GROUPS.forEach(function (g) { g[1].forEach(function (r) { MINI_NPCS.push(['npc-' + r[0], r[1], r[2], g[0]]); }); });
  var MINI_NPC_KEYS = MINI_NPCS.map(function (r) { return r[0]; });
  var MINI_META = {'aasimar-barbarian-f': [296, 448, 0.588], 'aasimar-barbarian-m': [311, 448, 0.362], 'aasimar-bard-f': [211, 448, 0.412], 'aasimar-bard-m': [264, 448, 0.419], 'aasimar-cleric-f': [295, 448, 0.61], 'aasimar-cleric-m': [295, 448, 0.524], 'aasimar-druid-f': [255, 448, 0.537], 'aasimar-druid-m': [281, 448, 0.593], 'aasimar-fighter-f': [358, 448, 0.546], 'aasimar-fighter-m': [323, 448, 0.54], 'aasimar-monk-f': [299, 448, 0.507], 'aasimar-monk-m': [333, 448, 0.446], 'aasimar-paladin-f': [350, 448, 0.414], 'aasimar-paladin-m': [339, 448, 0.608], 'aasimar-ranger-f': [218, 448, 0.482], 'aasimar-ranger-m': [268, 448, 0.401], 'aasimar-rogue-f': [307, 448, 0.484], 'aasimar-rogue-m': [306, 448, 0.475], 'aasimar-sorcerer-f': [265, 448, 0.443], 'aasimar-sorcerer-m': [284, 448, 0.54], 'aasimar-warlock-f': [256, 448, 0.506], 'aasimar-warlock-m': [282, 448, 0.564], 'aasimar-wizard-f': [245, 448, 0.402], 'aasimar-wizard-m': [249, 448, 0.584], 'abominable-yeti': [376, 448, 0.52], 'adult-black-dragon': [448, 381, 0.525], 'adult-blue-dragon': [448, 356, 0.557], 'adult-gold-dragon': [448, 363, 0.571], 'adult-green-dragon': [448, 368, 0.55], 'adult-red-dragon': [448, 361, 0.448], 'adult-silver-dragon': [448, 334, 0.542], 'adult-white-dragon': [448, 393, 0.425], 'adventurer-f': [262, 448, 0.403], 'adventurer-m': [303, 448, 0.416], 'air-elemental': [290, 448, 0.495], 'ancient-red-dragon': [448, 409, 0.506], 'ancient-white-dragon': [448, 431, 0.503], 'animated-armor': [176, 448, 0.452], 'awakened-tree': [343, 448, 0.576], 'balor': [448, 399, 0.55], 'bandit': [230, 448, 0.543], 'banshee': [230, 448, 0.376], 'barbarian-f': [331, 448, 0.503], 'barbarian-m': [336, 448, 0.484], 'bard-f': [218, 448, 0.429], 'bard-m': [258, 448, 0.32], 'basilisk': [448, 320, 0.436], 'beholder': [448, 433, 0.509], 'brown-bear': [357, 448, 0.612], 'bugbear': [322, 448, 0.567], 'chimera': [448, 367, 0.493], 'cleric-f': [309, 448, 0.532], 'cleric-m': [374, 448, 0.509], 'cultist': [254, 448, 0.537], 'dire-wolf': [425, 448, 0.462], 'dragonborn-barbarian-f': [337, 448, 0.539], 'dragonborn-barbarian-m': [332, 448, 0.547], 'dragonborn-bard-f': [252, 448, 0.244], 'dragonborn-bard-m': [286, 448, 0.428], 'dragonborn-cleric-f': [307, 448, 0.487], 'dragonborn-cleric-m': [343, 448, 0.555], 'dragonborn-druid-f': [292, 448, 0.55], 'dragonborn-druid-m': [309, 448, 0.5], 'dragonborn-fighter-f': [372, 448, 0.493], 'dragonborn-fighter-m': [374, 448, 0.455], 'dragonborn-monk-f': [289, 448, 0.59], 'dragonborn-monk-m': [310, 448, 0.56], 'dragonborn-paladin-f': [319, 448, 0.497], 'dragonborn-paladin-m': [348, 448, 0.489], 'dragonborn-ranger-f': [297, 448, 0.449], 'dragonborn-ranger-m': [347, 448, 0.572], 'dragonborn-rogue-f': [321, 448, 0.544], 'dragonborn-rogue-m': [379, 448, 0.512], 'dragonborn-sorcerer-f': [296, 448, 0.571], 'dragonborn-sorcerer-m': [324, 448, 0.559], 'dragonborn-warlock-f': [267, 448, 0.537], 'dragonborn-warlock-m': [271, 448, 0.504], 'dragonborn-wizard-f': [269, 448, 0.584], 'dragonborn-wizard-m': [272, 448, 0.55], 'drow': [353, 448, 0.456], 'druid-f': [256, 448, 0.518], 'druid-m': [287, 448, 0.538], 'duergar': [322, 448, 0.592], 'dwarf-barbarian-f': [346, 448, 0.588], 'dwarf-barbarian-m': [363, 448, 0.581], 'dwarf-bard-f': [330, 448, 0.35], 'dwarf-bard-m': [349, 448, 0.362], 'dwarf-cleric-f': [390, 448, 0.453], 'dwarf-cleric-m': [374, 448, 0.509], 'dwarf-druid-f': [341, 448, 0.444], 'dwarf-druid-m': [334, 448, 0.461], 'dwarf-fighter-f': [333, 448, 0.483], 'dwarf-fighter-m': [356, 448, 0.493], 'dwarf-monk-f': [330, 448, 0.498], 'dwarf-monk-m': [320, 448, 0.498], 'dwarf-paladin-f': [332, 448, 0.512], 'dwarf-paladin-m': [335, 448, 0.551], 'dwarf-ranger-f': [364, 448, 0.437], 'dwarf-ranger-m': [368, 448, 0.424], 'dwarf-rogue-f': [365, 448, 0.438], 'dwarf-rogue-m': [350, 448, 0.473], 'dwarf-sorcerer-f': [352, 448, 0.51], 'dwarf-sorcerer-m': [363, 448, 0.526], 'dwarf-warlock-f': [311, 448, 0.497], 'dwarf-warlock-m': [298, 448, 0.51], 'dwarf-wizard-f': [292, 448, 0.531], 'dwarf-wizard-m': [280, 448, 0.521], 'earth-elemental': [317, 448, 0.59], 'elf-barbarian-f': [328, 448, 0.476], 'elf-barbarian-m': [336, 448, 0.497], 'elf-bard-f': [229, 448, 0.349], 'elf-bard-m': [267, 448, 0.27], 'elf-cleric-f': [326, 448, 0.52], 'elf-cleric-m': [360, 448, 0.468], 'elf-druid-f': [273, 448, 0.551], 'elf-druid-m': [279, 448, 0.498], 'elf-fighter-f': [373, 448, 0.54], 'elf-fighter-m': [299, 448, 0.545], 'elf-monk-f': [301, 448, 0.51], 'elf-monk-m': [289, 448, 0.926], 'elf-paladin-f': [298, 448, 0.49], 'elf-paladin-m': [356, 448, 0.396], 'elf-ranger-f': [288, 448, 0.389], 'elf-ranger-m': [291, 448, 0.414], 'elf-rogue-f': [345, 448, 0.432], 'elf-rogue-m': [332, 448, 0.464], 'elf-sorcerer-f': [262, 448, 0.479], 'elf-sorcerer-m': [293, 448, 0.394], 'elf-warlock-f': [249, 448, 0.524], 'elf-warlock-m': [262, 448, 0.531], 'elf-wizard-f': [256, 448, 0.508], 'elf-wizard-m': [274, 448, 0.52], 'fam-badger': [448, 360, 0.456], 'fam-deer': [301, 448, 0.618], 'fam-eagle': [448, 430, 0.578], 'fam-goat': [371, 448, 0.615], 'fam-homunculus': [448, 392, 0.386], 'fam-pseudodragon': [448, 350, 0.642], 'fam-scorpion': [448, 434, 0.44], 'fam-slaad-tadpole': [448, 235, 0.259], 'fam-sphinx-of-wonder': [448, 412, 0.479], 'fam-vulture': [322, 448, 0.539], 'fam-bat': [448, 320, 0.493], 'fam-cat': [324, 448, 0.563], 'fam-crab': [446, 448, 0.54], 'fam-frog': [322, 448, 0.536], 'fam-hawk': [414, 448, 0.581], 'fam-lizard': [422, 448, 0.351], 'fam-octopus': [432, 448, 0.469], 'fam-owl': [335, 448, 0.536], 'fam-quipper': [448, 396, 0.48], 'fam-rat': [367, 448, 0.678], 'fam-raven': [380, 448, 0.357], 'fam-sea-horse': [214, 448, 0.479], 'fam-snake': [428, 448, 0.516], 'fam-spider': [448, 385, 0.619], 'fam-weasel': [342, 448, 0.576], 'fighter-f': [306, 448, 0.5], 'fighter-m': [397, 448, 0.531], 'firbolg-barbarian-f': [341, 448, 0.507], 'firbolg-barbarian-m': [305, 448, 0.41], 'firbolg-bard-f': [214, 448, 0.458], 'firbolg-bard-m': [276, 448, 0.417], 'firbolg-cleric-f': [301, 448, 0.533], 'firbolg-cleric-m': [312, 448, 0.526], 'firbolg-druid-f': [280, 448, 0.454], 'firbolg-druid-m': [234, 448, 0.566], 'firbolg-fighter-f': [321, 448, 0.569], 'firbolg-fighter-m': [348, 448, 0.476], 'firbolg-monk-f': [293, 448, 0.558], 'firbolg-monk-m': [333, 448, 0.468], 'firbolg-paladin-f': [314, 448, 0.436], 'firbolg-paladin-m': [315, 448, 0.435], 'firbolg-ranger-f': [266, 448, 0.558], 'firbolg-ranger-m': [249, 448, 0.444], 'firbolg-rogue-f': [301, 448, 0.488], 'firbolg-rogue-m': [338, 448, 0.479], 'firbolg-sorcerer-f': [229, 448, 0.539], 'firbolg-sorcerer-m': [313, 448, 0.502], 'firbolg-warlock-f': [245, 448, 0.492], 'firbolg-warlock-m': [279, 448, 0.55], 'firbolg-wizard-f': [258, 448, 0.566], 'firbolg-wizard-m': [272, 448, 0.542], 'fire-elemental': [304, 448, 0.454], 'fire-giant': [275, 448, 0.485], 'flesh-golem': [337, 448, 0.45], 'frost-giant': [365, 448, 0.51], 'gargoyle': [448, 439, 0.522], 'gelatinous-cube': [415, 448, 0.5], 'genasi-barbarian-f': [278, 448, 0.579], 'genasi-barbarian-m': [288, 448, 0.47], 'genasi-bard-f': [245, 448, 0.459], 'genasi-bard-m': [223, 448, 0.392], 'genasi-cleric-f': [300, 448, 0.605], 'genasi-cleric-m': [299, 448, 0.508], 'genasi-druid-f': [204, 448, 0.64], 'genasi-druid-m': [262, 448, 0.387], 'genasi-fighter-f': [371, 448, 0.431], 'genasi-fighter-m': [353, 448, 0.333], 'genasi-monk-f': [278, 448, 0.468], 'genasi-monk-m': [352, 448, 0.482], 'genasi-paladin-f': [268, 448, 0.547], 'genasi-paladin-m': [363, 448, 0.336], 'genasi-ranger-f': [294, 448, 0.446], 'genasi-ranger-m': [257, 448, 0.558], 'genasi-rogue-f': [295, 448, 0.485], 'genasi-rogue-m': [233, 448, 0.562], 'genasi-sorcerer-f': [291, 448, 0.479], 'genasi-sorcerer-m': [349, 448, 0.411], 'genasi-warlock-f': [269, 448, 0.513], 'genasi-warlock-m': [268, 448, 0.483], 'genasi-wizard-f': [275, 448, 0.547], 'genasi-wizard-m': [308, 448, 0.537], 'ghost': [226, 448, 0.668], 'ghoul': [376, 448, 0.557], 'giant-elk': [336, 448, 0.647], 'giant-owl': [285, 448, 0.509], 'giant-rat': [448, 323, 0.431], 'giant-spider': [448, 300, 0.446], 'gnoll': [309, 448, 0.552], 'gnome-barbarian-f': [366, 448, 0.522], 'gnome-barbarian-m': [379, 448, 0.594], 'gnome-bard-f': [286, 448, 0.376], 'gnome-bard-m': [288, 448, 0.373], 'gnome-cleric-f': [333, 448, 0.548], 'gnome-cleric-m': [318, 448, 0.542], 'gnome-druid-f': [311, 448, 0.516], 'gnome-druid-m': [325, 448, 0.489], 'gnome-fighter-f': [324, 448, 0.514], 'gnome-fighter-m': [374, 448, 0.564], 'gnome-monk-f': [284, 448, 0.542], 'gnome-monk-m': [274, 448, 0.531], 'gnome-paladin-f': [311, 448, 0.474], 'gnome-paladin-m': [294, 448, 0.495], 'gnome-ranger-f': [333, 448, 0.441], 'gnome-ranger-m': [354, 448, 0.462], 'gnome-rogue-f': [352, 448, 0.464], 'gnome-rogue-m': [346, 448, 0.519], 'gnome-sorcerer-f': [313, 448, 0.538], 'gnome-sorcerer-m': [317, 448, 0.5], 'gnome-warlock-f': [263, 448, 0.504], 'gnome-warlock-m': [319, 448, 0.572], 'gnome-wizard-f': [281, 448, 0.544], 'gnome-wizard-m': [261, 448, 0.554], 'goblin': [419, 448, 0.504], 'goblin-barbarian-f': [301, 448, 0.643], 'goblin-barbarian-m': [360, 448, 0.351], 'goblin-bard-f': [240, 448, 0.412], 'goblin-bard-m': [241, 448, 0.454], 'goblin-cleric-f': [302, 448, 0.379], 'goblin-cleric-m': [406, 448, 0.548], 'goblin-druid-f': [253, 448, 0.605], 'goblin-druid-m': [267, 448, 0.566], 'goblin-fighter-f': [328, 448, 0.569], 'goblin-fighter-m': [408, 448, 0.462], 'goblin-monk-f': [375, 448, 0.505], 'goblin-monk-m': [408, 448, 0.515], 'goblin-paladin-f': [332, 448, 0.413], 'goblin-paladin-m': [402, 448, 0.468], 'goblin-ranger-f': [337, 448, 0.472], 'goblin-ranger-m': [309, 448, 0.45], 'goblin-rogue-f': [312, 448, 0.505], 'goblin-rogue-m': [325, 448, 0.514], 'goblin-sorcerer-f': [314, 448, 0.409], 'goblin-sorcerer-m': [338, 448, 0.555], 'goblin-warlock-f': [293, 448, 0.534], 'goblin-warlock-m': [319, 448, 0.478], 'goblin-wizard-f': [263, 448, 0.627], 'goblin-wizard-m': [276, 448, 0.574], 'goliath-barbarian-f': [309, 448, 0.529], 'goliath-barbarian-m': [344, 448, 0.414], 'goliath-bard-f': [235, 448, 0.4], 'goliath-bard-m': [253, 448, 0.457], 'goliath-cleric-f': [273, 448, 0.553], 'goliath-cleric-m': [324, 448, 0.517], 'goliath-druid-f': [252, 448, 0.605], 'goliath-druid-m': [253, 448, 0.605], 'goliath-fighter-f': [346, 448, 0.556], 'goliath-fighter-m': [380, 448, 0.582], 'goliath-monk-f': [344, 448, 0.478], 'goliath-monk-m': [314, 448, 0.482], 'goliath-paladin-f': [318, 448, 0.549], 'goliath-paladin-m': [343, 448, 0.469], 'goliath-ranger-f': [246, 448, 0.394], 'goliath-ranger-m': [302, 448, 0.53], 'goliath-rogue-f': [304, 448, 0.518], 'goliath-rogue-m': [331, 448, 0.473], 'goliath-sorcerer-f': [296, 448, 0.407], 'goliath-sorcerer-m': [337, 448, 0.547], 'goliath-warlock-f': [269, 448, 0.498], 'goliath-warlock-m': [283, 448, 0.534], 'goliath-wizard-f': [228, 448, 0.412], 'goliath-wizard-m': [241, 448, 0.539], 'griffon': [448, 399, 0.421], 'guard': [225, 448, 0.442], 'half-elf-barbarian-f': [379, 448, 0.497], 'half-elf-barbarian-m': [342, 448, 0.548], 'half-elf-bard-f': [268, 448, 0.334], 'half-elf-bard-m': [277, 448, 0.274], 'half-elf-cleric-f': [310, 448, 0.495], 'half-elf-cleric-m': [334, 448, 0.467], 'half-elf-druid-f': [279, 448, 0.525], 'half-elf-druid-m': [290, 448, 0.514], 'half-elf-fighter-f': [361, 448, 0.391], 'half-elf-fighter-m': [336, 448, 0.47], 'half-elf-monk-f': [334, 448, 0.497], 'half-elf-monk-m': [301, 448, 0.48], 'half-elf-paladin-f': [311, 448, 0.421], 'half-elf-paladin-m': [330, 448, 0.47], 'half-elf-ranger-f': [281, 448, 0.4], 'half-elf-ranger-m': [274, 448, 0.414], 'half-elf-rogue-f': [351, 448, 0.47], 'half-elf-rogue-m': [331, 448, 0.489], 'half-elf-sorcerer-f': [275, 448, 0.493], 'half-elf-sorcerer-m': [333, 448, 0.502], 'half-elf-warlock-f': [267, 448, 0.543], 'half-elf-warlock-m': [270, 448, 0.533], 'half-elf-wizard-f': [274, 448, 0.522], 'half-elf-wizard-m': [271, 448, 0.55], 'half-orc-barbarian-f': [328, 448, 0.564], 'half-orc-barbarian-m': [313, 448, 0.613], 'half-orc-bard-f': [300, 448, 0.385], 'half-orc-bard-m': [299, 448, 0.355], 'half-orc-cleric-f': [299, 448, 0.56], 'half-orc-cleric-m': [338, 448, 0.481], 'half-orc-druid-f': [290, 448, 0.517], 'half-orc-druid-m': [310, 448, 0.485], 'half-orc-fighter-f': [401, 448, 0.52], 'half-orc-fighter-m': [372, 448, 0.441], 'half-orc-monk-f': [318, 448, 0.519], 'half-orc-monk-m': [285, 448, 0.509], 'half-orc-paladin-f': [309, 448, 0.456], 'half-orc-paladin-m': [335, 448, 0.41], 'half-orc-ranger-f': [311, 448, 0.424], 'half-orc-ranger-m': [333, 448, 0.443], 'half-orc-rogue-f': [338, 448, 0.456], 'half-orc-rogue-m': [361, 448, 0.508], 'half-orc-sorcerer-f': [299, 448, 0.515], 'half-orc-sorcerer-m': [350, 448, 0.443], 'half-orc-warlock-f': [291, 448, 0.534], 'half-orc-warlock-m': [284, 448, 0.479], 'half-orc-wizard-f': [279, 448, 0.52], 'half-orc-wizard-m': [275, 448, 0.531], 'halfling-barbarian-f': [389, 448, 0.546], 'halfling-barbarian-m': [340, 448, 0.571], 'halfling-bard-f': [282, 448, 0.321], 'halfling-bard-m': [277, 448, 0.392], 'halfling-cleric-f': [361, 448, 0.457], 'halfling-cleric-m': [335, 448, 0.485], 'halfling-druid-f': [302, 448, 0.503], 'halfling-druid-m': [292, 448, 0.461], 'halfling-fighter-f': [335, 448, 0.454], 'halfling-fighter-m': [330, 448, 0.402], 'halfling-monk-f': [313, 448, 0.498], 'halfling-monk-m': [325, 448, 0.522], 'halfling-paladin-f': [317, 448, 0.505], 'halfling-paladin-m': [339, 448, 0.459], 'halfling-ranger-f': [309, 448, 0.392], 'halfling-ranger-m': [282, 448, 0.392], 'halfling-rogue-f': [345, 448, 0.426], 'halfling-rogue-m': [376, 448, 0.403], 'halfling-sorcerer-f': [315, 448, 0.468], 'halfling-sorcerer-m': [365, 448, 0.553], 'halfling-warlock-f': [300, 448, 0.453], 'halfling-warlock-m': [286, 448, 0.507], 'halfling-wizard-f': [282, 448, 0.535], 'halfling-wizard-m': [285, 448, 0.551], 'harengon-barbarian-f': [260, 448, 0.398], 'harengon-barbarian-m': [300, 448, 0.368], 'harengon-bard-f': [230, 448, 0.443], 'harengon-bard-m': [223, 448, 0.417], 'harengon-cleric-f': [282, 448, 0.596], 'harengon-cleric-m': [313, 448, 0.558], 'harengon-druid-f': [266, 448, 0.553], 'harengon-druid-m': [269, 448, 0.563], 'harengon-fighter-f': [335, 448, 0.564], 'harengon-fighter-m': [355, 448, 0.607], 'harengon-monk-f': [304, 448, 0.484], 'harengon-monk-m': [294, 448, 0.493], 'harengon-paladin-f': [334, 448, 0.491], 'harengon-paladin-m': [327, 448, 0.422], 'harengon-ranger-f': [229, 448, 0.306], 'harengon-ranger-m': [250, 448, 0.484], 'harengon-rogue-f': [299, 448, 0.485], 'harengon-rogue-m': [303, 448, 0.508], 'harengon-sorcerer-f': [270, 448, 0.428], 'harengon-sorcerer-m': [335, 448, 0.446], 'harengon-warlock-f': [246, 448, 0.541], 'harengon-warlock-m': [232, 448, 0.491], 'harengon-wizard-f': [239, 448, 0.592], 'harengon-wizard-m': [302, 448, 0.523], 'hell-hound': [448, 409, 0.491], 'hill-giant': [311, 448, 0.51], 'hobgoblin': [325, 448, 0.385], 'human-barbarian-f': [331, 448, 0.503], 'human-barbarian-m': [336, 448, 0.484], 'human-bard-f': [218, 448, 0.429], 'human-bard-m': [258, 448, 0.32], 'human-cleric-f': [309, 448, 0.532], 'human-cleric-m': [340, 448, 0.45], 'human-druid-f': [256, 448, 0.518], 'human-druid-m': [287, 448, 0.538], 'human-fighter-f': [306, 448, 0.5], 'human-fighter-m': [397, 448, 0.531], 'human-monk-f': [364, 448, 0.467], 'human-monk-m': [238, 448, 0.426], 'human-paladin-f': [284, 448, 0.562], 'human-paladin-m': [270, 448, 0.526], 'human-ranger-f': [237, 448, 0.371], 'human-ranger-m': [247, 448, 0.433], 'human-rogue-f': [290, 448, 0.434], 'human-rogue-m': [330, 448, 0.476], 'human-sorcerer-f': [259, 448, 0.535], 'human-sorcerer-m': [310, 448, 0.532], 'human-warlock-f': [277, 448, 0.518], 'human-warlock-m': [263, 448, 0.513], 'human-wizard-f': [269, 448, 0.554], 'human-wizard-m': [278, 448, 0.549], 'hydra': [448, 381, 0.489], 'ice-mephit': [408, 448, 0.482], 'imp': [385, 448, 0.404], 'invisible-stalker': [405, 448, 0.44], 'iron-golem': [395, 448, 0.492], 'kenku-barbarian-f': [360, 448, 0.378], 'kenku-barbarian-m': [342, 448, 0.427], 'kenku-bard-f': [218, 448, 0.401], 'kenku-bard-m': [279, 448, 0.428], 'kenku-cleric-f': [302, 448, 0.596], 'kenku-cleric-m': [310, 448, 0.574], 'kenku-druid-f': [221, 448, 0.606], 'kenku-druid-m': [254, 448, 0.624], 'kenku-fighter-f': [370, 448, 0.462], 'kenku-fighter-m': [384, 448, 0.37], 'kenku-monk-f': [376, 448, 0.461], 'kenku-monk-m': [366, 448, 0.436], 'kenku-paladin-f': [309, 448, 0.579], 'kenku-paladin-m': [375, 448, 0.576], 'kenku-ranger-f': [262, 448, 0.59], 'kenku-ranger-m': [318, 448, 0.546], 'kenku-rogue-f': [289, 448, 0.509], 'kenku-rogue-m': [292, 448, 0.533], 'kenku-sorcerer-f': [302, 448, 0.538], 'kenku-sorcerer-m': [280, 448, 0.505], 'kenku-warlock-f': [276, 448, 0.495], 'kenku-warlock-m': [275, 448, 0.564], 'kenku-wizard-f': [233, 448, 0.556], 'kenku-wizard-m': [253, 448, 0.573], 'kobold': [293, 448, 0.422], 'kobold-barbarian-f': [385, 448, 0.509], 'kobold-barbarian-m': [443, 448, 0.538], 'kobold-bard-f': [301, 448, 0.444], 'kobold-bard-m': [320, 448, 0.361], 'kobold-cleric-f': [320, 448, 0.555], 'kobold-cleric-m': [407, 448, 0.471], 'kobold-druid-f': [321, 448, 0.581], 'kobold-druid-m': [411, 448, 0.616], 'kobold-fighter-f': [340, 448, 0.476], 'kobold-fighter-m': [407, 448, 0.542], 'kobold-monk-f': [336, 448, 0.545], 'kobold-monk-m': [316, 448, 0.484], 'kobold-paladin-f': [332, 448, 0.491], 'kobold-paladin-m': [399, 448, 0.482], 'kobold-ranger-f': [333, 448, 0.437], 'kobold-ranger-m': [414, 448, 0.582], 'kobold-rogue-f': [377, 448, 0.574], 'kobold-rogue-m': [380, 448, 0.501], 'kobold-sorcerer-f': [363, 448, 0.541], 'kobold-sorcerer-m': [417, 448, 0.57], 'kobold-warlock-f': [301, 448, 0.616], 'kobold-warlock-m': [340, 448, 0.535], 'kobold-wizard-f': [326, 448, 0.54], 'kobold-wizard-m': [354, 448, 0.535], 'kraken': [361, 448, 0.413], 'lich': [312, 448, 0.542], 'lizardfolk': [387, 448, 0.53], 'mammoth': [448, 417, 0.653], 'manticore': [448, 339, 0.46], 'mimic': [390, 448, 0.499], 'mind-flayer': [250, 448, 0.482], 'minotaur': [318, 448, 0.612], 'monk-f': [364, 448, 0.467], 'monk-m': [238, 448, 0.426], 'monster': [263, 448, 0.494], 'npc-alchemist-f': [177, 448, 0.449], 'npc-alchemist-m': [225, 448, 0.496], 'npc-beggar-f': [179, 448, 0.475], 'npc-beggar-m': [287, 448, 0.449], 'npc-blacksmith-f': [244, 448, 0.553], 'npc-blacksmith-m': [290, 448, 0.528], 'npc-entertainer-f': [219, 448, 0.422], 'npc-entertainer-m': [275, 448, 0.495], 'npc-farmer-f': [286, 448, 0.488], 'npc-farmer-m': [222, 448, 0.396], 'npc-fisherman-f': [213, 448, 0.516], 'npc-fisherman-m': [205, 448, 0.405], 'npc-hooded-stranger-f': [236, 448, 0.583], 'npc-hooded-stranger-m': [213, 448, 0.481], 'npc-innkeeper-f': [243, 448, 0.43], 'npc-innkeeper-m': [241, 448, 0.471], 'npc-mayor-f': [276, 448, 0.509], 'npc-mayor-m': [222, 448, 0.457], 'npc-messenger-f': [326, 448, 0.363], 'npc-messenger-m': [303, 448, 0.455], 'npc-noble-f': [224, 448, 0.54], 'npc-noble-m': [162, 448, 0.414], 'npc-priest-f': [193, 448, 0.5], 'npc-priest-m': [229, 448, 0.509], 'npc-sage-f': [236, 448, 0.443], 'npc-sage-m': [230, 448, 0.417], 'npc-sailor-f': [219, 448, 0.475], 'npc-sailor-m': [235, 448, 0.411], 'npc-shopkeeper-f': [186, 448, 0.5], 'npc-shopkeeper-m': [311, 448, 0.543], 'npc-tavern-server-f': [239, 448, 0.619], 'npc-tavern-server-m': [202, 448, 0.339], 'npc-town-guard-f': [236, 448, 0.572], 'npc-town-guard-m': [191, 448, 0.39], 'npc-townsfolk-f': [208, 448, 0.596], 'npc-townsfolk-m': [245, 448, 0.518], 'npc-traveler-f': [241, 448, 0.459], 'npc-traveler-m': [238, 448, 0.473], 'npc-watch-captain-f': [262, 448, 0.506], 'npc-watch-captain-m': [219, 448, 0.356], 'ogre': [322, 448, 0.533], 'orc': [337, 448, 0.547], 'owlbear': [342, 448, 0.589], 'paladin-f': [284, 448, 0.562], 'paladin-m': [270, 448, 0.526], 'pit-fiend': [448, 435, 0.465], 'polar-bear': [342, 448, 0.614], 'purple-worm': [342, 448, 0.539], 'quasit': [317, 448, 0.467], 'ranger-f': [237, 448, 0.371], 'ranger-m': [247, 448, 0.433], 'remorhaz': [448, 428, 0.55], 'rogue-f': [290, 448, 0.434], 'rogue-m': [330, 448, 0.476], 'rug-of-smothering': [448, 296, 0.414], 'rust-monster': [448, 291, 0.489], 'saber-toothed-tiger': [426, 448, 0.509], 'skeleton': [322, 448, 0.404], 'sorcerer-f': [259, 448, 0.535], 'sorcerer-m': [310, 448, 0.532], 'sprite': [324, 448, 0.34], 'stirge': [448, 249, 0.357], 'stone-golem': [333, 448, 0.461], 'succubus': [286, 448, 0.458], 'tabaxi-barbarian-f': [335, 448, 0.503], 'tabaxi-barbarian-m': [351, 448, 0.497], 'tabaxi-bard-f': [220, 448, 0.391], 'tabaxi-bard-m': [264, 448, 0.35], 'tabaxi-cleric-f': [287, 448, 0.617], 'tabaxi-cleric-m': [374, 448, 0.472], 'tabaxi-druid-f': [293, 448, 0.611], 'tabaxi-druid-m': [325, 448, 0.509], 'tabaxi-fighter-f': [351, 448, 0.63], 'tabaxi-fighter-m': [339, 448, 0.596], 'tabaxi-monk-f': [356, 448, 0.461], 'tabaxi-monk-m': [319, 448, 0.522], 'tabaxi-paladin-f': [348, 448, 0.487], 'tabaxi-paladin-m': [376, 448, 0.541], 'tabaxi-ranger-f': [234, 448, 0.671], 'tabaxi-ranger-m': [318, 448, 0.481], 'tabaxi-rogue-f': [322, 448, 0.5], 'tabaxi-rogue-m': [328, 448, 0.489], 'tabaxi-sorcerer-f': [332, 448, 0.38], 'tabaxi-sorcerer-m': [320, 448, 0.441], 'tabaxi-warlock-f': [293, 448, 0.427], 'tabaxi-warlock-m': [322, 448, 0.421], 'tabaxi-wizard-f': [311, 448, 0.497], 'tabaxi-wizard-m': [317, 448, 0.457], 'tarrasque': [430, 448, 0.56], 'tiefling-barbarian-f': [343, 448, 0.519], 'tiefling-barbarian-m': [338, 448, 0.524], 'tiefling-bard-f': [272, 448, 0.608], 'tiefling-bard-m': [310, 448, 0.413], 'tiefling-cleric-f': [287, 448, 0.545], 'tiefling-cleric-m': [298, 448, 0.52], 'tiefling-druid-f': [285, 448, 0.575], 'tiefling-druid-m': [295, 448, 0.52], 'tiefling-fighter-f': [347, 448, 0.576], 'tiefling-fighter-m': [400, 448, 0.519], 'tiefling-monk-f': [307, 448, 0.933], 'tiefling-monk-m': [298, 448, 0.931], 'tiefling-paladin-f': [321, 448, 0.589], 'tiefling-paladin-m': [286, 448, 0.463], 'tiefling-ranger-f': [312, 448, 0.588], 'tiefling-ranger-m': [315, 448, 0.432], 'tiefling-rogue-f': [341, 448, 0.466], 'tiefling-rogue-m': [340, 448, 0.491], 'tiefling-sorcerer-f': [292, 448, 0.534], 'tiefling-sorcerer-m': [326, 448, 0.521], 'tiefling-warlock-f': [249, 448, 0.514], 'tiefling-warlock-m': [294, 448, 0.524], 'tiefling-wizard-f': [277, 448, 0.538], 'tiefling-wizard-m': [274, 448, 0.538], 'tortle-barbarian-f': [297, 448, 0.593], 'tortle-barbarian-m': [372, 448, 0.546], 'tortle-bard-f': [227, 448, 0.458], 'tortle-bard-m': [253, 448, 0.441], 'tortle-cleric-f': [348, 448, 0.559], 'tortle-cleric-m': [345, 448, 0.514], 'tortle-druid-f': [298, 448, 0.522], 'tortle-druid-m': [305, 448, 0.541], 'tortle-fighter-f': [341, 448, 0.453], 'tortle-fighter-m': [380, 448, 0.42], 'tortle-monk-f': [366, 448, 0.447], 'tortle-monk-m': [344, 448, 0.5], 'tortle-paladin-f': [343, 448, 0.483], 'tortle-paladin-m': [375, 448, 0.449], 'tortle-ranger-f': [295, 448, 0.575], 'tortle-ranger-m': [291, 448, 0.505], 'tortle-rogue-f': [252, 448, 0.565], 'tortle-rogue-m': [339, 448, 0.496], 'tortle-sorcerer-f': [279, 448, 0.522], 'tortle-sorcerer-m': [339, 448, 0.501], 'tortle-warlock-f': [327, 448, 0.526], 'tortle-warlock-m': [317, 448, 0.423], 'tortle-wizard-f': [257, 448, 0.578], 'tortle-wizard-m': [282, 448, 0.56], 'treant': [342, 448, 0.515], 'troll': [241, 448, 0.436], 'vampire': [400, 448, 0.548], 'warforged-barbarian-f': [321, 448, 0.463], 'warforged-barbarian-m': [374, 448, 0.499], 'warforged-bard-f': [203, 448, 0.47], 'warforged-bard-m': [262, 448, 0.429], 'warforged-cleric-f': [274, 448, 0.536], 'warforged-cleric-m': [326, 448, 0.521], 'warforged-druid-f': [213, 448, 0.362], 'warforged-druid-m': [293, 448, 0.561], 'warforged-fighter-f': [305, 448, 0.443], 'warforged-fighter-m': [338, 448, 0.541], 'warforged-monk-f': [328, 448, 0.448], 'warforged-monk-m': [372, 448, 0.446], 'warforged-paladin-f': [279, 448, 0.385], 'warforged-paladin-m': [347, 448, 0.444], 'warforged-ranger-f': [262, 448, 0.506], 'warforged-ranger-m': [285, 448, 0.453], 'warforged-rogue-f': [262, 448, 0.462], 'warforged-rogue-m': [307, 448, 0.467], 'warforged-sorcerer-f': [316, 448, 0.451], 'warforged-sorcerer-m': [339, 448, 0.438], 'warforged-warlock-f': [282, 448, 0.573], 'warforged-warlock-m': [299, 448, 0.533], 'warforged-wizard-f': [235, 448, 0.57], 'warforged-wizard-m': [268, 448, 0.597], 'warlock-f': [249, 448, 0.514], 'warlock-m': [263, 448, 0.513], 'water-elemental': [294, 448, 0.546], 'wight': [448, 422, 0.419], 'winter-wolf': [448, 430, 0.471], 'wizard-f': [269, 448, 0.554], 'wizard-m': [278, 448, 0.549], 'wolf': [448, 409, 0.477], 'worg': [448, 442, 0.454], 'wraith': [306, 448, 0.642], 'wyvern': [448, 401, 0.567], 'yeti': [355, 448, 0.517], 'young-remorhaz': [448, 436, 0.538], 'young-white-dragon': [448, 363, 0.425], 'zombie': [259, 448, 0.537], 'aarakocra-barbarian-f': [394, 448, 0.496], 'aarakocra-barbarian-m': [399, 448, 0.495], 'aarakocra-bard-f': [381, 448, 0.487], 'aarakocra-bard-m': [361, 448, 0.481], 'aarakocra-cleric-f': [375, 448, 0.492], 'aarakocra-cleric-m': [425, 448, 0.475], 'aarakocra-druid-f': [362, 448, 0.47], 'aarakocra-druid-m': [347, 448, 0.491], 'aarakocra-fighter-f': [382, 448, 0.567], 'aarakocra-fighter-m': [442, 448, 0.447], 'aarakocra-monk-f': [415, 448, 0.498], 'aarakocra-monk-m': [427, 448, 0.45], 'aarakocra-paladin-f': [414, 448, 0.517], 'aarakocra-paladin-m': [417, 448, 0.393], 'aarakocra-ranger-f': [370, 448, 0.473], 'aarakocra-ranger-m': [362, 448, 0.533], 'aarakocra-rogue-f': [380, 448, 0.445], 'aarakocra-rogue-m': [397, 448, 0.465], 'aarakocra-sorcerer-f': [396, 448, 0.451], 'aarakocra-sorcerer-m': [356, 448, 0.428], 'aarakocra-warlock-f': [358, 448, 0.496], 'aarakocra-warlock-m': [378, 448, 0.427], 'aarakocra-wizard-f': [356, 448, 0.473], 'aarakocra-wizard-m': [360, 448, 0.474], 'bugbear-barbarian-f': [333, 448, 0.61], 'bugbear-barbarian-m': [360, 448, 0.46], 'bugbear-bard-f': [329, 448, 0.465], 'bugbear-bard-m': [265, 448, 0.543], 'bugbear-cleric-f': [349, 448, 0.569], 'bugbear-cleric-m': [398, 448, 0.511], 'bugbear-druid-f': [297, 448, 0.601], 'bugbear-druid-m': [315, 448, 0.56], 'bugbear-fighter-f': [365, 448, 0.589], 'bugbear-fighter-m': [345, 448, 0.425], 'bugbear-monk-f': [296, 448, 0.574], 'bugbear-monk-m': [383, 448, 0.463], 'bugbear-paladin-f': [331, 448, 0.58], 'bugbear-paladin-m': [352, 448, 0.432], 'bugbear-ranger-f': [324, 448, 0.491], 'bugbear-ranger-m': [327, 448, 0.512], 'bugbear-rogue-f': [326, 448, 0.503], 'bugbear-rogue-m': [314, 448, 0.516], 'bugbear-sorcerer-f': [363, 448, 0.566], 'bugbear-sorcerer-m': [364, 448, 0.545], 'bugbear-warlock-f': [321, 448, 0.474], 'bugbear-warlock-m': [332, 448, 0.508], 'bugbear-wizard-f': [320, 448, 0.544], 'bugbear-wizard-m': [312, 448, 0.566], 'centaur-barbarian-f': [388, 448, 0.572], 'centaur-barbarian-m': [408, 448, 0.605], 'centaur-bard-f': [301, 448, 0.475], 'centaur-bard-m': [338, 448, 0.499], 'centaur-cleric-f': [374, 448, 0.537], 'centaur-cleric-m': [377, 448, 0.548], 'centaur-druid-f': [276, 448, 0.453], 'centaur-druid-m': [375, 448, 0.517], 'centaur-fighter-f': [376, 448, 0.551], 'centaur-fighter-m': [402, 448, 0.549], 'centaur-monk-f': [406, 448, 0.539], 'centaur-monk-m': [369, 448, 0.488], 'centaur-paladin-f': [381, 448, 0.577], 'centaur-paladin-m': [336, 448, 0.554], 'centaur-ranger-f': [339, 448, 0.541], 'centaur-ranger-m': [302, 448, 0.49], 'centaur-rogue-f': [370, 448, 0.538], 'centaur-rogue-m': [359, 448, 0.54], 'centaur-sorcerer-f': [342, 448, 0.519], 'centaur-sorcerer-m': [362, 448, 0.525], 'centaur-warlock-f': [340, 448, 0.553], 'centaur-warlock-m': [356, 448, 0.539], 'centaur-wizard-f': [308, 448, 0.558], 'centaur-wizard-m': [339, 448, 0.552], 'changeling-barbarian-f': [293, 448, 0.594], 'changeling-barbarian-m': [260, 448, 0.438], 'changeling-bard-f': [232, 448, 0.457], 'changeling-bard-m': [216, 448, 0.384], 'changeling-cleric-f': [271, 448, 0.594], 'changeling-cleric-m': [280, 448, 0.579], 'changeling-druid-f': [242, 448, 0.583], 'changeling-druid-m': [269, 448, 0.565], 'changeling-fighter-f': [324, 448, 0.451], 'changeling-fighter-m': [335, 448, 0.588], 'changeling-monk-f': [312, 448, 0.462], 'changeling-monk-m': [329, 448, 0.445], 'changeling-paladin-f': [305, 448, 0.403], 'changeling-paladin-m': [315, 448, 0.422], 'changeling-ranger-f': [284, 448, 0.417], 'changeling-ranger-m': [281, 448, 0.587], 'changeling-rogue-f': [330, 448, 0.511], 'changeling-rogue-m': [306, 448, 0.487], 'changeling-sorcerer-f': [307, 448, 0.454], 'changeling-sorcerer-m': [296, 448, 0.416], 'changeling-warlock-f': [276, 448, 0.529], 'changeling-warlock-m': [261, 448, 0.565], 'changeling-wizard-f': [274, 448, 0.544], 'changeling-wizard-m': [263, 448, 0.549], 'deep-gnome-barbarian-f': [338, 448, 0.629], 'deep-gnome-barbarian-m': [438, 448, 0.43], 'deep-gnome-bard-f': [246, 448, 0.384], 'deep-gnome-bard-m': [263, 448, 0.432], 'deep-gnome-cleric-f': [341, 448, 0.557], 'deep-gnome-cleric-m': [348, 448, 0.513], 'deep-gnome-druid-f': [280, 448, 0.545], 'deep-gnome-druid-m': [308, 448, 0.584], 'deep-gnome-fighter-f': [366, 448, 0.47], 'deep-gnome-fighter-m': [383, 448, 0.467], 'deep-gnome-monk-f': [328, 448, 0.558], 'deep-gnome-monk-m': [321, 448, 0.503], 'deep-gnome-paladin-f': [381, 448, 0.469], 'deep-gnome-paladin-m': [432, 448, 0.472], 'deep-gnome-ranger-f': [254, 448, 0.402], 'deep-gnome-ranger-m': [305, 448, 0.597], 'deep-gnome-rogue-f': [377, 448, 0.487], 'deep-gnome-rogue-m': [373, 448, 0.446], 'deep-gnome-sorcerer-f': [297, 448, 0.574], 'deep-gnome-sorcerer-m': [283, 448, 0.576], 'deep-gnome-warlock-f': [303, 448, 0.526], 'deep-gnome-warlock-m': [283, 448, 0.562], 'deep-gnome-wizard-f': [278, 448, 0.574], 'deep-gnome-wizard-m': [266, 448, 0.57], 'duergar-barbarian-f': [354, 448, 0.394], 'duergar-barbarian-m': [410, 448, 0.377], 'duergar-bard-f': [284, 448, 0.405], 'duergar-bard-m': [261, 448, 0.387], 'duergar-cleric-f': [362, 448, 0.554], 'duergar-cleric-m': [366, 448, 0.493], 'duergar-druid-f': [304, 448, 0.475], 'duergar-druid-m': [295, 448, 0.541], 'duergar-fighter-f': [375, 448, 0.391], 'duergar-fighter-m': [390, 448, 0.483], 'duergar-monk-f': [370, 448, 0.584], 'duergar-monk-m': [375, 448, 0.475], 'duergar-paladin-f': [390, 448, 0.46], 'duergar-paladin-m': [421, 448, 0.435], 'duergar-ranger-f': [325, 448, 0.468], 'duergar-ranger-m': [365, 448, 0.462], 'duergar-rogue-f': [351, 448, 0.467], 'duergar-rogue-m': [400, 448, 0.469], 'duergar-sorcerer-f': [347, 448, 0.464], 'duergar-sorcerer-m': [327, 448, 0.524], 'duergar-warlock-f': [300, 448, 0.552], 'duergar-warlock-m': [319, 448, 0.511], 'duergar-wizard-f': [280, 448, 0.573], 'duergar-wizard-m': [271, 448, 0.515], 'eladrin-barbarian-f': [314, 448, 0.599], 'eladrin-barbarian-m': [295, 448, 0.407], 'eladrin-bard-f': [235, 448, 0.513], 'eladrin-bard-m': [259, 448, 0.479], 'eladrin-cleric-f': [288, 448, 0.599], 'eladrin-cleric-m': [313, 448, 0.602], 'eladrin-druid-f': [265, 448, 0.611], 'eladrin-druid-m': [242, 448, 0.585], 'eladrin-fighter-f': [393, 448, 0.447], 'eladrin-fighter-m': [316, 448, 0.445], 'eladrin-monk-f': [260, 448, 0.567], 'eladrin-monk-m': [305, 448, 0.534], 'eladrin-paladin-f': [301, 448, 0.439], 'eladrin-paladin-m': [354, 448, 0.41], 'eladrin-ranger-f': [303, 448, 0.413], 'eladrin-ranger-m': [286, 448, 0.558], 'eladrin-rogue-f': [258, 448, 0.502], 'eladrin-rogue-m': [311, 448, 0.415], 'eladrin-sorcerer-f': [230, 448, 0.472], 'eladrin-sorcerer-m': [302, 448, 0.619], 'eladrin-warlock-f': [293, 448, 0.529], 'eladrin-warlock-m': [260, 448, 0.504], 'eladrin-wizard-f': [247, 448, 0.439], 'eladrin-wizard-m': [242, 448, 0.519], 'fairy-barbarian-f': [372, 448, 0.496], 'fairy-barbarian-m': [389, 448, 0.467], 'fairy-bard-f': [280, 448, 0.421], 'fairy-bard-m': [283, 448, 0.341], 'fairy-cleric-f': [342, 448, 0.56], 'fairy-cleric-m': [337, 448, 0.484], 'fairy-druid-f': [346, 448, 0.507], 'fairy-druid-m': [339, 448, 0.473], 'fairy-fighter-f': [358, 448, 0.451], 'fairy-fighter-m': [376, 448, 0.376], 'fairy-monk-f': [336, 448, 0.476], 'fairy-monk-m': [339, 448, 0.497], 'fairy-paladin-f': [361, 448, 0.378], 'fairy-paladin-m': [361, 448, 0.58], 'fairy-ranger-f': [329, 448, 0.457], 'fairy-ranger-m': [355, 448, 0.456], 'fairy-rogue-f': [327, 448, 0.468], 'fairy-rogue-m': [364, 448, 0.495], 'fairy-sorcerer-f': [310, 448, 0.469], 'fairy-sorcerer-m': [362, 448, 0.441], 'fairy-warlock-f': [309, 448, 0.464], 'fairy-warlock-m': [316, 448, 0.457], 'fairy-wizard-f': [360, 448, 0.501], 'fairy-wizard-m': [344, 448, 0.497], 'hobgoblin-barbarian-f': [305, 448, 0.564], 'hobgoblin-barbarian-m': [292, 448, 0.551], 'hobgoblin-bard-f': [218, 448, 0.413], 'hobgoblin-bard-m': [247, 448, 0.423], 'hobgoblin-cleric-f': [308, 448, 0.521], 'hobgoblin-cleric-m': [314, 448, 0.546], 'hobgoblin-druid-f': [249, 448, 0.57], 'hobgoblin-druid-m': [266, 448, 0.468], 'hobgoblin-fighter-f': [312, 448, 0.518], 'hobgoblin-fighter-m': [331, 448, 0.42], 'hobgoblin-monk-f': [295, 448, 0.466], 'hobgoblin-monk-m': [344, 448, 0.49], 'hobgoblin-paladin-f': [327, 448, 0.599], 'hobgoblin-paladin-m': [336, 448, 0.42], 'hobgoblin-ranger-f': [234, 448, 0.583], 'hobgoblin-ranger-m': [296, 448, 0.525], 'hobgoblin-rogue-f': [278, 448, 0.466], 'hobgoblin-rogue-m': [280, 448, 0.479], 'hobgoblin-sorcerer-f': [313, 448, 0.535], 'hobgoblin-sorcerer-m': [325, 448, 0.537], 'hobgoblin-warlock-f': [271, 448, 0.485], 'hobgoblin-warlock-m': [248, 448, 0.504], 'hobgoblin-wizard-f': [256, 448, 0.566], 'hobgoblin-wizard-m': [214, 448, 0.451], 'lizardfolk-barbarian-f': [401, 448, 0.4], 'lizardfolk-barbarian-m': [413, 448, 0.518], 'lizardfolk-bard-f': [271, 448, 0.522], 'lizardfolk-bard-m': [314, 448, 0.432], 'lizardfolk-cleric-f': [353, 448, 0.589], 'lizardfolk-cleric-m': [363, 448, 0.453], 'lizardfolk-druid-f': [241, 448, 0.5], 'lizardfolk-druid-m': [349, 448, 0.587], 'lizardfolk-fighter-f': [367, 448, 0.466], 'lizardfolk-fighter-m': [389, 448, 0.499], 'lizardfolk-monk-f': [344, 448, 0.48], 'lizardfolk-monk-m': [360, 448, 0.456], 'lizardfolk-paladin-f': [369, 448, 0.627], 'lizardfolk-paladin-m': [365, 448, 0.499], 'lizardfolk-ranger-f': [270, 448, 0.537], 'lizardfolk-ranger-m': [337, 448, 0.571], 'lizardfolk-rogue-f': [326, 448, 0.58], 'lizardfolk-rogue-m': [361, 448, 0.436], 'lizardfolk-sorcerer-f': [338, 448, 0.519], 'lizardfolk-sorcerer-m': [320, 448, 0.559], 'lizardfolk-warlock-f': [329, 448, 0.588], 'lizardfolk-warlock-m': [316, 448, 0.468], 'lizardfolk-wizard-f': [327, 448, 0.584], 'lizardfolk-wizard-m': [318, 448, 0.577], 'orc-barbarian-f': [319, 448, 0.591], 'orc-barbarian-m': [309, 448, 0.613], 'orc-bard-f': [280, 448, 0.343], 'orc-bard-m': [243, 448, 0.451], 'orc-cleric-f': [347, 448, 0.548], 'orc-cleric-m': [350, 448, 0.479], 'orc-druid-f': [243, 448, 0.465], 'orc-druid-m': [298, 448, 0.446], 'orc-fighter-f': [342, 448, 0.539], 'orc-fighter-m': [388, 448, 0.456], 'orc-monk-f': [318, 448, 0.467], 'orc-monk-m': [353, 448, 0.516], 'orc-paladin-f': [338, 448, 0.386], 'orc-paladin-m': [365, 448, 0.407], 'orc-ranger-f': [335, 448, 0.428], 'orc-ranger-m': [286, 448, 0.509], 'orc-rogue-f': [250, 448, 0.542], 'orc-rogue-m': [343, 448, 0.478], 'orc-sorcerer-f': [304, 448, 0.548], 'orc-sorcerer-m': [307, 448, 0.393], 'orc-warlock-f': [311, 448, 0.523], 'orc-warlock-m': [283, 448, 0.557], 'orc-wizard-f': [255, 448, 0.408], 'orc-wizard-m': [270, 448, 0.569], 'black-pudding': [448, 318, 0.502], 'bulette': [448, 416, 0.499], 'carrion-crawler': [402, 448, 0.382], 'chuul': [448, 317, 0.372], 'clay-golem': [326, 448, 0.465], 'cloaker': [448, 414, 0.907], 'darkmantle': [270, 448, 0.548], 'displacer-beast': [352, 448, 0.536], 'flying-sword': [221, 448, 0.093], 'gibbering-mouther': [448, 297, 0.503], 'gray-ooze': [448, 300, 0.518], 'grell': [361, 448, 0.536], 'grick': [264, 448, 0.333], 'helmed-horror': [330, 448, 0.547], 'hook-horror': [327, 448, 0.5], 'intellect-devourer': [448, 428, 0.597], 'nothic': [391, 448, 0.499], 'ochre-jelly': [448, 298, 0.559], 'otyugh': [448, 363, 0.516], 'piercer': [198, 448, 0.525], 'roper': [363, 448, 0.618], 'shield-guardian': [387, 448, 0.49], 'spectator': [408, 448, 0.57], 'umber-hulk': [448, 436, 0.541], 'githyanki-barbarian-m': [308, 448, 0.365], 'githyanki-barbarian-f': [271, 448, 0.391], 'githyanki-bard-m': [258, 448, 0.463], 'githyanki-bard-f': [218, 448, 0.42], 'githyanki-cleric-m': [283, 448, 0.562], 'githyanki-cleric-f': [270, 448, 0.563], 'githyanki-druid-m': [247, 448, 0.591], 'githyanki-druid-f': [235, 448, 0.538], 'githyanki-fighter-m': [360, 448, 0.574], 'githyanki-fighter-f': [314, 448, 0.553], 'githyanki-monk-m': [312, 448, 0.503], 'githyanki-monk-f': [363, 448, 0.427], 'githyanki-paladin-m': [374, 448, 0.543], 'githyanki-paladin-f': [301, 448, 0.46], 'githyanki-ranger-m': [279, 448, 0.523], 'githyanki-ranger-f': [218, 448, 0.626], 'githyanki-rogue-m': [313, 448, 0.519], 'githyanki-rogue-f': [329, 448, 0.538], 'githyanki-sorcerer-m': [228, 448, 0.5], 'githyanki-sorcerer-f': [340, 448, 0.604], 'githyanki-warlock-m': [299, 448, 0.523], 'githyanki-warlock-f': [268, 448, 0.494], 'githyanki-wizard-m': [254, 448, 0.547], 'githyanki-wizard-f': [225, 448, 0.573], 'githzerai-barbarian-m': [309, 448, 0.553], 'githzerai-barbarian-f': [240, 448, 0.604], 'githzerai-bard-m': [231, 448, 0.405], 'githzerai-bard-f': [228, 448, 0.414], 'githzerai-cleric-m': [281, 448, 0.48], 'githzerai-cleric-f': [268, 448, 0.547], 'githzerai-druid-m': [265, 448, 0.564], 'githzerai-druid-f': [216, 448, 0.609], 'githzerai-fighter-m': [303, 448, 0.436], 'githzerai-fighter-f': [346, 448, 0.571], 'githzerai-monk-m': [321, 448, 0.583], 'githzerai-monk-f': [332, 448, 0.488], 'githzerai-paladin-m': [300, 448, 0.522], 'githzerai-paladin-f': [292, 448, 0.404], 'githzerai-ranger-m': [245, 448, 0.535], 'githzerai-ranger-f': [285, 448, 0.525], 'githzerai-rogue-m': [265, 448, 0.587], 'githzerai-rogue-f': [276, 448, 0.531], 'githzerai-sorcerer-m': [221, 448, 0.57], 'githzerai-sorcerer-f': [288, 448, 0.566], 'githzerai-warlock-m': [266, 448, 0.519], 'githzerai-warlock-f': [247, 448, 0.561], 'githzerai-wizard-m': [208, 448, 0.418], 'githzerai-wizard-f': [234, 448, 0.577], 'minotaur-barbarian-m': [321, 448, 0.555], 'minotaur-barbarian-f': [318, 448, 0.533], 'minotaur-bard-m': [241, 448, 0.554], 'minotaur-bard-f': [229, 448, 0.426], 'minotaur-cleric-m': [342, 448, 0.538], 'minotaur-cleric-f': [324, 448, 0.566], 'minotaur-druid-m': [299, 448, 0.58], 'minotaur-druid-f': [292, 448, 0.479], 'minotaur-fighter-m': [357, 448, 0.473], 'minotaur-fighter-f': [382, 448, 0.505], 'minotaur-monk-m': [339, 448, 0.543], 'minotaur-monk-f': [384, 448, 0.477], 'minotaur-paladin-m': [339, 448, 0.413], 'minotaur-paladin-f': [333, 448, 0.435], 'minotaur-ranger-m': [286, 448, 0.545], 'minotaur-ranger-f': [262, 448, 0.481], 'minotaur-rogue-m': [279, 448, 0.543], 'minotaur-rogue-f': [256, 448, 0.574], 'minotaur-sorcerer-m': [350, 448, 0.45], 'minotaur-sorcerer-f': [337, 448, 0.407], 'minotaur-warlock-m': [295, 448, 0.463], 'minotaur-warlock-f': [286, 448, 0.572], 'minotaur-wizard-m': [281, 448, 0.532], 'minotaur-wizard-f': [250, 448, 0.584], 'satyr-barbarian-m': [314, 448, 0.396], 'satyr-barbarian-f': [315, 448, 0.441], 'satyr-bard-m': [220, 448, 0.432], 'satyr-bard-f': [241, 448, 0.448], 'satyr-cleric-m': [291, 448, 0.567], 'satyr-cleric-f': [280, 448, 0.582], 'satyr-druid-m': [254, 448, 0.594], 'satyr-druid-f': [273, 448, 0.637], 'satyr-fighter-m': [333, 448, 0.608], 'satyr-fighter-f': [381, 448, 0.518], 'satyr-monk-m': [359, 448, 0.487], 'satyr-monk-f': [357, 448, 0.511], 'satyr-paladin-m': [391, 448, 0.509], 'satyr-paladin-f': [350, 448, 0.389], 'satyr-ranger-m': [250, 448, 0.6], 'satyr-ranger-f': [227, 448, 0.52], 'satyr-rogue-m': [301, 448, 0.5], 'satyr-rogue-f': [331, 448, 0.498], 'satyr-sorcerer-m': [268, 448, 0.483], 'satyr-sorcerer-f': [283, 448, 0.452], 'satyr-warlock-m': [290, 448, 0.507], 'satyr-warlock-f': [254, 448, 0.537], 'satyr-wizard-m': [257, 448, 0.492], 'satyr-wizard-f': [240, 448, 0.465], 'shadar-kai-barbarian-m': [297, 448, 0.569], 'shadar-kai-barbarian-f': [288, 448, 0.372], 'shadar-kai-bard-m': [223, 448, 0.397], 'shadar-kai-bard-f': [252, 448, 0.526], 'shadar-kai-cleric-m': [266, 448, 0.526], 'shadar-kai-cleric-f': [246, 448, 0.541], 'shadar-kai-druid-m': [234, 448, 0.577], 'shadar-kai-druid-f': [264, 448, 0.513], 'shadar-kai-fighter-m': [338, 448, 0.556], 'shadar-kai-fighter-f': [364, 448, 0.47], 'shadar-kai-monk-m': [327, 448, 0.443], 'shadar-kai-monk-f': [314, 448, 0.481], 'shadar-kai-paladin-m': [337, 448, 0.571], 'shadar-kai-paladin-f': [298, 448, 0.465], 'shadar-kai-ranger-m': [289, 448, 0.393], 'shadar-kai-ranger-f': [284, 448, 0.41], 'shadar-kai-rogue-m': [311, 448, 0.461], 'shadar-kai-rogue-f': [292, 448, 0.522], 'shadar-kai-sorcerer-m': [300, 448, 0.453], 'shadar-kai-sorcerer-f': [315, 448, 0.481], 'shadar-kai-warlock-m': [302, 448, 0.55], 'shadar-kai-warlock-f': [253, 448, 0.518], 'shadar-kai-wizard-m': [257, 448, 0.556], 'shadar-kai-wizard-f': [247, 448, 0.551], 'shifter-barbarian-m': [323, 448, 0.619], 'shifter-barbarian-f': [314, 448, 0.58], 'shifter-bard-m': [239, 448, 0.408], 'shifter-bard-f': [277, 448, 0.468], 'shifter-cleric-m': [319, 448, 0.56], 'shifter-cleric-f': [301, 448, 0.573], 'shifter-druid-m': [265, 448, 0.596], 'shifter-druid-f': [265, 448, 0.575], 'shifter-fighter-m': [332, 448, 0.402], 'shifter-fighter-f': [374, 448, 0.517], 'shifter-monk-m': [342, 448, 0.56], 'shifter-monk-f': [303, 448, 0.475], 'shifter-paladin-m': [341, 448, 0.572], 'shifter-paladin-f': [316, 448, 0.598], 'shifter-ranger-m': [254, 448, 0.583], 'shifter-ranger-f': [279, 448, 0.55], 'shifter-rogue-m': [352, 448, 0.472], 'shifter-rogue-f': [367, 448, 0.533], 'shifter-sorcerer-m': [310, 448, 0.497], 'shifter-sorcerer-f': [237, 448, 0.523], 'shifter-warlock-m': [281, 448, 0.504], 'shifter-warlock-f': [269, 448, 0.502], 'shifter-wizard-m': [293, 448, 0.532], 'shifter-wizard-f': [267, 448, 0.459], 'triton-barbarian-m': [308, 448, 0.594], 'triton-barbarian-f': [220, 448, 0.559], 'triton-bard-m': [204, 448, 0.419], 'triton-bard-f': [218, 448, 0.433], 'triton-cleric-m': [253, 448, 0.589], 'triton-cleric-f': [270, 448, 0.585], 'triton-druid-m': [245, 448, 0.529], 'triton-druid-f': [255, 448, 0.563], 'triton-fighter-m': [324, 448, 0.452], 'triton-fighter-f': [338, 448, 0.59], 'triton-monk-m': [329, 448, 0.476], 'triton-monk-f': [384, 448, 0.491], 'triton-paladin-m': [345, 448, 0.571], 'triton-paladin-f': [330, 448, 0.427], 'triton-ranger-m': [264, 448, 0.337], 'triton-ranger-f': [261, 448, 0.515], 'triton-rogue-m': [322, 448, 0.477], 'triton-rogue-f': [314, 448, 0.47], 'triton-sorcerer-m': [313, 448, 0.471], 'triton-sorcerer-f': [321, 448, 0.467], 'triton-warlock-m': [264, 448, 0.559], 'triton-warlock-f': [249, 448, 0.514], 'triton-wizard-m': [257, 448, 0.549], 'triton-wizard-f': [246, 448, 0.528], 'yuan-ti-barbarian-m': [280, 448, 0.386], 'yuan-ti-barbarian-f': [258, 448, 0.599], 'yuan-ti-bard-m': [223, 448, 0.46], 'yuan-ti-bard-f': [239, 448, 0.406], 'yuan-ti-cleric-m': [301, 448, 0.581], 'yuan-ti-cleric-f': [293, 448, 0.606], 'yuan-ti-druid-m': [238, 448, 0.578], 'yuan-ti-druid-f': [235, 448, 0.589], 'yuan-ti-fighter-m': [381, 448, 0.421], 'yuan-ti-fighter-f': [317, 448, 0.626], 'yuan-ti-monk-m': [365, 448, 0.484], 'yuan-ti-monk-f': [353, 448, 0.431], 'yuan-ti-paladin-m': [324, 448, 0.579], 'yuan-ti-paladin-f': [332, 448, 0.398], 'yuan-ti-ranger-m': [285, 448, 0.465], 'yuan-ti-ranger-f': [255, 448, 0.508], 'yuan-ti-rogue-m': [306, 448, 0.48], 'yuan-ti-rogue-f': [276, 448, 0.491], 'yuan-ti-sorcerer-m': [310, 448, 0.505], 'yuan-ti-sorcerer-f': [342, 448, 0.458], 'yuan-ti-warlock-m': [276, 448, 0.58], 'yuan-ti-warlock-f': [246, 448, 0.583], 'yuan-ti-wizard-m': [230, 448, 0.548], 'yuan-ti-wizard-f': [245, 448, 0.6], 'leonin-barbarian-m': [326, 448, 0.449], 'leonin-barbarian-f': [310, 448, 0.392], 'leonin-bard-m': [275, 448, 0.415], 'leonin-bard-f': [256, 448, 0.389], 'leonin-cleric-m': [319, 448, 0.597], 'leonin-cleric-f': [308, 448, 0.576], 'leonin-druid-m': [305, 448, 0.605], 'leonin-druid-f': [283, 448, 0.618], 'leonin-fighter-m': [353, 448, 0.463], 'leonin-fighter-f': [332, 448, 0.449], 'leonin-monk-m': [354, 448, 0.482], 'leonin-monk-f': [371, 448, 0.439], 'leonin-paladin-m': [343, 448, 0.459], 'leonin-paladin-f': [353, 448, 0.36], 'leonin-ranger-m': [329, 448, 0.488], 'leonin-ranger-f': [316, 448, 0.462], 'leonin-rogue-m': [296, 448, 0.529], 'leonin-rogue-f': [306, 448, 0.516], 'leonin-sorcerer-m': [341, 448, 0.617], 'leonin-sorcerer-f': [312, 448, 0.482], 'leonin-warlock-m': [325, 448, 0.528], 'leonin-warlock-f': [314, 448, 0.613], 'leonin-wizard-m': [292, 448, 0.594], 'leonin-wizard-f': [295, 448, 0.597], 'owlin-barbarian-m': [375, 448, 0.519], 'owlin-barbarian-f': [343, 448, 0.534], 'owlin-bard-m': [278, 448, 0.43], 'owlin-bard-f': [251, 448, 0.472], 'owlin-cleric-m': [380, 448, 0.547], 'owlin-cleric-f': [317, 448, 0.587], 'owlin-druid-m': [318, 448, 0.55], 'owlin-druid-f': [297, 448, 0.616], 'owlin-fighter-m': [398, 448, 0.366], 'owlin-fighter-f': [346, 448, 0.442], 'owlin-monk-m': [332, 448, 0.533], 'owlin-monk-f': [380, 448, 0.45], 'owlin-paladin-m': [400, 448, 0.455], 'owlin-paladin-f': [325, 448, 0.423], 'owlin-ranger-m': [296, 448, 0.53], 'owlin-ranger-f': [254, 448, 0.494], 'owlin-rogue-m': [371, 448, 0.495], 'owlin-rogue-f': [328, 448, 0.508], 'owlin-sorcerer-m': [292, 448, 0.515], 'owlin-sorcerer-f': [275, 448, 0.596], 'owlin-warlock-m': [330, 448, 0.532], 'owlin-warlock-f': [289, 448, 0.495], 'owlin-wizard-m': [293, 448, 0.538], 'owlin-wizard-f': [269, 448, 0.589], 'astral-elf-barbarian-f': [281, 448, 0.648], 'astral-elf-barbarian-m': [319, 448, 0.585], 'astral-elf-bard-f': [210, 448, 0.538], 'astral-elf-bard-m': [217, 448, 0.403], 'astral-elf-cleric-f': [256, 448, 0.521], 'astral-elf-cleric-m': [279, 448, 0.55], 'astral-elf-druid-f': [219, 448, 0.425], 'astral-elf-druid-m': [256, 448, 0.611], 'astral-elf-fighter-f': [323, 448, 0.615], 'astral-elf-fighter-m': [352, 448, 0.634], 'astral-elf-monk-f': [312, 448, 0.561], 'astral-elf-monk-m': [327, 448, 0.456], 'astral-elf-paladin-f': [262, 448, 0.553], 'astral-elf-paladin-m': [290, 448, 0.505], 'astral-elf-ranger-f': [240, 448, 0.525], 'astral-elf-ranger-m': [315, 448, 0.495], 'astral-elf-rogue-f': [345, 448, 0.629], 'astral-elf-rogue-m': [375, 448, 0.501], 'astral-elf-sorcerer-f': [259, 448, 0.56], 'astral-elf-sorcerer-m': [319, 448, 0.472], 'astral-elf-warlock-f': [214, 448, 0.395], 'astral-elf-warlock-m': [222, 448, 0.446], 'astral-elf-wizard-f': [269, 448, 0.446], 'astral-elf-wizard-m': [271, 448, 0.448], 'autognome-barbarian-f': [349, 448, 0.34], 'autognome-barbarian-m': [393, 448, 0.355], 'autognome-bard-f': [255, 448, 0.369], 'autognome-bard-m': [327, 448, 0.439], 'autognome-cleric-f': [307, 448, 0.542], 'autognome-cleric-m': [379, 448, 0.541], 'autognome-druid-f': [318, 448, 0.604], 'autognome-druid-m': [323, 448, 0.421], 'autognome-fighter-f': [371, 448, 0.383], 'autognome-fighter-m': [414, 448, 0.384], 'autognome-monk-f': [384, 448, 0.538], 'autognome-monk-m': [300, 448, 0.475], 'autognome-paladin-f': [386, 448, 0.399], 'autognome-paladin-m': [348, 448, 0.427], 'autognome-ranger-f': [291, 448, 0.581], 'autognome-ranger-m': [328, 448, 0.559], 'autognome-rogue-f': [350, 448, 0.549], 'autognome-rogue-m': [448, 418, 0.503], 'autognome-sorcerer-f': [297, 448, 0.529], 'autognome-sorcerer-m': [388, 448, 0.492], 'autognome-warlock-f': [322, 448, 0.531], 'autognome-warlock-m': [394, 448, 0.5], 'autognome-wizard-f': [338, 448, 0.509], 'autognome-wizard-m': [324, 448, 0.515], 'giff-barbarian-f': [294, 448, 0.498], 'giff-barbarian-m': [434, 448, 0.56], 'giff-bard-f': [246, 448, 0.557], 'giff-bard-m': [265, 448, 0.487], 'giff-cleric-f': [290, 448, 0.526], 'giff-cleric-m': [345, 448, 0.606], 'giff-druid-f': [294, 448, 0.558], 'giff-druid-m': [320, 448, 0.58], 'giff-fighter-f': [214, 448, 0.498], 'giff-fighter-m': [343, 448, 0.462], 'giff-monk-f': [289, 448, 0.55], 'giff-monk-m': [201, 448, 0.485], 'giff-paladin-f': [323, 448, 0.531], 'giff-paladin-m': [422, 448, 0.583], 'giff-ranger-f': [305, 448, 0.384], 'giff-ranger-m': [294, 448, 0.464], 'giff-rogue-f': [302, 448, 0.608], 'giff-rogue-m': [448, 396, 0.497], 'giff-sorcerer-f': [397, 448, 0.552], 'giff-sorcerer-m': [345, 448, 0.433], 'giff-warlock-f': [328, 448, 0.595], 'giff-warlock-m': [328, 448, 0.552], 'giff-wizard-f': [359, 448, 0.457], 'giff-wizard-m': [294, 448, 0.543], 'grung-barbarian-f': [385, 448, 0.565], 'grung-barbarian-m': [448, 427, 0.42], 'grung-bard-f': [387, 448, 0.433], 'grung-bard-m': [302, 448, 0.487], 'grung-cleric-f': [448, 447, 0.622], 'grung-cleric-m': [428, 448, 0.461], 'grung-druid-f': [420, 448, 0.543], 'grung-druid-m': [405, 448, 0.589], 'grung-fighter-f': [448, 401, 0.436], 'grung-fighter-m': [448, 375, 0.578], 'grung-monk-f': [422, 448, 0.496], 'grung-monk-m': [448, 418, 0.499], 'grung-paladin-f': [448, 421, 0.429], 'grung-paladin-m': [444, 448, 0.49], 'grung-ranger-f': [423, 448, 0.554], 'grung-ranger-m': [416, 448, 0.588], 'grung-rogue-f': [390, 448, 0.497], 'grung-rogue-m': [448, 364, 0.526], 'grung-sorcerer-f': [354, 448, 0.497], 'grung-sorcerer-m': [366, 448, 0.475], 'grung-warlock-f': [364, 448, 0.522], 'grung-warlock-m': [385, 448, 0.543], 'grung-wizard-f': [386, 448, 0.491], 'grung-wizard-m': [380, 448, 0.486], 'hadozee-barbarian-f': [348, 448, 0.645], 'hadozee-barbarian-m': [375, 448, 0.547], 'hadozee-bard-f': [361, 448, 0.619], 'hadozee-bard-m': [344, 448, 0.493], 'hadozee-cleric-f': [367, 448, 0.516], 'hadozee-cleric-m': [375, 448, 0.537], 'hadozee-druid-f': [312, 448, 0.59], 'hadozee-druid-m': [349, 448, 0.395], 'hadozee-fighter-f': [405, 448, 0.452], 'hadozee-fighter-m': [448, 416, 0.587], 'hadozee-monk-f': [314, 448, 0.592], 'hadozee-monk-m': [361, 448, 0.486], 'hadozee-paladin-f': [408, 448, 0.446], 'hadozee-paladin-m': [337, 448, 0.433], 'hadozee-ranger-f': [340, 448, 0.571], 'hadozee-ranger-m': [376, 448, 0.388], 'hadozee-rogue-f': [372, 448, 0.534], 'hadozee-rogue-m': [398, 448, 0.476], 'hadozee-sorcerer-f': [348, 448, 0.563], 'hadozee-sorcerer-m': [329, 448, 0.568], 'hadozee-warlock-f': [356, 448, 0.497], 'hadozee-warlock-m': [360, 448, 0.533], 'hadozee-wizard-f': [325, 448, 0.543], 'hadozee-wizard-m': [306, 448, 0.575], 'kalashtar-barbarian-f': [289, 448, 0.618], 'kalashtar-barbarian-m': [235, 448, 0.432], 'kalashtar-bard-f': [243, 448, 0.473], 'kalashtar-bard-m': [218, 448, 0.514], 'kalashtar-cleric-f': [284, 448, 0.599], 'kalashtar-cleric-m': [286, 448, 0.556], 'kalashtar-druid-f': [270, 448, 0.574], 'kalashtar-druid-m': [273, 448, 0.612], 'kalashtar-fighter-f': [358, 448, 0.641], 'kalashtar-fighter-m': [326, 448, 0.462], 'kalashtar-monk-f': [289, 448, 0.666], 'kalashtar-monk-m': [233, 448, 0.526], 'kalashtar-paladin-f': [281, 448, 0.511], 'kalashtar-paladin-m': [355, 448, 0.6], 'kalashtar-ranger-f': [248, 448, 0.579], 'kalashtar-ranger-m': [275, 448, 0.504], 'kalashtar-rogue-f': [275, 448, 0.496], 'kalashtar-rogue-m': [299, 448, 0.487], 'kalashtar-sorcerer-f': [265, 448, 0.504], 'kalashtar-sorcerer-m': [245, 448, 0.48], 'kalashtar-warlock-f': [239, 448, 0.546], 'kalashtar-warlock-m': [241, 448, 0.479], 'kalashtar-wizard-f': [252, 448, 0.546], 'kalashtar-wizard-m': [249, 448, 0.542], 'kender-barbarian-f': [277, 448, 0.318], 'kender-barbarian-m': [288, 448, 0.649], 'kender-bard-f': [239, 448, 0.395], 'kender-bard-m': [239, 448, 0.406], 'kender-cleric-f': [298, 448, 0.498], 'kender-cleric-m': [277, 448, 0.507], 'kender-druid-f': [261, 448, 0.584], 'kender-druid-m': [276, 448, 0.524], 'kender-fighter-f': [322, 448, 0.407], 'kender-fighter-m': [340, 448, 0.574], 'kender-monk-f': [297, 448, 0.493], 'kender-monk-m': [337, 448, 0.464], 'kender-paladin-f': [350, 448, 0.409], 'kender-paladin-m': [390, 448, 0.526], 'kender-ranger-f': [261, 448, 0.492], 'kender-ranger-m': [276, 448, 0.509], 'kender-rogue-f': [313, 448, 0.468], 'kender-rogue-m': [251, 448, 0.506], 'kender-sorcerer-f': [269, 448, 0.511], 'kender-sorcerer-m': [277, 448, 0.495], 'kender-warlock-f': [270, 448, 0.513], 'kender-warlock-m': [315, 448, 0.492], 'kender-wizard-f': [259, 448, 0.593], 'kender-wizard-m': [268, 448, 0.537], 'locathah-barbarian-f': [359, 448, 0.419], 'locathah-barbarian-m': [321, 448, 0.614], 'locathah-bard-f': [217, 448, 0.454], 'locathah-bard-m': [279, 448, 0.418], 'locathah-cleric-f': [266, 448, 0.59], 'locathah-cleric-m': [323, 448, 0.543], 'locathah-druid-f': [236, 448, 0.589], 'locathah-druid-m': [285, 448, 0.612], 'locathah-fighter-f': [290, 448, 0.629], 'locathah-fighter-m': [390, 448, 0.604], 'locathah-monk-f': [357, 448, 0.451], 'locathah-monk-m': [309, 448, 0.44], 'locathah-paladin-f': [339, 448, 0.586], 'locathah-paladin-m': [347, 448, 0.444], 'locathah-ranger-f': [281, 448, 0.641], 'locathah-ranger-m': [257, 448, 0.504], 'locathah-rogue-f': [221, 448, 0.541], 'locathah-rogue-m': [284, 448, 0.479], 'locathah-sorcerer-f': [246, 448, 0.516], 'locathah-sorcerer-m': [294, 448, 0.488], 'locathah-warlock-f': [244, 448, 0.508], 'locathah-warlock-m': [312, 448, 0.519], 'locathah-wizard-f': [251, 448, 0.568], 'locathah-wizard-m': [292, 448, 0.428], 'loxodon-barbarian-f': [387, 448, 0.403], 'loxodon-barbarian-m': [380, 448, 0.351], 'loxodon-bard-f': [268, 448, 0.429], 'loxodon-bard-m': [300, 448, 0.408], 'loxodon-cleric-f': [340, 448, 0.559], 'loxodon-cleric-m': [384, 448, 0.544], 'loxodon-druid-f': [297, 448, 0.566], 'loxodon-druid-m': [308, 448, 0.443], 'loxodon-fighter-f': [327, 448, 0.457], 'loxodon-fighter-m': [402, 448, 0.475], 'loxodon-monk-f': [349, 448, 0.491], 'loxodon-monk-m': [341, 448, 0.479], 'loxodon-paladin-f': [354, 448, 0.555], 'loxodon-paladin-m': [401, 448, 0.602], 'loxodon-ranger-f': [320, 448, 0.595], 'loxodon-ranger-m': [299, 448, 0.428], 'loxodon-rogue-f': [360, 448, 0.515], 'loxodon-rogue-m': [316, 448, 0.587], 'loxodon-sorcerer-f': [280, 448, 0.477], 'loxodon-sorcerer-m': [324, 448, 0.551], 'loxodon-warlock-f': [338, 448, 0.543], 'loxodon-warlock-m': [316, 448, 0.579], 'loxodon-wizard-f': [293, 448, 0.541], 'loxodon-wizard-m': [319, 448, 0.55], 'plasmoid-barbarian-f': [325, 448, 0.368], 'plasmoid-barbarian-m': [322, 448, 0.554], 'plasmoid-bard-f': [207, 448, 0.488], 'plasmoid-bard-m': [267, 448, 0.504], 'plasmoid-cleric-f': [256, 448, 0.635], 'plasmoid-cleric-m': [438, 448, 0.499], 'plasmoid-druid-f': [253, 448, 0.619], 'plasmoid-druid-m': [284, 448, 0.514], 'plasmoid-fighter-f': [281, 448, 0.498], 'plasmoid-fighter-m': [389, 448, 0.551], 'plasmoid-monk-f': [186, 448, 0.497], 'plasmoid-monk-m': [264, 448, 0.46], 'plasmoid-paladin-f': [357, 448, 0.434], 'plasmoid-paladin-m': [308, 448, 0.532], 'plasmoid-ranger-f': [289, 448, 0.505], 'plasmoid-ranger-m': [254, 448, 0.526], 'plasmoid-rogue-f': [396, 448, 0.461], 'plasmoid-rogue-m': [262, 448, 0.5], 'plasmoid-sorcerer-f': [283, 448, 0.521], 'plasmoid-sorcerer-m': [269, 448, 0.654], 'plasmoid-warlock-f': [314, 448, 0.473], 'plasmoid-warlock-m': [248, 448, 0.567], 'plasmoid-wizard-f': [267, 448, 0.53], 'plasmoid-wizard-m': [300, 448, 0.523], 'simic-hybrid-barbarian-f': [283, 448, 0.415], 'simic-hybrid-barbarian-m': [311, 448, 0.449], 'simic-hybrid-bard-f': [230, 448, 0.428], 'simic-hybrid-bard-m': [306, 448, 0.577], 'simic-hybrid-cleric-f': [299, 448, 0.564], 'simic-hybrid-cleric-m': [310, 448, 0.527], 'simic-hybrid-druid-f': [289, 448, 0.6], 'simic-hybrid-druid-m': [272, 448, 0.572], 'simic-hybrid-fighter-f': [340, 448, 0.65], 'simic-hybrid-fighter-m': [383, 448, 0.424], 'simic-hybrid-monk-f': [291, 448, 0.531], 'simic-hybrid-monk-m': [263, 448, 0.568], 'simic-hybrid-paladin-f': [350, 448, 0.627], 'simic-hybrid-paladin-m': [375, 448, 0.548], 'simic-hybrid-ranger-f': [249, 448, 0.562], 'simic-hybrid-ranger-m': [296, 448, 0.564], 'simic-hybrid-rogue-f': [283, 448, 0.511], 'simic-hybrid-rogue-m': [357, 448, 0.482], 'simic-hybrid-sorcerer-f': [286, 448, 0.521], 'simic-hybrid-sorcerer-m': [286, 448, 0.563], 'simic-hybrid-warlock-f': [261, 448, 0.573], 'simic-hybrid-warlock-m': [326, 448, 0.578], 'simic-hybrid-wizard-f': [282, 448, 0.564], 'simic-hybrid-wizard-m': [291, 448, 0.536], 'thri-kreen-barbarian-f': [278, 448, 0.631], 'thri-kreen-barbarian-m': [265, 448, 0.421], 'thri-kreen-bard-f': [256, 448, 0.496], 'thri-kreen-bard-m': [260, 448, 0.487], 'thri-kreen-cleric-f': [311, 448, 0.566], 'thri-kreen-cleric-m': [334, 448, 0.566], 'thri-kreen-druid-f': [253, 448, 0.597], 'thri-kreen-druid-m': [266, 448, 0.53], 'thri-kreen-fighter-f': [276, 448, 0.549], 'thri-kreen-fighter-m': [382, 448, 0.442], 'thri-kreen-monk-f': [252, 448, 0.512], 'thri-kreen-monk-m': [290, 448, 0.538], 'thri-kreen-paladin-f': [332, 448, 0.571], 'thri-kreen-paladin-m': [344, 448, 0.603], 'thri-kreen-ranger-f': [270, 448, 0.611], 'thri-kreen-ranger-m': [297, 448, 0.406], 'thri-kreen-rogue-f': [357, 448, 0.5], 'thri-kreen-rogue-m': [417, 448, 0.487], 'thri-kreen-sorcerer-f': [267, 448, 0.431], 'thri-kreen-sorcerer-m': [270, 448, 0.441], 'thri-kreen-warlock-f': [267, 448, 0.511], 'thri-kreen-warlock-m': [258, 448, 0.514], 'thri-kreen-wizard-f': [275, 448, 0.465], 'thri-kreen-wizard-m': [301, 448, 0.528], 'vedalken-barbarian-f': [282, 448, 0.606], 'vedalken-barbarian-m': [293, 448, 0.363], 'vedalken-bard-f': [193, 448, 0.446], 'vedalken-bard-m': [229, 448, 0.4], 'vedalken-cleric-f': [256, 448, 0.615], 'vedalken-cleric-m': [277, 448, 0.534], 'vedalken-druid-f': [212, 448, 0.63], 'vedalken-druid-m': [229, 448, 0.445], 'vedalken-fighter-f': [342, 448, 0.582], 'vedalken-fighter-m': [307, 448, 0.564], 'vedalken-monk-f': [292, 448, 0.486], 'vedalken-monk-m': [398, 448, 0.448], 'vedalken-paladin-f': [308, 448, 0.349], 'vedalken-paladin-m': [365, 448, 0.656], 'vedalken-ranger-f': [259, 448, 0.477], 'vedalken-ranger-m': [289, 448, 0.353], 'vedalken-rogue-f': [249, 448, 0.566], 'vedalken-rogue-m': [317, 448, 0.459], 'vedalken-sorcerer-f': [234, 448, 0.432], 'vedalken-sorcerer-m': [249, 448, 0.47], 'vedalken-warlock-f': [251, 448, 0.548], 'vedalken-warlock-m': [254, 448, 0.441], 'vedalken-wizard-f': [231, 448, 0.597], 'vedalken-wizard-m': [287, 448, 0.469]};
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function classKey(s) {   // first 2014 class named in "Class & level" (e.g. "Wizard 5 (Evocation)"), or ''
    s = String(s || '').toLowerCase(); var best = '', at = 1e9;
    MINI_CLASSES.forEach(function (c) { var m = new RegExp('\\b' + c + '\\b').exec(s); if (m && m.index < at) { at = m.index; best = c; } });
    return best;
  }
  function raceLabel(k) {
    for (var i = 0; i < MINI_RACES.length; i++) if (MINI_RACES[i][0] === k) return MINI_RACES[i][1];
    return cap(String(k || ''));
  }
  function raceKey(s) {   // 54 playable races named in "Race" (e.g. "Hill Dwarf", "Half-Elf", "Fire Genasi", "Protector Aasimar"), or ''
    s = String(s || '').toLowerCase();
    if (/\bhalf[\s-]?elf\b/.test(s)) return 'half-elf';
    if (/\bhalf[\s-]?orc\b/.test(s)) return 'half-orc';
    // v66: Batch 1 races; checked before 'gnome' / 'elf' / 'orc' so e.g. "Deep Gnome" and "Half-Orc" never fall through.
    if (/\bdeep[\s-]?gnome\b|\bsvirfneblin\b/.test(s)) return 'deep-gnome';
    if (/\beladrin\b/.test(s)) return 'eladrin';
    // v69: Batch 2 races; Shadar-kai / Yuan-ti checked before 'elf' and the rest, with space or hyphen variants.
    if (/\bshadar[\s-]?kai\b/.test(s)) return 'shadar-kai';
    if (/\byuan[\s-]?ti\b/.test(s)) return 'yuan-ti';
    var order2 = ['githyanki', 'githzerai', 'minotaur', 'satyr', 'shifter', 'triton', 'leonin', 'owlin'];
    for (var q = 0; q < order2.length; q++) if (new RegExp('\\b' + order2[q] + '\\b').test(s)) return order2[q];
    // v79: Batch 3 races; Astral Elf / Simic Hybrid checked before 'elf' and the rest, with space or hyphen variants.
    if (/\bastral[\s-]?elf\b/.test(s)) return 'astral-elf';
    if (/\bsimic[\s-]?hybrid\b/.test(s)) return 'simic-hybrid';
    if (/\bthri[\s-]?kreen\b/.test(s)) return 'thri-kreen';
    var order3 = ['loxodon', 'kalashtar', 'vedalken', 'kender', 'grung', 'locathah', 'autognome', 'giff', 'hadozee', 'plasmoid'];
    for (var q3 = 0; q3 < order3.length; q3++) if (new RegExp('\\b' + order3[q3] + '\\b').test(s)) return order3[q3];
    var order = ['aarakocra', 'bugbear', 'centaur', 'changeling', 'duergar', 'fairy', 'hobgoblin', 'lizardfolk', 'orc', 'dragonborn', 'warforged', 'tiefling', 'halfling', 'harengon', 'goliath', 'aasimar', 'firbolg', 'tabaxi', 'tortle', 'goblin', 'genasi', 'kobold', 'dwarf', 'gnome', 'kenku', 'human', 'elf'];
    for (var i = 0; i < order.length; i++) if (new RegExp('\\b' + order[i] + '\\b').test(s)) return order[i];
    return '';
  }
  function isMonsterKey(k) { return !!MINI_META[k] && !/-(m|f)$/.test(k) && k.indexOf('fam-') !== 0; }
  function monsterKey(name) {
    var n = String(name || '').toLowerCase().replace(/\s+\d+$/, '').trim().replace(/-/g, ' ').replace(/[^a-z ]/g, '').trim().replace(/\s+/g, '-');   // v49: hyphens count as spaces ("Saber-Toothed Tiger")
    if (isMonsterKey(n) && n !== 'monster') return n;
    var best = '', bl = 0;   // e.g. "Goblin Boss" -> goblin, "Big Red Dragon" -> no exact match -> longest name found inside
    Object.keys(MINI_META).forEach(function (k) {
      if (!isMonsterKey(k) || k === 'monster') return;
      if (new RegExp('(^|-)' + k + '($|-)').test(n) && k.length > bl) { best = k; bl = k.length; }
    });
    return best;
  }
  function famKey(s) {
    s = String(s || '').toLowerCase();
    var alias = [
      ['sphinx of wonder', 'sphinx-of-wonder'], ['sphinx', 'sphinx-of-wonder'],
      ['slaad tadpole', 'slaad-tadpole'], ['slaad', 'slaad-tadpole'],
      ['pseudodragon', 'pseudodragon'], ['homunculus', 'homunculus'],
      ['venomous snake', 'snake'], ['poisonous snake', 'snake'],
      ['sea horse', 'sea-horse'], ['seahorse', 'sea-horse'], ['quipper', 'quipper'], ['fish', 'quipper'],
      ['toad', 'frog'], ['crow', 'raven'], ['snake', 'snake'], ['serpent', 'snake']
    ];
    for (var i = 0; i < alias.length; i++) if (s.indexOf(alias[i][0]) >= 0) return alias[i][1];
    for (var j = 0; j < MINI_FAMILIARS.length; j++) {
      var fk = MINI_FAMILIARS[j][0];
      if (new RegExp('\\b' + fk.replace(/-/g, '[\\s-]+') + 's?\\b').test(s)) return MINI_FAMILIARS[j][2] || fk;
    }
    return '';
  }
  function npcKey(name) {
    var s = String(name || '').toLowerCase().replace(/\s+\d+$/, '').trim();
    if (!s) return '';
    var alias = [
      ['townsfolk', 'npc-townsfolk'], ['villager', 'npc-townsfolk'], ['commoner', 'npc-townsfolk'], ['townsman', 'npc-townsfolk'], ['townswoman', 'npc-townsfolk'],
      ['farmer', 'npc-farmer'], ['blacksmith', 'npc-blacksmith'], ['smith', 'npc-blacksmith'],
      ['fisherman', 'npc-fisherman'], ['fisherwoman', 'npc-fisherman'], ['dockworker', 'npc-fisherman'],
      ['beggar', 'npc-beggar'], ['urchin', 'npc-beggar'],
      ['shopkeeper', 'npc-shopkeeper'], ['merchant', 'npc-shopkeeper'], ['vendor', 'npc-shopkeeper'],
      ['innkeeper', 'npc-innkeeper'], ['barkeep', 'npc-innkeeper'], ['bartender', 'npc-innkeeper'], ['tavern keeper', 'npc-innkeeper'],
      ['tavern server', 'npc-tavern-server'], ['server', 'npc-tavern-server'], ['barmaid', 'npc-tavern-server'], ['waiter', 'npc-tavern-server'], ['waitress', 'npc-tavern-server'],
      ['alchemist', 'npc-alchemist'], ['apothecary', 'npc-alchemist'],
      ['street entertainer', 'npc-entertainer'], ['entertainer', 'npc-entertainer'], ['minstrel', 'npc-entertainer'],
      ['town guard', 'npc-town-guard'], ['watchman', 'npc-town-guard'], ['city guard', 'npc-town-guard'],
      ['watch captain', 'npc-watch-captain'], ['captain', 'npc-watch-captain'],
      ['noble', 'npc-noble'], ['lord', 'npc-noble'], ['lady', 'npc-noble'],
      ['mayor', 'npc-mayor'], ['magistrate', 'npc-mayor'],
      ['messenger', 'npc-messenger'], ['courier', 'npc-messenger'],
      ['priest', 'npc-priest'], ['priestess', 'npc-priest'], ['healer', 'npc-priest'],
      ['sage', 'npc-sage'], ['scholar', 'npc-sage'],
      ['traveler', 'npc-traveler'], ['traveller', 'npc-traveler'], ['pilgrim', 'npc-traveler'],
      ['sailor', 'npc-sailor'], ['caravan driver', 'npc-sailor'], ['caravan', 'npc-sailor'],
      ['hooded stranger', 'npc-hooded-stranger'], ['informant', 'npc-hooded-stranger'], ['stranger', 'npc-hooded-stranger']
    ];
    for (var i = 0; i < alias.length; i++) if (new RegExp('\\b' + alias[i][0].replace(/\s+/g, '[\\s-]+') + 's?\\b').test(s)) return alias[i][1];
    return '';
  }
  function npcLabel(k) {
    var base = String(k || '').replace(/-(m|f)$/, '');
    for (var i = 0; i < MINI_NPCS.length; i++) if (MINI_NPCS[i][0] === base) return MINI_NPCS[i][1];
    return cap(base.replace(/^npc-/, '').replace(/-/g, ' '));
  }
  function miniKey(t) {
    if (!t) return 'monster';
    if (t.kind === 'monster') {
      var msx = t.sex === 'f' ? 'f' : 'm';
      if (typeof t.mini === 'string') {
        if (/^npc-/.test(t.mini)) {
          if (MINI_META[t.mini]) return t.mini;
          if (MINI_META[t.mini + '-' + msx]) return t.mini + '-' + msx;
        } else if (MINI_META[t.mini]) return t.mini;
      }
      var mk = monsterKey(t.name);
      if (mk) return mk;
      var nk = npcKey(t.name);
      if (nk && MINI_META[nk + '-' + msx]) return nk + '-' + msx;
      if (t.npc) return 'npc-townsfolk-' + msx;
      return 'monster';
    }
    if (t.kind === 'pc' && !t.fam && typeof t.mmini === 'string' && MINI_META[t.mmini]) return t.mmini;   // v86: monster mini chosen on the sheet
    if (t.fam) {
      if (typeof t.mini === 'string' && MINI_META[t.mini]) return t.mini;
      var fk = famKey(t.ftype) || famKey(t.name) || 'owl';
      return MINI_META[fk] ? fk : (MINI_META['fam-' + fk] ? 'fam-' + fk : 'fam-owl');
    }
    var c = typeof t.mini === 'string' && (MINI_CLASSES.indexOf(t.mini) >= 0 || t.mini === 'adventurer') ? t.mini : (classKey(t.cls) || 'adventurer');
    var sx = t.sex === 'f' ? 'f' : 'm';
    if (c === 'adventurer') return 'adventurer-' + sx;
    var r = (typeof t.miniRace === 'string' && MINI_RACE_KEYS.indexOf(t.miniRace) >= 0 ? t.miniRace : raceKey(t.race)) || 'human';
    var rk = r + '-' + c + '-' + sx;
    return MINI_META[rk] ? rk : c + '-' + sx;
  }
  function miniFallback(key) { return /^fam-/.test(key) ? 'fam-owl' : /-f$/.test(key) ? 'adventurer-f' : /-m$/.test(key) ? 'adventurer-m' : 'monster'; }
  function miniSrc(key) { return 'minis/' + key + '.webp'; }
  var miniImgs = {};
  function miniImg(key, redraw) {
    var e = miniImgs[key];
    if (!e) {
      e = miniImgs[key] = { img: new Image(), ok: false, bad: false, cbs: [] };
      var done = function () { var c = e.cbs; e.cbs = []; c.forEach(function (f) { try { f(); } catch (x) { /* ignore */ } }); };
      e.img.onload = function () { e.ok = e.img.naturalWidth > 0; e.bad = !e.ok; done(); };
      e.img.onerror = function () { e.bad = true; done(); };
      e.img.decoding = 'async';
      e.img.src = miniSrc(key);
    }
    if (!e.ok && !e.bad && redraw && e.cbs.indexOf(redraw) < 0) e.cbs.push(redraw);
    return e;
  }
  function miniFor(t, redraw) {   // {key, img} once loaded (falls back to a generic mini), else null
    var key = miniKey(t), e = miniImg(key, redraw);
    if (e.ok) return { key: key, e: e };
    if (e.bad) { var fb = miniFallback(key), f = miniImg(fb, redraw); if (f.ok) return { key: fb, e: f }; }
    return null;
  }
  function shadowMask(e) {   // tiny dark silhouette of the figure; drawn enlarged it reads as a soft cast shadow
    if (e.sh) return e.sh;
    var w = 36, h = Math.max(4, Math.round(w * e.img.naturalHeight / e.img.naturalWidth));
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d'); x.drawImage(e.img, 0, 0, w, h); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#1e140a'; x.fillRect(0, 0, w, h);
    e.sh = c; return c;
  }
  function rgbOf(c) { if (!validColor(c)) c = '#b3261e'; var n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function shade(c, f) { var r = rgbOf(c); return 'rgb(' + r.map(function (v) { return Math.max(0, Math.min(255, Math.round(v * f))); }).join(',') + ')'; }
  function tint(c, t) { var r = rgbOf(c); return 'rgb(' + r.map(function (v) { return Math.round(v + (255 - v) * t); }).join(',') + ')'; }
  function sizeOf(t) { return t.size ? normSize(t.size) : (t.fam ? 'Tiny' : (t.msize ? normSize(t.msize) : 'Medium')); }   // v86: monster heroes use their monster's size
  function figCells(t) {   // figure height in grid squares
    var s = sizeOf(t), n = FOOT[s];
    if (n > 1) return 1 + n;
    return 1.9 * (s === 'Tiny' ? 0.58 : s === 'Small' ? 0.78 : 1);
  }
  function standColor(t) { var pick = validColor(t.pick) ? t.pick : ''; return pick || (t.kind === 'monster' ? (validColor(t.color) ? t.color : '#b3261e') : '#2f6b2f'); }
  function drawStand(ctx, x, y, rx, ry, wall, col, cell) {
    // soft contact shadow where the stand meets the map
    ctx.save(); ctx.translate(x + cell * 0.03, y + wall + ry * 0.12); ctx.scale(1, (ry * 1.05) / (rx * 1.08));
    var sg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx * 1.12);
    sg.addColorStop(0, 'rgba(24,15,6,.55)'); sg.addColorStop(0.72, 'rgba(24,15,6,.38)'); sg.addColorStop(1, 'rgba(24,15,6,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(0, 0, rx * 1.12, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    // side wall of the round stand (a short colored cylinder), lit from the upper left
    function sidePath() { ctx.beginPath(); ctx.moveTo(x - rx, y); ctx.lineTo(x - rx, y + wall); ctx.ellipse(x, y + wall, rx, ry, 0, Math.PI, 0, true); ctx.lineTo(x + rx, y); ctx.closePath(); }
    var g = ctx.createLinearGradient(x - rx, 0, x + rx, 0);
    g.addColorStop(0, shade(col, 0.55)); g.addColorStop(0.28, tint(col, 0.1)); g.addColorStop(0.62, shade(col, 0.66)); g.addColorStop(1, shade(col, 0.34));
    sidePath(); ctx.fillStyle = g; ctx.fill();
    var vg = ctx.createLinearGradient(0, y, 0, y + wall + ry);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.3)');
    sidePath(); ctx.fillStyle = vg; ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y + wall, rx, ry, 0, 0.09, Math.PI - 0.09); ctx.lineWidth = Math.max(1, rx * 0.02); ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.stroke();
    // top face: dark outer rim, lighter bevel, then the token color (back a little darker than the front)
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = shade(col, 0.45); ctx.fill();
    var b1 = rx * 0.045, b2 = rx * 0.13;
    ctx.beginPath(); ctx.ellipse(x, y, rx - b1, ry - b1 * 0.55, 0, 0, Math.PI * 2); ctx.fillStyle = tint(col, 0.18); ctx.fill();
    var tg = ctx.createLinearGradient(0, y - ry, 0, y + ry);
    tg.addColorStop(0, shade(col, 0.84)); tg.addColorStop(1, tint(col, 0.1));
    ctx.beginPath(); ctx.ellipse(x, y, rx - b2, ry - b2 * 0.55, 0, 0, Math.PI * 2); ctx.fillStyle = tg; ctx.fill();
    // glossy highlights on the bevel
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(x, y, rx - b1 * 1.6, ry - b1 * 0.9, 0, 190 * Math.PI / 180, 290 * Math.PI / 180); ctx.lineWidth = Math.max(1.2, rx * 0.035); ctx.strokeStyle = 'rgba(255,255,255,.62)'; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x, y, rx - b1 * 1.6, ry - b1 * 0.9, 0, 15 * Math.PI / 180, 70 * Math.PI / 180); ctx.lineWidth = Math.max(1, rx * 0.025); ctx.strokeStyle = 'rgba(255,255,255,.24)'; ctx.stroke();
  }
  function pill(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else { ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  }
  function drawMini(ctx, t, view, W, H, cols, tsize, drawn) {
    var cell = W / cols, n = footprint(sizeOf(t));
    var x = t.x * W, y = t.y * H;
    var col = standColor(t);
    var rx = cell * n * 0.45, ry = rx * 0.55, wall = Math.max(3, rx * 0.3);
    var dim = view.dm && (t.hidden || isFogged(view.fog, t.x, t.y));
    ctx.save();
    if (dim) ctx.globalAlpha = 0.45;
    if (t.ghost) ctx.globalAlpha = Math.min(ctx.globalAlpha, 0.4);
    var mi = miniFor(t, view.redraw);
    var fh = cell * figCells(t), fbot = y + ry * 0.1;
    var iw = 0, ih = 0, ax = 0.5;
    if (mi) {
      var m = MINI_META[mi.key], nw = mi.e.img.naturalWidth, nh = mi.e.img.naturalHeight;
      ax = m ? m[2] : 0.5;
      var sc = Math.min(fh / nh, cell * n * (n === 1 ? 1.55 : 1.4) / nw);
      iw = nw * sc; ih = nh * sc;
      // cast shadow of the figure on the map, leaning back to the right (light from the front left)
      var sh = shadowMask(mi.e), shh = ih * 0.36;
      ctx.save(); ctx.globalAlpha *= 0.34; ctx.imageSmoothingEnabled = true;
      ctx.setTransform(ctx.getTransform().multiply(new DOMMatrix([1, 0, -0.62, 1, x + cell * 0.05, y + wall + ry * 0.55])));
      ctx.drawImage(sh, -ax * iw, -shh, iw, shh);
      ctx.restore();
    }
    drawStand(ctx, x, y, rx, ry, wall, col, cell);
    if (t.mine) { ctx.beginPath(); ctx.ellipse(x, y + wall * 0.5, rx + cell * 0.06, ry + cell * 0.05 + wall * 0.5, 0, 0, Math.PI * 2); ctx.lineWidth = Math.max(2, cell * 0.06); ctx.strokeStyle = '#ffd24a'; ctx.stroke(); }
    if (mi) {
      // little contact shadow under the feet, then the figure standing on the stand
      ctx.save(); ctx.translate(x + cell * 0.01, fbot); ctx.scale(1, 0.28);
      var fr = Math.min(rx * 0.8, Math.max(cell * 0.18, iw * 0.32)), cg = ctx.createRadialGradient(0, 0, 0, 0, 0, fr);
      cg.addColorStop(0, 'rgba(8,5,2,.5)'); cg.addColorStop(1, 'rgba(8,5,2,0)');
      ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, 0, fr, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(mi.e.img, x - ax * iw, fbot - ih, iw, ih);
    } else {
      // still loading: a plain silhouette in the token color (no frame)
      silhouette(ctx, x, fbot - fh * 0.8, fh * 0.5, fh * 0.8, shade(col, 0.8));
    }
    if (view.dm && t.hidden) { ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, cell * 0.06); ctx.beginPath(); ctx.moveTo(x - rx * .6, y + ry * .6); ctx.lineTo(x + rx * .6, y - ry * .6); ctx.stroke(); }
    ctx.restore();
    if (drawn) drawn.push({ id: t.id, key: mi ? mi.key : miniKey(t), loaded: !!mi, size: sizeOf(t), n: n, color: col, x: Math.round(x), y: Math.round(y),
      rx: Math.round(rx), ry: Math.round(ry), wall: Math.round(wall), figW: Math.round(iw), figH: Math.round(ih), fx: Math.round(x - ax * iw), fy: Math.round(fbot - ih), cell: Math.round(cell * 10) / 10 });
    if (view.statusesOn !== false && t.statuses && t.statuses.length && window.CSAddons && window.CSAddons.drawTokenStatuses) {
      var stTop = mi ? (fbot - ih - Math.max(4, cell * 0.08)) : (fbot - fh * 0.82);
      var stAlpha = dim ? 0.6 : t.ghost ? 0.55 : 1;
      window.CSAddons.drawTokenStatuses(ctx, t.statuses, x, stTop, Math.max(rx, cell * 0.45), stAlpha);
    }
    var label = String(t.name || '');
    if (label) {
      ctx.save();
      if (dim) ctx.globalAlpha = 0.6;
      if (t.ghost) ctx.globalAlpha = Math.min(ctx.globalAlpha, 0.55);
      var fs = Math.max(10, Math.round(tsize * 0.28));
      ctx.font = '700 ' + fs + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var tw = ctx.measureText(label).width, ph = Math.round(fs * 1.45), pad = fs * 0.42, ly = y + ry + wall + Math.max(2, cell * 0.05);
      pill(ctx, x - tw / 2 - pad, ly, tw + pad * 2, ph, ph * 0.3); ctx.fillStyle = 'rgba(14,10,6,.72)'; ctx.fill();
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.fillText(label, x, ly + ph / 2 + 0.5);
      ctx.restore();
    }
  }

  /* view: {img, w, h, grid, cols, fog, tokens, dm, previewRect, meId}
     dm = true draws covered fog see-through and shows DM-hidden tokens. */
  /* v52: map props. 27 sculpted 3D scatter props (minis/prop-<slug>.webp), NO stand / base / name pill.
     A prop is {id, key, x, y, n, lock}: x,y = center of its footprint, n = footprint in squares (1..3). */
  var PROP_GROUPS = [
    ['Camp & Travel', [['prop-campfire', 'Campfire', 1], ['prop-tent', 'Tent', 2], ['prop-wagon', 'Wooden Wagon / Cart', 2], ['prop-rowboat', 'Rowboat', 2], ['prop-dogsled', 'Dogsled', 2], ['prop-supply-pile', 'Supply Pile', 1]]],
    ['Dungeon & Loot', [['prop-chest-closed', 'Treasure Chest', 1], ['prop-chest-open', 'Open Treasure Chest', 1], ['prop-wooden-door', 'Wooden Door', 1], ['prop-iron-gate', 'Iron Gate / Portcullis', 2], ['prop-brazier-altar', 'Lit Brazier / Stone Altar', 1], ['prop-floor-trap', 'Floor Trap', 1], ['prop-bones', 'Pile of Bones', 1], ['prop-arcane-portal', 'Arcane Portal', 2]]],
    ['Tavern & Town', [['prop-barrels', 'Wooden Barrels', 1], ['prop-crates', 'Wooden Crates', 1], ['prop-tavern-table', 'Tavern Table', 2], ['prop-bookshelf', 'Bookshelf', 1], ['prop-anvil-forge', 'Anvil & Forge', 1], ['prop-market-stall', 'Market Stall', 2], ['prop-lantern-post', 'Lantern Post', 1]]],
    ['Outdoors & Terrain', [['prop-boulder', 'Boulder / Rock', 1], ['prop-fallen-log', 'Fallen Log', 2], ['prop-forest-tree', 'Forest Tree', 2], ['prop-snowy-pine', 'Snowy Pine Tree', 2], ['prop-bush', 'Bush / Shrub', 1], ['prop-ice-spire', 'Ice Spire / Crystal', 1]]]
  ];
  var PROP_META = {"prop-anvil-forge":[448,411],"prop-arcane-portal":[302,448],"prop-barrels":[367,378],"prop-bones":[436,321],"prop-bookshelf":[226,448],"prop-boulder":[448,405],"prop-brazier-altar":[298,448],"prop-bush":[448,432],"prop-campfire":[448,413],"prop-chest-closed":[448,404],"prop-chest-open":[394,448],"prop-crates":[421,448],"prop-dogsled":[448,357],"prop-fallen-log":[448,283],"prop-floor-trap":[448,314],"prop-forest-tree":[345,448],"prop-ice-spire":[357,448],"prop-iron-gate":[448,440],"prop-lantern-post":[116,448],"prop-market-stall":[397,448],"prop-rowboat":[448,199],"prop-snowy-pine":[272,448],"prop-supply-pile":[448,373],"prop-tavern-table":[448,323],"prop-tent":[448,354],"prop-wagon":[448,344],"prop-wooden-door":[412,448]};
  /* props a wild animal can peek out from behind */
  var PROP_COVER = { 'prop-bush': 1, 'prop-forest-tree': 1, 'prop-snowy-pine': 1, 'prop-boulder': 1, 'prop-fallen-log': 1, 'prop-barrels': 1, 'prop-crates': 1, 'prop-wagon': 1, 'prop-tent': 1, 'prop-supply-pile': 1 };
  function propDef(k) { for (var i = 0; i < PROP_GROUPS.length; i++) for (var j = 0; j < PROP_GROUPS[i][1].length; j++) if (PROP_GROUPS[i][1][j][0] === k) return PROP_GROUPS[i][1][j]; return null; }
  function propLabel(k) { var d = propDef(k); return d ? d[1] : k; }
  function propN(n) { n = Math.round(Number(n)); return n === 2 || n === 3 ? n : 1; }
  function cleanProps(list) {
    if (!Array.isArray(list)) return [];
    return list.slice(0, 200).map(function (p, i) {
      if (!p || typeof p !== 'object' || !PROP_META[p.key]) return null;
      var x = Number(p.x), y = Number(p.y);
      if (!isFinite(x) || !isFinite(y)) return null;
      var o = { id: typeof p.id === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(p.id) ? p.id : 'prop-' + i + '-' + Math.random().toString(36).slice(2, 8), key: p.key, x: Math.max(0, Math.min(1, x)), y: Math.max(0, Math.min(1, y)), n: propN(p.n) };
      if (p.lock) o.lock = true;
      if (p.hidden) o.hidden = true;
      if (typeof p.light === 'string' && p.light) o.light = p.light.slice(0, 16);
      if (typeof p.label === 'string' && p.label.trim()) o.label = p.label.trim().slice(0, 60);   // v84: optional name given by the AI DM
      return o;
    }).filter(Boolean);
  }
  /* geometry of a drawn prop in canvas pixels */
  function propBox(p, W, H, cols) {
    var cell = W / cols, n = propN(p.n), m = PROP_META[p.key] || [1, 1];
    var box = cell * n * 1.02;
    var sc = Math.min(box / m[0], box * 1.3 / m[1]);
    var iw = m[0] * sc, ih = m[1] * sc;
    var cx = p.x * W, cy = p.y * H;
    var bot = cy + cell * n * 0.42;
    return { x: cx, y: cy, cell: cell, n: n, iw: iw, ih: ih, left: cx - iw / 2, top: bot - ih, bot: bot, right: cx + iw / 2 };
  }
  function drawProps(ctx, view, W, H, cols, fog) {
    var list = cleanProps(view.props).sort(function (a, b) { return a.y - b.y; });
    var drawn = [];
    list.forEach(function (p) {
      var covered = isFogged(fog, p.x, p.y);
      if (!view.dm && (covered || p.hidden)) return;
      var g = propBox(p, W, H, cols);
      var e = miniImg(p.key, view.redraw);
      ctx.save();
      if (view.dm && (covered || p.hidden)) ctx.globalAlpha = 0.45;
      // soft ground drop shadow only (no stand, no colored base)
      ctx.save(); ctx.translate(g.x + g.cell * 0.04, g.bot - g.ih * 0.02); ctx.scale(1, 0.3);
      var sr = Math.max(g.iw * 0.5, g.cell * 0.3), sg = ctx.createRadialGradient(0, 0, 0, 0, 0, sr);
      sg.addColorStop(0, 'rgba(20,12,5,.42)'); sg.addColorStop(0.7, 'rgba(20,12,5,.22)'); sg.addColorStop(1, 'rgba(20,12,5,0)');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(0, 0, sr, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      if (e.ok) {
        var sh = shadowMask(e), shh = g.ih * 0.3;
        ctx.save(); ctx.globalAlpha *= 0.22;
        ctx.setTransform(ctx.getTransform().multiply(new DOMMatrix([1, 0, -0.6, 1, g.x + g.cell * 0.04, g.bot])));
        ctx.drawImage(sh, -g.iw / 2, -shh, g.iw, shh); ctx.restore();
        ctx.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(e.img, g.left, g.top, g.iw, g.ih);
      }
      if (view.dm && view.propSel && view.propSel === p.id) {
        ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = Math.max(2, g.cell * 0.06); ctx.setLineDash([g.cell * 0.18, g.cell * 0.12]);
        var pad = g.cell * 0.08;
        ctx.strokeRect(g.left - pad, g.top - pad, g.iw + pad * 2, g.ih + pad * 2);
      }
      ctx.restore();
      drawn.push({ id: p.id, key: p.key, n: g.n, loaded: !!e.ok, lock: !!p.lock, x: Math.round(g.x), y: Math.round(g.y), left: Math.round(g.left), top: Math.round(g.top), w: Math.round(g.iw), h: Math.round(g.ih), bot: Math.round(g.bot), cell: Math.round(g.cell * 10) / 10 });
    });
    return drawn;
  }
  function propAt(props, x, y, cols, aspect) {
    // topmost (nearest) prop whose drawn picture or footprint contains the point
    var list = cleanProps(props).sort(function (a, b) { return b.y - a.y; });
    var ar = aspect || 1;
    for (var i = 0; i < list.length; i++) {
      var p = list[i], g = propBox(p, 1, 1 / ar, Math.max(2, cols || 20));   // work in width units
      var yy = y / ar;
      if (x >= g.left && x <= g.right && yy >= g.top && yy <= Math.max(g.bot, g.y + g.cell * g.n * 0.5)) return p;
    }
    return null;
  }

  function draw(canvas, view) {
    var ctx = canvas.getContext('2d');
    var redraw = view.redraw;
    if (!redraw && canvas.id === 'aidm-map-preview' && view.img && view.img.length > 420000) {
      redraw = function () { if (canvas.isConnected) draw(canvas, view); };
    }
    var im = view.img ? getImg(view.img, redraw) : null;
    fitDetailCanvas(canvas, view, im);
    var W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    if (im && highDetailMap(view.img, im)) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; }
    if (im) ctx.drawImage(im, 0, 0, W, H);
    else { ctx.fillStyle = view.img ? '#222' : '#cdbf9f'; ctx.fillRect(0, 0, W, H); }
    var cols = Math.max(2, view.cols || 20), rows = Math.max(1, Math.round(cols * H / W));
    if (view.grid) {
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = Math.max(1, W / 900);
      var cw = W / cols, ch = H / rows;
      for (var i = 0; i <= cols; i++) { ctx.beginPath(); ctx.moveTo(i * cw, 0); ctx.lineTo(i * cw, H); ctx.stroke(); }
      for (var j = 0; j <= rows; j++) { ctx.beginPath(); ctx.moveTo(0, j * ch); ctx.lineTo(W, j * ch); ctx.stroke(); }
      ctx.restore();
    }
    var fog = view.fog;
    var tsize = W / cols * 0.86;
    var A = window.CSAddons || null;
    if (A && view.hazards && view.hazards.length) A.drawHazards(ctx, view.hazards, W, H, cols, (performance.now() || 0) / 1000);   // v63: ground hazards under props & tokens
    var propsDrawn = null;
    if (view.props && view.props.length) propsDrawn = drawProps(ctx, view, W, H, cols, fog);   // v52: props sit under the tokens
    if (A && ((view.strokes && view.strokes.length) || view.liveStroke)) A.drawStrokes(ctx, view.strokes, W, H, view.liveStroke);   // v63: freehand routes
    if (A && ((view.aoe && view.aoe.length) || view.aoePreview)) A.drawAoe(ctx, view.aoe, W, H, cols, view.aoePreview);   // v63: spell templates (AoE)
    canvas.setAttribute('data-minis', view.minis ? '1' : '0');
    var tokList = (view.tokens || []).slice();
    if (view.minis) tokList.sort(function (a, b) { return a.y - b.y; });   // v44: nearer standees drawn on top
    var drawn = view.minis ? [] : null;   // v46: which mini each token shows (for checks and tests)
    tokList.forEach(function (t) {
      var covered = isFogged(fog, t.x, t.y);
      if (!view.dm && (t.hidden || covered)) return;
      if (view.minis) { drawMini(ctx, t, view, W, H, cols, tsize, drawn); return; }   // v44 / v46
      var x = t.x * W, y = t.y * H, r = tsize / 2;
      ctx.save();
      if (view.dm && (t.hidden || covered)) ctx.globalAlpha = 0.45;
      if (t.ghost) ctx.globalAlpha = Math.min(ctx.globalAlpha, 0.4);   // v34: ghost token of a disconnected player
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.closePath();
      var pick = validColor(t.pick) ? t.pick : '';   // v30: color chosen by the DM
      ctx.fillStyle = pick || (t.kind === 'monster' ? (t.color || '#b3261e') : '#e9dcc0'); ctx.fill();
      var pic = t.portrait && /^data:image\//.test(t.portrait) ? getImg(t.portrait, view.redraw) : null;
      if (pic) {
        ctx.save();
        if (pick) { ctx.beginPath(); ctx.arc(x, y, r * 0.8, 0, Math.PI * 2); ctx.closePath(); }   // v30: chosen color shows as a ring around the portrait
        ctx.clip(); var s = Math.max(2 * r / pic.width, 2 * r / pic.height); ctx.drawImage(pic, x - pic.width * s / 2, y - pic.height * s / 2, pic.width * s, pic.height * s); ctx.restore();
      }
      else { ctx.fillStyle = pick ? inkFor(pick) : '#fff8ea'; ctx.font = 'bold ' + Math.round(r * 1.05) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(t.name || '?').slice(0, 2), x, y + r * 0.05); }
      ctx.lineWidth = Math.max(2, r * (t.mine ? 0.22 : 0.14));
      ctx.strokeStyle = t.mine ? '#ffd24a' : t.kind === 'monster' ? '#3a0a08' : '#2f6b2f';
      ctx.stroke();
      if (view.dm && t.hidden) { ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x - r * .7, y + r * .7); ctx.lineTo(x + r * .7, y - r * .7); ctx.stroke(); }
      ctx.restore();
      if (A && view.statusesOn !== false && t.statuses && t.statuses.length) {
        A.drawTokenStatuses(ctx, t.statuses, x, y - r * 0.85, r, (view.dm && (t.hidden || covered)) ? 0.6 : t.ghost ? 0.55 : 1);
      }
      // label
      var label = String(t.name || '');
      if (label) {
        ctx.save();
        if (view.dm && (t.hidden || covered)) ctx.globalAlpha = 0.6;
        if (t.ghost) ctx.globalAlpha = Math.min(ctx.globalAlpha, 0.55);
        ctx.font = '600 ' + Math.max(10, Math.round(tsize * 0.3)) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        var tw = ctx.measureText(label).width, ly = y + r + 2;
        ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(x - tw / 2 - 3, ly, tw + 6, Math.max(12, tsize * 0.36));
        ctx.fillStyle = '#fff'; ctx.fillText(label, x, ly + 1);
        ctx.restore();
      }
    });
    if (drawn) canvas.setAttribute('data-minis-drawn', JSON.stringify(drawn)); else canvas.removeAttribute('data-minis-drawn');
    if (propsDrawn) canvas.setAttribute('data-props-drawn', JSON.stringify(propsDrawn)); else canvas.removeAttribute('data-props-drawn');
    if (fog && fog.cells) {
      var fw = W / fog.cols, fh = H / fog.rows;
      ctx.save();
      ctx.fillStyle = view.dm ? 'rgba(20,16,12,.5)' : (view.fogColor || '#0d0b09');
      for (var fy = 0; fy < fog.rows; fy++) for (var fx = 0; fx < fog.cols; fx++) {
        if (fog.cells[fy * fog.cols + fx]) ctx.fillRect(fx * fw - 0.5, fy * fh - 0.5, fw + 1, fh + 1);
      }
      ctx.restore();
    }
    if (A && A.drawTexts && ((view.texts && view.texts.length) || view.textPreview)) {   // v94: text boxes on top of everything
      canvas.__csRedraw = redraw || null;
      A.drawTexts(canvas, view.texts || [], { dm: !!view.dm, sel: view.textSel || '', handles: !!view.textHandles, animate: !view.dm, preview: view.textPreview || null });
    } else if (A && A.drawTexts) { canvas.removeAttribute('data-texts'); canvas.__tbT = false; if (canvas.__tbSeen) canvas.__tbSeen = {}; if (canvas.__tbScroll) canvas.__tbScroll = {}; }
    if (A && view.pins && view.pins.length) {
      var visPins = view.dm ? view.pins : view.pins.filter(function (p) { return !p.dmOnly && !isFogged(fog, p.x, p.y); });
      A.drawPins(ctx, visPins, W, H, cols, !!view.dm);
    }
    if (view.previewRect) {
      var p = view.previewRect;
      ctx.save(); ctx.strokeStyle = p.val ? '#ff8a80' : '#ffe082'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
      ctx.strokeRect(Math.min(p.x0, p.x1) * W, Math.min(p.y0, p.y1) * H, Math.abs(p.x1 - p.x0) * W, Math.abs(p.y1 - p.y0) * H);
      ctx.restore();
    }
    if (A && view.ruler) {
      var rm = A.drawRuler(ctx, view.ruler, W, H, cols);
      if (rm) canvas.setAttribute('data-ruler', JSON.stringify(rm));
    } else {
      canvas.removeAttribute('data-ruler');
    }
    canvas.__csView = view;
    if (A && view.hazards && view.hazards.length) startHazardLoop(canvas);
    else stopHazardLoop(canvas);
  }
  var hazTimers = [];
  function startHazardLoop(canvas) {
    if (canvas.__hazT) return;
    var reduced = false;
    try { reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}
    if (reduced) return;
    canvas.__hazT = setInterval(function () {
      if (document.hidden || !canvas.isConnected || !canvas.__csView || !canvas.__csView.hazards || !canvas.__csView.hazards.length) {
        if (!canvas.isConnected) stopHazardLoop(canvas);
        return;
      }
      draw(canvas, canvas.__csView);
    }, 80);
    hazTimers.push(canvas);
  }
  function stopHazardLoop(canvas) {
    if (canvas && canvas.__hazT) { clearInterval(canvas.__hazT); canvas.__hazT = null; }
  }

  function fitCanvas(canvas, box, w, h) {
    var bw = box.clientWidth || 300;
    // a box that sizes itself to its content (DM page) has no fixed height: fit to the width only
    var fixedH = box.classList.contains('pmbox') || box.classList.contains('tdstage');
    var bh = fixedH ? (box.clientHeight || Math.round(bw * (h || 3) / (w || 4))) : Infinity;
    var ar = (w || 4) / (h || 3);
    var cw = bw, ch = Math.round(bw / ar);
    if (ch > bh) { ch = bh; cw = Math.round(bh * ar); }
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px';
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    canvas.__csFit = { w: cw, h: ch };
  }

  function highDetailMap(src, im) {
    return !!src && ((!!im && Math.max(im.naturalWidth || im.width, im.naturalHeight || im.height) > 1400) || src.length > 420000);
  }

  /* Use the device's full pixel density (up to 3x on phones) for detailed custom maps. */
  function fitDetailCanvas(canvas, view, im) {
    if (!highDetailMap(view.img, im)) return;
    var dpr = Math.min(3, window.devicePixelRatio || 1), cw, ch;
    if (canvas.__csFit) { cw = canvas.__csFit.w; ch = canvas.__csFit.h; }
    else if (canvas.id === 'aidm-map-preview') {
      cw = canvas.clientWidth || Math.min(3200, (im && im.naturalWidth) || 1100);
      ch = Math.round(cw * canvas.height / canvas.width);
      var limit = Math.max(canvas.width, Math.round(cw * dpr));
      limit = Math.min(limit, 4096);
      ch = Math.round(limit * canvas.height / canvas.width);
      if (limit * ch > 12000000) { limit = Math.floor(limit * Math.sqrt(12000000 / (limit * ch))); ch = Math.round(limit * canvas.height / canvas.width); }
      canvas.width = limit; canvas.height = ch;
      return;
    } else return;
    if (!cw || !ch) return;
    if (cw * ch * dpr * dpr > 12000000) dpr = Math.max(Math.min(dpr, 2), Math.sqrt(12000000 / (cw * ch)));
    var w = Math.round(cw * dpr), h = Math.round(ch * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }
  /* v96: table view zoom/pan. view = { z, cx, cy }: z = zoom (1 = whole map), cx/cy = centre of the shown area (map fractions). */
  var VIEW_MAX = 6;
  function cleanView(v) {
    v = v && typeof v === 'object' ? v : {};
    var z = Number(v.z); if (!isFinite(z)) z = 1; z = Math.max(1, Math.min(VIEW_MAX, Math.round(z * 1000) / 1000));
    var cx = Number(v.cx), cy = Number(v.cy);
    if (!isFinite(cx)) cx = 0.5; if (!isFinite(cy)) cy = 0.5;
    var half = 0.5 / z;
    return { z: z, cx: Math.max(half, Math.min(1 - half, cx)), cy: Math.max(half, Math.min(1 - half, cy)) };
  }
  function viewTransform(canvas, view) {
    var v = cleanView(view);
    if (v.z <= 1.0001) return '';
    var w = canvas.clientWidth || (canvas.__csFit && canvas.__csFit.w) || 0, h = canvas.clientHeight || (canvas.__csFit && canvas.__csFit.h) || 0;
    var tx = -(v.cx - 0.5) * v.z * w, ty = -(v.cy - 0.5) * v.z * h;
    return 'translate(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px) scale(' + v.z + ')';
  }
  function applyView(canvas, view) {
    if (!canvas) return;
    var tr = viewTransform(canvas, view);
    var nodes = [canvas];
    var parent = canvas.parentNode;
    if (parent) parent.querySelectorAll('canvas.fxoverlay[data-for="' + canvas.id + '"], canvas.pingoverlay[data-for="' + canvas.id + '"]').forEach(function (o) { nodes.push(o); });
    nodes.forEach(function (n) {
      if (n.style.transform !== tr) n.style.transform = tr;
      n.style.transformOrigin = tr ? 'center center' : '';
    });
    if (tr) canvas.setAttribute('data-view', JSON.stringify(cleanView(view))); else canvas.removeAttribute('data-view');
  }
  function pos(canvas, e) {
    var r = canvas.getBoundingClientRect();
    return { x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) };
  }
  function tokenAt(tokens, x, y, cols, aspect, filter, minis) {
    var best = null, bd = 1e9, rad = 0.6 / Math.max(2, cols || 20);
    (tokens || []).forEach(function (t) {
      if (filter && !filter(t)) return;
      var dy = (t.y - y) / (aspect || 1), d = Math.hypot(t.x - x, dy);
      var rr = rad;
      if (minis) {   // v44: grab a standee on its base (sized by footprint) or on the figure above it
        var n = footprint(sizeOf(t)), cell = 1 / Math.max(2, cols || 20);
        rr = Math.max(rad, 0.5 * n * cell);
        if (Math.abs(dy) > rr * 0.55) d = 1e9;
        if (dy > 0 && Math.abs(t.x - x) <= 0.42 * n * cell && dy <= cell * Math.max(n * 1.25, figCells(t))) d = Math.min(d, rr * 0.5);   // v46: the taller 3D figure
      }
      if (d < rr && d < bd) { best = t; bd = d; }
    });
    return best;
  }

  /* shrink a map picture for sending over the connection.
     Bundled maps keep their previous encoding; custom uploads keep much more detail. */
  var CUSTOM_MAP_MAX = 3200, CUSTOM_MAP_BUDGET = 4500000;
  function compressMap(file, bundled) {
    if (bundled === true) return compressBundledMap(file);
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var c = null;
        try {
          var w = im.naturalWidth, h = im.naturalHeight;
          if (!w || !h) throw new Error('decode');
          var scale = Math.min(1, CUSTOM_MAP_MAX / Math.max(w, h)), out = '';
          var qualities = [0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6];
          var done = false;
          for (var a = 0; a < 30 && !done; a++) {
            c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(w * scale)); c.height = Math.max(1, Math.round(h * scale));
            var x = c.getContext('2d');
            if (!x) throw new Error('decode');
            x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
            x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
            x.drawImage(im, 0, 0, c.width, c.height);
            for (var qi = 0; qi < qualities.length; qi++) {
              out = c.toDataURL('image/jpeg', qualities[qi]);
              if (out.indexOf('data:image/jpeg') !== 0) throw new Error('decode');
              if (out.length <= CUSTOM_MAP_BUDGET) { done = true; break; }
            }
            c.width = c.height = 1; c = null;
            if (!done) scale *= 0.9;
          }
          if (!done) throw new Error('too large');
          URL.revokeObjectURL(url);
          resolve({ img: out, w: w, h: h });
        } catch (e) {
          URL.revokeObjectURL(url);
          reject(e);
        }
      };
      im.onerror = function () { URL.revokeObjectURL(url); reject(new Error('decode')); };
      im.src = url;
    });
  }
  function compressBundledMap(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var w = im.naturalWidth, h = im.naturalHeight;
        if (!w || !h) { URL.revokeObjectURL(url); reject(new Error('decode')); return; }
        var scale = Math.min(1, 1400 / Math.max(w, h)), q = 0.8, out = '';
        for (var a = 0; a < 7; a++) {
          var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * scale)); c.height = Math.max(1, Math.round(h * scale));
          var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
          out = c.toDataURL('image/jpeg', q);
          if (out.length <= 420000) break;
          if (q > 0.55) q -= 0.1; else scale *= 0.8;
        }
        URL.revokeObjectURL(url);
        resolve({ img: out, w: w, h: h });
      };
      im.onerror = function () { URL.revokeObjectURL(url); reject(new Error('decode')); };
      im.src = url;
    });
  }

  /* map storage: IndexedDB on the DM device only (falls back to localStorage) */
  var DB = 'cs-map', STORE = 'kv';
  function idb() {
    return new Promise(function (res, rej) {
      if (!window.indexedDB) { rej(); return; }
      var q = indexedDB.open(DB, 1);
      q.onupgradeneeded = function () { q.result.createObjectStore(STORE); };
      q.onsuccess = function () { res(q.result); };
      q.onerror = function () { rej(); };
    });
  }
  /* localStorage holds only about 5 MB. Keep repeated copies of the same map picture once
     (the DM bundle mirrors the main table), without changing the IndexedDB format. */
  function fallbackJSON(val) {
    var raw = JSON.stringify(val);
    if (!raw || raw.length <= 1000000) return raw;
    var images = [], index = new Map();
    var packed = JSON.stringify(val, function (k, v) {
      if (typeof v === 'string' && v.length > 1000 && v.indexOf('data:image/') === 0) {
        if (!index.has(v)) { index.set(v, images.length); images.push(v); }
        return { __csImageRef: index.get(v) };
      }
      return v;
    });
    if (!images.length) return raw;
    var out = JSON.stringify({ __csPackedMaps: 1, value: JSON.parse(packed), images: images });
    return out.length < raw.length ? out : raw;
  }
  function fallbackRead(key) {
    var raw = JSON.parse(localStorage.getItem('cs-map-' + key) || 'null');
    if (!raw || raw.__csPackedMaps !== 1) return raw;
    function unpack(v) {
      if (Array.isArray(v)) return v.map(unpack);
      if (v && typeof v === 'object') {
        if (typeof v.__csImageRef === 'number' && Object.keys(v).length === 1) return raw.images[v.__csImageRef] || '';
        var o = {}; Object.keys(v).forEach(function (k) { o[k] = unpack(v[k]); }); return o;
      }
      return v;
    }
    return unpack(raw.value);
  }
  function storeSave(key, val) {
    return idb().then(function (db) {
      return new Promise(function (res) {
        var tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).put(val, key);
        tx.oncomplete = function () { res(); }; tx.onerror = function () { res(); }; tx.onabort = function () { res(); };
      });
    }, function () { try { localStorage.setItem('cs-map-' + key, fallbackJSON(val)); } catch (e) { /* full */ } });
  }
  function storeLoad(key) {
    return idb().then(function (db) {
      return new Promise(function (res) { var q = db.transaction(STORE).objectStore(STORE).get(key); q.onsuccess = function () { res(q.result || null); }; q.onerror = function () { res(null); }; });
    }, function () { try { return fallbackRead(key); } catch (e) { return null; } });
  }

  /* chunked sending of the map image */
  var CHUNK = 16000;
  function sendImage(send, id, img) {
    var n = Math.ceil(img.length / CHUNK);
    send({ type: 'mapimg', id: id, part: -1, n: n });
    for (var i = 0; i < n; i++) send({ type: 'mapimg', id: id, part: i, n: n, data: img.slice(i * CHUNK, (i + 1) * CHUNK) });
  }
  function ImageRx() { this.parts = {}; this.n = 0; this.id = null; }
  ImageRx.prototype.add = function (m) {
    if (m.part === -1) { this.parts = {}; this.n = m.n; this.id = m.id; return null; }
    if (m.id !== this.id) return null;
    this.parts[m.part] = m.data;
    if (Object.keys(this.parts).length < this.n) return null;
    var s = ''; for (var i = 0; i < this.n; i++) s += this.parts[i] || '';
    return { id: this.id, img: s };
  };

  window.CSMap = { FOG_COLS: FOG_COLS, COLORS: COLORS, validColor: validColor, inkFor: inkFor, fogRows: fogRows, newFog: newFog, isFogged: isFogged, fogBrush: fogBrush, fogRect: fogRect,
    fogFill: fogFill, cleanView: cleanView, applyView: applyView, VIEW_MAX: VIEW_MAX,
    fogCount: fogCount, draw: draw, fitCanvas: fitCanvas, pos: pos, tokenAt: tokenAt, compressMap: compressMap,
    save: storeSave, load: storeLoad, sendImage: sendImage, ImageRx: ImageRx, getImg: getImg,
    SIZES: SIZES, normSize: normSize, footprint: footprint,
    MINI_CLASSES: MINI_CLASSES, MINI_RACES: MINI_RACES, MINI_RACE_KEYS: MINI_RACE_KEYS, MINI_FAMILIARS: MINI_FAMILIARS, MINI_META: MINI_META, classKey: classKey, raceKey: raceKey, raceLabel: raceLabel, monsterKey: monsterKey, famKey: famKey,
    MINI_NPC_GROUPS: MINI_NPC_GROUPS, MINI_NPCS: MINI_NPCS, MINI_NPC_KEYS: MINI_NPC_KEYS, npcKey: npcKey, npcLabel: npcLabel,
    miniKey: miniKey, miniSrc: miniSrc, capName: cap,
    PROP_GROUPS: PROP_GROUPS, PROP_META: PROP_META, PROP_COVER: PROP_COVER, propLabel: propLabel, propDef: propDef, propN: propN, cleanProps: cleanProps, propAt: propAt, propBox: propBox };
})();
