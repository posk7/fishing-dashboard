'use strict';
/* Меняйте VERSION при каждом релизе index.html: так устройства узнают об обновлении */
var VERSION = '2026-12-09.1';
var CORE_CACHE = 'fd-core-' + VERSION;
var CORE = ['./', './index.html'];
var VENDOR = []; /* Этап карты: './assets/vendor/leaflet/leaflet.js', ... */

self.addEventListener('install', function (e) {
  var fresh = function (u) { return new Request(u, { cache: 'reload' }); }; /* мимо HTTP-кэша GitHub Pages */
  e.waitUntil(caches.open(CORE_CACHE).then(function (c) {
    return c.addAll(CORE.map(fresh)).then(function () {
      return Promise.all(VENDOR.map(function (u) { return c.add(fresh(u))['catch'](function () {}); }));
    });
  }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('fd-core-') === 0 && k !== CORE_CACHE; }).map(function (k) { return caches['delete'](k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('message', function (e) { if (e.data === 'skipWaiting') self.skipWaiting(); });
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CORE_CACHE).then(function (cache) {
    return cache.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit; /* cache-first */
      return fetch(req).then(function (res) {
        if (res && res.ok && req.mode !== 'navigate') cache.put(req, res.clone());
        return res;
      })['catch'](function () { return req.mode === 'navigate' ? cache.match('./index.html') : Response.error(); });
    });
  }));
});
