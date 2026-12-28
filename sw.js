/* هفت قلم — Service Worker (کش دارایی‌های ثابت برای بارگذاری سریع و آفلاین جزئی) */
const VERSION = "hg-v2.3.0";
const SHELL = [
  "/", "/index.html", "/shop.html", "/product.html", "/cart.html", "/login.html", "/404.html",
  "/assets/css/style.css", "/assets/js/config.js", "/assets/js/data.js", "/assets/js/cart.js",
  "/assets/js/layout.js", "/assets/js/main.js", "/assets/js/api-boot.js",
  "/assets/img/brand/mark-rose-solid.png", "/assets/img/brand/icon-64.png"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/admin")) return; // پویا → همیشه شبکه

  // HTML: شبکه اول (تازه بماند) و در نبود شبکه از کش
  if (req.headers.get("accept")?.includes("text/html")) {
    e.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(VERSION).then(c => c.put(req, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match(req).then(r => r || caches.match("/index.html")))
    );
    return;
  }

  // دارایی‌ها: کش اول
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok && (res.type === "basic" || res.type === "default")) {
        const copy = res.clone();
        caches.open(VERSION).then(c => c.put(req, copy)).catch(() => {});
      }
      return res;
    }).catch(() => hit))
  );
});
