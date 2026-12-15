// يحفظ واجهة التطبيق على الجوال فيفتح فورًا. يعرض النسخة المحفوظة مباشرة ويحدّثها من الشبكة بالخلفية.
// بيانات الصالون لا تُخزَّن هنا (طلبات الخادم POST ولا تمر على هذا الملف).
// عند تعديل أي ملف في الواجهة: غيّر رقم CACHE حتى تتحدث الجوالات.
const CACHE = 'anamil-v10';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  // الخطوط: من الذاكرة أولًا (ما تتغير)
  if (FONT_HOSTS.indexOf(u.hostname) >= 0) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r.ok || r.type === 'opaque') { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
      return r;
    })));
    return;
  }
  if (u.origin !== location.origin) return;
  // ملفات الواجهة: المحفوظ فورًا + تحديث بالخلفية للمرة الجاية
  e.respondWith(caches.open(CACHE).then(c => c.match(req, { ignoreSearch: true }).then(hit => {
    const net = fetch(new Request(req.url, { cache: 'no-cache' })).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return net.then(r => r || c.match('./index.html'));
  })));
});
