/* Service worker: giao diện lưu sẵn để mở nhanh/offline; dữ liệu (data/) luôn thử mạng trước. */
const VERSION = '43f2f78771';
const SHELL = 'vl-shell-' + VERSION;
const DATA = 'vl-data';
const FILES = ["./","./index.html","./css/style.css","./css/thanh-phan.css","./lib/jquery/dist/jquery.min.js","./js/engine.js","./js/shim.js","./js/worker.js","./js/thanh-phan.js","./js/web/long-cau.js","./js/web/hieu-ung.js","./js/web/vuot.js","./js/web/app.js","./js/web/sections.js","./js/web/terms.js","./manifest.webmanifest","./icons/icon-180-8f00bbfa.png","./icons/icon-192-d2280702.png"];

self.addEventListener('install', (e) => {
  // cache: 'reload' bỏ qua bộ nhớ đệm của trình duyệt (GitHub Pages cho giữ 10 phút): không để bản mới bị trộn file cũ
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('vl-shell-') && k !== SHELL).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (url.pathname.includes('/data/')) {
    // Mạng trước; mất mạng thì dùng bản đã lưu (bỏ tham số ?t=... khi lưu và khi tìm).
    const key = new Request(url.origin + url.pathname);
    e.respondWith(
      fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(DATA).then((c) => c.put(key, copy)); }
        return res;
      }).catch(() => caches.open(DATA).then((c) => c.match(key)).then((r) => r || Response.error()))
    );
    return;
  }

  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).catch(() =>
      req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))
  );
});
