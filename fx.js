/* v41: optional map add-ons, drifting clouds and birds. Visual only: drawn on a separate overlay
   canvas with pointer-events:none, so taps, drags and fog painting go to the map underneath.
   Artwork is drawn in code (no images). Uses requestAnimationFrame, pauses while the page is hidden,
   and respects prefers-reduced-motion (static clouds, no birds). */
(function () {
  'use strict';
  var COUNT = { few: 3, some: 6, lots: 10 };
  var GAP = { rarely: [70, 140], sometimes: [35, 75], often: [14, 32] };   // seconds between bird visits
  function cleanFx(f) {
    f = f && typeof f === 'object' ? f : {};
    var c = f.clouds && typeof f.clouds === 'object' ? f.clouds : {};
    var b = f.birds && typeof f.birds === 'object' ? f.birds : {};
    return {
      clouds: { on: c.on === true, count: COUNT[c.count] ? c.count : 'some', opacity: clampOp(c.opacity), where: c.where === 'players' ? 'players' : 'display' },
      birds: { on: b.on === true, freq: GAP[b.freq] ? b.freq : 'sometimes', where: b.where === 'players' ? 'players' : 'display' }
    };
  }
  function clampOp(v) { v = Number(v); if (!isFinite(v)) return 0.35; return Math.max(0.1, Math.min(0.7, Math.round(v * 100) / 100)); }
  function anyOn(fx) { fx = cleanFx(fx); return fx.clouds.on || fx.birds.on; }
  /* what a client may see: the table display always gets what is on; players only if "players' maps too" */
  function forClient(fx, isDisplay) {
    fx = cleanFx(fx);
    return {
      clouds: { on: fx.clouds.on && (isDisplay || fx.clouds.where === 'players'), count: fx.clouds.count, opacity: fx.clouds.opacity },
      birds: { on: fx.birds.on && (isDisplay || fx.birds.where === 'players'), freq: fx.birds.freq }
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
    this.ov.setAttribute('data-fx', JSON.stringify({ clouds: this.fx.clouds.on ? this.clouds.length : 0, opacity: this.fx.clouds.opacity, birds: this.fx.birds.on && !still, flying: this.birds.length, visits: this.visits, still: still }));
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
    if (!fx || !(fx.clouds.on || fx.birds.on)) {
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

  window.CSFx = { clean: cleanFx, anyOn: anyOn, forClient: forClient, attach: attach, detach: detach, reduced: reduced,
    _views: function () { return views.length; },
    __birds: function () { return views.some(function (v) { return v.birds.some(function (b) { return b.x > 0.2 && b.x < 0.8; }); }); } };
})();
