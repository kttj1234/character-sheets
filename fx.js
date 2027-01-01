/* v41: optional map add-ons, drifting clouds and birds. Visual only: drawn on a separate overlay
   canvas with pointer-events:none, so taps, drags and fog painting go to the map underneath.
   Artwork is drawn in code (no images). Uses requestAnimationFrame, pauses while the page is hidden,
   and respects prefers-reduced-motion (static clouds, no birds). */
(function () {
  'use strict';
  var COUNT = { few: 3, some: 6, lots: 10 };
  var GAP = { rarely: [70, 140], sometimes: [35, 75], often: [14, 32] };   // seconds between bird visits
  /* v51: weather & atmosphere, per table. Missing (older saves) = off. */
  var WX = {
    snow: { light: 1, blizzard: 1 },
    rain: { rain: 1, storm: 1 },
    embers: { embers: 1, fireflies: 1 },
    tint: { dusk: 1, moonlight: 1, torchlight: 1, arctic: 1 }
  };
  var WXK = ['snow', 'rain', 'embers', 'tint'];
  function cleanWx(f) {
    var o = {};
    WXK.forEach(function (k) { o[k] = typeof f[k] === 'string' && WX[k][f[k]] ? f[k] : 'off'; });
    o.mist = f.mist === true;
    return o;
  }
  function wxOn(fx) { return fx.snow !== 'off' || fx.rain !== 'off' || fx.embers !== 'off' || fx.tint !== 'off' || !!fx.mist; }
  function cleanFx(f) {
    f = f && typeof f === 'object' ? f : {};
    var c = f.clouds && typeof f.clouds === 'object' ? f.clouds : {};
    var b = f.birds && typeof f.birds === 'object' ? f.birds : {};
    var o = {
      clouds: { on: c.on === true, count: COUNT[c.count] ? c.count : 'some', opacity: clampOp(c.opacity), where: c.where === 'players' ? 'players' : 'display' },
      birds: { on: b.on === true, freq: GAP[b.freq] ? b.freq : 'sometimes', where: b.where === 'players' ? 'players' : 'display' }
    };
    var w = cleanWx(f); WXK.forEach(function (k) { o[k] = w[k]; }); o.mist = w.mist;
    o.wildlife = f.wildlife === true;   // v52
    o.dragons = f.dragons === true;   // v63
    return o;
  }
  function clampOp(v) { v = Number(v); if (!isFinite(v)) return 0.35; return Math.max(0.1, Math.min(0.7, Math.round(v * 100) / 100)); }
  function hasLights(fx) { return !!(fx && Array.isArray(fx.lights) && fx.lights.length > 0); }
  function anyOn(fx) { var l = hasLights(fx); fx = cleanFx(fx); return fx.clouds.on || fx.birds.on || wxOn(fx) || !!fx.wildlife || !!fx.dragons || l; }
  /* what a client may see: the table display always gets what is on; players only if "players' maps too" */
  function forClient(fx, isDisplay) {
    fx = cleanFx(fx);
    return {
      clouds: { on: fx.clouds.on && (isDisplay || fx.clouds.where === 'players'), count: fx.clouds.count, opacity: fx.clouds.opacity },
      birds: { on: fx.birds.on && (isDisplay || fx.birds.where === 'players'), freq: fx.birds.freq },
      snow: fx.snow, rain: fx.rain, embers: fx.embers, tint: fx.tint, mist: fx.mist,   // v51
      wildlife: !!fx.wildlife,   // v52: peeking wildlife shows on the table display and players' maps alike
      dragons: !!fx.dragons   // v63: flying dragons
    };
  }
  function reduced() { try { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  var views = [];   // active overlays
  var raf = 0, last = 0;

  function View(canvas, overlay) {
    this.canvas = canvas; this.ov = overlay; this.fx = null;
    this.clouds = []; this.birds = []; this.nextBird = 0; this.t = 0; this.shown = 0; this.visits = 0;
    this.cw = 0; this.ch = 0;
    this.wx = {}; this.wxKey = ''; this.flash = 0; this.nextFlash = 0; this.flashes = 0;   // v51
    this.peek = null; this.nextPeek = null; this.peeks = 0;   // v52
    this.dragons = []; this.nextDragon = 0; this.dragonVisits = 0; this.lastDragonStyle = '';   // v63
    this.tintCv = null;
  }
  View.prototype.sync = function () {
    var c = this.canvas, o = this.ov;
    var w = c.clientWidth, h = c.clientHeight;
    if (!w || !h) return false;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (this.cw !== w || this.ch !== h || o.width !== Math.round(w * dpr)) {
      this.cw = w; this.ch = h;
      o.width = Math.round(w * dpr); o.height = Math.round(h * dpr);
      o.style.width = w + 'px'; o.style.height = h + 'px';
    }
    o.style.left = c.offsetLeft + 'px'; o.style.top = c.offsetTop + 'px';
    if (c.hasAttribute('data-view') || o.hasAttribute('data-zoomed')) zoomOverlay(c, o);
    o.hidden = !!c.hidden;
    return !c.hidden;
  };
  View.prototype.makeClouds = function () {
    var n = COUNT[this.fx.clouds.count] || 6, list = [];
    for (var i = 0; i < n; i++) {
      var puffs = [], k = 4 + Math.floor(Math.random() * 3);
      for (var j = 0; j < k; j++) puffs.push({ dx: (j - (k - 1) / 2) * 0.55 + rnd(-0.1, 0.1), dy: rnd(-0.18, 0.18) - (j > 0 && j < k - 1 ? 0.15 : 0), r: rnd(0.45, 0.7) });
      list.push({ x: Math.random(), y: rnd(0.05, 0.95), s: rnd(0.16, 0.28), v: rnd(0.006, 0.012), puffs: puffs, a: rnd(0.75, 1) });
    }
    this.clouds = list;
  };
  function puff(ctx, x, y, r, col) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col(1)); g.addColorStop(0.55, col(0.7)); g.addColorStop(1, col(0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  View.prototype.drawClouds = function (ctx, W, H, still) {
    var op = this.fx.clouds.opacity, base = Math.min(W, H * 1.3);
    for (var i = 0; i < this.clouds.length; i++) {
      var c = this.clouds[i], s = c.s * base;
      var cx = c.x * (W + 2 * s * 2) - s * 2, cy = c.y * H;
      // faint shadow on the ground, offset down-right
      var sx = cx + s * 0.35, sy = cy + s * 0.55;
      for (var j = 0; j < c.puffs.length; j++) {
        var p = c.puffs[j];
        puff(ctx, sx + p.dx * s, sy + p.dy * s, p.r * s * 1.05, function (a) { return 'rgba(20,18,30,' + (a * op * 0.22 * c.a).toFixed(3) + ')'; });
      }
      for (j = 0; j < c.puffs.length; j++) {
        p = c.puffs[j];
        puff(ctx, cx + p.dx * s, cy + p.dy * s, p.r * s, function (a) { return 'rgba(255,255,255,' + (a * op * c.a).toFixed(3) + ')'; });
      }
    }
  };
  function drawBird(ctx, x, y, size, flap, alpha, color) {
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha = alpha;
    ctx.strokeStyle = color; ctx.lineWidth = Math.max(1.2, size * 0.16); ctx.lineCap = 'round';
    var w = size, lift = Math.sin(flap) * size * 0.45;
    ctx.beginPath();
    ctx.moveTo(-w, -lift); ctx.quadraticCurveTo(-w * 0.45, -size * 0.25 - lift * 0.3, 0, 0);
    ctx.quadraticCurveTo(w * 0.45, -size * 0.25 - lift * 0.3, w, -lift);
    ctx.stroke();
    ctx.restore();
  }
  View.prototype.spawnBirds = function () {
    var flock = Math.random() < 0.6, n = flock ? 3 + Math.floor(Math.random() * 4) : 1;
    var dir = Math.random() < 0.5 ? 1 : -1, y0 = rnd(0.15, 0.85), sp = rnd(0.07, 0.11);
    for (var i = 0; i < n; i++) {
      this.birds.push({ dir: dir, x: dir > 0 ? -0.08 - i * 0.035 - rnd(0, 0.02) : 1.08 + i * 0.035 + rnd(0, 0.02),
        y: y0 + (flock ? rnd(-0.07, 0.07) : 0), v: sp * rnd(0.9, 1.1), size: flock ? rnd(8, 11) : rnd(14, 17),
        ph: rnd(0, 6), fl: rnd(7, 10), raven: !flock });
    }
    this.visits++;
  };
  View.prototype.drawBirds = function (ctx, W, H, dt) {
    var keep = [];
    for (var i = 0; i < this.birds.length; i++) {
      var b = this.birds[i];
      b.x += b.dir * b.v * dt; b.ph += b.fl * dt;
      if (b.x > -0.15 && b.x < 1.15) keep.push(b);
      var x = b.x * W, y = b.y * H + Math.sin(b.ph * 0.3) * 3;
      var sc = Math.min(W, H) / 300; if (sc < 0.8) sc = 0.8; if (sc > 2.2) sc = 2.2;
      var size = b.size * sc;
      ctx.save(); if (b.dir < 0) { /* faces either way; shape is symmetric */ } ctx.restore();
      drawBird(ctx, x + size * 0.6, y + size * 1.6, size, b.ph, 0.16, '#14121e');   // shadow on the ground
      drawBird(ctx, x, y, size, b.ph, b.raven ? 0.85 : 0.78, '#2a2622');
    }
    this.birds = keep;
  };
  var DRAGON_GAP = [12, 26];   // seconds between dragon flybys
  View.prototype.spawnDragon = function (forcedColor) {
    var keys = (window.CSAddons && window.CSAddons.DRAGON_KEYS) || ['white', 'red', 'black', 'blue', 'gold', 'green'];
    var style = forcedColor && keys.indexOf(forcedColor) >= 0 ? forcedColor : null;
    if (!style) {
      var pool = keys.filter(function (k) { return k !== this.lastDragonStyle; }, this);
      style = pool[Math.floor(Math.random() * pool.length)] || keys[0];
    }
    this.lastDragonStyle = style;
    // Choose a dramatic diagonal or sweeping flight path across the map
    var leftToRight = Math.random() < 0.5;
    var y0 = rnd(0.18, 0.82);
    var dy = rnd(-0.28, 0.28);
    var x0 = leftToRight ? -0.18 : 1.18;
    var dx = leftToRight ? 1.36 : -1.36;
    var len = Math.hypot(dx, dy) || 1;
    var speed = rnd(0.085, 0.125);
    this.dragons.push({
      x: forcedColor ? 0.52 : x0,
      y: forcedColor ? 0.42 : y0,
      vx: (dx / len) * speed,
      vy: (dy / len) * speed,
      style: style,
      ph: rnd(0, 6.28),
      glidePh: rnd(0, 6.28),
      scale: rnd(0.92, 1.14)
    });
    this.dragonVisits++;
  };
  View.prototype.drawDragons = function (ctx, W, H, dt, still) {
    if (!window.CSAddons || !window.CSAddons.drawDragon) return;
    var keep = [];
    var cols = Math.max(4, (this.fx && this.fx.cols) || 20);
    // Roughly the size of a small dragon monster on the map (~1.45 cells body scale -> ~3.5 cells wingspan)
    var baseSize = Math.max(22, Math.min(56, Math.max((W / cols) * 1.15, Math.min(W, H) * 0.085)));
    for (var i = 0; i < this.dragons.length; i++) {
      var d = this.dragons[i];
      if (!still) {
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.ph += dt * 1.55;
        d.glidePh += dt * 0.85;
      }
      if (d.x > -0.28 && d.x < 1.28 && d.y > -0.28 && d.y < 1.28) keep.push(d);
      var px = d.x * W, py = d.y * H;
      var heading = Math.atan2(d.vy * H, d.vx * W);
      var glide = Math.max(0, Math.sin(d.glidePh));
      glide = glide * glide;
      var sz = baseSize * d.scale;
      // Soft dark drifting ground shadow offset down-right so it looks high above the map
      window.CSAddons.drawDragon(ctx, px + sz * 0.55, py + sz * 0.85, sz * 0.94, heading, d.ph, glide, d.style, true);
      // Colored animated dragon soaring above
      window.CSAddons.drawDragon(ctx, px, py, sz, heading, d.ph, glide, d.style, false);
    }
    this.dragons = keep;
  };
  View.prototype.frame = function (dt) {
    if (!this.ov.isConnected || !this.canvas.isConnected) return false;
    var vis = this.sync();
    var ctx = this.ov.getContext('2d');
    var dpr = this.ov.width / (this.cw || 1);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, this.ov.width, this.ov.height);
    if (!vis || !this.fx) return true;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var W = this.cw, H = this.ch, still = reduced();
    this.t += dt;
    if (wxOn(this.fx) || hasLights(this.fx)) this.drawWx(ctx, W, H, dt, still);
    if (this.fx.clouds.on) {
      if (!still) for (var i = 0; i < this.clouds.length; i++) { this.clouds[i].x += this.clouds[i].v * dt; if (this.clouds[i].x > 1) this.clouds[i].x -= 1; }
      this.drawClouds(ctx, W, H, still);
    }
    if (this.fx.birds.on && !still) {
      this.nextBird -= dt;
      if (this.nextBird <= 0) {
        this.spawnBirds();
        var g = GAP[this.fx.birds.freq] || GAP.sometimes;
        this.nextBird = rnd(g[0], g[1]);
      }
      this.drawBirds(ctx, W, H, dt);
    }
    if (this.fx.dragons) {
      if (!still) {
        this.nextDragon -= dt;
        if (this.nextDragon <= 0 && this.dragons.length < 2) {
          this.spawnDragon();
          this.nextDragon = rnd(DRAGON_GAP[0], DRAGON_GAP[1]);
        }
      }
      this.drawDragons(ctx, W, H, dt, still);
    }
    this.ov.setAttribute('data-fx', JSON.stringify({ clouds: this.fx.clouds.on ? this.clouds.length : 0, opacity: this.fx.clouds.opacity, birds: this.fx.birds.on && !still, flying: this.birds.length, visits: this.visits, still: still,
      snow: this.fx.snow, rain: this.fx.rain, mist: !!this.fx.mist, embers: this.fx.embers, tint: this.fx.tint, flashes: this.flashes,
      wildlife: !!this.fx.wildlife, peeks: this.peeks, peeking: !!this.peek,
      lights: hasLights(this.fx) ? this.fx.lights.length : 0,
      dragons: !!this.fx.dragons, dragonsFlying: this.dragons.length, dragonVisits: this.dragonVisits,
      dragonColors: this.dragons.map(function (d) { return d.style; }) }));
    if (this.fx.wildlife) this.drawPeek(ctx, W, H, dt, still); else this.ov.removeAttribute('data-peek');
    if (!this.peek) this.ov.removeAttribute('data-peek');
    return true;
  };

  function loop(ts) {
    raf = 0;
    if (document.hidden) return;
    var dt = last ? Math.min(0.1, (ts - last) / 1000) : 0; last = ts;
    views = views.filter(function (v) { return v.frame(dt); });
    if (views.length) raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf && views.length && !document.hidden) { last = 0; raf = requestAnimationFrame(loop); } }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(); });

  /* ======================= v52: peeking wildlife =======================
     Every ~7-14 s a small wild critter pops its head out from behind a cover prop (bush, tree, rock, log,
     barrels, crates, wagon, tent, supply pile), looks around, and ducks back in. With no cover props it peeks
     from a little tuft near a map edge. Drawn on the same pointer-events:none overlay. */
  var PEEK_GAP = [7, 14];
  var CRITTERS = ['fox', 'arcticfox', 'hare', 'deer', 'owl', 'raccoon', 'squirrel'];
  var TUFTS = ['bush', 'grass', 'snow'];
  function easeOut(u) { return 1 - Math.pow(1 - u, 3); }
  function easeIn(u) { return u * u * u; }
  function coverGeom(cv) {
    // drawn box of a cover prop, in map fractions (same maths as CSMap.propBox)
    var cols = Math.max(2, cv.cols || 20), n = cv.n === 2 || cv.n === 3 ? cv.n : 1;
    var m = (window.CSMap && window.CSMap.PROP_META && window.CSMap.PROP_META[cv.key]) || [1, 1];
    var cell = 1 / cols, box = cell * n * 1.02;
    var sc = Math.min(box / m[0], box * 1.3 / m[1]);
    var iw = m[0] * sc, ih = m[1] * sc;
    var bot = cv.y + cell * n * 0.42;
    return { cx: cv.x, cy: cv.y, left: cv.x - iw / 2, right: cv.x + iw / 2, top: bot - ih, bot: bot, w: iw, h: ih, cell: cell, n: n };
  }
  View.prototype.pickPeekSpot = function () {
    var cover = (this.fx && Array.isArray(this.fx.cover) ? this.fx.cover : []).filter(function (c) { return c && isFinite(c.x) && isFinite(c.y); });
    var side = Math.random() < 0.5 ? -1 : 1;
    if (cover.length) {
      var pool = cover.filter(function (c) { return c !== this.lastCover; }, this);
      if (!pool.length) pool = cover;
      var cv = pool[Math.floor(Math.random() * pool.length)];
      this.lastCover = cv;
      var g = coverGeom(cv);
      var flat = g.h < g.w * 0.72;   // logs, wagons: peek over the top
      var mode = flat || Math.random() < 0.45 ? 'top' : 'side';
      var size = Math.max(0.04, Math.min(0.1, g.w * 0.36));
      if (mode === 'top') {
        var tx = g.cx + rnd(-0.18, 0.18) * g.w;
        var ty = g.top + g.h * (flat ? 0.42 : 0.2);
        return { x: tx, y: ty, side: side, mode: 'top', cover: true, key: cv.key, tuft: null, size: size, line: ty };
      }
      var ex = side < 0 ? g.left : g.right;
      var ey = g.top + g.h * rnd(0.5, 0.68);
      return { x: ex, y: ey, side: side, mode: 'side', cover: true, key: cv.key, tuft: null, size: size, edge: ex };
    }
    var edge = Math.floor(Math.random() * 4), x, y;
    if (edge === 0) { x = rnd(0.08, 0.92); y = rnd(0.86, 0.95); }
    else if (edge === 1) { x = rnd(0.08, 0.92); y = rnd(0.07, 0.16); }
    else if (edge === 2) { x = rnd(0.05, 0.12); y = rnd(0.15, 0.88); side = 1; }
    else { x = rnd(0.88, 0.95); y = rnd(0.15, 0.88); side = -1; }
    var tuft = this.fx && this.fx.snow && this.fx.snow !== 'off' ? 'snow' : TUFTS[Math.floor(Math.random() * 2)];
    return { x: x, y: y, side: side, mode: 'top', cover: false, tuft: tuft, size: 0.075 };
  };
  View.prototype.startPeek = function () {
    var sp = this.pickPeekSpot();
    var kind = CRITTERS[Math.floor(Math.random() * CRITTERS.length)];
    if (sp.tuft === 'snow' && Math.random() < 0.6) kind = Math.random() < 0.5 ? 'arcticfox' : 'hare';
    this.peek = { kind: kind, sp: sp, t: 0, dur: rnd(3.6, 4.9), blinkAt: rnd(1.1, 2.4) };
    this.peeks = (this.peeks || 0) + 1;
  };
  function ell(ctx, x, y, rx, ry, rot) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2); }
  /* critter head drawn with its chin at y=0, centered on x=0, facing slightly toward "dir" (+1 right). Unit = head size. */
  function critterHead(ctx, kind, dir, blink, twitch) {
    // head with its chin near y=0, centered on x=0; drawn facing the viewer, glancing toward dir. Units = head size.
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = 0.055;
    var OUT = 'rgba(28,16,8,.7)';
    var P = {
      fox:       { fur: '#d9682b', fur2: '#a8431a', ear: '#3a2418', inner: '#f1dccb', muz: '#f8f0e2' },
      arcticfox: { fur: '#f3f5f8', fur2: '#c5cfd9', ear: '#dfe5eb', inner: '#8d97a3', muz: '#ffffff' },
      hare:      { fur: '#e9e2d3', fur2: '#c3b8a4', ear: '#d9d0bf', inner: '#efb6bb', muz: '#ffffff' },
      deer:      { fur: '#ad7440', fur2: '#7d4e26', ear: '#9a6436', inner: '#ecc9a8', muz: '#e6c8a0' },
      owl:       { fur: '#8d6a42', fur2: '#5f472a', ear: '#6e5030', inner: '#e3cf a6'.replace(' ', ''), muz: '#e9d7b0' },
      raccoon:   { fur: '#8f8c88', fur2: '#605d5a', ear: '#6a6764', inner: '#ece6de', muz: '#efebe5' },
      squirrel:  { fur: '#b07a4a', fur2: '#7d4f2b', ear: '#9a663c', inner: '#e6bd99', muz: '#f0dcc2' }
    }[kind] || {};
    var tw = twitch * 0.07;
    function earShape(sx, kind) {
      ctx.save(); ctx.translate(sx * 0.42, -0.78); ctx.rotate(sx * 0.25 + sx * tw);
      if (kind === 'hare') { ctx.translate(0, -0.35); ell(ctx, 0, -0.25, 0.16, 0.7); }
      else if (kind === 'deer') { ctx.rotate(sx * 0.9); ell(ctx, sx * 0.18, 0, 0.38, 0.19); }
      else if (kind === 'raccoon' || kind === 'squirrel' || kind === 'owl') { ell(ctx, 0, -0.05, 0.24, 0.27); }
      else { ctx.beginPath(); ctx.moveTo(-sx * 0.24, 0.3); ctx.lineTo(sx * 0.08, -0.62 - tw); ctx.lineTo(sx * 0.3, 0.18); ctx.closePath(); ctx.fillStyle = kind === 'fox' ? P.ear : P.fur; ctx.fill(); ctx.strokeStyle = OUT; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-sx * 0.1, 0.2); ctx.lineTo(sx * 0.07, -0.4); ctx.lineTo(sx * 0.2, 0.14); ctx.closePath(); ctx.fillStyle = P.inner; ctx.fill(); ctx.restore(); return; }
      ctx.fillStyle = P.ear; ctx.fill(); ctx.strokeStyle = OUT; ctx.stroke();
      ctx.save(); ctx.scale(0.55, 0.62); ctx.fillStyle = P.inner; ctx.beginPath();
      if (kind === 'hare') ell(ctx, 0, -0.25, 0.16, 0.7); else if (kind === 'deer') ell(ctx, sx * 0.18, 0, 0.38, 0.19); else ell(ctx, 0, -0.03, 0.24, 0.27);
      ctx.fill(); ctx.restore();
      ctx.restore();
    }
    earShape(-1, kind); earShape(1, kind);
    if (kind === 'deer') {   // small antlers
      ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 0.07;
      ctx.beginPath(); ctx.moveTo(-0.22, -0.9); ctx.lineTo(-0.36, -1.42); ctx.moveTo(-0.31, -1.18); ctx.lineTo(-0.55, -1.3);
      ctx.moveTo(0.22, -0.9); ctx.lineTo(0.36, -1.42); ctx.moveTo(0.31, -1.18); ctx.lineTo(0.55, -1.3); ctx.stroke(); ctx.lineWidth = 0.055;
    }
    // head
    var hg = ctx.createRadialGradient(-0.2, -0.8, 0.1, 0, -0.5, 1.0);
    hg.addColorStop(0, P.fur); hg.addColorStop(1, P.fur2);
    ctx.fillStyle = hg; ctx.strokeStyle = OUT;
    ctx.beginPath();
    if (kind === 'fox' || kind === 'arcticfox') {
      ctx.moveTo(-0.7, -0.72); ctx.quadraticCurveTo(-0.78, -0.3, -0.3, -0.08); ctx.quadraticCurveTo(0, 0.06, 0.3, -0.08);
      ctx.quadraticCurveTo(0.78, -0.3, 0.7, -0.72); ctx.quadraticCurveTo(0, -1.04, -0.7, -0.72);
    } else if (kind === 'owl') {
      ctx.moveTo(-0.74, -0.55); ctx.bezierCurveTo(-0.74, -1.02, 0.74, -1.02, 0.74, -0.55); ctx.bezierCurveTo(0.74, -0.12, 0.3, 0.02, 0, 0.02); ctx.bezierCurveTo(-0.3, 0.02, -0.74, -0.12, -0.74, -0.55);
    } else {
      ctx.moveTo(-0.64, -0.55); ctx.bezierCurveTo(-0.64, -1.0, 0.64, -1.0, 0.64, -0.55); ctx.bezierCurveTo(0.64, -0.12, 0.32, 0.02, 0, 0.02); ctx.bezierCurveTo(-0.32, 0.02, -0.64, -0.12, -0.64, -0.55);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    var gx = dir * 0.035;   // glance
    if (kind === 'fox' || kind === 'arcticfox') {
      ctx.fillStyle = P.muz; ctx.beginPath(); ctx.moveTo(-0.52, -0.42); ctx.quadraticCurveTo(-0.3, 0.04, 0, 0.04); ctx.quadraticCurveTo(0.3, 0.04, 0.52, -0.42); ctx.quadraticCurveTo(0, -0.26, -0.52, -0.42); ctx.fill();
      ctx.fillStyle = P.fur; ctx.beginPath(); ctx.moveTo(-0.7, -0.66); ctx.lineTo(-0.86, -0.5); ctx.lineTo(-0.66, -0.44); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0.7, -0.66); ctx.lineTo(0.86, -0.5); ctx.lineTo(0.66, -0.44); ctx.closePath(); ctx.fill();
    } else if (kind === 'raccoon') {
      ctx.fillStyle = P.muz; ell(ctx, 0, -0.26, 0.34, 0.24); ctx.fill();
      ctx.fillStyle = '#26221f'; ell(ctx, -0.27, -0.58, 0.25, 0.16, -0.15); ctx.fill(); ell(ctx, 0.27, -0.58, 0.25, 0.16, 0.15); ctx.fill();
      ctx.fillStyle = '#d8d3cc'; ctx.beginPath(); ctx.moveTo(0, -0.98); ctx.lineTo(-0.08, -0.76); ctx.lineTo(0.08, -0.76); ctx.closePath(); ctx.fill();
    } else if (kind === 'owl') {
      ctx.fillStyle = P.muz; ell(ctx, -0.28, -0.54, 0.29, 0.31); ctx.fill(); ell(ctx, 0.28, -0.54, 0.29, 0.31); ctx.fill();
      ctx.strokeStyle = 'rgba(60,40,20,.5)'; ell(ctx, -0.28, -0.54, 0.29, 0.31); ctx.stroke(); ell(ctx, 0.28, -0.54, 0.29, 0.31); ctx.stroke();
    } else {
      ctx.fillStyle = P.muz; ell(ctx, 0, -0.22, 0.3, 0.2); ctx.fill();
    }
    // eyes
    var eyeY = kind === 'owl' ? -0.55 : -0.57, ex = kind === 'owl' ? 0.28 : 0.26;
    [-1, 1].forEach(function (s) {
      if (blink) { ctx.strokeStyle = '#1a120c'; ctx.lineWidth = 0.055; ctx.beginPath(); ctx.moveTo(s * ex - 0.11, eyeY); ctx.quadraticCurveTo(s * ex, eyeY + 0.07, s * ex + 0.11, eyeY); ctx.stroke(); return; }
      if (kind === 'owl') { ctx.fillStyle = '#f4c431'; ell(ctx, s * ex, eyeY, 0.2, 0.21); ctx.fill(); ctx.strokeStyle = OUT; ctx.stroke(); ctx.fillStyle = '#100b07'; ell(ctx, s * ex + gx, eyeY, 0.11, 0.12); ctx.fill(); }
      else { ctx.fillStyle = '#140e0a'; ell(ctx, s * ex + gx, eyeY, 0.1, 0.125); ctx.fill(); }
      ctx.fillStyle = '#fff'; ell(ctx, s * ex + gx + 0.035, eyeY - 0.045, 0.036, 0.036); ctx.fill();
    });
    // nose
    if (kind === 'owl') { ctx.fillStyle = '#2e2216'; ctx.beginPath(); ctx.moveTo(-0.08, -0.36); ctx.lineTo(0.08, -0.36); ctx.lineTo(0, -0.17); ctx.closePath(); ctx.fill(); }
    else { ctx.fillStyle = kind === 'hare' ? '#d98a96' : '#1c120c'; ell(ctx, gx, kind === 'deer' ? -0.2 : -0.25, 0.095, 0.07); ctx.fill(); }
    // little paws gripping the cover edge (top peeks)
    ctx.restore();
  }
  function drawTuft(ctx, kind, w, h) {
    // little translucent tuft in front of the critter (drawn after the head so the head hides behind it)
    ctx.save();
    if (kind === 'snow') {
      var g = ctx.createLinearGradient(0, -h, 0, 0);
      g.addColorStop(0, 'rgba(255,255,255,.92)'); g.addColorStop(1, 'rgba(205,220,235,.92)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-w, 0);
      ctx.quadraticCurveTo(-w * 0.6, -h * 0.95, -w * 0.15, -h * 0.7); ctx.quadraticCurveTo(w * 0.2, -h * 1.05, w * 0.55, -h * 0.65); ctx.quadraticCurveTo(w * 0.85, -h * 0.8, w, 0);
      ctx.closePath(); ctx.fill();
    } else {
      var cols = kind === 'bush' ? ['#3f6b2a', '#548a34', '#6aa342'] : ['#5d7f33', '#7a9c3e', '#94b64c'];
      for (var i = 0; i < 9; i++) {
        var bx = -w + (i + 0.5) * (2 * w / 9), bh = h * (0.75 + 0.35 * Math.sin(i * 1.7) * Math.sin(i * 1.7));
        ctx.fillStyle = cols[i % 3];
        if (kind === 'bush') { ctx.beginPath(); ctx.arc(bx, -bh * 0.45, bh * 0.55, 0, Math.PI * 2); ctx.fill(); }
        else { ctx.beginPath(); ctx.moveTo(bx - w * 0.09, 0); ctx.quadraticCurveTo(bx - w * 0.02, -bh * 0.7, bx + (i % 2 ? 1 : -1) * w * 0.12, -bh); ctx.quadraticCurveTo(bx + w * 0.06, -bh * 0.5, bx + w * 0.09, 0); ctx.closePath(); ctx.fill(); }
      }
      ctx.fillStyle = cols[0]; ctx.fillRect(-w, -h * 0.12, 2 * w, h * 0.12 + 1);
    }
    ctx.restore();
  }
  View.prototype.drawPeek = function (ctx, W, H, dt, still) {
    var f = this.fx;
    if (!f.wildlife) { this.peek = null; return; }
    if (!this.peek) {
      if (this.nextPeek == null) this.nextPeek = rnd(2, 5);
      this.nextPeek -= dt;
      if (this.nextPeek <= 0) { this.startPeek(); this.nextPeek = rnd(PEEK_GAP[0], PEEK_GAP[1]); }
    }
    var pk = this.peek; if (!pk) return;
    pk.t += still ? 0 : dt;
    var t = still ? 2.0 : pk.t;   // reduced motion: a still peek, gently faded by CSS-free alpha below
    var out = 0.5, back = 0.45, hold = pk.dur - out - back;
    var e;
    if (t < out) e = easeOut(t / out);
    else if (t < out + hold) e = 1;
    else if (t < pk.dur) e = 1 - easeIn((t - out - hold) / back);
    else { this.peek = null; return; }
    var alpha = 1;
    if (still) { var ph = (this.t % 6) / 6; alpha = 0.55 + 0.45 * Math.sin(ph * Math.PI); pk.t = 0; }
    var sp = pk.sp, U = Math.min(W, H);
    var S = Math.max(14, sp.size * U * 1.0);   // head unit in px
    var px = sp.x * W, py = sp.y * H;
    var dir = sp.side < 0 ? -1 : 1;
    var blink = !still && pk.t > pk.blinkAt && pk.t < pk.blinkAt + 0.16;
    var look = still ? 0 : Math.sin(Math.max(0, pk.t - out) * 1.6) * 0.08;
    var twitch = !still && pk.t > out + 0.6 && pk.t < out + 0.85 ? 1 : 0;
    ctx.save();
    ctx.globalAlpha = alpha;
    // clip: the part of the head "behind" the cover is hidden. For cover props the cover is drawn on the map
    // below this overlay, so hide everything below the ground line at the cover's front edge and (for side peeks)
    // keep the head emerging from the side edge.
    if (sp.cover && sp.mode === 'side') {
      // side peek: the head slides out sideways; the half toward the cover is hidden behind it (cover is painted on the map below)
      ctx.beginPath();
      if (sp.side < 0) ctx.rect(0, 0, sp.edge * W + S * 0.12, H); else ctx.rect(sp.edge * W - S * 0.12, 0, W, H);
      ctx.clip();
    } else {
      // top peek (over a bush / tree / log, or from a tuft): everything below the cover line is hidden
      ctx.beginPath(); ctx.rect(0, 0, W, py + S * 0.02); ctx.clip();
    }
    ctx.save();
    ctx.scale(S, S);
    var rise = (1 - e) * 1.7;
    if (sp.cover && sp.mode === 'side') ctx.translate(px / S - dir * (1 - e) * 1.1 + dir * 0.45, py / S + 0.55);
    else ctx.translate(px / S, (py + rise * S) / S);
    ctx.rotate(look * dir);
    critterHead(ctx, pk.kind, dir, blink, twitch);
    ctx.restore();
    ctx.restore();
    if (sp.cover && sp.mode === 'top') {
      // a few leaves / needles of the cover in front of the chin, so the head reads as behind the bush
      ctx.save(); ctx.globalAlpha = alpha; ctx.translate(px, py);
      var leaf = sp.key === 'prop-snowy-pine' ? '#3f6b4a' : sp.key === 'prop-fallen-log' ? '#6b5a3a' : (sp.key === 'prop-bush' || sp.key === 'prop-forest-tree') ? '#4f8432' : null;
      if (leaf) {
        for (var li = -3; li <= 3; li++) {
          ctx.fillStyle = li % 2 ? leaf : '#3d6a26';
          ctx.beginPath(); ctx.arc(li * S * 0.24, S * 0.06 + Math.abs(li) * S * 0.02, S * 0.2, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    }
    if (!sp.cover) {
      ctx.save(); ctx.globalAlpha = alpha * 0.95; ctx.translate(px, py + S * 0.08);
      drawTuft(ctx, sp.tuft, S * 1.3, S * 0.9);
      ctx.restore();
    }
    this.ov.setAttribute('data-peek', JSON.stringify({ kind: pk.kind, cover: sp.cover, tuft: sp.tuft, x: Math.round(sp.x * 1000) / 1000, y: Math.round(sp.y * 1000) / 1000, side: sp.side, e: Math.round(e * 100) / 100 }));
  };

  /* attach/update the overlay for a map canvas. fx: settings for this viewer (already filtered), or null/off to remove. */
  function attach(canvas, fx) {
    if (!canvas || !canvas.parentNode) return;
    var parent = canvas.parentNode;
    var v = null;
    for (var i = 0; i < views.length; i++) if (views[i].canvas === canvas) v = views[i];
    var cover = fx && Array.isArray(fx.cover) ? fx.cover : null;   // v52
    var lights = fx && Array.isArray(fx.lights) ? fx.lights : null;   // v63
    var cols = fx && Number(fx.cols) ? Number(fx.cols) : 20;   // v63
    fx = fx ? cleanFx(fx) : null;
    if (fx && cover) fx.cover = cover;
    if (fx && lights && lights.length) fx.lights = lights;
    if (fx) fx.cols = cols;
    if (!fx || !(fx.clouds.on || fx.birds.on || wxOn(fx) || fx.wildlife || fx.dragons || hasLights(fx))) {
      if (v) { v.ov.remove(); views = views.filter(function (x) { return x !== v; }); }
      var old = parent.querySelector(':scope > canvas.fxoverlay[data-for="' + canvas.id + '"]'); if (old) old.remove();
      return;
    }
    if (!v) {
      if (getComputedStyle(parent).position === 'static') parent.style.position = 'relative';
      var o = document.createElement('canvas');
      o.className = 'fxoverlay'; o.setAttribute('aria-hidden', 'true'); o.setAttribute('data-for', canvas.id);
      parent.appendChild(o);
      v = new View(canvas, o); views.push(v);
    }
    var prev = v.fx;
    v.fx = fx;
    if (fx.clouds.on && (!prev || !prev.clouds.on || prev.clouds.count !== fx.clouds.count)) v.makeClouds();
    if (fx.birds.on && (!prev || !prev.birds.on)) { var g = GAP[fx.birds.freq] || GAP.sometimes; v.nextBird = rnd(2, Math.min(8, g[0])); }
    if (!fx.birds.on) v.birds = [];
    if (fx.wildlife && (!prev || !prev.wildlife)) { v.peek = null; v.nextPeek = rnd(1.5, 4); }   // v52
    if (!fx.wildlife) v.peek = null;
    if (fx.dragons && (!prev || !prev.dragons)) { v.dragons = []; v.nextDragon = rnd(1.2, 3.2); }   // v63
    if (!fx.dragons) v.dragons = [];
    v.sync();
    kick();
    // static first paint (also for reduced motion, where nothing moves)
    v.frame(0);
  }
  function detach(canvas) { attach(canvas, null); }


  /* ======================= v51: weather & atmosphere =======================
     Drawn on the same pointer-events:none overlay as clouds and birds, in code (no images).
     Reduced motion: one still frame (no drifting, no lightning flashes). */
  var TINTS = {
    // [fill color, fill alpha, vignette alpha]
    dusk: ['rgba(255,140,60,', 0.16, 0.22],
    moonlight: ['rgba(40,70,150,', 0.34, 0.3],
    torchlight: ['rgba(255,150,50,', 0.14, 0.42],
    arctic: ['rgba(120,170,230,', 0.22, 0.2]
  };
  function mk(n, f) { var a = []; for (var i = 0; i < n; i++) a.push(f(i)); return a; }
  View.prototype.wxSetup = function () {
    var f = this.fx, w = this.wx = {};
    if (f.snow === 'light') w.snow = mk(110, function () { return { x: Math.random(), y: Math.random(), r: rnd(1.2, 2.8), v: rnd(0.035, 0.07), ph: rnd(0, 6.3), sw: rnd(0.01, 0.03) }; });
    if (f.snow === 'blizzard') w.snow = mk(260, function () { return { x: Math.random(), y: Math.random(), r: rnd(1, 2.4), v: rnd(0.25, 0.5), ph: rnd(0, 6.3), sw: rnd(0.01, 0.03) }; });
    if (f.rain !== 'off') { var st = f.rain === 'storm'; w.rain = mk(st ? 260 : 150, function () { return { x: Math.random(), y: Math.random(), l: rnd(0.025, 0.05) * (st ? 1.4 : 1), v: rnd(0.9, 1.3) * (st ? 1.35 : 1) }; }); }
    if (f.mist) w.mist = mk(7, function (i) { return { x: Math.random(), y: rnd(0.25, 0.95), s: rnd(0.28, 0.5), v: (i % 2 ? -1 : 1) * rnd(0.008, 0.02), a: rnd(0.6, 1) }; });
    if (f.embers === 'embers') w.emb = mk(70, function () { return { x: Math.random(), y: Math.random(), r: rnd(1, 2.6), v: rnd(0.04, 0.1), ph: rnd(0, 6.3), sw: rnd(0.01, 0.03) }; });
    if (f.embers === 'fireflies') w.ff = mk(26, function () { return { x: Math.random(), y: Math.random(), ph: rnd(0, 6.3), sp: rnd(0.5, 1.1), a1: rnd(0, 6.3), a2: rnd(0, 6.3), r: rnd(1.6, 2.6) }; });
    this.nextFlash = rnd(3, 7); this.flash = 0;
  };
  function softDot(ctx, x, y, r, col) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  View.prototype.drawWx = function (ctx, W, H, dt, still) {
    var f = this.fx, key = [f.snow, f.rain, f.mist, f.embers, f.tint].join('|');
    if (key !== this.wxKey) { this.wxKey = key; this.wxSetup(); }
    var w = this.wx, U = Math.min(W, H), sc = Math.max(0.7, Math.min(2.2, U / 320));
    if (still) dt = 0;
    // tint first, so weather particles stay bright on top
    var lights = hasLights(f) ? f.lights : null;
    var cellPx = W / Math.max(2, f.cols || 20);
    if (TINTS[f.tint]) {
      var T = TINTS[f.tint];
      if (lights) {
        // v63: composite Day/Night tint onto offscreen canvas and punch radial bright+dim light pools through darkness
        if (!this.tintCv) this.tintCv = document.createElement('canvas');
        var tc = this.tintCv, iw = Math.max(1, Math.round(W)), ih = Math.max(1, Math.round(H));
        if (tc.width !== iw || tc.height !== ih) { tc.width = iw; tc.height = ih; }
        var tctx = tc.getContext('2d');
        tctx.setTransform(1, 0, 0, 1, 0, 0);
        tctx.clearRect(0, 0, iw, ih);
        // Slightly richer darkness layer when light sources are active so lit pools pop cleanly
        var baseA = Math.min(0.68, T[1] + 0.22);
        tctx.fillStyle = f.tint === 'moonlight' ? ('rgba(14,24,62,' + baseA + ')')
          : f.tint === 'arctic' ? ('rgba(30,55,98,' + baseA + ')')
          : f.tint === 'torchlight' ? ('rgba(28,16,8,' + Math.min(0.68, T[2] + 0.16) + ')')
          : ('rgba(65,34,28,' + baseA + ')');
        tctx.fillRect(0, 0, iw, ih);
        var vg0 = tctx.createRadialGradient(iw / 2, ih / 2, U * 0.35, iw / 2, ih / 2, Math.max(iw, ih) * 0.75);
        vg0.addColorStop(0, 'rgba(0,0,0,0)'); vg0.addColorStop(1, 'rgba(5,5,20,' + T[2] + ')');
        tctx.fillStyle = vg0; tctx.fillRect(0, 0, iw, ih);
        tctx.globalCompositeOperation = 'destination-out';
        for (var li = 0; li < lights.length; li++) {
          var L = lights[li];
          var lx = L.x * iw, ly = L.y * ih;
          var flk = (L.flicker && !still) ? (1 + 0.035 * Math.sin(this.t * 8.5 + li * 2.1)) : 1;
          var rb = (L.bright / 5) * cellPx * flk;
          var rd = (L.dim / 5) * cellPx * flk;
          var lg = tctx.createRadialGradient(lx, ly, 0, lx, ly, Math.max(1, rd));
          lg.addColorStop(0, 'rgba(0,0,0,1)');
          lg.addColorStop(Math.max(0.05, Math.min(0.85, rb / Math.max(1, rd))), 'rgba(0,0,0,0.92)');
          lg.addColorStop(0.88, 'rgba(0,0,0,0.42)');
          lg.addColorStop(1, 'rgba(0,0,0,0)');
          tctx.fillStyle = lg; tctx.beginPath(); tctx.arc(lx, ly, rd, 0, Math.PI * 2); tctx.fill();
        }
        tctx.globalCompositeOperation = 'source-over';
        ctx.save();
        ctx.drawImage(tc, 0, 0, W, H);
        // Subtle warm glow inside each illuminated pool
        for (var lj = 0; lj < lights.length; lj++) {
          var L2 = lights[lj], rgb = L2.rgb || '255,180,80';
          var flk2 = (L2.flicker && !still) ? (0.88 + 0.12 * Math.sin(this.t * 9.2 + lj * 1.7)) : 1;
          var lx2 = L2.x * W, ly2 = L2.y * H, rb2 = (L2.bright / 5) * cellPx * flk2;
          var gg = ctx.createRadialGradient(lx2, ly2, 0, lx2, ly2, Math.max(1, rb2));
          gg.addColorStop(0, 'rgba(' + rgb + ',' + (0.24 * flk2).toFixed(3) + ')');
          gg.addColorStop(0.7, 'rgba(' + rgb + ',' + (0.09 * flk2).toFixed(3) + ')');
          gg.addColorStop(1, 'rgba(' + rgb + ',0)');
          ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(lx2, ly2, rb2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = T[0] + T[1] + ')'; ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'source-over';
        var vg = ctx.createRadialGradient(W / 2, H / 2, U * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
        vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(5,5,20,' + T[2] + ')');
        ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
        if (f.tint === 'torchlight') {   // warm glow in the middle, like torchlight on the table
          var tg = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, U * 0.6);
          tg.addColorStop(0, 'rgba(255,170,70,0.16)'); tg.addColorStop(1, 'rgba(255,170,70,0)');
          ctx.fillStyle = tg; ctx.fillRect(0, 0, W, H);
        }
        if (f.tint === 'arctic') { ctx.fillStyle = 'rgba(190,220,255,0.08)'; ctx.fillRect(0, 0, W, H); }
        ctx.restore();
      }
    } else if (lights) {
      // Daylight mode: draw subtle warm bright & dim light rings so DM/table can read exact radii
      ctx.save();
      for (var lk = 0; lk < lights.length; lk++) {
        var L3 = lights[lk], rgb3 = L3.rgb || '255,190,90';
        var lx3 = L3.x * W, ly3 = L3.y * H;
        var rb3 = (L3.bright / 5) * cellPx, rd3 = (L3.dim / 5) * cellPx;
        var dg = ctx.createRadialGradient(lx3, ly3, 0, lx3, ly3, Math.max(1, rb3));
        dg.addColorStop(0, 'rgba(' + rgb3 + ',0.16)');
        dg.addColorStop(1, 'rgba(' + rgb3 + ',0)');
        ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(lx3, ly3, rb3, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(' + rgb3 + ',0.55)'; ctx.lineWidth = 1.5; ctx.setLineDash([]);
        ctx.beginPath(); ctx.arc(lx3, ly3, rb3, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(' + rgb3 + ',0.35)'; ctx.lineWidth = 1.2; ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.arc(lx3, ly3, rd3, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }
    if (w.mist) {
      for (var m = 0; m < w.mist.length; m++) {
        var mi = w.mist[m];
        mi.x += mi.v * dt; if (mi.x > 1.5) mi.x -= 2; if (mi.x < -0.5) mi.x += 2;
        var mx = mi.x * W, my = mi.y * H + Math.sin(this.t * 0.3 + m) * U * 0.01, ms = mi.s * U;
        ctx.save(); ctx.translate(mx, my); ctx.scale(1.8, 0.55);
        softDot(ctx, 0, 0, ms, 'rgba(225,232,238,' + (0.34 * mi.a).toFixed(3) + ')');
        ctx.restore();
      }
    }
    if (w.snow) {
      var blz = f.snow === 'blizzard';
      ctx.save();
      for (var i = 0; i < w.snow.length; i++) {
        var s = w.snow[i];
        s.y += s.v * dt; s.ph += dt * 1.5;
        if (blz) s.x += s.v * 0.9 * dt;
        if (s.y > 1.03) { s.y -= 1.06; s.x = Math.random(); }
        if (s.x > 1.03) s.x -= 1.06;
        var sx = (s.x + Math.sin(s.ph) * s.sw) * W, sy = s.y * H;
        if (blz) {
          ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = Math.max(1, s.r * 0.8 * sc); ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - s.v * 0.9 * 0.06 * W, sy - s.v * 0.06 * H); ctx.stroke();
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.88)';
          ctx.beginPath(); ctx.arc(sx, sy, s.r * sc, 0, Math.PI * 2); ctx.fill();
        }
      }
      if (blz) { ctx.fillStyle = 'rgba(235,242,250,0.10)'; ctx.fillRect(0, 0, W, H); }
      ctx.restore();
    }
    if (w.rain) {
      var storm = f.rain === 'storm';
      ctx.save();
      ctx.strokeStyle = storm ? 'rgba(200,215,235,0.6)' : 'rgba(190,210,235,0.5)'; ctx.lineWidth = Math.max(1, sc * (storm ? 1.2 : 1));
      ctx.beginPath();
      for (var r = 0; r < w.rain.length; r++) {
        var d = w.rain[r];
        d.y += d.v * dt; d.x -= d.v * 0.22 * dt;
        if (d.y > 1.05) { d.y -= 1.1; d.x = Math.random() * 1.1; }
        if (d.x < -0.05) d.x += 1.1;
        var rx = d.x * W, ry = d.y * H, len = d.l * H;
        ctx.moveTo(rx, ry); ctx.lineTo(rx + len * 0.22, ry - len);
      }
      ctx.stroke();
      if (storm) { ctx.fillStyle = 'rgba(30,40,60,0.10)'; ctx.fillRect(0, 0, W, H); }
      ctx.restore();
      if (storm && !still) {
        this.nextFlash -= dt;
        if (this.nextFlash <= 0) { this.flash = 1; this.nextFlash = rnd(6, 14); this.flashes++; }
        if (this.flash > 0) {
          var fa = this.flash > 0.8 ? (1 - this.flash) * 2.2 : this.flash * 0.55;   // quick rise, soft fade
          ctx.fillStyle = 'rgba(235,240,255,' + Math.min(0.45, fa).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
          this.flash -= dt * 1.6;
        }
      }
    }
    if (w.emb) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (var e = 0; e < w.emb.length; e++) {
        var em = w.emb[e];
        em.y -= em.v * dt; em.ph += dt * 2;
        if (em.y < -0.03) { em.y += 1.06; em.x = Math.random(); }
        var ex = (em.x + Math.sin(em.ph) * em.sw) * W, ey = em.y * H;
        var flick = 0.55 + 0.45 * Math.sin(em.ph * 2.3);
        softDot(ctx, ex, ey, em.r * 3.2 * sc, 'rgba(255,120,30,' + (0.35 * flick).toFixed(3) + ')');
        ctx.fillStyle = 'rgba(255,200,110,' + (0.9 * flick).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(ex, ey, em.r * sc * 0.8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    if (w.ff) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (var q = 0; q < w.ff.length; q++) {
        var ff = w.ff[q];
        ff.ph += dt * ff.sp;
        var fx0 = ff.x + Math.sin(ff.ph * 0.37 + ff.a1) * 0.08 + Math.sin(ff.ph * 0.11 + ff.a2) * 0.05;
        var fy0 = ff.y + Math.cos(ff.ph * 0.29 + ff.a2) * 0.06 + Math.sin(ff.ph * 0.17 + ff.a1) * 0.04;
        var glow = still ? 0.8 : Math.max(0, Math.sin(ff.ph * 1.3 + ff.a1)); glow = glow * glow;
        if (glow < 0.03) continue;
        var gx = fx0 * W, gy = fy0 * H;
        softDot(ctx, gx, gy, ff.r * 5 * sc, 'rgba(230,220,90,' + (0.45 * glow).toFixed(3) + ')');
        ctx.fillStyle = 'rgba(255,250,190,' + (0.95 * glow).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(gx, gy, ff.r * sc * 0.7, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  };

  /* ======================= v51: map ping =======================
     A pulsing multi-ring marker with a short label, fading out over ~2.5 s. Own overlay canvas
     (pointer-events:none), independent of the weather overlay. Coordinates are normalized 0..1. */
  var PING_MS = 2500;
  var pings = [];   // { canvas, ov, list: [{x,y,label,color,t0}] }
  var praf = 0;
  function pingView(canvas, create) {
    for (var i = 0; i < pings.length; i++) if (pings[i].canvas === canvas) return pings[i];
    if (!create || !canvas || !canvas.parentNode) return null;
    var parent = canvas.parentNode;
    if (getComputedStyle(parent).position === 'static') parent.style.position = 'relative';
    var o = document.createElement('canvas');
    o.className = 'pingoverlay'; o.setAttribute('aria-hidden', 'true'); o.setAttribute('data-for', canvas.id);
    parent.appendChild(o);
    var v = { canvas: canvas, ov: o, list: [], cw: 0, ch: 0 };
    pings.push(v);
    return v;
  }
  function pingSync(v) {
    var c = v.canvas, o = v.ov, w = c.clientWidth, h = c.clientHeight;
    if (!w || !h) return false;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (v.cw !== w || v.ch !== h || o.width !== Math.round(w * dpr)) {
      v.cw = w; v.ch = h; o.width = Math.round(w * dpr); o.height = Math.round(h * dpr);
      o.style.width = w + 'px'; o.style.height = h + 'px';
    }
    o.style.left = c.offsetLeft + 'px'; o.style.top = c.offsetTop + 'px';
    if (o.style.transform !== (c.hasAttribute('data-view') ? c.style.transform : '') && (c.hasAttribute('data-view') || o.hasAttribute('data-zoomed'))) zoomOverlay(c, o);
    o.hidden = !!c.hidden;
    return !c.hidden;
  }
  function zoomOverlay(c, o) {   // v96: overlays created after zooming follow the map
    var tr = c.hasAttribute('data-view') ? c.style.transform : '';
    o.style.transform = tr; o.style.transformOrigin = tr ? 'center center' : '';
    if (tr) o.setAttribute('data-zoomed', '1'); else o.removeAttribute('data-zoomed');
  }
  function pingFrame() {
    praf = 0;
    var now = performance.now(), alive = false, still = reduced();
    pings = pings.filter(function (v) {
      if (!v.ov.isConnected || !v.canvas.isConnected) { if (v.ov.isConnected) v.ov.remove(); return false; }
      v.list = v.list.filter(function (p) { return now - p.t0 < PING_MS; });
      var vis = pingSync(v);
      var ctx = v.ov.getContext('2d');
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, v.ov.width, v.ov.height);
      if (vis && v.list.length) {
        var dpr = v.ov.width / (v.cw || 1);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        var U = Math.min(v.cw, v.ch), R = Math.max(26, Math.min(70, U * 0.11));
        v.list.forEach(function (p) {
          var a = (now - p.t0) / PING_MS, fade = a < 0.7 ? 1 : 1 - (a - 0.7) / 0.3;
          var x = p.x * v.cw, y = p.y * v.ch, col = p.color || '255,196,64';
          ctx.save();
          softDot(ctx, x, y, R * 0.45, 'rgba(' + col + ',' + (0.55 * fade).toFixed(3) + ')');
          for (var k = 0; k < 3; k++) {
            var ph = still ? 0.4 + k * 0.25 : (a * 2.2 + k / 3) % 1;
            var rr = R * (0.18 + 0.82 * ph);
            ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2);
            ctx.lineWidth = Math.max(2, R * 0.07) * (1 - ph * 0.5);
            ctx.strokeStyle = 'rgba(' + col + ',' + ((1 - ph * 0.8) * fade).toFixed(3) + ')';
            ctx.stroke();
            ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2);
            ctx.lineWidth = Math.max(1, R * 0.025);
            ctx.strokeStyle = 'rgba(255,255,255,' + ((1 - ph * 0.7) * fade * 0.8).toFixed(3) + ')';
            ctx.stroke();
          }
          ctx.beginPath(); ctx.arc(x, y, Math.max(3, R * 0.09), 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,255,255,' + fade.toFixed(3) + ')'; ctx.fill();
          if (p.label) {
            var fs = Math.max(11, Math.min(16, U * 0.035));
            ctx.font = '700 ' + fs + 'px system-ui, -apple-system, "Segoe UI", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            var tw = ctx.measureText(p.label).width, bw = tw + fs, bh = fs * 1.6;
            var ly = y - R * 0.75 - bh / 2; if (ly - bh / 2 < 2) ly = y + R * 0.75 + bh / 2;
            var lx = Math.max(bw / 2 + 2, Math.min(v.cw - bw / 2 - 2, x));
            ctx.globalAlpha = fade;
            ctx.fillStyle = 'rgba(20,14,8,0.82)';
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(lx - bw / 2, ly - bh / 2, bw, bh, bh / 2); else ctx.rect(lx - bw / 2, ly - bh / 2, bw, bh);
            ctx.fill();
            ctx.fillStyle = '#ffe6a3'; ctx.fillText(p.label, lx, ly + 0.5);
          }
          ctx.restore();
        });
      }
      v.ov.setAttribute('data-pings', JSON.stringify(v.list.map(function (p) { return { x: p.x, y: p.y, label: p.label }; })));
      if (v.list.length) alive = true;
      return true;
    });
    if (alive && !document.hidden) praf = requestAnimationFrame(pingFrame);
  }
  function ping(canvas, x, y, label, color) {
    x = Number(x); y = Number(y);
    if (!canvas || !isFinite(x) || !isFinite(y)) return;
    var v = pingView(canvas, true); if (!v) return;
    v.list.push({ x: Math.max(0, Math.min(1, x)), y: Math.max(0, Math.min(1, y)), label: String(label || '').slice(0, 24), color: color || '', t0: performance.now() });
    if (v.list.length > 12) v.list.shift();
    // paint right away (also schedules the animation while pings are alive)
    if (praf) { cancelAnimationFrame(praf); praf = 0; }
    pingFrame();
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && !praf && pings.some(function (v) { return v.list.length; })) praf = requestAnimationFrame(pingFrame); });
  function pingDetach(canvas) {
    pings = pings.filter(function (v) { if (v.canvas === canvas) { v.ov.remove(); return false; } return true; });
  }
  function activePings(canvas) {
    var v = pingView(canvas, false), now = performance.now();
    return v ? v.list.filter(function (p) { return now - p.t0 < PING_MS; }).map(function (p) { return { x: p.x, y: p.y, label: p.label }; }) : [];
  }

  window.CSFx = { clean: cleanFx, anyOn: anyOn, forClient: forClient, attach: attach, detach: detach, reduced: reduced,
    cleanWx: cleanWx, wxOn: function (fx) { return wxOn(cleanFx(fx)); }, WX: WX,
    ping: ping, pingDetach: pingDetach, activePings: activePings, PING_MS: PING_MS,
    _views: function () { return views.length; },
    __birds: function () { return views.some(function (v) { return v.birds.some(function (b) { return b.x > 0.2 && b.x < 0.8; }); }); },
    __dragons: function () { return views.reduce(function (n, v) { return n + v.dragons.length; }, 0); },
    __placeDragons: function (list) { views.forEach(function (v) { if (!v.fx || !v.fx.dragons) return; v.dragons = (list || []).map(function (d) { return { x: d.x, y: d.y, vx: d.vx == null ? 0.08 : d.vx, vy: d.vy == null ? 0.02 : d.vy, style: d.style || 'red', ph: d.ph == null ? 0.4 : d.ph, glidePh: d.glidePh == null ? 0.2 : d.glidePh, scale: d.scale == null ? 1.35 : d.scale }; }); v.nextDragon = 999; v.frame(0); }); },
    __spawnDragon: function (color) { views.forEach(function (v) { if (v.fx && v.fx.dragons) { v.spawnDragon(color || 'red'); v.frame(0); } }); return views.reduce(function (n, v) { return n + v.dragons.length; }, 0); } };
})();
