
/* v23: table map. Shared by the DM page, the player map view and the table display.
   Coordinates are fractions of the map (0..1). Fog is a grid of cells: 1 = covered.
   Loaded only when Settings > Table map is on (or on the table display page). */
(function () {
  'use strict';
  var FOG_COLS = 48;
  var COLORS = ['#b3261e', '#7a1f1f', '#3b5b2a', '#5a2a6b', '#8a4b08', '#1f4f6b'];

  function fogRows(w, h) { return Math.max(4, Math.min(96, Math.round(FOG_COLS * (h || 3) / (w || 4)))); }
  function newFog(cols, rows, fill) { var a = []; for (var i = 0; i < cols * rows; i++) a.push(fill ? 1 : 0); return a; }
  function fogIndex(fog, x, y) {
    var cx = Math.max(0, Math.min(fog.cols - 1, Math.floor(x * fog.cols)));
    var cy = Math.max(0, Math.min(fog.rows - 1, Math.floor(y * fog.rows)));
    return cy * fog.cols + cx;
  }
  function isFogged(fog, x, y) { return !!(fog && fog.cells && fog.cells[fogIndex(fog, x, y)]); }
  function fogBrush(fog, x, y, r, val) {
    // r is a fraction of map width
    var changed = false, ar = fog.rows / fog.cols;   // cells are square, so height in width-units = ar
    for (var cy = 0; cy < fog.rows; cy++) for (var cx = 0; cx < fog.cols; cx++) {
      var px = (cx + 0.5) / fog.cols, py = (cy + 0.5) / fog.rows;
      var dx = px - x, dy = (py - y) * ar;
      if (dx * dx + dy * dy <= r * r) { var i = cy * fog.cols + cx; if (fog.cells[i] !== val) { fog.cells[i] = val; changed = true; } }
    }
    return changed;
  }
  function fogRect(fog, x0, y0, x1, y1, val) {
    var changed = false;
    var ax = Math.min(x0, x1), bx = Math.max(x0, x1), ay = Math.min(y0, y1), by = Math.max(y0, y1);
    for (var cy = 0; cy < fog.rows; cy++) for (var cx = 0; cx < fog.cols; cx++) {
      var px = (cx + 0.5) / fog.cols, py = (cy + 0.5) / fog.rows;
      if (px >= ax && px <= bx && py >= ay && py <= by) { var i = cy * fog.cols + cx; if (fog.cells[i] !== val) { fog.cells[i] = val; changed = true; } }
    }
    return changed;
  }
  function fogFill(fog, val) { for (var i = 0; i < fog.cells.length; i++) fog.cells[i] = val; }
  function fogCount(fog) { var n = 0; if (fog) fog.cells.forEach(function (c) { n += c ? 1 : 0; }); return n; }

  /* v30: token colors chosen by the DM */
  function validColor(c) { return typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c); }
  function inkFor(c) {   // dark initials on light fills, light initials on dark fills
    var n = parseInt(c.slice(1), 16), R = n >> 16, G = (n >> 8) & 255, B = n & 255;
    return (0.2126 * R + 0.7152 * G + 0.0722 * B) > 150 ? '#2b2118' : '#fff8ea';
  }

  /* image cache for drawing */
  var imgs = {};
  function getImg(src, onload) {
    if (!src) return null;
    var e = imgs[src];
    if (!e) { e = imgs[src] = { img: new Image(), ok: false }; e.img.onload = function () { e.ok = true; if (e.cb) e.cb(); }; e.img.src = src; }
    if (onload && !e.ok) e.cb = onload;   // only redraw when it finishes loading (never synchronously)
    return e.ok ? e.img : null;
  }

  /* view: {img, w, h, grid, cols, fog, tokens, dm, previewRect, meId}
     dm = true draws covered fog see-through and shows DM-hidden tokens. */
  function draw(canvas, view) {
    var ctx = canvas.getContext('2d');
    var W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    var im = view.img ? getImg(view.img, view.redraw) : null;
    if (im) ctx.drawImage(im, 0, 0, W, H);
    else { ctx.fillStyle = view.img ? '#222' : '#cdbf9f'; ctx.fillRect(0, 0, W, H); }
    var cols = Math.max(2, view.cols || 20), rows = Math.max(1, Math.round(cols * H / W));
    if (view.grid) {
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = Math.max(1, W / 900);
      var cw = W / cols, ch = H / rows;
      for (var i = 0; i <= cols; i++) { ctx.beginPath(); ctx.moveTo(i * cw, 0); ctx.lineTo(i * cw, H); ctx.stroke(); }
      for (var j = 0; j <= rows; j++) { ctx.beginPath(); ctx.moveTo(0, j * ch); ctx.lineTo(W, j * ch); ctx.stroke(); }
      ctx.restore();
    }
    var fog = view.fog;
    var tsize = W / cols * 0.86;
    (view.tokens || []).forEach(function (t) {
      var covered = isFogged(fog, t.x, t.y);
      if (!view.dm && (t.hidden || covered)) return;
      var x = t.x * W, y = t.y * H, r = tsize / 2;
      ctx.save();
      if (view.dm && (t.hidden || covered)) ctx.globalAlpha = 0.45;
      if (t.ghost) ctx.globalAlpha = Math.min(ctx.globalAlpha, 0.4);   // v34: ghost token of a disconnected player
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.closePath();
      var pick = validColor(t.pick) ? t.pick : '';   // v30: color chosen by the DM
      ctx.fillStyle = pick || (t.kind === 'monster' ? (t.color || '#b3261e') : '#e9dcc0'); ctx.fill();
      var pic = t.portrait && /^data:image\//.test(t.portrait) ? getImg(t.portrait, view.redraw) : null;
      if (pic) {
        ctx.save();
        if (pick) { ctx.beginPath(); ctx.arc(x, y, r * 0.8, 0, Math.PI * 2); ctx.closePath(); }   // v30: chosen color shows as a ring around the portrait
        ctx.clip(); var s = Math.max(2 * r / pic.width, 2 * r / pic.height); ctx.drawImage(pic, x - pic.width * s / 2, y - pic.height * s / 2, pic.width * s, pic.height * s); ctx.restore();
      }
      else { ctx.fillStyle = pick ? inkFor(pick) : '#fff8ea'; ctx.font = 'bold ' + Math.round(r * 1.05) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(t.name || '?').slice(0, 2), x, y + r * 0.05); }
      ctx.lineWidth = Math.max(2, r * (t.mine ? 0.22 : 0.14));
      ctx.strokeStyle = t.mine ? '#ffd24a' : t.kind === 'monster' ? '#3a0a08' : '#2f6b2f';
      ctx.stroke();
      if (view.dm && t.hidden) { ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x - r * .7, y + r * .7); ctx.lineTo(x + r * .7, y - r * .7); ctx.stroke(); }
      ctx.restore();
      // label
      var label = String(t.name || '');
      if (label) {
        ctx.save();
        if (view.dm && (t.hidden || covered)) ctx.globalAlpha = 0.6;
        if (t.ghost) ctx.globalAlpha = Math.min(ctx.globalAlpha, 0.55);
        ctx.font = '600 ' + Math.max(10, Math.round(tsize * 0.3)) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        var tw = ctx.measureText(label).width, ly = y + r + 2;
        ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(x - tw / 2 - 3, ly, tw + 6, Math.max(12, tsize * 0.36));
        ctx.fillStyle = '#fff'; ctx.fillText(label, x, ly + 1);
        ctx.restore();
      }
    });
    if (fog && fog.cells) {
      var fw = W / fog.cols, fh = H / fog.rows;
      ctx.save();
      ctx.fillStyle = view.dm ? 'rgba(20,16,12,.5)' : (view.fogColor || '#0d0b09');
      for (var fy = 0; fy < fog.rows; fy++) for (var fx = 0; fx < fog.cols; fx++) {
        if (fog.cells[fy * fog.cols + fx]) ctx.fillRect(fx * fw - 0.5, fy * fh - 0.5, fw + 1, fh + 1);
      }
      ctx.restore();
    }
    if (view.previewRect) {
      var p = view.previewRect;
      ctx.save(); ctx.strokeStyle = p.val ? '#ff8a80' : '#ffe082'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
      ctx.strokeRect(Math.min(p.x0, p.x1) * W, Math.min(p.y0, p.y1) * H, Math.abs(p.x1 - p.x0) * W, Math.abs(p.y1 - p.y0) * H);
      ctx.restore();
    }
  }

  function fitCanvas(canvas, box, w, h) {
    var bw = box.clientWidth || 300;
    // a box that sizes itself to its content (DM page) has no fixed height: fit to the width only
    var fixedH = box.classList.contains('pmbox') || box.classList.contains('tdstage');
    var bh = fixedH ? (box.clientHeight || Math.round(bw * (h || 3) / (w || 4))) : Infinity;
    var ar = (w || 4) / (h || 3);
    var cw = bw, ch = Math.round(bw / ar);
    if (ch > bh) { ch = bh; cw = Math.round(bh * ar); }
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px';
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
  }
  function pos(canvas, e) {
    var r = canvas.getBoundingClientRect();
    return { x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) };
  }
  function tokenAt(tokens, x, y, cols, aspect, filter) {
    var best = null, bd = 1e9, rad = 0.6 / Math.max(2, cols || 20);
    (tokens || []).forEach(function (t) {
      if (filter && !filter(t)) return;
      var d = Math.hypot(t.x - x, (t.y - y) / (aspect || 1));
      if (d < rad && d < bd) { best = t; bd = d; }
    });
    return best;
  }

  /* shrink a map picture for sending over the connection */
  function compressMap(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var w = im.naturalWidth, h = im.naturalHeight;
        if (!w || !h) { URL.revokeObjectURL(url); reject(new Error('decode')); return; }
        var scale = Math.min(1, 1400 / Math.max(w, h)), q = 0.8, out = '';
        for (var a = 0; a < 7; a++) {
          var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * scale)); c.height = Math.max(1, Math.round(h * scale));
          var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
          out = c.toDataURL('image/jpeg', q);
          if (out.length <= 420000) break;
          if (q > 0.55) q -= 0.1; else scale *= 0.8;
        }
        URL.revokeObjectURL(url);
        resolve({ img: out, w: w, h: h });
      };
      im.onerror = function () { URL.revokeObjectURL(url); reject(new Error('decode')); };
      im.src = url;
    });
  }

  /* map storage: IndexedDB on the DM device only (falls back to localStorage) */
  var DB = 'cs-map', STORE = 'kv';
  function idb() {
    return new Promise(function (res, rej) {
      if (!window.indexedDB) { rej(); return; }
      var q = indexedDB.open(DB, 1);
      q.onupgradeneeded = function () { q.result.createObjectStore(STORE); };
      q.onsuccess = function () { res(q.result); };
      q.onerror = function () { rej(); };
    });
  }
  function storeSave(key, val) {
    return idb().then(function (db) {
      return new Promise(function (res) { var tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).put(val, key); tx.oncomplete = function () { res(); }; tx.onerror = function () { res(); }; });
    }, function () { try { localStorage.setItem('cs-map-' + key, JSON.stringify(val)); } catch (e) { /* full */ } });
  }
  function storeLoad(key) {
    return idb().then(function (db) {
      return new Promise(function (res) { var q = db.transaction(STORE).objectStore(STORE).get(key); q.onsuccess = function () { res(q.result || null); }; q.onerror = function () { res(null); }; });
    }, function () { try { return JSON.parse(localStorage.getItem('cs-map-' + key) || 'null'); } catch (e) { return null; } });
  }

  /* chunked sending of the map image */
  var CHUNK = 16000;
  function sendImage(send, id, img) {
    var n = Math.ceil(img.length / CHUNK);
    send({ type: 'mapimg', id: id, part: -1, n: n });
    for (var i = 0; i < n; i++) send({ type: 'mapimg', id: id, part: i, n: n, data: img.slice(i * CHUNK, (i + 1) * CHUNK) });
  }
  function ImageRx() { this.parts = {}; this.n = 0; this.id = null; }
  ImageRx.prototype.add = function (m) {
    if (m.part === -1) { this.parts = {}; this.n = m.n; this.id = m.id; return null; }
    if (m.id !== this.id) return null;
    this.parts[m.part] = m.data;
    if (Object.keys(this.parts).length < this.n) return null;
    var s = ''; for (var i = 0; i < this.n; i++) s += this.parts[i] || '';
    return { id: this.id, img: s };
  };

  window.CSMap = { FOG_COLS: FOG_COLS, COLORS: COLORS, validColor: validColor, inkFor: inkFor, fogRows: fogRows, newFog: newFog, isFogged: isFogged, fogBrush: fogBrush, fogRect: fogRect,
    fogFill: fogFill, fogCount: fogCount, draw: draw, fitCanvas: fitCanvas, pos: pos, tokenAt: tokenAt, compressMap: compressMap,
    save: storeSave, load: storeLoad, sendImage: sendImage, ImageRx: ImageRx, getImg: getImg };
})();
