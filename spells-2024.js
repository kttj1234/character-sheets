'use strict';
/* =====================================================================
   v60: 2024 Ruleset (SRD 5.2 / CC-BY-4.0) spell updates & additions.
   Used ONLY for sheets with ruleset === '2024'. 2014 sheets stay untouched.
   ===================================================================== */
window.SPELLS_2024 = (function () {
  var ATTRIBUTION = 'Includes material from the System Reference Document 5.2 ("SRD 5.2") by Wizards of the Coast LLC, licensed under CC-BY-4.0.';

  function key(s) {
    return String(s || '').toLowerCase().replace(/[\u2019\u2018\u0060]/g, "'")
      .replace(/^[\s\-\u2013\u2014\u2022*\u00B7]+/, '').split(/\s*[:(\[]|\s[-\u2013\u2014]\s/)[0]
      .replace(/[^a-z' \/]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  // Updated 2024 SRD 5.2 core spells (concise mechanics).
  var UPDATED = [
    {
      n: 'Blade Ward', l: 0, s: 'Abjuration', t: '1 action', r: 'Self', c: 'V, S',
      d: 'Concentration, up to 1 minute', co: 1, ri: 0,
      x: 'Whenever a creature makes an attack roll against you before the spell ends, the attacker subtracts 1d4 from the attack roll.',
      h: '', cl: ['Bard', 'Sorcerer', 'Warlock', 'Wizard']
    },
    {
      n: 'Chill Touch', l: 0, s: 'Necromancy', t: '1 action', r: 'Touch', c: 'V, S',
      d: 'Instantaneous', co: 0, ri: 0,
      x: 'Make a melee spell attack against a creature within reach. On a hit, the target takes 1d10 necrotic damage and cannot regain hit points until the end of your next turn.',
      h: 'Damage increases by 1d10 at levels 5 (2d10), 11 (3d10), and 17 (4d10).',
      cl: ['Sorcerer', 'Warlock', 'Wizard']
    },
    {
      n: 'Guidance', l: 0, s: 'Divination', t: '1 action', r: 'Touch', c: 'V, S',
      d: 'Concentration, up to 1 minute', co: 1, ri: 0,
      x: 'Touch a willing creature and choose a skill. Until the spell ends, the creature adds 1d4 to any ability check using the chosen skill.',
      h: '', cl: ['Cleric', 'Druid']
    },
    {
      n: 'Produce Flame', l: 0, s: 'Conjuration', t: '1 bonus action', r: 'Self', c: 'V, S',
      d: '10 minutes', co: 0, ri: 0,
      x: 'A flickering flame appears in your hand, shedding Bright Light in a 20-foot radius and Dim Light for an additional 20 feet. As a Magic action, you can hurl the flame at a creature or object within 60 feet with a ranged spell attack, dealing 1d8 fire damage on a hit.',
      h: 'Damage increases by 1d8 at levels 5 (2d8), 11 (3d8), and 17 (4d8).',
      cl: ['Druid']
    },
    {
      n: 'Spare the Dying', l: 0, s: 'Necromancy', t: '1 action', r: '15 feet', c: 'V, S',
      d: 'Instantaneous', co: 0, ri: 0,
      x: 'Choose a creature within range that has 0 hit points and isn\u2019t dead. The creature becomes Stable.',
      h: 'The range doubles when you reach levels 5 (30 feet), 11 (60 feet), and 17 (120 feet).',
      cl: ['Cleric', 'Druid']
    },
    {
      n: 'True Strike', l: 0, s: 'Divination', t: '1 action', r: 'Self', c: 'S, M (a weapon with which you have proficiency and worth 1+ cp)',
      d: 'Instantaneous', co: 0, ri: 0,
      x: 'Guided by a flash of magical insight, you make one attack with the weapon used in the spell\u2019s casting. The attack uses your spellcasting ability for the attack and damage rolls instead of Strength or Dexterity. If the attack deals damage, it can be Radiant damage or the weapon\u2019s normal damage type.',
      h: 'The attack deals extra Radiant damage at levels 5 (+1d6), 11 (+2d6), and 17 (+3d6).',
      cl: ['Bard', 'Sorcerer', 'Warlock', 'Wizard']
    },
    {
      n: 'Chromatic Orb', l: 1, s: 'Evocation', t: '1 action', r: '90 feet', c: 'V, S, M (a diamond worth 50+ GP)',
      d: 'Instantaneous', co: 0, ri: 0,
      x: 'Hurl an orb of Acid, Cold, Fire, Lightning, Poison, or Thunder at a target within range with a ranged spell attack, dealing 3d8 damage of that type on a hit. If you roll the same number on two or more of the d8s, the orb leaps to a different target within 30 feet (making a new attack and damage roll). It can leap up to a number of times equal to the spell slot level.',
      h: 'Damage increases by 1d8 for each spell slot level above 1.',
      cl: ['Sorcerer', 'Wizard']
    },
    {
      n: 'Cure Wounds', l: 1, s: 'Abjuration', t: '1 action', r: 'Touch', c: 'V, S',
      d: 'Instantaneous', co: 0, ri: 0,
      x: 'A creature you touch regains a number of hit points equal to 2d8 plus your spellcasting ability modifier.',
      h: 'The healing increases by 2d8 for each spell slot level above 1.',
      cl: ['Bard', 'Cleric', 'Druid', 'Paladin', 'Ranger']
    },
    {
      n: 'Healing Word', l: 1, s: 'Abjuration', t: '1 bonus action', r: '60 feet', c: 'V',
      d: 'Instantaneous', co: 0, ri: 0,
      x: 'A creature of your choice that you can see within range regains hit points equal to 2d4 plus your spellcasting ability modifier.',
      h: 'The healing increases by 2d4 for each spell slot level above 1.',
      cl: ['Bard', 'Cleric', 'Druid']
    },
    {
      n: 'Inflict Wounds', l: 1, s: 'Necromancy', t: '1 action', r: 'Touch', c: 'V, S',
      d: 'Instantaneous', co: 0, ri: 0,
      x: 'A creature you touch makes a Constitution saving throw, taking 2d10 necrotic damage on a failed save or half as much on a successful one.',
      h: 'The damage increases by 1d10 for each spell slot level above 1.',
      cl: ['Cleric']
    },
    {
      n: 'Jump', l: 1, s: 'Transmutation', t: '1 bonus action', r: 'Touch', c: 'V, S, M (a grasshopper\u2019s hind leg)',
      d: '1 minute', co: 0, ri: 0,
      x: 'You touch a willing creature. Once on each of its turns until the spell ends, that creature can jump up to 30 feet by spending 10 feet of movement.',
      h: 'You can target one additional creature for each spell slot level above 1.',
      cl: ['Druid', 'Ranger', 'Sorcerer', 'Wizard']
    },
    {
      n: 'Sleep', l: 1, s: 'Enchantment', t: '1 action', r: '60 feet', c: 'V, S, M (a pinch of sand or rose petals)',
      d: 'Concentration, up to 1 minute', co: 1, ri: 0,
      x: 'Each creature of your choice in a 5-foot-radius Sphere centered on a point within range makes a Wisdom saving throw. On a failed save, it has the Incapacitated condition until the end of its next turn, at which point it repeats the save; on a second failure, it has the Unconscious condition for the duration. Ends early if it takes damage or someone shakes it awake. Creatures immune to Exhaustion automatically succeed.',
      h: '', cl: ['Bard', 'Sorcerer', 'Wizard']
    },
    {
      n: 'Witch Bolt', l: 1, s: 'Evocation', t: '1 action', r: '60 feet', c: 'V, S, M (a twig struck by lightning)',
      d: 'Concentration, up to 1 minute', co: 1, ri: 0,
      x: 'Make a ranged spell attack against a creature within range. On a hit, the target takes 2d12 lightning damage. On each of your subsequent turns, you can take a Bonus Action to deal 1d12 lightning damage to the target automatically, even if the initial attack missed, as long as it stays within range.',
      h: 'The initial damage increases by 1d12 for each spell slot level above 1.',
      cl: ['Sorcerer', 'Warlock', 'Wizard']
    },
    {
      n: 'Barkskin', l: 2, s: 'Transmutation', t: '1 bonus action', r: 'Touch', c: 'V, S, M (a handful of bark)',
      d: '1 hour', co: 0, ri: 0,
      x: 'You touch a willing creature. Until the spell ends, the target\u2019s skin assumes a bark-like appearance, and the target has an Armor Class of 17 if its AC is lower than that (no Concentration required).',
      h: '', cl: ['Druid', 'Ranger']
    },
    {
      n: 'Find Steed', l: 2, s: 'Conjuration', t: '1 action', r: '30 feet', c: 'V, S',
      d: 'Instantaneous', co: 0, ri: 0,
      x: 'Summon an Otherworldly Steed (Celestial, Fey, or Fiend) that acts as a loyal mount with AC 10 + spell level, HP 5 + 10 per spell level, Speed 60 ft. (and Fly 60 ft. when cast with a level 4+ slot), plus a bonus action ability (Fey Step, Healing Touch, or Fell Glare) once per Long Rest.',
      h: 'AC, HP, and attack damage scale with the spell slot level; at level 4+ it gains a 60-foot Fly Speed.',
      cl: ['Paladin']
    },
    {
      n: 'Lesser Restoration', l: 2, s: 'Abjuration', t: '1 bonus action', r: 'Touch', c: 'V, S',
      d: 'Instantaneous', co: 0, ri: 0,
      x: 'You touch a creature and end one condition on it: Blinded, Deafened, Paralyzed, or Poisoned.',
      h: '', cl: ['Bard', 'Cleric', 'Druid', 'Paladin', 'Ranger']
    },
    {
      n: 'Prayer of Healing', l: 2, s: 'Abjuration', t: '10 minutes', r: '30 feet', c: 'V',
      d: 'Instantaneous', co: 0, ri: 0,
      x: 'Up to five willing creatures who remain within range for the whole casting gain the benefits of a Short Rest and also regain 2d8 hit points. A creature can\u2019t be affected by this spell again until it finishes a Long Rest.',
      h: 'The healing increases by 1d8 for each spell slot level above 2.',
      cl: ['Cleric', 'Paladin']
    },
    {
      n: 'Spiritual Weapon', l: 2, s: 'Evocation', t: '1 bonus action', r: '60 feet', c: 'V, S',
      d: 'Concentration, up to 1 minute', co: 1, ri: 0,
      x: 'Create a floating spectral force that makes a melee spell attack against a creature within 5 feet of it, dealing 1d8 + your spellcasting ability modifier force damage on a hit. As a Bonus Action on later turns, move it up to 20 feet and repeat the attack.',
      h: 'Damage increases by 1d8 for each spell slot level above 2.',
      cl: ['Cleric']
    },
    {
      n: 'Conjure Animals', l: 3, s: 'Conjuration', t: '1 action', r: '60 feet', c: 'V, S',
      d: 'Concentration, up to 10 minutes', co: 1, ri: 0,
      x: 'Conjure nature spirits as a Large spectral pack in an unoccupied space. You have Advantage on Strength saves within 5 feet of the pack, and can move it up to 30 feet when you move. When the pack moves within 10 feet of a creature or a creature enters/ends its turn there (once per turn), it makes a Dexterity save or takes 3d10 slashing damage.',
      h: 'Damage increases by 1d10 for each spell slot level above 3.',
      cl: ['Druid', 'Ranger']
    },
    {
      n: 'Counterspell', l: 3, s: 'Abjuration', t: '1 reaction', r: '60 feet', c: 'S',
      d: 'Instantaneous', co: 0, ri: 0,
      x: 'Reaction when you see a creature within 60 feet casting a spell with Verbal, Somatic, or Material components. The target makes a Constitution saving throw. On a failed save, the spell dissipates with no effect, and the action, Bonus Action, or Reaction used to cast it is wasted. If that spell was cast with a spell slot, the slot isn\u2019t expended.',
      h: '', cl: ['Sorcerer', 'Warlock', 'Wizard']
    },
    {
      n: 'Daylight', l: 3, s: 'Evocation', t: '1 action', r: '60 feet', c: 'V, S',
      d: '1 hour', co: 0, ri: 0,
      x: 'For the duration, sunlight spreads from a point within range, filling a 60-foot-radius Sphere with Bright Light (true sunlight) and Dim Light for an additional 60 feet. Dispels magical Darkness of level 3 or lower overlapping the area.',
      h: '', cl: ['Cleric', 'Druid', 'Paladin', 'Ranger', 'Sorcerer']
    },
    {
      n: 'Conjure Minor Elementals', l: 4, s: 'Conjuration', t: '1 action', r: 'Self', c: 'V, S',
      d: 'Concentration, up to 10 minutes', co: 1, ri: 0,
      x: 'Conjure spirits in a 15-foot Emanation around you (Difficult Terrain for enemies). Until the spell ends, any attack you make deals an extra 2d8 Acid, Cold, Fire, or Lightning damage if the target is within the Emanation.',
      h: 'The extra damage increases by 1d8 for each spell slot level above 4.',
      cl: ['Druid', 'Wizard']
    },
    {
      n: 'Conjure Woodland Beings', l: 4, s: 'Conjuration', t: '1 action', r: 'Self', c: 'V, S',
      d: 'Concentration, up to 10 minutes', co: 1, ri: 0,
      x: 'Conjure nature spirits in a 10-foot Emanation around you. You can take the Disengage action as a Bonus Action. Whenever the Emanation enters a creature\u2019s space or a creature enters or ends its turn in it (once per turn), it makes a Wisdom save, taking 5d8 force damage on a failure or half on a success.',
      h: 'Damage increases by 1d8 for each spell slot level above 4.',
      cl: ['Druid', 'Ranger']
    }
  ];

  // Brand-new 2024 SRD 5.2 spells (not present in 2014 SRD 5.1).
  var ADDED = [
    {
      n: 'Elementalism', l: 0, s: 'Transmutation', t: '1 action', r: '30 feet', c: 'V, S',
      d: 'Instantaneous', co: 0, ri: 0,
      x: 'Exert control over the elements within range to create one of five minor effects: Beckon Air (breeze in a 5-foot Cube), Beckon Earth (thin dust/sand or word traced in dirt/stone), Beckon Fire (harmless smoke & embers lighting a candle/torch), Beckon Water (cool mist or 1 cup of clean water), or Sculpt Element (shape dirt, sand, fire, smoke, mist, or water in a 1-foot Cube for 1 hour).',
      h: '', cl: ['Druid', 'Sorcerer', 'Wizard']
    },
    {
      n: 'Mind Sliver', l: 0, s: 'Enchantment', t: '1 action', r: '60 feet', c: 'V',
      d: '1 round', co: 0, ri: 0,
      x: 'Drive a disorienting spike of psychic energy into the mind of one creature you can see within range. The target must succeed on an Intelligence saving throw or take 1d6 psychic damage and subtract 1d4 from the next saving throw it makes before the end of your next turn.',
      h: 'Damage increases by 1d6 at levels 5 (2d6), 11 (3d6), and 17 (4d6).',
      cl: ['Sorcerer', 'Warlock', 'Wizard']
    },
    {
      n: 'Sorcerous Burst', l: 0, s: 'Evocation', t: '1 action', r: '120 feet', c: 'V, S',
      d: 'Instantaneous', co: 0, ri: 0,
      x: 'Make a ranged spell attack against a target within range, dealing 1d8 Acid, Cold, Fire, Lightning, Poison, Psychic, or Thunder damage on a hit. If you roll an 8 on a d8 for this spell, you can roll another d8 and add it to the damage (up to a number of extra d8s equal to your spellcasting ability modifier).',
      h: 'Initial damage increases by 1d8 at levels 5 (2d8), 11 (3d8), and 17 (4d8).',
      cl: ['Sorcerer']
    },
    {
      n: 'Starry Wisp', l: 0, s: 'Evocation', t: '1 action', r: '60 feet', c: 'V, S',
      d: 'Instantaneous', co: 0, ri: 0,
      x: 'Launch a mote of light at one creature or object within range with a ranged spell attack. On a hit, the target takes 1d8 radiant damage, and until the end of your next turn, it emits Dim Light in a 10-foot radius and can\u2019t benefit from the Invisible condition.',
      h: 'Damage increases by 1d8 at levels 5 (2d8), 11 (3d8), and 17 (4d8).',
      cl: ['Bard', 'Druid']
    },
    {
      n: 'Power Word Fortify', l: 7, s: 'Enchantment', t: '1 action', r: '60 feet', c: 'V',
      d: 'Instantaneous', co: 0, ri: 0,
      x: 'You fortify up to six creatures you can see within range. The spell bestows 120 Temporary Hit Points, which you divide among the spell\u2019s recipients as you choose.',
      h: '', cl: ['Bard', 'Cleric']
    },
    {
      n: 'Befuddlement', l: 8, s: 'Enchantment', t: '1 action', r: '150 feet', c: 'V, S, M (a key ring with no keys)',
      d: 'Instantaneous', co: 0, ri: 0,
      x: 'Blast the mind of a creature you can see within range. The target makes an Intelligence saving throw. On a failed save, it takes 10d12 psychic damage and can\u2019t cast spells or take the Magic action (repeating the save every 30 days, or ended by Greater Restoration, Heal, or Wish). On a successful save, it takes half as much damage only.',
      h: '', cl: ['Bard', 'Druid', 'Warlock', 'Wizard']
    }
  ];

  var MAP = {};
  UPDATED.forEach(function (s) { s._r24 = true; MAP[key(s.n)] = s; });
  ADDED.forEach(function (s) { s._r24 = true; s._new24 = true; MAP[key(s.n)] = s; });

  function find(baseMap, name) {
    var k = key(name);
    if (MAP[k]) return MAP[k];
    var stripped = k.replace(/^[a-z]+'s /, '');
    if (MAP[stripped]) return MAP[stripped];
    return (baseMap && (baseMap[k] || baseMap[stripped])) || null;
  }

  function overlayList(baseList) {
    var out = [], seen = {};
    (baseList || []).forEach(function (s) {
      var k = key(s.n);
      seen[k] = true;
      out.push(MAP[k] || s);
    });
    ADDED.forEach(function (s) {
      var k = key(s.n);
      if (!seen[k]) { seen[k] = true; out.push(s); }
    });
    out.sort(function (a, b) { return a.n < b.n ? -1 : a.n > b.n ? 1 : 0; });
    return out;
  }

  function overlayPhbList(phbList) {
    var out = [], seen = {};
    (phbList || []).forEach(function (s) {
      var k = key(s.n);
      seen[k] = true;
      if (MAP[k]) {
        var u = MAP[k];
        out.push({ n: u.n, l: u.l, s: u.s, c: u.co ? 1 : 0, r: u.ri ? 1 : 0, cl: u.cl.slice(), _r24: true });
      } else {
        out.push(s);
      }
    });
    ADDED.forEach(function (u) {
      var k = key(u.n);
      if (!seen[k]) {
        seen[k] = true;
        out.push({ n: u.n, l: u.l, s: u.s, c: u.co ? 1 : 0, r: u.ri ? 1 : 0, cl: u.cl.slice(), _r24: true });
      }
    });
    out.sort(function (a, b) { return a.n < b.n ? -1 : a.n > b.n ? 1 : 0; });
    return out;
  }

  return {
    attribution: ATTRIBUTION,
    updated: UPDATED,
    added: ADDED,
    map: MAP,
    find: find,
    overlayList: overlayList,
    overlayPhbList: overlayPhbList
  };
})();
