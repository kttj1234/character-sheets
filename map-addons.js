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
        // glowing charred base + flickering flame tongues
        var g = ctx.createRadialGradient(x, y, R * 0.1, x, y, R);
        g.addColorStop(0, 'rgba(255, 190, 40, 0.58)');
        g.addColorStop(0.55, 'rgba(240, 78, 18, 0.42)');
        g.addColorStop(0.88, 'rgba(90, 20, 8, 0.25)');
        g.addColorStop(1, 'rgba(60, 12, 5, 0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
        for (var f = 0; f < 9; f++) {
          var ang = f * 0.7 + i * 1.1;
          var dist = R * (0.18 + 0.52 * ((f * 37) % 10) / 10);
          var fx = x + Math.cos(ang) * dist, fy = y + Math.sin(ang) * dist;
          var flk = 0.75 + 0.25 * Math.sin(t * 7.5 + f * 1.9);
          var fh = R * 0.28 * flk, fw = R * 0.13;
          ctx.fillStyle = f % 2 ? 'rgba(255, 145, 25, 0.65)' : 'rgba(255, 220, 75, 0.72)';
          ctx.beginPath();
          ctx.moveTo(fx - fw, fy);
          ctx.quadraticCurveTo(fx - fw * 0.4, fy - fh * 0.7, fx + Math.sin(t * 9 + f) * fw * 0.35, fy - fh);
          ctx.quadraticCurveTo(fx + fw * 0.4, fy - fh * 0.7, fx + fw, fy);
          ctx.closePath(); ctx.fill();
        }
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
      body: '#e8f4fc', bodyDark: '#9bc4e2', belly: '#ffffff',
      wing: '#cde7f7', wingEdge: '#7caed4', horn: '#d6ecff',
      crest: 'jagged', tailTip: 'frost', wingShape: 'broad'
    },
    red: {
      name: 'Red Dragon',
      body: '#c62828', bodyDark: '#7f1010', belly: '#f5b841',
      wing: '#9e1c1c', wingEdge: '#520909', horn: '#f4c542',
      crest: 'swept', tailTip: 'spade', wingShape: 'bat'
    },
    black: {
      name: 'Black Dragon',
      body: '#25262b', bodyDark: '#0f1014', belly: '#3f454f',
      wing: '#1c3b2e', wingEdge: '#43d17a', horn: '#c5ccd6',
      crest: 'forward', tailTip: 'barbed', wingShape: 'tattered'
    },
    blue: {
      name: 'Blue Dragon',
      body: '#1e57b8', bodyDark: '#102e6b', belly: '#87c5ff',
      wing: '#2669d4', wingEdge: '#7ce0ff', horn: '#e6f2ff',
      crest: 'nasal', tailTip: 'bolt', wingShape: 'frilled'
    },
    gold: {
      name: 'Gold Dragon',
      body: '#d89b1c', bodyDark: '#8c5a08', belly: '#ffe680',
      wing: '#e6b432', wingEdge: '#a86f0a', horn: '#fff2b2',
      crest: 'whiskers', tailTip: 'sail', wingShape: 'sail'
    },
    green: {
      name: 'Green Dragon',
      body: '#267d3e', bodyDark: '#124520', belly: '#9be070',
      wing: '#2f964c', wingEdge: '#155226', horn: '#d6f0b2',
      crest: 'fin', tailTip: 'barbed', wingShape: 'bat'
    }
  };
  var DRAGON_KEYS = ['white', 'red', 'black', 'blue', 'gold', 'green'];

  /* Procedural top-down animated dragon renderer.
     (x, y): center in px; size: body/wingspan scale in px (small dragon monster size);
     heading: radians of travel; phase: animation time; glide: 0..1 (1 = gliding with wings wide);
     styleKey: one of DRAGON_KEYS; shadowOnly: boolean */
  function drawDragon(ctx, x, y, size, heading, phase, glide, styleKey, shadowOnly) {
    var st = DRAGON_STYLES[styleKey] || DRAGON_STYLES.red;
    // Wingbeat cycle: smooth flap blended with gliding pauses
    var flapRaw = Math.sin(phase * 4.8);
    var flap = flapRaw * (1 - glide * 0.82);
    // Downstroke extends wings forward & wider; upstroke sweeps slightly back & narrower
    var wingSpan = size * (1.28 + flap * 0.22);
    var wingSweep = -size * (0.18 + flap * 0.24);
    var tailWave = Math.sin(phase * 3.6);
    var neckWave = Math.sin(phase * 3.6 + 1.1) * 0.14;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(heading);

    if (shadowOnly) {
      ctx.fillStyle = 'rgba(12, 10, 20, 0.28)';
      ctx.strokeStyle = 'rgba(12, 10, 20, 0.28)';
    }

    // --- 1. Sinuous undulating tail (drawn from torso backwards along -X) ---
    var tailLen = size * (st.wingShape === 'sail' ? 1.55 : 1.32);
    var segs = 10;
    ctx.beginPath();
    var leftPts = [], rightPts = [];
    for (var i = 0; i <= segs; i++) {
      var u = i / segs;
      var tx = -size * 0.25 - u * tailLen;
      var ty = Math.sin(phase * 4.2 - u * 4.6) * size * (0.08 + u * 0.22) + tailWave * size * 0.04 * u;
      var tw = size * 0.14 * Math.pow(1 - u, 0.78) + 1.2;
      leftPts.push([tx, ty - tw]);
      rightPts.push([tx, ty + tw]);
    }
    ctx.moveTo(leftPts[0][0], leftPts[0][1]);
    for (var li = 1; li < leftPts.length; li++) ctx.lineTo(leftPts[li][0], leftPts[li][1]);
    for (var ri = rightPts.length - 1; ri >= 0; ri--) ctx.lineTo(rightPts[ri][0], rightPts[ri][1]);
    ctx.closePath();
    if (!shadowOnly) ctx.fillStyle = st.bodyDark;
    ctx.fill();

    // Tail tip ornament
    var tip = leftPts[leftPts.length - 1];
    if (!shadowOnly) {
      ctx.fillStyle = st.wingEdge;
      ctx.beginPath();
      if (st.tailTip === 'sail') {
        ctx.ellipse(tip[0] - size * 0.08, tip[1], size * 0.18, size * 0.07, 0, 0, Math.PI * 2);
      } else {
        ctx.moveTo(tip[0] - size * 0.16, tip[1]);
        ctx.lineTo(tip[0] + size * 0.06, tip[1] - size * 0.09);
        ctx.lineTo(tip[0] + size * 0.02, tip[1]);
        ctx.lineTo(tip[0] + size * 0.06, tip[1] + size * 0.09);
        ctx.closePath();
      }
      ctx.fill();
    }

    // --- 2. Articulated wings (both sides: s = -1 left, +1 right) ---
    for (var side = -1; side <= 1; side += 2) {
      var shX = size * 0.18, shY = side * size * 0.12;
      var elbX = size * 0.36 + wingSweep * 0.45, elbY = side * wingSpan * 0.52;
      var tipX = size * 0.12 + wingSweep, tipY = side * wingSpan;
      var mid1X = -size * 0.24 + wingSweep * 0.5, mid1Y = side * wingSpan * 0.72;
      var mid2X = -size * 0.36 + wingSweep * 0.25, mid2Y = side * wingSpan * 0.38;
      var rootX = -size * 0.28, rootY = side * size * 0.12;

      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.quadraticCurveTo((shX + elbX) * 0.5 + size * 0.08, (shY + elbY) * 0.5, elbX, elbY);
      ctx.quadraticCurveTo((elbX + tipX) * 0.5 + size * 0.05, (elbY + tipY) * 0.5, tipX, tipY);
      // scalloped trailing edge
      ctx.quadraticCurveTo((tipX + mid1X) * 0.5 + size * 0.09, (tipY + mid1Y) * 0.5, mid1X, mid1Y);
      ctx.quadraticCurveTo((mid1X + mid2X) * 0.5 + size * 0.08, (mid1Y + mid2Y) * 0.5, mid2X, mid2Y);
      ctx.quadraticCurveTo((mid2X + rootX) * 0.5 + size * 0.06, (mid2Y + rootY) * 0.5, rootX, rootY);
      ctx.closePath();

      if (!shadowOnly) {
        var wg = ctx.createLinearGradient(0, 0, 0, side * wingSpan);
        wg.addColorStop(0, st.body);
        wg.addColorStop(0.55, st.wing);
        wg.addColorStop(1, st.wingEdge);
        ctx.fillStyle = wg;
        ctx.fill();
        ctx.strokeStyle = st.bodyDark;
        ctx.lineWidth = Math.max(1.2, size * 0.032);
        ctx.stroke();

        // Wing arm & finger ribs
        ctx.strokeStyle = st.bodyDark;
        ctx.lineWidth = Math.max(1.5, size * 0.045);
        ctx.beginPath(); ctx.moveTo(shX, shY); ctx.lineTo(elbX, elbY); ctx.lineTo(tipX, tipY); ctx.stroke();
        ctx.lineWidth = Math.max(1, size * 0.025);
        ctx.beginPath(); ctx.moveTo(elbX, elbY); ctx.lineTo(mid1X, mid1Y); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(elbX, elbY); ctx.lineTo(mid2X, mid2Y); ctx.stroke();
      } else {
        ctx.fill();
      }
    }

    // --- 3. Torso ---
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.38, size * 0.17, 0, 0, Math.PI * 2);
    if (!shadowOnly) {
      ctx.fillStyle = st.body; ctx.fill();
      ctx.strokeStyle = st.bodyDark; ctx.lineWidth = Math.max(1, size * 0.028); ctx.stroke();
      // Spine ridge highlight
      ctx.strokeStyle = st.belly;
      ctx.lineWidth = Math.max(1.2, size * 0.035);
      ctx.beginPath(); ctx.moveTo(-size * 0.28, 0); ctx.lineTo(size * 0.28, 0); ctx.stroke();
    } else {
      ctx.fill();
    }

    // --- 4. Sinuous neck & horned head (+X) ---
    var nx = size * 0.56, ny = neckWave * size;
    ctx.beginPath();
    ctx.moveTo(size * 0.24, -size * 0.10);
    ctx.quadraticCurveTo(size * 0.42, ny * 0.5 - size * 0.08, nx, ny - size * 0.075);
    ctx.lineTo(nx + size * 0.26, ny);
    ctx.lineTo(nx, ny + size * 0.075);
    ctx.quadraticCurveTo(size * 0.42, ny * 0.5 + size * 0.08, size * 0.24, size * 0.10);
    ctx.closePath();
    if (!shadowOnly) { ctx.fillStyle = st.body; ctx.fill(); } else { ctx.fill(); }

    if (!shadowOnly) {
      // Head crest / horns per color style
      ctx.strokeStyle = st.horn;
      ctx.lineWidth = Math.max(1.3, size * 0.036);
      ctx.lineCap = 'round';
      if (st.crest === 'forward') {
        // Black dragon forward-curved horns
        ctx.beginPath(); ctx.moveTo(nx + size * 0.02, ny - size * 0.06); ctx.quadraticCurveTo(nx + size * 0.14, ny - size * 0.16, nx + size * 0.22, ny - size * 0.10); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(nx + size * 0.02, ny + size * 0.06); ctx.quadraticCurveTo(nx + size * 0.14, ny + size * 0.16, nx + size * 0.22, ny + size * 0.10); ctx.stroke();
      } else if (st.crest === 'nasal') {
        // Blue dragon prominent nasal horn + swept ears
        ctx.beginPath(); ctx.moveTo(nx + size * 0.18, ny); ctx.lineTo(nx + size * 0.34, ny); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(nx, ny - size * 0.06); ctx.lineTo(nx - size * 0.14, ny - size * 0.15); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(nx, ny + size * 0.06); ctx.lineTo(nx - size * 0.14, ny + size * 0.15); ctx.stroke();
      } else if (st.crest === 'whiskers') {
        // Gold dragon metallic whiskers
        ctx.beginPath(); ctx.moveTo(nx + size * 0.18, ny - size * 0.04); ctx.quadraticCurveTo(nx + size * 0.05, ny - size * 0.20, nx - size * 0.12, ny - size * 0.16); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(nx + size * 0.18, ny + size * 0.04); ctx.quadraticCurveTo(nx + size * 0.05, ny + size * 0.20, nx - size * 0.12, ny + size * 0.16); ctx.stroke();
      } else {
        // Swept horns (Red, White, Green)
        ctx.beginPath(); ctx.moveTo(nx + size * 0.02, ny - size * 0.06); ctx.lineTo(nx - size * 0.16, ny - size * 0.16); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(nx + size * 0.02, ny + size * 0.06); ctx.lineTo(nx - size * 0.16, ny + size * 0.16); ctx.stroke();
      }
      // Bright glowing eyes
      ctx.fillStyle = styleKey === 'white' ? '#60e0ff' : styleKey === 'black' ? '#6bff95' : '#fff3a0';
      ctx.beginPath(); ctx.arc(nx + size * 0.10, ny - size * 0.04, Math.max(1.2, size * 0.025), 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(nx + size * 0.10, ny + size * 0.04, Math.max(1.2, size * 0.025), 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
  }

  function roundPill(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else { ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  }

  window.CSAddons = {
    AOE_SHAPES: AOE_SHAPES, AOE_SIZES: AOE_SIZES, AOE_COLORS: AOE_COLORS, cleanAoe: cleanAoe, drawAoe: drawAoe,
    measureDist: measureDist, drawRuler: drawRuler,
    LIGHT_PRESETS: LIGHT_PRESETS, LIGHT_ORDER: LIGHT_ORDER, cleanLight: cleanLight,
    PIN_KINDS: PIN_KINDS, PIN_ORDER: PIN_ORDER, cleanPins: cleanPins, drawPins: drawPins,
    DRAW_COLORS: DRAW_COLORS, DRAW_WIDTHS: DRAW_WIDTHS, cleanStrokes: cleanStrokes, drawStrokes: drawStrokes,
    STATUS_DEFS: STATUS_DEFS, STATUS_ORDER: STATUS_ORDER, cleanStatuses: cleanStatuses, drawTokenStatuses: drawTokenStatuses,
    HAZARD_KINDS: HAZARD_KINDS, HAZARD_ORDER: HAZARD_ORDER, HAZARD_SIZES: HAZARD_SIZES, cleanHazards: cleanHazards, drawHazards: drawHazards,
    DRAGON_STYLES: DRAGON_STYLES, DRAGON_KEYS: DRAGON_KEYS, drawDragon: drawDragon
  };
})();
