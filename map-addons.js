/* v63: 8 optional map add-ons (Spell templates AoE, Distance ruler, Torch & light auras,
   Map pins & party tracker, Freehand drawing & routes, Token status icons, Lingering ground hazards,
   and Flying dragons renderer). Visual & helper module shared by DM map, Table display, and Players' map. */
(function () {
  'use strict';

  /* ==================== 1. SPELL TEMPLATES (AoE) ==================== */
  var AOE_SHAPES = [
    ['circle', 'Circle'],
    ['cone', 'Cone'],
    ['line', 'Line'],
    ['cube', 'Cube']
  ];
  var AOE_SIZES = [10, 15, 20, 30, 40, 60];
  var AOE_COLORS = {
    fire:    { label: 'Fire',    fill: 'rgba(255, 92, 24, 0.28)',  stroke: 'rgba(255, 160, 64, 0.92)',  ink: '#ffd59e' },
    ice:     { label: 'Ice',     fill: 'rgba(80, 195, 255, 0.26)', stroke: 'rgba(165, 232, 255, 0.92)', ink: '#e0f7ff' },
    arcane:  { label: 'Arcane',  fill: 'rgba(168, 85, 247, 0.28)', stroke: 'rgba(216, 160, 255, 0.92)', ink: '#f0dbff' },
    poison:  { label: 'Poison',  fill: 'rgba(74, 210, 82, 0.26)',  stroke: 'rgba(148, 245, 140, 0.92)', ink: '#d6ffd6' },
    radiant: { label: 'Radiant', fill: 'rgba(255, 218, 82, 0.28)', stroke: 'rgba(255, 244, 168, 0.94)', ink: '#fff6c4' }
  };

  function cleanAoe(list) {
    if (!Array.isArray(list)) return [];
    return list.slice(0, 40).map(function (a, i) {
      if (!a || typeof a !== 'object') return null;
      var x = Number(a.x), y = Number(a.y);
      if (!isFinite(x) || !isFinite(y)) return null;
      var sh = a.shape === 'cone' || a.shape === 'line' || a.shape === 'cube' ? a.shape : 'circle';
      var ft = AOE_SIZES.indexOf(Number(a.ft)) >= 0 ? Number(a.ft) : 20;
      var col = AOE_COLORS[a.color] ? a.color : 'fire';
      var ang = isFinite(Number(a.angle)) ? Number(a.angle) : 0;
      return {
        id: typeof a.id === 'string' && a.id ? a.id.slice(0, 32) : ('aoe-' + i),
        shape: sh, ft: ft, color: col,
        x: Math.max(0, Math.min(1, x)), y: Math.max(0, Math.min(1, y)),
        angle: Math.round(ang * 1000) / 1000
      };
    }).filter(Boolean);
  }

  function drawAoeItem(ctx, a, W, H, cols, preview) {
    var col = AOE_COLORS[a.color] || AOE_COLORS.fire;
    var cell = W / Math.max(2, cols || 20);
    var dist = (a.ft / 5) * cell;
    var x = a.x * W, y = a.y * H;
    var lw = Math.max(2, W / 420);
    ctx.save();
    if (preview) ctx.globalAlpha = 0.85;
    ctx.fillStyle = col.fill;
    ctx.strokeStyle = col.stroke;
    ctx.lineWidth = lw;
    ctx.setLineDash([lw * 3.2, lw * 2]);
    var lx = x, ly = y;
    if (a.shape === 'circle') {
      ctx.beginPath(); ctx.arc(x, y, dist, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(x, y, Math.max(2.5, lw * 1.3), 0, Math.PI * 2);
      ctx.fillStyle = col.stroke; ctx.fill();
      ly = y - dist * 0.25;
    } else if (a.shape === 'cube') {
      ctx.beginPath(); ctx.rect(x - dist / 2, y - dist / 2, dist, dist); ctx.fill(); ctx.stroke();
    } else if (a.shape === 'cone') {
      // 5e cone: width at distance d equals d -> half-angle = atan(0.5) ≈ 26.565 deg
      var half = Math.atan(0.5);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.arc(x, y, dist, a.angle - half, a.angle + half);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      lx = x + Math.cos(a.angle) * dist * 0.58;
      ly = y + Math.sin(a.angle) * dist * 0.58;
    } else if (a.shape === 'line') {
      var hw = cell * 0.5;
      ctx.save(); ctx.translate(x, y); ctx.rotate(a.angle);
      ctx.beginPath(); ctx.rect(0, -hw, dist, hw * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
      lx = x + Math.cos(a.angle) * dist * 0.5;
      ly = y + Math.sin(a.angle) * dist * 0.5;
    }
    ctx.setLineDash([]);
    var fs = Math.max(11, Math.min(18, Math.round(cell * 0.42)));
    var txt = a.ft + ' ft';
    ctx.font = '700 ' + fs + 'px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var tw = ctx.measureText(txt).width, bw = tw + fs * 0.85, bh = fs * 1.45;
    lx = Math.max(bw / 2 + 4, Math.min(W - bw / 2 - 4, lx));
    ly = Math.max(bh / 2 + 4, Math.min(H - bh / 2 - 4, ly));
    ctx.fillStyle = 'rgba(18, 12, 8, 0.78)';
    roundPill(ctx, lx - bw / 2, ly - bh / 2, bw, bh, bh / 2); ctx.fill();
    ctx.fillStyle = col.ink;
    ctx.fillText(txt, lx, ly + 0.5);
    ctx.restore();
  }

  function drawAoe(ctx, list, W, H, cols, preview) {
    if (Array.isArray(list)) {
      for (var i = 0; i < list.length; i++) drawAoeItem(ctx, list[i], W, H, cols, false);
    }
    if (preview) drawAoeItem(ctx, preview, W, H, cols, true);
  }

  /* ==================== 2. DISTANCE RULER ==================== */
  function measureDist(x0, y0, x1, y1, cols, W, H) {
    cols = Math.max(2, cols || 20);
    var ar = (H && W) ? (H / W) : 0.75;
    var dxSq = (x1 - x0) * cols;
    var dySq = (y1 - y0) * cols * ar;
    var sqRaw = Math.hypot(dxSq, dySq);
    var sq = Math.round(sqRaw * 2) / 2;
    var ft = Math.round(sqRaw * 5);
    // snap to nearest 5 ft when >= 3 ft so it matches D&D 5ft grid cleanly
    var ft5 = Math.max(0, Math.round(sqRaw) * 5);
    var sqInt = Math.round(sqRaw);
    return {
      sq: sqInt,
      sqExact: sq,
      ft: ft5,
      ftExact: ft,
      label: ft5 + ' ft (' + sqInt + ' sq)'
    };
  }

  function drawRuler(ctx, r, W, H, cols) {
    if (!r) return;
    var x0 = r.x0 * W, y0 = r.y0 * H, x1 = r.x1 * W, y1 = r.y1 * H;
    var m = measureDist(r.x0, r.y0, r.x1, r.y1, cols, W, H);
    var lw = Math.max(2.5, W / 360);
    ctx.save();
    // outer dark halo + bright golden line
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(15, 10, 5, 0.75)';
    ctx.lineWidth = lw * 2.2;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = '#ffd54f';
    ctx.lineWidth = lw;
    ctx.setLineDash([lw * 3, lw * 2]);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.setLineDash([]);
    // end dots
    [ [x0, y0], [x1, y1] ].forEach(function (pt) {
      ctx.beginPath(); ctx.arc(pt[0], pt[1], lw * 2.1, 0, Math.PI * 2);
      ctx.fillStyle = '#1b140d'; ctx.fill();
      ctx.beginPath(); ctx.arc(pt[0], pt[1], lw * 1.4, 0, Math.PI * 2);
      ctx.fillStyle = '#ffe082'; ctx.fill();
    });
    // midpoint pill
    var mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    var fs = Math.max(12, Math.min(20, Math.round(W / 44)));
    ctx.font = '700 ' + fs + 'px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var tw = ctx.measureText(m.label).width, bw = tw + fs * 1.1, bh = fs * 1.65;
    var lx = Math.max(bw / 2 + 6, Math.min(W - bw / 2 - 6, mx));
    var ly = my - bh * 0.85;
    if (ly - bh / 2 < 6) ly = my + bh * 0.85;
    ctx.fillStyle = 'rgba(18, 12, 6, 0.9)';
    roundPill(ctx, lx - bw / 2, ly - bh / 2, bw, bh, bh / 2); ctx.fill();
    ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = Math.max(1.5, lw * 0.65); ctx.stroke();
    ctx.fillStyle = '#fff3c4';
    ctx.fillText(m.label, lx, ly + 0.5);
    ctx.restore();
    return m;
  }

  /* ==================== 3. TORCH & LIGHT AURAS ==================== */
  var LIGHT_PRESETS = {
    off:      { label: 'Light: Off',          bright: 0,  dim: 0,   rgb: '255,190,90',  flicker: false },
    torch:    { label: 'Torch (20/40 ft)',    bright: 20, dim: 40,  rgb: '255,168,68',  flicker: true  },
    lantern:  { label: 'Lantern (30/60 ft)',  bright: 30, dim: 60,  rgb: '255,205,112', flicker: true  },
    light:    { label: 'Light cantrip (20/40 ft)', bright: 20, dim: 40, rgb: '245,240,205', flicker: false },
    campfire: { label: 'Campfire (30/60 ft)', bright: 30, dim: 60,  rgb: '255,132,48',  flicker: true  },
    daylight: { label: 'Daylight (60/120 ft)', bright: 60, dim: 120, rgb: '255,248,220', flicker: false }
  };
  var LIGHT_ORDER = ['off', 'torch', 'lantern', 'light', 'campfire', 'daylight'];

  function cleanLight(k) {
    return typeof k === 'string' && LIGHT_PRESETS[k] && k !== 'off' ? k : '';
  }

  /* ==================== 4. MAP PINS & PARTY TRACKER ==================== */
  var PIN_KINDS = {
    party:  { label: 'Party',        color: '#d8382c', accent: '#ffd54f', glyph: '⚑' },
    town:   { label: 'Town / Quest', color: '#2b6cb0', accent: '#bee3f8', glyph: '★' },
    danger: { label: 'Danger',       color: '#9b2c2c', accent: '#feb2b2', glyph: '!' },
    note:   { label: 'Note',         color: '#4a5568', accent: '#edf2f7', glyph: '•' }
  };
  var PIN_ORDER = ['party', 'town', 'danger', 'note'];

  function cleanPins(list) {
    if (!Array.isArray(list)) return [];
    return list.slice(0, 80).map(function (p, i) {
      if (!p || typeof p !== 'object') return null;
      var x = Number(p.x), y = Number(p.y);
      if (!isFinite(x) || !isFinite(y)) return null;
      var k = PIN_KINDS[p.kind] ? p.kind : 'note';
      return {
        id: typeof p.id === 'string' && p.id ? p.id.slice(0, 32) : ('pin-' + i),
        kind: k,
        label: String(p.label || '').trim().slice(0, 36),
        x: Math.max(0.01, Math.min(0.99, x)),
        y: Math.max(0.01, Math.min(0.99, y)),
        dmOnly: p.dmOnly === true
      };
    }).filter(Boolean);
  }

  function drawPins(ctx, list, W, H, cols, isDm) {
    if (!Array.isArray(list) || !list.length) return;
    var base = Math.max(12, Math.min(26, Math.round(W / Math.max(24, (cols || 20) * 1.4))));
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      if (!isDm && p.dmOnly) continue;
      var def = PIN_KINDS[p.kind] || PIN_KINDS.note;
      var x = p.x * W, y = p.y * H;
      var r = base * 0.72;
      ctx.save();
      if (p.dmOnly) ctx.globalAlpha = 0.88;
      // drop shadow
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath(); ctx.ellipse(x, y + 1, r * 0.55, r * 0.25, 0, 0, Math.PI * 2); ctx.fill();
      // teardrop pin body pointing to (x, y)
      var cy = y - r * 1.65;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x - r * 0.85, y - r * 0.7, x - r, cy + r * 0.25, x - r, cy);
      ctx.arc(x, cy, r, Math.PI, 0, false);
      ctx.bezierCurveTo(x + r, cy + r * 0.25, x + r * 0.85, y - r * 0.7, x, y);
      ctx.closePath();
      ctx.fillStyle = def.color; ctx.fill();
      ctx.lineWidth = Math.max(1.5, r * 0.16);
      ctx.strokeStyle = p.dmOnly ? '#ffd54f' : '#ffffff';
      if (p.dmOnly) ctx.setLineDash([3, 2]);
      ctx.stroke();
      ctx.setLineDash([]);
      // inner glyph
      ctx.fillStyle = def.accent;
      ctx.font = '700 ' + Math.round(r * 1.15) + 'px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(def.glyph, x, cy + 0.5);
      // label pill
      var text = p.label || def.label;
      if (p.dmOnly && isDm) text = '🔒 ' + text;
      var fs = Math.max(10, Math.min(15, Math.round(base * 0.65)));
      ctx.font = '700 ' + fs + 'px system-ui, -apple-system, "Segoe UI", sans-serif';
      var tw = ctx.measureText(text).width, bw = tw + fs * 0.85, bh = fs * 1.45;
      var lx = Math.max(bw / 2 + 4, Math.min(W - bw / 2 - 4, x));
      var ly = cy - r - bh * 0.65;
      if (ly - bh / 2 < 4) ly = y + bh * 0.75;
      ctx.fillStyle = p.dmOnly ? 'rgba(42, 22, 54, 0.88)' : 'rgba(18, 12, 8, 0.84)';
      roundPill(ctx, lx - bw / 2, ly - bh / 2, bw, bh, bh * 0.35); ctx.fill();
      ctx.strokeStyle = p.dmOnly ? 'rgba(255, 213, 79, 0.75)' : 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = '#fff8ea';
      ctx.fillText(text, lx, ly + 0.5);
      ctx.restore();
    }
  }

  /* ==================== 5. FREEHAND DRAWING & ROUTES ==================== */
  var DRAW_COLORS = [
    ['Crimson',  '#d32f2f'],
    ['Gold',     '#f5b82e'],
    ['Ice Blue', '#4fc3f7'],
    ['Emerald',  '#43a047'],
    ['White',    '#ffffff'],
    ['Charcoal', '#262220']
  ];
  var DRAW_WIDTHS = { thin: 0.0028, medium: 0.0055, thick: 0.010 };

  function cleanStrokes(list) {
    if (!Array.isArray(list)) return [];
    return list.slice(0, 120).map(function (s, i) {
      if (!s || typeof s !== 'object' || !Array.isArray(s.pts) || s.pts.length < 2) return null;
      var pts = [];
      for (var j = 0; j < s.pts.length && j < 260; j++) {
        var pt = s.pts[j];
        if (Array.isArray(pt) && isFinite(Number(pt[0])) && isFinite(Number(pt[1]))) {
          pts.push([Math.round(Math.max(0, Math.min(1, Number(pt[0]))) * 10000) / 10000,
                    Math.round(Math.max(0, Math.min(1, Number(pt[1]))) * 10000) / 10000]);
        }
      }
      if (pts.length < 2) return null;
      var col = typeof s.color === 'string' && /^#[0-9a-f]{3,6}$/i.test(s.color) ? s.color : '#f5b82e';
      var w = DRAW_WIDTHS[s.width] ? s.width : 'medium';
      return { id: typeof s.id === 'string' && s.id ? s.id.slice(0, 32) : ('st-' + i), color: col, width: w, pts: pts };
    }).filter(Boolean);
  }

  function drawStrokeOne(ctx, s, W, H) {
    if (!s || !s.pts || s.pts.length < 2) return;
    var lw = Math.max(1.5, (DRAW_WIDTHS[s.width] || DRAW_WIDTHS.medium) * Math.min(W, H));
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = lw + 2;
    tracePts(ctx, s.pts, W, H); ctx.stroke();
    ctx.strokeStyle = s.color || '#f5b82e';
    ctx.lineWidth = lw;
    tracePts(ctx, s.pts, W, H); ctx.stroke();
    ctx.restore();
  }
  function tracePts(ctx, pts, W, H) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0] * W, pts[0][1] * H);
    for (var i = 1; i < pts.length - 1; i++) {
      var xc = (pts[i][0] + pts[i + 1][0]) * 0.5 * W;
      var yc = (pts[i][1] + pts[i + 1][1]) * 0.5 * H;
      ctx.quadraticCurveTo(pts[i][0] * W, pts[i][1] * H, xc, yc);
    }
    var last = pts[pts.length - 1];
    ctx.lineTo(last[0] * W, last[1] * H);
  }
  function drawStrokes(ctx, list, W, H, live) {
    if (Array.isArray(list)) {
      for (var i = 0; i < list.length; i++) drawStrokeOne(ctx, list[i], W, H);
    }
    if (live) drawStrokeOne(ctx, live, W, H);
  }

  /* ==================== 6. TOKEN STATUS ICONS ==================== */
  var STATUS_DEFS = {
    concentrating: { label: 'Concentrating', bg: '#2563eb', fg: '#ffffff', sym: 'C' },
    prone:         { label: 'Prone',         bg: '#d97706', fg: '#ffffff', sym: '↓' },
    bloodied:      { label: 'Bloodied',      bg: '#b91c1c', fg: '#ffffff', sym: '♥' },
    poisoned:      { label: 'Poisoned',      bg: '#15803d', fg: '#ffffff', sym: '☠' },
    blinded:       { label: 'Blinded',       bg: '#475569', fg: '#ffffff', sym: '◉' },
    incapacitated: { label: 'Incapacitated', bg: '#7e22ce', fg: '#ffffff', sym: '×' },
    invisible:     { label: 'Invisible',     bg: '#0891b2', fg: '#ffffff', sym: '◌' },
    stunned:       { label: 'Stunned',       bg: '#ca8a04', fg: '#ffffff', sym: '⚡' }
  };
  var STATUS_ORDER = ['concentrating', 'prone', 'bloodied', 'poisoned', 'blinded', 'incapacitated', 'invisible', 'stunned'];

  function cleanStatuses(list) {
    if (!Array.isArray(list)) return [];
    var out = [], seen = {};
    for (var i = 0; i < list.length; i++) {
      var k = String(list[i] || '');
      if (STATUS_DEFS[k] && !seen[k]) { seen[k] = 1; out.push(k); }
    }
    return out;
  }

  function drawTokenStatuses(ctx, statuses, x, topY, rBase, alpha) {
    var list = cleanStatuses(statuses);
    if (!list.length) return;
    var br = Math.max(6.5, Math.min(12, rBase * 0.34));
    var gap = br * 2.15;
    // Tuck neatly along the top-right / top edge of the token without covering the mini
    var n = Math.min(list.length, 4);
    var startX = x + rBase * 0.45 - (n - 1) * gap * 0.35;
    ctx.save();
    if (alpha != null) ctx.globalAlpha = alpha;
    for (var i = 0; i < list.length && i < 8; i++) {
      var row = Math.floor(i / 4), col = i % 4;
      var bx = startX + col * gap;
      var by = topY + row * gap;
      var d = STATUS_DEFS[list[i]];
      ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fillStyle = d.bg; ctx.fill();
      ctx.lineWidth = Math.max(1.2, br * 0.18);
      ctx.strokeStyle = '#ffffff'; ctx.stroke();
      ctx.fillStyle = d.fg;
      ctx.font = '800 ' + Math.round(br * 1.25) + 'px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(d.sym, bx, by + 0.5);
    }
    ctx.restore();
  }

  /* ==================== 7. LINGERING GROUND HAZARDS ==================== */
  var HAZARD_KINDS = {
    fire:     { label: 'Fire patch' },
    poison:   { label: 'Poison cloud' },
    ice:      { label: 'Ice slick' },
    arcane:   { label: 'Arcane circle' },
    darkness: { label: 'Darkness' }
  };
  var HAZARD_ORDER = ['fire', 'poison', 'ice', 'arcane', 'darkness'];
  var HAZARD_SIZES = [10, 15, 20, 30];

  function cleanHazards(list) {
    if (!Array.isArray(list)) return [];
    return list.slice(0, 30).map(function (h, i) {
      if (!h || typeof h !== 'object') return null;
      var x = Number(h.x), y = Number(h.y);
      if (!isFinite(x) || !isFinite(y)) return null;
      var k = HAZARD_KINDS[h.kind] ? h.kind : 'fire';
      var ft = HAZARD_SIZES.indexOf(Number(h.ft)) >= 0 ? Number(h.ft) : 15;
      return {
        id: typeof h.id === 'string' && h.id ? h.id.slice(0, 32) : ('haz-' + i),
        kind: k, ft: ft,
        x: Math.max(0, Math.min(1, x)), y: Math.max(0, Math.min(1, y))
      };
    }).filter(Boolean);
  }

  function drawHazards(ctx, list, W, H, cols, tSec) {
    if (!Array.isArray(list) || !list.length) return;
    var cell = W / Math.max(2, cols || 20);
    var t = tSec || 0;
    for (var i = 0; i < list.length; i++) {
      var h = list[i];
      var x = h.x * W, y = h.y * H, R = (h.ft / 5) * cell;
      ctx.save();
      if (h.kind === 'fire') {
        drawFirePatch(ctx, x, y, R, t, i);
      } else if (h.kind === 'poison') {
        var pg = ctx.createRadialGradient(x, y, 0, x, y, R);
        pg.addColorStop(0, 'rgba(84, 210, 62, 0.44)');
        pg.addColorStop(0.65, 'rgba(55, 155, 48, 0.32)');
        pg.addColorStop(1, 'rgba(30, 95, 28, 0)');
        ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
        for (var p = 0; p < 7; p++) {
          var pa = p * (Math.PI * 2 / 7) + t * 0.35;
          var px = x + Math.cos(pa) * R * 0.42, py = y + Math.sin(pa) * R * 0.42;
          var pr = R * (0.28 + 0.08 * Math.sin(t * 2.1 + p));
          var wg = ctx.createRadialGradient(px, py, 0, px, py, pr);
          wg.addColorStop(0, 'rgba(155, 255, 110, 0.32)'); wg.addColorStop(1, 'rgba(80, 200, 60, 0)');
          ctx.fillStyle = wg; ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
        }
      } else if (h.kind === 'ice') {
        var ig = ctx.createRadialGradient(x, y, R * 0.1, x, y, R);
        ig.addColorStop(0, 'rgba(195, 240, 255, 0.56)');
        ig.addColorStop(0.7, 'rgba(110, 205, 248, 0.38)');
        ig.addColorStop(1, 'rgba(80, 175, 235, 0)');
        ctx.fillStyle = ig; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
        // crystalline fracture lines & shimmer
        ctx.strokeStyle = 'rgba(235, 250, 255, 0.65)';
        ctx.lineWidth = Math.max(1, R * 0.025);
        for (var c = 0; c < 6; c++) {
          var ca = c * (Math.PI / 3) + 0.25;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ca) * R * 0.78, y + Math.sin(ca) * R * 0.78); ctx.stroke();
        }
        var sh = 0.4 + 0.45 * Math.sin(t * 2.6 + i);
        ctx.fillStyle = 'rgba(255, 255, 255, ' + sh.toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(x - R * 0.28, y - R * 0.22, R * 0.07, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(x + R * 0.32, y + R * 0.18, R * 0.055, 0, Math.PI * 2); ctx.fill();
      } else if (h.kind === 'arcane') {
        var ag = ctx.createRadialGradient(x, y, 0, x, y, R);
        ag.addColorStop(0, 'rgba(192, 132, 252, 0.34)');
        ag.addColorStop(0.75, 'rgba(126, 34, 206, 0.22)');
        ag.addColorStop(1, 'rgba(107, 33, 168, 0)');
        ctx.fillStyle = ag; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
        ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.28);
        ctx.strokeStyle = 'rgba(232, 196, 255, 0.82)';
        ctx.lineWidth = Math.max(1.5, R * 0.03);
        ctx.beginPath(); ctx.arc(0, 0, R * 0.86, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, R * 0.66, 0, Math.PI * 2); ctx.stroke();
        // inscribed 6-point star
        for (var s = 0; s < 2; s++) {
          ctx.beginPath();
          for (var k = 0; k < 3; k++) {
            var sa = (k * 2 * Math.PI / 3) + s * (Math.PI / 3);
            var sx = Math.cos(sa) * R * 0.66, sy = Math.sin(sa) * R * 0.66;
            if (k === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
          }
          ctx.closePath(); ctx.stroke();
        }
        ctx.restore();
      } else if (h.kind === 'darkness') {
        var dg = ctx.createRadialGradient(x, y, R * 0.15, x, y, R);
        dg.addColorStop(0, 'rgba(8, 6, 16, 0.88)');
        dg.addColorStop(0.72, 'rgba(16, 12, 30, 0.72)');
        dg.addColorStop(1, 'rgba(12, 10, 22, 0)');
        ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
        for (var d = 0; d < 5; d++) {
          var da = d * (Math.PI * 2 / 5) - t * 0.45;
          var dx = x + Math.cos(da) * R * 0.35, dy = y + Math.sin(da) * R * 0.35;
          ctx.strokeStyle = 'rgba(110, 80, 165, 0.32)';
          ctx.lineWidth = Math.max(1.5, R * 0.04);
          ctx.beginPath(); ctx.arc(dx, dy, R * 0.25, da, da + Math.PI * 0.9); ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  /* ==================== 8. FLYING DRAGONS (6 COLORS & STYLES) ==================== */
  var DRAGON_STYLES = {
    white: {
      name: 'White Dragon',
      body: '#e7f3fb', bodyMid: '#c5dff0', bodyDark: '#7eabc8', belly: '#ffffff',
      wing: '#d5ebf8', wingDeep: '#8eb9d6', wingEdge: '#6a9cbe', membrane: '#eaf6fd',
      horn: '#f4fbff', hornDark: '#b7d4e8', eye: '#5ad4ff', scale: '#ffffff',
      crest: 'jagged', tailTip: 'frost'
    },
    red: {
      name: 'Red Dragon',
      body: '#c4332a', bodyMid: '#a3221c', bodyDark: '#6a100e', belly: '#e8b04a',
      wing: '#b52a22', wingDeep: '#7a1612', wingEdge: '#4a0c0a', membrane: '#d4543a',
      horn: '#f0d080', hornDark: '#b88838', eye: '#ffe08a', scale: '#f0c060',
      crest: 'swept', tailTip: 'spade'
    },
    black: {
      name: 'Black Dragon',
      body: '#2c2e34', bodyMid: '#1c1e24', bodyDark: '#0c0d10', belly: '#4a5160',
      wing: '#1a3328', wingDeep: '#10241c', wingEdge: '#0a1812', membrane: '#2f6a48',
      horn: '#d5dbe4', hornDark: '#8d96a4', eye: '#7dffb0', scale: '#6a7380',
      crest: 'forward', tailTip: 'barbed'
    },
    blue: {
      name: 'Blue Dragon',
      body: '#2a62c4', bodyMid: '#1c4aa0', bodyDark: '#102e6e', belly: '#9fd0ff',
      wing: '#2f6fd0', wingDeep: '#1a4a9a', wingEdge: '#123878', membrane: '#6aa8f0',
      horn: '#e8f4ff', hornDark: '#9bb8d8', eye: '#d6f4ff', scale: '#b7dcff',
      crest: 'nasal', tailTip: 'bolt'
    },
    gold: {
      name: 'Gold Dragon',
      body: '#e0a824', bodyMid: '#c48a14', bodyDark: '#8a5c08', belly: '#ffe9a0',
      wing: '#ecc04a', wingDeep: '#c4921c', wingEdge: '#9a7010', membrane: '#f6dc78',
      horn: '#fff4c8', hornDark: '#d4b060', eye: '#fff6c0', scale: '#fff1b0',
      crest: 'whiskers', tailTip: 'sail'
    },
    green: {
      name: 'Green Dragon',
      body: '#2e8a46', bodyMid: '#1f6c34', bodyDark: '#114820', belly: '#b6e888',
      wing: '#348f4c', wingDeep: '#1c6230', wingEdge: '#124820', membrane: '#6cbc6a',
      horn: '#e4f4c4', hornDark: '#a8c888', eye: '#f2ffb0', scale: '#c8ee96',
      crest: 'fin', tailTip: 'barbed'
    }
  };
  var DRAGON_KEYS = ['white', 'red', 'black', 'blue', 'gold', 'green'];

  function hash01(n) {
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  /* v64: realistic top-down fire patch */
  function flameTongue(ctx, x, y, w, h, sway, alpha) {
    var tipX = x + sway, tipY = y - h;
    function path(sw, sh, lean) {
      var tx = x + sway * lean, ty = y - h * sh;
      ctx.beginPath();
      ctx.moveTo(x - w * sw, y);
      ctx.bezierCurveTo(x - w * sw * 1.05, y - h * sh * 0.42, tx - w * sw * 0.55, ty + h * sh * 0.28, tx, ty);
      ctx.bezierCurveTo(tx + w * sw * 0.35, ty + h * sh * 0.22, x + w * sw * 1.15, y - h * sh * 0.38, x + w * sw * 0.85, y);
      ctx.quadraticCurveTo(x, y + h * 0.05, x - w * sw, y);
      ctx.closePath();
    }
    ctx.save();
    ctx.globalAlpha = alpha;
    var g1 = ctx.createLinearGradient(x, y, tipX, tipY);
    g1.addColorStop(0, 'rgba(90, 12, 4, 0.15)');
    g1.addColorStop(0.25, 'rgba(190, 36, 6, 0.85)');
    g1.addColorStop(0.7, 'rgba(230, 70, 8, 0.55)');
    g1.addColorStop(1, 'rgba(255, 120, 20, 0)');
    path(1.05, 1, 1);
    ctx.fillStyle = g1; ctx.fill();

    var g2 = ctx.createLinearGradient(x, y, tipX, y - h * 0.78);
    g2.addColorStop(0, 'rgba(255, 110, 16, 0.2)');
    g2.addColorStop(0.35, 'rgba(255, 140, 24, 0.95)');
    g2.addColorStop(0.8, 'rgba(255, 190, 50, 0.45)');
    g2.addColorStop(1, 'rgba(255, 210, 80, 0)');
    path(0.62, 0.78, 0.85);
    ctx.fillStyle = g2; ctx.fill();

    var g3 = ctx.createLinearGradient(x, y, x + sway * 0.4, y - h * 0.48);
    g3.addColorStop(0, 'rgba(255, 230, 140, 0.95)');
    g3.addColorStop(0.55, 'rgba(255, 210, 80, 0.7)');
    g3.addColorStop(1, 'rgba(255, 240, 180, 0)');
    path(0.30, 0.48, 0.55);
    ctx.fillStyle = g3; ctx.fill();
    ctx.restore();
  }

  function smoothBlob(ctx, x, y, R, seed, sx, sy) {
    var n = 18, pts = [];
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2;
      var wob = 0.88 + 0.10 * Math.sin(a * 3 + seed) + 0.06 * Math.sin(a * 5 + seed * 1.7) + 0.035 * Math.sin(a * 8 + seed * 0.6);
      pts.push([x + Math.cos(a) * R * wob * sx, y + Math.sin(a) * R * wob * sy]);
    }
    ctx.beginPath();
    ctx.moveTo((pts[0][0] + pts[n - 1][0]) / 2, (pts[0][1] + pts[n - 1][1]) / 2);
    for (var j = 0; j < n; j++) {
      var p = pts[j], q = pts[(j + 1) % n];
      ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    }
    ctx.closePath();
  }

  function drawFirePatch(ctx, x, y, R, t, seed) {
    seed = (seed || 0) + 1;
    ctx.save();
    // soft irregular scorched ground
    smoothBlob(ctx, x, y, R * 1.02, seed, 1, 0.94);
    var ash = ctx.createRadialGradient(x, y, R * 0.1, x, y, R * 1.05);
    ash.addColorStop(0, 'rgba(36, 16, 10, 0.55)');
    ash.addColorStop(0.45, 'rgba(22, 14, 11, 0.78)');
    ash.addColorStop(0.78, 'rgba(14, 10, 8, 0.55)');
    ash.addColorStop(1, 'rgba(10, 8, 6, 0)');
    ctx.fillStyle = ash;
    ctx.fill();

    // ash flecks
    for (var af = 0; af < 22; af++) {
      var aa = hash01(seed * 3 + af) * Math.PI * 2;
      var ad = R * (0.62 + 0.34 * hash01(seed + af * 2.2));
      ctx.fillStyle = 'rgba(12, 9, 8, ' + (0.18 + 0.28 * hash01(af + seed)).toFixed(2) + ')';
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(aa) * ad, y + Math.sin(aa) * ad * 0.9, R * (0.03 + 0.04 * hash01(af)), R * 0.02, aa, 0, Math.PI * 2);
      ctx.fill();
    }

    // ember bed
    var pulse = 0.84 + 0.16 * Math.sin(t * 2.8 + seed);
    var bed = ctx.createRadialGradient(x, y + R * 0.04, 0, x, y, R * 0.7);
    bed.addColorStop(0, 'rgba(255, 176, 48, ' + (0.55 * pulse).toFixed(3) + ')');
    bed.addColorStop(0.32, 'rgba(214, 64, 12, ' + (0.62 * pulse).toFixed(3) + ')');
    bed.addColorStop(0.62, 'rgba(120, 24, 8, 0.55)');
    bed.addColorStop(1, 'rgba(40, 12, 6, 0)');
    ctx.fillStyle = bed;
    ctx.beginPath(); ctx.ellipse(x, y, R * 0.68, R * 0.62, 0, 0, Math.PI * 2); ctx.fill();

    // glowing coals
    for (var k = 0; k < 26; k++) {
      var ka = hash01(seed * 5 + k * 2.7) * Math.PI * 2;
      var kd = R * 0.52 * Math.sqrt(hash01(k * 3.3 + seed));
      var kg = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 4.4 + k * 1.1));
      var cr = R * (0.025 + 0.03 * hash01(k + 4));
      var cg = ctx.createRadialGradient(x + Math.cos(ka) * kd, y + Math.sin(ka) * kd * 0.86, 0, x + Math.cos(ka) * kd, y + Math.sin(ka) * kd * 0.86, cr * 2.2);
      cg.addColorStop(0, 'rgba(255, ' + Math.round(170 + 60 * kg) + ', 60, ' + (0.75 * kg).toFixed(2) + ')');
      cg.addColorStop(0.45, 'rgba(230, 70, 12, ' + (0.55 * kg).toFixed(2) + ')');
      cg.addColorStop(1, 'rgba(80, 16, 6, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.arc(x + Math.cos(ka) * kd, y + Math.sin(ka) * kd * 0.86, cr * 2.2, 0, Math.PI * 2); ctx.fill();
    }
    // short cracks
    ctx.lineCap = 'round';
    for (var c = 0; c < 10; c++) {
      var ca = hash01(seed + c * 4.1) * Math.PI * 2;
      var cd = R * (0.08 + 0.4 * hash01(seed * 2 + c * 1.9));
      var cx = x + Math.cos(ca) * cd, cy = y + Math.sin(ca) * cd * 0.88;
      var glow = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 3.8 + c));
      ctx.strokeStyle = 'rgba(255, ' + Math.round(110 + 70 * glow) + ', 28, ' + (0.35 + 0.3 * glow).toFixed(2) + ')';
      ctx.lineWidth = Math.max(1, R * 0.012);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ca + 1.1) * R * 0.09, cy + Math.sin(ca + 1.1) * R * 0.06);
      ctx.stroke();
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var bloom = ctx.createRadialGradient(x, y, 0, x, y, R * 0.85);
    bloom.addColorStop(0, 'rgba(255, 130, 28, ' + (0.28 * pulse).toFixed(3) + ')');
    bloom.addColorStop(0.5, 'rgba(255, 70, 8, ' + (0.12 * pulse).toFixed(3) + ')');
    bloom.addColorStop(1, 'rgba(255, 40, 0, 0)');
    ctx.fillStyle = bloom;
    ctx.beginPath(); ctx.arc(x, y, R * 0.85, 0, Math.PI * 2); ctx.fill();

    var flames = 16;
    var order = [];
    for (var f = 0; f < flames; f++) {
      var fa = hash01(seed * 2.4 + f * 6.1) * Math.PI * 2;
      var fd = R * 0.5 * Math.sqrt(hash01(seed + f * 3.7));
      order.push({ f: f, fx: x + Math.cos(fa) * fd, fy: y + Math.sin(fa) * fd * 0.78 + R * 0.06 });
    }
    order.sort(function (p, q) { return p.fy - q.fy; });
    for (var oi = 0; oi < order.length; oi++) {
      f = order[oi].f;
      var sway = Math.sin(t * 5.2 + f * 1.5) * R * 0.055 + Math.sin(t * 8.6 + f * 0.7) * R * 0.02;
      var flick = 0.74 + 0.26 * Math.sin(t * 7.4 + f * 1.9);
      var fh = R * (0.28 + 0.30 * hash01(f * 1.7 + seed)) * flick;
      var fw = R * (0.06 + 0.05 * hash01(f * 2.9 + seed));
      flameTongue(ctx, order[oi].fx, order[oi].fy, fw, fh, sway, 0.92);
    }

    for (var s = 0; s < 14; s++) {
      var life = (t * 0.42 + hash01(s * 5 + seed)) % 1;
      var sa = hash01(s * 8.3 + seed) * Math.PI * 2;
      var sx = x + Math.cos(sa) * R * (0.06 + life * 0.5) + Math.sin(t * 2.4 + s) * R * 0.025;
      var sy = y - life * R * 0.85 + Math.sin(sa) * R * 0.08;
      var saA = (1 - life) * 0.8;
      if (saA < 0.05) continue;
      ctx.fillStyle = 'rgba(255, ' + Math.round(180 + 50 * (1 - life)) + ', 70, ' + saA.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(sx, sy, Math.max(0.6, R * 0.012 * (1.2 - life)), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    for (var m = 0; m < 5; m++) {
      var ml = (t * 0.16 + m * 0.19) % 1;
      var mx = x + Math.sin(t * 0.55 + m * 1.3) * R * 0.18 + (m - 2) * R * 0.08;
      var my = y - R * (0.28 + ml * 0.9);
      var mr = R * (0.16 + ml * 0.28);
      var mg = ctx.createRadialGradient(mx, my, 0, mx, my, mr);
      mg.addColorStop(0, 'rgba(24, 20, 18, ' + (0.22 * (1 - ml)).toFixed(3) + ')');
      mg.addColorStop(1, 'rgba(24, 20, 18, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.ellipse(mx, my, mr * 1.2, mr * 0.75, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  /* Procedural top-down animated dragon renderer.
     (x, y): center in px; size: body/wingspan scale in px (small dragon monster size);
     heading: radians of travel; phase: animation time; glide: 0..1 (1 = gliding with wings wide);
     styleKey: one of DRAGON_KEYS; shadowOnly: boolean */
  function drawDragon(ctx, x, y, size, heading, phase, glide, styleKey, shadowOnly) {
    var st = DRAGON_STYLES[styleKey] || DRAGON_STYLES.red;
    var flapRaw = Math.sin(phase * 4.6);
    var flap = flapRaw * (1 - glide * 0.75);
    var ext = 1 + flap * 0.10;
    var sweep = flap * 0.06;
    var neckWave = Math.sin(phase * 3.2 + 0.6) * 0.08;
    var tailPhase = phase * 3.6;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(heading);
    if (shadowOnly) {
      ctx.fillStyle = 'rgba(10, 8, 16, 0.32)';
      ctx.strokeStyle = 'rgba(10, 8, 16, 0.28)';
      try { ctx.filter = 'blur(' + Math.max(1.4, size * 0.05).toFixed(1) + 'px)'; } catch (e) {}
    }

    function polyFill(fill) {
      if (shadowOnly) { ctx.fill(); return; }
      ctx.fillStyle = fill;
      ctx.fill();
    }

    // ----- tail: thick at hips, tapering, segmented -----
    var tailLen = size * (st.tailTip === 'sail' ? 1.55 : 1.38);
    var segs = 16;
    var spine = [];
    for (var i = 0; i <= segs; i++) {
      var u = i / segs;
      spine.push({
        x: -size * 0.34 - u * tailLen,
        y: Math.sin(tailPhase - u * 4.8) * size * (0.04 + u * 0.22),
        w: size * (0.145 * Math.pow(1 - u, 0.62) + 0.018),
        u: u
      });
    }
    ctx.beginPath();
    ctx.moveTo(spine[0].x, spine[0].y - spine[0].w);
    for (i = 1; i < spine.length; i++) {
      var pm = spine[i - 1], pc = spine[i];
      ctx.quadraticCurveTo(pm.x, pm.y - pm.w, (pm.x + pc.x) / 2, (pm.y + pc.y) / 2 - (pm.w + pc.w) / 2);
    }
    ctx.lineTo(spine[segs].x, spine[segs].y - spine[segs].w);
    for (i = segs; i >= 1; i--) {
      pm = spine[i]; pc = spine[i - 1];
      ctx.quadraticCurveTo(pm.x, pm.y + pm.w, (pm.x + pc.x) / 2, (pm.y + pc.y) / 2 + (pm.w + pc.w) / 2);
    }
    ctx.closePath();
    if (shadowOnly) ctx.fill();
    else {
      var tgr = ctx.createLinearGradient(spine[0].x, spine[0].y - size * 0.16, spine[0].x, spine[0].y + size * 0.16);
      tgr.addColorStop(0, st.bodyDark);
      tgr.addColorStop(0.42, st.body);
      tgr.addColorStop(0.62, st.bodyMid);
      tgr.addColorStop(1, st.bodyDark);
      ctx.fillStyle = tgr; ctx.fill();
      // scale chevrons
      ctx.save();
      ctx.clip();
      for (i = 1; i < segs; i++) {
        var sg = spine[i];
        ctx.strokeStyle = i % 2 ? st.scale : st.bodyDark;
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = Math.max(0.6, size * 0.012);
        ctx.beginPath();
        ctx.moveTo(sg.x + size * 0.03, sg.y - sg.w);
        ctx.lineTo(sg.x - size * 0.015, sg.y);
        ctx.lineTo(sg.x + size * 0.03, sg.y + sg.w);
        ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = st.belly;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = Math.max(0.7, size * 0.016);
      ctx.beginPath();
      ctx.moveTo(spine[0].x, spine[0].y);
      for (i = 1; i < spine.length; i++) ctx.lineTo(spine[i].x, spine[i].y);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    var tip = spine[segs], prev = spine[segs - 1];
    ctx.save();
    ctx.translate(tip.x, tip.y);
    ctx.rotate(Math.atan2(tip.y - prev.y, tip.x - prev.x));
    if (!shadowOnly) ctx.fillStyle = st.hornDark;
    ctx.beginPath();
    if (st.tailTip === 'sail') {
      ctx.moveTo(size * 0.04, 0);
      ctx.quadraticCurveTo(-size * 0.06, -size * 0.18, -size * 0.30, -size * 0.04);
      ctx.quadraticCurveTo(-size * 0.14, 0, -size * 0.30, size * 0.04);
      ctx.quadraticCurveTo(-size * 0.06, size * 0.18, size * 0.04, 0);
    } else if (st.tailTip === 'spade') {
      ctx.moveTo(size * 0.03, 0);
      ctx.quadraticCurveTo(-size * 0.04, -size * 0.11, -size * 0.16, -size * 0.02);
      ctx.lineTo(-size * 0.22, 0);
      ctx.lineTo(-size * 0.16, size * 0.02);
      ctx.quadraticCurveTo(-size * 0.04, size * 0.11, size * 0.03, 0);
    } else if (st.tailTip === 'frost') {
      ctx.moveTo(0, 0);
      ctx.lineTo(-size * 0.08, -size * 0.09);
      ctx.lineTo(-size * 0.05, -size * 0.02);
      ctx.lineTo(-size * 0.20, 0);
      ctx.lineTo(-size * 0.05, size * 0.02);
      ctx.lineTo(-size * 0.08, size * 0.09);
      ctx.closePath();
    } else if (st.tailTip === 'bolt') {
      ctx.moveTo(0, 0);
      ctx.lineTo(-size * 0.07, -size * 0.06);
      ctx.lineTo(-size * 0.04, 0);
      ctx.lineTo(-size * 0.16, -size * 0.03);
      ctx.lineTo(-size * 0.22, 0);
      ctx.lineTo(-size * 0.16, size * 0.03);
      ctx.lineTo(-size * 0.04, 0);
      ctx.lineTo(-size * 0.07, size * 0.06);
      ctx.closePath();
    } else {
      ctx.moveTo(size * 0.02, 0);
      ctx.lineTo(-size * 0.05, -size * 0.09);
      ctx.lineTo(-size * 0.03, -size * 0.02);
      ctx.lineTo(-size * 0.18, 0);
      ctx.lineTo(-size * 0.03, size * 0.02);
      ctx.lineTo(-size * 0.05, size * 0.09);
      ctx.closePath();
    }
    ctx.fill();
    ctx.restore();

    // ----- wings -----
    for (var side = -1; side <= 1; side += 2) {
      var shx = size * 0.10, shy = side * size * 0.14;
      var elx = size * (0.34 + sweep), ely = side * size * 0.62 * ext;
      var wrx = size * (0.22 + sweep), wry = side * size * 1.02 * ext;
      var tpx = -size * (0.16 - sweep * 0.4), tpy = side * size * 1.52 * ext;
      // trailing finger tips, well behind the leading edge so the wing is a broad bat wing
      var g1x = -size * 0.55, g1y = side * size * 1.28 * ext;
      var g2x = -size * 0.86, g2y = side * size * 0.96 * ext;
      var g3x = -size * 0.98, g3y = side * size * 0.58 * ext;
      var g4x = -size * 0.72, g4y = side * size * 0.30;
      var rtx = -size * 0.38, rty = side * size * 0.14;

      function wingPath() {
        ctx.beginPath();
        ctx.moveTo(shx, shy);
        ctx.bezierCurveTo(size * 0.28, side * size * 0.28, elx + size * 0.06, ely - side * size * 0.04, elx, ely);
        ctx.bezierCurveTo(elx + size * 0.02, (ely + wry) / 2, wrx + size * 0.08, (ely + wry) / 2, wrx, wry);
        ctx.bezierCurveTo(wrx - size * 0.02, (wry + tpy) / 2, tpx + size * 0.06, (wry + tpy) / 2, tpx, tpy);
        // scallops: curve inward toward the wrist between finger tips
        ctx.quadraticCurveTo((tpx + g1x) / 2 + size * 0.22, (tpy + g1y) / 2, g1x, g1y);
        ctx.quadraticCurveTo((g1x + g2x) / 2 + size * 0.24, (g1y + g2y) / 2, g2x, g2y);
        ctx.quadraticCurveTo((g2x + g3x) / 2 + size * 0.22, (g2y + g3y) / 2, g3x, g3y);
        ctx.quadraticCurveTo((g3x + g4x) / 2 + size * 0.16, (g3y + g4y) / 2, g4x, g4y);
        ctx.quadraticCurveTo((g4x + rtx) / 2 + size * 0.04, (g4y + rty) / 2, rtx, rty);
        ctx.quadraticCurveTo(-size * 0.08, side * size * 0.16, shx, shy);
        ctx.closePath();
      }
      wingPath();
      if (shadowOnly) {
        ctx.fill();
      } else {
        var wg = ctx.createLinearGradient(shx, shy, (tpx + g3x) / 2, (tpy + g3y) / 2);
        wg.addColorStop(0, st.bodyMid);
        wg.addColorStop(0.28, st.wing);
        wg.addColorStop(0.62, st.membrane);
        wg.addColorStop(1, st.wingDeep);
        ctx.fillStyle = wg;
        ctx.fill();

        // membrane panels, slightly different tone, clipped to wing
        ctx.save();
        wingPath();
        ctx.clip();
        var fingers = [[tpx, tpy], [g1x, g1y], [g2x, g2y], [g3x, g3y], [g4x, g4y]];
        for (var fi = 0; fi < fingers.length - 1; fi++) {
          ctx.beginPath();
          ctx.moveTo(wrx, wry);
          ctx.lineTo(fingers[fi][0], fingers[fi][1]);
          ctx.lineTo(fingers[fi + 1][0], fingers[fi + 1][1]);
          ctx.closePath();
          ctx.fillStyle = fi % 2 ? st.wing : st.membrane;
          ctx.globalAlpha = 0.28;
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        // underside shade on the upstroke
        if (flap < 0) {
          ctx.fillStyle = st.wingDeep;
          ctx.globalAlpha = 0.16 * (-flap);
          ctx.fillRect(-size * 1.2, -size * 2, size * 2.6, size * 4);
          ctx.globalAlpha = 1;
        }
        ctx.restore();

        wingPath();
        ctx.strokeStyle = st.wingEdge;
        ctx.lineWidth = Math.max(1, size * 0.018);
        ctx.stroke();

        // leading arm
        ctx.strokeStyle = st.bodyDark;
        ctx.lineWidth = Math.max(1.6, size * 0.038);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(shx, shy);
        ctx.quadraticCurveTo(size * 0.30, side * size * 0.34, elx, ely);
        ctx.quadraticCurveTo(size * 0.30 + sweep, side * size * 0.84 * ext, wrx, wry);
        ctx.quadraticCurveTo(wrx - size * 0.04, side * size * 1.24 * ext, tpx, tpy);
        ctx.stroke();
        ctx.strokeStyle = st.scale;
        ctx.globalAlpha = 0.4;
        ctx.lineWidth = Math.max(0.6, size * 0.012);
        ctx.beginPath();
        ctx.moveTo(shx, shy);
        ctx.quadraticCurveTo(size * 0.28, side * size * 0.34, elx, ely);
        ctx.stroke();
        ctx.globalAlpha = 1;

        // finger bones
        ctx.strokeStyle = st.bodyDark;
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = Math.max(0.9, size * 0.02);
        for (fi = 0; fi < fingers.length; fi++) {
          ctx.beginPath();
          ctx.moveTo(wrx, wry);
          ctx.quadraticCurveTo((wrx + fingers[fi][0]) / 2 + size * 0.02, (wry + fingers[fi][1]) / 2, fingers[fi][0], fingers[fi][1]);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        // fine veins
        ctx.strokeStyle = st.wingEdge;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = Math.max(0.5, size * 0.008);
        for (fi = 0; fi < fingers.length - 1; fi++) {
          var vx = (fingers[fi][0] + fingers[fi + 1][0]) / 2;
          var vy = (fingers[fi][1] + fingers[fi + 1][1]) / 2;
          ctx.beginPath();
          ctx.moveTo((wrx * 2 + vx) / 3, (wry * 2 + vy) / 3);
          ctx.lineTo(vx, vy);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // thumb claw
        ctx.fillStyle = st.horn;
        ctx.beginPath();
        ctx.moveTo(wrx + size * 0.01, wry);
        ctx.quadraticCurveTo(wrx + size * 0.12, wry - side * size * 0.01, wrx + size * 0.14, wry + side * size * 0.03);
        ctx.quadraticCurveTo(wrx + size * 0.06, wry + side * size * 0.04, wrx, wry + side * size * 0.02);
        ctx.closePath();
        ctx.fill();
      }
    }

    // ----- hind legs -----
    for (var hs = -1; hs <= 1; hs += 2) {
      ctx.beginPath();
      ctx.moveTo(-size * 0.08, hs * size * 0.12);
      ctx.bezierCurveTo(-size * 0.16, hs * size * 0.26, -size * 0.30, hs * size * 0.28, -size * 0.40, hs * size * 0.20);
      ctx.bezierCurveTo(-size * 0.30, hs * size * 0.18, -size * 0.20, hs * size * 0.16, -size * 0.12, hs * size * 0.10);
      ctx.closePath();
      if (shadowOnly) ctx.fill();
      else {
        ctx.fillStyle = st.bodyMid; ctx.fill();
        ctx.strokeStyle = st.bodyDark; ctx.lineWidth = Math.max(0.6, size * 0.012); ctx.stroke();
        ctx.strokeStyle = st.horn;
        ctx.lineWidth = Math.max(0.8, size * 0.016);
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-size * 0.39, hs * size * 0.20); ctx.lineTo(-size * 0.47, hs * size * 0.24); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-size * 0.38, hs * size * 0.19); ctx.lineTo(-size * 0.46, hs * size * 0.16); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-size * 0.37, hs * size * 0.21); ctx.lineTo(-size * 0.44, hs * size * 0.27); ctx.stroke();
      }
    }

    // ----- torso -----
    ctx.beginPath();
    ctx.moveTo(size * 0.34, 0);
    ctx.bezierCurveTo(size * 0.32, -size * 0.18, size * 0.10, -size * 0.24, -size * 0.08, -size * 0.20);
    ctx.bezierCurveTo(-size * 0.26, -size * 0.16, -size * 0.36, -size * 0.10, -size * 0.34, 0);
    ctx.bezierCurveTo(-size * 0.36, size * 0.10, -size * 0.26, size * 0.16, -size * 0.08, size * 0.20);
    ctx.bezierCurveTo(size * 0.10, size * 0.24, size * 0.32, size * 0.18, size * 0.34, 0);
    ctx.closePath();
    if (shadowOnly) ctx.fill();
    else {
      var bg = ctx.createRadialGradient(size * 0.02, -size * 0.05, size * 0.02, 0, 0, size * 0.40);
      bg.addColorStop(0, st.belly);
      bg.addColorStop(0.22, st.body);
      bg.addColorStop(0.7, st.bodyMid);
      bg.addColorStop(1, st.bodyDark);
      ctx.fillStyle = bg; ctx.fill();
      ctx.save();
      ctx.clip();
      // overlapping scale rows
      for (var row = -3; row <= 3; row++) {
        for (var col = -3; col <= 3; col++) {
          var scx = col * size * 0.09 + (row % 2) * size * 0.04;
          var scy = row * size * 0.055;
          ctx.beginPath();
          ctx.ellipse(scx, scy, size * 0.045, size * 0.028, 0, 0, Math.PI * 2);
          ctx.strokeStyle = st.bodyDark;
          ctx.globalAlpha = 0.22;
          ctx.lineWidth = Math.max(0.5, size * 0.008);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
      ctx.restore();
      // spine ridge
      ctx.strokeStyle = st.scale;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = Math.max(1, size * 0.02);
      ctx.beginPath();
      ctx.moveTo(-size * 0.28, 0);
      ctx.quadraticCurveTo(0, -size * 0.01, size * 0.26, 0);
      ctx.stroke();
      ctx.globalAlpha = 1;
      // dorsal spikes
      ctx.fillStyle = st.hornDark;
      for (var sp = 0; sp < 5; sp++) {
        var spx = size * 0.18 - sp * size * 0.10;
        ctx.beginPath();
        ctx.moveTo(spx, -size * 0.012);
        ctx.lineTo(spx - size * 0.025, 0);
        ctx.lineTo(spx, size * 0.012);
        ctx.lineTo(spx + size * 0.02, 0);
        ctx.closePath();
        ctx.fill();
      }
    }

    // forelimbs
    for (var fsd = -1; fsd <= 1; fsd += 2) {
      ctx.beginPath();
      ctx.ellipse(size * 0.18, fsd * size * 0.16, size * 0.11, size * 0.05, fsd * 0.7, 0, Math.PI * 2);
      if (shadowOnly) ctx.fill();
      else {
        ctx.fillStyle = st.bodyMid; ctx.fill();
        ctx.strokeStyle = st.horn;
        ctx.lineWidth = Math.max(0.7, size * 0.014);
        ctx.beginPath(); ctx.moveTo(size * 0.26, fsd * size * 0.18); ctx.lineTo(size * 0.33, fsd * size * 0.22); ctx.stroke();
      }
    }

    // ----- neck -----
    var nx = size * 0.70, ny = neckWave * size;
    ctx.beginPath();
    ctx.moveTo(size * 0.26, -size * 0.11);
    ctx.bezierCurveTo(size * 0.42, -size * 0.13 + ny * 0.3, size * 0.54, ny - size * 0.10, nx - size * 0.02, ny - size * 0.075);
    ctx.lineTo(nx + size * 0.02, ny + size * 0.075);
    ctx.bezierCurveTo(size * 0.54, ny + size * 0.10, size * 0.42, size * 0.13 + ny * 0.3, size * 0.26, size * 0.11);
    ctx.closePath();
    if (shadowOnly) ctx.fill();
    else {
      var ng = ctx.createLinearGradient(0, ny - size * 0.12, 0, ny + size * 0.12);
      ng.addColorStop(0, st.bodyDark);
      ng.addColorStop(0.45, st.body);
      ng.addColorStop(1, st.bodyDark);
      ctx.fillStyle = ng; ctx.fill();
      ctx.strokeStyle = st.scale;
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = Math.max(0.6, size * 0.012);
      for (var nk = 0; nk < 4; nk++) {
        var nkx = size * (0.36 + nk * 0.08);
        ctx.beginPath();
        ctx.moveTo(nkx, ny - size * 0.07);
        ctx.quadraticCurveTo(nkx - size * 0.02, ny, nkx, ny + size * 0.07);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // ----- head -----
    ctx.beginPath();
    ctx.moveTo(nx - size * 0.04, ny - size * 0.09);
    ctx.bezierCurveTo(nx + size * 0.08, ny - size * 0.13, nx + size * 0.20, ny - size * 0.08, nx + size * 0.30, ny - size * 0.045);
    ctx.quadraticCurveTo(nx + size * 0.42, ny - size * 0.02, nx + size * 0.44, ny);
    ctx.quadraticCurveTo(nx + size * 0.42, ny + size * 0.02, nx + size * 0.30, ny + size * 0.045);
    ctx.bezierCurveTo(nx + size * 0.20, ny + size * 0.08, nx + size * 0.08, ny + size * 0.13, nx - size * 0.04, ny + size * 0.09);
    ctx.closePath();
    if (shadowOnly) ctx.fill();
    else {
      var hg = ctx.createLinearGradient(nx, ny - size * 0.12, nx, ny + size * 0.12);
      hg.addColorStop(0, st.bodyMid);
      hg.addColorStop(0.5, st.body);
      hg.addColorStop(1, st.bodyDark);
      ctx.fillStyle = hg; ctx.fill();
      ctx.strokeStyle = st.bodyDark;
      ctx.lineWidth = Math.max(0.7, size * 0.014);
      ctx.stroke();
      // brow ridges
      ctx.strokeStyle = st.bodyDark;
      ctx.globalAlpha = 0.45;
      ctx.beginPath(); ctx.moveTo(nx + size * 0.06, ny - size * 0.07); ctx.quadraticCurveTo(nx + size * 0.14, ny - size * 0.09, nx + size * 0.20, ny - size * 0.05); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(nx + size * 0.06, ny + size * 0.07); ctx.quadraticCurveTo(nx + size * 0.14, ny + size * 0.09, nx + size * 0.20, ny + size * 0.05); ctx.stroke();
      ctx.globalAlpha = 1;

      function hornPair(drawOne) {
        for (var sd = -1; sd <= 1; sd += 2) {
          ctx.save();
          ctx.translate(nx, ny);
          ctx.scale(1, sd);
          drawOne();
          ctx.restore();
        }
      }
      function fillHorn(pathFn, fill) {
        ctx.beginPath(); pathFn();
        ctx.fillStyle = fill || st.horn;
        ctx.fill();
        ctx.strokeStyle = st.hornDark;
        ctx.lineWidth = Math.max(0.8, size * 0.012);
        ctx.stroke();
      }
      if (st.crest === 'forward') {
        hornPair(function () {
          fillHorn(function () {
            ctx.moveTo(size * 0.02, size * 0.05);
            ctx.bezierCurveTo(size * 0.10, size * 0.16, size * 0.26, size * 0.22, size * 0.40, size * 0.10);
            ctx.bezierCurveTo(size * 0.24, size * 0.14, size * 0.12, size * 0.10, size * 0.04, size * 0.02);
            ctx.closePath();
          });
        });
      } else if (st.crest === 'nasal') {
        fillHorn(function () {
          ctx.moveTo(size * 0.22, -size * 0.025);
          ctx.lineTo(size * 0.52, 0);
          ctx.lineTo(size * 0.22, size * 0.025);
          ctx.closePath();
        });
        hornPair(function () {
          fillHorn(function () {
            ctx.moveTo(size * 0.02, size * 0.05);
            ctx.quadraticCurveTo(-size * 0.10, size * 0.18, -size * 0.30, size * 0.20);
            ctx.quadraticCurveTo(-size * 0.12, size * 0.10, size * 0.00, size * 0.02);
            ctx.closePath();
          });
        });
      } else if (st.crest === 'whiskers') {
        hornPair(function () {
          ctx.strokeStyle = st.horn;
          ctx.lineWidth = Math.max(1.2, size * 0.022);
          ctx.beginPath();
          ctx.moveTo(size * 0.16, size * 0.03);
          ctx.bezierCurveTo(size * 0.04, size * 0.22, -size * 0.12, size * 0.30, -size * 0.28, size * 0.18);
          ctx.stroke();
          fillHorn(function () {
            ctx.moveTo(0, size * 0.05);
            ctx.quadraticCurveTo(-size * 0.10, size * 0.16, -size * 0.24, size * 0.18);
            ctx.quadraticCurveTo(-size * 0.10, size * 0.09, size * 0.02, size * 0.02);
            ctx.closePath();
          });
        });
      } else if (st.crest === 'jagged') {
        hornPair(function () {
          fillHorn(function () {
            ctx.moveTo(size * 0.04, size * 0.04);
            ctx.lineTo(-size * 0.02, size * 0.16);
            ctx.lineTo(-size * 0.06, size * 0.10);
            ctx.lineTo(-size * 0.12, size * 0.24);
            ctx.lineTo(-size * 0.14, size * 0.12);
            ctx.lineTo(-size * 0.24, size * 0.20);
            ctx.lineTo(-size * 0.16, size * 0.06);
            ctx.lineTo(-size * 0.04, size * 0.02);
            ctx.closePath();
          }, st.horn);
        });
      } else if (st.crest === 'fin') {
        ctx.fillStyle = st.hornDark;
        ctx.beginPath();
        ctx.moveTo(size * 0.10, 0);
        ctx.quadraticCurveTo(-size * 0.02, -size * 0.24, -size * 0.28, -size * 0.08);
        ctx.quadraticCurveTo(-size * 0.10, 0, -size * 0.28, size * 0.08);
        ctx.quadraticCurveTo(-size * 0.02, size * 0.24, size * 0.10, 0);
        ctx.fill();
        hornPair(function () {
          fillHorn(function () {
            ctx.moveTo(size * 0.02, size * 0.04);
            ctx.quadraticCurveTo(-size * 0.08, size * 0.16, -size * 0.24, size * 0.16);
            ctx.quadraticCurveTo(-size * 0.08, size * 0.08, size * 0.02, size * 0.015);
            ctx.closePath();
          });
        });
      } else {
        hornPair(function () {
          fillHorn(function () {
            ctx.moveTo(size * 0.04, size * 0.045);
            ctx.bezierCurveTo(-size * 0.04, size * 0.14, -size * 0.16, size * 0.24, -size * 0.34, size * 0.22);
            ctx.bezierCurveTo(-size * 0.16, size * 0.16, -size * 0.06, size * 0.08, size * 0.02, size * 0.015);
            ctx.closePath();
          });
        });
      }

      // eyes
      ctx.fillStyle = '#1a1208';
      ctx.beginPath(); ctx.ellipse(nx + size * 0.14, ny - size * 0.045, size * 0.038, size * 0.024, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(nx + size * 0.14, ny + size * 0.045, size * 0.038, size * 0.024, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = st.eye;
      ctx.beginPath(); ctx.ellipse(nx + size * 0.145, ny - size * 0.045, size * 0.026, size * 0.016, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(nx + size * 0.145, ny + size * 0.045, size * 0.026, size * 0.016, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#140c06';
      ctx.fillRect(nx + size * 0.140, ny - size * 0.060, Math.max(0.7, size * 0.008), size * 0.030);
      ctx.fillRect(nx + size * 0.140, ny + size * 0.030, Math.max(0.7, size * 0.008), size * 0.030);

      ctx.fillStyle = st.bodyDark;
      ctx.beginPath(); ctx.ellipse(nx + size * 0.34, ny - size * 0.014, size * 0.014, size * 0.008, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(nx + size * 0.34, ny + size * 0.014, size * 0.014, size * 0.008, 0, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
  }

  function roundPill(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else { ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  }

  /* v94: map text boxes. Positions and sizes are fractions of the map, so every screen draws them alike. */
  var TEXT_FONTS = {
    medieval: { label: 'Medieval', css: '"Palatino Linotype", Palatino, "Book Antiqua", Georgia, "Times New Roman", serif', weight: '600' },
    hand: { label: 'Handwritten', css: '"Segoe Script", "Bradley Hand", "Brush Script MT", "Lucida Handwriting", "Comic Sans MS", cursive', weight: '400' },
    plain: { label: 'Plain', css: 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif', weight: '500' }
  };
  var TEXT_FONT_ORDER = ['medieval', 'hand', 'plain'];
  var TEXT_MAX = 40, TEXT_LEN = 2000;
  function tbNum(v, d, lo, hi) { v = Number(v); if (!isFinite(v)) return d; return Math.max(lo, Math.min(hi, v)); }
  function cleanTexts(list) {
    if (!Array.isArray(list)) return [];
    var out = [];
    list.slice(0, TEXT_MAX).forEach(function (t, i) {
      if (!t || typeof t !== 'object') return;
      var o = {
        id: typeof t.id === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(t.id) ? t.id : 'tb-' + i + '-' + Math.random().toString(36).slice(2, 7),
        text: typeof t.text === 'string' ? t.text.replace(/\r\n?/g, '\n').slice(0, TEXT_LEN) : '',
        x: tbNum(t.x, 0.1, 0, 0.98), y: tbNum(t.y, 0.1, 0, 0.98),
        w: tbNum(t.w, 0.3, 0.02, 1), h: tbNum(t.h, 0.15, 0.02, 1),
        align: t.align === 'left' || t.align === 'right' ? t.align : 'center',
        size: tbNum(t.size, 4, 1, 20),
        font: TEXT_FONTS[t.font] ? t.font : 'medieval',
        color: typeof t.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(t.color) ? t.color.toLowerCase() : '#2b1a0e',
        outline: t.outline === true,
        dmOnly: t.dmOnly === true,
        hidden: t.hidden === true,
        reveal: t.reveal === 'fade' || t.reveal === 'type' ? t.reveal : 'none',
        typeSpeed: t.typeSpeed == null ? 22 : tbNum(t.typeSpeed, 22, 5, 120),   // v95
        autoScroll: t.autoScroll === true,
        scrollSpeed: t.scrollSpeed == null ? 0.5 : tbNum(t.scrollSpeed, 0.5, 0.2, 3),
        scrollLoop: t.scrollLoop !== false,
        rev: Math.round(tbNum(t.rev, 0, 0, 1e9))
      };
      o.x = Math.min(o.x, 1 - o.w); o.y = Math.min(o.y, 1 - o.h);
      out.push(o);
    });
    return out;
  }
  function tbLum(hex) {
    var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  }
  function tbWrap(ctx, text, maxW) {
    var lines = [];
    String(text || '').split('\n').forEach(function (para) {
      var words = para.split(/[ \t]+/), cur = '';
      words.forEach(function (word) {
        var trial = cur ? cur + ' ' + word : word;
        if (ctx.measureText(trial).width <= maxW || !cur) {
          if (!cur && ctx.measureText(word).width > maxW && word.length > 1) {
            var piece = '';
            for (var i = 0; i < word.length; i++) {
              if (piece && ctx.measureText(piece + word[i]).width > maxW) { lines.push(piece); piece = ''; }
              piece += word[i];
            }
            cur = piece;
          } else cur = trial;
        } else { lines.push(cur); cur = word; }
      });
      lines.push(cur);
    });
    return lines;
  }
  function textLayout(ctx, t, W, H) {
    var bx = t.x * W, by = t.y * H, bw = t.w * W, bh = t.h * H;
    var f = TEXT_FONTS[t.font] || TEXT_FONTS.medieval;
    var px = Math.max(4, (t.size || 4) / 100 * W);
    var pad = Math.max(2, px * 0.3);
    ctx.font = f.weight + ' ' + px + 'px ' + f.css;
    var lines = tbWrap(ctx, t.text, Math.max(4, bw - pad * 2));
    var lh = px * 1.25;
    return { bx: bx, by: by, bw: bw, bh: bh, px: px, pad: pad, lines: lines, lh: lh, font: ctx.font };
  }
  function tbScrollMetrics(L) {
    var total = L.lines.length * L.lh;
    var top = L.by + Math.max(L.pad * 0.5, (L.bh - total) / 2);
    var bottom = L.by + L.bh;
    var max = total > L.bh - L.pad ? Math.max(0, top + total + L.pad * 0.5 - bottom) : 0;
    return { top: top, max: max };
  }
  // v95: independent scroll clock. Offset is stored in lines so it is consistent at every resolution.
  function textScrollState(canvas, t, ctx, W, H, animate, now, rv) {
    var all = canvas.__tbScroll || (canvas.__tbScroll = {});
    if (!t.autoScroll) { delete all[t.id]; return { offset: 0, busy: false, max: 0 }; }
    var L = textLayout(ctx, t, W, H), m = tbScrollMetrics(L);
    if (m.max <= 0.5) { delete all[t.id]; return { offset: 0, busy: false, max: 0 }; }
    if (!animate) return { offset: 0, busy: false, max: m.max };
    var s = all[t.id];
    if (!s || s.rev !== t.rev) s = all[t.id] = { rev: t.rev, last: now, phase: 'top', waited: 0, lines: 0 };
    var dt = Math.max(0, Math.min(250, now - s.last));
    s.last = now;
    var maxLines = m.max / L.lh;
    var speed = t.scrollSpeed == null ? 0.5 : Number(t.scrollSpeed);
    if (!isFinite(speed) || speed <= 0) speed = 0.5;
    var loop = t.scrollLoop !== false;
    var typing = t.reveal === 'type' && rv.chars !== Infinity && rv.busy;
    if (s.phase === 'top') {
      s.waited += dt;
      if (s.waited >= 1200) s.phase = 'move';
    } else if (s.phase === 'move') {
      s.lines = Math.min(maxLines, s.lines + speed * dt / 1000);
    } else if (s.phase === 'end') {
      if (loop) {
        s.waited += dt;
        if (s.waited >= 2000) { s.phase = 'top'; s.waited = 0; s.lines = 0; return { offset: 0, busy: true, max: m.max }; }
      } else if (s.lines < maxLines - 0.001) {
        s.phase = 'move';
      }
    }
    if (typing && (s.phase === 'top' || s.phase === 'move')) {
      // Keep the letters being typed inside the box while the text is still appearing.
      var remain = rv.chars, idx = 0;
      for (var i = 0; i < L.lines.length; i++) {
        idx = i;
        if (remain <= L.lines[i].length) break;
        remain -= L.lines[i].length + 1;
      }
      var lineBottom = m.top + (idx + 1) * L.lh;
      var follow = Math.max(0, lineBottom + L.pad * 0.5 - (L.by + L.bh)) / L.lh;
      if (follow > s.lines) {
        var step = Math.max(speed, 4) * dt / 1000;
        s.lines = Math.min(follow, maxLines, s.lines + step);
        s.phase = 'move';
      }
      // Do not scroll entirely past the current typed line.
      var ahead = Math.max(0, m.top + idx * L.lh - L.by) / L.lh;
      if (s.lines > ahead && s.lines > follow) s.lines = Math.max(ahead, follow);
    }
    s.lines = Math.max(0, Math.min(maxLines, s.lines));
    if (s.phase === 'move' && s.lines >= maxLines - 0.001) { s.phase = 'end'; s.waited = 0; }
    return { offset: s.lines * L.lh, busy: loop || s.phase !== 'end', max: m.max };
  }
  function drawOneText(ctx, t, W, H, opts) {
    var L = textLayout(ctx, t, W, H);
    var alpha = opts.alpha == null ? 1 : opts.alpha;
    var chars = opts.chars == null ? Infinity : opts.chars;
    ctx.save();
    ctx.beginPath(); ctx.rect(L.bx, L.by, L.bw, L.bh); ctx.clip();
    ctx.globalAlpha = alpha * (opts.dim ? 0.4 : 1);
    ctx.font = L.font;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    var total = L.lines.length * L.lh;
    var top = L.by + Math.max(L.pad * 0.5, (L.bh - total) / 2);
    var left = L.bx + L.pad, right = L.bx + L.bw - L.pad, mid = L.bx + L.bw / 2;
    var light = tbLum(t.color) > 0.55;
    var used = 0;
    L.lines.forEach(function (line, i) {
      var shown = line;
      if (chars !== Infinity) {
        var remain = chars - used;
        used += line.length + 1;
        if (remain <= 0) return;
        shown = line.slice(0, remain);
      }
      var full = ctx.measureText(line).width;
      var x = t.align === 'left' ? left : t.align === 'right' ? right - full : mid - full / 2;
      var y = top + i * L.lh + (L.lh - L.px) / 2;
      if (t.autoScroll) {
        y -= opts.scroll || 0;
        if (y > L.by + L.bh + L.lh || y + L.lh < L.by - L.lh) return;
      }
      if (t.outline) {
        ctx.save();
        ctx.lineJoin = 'round';
        ctx.lineWidth = Math.max(1.5, L.px * 0.16);
        ctx.strokeStyle = light ? 'rgba(0,0,0,.85)' : 'rgba(255,250,235,.92)';
        ctx.shadowColor = light ? 'rgba(0,0,0,.7)' : 'rgba(255,250,235,.85)';
        ctx.shadowBlur = L.px * 0.25;
        ctx.strokeText(shown, x, y);
        ctx.restore();
      }
      ctx.fillStyle = t.color;
      ctx.fillText(shown, x, y);
    });
    ctx.restore();
    if (opts.dm) {
      ctx.save();
      var sel = opts.sel === t.id;
      ctx.lineWidth = Math.max(1, W / 700) * (sel ? 2.2 : 1.2);
      ctx.strokeStyle = sel ? '#ffb300' : t.hidden ? 'rgba(120,120,120,.9)' : t.dmOnly ? 'rgba(120,70,200,.95)' : 'rgba(40,90,160,.55)';
      ctx.setLineDash(t.hidden ? [3, 5] : t.dmOnly ? [8, 5] : sel ? [] : [4, 4]);
      ctx.strokeRect(L.bx, L.by, L.bw, L.bh);
      ctx.setLineDash([]);
      var tag = t.hidden ? 'Hidden' : t.dmOnly ? 'DM only' : '';
      if (tag) {
        var tp = Math.max(9, Math.min(16, W / 70));
        ctx.font = '700 ' + tp + 'px system-ui, sans-serif';
        var tw = ctx.measureText(tag).width;
        var ty = Math.max(0, L.by - tp * 1.3);
        ctx.fillStyle = t.hidden ? 'rgba(70,70,70,.9)' : 'rgba(90,50,170,.92)';
        ctx.fillRect(L.bx, ty, tw + tp * 0.6, tp * 1.3);
        ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
        ctx.fillText(tag, L.bx + tp * 0.3, ty + tp * 0.65);
      }
      if (t.autoScroll) {
        var sp = Math.max(9, Math.min(16, W / 70));
        var scrollTag = tbScrollMetrics(L).max > 0.5 ? (t.scrollLoop !== false ? '\u21bb Auto scroll (loops)' : '\u2191 Auto scroll') : 'Auto scroll (text fits)';
        ctx.font = '700 ' + sp + 'px system-ui, sans-serif';
        var sw = ctx.measureText(scrollTag).width;
        var sx = Math.max(0, L.bx + L.bw - sw - sp * 0.6);
        var sy = L.by + L.bh;
        if (sy + sp * 1.3 > H) sy = Math.max(0, L.by + L.bh - sp * 1.3);
        ctx.fillStyle = 'rgba(35,75,135,.92)';
        ctx.fillRect(sx, sy, sw + sp * 0.6, sp * 1.3);
        ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
        ctx.fillText(scrollTag, sx + sp * 0.3, sy + sp * 0.65);
      }
      if (sel && opts.handles) {
        var hs = Math.max(7, Math.min(16, W / 80));
        [[L.bx, L.by], [L.bx + L.bw, L.by], [L.bx, L.by + L.bh], [L.bx + L.bw, L.by + L.bh]].forEach(function (c) {
          ctx.fillStyle = '#fff'; ctx.strokeStyle = '#ffb300'; ctx.lineWidth = 2;
          ctx.fillRect(c[0] - hs / 2, c[1] - hs / 2, hs, hs); ctx.strokeRect(c[0] - hs / 2, c[1] - hs / 2, hs, hs);
        });
      }
      ctx.restore();
    }
  }
  function tbReduced() { try { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  /* Reveal state lives on each canvas: a box animates when it first shows there or when its rev changes (re-shown). */
  function textRevealState(canvas, t, animate, now) {
    var st = canvas.__tbSeen || (canvas.__tbSeen = {});
    var s = st[t.id];
    if (!animate || t.reveal === 'none' || tbReduced()) { st[t.id] = { rev: t.rev, start: -1 }; return { alpha: 1, chars: Infinity, busy: false }; }
    if (!s || s.rev !== t.rev || s.reveal !== t.reveal) { s = st[t.id] = { rev: t.rev, reveal: t.reveal, start: now }; }
    if (s.start < 0) return { alpha: 1, chars: Infinity, busy: false };
    var el = now - s.start;
    if (t.reveal === 'fade') {
      var a = Math.min(1, el / 1400);
      return { alpha: a, chars: Infinity, busy: a < 1 };
    }
    var n = String(t.text || '').length, dur = Math.min(9000, Math.max(600, n * 45));
    if (t.typeSpeed != null && Number(t.typeSpeed) !== 22) dur = Math.max(1, n / tbNum(t.typeSpeed, 22, 5, 120) * 1000);   // v95
    // Changing the speed while typing continues from the current letter rather than jumping.
    if (s.dur != null && s.dur !== dur && el < s.dur) {
      s.start = now - (el / s.dur) * dur;
      el = now - s.start;
    }
    s.dur = dur;
    var c = Math.floor(n * Math.min(1, el / dur));
    return { alpha: 1, chars: c, busy: el < dur };
  }
  function drawTexts(canvas, list, opts) {
    opts = opts || {};
    var ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
    var now = (window.performance && performance.now()) || Date.now();
    var busy = false, scrolling = false, drawn = [], present = {};
    (list || []).forEach(function (t) {
      if (!t) return;
      present[t.id] = true;
      if (!opts.dm && (t.hidden || t.dmOnly)) return;
      var rv = textRevealState(canvas, t, !!opts.animate && !opts.dm, now);
      if (rv.busy) busy = true;
      var sc = (t.autoScroll || (canvas.__tbScroll && canvas.__tbScroll[t.id])) ? textScrollState(canvas, t, ctx, W, H, !!opts.animate && !opts.dm, now, rv) : null;
      if (sc && sc.busy) { scrolling = true; }
      drawOneText(ctx, t, W, H, { dm: !!opts.dm, sel: opts.sel, handles: opts.handles, dim: !!opts.dm && t.hidden, alpha: rv.alpha, chars: rv.chars, scroll: sc ? sc.offset : 0 });
      var info = { id: t.id, alpha: Math.round(rv.alpha * 100) / 100, chars: rv.chars === Infinity ? -1 : rv.chars, reveal: t.reveal };
      if (t.autoScroll) {
        info.scroll = sc ? Math.round(sc.offset / H * 100000) / 100000 : 0;
        info.scrollMax = sc ? Math.round(sc.max / H * 100000) / 100000 : 0;
        info.scrollLoop = t.scrollLoop !== false;
      }
      drawn.push(info);
    });
    if (canvas.__tbSeen) Object.keys(canvas.__tbSeen).forEach(function (k) { if (!present[k]) delete canvas.__tbSeen[k]; });
    if (canvas.__tbScroll) Object.keys(canvas.__tbScroll).forEach(function (k) { if (!present[k]) delete canvas.__tbScroll[k]; });
    if (opts.preview) {
      var p = opts.preview;
      ctx.save(); ctx.strokeStyle = '#ffb300'; ctx.lineWidth = Math.max(1.5, W / 600); ctx.setLineDash([7, 5]);
      ctx.strokeRect(Math.min(p.x0, p.x1) * W, Math.min(p.y0, p.y1) * H, Math.abs(p.x1 - p.x0) * W, Math.abs(p.y1 - p.y0) * H);
      ctx.restore();
    }
    canvas.setAttribute('data-texts', JSON.stringify(drawn));
    canvas.__tbScrollOnly = !busy && scrolling;
    if (busy || scrolling) startTextLoop(canvas); else stopTextLoop(canvas);
  }
  function startTextLoop(canvas) {
    if (canvas.__tbT) return;
    canvas.__tbT = true;
    (function step() {
      if (!canvas.__tbT) return;
      if (!canvas.isConnected) { stopTextLoop(canvas); return; }
      if (canvas.__tbScrollOnly) {
        var now = performance.now();
        if (now - (canvas.__tbLastFrame || 0) < 32) { requestAnimationFrame(step); return; }
        canvas.__tbLastFrame = now;
      }
      if (!document.hidden && canvas.__csView && canvas.__csView.texts && canvas.__csView.texts.length && canvas.__csRedraw) {
        try { canvas.__csRedraw(); } catch (e) { /* ignore */ }
      }
      requestAnimationFrame(step);
    })();
  }
  function stopTextLoop(canvas) { canvas.__tbT = false; }

  window.CSAddons = {
    AOE_SHAPES: AOE_SHAPES, AOE_SIZES: AOE_SIZES, AOE_COLORS: AOE_COLORS, cleanAoe: cleanAoe, drawAoe: drawAoe,
    measureDist: measureDist, drawRuler: drawRuler,
    LIGHT_PRESETS: LIGHT_PRESETS, LIGHT_ORDER: LIGHT_ORDER, cleanLight: cleanLight,
    PIN_KINDS: PIN_KINDS, PIN_ORDER: PIN_ORDER, cleanPins: cleanPins, drawPins: drawPins,
    DRAW_COLORS: DRAW_COLORS, DRAW_WIDTHS: DRAW_WIDTHS, cleanStrokes: cleanStrokes, drawStrokes: drawStrokes,
    STATUS_DEFS: STATUS_DEFS, STATUS_ORDER: STATUS_ORDER, cleanStatuses: cleanStatuses, drawTokenStatuses: drawTokenStatuses,
    HAZARD_KINDS: HAZARD_KINDS, HAZARD_ORDER: HAZARD_ORDER, HAZARD_SIZES: HAZARD_SIZES, cleanHazards: cleanHazards, drawHazards: drawHazards,
    TEXT_FONTS: TEXT_FONTS, TEXT_FONT_ORDER: TEXT_FONT_ORDER, cleanTexts: cleanTexts, drawTexts: drawTexts, textLayout: textLayout,   // v94
    DRAGON_STYLES: DRAGON_STYLES, DRAGON_KEYS: DRAGON_KEYS, drawDragon: drawDragon
  };
})();
