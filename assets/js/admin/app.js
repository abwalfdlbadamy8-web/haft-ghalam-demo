/* ==========================================================================
   هستهٔ پنل مدیریت هفت قلم: ورود، منو، مسیریابی، سطح دسترسی
   ========================================================================== */
window.App = (() => {
  const ORDER = [
    "dash", "products", "inventory", "orders", "customers", "payments", "shipping", "reviews", "reports", "pages", "users",
    "related", "smart", "loyalty", "abandoned", "campaigns", "referrals", "behavior", "notifications",
    "seo-meta", "seo-slug", "blog", "seo-headings", "seo-alt", "seo-sitemap", "seo-robots", "seo-schema", "seo-redirects", "seo-links", "seo-integrations", "seo-oos"
  ];
  const GROUPS = ["عملیات فروش", "بازاریابی و رشد", "سئو"];
  let current = "dash";

  const $ = sel => document.querySelector(sel);

  /* ------------------------------- ورود ------------------------------- */
  function showLogin() {
    $("#adm-login-wrap").hidden = false;
    $("#adm-shell").hidden = true;
    const seed = DB.data.users.filter(u => u.active).map(u => `<div><b>${u.username}</b> / ${u.pass} — ${DB.ROLES[u.role].label}</div>`).join("");
    $("#seed-users").innerHTML = seed;
  }
  async function doLogin(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const username = String(fd.get("u") || "").trim();
    const password = String(fd.get("p") || "").trim();

    // حالت سرور: احراز هویت واقعی با توکن
    if (DB.remote.online) {
      try {
        const r = await DB.apiFetch("/api/auth/login", { method: "POST", body: JSON.stringify({ username, password }) });
        const j = await r.json();
        if (!r.ok) { $("#login-err").textContent = j.error || "نام کاربری یا رمز عبور اشتباه است."; $("#login-err").hidden = false; return; }
        DB.remote.token = j.token;
        localStorage.setItem("hg_token", j.token);
        DB.session.set(j.user);
        await DB.hydrate();
        boot();
        return;
      } catch (err) { console.warn("server login failed, falling back", err); }
    }

    // حالت نمایشی (بدون سرور)
    const u = DB.data.users.find(x => x.username === username && x.pass === password);
    if (!u || !u.active) { $("#login-err").textContent = "نام کاربری یا رمز عبور اشتباه است."; $("#login-err").hidden = false; return; }
    DB.session.set(u);
    DB.update("users", u.id, { lastLogin: DB.iso(new Date()) });
    DB.log("ورود " + u.username);
    boot();
  }
  function logout() {
    if (DB.remote.online) { DB.apiFetch("/api/auth/logout", { method: "POST" }).catch(() => {}); }
    DB.remote.token = ""; localStorage.removeItem("hg_token");
    DB.session.clear(); location.hash = ""; boot(); UI.toast("از پنل خارج شدید");
  }

  /* ------------------------------- پوسته ------------------------------ */
  function sidebar() {
    const s = DB.session.get();
    const nav = GROUPS.map(g => {
      const items = ORDER.filter(k => MODULES[k] && MODULES[k].group === g);
      return `<div class="adm-group">${g}</div><ul class="adm-nav">${items.map(k => {
        const m = MODULES[k], allowed = DB.session.can(k);
        const cnt = k === "orders" ? DB.data.orders.filter(o => o.status === "pending" || o.status === "processing").length
          : k === "inventory" ? DB.lowStock().length + DB.outOfStock().length
          : k === "reviews" ? DB.data.reviews.filter(r => r.status === "pending").length : 0;
        return `<li><button data-nav="${k}" class="${k === current ? "on" : ""}" ${allowed ? "" : 'style="opacity:.45"'}>
          <span class="ico">${m.icon || "•"}</span>${m.title}${cnt ? `<span class="cnt">${UI.fa(cnt)}</span>` : ""}</button></li>`;
      }).join("")}</ul>`;
    }).join("");
    $("#adm-side").innerHTML = `
      <div class="adm-logo">
        <img src="assets/img/brand/mark-rose-solid.png" alt="هفت قلم">
        <div><b>هفت قلم</b><span>پنل مدیریت فروشگاه</span></div>
      </div>
      ${nav}
      <div class="adm-group">سیستم</div>
      <ul class="adm-nav">
        <li><button data-sys="site"><span class="ico">🌐</span>مشاهدهٔ سایت</button></li>
        <li><button data-sys="export"><span class="ico">⬇️</span>خروجی داده‌ها</button></li>
        <li><button data-sys="import"><span class="ico">⬆️</span>بازیابی داده‌ها</button></li>
        <li><button data-sys="reset"><span class="ico">♻️</span>بازنشانی نمونه</button></li>
        <li><button data-sys="logout"><span class="ico">🚪</span>خروج</button></li>
      </ul>`;
    $("#adm-side").querySelectorAll("[data-nav]").forEach(b => b.onclick = () => {
      go(b.dataset.nav);
      document.getElementById("adm-shell").classList.remove("nav-open");
    });
    $("#adm-side").querySelectorAll("[data-sys]").forEach(b => b.onclick = () => sysAction(b.dataset.sys));

    const role = DB.ROLES[s.role] || { label: s.role };
    $("#adm-user").innerHTML = `<div class="avatar">${UI.esc(s.name.slice(0, 1))}</div>
      <div><b style="display:block;font-size:12px">${UI.esc(s.name)}</b>
      <span class="tiny muted">${role.label}</span></div>`;
  }

  function sysAction(a) {
    if (a === "site") return window.open("index.html", "_blank");
    if (a === "logout") return logout();
    if (a === "export") return UI.download("haft-ghalam-data.json", DB.exportJSON(), "application/json");
    if (a === "import") {
      UI.modal({
        title: "بازیابی داده‌ها از فایل JSON", wide: true,
        fields: [{ name: "json", label: "محتوای فایل", type: "textarea", full: true, rows: 8, placeholder: '{"version":2,...}' }],
        onSubmit: v => {
          try { DB.importJSON(v.json); UI.toast("داده‌ها بازیابی شد"); boot(); }
          catch (e) { UI.toast("فایل نامعتبر است"); return false; }
        }
      });
    }
    if (a === "reset") UI.confirm("همهٔ تغییرات پنل پاک و دادهٔ نمونه بازسازی شود؟", () => { DB.reset(); DB.session.clear(); boot(); UI.toast("دادهٔ نمونه بازسازی شد"); });
  }

  /* ------------------------------ مسیریابی ---------------------------- */
  function go(key) {
    if (!MODULES[key]) key = "dash";
    if (!DB.session.can(key)) {
      current = key;
      $("#adm-view").innerHTML = `<div class="card"><div class="empty">
        ⛔️ نقش شما (${DB.ROLES[DB.session.get().role].label}) به این بخش دسترسی ندارد.<br>
        با کاربر مدیر کل وارد شوید.</div></div>`;
      $("#adm-title").textContent = MODULES[key].title;
      $("#adm-crumb").textContent = MODULES[key].group;
      sidebar();
      return;
    }
    current = key;
    if (location.hash.slice(1) !== key) location.hash = key;
    render();
  }

  function render() {
    const m = MODULES[current] || MODULES.dash;
    $("#adm-title").textContent = m.title;
    $("#adm-crumb").textContent = m.group;
    const view = $("#adm-view");
    view.innerHTML = m.render ? m.render() : "";
    if (m.mount) { try { m.mount(view); } catch (e) { console.error("mount error", current, e); } }
    sidebar();
    document.getElementById("adm-shell").scrollTo?.({ top: 0 });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const reRender = () => render();

  /* -------------------------------- boot ------------------------------ */
  function boot() {
    const s = DB.session.get();
    if (!s) return showLogin();
    $("#adm-login-wrap").hidden = true;
    $("#adm-shell").hidden = false;
    const key = location.hash.slice(1);
    if (key && MODULES[key]) current = key;
    render();
  }

  async function init() {
    await DB.hydrate();
    applyMode();
    boot();
  }

  function applyMode() {
    const badge = document.getElementById("adm-mode");
    if (badge) {
      badge.innerHTML = DB.remote.online
        ? `<span class="chip ok">متصل به سرور</span>`
        : `<span class="chip warn">حالت نمایشی (localStorage)</span>`;
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    $("#adm-login-form").addEventListener("submit", doLogin);
    $("#adm-logout").onclick = logout;
    $("#adm-burger").onclick = () => $("#adm-shell").classList.toggle("nav-open");
    window.addEventListener("hashchange", () => {
      const key = location.hash.slice(1);
      if (key && MODULES[key] && key !== current) { current = key; render(); }
    });
    document.addEventListener("click", e => {
      if (e.target.matches(".modal-bd")) UI.closeModal();
    });
    init();
  });

  return { go, render, reRender, boot, init, get current() { return current; } };
})();
