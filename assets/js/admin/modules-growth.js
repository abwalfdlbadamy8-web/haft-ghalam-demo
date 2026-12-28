/* ==========================================================================
   ماژول‌های رشد و بازاریابی: پیشنهاد مرتبط، فروش مکمل، وفاداری،
   پیشنهادهای هوشمند، سبد رها شده، کمپین، همکاری در فروش، رفتار مشتری، اعلان‌ها
   ========================================================================== */
window.MODULES = window.MODULES || {};
const G = window.MODULES;

/* ------------------- محصولات مرتبط / Cross-Sell / Upsell ------------------- */
G.related = {
  title: "محصولات مرتبط", icon: "🔗", group: "بازاریابی و رشد",
  state: { pid: null },
  render() {
    const d = DB.data;
    const pid = this.state.pid || d.products[0]?.id;
    const p = DB.productById(pid);
    if (!p) return `<div class="page"><div class="card"><div class="empty">محصولی وجود ندارد.</div></div></div>`;
    const others = d.products.filter(x => x.id !== p.id);
    const box = (name, list, hint) => `
      <div class="card">
        <div class="card-h"><h2>${name}</h2><span class="hint">${hint}</span></div>
        <div class="stack" style="max-height:260px;overflow:auto">
          ${others.map(o => `<label class="switch" style="justify-content:flex-start">
            <input type="checkbox" data-list="${name === "محصولات مکمل (Cross-Sell)" ? "related" : "upsell"}" value="${o.id}" ${(list || []).map(String).includes(String(o.id)) ? "checked" : ""}>
            ${UI.esc(o.name)} <span class="tiny muted">${UI.fa(o.price)}</span></label>`).join("") || `<div class="empty">محصول دیگری نیست.</div>`}
        </div>
      </div>`;
    return `<div class="page">
      <div class="card">
        <div class="card-h"><h2>انتخاب محصول پایه</h2><span class="spacer"></span>
          <select id="rel-pid" style="padding:7px 10px;border:1px solid var(--adm-line);border-radius:10px;min-width:240px">
            ${d.products.map(x => `<option value="${x.id}" ${String(x.id) === String(pid) ? "selected" : ""}>${UI.esc(x.name)}</option>`).join("")}
          </select>
          <button class="btn primary sm" data-act="save">ذخیرهٔ انتخاب‌ها</button>
        </div>
        <div class="hl">برای «${UI.esc(p.name)}» محصولات مکمل (پیشنهاد کنار سبد خرید) و محصولات بالاتر (Upsell) را انتخاب کنید. این پیشنهادها در صفحهٔ محصول و سبد خرید نمایش داده می‌شوند.</div>
      </div>
      <div class="grid g2" style="margin-top:16px">
        ${box("محصولات مکمل (Cross-Sell)", p.related, "پیشنهاد هنگام خرید")}
        ${box("پیشنهاد ارتقا (Upsell)", p.upsell, "جایگزین باکیفیت‌تر یا گران‌تر")}
      </div>
      <div class="card" style="margin-top:16px">
        <div class="card-h"><h2>پیش‌نمایش در صفحهٔ محصول</h2></div>
        <div class="grid g3">
          ${[...(p.related || []), ...(p.upsell || [])].map(id => DB.productById(id)).filter(Boolean).map(x => `
            <div style="border:1px solid var(--adm-line);border-radius:14px;overflow:hidden">
              <img src="${placeholder(x, 300)}" alt="" style="width:100%;height:110px;object-fit:cover">
              <div style="padding:8px 10px">
                <div class="tiny"><b>${UI.esc(x.name)}</b></div>
                <div class="tiny muted">${UI.fa(x.price)} تومان</div>
              </div>
            </div>`).join("") || `<div class="empty">هنوز محصولی انتخاب نشده است.</div>`}
        </div>
      </div>
    </div>`;
  },
  mount(root) {
    const sel = root.querySelector("#rel-pid");
    if (sel) sel.onchange = e => { this.state.pid = Number(e.target.value); window.App.reRender(); };
    root.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      if (b.dataset.act === "save") {
        const pid = this.state.pid || DB.data.products[0].id;
        const rel = [...root.querySelectorAll('[data-list="related"]:checked')].map(x => Number(x.value));
        const ups = [...root.querySelectorAll('[data-list="upsell"]:checked')].map(x => Number(x.value));
        DB.update("products", pid, { related: rel, upsell: ups });
        UI.toast("پیشنهادها ذخیره شد"); window.App.reRender();
      }
    };
  }
};

/* --------------------------- پیشنهادهای هوشمند ---------------------------- */
G.smart = {
  title: "پیشنهادهای هوشمند", icon: "✨", group: "بازاریابی و رشد",
  render() {
    const d = DB.data;
    const shelves = [
      { key: "best", title: "پرفروش‌ترین‌ها", items: [...d.products].sort((a, b) => b.sold - a.sold).slice(0, 4) },
      { key: "sale", title: "تخفیف‌دارها", items: d.products.filter(p => p.oldPrice > p.price).slice(0, 4) },
      { key: "popular", title: "محبوب‌ترین‌ها (بازدید)", items: [...d.products].sort((a, b) => b.views - a.views).slice(0, 4) },
      { key: "new", title: "جدیدترین‌ها", items: [...d.products].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 4) }
    ];
    return `<div class="page">
      <div class="hl" style="margin-bottom:16px">این فهرست‌ها خودکار از داده‌های فروش، بازدید و تخفیف ساخته می‌شوند و در صفحهٔ اصلی سایت قابل نمایش‌اند.</div>
      ${shelves.map(s => `<div class="card">
        <div class="card-h"><h2>${s.title}</h2><span class="hint">${UI.fa(s.items.length)} محصول</span><span class="spacer"></span>
          <button class="btn sm" data-act="copy" data-key="${s.key}">کپی فهرست</button></div>
        ${UI.table([
          { label: "محصول", render: p => UI.esc(p.name) },
          { label: "قیمت", cls: "num", render: p => UI.fa(p.price) },
          { label: "فروش", cls: "num", render: p => UI.fa(p.sold) },
          { label: "بازدید", cls: "num", render: p => UI.fa(p.views) }
        ], s.items)}
      </div>`).join("")}
    </div>`;
  },
  mount(root) {
    root.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      if (b.dataset.act === "copy") {
        UI.download(`shelf-${b.dataset.key}.json`, JSON.stringify({ shelf: b.dataset.key, generated: DB.iso(new Date()) }, null, 2), "application/json");
      }
    };
  }
};

/* ------------------------------ باشگاه وفاداری ---------------------------- */
G.loyalty = {
  title: "باشگاه وفاداری", icon: "🎁", group: "بازاریابی و رشد",
  render() {
    const d = DB.data, L = d.loyalty;
    const members = [...d.customers].sort((a, b) => b.points - a.points);
    return `<div class="page">
      <div class="card">
        <div class="card-h"><h2>تنظیمات باشگاه مشتریان</h2><span class="spacer"></span><button class="btn primary sm" data-act="save">ذخیرهٔ تنظیمات</button></div>
        <div class="form-grid">
          <label class="field"><span>به ازای هر چند تومان خرید، ۱ امتیاز</span><input id="loy-per" type="number" min="1000" value="${L.pointsPer}"></label>
          <label class="switch" style="align-self:end"><input id="loy-wallet" type="checkbox" ${L.walletEnabled ? "checked" : ""}> کیف پول فعال باشد</label>
          <label class="switch" style="align-self:end"><input id="loy-enabled" type="checkbox" ${L.enabled ? "checked" : ""}> باشگاه فعال باشد</label>
        </div>
      </div>
      <div class="card">
        <div class="card-h"><h2>سطوح عضویت</h2><span class="spacer"></span><button class="btn sm" data-act="add-tier">+ سطح جدید</button></div>
        ${UI.table([
          { label: "سطح", render: t => UI.chip(t.name, t.name === "طلایی" ? "warn" : t.name === "نقره‌ای" ? "info" : "") },
          { label: "حداقل امتیاز", cls: "num", render: t => UI.fa(t.min) },
          { label: "مزایا", render: t => UI.esc(t.perks) },
          { label: "", render: t => `<button class="linkbtn danger" data-act="del-tier" data-name="${UI.esc(t.name)}">حذف</button>` }
        ], L.tiers)}
      </div>
      <div class="card" style="margin-top:16px">
        <div class="card-h"><h2>اعضای باشگاه</h2></div>
        ${UI.table([
          { label: "مشتری", render: c => `<b>${UI.esc(c.name)}</b>` },
          { label: "سطح", render: c => UI.chip(c.tier, c.tier === "طلایی" ? "warn" : c.tier === "نقره‌ای" ? "info" : "") },
          { label: "امتیاز", cls: "num", render: c => UI.fa(c.points) },
          { label: "کیف پول", cls: "num", render: c => UI.fa(c.wallet) },
          { label: "پیشرفت تا سطح بعد", render: c => {
              const idx = L.tiers.findIndex(t => t.name === c.tier);
              const next = L.tiers[idx + 1];
              if (!next) return UI.chip("بالاترین سطح", "ok");
              return `<div class="progress" style="min-width:110px"><i style="width:${UI.pct(c.points - L.tiers[idx].min, next.min - L.tiers[idx].min)}%"></i></div>
                <span class="tiny muted">${UI.fa(Math.max(0, next.min - c.points))} امتیاز مانده</span>`;
            } }
        ], members)}
      </div>
    </div>`;
  },
  mount(root) {
    root.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      if (b.dataset.act === "save") {
        DB.data.loyalty.pointsPer = Number(root.querySelector("#loy-per").value);
        DB.data.loyalty.walletEnabled = root.querySelector("#loy-wallet").checked;
        DB.data.loyalty.enabled = root.querySelector("#loy-enabled").checked;
        DB.save(); UI.toast("تنظیمات باشگاه ذخیره شد"); window.App.reRender();
      }
      if (b.dataset.act === "add-tier") {
        UI.modal({
          title: "سطح عضویت جدید",
          fields: [{ name: "name", label: "نام سطح" }, { name: "min", label: "حداقل امتیاز", type: "number", min: 0, value: 900 }, { name: "perks", label: "مزایا", value: "" }],
          onSubmit: v => { DB.data.loyalty.tiers.push({ name: v.name, min: Number(v.min), perks: v.perks }); DB.data.loyalty.tiers.sort((a, b) => a.min - b.min); DB.save(); UI.toast("سطح اضافه شد"); window.App.reRender(); }
        });
      }
      if (b.dataset.act === "del-tier") {
        DB.data.loyalty.tiers = DB.data.loyalty.tiers.filter(t => t.name !== b.dataset.name); DB.save(); window.App.reRender();
      }
    };
  }
};

/* ---------------------------- سبد خرید رهاشده ----------------------------- */
G.abandoned = {
  title: "سبدهای رهاشده", icon: "🛒", group: "بازاریابی و رشد",
  render() {
    const list = DB.data.abandoned;
    const total = list.reduce((s, a) => s + a.value, 0);
    const unreached = list.filter(a => !a.notified);
    return `<div class="page">
      <div class="kpi">
        <div class="k"><span>سبدهای رهاشده</span><b>${UI.fa(list.length)}</b></div>
        <div class="k"><span>ارزش کل</span><b>${UI.fa(total)}</b><small>تومان</small></div>
        <div class="k"><span>بدون یادآوری</span><b>${UI.fa(unreached.length)}</b></div>
        <div class="k"><span>نرخ بازیابی (نمونه)</span><b>۲۳٪</b></div>
      </div>
      <div class="card" style="margin-top:16px">
        <div class="card-h"><h2>سبدهای رها شده</h2><span class="spacer"></span>
          <button class="btn primary sm" data-act="notify-all">یادآوری به همه</button></div>
        ${UI.table([
          { label: "مشتری", render: a => `<b>${UI.esc(a.customer)}</b><div class="tiny muted">${UI.esc(a.phone)}</div>` },
          { label: "اقلام", cls: "num", render: a => UI.fa(a.items) },
          { label: "ارزش سبد", cls: "num", render: a => UI.fa(a.value) },
          { label: "آخرین فعالیت", render: a => UI.date(a.lastSeen) },
          { label: "مرحله", render: a => UI.chip(a.stage, a.stage === "مرحلهٔ پرداخت" ? "info" : "warn") },
          { label: "یادآوری", render: a => a.notified ? UI.chip("ارسال شده", "ok") : UI.chip("ارسال نشده", "") },
          { label: "", render: a => `<button class="linkbtn" data-act="notify" data-id="${a.id}">${a.notified ? "ارسال دوباره" : "یادآوری"}</button>
              <button class="linkbtn" data-act="del" data-id="${a.id}">حذف</button>` }
        ], list)}
      </div>
      <div class="card" style="margin-top:16px">
        <div class="card-h"><h2>قالب پیام یادآوری</h2></div>
        <label class="field"><span>متن پیامک / ایمیل</span>
          <textarea id="abn-tpl" rows="3">${UI.esc("سبد خرید شما در هفت قلم منتظر شماست 🌸 با کد HAFT10 ده درصد تخفیف بگیرید: haftqalamcosmetics.com/cart.html")}</textarea>
        </label>
        <p class="tiny muted" style="margin-top:8px">در نسخهٔ نهایی این پیام از طریق سرویس پیامک/ایمیل ارسال می‌شود؛ در نسخهٔ نمایشی فقط در فهرست اعلان‌ها ثبت می‌شود.</p>
      </div>
    </div>`;
  },
  mount(root) {
    const send = a => {
      DB.update("abandoned", a.id, { notified: true });
      DB.add("notifications", { title: "یادآوری سبد رها شده", channel: "sms", audience: a.customer, text: root.querySelector("#abn-tpl").value, status: "sent", date: DB.iso(new Date()) });
    };
    root.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      if (b.dataset.act === "notify") { send(DB.find("abandoned", b.dataset.id)); UI.toast("یادآوری ارسال شد"); window.App.reRender(); }
      if (b.dataset.act === "notify-all") { DB.data.abandoned.filter(a => !a.notified).forEach(send); UI.toast("برای همه ارسال شد"); window.App.reRender(); }
      if (b.dataset.act === "del") UI.confirm("این سبد حذف شود؟", () => { DB.remove("abandoned", b.dataset.id); window.App.reRender(); });
    };
  }
};

/* ------------------------------- کمپین‌ها -------------------------------- */
G.campaigns = {
  title: "کمپین‌های فروش", icon: "📣", group: "بازاریابی و رشد",
  render() {
    const d = DB.data;
    return `<div class="page"><div class="card">
      <div class="card-h"><h2>کمپین‌های تخفیف مناسبتی</h2><span class="spacer"></span><button class="btn primary sm" data-act="new">+ کمپین جدید</button></div>
      ${UI.table([
        { label: "کمپین", render: c => `<b>${UI.esc(c.name)}</b><div class="tiny muted">${UI.esc(c.channel)}</div>` },
        { label: "تخفیف", render: c => c.type === "percent" ? UI.chip(c.value + "٪", "brand") : UI.chip("ارسال رایگان", "ok") },
        { label: "بازه", render: c => `${UI.date(c.start)} — ${UI.date(c.end)}` },
        { label: "وضعیت", render: c => {
            const now = Date.now(), s = new Date(c.start).getTime(), e = new Date(c.end).getTime();
            if (!c.active) return UI.chip("غیرفعال", "");
            if (now < s) return UI.chip("زمان‌بندی شده", "info");
            if (now > e) return UI.chip("پایان یافته", "");
            return UI.chip("در حال اجرا", "ok");
          } },
        { label: "", render: c => `<button class="linkbtn" data-act="edit" data-id="${c.id}">ویرایش</button>
            <button class="linkbtn" data-act="toggle" data-id="${c.id}">${c.active ? "توقف" : "فعال‌سازی"}</button>
            <button class="linkbtn danger" data-act="del" data-id="${c.id}">حذف</button>` }
      ], d.campaigns)}</div></div>`;
  },
  mount(root) {
    root.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      const act = b.dataset.act, id = b.dataset.id;
      if (act === "new" || act === "edit") {
        const c = act === "edit" ? DB.find("campaigns", id) : null;
        UI.modal({
          title: c ? "ویرایش کمپین" : "کمپین جدید",
          fields: [
            { name: "name", label: "نام کمپین", value: c?.name || "" },
            { name: "type", label: "نوع", type: "select", options: [{ value: "percent", label: "درصدی" }, { value: "freeShipping", label: "ارسال رایگان" }], value: c?.type || "percent" },
            { name: "value", label: "مقدار (٪)", type: "number", min: 0, value: c?.value ?? 15 },
            { name: "channel", label: "محدوده", value: c?.channel || "همه محصولات" },
            { name: "start", label: "از تاریخ", type: "date", value: c?.start || DB.iso(new Date()) },
            { name: "end", label: "تا تاریخ", type: "date", value: c?.end || DB.iso(new Date(Date.now() + 14 * 86400000)) },
            { name: "active", label: "فعال", type: "checkbox", value: c ? c.active : true }
          ],
          onSubmit: v => {
            const item = { name: v.name, type: v.type, value: Number(v.value), channel: v.channel, start: v.start, end: v.end, active: v.active };
            c ? DB.update("campaigns", c.id, item) : DB.add("campaigns", item);
            UI.toast("کمپین ذخیره شد"); window.App.reRender();
          }
        });
      }
      if (act === "toggle") { const c = DB.find("campaigns", id); DB.update("campaigns", id, { active: !c.active }); window.App.reRender(); }
      if (act === "del") UI.confirm("این کمپین حذف شود؟", () => { DB.remove("campaigns", id); UI.toast("حذف شد"); window.App.reRender(); });
    };
  }
};

/* --------------------------- همکاری در فروش -------------------------------- */
G.referrals = {
  title: "همکاری در فروش", icon: "🤝", group: "بازاریابی و رشد",
  render() {
    const list = DB.data.referrals;
    return `<div class="page">
      <div class="kpi">
        <div class="k"><span>بازاریابان فعال</span><b>${UI.fa(list.filter(r => r.active).length)}</b></div>
        <div class="k"><span>کل کلیک</span><b>${UI.fa(list.reduce((s, r) => s + r.clicks, 0))}</b></div>
        <div class="k"><span>فروش از طریق معرف</span><b>${UI.fa(list.reduce((s, r) => s + r.sales, 0))}</b><small>سفارش</small></div>
        <div class="k"><span>پورسانت قابل پرداخت</span><b>${UI.fa(list.reduce((s, r) => s + r.commission, 0))}</b><small>تومان</small></div>
      </div>
      <div class="card" style="margin-top:16px">
        <div class="card-h"><h2>بازاریابان و کدهای معرف</h2><span class="spacer"></span><button class="btn primary sm" data-act="new">+ بازاریاب جدید</button></div>
        ${UI.table([
          { label: "بازاریاب", render: r => `<b>${UI.esc(r.name)}</b>` },
          { label: "کد معرف", render: r => `<span class="mono" style="padding:2px 6px">${UI.esc(r.code)}</span>
              <button class="linkbtn" data-act="copy" data-code="${UI.esc(r.code)}">کپی</button>` },
          { label: "درصد پورسانت", render: r => UI.fa(r.rate) + "٪" },
          { label: "کلیک", cls: "num", render: r => UI.fa(r.clicks) },
          { label: "فروش", cls: "num", render: r => UI.fa(r.sales) },
          { label: "پورسانت", cls: "num", render: r => UI.fa(r.commission) },
          { label: "وضعیت", render: r => r.active ? UI.chip("فعال", "ok") : UI.chip("غیرفعال", "") },
          { label: "", render: r => `<button class="linkbtn" data-act="pay" data-id="${r.id}">تسویه</button>
              <button class="linkbtn danger" data-act="del" data-id="${r.id}">حذف</button>` }
        ], list)}
      </div>
    </div>`;
  },
  mount(root) {
    root.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      const act = b.dataset.act, id = b.dataset.id;
      if (act === "copy") { navigator.clipboard?.writeText(b.dataset.code); UI.toast("کد کپی شد: " + b.dataset.code); }
      if (act === "pay") UI.confirm("پورسانت این بازاریاب تسویه‌شده علامت بخورد؟", () => { DB.update("referrals", id, { commission: 0 }); UI.toast("تسویه شد"); window.App.reRender(); });
      if (act === "del") UI.confirm("این بازاریاب حذف شود؟", () => { DB.remove("referrals", id); window.App.reRender(); });
      if (act === "new") {
        UI.modal({
          title: "بازاریاب جدید",
          fields: [{ name: "name", label: "نام بازاریاب" }, { name: "code", label: "کد معرف", placeholder: "NAME15" }, { name: "rate", label: "درصد پورسانت", type: "number", min: 0, value: 10 }],
          onSubmit: v => { DB.add("referrals", { name: v.name, code: (v.code || "").toUpperCase(), rate: Number(v.rate), clicks: 0, sales: 0, commission: 0, active: true }); UI.toast("بازاریاب اضافه شد"); window.App.reRender(); }
        });
      }
    };
  }
};

/* ---------------------------- تحلیل رفتار مشتری ---------------------------- */
G.behavior = {
  title: "تحلیل رفتار مشتری", icon: "🧠", group: "بازاریابی و رشد",
  render() {
    const d = DB.data;
    const rows = d.products.map(p => ({ ...p, conv: p.views ? (p.sold / p.views) * 100 : 0 }));
    const totalViews = rows.reduce((s, r) => s + r.views, 0);
    const totalSold = rows.reduce((s, r) => s + r.sold, 0);
    return `<div class="page">
      <div class="kpi">
        <div class="k"><span>بازدید کل محصولات</span><b>${UI.fa(totalViews)}</b></div>
        <div class="k"><span>فروش کل</span><b>${UI.fa(totalSold)}</b></div>
        <div class="k"><span>نرخ تبدیل میانگین</span><b>${(totalViews ? (totalSold / totalViews) * 100 : 0).toFixed(1)}٪</b></div>
        <div class="k"><span>پربازدیدترین</span><b style="font-size:14px">${UI.esc([...rows].sort((a, b) => b.views - a.views)[0]?.name || "-")}</b></div>
      </div>
      <div class="card" style="margin-top:16px">
        <div class="card-h"><h2>محصولات پربازدید و نرخ تبدیل</h2></div>
        ${UI.table([
          { label: "محصول", render: p => UI.esc(p.name) },
          { label: "بازدید", cls: "num", render: p => UI.fa(p.views) },
          { label: "افزودن به سبد", cls: "num", render: p => UI.fa(Math.round(p.views * 0.12)) },
          { label: "خرید", cls: "num", render: p => UI.fa(p.sold) },
          { label: "نرخ تبدیل", render: p => `${p.conv.toFixed(1)}٪<div class="progress" style="margin-top:4px"><i style="width:${Math.min(100, p.conv * 12)}%"></i></div>` }
        ], [...rows].sort((a, b) => b.views - a.views))}
      </div>
    </div>`;
  }
};

/* --------------------------- پیامک و اعلان‌ها ------------------------------ */
G.notifications = {
  title: "پیامک و اعلان", icon: "📨", group: "بازاریابی و رشد",
  render() {
    const d = DB.data;
    return `<div class="page"><div class="card">
      <div class="card-h"><h2>اعلان‌ها و پیامک‌ها</h2><span class="spacer"></span><button class="btn primary sm" data-act="new">+ پیام جدید</button></div>
      ${UI.table([
        { label: "عنوان", render: n => `<b>${UI.esc(n.title)}</b><div class="tiny muted" style="max-width:320px">${UI.esc(n.text)}</div>` },
        { label: "کانال", render: n => UI.chip(n.channel === "sms" ? "پیامک" : n.channel === "email" ? "ایمیل" : "اعلان درون‌برنامه", n.channel === "sms" ? "info" : "brand") },
        { label: "مخاطب", render: n => UI.esc(n.audience) },
        { label: "تاریخ", render: n => UI.date(n.date) },
        { label: "وضعیت", render: n => n.status === "sent" ? UI.chip("ارسال شده", "ok") : n.status === "scheduled" ? UI.chip("زمان‌بندی شده", "info") : UI.chip("پیش‌نویس", "warn") },
        { label: "", render: n => `${n.status !== "sent" ? `<button class="linkbtn" data-act="send" data-id="${n.id}">ارسال</button>` : ""}
            <button class="linkbtn danger" data-act="del" data-id="${n.id}">حذف</button>` }
      ], d.notifications)}</div></div>`;
  },
  mount(root) {
    root.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      const act = b.dataset.act, id = b.dataset.id;
      if (act === "send") { DB.update("notifications", id, { status: "sent", date: DB.iso(new Date()) }); UI.toast("پیام ارسال شد"); window.App.reRender(); }
      if (act === "del") UI.confirm("این پیام حذف شود؟", () => { DB.remove("notifications", id); window.App.reRender(); });
      if (act === "new") {
        UI.modal({
          title: "پیام / اعلان جدید",
          fields: [
            { name: "title", label: "عنوان" },
            { name: "channel", label: "کانال", type: "select", options: [{ value: "sms", label: "پیامک" }, { value: "email", label: "ایمیل" }, { value: "push", label: "اعلان درون‌برنامه" }] },
            { name: "audience", label: "مخاطب", placeholder: "همه مشتریان" },
            { name: "status", label: "وضعیت", type: "select", options: [{ value: "draft", label: "پیش‌نویس" }, { value: "scheduled", label: "زمان‌بندی شده" }] },
            { name: "text", label: "متن پیام", type: "textarea", full: true }
          ],
          onSubmit: v => { DB.add("notifications", { title: v.title, channel: v.channel, audience: v.audience, text: v.text, status: v.status, date: DB.iso(new Date()) }); UI.toast("پیام ساخته شد"); window.App.reRender(); }
        });
      }
    };
  }
};
