/* لمّة — service worker بسيط: وجوده بيخلي المتصفح يعتبر التطبيق قابل للتثبيت.
   مفيش تخزين مؤقت للبيانات: كل طلب بيروح للسيرفر زي الأول. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function () { /* شبكة زي ما هي */ });
