/* ==========================================================================
   هستهٔ پنل مدیریت هفت قلم
   دو حالت صفحه:
     • admin.html  → فقط فرم ورود؛ پس از تأیید به panel.html می‌رود
     • panel.html  → خودِ پنل (بدون نشست معتبر → بازگشت به admin.html)
   ========================================================================== */
window.App = (() => {
  const $ = sel => document.querySelector(sel);

  /* ------------------------- دسته‌بندی منو ------------------------- */
  const NAV = [
    { key: "overview", title: "نمای کلی",        icon: "🏠", items: ["dash"] },
    { key: "sales",    title: "فروش و سفارش‌ها", icon: "🧾", items: ["orders", "payments", "shipping", "customers"] },
    { key: "catalog",  title: "کالا و انبار",    icon: "📦", items: ["products", "inventory"] },
    { key: "growth",   title: "بازاریابی و رشد", icon: "📣", items: ["campaigns", "loyalty", "abandoned", "referrals", "related", "smart", "behavior", "notifications"] },
    { key: "content",  title: "محتوا و نظرات",   icon: "✍️", items: ["pages", "blog", "reviews"] },
    { key: "seo",      title: "سئو",             icon: "🔎", items: ["seo-meta", "seo-slug", "seo-headings", "seo-alt", "seo-sitemap", "seo-robots", "seo-schema", "seo-redirects", "seo-links", "seo-integrations", "seo-oos"] },
    { key: "manage",   title: "گزارش و مدیریت",  icon: "📊", items: ["reports", "users"] },
    { key: "system",   title: "تنظیمات",         icon: "⚙️", items: ["settings"] }
  ];

  const isLoginPage = !!document.getElementById("adm-login-form");
  const isPanelPage = !!document.getElementById("adm-shell");
  const PANEL_URL = "panel.html";
  const LOGIN_URL = "admin.html";

  let current = "dash";
  let navQuery = "";
  let collapsed = [];
  try { collapsed = JSON.parse(localStorage.getItem("hg_nav_collapsed") || "[]") || []; } catch (e) { collapsed = []; }

  const groupOf = key => (NAV.find(g => g.items.includes(key)) || {}).title || (MODULES[key] ? MODULES[key].group : "");
  const allKeys = () => NAV.reduce((a, g) => a.concat(g.items.filter(k => MODULES[k])), []);

  /* ------------------------------ ورود ------------------------------ */
  function renderSeedUsers() {
    const box = $("#seed-users");
    if (!box) return;
    if (DB.remote.online) { box.innerHTML = ""; return; }
    const rows = DB.data.users.filter(u => u.active).map(u =>
      `<div><b>${UI.esc(u.username)}</b> / ${UI.esc(u.pass || "—")} — ${UI.esc((DB.ROLES[u.role] || {}).label || u.role)}</div>`).join("");
    box.innerHTML = rows ? `<div class="tiny muted" style="margin-top:10px;text-align:center">کاربران نمونه (حالت نمایشی):</div>${rows}` : "";
  }

  async function doLogin(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const username = String(fd.get("u") || "").trim();
    const password = String(fd.get("p") || "");
    const remember = fd.get("remember") !== null;
    const errBox = $("#login-err");
    const showErr = msg => { errBox.textContent = msg; errBox.hidden = false; };
    errBox.hidden = true;

    /* --- حالت سرور: احراز هویت واقعی --- */
    if (DB.remote.online) {
      try {
        const r = await DB.apiFetch("/api/auth/login", { method: "POST", body: JSON.stringify({ username, password }) });
        const j = await r.json();
        if (!r.ok) return showErr(j.error || "نام کاربری یا رمز عبور اشتباه است.");
        DB.setToken(j.token, remember);
        DB.session.set(j.user);
        location.href = PANEL_URL + "#dash";
        return;
      } catch (err) {
        console.warn("server login failed, falling back to demo", err);
      }
    }

    /* --- حالت نمایشی (بدون سرور) --- */
    const u = DB.data.users.find(x => x.username === username && String(x.pass) === password);
    if (!u || u.active === false) return showErr("نام کاربری یا رمز عبور اشتباه است.");
    DB.session.set(u);
    DB.update("users", u.id, { lastLogin: DB.iso(new Date()) });
    DB.log("ورود " + u.username);
    location.href = PANEL_URL + "#dash";
  }

  function logout(msg = "از پنل خارج شدید") {
    if (DB.remote.online) DB.apiFetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    DB.clearToken();
    DB.session.clear();
    try { UI.toast(msg); } catch (e) {}
    setTimeout(() => { location.href = LOGIN_URL; }, 250);
  }

  /* ------------------------------ منو ------------------------------- */
  function badgeCount(k) {
    try {
      if (k === "orders") return DB.data.orders.filter(o => o.status === "pending" || o.status === "processing").length;
      if (k === "inventory") return DB.lowStock().length + DB.outOfStock().length;
      if (k === "reviews") return DB.data.reviews.filter(r => r.status === "pending").length;
      if (k === "abandoned") return (DB.data.abandoned || []).filter(a => a.status !== "recovered").length;
    } catch (e) {}
    return 0;
  }

  function navItem(k) {
    const m = MODULES[k];
    const allowed = DB.session.can(k);
    const cnt = badgeCount(k);
    return `<li><button data-nav="${k}" class="${k === current ? "on" : ""} ${allowed ? "" : "denied"}">
      <span class="ico">${m.icon || "•"}</span><span class="lbl">${UI.esc(m.title)}</span>
      ${cnt ? `<span class="cnt">${UI.fa(cnt)}</span>` : ""}</button></li>`;
  }

  function renderNav() {
    const side = $("#adm-side");
    if (!side) return;
    const q = navQuery.trim();
    const match = k => !q || (MODULES[k].title + " " + (MODULES[k].group || "") + " " + k).toLowerCase().includes(q.toLowerCase());

    const groups = NAV.map(g => {
      const items = g.items.filter(k => MODULES[k]);
      const visible = items.filter(match);
      if (!visible.length) return "";
      const isCollapsed = collapsed.includes(g.key) && !q;
      return `<div class="adm-group ${isCollapsed ? "collapsed" : ""}" data-group="${g.key}">
          <button class="adm-group-t" data-gtoggle="${g.key}">
            <span class="g-ico">${g.icon}</span><span class="g-t">${UI.esc(g.title)}</span>
            <span class="g-n">${UI.fa(items.length)}</span><span class="g-arrow">▾</span>
          </button>
          <ul class="adm-nav">${visible.map(navItem).join("")}</ul>
        </div>`;
    }).join("");

    const s = DB.session.get() || {};
    const role = DB.ROLES[s.role] || { label: s.role || "" };
    side.innerHTML = `
      <div class="adm-logo">
        <img src="assets/img/brand/mark-rose-solid.png" alt="هفت قلم">
        <div><b>هفت قلم</b><span>پنل مدیریت فروشگاه</span></div>
      </div>
      <div class="adm-navsearch">
        <input id="nav-q" type="search" placeholder="جستجوی بخش…" value="${UI.esc(navQuery)}" autocomplete="off">
      </div>
      ${groups || `<div class="empty" style="padding:16px">بخشی با این نام پیدا نشد.</div>`}
      <div class="adm-group tight"><button class="adm-group-t static"><span class="g-ico">🔧</span><span class="g-t">میان‌برها</span></button>
        <ul class="adm-nav">
          <li><button data-sys="site"><span class="ico">🌐</span><span class="lbl">مشاهدهٔ سایت</span></button></li>
          <li><button data-sys="export"><span class="ico">⬇️</span><span class="lbl">خروجی داده‌ها</span></button></li>
          <li><button data-sys="import"><span class="ico">⬆️</span><span class="lbl">بازیابی داده‌ها</span></button></li>
          <li><button data-nav="settings"><span class="ico">🔑</span><span class="lbl">تغییر نام کاربری / رمز</span></button></li>
          <li><button data-sys="logout"><span class="ico">🚪</span><span class="lbl">خروج</span></button></li>
        </ul>
      </div>
      <div class="adm-sidefoot">${DB.remote.online ? "متصل به سرور" : "حالت نمایشی"} · ${UI.esc(role.label)}</div>`;

    side.querySelectorAll("[data-nav]").forEach(b => b.onclick = () => {
      go(b.dataset.nav);
      $("#adm-shell").classList.remove("nav-open");
    });
    side.querySelectorAll("[data-sys]").forEach(b => b.onclick = () => sysAction(b.dataset.sys));
    side.querySelectorAll("[data-gtoggle]").forEach(b => b.onclick = () => {
      const k = b.dataset.gtoggle;
      collapsed = collapsed.includes(k) ? collapsed.filter(x => x !== k) : collapsed.concat(k);
      try { localStorage.setItem("hg_nav_collapsed", JSON.stringify(collapsed)); } catch (e) {}
      const grp = side.querySelector(`[data-group="${k}"]`);
      if (grp) grp.classList.toggle("collapsed");
    });
    const q2 = side.querySelector("#nav-q");
    if (q2) {
      q2.oninput = () => {
        navQuery = q2.value;
        renderNav();
        const again = $("#adm-side #nav-q");
        if (again) { again.focus(); again.setSelectionRange(again.value.length, again.value.length); }
      };
      if (navQuery) { q2.focus(); q2.setSelectionRange(navQuery.length, navQuery.length); }
    }

    const userBox = $("#adm-user");
    if (userBox && s && s.name) {
      userBox.innerHTML = `<span class="avatar">${UI.esc(String(s.name).slice(0, 1))}</span>
        <span class="u-meta"><b>${UI.esc(s.name)}</b><i>${UI.esc(role.label)}</i></span>`;
      userBox.onclick = () => go("settings");
    }
  }

  /* --------------------------- عملیات سیستمی --------------------------- */
  function sysAction(a) {
    if (a === "site") return window.open("index.html", "_blank");
    if (a === "logout") return logout();
    if (a === "export") return UI.download("haft-ghalam-data.json", DB.exportJSON(), "application/json");
    if (a === "import") {
      return UI.modal({
        title: "بازیابی داده‌ها از فایل JSON", wide: true,
        fields: [{ name: "json", label: "محتوای فایل", type: "textarea", full: true, rows: 8, placeholder: '{"version":2,...}' }],
        onSubmit: v => {
          try { DB.importJSON(v.json); UI.toast("داده‌ها بازیابی شد"); App.reRender(); }
          catch (e) { UI.toast("فایل نامعتبر است"); return false; }
        }
      });
    }
    if (a === "reset") UI.confirm("همهٔ تغییرات پنل پاک و دادهٔ نمونه بازسازی شود؟", () => {
      DB.reset(); DB.session.clear(); UI.toast("دادهٔ نمونه بازسازی شد"); location.href = LOGIN_URL;
    });
  }

  /* --------------------------- مسیریابی/رندر --------------------------- */
  function go(key) {
    if (!MODULES[key]) key = "dash";
    current = key;
    if (location.hash.slice(1) !== key) { try { history.replaceState(null, "", "#" + key); } catch (e) { location.hash = key; } }
    render();
  }

  function render() {
    const m = MODULES[current] || MODULES.dash;
    const title = $("#adm-title"), crumb = $("#adm-crumb"), view = $("#adm-view");
    if (title) title.textContent = m.title;
    if (crumb) crumb.textContent = groupOf(current);
    if (!view) return;

    if (!DB.session.can(current)) {
      const s = DB.session.get() || {};
      view.innerHTML = `<div class="card"><div class="empty">
        ⛔️ نقش شما (${UI.esc((DB.ROLES[s.role] || {}).label || s.role || "-")}) به این بخش دسترسی ندارد.<br>
        با کاربر «مدیر کل» وارد شوید یا در بخش تنظیمات، سطح دسترسی را تغییر دهید.</div></div>`;
    } else {
      view.innerHTML = m.render ? m.render() : "";
      if (m.mount) { try { m.mount(view); } catch (e) { console.error("mount error", current, e); } }
    }
    applyMode();
    renderNav();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const reRender = () => render();

  function applyMode() {
    const badge = $("#adm-mode");
    if (badge) badge.innerHTML = DB.remote.online
      ? `<span class="chip ok">متصل به سرور</span>`
      : `<span class="chip warn">حالت نمایشی (localStorage)</span>`;
    const foot = $("#adm-footer");
    if (foot) foot.textContent = `هفت قلم — پنل مدیریت · ${DB.remote.online ? "داده روی سرور" : "داده در مرورگر (نمایشی)"} · نسخهٔ ۲٫۵`;
  }

  /* ------------------------------- boot ------------------------------- */
  function showGuard() {
    const guard = $("#adm-guard"), shell = $("#adm-shell");
    if (guard) guard.hidden = false;
    if (shell) shell.style.display = "none";
    setTimeout(() => { if (!DB.session.get()) location.replace(LOGIN_URL); }, 1800);
  }

  function boot() {
    const s = DB.session.get();
    if (isPanelPage) {
      if (!s) return showGuard();
      const guard = $("#adm-guard"); if (guard) guard.hidden = true;
      const key = location.hash.slice(1);
      if (key && MODULES[key]) current = key;
      render();
      return;
    }
    if (isLoginPage) {
      // اگر از قبل وارد شده، مستقیم به پنل برود
      if (s) { location.replace(PANEL_URL + "#dash"); return; }
      applyMode();
      renderSeedUsers();
    }
  }

  async function init() {
    await DB.hydrate();
    if (isLoginPage && DB.remote.online && DB.remote.token) {
      // توکن معتبر داریم؟ اگر بله، مستقیم به پنل
      try {
        const r = await DB.apiFetch("/api/auth/me");
        if (r.ok) {
          const j = await r.json();
          DB.session.set(j.user);
          location.replace(PANEL_URL + "#dash");
          return;
        }
      } catch (e) {}
    }
    boot();
  }

  document.addEventListener("DOMContentLoaded", () => {
    const loginForm = $("#adm-login-form");
    if (loginForm) loginForm.addEventListener("submit", doLogin);

    const logoutBtn = $("#adm-logout");
    if (logoutBtn) logoutBtn.onclick = () => logout();

    const burger = $("#adm-burger");
    if (burger) burger.onclick = () => $("#adm-shell").classList.toggle("nav-open");

    const searchBtn = $("#adm-search-btn");
    if (searchBtn) searchBtn.onclick = () => {
      const side = $("#adm-side");
      side.classList.toggle("nav-open");
      const q = $("#adm-side #nav-q");
      if (q) q.focus();
    };

    window.addEventListener("hashchange", () => {
      const key = location.hash.slice(1);
      if (key && MODULES[key] && key !== current) { current = key; render(); }
    });
    document.addEventListener("click", e => { if (e.target.matches(".modal-bd")) UI.closeModal(); });

    // نگه‌داشتن نشست بین تب‌ها
    window.addEventListener("storage", e => {
      if (e.key === "haftghalam_admin_session" && !e.newValue && isPanelPage) location.replace(LOGIN_URL);
    });

    init();
  });

  return { go, render, reRender, boot, init, sysAction, navGroups: NAV, get current() { return current; } };
})();
