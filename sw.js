// Service worker: يخزّن ملفات التطبيق وسكربتات Firebase والخطوط ليفتح التطبيق بدون إنترنت.
// غيّر رقم النسخة عند كل تحديث للملفات.
var CACHE = 'resto-expenses-v2';
var FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];
// يجب أن يطابق رقم النسخة في index.html
var FB = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-';
var EXTERNAL = [FB + 'app-compat.js', FB + 'auth-compat.js', FB + 'database-compat.js'];
var CDN_HOSTS = ['www.gstatic.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      var ext = EXTERNAL.map(function (u) {
        return fetch(new Request(u, { mode: 'no-cors' })).then(function (r) { return c.put(u, r); }).catch(function () {});
      });
      return Promise.all([c.addAll(FILES)].concat(ext));
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);

  if (url.origin !== location.origin) {
    // سكربتات Firebase والخطوط: من الكاش أولاً، وإلا من الشبكة ثم نخزّنها
    if (CDN_HOSTS.indexOf(url.hostname) === -1) return;
    e.respondWith(
      caches.match(req).then(function (hit) {
        return hit || fetch(req).then(function (res) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
          return res;
        });
      })
    );
    return;
  }

  // ملفات التطبيق: الشبكة أولاً (لوصول التحديثات) ثم الكاش عند انقطاع الاتصال
  e.respondWith(
    fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); });
      return res;
    }).catch(function () { return caches.match(req).then(function (r) { return r || caches.match('./index.html'); }); })
  );
});
