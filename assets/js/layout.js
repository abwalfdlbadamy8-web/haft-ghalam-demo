// بخش‌های ثابت سایت: هدر، فوتر، منوی موبایل، کشوی سبد و پیام‌ها.
const Layout = (() => {
  const cfg = () => {
    const base = window.STORE_CONFIG || { name: "هفت قلم", phone: "", email: "", address: "", instagram: "#", telegram: "#", whatsapp: "#" };
    try { return { ...base, ...(JSON.parse(localStorage.getItem("haftghalam_settings") || "{}")) }; } catch { return base; }
  };
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function headerHTML() {
    const c = cfg();
    const cats = (window.CATEGORIES || []).map(x => `<a href="shop.html?cat=${x.id}">${esc(x.icon || "")} ${esc(x.name)}</a>`).join("");
    return `
    <div class="topbar"><div class="container topbar-in">
      <span>📞 ${esc(c.phone)}</span><span>✉️ ${esc(c.email)}</span>
      <span class="topbar-note">ارسال رایگان برای خرید بالای ${faNum(c.freeShippingThreshold)} ${esc(c.currency)}</span>
    </div></div>
    <div class="container header-in">
      <button class="icon-btn burger" id="menu-btn" aria-label="منو">☰</button>
      <a class="brand" href="index.html"><img class="brand-mark" src="assets/img/brand/mark-solid.png" alt="${esc(c.name)}"><span><b>${esc(c.name)}</b><small>${esc(c.tagline)}</small></span></a>
      <form class="search" action="shop.html" method="get" role="search">
        <input name="q" type="search" placeholder="جستجو در محصولات…" aria-label="جستجو">
        <button aria-label="جستجو">🔍</button>
      </form>
      <div class="header-actions">
        <a class="icon-btn" id="login-link" href="login.html" aria-label="ورود">👤<span>ورود</span></a>
        <button class="icon-btn" id="cart-btn" aria-label="سبد خرید">🛒<span>سبد</span><b class="badge" id="cart-count">۰</b></button>
      </div>
    </div>
    <nav class="mainnav"><div class="container nav-in">
      <a href="index.html">صفحه اصلی</a>
      <a href="shop.html">فروشگاه</a>
      <div class="has-drop"><button type="button">دسته‌بندی‌ها ▾</button><div class="drop">${cats}</div></div>
      <a href="blog.html">وبلاگ</a>
      <a href="index.html#about">درباره ما</a>
      <a href="#footer">تماس با ما</a>
    </div></nav>
    <div class="drawer" id="mobile-drawer" aria-hidden="true">
      <div class="drawer-head"><b>منو</b><button class="icon-btn" data-close aria-label="بستن">✕</button></div>
      <a href="index.html">صفحه اصلی</a><a href="shop.html">فروشگاه</a><a href="cart.html">سبد خرید</a><a href="login.html">ورود / ثبت‌نام</a>
      <hr><b>دسته‌بندی‌ها</b>${cats}
    </div>
    <aside class="drawer cart-drawer" id="cart-drawer" aria-hidden="true">
      <div class="drawer-head"><b>سبد خرید</b><button class="icon-btn" data-close aria-label="بستن">✕</button></div>
      <div id="cart-items" class="cart-items"></div>
      <div class="cart-foot"><div class="row-between"><span>جمع</span><b id="cart-total">۰ تومان</b></div>
      <a class="btn primary block" href="cart.html">مشاهده سبد و تسویه</a></div>
    </aside>
    <div class="scrim" id="scrim" hidden></div>`;
  }

  function footerHTML() {
    const c = cfg();
    const cats = (window.CATEGORIES || []).map(x => `<a href="shop.html?cat=${x.id}">${esc(x.name)}</a>`).join("");
    return `
    <div class="container footer-grid">
      <section><div class="brand footer-brand"><img class="brand-mark" src="assets/img/brand/mark-rose-solid.png" alt="${esc(c.name)}"><span><b>${esc(c.name)}</b><small>${esc(c.tagline)}</small></span></div>
        <p>مرجع تخصصی لوازم آرایشی و بهداشتی با محصولات اورجینال، قیمت مناسب و مشاوره قبل از خرید.</p>
        <div class="social"><a href="${esc(c.instagram)}" aria-label="اینستاگرام">📷</a><a href="${esc(c.telegram)}" aria-label="تلگرام">✈️</a><a href="${esc(c.whatsapp)}" aria-label="واتساپ">💬</a></div></section>
      <section><h3>دسترسی سریع</h3><a href="index.html">صفحه اصلی</a><a href="shop.html">فروشگاه</a><a href="cart.html">سبد خرید</a><a href="blog.html">وبلاگ</a><a href="login.html">ورود / ثبت‌نام</a></section>
      <section><h3>دسته‌بندی‌ها</h3>${cats}</section>
      <section><h3>تماس و خبرنامه</h3><p>📍 ${esc(c.address)}<br>📞 ${esc(c.phone)}<br>✉️ ${esc(c.email)}</p>
        <form class="newsletter" data-demo><input type="email" required placeholder="ایمیل شما"><button class="btn primary">عضویت</button></form></section>
    </div>
    <div class="container footer-bottom"><span>© <span id="year"></span> ${esc(c.name)} — تمامی حقوق محفوظ است.</span>
      <span class="trust"><i>نماد اعتماد</i><i>درگاه پرداخت</i><i>ضمانت اصالت کالا</i></span></div>`;
  }

  function toast(msg) {
    let t = document.getElementById("toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; document.body.append(t); }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(t._tm); t._tm = setTimeout(() => t.classList.remove("show"), 2600);
  }

  function renderCart() {
    const badge = document.getElementById("cart-count");
    if (badge) badge.textContent = faNum(Cart.count());
    const box = document.getElementById("cart-items");
    if (!box) return;
    const items = Cart.load();
    if (!items.length) { box.innerHTML = `<p class="muted">سبد خرید خالی است.</p>`; }
    else box.innerHTML = items.map(i => {
      const p = byId(i.id); if (!p) return "";
      return `<div class="mini-item"><img src="${placeholder(p, 160)}" alt=""><div><b>${esc(p.name)}</b><small>${esc(i.option || "")} × ${faNum(i.qty)}</small></div><b>${faNum(p.price * i.qty)} تومان</b></div>`;
    }).join("");
    const total = document.getElementById("cart-total");
    if (total) total.textContent = faNum(Cart.total()) + " تومان";
  }

  function openDrawer(id) {
    const d = document.getElementById(id), s = document.getElementById("scrim");
    if (!d) return; d.classList.add("open"); d.setAttribute("aria-hidden", "false");
    if (s) s.hidden = false; document.body.classList.add("locked");
  }
  function closeDrawers() {
    document.querySelectorAll(".drawer.open").forEach(d => { d.classList.remove("open"); d.setAttribute("aria-hidden", "true"); });
    const s = document.getElementById("scrim"); if (s) s.hidden = true; document.body.classList.remove("locked");
  }

  function mount() {
    const h = document.getElementById("site-header"); if (h) h.innerHTML = headerHTML();
    const f = document.getElementById("site-footer"); if (f) f.innerHTML = footerHTML();
    const y = document.getElementById("year"); if (y) y.textContent = new Date().getFullYear().toLocaleString("fa-IR");
    document.getElementById("menu-btn")?.addEventListener("click", () => openDrawer("mobile-drawer"));
    document.getElementById("cart-btn")?.addEventListener("click", () => { renderCart(); openDrawer("cart-drawer"); });
    document.getElementById("scrim")?.addEventListener("click", closeDrawers);
    document.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", closeDrawers));
    document.addEventListener("keydown", e => { if (e.key === "Escape") closeDrawers(); });
    const user = localStorage.getItem("haftghalam_user");
    const login = document.getElementById("login-link");
    if (user && login) login.innerHTML = `👤<span>${esc(user)}</span>`;
    renderCart();
  }
  return { mount, toast, renderCart, closeDrawers };
})();

// ---------- ثبت Service Worker (فقط روی https یا localhost) ----------
try {
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
  }
} catch (e) {}

/* ---------- canonical و og:url پویا برای صفحه‌های متغیر (محصول/مقاله) ---------- */
(function () {
  try {
    var base = document.querySelector('link[rel="canonical"]');
    if (!base) return;
    var p = location.pathname, q = new URLSearchParams(location.search), rel = null;
    if (/\/product\.html$/.test(p) && q.get("id")) rel = "product.html?id=" + encodeURIComponent(q.get("id"));
    else if (/\/blog\.html$/.test(p) && q.get("post")) rel = "blog/" + encodeURIComponent(q.get("post"));
    if (!rel) return;
    var abs = new URL(rel, base.href).href;
    base.setAttribute("href", abs);
    document.querySelectorAll('meta[property="og:url"]').forEach(function (m) { m.setAttribute("content", abs); });
  } catch (e) {}
})();
