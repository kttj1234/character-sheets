'use strict';
// Bump CACHE_VERSION whenever any app file changes so installed copies refresh.
importScripts('version.js');
const CACHE_VERSION = 'sheets-v' + APP_VERSION;
// v46: the bundled 3D minis (minis/*.webp) are cached on first use in their own cache, kept across versions,
// so installing an update stays fast and minis already seen work offline.
const MINI_CACHE = 'sheets-minis-1';
const MAP_CACHE = 'sheets-maps-1';
const FILES = [
  './',
  'index.html',
  'version.js',
  'rules-2024.js',
  'spells-2024.js',
  'familiars-2024.js',
  'monsters-2024.js',
  'book-refs.js',
  'monster-heroes.js',
  'app.js',
  'styles.css',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
  'print.js',
  'vendor/pdf-lib.min.js',
  'assets/sheet-2014.pdf',
  'assets/familiar-sheet.pdf',
  'assets/srd-spells.json',
  'assets/phb-spells.json',
  'assets/srd-rules.json',
  'vendor/qrcode.js',
  'dm.html',
  'sound.js',
  'dm.js',
  'ai-dm.js',
  'table.js',
  'vendor/peerjs.min.js',
  'map.js',
  'map-addons.js',
  'fx.js',
  'gate.js',
  'gate-config.js',
  'table.html',
  'tabledisplay.js',
  'help.html',
  'help.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION && k !== 'sheets-ambience' && k !== MINI_CACHE && k !== MAP_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Ambient sound files are cached separately (sheets-ambience) only after they are played.
  if (url.pathname.indexOf('/assets/sound/') !== -1) return;
  if (url.pathname.indexOf('/minis/') !== -1 && /\.webp$/.test(url.pathname)) {
    e.respondWith(
      caches.open(MINI_CACHE).then((cache) =>
        cache.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => {
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        }))
      )
    );
    return;
  }
  if (url.pathname.indexOf('/maps/') !== -1 && /\.webp$/.test(url.pathname)) {
    e.respondWith(
      caches.open(MAP_CACHE).then((cache) =>
        cache.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => {
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        }))
      )
    );
    return;
  }
  // Cache first (fast + offline); refresh the cache in the background.
  e.respondWith(
    caches.open(CACHE_VERSION).then((cache) =>
      cache.match(req, { ignoreSearch: true }).then((hit) => {
        const net = fetch(req, { cache: 'no-cache' }).then((res) => {
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        }).catch(() => null);
        if (hit) return hit;
        return net.then((res) => res || (req.mode === 'navigate' ? cache.match('index.html') : Response.error()));
      })
    )
  );
});

// v90: screen names. APP_VERSION sets CACHE_VERSION above.
