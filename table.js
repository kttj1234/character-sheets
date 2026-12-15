
/* v22: table connect. Sync layer over PeerJS (WebRTC) using the free public PeerJS cloud broker.
   No account and no server of ours. The DM device hosts; players connect to it and send a small
   session summary only. Loaded only when "Table connect" is on or the DM page is open.
   Test hook: if window.CS_TABLE_MOCK is set before this loads, an in-browser mock transport
   (BroadcastChannel) is used instead of PeerJS. */
(function () {
  'use strict';
  var PREFIX = 'csheets22-';
  var ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  function normCode(c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function makeCode() {
    var a = new Uint32Array(5), s = '';
    (window.crypto || window.msCrypto).getRandomValues(a);
    for (var i = 0; i < 5; i++) s += ALPHABET[a[i] % ALPHABET.length];
    return s;
  }
  /* a scanned QR may hold a join link like ...#/join/ABCDE */
  function codeFromText(t) {
    var m = /#\/join\/([A-Za-z0-9]{4,8})/.exec(String(t || ''));
    return normCode(m ? m[1] : t).slice(0, 8);
  }

  /* ---------------- mock transport (tests only) ---------------- */
  function MockNet() {
    var bc = new BroadcastChannel('cs-table-mock');
    var hosts = {}, conns = {}, hostData = {};
    function onMsg(m) {
      m = m || {};
      (mockNet && mockNet.listeners || []).forEach(function (f) { try { f(m); } catch (e) { /* ignore */ } });
      if (m.kind === 'open' && hosts[m.to]) hosts[m.to](m);
      else if (m.kind === 'data' && conns[m.to + '|' + m.from]) conns[m.to + '|' + m.from].data(m.data);
      else if (m.kind === 'data' && hostData[m.to]) hostData[m.to](m.from, m.data);   // mock: player still sending after the DM page reloaded
      else if (m.kind === 'close' && conns[m.to + '|' + m.from]) conns[m.to + '|' + m.from].close();
      else if (m.kind === 'hostgone') Object.keys(conns).forEach(function (k) { if (k.split('|')[1] === m.from) conns[k].close(); });
      else if (m.kind === 'byebye' && hostData[m.to]) hostData[m.to](m.from, { type: 'leave' });   // v25: tab closed
    }
    bc.addEventListener('message', function (e) { onMsg(e.data); });
    // (listeners for welcome are attached below)
    window.csTableDeliver = onMsg;   // test relay between separate browser contexts
    function post(m) { if (typeof window.csRelay === 'function') { try { window.csRelay(m); } catch (e) { /* ignore */ } } else bc.postMessage(m); }
    return { bc: bc, hosts: hosts, conns: conns, post: post, hostData: hostData };
  }
  var mockNet = null;
  function mock() { if (!mockNet) mockNet = MockNet(); return mockNet; }

  /* ---------------- DM host ---------------- */
  function host(opts) {
    opts = opts || {};
    var h = { code: '', peers: {}, closed: false, status: 'starting' };
    var peer = null, tries = 0;
    function setStatus(s) { h.status = s; if (opts.onStatus) opts.onStatus(s); }
    function addConn(id, send, closeFn) {
      var p = { id: id, send: send, close: closeFn, summary: null };
      h.peers[id] = p;
      return p;
    }
    function drop(id) { if (h.peers[id]) { var gone = h.peers[id]; delete h.peers[id]; if (opts.onLeave) opts.onLeave(id, gone); if (opts.onChange) opts.onChange(h.peers); } }
    // v25: a closed link does not remove the player at once; the DM page marks it disconnected and decides later
    function lost(id) { var p = h.peers[id]; if (!p) return; p.linkDown = true; if (opts.onChange) opts.onChange(h.peers); }
    h.drop = drop;
    function onData(id, d) {
      var p = h.peers[id];
      if (!p && h.mockAdopt && d && (d.type === 'summary' || d.type === 'hello' || d.type === 'viewer')) {
        p = addConn(id, function (x) { mock().post({ kind: 'data', to: id, from: h.code, data: x }); }, function () { mock().post({ kind: 'close', to: id, from: h.code }); });
        mock().conns[h.code + '|' + id] = { data: function (x) { onData(id, x); }, close: function () { lost(id); } };
      }
      if (!p || !d || typeof d !== 'object') return;
      if (d.type === 'leave') { drop(id); return; }
      if ((d.type === 'summary' || d.type === 'hello') && d.s && typeof d.s === 'object') {
        p.summary = d.s; if (opts.onChange) opts.onChange(h.peers);
      }
      if (d.type === 'viewer') { p.role = 'viewer'; if (opts.onChange) opts.onChange(h.peers); }
      if (opts.onMessage) { try { opts.onMessage(id, d, p); } catch (e) { /* ignore */ } }   // v23: map messages
    }
    if (window.CS_TABLE_MOCK) {
      var net = mock();
      h.code = normCode(opts.code) || makeCode(); h.mockAdopt = true; net.hostData[h.code] = onData;
      net.hosts[h.code] = function (m) {
        var from = m.from;
        var key = h.code + '|' + from;
        var p = addConn(from, function (d) { net.post({ kind: 'data', to: from, from: h.code, data: d }); },
          function () { net.post({ kind: 'close', to: from, from: h.code }); });
        if (h.peers[from]) h.peers[from].linkDown = false;
        net.conns[key] = { data: function (d) { onData(from, d); }, close: function () { lost(from); } };
        net.post({ kind: 'welcome', to: from, from: h.code });
        if (opts.onJoin) opts.onJoin(from);
      };
      setStatus('ready'); if (opts.onReady) opts.onReady(h.code);
      window.addEventListener('pagehide', function () { if (!h.closed) net.post({ kind: 'hostgone', from: h.code }); });
      h.send = function (id, d) { var p = h.peers[id]; if (p) { try { p.send(d); } catch (e) { /* ignore */ } } };
      h.close = function () { h.closed = true; net.post({ kind: 'hostgone', from: h.code }); delete net.hosts[h.code]; };
      return h;
    }
    function start() {
      if (h.closed) return;
      var code = h.code || normCode(opts.code) || makeCode();
      setStatus('starting');
      peer = new window.Peer(PREFIX + code, { debug: 0 });
      peer.on('open', function () { h.code = code; tries = 0; setStatus('ready'); if (opts.onReady) opts.onReady(code); });
      peer.on('connection', function (conn) {
        conn.on('open', function () {
          addConn(conn.peer, function (d) { try { conn.send(d); } catch (e) { /* ignore */ } }, function () { try { conn.close(); } catch (e) { /* ignore */ } });
          if (opts.onJoin) opts.onJoin(conn.peer);
        });
        conn.on('data', function (d) { onData(conn.peer, d); });
        conn.on('close', function () { lost(conn.peer); });
        conn.on('error', function () { lost(conn.peer); });
      });
      peer.on('disconnected', function () {
        if (h.closed) return;
        setStatus('reconnecting');
        setTimeout(function () { if (!h.closed && peer && peer.disconnected) { try { peer.reconnect(); } catch (e) { /* ignore */ } } }, 1500);
      });
      peer.on('error', function (err) {
        var t = err && err.type;
        if (t === 'unavailable-id' && !h.code && tries < 8) { tries++; try { peer.destroy(); } catch (e) { /* ignore */ } start(); return; }
        if (t === 'peer-unavailable') return;
        setStatus('error:' + (t || 'unknown'));
        if (t === 'network' || t === 'socket-error' || t === 'socket-closed' || t === 'server-error') {
          setTimeout(function () { if (!h.closed && (!peer || peer.destroyed || peer.disconnected)) { try { if (peer) peer.destroy(); } catch (e) { /* ignore */ } h.code = code; start(); } }, 4000);
        }
      });
      peer.on('close', function () { if (!h.closed) setStatus('closed'); });
    }
    h.close = function () { h.closed = true; try { if (peer) peer.destroy(); } catch (e) { /* ignore */ } };
    h.send = function (id, d) { var p = h.peers[id]; if (p) { try { p.send(d); } catch (e) { /* ignore */ } } };
    h.kick = function (id) { var p = h.peers[id]; if (p) { try { p.send({ type: 'kicked' }); p.close(); } catch (e) { /* ignore */ } drop(id); } };
    start();
    return h;
  }

  /* ---------------- player ---------------- */
  function join(code, opts) {
    opts = opts || {};
    code = normCode(code);
    var c = { code: code, status: 'connecting', closed: false };
    var peer = null, conn = null, retry = null, myId = 'p' + Math.random().toString(36).slice(2, 10);
    function setStatus(s) { if (c.status === s) return; c.status = s; if (opts.onStatus) opts.onStatus(s); }
    function scheduleRetry() {
      if (c.closed || retry) return;
      setStatus('reconnecting');
      retry = setTimeout(function () { retry = null; connect(); }, 3000);
    }
    c.send = function (d) {
      if (window.CS_TABLE_MOCK) { if (c.status === 'connected') mock().post({ kind: 'data', to: code, from: myId, data: d }); return; }
      if (conn && conn.open) { try { conn.send(d); } catch (e) { /* ignore */ } }
    };
    c.bye = function () {   // v25: tell the DM this page is closing (send + explicit close notice)
      try { c.send({ type: 'leave' }); } catch (e) { /* ignore */ }
      if (window.CS_TABLE_MOCK) mock().post({ kind: 'byebye', to: code, from: myId });
    };
    c.close = function (silent) {
      if (!silent) { try { c.send({ type: 'leave' }); } catch (e) { /* ignore */ } }
      c.closed = true; clearTimeout(retry);
      if (window.CS_TABLE_MOCK) { mock().post({ kind: 'close', to: code, from: myId }); delete mock().conns[myId + '|' + code]; }
      try { if (conn) conn.close(); } catch (e) { /* ignore */ }
      try { if (peer) peer.destroy(); } catch (e) { /* ignore */ }
      setStatus('left');
    };
    function connect() {
      if (c.closed) return;
      if (window.CS_TABLE_MOCK) {
        var net = mock();
        net.conns[myId + '|' + code] = {
          data: function (d) { if (d && (d.type === 'kicked' || d.type === 'removed' || d.type === 'reset')) { c.close(true); if (d.type !== 'kicked' && opts.onRemoved) opts.onRemoved(d); else if (opts.onKicked) opts.onKicked(); } else if (opts.onData) { try { opts.onData(d); } catch (e) { /* ignore */ } } },
          close: function () { if (!c.closed) scheduleRetry(); }
        };
        setStatus('connecting');
        net.post({ kind: 'open', to: code, from: myId });
        setTimeout(function () { if (!c.closed && c.status !== 'connected') scheduleRetry(); }, 2500);
        return;
      }
      try { if (conn) conn.close(); } catch (e) { /* ignore */ }
      if (!peer || peer.destroyed) {
        peer = new window.Peer({ debug: 0 });
        peer.on('open', function () { dial(); });
        peer.on('disconnected', function () { if (!c.closed) { try { peer.reconnect(); } catch (e) { /* ignore */ } scheduleRetry(); } });
        peer.on('error', function (err) {
          if (c.closed) return;
          if (err && err.type === 'peer-unavailable') { setStatus('notfound'); scheduleRetry(); return; }
          scheduleRetry();
        });
      } else if (peer.disconnected) { try { peer.reconnect(); } catch (e) { /* ignore */ } setTimeout(dial, 800); }
      else if (peer.open) dial();
    }
    function dial() {
      if (c.closed || !peer || !peer.open) return;
      conn = peer.connect(PREFIX + code, { reliable: true });
      var opened = false;
      conn.on('open', function () { opened = true; setStatus('connected'); if (opts.onConnected) opts.onConnected(); });
      conn.on('data', function (d) { if (d && (d.type === 'kicked' || d.type === 'removed' || d.type === 'reset')) { c.close(true); if (d.type !== 'kicked' && opts.onRemoved) opts.onRemoved(d); else if (opts.onKicked) opts.onKicked(); } else if (opts.onData) { try { opts.onData(d); } catch (e) { /* ignore */ } } });
      conn.on('close', function () { if (!c.closed) scheduleRetry(); });
      conn.on('error', function () { if (!c.closed) scheduleRetry(); });
      setTimeout(function () { if (!c.closed && !opened) scheduleRetry(); }, 12000);
    }
    if (window.CS_TABLE_MOCK) {
      // mock "welcome" arrives as a message to me
      var net0 = mock();
      var origOnMsg = null;
      net0.listeners = net0.listeners || [];
      net0.listeners.push(function (m) {
        m = m || {};
        if (m.kind === 'welcome' && m.to === myId && !c.closed) { setStatus('connected'); if (opts.onConnected) opts.onConnected(); }
      });
      void origOnMsg;
    }
    connect();
    return c;
  }

  window.CSTable = { host: host, join: join, makeCode: makeCode, normCode: normCode, codeFromText: codeFromText, PREFIX: PREFIX };
})();
