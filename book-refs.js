'use strict';
/* =====================================================================
   v70: Book page references (Book Pages drawer + inline page badges).
   Book titles, abbreviations and page numbers only - no book text.
   Used only when Settings > Playing > "Book Pages drawer" or
   "Inline page badges" is on (both off by default).
   ===================================================================== */
window.BOOK_REFS = (function () {
  var BOOKS = {
    PHB: "2014 Player's Handbook",
    PHB24: "2024 Player's Handbook",
    VGM: "Volo's Guide to Monsters",
    MPMM: "Monsters of the Multiverse",
    EEPC: "Elemental Evil Player's Companion",
    TTP: 'The Tortle Package',
    ERLW: 'Eberron: Rising from the Last War',
    WBTW: 'The Wild Beyond the Witchlight',
    SCAG: "Sword Coast Adventurer's Guide",
    MTOF: "Mordenkainen's Tome of Foes",
    GGR: "Guildmasters' Guide to Ravnica",
    MOOT: 'Mythic Odysseys of Theros',
    SCC: 'Strixhaven: A Curriculum of Chaos'
  };
  function abbr(b, r24) { return ({ PHB24: '2024 PHB', MTOF: 'MToF', WBTW: 'WBtW', MOOT: 'MOoT' })[b] || b; }

  /* races: [book, page] lists. 2014 = original printing(s) + MPMM reprint; 2024 = 2024 PHB for the 10 core species, else MPMM / supplement. */
  var RACES = {
    'human': { a: [['PHB', 29]], b: [['PHB24', 194]] },
    'elf': { a: [['PHB', 21]], b: [['PHB24', 189]] },
    'dwarf': { a: [['PHB', 18]], b: [['PHB24', 188]] },
    'halfling': { a: [['PHB', 26]], b: [['PHB24', 193]] },
    'dragonborn': { a: [['PHB', 32]], b: [['PHB24', 187]] },
    'gnome': { a: [['PHB', 35]], b: [['PHB24', 191]] },
    'half-elf': { a: [['PHB', 38]], b: [['PHB', 38]], bNote: 'not a 2024 PHB species' },
    'half-orc': { a: [['PHB', 40]], b: [['PHB', 40]], bNote: 'not a 2024 PHB species' },
    'tiefling': { a: [['PHB', 42]], b: [['PHB24', 197]] },
    'kobold': { a: [['VGM', 119], ['MPMM', 25]], b: [['MPMM', 25]] },
    'goliath': { a: [['EEPC', 10], ['VGM', 108], ['MPMM', 21]], b: [['PHB24', 192]] },
    'aasimar': { a: [['VGM', 104], ['MPMM', 7]], b: [['PHB24', 186]] },
    'tabaxi': { a: [['VGM', 113], ['MPMM', 33]], b: [['MPMM', 33]] },
    'tortle': { a: [['TTP', 3], ['MPMM', 34]], b: [['MPMM', 34]] },
    'goblin': { a: [['VGM', 119], ['MPMM', 20]], b: [['MPMM', 20]] },
    'firbolg': { a: [['VGM', 107], ['MPMM', 15]], b: [['MPMM', 15]] },
    'kenku': { a: [['VGM', 109], ['MPMM', 24]], b: [['MPMM', 24]] },
    'genasi': { a: [['EEPC', 7], ['MPMM', 16]], b: [['MPMM', 16]] },
    'warforged': { a: [['ERLW', 35]], b: [['ERLW', 35]] },
    'harengon': { a: [['WBTW', 13], ['MPMM', 22]], b: [['MPMM', 22]] },
    'aarakocra': { a: [['EEPC', 3], ['MPMM', 5]], b: [['MPMM', 5]] },
    'bugbear': { a: [['VGM', 119], ['MPMM', 8]], b: [['MPMM', 8]] },
    'centaur': { a: [['GGR', 15], ['MPMM', 9]], b: [['MPMM', 9]] },
    'changeling': { a: [['ERLW', 17], ['MPMM', 10]], b: [['MPMM', 10]] },
    'deep gnome': { a: [['EEPC', 5], ['MPMM', 11]], b: [['MPMM', 11]] },
    'duergar': { a: [['SCAG', 104], ['MPMM', 12]], b: [['MPMM', 12]] },
    'eladrin': { a: [['MTOF', 61], ['MPMM', 13]], b: [['MPMM', 13]] },
    'fairy': { a: [['WBTW', 12], ['MPMM', 14]], b: [['MPMM', 14]] },
    'hobgoblin': { a: [['VGM', 119], ['MPMM', 23]], b: [['MPMM', 23]] },
    'lizardfolk': { a: [['VGM', 111], ['MPMM', 26]], b: [['MPMM', 26]] },
    'orc': { a: [['VGM', 120], ['MPMM', 28]], b: [['PHB24', 195]] },
    'githyanki': { a: [['MTOF', 96], ['MPMM', 18]], b: [['MPMM', 18]] },
    'githzerai': { a: [['MTOF', 96], ['MPMM', 19]], b: [['MPMM', 19]] },
    'minotaur': { a: [['GGR', 18], ['MPMM', 27]], b: [['MPMM', 27]] },
    'satyr': { a: [['MOOT', 24], ['MPMM', 29]], b: [['MPMM', 29]] },
    'shadar-kai': { a: [['MTOF', 62], ['MPMM', 31]], b: [['MPMM', 31]] },
    'shifter': { a: [['ERLW', 33], ['MPMM', 32]], b: [['MPMM', 32]] },
    'triton': { a: [['VGM', 115], ['MPMM', 35]], b: [['MPMM', 35]] },
    'yuan-ti': { a: [['VGM', 120], ['MPMM', 36]], b: [['MPMM', 36]] },
    'leonin': { a: [['MOOT', 20]], b: [['MOOT', 20]] },
    'owlin': { a: [['SCC', 29]], b: [['SCC', 29]] }
  };
  var SPELLS14 = {"acid arrow": 259, "acid splash": 211, "aid": 211, "alarm": 211, "alter self": 211, "animal friendship": 212, "animal messenger": 212, "animal shapes": 212, "animate dead": 212, "animate objects": 213, "antilife shell": 213, "antimagic field": 213, "antipathy/sympathy": 214, "arcane eye": 214, "arcane gate": 214, "arcane hand": 218, "arcane lock": 215, "arcane sword": 262, "arcanist's magic aura": 263, "armor of agathys": 215, "arms of hadar": 215, "astral projection": 215, "augury": 215, "aura of life": 216, "aura of purity": 216, "aura of vitality": 216, "awaken": 216, "bane": 216, "banishing smite": 216, "banishment": 217, "barkskin": 217, "beacon of hope": 217, "beast sense": 217, "bestow curse": 218, "bigby's hand": 218, "black tentacles": 238, "blade barrier": 218, "blade ward": 218, "bless": 219, "blight": 219, "blinding smite": 219, "blindness/deafness": 219, "blink": 219, "blur": 219, "branding smite": 219, "burning hands": 220, "call lightning": 220, "calm emotions": 221, "chain lightning": 221, "charm person": 221, "chill touch": 221, "chromatic orb": 221, "circle of death": 221, "circle of power": 221, "clairvoyance": 222, "clone": 222, "cloud of daggers": 222, "cloudkill": 222, "color spray": 222, "command": 223, "commune": 223, "commune with nature": 224, "compelled duel": 224, "comprehend languages": 224, "compulsion": 224, "cone of cold": 224, "confusion": 224, "conjure animals": 225, "conjure barrage": 225, "conjure celestial": 225, "conjure elemental": 225, "conjure fey": 226, "conjure minor elementals": 226, "conjure volley": 226, "conjure woodland beings": 226, "contact other plane": 226, "contagion": 227, "contingency": 227, "continual flame": 227, "control water": 227, "control weather": 228, "cordon of arrows": 228, "counterspell": 228, "create food and water": 229, "create or destroy water": 229, "create undead": 229, "creation": 229, "crown of madness": 229, "crusader's mantle": 230, "cure wounds": 230, "dancing lights": 230, "darkness": 230, "darkvision": 230, "daylight": 230, "death ward": 230, "delayed blast fireball": 230, "demiplane": 231, "destructive wave": 231, "detect evil and good": 231, "detect magic": 231, "detect poison and disease": 231, "detect thoughts": 231, "dimension door": 233, "disguise self": 233, "disintegrate": 233, "dispel evil and good": 233, "dispel magic": 234, "dissonant whispers": 234, "divination": 234, "divine favor": 234, "divine word": 234, "dominate beast": 234, "dominate monster": 235, "dominate person": 235, "drawmij's instant summons": 235, "dream": 236, "druidcraft": 236, "earthquake": 236, "eldritch blast": 237, "elemental weapon": 237, "enhance ability": 237, "enlarge/reduce": 237, "ensnaring strike": 237, "entangle": 238, "enthrall": 238, "etherealness": 238, "evard's black tentacles": 238, "expeditious retreat": 238, "eyebite": 238, "fabricate": 239, "faerie fire": 239, "faithful hound": 261, "false life": 239, "fear": 239, "feather fall": 239, "feeblemind": 239, "feign death": 240, "find familiar": 240, "find steed": 240, "find the path": 240, "find traps": 241, "finger of death": 241, "fire bolt": 242, "fire shield": 242, "fire storm": 242, "fireball": 241, "flame blade": 242, "flame strike": 242, "flaming sphere": 242, "flesh to stone": 243, "floating disk": 282, "fly": 243, "fog cloud": 243, "forbiddance": 243, "forcecage": 243, "foresight": 244, "freedom of movement": 244, "freezing sphere": 263, "friends": 244, "gaseous form": 244, "gate": 244, "geas": 244, "gentle repose": 245, "giant insect": 245, "glibness": 245, "globe of invulnerability": 245, "glyph of warding": 245, "goodberry": 246, "grasping vine": 246, "grease": 246, "greater invisibility": 246, "greater restoration": 246, "guardian of faith": 246, "guards and wards": 248, "guidance": 248, "guiding bolt": 248, "gust of wind": 248, "hail of thorns": 249, "hallow": 249, "hallucinatory terrain": 249, "harm": 249, "haste": 250, "heal": 250, "healing word": 250, "heat metal": 250, "hellish rebuke": 250, "heroes' feast": 250, "heroism": 250, "hex": 251, "hideous laughter": 280, "hold monster": 251, "hold person": 251, "holy aura": 251, "hunger of hadar": 251, "hunter's mark": 251, "hypnotic pattern": 252, "ice storm": 252, "identify": 252, "illusory script": 252, "imprisonment": 252, "incendiary cloud": 253, "inflict wounds": 253, "insect plague": 254, "instant summons": 235, "invisibility": 254, "irresistible dance": 264, "jump": 254, "knock": 254, "legend lore": 254, "leomund's secret chest": 254, "leomund's tiny hut": 255, "lesser restoration": 255, "levitate": 255, "light": 255, "lightning arrow": 255, "lightning bolt": 255, "locate animals or plants": 256, "locate creature": 256, "locate object": 256, "longstrider": 256, "mage armor": 256, "mage hand": 256, "magic circle": 256, "magic jar": 257, "magic missile": 257, "magic mouth": 257, "magic weapon": 257, "magnificent mansion": 261, "major image": 258, "mass cure wounds": 258, "mass heal": 258, "mass healing word": 258, "mass suggestion": 258, "maze": 258, "meld into stone": 259, "melf's acid arrow": 259, "mending": 259, "message": 259, "meteor swarm": 259, "mind blank": 259, "minor illusion": 260, "mirage arcane": 260, "mirror image": 260, "mislead": 260, "misty step": 260, "modify memory": 261, "moonbeam": 261, "mordenkainen's faithful hound": 261, "mordenkainen's magnificent mansion": 261, "mordenkainen's private sanctum": 262, "mordenkainen's sword": 262, "move earth": 263, "nondetection": 263, "nystul's magic aura": 263, "otiluke's freezing sphere": 263, "otiluke's resilient sphere": 264, "otto's irresistible dance": 264, "pass without trace": 264, "passwall": 264, "phantasmal force": 264, "phantasmal killer": 265, "phantom steed": 265, "planar ally": 265, "planar binding": 265, "plane shift": 266, "plant growth": 266, "poison spray": 266, "polymorph": 266, "power word heal": 266, "power word kill": 266, "power word stun": 267, "prayer of healing": 267, "prestidigitation": 267, "prismatic spray": 267, "prismatic wall": 267, "private sanctum": 262, "produce flame": 269, "programmed illusion": 269, "project image": 270, "protection from energy": 270, "protection from evil and good": 270, "protection from poison": 270, "purify food and drink": 270, "raise dead": 270, "rary's telepathic bond": 270, "ray of enfeeblement": 271, "ray of frost": 271, "ray of sickness": 271, "regenerate": 271, "reincarnate": 271, "remove curse": 271, "resilient sphere": 264, "resistance": 272, "resurrection": 272, "reverse gravity": 272, "revivify": 272, "rope trick": 272, "sacred flame": 272, "sanctuary": 272, "scorching ray": 273, "scrying": 273, "searing smite": 274, "secret chest": 254, "see invisibility": 274, "seeming": 274, "sending": 274, "sequester": 274, "shapechange": 274, "shatter": 275, "shield": 275, "shield of faith": 275, "shillelagh": 275, "shocking grasp": 275, "silence": 275, "silent image": 276, "simulacrum": 276, "sleep": 276, "sleet storm": 276, "slow": 277, "spare the dying": 277, "speak with animals": 277, "speak with dead": 277, "speak with plants": 277, "spider climb": 277, "spike growth": 277, "spirit guardians": 278, "spiritual weapon": 278, "staggering smite": 278, "stinking cloud": 278, "stone shape": 278, "stoneskin": 278, "storm of vengeance": 279, "suggestion": 279, "sunbeam": 279, "sunburst": 279, "swift quiver": 279, "symbol": 280, "tasha's hideous laughter": 280, "telekinesis": 280, "telepathic bond": 270, "telepathy": 281, "teleport": 281, "teleportation circle": 282, "tenser's floating disk": 282, "thaumaturgy": 282, "thorn whip": 282, "thunderous smite": 282, "thunderwave": 282, "time stop": 283, "tiny hut": 255, "tongues": 283, "transport via plants": 283, "tree stride": 283, "true polymorph": 283, "true resurrection": 284, "true seeing": 284, "true strike": 284, "tsunami": 284, "unseen servant": 284, "vampiric touch": 285, "vicious mockery": 285, "wall of fire": 285, "wall of force": 285, "wall of ice": 285, "wall of stone": 287, "wall of thorns": 287, "warding bond": 287, "water breathing": 287, "water walk": 287, "web": 287, "weird": 288, "wind walk": 288, "wind wall": 288, "wish": 288, "witch bolt": 289, "word of recall": 289, "wrathful smite": 289, "zone of truth": 289};
  var SPELLS24 = {"acid arrow": 297, "acid splash": 239, "aid": 239, "alarm": 239, "alter self": 239, "animal friendship": 239, "animal messenger": 240, "animal shapes": 240, "animate dead": 240, "animate objects": 240, "antilife shell": 241, "antimagic field": 241, "antipathy/sympathy": 242, "arcane eye": 242, "arcane gate": 242, "arcane hand": 246, "arcane lock": 242, "arcane sword": 302, "arcane vigor": 242, "arcanist's magic aura": 302, "armor of agathys": 243, "arms of hadar": 243, "astral projection": 243, "augury": 244, "aura of life": 244, "aura of purity": 244, "aura of vitality": 244, "awaken": 244, "bane": 245, "banishing smite": 245, "banishment": 245, "barkskin": 245, "beacon of hope": 245, "beast sense": 245, "befuddlement": 245, "bestow curse": 246, "bigby's hand": 246, "black tentacles": 270, "blade barrier": 247, "blade ward": 247, "bless": 247, "blight": 247, "blinding smite": 247, "blindness/deafness": 248, "blink": 248, "blur": 248, "branding smite": 316, "burning hands": 248, "call lightning": 248, "calm emotions": 249, "chain lightning": 249, "charm monster": 249, "charm person": 249, "chill touch": 249, "chromatic orb": 249, "circle of death": 250, "circle of power": 250, "clairvoyance": 250, "clone": 251, "cloud of daggers": 251, "cloudkill": 251, "color spray": 251, "command": 251, "commune": 251, "commune with nature": 252, "compelled duel": 252, "comprehend languages": 252, "compulsion": 252, "cone of cold": 253, "confusion": 253, "conjure animals": 254, "conjure barrage": 254, "conjure celestial": 254, "conjure elemental": 254, "conjure fey": 255, "conjure minor elementals": 255, "conjure volley": 255, "conjure woodland beings": 255, "contact other plane": 255, "contagion": 256, "contingency": 256, "continual flame": 256, "control water": 256, "control weather": 257, "cordon of arrows": 258, "counterspell": 258, "create food and water": 258, "create or destroy water": 258, "create undead": 258, "creation": 259, "crown of madness": 259, "crusader's mantle": 259, "cure wounds": 259, "dancing lights": 259, "darkness": 260, "darkvision": 260, "daylight": 260, "death ward": 261, "delayed blast fireball": 261, "demiplane": 261, "destructive wave": 261, "detect evil and good": 261, "detect magic": 262, "detect poison and disease": 262, "detect thoughts": 262, "dimension door": 262, "disguise self": 262, "disintegrate": 263, "dispel evil and good": 263, "dispel magic": 264, "dissonant whispers": 264, "divination": 264, "divine favor": 265, "divine smite": 265, "divine word": 265, "dominate beast": 265, "dominate monster": 265, "dominate person": 266, "dragon's breath": 266, "drawmij's instant summons": 266, "dream": 266, "druidcraft": 266, "earthquake": 267, "eldritch blast": 267, "elemental weapon": 267, "elementalism": 267, "enhance ability": 268, "enlarge/reduce": 268, "ensnaring strike": 268, "entangle": 268, "enthrall": 269, "etherealness": 269, "evard's black tentacles": 270, "expeditious retreat": 270, "eyebite": 270, "fabricate": 271, "faerie fire": 271, "faithful hound": 300, "false life": 271, "fear": 271, "feather fall": 271, "feeblemind": 245, "feign death": 271, "find familiar": 272, "find steed": 272, "find the path": 273, "find traps": 273, "finger of death": 273, "fire bolt": 274, "fire shield": 274, "fire storm": 275, "fireball": 274, "flame blade": 275, "flame strike": 275, "flaming sphere": 275, "flesh to stone": 275, "floating disk": 332, "fly": 276, "fog cloud": 276, "forbiddance": 276, "forcecage": 276, "foresight": 276, "fount of moonlight": 277, "freedom of movement": 277, "freezing sphere": 302, "friends": 277, "gaseous form": 277, "gate": 277, "geas": 278, "gentle repose": 278, "giant insect": 279, "glibness": 279, "globe of invulnerability": 279, "glyph of warding": 279, "goodberry": 280, "grasping vine": 280, "grease": 280, "greater invisibility": 281, "greater restoration": 281, "guardian of faith": 281, "guards and wards": 282, "guidance": 282, "guiding bolt": 282, "gust of wind": 282, "hail of thorns": 283, "hallow": 283, "hallucinatory terrain": 283, "harm": 283, "haste": 284, "heal": 284, "healing word": 284, "heat metal": 284, "hellish rebuke": 284, "heroes' feast": 284, "heroism": 285, "hex": 285, "hideous laughter": 331, "hold monster": 285, "hold person": 286, "holy aura": 286, "hunger of hadar": 286, "hunter's mark": 287, "hypnotic pattern": 287, "ice knife": 287, "ice storm": 287, "identify": 287, "illusory script": 288, "imprisonment": 288, "incendiary cloud": 288, "inflict wounds": 288, "insect plague": 289, "instant summons": 266, "invisibility": 289, "irresistible dance": 303, "jallarzi's storm of radiance": 289, "jump": 290, "knock": 290, "legend lore": 290, "leomund's secret chest": 290, "leomund's tiny hut": 291, "lesser restoration": 291, "levitate": 291, "light": 292, "lightning arrow": 292, "lightning bolt": 292, "locate animals or plants": 292, "locate creature": 292, "locate object": 293, "longstrider": 293, "mage armor": 293, "mage hand": 293, "magic circle": 293, "magic jar": 294, "magic missile": 295, "magic mouth": 295, "magic weapon": 295, "magnificent mansion": 300, "major image": 295, "mass cure wounds": 296, "mass heal": 296, "mass healing word": 296, "mass suggestion": 296, "maze": 296, "meld into stone": 296, "melf's acid arrow": 297, "mending": 297, "message": 298, "meteor swarm": 298, "mind blank": 298, "mind sliver": 298, "mind spike": 298, "minor illusion": 298, "mirage arcane": 299, "mirror image": 299, "mislead": 299, "misty step": 299, "modify memory": 299, "moonbeam": 300, "mordenkainen's faithful hound": 300, "mordenkainen's magnificent mansion": 300, "mordenkainen's private sanctum": 301, "mordenkainen's sword": 302, "move earth": 302, "nondetection": 302, "nystul's magic aura": 302, "otiluke's freezing sphere": 302, "otiluke's resilient sphere": 303, "otto's irresistible dance": 303, "pass without trace": 303, "passwall": 304, "phantasmal force": 304, "phantasmal killer": 304, "phantom steed": 304, "planar ally": 304, "planar binding": 305, "plane shift": 305, "plant growth": 305, "poison spray": 306, "polymorph": 306, "power word fortify": 306, "power word heal": 306, "power word kill": 306, "power word stun": 306, "prayer of healing": 307, "prestidigitation": 307, "prismatic spray": 307, "prismatic wall": 308, "private sanctum": 301, "produce flame": 308, "programmed illusion": 309, "project image": 309, "protection from energy": 309, "protection from evil and good": 309, "protection from poison": 310, "purify food and drink": 310, "raise dead": 310, "rary's telepathic bond": 311, "ray of enfeeblement": 311, "ray of frost": 311, "ray of sickness": 311, "regenerate": 311, "reincarnate": 311, "remove curse": 312, "resilient sphere": 303, "resistance": 312, "resurrection": 312, "reverse gravity": 312, "revivify": 312, "rope trick": 312, "sacred flame": 313, "sanctuary": 313, "scorching ray": 313, "scrying": 313, "searing smite": 314, "secret chest": 290, "see invisibility": 314, "seeming": 314, "sending": 314, "sequester": 315, "shapechange": 315, "shatter": 316, "shield": 316, "shield of faith": 316, "shillelagh": 316, "shining smite": 316, "shocking grasp": 316, "silence": 316, "silent image": 317, "simulacrum": 317, "sleep": 317, "sleet storm": 317, "slow": 318, "sorcerous burst": 318, "spare the dying": 318, "speak with animals": 318, "speak with dead": 318, "speak with plants": 319, "spider climb": 319, "spike growth": 319, "spirit guardians": 319, "spiritual weapon": 319, "staggering smite": 320, "starry wisp": 320, "steel wind strike": 320, "stinking cloud": 321, "stone shape": 321, "stoneskin": 321, "storm of vengeance": 321, "suggestion": 321, "summon aberration": 322, "summon beast": 322, "summon celestial": 323, "summon construct": 324, "summon dragon": 324, "summon elemental": 325, "summon fey": 326, "summon fiend": 326, "summon undead": 328, "sunbeam": 329, "sunburst": 329, "swift quiver": 329, "symbol": 329, "synaptic static": 330, "tasha's bubbling cauldron": 330, "tasha's hideous laughter": 331, "telekinesis": 331, "telepathic bond": 311, "telepathy": 331, "teleport": 331, "teleportation circle": 332, "tenser's floating disk": 332, "thaumaturgy": 333, "thorn whip": 333, "thunderclap": 333, "thunderous smite": 334, "thunderwave": 334, "time stop": 334, "tiny hut": 291, "toll the dead": 334, "tongues": 334, "transport via plants": 334, "tree stride": 335, "true polymorph": 335, "true resurrection": 336, "true seeing": 336, "true strike": 336, "tsunami": 336, "unseen servant": 336, "vampiric touch": 337, "vicious mockery": 337, "vitriolic sphere": 337, "wall of fire": 338, "wall of force": 338, "wall of ice": 339, "wall of stone": 339, "wall of thorns": 339, "warding bond": 340, "water breathing": 340, "water walk": 340, "web": 340, "weird": 341, "wind walk": 341, "wind wall": 341, "wish": 341, "witch bolt": 343, "word of radiance": 343, "word of recall": 343, "wrathful smite": 343, "yolande's regal presence": 343, "zone of truth": 343};
  var FEATS14 = {"actor": 165, "alert": 165, "athlete": 165, "charger": 165, "crossbow expert": 165, "defensive duelist": 165, "dual wielder": 165, "dungeon delver": 166, "durable": 166, "elemental adept": 166, "grappler": 167, "great weapon master": 167, "healer": 167, "heavily armored": 167, "heavy armor master": 167, "inspiring leader": 167, "keen mind": 167, "lightly armored": 167, "linguist": 167, "lucky": 167, "mage slayer": 168, "magic initiate": 168, "martial adept": 168, "medium armor master": 168, "mobile": 168, "moderately armored": 168, "mounted combatant": 168, "observant": 168, "polearm master": 168, "resilient": 168, "ritual caster": 169, "savage attacker": 169, "sentinel": 169, "sharpshooter": 170, "shield master": 170, "skilled": 170, "skulker": 170, "spell sniper": 170, "tavern brawler": 170, "tough": 170, "war caster": 170, "weapon master": 170};
  var FEATS24 = {"actor": 202, "alert": 200, "archery": 209, "athlete": 202, "blessed warrior": 110, "blind fighting": 209, "boon of combat prowess": 210, "boon of dimensional travel": 210, "boon of energy resistance": 210, "boon of fate": 210, "boon of fortitude": 210, "boon of irresistible offense": 211, "boon of recovery": 211, "boon of skill": 211, "boon of speed": 211, "boon of spell recall": 211, "boon of the night spirit": 211, "boon of truesight": 211, "charger": 202, "chef": 202, "crafter": 200, "crossbow expert": 203, "crusher": 203, "defense": 209, "defensive duelist": 203, "druidic warrior": 120, "dual wielder": 203, "dueling": 209, "durable": 203, "elemental adept": 203, "fey-touched": 204, "grappler": 204, "great weapon fighting": 209, "great weapon master": 204, "healer": 201, "heavily armored": 204, "heavy armor master": 204, "inspiring leader": 204, "interception": 209, "keen mind": 205, "lightly armored": 205, "lucky": 201, "mage slayer": 205, "magic initiate": 201, "martial weapon training": 205, "medium armor master": 205, "moderately armored": 205, "mounted combatant": 205, "musician": 201, "observant": 205, "piercer": 206, "poisoner": 206, "polearm master": 206, "protection": 209, "resilient": 206, "ritual caster": 206, "savage attacker": 201, "sentinel": 207, "shadow-touched": 207, "sharpshooter": 207, "shield master": 207, "skill expert": 207, "skilled": 201, "skulker": 208, "slasher": 208, "speedy": 208, "spell sniper": 208, "tavern brawler": 202, "telekinetic": 208, "telepathic": 208, "thrown weapon fighting": 210, "tough": 202, "two-weapon fighting": 210, "unarmed fighting": 210, "war caster": 209, "weapon master": 209};
  /* subrace / lineage names stored in the Race field -> base race */
  var SUBS = {
    'hill dwarf': 'dwarf', 'mountain dwarf': 'dwarf', 'high elf': 'elf', 'wood elf': 'elf', 'drow': 'elf', 'dark elf': 'elf',
    'lightfoot halfling': 'halfling', 'stout halfling': 'halfling', 'rock gnome': 'gnome', 'forest gnome': 'gnome',
    'svirfneblin': 'deep gnome', 'gray dwarf': 'duergar', 'yuan-ti pureblood': 'yuan-ti', 'pureblood': 'yuan-ti'
  };
  var CLASSES = {
    'barbarian': [46, 50], 'bard': [51, 58], 'cleric': [56, 68], 'druid': [64, 78], 'fighter': [70, 90], 'monk': [76, 100],
    'paladin': [82, 108], 'ranger': [89, 118], 'rogue': [94, 128], 'sorcerer': [99, 138], 'warlock': [105, 152], 'wizard': [112, 164]
  };
  var CLASS_NAMES = ['Barbarian', 'Bard', 'Cleric', 'Druid', 'Fighter', 'Monk', 'Paladin', 'Ranger', 'Rogue', 'Sorcerer', 'Warlock', 'Wizard'];
  var SUBCLASSES = {
    '2014': {"Barbarian": {"path of the berserker": 49, "path of the totem warrior": 50}, "Bard": {"college of lore": 54, "college of valor": 55}, "Cleric": {"knowledge domain": 59, "life domain": 60, "light domain": 60, "nature domain": 61, "tempest domain": 62, "trickery domain": 62, "war domain": 63}, "Druid": {"circle of the land": 68, "circle of the moon": 69}, "Fighter": {"battle master": 73, "champion": 72, "eldritch knight": 74}, "Monk": {"way of shadow": 80, "way of the four elements": 80, "way of the open hand": 79}, "Paladin": {"oath of devotion": 85, "oath of the ancients": 86, "oath of vengeance": 87}, "Ranger": {"beast master": 93, "hunter": 93}, "Rogue": {"arcane trickster": 97, "assassin": 97, "thief": 97}, "Sorcerer": {"draconic bloodline": 102, "wild magic": 103}, "Warlock": {"the archfey": 108, "the fiend": 109, "the great old one": 109}, "Wizard": {"school of abjuration": 115, "school of conjuration": 116, "school of divination": 116, "school of enchantment": 117, "school of evocation": 117, "school of illusion": 118, "school of necromancy": 118, "school of transmutation": 119}},
    '2024': {"Barbarian": {"path of the berserker": 54, "path of the wild heart": 55, "path of the world tree": 56, "path of the zealot": 57}, "Bard": {"college of dance": 64, "college of glamour": 65, "college of lore": 66, "college of valor": 67}, "Cleric": {"life domain": 73, "light domain": 74, "trickery domain": 75, "war domain": 76}, "Druid": {"circle of the land": 84, "circle of the moon": 86, "circle of the sea": 87, "circle of the stars": 88}, "Fighter": {"battle master": 93, "champion": 96, "eldritch knight": 96, "psi warrior": 98}, "Monk": {"warrior of mercy": 104, "warrior of shadow": 105, "warrior of the elements": 106, "warrior of the open hand": 107}, "Paladin": {"oath of devotion": 113, "oath of glory": 114, "oath of the ancients": 115, "oath of vengeance": 116}, "Ranger": {"beast master": 123, "fey wanderer": 124, "gloom stalker": 125, "hunter": 127}, "Rogue": {"arcane trickster": 132, "assassin": 134, "soulknife": 135, "thief": 137}, "Sorcerer": {"aberrant sorcery": 145, "clockwork sorcery": 146, "draconic sorcery": 148, "wild magic sorcery": 149}, "Warlock": {"archfey patron": 159, "celestial patron": 160, "fiend patron": 161, "great old one patron": 162}, "Wizard": {"abjurer": 172, "diviner": 173, "evoker": 174, "illusionist": 175}}
  };
  /* short subclass names the builder / Quick character may write, e.g. "Wizard 3 (Evocation)" */
  var SUB_ALIAS = {
    'berserker': 'path of the berserker', 'totem warrior': 'path of the totem warrior', 'totem': 'path of the totem warrior', 'wild heart': 'path of the wild heart', 'world tree': 'path of the world tree', 'zealot': 'path of the zealot',
    'lore': 'college of lore', 'valor': 'college of valor', 'dance': 'college of dance', 'glamour': 'college of glamour',
    'life': 'life domain', 'light': 'light domain', 'trickery': 'trickery domain', 'war': 'war domain', 'knowledge': 'knowledge domain', 'nature': 'nature domain', 'tempest': 'tempest domain',
    'land': 'circle of the land', 'moon': 'circle of the moon', 'sea': 'circle of the sea', 'stars': 'circle of the stars',
    'open hand': 'way of the open hand', 'shadow': 'way of shadow', 'four elements': 'way of the four elements',
    'devotion': 'oath of devotion', 'ancients': 'oath of the ancients', 'vengeance': 'oath of vengeance', 'glory': 'oath of glory',
    'draconic': 'draconic bloodline', 'wild magic': 'wild magic', 'fiend': 'the fiend', 'archfey': 'the archfey', 'great old one': 'the great old one',
    'abjuration': 'school of abjuration', 'conjuration': 'school of conjuration', 'divination': 'school of divination', 'enchantment': 'school of enchantment',
    'evocation': 'school of evocation', 'illusion': 'school of illusion', 'necromancy': 'school of necromancy', 'transmutation': 'school of transmutation'
  };
  var SUB_ALIAS_2024 = { 'draconic': 'draconic sorcery', 'open hand': 'warrior of the open hand', 'shadow': 'warrior of shadow', 'four elements': 'warrior of the elements', 'elements': 'warrior of the elements', 'mercy': 'warrior of mercy',
    'fiend': 'fiend patron', 'archfey': 'archfey patron', 'great old one': 'great old one patron', 'celestial': 'celestial patron',
    'abjuration': 'abjurer', 'divination': 'diviner', 'evocation': 'evoker', 'illusion': 'illusionist' };
  var BACKGROUNDS = {
    '2014': { 'acolyte': 127, 'charlatan': 128, 'criminal': 129, 'criminal (spy)': 130, 'spy': 130, 'entertainer': 130, 'entertainer (gladiator)': 131, 'gladiator': 131, 'folk hero': 131, 'guild artisan': 132, 'guild artisan (guild merchant)': 133, 'guild merchant': 133, 'hermit': 134, 'noble': 135, 'noble (knight)': 136, 'knight': 136, 'outlander': 136, 'sage': 137, 'sailor': 139, 'sailor (pirate)': 139, 'pirate': 139, 'soldier': 140, 'urchin': 141 },
    '2024': { 'acolyte': 178, 'artisan': 179, 'charlatan': 180, 'criminal': 180, 'entertainer': 180, 'farmer': 180, 'guard': 181, 'guide': 181, 'hermit': 182, 'merchant': 182, 'noble': 183, 'sage': 183, 'sailor': 184, 'scribe': 184, 'soldier': 185, 'wayfarer': 185 }
  };
  var FEATS = {
    '2014': FEATS14,
    '2024': FEATS24
  };
  var SPELLS = { '2014': SPELLS14, '2024': SPELLS24 };
  var QUICK = {
    '2014': [['Ability Checks', 174], ['Adventuring & Resting', 186], ['Combat', 189], ['Spellcasting', 201], ['Equipment & Weapons', 145], ['Conditions', 290]],
    '2024': [['Playing the Game / D20 Tests', 10], ['Combat', 23], ['Equipment', 213], ['Spellcasting', 235], ['Rules Glossary & Conditions', 360]]
  };
  var FAMILIAR = { '2014': 240, '2024': 272 };

  function norm(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/[\u2019\u2018\u0060\u00b4]/g, "'").replace(/[\u2013\u2014]/g, '-').replace(/\s+/g, ' ').trim();
  }
  function refText(refs, r24) {
    return refs.map(function (x) { return abbr(x[0]) + ' p. ' + x[1]; }).join(' / ');
  }
  function raceKey(txt) {
    var t = norm(txt).replace(/\(.*?\)/g, ' ').replace(/\s+/g, ' ').trim();
    if (!t) return null;
    if (RACES[t]) return t;
    if (SUBS[t]) return SUBS[t];
    var keys = Object.keys(RACES).concat(Object.keys(SUBS));
    // longest contained name wins ("Autumn Eladrin" -> eladrin, "Deep Gnome" before "gnome", "Half-Elf" before "elf")
    var best = null;
    keys.forEach(function (k) {
      var rx = new RegExp('(^|[^a-z])' + k.replace(/[-]/g, '[- ]') + '([^a-z]|$)');
      if (rx.test(t) && (!best || k.length > best.length)) best = k;
    });
    if (!best) return null;
    return SUBS[best] || best;
  }
  function raceLabel(k) { return k.replace(/(^|[ -])[a-z]/g, function (c) { return c.toUpperCase(); }).replace('Yuan-Ti', 'Yuan-ti').replace('Shadar-Kai', 'Shadar-kai'); }
  function raceRef(txt, r24) {
    var k = raceKey(txt);
    if (!k) return null;
    var e = RACES[k], refs = r24 ? e.b : e.a;
    return { key: k, name: raceLabel(k), refs: refs, text: refText(refs), note: r24 && e.bNote ? e.bNote : '' };
  }
  function subclassPage(cls, sub, r24) {
    var m = SUBCLASSES[r24 ? '2024' : '2014'][cls]; if (!m || !sub) return null;
    var t = norm(sub);
    if (m[t]) return m[t];
    var al = r24 && SUB_ALIAS_2024[t] ? SUB_ALIAS_2024[t] : SUB_ALIAS[t];
    if (al && m[al]) return m[al];
    var hit = null;
    Object.keys(m).forEach(function (k) { if (!hit && (k.indexOf(t) >= 0 || t.indexOf(k) >= 0)) hit = k; });
    return hit ? m[hit] : null;
  }
  /* class_level text -> [{ cls, sub, page, subPage }] (supports multiclass "Fighter 2 / Wizard 3 (Evoker)") */
  function classRefs(txt, r24) {
    var t = String(txt || ''), out = [];
    var parts = t.split(/\s*[\/|;]\s*/);
    parts.forEach(function (p) {
      var pn = norm(p), found = null;
      CLASS_NAMES.forEach(function (c) { var i = pn.search(new RegExp('(^|[^a-z])' + c.toLowerCase() + '([^a-z]|$)')); if (i >= 0 && (!found || i < found.i)) found = { c: c, i: i }; });
      if (!found) return;
      var sub = '', m = p.match(/\(([^)]*)\)/);
      if (m) sub = m[1].trim();
      var pg = CLASSES[found.c.toLowerCase()][r24 ? 1 : 0];
      out.push({ cls: found.c, sub: sub, page: pg, subPage: sub ? subclassPage(found.c, sub, r24) : null });
    });
    return out;
  }
  function backgroundRef(txt, r24) {
    var t = norm(txt); if (!t) return null;
    var m = BACKGROUNDS[r24 ? '2024' : '2014'];
    if (m[t] != null) return { page: m[t] };
    var base = t.replace(/\s*\(.*\)\s*$/, '');
    if (m[base] != null) return { page: m[base] };
    return null;
  }
  function spellKey(name) {
    var t = norm(name).replace(/\s*[*†‡]+\s*$/, '').replace(/\s*\((?:r|ritual|c|concentration)\)\s*$/, '').trim();
    return t;
  }
  function spellPage(name, r24) {
    var m = SPELLS[r24 ? '2024' : '2014'], k = spellKey(name);
    if (!k) return null;
    if (m[k] != null) return m[k];
    var k2 = k.replace(/\s*\([^)]*\)\s*$/, '').trim();
    if (k2 && m[k2] != null) return m[k2];
    return null;
  }
  function featPage(name, r24) {
    var m = FEATS[r24 ? '2024' : '2014'], k = norm(name).replace(/\s*\(.*$/, '').trim();
    return m[k] != null ? m[k] : null;
  }
  /* feats written on the sheet: "Feat (level 4): Alert. ...", "Origin Feat: Alert. ...", "Fighting Style: Archery. ..." (2024),
     or a line that starts with a feat name. */
  function featsOnSheet(d, r24) {
    var txt = String((d && d.features) || '') + '\n' + String((d && d.additional_features) || '');
    var out = [], seen = {};
    txt.split(/\r?\n/).forEach(function (line) {
      var l = line.trim(); if (!l) return;
      var cand = null;
      var m = l.match(/^(?:Origin Feat|Versatile Origin Feat|Feat(?: \(level \d+\))?|Epic Boon(?: Feat)?)\s*:\s*(.+)$/i);
      if (m) cand = m[1];
      else if (r24 && (m = l.match(/^Fighting Style(?: Feat)?\s*:\s*(.+)$/i))) cand = m[1];
      else cand = l;
      if (cand == null) return;
      var nm = cand.split(/\s*(?:\.|\(|,|;|\u2014| - )\s*/)[0].trim();
      if (!nm) return;
      var pg = featPage(nm, r24);
      if (pg == null && !m) return;   // plain lines only count when they start with a known feat
      var key = norm(nm);
      if (seen[key]) return; seen[key] = true;
      out.push({ name: nm, page: pg });
    });
    return out;
  }
  function spellsOnSheet(d) {
    var out = [];
    function add(level, key) {
      String((d && d[key]) || '').split(/\r?\n/).forEach(function (s) {
        s = s.trim(); if (s) out.push({ level: level, name: s });
      });
    }
    add(0, 'cantrips');
    for (var n = 1; n <= 9; n++) add(n, 'spells_' + n);
    return out;
  }
  function bookName(b) { return BOOKS[b] || b; }
  function legend(refsUsed) {
    var order = ['PHB', 'PHB24', 'VGM', 'MPMM', 'EEPC', 'TTP', 'ERLW', 'WBTW', 'SCAG', 'MTOF', 'GGR', 'MOOT', 'SCC'];
    return order.filter(function (b) { return refsUsed[b]; }).map(function (b) { return abbr(b) + ' = ' + BOOKS[b]; });
  }
  function counts() {
    return { races: Object.keys(RACES).length, classes: CLASS_NAMES.length,
      backgrounds2014: Object.keys(BACKGROUNDS['2014']).length, backgrounds2024: Object.keys(BACKGROUNDS['2024']).length,
      feats2014: Object.keys(FEATS['2014']).length, feats2024: Object.keys(FEATS['2024']).length,
      spells2014: Object.keys(SPELLS['2014']).length, spells2024: Object.keys(SPELLS['2024']).length };
  }
  return { BOOKS: BOOKS, abbr: abbr, bookName: bookName, raceRef: raceRef, raceKey: raceKey, classRefs: classRefs, backgroundRef: backgroundRef,
    spellPage: spellPage, featPage: featPage, featsOnSheet: featsOnSheet, spellsOnSheet: spellsOnSheet, legend: legend, refText: refText,
    quick: function (r24) { return QUICK[r24 ? '2024' : '2014']; }, familiarPage: function (r24) { return FAMILIAR[r24 ? '2024' : '2014']; }, counts: counts,
    data: { RACES: RACES, CLASSES: CLASSES, SUBCLASSES: SUBCLASSES, BACKGROUNDS: BACKGROUNDS, FEATS: FEATS, SPELLS: SPELLS } };
})();
