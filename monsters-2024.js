'use strict';
/* =====================================================================
   v60: Optional 2024 Ruleset (SRD 5.2 / CC-BY-4.0) monster stat blocks
   for the DM Add monster panel & stat drawer.
   Defaults to 2014 everywhere unless DM flips the toggle to 2024.
   ===================================================================== */
window.MONSTERS_2024 = (function () {
  function key(s) {
    return String(s || '').trim().toLowerCase().replace(/\s+\d+$/, '').replace(/\s+/g, ' ');
  }

  // Concise 2014 SRD 5.1 baseline stat blocks for comparison/lookup.
  var S14 = {
    'goblin': { cr: '1/4', type: 'Humanoid', size: 'Small', ac: 15, hp: 7, speed: '30 ft.', init: '+2', traits: 'Nimble Escape (Disengage/Hide as Bonus Action). Scimitar +4 (1d6+2), Shortbow +4 (1d6+2).' },
    'kobold': { cr: '1/8', type: 'Humanoid', size: 'Small', ac: 12, hp: 5, speed: '30 ft.', init: '+2', traits: 'Pack Tactics, Sunlight Sensitivity. Dagger +4 (1d4+2), Sling +4 (1d4+2).' },
    'giant rat': { cr: '1/8', type: 'Beast', size: 'Small', ac: 12, hp: 7, speed: '30 ft.', init: '+2', traits: 'Keen Smell, Pack Tactics. Bite +4 (1d4+2).' },
    'sprite': { cr: '1/4', type: 'Fey', size: 'Tiny', ac: 15, hp: 2, speed: '10 ft., fly 40 ft.', init: '+4', traits: 'Heart Sight, Invisibility. Shortbow +6 (1 + DC 10 Con poison).' },
    'wolf': { cr: '1/4', type: 'Beast', size: 'Medium', ac: 13, hp: 11, speed: '40 ft.', init: '+2', traits: 'Pack Tactics, Keen Hearing & Smell. Bite +4 (2d4+2, DC 11 Str prone).' },
    'skeleton': { cr: '1/4', type: 'Undead', size: 'Medium', ac: 13, hp: 13, speed: '30 ft.', init: '+2', traits: 'Vulnerable: Bludgeoning; Immune: Poison. Shortsword +4 (1d6+2), Shortbow +4 (1d6+2).' },
    'zombie': { cr: '1/4', type: 'Undead', size: 'Medium', ac: 8, hp: 22, speed: '20 ft.', init: '-2', traits: 'Undead Fortitude (Con save DC 5+dmg to drop to 1 HP). Slam +3 (1d6+1).' },
    'orc': { cr: '1/2', type: 'Humanoid', size: 'Medium', ac: 13, hp: 15, speed: '30 ft.', init: '+1', traits: 'Aggressive (Bonus Action move toward enemy). Greataxe +5 (1d12+3).' },
    'bandit': { cr: '1/8', type: 'Humanoid', size: 'Medium', ac: 12, hp: 11, speed: '30 ft.', init: '+1', traits: 'Scimitar +3 (1d6+1), Light Crossbow +3 (1d8+1).' },
    'cultist': { cr: '1/8', type: 'Humanoid', size: 'Medium', ac: 12, hp: 9, speed: '30 ft.', init: '+1', traits: 'Dark Devotion (Adv vs Charmed/Frightened). Scimitar +3 (1d6+1).' },
    'guard': { cr: '1/8', type: 'Humanoid', size: 'Medium', ac: 16, hp: 11, speed: '30 ft.', init: '+1', traits: 'Spear +3 (1d6+1 / 1d8+1).' },
    'hobgoblin': { cr: '1/2', type: 'Humanoid', size: 'Medium', ac: 18, hp: 11, speed: '30 ft.', init: '+1', traits: 'Martial Advantage (+2d6 once/turn near ally). Longsword +3 (1d8+1), Longbow +3 (1d8+1).' },
    'gnoll': { cr: '1/2', type: 'Humanoid', size: 'Medium', ac: 15, hp: 22, speed: '30 ft.', init: '+1', traits: 'Rampage (Bonus Action move & Bite on 0 HP). Spear +4 (1d6+2), Longbow +3 (1d8+1).' },
    'lizardfolk': { cr: '1/2', type: 'Humanoid', size: 'Medium', ac: 15, hp: 22, speed: '30 ft., swim 30 ft.', init: '+0', traits: 'Hold Breath (15 min). Multiattack (2): Bite +4 (1d6+2), Heavy Club +4 (1d6+2).' },
    'ghoul': { cr: '1', type: 'Undead', size: 'Medium', ac: 12, hp: 22, speed: '30 ft.', init: '+2', traits: 'Immune: Poison. Claws +4 (2d4+2, DC 10 Con Paralyzed), Bite +2 (2d6+2).' },
    'bugbear': { cr: '1', type: 'Humanoid', size: 'Medium', ac: 16, hp: 27, speed: '30 ft.', init: '+2', traits: 'Brute (+1 weapon die), Surprise Attack (+2d6). Morningstar +4 (2d8+2).' },
    'worg': { cr: '1/2', type: 'Monstrosity', size: 'Large', ac: 13, hp: 26, speed: '50 ft.', init: '+1', traits: 'Keen Hearing & Smell. Bite +5 (2d6+3, DC 13 Str prone).' },
    'dire wolf': { cr: '1', type: 'Beast', size: 'Large', ac: 14, hp: 37, speed: '50 ft.', init: '+2', traits: 'Pack Tactics. Bite +5 (2d6+3, DC 13 Str prone).' },
    'brown bear': { cr: '1', type: 'Beast', size: 'Large', ac: 11, hp: 34, speed: '40 ft., climb 30 ft.', init: '+0', traits: 'Multiattack (Bite +6 1d8+4, Claws +6 2d6+4).' },
    'polar bear': { cr: '2', type: 'Beast', size: 'Large', ac: 12, hp: 42, speed: '40 ft., swim 30 ft.', init: '+0', traits: 'Multiattack (Bite +7 1d8+5, Claws +7 2d6+5).' },
    'ogre': { cr: '2', type: 'Giant', size: 'Large', ac: 11, hp: 59, speed: '40 ft.', init: '-1', traits: 'Greatclub +6 (2d8+4), Javelin +6 (2d6+4).' },
    'owlbear': { cr: '3', type: 'Monstrosity', size: 'Large', ac: 13, hp: 59, speed: '40 ft.', init: '+1', traits: 'Keen Sight & Smell. Multiattack (Beak +7 1d10+5, Claws +7 2d8+5).' },
    'troll': { cr: '5', type: 'Giant', size: 'Large', ac: 15, hp: 84, speed: '30 ft.', init: '+1', traits: 'Regeneration 10 HP/turn (halted by Acid/Fire). Multiattack (Bite +7, 2 Claws +7).' },
    'yeti': { cr: '3', type: 'Monstrosity', size: 'Large', ac: 12, hp: 51, speed: '40 ft., climb 40 ft.', init: '+1', traits: 'Immune: Cold; Fear of Fire. Chilling Gaze (DC 13 Con Paralyzed). 2 Claws +6 (1d6+4 + 1d6 cold).' },
    'abominable yeti': { cr: '9', type: 'Monstrosity', size: 'Huge', ac: 15, hp: 137, speed: '40 ft., climb 40 ft.', init: '+0', traits: 'Immune: Cold. Cold Breath (30-ft. cone, 10d8 cold, DC 18 Con), Chilling Gaze, 2 Claws +11.' },
    'frost giant': { cr: '8', type: 'Giant', size: 'Huge', ac: 15, hp: 138, speed: '40 ft.', init: '-1', traits: 'Immune: Cold. Multiattack (2 Greataxe +9, 3d12+6), Rock +9 (4d10+6).' },
    'fire giant': { cr: '9', type: 'Giant', size: 'Huge', ac: 18, hp: 162, speed: '30 ft.', init: '-1', traits: 'Immune: Fire. Multiattack (2 Greatsword +11, 6d6+7), Rock +11 (4d10+7).' },
    'hill giant': { cr: '5', type: 'Giant', size: 'Huge', ac: 13, hp: 105, speed: '40 ft.', init: '-1', traits: 'Multiattack (2 Greatclub +8, 3d8+5), Rock +8 (3d10+5).' },
    'young white dragon': { cr: '6', type: 'Dragon', size: 'Large', ac: 17, hp: 133, speed: '40 ft., burrow 20 ft., fly 80 ft., swim 40 ft.', init: '+0', traits: 'Immune: Cold. Cold Breath (30-ft. cone, 10d8 cold, DC 15 Con). Multiattack (Bite +7, 2 Claws +7).' },
    'adult white dragon': { cr: '13', type: 'Dragon', size: 'Huge', ac: 18, hp: 200, speed: '40 ft., burrow 30 ft., fly 80 ft., swim 40 ft.', init: '+0', traits: 'Immune: Cold; Legendary Resistance (3/day). Cold Breath (60-ft. cone, 12d8 cold, DC 19 Con).' },
    'adult red dragon': { cr: '17', type: 'Dragon', size: 'Huge', ac: 19, hp: 256, speed: '40 ft., climb 40 ft., fly 80 ft.', init: '+0', traits: 'Immune: Fire; Legendary Resistance (3/day). Fire Breath (60-ft. cone, 18d6 fire, DC 21 Dex).' },
    'winter wolf': { cr: '3', type: 'Monstrosity', size: 'Large', ac: 13, hp: 75, speed: '50 ft.', init: '+1', traits: 'Immune: Cold; Pack Tactics. Cold Breath (15-ft. cone, 4d8 cold, DC 12 Dex). Bite +6 (2d6+4).' },
    'remorhaz': { cr: '11', type: 'Monstrosity', size: 'Huge', ac: 17, hp: 195, speed: '30 ft., burrow 20 ft.', init: '+1', traits: 'Immune: Cold, Fire; Heated Body (3d6 fire). Bite +11 (6d10+7 + 3d6 fire, grapple & swallow).' },
    'lich': { cr: '21', type: 'Undead', size: 'Medium', ac: 17, hp: 135, speed: '30 ft.', init: '+3', traits: 'Legendary Resistance (3/day); Rejuvenation. Paralyzing Touch +12 (3d6 cold, DC 18 Con), 9th-level Spellcasting.' },
    'vampire': { cr: '13', type: 'Undead', size: 'Medium', ac: 16, hp: 144, speed: '30 ft.', init: '+4', traits: 'Regeneration 20 HP; Legendary Resistance (3/day). Multiattack (2 Unarmed/Bite +9), Charm (DC 17 Wis).' },
    'mimic': { cr: '2', type: 'Monstrosity', size: 'Medium', ac: 12, hp: 58, speed: '15 ft.', init: '+1', traits: 'Shapechanger, Adhesive (auto-grapple DC 13). Pseudopod +5 (1d8+3), Bite +5 (1d8+3 + 1d8 acid).' },
    'gelatinous cube': { cr: '2', type: 'Ooze', size: 'Large', ac: 6, hp: 84, speed: '15 ft.', init: '-4', traits: 'Transparent, Engulf (DC 12 Dex, 3d6 acid + 6d6/turn). Pseudopod +4 (3d6 acid).' },
    'beholder': { cr: '13', type: 'Aberration', size: 'Large', ac: 18, hp: 180, speed: '0 ft., fly 20 ft. (hover)', init: '+2', traits: 'Antimagic Cone (150 ft.). 3 Eye Rays (DC 16), Legendary Eye Rays.' },
    'mind flayer': { cr: '7', type: 'Aberration', size: 'Medium', ac: 15, hp: 71, speed: '30 ft.', init: '+1', traits: 'Magic Resistance. Mind Blast (60-ft. cone, 4d8+4 psychic, DC 15 Int Stun), Tentacles +7.' },
    'tarrasque': { cr: '30', type: 'Monstrosity', size: 'Gargantuan', ac: 25, hp: 676, speed: '40 ft.', init: '+0', traits: 'Reflective Carapace; Legendary Resistance (3/day). 5 Attacks +19, Swallow.' }
  };

  // Updated 2024 SRD 5.2 stat blocks (reflecting 2024 HP, AC, Initiative bonuses, creature types & streamlined riders).
  var S24 = {
    'goblin': { cr: '1/4', type: 'Fey', size: 'Small', ac: 15, hp: 10, speed: '30 ft.', init: '+2 (12)', traits: 'Goblin Warrior (2024 Fey). Nimble Escape (Disengage/Hide Bonus Action). Scimitar +4 (1d6+2, +1d6 with Adv), Shortbow +4 (1d6+2).' },
    'kobold': { cr: '1/8', type: 'Dragon', size: 'Small', ac: 14, hp: 7, speed: '30 ft.', init: '+2 (12)', traits: 'Kobold Warrior (2024 Dragon). Pack Tactics, Sunlight Sensitivity. Dagger +4 (1d4+2).' },
    'giant rat': { cr: '1/8', type: 'Beast', size: 'Small', ac: 13, hp: 7, speed: '30 ft., climb 30 ft.', init: '+3 (13)', traits: 'Pack Tactics. Bite +5 (1d4+3 piercing).' },
    'sprite': { cr: '1/4', type: 'Fey', size: 'Tiny', ac: 15, hp: 10, speed: '10 ft., fly 40 ft.', init: '+4 (14)', traits: 'Heart Sight, Invisibility. Enchanting Bow +6 (1 + DC 10 Con Poisoned/Unconscious).' },
    'wolf': { cr: '1/4', type: 'Beast', size: 'Medium', ac: 12, hp: 11, speed: '40 ft.', init: '+2 (12)', traits: 'Pack Tactics. Bite +4 (1d6+2 piercing; auto-Prone on Medium or smaller target — no save!).' },
    'skeleton': { cr: '1/4', type: 'Undead', size: 'Medium', ac: 14, hp: 13, speed: '30 ft.', init: '+3 (13)', traits: 'Vulnerable: Bludgeoning; Immune: Poison, Exhaustion. Shortsword +5 (1d6+3), Shortbow +5 (1d6+3).' },
    'zombie': { cr: '1/4', type: 'Undead', size: 'Medium', ac: 8, hp: 15, speed: '20 ft.', init: '-2 (8)', traits: 'Undead Fortitude (Con save DC 5+dmg to drop to 1 HP). Slam +3 (1d8+1 bludgeoning).' },
    'orc': { cr: '1/2', type: 'Humanoid', size: 'Medium', ac: 14, hp: 18, speed: '30 ft.', init: '+1 (11)', traits: 'Adrenaline Rush (Bonus Action Dash + Temp HP). Greataxe +5 (1d12+3), Javelin +5 (1d6+3).' },
    'bandit': { cr: '1/8', type: 'Humanoid', size: 'Medium', ac: 12, hp: 11, speed: '30 ft.', init: '+1 (11)', traits: 'Scimitar +3 (1d6+1), Light Crossbow +3 (1d8+1).' },
    'cultist': { cr: '1/8', type: 'Humanoid', size: 'Medium', ac: 12, hp: 9, speed: '30 ft.', init: '+1 (11)', traits: 'Ritual Dagger +3 (1d4+1 + 1 necrotic).' },
    'guard': { cr: '1/8', type: 'Humanoid', size: 'Medium', ac: 16, hp: 11, speed: '30 ft.', init: '+1 (11)', traits: 'Spear +3 (1d6+1).' },
    'hobgoblin': { cr: '1/2', type: 'Fey', size: 'Medium', ac: 18, hp: 11, speed: '30 ft.', init: '+3 (13)', traits: 'Hobgoblin Warrior (2024 Fey). Pack Tactics. Longsword +3 (1d8+1 + 2d6 with Adv), Longbow +3 (1d8+1).' },
    'gnoll': { cr: '1/2', type: 'Fiend', size: 'Medium', ac: 15, hp: 27, speed: '30 ft.', init: '+1 (11)', traits: 'Gnoll Warrior (2024 Fiend). Rampage (Bonus Action move & Bite on bloodied/0 HP). Rend +4 (1d6+2), Bone Bow +3 (1d8+1).' },
    'lizardfolk': { cr: '1/2', type: 'Elemental', size: 'Medium', ac: 15, hp: 27, speed: '30 ft., swim 30 ft.', init: '+0 (10)', traits: 'Hold Breath. Multiattack (2): Bite +4 (1d6+2), Heavy Club +4 (1d8+2).' },
    'ghoul': { cr: '1', type: 'Undead', size: 'Medium', ac: 12, hp: 22, speed: '30 ft.', init: '+2 (12)', traits: 'Immune: Poison, Charmed, Exhaustion. Multiattack (2): Bite +4 (1d6+2), Claw +4 (1d4+2, DC 10 Con Paralyzed).' },
    'bugbear': { cr: '1', type: 'Fey', size: 'Medium', ac: 15, hp: 33, speed: '30 ft.', init: '+2 (12)', traits: 'Bugbear Warrior (2024 Fey). Abduct (no speed penalty grappling). Grab +4 (2d6+2, auto-grapple), Light Hammer +4 (2d4+2).' },
    'worg': { cr: '1/2', type: 'Fey', size: 'Large', ac: 13, hp: 26, speed: '50 ft.', init: '+1 (11)', traits: '2024 Fey. Bite +5 (1d8+3 piercing; auto-Prone on Large or smaller target).' },
    'dire wolf': { cr: '1', type: 'Beast', size: 'Large', ac: 14, hp: 22, speed: '50 ft.', init: '+2 (12)', traits: 'Pack Tactics. Bite +5 (1d10+3 piercing; auto-Prone on Huge or smaller target).' },
    'brown bear': { cr: '1', type: 'Beast', size: 'Large', ac: 11, hp: 22, speed: '40 ft., climb 30 ft.', init: '+1 (11)', traits: 'Multiattack: Bite +5 (1d8+3), Claw +5 (1d4+3; auto-Prone on Large or smaller).' },
    'polar bear': { cr: '2', type: 'Beast', size: 'Large', ac: 12, hp: 42, speed: '40 ft., swim 40 ft.', init: '+2 (12)', traits: 'Resist: Cold. Multiattack (2 Rend +7, 1d8+5).' },
    'ogre': { cr: '2', type: 'Giant', size: 'Large', ac: 11, hp: 68, speed: '40 ft.', init: '-1 (9)', traits: 'Greatclub +6 (2d8+4), Javelin +6 (2d6+4).' },
    'owlbear': { cr: '3', type: 'Monstrosity', size: 'Large', ac: 13, hp: 59, speed: '40 ft.', init: '+1 (11)', traits: 'Darkvision 60 ft. Multiattack (2 Rend +7, 2d8+5 slashing).' },
    'troll': { cr: '5', type: 'Giant', size: 'Large', ac: 15, hp: 94, speed: '30 ft.', init: '+1 (11)', traits: 'Regeneration 15 HP/turn (halted by Acid/Fire), Loathsome Limbs. Multiattack (3 Rend +7, 2d6+4).' },
    'yeti': { cr: '3', type: 'Monstrosity', size: 'Large', ac: 12, hp: 51, speed: '40 ft., climb 40 ft.', init: '+1 (11)', traits: 'Immune: Cold; Fear of Fire. Chilling Gaze (DC 13 Con, 2d4 cold + Paralyzed). Multiattack (2 Claw +6, 1d6+4 + 1d6 cold).' },
    'abominable yeti': { cr: '9', type: 'Monstrosity', size: 'Huge', ac: 15, hp: 137, speed: '40 ft., climb 40 ft.', init: '+4 (14)', traits: 'Immune: Cold. Cold Breath (30-ft. cone, 10d8 cold, DC 18 Con), Chilling Gaze (Bonus Action), 2 Claws +11.' },
    'frost giant': { cr: '8', type: 'Giant', size: 'Huge', ac: 15, hp: 149, speed: '40 ft.', init: '+2 (12)', traits: 'Immune: Cold. Multiattack (2 Frost Axe +9, 2d12+6 + 2d8 cold; or Great Boulder +9, 3d10+6 + Prone). War Cry (Bonus Action).' },
    'fire giant': { cr: '9', type: 'Giant', size: 'Huge', ac: 18, hp: 162, speed: '30 ft.', init: '+3 (13)', traits: 'Immune: Fire. Multiattack (2 Flame Sword +11, 4d6+7 + 3d6 fire; or Heated Rock +11).' },
    'hill giant': { cr: '5', type: 'Giant', size: 'Huge', ac: 13, hp: 105, speed: '40 ft.', init: '-1 (9)', traits: 'Multiattack (2 Tree Club +8, 3d8+5 + auto-Prone on Large or smaller; or Trash Lob +8).' },
    'young white dragon': { cr: '6', type: 'Dragon', size: 'Large', ac: 17, hp: 123, speed: '40 ft., burrow 20 ft., fly 80 ft., swim 40 ft.', init: '+3 (13)', traits: 'Immune: Cold. Cold Breath (30-ft. cone, 9d8 cold, DC 15 Con). Multiattack (3 Rend +7, 2d4+4 + 1d4 cold).' },
    'adult white dragon': { cr: '13', type: 'Dragon', size: 'Huge', ac: 18, hp: 200, speed: '40 ft., burrow 30 ft., fly 80 ft., swim 40 ft.', init: '+10 (20)', traits: 'Immune: Cold; Legendary Resistance (3/day, 4 in lair). Cold Breath (60-ft. cone, 12d8 cold, DC 19 Con). Multiattack (3 Rend +11, 2d6+6 + 1d8 cold).' },
    'adult red dragon': { cr: '17', type: 'Dragon', size: 'Huge', ac: 19, hp: 256, speed: '40 ft., climb 40 ft., fly 80 ft.', init: '+12 (22)', traits: 'Immune: Fire; Legendary Resistance (3/day, 4 in lair). Fire Breath (60-ft. cone, 17d6 fire, DC 21 Dex). Multiattack (3 Rend +14, 2d6+8 + 1d10 fire).' },
    'winter wolf': { cr: '3', type: 'Monstrosity', size: 'Large', ac: 13, hp: 75, speed: '50 ft.', init: '+1 (11)', traits: 'Immune: Cold; Pack Tactics. Cold Breath (15-ft. cone, 4d8 cold, DC 12 Con). Bite +6 (2d6+4; auto-Prone).' },
    'remorhaz': { cr: '11', type: 'Monstrosity', size: 'Huge', ac: 17, hp: 195, speed: '40 ft., burrow 30 ft.', init: '+5 (15)', traits: 'Immune: Cold, Fire; Heat Aura (3d6 fire). Bite +11 (3d6+7 + 4d6 fire, auto-Grapple & Swallow).' },
    'lich': { cr: '21', type: 'Undead', size: 'Medium', ac: 20, hp: 315, speed: '30 ft.', init: '+17 (27)', traits: 'Legendary Resistance (4/day); Spirit Jar. Multiattack (3 Eldritch Burst +12, 4d12+5 force/necrotic), Paralyzing Touch (DC 20 Con), Spellcasting.' },
    'vampire': { cr: '13', type: 'Undead', size: 'Medium', ac: 16, hp: 195, speed: '40 ft., climb 40 ft.', init: '+14 (24)', traits: 'Regeneration 20 HP; Legendary Resistance (3/day, 4 in lair). Multiattack (2 Grave Strike +9, 1d8+4 + 2d6 necrotic + auto-Grapple), Bite, Charm (Bonus Action).' },
    'mimic': { cr: '2', type: 'Monstrosity', size: 'Medium', ac: 12, hp: 58, speed: '20 ft.', init: '+1 (11)', traits: 'Adhesive (auto-Grapple DC 13). Bite +5 (1d8+3 + 1d8 acid), Pseudopod +5 (1d8+3 + auto-Grapple).' },
    'gelatinous cube': { cr: '2', type: 'Ooze', size: 'Large', ac: 6, hp: 63, speed: '15 ft.', init: '-4 (6)', traits: 'Transparent, Engulf (DC 12 Dex, 3d6 acid + 6d6/turn). Pseudopod +4 (3d6 acid).' },
    'beholder': { cr: '13', type: 'Aberration', size: 'Large', ac: 18, hp: 190, speed: '5 ft., fly 40 ft. (hover)', init: '+12 (22)', traits: 'Antimagic Cone (150 ft., Bonus Action orientation). 3 Eye Rays (DC 16), Legendary Eye Rays.' },
    'mind flayer': { cr: '7', type: 'Aberration', size: 'Medium', ac: 15, hp: 99, speed: '30 ft., fly 15 ft. (hover)', init: '+4 (14)', traits: 'Magic Resistance. Mind Blast (60-ft. cone, 6d8+4 psychic, DC 15 Int Stun), Tentacles +7 (auto-Grapple + Extract Brain).' },
    'tarrasque': { cr: '30', type: 'Monstrosity', size: 'Gargantuan', ac: 25, hp: 697, speed: '60 ft., burrow 40 ft.', init: '+18 (28)', traits: 'Reflective Carapace; Legendary Resistance (6/day). Multiattack (4 attacks +19), Thunderous Bellow (150-ft. cone, 12d12 thunder, DC 27 Con), Swallow.' }
  };

  function get(name, ruleset) {
    var k = key(name);
    var r = ruleset === '2024' ? '2024' : '2014';
    if (r === '2024') {
      if (S24[k]) return Object.assign({ name: name, ruleset: '2024', updated24: true }, S24[k]);
      if (S14[k]) {
        var b = S14[k];
        var iv = parseInt(b.init, 10) || 0;
        return Object.assign({ name: name, ruleset: '2024', updated24: false }, b, { init: (iv >= 0 ? '+' : '') + iv + ' (' + (10 + iv) + ')' });
      }
      return null;
    }
    if (S14[k]) return Object.assign({ name: name, ruleset: '2014', updated24: false }, S14[k]);
    return null;
  }

  return {
    get: get,
    stats2014: S14,
    stats2024: S24
  };
})();
