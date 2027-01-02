'use strict';
/* v35: Help page (help.html). Static help for the whole app: search with highlights and jump-to results,
   an index of sections, a glossary and a "What's new" list. Always available, also offline (cached by the service worker). */
(function () {
  var app = document.getElementById('app');
  function h(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'html') n.innerHTML = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c != null) n.append(c); });
    return n;
  }
  // Content helpers: p(text) or p([text, ['b', bold], ...]); list of items; heading
  function rich(parts) {
    if (typeof parts === 'string') return [document.createTextNode(parts)];
    return parts.map(function (x) { return typeof x === 'string' ? document.createTextNode(x) : h(x[0], { text: x[1] }); });
  }
  function p(parts, cls) { return h('p', cls ? { class: cls } : {}, rich(parts)); }
  function ul(items) { return h('ul', {}, items.map(function (it) { return h('li', {}, rich(it)); })); }
  function ol(items) { return h('ol', {}, items.map(function (it) { return h('li', {}, rich(it)); })); }
  var b = function (t) { return ['b', t]; };

  /* ---------- sections ---------- */
  var SECTIONS = [];
  function sec(id, title, kids) { SECTIONS.push({ id: id, title: title, kids: kids }); }

  sec('getting-started', 'Getting started', [
    p('Character Sheets keeps D&D character and familiar sheets on this device. Nothing is uploaded to a server: sheets, portraits and settings are saved in this browser, and changes save automatically as you type.'),
    ol([
      'Tap “+ New character” on the home screen and choose how to start (see New character).',
      'Fill in the sheet. It saves by itself; the word “Saved” shows at the top of a sheet.',
      'Use the ⚙ Settings button at the top right to turn features on or off.',
      'Back up now and then with “Back up all” at the bottom of the home screen, because a phone or browser can clear website data.'
    ].map(function (s) { return s; })),
    p(['Add the app to your home screen to use it like an app. After it has loaded once, it also works offline. The version number is shown at the bottom of the home screen.'])
  ]);

  sec('character-sheets', 'Character sheets', [
    p('Each sheet is a card on the home screen. Tap a card to open it. Each card also has Duplicate, Notes and Delete.'),
    ul([
      [b('Tabs.'), ' A character sheet has Main, Skills, Combat, Story and Spells tabs, plus a Play tab when Play mode is on. A familiar sheet has its own tabs.'],
      [b('Portrait.'), ' Choose a photo on the Main tab, and move it up or down to set how it prints. With Character art on, “Create art from description” can make a picture instead.'],
      [b('Background picker.'), ' On the character sheet, pick one of the 2014 backgrounds (or Custom…) and optionally apply its skills, tools, languages and feature.'],
      [b('Spell drop-downs.'), ' On the Spells tab, pick spells from a searchable list of 2014 spells, or type your own names. An optional filter shows only your class’s spells.'],
      [b('Share.'), ' Share sends a copy of one sheet to another device as a QR code or a file. The other device adds it as a new sheet.'],
      [b('PDF.'), ' The PDF button at the top of a sheet, or “Print / PDF” at the bottom, makes a printable sheet (see Print & PDF).']
    ]),
    p('A locked sheet (padlock) shows a small lock on its card, and a locked sheet cannot be deleted until it is unlocked.')
  ]);

  sec('new-character', 'New character', [
    p('“+ New character” opens a chooser. Which choices appear depends on the Character builder and Quick character switches:'),
    ul([
      [b('Blank sheet.'), ' An empty character sheet that you fill in yourself. If both switches are off, “+ New character” opens a blank sheet directly.'],
      [b('Step by step.'), ' The character builder (needs the Character builder switch). Choose race, class, background, ability scores and more, one step at a time, from 2014 rules content or your own entries. From version 56 the Race step lists all 20 playable races that have minis (the 9 core races plus Kobold, Goliath, Aasimar, Tabaxi, Tortle, Goblin, Firbolg, Kenku, Genasi, Warforged and Harengon), with their subraces where they have them. On the ability score step you can use the standard array, roll scores with per-roll buttons, or type scores.'],
      [b('Quick character.'), ' (Needs the Quick character switch.) Pick a level and get a complete, ready-to-play character in one tap. From version 56 its Race option lists the same 20 playable races as the builder.']
    ])
  ]);

  sec('familiars', 'Familiars', [
    p('“+ New familiar” opens its own chooser, like New character:'),
    ul([
      [b('Blank sheet.'), ' An empty familiar sheet.'],
      [b('Step by step.'), ' Choose a type, spirit, owner and portrait, one step at a time.'],
      [b('Quick familiar.'), ' Pick a type and spirit and get a ready-to-play familiar.']
    ]),
    ul([
      [b('Type drop-down & 2014 / 2024 switch.'), ' Step by step and Quick familiar include a default-visible 2014 Rules | 2024 Rules switch (defaulting to 2014 and locked once created). Pick a familiar form from the chosen ruleset (2024 expands Find Familiar to CR 0 beasts and adds Skeleton, Slaad Tadpole, Sphinx of Wonder and Venomous Snake to Pact of the Chain) to fill in its stats, or type your own. The groups include the Pact of the Chain forms and a “DM’s OK” group (homunculus, imp, quasit and pseudodragon). On a blank familiar sheet there are also “Custom…” (type anything; no stats are filled) and “Other animals”. The Type fills stats only while the familiar is being created; on an existing familiar it only changes the Type text.'],
      [b('Spirit drop-down.'), ' No spirit type, Celestial, Fey or Fiend. It sets the creature type shown for the familiar.'],
      [b('Linking.'), ' With the Familiar link switch on, a familiar can be linked to its character. The character shows a Familiar row, the familiar shows “Familiar of”, and the home screen card shows a tag. The sheets stay separate. Link or unlink from those rows, or choose the owner while creating the familiar. Deleting a character keeps its familiars; they are just unlinked.']
    ])
  ]);

  sec('play-dice', 'Play mode & dice', [
    ul([
      [b('Play mode.'), ' Adds a Play tab to characters for things that change during a game: current and temporary HP, spell slots (tap a filled pip to use a slot, an empty one to get it back), hit dice and short rests, death saves, and long rest.'],
      [b('Dice roller.'), ' Tap skills, saves, abilities, initiative and attacks to roll them. A dice tray button (🎲) opens the tray with other dice and recent rolls.'],
      [b('Conditions & concentration.'), ' Mark conditions and the spell you are concentrating on. These still work on a locked sheet.'],
      [b('Sounds and haptics.'), ' With Sounds on, rolls play dice sounds; with Haptics on, the device buzzes (not supported on every device).'],
      [b('Auto-math.'), ' When on, the app calculates modifiers, proficiency, skills, saves, passive Perception, initiative and spell DC/attack. It never overwrites numbers you typed without asking.']
    ])
  ]);

  sec('level-up', 'Level up', [
    p('With the Level-up helper on, characters show an “⬆ Level up” button on the Main tab. It walks through HP, spell slots, new features, ability score improvements and new spells, and shows a preview before applying.'),
    ul([
      'Type the class and level on the Main tab first (for example “Wizard 2”).',
      'It handles one class at a time; multiclass characters are not supported.',
      'After a level up, a banner offers Undo.',
      'A locked sheet asks you to unlock it first.'
    ])
  ]);

  sec('lock-mode', 'Lock mode', [
    p('With Lock mode on, each sheet has a padlock button at the top. A locked sheet keeps its stats read-only, so they are not changed by accident. Play, dice, conditions, notes, share and print still work. Tap the padlock and confirm to unlock. Locked sheets cannot be deleted from the home screen. Turning the Lock mode switch off hides the padlocks and leaves every sheet editable.')
  ]);

  sec('settings', 'Every Settings switch', [
    p('Open Settings with the ⚙ button at the top right. Settings are saved on this device.'),
    p('Settings is organized into sections. The menu lists Sheet & building, Playing, Sound & feel, Table & DM and Backup & data, and each switch section shows how many of its switches are on, such as “5 of 6 on”. Tap a section to see its switches; ‹ Back returns to the menu, and opening Settings again starts at the menu. Table & DM holds Table connect, Table map, DM tools and Keep ghost tokens, with Drifting clouds, Birds, Mini-style tokens, the weather add-ons, Map ping, Map props and Peeking wildlife under a “Map add-ons” subheading. Backup & data has the same Export all / Import and Back up all / Restore buttons as the home screen, kept as separate buttons. Type in the “Search settings…” box to find a switch from any section and change it right there; clear the search to return to the menu.'),
    h('div', { class: 'helptablewrap' }, [h('table', { class: 'helptable', id: 'help-settings-table' }, [
      h('thead', {}, [h('tr', {}, [h('th', { text: 'Switch' }), h('th', { text: 'Default' }), h('th', { text: 'What it does' })])]),
      h('tbody', {}, [
        ['Play mode', 'On', 'A Play tab on characters: HP, spell slots, hit dice, death saves, rests.'],
        ['Dice roller', 'On', 'Tap skills, saves, abilities, initiative and attacks to roll. Adds the dice tray button.'],
        ['Auto-math', 'Off', 'Calculates modifiers, proficiency, skills, saves, passive Perception, initiative and spell DC/attack. Never overwrites numbers you typed without asking.'],
        ['Character builder', 'On', 'Offers “Step by step” in the New character and New familiar choosers.'],
        ['Quick character', 'On', 'Offers “Quick character” (and “Quick familiar”) in the choosers: pick a level and get a ready-to-play character.'],
        ['Level-up helper', 'On', 'A Level up button on characters: HP, slots, features, ability score improvements and new spells, with a preview and Undo.'],
        ['Appearance', 'Match device', 'Light, Dark or Match device for the app screens. Printed PDFs always stay parchment.'],
        ['Character art', 'On', 'A “Create art from description” button next to the portrait photo picker. Uploading your own photo always works.'],
        ['Sounds', 'Off', 'Dice sounds on rolls, with a flourish for a natural 20 and a low sound for a natural 1; also damage, heal and long rest. On iPhone the ring/silent switch mutes web sounds.'],
        ['Familiar link', 'On', 'Link a familiar sheet to its character: a Familiar row on the character, a “Familiar of” line on the familiar, and a tag on the home screen.'],
        ['Lock mode', 'On', 'A padlock button on each sheet. A locked sheet keeps its stats read-only; Play, dice, conditions, share and print still work.'],
        ['Notes button', 'Off', 'A floating \uD83D\uDCDD Notes button on character and familiar screens (and the table map), next to Ambient noise. It opens the same notes as the card\u2019s Notes button on the home screen in a pop-up; closing it returns you to where you were.'],
        ['Haptics', 'On', 'A buzz on rolls, stronger for a natural 20 or 1.'],
        ['Table connect', 'Off', 'Adds “Join table” to each character: join the DM’s session with a code or QR. Only a short summary is shared (name, portrait, HP, AC, conditions, spell slots, concentration), never the full sheet or notes.'],
        ['Table map', 'Off', 'Shows a “Map” button on a character that has joined the table. On the DM page it adds a Map tab.'],
        ['Drifting clouds', 'Off', 'DM map add-on: pale, see-through clouds drift slowly across the map with faint shadows. Master switch: when on, each table can have its own clouds, set on the DM page\u2019s Map tab.'],
        ['Birds', 'Off', 'DM map add-on: every so often a small flock or a lone raven glides across the map. Master switch: when on, each table can have its own birds, set on the DM page\u2019s Map tab.'],
        ['Mini-style tokens', 'Off', 'DM map add-on: tokens stand up as sculpted 3D tabletop minis on round stands in the token’s color, with shadows: characters show their 2014 class mini (Male or Female), monsters their 2014 Monster Manual mini, and monsters take their 2014 size on the grid. Master switch: when on, each table can use mini-style tokens, set on the DM page’s Map tab. Off: plain colored circle tokens.'],
        ['Snow & blizzard', 'Off', 'DM map add-on: drifting snowflakes (Light snow) or wind-swept snow streaks and flurries (Blizzard), great for Icewind Dale. Master switch: when on, each table chooses Off, Light snow or Blizzard on the DM page’s Map tab.'],
        ['Rain & lightning', 'Off', 'DM map add-on: slanted rain streaks (Rain), or heavier rain with occasional soft lightning flashes (Storm). Master switch: when on, each table chooses Off, Rain or Storm on the DM page’s Map tab.'],
        ['Ground mist', 'Off', 'DM map add-on: soft, low rolling mist drifts across the map. Only atmosphere: unlike the fog of war it never hides anything. Master switch: when on, each table can turn it on from the DM page’s Map tab.'],
        ['Embers & fireflies', 'Off', 'DM map add-on: rising warm glowing sparks (Embers) or lazily drifting glowing fireflies (Fireflies). Master switch: when on, each table chooses Off, Embers or Fireflies on the DM page’s Map tab.'],
        ['Day / Night tint', 'Off', 'DM map add-on: a light tint over the map: Dusk, Moonlight, Torchlight or Arctic twilight. Tokens and the grid stay readable. Master switch: when on, each table chooses its tint on the DM page’s Map tab.'],
        ['Map ping', 'Off', 'DM map add-on: a pulsing ring with a short name label points at a spot on the map and fades after about 2½ seconds. Shown on the DM map, the table display and players’ maps. Master switch: when on, each table turns it on from the DM page’s Map tab and chooses DM only or Everyone.'],
        ['Map props', 'Off', 'DM map add-on: 27 sculpted 3D tabletop scatter props (campfire, tent, wagon, rowboat, dogsled, treasure chests, doors, barrels, crates, trees, bushes and more) drawn with no stand underneath, only a soft shadow. When on, the DM page’s Map tab has a “Map props” section for adding, resizing, moving, locking and deleting props on each table.'],
        ['Peeking wildlife', 'Off', 'DM map add-on: every so often a wild animal pops its head out from behind a bush, tree, rock or other prop, looks around, and ducks back in. Master switch: when on, each table turns it Off or On on the DM page’s Map tab.'],
        ['Keep ghost tokens', 'Off', 'DM map: when a player disconnects or leaves, their token (and their familiar’s) stays as a faded ghost instead of being removed, and comes back when the same character rejoins.'],
        ['DM tools', 'Off', 'Shows the DM button in the header of the home screen, which opens the DM page.'],
        ['Ambient soundscapes', 'Off', 'Looping background scenes (tavern, forest, storm…) with a small player button on every screen.']
      ].map(function (r) { return h('tr', {}, [h('td', {}, [b2(r[0])]), h('td', { text: r[1] }), h('td', { text: r[2] })]); }))
    ])]),
    p('Spell details, conditions, sharing, notes and backups are always available.')
  ]);
  function b2(t) { return h('b', { text: t }); }

  sec('print-pdf', 'Print & PDF', [
    p('Open a sheet and tap PDF at the top, or “Print / PDF” at the bottom. The app fills the 2014-style character sheet (or familiar sheet) with the sheet’s values, including the portrait, Story page and Spells page. When it is ready, use “Share / Print…” or “Open PDF” to print it or save it. PDFs always use the parchment look, whatever the Appearance setting.'),
  p([b('Spell book.'), ' If the sheet has at least one cantrip or spell, the PDF button first asks what to print: “Character sheet” (the same PDF as before) or “Spell book”. The spell book lists only the cantrips and spells written on that sheet: cantrips first, then spells by level, with prepared spells marked. Each spell shows its level and school, ritual and concentration, casting time, range, components, duration and description. Spells from the free SRD 5.1 have their full 2014 text; other spells show their basic details, any note you typed after the spell name on the sheet, and “See Player’s Handbook”. Sheets with no spells print as before, without the question.'])
  ]);

  sec('export-backup', 'Export/Import vs Back up/Restore', [
    ul([
      [b('Export all / Import.'), ' At the bottom of the home screen. Export all saves the sheets to a file. Import adds sheets from a file without deleting anything, so it is handy for moving a few sheets between devices.'],
      [b('Back up all / Restore…'), ' Back up all saves everything: all sheets, portraits, play state and settings. Restore… offers Merge (keeps your sheets and adds or updates the ones in the backup; the newer copy wins) or Replace everything (deletes every sheet on this device first and also restores the settings).']
    ]),
    p('Keep backup files somewhere safe, such as Files, iCloud or Google Drive. On iPhone, website data can be cleared if storage runs low.')
  ]);

  sec('notes', 'Notes', [
    p([b('Floating Notes button.'), ' Turn on Settings \u2699\uFE0E \u203A Notes button to show a floating \uD83D\uDCDD button on every character and familiar screen (all sheet tabs, Play, Spells and the table map), next to the Ambient noise button. It opens the same notes as that card\u2019s Notes button on the home screen, in a pop-up over the current screen. Done (or tapping outside) closes it and leaves you exactly where you were. Notes can still be edited when the sheet is locked.']),
    p('Each card on the home screen has a Notes button (📝). It opens that character’s or familiar’s notes, which save on this device. A dot on the button shows that the sheet has notes. Notes are never sent to the DM when you join a table.')
  ]);

  sec('passcode', 'Passcode gate', [
    p('Every page of the app (home, DM page, table display and this Help page) asks for the table passcode the first time it is opened on a device. A correct passcode is remembered on that device, so it is not asked again unless the passcode changes. It is a light privacy gate, not encryption. If the page says the passcode settings could not be loaded, connect to the internet once.')
  ]);

  sec('tables-joining', 'Tables & joining', [
    ul([
      [b('For players.'), ' Turn on Settings › Table connect. Tap “Join table” on your character, then type the DM’s join code or scan the DM’s QR code. Scanning the QR with the phone camera opens the app with the code filled in. The status shows “Connected to the table”.'],
      [b('What is shared.'), ' Only a short summary: name, portrait, HP, AC, conditions, spell slots and concentration.'],
      [b('Bring familiar.'), ' If your character has a linked familiar, the Join table dialog offers “Bring … (familiar)”. After joining, a “Bring …” / “Remove …” button lets you add or take away the familiar during the session.'],
      [b('Map.'), ' With Table map on, a joined character shows a “Map” button that opens the DM’s map for your table.'],
      [b('Moving toggle.'), ' If the DM allows players to move their own token and you brought a familiar, the map shows “Moving:” with your character and your familiar. It picks which of the two tokens you move; each moves on its own.'],
      [b('Leave table.'), ' “Leave table” disconnects you. With Keep ghost tokens on, your token stays on the DM map as a ghost.']
    ])
  ]);

  sec('map-tokens', 'Map & tokens', [
    ul([
      [b('Map image.'), ' The DM can choose a map image. It is kept on the DM device only; players and the table display get a copy while connected.'],
      [b('Grid and fog of war.'), ' Turn on the grid and set its columns. Fog of war hides parts of the map from players; use the brush or rectangle, and Reveal all / Hide all.'],
      [b('NPCs.'), ' Type an “NPC name” and tap “Add NPC” to put an NPC or monster token on the map.'],
      [b('Player tokens.'), ' Joined characters get a token automatically.'],
      [b('Color dots.'), ' The color dot next to each NPC and player token in the Tokens list opens a picker with swatches, a custom color and the default. The color fills the token on the DM map, player maps and table displays. Player colors are kept per character across moves, reconnects and Reset all tables.'],
      [b('Hide.'), ' Hide keeps a token off players’ screens, even outside fog.'],
      [b('Players moving tokens.'), ' “Players can move their own token” lets players drag their own token, and also their linked familiar’s token, on the same table or another table. The two tokens still move independently.'],
      [b('Familiars.'), ' A brought familiar gets its own token, which the DM can put on a different table from its owner. The DM can remove a familiar token from the table.'],
      [b('Drifting clouds.'), ' Turn on Settings \u203a Drifting clouds (off by default). Soft, see-through clouds drift slowly across the map, each with a faint shadow on the ground. They are pale, never hide tokens and are not the fog of war. The Settings switch is the master switch: when it is off, no table shows clouds. When it is on, the DM page\u2019s Map tab has a \u201cMap add-ons\u201d card for the selected table, labelled for example \u201cAdd-ons for Screen 1\u201d. For that table, tick \u201cClouds on this table\u201d and choose how many (Few, Some, Lots), how visible they are, and whether they show on the table display only or on players\u2019 maps too. Each of the four tables has its own choices, so one table can have clouds while another does not. Players and the table display see only the add-ons of the table they are on or showing. They are only decoration and never block taps, drags or fog painting.'],
      [b('Birds.'), ' Turn on Settings \u203a Birds (off by default). Every so often a small flock or a lone raven glides across the map with a small shadow beneath it, then nothing for a while. The Settings switch is the master switch: when it is off, no table shows birds. When it is on, the \u201cMap add-ons\u201d card for the selected table (for example \u201cAdd-ons for Table 2\u201d) has \u201cBirds on this table\u201d, how often (Rarely, Sometimes, Often) and whether they show on the table display only or on players\u2019 maps too, set separately for each of the four tables. If your device asks for reduced motion, the clouds stay still and the birds do not fly.'],
      [b('Mini-style tokens.'), ' Turn on Settings › Table & DM › Map add-ons › Mini-style tokens (off by default). Tokens then stand up as sculpted 3D tabletop minis: a painted figure standing on a round stand in the token’s color, with a soft shadow and a name plate. No frames and no HP ring. The Settings switch is the master switch: when it is off, every table shows the plain colored circle tokens. When it is on, the “Map add-ons” card for the selected table has “Mini-style tokens on this table” and, once ticked, “Show on”: “Table display only” or “Players’ maps too”, chosen by the DM. The DM always sees the standees on a table where they are on. From version 47 the minis come with the app (they work offline once seen): 20 playable races (the 9 core 2014 Player’s Handbook races plus Kobold, Goliath, Aasimar, Tabaxi, Tortle, Goblin, Firbolg, Kenku, Genasi, Warforged and Harengon) have male and female minis for every 2014 class (480 character minis), picked automatically from the sheet’s “Race” and “Class & level” (defaulting to Human, or an Adventurer mini if no 2014 class is found). On the sheet, the “Table mini” card under Portrait has Male / Female, Race and an optional Class mini; a locked sheet cannot change them. Familiars show their Find Familiar form (from their Type, or the Mini menu on the familiar sheet). “Add monster” adds 2014 Monster Manual monsters by name, such as Goblin, Owlbear or Frost Giant, with their 2014 size and their own mini, or any name with a size you pick (a generic monster mini unless the name contains a listed monster). Each token in the Tokens list has a size menu: Tiny, Small and Medium take 1×1 square, Large 2×2, Huge 3×3 and Gargantuan 4×4. In the Tokens list, characters also have Male / Female and every token has a Mini menu (Auto, or any class, monster or familiar form) for the DM; the token color dot colors the stand. From version 55, with Mini-style tokens on, the “Add NPC” and “Add monster” rows each have a “Pick mini…” button, and the Mini menu of any placed NPC or monster token, open one mini picker with four tabs: NPCs (the 20 roles, Male / Female), Heroes (all 20 playable races × 12 classes × Male / Female, with Race, Class and Male / Female / Both filters), Monsters (all 90 bundled 2014 monsters) and Familiars. A search box at the top finds minis across all four tabs, so typing “goblin fighter” shows the Goblin Fighter minis. “Auto / Default” goes back to the automatic mini. A chosen mini shows as a small chip with its picture and name and a × to clear it; on Add NPC, choosing a Role clears the chosen mini. If the name is left blank, the token is named after the chosen mini. Male / Female on a token switches a chosen male or female hero mini to match. Mini-style settings are saved per table and included in Back up tables and Restore tables.'],
      [b('Weather & atmosphere.'), ' Snow & blizzard, Rain & lightning, Ground mist, Embers & fireflies and Day / Night tint are Settings switches under Table & DM › Map add-ons, all off by default. Each is a master switch: when it is off, no table shows that effect. When it is on, the “Map add-ons” card for the selected table (for example “Add-ons for Screen 1”) gets that effect’s choice: Snow (Off, Light snow, Blizzard), Rain (Off, Rain, Storm with occasional soft lightning flashes), Ground mist on this table, Embers or Fireflies, and the tint (Daylight (Off), Dusk, Moonlight, Torchlight, Arctic twilight). Each of the four tables has its own weather, and it shows on the DM map, the table display and players’ maps of that table. The effects are drawn over the map but never block taps, drags or fog painting, and the tints keep tokens and the grid readable. Ground mist is not the fog of war. If your device asks for reduced motion, the weather stays as a still picture and there are no lightning flashes. The choices are saved with the tables and included in Back up tables.'],
      [b('Map ping.'), ' Turn on Settings › Table & DM › Map add-ons › Map ping (off by default). On the Map add-ons card for the selected table, tick “Map ping on this table” and choose “Who can ping”: “DM only” or “Everyone”. The map tools then get a “◎ Ping” button: tap it and then tap the map to drop a pulsing ring with your label (DM, or the player’s character name). You can also Shift+click a spot on a computer, or press and hold an empty spot on a phone or tablet. Pings show right away on the DM map, the table display and the players’ maps of that table, and fade after about 2½ seconds. Players only get the Ping button when the table is set to Everyone. Pinging never moves tokens or paints fog.'],
      [b('Ghost tokens.'), ' With Keep ghost tokens on, a player who disconnects or leaves keeps a faded token with their name, on the same spot and table; their familiar leaves its own ghost too. The Tokens list marks it “(ghost)”. When the same character rejoins, it takes its ghost back with no duplicate. “Clear all ghosts” removes every ghost on every table. The DM’s Remove still deletes a player’s token as before. Ghosts are saved on the DM device, so they are still there next time.']
    ])
  ]);

  sec('dm-page', 'DM page', [
    p('Turn on Settings › DM tools and tap the DM button in the header. Tap “Start session” to get a join code and QR. Keep the DM page open during the game.'),
    ul([
      [b('Party.'), ' Shows each joined character live: HP, AC, conditions, spell slots and concentration. A linked familiar is shown under its owner. A player who is silent for about 25 seconds shows as Disconnected, and after about 2 minutes is removed.'],
      [b('Four tables.'), ' With Table map on, there are four screens (Screen 1, Screen 2, Screen 3, Screen 4), each with its own map, grid, fog, tokens and settings. The table tabs show how many players are on each; the Screen name field renames the selected screen. Players start on Screen 1, and the DM can move players and displays between tables. Each player and display gets only its own table.'],
      [b('Currently displaying.'), ' The toggles above the four table tabs switch every table display to that table. If displays show different tables, the row says “displays differ”. The choice is saved on the DM device.'],
      [b('Screens.'), ' Lists connected table displays, each with a “Shows” picker and Remove.'],
      [b('Map props.'), ' Turn on Settings › Table & DM › Map add-ons › Map props (off by default). The DM page’s Map tab then gets a “Map props” section for the selected table. Pick one of 27 sculpted 3D props, grouped as Camp & Travel (Campfire, Tent, Wooden Wagon / Cart, Rowboat, Dogsled, Supply Pile), Dungeon & Loot (Treasure Chest, Open Treasure Chest, Wooden Door, Iron Gate / Portcullis, Lit Brazier / Stone Altar, Floor Trap, Pile of Bones, Arcane Portal), Tavern & Town (Wooden Barrels, Wooden Crates, Tavern Table, Bookshelf, Anvil & Forge, Market Stall, Lantern Post) and Outdoors & Terrain (Boulder / Rock, Fallen Log, Forest Tree, Snowy Pine Tree, Bush / Shrub, Ice Spire / Crystal), choose a size (1×1, 2×2 or 3×3) and tap “Add prop”. Props have no colored stand, circle, name plate or ring underneath: they sit straight on the map with a soft shadow, and underneath the character, monster and NPC tokens. With “Move tokens” selected, drag a prop to move it (a token on top of it is grabbed first). The list of placed props lets you select, resize, lock (so it cannot be dragged) or delete each prop. Props are saved per table and included in Back up tables and Restore tables. Turning the switch off hides the props and their controls.'],
      [b('Peeking wildlife.'), ' Turn on Settings › Table & DM › Map add-ons › Peeking wildlife (off by default). On the “Map add-ons” card for the selected table, set “Peeking wildlife on this table” to On. Every 7 to 14 seconds or so, a small wild animal (red fox, arctic fox, rabbit, deer, owl, raccoon or squirrel) pops its head out from behind a bush, tree, rock, log, barrels, crates, wagon, tent or supply pile on that table, looks around with a blink or an ear twitch, and ducks back in to hide. If no such props are on the map, it peeks from a little tuft of grass, bush or snow near the edge of the map. It shows on the DM map, the table display and players’ maps, never blocks taps or drags, and with reduced motion it appears as a gentle, still peek.'],
      [b('Map library.'), ' Turn on Settings › Table & DM › Map add-ons › Map library (off by default). On the DM page’s Map tab, “Map library…” opens 33 built-in maps (Icewind Dale full region, a labeled Ten-Towns regional map, all 10 Icewind Dale towns, and 21 battle maps filterable by Arctic, Town, Dungeons and Wilderness packs) plus a “My maps” tab where you can upload, name, rename, delete and reuse your own saved maps on this device.'],
      [b('Minimize and maximize sections.'), ' Every section on the DM page (Join code, Party, Screens, Tables, the map, Tokens, Map add-ons, Table display, Clear this table and Table backup) has a small ▾ button at the right of its heading. Tap it, or tap the section title, to minimize the section so you can scroll more easily once a map is set up; tap again (▸) to maximize it. On the Map tab, “Collapse all” and “Expand all” at the top do this for every section at once. Minimized sections stay minimized after a reload. Everything starts expanded.'],
      [b('Clear this table.'), ' Removes the NPC tokens and fog from the selected table only. Players stay where they are.'],
      [b('Reset all tables.'), ' Removes every player and table display, all character and NPC tokens, and the fog. You can keep the map image, and reset with the same code or a new code. Players can rejoin with the code.'],
      [b('Back up tables / Restore tables.'), ' At the bottom of the DM page. “Back up tables” saves all four tables to a file named dm-tables-backup-date.json: names, map pictures, grid, fog, every token (players, familiars, NPCs, ghosts, colors and positions), last spots, “Currently displaying” and the move setting. Tick “Also include this device’s character sheets” to add the same sheets as Back up all. The join code and passcode are never included. “Restore tables” reads such a file and offers “Replace all tables” (asks first) or “Restore one table” into a chosen slot. Sheets in the file are merged like Restore (the newer copy wins). A file that is not a DM tables backup is refused and nothing changes.'],
      [b('Remove (kick).'), ' Removes a player from the session and the map. It is not a ban: the player can join again.'],
      [b('End session.'), ' Closes the session and disconnects the players.']
    ])
  ]);

  sec('table-display', 'Table display', [
    p('From version 89 the shared display is called Table 1. Turn on Settings > Table & DM > Table 2 to add a second display, Table 2, with its own four screens. A Table 2 button then appears next to Table 1 on the home screen, and the DM page shows the Table 2 link. Open it on the second computer, pass the Table Passcode and enter the same join code. On the DM screen, the Controlling picker chooses whether you are editing Table 1 or Table 2; each keeps its own maps, tokens, fog and props, and both can be connected at the same time.' ),
    p('The table display shows the map on a tablet or TV in the middle of the table. On that device, open the table.html address shown on the DM page’s Map tab and enter the join code. “Open table display here” shows the display full screen inside the DM tab instead. The display has a “Shows” picker to choose its table, and follows “Currently displaying”. Hidden tokens and tokens under fog are not shown. If a display cannot reach the DM for about 15 seconds, it says so instead of showing “Reconnecting…” forever. From version 45, the home screen also has a “Table” button (called “Table 1” from version 89) at the top, next to “?” and the Settings cog. It is always shown (it has no Settings switch). Tap it on any computer, tablet or phone, enter the join code, and that device becomes a table display.')
  ]);

  sec('troubleshooting', 'Troubleshooting', [
    ul([
      [b('“Reconnecting…”.'), ' The connection to the DM dropped and the app is trying again. Keep the page open and in front, and check Wi-Fi or mobile data. “No table with that code yet, retrying…” means the DM session is not open or the code is wrong.'],
      [b('DM page on iPhone.'), ' iPhone pauses a browser tab that is in the background or when the screen locks, which can disconnect players. Keep the DM page open and visible during the game, and turn off auto-lock if needed. Players who drop can rejoin with the same code.'],
      [b('Updates.'), ' The version is shown at the bottom of the home screen. The app checks for updates when it opens and reloads once when a new version takes over. If the number has not changed after a new version was published, reload the page (close and reopen the home-screen app) while online.'],
      [b('Offline.'), ' The app, including this Help page, works offline after it has loaded once. Spell lists work offline once they have been loaded.'],
      [b('Lost sheets.'), ' If sheets disappear, restore your latest backup (see Export/Import vs Back up/Restore).']
    ])
  ]);

  /* ---------- glossary ---------- */
  var GLOSSARY = [
    ['Bring familiar', 'Adding your linked familiar to the DM’s table, either when you join or during the session.'],
    ['Color dot', 'The small dot in the DM’s Tokens list that opens the color picker for a token.'],
    ['Currently displaying', 'The row of toggles on the DM page that switches every table display to one table.'],
    ['DM tools', 'The DM page: start a session, share the join code and QR, see the party live and run the map.'],
    ['Fog of war', 'Parts of the map the DM hides from players until they are revealed.'],
    ['Ghost token', 'A faded token left on the map where a disconnected or departed player (or their familiar) was, when Keep ghost tokens is on. It becomes normal again when the same character rejoins.'],
    ['Join code', 'The short code the DM shares so players and table displays can connect to the session.'],
    ['Lock / Lock mode', 'The padlock on a sheet. A locked sheet’s stats are read-only until it is unlocked.'],
    ['Moving toggle', 'The “Moving:” choice on a player’s map that picks whether the player moves their own token or their familiar’s.'],
    ['NPC token', 'A token the DM adds to the map for a non-player character or monster.'],
    ['Passcode gate', 'The screen that asks for the table passcode before the app opens on a device.'],
    ['Play mode', 'The Play tab for tracking HP, spell slots, hit dice, death saves and rests during a game.'],
    ['Screens', 'The DM’s list of connected table displays.'],
    ['Table (DM)', 'One of the four separate maps on the DM page (Screen 1, Screen 2, Screen 3, Screen 4), each with its own players, tokens and fog.'],
    ['Table display', 'A page (table.html) that shows the map on a tablet or TV.'],
    ['Token', 'A marker on the map for a character, familiar or NPC.'],
    ['AC (Armor Class)', 'How hard a creature is to hit. An attack hits when its total is equal to or higher than the target’s AC.'],
    ['Advantage / disadvantage', 'Roll the d20 twice and use the higher roll (advantage) or the lower roll (disadvantage).'],
    ['Cantrip', 'A minor spell that can be cast as often as you like, without using a spell slot.'],
    ['Concentration', 'Some spells last only while the caster keeps concentrating. A caster can concentrate on only one spell at a time, and taking damage may break it.'],
    ['Death saving throw', 'A d20 roll made each turn by a character at 0 HP. Three successes stabilize the character; three failures mean the character dies.'],
    ['Familiar', 'A spirit that takes an animal form to serve a spellcaster, usually summoned with the Find Familiar spell.'],
    ['Hit Dice', 'Dice a character can spend during a short rest to regain HP.'],
    ['HP (Hit Points)', 'How much damage a creature can take before dropping to 0.'],
    ['Initiative', 'A roll at the start of combat that decides the order in which everyone acts.'],
    ['Long rest', 'An extended rest, usually overnight, that restores HP and spent resources such as spell slots.'],
    ['Proficiency bonus', 'A bonus added to rolls you are trained in. It grows as your character’s level goes up.'],
    ['Saving throw', 'A d20 roll to resist or avoid an effect, such as a spell or a trap.'],
    ['Short rest', 'A rest of at least an hour, during which characters can spend Hit Dice to heal.'],
    ['Spell slot', 'A use of spellcasting power. Casting a leveled spell uses up one slot of that level or higher, until the slots are regained.'],
    ['Ability modifier', 'The number from an ability score that is added to related rolls: (score − 10) ÷ 2, rounded down.']
  ];

  /* ---------- what's new ---------- */
  var WHATSNEW = [
    [97, 'Centered Stats and Statuses windows: the DM token list\u2019s Stats and Statuses buttons open a solid window centered on the screen. Long content scrolls inside the window. Close it with \u00d7, the Esc key, or by clicking outside it.'],
    [96, 'Zoom table view and auto-hide table bar: with Zoom table view on (Settings \u203a Table & DM, off by default), the DM map gets zoom controls under the map tools: zoom in and out, a zoom slider with a level readout, Pan, Box zoom and Reset / Fit whole map. Drag with Pan (or Shift+drag, or middle-drag) to move around, scroll the mouse wheel to zoom, or pinch on a touch screen. The Table display shows exactly the same zoomed view, and each screen of Table 1 and Table 2 keeps its own zoom and pan. Players\u2019 phones keep showing the whole map. With Auto-hide table display bar on (off by default), the Table display\u2019s top bar and screen name fade out after about 3 seconds without mouse, touch or key activity, and the mouse cursor hides too; any movement, tap or key brings them back.'],
    [95, 'Text box speed and auto scroll: with Map text boxes on (Settings › Table & DM), each text box with the Typewriter reveal has a Typing speed slider. Turn on Auto scroll to scroll text that is longer than its box upward on the Table and players’ phones, with an Auto scroll speed slider and a Loop checkbox (on by default). Untick Loop to stop at the end. Replay restarts the reveal and scrolling; the DM map shows a still preview with a scroll label. Saved presets keep these settings.'],
    [94, 'Map text boxes: turn on Map text boxes under Settings › Table & DM (off by default). The DM Map tab’s Map overlays & tools card then gets a Text boxes tile with a count of the boxes on the map you are editing. Type a message, choose Left, Center or Right alignment, text size, font (Medieval, Handwritten or Plain), color and an outline for busy maps, then press Place text box and drag a box on the map. Drag a box to move it and a corner handle to resize it. Each box is saved with its map and screen on Table 1 or Table 2. Each box can be shown on the Table or kept DM only (DM-only boxes never reach the table display or players’ phones), hidden, edited or deleted from the tile’s list. Reveal can be None, Fade in or Typewriter, played on the Table when the box first appears or is shown again. Save as preset keeps a message and its style under a name so you can use it again later. With Tap to remove on map on, clicking or holding a text box on the DM map can remove it, and Undo brings it back.'],
    [93, 'Map add-ons boxes: each add-on in the DM Map tab’s Map add-ons card now has its own outlined box with an icon and its name, matching Map overlays & tools. A box is highlighted while that add-on is on for the map you are editing.'],
    [92, 'Tap to remove on map: turn on this switch under Settings › Table & DM (off by default). On the DM map, with Move tokens selected, click or right-click a spell template, map pin, drawing stroke, ground hazard or prop on a computer, or tap or long-press it on a touch screen. The item is highlighted and a Remove button appears beside it. Remove deletes only that item and updates connected tables and phones. Undo in that overlay brings it back, and the map also shows a brief Undo button; AI DM Undo last turn still restores its earlier snapshot. Drawing mode still draws. Player and monster tokens are unchanged.'],
    [91, 'Map overlays & tools: Spell templates (AoE), Map pins & party tracker, Freehand drawing & routes, and Lingering ground hazards each sit in their own box on the DM Map tab, like the monsters in Tokens. The active tool has a highlighted border. A small badge on each box shows how many of that overlay are on the map you are editing, including DM-only pins; the badge is hidden when there are none. Counts update as overlays are added or removed, after Undo, and when you switch map tabs or between Table 1 and Table 2.'],
    [90, 'Screen names: the four default map slots are now called Screen 1, Screen 2, Screen 3 and Screen 4 (previously Main, Table 2, Table 3 and Table 4), so they are not confused with the Table 2 display. Saved slots that still had the old default names are renamed automatically; custom names stay as they were. With the Table 2 switch on, labels say which display and screen they mean, for example "Table 2 · Screen 3". Also fixed: the floating Equipment pop-up no longer moves focus away from a field you started editing just after opening it.'],
    [89, 'Table 2 display: the home screen top bar button for the shared display is now called "Table 1" (same table.html address, so existing Table links and bookmarks still open it). A new Settings > Table & DM switch, "Table 2" (off by default), adds a second display with its own four screens. With it on, a "Table 2" button appears next to Table 1 on the home screen, and the DM page’s Map tab shows the Table 2 link (table.html?table=2). A second computer opens that link, passes the same Table Passcode and enters the same join code. Table 2 only watches, like Table 1. The DM controls both from the same DM screen with the "Controlling: Table 1 / Table 2" picker at the top: whichever is selected is the one whose four screens (Screen 1, Screen 2, Screen 3, Screen 4), maps, tokens, fog, props and "Currently displaying" the DM edits. Both displays can be connected at once and show different content. Players and the AI DM stay on Table 1, and the AI DM Voice output choice gains "Table 1 screen", "Table 2 screen" and "Table 1 + Table 2 screens". Table 2’s screens are saved separately and included in the AI DM’s Undo last turn.'],
    [88, 'Floating equipment button: a new Settings > Playing switch, right under Notes button (off by default). With it on, character sheets, including Custom (Monster) heroes, show a floating 🎒 Equipment button next to the Notes button. It opens the same equipment list and coins (CP, SP, EP, GP, PP) as the Combat tab. Changes save automatically and show in both places. Equipment and coins can still be edited in this pop-up when the sheet is locked; the rest of the sheet stays locked.'],
    [87, 'Sharper uploaded maps: custom map pictures uploaded to My maps or directly to a table are now saved at up to 3200 pixels on the long side, so small text such as town names stays readable. They are shared at the same quality with the Table display and player phones. Upload an existing map again to replace a lower-quality copy saved before this update.'],
    [86, 'Play as a monster: a new Settings > Sheet & building switch, \u201cPlay as a monster\u201d (off by default). With it on, a blank character sheet shows a Monster drop-down above Race listing all 114 bundled monsters, with a 2014 / 2024 stat-block choice (2014 by default). Picking a monster, such as Owlbear, makes a Custom (Monster) hero, locked to Custom: its ability scores, modifiers, AC, HP, hit dice, speed, initiative, saves, skills, passive Perception, attacks, senses, languages and traits are copied in once from the stat block, and everything stays editable by hand. The stats calculator, race and class rules and the Level up helper don\u2019t apply to these heroes. The Table mini card gets a Monster drop-down above Race; a monster hero uses its monster\u2019s sculpted mini, sized by the monster (Large 2\u00d72, Huge 3\u00d73, Gargantuan 4\u00d74) on the DM and Table maps. Locked sheets keep these drop-downs read-only.'],
    [85, 'Ship interior battle maps and automatic multi-map turns: two new gridless ship hull maps (Ship Lower Deck and Ship Cargo Hold) are in the Map Library alongside Sailing Ship Deck, bringing bundled maps to 35. When the party splits across maps or decks, each map keeps its own characters, monsters, props and fog of war; the AI DM moves individual characters between maps (move_to_map) and automatically switches the displayed map on the Host and Table screen whenever the turn moves to a character or monster on another map (and Undo last turn restores cross-map moves too).'],
    [84, 'AI DM map props and player moves: the AI Dungeon Master places the app\u2019s sculpted map props (wagon, campfire, treasure chest, barrels, tables, trees and more, with no stand underneath) on the map whenever the story features them, and removes them when they are gone. It can also move player character tokens to where the story puts them (turn off \u201cLet AI move player tokens\u201d on the AI DM screen to keep players in charge of their own minis). In combat a player is moved at most their Speed (double with a Dash); players can still drag their own tokens anytime, and Undo last turn puts props and moved tokens back.'],
    [82, 'AI DM Voice output: the AI Dungeon Master voice controls (and the setup screen) have a Voice output choice: Host computer (default, this device\u2019s speaker), Table screen (the shared table display speaks; tap \u201cTap to enable AI DM voice\u201d there once if asked) or Individual phones (each player\u2019s phone speaks, with its own \uD83D\uDD0A / \uD83D\uDD07 mute button). Only the chosen place speaks, so there is no echo. Stop, Mute and Replay last line follow the choice, and secret whispers are never spoken aloud.'],
    [80, 'AI Dungeon Master (optional): turn on Settings › Table & DM › AI Dungeon Master (off by default) and an AI DM button appears next to DM on the home screen, behind the same table passcode. The AI DM hosts a normal table session that players join with the room code. Pick a Quick Quest, paste or upload Your Own Adventure, or Improvise from a one-line prompt with a 2014 / 2024 ruleset, tone and difficulty, using your own AI key (free Google Gemini or Groq tiers, OpenAI, xAI Grok, or a custom OpenAI-compatible endpoint) saved only on the host device. The AI DM narrates and voices NPCs on the host’s shared speaker, runs the map, fog, Soundscapes, monsters, initiative and damage, and asks players for rolls. On their phones players hold to talk or type actions, see the story log and whose turn it is, answer roll prompts with Roll in app or Rolled physical dice, read private Secret whispers, and add awarded loot and XP to their sheet (blocked while the sheet is locked). The host has Undo last turn, Pause AI and a DM nudge / override box, plus campaign save, resume, export and import.'],
    [79, 'Batch 3 races and minis: 13 more playable races (Loxodon, Kalashtar, Vedalken, Simic Hybrid, Kender, Grung, Locathah, Astral Elf, Autognome, Giff, Hadozee, Plasmoid and Thri-kreen) in 2014 and 2024 Build a character and Quick character, the sheet Table mini Race picker, and the DM Pick mini Heroes tab, so all 54 races stay in sync, plus 312 sculpted 3D minis (male and female for all 12 classes). Loxodon, Locathah, Autognome and Thri-kreen natural armor sets AC when unarmored, and races with flexible ability bonuses can choose +2/+1 or +1/+1/+1 in the 2014 builder. Book Pages shows each new race\u2019s source book and page.'],
    [78, 'Book pages in the top PDF menu: tapping the PDF button at the top of a character sheet or familiar sheet now opens the “What do you want to print?” choices, and Book pages is one of them. It makes the same printable Book Pages PDF (for example Skritch-book-pages.pdf) as the Print PDF button inside the Book Pages drawer, with the same PDF ready screen. It works on locked sheets and whether or not the Book Pages drawer switch is on. The other choices and the Print / PDF button at the bottom of the sheet work as before.'],
    [77, 'Print PDF in the Book Pages drawer: the Book Pages drawer (Settings > Playing > Book Pages drawer) now has a Print PDF button at the top, next to the character name. It makes a separate, printer-friendly Book Pages PDF for that character or familiar (for example Skritch-book-pages.pdf): the ruleset, race or species, class, subclass, background and feats with their book pages, your spells grouped by level with their pages, the Quick Table Rules pages, and your page notes (or blank lines to write on). Long spell lists continue on a second page. It works on locked sheets too, and your normal character sheet PDF stays exactly the same.'],
    [76, 'Level up spell and cantrip lists open fully: in the Level up popup the scrollable New cantrips and New spells lists could be squashed down to a thin line when the popup had a lot in it (for example a Wizard going from level 3 to 4, with cantrips, spellbook spells and an Ability Score Improvement all at once). Each list now keeps a comfortable height showing several spells at a time, with easy-to-tap rows, and you scroll the popup to reach each list and the Preview changes button.'],
    [75, 'Red book-page reminders on the sheet: when Level up or Build a character leaves something for you to add from your book (a subclass feature outside the free SRD, a feat outside the SRD, Eldritch Knight or Arcane Trickster spells, bonus spells from a subclass, new cantrips or spells you skipped picking, or new spell levels for a Cleric, Druid or Paladin), a red reminder with the book page now appears right above Features & traits or right above Spells, with a Done button to clear it once you have added it. A small red count shows on the Details or Spells tab while a reminder is waiting. Reminders are never written into the sheet text and never print on the PDF.'],
    [74, 'Book page numbers on Level up and Build a character notes: when a subclass outside the free SRD gains a feature, the Level up note now says which book page to look it up on (for example “Your Beast Master subclass gains a feature at level 3 (see 2014 PHB p. 93)”), using the sheet’s 2014 or 2024 rules. The note updates as soon as you pick a subclass in the Level up dropdown, and switching to the SRD subclass shows its features instead. A custom subclass the app doesn’t know points to the class’s page. In Build a character (2014), picking a subclass outside the SRD shows its page too, and typing a feat in Level up shows that feat’s page when it is known. These page numbers always show, even when the Book Pages switches are off.'],
    [73, 'Subclass dropdowns in Level up and Build a character: Level up now shows the same Subclass dropdown as the Main tab (a native menu of your ruleset\u2019s Player\u2019s Handbook subclasses, plus Custom\u2026 to type your own) at the right level for every class: in 2014 rules at level 1 for Cleric, Sorcerer and Warlock, level 2 for Druid and Wizard, and level 3 for the other classes; in 2024 rules at level 3 for every class. If a subclass is still missing after that level, Level up asks again. Picking a subclass such as School of Evocation, Life Domain or Evoker still adds its SRD features, and choosing Eldritch Knight or Arcane Trickster at level 3 adds its spell slots. Build a character (2014) uses the same dropdown and says when the subclass unlocks.'],
    [72, 'Soundscapes fix and DM side: searching in Settings (for example “sound” or “ambient”) no longer fails with an error, so the Ambient soundscapes switch and its scene and volume controls show up in search results again. When Ambient soundscapes is on, the DM tools page now has a Soundscapes button in its header (standard DM screen, the desktop DM board, and the Party and Map tabs) that opens the same scenes, Play/Pause and volume.'],
    [71, 'Separate Class, Subclass and Level on the sheet: the Main tab now has its own Class and Subclass dropdowns (each with a Custom\u2026 choice so you can type anything) and a Level picker from 1 to 20, instead of one Class & level box. Before your class gets its subclass, the Subclass dropdown says when it unlocks (for example \u201cUnlocks at level 3 (optional)\u201d, following the sheet\u2019s 2014 or 2024 rules), and you can still pick or type one early. Changing them keeps Class & level in step, so printed PDFs look exactly the same, and updates proficiency bonus, saves, skills, passive Perception, spell DC, hit dice and spell slots. Older and multiclass sheets are read correctly.'],
    [70, 'Book page references: two new switches under Settings > Playing, both off by default. Book Pages drawer adds a Book Pages button to each character sheet (and familiar sheet) that opens a page-number cheat sheet for that character: race or species, class and subclass, background, feats and spells grouped by level, plus quick table rules pages and your own page notes. It follows the sheet\u2019s locked 2014 or 2024 ruleset. Inline page badges adds small muted page tags next to Race, Class & level, Background, feats and spells on the sheet. Page numbers only, and printed PDFs stay unchanged.'],
    [69, 'Batch 2 races and minis: 10 more playable races (Githyanki, Githzerai, Minotaur, Satyr, Shadar-kai, Shifter, Triton, Yuan-ti, Leonin and Owlin) in 2014 and 2024 Build a character and Quick character, the sheet Table mini Race picker, and the DM Pick mini Heroes tab, so all 41 races stay in sync, plus 240 sculpted 3D minis (male and female for all 12 classes).'],
    [68, 'Monster Batch 1, Dungeon Crawlers & Oozes: 24 new monsters in DM Add monster (114 total), each with a sculpted 3D mini and both a 2014 and a 2024 stat block: Displacer Beast, Carrion Crawler, Cloaker, Roper, Darkmantle, Piercer, Umber Hulk, Hook Horror, Gibbering Mouther, Intellect Devourer, Grick, Grell, Chuul, Nothic, Spectator, Otyugh, Black Pudding, Ochre Jelly, Gray Ooze, Flying Sword, Helmed Horror, Shield Guardian, Clay Golem and Bulette. They also appear in the DM Pick mini Monsters tab, and Add monster still defaults to 2014.'],
    [67, 'Batch 0 monster stats: all 90 monsters in DM Add monster now have both a 2014 and a 2024 stat block. The 50 that were 2014-only (including Griffon, Minotaur, Wyvern, Kraken, Ghost, Wraith, Banshee, the stone, iron and flesh golems, the air, earth, fire and water elementals, the adult Black, Blue, Green, Gold and Silver dragons, Pit Fiend, Balor, Hydra, Purple Worm and Treant) gained 2024 stat blocks with the 2024 HP, AC, Initiative and attack changes, plus matching 2014 stat blocks for the Stats drawer. The Add monster 2014 | 2024 switch still defaults to 2014.'],
    [66, 'Batch 1 races and minis: 11 more playable races (Aarakocra, Bugbear, Centaur, Changeling, Deep Gnome, Duergar, Eladrin, Fairy, Hobgoblin, Lizardfolk and Orc) in 2014 and 2024 Build a character and Quick character, the sheet Table mini Race picker, and the DM Pick mini Heroes tab, so all 31 races stay in sync. Orc completes the 10 core 2024 Player’s Handbook species. Each new race has sculpted 3D minis for all 12 classes in Male and Female (264 new minis). Aarakocra and Fairy list a fly speed, Lizardfolk a swim speed, and Lizardfolk Natural Armor sets AC 13 + Dex when unarmored.'],
    [65, 'New optional “Movable DM panels (desktop)” switch (Settings › Table & DM, off by default): on a computer, the DM page’s collapsible panels snap into 2 or 3 columns that you arrange by dragging a panel by its header. The layout is saved per tab on that computer, with 2 cols / 3 cols and Reset layout buttons in the toolbar. Phones keep the usual stacked layout.'],
    [64, 'More realistic Fire patch hazards (scorched ash, glowing ember bed, layered swaying flames, sparks and smoke) and more detailed flying dragons in all six colors, with shaded bodies, species horns, leathery wings and matching ground shadows.'],
    [63, 'Eight new optional Map add-ons (each behind its own off-by-default switch under Settings › Table & DM › Map add-ons): Spell templates (AoE: Circle, Cone, Line, Cube), Distance ruler (feet & squares), Torch & light auras (cuts bright & dim light pools through Day / Night tint), Map pins & party tracker (with DM-only secret pins), Freehand drawing & routes, Token status icons, Lingering ground hazards (animated beneath tokens), and Flying dragons (six animated colored dragon styles soaring across the map with ground shadows).'],
    [62, 'Final 2024 polish: the New character and New familiar choosers now show the 2014 Rules | 2024 Rules switch (defaulting to 2014), so a Blank sheet can be created as a 2024 sheet with the 2024 badge, and picking 2024 there also pre-selects 2024 in Step by step and Quick. In 2024 Build a character, the Class step adds pickers for the Fighting Style feat (Fighter), Divine Order (Cleric: Protector or Thaumaturge), Primal Order (Druid: Warden or Magician) and a level-1 Eldritch Invocation (Warlock), recorded in Features & traits; Quick character fills in sensible defaults. 2024 sheets in Play show a Bloodied pill at half HP or less, and 2024 condition reminders including Surprised (Disadvantage on Initiative), Grappled and Incapacitated. The home screen footer now credits SRD 5.1 and SRD 5.2 under CC-BY-4.0.'],
    [61, '2024 Familiars & 10 new sculpted familiar minis: Step by step and Quick familiar now include a default-visible 2014 Rules | 2024 Rules switch (defaulting to 2014 and locked to each familiar once created). 2024 familiars use 2024 SRD 5.2 stat blocks with expanded CR 0 Find Familiar beasts (Badger, Baboon, Deer, Eagle, Goat, Hyena, Jackal, Scorpion, Vulture) and all 8 Pact of the Chain forms including Skeleton, Slaad Tadpole, Sphinx of Wonder and Venomous Snake. Added 10 new sculpted 3D familiar minis (Pseudodragon, Homunculus, Slaad Tadpole, Sphinx of Wonder, Badger, Deer, Eagle, Goat, Scorpion and Vulture) wired into both familiar sheets and the DM Pick mini… Familiars tab.'],
    [60, 'Full 2024 Ruleset expansion: 2024 characters now use updated 2024 SRD 5.2 spells (Cure Wounds 2d8, Healing Word 2d4, True Strike, Sleep, Counterspell, Witch Bolt, plus new 2024 spells like Starry Wisp, Sorcerous Burst, Elementalism, Mind Sliver, Power Word Fortify and Befuddlement), 2024 General Feats with +1 ability pickers and Level-19 Epic Boons (up to 30 ability score, Boon of Fortitude +40 HP) on level-up, Weapon Mastery pills right on Combat & Play weapons, Heroic Inspiration labels, and the 2024 Exhaustion tracker (−2 to D20 Tests and −5 ft Speed per level). On the DM side, Add monster gains an optional 2014 | 2024 toggle (defaulting to 2014) with 2024 SRD 5.2 monster stat blocks and a quick Stats drawer.'],
    [59, '2014 / 2024 Ruleset switch in character creation: Build a character and Quick character now include a default-visible 2014 Rules | 2024 Rules switch (defaulting to 2014). Once created, each character stays locked to its chosen ruleset—existing 2014 sheets are untouched, while 2024 characters show a subtle 2024 badge and follow 2024 SRD 5.2 rules (Species with no fixed stat bonuses, 16 core 2024 Backgrounds with +2/+1 or +1/+1/+1 boosts and Origin Feats like Tough, Alert and Skilled, Human Versatile bonus Origin Feat, Level-3 subclasses for all 12 classes, Weapon Mastery, and 2024 class features and level-up progression).'],
    [58, 'Expanded Map library (33 built-in maps): added a labeled Icewind Dale (Ten-Towns) regional map with all towns and major landmarks clearly named, the last three Ten-Towns (Lonelywood, Caer-Dineval and Dougan\u2019s Hole), and 16 new encounter maps across Arctic, Town & Interiors, Dungeons & Boss Arenas, and Wilderness & Travel — plus quick pack filter pills inside the Battle maps tab.'],
    [57, 'Map library & Icewind Dale maps: turn on Settings \u203a Table & DM \u203a Map add-ons \u203a Map library (off by default) to add a \u201cMap library\u2026\u201d button on the DM Map tab with 13 built-in maps (Icewind Dale full region, 7 Icewind Dale towns and 5 classic battle maps) plus a \u201cMy maps\u201d tab to upload, name, rename and reuse your own saved maps.'],
    [56, '11 more races in character creation: Build a character (Step by step) and Quick character now list all 20 playable races that have minis: the 9 core 2014 Player’s Handbook races plus Kobold, Goliath, Aasimar (Protector, Scourge, Fallen), Tabaxi, Tortle, Goblin, Firbolg, Kenku, Genasi (Air, Earth, Fire, Water), Warforged and Harengon. Each comes with its 2014-era ability bonuses, size, speed, languages, skill proficiencies and traits, and the new character gets its matching race mini. Warforged and Harengon let you choose which abilities get their bonuses, and Kenku lets you choose 2 skills from Acrobatics, Deception, Sleight of Hand and Stealth. From now on, a race or character option added to one side is added to the other too.'],
    [55, 'Any mini for NPCs and monsters: with Mini-style tokens on, “Add NPC” and “Add monster” have a “Pick mini…” button, and the Mini menu of placed NPC and monster tokens opens the same picker with four tabs (NPCs, Heroes, Monsters, Familiars) and a search box that searches all of them. So an NPC “Goblin Soldier” can use the Goblin Fighter mini, or a monster can use an NPC, hero or familiar mini. Blank names are filled in from the chosen mini, and Male / Female switches a chosen hero mini between male and female.'],
    [54, '10 more playable race minis: Goliath, Aasimar, Tabaxi, Tortle, Goblin, Firbolg, Kenku, Genasi, Warforged and Harengon now have sculpted 3D minis for all 12 2014 classes in Male and Female (240 new minis, bringing character minis to 480 across 20 races). Race is picked automatically from the sheet’s Race field (including subraces such as Fire Genasi or Protector Aasimar) or chosen in the Race dropdown on the sheet’s Table mini card and in the DM Tokens list.'],
    [53, 'Map ping on iPhone. Tapping or pressing and holding the map to ping no longer selects the map, so you do not have to unselect it after each ping. Everything else on the map works the same.'],
    [52, 'Map props and peeking wildlife. Two new Map add-ons switches under Settings › Table & DM › Map add-ons, both off by default. Map props adds 27 sculpted 3D scatter props in four groups (Camp & Travel, Dungeon & Loot, Tavern & Town, Outdoors & Terrain), with no stand underneath, only a soft shadow. A “Map props” section on the DM page’s Map tab lets you add props at 1×1, 2×2 or 3×3, drag them on the map, and resize, lock or delete them; they sit under the tokens and show on the table display and players’ maps. Peeking wildlife makes a fox, rabbit, deer, owl, raccoon or squirrel pop its head out from behind a bush, tree, rock or other prop every so often, look around, and duck back in; each table turns it Off or On.'],
    [51, 'Weather & atmosphere, map ping and collapsible DM sections. Five new Map add-ons switches under Settings › Table & DM › Map add-ons, all off by default: Snow & blizzard (Light snow or Blizzard), Rain & lightning (Rain or Storm with soft lightning flashes), Ground mist, Embers & fireflies, and Day / Night tint (Dusk, Moonlight, Torchlight, Arctic twilight). Each table chooses its own weather on the DM page’s Map add-ons card, and it shows on the DM map, the table display and players’ maps. Map ping (off by default) adds a “◎ Ping” tool: tap the map, Shift+click or press and hold an empty spot to show a pulsing ring with a name label on every screen of that table; each table chooses DM only or Everyone. Every section on the DM page can be minimized and maximized with a ▾ / ▸ button in its heading, with Collapse all / Expand all on the Map tab; the choice is remembered, and everything starts expanded.'],
    [50, 'Classic Dungeon and Big Bosses & Fiends monster packs: 36 more sculpted 3D 2014 Monster Manual minis, bringing the bundled 2014 monsters to 90. Classic Dungeon: Mimic, Gelatinous Cube, Giant Spider, Drow, Rust Monster, Stirge, Basilisk, Manticore, Chimera, Wight, Banshee, Vampire, Lich, Stone Golem, Iron Golem, Flesh Golem, Air Elemental, Earth Elemental and Fire Elemental (Kobold was already included). Big Bosses & Fiends: Adult Black, Blue, Green, Gold and Silver Dragons, Imp, Quasit, Hell Hound, Succubus, Pit Fiend, Balor, Hydra, Purple Worm, Treant, Beholder, Mind Flayer and Tarrasque. Type or pick them in “Add monster” to get their 2014 size, or choose them in the Monsters tab of a token’s Mini picker.'],
    [49, 'Arctic / Icewind Dale monster pack: 16 more sculpted 3D 2014 Monster Manual minis (Winter Wolf, Ice Mephit, Saber-Toothed Tiger, Giant Elk, Giant Owl, Duergar, Ghost, Wraith, Animated Armor, Rug of Smothering, Gargoyle, Awakened Tree, Invisible Stalker, Water Elemental, Young Remorhaz and Abominable Yeti), bringing the bundled 2014 monsters to 54. Type or pick them in “Add monster” to get their 2014 size, or choose them in the Monsters tab of a token’s Mini picker.'],
    [48, '40 sculpted 3D NPC minis: 20 everyday and campaign NPC roles across four categories (Town & Village, Tavern & Shops, Law & Nobility, Temple, Scholars & Travel) in Male and Female. Wired directly into the DM\u2019s Add NPC row with a Role dropdown and Male / Female toggle, plus an NPCs tab in the per-token Mini picker and Male / Female controls in the DM Tokens list.'],
    [47, '10-race 3D minis: all 9 core 2014 Player’s Handbook races (Human, Elf, Dwarf, Halfling, Dragonborn, Gnome, Half-Elf, Half-Orc, Tiefling) plus Kobold now have their own sculpted 3D minis for every 2014 class in Male and Female (240 character minis). Race is picked automatically from the character sheet’s Race field (defaulting to Human), with a Race dropdown right alongside Male / Female and Class mini on the sheet’s Table mini card and in the DM Tokens list.'],
    [46, 'Sculpted 3D minis: with Mini-style tokens on, tokens are painted 3D tabletop minis standing on round stands in the token color, with shadows and name plates (no frames, no HP ring). All 12 2014 classes have a male and a female mini, picked from the character’s class; the sheet’s new “Table mini” card has Male / Female and Class mini (locked sheets can’t change it). Every Add monster entry has its own 2014 Monster Manual mini, familiars show their Find Familiar form, and the DM can change Male / Female and the mini per token. Sizes, colors and the per-table switches work as before.'],
    [45, 'Table display button: the home screen’s top bar has a “Table” button next to “?” and the Settings cog. It is always shown, with no Settings switch. Tap it on any computer, tablet or phone, enter the join code, and that device opens the table display.'],
    [44, 'Mini-style tokens: a Settings switch “Mini-style tokens” under Table & DM › Map add-ons (off by default) draws tokens as tabletop standee miniatures on round bases with shadows and colored base rings. Each table has its own “Mini-style tokens on this table” and “Show on” (table display only or players’ maps too) on the Map add-ons card. “Add monster” adds 2014 monsters by name with their 2014 size, and each token has a size: Large takes 2×2 squares, Huge 3×3, Gargantuan 4×4. Painted mini art can be made online, with a silhouette or portrait shown otherwise. Turning the switch off brings back the plain colored tokens.'],
    [43, 'Settings is organized into sections: tapping the Settings cog shows a menu of Sheet & building, Playing, Sound & feel, Table & DM (with Map add-ons: Drifting clouds and Birds) and Backup & data (Export all / Import and Back up all / Restore, the same as on the home screen). Each switch section shows how many of its switches are on. \u2039 Back returns to the menu. A search box at the top finds switches from any section so you can change them right there.'],
    [42, 'Map add-ons are now set per table: the \u201cMap add-ons\u201d card on the DM page\u2019s Map tab is labelled for the selected table (for example \u201cAdd-ons for Screen 1\u201d) and has \u201cClouds on this table\u201d and \u201cBirds on this table\u201d with their own options. The Settings switches stay as master switches. Players and the table display see the add-ons of the table they are on or showing. Add-on settings from v41 are copied to all four tables, and Back up tables / Restore tables carry each table\u2019s add-ons, including \u201cRestore one table\u201d.'],
    [41, 'Map add-ons: Settings switches \u201cDrifting clouds\u201d and \u201cBirds\u201d (off by default). Pale, see-through clouds drift over the map with faint shadows, and now and then a flock or raven glides across. The DM picks how many clouds, how visible, how often birds fly, and whether each shows on the table display only or on players\u2019 maps too. Back up tables includes these settings.'],
    [40, 'DM page: “Back up tables” saves all four tables (maps, fog, tokens, ghosts, spots and display settings) to a dated file, optionally with this device’s character sheets; “Restore tables” replaces all tables or restores one table into a chosen slot.'],
    [39, 'Notes button switch in Settings (off by default): a floating \uD83D\uDCDD Notes button next to Ambient noise on character and familiar screens and the map, opening the same notes as the home-screen card in a pop-up.'],
    [38, 'Printable spell book PDF: when a sheet has spells, the PDF button asks for the character sheet or a spell book of just the cantrips and spells on that sheet, with details for each.'],
    [37, 'Quick Map button on the Play tab while in a table session, and Back to Play on the map; the floating dice button also shows on the player map.'],
    [36, 'Help page: a “?” button in the header opens searchable help with an index, glossary and this list.'],
    [35, 'Fix: a linked familiar keeps its place on the map when its owner reconnects, for example after the DM page reloads.'],
    [34, 'Keep ghost tokens (off by default): disconnected players’ and familiars’ tokens stay as faded ghosts and are reclaimed when the same character rejoins; Clear all ghosts.'],
    [33, '“Players can move their own token” also lets a player move their linked familiar’s token; the Moving toggle picks which one.'],
    [32, 'New familiar chooser (Blank sheet / Step by step / Quick familiar); familiar Type and Spirit drop-downs; Custom… and Other animals on blank familiar sheets.'],
    [31, 'Familiar link between character and familiar sheets; Bring familiar; player Moving toggle; familiar can be on a different table.'],
    [30, '“Add NPC”; color dots and color picker for NPC and player tokens.'],
    [29, '“Currently displaying” toggles switch every table display to one table.'],
    [28, '“Open table display here” shows the table display inside the DM tab.'],
    [27, 'Four DM tables with their own maps, fog and tokens; per-table Clear this table; Reset all tables.'],
    [26, 'DM tools link moved into the header as a DM button.'],
    [25, 'DM Remove player, Reset table, automatic cleanup of disconnected players, Screens list.'],
    [24, 'One passcode gate on every page.'],
    [23, 'Optional table map: map image, tokens, grid, fog of war, player map view and table display.'],
    [22, 'DM page with join code and QR, and Table connect for players.'],
    [21, 'Notes button on each home-screen card.'],
    [20, 'New character chooser (Blank sheet / Step by step / Quick character).'],
    [19, 'Locked sheets can’t change spells through the spell drop-downs or Background picker; version footer.'],
    [18, 'Spell drop-downs on the Spells tab.'],
    [17, 'Background picker on the character sheet.'],
    [16, 'All 13 backgrounds from the 2014 rules in the builder and Quick character.'],
    [15, 'Quick character generator.'],
    [14, 'Divider lines between abilities in the builder.'],
    [13, 'Builder ability scores use per-roll buttons.'],
    [12, 'Lock mode.'],
    [11, 'Tabs renamed Story and Spells.'],
    [10, 'Ambient soundscapes.'],
    [9, 'Sounds and haptics; character art from description.'],
    [8, 'Character builder, level-up helper, share by QR or file, dark mode, session notes.'],
    [7, 'Play mode, dice roller, auto-math, spell details, conditions, full backup and restore.'],
    [6, 'Parchment paper behind the sheet pages.'],
    [5, 'Parchment paper and portrait improvements.'],
    [4, 'Portraits.'],
    [3, 'Story and Spells pages can be edited and printed.'],
    [2, 'Print / PDF.'],
    [1, 'First version of Character Sheets.']
  ];

  /* ---------- build page ---------- */
  function backHref() {
    try { var r = document.referrer; if (r && new URL(r).origin === location.origin && /dm\.html$/.test(new URL(r).pathname)) return 'dm.html'; } catch (e) { /* ignore */ }
    return 'index.html';
  }
  var back = backHref();
  var bar = h('div', { class: 'bar' }, [
    h('a', { class: 'back', id: 'help-back', href: back, text: back === 'dm.html' ? '‹ DM tools' : '‹ Sheets' }),
    h('h1', { text: 'Help' })]);

  var search = h('input', { type: 'search', id: 'help-search', class: 'helpsearch', placeholder: 'Search help…', 'aria-label': 'Search help', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
  var results = h('div', { class: 'helpresults', id: 'help-results', 'aria-live': 'polite' });
  var searchBox = h('div', { class: 'helpsearchbox' }, [search, results]);

  var body = h('div', { class: 'home helpbody' });
  body.append(searchBox);

  var index = h('nav', { class: 'pcard helpindex', id: 'help-index', 'aria-label': 'Help index' }, [h('h2', { text: 'Index' })]);
  var idxList = h('ol', { class: 'helpidxlist' });
  index.append(idxList);
  body.append(index);

  var content = h('div', { id: 'help-content' });
  body.append(content);

  function addIndex(id, title) {
    idxList.append(h('li', {}, [h('a', { href: '#' + id, 'data-to': id, text: title })]));
  }
  SECTIONS.forEach(function (s) {
    addIndex(s.id, s.title);
    content.append(h('section', { class: 'pcard helpsec', id: s.id }, [h('h2', { text: s.title })].concat(s.kids)));
  });
  addIndex('glossary', 'Glossary');
  var gl = h('section', { class: 'pcard helpsec', id: 'glossary' }, [h('h2', { text: 'Glossary' }), h('dl', { class: 'helpgloss', id: 'help-glossary' })]);
  GLOSSARY.forEach(function (g) { gl.querySelector('dl').append(h('dt', { text: g[0] }), h('dd', { text: g[1] })); });
  content.append(gl);
  addIndex('whats-new', 'What’s new');
  var wn = h('section', { class: 'pcard helpsec', id: 'whats-new' }, [h('h2', { text: 'What’s new' }),
    h('ul', { class: 'helpnews' }, WHATSNEW.map(function (w) { return h('li', {}, [h('b', { text: 'Version ' + w[0] + ': ' }), w[1]]); }))]);
  content.append(wn);
  content.append(h('p', { class: 'appver', id: 'help-version', text: 'Version ' + (window.APP_VERSION || '') }));

  app.replaceChildren(bar, body);

  /* ---------- index links and hashes ---------- */
  function jumpTo(node, flash) {
    if (!node) return;
    var top = node.getBoundingClientRect().top + window.scrollY;
    var sb = document.querySelector('.helpsearchbox');
    var off = 56 + (sb ? sb.offsetHeight : 0) + 8;
    window.scrollTo(0, Math.max(0, top - off));
    if (flash) { node.classList.remove('helpflash'); void node.offsetWidth; node.classList.add('helpflash'); }
  }
  index.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-to]'); if (!a) return;
    e.preventDefault();
    if (search.value) { search.value = ''; runSearch(); }
    var id = a.getAttribute('data-to');
    try { history.replaceState(null, '', '#' + id); } catch (x) { /* ignore */ }
    jumpTo(document.getElementById(id), true);
  });
  function openHash() {
    var id = decodeURIComponent((location.hash || '').slice(1));
    if (id) jumpTo(document.getElementById(id), true);
  }
  window.addEventListener('hashchange', openHash);
  setTimeout(openHash, 50);

  /* ---------- search ---------- */
  var BLOCKS = 'h2, p, li, dt, dd, tr';
  function clearMarks() {
    content.querySelectorAll('mark.helphit').forEach(function (m) { var t = document.createTextNode(m.textContent); m.replaceWith(t); });
    content.normalize();
  }
  function markIn(root, q) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    var ql = q.toLowerCase(), count = 0;
    nodes.forEach(function (t) {
      var s = t.nodeValue, low = s.toLowerCase(), i = low.indexOf(ql);
      if (i < 0 || !s) return;
      var frag = document.createDocumentFragment(), pos = 0;
      while (i >= 0) {
        frag.append(document.createTextNode(s.slice(pos, i)));
        frag.append(h('mark', { class: 'helphit', text: s.slice(i, i + q.length) }));
        count++;
        pos = i + q.length;
        i = low.indexOf(ql, pos);
      }
      frag.append(document.createTextNode(s.slice(pos)));
      t.replaceWith(frag);
    });
    return count;
  }
  function snippet(block) {
    var t = (block.tagName === 'TR' ? Array.prototype.map.call(block.children, function (c) { return c.innerText.trim(); }).join(' · ') : block.textContent).replace(/\s+/g, ' ').trim();
    return t.length > 110 ? t.slice(0, 107) + '…' : t;
  }
  function runSearch() {
    clearMarks();
    results.replaceChildren();
    content.querySelectorAll('.helpnomatch').forEach(function (x) { x.classList.remove('helpnomatch'); });
    var q = search.value.trim();
    if (!q) { results.hidden = true; return; }
    results.hidden = false;
    var hits = [];
    content.querySelectorAll('.helpsec').forEach(function (s) {
      var secHit = false;
      var blocks = Array.prototype.slice.call(s.querySelectorAll(BLOCKS));
      var pairHit = {};
      blocks.forEach(function (bl) {
        if (bl.querySelector(BLOCKS)) return;   // only leaf blocks
        if (bl.textContent.toLowerCase().indexOf(q.toLowerCase()) >= 0) {
          markIn(bl, q); secHit = true;
          hits.push({ block: bl, sec: s });
        } else bl.classList.add('helpnomatch');
      });
      // keep the section heading visible when something inside matches
      var hd = s.querySelector('h2'); if (hd && secHit) hd.classList.remove('helpnomatch');
      // glossary: keep each term with its definition
      s.querySelectorAll('dt').forEach(function (dt) {
        var dd = dt.nextElementSibling; if (!dd) return;
        if (!dt.classList.contains('helpnomatch') || !dd.classList.contains('helpnomatch')) { dt.classList.remove('helpnomatch'); dd.classList.remove('helpnomatch'); }
      });
      if (!secHit) s.classList.add('helpnomatch');
    });
    if (!hits.length) { results.append(h('p', { class: 'phint', id: 'help-noresults', text: 'No results for “' + q + '”.' })); return; }
    results.append(h('p', { class: 'phint', id: 'help-count', text: hits.length + (hits.length === 1 ? ' result' : ' results') }));
    var list = h('ul', { class: 'helpresultlist', id: 'help-result-list' });
    hits.forEach(function (x) {
      var label = h('span', { class: 'helpres' });
      label.append(h('small', { text: x.sec.querySelector('h2').textContent + ' › ' }), document.createTextNode(snippet(x.block)));
      markIn(label, q);
      list.append(h('li', {}, [(function (btn, blk) { btn.addEventListener('click', function () { jumpTo(blk, true); }); return btn; })(h('button', { type: 'button', class: 'helpresult' }, [label]), x.block)]));
    });
    results.append(list);
  }
  results.hidden = true;
  search.addEventListener('input', runSearch);
  search.addEventListener('search', runSearch);

  if ('serviceWorker' in navigator) window.addEventListener('load', function () { navigator.serviceWorker.register('service-worker.js').catch(function () {}); });
})();
