/* ==========================================================================
   بخش «تنظیمات» پنل مدیریت هفت قلم
   تب‌ها: حساب کاربری (تغییر نام / نام کاربری / رمز) · فروشگاه · داده و پشتیبان · درباره
   ========================================================================== */
(() => {
  let tab = "account";
  const TABS = [
    { key: "account", label: "حساب کاربری و رمز", icon: "🔑" },
    { key: "store", label: "اطلاعات فروشگاه", icon: "🏪" },
    { key: "data", label: "داده و پشتیبان", icon: "💾" },
    { key: "about", label: "درباره و دسترسی‌ها", icon: "ℹ️" }
  ];

  const VERSION = "2.5.0";

  function tabsHtml() {
    return `<div class="adm-tabs">${TABS.map(t =>
      `<button class="adm-tab ${t.key === tab ? "on" : ""}" data-tab="${t.key}"><span>${t.icon}</span>${UI.esc(t.label)}</button>`).join("")}</div>`;
  }

  /* ------------------------------ تب حساب ------------------------------ */
  function accountHtml() {
    const s = DB.session.get() || {};
    const me = (DB.data.users || []).find(u => u.id === s.id) || {};
    const role = (DB.ROLES[s.role] || {}).label || s.role || "-";
    return `
      <div class="card">
        <div class="card-head"><h3>مشخصات حساب</h3><span class="chip">${UI.esc(role)}</span></div>
        <form id="sett-account" class="form-grid" autocomplete="off">
          <label class="field"><span>نام نمایشی</span>
            <input name="name" value="${UI.esc(me.name || s.name || "")}" placeholder="مثلاً مدیر فروشگاه" required minlength="2"></label>
          <label class="field"><span>نام کاربری (برای ورود)</span>
            <input name="username" value="${UI.esc(me.username || s.username || "")}" dir="ltr" placeholder="admin" required minlength="3" maxlength="32">
            <small>فقط حروف انگلیسی، عدد، نقطه، خط تیره و زیرخط — ۳ تا ۳۲ نویسه</small>
            </label>
          <label class="field full"><span>رمز فعلی (برای تأیید تغییرات)</span>
            <input name="currentPassword" type="password" dir="ltr" placeholder="••••••" required autocomplete="current-password"></label>
          <label class="field"><span>رمز جدید</span>
            <input name="newPassword" type="password" dir="ltr" placeholder="خالی = بدون تغییر" autocomplete="new-password">
            <small>حداقل ۴ نویسه — توصیه: ۸ نویسه و ترکیب حرف بزرگ/کوچک و عدد و نشانه</small></label>
          <label class="field"><span>تکرار رمز جدید</span>
            <input name="confirmPassword" type="password" dir="ltr" placeholder="••••••" autocomplete="new-password"></label>
          <p class="err" id="sett-err" hidden></p>
          <div class="form-actions full">
            <button class="btn primary" type="submit">ذخیرهٔ تغییرات حساب</button>
            <button class="btn" type="button" id="sett-reload">بازگردانی فرم</button>
          </div>
        </form>
        ${me.lastLogin ? `<p class="tiny muted" style="margin-top:10px">آخرین ورود: ${UI.esc(UI.date(me.lastLogin))}</p>` : ""}
      </div>

      <div class="card">
        <div class="card-head"><h3>امنیت و نشست</h3></div>
        <div class="sett-rows">
          <div class="sett-row"><span>وضعیت اتصال</span><b>${DB.remote.online ? "متصل به سرور (احراز هویت واقعی)" : "حالت نمایشی — داده در مرورگر"}</b></div>
          <div class="sett-row"><span>توکن ورود</span><b>${DB.remote.token ? "فعال" : "بدون توکن (نمایشی)"}</b></div>
          <div class="sett-row"><span>مدت اعتبار ورود</span><b>۱۲ ساعت (قابل تغییر با TOKEN_TTL_HOURS روی سرور)</b></div>
          <div class="sett-row"><span>آخرین ذخیره روی سرور</span><b id="sett-last-save">${DB.remote.lastSaved ? UI.esc(DB.remote.lastSaved) : "—"}</b></div>
        </div>
        <div class="form-actions">
          <button class="btn" type="button" id="sett-logout">خروج از حساب</button>
          <span class="tiny muted">پس از تغییر رمز، ورودهای بعدی با رمز جدید انجام می‌شود.</span>
        </div>
      </div>`;
  }

  /* ----------------------------- تب فروشگاه ----------------------------- */
  function storeHtml() {
    const st = DB.data.settings || {};
    return `
      <div class="card">
        <div class="card-head"><h3>اطلاعات فروشگاه</h3><span class="tiny muted">در فوتر و صفحات سایت استفاده می‌شود</span></div>
        <form id="sett-store" class="form-grid">
          <label class="field"><span>نام فروشگاه</span><input name="name" value="${UI.esc(st.name || "")}"></label>
          <label class="field"><span>شعار</span><input name="tagline" value="${UI.esc(st.tagline || "")}"></label>
          <label class="field"><span>تلفن</span><input name="phone" dir="ltr" value="${UI.esc(st.phone || "")}"></label>
          <label class="field"><span>ایمیل</span><input name="email" dir="ltr" value="${UI.esc(st.email || "")}"></label>
          <label class="field full"><span>آدرس</span><input name="address" value="${UI.esc(st.address || "")}"></label>
          <label class="field"><span>اینستاگرام</span><input name="instagram" dir="ltr" value="${UI.esc(st.instagram || "")}"></label>
          <label class="field"><span>تلگرام</span><input name="telegram" dir="ltr" value="${UI.esc(st.telegram || "")}"></label>
          <label class="field"><span>واتس‌اپ</span><input name="whatsapp" dir="ltr" value="${UI.esc(st.whatsapp || "")}"></label>
          <label class="field"><span>سقف ارسال رایگان (تومان)</span><input name="freeShippingThreshold" type="number" min="0" value="${Number(st.freeShippingThreshold || 0)}"></label>
          <label class="field"><span>هزینهٔ ارسال (تومان)</span><input name="shippingCost" type="number" min="0" value="${Number(st.shippingCost || 0)}"></label>
          <label class="field"><span>آستانهٔ هشدار موجودی</span><input name="lowStockThreshold" type="number" min="0" value="${Number(st.lowStockThreshold || 5)}"></label>
          <div class="form-actions full"><button class="btn primary" type="submit">ذخیرهٔ اطلاعات فروشگاه</button></div>
        </form>
      </div>`;
  }

  /* ------------------------------ تب داده ------------------------------ */
  function dataHtml() {
    const d = DB.data;
    const counts = [
      ["محصولات", (d.products || []).length], ["سفارش‌ها", (d.orders || []).length],
      ["مشتریان", (d.customers || []).length], ["دیدگاه‌ها", (d.reviews || []).length],
      ["مقالات", (d.blog || []).length], ["کاربران", (d.users || []).length]
    ];
    return `
      <div class="card">
        <div class="card-head"><h3>خروجی و بازیابی</h3></div>
        <p class="tiny muted">قبل از هر تغییر بزرگ، یک نسخهٔ پشتیبان بگیرید. روی سرور، فایل داده در <code dir="ltr">server/data/db.json</code> است.</p>
        <div class="form-actions">
          <button class="btn primary" id="data-export">⬇️ خروجی JSON</button>
          <button class="btn" id="data-import">⬆️ بازیابی از فایل</button>
          <button class="btn" id="data-reset">♻️ بازنشانی دادهٔ نمونه</button>
        </div>
        <div class="sett-rows" style="margin-top:12px">
          ${counts.map(([k, v]) => `<div class="sett-row"><span>${k}</span><b>${UI.fa(v)}</b></div>`).join("")}
        </div>
      </div>`;
  }

  /* ----------------------------- تب درباره ----------------------------- */
  function aboutHtml() {
    const roles = Object.entries(DB.ROLES).map(([k, r]) =>
      `<tr><td><code dir="ltr">${k}</code></td><td>${UI.esc(r.label)}</td><td>${r.perms.includes("*") ? "همهٔ بخش‌ها" : UI.fa(r.perms.length) + " بخش"}</td></tr>`).join("");
    return `
      <div class="card">
        <div class="card-head"><h3>دربارهٔ پنل</h3><span class="chip ok">نسخهٔ ${UI.esc(VERSION)}</span></div>
        <div class="sett-rows">
          <div class="sett-row"><span>تعداد بخش‌ها</span><b>${UI.fa(Object.keys(MODULES).length)}</b></div>
          <div class="sett-row"><span>حالت اجرا</span><b>${DB.remote.online ? "سرور Node.js" : "نمایشی (مرورگر)"}</b></div>
          <div class="sett-row"><span>مسیر داده</span><b dir="ltr">${DB.remote.online ? "server/data/db.json" : "localStorage"}</b></div>
          <div class="sett-row"><span>صفحهٔ ورود</span><b dir="ltr">admin.html</b></div>
          <div class="sett-row"><span>صفحهٔ پنل</span><b dir="ltr">panel.html</b></div>
        </div>
        <h4 style="margin:14px 0 6px">سطوح دسترسی</h4>
        ${UI.table([{ label: "نقش", key: "k" }, { label: "عنوان", key: "t" }, { label: "دسترسی", key: "p" }],
          Object.entries(DB.ROLES).map(([k, r]) => ({ k, t: r.label, p: r.perms.includes("*") ? "همهٔ بخش‌ها" : r.perms.length + " بخش" })))}
      </div>`;
  }

  const bodyHtml = () => ({ account: accountHtml, store: storeHtml, data: dataHtml, about: aboutHtml }[tab])();

  /* ------------------------------ رویدادها ------------------------------ */
  function mount(root) {
    root.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { tab = b.dataset.tab; App.reRender(); });
    window.__sett = window.__sett || {};

    /* --- حساب --- */
    const accForm = root.querySelector("#sett-account");
    if (accForm) {
      const errBox = root.querySelector("#sett-err");
      const showErr = m => { errBox.textContent = m; errBox.hidden = false; };
      root.querySelector("#sett-reload").onclick = () => App.reRender();
      root.querySelector("#sett-logout").onclick = () => App.sysAction("logout");
      accForm.onsubmit = async e => {
        e.preventDefault();
        errBox.hidden = true;
        const f = new FormData(accForm);
        const name = String(f.get("name") || "").trim();
        const username = String(f.get("username") || "").trim();
        const currentPassword = String(f.get("currentPassword") || "");
        const newPassword = String(f.get("newPassword") || "");
        const confirmPassword = String(f.get("confirmPassword") || "");

        if (!currentPassword) return showErr("رمز فعلی را وارد کنید.");
        if (!name || name.length < 2) return showErr("نام نمایشی حداقل ۲ نویسه باشد.");
        if (!/^[A-Za-z0-9_.-]{3,32}$/.test(username)) return showErr("نام کاربری فقط حروف/عدد انگلیسی و ۳ تا ۳۲ نویسه.");
        if (newPassword && newPassword.length < 4) return showErr("رمز جدید حداقل ۴ نویسه باشد (توصیه: ۸ نویسه و ترکیبی).");
        if (newPassword && newPassword !== confirmPassword) return showErr("رمز جدید و تکرار آن یکسان نیست.");
        if (newPassword && newPassword === currentPassword) return showErr("رمز جدید با رمز فعلی یکسان است.");

        const btn = accForm.querySelector('button[type="submit"]');
        btn.disabled = true; btn.textContent = "در حال ذخیره…";

        try {
          /* ---- حالت سرور ---- */
          if (DB.remote.online) {
            const r = await DB.apiFetch("/api/auth/account", {
              method: "PUT",
              body: JSON.stringify({ name, newUsername: username, currentPassword, newPassword: newPassword || undefined })
            });
            const j = await r.json().catch(() => ({}));
            if (!r.ok) throw new Error(j.error || "ذخیره نشد.");
            if (j.token) DB.setToken(j.token, !!localStorage.getItem("hg_token"));
            DB.session.set(j.user);
            const local = (DB.data.users || []).find(u => u.id === j.user.id);
            if (local) { local.name = j.user.name; local.username = j.user.username; }
            UI.toast("تغییرات حساب ذخیره شد ✅");
            App.reRender();
            return;
          }

          /* ---- حالت نمایشی ---- */
          const s = DB.session.get() || {};
          const me = (DB.data.users || []).find(u => u.id === s.id);
          if (!me) throw new Error("کاربر پیدا نشد.");
          if (String(me.pass) !== currentPassword) throw new Error("رمز فعلی اشتباه است.");
          if (username !== me.username && (DB.data.users || []).some(u => u.id !== me.id && u.username.toLowerCase() === username.toLowerCase()))
            throw new Error("این نام کاربری قبلاً استفاده شده است.");
          const patch = { name, username };
          if (newPassword) patch.pass = newPassword;
          DB.update("users", me.id, patch);
          DB.session.set({ ...me, ...patch });
          DB.log("تغییر اطلاعات حساب: " + username);
          UI.toast("تغییرات حساب ذخیره شد ✅ (حالت نمایشی)");
          App.reRender();
        } catch (err) {
          showErr(err.message || "خطا در ذخیره");
        } finally {
          if (document.body.contains(btn)) { btn.disabled = false; btn.textContent = "ذخیرهٔ تغییرات حساب"; }
        }
      };
    }

    /* --- فروشگاه --- */
    const storeForm = root.querySelector("#sett-store");
    if (storeForm) storeForm.onsubmit = e => {
      e.preventDefault();
      const f = new FormData(storeForm);
      const st = DB.data.settings || (DB.data.settings = {});
      ["name", "tagline", "phone", "email", "address", "instagram", "telegram", "whatsapp"].forEach(k => { st[k] = String(f.get(k) || "").trim(); });
      st.freeShippingThreshold = Number(f.get("freeShippingThreshold") || 0);
      st.shippingCost = Number(f.get("shippingCost") || 0);
      st.lowStockThreshold = Number(f.get("lowStockThreshold") || 5);
      DB.save();
      UI.toast("اطلاعات فروشگاه ذخیره شد");
    };

    /* --- داده --- */
    const ex = root.querySelector("#data-export");
    if (ex) ex.onclick = () => App.sysAction("export");
    const im = root.querySelector("#data-import");
    if (im) im.onclick = () => App.sysAction("import");
    const rs = root.querySelector("#data-reset");
    if (rs) rs.onclick = () => App.sysAction("reset");
  }

  window.MODULES = window.MODULES || {};
  window.MODULES["settings"] = {
    title: "تنظیمات",
    icon: "⚙️",
    group: "تنظیمات",
    render: () => `${tabsHtml()}<div class="sett-body">${bodyHtml()}</div>`,
    mount
  };
})();
