/* 游鉴 · 离线缓存 */
var CACHE = 'youjian-v1';
var ASSETS = [
  './', './index.html', './manifest.webmanifest',
  './css/app.css',
  './js/vendor/supabase.js', './js/config.js', './js/games.js', './js/core.js',
  './js/api.js', './js/ui.js', './js/views.auth.js', './js/views.home.js',
  './js/views.product.js', './js/views.publish.js', './js/views.chat.js',
  './js/views.me.js', './js/views.admin.js', './js/app.js',
  './assets/img/icon-192.png', './assets/img/icon-512.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(ASSETS).catch(function () { });
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) { if (k !== CACHE) return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;

  e.respondWith(
    caches.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});
