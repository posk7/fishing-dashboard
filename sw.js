'use strict';
/* Меняйте VERSION при каждом релизе index.html: так устройства узнают об обновлении */
var VERSION = '3.8.5';
var CORE_CACHE = 'fd-core-' + VERSION;
var CORE = ['./', './index.html'];
var VENDOR = ['./duo-v3-180.png','./duo-v3-192.png','./duo-v3-512.png'];
/* Карта: библиотека Leaflet (CDN) и просмотренные тайлы — в отдельных кэшах, чтобы карта открывалась без сети */
var MAP_CACHE = 'fd-map-v1', TILE_CACHE = 'fd-tiles-v1', TILE_MAX = 3000;
var MAP_LIB = /^https:\/\/(unpkg\.com|cdn\.jsdelivr\.net)\/.*leaflet/;
var TILES = /^https:\/\/(tile\.openstreetmap\.org|server\.arcgisonline\.com)\//;
function trimTiles(c) { return c.keys().then(function (k) { if (k.length > TILE_MAX) return Promise.all(k.slice(0, k.length - TILE_MAX).map(function (r) { return c['delete'](r); })); }); }

self.addEventListener('install', function (e) {
  var fresh = function (u) { return new Request(u, { cache: 'reload' }); }; /* мимо HTTP-кэша GitHub Pages */
  e.waitUntil(caches.open(CORE_CACHE).then(function (c) {
    return fetch(fresh('./')).then(async res=>{
      if(!res.ok||new URL(res.url).origin!==location.origin||!(await res.clone().text()).includes('<meta name="fd-build" content="'+VERSION+'">'))throw Error('build mismatch');
      await Promise.all(CORE.map(path=>c.put(path,res.clone())));
    }).then(function () {
      return Promise.all(VENDOR.map(function (u) { return c.add(fresh(u))['catch'](function () {}); }));
    });
  }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return (k.indexOf('fd-core-') === 0 && k !== CORE_CACHE) || ((k.indexOf('fd-map-') === 0 || k.indexOf('fd-tiles-') === 0) && k !== MAP_CACHE && k !== TILE_CACHE); }).map(function (k) { return caches['delete'](k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('message', function (e) { if(e.data==='getVersion' && e.ports[0])e.ports[0].postMessage(VERSION); if (e.data === 'skipWaiting') self.skipWaiting(); });
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  if (MAP_LIB.test(req.url) || TILES.test(req.url)) {
    var lib = MAP_LIB.test(req.url);
    const cacheReady=caches.open(lib?MAP_CACHE:TILE_CACHE).catch(()=>null);
    const cached=cacheReady.then(c=>c?.match(req)).catch(()=>null);
    const network=cached.then(hit=>hit&&lib?null:fetch(req));
    e.waitUntil(Promise.all([cacheReady,network]).then(async ([cache,res])=>{
      if(!cache||!res||!(res.ok||res.type==='opaque'))return;
      await cache.put(req,res.clone());
      if(!lib)await trimTiles(cache);
    }).catch(()=>{}));
    e.respondWith(cached.then(hit=>hit||network));
    return;
  }
  if (new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CORE_CACHE).then(function (cache) {
    return cache.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit; /* cache-first */
      return fetch(req).then(function (res) {
        /* Core is populated during install only. */
        return res;
      })['catch'](function () { return req.mode === 'navigate' ? cache.match('./index.html') : Response.error(); });
    });
  }));
});
