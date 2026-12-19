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
    return o;
  }
  function clampOp(v) { v = Number(v); if (!isFinite(v)) return 0.35; return Math.max(0.1, Math.min(0.7, Math.round(v * 100) / 100)); }
  function anyOn(fx) { fx = cleanFx(fx); return fx.clouds.on || fx.birds.on || wxOn(fx); }
  /* what a client may see: the table display always gets what is on; players only if "players' maps too" */
  function forClient(fx, isDisplay) {
    fx = cleanFx(fx);
    return {
      clouds: { on: fx.clouds.on && (isDisplay || fx.clouds.where === 'players'), count: fx.clouds.count, opacity: fx.clouds.opacity },
      birds: { on: fx.birds.on && (isDisplay || fx.birds.where === 'players'), freq: fx.birds.freq },
      snow: fx.snow, rain: fx.rain, embers: fx.embers, tint: fx.tint, mist: fx.mist   // v51: weather shows on the table display and players' maps alike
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
    if (wxOn(this.fx)) this.drawWx(ctx, W, H, dt, still);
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
    this.ov.setAttribute('data-fx', JSON.stringify({ clouds: this.fx.clouds.on ? this.clouds.length : 0, opacity: this.fx.clouds.opacity, birds: this.fx.birds.on && !still, flying: this.birds.length, visits: this.visits, still: still,
      snow: this.fx.snow, rain: this.fx.rain, mist: !!this.fx.mist, embers: this.fx.embers, tint: this.fx.tint, flashes: this.flashes }));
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

  /* attach/update the overlay for a map canvas. fx: settings for this viewer (already filtered), or null/off to remove. */
  function attach(canvas, fx) {
    if (!canvas || !canvas.parentNode) return;
    var parent = canvas.parentNode;
    var v = null;
    for (var i = 0; i < views.length; i++) if (views[i].canvas === canvas) v = views[i];
    fx = fx ? cleanFx(fx) : null;
    if (!fx || !(fx.clouds.on || fx.birds.on || wxOn(fx))) {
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
    if (TINTS[f.tint]) {
      var T = TINTS[f.tint];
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
    o.hidden = !!c.hidden;
    return !c.hidden;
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
    __birds: function () { return views.some(function (v) { return v.birds.some(function (b) { return b.x > 0.2 && b.x < 0.8; }); }); } };
})();
