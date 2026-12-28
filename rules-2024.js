/* =====================================================================
   2024 Ruleset Data (SRD 5.2 mechanics and names only)
   Kept separate from assets/srd-rules.json so 2014 sheets and rules
   remain completely untouched.
   ===================================================================== */
'use strict';

window.RULES_2024 = (function () {
  var ORIGIN_FEATS = {
    'Alert': {
      n: 'Alert',
      initPB: true,
      d: 'Add your Proficiency Bonus to Initiative rolls. Immediately after rolling Initiative, you can swap your Initiative with one willing ally in the same combat (if neither is Incapacitated).'
    },
    'Crafter': {
      n: 'Crafter',
      d: 'Gain proficiency with three Artisan\u2019s Tools, a 20% discount on nonmagical items, and the ability to fast-craft a simple piece of gear after a Long Rest (lasts until your next Long Rest).'
    },
    'Healer': {
      n: 'Healer',
      d: 'Use a Healer\u2019s Kit as a Utilize action to let a creature within 5 ft. spend a Hit Die and regain the roll + your Proficiency Bonus. Whenever you roll a die to restore HP with a spell or this feat, reroll 1s.'
    },
    'Lucky': {
      n: 'Lucky',
      d: 'Gain Luck Points equal to your Proficiency Bonus (regained on a Long Rest). Spend 1 point for Advantage on a d20 Test, or to impose Disadvantage on an attack roll against you.'
    },
    'Magic Initiate (Cleric)': {
      n: 'Magic Initiate (Cleric)',
      d: 'Learn two Cleric cantrips and one Level 1 Cleric spell (choose Int, Wis, or Cha as its spellcasting ability). You can cast the Level 1 spell once per Long Rest without a slot, or using your spell slots.'
    },
    'Magic Initiate (Druid)': {
      n: 'Magic Initiate (Druid)',
      d: 'Learn two Druid cantrips and one Level 1 Druid spell (choose Int, Wis, or Cha as its spellcasting ability). You can cast the Level 1 spell once per Long Rest without a slot, or using your spell slots.'
    },
    'Magic Initiate (Wizard)': {
      n: 'Magic Initiate (Wizard)',
      d: 'Learn two Wizard cantrips and one Level 1 Wizard spell (choose Int, Wis, or Cha as its spellcasting ability). You can cast the Level 1 spell once per Long Rest without a slot, or using your spell slots.'
    },
    'Musician': {
      n: 'Musician',
      d: 'Gain proficiency with three Musical Instruments. After a Short or Long Rest, you can play a song to grant Heroic Inspiration to allies equal to your Proficiency Bonus.'
    },
    'Savage Attacker': {
      n: 'Savage Attacker',
      d: 'Once per turn when you hit a target with a weapon, roll the weapon\u2019s damage dice twice and use either roll against the target.'
    },
    'Skilled': {
      n: 'Skilled',
      extraSkills: 3,
      d: 'Gain proficiency in any combination of three skills or tools of your choice.'
    },
    'Tavern Brawler': {
      n: 'Tavern Brawler',
      d: 'Your Unarmed Strikes deal 1d4 + Str bludgeoning damage, reroll 1s on Unarmed Strike damage, and can push a target 5 ft. once per turn. You also have proficiency with improvised weapons.'
    },
    'Tough': {
      n: 'Tough',
      hpPerLevel: 2,
      d: 'Your Hit Point maximum increases by an amount equal to twice your character level when you gain this feat, and by +2 every time you gain a level thereafter.'
    }
  };

  var ORIGIN_FEAT_LIST = Object.keys(ORIGIN_FEATS);

  // All 54 playable species (synced 1:1 with the 54 token/mini races).
  // No fixed ability score bonuses in 2024 rules — ability boosts come from Background.
  var SPECIES = [
    {
      n: 'Human', spd: 30, size: 'Medium or Small', lang: ['Common'], langn: 2, sk: [], op: [], ab: {},
      sko: { n: 1 }, versatile: true,
      tr: [
        { n: 'Resourceful', d: 'You gain Heroic Inspiration whenever you finish a Long Rest.' },
        { n: 'Skillful', d: 'You gain proficiency in one skill of your choice.' },
        { n: 'Versatile', d: 'You gain an additional Origin Feat of your choice.' }
      ],
      sub: []
    },
    {
      n: 'Dwarf', spd: 30, size: 'Medium', lang: ['Common', 'Dwarvish'], langn: 1, sk: [], op: [], ab: {},
      hpPerLevel: 1,
      tr: [
        { n: 'Darkvision', d: 'You have Darkvision with a range of 120 feet.' },
        { n: 'Dwarven Resilience', d: 'You have Resistance to Poison damage and Advantage on saving throws to avoid or end the Poisoned condition.' },
        { n: 'Dwarven Toughness', d: 'Your Hit Point maximum increases by 1, and it increases by 1 again every time you gain a level.' },
        { n: 'Stonecunning', d: 'As a Bonus Action, gain Tremorsense out to 60 feet on stone surfaces for 10 minutes (Proficiency Bonus uses per Long Rest).' }
      ],
      sub: []
    },
    {
      n: 'Elf', spd: 30, size: 'Medium', lang: ['Common', 'Elvish'], langn: 1, sk: [], op: [], ab: {},
      sko: { n: 1, sk: ['insight', 'perception', 'survival'] },
      tr: [
        { n: 'Darkvision', d: 'You have Darkvision with a range of 60 feet.' },
        { n: 'Fey Ancestry', d: 'You have Advantage on saving throws to avoid or end the Charmed condition.' },
        { n: 'Keen Senses', d: 'You have proficiency in Insight, Perception, or Survival.' },
        { n: 'Trance', d: 'You don\u2019t need to sleep, magic can\u2019t put you to sleep, and you finish a Long Rest in 4 hours of semiconscious meditation.' }
      ],
      sub: [
        { n: 'Drow', ab: {}, sk: [], op: [], langn: 0, tr: [{ n: 'Elven Lineage (Drow)', d: 'Darkvision increases to 120 ft. You know Dancing Lights; gain Faerie Fire at level 3 and Darkness at level 5 (each 1/LR free).' }] },
        { n: 'High Elf', ab: {}, sk: [], op: [], langn: 0, tr: [{ n: 'Elven Lineage (High Elf)', d: 'You know Prestidigitation (swappable on Long Rest); gain Detect Magic at level 3 and Misty Step at level 5 (each 1/LR free).' }] },
        { n: 'Wood Elf', spd: 35, ab: {}, sk: [], op: [], langn: 0, tr: [{ n: 'Elven Lineage (Wood Elf)', d: 'Your Speed increases to 35 ft. You know Druidcraft; gain Longstrider at level 3 and Pass without Trace at level 5 (each 1/LR free).' }] }
      ]
    },
    {
      n: 'Halfling', spd: 30, size: 'Small', lang: ['Common', 'Halfling'], langn: 1, sk: [], op: [], ab: {},
      tr: [
        { n: 'Brave', d: 'You have Advantage on saving throws to avoid or end the Frightened condition.' },
        { n: 'Halfling Nimbleness', d: 'You can move through the space of any creature that is a size larger than you.' },
        { n: 'Luck', d: 'When you roll a 1 on the d20 of a d20 Test, you can reroll the die and must use the new roll.' },
        { n: 'Naturally Stealthy', d: 'You can take the Hide action even when obscured only by a creature at least one size larger than you.' }
      ],
      sub: []
    },
    {
      n: 'Dragonborn', spd: 30, size: 'Medium', lang: ['Common', 'Draconic'], langn: 1, sk: [], op: [], ab: {},
      tr: [
        { n: 'Darkvision', d: 'You have Darkvision with a range of 60 feet.' },
        { n: 'Draconic Ancestry', d: 'Choose a dragon type (Black, Blue, Brass, Bronze, Copper, Gold, Green, Red, Silver, or White) to determine your Breath Weapon and Damage Resistance.' },
        { n: 'Breath Weapon', d: 'Replace one attack with a 15-ft. cone or 30-ft. line dealing 1d10 damage (Dex save DC 8 + Con + PB; scales to 2d10 at L5, 3d10 at L11, 4d10 at L17; PB uses/LR).' },
        { n: 'Damage Resistance', d: 'You have Resistance to the damage type associated with your Draconic Ancestry.' },
        { n: 'Draconic Flight', d: 'At level 5, sprout spectral wings as a Bonus Action for 10 minutes, gaining a Fly Speed equal to your Speed (1/LR).' }
      ],
      sub: []
    },
    {
      n: 'Gnome', spd: 30, size: 'Small', lang: ['Common', 'Gnomish'], langn: 1, sk: [], op: [], ab: {},
      tr: [
        { n: 'Darkvision', d: 'You have Darkvision with a range of 60 feet.' },
        { n: 'Gnomish Cunning', d: 'You have Advantage on Intelligence, Wisdom, and Charisma saving throws.' }
      ],
      sub: [
        { n: 'Forest Gnome', ab: {}, sk: [], op: [], langn: 0, tr: [{ n: 'Gnomish Lineage (Forest Gnome)', d: 'You know Minor Illusion and always have Speak with Animals prepared (cast free PB times/LR).' }] },
        { n: 'Rock Gnome', ab: {}, sk: [], op: [], langn: 0, tr: [{ n: 'Gnomish Lineage (Rock Gnome)', d: 'You know Mending and Prestidigitation, and can spend 10 minutes to assemble tiny clockwork devices.' }] }
      ]
    },
    {
      n: 'Half-Elf', spd: 30, size: 'Medium', lang: ['Common', 'Elvish'], langn: 1, sk: [], op: [], ab: {},
      sko: { n: 2 },
      tr: [
        { n: 'Darkvision', d: 'You have Darkvision with a range of 60 feet.' },
        { n: 'Fey Ancestry', d: 'You have Advantage on saving throws to avoid or end the Charmed condition, and magic can\u2019t put you to sleep.' },
        { n: 'Skill Versatility', d: 'You gain proficiency in two skills of your choice.' }
      ],
      sub: []
    },
    {
      n: 'Half-Orc', spd: 30, size: 'Medium', lang: ['Common', 'Orc'], langn: 1, sk: [], op: [], ab: {},
      tr: [
        { n: 'Adrenaline Rush', d: 'You can take the Dash action as a Bonus Action and gain Temporary HP equal to your Proficiency Bonus (PB uses per Short or Long Rest).' },
        { n: 'Darkvision', d: 'You have Darkvision with a range of 120 feet.' },
        { n: 'Relentless Endurance', d: 'When reduced to 0 HP but not killed outright, drop to 1 HP instead (1/LR).' }
      ],
      sub: []
    },
    {
      n: 'Tiefling', spd: 30, size: 'Medium or Small', lang: ['Common', 'Infernal'], langn: 1, sk: [], op: [], ab: {},
      tr: [
        { n: 'Darkvision', d: 'You have Darkvision with a range of 60 feet.' },
        { n: 'Otherworldly Presence', d: 'You know the Thaumaturgy cantrip.' }
      ],
      sub: [
        { n: 'Abyssal Tiefling', ab: {}, sk: [], op: [], langn: 0, tr: [{ n: 'Fiendish Legacy (Abyssal)', d: 'Poison Resistance, Poison Spray cantrip; gain Ray of Sickness at level 3 and Hold Person at level 5 (1/LR free).' }] },
        { n: 'Chthonic Tiefling', ab: {}, sk: [], op: [], langn: 0, tr: [{ n: 'Fiendish Legacy (Chthonic)', d: 'Necrotic Resistance, Chill Touch cantrip; gain False Life at level 3 and Ray of Enfeeblement at level 5 (1/LR free).' }] },
        { n: 'Infernal Tiefling', ab: {}, sk: [], op: [], langn: 0, tr: [{ n: 'Fiendish Legacy (Infernal)', d: 'Fire Resistance, Fire Bolt cantrip; gain Hellish Rebuke at level 3 and Darkness at level 5 (1/LR free).' }] }
      ]
    },
    {
      n: 'Kobold', spd: 30, size: 'Small', lang: ['Common', 'Draconic'], langn: 1, sk: [], op: [], ab: {},
      tr: [
        { n: 'Darkvision', d: 'You have Darkvision with a range of 60 feet.' },
        { n: 'Draconic Cry', d: 'As a Bonus Action, let out a cry granting allies Advantage on attacks against foes within 10 ft. of you until your next turn (PB uses/LR).' },
        { n: 'Kobold Legacy', d: 'Choose Craftiness (1 skill proficiency), Defiance (Advantage vs Frightened), or Draconic Sorcery (1 Sorcerer cantrip).' }
      ],
      sub: []
    },
    {
      n: 'Goliath', spd: 35, size: 'Medium', lang: ['Common', 'Giant'], langn: 1, sk: [], op: [], ab: {},
      tr: [
        { n: 'Large Form', d: 'At level 5, become Large as a Bonus Action for 10 minutes, gaining Advantage on Strength checks and +10 ft. Speed (1/LR).' },
        { n: 'Powerful Build', d: 'Advantage on saves to end the Grappled condition, and you count as one size larger for carrying capacity.' }
      ],
      sub: [
        { n: 'Cloud Goliath', ab: {}, sk: [], op: [], langn: 0, tr: [{ n: 'Giant Ancestry (Cloud\u2019s Jaunt)', d: 'As a Bonus Action, teleport up to 30 ft. to an unoccupied space you can see (PB uses/LR).' }] },
        { n: 'Fire Goliath', ab: {}, sk: [], op: [], langn: 0, tr: [{ n: 'Giant Ancestry (Fire\u2019s Burn)', d: 'When you hit with an attack roll, deal an extra 1d10 Fire damage (PB uses/LR).' }] },
        { n: 'Frost Goliath', ab: {}, sk: [], op: [], langn: 0, tr: [{ n: 'Giant Ancestry (Frost\u2019s Chill)', d: 'When you hit with an attack roll, deal an extra 1d6 Cold damage and reduce target Speed by 10 ft. (PB uses/LR).' }] },
        { n: 'Hill Goliath', ab: {}, sk: [], op: [], langn: 0, tr: [{ n: 'Giant Ancestry (Hill\u2019s Tumble)', d: 'When you hit a Large or smaller creature with an attack, knock it Prone (PB uses/LR).' }] },
        { n: 'Stone Goliath', ab: {}, sk: [], op: [], langn: 0, tr: [{ n: 'Giant Ancestry (Stone\u2019s Endurance)', d: 'As a Reaction when damaged, roll 1d12 + Con modifier to reduce the damage taken (PB uses/LR).' }] },
        { n: 'Storm Goliath', ab: {}, sk: [], op: [], langn: 0, tr: [{ n: 'Giant Ancestry (Storm\u2019s Thunder)', d: 'As a Reaction when damaged by a creature within 60 ft., deal 1d8 Thunder damage to it (PB uses/LR).' }] }
      ]
    },
    {
      n: 'Aasimar', spd: 30, size: 'Medium or Small', lang: ['Common', 'Celestial'], langn: 1, sk: [], op: [], ab: {},
      tr: [
        { n: 'Celestial Resistance', d: 'You have Resistance to Necrotic damage and Radiant damage.' },
        { n: 'Darkvision', d: 'You have Darkvision with a range of 60 feet.' },
        { n: 'Healing Hands', d: 'As a Magic action, touch a creature to restore HP equal to a roll of d4s equal to your Proficiency Bonus (1/LR).' },
        { n: 'Light Bearer', d: 'You know the Light cantrip.' },
        { n: 'Celestial Revelation', d: 'At level 3, transform as a Bonus Action for 1 minute (Heavenly Wings, Inner Radiance, or Necrotic Shroud), adding PB extra damage once per turn (1/LR).' }
      ],
      sub: []
    },
    {
      n: 'Tabaxi', spd: 30, size: 'Medium or Small', lang: ['Common'], langn: 2, sk: ['perception', 'stealth'], op: [], ab: {},
      tr: [
        { n: 'Darkvision', d: 'You have Darkvision with a range of 60 feet.' },
        { n: 'Cat\u2019s Claws', d: 'You have a Climb Speed equal to your walking Speed, and your unarmed strikes deal 1d6 slashing damage.' },
        { n: 'Cat\u2019s Talent', d: 'You have proficiency in Perception and Stealth.' },
        { n: 'Feline Agility', d: 'Double your Speed until the end of your turn; recharges after you move 0 feet on one of your turns.' }
      ],
      sub: []
    },
    {
      n: 'Tortle', spd: 30, size: 'Medium or Small', lang: ['Common', 'Aquan'], langn: 1, sk: ['survival'], op: [], ab: {},
      tr: [
        { n: 'Claws', d: 'Your unarmed strikes deal 1d6 + Str slashing damage.' },
        { n: 'Hold Breath', d: 'You can hold your breath for up to 1 hour.' },
        { n: 'Natural Armor', d: 'Your shell provides a base AC of 17 (Dexterity modifier doesn\u2019t affect this number); you can still use a Shield.' },
        { n: 'Nature\u2019s Intuition', d: 'You have proficiency in Survival.' },
        { n: 'Shell Defense', d: 'Withdraw into your shell as an Action for +4 AC and Advantage on Str/Con saves (Prone, Speed 0).' }
      ],
      sub: []
    },
    {
      n: 'Goblin', spd: 30, size: 'Small', lang: ['Common', 'Goblin'], langn: 1, sk: [], op: [], ab: {},
      tr: [
        { n: 'Darkvision', d: 'You have Darkvision with a range of 60 feet.' },
        { n: 'Fey Ancestry', d: 'You have Advantage on saving throws to avoid or end the Charmed condition.' },
        { n: 'Fury of the Small', d: 'When you damage a creature larger than you, add your Proficiency Bonus as extra damage (PB uses/LR).' },
        { n: 'Nimble Escape', d: 'You can take the Disengage or Hide action as a Bonus Action on each of your turns.' }
      ],
      sub: []
    },
    {
      n: 'Firbolg', spd: 30, size: 'Medium', lang: ['Common', 'Elvish', 'Giant'], langn: 0, sk: [], op: [], ab: {},
      tr: [
        { n: 'Firbolg Magic', d: 'You can cast Detect Magic and Disguise Self once each per Short or Long Rest (or with spell slots).' },
        { n: 'Hidden Step', d: 'Turn Invisible as a Bonus Action until the start of your next turn or until you attack/cast (PB uses/LR).' },
        { n: 'Powerful Build', d: 'You count as one size larger when determining your carrying capacity.' },
        { n: 'Speech of Beast and Leaf', d: 'Beasts and plants understand your speech, and you have Advantage on Charisma checks to influence them.' }
      ],
      sub: []
    },
    {
      n: 'Kenku', spd: 30, size: 'Medium or Small', lang: ['Common', 'Auran'], langn: 1, sk: [], op: [], ab: {},
      sko: { n: 2 },
      tr: [
        { n: 'Expert Duplication', d: 'Advantage on checks to produce exact copies of writing or craftwork.' },
        { n: 'Kenku Recall', d: 'Gain proficiency in two skills, and give yourself Advantage on any proficient ability check (PB uses/LR).' },
        { n: 'Mimicry', d: 'Accurately mimic sounds and voices you have heard (Insight vs DC 8 + PB + Cha to spot).' }
      ],
      sub: []
    },
    {
      n: 'Genasi', spd: 30, size: 'Medium or Small', lang: ['Common', 'Primordial'], langn: 1, sk: [], op: [], ab: {},
      tr: [
        { n: 'Darkvision', d: 'You have Darkvision with a range of 60 feet.' }
      ],
      sub: [
        { n: 'Air Genasi', spd: 35, ab: {}, sk: [], op: [], langn: 0, tr: [{ n: 'Air Genasi Traits', d: 'Speed 35 ft., Lightning Resistance, Unending Breath, and Shocking Grasp (Feather Fall at L3, Levitate at L5).' }] },
        { n: 'Earth Genasi', ab: {}, sk: [], op: [], langn: 0, tr: [{ n: 'Earth Genasi Traits', d: 'Move across difficult earth/stone terrain without extra cost; Blade Ward cantrip and Pass without Trace at L5.' }] },
        { n: 'Fire Genasi', ab: {}, sk: [], op: [], langn: 0, tr: [{ n: 'Fire Genasi Traits', d: 'Fire Resistance; Produce Flame cantrip, Burning Hands at L3, and Flame Blade at L5.' }] },
        { n: 'Water Genasi', ab: {}, sk: [], op: [], langn: 0, tr: [{ n: 'Water Genasi Traits', d: 'Acid Resistance, Amphibious, Swim Speed 30 ft., Acid Splash cantrip, Create or Destroy Water at L3.' }] }
      ]
    },
    {
      n: 'Warforged', spd: 30, size: 'Medium', lang: ['Common'], langn: 2, sk: [], op: [], ab: {},
      sko: { n: 1 },
      tr: [
        { n: 'Constructed Resilience', d: 'Poison Resistance, Advantage vs Poisoned, immune to disease, no need to eat, drink, breathe, or sleep.' },
        { n: 'Integrated Protection', d: '+1 bonus to Armor Class; armor can be integrated directly into your body.' },
        { n: 'Sentry\u2019s Rest', d: 'Finish a Long Rest in 6 hours of motionless, aware inactivity.' },
        { n: 'Specialized Design', d: 'Gain proficiency in one skill and one tool of your choice.' }
      ],
      sub: []
    },
    {
      n: 'Harengon', spd: 30, size: 'Medium or Small', lang: ['Common'], langn: 2, sk: ['perception'], op: [], ab: {},
      tr: [
        { n: 'Hare-Trigger', d: 'Add your Proficiency Bonus to your Initiative rolls.' },
        { n: 'Leporine Senses', d: 'You have proficiency in Perception.' },
        { n: 'Lucky Footwork', d: 'As a Reaction when you fail a Dexterity saving throw, add 1d4 to the roll.' },
        { n: 'Rabbit Hop', d: 'As a Bonus Action, jump up to 5 \u00d7 Proficiency Bonus feet without provoking opportunity attacks (PB uses/LR).' }
      ],
      sub: []
    },
    /* v66: Batch 1 - Orc (2024 PHB core species) plus 2024-compatible entries for the other 10 Batch 1 races.
       No species ability bonuses in 2024. Short trait names and mechanics only. */
    {
      n: 'Aarakocra', spd: 30, mv: '30 ft., fly 30 ft.', size: 'Medium', lang: ['Common'], langn: 1, sk: [], op: [], ab: {},
      tr: [
        { n: 'Flight', d: 'You have a Fly Speed equal to your Speed. You can\u2019t use it while wearing medium or heavy armor.' },
        { n: 'Talons', d: 'Unarmed Strikes with your talons deal 1d6 + Strength modifier Slashing damage.' }
      ],
      sub: []
    },
    {
      n: 'Bugbear', spd: 30, size: 'Medium', lang: ['Common', 'Goblin'], langn: 0, sk: ['stealth'], op: [], ab: {},
      tr: [
        { n: 'Darkvision', d: 'You have Darkvision with a range of 60 feet.' },
        { n: 'Fey Ancestry', d: 'You have Advantage on saving throws to avoid or end the Charmed condition.' },
        { n: 'Long-Limbed', d: 'Your reach is 5 feet greater on your turn when you make a melee attack.' },
        { n: 'Powerful Build', d: 'You count as one size larger for carrying capacity and the weight you can push, drag, or lift.' },
        { n: 'Sneaky', d: 'You have proficiency in Stealth.' },
        { n: 'Surprise Attack', d: 'If you hit a creature with an attack on the first round of combat and it hasn\u2019t taken a turn yet, the hit deals an extra 2d6 damage (once per combat).' }
      ],
      sub: []
    },
    {
      n: 'Centaur', spd: 40, size: 'Medium', lang: ['Common', 'Sylvan'], langn: 0, sk: [], op: [], ab: {},
      sko: { n: 1, sk: ['animal_handling', 'medicine', 'nature', 'survival'] },
      tr: [
        { n: 'Creature Type', d: 'You are a Fey.' },
        { n: 'Charge', d: 'If you move at least 30 feet straight toward a target and hit it with a melee attack on the same turn, you can make a Hooves attack as a Bonus Action.' },
        { n: 'Hooves', d: 'Unarmed Strikes with your hooves deal 1d6 + Strength modifier Bludgeoning damage.' },
        { n: 'Equine Build', d: 'You count as one size larger for carrying capacity. Climbing that needs hands and feet costs 4 extra feet per foot.' },
        { n: 'Natural Affinity', d: 'You have proficiency in one of Animal Handling, Medicine, Nature, or Survival.' }
      ],
      sub: []
    },
    {
      n: 'Changeling', spd: 30, size: 'Medium', lang: ['Common'], langn: 1, sk: [], op: [], ab: {},
      sko: { n: 2, sk: ['deception', 'insight', 'intimidation', 'persuasion'] },
      tr: [
        { n: 'Creature Type', d: 'You are a Fey.' },
        { n: 'Shapechanger', d: 'As an action, change your appearance and voice, including height and weight within your size. You stay in the new form until you revert as an action or die.' },
        { n: 'Changeling Instincts', d: 'You have proficiency in two of Deception, Insight, Intimidation, or Persuasion.' }
      ],
      sub: []
    },
    {
      n: 'Deep Gnome', spd: 30, size: 'Small', lang: ['Common', 'Gnomish', 'Undercommon'], langn: 0, sk: [], op: [], ab: {},
      tr: [
        { n: 'Darkvision', d: 'You have Darkvision with a range of 120 feet.' },
        { n: 'Gnomish Magic Resistance', d: 'You have Advantage on Intelligence, Wisdom, and Charisma saving throws against magic.' },
        { n: 'Svirfneblin Camouflage', d: 'You have Advantage on Dexterity (Stealth) checks to hide in rocky terrain.' }
      ],
      sub: []
    },
    {
      n: 'Duergar', spd: 30, size: 'Medium', lang: ['Common', 'Dwarvish', 'Undercommon'], langn: 0, sk: [], op: [], ab: {},
      tr: [
        { n: 'Darkvision', d: 'You have Darkvision with a range of 120 feet.' },
        { n: 'Dwarven Resilience', d: 'You have Resistance to Poison damage and Advantage on saving throws to avoid or end the Poisoned condition.' },
        { n: 'Duergar Magic', d: 'From level 3, Enlarge/Reduce on yourself; from level 5, Invisibility on yourself. Each once per Long Rest (or with spell slots). Intelligence is the spellcasting ability.' },
        { n: 'Psionic Fortitude', d: 'You have Advantage on saving throws to avoid or end the Charmed or Stunned condition.' }
      ],
      sub: []
    },
    {
      n: 'Eladrin', spd: 30, size: 'Medium', lang: ['Common', 'Elvish'], langn: 0, sk: [], op: [], ab: {},
      sko: { n: 1, sk: ['insight', 'perception', 'survival'] },
      tr: [
        { n: 'Creature Type', d: 'You are a Fey.' },
        { n: 'Darkvision', d: 'You have Darkvision with a range of 60 feet.' },
        { n: 'Fey Ancestry', d: 'You have Advantage on saving throws to avoid or end the Charmed condition.' },
        { n: 'Keen Senses', d: 'You have proficiency in Insight, Perception, or Survival.' },
        { n: 'Trance', d: 'You don\u2019t need to sleep, and you finish a Long Rest in 4 hours of meditation.' },
        { n: 'Fey Step', d: 'As a Bonus Action, teleport up to 30 feet to an unoccupied space you can see (Proficiency Bonus uses per Long Rest). Your season adds an effect from level 3.' }
      ],
      sub: [
        { n: 'Autumn Eladrin', ab: {}, sk: [], op: [], langn: 0, tr: [{ n: 'Fey Step (Autumn)', d: 'From level 3, right after Fey Step, up to two creatures you can see within 10 feet make a Wisdom save or be Charmed for 1 minute.' }] },
        { n: 'Winter Eladrin', ab: {}, sk: [], op: [], langn: 0, tr: [{ n: 'Fey Step (Winter)', d: 'From level 3, one creature within 5 feet before you teleport makes a Wisdom save or be Frightened until the end of your next turn.' }] },
        { n: 'Spring Eladrin', ab: {}, sk: [], op: [], langn: 0, tr: [{ n: 'Fey Step (Spring)', d: 'From level 3, you can touch a willing creature within 5 feet and teleport it instead of yourself.' }] },
        { n: 'Summer Eladrin', ab: {}, sk: [], op: [], langn: 0, tr: [{ n: 'Fey Step (Summer)', d: 'From level 3, right after Fey Step, each creature of your choice within 5 feet takes Fire damage equal to your spellcasting modifier (minimum 1).' }] }
      ]
    },
    {
      n: 'Fairy', spd: 30, mv: '30 ft., fly 30 ft.', size: 'Small', lang: ['Common', 'Sylvan'], langn: 0, sk: [], op: [], ab: {},
      tr: [
        { n: 'Creature Type', d: 'You are a Fey.' },
        { n: 'Fairy Magic', d: 'You know Druidcraft. From level 3, Faerie Fire; from level 5, Enlarge/Reduce. Each once per Long Rest (or with spell slots). Choose Intelligence, Wisdom, or Charisma as the spellcasting ability.' },
        { n: 'Flight', d: 'You have a Fly Speed equal to your Speed. You can\u2019t use it while wearing medium or heavy armor.' }
      ],
      sub: []
    },
    {
      n: 'Hobgoblin', spd: 30, size: 'Medium', lang: ['Common', 'Goblin'], langn: 0, sk: [], op: [], ab: {},
      tr: [
        { n: 'Darkvision', d: 'You have Darkvision with a range of 60 feet.' },
        { n: 'Fey Ancestry', d: 'You have Advantage on saving throws to avoid or end the Charmed condition.' },
        { n: 'Fey Gift', d: 'When you take the Help action, you and the helped creature gain a small bonus (such as temporary HP or extra movement). Proficiency Bonus uses per Long Rest.' },
        { n: 'Fortune from the Many', d: 'If you miss an attack or fail a check or save, add a bonus equal to allies you can see within 30 feet (maximum +3). Proficiency Bonus uses per Long Rest.' }
      ],
      sub: []
    },
    {
      n: 'Lizardfolk', spd: 30, mv: '30 ft., swim 30 ft.', size: 'Medium', lang: ['Common', 'Draconic'], langn: 0, sk: [], op: [], ab: {},
      sko: { n: 2, sk: ['animal_handling', 'nature', 'perception', 'stealth', 'survival'] },
      tr: [
        { n: 'Bite', d: 'Unarmed Strikes with your bite deal 1d6 + Strength modifier Piercing damage.' },
        { n: 'Hold Breath', d: 'You can hold your breath for up to 15 minutes.' },
        { n: 'Natural Armor', d: 'When you aren\u2019t wearing armor, your base AC is 13 + your Dexterity modifier. You can use a shield and still gain this benefit.' },
        { n: 'Hungry Jaws', d: 'As a Bonus Action, make a Bite attack. On a hit, gain Temporary Hit Points equal to your Proficiency Bonus. Proficiency Bonus uses per Long Rest.' },
        { n: 'Nature\u2019s Intuition', d: 'You have proficiency in two of Animal Handling, Nature, Perception, Stealth, or Survival.' }
      ],
      sub: []
    },
    {
      n: 'Orc', spd: 30, size: 'Medium', lang: ['Common', 'Orc'], langn: 0, sk: [], op: [], ab: {},
      tr: [
        { n: 'Adrenaline Rush', d: 'As a Bonus Action, take the Dash action and gain Temporary Hit Points equal to your Proficiency Bonus. Proficiency Bonus uses per Short or Long Rest.' },
        { n: 'Darkvision', d: 'You have Darkvision with a range of 120 feet.' },
        { n: 'Relentless Endurance', d: 'When you are reduced to 0 Hit Points but not killed outright, drop to 1 Hit Point instead. Once per Long Rest.' },
        { n: 'Powerful Build', d: 'You have Advantage on saving throws to end the Grappled condition, and you count as one size larger for carrying capacity and the weight you can push, drag, or lift.' }
      ],
      sub: []
    },
    /* v69: Batch 2 - 2024-compatible species entries for 10 more 2014-era races.
       No species ability bonuses in 2024. Short trait names and mechanics only. */
    {
      n: "Githyanki", spd: 30, size: "Medium", lang: ["Common"], langn: 1, sk: [], op: [], ab: {},
      tr: [
        {"n": "Astral Knowledge", "d": "After a Long Rest, gain proficiency in one skill or tool of your choice, until your next Long Rest."},
        {"n": "Githyanki Psionics", "d": "You know Mage Hand (invisible). From level 3, Jump; from level 5, Misty Step. Each once per Long Rest (or with spell slots). Choose Intelligence, Wisdom, or Charisma as the spellcasting ability."},
        {"n": "Psychic Resilience", "d": "You have Resistance to Psychic damage."},
      ],
      sub: []
    },
    {
      n: "Githzerai", spd: 30, size: "Medium", lang: ["Common"], langn: 0, sk: [], op: [], ab: {},
      tr: [
        {"n": "Mental Discipline", "d": "You have Resistance to Psychic damage, and Advantage on saving throws to avoid or end the Charmed or Frightened condition."},
        {"n": "Githzerai Psionics", "d": "You know Mage Hand (invisible). From level 3, Shield; from level 5, Detect Thoughts. Each once per Long Rest (or with spell slots). Choose Intelligence, Wisdom, or Charisma as the spellcasting ability."},
      ],
      sub: []
    },
    {
      n: "Minotaur", spd: 30, size: "Medium", lang: ["Common"], langn: 1, sk: [], op: [], ab: {},
      tr: [
        {"n": "Horns", "d": "Unarmed Strikes with your horns deal 1d6 + Strength modifier Piercing damage."},
        {"n": "Goring Rush", "d": "Right after you take the Dash action on your turn, you can make a Horns attack as a Bonus Action."},
        {"n": "Hammering Horns", "d": "Right after you hit a creature with a melee attack on your turn, you can use a Bonus Action to push it with your horns (Strength save)."},
      ],
      sub: []
    },
    {
      n: "Satyr", spd: 35, size: "Medium", lang: ["Common", "Sylvan"], langn: 0, sk: ["performance", "persuasion"], op: [], ab: {},
      tr: [
        {"n": "Creature Type", "d": "You are a Fey."},
        {"n": "Ram", "d": "Unarmed Strikes with your ram horns deal 1d4 + Strength modifier Bludgeoning damage."},
        {"n": "Magic Resistance", "d": "You have Advantage on saving throws against spells and other magical effects."},
        {"n": "Mirthful Leaps", "d": "When you make a Long or High Jump, add 1d8 to the distance."},
        {"n": "Reveler", "d": "You have proficiency in Performance, Persuasion, and one musical instrument."},
      ],
      sub: []
    },
    {
      n: "Shadar-kai", spd: 30, size: "Medium", lang: ["Common", "Elvish"], langn: 0, sk: [], op: [], ab: {},
      sko: {"n": 1, "sk": ["insight", "perception", "survival"]},
      tr: [
        {"n": "Creature Type", "d": "You are a Humanoid."},
        {"n": "Darkvision", "d": "You have Darkvision with a range of 60 feet."},
        {"n": "Fey Ancestry", "d": "You have Advantage on saving throws to avoid or end the Charmed condition."},
        {"n": "Keen Senses", "d": "You have proficiency in Insight, Perception, or Survival."},
        {"n": "Trance", "d": "You don’t need to sleep, and you finish a Long Rest in 4 hours of meditation."},
        {"n": "Necrotic Resistance", "d": "You have Resistance to Necrotic damage."},
        {"n": "Blessing of the Raven Queen", "d": "As a Bonus Action, teleport up to 30 feet to an unoccupied space you can see (Proficiency Bonus uses per Long Rest). From level 3, you also have Resistance to all damage until the start of your next turn."},
      ],
      sub: []
    },
    {
      n: "Shifter", spd: 30, size: "Medium", lang: ["Common"], langn: 0, sk: [], op: [], ab: {},
      sko: {"n": 1, "sk": ["acrobatics", "athletics", "intimidation", "survival"]},
      tr: [
        {"n": "Darkvision", "d": "You have Darkvision with a range of 60 feet."},
        {"n": "Bestial Instincts", "d": "You have proficiency in one of Acrobatics, Athletics, Intimidation, or Survival."},
        {"n": "Shifting", "d": "As a Bonus Action, shift for 1 minute: gain Temporary Hit Points equal to twice your Proficiency Bonus, plus your form’s benefit. Proficiency Bonus uses per Long Rest."},
      ],
      sub: [
        {"n": "Beasthide Shifter", "ab": {}, "sk": [], "op": [], "langn": 0, "tr": [{"n": "Shifting (Beasthide)", "d": "While shifted, gain 1d6 extra Temporary Hit Points and +1 AC."}]},
        {"n": "Longtooth Shifter", "ab": {}, "sk": [], "op": [], "langn": 0, "tr": [{"n": "Shifting (Longtooth)", "d": "While shifted, you can use a Bonus Action to bite: 1d6 + Strength modifier Piercing damage."}]},
        {"n": "Swiftstride Shifter", "ab": {}, "sk": [], "op": [], "langn": 0, "tr": [{"n": "Swiftstride", "d": "Your Speed increases by 5 feet."}, {"n": "Shifting (Swiftstride)", "d": "While shifted, as a Reaction when a creature ends its turn within 5 feet of you, move up to 10 feet without provoking Opportunity Attacks."}]},
        {"n": "Wildhunt Shifter", "ab": {}, "sk": [], "op": [], "langn": 0, "tr": [{"n": "Shifting (Wildhunt)", "d": "While shifted, you have Advantage on Wisdom checks, and no creature within 30 feet can make an attack roll with Advantage against you unless you are Incapacitated."}]},
      ]
    },
    {
      n: "Triton", spd: 30, mv: "30 ft., swim 30 ft.", size: "Medium", lang: ["Common", "Primordial"], langn: 0, sk: [], op: [], ab: {},
      tr: [
        {"n": "Amphibious", "d": "You can breathe air and water."},
        {"n": "Control Air and Water", "d": "You can cast Fog Cloud. From level 3, Gust of Wind; from level 5, Wall of Water. Each once per Long Rest (or with spell slots). Choose Intelligence, Wisdom, or Charisma as the spellcasting ability."},
        {"n": "Darkvision", "d": "You have Darkvision with a range of 60 feet."},
        {"n": "Emissary of the Sea", "d": "You can communicate simple ideas with Beasts that can breathe water."},
        {"n": "Guardians of the Depths", "d": "You have Resistance to Cold damage."},
      ],
      sub: []
    },
    {
      n: "Yuan-ti", spd: 30, size: "Medium", lang: ["Common"], langn: 1, sk: [], op: [], ab: {},
      tr: [
        {"n": "Darkvision", "d": "You have Darkvision with a range of 60 feet."},
        {"n": "Magic Resistance", "d": "You have Advantage on saving throws against spells and other magical effects."},
        {"n": "Poison Resilience", "d": "You have Advantage on saving throws to avoid or end the Poisoned condition, and Resistance to Poison damage."},
        {"n": "Serpentine Spellcasting", "d": "You know Poison Spray. You can cast Animal Friendship an unlimited number of times, but only targeting snakes. From level 3, Suggestion once per Long Rest. Choose Intelligence, Wisdom, or Charisma as the spellcasting ability."},
      ],
      sub: []
    },
    {
      n: "Leonin", spd: 35, size: "Medium", lang: ["Common"], langn: 1, sk: [], op: [], ab: {},
      sko: {"n": 1, "sk": ["athletics", "intimidation", "perception", "survival"]},
      tr: [
        {"n": "Darkvision", "d": "You have Darkvision with a range of 60 feet."},
        {"n": "Claws", "d": "Unarmed Strikes with your claws deal 1d4 + Strength modifier Slashing damage."},
        {"n": "Daunting Roar", "d": "As a Bonus Action, creatures of your choice within 10 feet that can hear you make a Wisdom save or be Frightened until the end of your next turn. Proficiency Bonus uses per Long Rest."},
        {"n": "Hunter’s Instincts", "d": "You have proficiency in one of Athletics, Intimidation, Perception, or Survival."},
      ],
      sub: []
    },
    {
      n: "Owlin", spd: 30, mv: "30 ft., fly 30 ft.", size: "Medium", lang: ["Common"], langn: 1, sk: ["stealth"], op: [], ab: {},
      tr: [
        {"n": "Darkvision", "d": "You have Darkvision with a range of 120 feet."},
        {"n": "Flight", "d": "You have a Fly Speed equal to your Speed. You can’t use it while wearing medium or heavy armor."},
        {"n": "Silent Feathers", "d": "You have proficiency in Stealth."},
      ],
      sub: []
    },
    /* v79: Batch 3 - 2024-compatible species entries for 13 more 2014-era races.
       No species ability bonuses in 2024. Short trait names and mechanics only. */
    {
      n: "Loxodon", spd: 30, size: "Medium", lang: ["Common", "Loxodon"], langn: 0, sk: [], op: [], ab: {},
      tr: [
        {"n": "Powerful Build", "d": "You count as one size larger for carrying capacity and the weight you can push, drag, or lift."},
        {"n": "Loxodon Serenity", "d": "You have Advantage on saving throws to avoid or end the Charmed or Frightened condition."},
        {"n": "Natural Armor", "d": "While you aren't wearing armor, your AC is 12 + your Constitution modifier. You can use a shield and still gain this benefit."},
        {"n": "Trunk", "d": "Your trunk has a reach of 5 feet and can lift up to 5 times your Strength score in pounds. It can lift, drop, hold, push, or pull, open or close a door or container, grapple a creature, or make an Unarmed Strike (1d6 + Strength modifier Bludgeoning)."},
        {"n": "Keen Smell", "d": "You have Advantage on Wisdom (Perception), Wisdom (Survival), and Intelligence (Investigation) checks that rely on smell."},
      ],
      sub: []
    },
    {
      n: "Kalashtar", spd: 30, size: "Medium", lang: ["Common", "Quori"], langn: 1, sk: [], op: [], ab: {},
      tr: [
        {"n": "Dual Mind", "d": "You have Advantage on Wisdom saving throws."},
        {"n": "Mental Discipline", "d": "You have Resistance to Psychic damage."},
        {"n": "Mind Link", "d": "As an action, speak telepathically with one creature you can see within 60 feet (or 10 feet times your level, if higher) for up to 1 hour. Once per Long Rest, or again after 1 hour of meditation."},
        {"n": "Severed from Dreams", "d": "You sleep but don't dream, and magic can't put you to sleep or contact you through dreams."},
      ],
      sub: []
    },
    {
      n: "Vedalken", spd: 30, size: "Medium", lang: ["Common", "Vedalken"], langn: 1, sk: [], op: [], ab: {},
      sko: {"n": 1},
      tr: [
        {"n": "Vedalken Dispassion", "d": "You have Advantage on Intelligence, Wisdom, and Charisma saving throws."},
        {"n": "Tireless Precision", "d": "You have proficiency in one skill and one tool of your choice, and you add 1d4 to ability checks with either."},
        {"n": "Partially Amphibious", "d": "You can breathe air and water, but must submerge yourself for at least 1 minute once a day to avoid suffocating."},
      ],
      sub: []
    },
    {
      n: "Simic Hybrid", spd: 30, size: "Medium", lang: ["Common"], langn: 1, sk: [], op: [], ab: {},
      tr: [
        {"n": "Darkvision", "d": "You have Darkvision with a range of 60 feet."},
        {"n": "Animal Enhancement (Level 1)", "d": "Choose one: Manta Glide (glide while falling, no falling damage from up to 100 feet), Nimble Climber (Climb Speed equal to your Speed), or Underwater Adaptation (Swim Speed equal to your Speed, and you can breathe air and water)."},
        {"n": "Animal Enhancement (Level 5)", "d": "At level 5, choose one more: Grappling Appendages (Unarmed Strikes for 1d6 + Strength modifier Bludgeoning that can grapple), Carapace (+1 AC unless wearing heavy armor), or Acid Spit (Bonus Action ranged acid attack, Constitution modifier uses per Long Rest)."},
      ],
      sub: []
    },
    {
      n: "Kender", spd: 30, size: "Small", lang: ["Common"], langn: 1, sk: [], op: [], ab: {},
      sko: {"n": 1, "sk": ["insight", "investigation", "sleight_of_hand", "stealth", "survival"]},
      tr: [
        {"n": "Fearless", "d": "You have Advantage on saving throws to avoid or end the Frightened condition on yourself."},
        {"n": "Kender Aptitude", "d": "You have proficiency in one skill of your choice: Insight, Investigation, Sleight of Hand, Stealth, or Survival."},
        {"n": "Taunt", "d": "As a Bonus Action, one creature within 60 feet that can hear and understand you makes a Wisdom save or has Disadvantage on attack rolls against targets other than you until the start of your next turn. Proficiency Bonus uses per Long Rest."},
      ],
      sub: []
    },
    {
      n: "Grung", spd: 25, mv: "25 ft., climb 25 ft.", size: "Small", lang: ["Grung"], langn: 0, sk: ["perception"], op: [], ab: {},
      tr: [
        {"n": "Arboreal Alertness", "d": "You have proficiency in Perception."},
        {"n": "Amphibious", "d": "You can breathe air and water."},
        {"n": "Poison Immunity", "d": "You have Immunity to Poison damage and the Poisoned condition."},
        {"n": "Poisonous Skin", "d": "A creature that touches you or hits you with a melee attack while grappling you makes a DC 12 Constitution save or has the Poisoned condition for 1 minute. You can apply your poison to a weapon or ammunition."},
        {"n": "Standing Leap", "d": "Your Long Jump is up to 25 feet and your High Jump up to 15 feet, with or without a running start."},
        {"n": "Water Dependency", "d": "If you don't immerse yourself in water for at least 1 hour during a day, you gain 1 Exhaustion level at the end of the day."},
      ],
      sub: []
    },
    {
      n: "Locathah", spd: 30, mv: "30 ft., swim 30 ft.", size: "Medium", lang: ["Aquan", "Common"], langn: 0, sk: ["athletics", "perception"], op: [], ab: {},
      tr: [
        {"n": "Natural Armor", "d": "While you aren't wearing armor, your AC is 12 + your Dexterity modifier. You can use a shield and still gain this benefit."},
        {"n": "Observant & Athletic", "d": "You have proficiency in Athletics and Perception."},
        {"n": "Leviathan Will", "d": "You have Advantage on saving throws to avoid or end the Charmed, Frightened, Paralyzed, Poisoned, Stunned, or Unconscious condition."},
        {"n": "Limited Amphibiousness", "d": "You can breathe air and water, but must be submerged at least once every 4 hours to avoid suffocating."},
      ],
      sub: []
    },
    {
      n: "Astral Elf", spd: 30, size: "Medium", lang: ["Common"], langn: 1, sk: ["perception"], op: [], ab: {},
      tr: [
        {"n": "Darkvision", "d": "You have Darkvision with a range of 60 feet."},
        {"n": "Astral Fire", "d": "You know one cantrip of your choice: Dancing Lights, Light, or Sacred Flame. Choose Intelligence, Wisdom, or Charisma as the spellcasting ability."},
        {"n": "Fey Ancestry", "d": "You have Advantage on saving throws to avoid or end the Charmed condition, and magic can't put you to sleep."},
        {"n": "Keen Senses", "d": "You have proficiency in Perception."},
        {"n": "Starlight Step", "d": "As a Bonus Action, teleport up to 30 feet to an unoccupied space you can see. Proficiency Bonus uses per Long Rest."},
        {"n": "Astral Trance", "d": "You don't need to sleep and finish a Long Rest in 4 hours of trance. After each trance, gain proficiency in two skills or tools of your choice until your next trance."},
      ],
      sub: []
    },
    {
      n: "Autognome", spd: 30, size: "Small", lang: ["Common"], langn: 1, sk: [], op: [], ab: {},
      tr: [
        {"n": "Armored Casing", "d": "While you aren't wearing armor, your AC is 13 + your Dexterity modifier. You can use a shield and still gain this benefit."},
        {"n": "Built for Success", "d": "Add 1d4 to one attack roll, ability check, or saving throw you make, after seeing the roll. Proficiency Bonus uses per Long Rest."},
        {"n": "Healing Machine", "d": "If Mending is cast on you, you can spend a Hit Point Die, roll it, and regain that many Hit Points plus your Constitution modifier."},
        {"n": "Mechanical Nature", "d": "You are a Construct. You have Resistance to Poison damage and Immunity to disease, Advantage on saves to avoid or end the Paralyzed or Poisoned condition, and you don't need to eat, drink, or breathe."},
        {"n": "Sentry's Rest", "d": "During a Long Rest you spend at least 6 hours inactive but conscious, instead of sleeping."},
        {"n": "Specialized Design", "d": "You have proficiency with two tools of your choice; one can be a musical instrument."},
      ],
      sub: []
    },
    {
      n: "Giff", spd: 30, mv: "30 ft., swim 30 ft.", size: "Medium", lang: ["Common"], langn: 1, sk: [], op: ["Firearms"], ab: {},
      tr: [
        {"n": "Astral Spark", "d": "Once on each of your turns when you hit with a weapon attack, deal extra Force damage equal to your Proficiency Bonus."},
        {"n": "Firearms Mastery", "d": "You have proficiency with firearms and ignore their Loading property. Attacking at Long Range or within 5 feet of a hostile creature doesn't impose Disadvantage on your firearm attacks."},
        {"n": "Hippo Build", "d": "You have Advantage on Strength ability checks and Strength saving throws, and count as one size larger for carrying capacity and the weight you can push, drag, or lift."},
      ],
      sub: []
    },
    {
      n: "Hadozee", spd: 30, mv: "30 ft., climb 30 ft.", size: "Small or Medium", lang: ["Common"], langn: 1, sk: [], op: [], ab: {},
      tr: [
        {"n": "Dexterous Feet", "d": "As a Bonus Action, use your feet to manipulate an object, open or close a door or container, or pick up or set down a Tiny object."},
        {"n": "Glide", "d": "If you aren't Incapacitated or wearing heavy armor, you can glide: descend up to 100 feet per round without falling damage and move up to 2 feet horizontally per foot descended."},
        {"n": "Hadozee Dodge", "d": "When you take damage, use your Reaction to roll 1d6 and reduce the damage by the roll plus your Proficiency Bonus. Proficiency Bonus uses per Long Rest."},
      ],
      sub: []
    },
    {
      n: "Plasmoid", spd: 30, size: "Small or Medium", lang: ["Common"], langn: 1, sk: [], op: [], ab: {},
      tr: [
        {"n": "Darkvision", "d": "You have Darkvision with a range of 60 feet."},
        {"n": "Amorphous", "d": "You can squeeze through a space as narrow as 1 inch wide if you are wearing and carrying nothing, and you have Advantage on checks to start or escape a Grapple."},
        {"n": "Hold Breath", "d": "You can hold your breath for 1 hour."},
        {"n": "Natural Resilience", "d": "You have Resistance to Acid and Poison damage, and Advantage on saving throws to avoid or end the Poisoned condition."},
        {"n": "Shape Self", "d": "As an action, reshape your body to have a head, arms, legs, and hands and feet, or return to a limbless blob. You are an Ooze."},
      ],
      sub: []
    },
    {
      n: "Thri-kreen", spd: 30, size: "Small or Medium", lang: ["Common"], langn: 1, sk: [], op: [], ab: {},
      tr: [
        {"n": "Darkvision", "d": "You have Darkvision with a range of 60 feet."},
        {"n": "Chameleon Carapace", "d": "While you aren't wearing armor, your AC is 13 + your Dexterity modifier. You can use a shield and still gain this benefit. As an action, change your carapace color to gain Advantage on Dexterity (Stealth) checks to hide."},
        {"n": "Secondary Arms", "d": "You have two smaller secondary arms that can manipulate objects, open or close doors or containers, pick up or set down Tiny objects, or wield a Light weapon."},
        {"n": "Sleepless Revitalization", "d": "You don't need to sleep and magic can't put you to sleep. You stay conscious and alert for 6 hours during a Long Rest. You are a Monstrosity."},
        {"n": "Telepathy", "d": "You can speak telepathically to any creature you can see within 120 feet that understands a language."},
      ],
      sub: []
    },
  ];

  // 16 core 2024 backgrounds (SRD 5.2 / core 2024 structure)
  var BACKGROUNDS = [
    { n: 'Acolyte', ab: ['int', 'wis', 'cha'], feat: 'Magic Initiate (Cleric)', sk: ['insight', 'religion'], tools: ['Calligrapher\u2019s Supplies'], op: [], langn: 0, eq: ['Calligrapher\u2019s Supplies', 'Book (prayers)', 'Holy Symbol', 'Parchment (10 sheets)', 'Robe'], eqo: [], gold: 8 },
    { n: 'Artisan', ab: ['str', 'dex', 'int'], feat: 'Crafter', sk: ['investigation', 'persuasion'], tools: ['Artisan\u2019s Tools'], op: [], langn: 0, eq: ['Artisan\u2019s Tools', '2 \u00d7 Pouch', 'Traveler\u2019s Clothes'], eqo: [], gold: 32 },
    { n: 'Charlatan', ab: ['dex', 'con', 'cha'], feat: 'Skilled', sk: ['deception', 'sleight_of_hand'], tools: ['Forgery Kit'], op: [], langn: 0, eq: ['Forgery Kit', 'Costume', 'Fine Clothes'], eqo: [], gold: 15 },
    { n: 'Criminal', ab: ['dex', 'con', 'int'], feat: 'Alert', sk: ['sleight_of_hand', 'stealth'], tools: ['Thieves\u2019 Tools'], op: [], langn: 0, eq: ['2 \u00d7 Dagger', 'Thieves\u2019 Tools', 'Crowbar', '2 \u00d7 Pouch', 'Traveler\u2019s Clothes'], eqo: [], gold: 16 },
    { n: 'Entertainer', ab: ['str', 'dex', 'cha'], feat: 'Musician', sk: ['acrobatics', 'performance'], tools: ['Musical Instrument'], op: [], langn: 0, eq: ['Musical Instrument', '2 \u00d7 Costume', 'Mirror', 'Perfume', 'Traveler\u2019s Clothes'], eqo: [], gold: 11 },
    { n: 'Farmer', ab: ['str', 'con', 'wis'], feat: 'Tough', sk: ['animal_handling', 'nature'], tools: ['Carpenter\u2019s Tools'], op: [], langn: 0, eq: ['Sickle', 'Carpenter\u2019s Tools', 'Healer\u2019s Kit', 'Iron Pot', 'Shovel', 'Traveler\u2019s Clothes'], eqo: [], gold: 30 },
    { n: 'Guard', ab: ['str', 'int', 'wis'], feat: 'Alert', sk: ['athletics', 'perception'], tools: ['Gaming Set'], op: [], langn: 0, eq: ['Spear', 'Light Crossbow', '20 \u00d7 Bolts', 'Gaming Set', 'Hooded Lantern', 'Manacles', 'Quiver', 'Traveler\u2019s Clothes'], eqo: [], gold: 12 },
    { n: 'Guide', ab: ['dex', 'con', 'wis'], feat: 'Magic Initiate (Druid)', sk: ['stealth', 'survival'], tools: ['Cartographer\u2019s Tools'], op: [], langn: 0, eq: ['Shortbow', '20 \u00d7 Arrows', 'Cartographer\u2019s Tools', 'Bedroll', 'Quiver', 'Tent', 'Traveler\u2019s Clothes'], eqo: [], gold: 3 },
    { n: 'Hermit', ab: ['con', 'wis', 'cha'], feat: 'Healer', sk: ['medicine', 'religion'], tools: ['Herbalism Kit'], op: [], langn: 0, eq: ['Quarterstaff', 'Herbalism Kit', 'Bedroll', 'Book (philosophy)', 'Lamp', 'Oil (3 flasks)', 'Traveler\u2019s Clothes'], eqo: [], gold: 16 },
    { n: 'Merchant', ab: ['con', 'int', 'cha'], feat: 'Lucky', sk: ['animal_handling', 'persuasion'], tools: ['Navigator\u2019s Tools'], op: [], langn: 0, eq: ['Navigator\u2019s Tools', '2 \u00d7 Pouch', 'Traveler\u2019s Clothes'], eqo: [], gold: 22 },
    { n: 'Noble', ab: ['str', 'int', 'cha'], feat: 'Skilled', sk: ['history', 'persuasion'], tools: ['Gaming Set'], op: [], langn: 0, eq: ['Gaming Set', 'Fine Clothes', 'Perfume'], eqo: [], gold: 29 },
    { n: 'Sage', ab: ['con', 'int', 'wis'], feat: 'Magic Initiate (Wizard)', sk: ['arcana', 'history'], tools: ['Calligrapher\u2019s Supplies'], op: [], langn: 0, eq: ['Quarterstaff', 'Calligrapher\u2019s Supplies', 'Book (history)', 'Parchment (8 sheets)', 'Robe'], eqo: [], gold: 8 },
    { n: 'Sailor', ab: ['str', 'dex', 'wis'], feat: 'Tavern Brawler', sk: ['acrobatics', 'perception'], tools: ['Navigator\u2019s Tools'], op: [], langn: 0, eq: ['Dagger', 'Navigator\u2019s Tools', 'Rope', 'Traveler\u2019s Clothes'], eqo: [], gold: 20 },
    { n: 'Scribe', ab: ['dex', 'int', 'wis'], feat: 'Skilled', sk: ['investigation', 'perception'], tools: ['Calligrapher\u2019s Supplies'], op: [], langn: 0, eq: ['Calligrapher\u2019s Supplies', 'Fine Clothes', 'Lamp', 'Oil (3 flasks)', 'Parchment (12 sheets)'], eqo: [], gold: 23 },
    { n: 'Soldier', ab: ['str', 'dex', 'con'], feat: 'Savage Attacker', sk: ['athletics', 'intimidation'], tools: ['Gaming Set'], op: [], langn: 0, eq: ['Spear', 'Shortbow', '20 \u00d7 Arrows', 'Gaming Set', 'Healer\u2019s Kit', 'Quiver', 'Traveler\u2019s Clothes'], eqo: [], gold: 14 },
    { n: 'Wayfarer', ab: ['dex', 'wis', 'cha'], feat: 'Lucky', sk: ['insight', 'stealth'], tools: ['Thieves\u2019 Tools'], op: [], langn: 0, eq: ['2 \u00d7 Dagger', 'Thieves\u2019 Tools', 'Gaming Set', 'Bedroll', '2 \u00d7 Pouch', 'Traveler\u2019s Clothes'], eqo: [], gold: 16 }
  ];

  // Weapon Mastery properties (2024 SRD 5.2)
  var MASTERY_PROPS = {
    'Cleave': 'When you hit a creature with a melee attack, make a second attack roll against a different creature within 5 ft. of it (weapon damage without ability modifier, 1/turn).',
    'Graze': 'If your attack roll misses, still deal damage equal to the ability modifier you used for the attack.',
    'Nick': 'Make the extra attack of the Light property as part of the Attack action instead of as a Bonus Action (1/turn).',
    'Push': 'If you hit a Large or smaller creature, push it up to 10 feet straight away from you.',
    'Sap': 'If you hit a creature, it has Disadvantage on its next attack roll before the start of your next turn.',
    'Slow': 'If you hit a creature and deal damage, reduce its Speed by 10 feet until the start of your next turn.',
    'Topple': 'If you hit a creature, force a Constitution save (DC 8 + ability mod + PB) or knock it Prone.',
    'Vex': 'If you hit a creature and deal damage, you have Advantage on your next attack roll against it before the end of your next turn.'
  };

  var WEAPON_MASTERIES = {
    'Battleaxe': 'Topple',
    'Club': 'Slow',
    'Dagger': 'Nick',
    'Dart': 'Vex',
    'Flail': 'Sap',
    'Glaive': 'Graze',
    'Greataxe': 'Cleave',
    'Greatclub': 'Push',
    'Greatsword': 'Graze',
    'Halberd': 'Cleave',
    'Hand Crossbow': 'Vex',
    'Handaxe': 'Vex',
    'Heavy Crossbow': 'Push',
    'Javelin': 'Slow',
    'Lance': 'Topple',
    'Light Crossbow': 'Slow',
    'Light Hammer': 'Nick',
    'Longbow': 'Slow',
    'Longsword': 'Sap',
    'Mace': 'Sap',
    'Maul': 'Topple',
    'Morningstar': 'Sap',
    'Pike': 'Push',
    'Quarterstaff': 'Topple',
    'Rapier': 'Vex',
    'Scimitar': 'Nick',
    'Shortbow': 'Vex',
    'Shortsword': 'Vex',
    'Sickle': 'Nick',
    'Sling': 'Slow',
    'Spear': 'Sap',
    'Trident': 'Topple',
    'War Pick': 'Sap',
    'Warhammer': 'Push',
    'Whip': 'Slow'
  };

  var MASTERY_COUNT = {
    'Barbarian': 2,
    'Fighter': 3,
    'Paladin': 2,
    'Ranger': 2,
    'Rogue': 2
  };

  var MASTERY_DEFAULTS = {
    'Barbarian': ['Greataxe', 'Handaxe'],
    'Fighter': ['Longsword', 'Longbow', 'Greatsword'],
    'Paladin': ['Longsword', 'Javelin'],
    'Ranger': ['Longbow', 'Shortsword'],
    'Rogue': ['Shortsword', 'Dagger']
  };

  // Concise 2024 SRD 5.2 class feature table (levels 1-20) and Level-3 subclass gating.
  var FEATURES = {
    'rage-24': { n: 'Rage', d: 'Enter a Rage as a Bonus Action for resistance to bludgeoning, piercing, and slashing damage, bonus melee damage, and Advantage on Strength checks/saves (can maintain up to 10 min).' },
    'unarmored-barb-24': { n: 'Unarmored Defense', d: 'While not wearing armor, your AC equals 10 + Dexterity modifier + Constitution modifier (you may use a Shield).' },
    'weapon-mastery-24': { n: 'Weapon Mastery', d: 'Use the Mastery properties of your chosen weapons (swappable after a Long Rest).' },
    'danger-sense-24': { n: 'Danger Sense', d: 'Advantage on Dexterity saving throws unless you have the Incapacitated condition.' },
    'reckless-attack-24': { n: 'Reckless Attack', d: 'Gain Advantage on Strength melee attacks until your next turn; attacks against you also have Advantage.' },
    'primal-knowledge-24': { n: 'Primal Knowledge', d: 'Gain another Barbarian skill proficiency; while Raging, you can use Strength for Acrobatics, Intimidation, Perception, Stealth, or Survival.' },
    'subclass-24': { n: 'Subclass', d: 'Choose your class subclass at level 3 and gain its level 3 features.' },
    'asi-24': { n: 'Ability Score Improvement', d: 'Increase one ability score by 2, two scores by 1 each (max 20), or take a General Feat.' },
    'extra-attack-24': { n: 'Extra Attack', d: 'Attack twice instead of once whenever you take the Attack action on your turn.' },
    'fast-movement-24': { n: 'Fast Movement', d: 'Your Speed increases by 10 feet while you aren\u2019t wearing Heavy armor.' },
    'feral-instinct-24': { n: 'Feral Instinct', d: 'You have Advantage on Initiative rolls.' },
    'instinctive-pounce-24': { n: 'Instinctive Pounce', d: 'Move up to half your Speed as part of the Bonus Action used to enter Rage.' },
    'brutal-strike-24': { n: 'Brutal Strike', d: 'Forgo Advantage from Reckless Attack on one Strength attack to deal +1d10 damage and apply Forceful Blow or Hamstring Blow.' },
    'relentless-rage-24': { n: 'Relentless Rage', d: 'When reduced to 0 HP while Raging, make a DC 10 Con save to drop to HP equal to twice your Barbarian level instead.' },
    'persistent-rage-24': { n: 'Persistent Rage', d: 'Regain all expended uses of Rage when you roll Initiative (1/LR), and Rage lasts 10 minutes without needing upkeep.' },
    'indomitable-might-24': { n: 'Indomitable Might', d: 'If your total for a Strength check or Strength saving throw is less than your Strength score, use your Strength score instead.' },
    'epic-boon-24': { n: 'Epic Boon', d: 'Gain an Epic Boon feat or another feat of your choice.' },
    'primal-champion-24': { n: 'Primal Champion', d: 'Your Strength and Constitution scores increase by 4, to a maximum of 25.' },

    'bardic-insp-24': { n: 'Bardic Inspiration', d: 'As a Bonus Action, grant an ally within 60 ft. an Inspiration die (d6, scaling to d8/d10/d12) to add to a failed d20 Test within 1 hour.' },
    'spellcasting-24': { n: 'Spellcasting', d: 'Prepare and cast spells from your class spell list using your spell slots.' },
    'expertise-24': { n: 'Expertise', d: 'Double your Proficiency Bonus for two chosen skill proficiencies.' },
    'jack-of-all-24': { n: 'Jack of All Trades', d: 'Add half your Proficiency Bonus (rounded down) to any ability check without proficiency.' },
    'font-of-insp-24': { n: 'Font of Inspiration', d: 'Regain all expended Bardic Inspiration uses on a Short or Long Rest, or expend a spell slot to regain one.' },
    'countercharm-24': { n: 'Countercharm', d: 'As a Reaction when you or an ally within 30 ft. fails a save vs Charmed or Frightened, reroll the save with Advantage.' },
    'magical-secrets-24': { n: 'Magical Secrets', d: 'Whenever you prepare Bard spells, you can also choose spells from the Cleric, Druid, and Wizard lists.' },
    'superior-insp-24': { n: 'Superior Inspiration', d: 'When you roll Initiative with fewer than 2 Bardic Inspiration uses, regain uses until you have 2.' },
    'words-of-creation-24': { n: 'Words of Creation', d: 'Always have Power Word Heal and Power Word Kill prepared, and can target a second creature within 10 ft.' },

    'divine-order-24': { n: 'Divine Order', d: 'Choose Protector (Martial weapons + Heavy armor) or Thaumaturge (+1 Cleric cantrip and +Wis bonus to Arcana & Religion).' },
    'channel-divinity-24': { n: 'Channel Divinity', d: 'Channel divine energy for Divine Spark (heal or deal 1d8 + Wis radiant/necrotic) or Turn Undead (2 uses, regain 1 on SR / all on LR).' },
    'sear-undead-24': { n: 'Sear Undead', d: 'When you use Turn Undead, each undead that fails its save also takes Radiant damage equal to your Wisdom modifier in d8s.' },
    'blessed-strikes-24': { n: 'Blessed Strikes', d: 'Choose Divine Strike (+1d8 radiant/necrotic once per turn on weapon hit) or Potent Spellcasting (+Wis to Cleric cantrip damage).' },
    'divine-intervention-24': { n: 'Divine Intervention', d: 'Cast any Cleric spell of level 5 or lower (no material components, not a Reaction) as a Magic action once per Long Rest.' },
    'greater-divine-int-24': { n: 'Greater Divine Intervention', d: 'You can choose Wish with Divine Intervention (if so, wait 2d4 Long Rests before using it again).' },

    'druidic-24': { n: 'Druidic', d: 'You know Druidic and always have Speak with Animals prepared.' },
    'primal-order-24': { n: 'Primal Order', d: 'Choose Magician (+1 Druid cantrip and +Wis to Arcana & Nature) or Warden (Martial weapons + Medium armor).' },
    'wild-shape-24': { n: 'Wild Shape', d: 'Transform into a known Beast form as a Bonus Action (2 uses; retain your HP and gain Temporary HP equal to Druid level).' },
    'wild-companion-24': { n: 'Wild Companion', d: 'Expend a spell slot or Wild Shape use to cast Find Familiar as a Magic action without material components.' },
    'wild-resurgence-24': { n: 'Wild Resurgence', d: 'Expend a spell slot to regain a Wild Shape use, or expend a Wild Shape use to regain a Level 1 spell slot (1/LR).' },
    'elemental-fury-24': { n: 'Elemental Fury', d: 'Choose Potent Spellcasting (+Wis to Druid cantrip damage) or Primal Strike (+1d8 cold/fire/lightning/thunder once per turn on weapon/Beast hit).' },
    'beast-spells-24': { n: 'Beast Spells', d: 'You can cast Druid spells while in Wild Shape.' },
    'archdruid-24': { n: 'Archdruid', d: 'Regain a Wild Shape use on Initiative if you have none, convert Wild Shape uses to spell slots, and age 10\u00d7 slower.' },

    'fighting-style-24': { n: 'Fighting Style', d: 'Gain a Fighting Style feat of your choice (e.g., Archery, Defense, Dueling, Great Weapon Fighting, Protection, Two-Weapon Fighting).' },
    'second-wind-24': { n: 'Second Wind', d: 'As a Bonus Action, regain 1d10 + Fighter level HP (2 uses at L1, scaling up; regain 1 on SR / all on LR).' },
    'action-surge-24': { n: 'Action Surge', d: 'Take one additional action on your turn (cannot be the Magic action; 1 use per SR/LR, 2 at L17).' },
    'tactical-mind-24': { n: 'Tactical Mind', d: 'When you fail an ability check, expend a Second Wind use to roll 1d10 and add it to the check (if it still fails, the use isn\u2019t expended).' },
    'tactical-shift-24': { n: 'Tactical Shift', d: 'When you activate Second Wind, you can move up to half your Speed without provoking opportunity attacks.' },
    'indomitable-24': { n: 'Indomitable', d: 'Reroll a failed saving throw with a bonus equal to your Fighter level (1/LR, 2 at L13, 3 at L17).' },
    'tactical-master-24': { n: 'Tactical Master', d: 'When you attack with a weapon you have Mastery with, you can replace its Mastery property with Push, Sap, or Slow.' },
    'two-extra-attacks-24': { n: 'Two Extra Attacks', d: 'Attack three times whenever you take the Attack action.' },
    'studied-attacks-24': { n: 'Studied Attacks', d: 'If you miss a creature with an attack roll, you have Advantage on your next attack roll against it before the end of your next turn.' },
    'three-extra-attacks-24': { n: 'Three Extra Attacks', d: 'Attack four times whenever you take the Attack action.' },

    'martial-arts-24': { n: 'Martial Arts', d: 'Use Dexterity for Unarmed Strikes and Monk weapons, roll a Martial Arts die (starts at 1d6, scaling to 1d8/1d10/1d12), and make an Unarmed Strike as a Bonus Action.' },
    'unarmored-monk-24': { n: 'Unarmored Defense', d: 'While wearing no armor and no Shield, your AC equals 10 + Dexterity modifier + Wisdom modifier.' },
    'monk-focus-24': { n: 'Monk\u2019s Focus', d: 'Gain Focus Points equal to your Monk level (SR/LR) for Flurry of Blows, Patient Defense, and Step of the Wind.' },
    'unarmored-move-24': { n: 'Unarmored Movement', d: 'Your Speed increases by +10 ft. (scaling up) while unarmored.' },
    'uncanny-metab-24': { n: 'Uncanny Metabolism', d: 'When you roll Initiative, regain all Focus Points and heal 1 Martial Arts die + Monk level HP (1/LR).' },
    'deflect-attacks-24': { n: 'Deflect Attacks', d: 'As a Reaction when hit by an attack dealing bludgeoning, piercing, or slashing damage, reduce damage by 1d10 + Dex + Monk level; if reduced to 0, spend 1 Focus Point to redirect.' },
    'slow-fall-24': { n: 'Slow Fall', d: 'As a Reaction, reduce falling damage by 5 \u00d7 Monk level.' },
    'stunning-strike-24': { n: 'Stunning Strike', d: 'Once per turn on a hit, spend 1 Focus Point to force a Con save or Stun the target until the start of your next turn (on success, target Speed halved and next attack has Advantage).' },
    'evasion-24': { n: 'Evasion', d: 'Take no damage on a successful Dexterity save and only half damage on a failure.' },
    'disciplined-surv-24': { n: 'Disciplined Survivor', d: 'Proficiency in all saving throws; spend 1 Focus Point to reroll a failed save.' },
    'body-and-mind-24': { n: 'Body and Mind', d: 'Your Dexterity and Wisdom scores increase by 4, to a maximum of 25.' },

    'lay-on-hands-24': { n: 'Lay on Hands', d: 'As a Bonus Action, restore HP from a healing pool equal to 5 \u00d7 Paladin level, or spend 5 HP to remove the Poisoned condition.' },
    'paladin-smite-24': { n: 'Paladin\u2019s Smite', d: 'Always have Divine Smite prepared and cast it once per Long Rest without a spell slot.' },
    'channel-div-pal-24': { n: 'Channel Divinity', d: 'Channel divine energy for Divine Sense or your Oath\u2019s Channel Divinity (2 uses; regain 1 on SR / all on LR).' },
    'faithful-steed-24': { n: 'Faithful Steed', d: 'Always have Find Steed prepared and cast it once per Long Rest without a spell slot.' },
    'aura-of-prot-24': { n: 'Aura of Protection', d: 'You and allies within 10 ft. (30 ft. at L18) add your Charisma modifier (min +1) to all saving throws.' },
    'abjure-foes-24': { n: 'Abjure Foes', d: 'Expend a Channel Divinity as a Magic action to Frighten up to Cha mod creatures within 60 ft.' },
    'radiant-strikes-24': { n: 'Radiant Strikes', d: 'All your melee weapon and Unarmed Strike hits deal an extra 1d8 Radiant damage.' },
    'restoring-touch-24': { n: 'Restoring Touch', d: 'Spend 5 HP from Lay on Hands to remove Blinded, Charmed, Deafened, Frightened, Paralyzed, or Stunned.' },

    'favored-enemy-24': { n: 'Favored Enemy', d: 'Always have Hunter\u2019s Mark prepared and cast it without a spell slot twice per Long Rest (scales up with level).' },
    'deft-explorer-24': { n: 'Deft Explorer', d: 'Gain Expertise in one skill and learn two additional languages.' },
    'roving-24': { n: 'Roving', d: 'Your Speed increases by 10 feet while not wearing Heavy armor, and you gain a Climb Speed and Swim Speed equal to your Speed.' },
    'tireless-24': { n: 'Tireless', d: 'Gain 1d8 + Wis Temporary HP as a Magic action (Wis mod uses/LR), and reduce Exhaustion by 1 on a Short Rest.' },
    'natures-veil-24': { n: 'Nature\u2019s Veil', d: 'Turn Invisible as a Bonus Action until the end of your next turn (Wis mod uses/LR).' },
    'feral-senses-24': { n: 'Feral Senses', d: 'You have Blindsight with a range of 30 feet.' },
    'foe-slayer-24': { n: 'Foe Slayer', d: 'Your Hunter\u2019s Mark damage die becomes a d10 instead of a d6.' },

    'sneak-attack-24': { n: 'Sneak Attack', d: 'Once per turn, deal extra 1d6 damage (scaling every odd level) with a Finesse or Ranged weapon when you have Advantage or an ally is within 5 ft. of the target.' },
    'thieves-cant-24': { n: 'Thieves\u2019 Cant', d: 'You know Thieves\u2019 Cant plus one additional language.' },
    'cunning-action-24': { n: 'Cunning Action', d: 'Take Dash, Disengage, or Hide as a Bonus Action on each of your turns.' },
    'steady-aim-24': { n: 'Steady Aim', d: 'As a Bonus Action when you haven\u2019t moved, gain Advantage on your next attack roll this turn (Speed becomes 0).' },
    'cunning-strike-24': { n: 'Cunning Strike', d: 'Forgo Sneak Attack dice to add effects: Poison (1d6), Trip (1d6), or Withdraw (1d6).' },
    'uncanny-dodge-24': { n: 'Uncanny Dodge', d: 'As a Reaction when an attacker you can see hits you, halve the attack\u2019s damage.' },
    'reliable-talent-24': { n: 'Reliable Talent', d: 'Treat any d20 roll of 9 or lower as a 10 on any ability check using a skill or tool you are proficient in.' },
    'slippery-mind-24': { n: 'Slippery Mind', d: 'Gain proficiency in Wisdom and Charisma saving throws.' },
    'elusive-24': { n: 'Elusive', d: 'No attack roll has Advantage against you while you aren\u2019t Incapacitated.' },
    'stroke-of-luck-24': { n: 'Stroke of Luck', d: 'Turn a failed d20 Test into a natural 20 (1/SR or LR).' },

    'innate-sorcery-24': { n: 'Innate Sorcery', d: 'As a Bonus Action for 1 minute, your Sorcerer spell save DC increases by 1 and you have Advantage on Sorcerer spell attack rolls (2/LR).' },
    'font-of-magic-24': { n: 'Font of Magic', d: 'Gain Sorcery Points equal to your Sorcerer level to convert between spell slots and fuel Metamagic.' },
    'metamagic-24': { n: 'Metamagic', d: 'Choose two Metamagic options (more at L10 and L17) to twist your spells.' },
    'sorcerous-rest-24': { n: 'Sorcerous Restoration', d: 'Regain Sorcery Points equal to half your Sorcerer level on a Short Rest (1/LR).' },
    'sorcery-incarnate-24': { n: 'Sorcery Incarnate', d: 'Spend 2 Sorcery Points to activate Innate Sorcery if out of uses, and use up to two Metamagic options per spell while active.' },
    'arcane-apotheosis-24': { n: 'Arcane Apotheosis', d: 'While Innate Sorcery is active, use one Metamagic option per turn without spending Sorcery Points.' },

    'eldritch-inv-24': { n: 'Eldritch Invocations', d: 'Gain 1 Eldritch Invocation at level 1 (scaling to 3 at L2, 5 at L5, up to 10 at L18), including Pact Boons.' },
    'pact-magic-24': { n: 'Pact Magic', d: 'Cast Warlock spells using Pact Magic slots that always cast at maximum slot level and recharge on a Short or Long Rest.' },
    'magical-cunning-24': { n: 'Magical Cunning', d: 'Perform a 1-minute rite to regain up to half your Pact Magic spell slots (rounded up, 1/LR).' },
    'contact-patron-24': { n: 'Contact Patron', d: 'Always have Contact Other Plane prepared and cast it once per Long Rest without a slot or risk of failure.' },
    'mystic-arcanum-24': { n: 'Mystic Arcanum', d: 'Gain a high-level Warlock spell (6th at L11, 7th at L13, 8th at L15, 9th at L17) castable once per Long Rest without a slot.' },
    'eldritch-master-24': { n: 'Eldritch Master', d: 'Magical Cunning regains all expended Pact Magic spell slots.' },

    'ritual-adept-24': { n: 'Ritual Adept', d: 'Cast any spell with the Ritual tag in your spellbook as a Ritual without preparing it.' },
    'arcane-recovery-24': { n: 'Arcane Recovery', d: 'Once per Long Rest during a Short Rest, recover spell slots with a combined level up to half your Wizard level (rounded up).' },
    'scholar-24': { n: 'Scholar', d: 'Gain Expertise in one of Arcana, History, Investigation, Medicine, Nature, or Religion.' },
    'memorize-spell-24': { n: 'Memorize Spell', d: 'After a Short Rest, swap one prepared Wizard spell for another from your spellbook.' },
    'spell-mastery-24': { n: 'Spell Mastery', d: 'Cast one Level 1 and one Level 2 Wizard spell at will without expending spell slots.' },
    'signature-spells-24': { n: 'Signature Spells', d: 'Always have two Level 3 Wizard spells prepared and cast each once per Short or Long Rest without a slot.' },

    // Subclass Level-3 starter features
    'sub-berserker-24': { n: 'Frenzy', d: 'While Raging, your first Strength attack with Reckless Attack each turn deals extra d6s equal to your Rage Damage bonus.' },
    'sub-lore-24': { n: 'Bonus Proficiencies & Cutting Words', d: 'Gain 3 skill proficiencies, and use your Reaction + Bardic Inspiration to subtract from an enemy\u2019s attack, check, or damage roll.' },
    'sub-life-24': { n: 'Disciple of Life & Preserve Life', d: 'Your healing spells restore an extra 2 + spell level HP, and Channel Divinity restores 5 \u00d7 Cleric level HP divided among allies up to half max HP.' },
    'sub-land-24': { n: 'Circle of the Land Spells & Land\u2019s Aid', d: 'Choose Arid, Polar, Temperate, or Tropical terrain for always-prepared spells, and expend Wild Shape for a 10-ft. burst of damage and healing.' },
    'sub-champion-24': { n: 'Improved Critical & Remarkable Athlete', d: 'Your weapon attacks score a Critical Hit on a roll of 19 or 20, and you have Advantage on Initiative and Athletics checks.' },
    'sub-openhand-24': { n: 'Open Hand Technique', d: 'Flurry of Blows hits can Addle (no reactions), Push (15 ft., Str save), or Topple (Prone, Dex save).' },
    'sub-devotion-24': { n: 'Sacred Weapon', d: 'Use Channel Divinity when you attack to add your Charisma modifier to attack rolls with a weapon for 10 minutes and shed bright light.' },
    'sub-hunter-24': { n: 'Hunter\u2019s Lore & Hunter\u2019s Prey', d: 'Learn immunities/resistances of your Hunter\u2019s Mark target, and choose Colossus Slayer (+1d8 to injured foes) or Horde Breaker.' },
    'sub-thief-24': { n: 'Fast Hands & Second-Story Work', d: 'Use Sleight of Hand or Utilize as a Cunning Action, gain a Climb Speed, and use Dexterity for jump distance.' },
    'sub-draconic-24': { n: 'Draconic Resilience', d: '+1 max HP per Sorcerer level and unarmored AC equals 10 + Dexterity modifier + Charisma modifier.' },
    'sub-fiend-24': { n: 'Dark One\u2019s Blessing', d: 'When a hostile creature within 10 ft. drops to 0 HP (or you reduce one to 0 HP), gain Cha mod + Warlock level Temporary HP.' },
    'sub-evoker-24': { n: 'Evocation Savant & Potent Cantrip', d: 'Add free Evocation spells to your spellbook, and targets take half damage even when they succeed on saves against your damaging cantrips.' }
  };

  // Full caster, half caster (2024 Paladin & Ranger get spells at L1!), and Warlock slot arrays
  // Format matches srd-rules.json sc: [cantrips, spellsKnownOr0, L1, L2, L3, L4, L5, L6, L7, L8, L9]
  var HALF_SLOTS_24 = [
    [0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0], // L1 (2024: Spellcasting at Level 1!)
    [0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0], // L2
    [0, 0, 3, 0, 0, 0, 0, 0, 0, 0, 0], // L3
    [0, 0, 3, 0, 0, 0, 0, 0, 0, 0, 0], // L4
    [0, 0, 4, 2, 0, 0, 0, 0, 0, 0, 0], // L5
    [0, 0, 4, 2, 0, 0, 0, 0, 0, 0, 0], // L6
    [0, 0, 4, 3, 0, 0, 0, 0, 0, 0, 0], // L7
    [0, 0, 4, 3, 0, 0, 0, 0, 0, 0, 0], // L8
    [0, 0, 4, 3, 2, 0, 0, 0, 0, 0, 0], // L9
    [0, 0, 4, 3, 2, 0, 0, 0, 0, 0, 0], // L10
    [0, 0, 4, 3, 3, 0, 0, 0, 0, 0, 0], // L11
    [0, 0, 4, 3, 3, 0, 0, 0, 0, 0, 0], // L12
    [0, 0, 4, 3, 3, 1, 0, 0, 0, 0, 0], // L13
    [0, 0, 4, 3, 3, 1, 0, 0, 0, 0, 0], // L14
    [0, 0, 4, 3, 3, 2, 0, 0, 0, 0, 0], // L15
    [0, 0, 4, 3, 3, 2, 0, 0, 0, 0, 0], // L16
    [0, 0, 4, 3, 3, 3, 1, 0, 0, 0, 0], // L17
    [0, 0, 4, 3, 3, 3, 1, 0, 0, 0, 0], // L18
    [0, 0, 4, 3, 3, 3, 2, 0, 0, 0, 0], // L19
    [0, 0, 4, 3, 3, 3, 2, 0, 0, 0, 0]  // L20
  ];

  // Per-class 2024 overrides merged cleanly over 2014 base class metadata (hd, saves, prof, sk, eq, cast, slots)
  // Every class has subl starting at 3!
  var CLASS_2024 = {
    'Barbarian': {
      subl: [3, 6, 10, 14],
      sub: [{ n: 'Path of the Berserker', lv: { '3': ['sub-berserker-24'] } }],
      lvF: {
        1: ['rage-24', 'unarmored-barb-24', 'weapon-mastery-24'],
        2: ['danger-sense-24', 'reckless-attack-24'],
        3: ['subclass-24', 'primal-knowledge-24'],
        4: ['asi-24'], 5: ['extra-attack-24', 'fast-movement-24'], 6: [],
        7: ['feral-instinct-24', 'instinctive-pounce-24'], 8: ['asi-24'],
        9: ['brutal-strike-24'], 10: [], 11: ['relentless-rage-24'], 12: ['asi-24'],
        13: ['brutal-strike-24'], 14: [], 15: ['persistent-rage-24'], 16: ['asi-24'],
        17: ['brutal-strike-24'], 18: ['indomitable-might-24'], 19: ['epic-boon-24'], 20: ['primal-champion-24']
      }
    },
    'Bard': {
      subl: [3, 6, 14],
      sub: [{ n: 'College of Lore', lv: { '3': ['sub-lore-24'] } }],
      lvF: {
        1: ['bardic-insp-24', 'spellcasting-24'],
        2: ['expertise-24', 'jack-of-all-24'],
        3: ['subclass-24'], 4: ['asi-24'], 5: ['font-of-insp-24'], 6: [],
        7: ['countercharm-24'], 8: ['asi-24'], 9: ['expertise-24'], 10: ['magical-secrets-24'],
        11: [], 12: ['asi-24'], 13: [], 14: [], 15: [], 16: ['asi-24'],
        17: [], 18: ['superior-insp-24'], 19: ['epic-boon-24'], 20: ['words-of-creation-24']
      }
    },
    'Cleric': {
      subl: [3, 6, 17],
      sub: [{ n: 'Life Domain', lv: { '3': ['sub-life-24'] } }],
      lvF: {
        1: ['spellcasting-24', 'divine-order-24'],
        2: ['channel-divinity-24'],
        3: ['subclass-24'], 4: ['asi-24'], 5: ['sear-undead-24'], 6: [],
        7: ['blessed-strikes-24'], 8: ['asi-24'], 9: [], 10: ['divine-intervention-24'],
        11: [], 12: ['asi-24'], 13: [], 14: ['blessed-strikes-24'], 15: [], 16: ['asi-24'],
        17: [], 18: [], 19: ['epic-boon-24'], 20: ['greater-divine-int-24']
      }
    },
    'Druid': {
      subl: [3, 6, 10, 14],
      sub: [{ n: 'Circle of the Land', lv: { '3': ['sub-land-24'] } }],
      lvF: {
        1: ['spellcasting-24', 'druidic-24', 'primal-order-24'],
        2: ['wild-shape-24', 'wild-companion-24'],
        3: ['subclass-24'], 4: ['asi-24'], 5: ['wild-resurgence-24'], 6: [],
        7: ['elemental-fury-24'], 8: ['asi-24'], 9: [], 10: [],
        11: [], 12: ['asi-24'], 13: [], 14: [], 15: ['elemental-fury-24'], 16: ['asi-24'],
        17: [], 18: ['beast-spells-24'], 19: ['epic-boon-24'], 20: ['archdruid-24']
      }
    },
    'Fighter': {
      subl: [3, 7, 10, 15, 18],
      sub: [{ n: 'Champion', lv: { '3': ['sub-champion-24'] } }],
      lvF: {
        1: ['fighting-style-24', 'second-wind-24', 'weapon-mastery-24'],
        2: ['action-surge-24', 'tactical-mind-24'],
        3: ['subclass-24'], 4: ['asi-24'], 5: ['extra-attack-24', 'tactical-shift-24'],
        6: ['asi-24'], 7: [], 8: ['asi-24'], 9: ['indomitable-24', 'tactical-master-24'],
        10: [], 11: ['two-extra-attacks-24'], 12: ['asi-24'], 13: ['indomitable-24', 'studied-attacks-24'],
        14: ['asi-24'], 15: [], 16: ['asi-24'], 17: ['action-surge-24', 'indomitable-24'],
        18: [], 19: ['epic-boon-24'], 20: ['three-extra-attacks-24']
      }
    },
    'Monk': {
      subl: [3, 6, 11, 17],
      sub: [{ n: 'Warrior of the Open Hand', lv: { '3': ['sub-openhand-24'] } }],
      lvF: {
        1: ['martial-arts-24', 'unarmored-monk-24'],
        2: ['monk-focus-24', 'unarmored-move-24', 'uncanny-metab-24'],
        3: ['deflect-attacks-24', 'subclass-24'], 4: ['asi-24', 'slow-fall-24'],
        5: ['extra-attack-24', 'stunning-strike-24'], 6: [], 7: ['evasion-24'], 8: ['asi-24'],
        9: [], 10: [], 11: [], 12: ['asi-24'], 13: [], 14: ['disciplined-surv-24'],
        15: [], 16: ['asi-24'], 17: [], 18: [], 19: ['epic-boon-24'], 20: ['body-and-mind-24']
      }
    },
    'Paladin': {
      subl: [3, 7, 15, 20],
      halfSlots24: true,
      sub: [{ n: 'Oath of Devotion', lv: { '3': ['sub-devotion-24'] } }],
      lvF: {
        1: ['lay-on-hands-24', 'spellcasting-24', 'weapon-mastery-24'],
        2: ['fighting-style-24', 'paladin-smite-24'],
        3: ['channel-div-pal-24', 'subclass-24'], 4: ['asi-24'],
        5: ['extra-attack-24', 'faithful-steed-24'], 6: ['aura-of-prot-24'], 7: [], 8: ['asi-24'],
        9: ['abjure-foes-24'], 10: [], 11: ['radiant-strikes-24'], 12: ['asi-24'],
        13: [], 14: ['restoring-touch-24'], 15: [], 16: ['asi-24'],
        17: [], 18: ['aura-of-prot-24'], 19: ['epic-boon-24'], 20: []
      }
    },
    'Ranger': {
      subl: [3, 7, 11, 15],
      halfSlots24: true,
      sub: [{ n: 'Hunter', lv: { '3': ['sub-hunter-24'] } }],
      lvF: {
        1: ['spellcasting-24', 'favored-enemy-24', 'weapon-mastery-24'],
        2: ['deft-explorer-24', 'fighting-style-24'],
        3: ['subclass-24'], 4: ['asi-24'], 5: ['extra-attack-24'], 6: ['roving-24'],
        7: [], 8: ['asi-24'], 9: ['expertise-24'], 10: ['tireless-24'],
        11: [], 12: ['asi-24'], 13: [], 14: ['natures-veil-24'], 15: [], 16: ['asi-24'],
        17: [], 18: ['feral-senses-24'], 19: ['epic-boon-24'], 20: ['foe-slayer-24']
      }
    },
    'Rogue': {
      subl: [3, 9, 13, 17],
      sub: [{ n: 'Thief', lv: { '3': ['sub-thief-24'] } }],
      lvF: {
        1: ['expertise-24', 'sneak-attack-24', 'thieves-cant-24', 'weapon-mastery-24'],
        2: ['cunning-action-24'],
        3: ['steady-aim-24', 'subclass-24'], 4: ['asi-24'],
        5: ['cunning-strike-24', 'uncanny-dodge-24'], 6: ['expertise-24'],
        7: ['evasion-24', 'reliable-talent-24'], 8: ['asi-24'], 9: [], 10: ['asi-24'],
        11: [], 12: ['asi-24'], 13: [], 14: [], 15: ['slippery-mind-24'], 16: ['asi-24'],
        17: [], 18: ['elusive-24'], 19: ['epic-boon-24'], 20: ['stroke-of-luck-24']
      }
    },
    'Sorcerer': {
      subl: [3, 6, 14, 18],
      sub: [{ n: 'Draconic Sorcery', lv: { '3': ['sub-draconic-24'] } }],
      lvF: {
        1: ['spellcasting-24', 'innate-sorcery-24'],
        2: ['font-of-magic-24', 'metamagic-24'],
        3: ['subclass-24'], 4: ['asi-24'], 5: ['sorcerous-rest-24'], 6: [],
        7: ['sorcery-incarnate-24'], 8: ['asi-24'], 9: [], 10: ['metamagic-24'],
        11: [], 12: ['asi-24'], 13: [], 14: [], 15: [], 16: ['asi-24'],
        17: ['metamagic-24'], 18: [], 19: ['epic-boon-24'], 20: ['arcane-apotheosis-24']
      }
    },
    'Warlock': {
      subl: [3, 6, 10, 14],
      sub: [{ n: 'Fiend Patron', lv: { '3': ['sub-fiend-24'] } }],
      lvF: {
        1: ['eldritch-inv-24', 'pact-magic-24'],
        2: ['magical-cunning-24', 'eldritch-inv-24'],
        3: ['subclass-24'], 4: ['asi-24'], 5: ['eldritch-inv-24'], 6: [],
        7: ['eldritch-inv-24'], 8: ['asi-24'], 9: ['contact-patron-24', 'eldritch-inv-24'], 10: [],
        11: ['mystic-arcanum-24'], 12: ['asi-24'], 13: ['mystic-arcanum-24'], 14: [],
        15: ['mystic-arcanum-24'], 16: ['asi-24'], 17: ['mystic-arcanum-24'], 18: ['eldritch-inv-24'],
        19: ['epic-boon-24'], 20: ['eldritch-master-24']
      }
    },
    'Wizard': {
      subl: [3, 6, 10, 14],
      sub: [{ n: 'Evoker', lv: { '3': ['sub-evoker-24'] } }],
      lvF: {
        1: ['spellcasting-24', 'ritual-adept-24', 'arcane-recovery-24'],
        2: ['scholar-24'],
        3: ['subclass-24'], 4: ['asi-24'], 5: ['memorize-spell-24'], 6: [],
        7: [], 8: ['asi-24'], 9: [], 10: [],
        11: [], 12: ['asi-24'], 13: [], 14: [], 15: [], 16: ['asi-24'],
        17: [], 18: ['spell-mastery-24'], 19: ['epic-boon-24'], 20: ['signature-spells-24']
      }
    }
  };

  // Build a merged 2024 class view from a 2014 SRD class object
  function class2024(baseCls) {
    if (!baseCls) return null;
    var ov = CLASS_2024[baseCls.n];
    if (!ov) return baseCls;
    var lv = baseCls.lv.map(function (row, idx) {
      var L = idx + 1;
      var sc = ov.halfSlots24 ? HALF_SLOTS_24[idx] : row.sc;
      return {
        pb: row.pb,
        asi: row.asi,
        f: ov.lvF[L] ? ov.lvF[L].slice() : [],
        sc: sc
      };
    });
    return {
      n: baseCls.n,
      hd: baseCls.hd,
      saves: baseCls.saves,
      prof: baseCls.prof,
      sk: baseCls.sk,
      tools: baseCls.tools,
      eq: baseCls.eq,
      eqo: baseCls.eqo,
      cast: baseCls.cast,
      style: ov.halfSlots24 ? 'prepared' : baseCls.style,
      subl: ov.subl.slice(),
      sub: ov.sub,
      lv: lv
    };
  }


  // v60: Core 2024 General Feats (each grants +1 to an allowed ability score, max 20).
  var GENERAL_FEATS = [
    { n: 'Actor', ab: ['cha'], d: '+1 Cha (max 20). Advantage on Deception and Performance checks to pass as a different person, and mimic speech or sounds heard for at least 1 minute.' },
    { n: 'Athlete', ab: ['str', 'dex'], d: '+1 Str or Dex (max 20). Gain a Climb Speed equal to your Speed, stand from Prone using only 5 ft. of movement, and make running jumps with only 5 ft. of movement.' },
    { n: 'Charger', ab: ['str', 'dex'], d: '+1 Str or Dex (max 20). +10 ft. speed when you Dash; after moving 10+ ft. straight before a melee hit, deal +1d8 damage or push target 10 ft.' },
    { n: 'Chef', ab: ['con', 'wis'], d: '+1 Con or Wis (max 20). Cook\u2019s Utensils proficiency; Short Rest meal grants +1d8 HP when spending Hit Dice, and prepare PB treats granting PB Temp HP as a Bonus Action.' },
    { n: 'Crossbow Expert', ab: ['dex'], d: '+1 Dex (max 20). Ignore Loading on crossbows, no Disadvantage firing in 5 ft., and add ability mod to extra Light crossbow attacks.' },
    { n: 'Crusher', ab: ['str', 'con'], d: '+1 Str or Con (max 20). Once per turn on bludgeoning hit, move target 5 ft.; on a critical hit, attacks against the target have Advantage until your next turn.' },
    { n: 'Defensive Duelist', ab: ['dex'], d: '+1 Dex (max 20). Reaction when hit by a melee attack while holding a Finesse weapon: add your Proficiency Bonus to AC against melee attacks until your next turn.' },
    { n: 'Dual Wielder', ab: ['str', 'dex'], d: '+1 Str or Dex (max 20). Make a Bonus Action attack with a different non-Two-Handed melee weapon after attacking with a Light weapon; draw/stow two weapons at once.' },
    { n: 'Durable', ab: ['con'], d: '+1 Con (max 20). Advantage on Death Saving Throws; as a Bonus Action, expend one Hit Point Die to regain HP equal to the roll.' },
    { n: 'Elemental Adept', ab: ['int', 'wis', 'cha'], d: '+1 Int, Wis, or Cha (max 20). Choose Acid, Cold, Fire, Lightning, or Thunder: your spells ignore Resistance to that type and treat 1s on damage dice as 2s.' },
    { n: 'Fey-Touched', ab: ['int', 'wis', 'cha'], d: '+1 Int, Wis, or Cha (max 20). Always have Misty Step and one 1st-level Divination or Enchantment spell prepared (each 1/LR free and castable with slots).' },
    { n: 'Grappler', ab: ['str', 'dex'], d: '+1 Str or Dex (max 20). Deal damage and initiate a Grapple on the same Unarmed Strike (1/turn); Advantage on attacks against a creature you grapple; full speed moving a grappled creature.' },
    { n: 'Great Weapon Master', ab: ['str'], d: '+1 Str (max 20). Add Proficiency Bonus to damage with Heavy weapons on your turn; on a critical hit or reducing a creature to 0 HP, make one melee attack as a Bonus Action.' },
    { n: 'Heavy Armor Master', ab: ['str', 'con'], d: '+1 Str or Con (max 20). While wearing Heavy armor, reduce bludgeoning, piercing, and slashing damage you take from attacks by your Proficiency Bonus.' },
    { n: 'Inspiring Leader', ab: ['wis', 'cha'], d: '+1 Wis or Cha (max 20). After a Short or Long Rest, grant up to 6 allies within 30 ft. Temporary HP equal to your level + Wis or Cha modifier.' },
    { n: 'Keen Mind', ab: ['int'], d: '+1 Int (max 20). Gain proficiency or Expertise in Arcana, History, Investigation, Nature, or Religion; take the Study action as a Bonus Action.' },
    { n: 'Lightly Armored', ab: ['str', 'dex'], d: '+1 Str or Dex (max 20). Gain training with Light armor and Shields.' },
    { n: 'Mage Slayer', ab: ['str', 'dex'], d: '+1 Str or Dex (max 20). Creatures you damage have Disadvantage on Concentration saves; 1/SR or LR, automatically succeed on a failed Int, Wis, or Cha save.' },
    { n: 'Martial Weapon Training', ab: ['str', 'dex'], d: '+1 Str or Dex (max 20). Gain proficiency with Martial weapons.' },
    { n: 'Medium Armor Master', ab: ['str', 'dex'], d: '+1 Str or Dex (max 20). While wearing Medium armor, add up to +3 from Dexterity (instead of +2) to your Armor Class.' },
    { n: 'Moderately Armored', ab: ['str', 'dex'], d: '+1 Str or Dex (max 20). Gain training with Medium armor.' },
    { n: 'Mounted Combatant', ab: ['str', 'dex', 'wis'], d: '+1 Str, Dex, or Wis (max 20). Advantage on melee attacks against unmounted foes smaller than your mount; redirect attacks targeting your mount to yourself; mount takes half/no damage on Dex saves.' },
    { n: 'Observant', ab: ['int', 'wis'], d: '+1 Int or Wis (max 20). Gain proficiency or Expertise in Insight, Investigation, or Perception; take the Search action as a Bonus Action.' },
    { n: 'Piercer', ab: ['str', 'dex'], d: '+1 Str or Dex (max 20). Once per turn reroll one piercing damage die; on a piercing critical hit, roll one additional damage die.' },
    { n: 'Polearm Master', ab: ['str', 'dex'], d: '+1 Str or Dex (max 20). Bonus Action butt-end attack (1d4 bludgeoning) with glaive, halberd, pike, quarterstaff, or spear; Reaction attack when an enemy enters your reach.' },
    { n: 'Resilient', ab: ['str', 'dex', 'con', 'int', 'wis', 'cha'], saveProf: true, d: '+1 to one ability you lack saving throw proficiency in (max 20), and gain saving throw proficiency in that ability.' },
    { n: 'Ritual Caster', ab: ['int', 'wis', 'cha'], d: '+1 Int, Wis, or Cha (max 20). Always have PB 1st-level Ritual spells prepared; cast one of them with its normal casting time without a slot once per Long Rest.' },
    { n: 'Sentinel', ab: ['str', 'dex'], d: '+1 Str or Dex (max 20). Reaction attack when a creature within 5 ft. Disengages or attacks another target; Opportunity Attack hits reduce the target\u2019s Speed to 0.' },
    { n: 'Shadow-Touched', ab: ['int', 'wis', 'cha'], d: '+1 Int, Wis, or Cha (max 20). Always have Invisibility and one 1st-level Illusion or Necromancy spell prepared (each 1/LR free and castable with slots).' },
    { n: 'Sharpshooter', ab: ['dex'], d: '+1 Dex (max 20). Ranged weapon attacks ignore Half and Three-Quarters Cover, have no Disadvantage within 5 ft. of an enemy, and have no Disadvantage at long range.' },
    { n: 'Shield Master', ab: ['str'], d: '+1 Str (max 20). Once per turn on melee hit while holding a Shield, force Str save or push target 5 ft. / knock Prone; Reaction to take 0 damage on a successful Dex save.' },
    { n: 'Skill Expert', ab: ['str', 'dex', 'con', 'int', 'wis', 'cha'], d: '+1 to any ability (max 20). Gain proficiency in one skill, and gain Expertise in one skill you are proficient in.' },
    { n: 'Skulker', ab: ['dex'], d: '+1 Dex (max 20). Blindsight 10 ft.; Advantage on Stealth checks to Hide in combat; missing a ranged attack while hidden doesn\u2019t reveal your location.' },
    { n: 'Slasher', ab: ['str', 'dex'], d: '+1 Str or Dex (max 20). Once per turn on slashing hit, reduce target\u2019s Speed by 10 ft.; on a slashing critical hit, target has Disadvantage on attacks until your next turn.' },
    { n: 'Speedy', ab: ['dex', 'con'], speed: 10, d: '+1 Dex or Con (max 20). Speed increases by +10 ft.; Dash ignores Difficult Terrain; Opportunity Attacks against you have Disadvantage.' },
    { n: 'Spell Sniper', ab: ['int', 'wis', 'cha'], d: '+1 Int, Wis, or Cha (max 20). Spell attack rolls ignore Half and Three-Quarters Cover, have no Disadvantage in melee, and spells with 10+ ft. range gain +60 ft. range.' },
    { n: 'Telekinetic', ab: ['int', 'wis', 'cha'], d: '+1 Int, Wis, or Cha (max 20). Know Mage Hand (invisible, +30 ft. range); Bonus Action to telekinetically shove a creature within 30 ft. 5 ft. (Str save).' },
    { n: 'Telepathic', ab: ['int', 'wis', 'cha'], d: '+1 Int, Wis, or Cha (max 20). Telepathy 60 ft.; always have Detect Thoughts prepared (1/LR without a slot or components).' },
    { n: 'War Caster', ab: ['int', 'wis', 'cha'], d: '+1 Int, Wis, or Cha (max 20). Advantage on Con saves for Concentration; cast a single-target spell as an Opportunity Attack; perform Somatic components with hands full.' },
    { n: 'Weapon Master', ab: ['str', 'dex'], d: '+1 Str or Dex (max 20). Gain the Mastery property of one Simple or Martial weapon you have proficiency with (swappable after a Long Rest).' }
  ];

  // v60: Core 2024 Epic Boon Feats (Level 19; each grants +1 to any ability score, max 30).
  var ALL_AB = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  var EPIC_BOONS = [
    { n: 'Boon of Combat Prowess', ab: ALL_AB, max: 30, d: '+1 to any ability (max 30). When you miss with an attack roll, you can hit instead (once per turn).' },
    { n: 'Boon of Dimensional Travel', ab: ALL_AB, max: 30, d: '+1 to any ability (max 30). Immediately after you take the Attack or Magic action, teleport up to 30 ft. to an unoccupied space you can see.' },
    { n: 'Boon of Energy Resistance', ab: ALL_AB, max: 30, d: '+1 to any ability (max 30). Gain Resistance to two damage types (swappable after a Long Rest); Reaction when taking that damage to redirect 2d12 + Con damage to a creature within 60 ft.' },
    { n: 'Boon of Fate', ab: ALL_AB, max: 30, d: '+1 to any ability (max 30). When you or a creature within 60 ft. succeeds or fails a d20 Test, roll 2d4 and add or subtract it (recharges on Initiative or Short/Long Rest).' },
    { n: 'Boon of Fortitude', ab: ALL_AB, max: 30, hp: 40, d: '+1 to any ability (max 30). Your Hit Point maximum increases by 40; once per turn when you regain HP, regain extra HP equal to your Con modifier.' },
    { n: 'Boon of Irresistible Offense', ab: ['str', 'dex'], max: 30, d: '+1 Str or Dex (max 30). Your bludgeoning, piercing, and slashing damage ignores Resistance; on a natural 20 attack roll, deal extra damage equal to the chosen ability score.' },
    { n: 'Boon of Recovery', ab: ALL_AB, max: 30, d: '+1 to any ability (max 30). 1/LR when reduced to 0 HP, drop to half your HP max instead; pool of 10d10 healing dice spendable as a Bonus Action (regained on Long Rest).' },
    { n: 'Boon of Skill', ab: ALL_AB, max: 30, d: '+1 to any ability (max 30). Gain proficiency in all skills, and gain Expertise in one skill of your choice.' },
    { n: 'Boon of Speed', ab: ALL_AB, max: 30, speed: 30, d: '+1 to any ability (max 30). Your Speed increases by +30 ft.; as a Bonus Action, take the Disengage action and end the Grappled condition on yourself.' },
    { n: 'Boon of Spell Recall', ab: ['int', 'wis', 'cha'], max: 30, d: '+1 Int, Wis, or Cha (max 30). Whenever you cast a spell with a level 1\u20134 slot, roll 1d4: if the roll equals the slot\u2019s level, the slot isn\u2019t expended.' },
    { n: 'Boon of the Night Spirit', ab: ALL_AB, max: 30, d: '+1 to any ability (max 30). While in Dim Light or Darkness, turn Invisible as a Bonus Action and gain Resistance to all damage except Psychic and Radiant.' },
    { n: 'Boon of Truesight', ab: ALL_AB, max: 30, d: '+1 to any ability (max 30). Gain Truesight out to a range of 60 feet.' }
  ];

  // v62: 2024 class choices made at level 1 (Fighting Style feat, Divine Order, Primal Order, level-1 Eldritch Invocation).
  var FIGHTING_STYLES_24 = [
    { n: 'Archery', d: '+2 bonus to attack rolls you make with Ranged weapons.' },
    { n: 'Blind Fighting', d: 'You have Blindsight with a range of 10 feet.' },
    { n: 'Defense', d: '+1 bonus to Armor Class while you\u2019re wearing Light, Medium, or Heavy armor.' },
    { n: 'Dueling', d: '+2 bonus to damage rolls with a melee weapon held in one hand while you hold no other weapon.' },
    { n: 'Great Weapon Fighting', d: 'With a Two-Handed or Versatile melee weapon held in two hands, treat a 1 or 2 on a damage die as a 3.' },
    { n: 'Interception', d: 'Reaction when a creature you can see hits another creature within 5 feet: reduce the damage by 1d10 + your Proficiency Bonus (must hold a Shield or a Simple or Martial weapon).' },
    { n: 'Protection', d: 'Reaction when a creature you can see attacks a target other than you within 5 feet: impose Disadvantage on the attack (must be wielding a Shield).' },
    { n: 'Thrown Weapon Fighting', d: 'Draw a thrown weapon as part of the attack; +2 bonus to damage rolls with thrown weapon attacks.' },
    { n: 'Two-Weapon Fighting', d: 'Add your ability modifier to the damage of the extra attack made with a different Light weapon.' },
    { n: 'Unarmed Fighting', d: 'Unarmed Strikes deal 1d6 + Str bludgeoning (1d8 if not holding a weapon or Shield); deal 1d4 bludgeoning to a creature you grapple at the start of your turn.' }
  ];
  var DIVINE_ORDERS_24 = [
    { n: 'Protector', d: 'Trained for battle: proficiency with Martial weapons and Heavy armor.' },
    { n: 'Thaumaturge', d: 'Know one extra Cleric cantrip; add your Wisdom modifier (minimum +1) to Intelligence (Arcana or Religion) checks.' }
  ];
  var PRIMAL_ORDERS_24 = [
    { n: 'Warden', d: 'Trained for battle: proficiency with Martial weapons and Medium armor.' },
    { n: 'Magician', d: 'Know one extra Druid cantrip; add your Wisdom modifier (minimum +1) to Intelligence (Arcana or Nature) checks.' }
  ];
  var INVOCATIONS_L1_24 = [
    { n: 'Pact of the Blade', d: 'Bonus Action to conjure a pact weapon or bond with a magic weapon; use it with proficiency and use Charisma for its attack and damage rolls.' },
    { n: 'Pact of the Chain', d: 'Learn Find Familiar and cast it as a Magic action; the familiar can take special forms such as Imp, Pseudodragon, Quasit, Sprite, Skeleton, Slaad Tadpole, Sphinx of Wonder, or Venomous Snake.' },
    { n: 'Pact of the Tome', d: 'Conjure a Book of Shadows after a Short or Long Rest with three cantrips and two level 1 ritual spells of your choice, which count as Warlock spells.' },
    { n: 'Agonizing Blast', d: 'Choose a damaging Warlock cantrip; add your Charisma modifier to its damage rolls.' },
    { n: 'Armor of Shadows', d: 'Cast Mage Armor on yourself at will, without expending a spell slot.' },
    { n: 'Devil\u2019s Sight', d: 'See normally in Dim Light and Darkness, both magical and nonmagical, within 120 feet.' },
    { n: 'Eldritch Mind', d: 'Advantage on Constitution saving throws to maintain Concentration.' },
    { n: 'Fiendish Vigor', d: 'Cast False Life on yourself at will without a spell slot, and take the maximum roll for its Temporary Hit Points.' },
    { n: 'Lessons of the First Ones', d: 'Gain one Origin feat of your choice (repeatable, choosing a different feat each time).' },
    { n: 'Mask of Many Faces', d: 'Cast Disguise Self at will, without expending a spell slot.' },
    { n: 'Misty Visions', d: 'Cast Silent Image at will, without expending a spell slot.' },
    { n: 'Otherworldly Leap', d: 'Cast Jump on yourself at will, without expending a spell slot.' },
    { n: 'Repelling Blast', d: 'Choose a damaging Warlock cantrip; when you hit a Large or smaller creature with it, push it up to 10 feet straight away from you.' }
  ];
  function orderProfs(clsName, order) {
    if (clsName === 'Cleric' && order === 'Protector') return ['Martial Weapons', 'Heavy Armor'];
    if (clsName === 'Druid' && order === 'Warden') return ['Martial Weapons', 'Medium Armor'];
    return [];
  }

  function feature(id) {
    return FEATURES[id] || null;
  }

  return {
    generalFeats: GENERAL_FEATS,
    epicBoons: EPIC_BOONS,
    species: SPECIES,
    backgrounds: BACKGROUNDS,
    originFeats: ORIGIN_FEATS,
    originFeatList: ORIGIN_FEAT_LIST,
    masteryProps: MASTERY_PROPS,
    weaponMasteries: WEAPON_MASTERIES,
    masteryCount: MASTERY_COUNT,
    masteryDefaults: MASTERY_DEFAULTS,
    fightingStyles: FIGHTING_STYLES_24,
    divineOrders: DIVINE_ORDERS_24,
    primalOrders: PRIMAL_ORDERS_24,
    invocationsL1: INVOCATIONS_L1_24,
    orderProfs: orderProfs,
    features: FEATURES,
    class2024: class2024,
    feature: feature
  };
})();
