'use strict';
/* v61: 2024 Rules (SRD 5.2) familiar forms and stat blocks.
   Loaded alongside app.js when creating a familiar with the 2024 Rules switch.
   2014 familiar creation stays 100% untouched in app.js. */
window.FAMILIARS_2024 = (function () {
  var FORMS = [
    /* --- Find Familiar (2024): any CR 0 Beast --- */
    /* Classic Find Familiar beasts updated to 2024 SRD 5.2 */
    { k: 'bat', n: 'Bat', size: 'Tiny', ac: '12', hp: '1', hpf: '1d4 − 1', speed: '5 ft., fly 30 ft.', ab: [2, 15, 8, 2, 12, 4], skills: '', senses: 'Blindsight 60 ft., passive Perception 11', languages: '—', cr: '0',
      traits: ['Echolocation: cannot use Blindsight while Deafened.', 'Keen Hearing: Advantage on Wisdom (Perception) checks that rely on hearing.'],
      actions: ['Bite: +0 to hit, reach 5 ft.; 1 piercing damage.'] },
    { k: 'cat', n: 'Cat', size: 'Tiny', ac: '12', hp: '2', hpf: '1d4', speed: '40 ft., climb 40 ft.', ab: [3, 15, 10, 3, 12, 7], skills: 'Perception +3, Stealth +4', senses: 'Darkvision 60 ft., passive Perception 13', languages: '—', cr: '0',
      traits: ['Jumper: jump distance is determined using Dexterity rather than Strength.'],
      actions: ['Scratch: +0 to hit, reach 5 ft.; 1 slashing damage.'] },
    { k: 'crab', n: 'Crab', size: 'Tiny', ac: '11', hp: '3', hpf: '1d4 + 1', speed: '20 ft., swim 20 ft.', ab: [6, 11, 12, 1, 8, 2], skills: 'Stealth +2', senses: 'Blindsight 30 ft., passive Perception 9', languages: '—', cr: '0',
      traits: ['Amphibious: can breathe air and water.'],
      actions: ['Claw: +0 to hit, reach 5 ft.; 1 bludgeoning damage.'] },
    { k: 'frog', n: 'Frog', size: 'Tiny', ac: '11', hp: '1', hpf: '1d4 − 1', speed: '20 ft., swim 20 ft.', ab: [1, 13, 8, 1, 8, 3], skills: 'Perception +1, Stealth +3', senses: 'Darkvision 30 ft., passive Perception 11', languages: '—', cr: '0',
      traits: ['Amphibious: can breathe air and water.', 'Standing Leap: long jump up to 10 ft. and high jump up to 5 ft., with or without a running start.'],
      actions: [] },
    { k: 'hawk', n: 'Hawk', size: 'Tiny', ac: '13', hp: '1', hpf: '1d4 − 1', speed: '10 ft., fly 60 ft.', ab: [5, 16, 8, 2, 14, 6], skills: 'Perception +6', senses: 'passive Perception 16', languages: '—', cr: '0',
      traits: ['Keen Sight: Advantage on Wisdom (Perception) checks that rely on sight.'],
      actions: ['Talons: +5 to hit, reach 5 ft.; 1 slashing damage.'] },
    { k: 'lizard', n: 'Lizard', size: 'Tiny', ac: '10', hp: '2', hpf: '1d4', speed: '20 ft., climb 20 ft.', ab: [2, 11, 10, 1, 8, 3], skills: '', senses: 'Darkvision 30 ft., passive Perception 9', languages: '—', cr: '0',
      traits: ['Spider Climb: can climb difficult surfaces, including along ceilings, without making an ability check.'],
      actions: ['Bite: +0 to hit, reach 5 ft.; 1 piercing damage.'] },
    { k: 'octopus', n: 'Octopus', size: 'Small', ac: '12', hp: '3', hpf: '1d6', speed: '5 ft., swim 30 ft.', ab: [4, 15, 11, 3, 10, 4], skills: 'Perception +2, Stealth +6', senses: 'Darkvision 30 ft., passive Perception 12', languages: '—', cr: '0',
      traits: ['Compression: can move through a space as narrow as 1 inch without spending extra movement.', 'Water Breathing: can breathe only underwater; holds breath for 30 minutes out of water.'],
      actions: ['Tentacles: +4 to hit, reach 5 ft.; 1 bludgeoning damage.', 'Ink Cloud (1/Day, Reaction when damaged underwater): release a 5-ft. sphere of Heavily Obscured ink for 1 minute and swim up to its Swim Speed.'] },
    { k: 'owl', n: 'Owl', size: 'Tiny', ac: '11', hp: '1', hpf: '1d4 − 1', speed: '5 ft., fly 60 ft.', ab: [3, 13, 8, 2, 12, 7], skills: 'Perception +5, Stealth +5', senses: 'Darkvision 120 ft., passive Perception 15', languages: '—', cr: '0',
      traits: ['Flyby: does not provoke Opportunity Attacks when flying out of an enemy’s reach.', 'Keen Hearing and Sight: Advantage on Wisdom (Perception) checks that rely on hearing or sight.'],
      actions: ['Talons: +3 to hit, reach 5 ft.; 1 slashing damage.'] },
    { k: 'quipper', n: 'Quipper (Fish)', size: 'Tiny', ac: '13', hp: '1', hpf: '1d4 − 1', speed: '5 ft., swim 40 ft.', ab: [2, 16, 9, 1, 7, 2], skills: '', senses: 'Darkvision 60 ft., passive Perception 8', languages: '—', cr: '0',
      traits: ['Water Breathing: can breathe only underwater.'],
      actions: ['Bite: +5 to hit, reach 5 ft. (Advantage if target does not have all its Hit Points); 1 piercing damage.'] },
    { k: 'rat', n: 'Rat', size: 'Tiny', ac: '10', hp: '1', hpf: '1d4 − 1', speed: '20 ft., climb 20 ft.', ab: [2, 11, 9, 2, 10, 4], skills: '', senses: 'Darkvision 30 ft., passive Perception 10', languages: '—', cr: '0',
      traits: ['Agile: does not provoke Opportunity Attacks when moving out of an enemy’s reach.'],
      actions: ['Bite: +0 to hit, reach 5 ft.; 1 piercing damage.'] },
    { k: 'raven', n: 'Raven', size: 'Tiny', ac: '12', hp: '2', hpf: '1d4', speed: '10 ft., fly 50 ft.', ab: [2, 14, 10, 5, 13, 6], skills: 'Perception +3', senses: 'passive Perception 13', languages: '—', cr: '0',
      traits: ['Mimicry: can mimic simple sounds it has heard; DC 10 Wisdom (Insight) check to identify as imitations.'],
      actions: ['Beak: +4 to hit, reach 5 ft.; 1 piercing damage.'] },
    { k: 'sea-horse', n: 'Sea Horse', size: 'Tiny', ac: '12', hp: '1', hpf: '1d4 − 1', speed: '5 ft., swim 20 ft.', ab: [1, 12, 8, 1, 10, 2], skills: 'Perception +2, Stealth +5', senses: 'passive Perception 12', languages: '—', cr: '0',
      traits: ['Water Breathing: can breathe only underwater.'],
      actions: ['Bubble Dash: swim up to 20 ft. without provoking Opportunity Attacks.'] },
    { k: 'spider', n: 'Spider', size: 'Tiny', ac: '12', hp: '1', hpf: '1d4 − 1', speed: '20 ft., climb 20 ft.', ab: [2, 14, 8, 1, 10, 2], skills: 'Stealth +4', senses: 'Darkvision 30 ft., passive Perception 10', languages: '—', cr: '0',
      traits: ['Spider Climb: can climb difficult surfaces, including along ceilings, without making an ability check.', 'Web Walker: ignores movement restrictions caused by webs and senses creatures in contact with the same web.'],
      actions: ['Bite: +4 to hit, reach 5 ft.; 1 piercing damage plus 2 (1d4) poison damage.'] },
    { k: 'weasel', n: 'Weasel', size: 'Tiny', ac: '13', hp: '1', hpf: '1d4 − 1', speed: '30 ft., climb 30 ft.', ab: [3, 16, 8, 2, 12, 3], skills: 'Acrobatics +5, Perception +3, Stealth +5', senses: 'Darkvision 60 ft., passive Perception 13', languages: '—', cr: '0',
      traits: ['Keen Hearing and Smell: Advantage on Wisdom (Perception) checks that rely on hearing or smell.'],
      actions: ['Bite: +5 to hit, reach 5 ft.; 1 piercing damage.'] },

    /* Additional 2024 CR 0 Beasts eligible for Find Familiar */
    { k: 'badger', n: 'Badger', size: 'Tiny', ac: '11', hp: '5', hpf: '1d4 + 3', speed: '20 ft., burrow 5 ft.', ab: [10, 11, 16, 2, 12, 5], skills: 'Perception +3', senses: 'Darkvision 30 ft., passive Perception 13', languages: '—', cr: '0',
      traits: ['Keen Smell: Advantage on Wisdom (Perception) checks that rely on smell.'],
      actions: ['Bite: +2 to hit, reach 5 ft.; 1 piercing damage.'] },
    { k: 'baboon', n: 'Baboon', size: 'Small', ac: '12', hp: '3', hpf: '1d6', speed: '30 ft., climb 30 ft.', ab: [8, 14, 11, 4, 12, 6], skills: '', senses: 'passive Perception 11', languages: '—', cr: '0',
      traits: ['Pack Tactics: Advantage on an attack roll if at least one un-Incapacitated ally is within 5 ft. of the target.'],
      actions: ['Bite: +1 to hit, reach 5 ft.; 1 (1d4 − 1) piercing damage.'] },
    { k: 'deer', n: 'Deer', size: 'Medium', ac: '13', hp: '4', hpf: '1d8', speed: '50 ft.', ab: [11, 16, 11, 2, 14, 5], skills: 'Perception +4', senses: 'Darkvision 60 ft., passive Perception 14', languages: '—', cr: '0',
      traits: ['Agile: does not provoke Opportunity Attacks when moving out of an enemy’s reach.'],
      actions: ['Ram: +2 to hit, reach 5 ft.; 2 (1d4) bludgeoning damage.'] },
    { k: 'eagle', n: 'Eagle', size: 'Small', ac: '12', hp: '4', hpf: '1d6 + 1', speed: '10 ft., fly 60 ft.', ab: [6, 15, 12, 2, 14, 7], skills: 'Perception +6', senses: 'passive Perception 16', languages: '—', cr: '0',
      traits: ['Keen Sight: Advantage on Wisdom (Perception) checks that rely on sight.'],
      actions: ['Talons: +4 to hit, reach 5 ft.; 4 (1d4 + 2) slashing damage.'] },
    { k: 'goat', n: 'Goat', size: 'Medium', ac: '11', hp: '4', hpf: '1d8', speed: '40 ft., climb 30 ft.', ab: [11, 10, 11, 2, 10, 5], skills: 'Perception +2', senses: 'Darkvision 60 ft., passive Perception 12', languages: '—', cr: '0',
      traits: ['Charge: after moving 20+ ft. straight toward a target before hitting with Ram, deal an extra 2 (1d4) bludgeoning damage.'],
      actions: ['Ram: +2 to hit, reach 5 ft.; 1 bludgeoning damage.'] },
    { k: 'hyena', n: 'Hyena', size: 'Medium', ac: '11', hp: '5', hpf: '1d8 + 1', speed: '50 ft.', ab: [11, 13, 12, 2, 12, 5], skills: 'Perception +3', senses: 'Darkvision 60 ft., passive Perception 13', languages: '—', cr: '0',
      traits: ['Pack Tactics: Advantage on an attack roll if at least one un-Incapacitated ally is within 5 ft. of the target.'],
      actions: ['Bite: +2 to hit, reach 5 ft.; 3 (1d6) piercing damage.'] },
    { k: 'jackal', n: 'Jackal', size: 'Small', ac: '12', hp: '3', hpf: '1d6', speed: '40 ft.', ab: [8, 15, 11, 3, 12, 6], skills: 'Perception +5, Stealth +4', senses: 'Darkvision 90 ft., passive Perception 15', languages: '—', cr: '0',
      traits: ['Keen Hearing and Smell: Advantage on Wisdom (Perception) checks that rely on hearing or smell.'],
      actions: ['Bite: +1 to hit, reach 5 ft.; 1 (1d4 − 1) piercing damage.'] },
    { k: 'scorpion', n: 'Scorpion', size: 'Tiny', ac: '11', hp: '1', hpf: '1d4 − 1', speed: '10 ft.', ab: [2, 11, 8, 1, 8, 2], skills: '', senses: 'Blindsight 10 ft., passive Perception 9', languages: '—', cr: '0',
      traits: [],
      actions: ['Sting: +2 to hit, reach 5 ft.; 1 piercing damage plus 3 (1d6) poison damage.'] },
    { k: 'vulture', n: 'Vulture', size: 'Medium', ac: '10', hp: '5', hpf: '1d8 + 1', speed: '10 ft., fly 50 ft.', ab: [7, 10, 13, 2, 12, 4], skills: 'Perception +3', senses: 'passive Perception 13', languages: '—', cr: '0',
      traits: ['Pack Tactics: Advantage on an attack roll if at least one un-Incapacitated ally is within 5 ft. of the target.'],
      actions: ['Beak: +2 to hit, reach 5 ft.; 2 (1d4) piercing damage.'] },

    /* --- Pact of the Chain (2024): 8 forms --- */
    { k: 'imp', n: 'Imp', pact: true, size: 'Tiny', ac: '13', hp: '21', hpf: '6d4 + 6', speed: '20 ft., fly 40 ft.', ab: [6, 17, 13, 11, 12, 14], skills: 'Deception +4, Insight +3, Stealth +5', senses: 'Darkvision 120 ft. (unimpeded by magical Darkness), passive Perception 11', languages: 'Common, Infernal', cr: '1',
      traits: ['Magic Resistance: Advantage on saving throws against spells and other magical effects.', 'Resistances / Immunities: resistant to Cold; immune to Fire, Poison, and Poisoned.', 'Shape-Shift (Bonus Action): transform into a rat, raven, or spider, or back to true form.'],
      actions: ['Sting: +5 to hit, reach 5 ft.; 6 (1d6 + 3) piercing damage plus 7 (2d6) poison damage.', 'Invisibility: turns Invisible (Concentration) until it attacks or casts a spell.'] },
    { k: 'pseudodragon', n: 'Pseudodragon', pact: true, size: 'Tiny', ac: '14', hp: '10', hpf: '3d4 + 3', speed: '15 ft., fly 60 ft.', ab: [6, 15, 13, 10, 12, 10], skills: 'Perception +5, Stealth +4', senses: 'Blindsight 10 ft., Darkvision 60 ft., passive Perception 15', languages: 'understands Common and Draconic (cannot speak); Telepathy 100 ft. (simple ideas)', cr: '1/4',
      traits: ['Magic Resistance: Advantage on saving throws against spells and other magical effects.'],
      actions: ['Multiattack: makes two Bite attacks.', 'Bite: +4 to hit, reach 5 ft.; 4 (1d4 + 2) piercing damage.', 'Sting: target within 5 ft. makes a DC 12 Constitution save, taking 5 (2d4) poison damage and becoming Poisoned for 1 hour (Unconscious if save fails by 5 or more).'] },
    { k: 'quasit', n: 'Quasit', pact: true, size: 'Tiny', ac: '13', hp: '25', hpf: '10d4', speed: '40 ft.', ab: [5, 17, 10, 7, 10, 10], skills: 'Stealth +5', senses: 'Darkvision 120 ft., passive Perception 10', languages: 'Abyssal, Common', cr: '1',
      traits: ['Magic Resistance: Advantage on saving throws against spells and other magical effects.', 'Resistances / Immunities: resistant to Cold, Fire, Lightning; immune to Poison and Poisoned.', 'Shape-Shift (Bonus Action): transform into a bat, centipede, or toad, or back to true form.'],
      actions: ['Rend: +5 to hit, reach 5 ft.; 5 (1d4 + 3) slashing damage plus 5 (2d4) poison damage, and the target is Poisoned until the start of the quasit’s next turn.', 'Scare (1/Day): one creature within 20 ft. makes a DC 10 Wisdom save or is Frightened for 1 minute (repeat save at end of turns).', 'Invisibility: turns Invisible (Concentration) until it attacks or casts a spell.'] },
    { k: 'skeleton', n: 'Skeleton', pact: true, size: 'Medium', ac: '14', hp: '13', hpf: '2d8 + 4', speed: '30 ft.', ab: [10, 16, 15, 6, 8, 5], skills: '', senses: 'Darkvision 60 ft., passive Perception 9', languages: 'understands languages it knew in life (cannot speak)', cr: '1/4',
      traits: ['Vulnerabilities / Immunities: vulnerable to Bludgeoning; immune to Poison, Exhaustion, and Poisoned.'],
      actions: ['Shortsword: +5 to hit, reach 5 ft.; 6 (1d6 + 3) piercing damage.', 'Shortbow: +5 to hit, range 80/320 ft.; 6 (1d6 + 3) piercing damage.'] },
    { k: 'slaad-tadpole', n: 'Slaad Tadpole', pact: true, size: 'Tiny', ac: '12', hp: '7', hpf: '3d4', speed: '30 ft., burrow 10 ft.', ab: [7, 15, 10, 3, 5, 3], skills: 'Stealth +4', senses: 'Darkvision 60 ft., passive Perception 7', languages: 'understands Slaad (cannot speak)', cr: '1/8',
      traits: ['Magic Resistance: Advantage on saving throws against spells and other magical effects.', 'Resistances: Acid, Cold, Fire, Lightning, Thunder.'],
      actions: ['Bite: +4 to hit, reach 5 ft.; 5 (1d6 + 2) piercing damage.'] },
    { k: 'sphinx-of-wonder', n: 'Sphinx of Wonder', pact: true, size: 'Tiny', ac: '13', hp: '24', hpf: '7d4 + 7', speed: '20 ft., fly 40 ft.', ab: [6, 17, 13, 15, 12, 11], skills: 'Arcana +4, Religion +4, Stealth +5', senses: 'Darkvision 60 ft., passive Perception 11', languages: 'Celestial, Common', cr: '1',
      traits: ['Magic Resistance: Advantage on saving throws against spells and other magical effects.', 'Resistances: Necrotic, Psychic, Radiant.'],
      actions: ['Rend: +5 to hit, reach 5 ft.; 5 (1d4 + 3) slashing damage plus 7 (2d6) radiant damage.', 'Burst of Ingenuity (2/Day, Reaction): when the sphinx or an ally within 30 ft. makes an ability check or saving throw, add +2 to the roll.'] },
    { k: 'sprite', n: 'Sprite', pact: true, size: 'Tiny', ac: '15', hp: '10', hpf: '4d4', speed: '10 ft., fly 40 ft.', ab: [3, 18, 10, 14, 13, 11], skills: 'Perception +3, Stealth +8', senses: 'passive Perception 13', languages: 'Common, Elvish, Sylvan', cr: '1/4',
      traits: [],
      actions: ['Needle Sword: +6 to hit, reach 5 ft.; 6 (1d4 + 4) piercing damage.', 'Enchanting Bow: +6 to hit, range 40/160 ft.; 1 piercing damage, and the target is Charmed until the start of the sprite’s next turn.', 'Heart Sight: touch a creature; DC 10 Charisma save or learn its emotional state and alignment (Celestials, Fiends, and Undead fail automatically).', 'Invisibility: turns Invisible (Concentration) until it attacks or casts a spell.'] },
    { k: 'venomous-snake', n: 'Venomous Snake', pact: true, size: 'Tiny', ac: '12', hp: '5', hpf: '2d4', speed: '30 ft., swim 30 ft.', ab: [2, 15, 11, 1, 10, 3], skills: '', senses: 'Blindsight 10 ft., passive Perception 10', languages: '—', cr: '1/8',
      traits: [],
      actions: ['Bite: +4 to hit, reach 5 ft.; 4 (1d4 + 2) piercing damage plus 3 (1d6) poison damage.'] },

    /* --- Other / DM's OK --- */
    { k: 'homunculus', n: 'Homunculus', dmok: true, size: 'Tiny', ac: '13', hp: '4', hpf: '1d4 + 2', speed: '20 ft., fly 40 ft.', ab: [4, 15, 14, 10, 10, 7], skills: '', senses: 'Darkvision 60 ft., passive Perception 10', languages: 'understands Common plus creator’s languages (cannot speak)', cr: '0',
      traits: ['Telepathic Bond: shares telepathic communication and senses with its creator while on the same plane of existence.', 'Immunities: Poison, Charmed, Poisoned.'],
      actions: ['Bite: +4 to hit, reach 5 ft.; 1 piercing damage, and DC 12 Constitution save or Poisoned for 1 minute (Unconscious if save fails by 5 or more).'] }
  ];

  function byKey(k) {
    for (var i = 0; i < FORMS.length; i++) if (FORMS[i].k === k) return FORMS[i];
    return null;
  }
  function byName(name) {
    var s = String(name || '').trim().toLowerCase().replace(/\s*\(dm['\u2019]s ok\)$/i, '');
    if (!s) return null;
    for (var i = 0; i < FORMS.length; i++) {
      var n = FORMS[i].n.toLowerCase();
      if (n === s || n.replace(/\s*\(.*\)/, '') === s || FORMS[i].k === s) return FORMS[i];
    }
    return null;
  }

  return {
    forms: FORMS,
    byKey: byKey,
    byName: byName
  };
})();
