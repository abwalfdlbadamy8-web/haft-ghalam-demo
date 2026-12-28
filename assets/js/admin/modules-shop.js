/* ==========================================================================
   ماژول‌های عملیات فروش: داشبورد، محصولات، موجودی، سفارش‌ها، مشتریان،
   پرداخت و تخفیف، ارسال، نظرات، گزارش‌ها، صفحات، کاربران پنل
   ========================================================================== */
window.MODULES = window.MODULES || {};
const M = window.MODULES;

/* ---------------------------------- داشبورد --------------------------------- */
M.dash = {
  title: "داشبورد", icon: "📊", group: "عملیات فروش",
  render() {
    const s = DB.stats(), d = DB.data;
    const recent = d.orders.slice(0, 6);
    return `<div class="page">
      <div class="kpi">
        <div class="k"><span>فروش امروز</span><b>${UI.fa(s.salesToday)}</b><small>${UI.fa(s.ordersToday)} سفارش</small></div>
        <div class="k"><span>فروش ۳۰ روز</span><b>${UI.fa(s.salesMonth)}</b><small>${UI.fa(s.ordersMonth)} سفارش</small></div>
        <div class="k"><span>میانگین سبد</span><b>${UI.fa(s.aov)}</b><small>تومان</small></div>
        <div class="k"><span>سود برآوردی ۳۰ روز</span><b>${UI.fa(s.profit)}</b><small>حاشیهٔ ۲۸٪</small></div>
      </div>

      <div class="grid g2" style="margin-top:16px">
        <div class="card">
          <div class="card-h"><h2>فروش ۱۴ روز گذشته</h2><span class="spacer"></span><span class="chip">تومان</span></div>
          ${UI.bars(DB.salesSeries(14), s => UI.fa(new Date(s.date).getDate()))}
        </div>
        <div class="card">
          <div class="card-h"><h2>هشدارهای عملیاتی</h2><span class="spacer"></span><a class="linkbtn" href="#inventory">مدیریت</a></div>
          <div class="stack">
            <div class="row" style="justify-content:space-between"><span>محصولات کم‌موجود</span>${UI.chip(UI.fa(s.low), s.low ? "warn" : "ok")}</div>
            <div class="row" style="justify-content:space-between"><span>محصولات ناموجود</span>${UI.chip(UI.fa(s.out), s.out ? "bad" : "ok")}</div>
            <div class="row" style="justify-content:space-between"><span>سفارش‌های در انتظار</span>${UI.chip(UI.fa(s.pendingOrders), s.pendingOrders ? "info" : "ok")}</div>
            <div class="row" style="justify-content:space-between"><span>دیدگاه‌های در انتظار تأیید</span>${UI.chip(UI.fa(s.reviewsPending), s.reviewsPending ? "warn" : "ok")}</div>
            <div class="row" style="justify-content:space-between"><span>ارزش سبدهای رها شده</span>${UI.chip(UI.fa(s.abandonedValue) + " ت", "brand")}</div>
          </div>
        </div>
      </div>

      <div class="grid g2" style="margin-top:16px">
        <div class="card">
          <div class="card-h"><h2>آخرین سفارش‌ها</h2><span class="spacer"></span><a class="linkbtn" href="#orders">همه</a></div>
          ${UI.table([
            { label: "کد", render: o => `<b>${o.code}</b>` },
            { label: "مشتری", render: o => UI.esc(o.customer) },
            { label: "مبلغ", cls: "num", render: o => UI.fa(o.total) },
            { label: "وضعیت", render: o => UI.chip(DB.orderStatusLabel[o.status], DB.orderStatusChip[o.status]) }
          ], recent)}
        </div>
        <div class="card">
          <div class="card-h"><h2>پرفروش‌ترین‌ها</h2><span class="spacer"></span><a class="linkbtn" href="#reports">گزارش کامل</a></div>
          <div class="stack">
            ${s.topProducts.map((p, i) => `<div>
              <div class="row" style="justify-content:space-between;margin-bottom:4px">
                <b class="tiny">${i + 1}. ${UI.esc(p.name)}</b><span class="tiny muted">${UI.fa(p.sold)} فروش</span>
              </div>
              <div class="progress"><i style="width:${UI.pct(p.sold, s.topProducts[0].sold)}%"></i></div>
            </div>`).join("")}
          </div>
        </div>
      </div>
    </div>`;
  }
};

/* --------------------------------- محصولات -------------------------------- */
M.products = {
  title: "مدیریت محصولات", icon: "🛍", group: "عملیات فروش",
  state: { q: "", cat: "", status: "" },
  render() {
    const d = DB.data, st = this.state;
    let list = d.products.filter(p =>
      (!st.q || (p.name + " " + p.brand).includes(st.q)) &&
      (!st.cat || p.category === st.cat) &&
      (!st.status || p.status === st.status)
    );
    return `<div class="page">
      <div class="card">
        <div class="card-h"><h2>فهرست محصولات</h2><span class="hint">${UI.fa(list.length)} از ${UI.fa(d.products.length)} محصول</span><span class="spacer"></span>
          <button class="btn sm" data-act="cats">دسته‌بندی‌ها</button>
          <button class="btn sm" data-act="brands">برندها</button>
          <button class="btn primary sm" data-act="new">+ محصول جدید</button>
        </div>
        <div class="toolbar">
          <label class="field"><span>جستجو</span><input data-f="q" value="${UI.esc(st.q)}" placeholder="نام یا برند"></label>
          <label class="field"><span>دسته</span><select data-f="cat"><option value="">همه</option>${d.categories.map(c => `<option value="${c.id}" ${st.cat === c.id ? "selected" : ""}>${UI.esc(c.name)}</option>`).join("")}</select></label>
          <label class="field"><span>وضعیت</span><select data-f="status"><option value="">همه</option><option value="active" ${st.status === "active" ? "selected" : ""}>فعال</option><option value="inactive" ${st.status === "inactive" ? "selected" : ""}>غیرفعال</option></select></label>
        </div>
        ${UI.table([
          { label: "", render: p => `<img src="${placeholder(p, 90)}" alt="${UI.esc(p.alt)}" style="width:38px;height:38px;border-radius:10px;object-fit:cover">` },
          { label: "نام محصول", render: p => `<b>${UI.esc(p.name)}</b><div class="tiny muted">${UI.esc(p.brand)} · ${UI.esc(DB.catName(p.category))}</div>` },
          { label: "قیمت", cls: "num", render: p => `${UI.fa(p.price)}${p.oldPrice ? `<div class="tiny muted" style="text-decoration:line-through">${UI.fa(p.oldPrice)}</div>` : ""}` },
          { label: "موجودی", render: p => p.stock <= 0 ? UI.chip("ناموجود", "bad") : p.stock <= (p.lowStock ?? 5) ? UI.chip(UI.fa(p.stock) + " عدد", "warn") : UI.chip(UI.fa(p.stock) + " عدد", "ok") },
          { label: "فروش", cls: "num", render: p => UI.fa(p.sold) },
          { label: "وضعیت", render: p => UI.chip(p.status === "active" ? "فعال" : "غیرفعال", p.status === "active" ? "ok" : "") },
          { label: "عملیات", render: p => `<button class="linkbtn" data-act="edit" data-id="${p.id}">ویرایش</button>
              <button class="linkbtn" data-act="dup" data-id="${p.id}">کپی</button>
              <button class="linkbtn danger" data-act="del" data-id="${p.id}">حذف</button>` }
        ], list)}
      </div>
    </div>`;
  },
  mount(root) {
    root.querySelectorAll("[data-f]").forEach(el => el.oninput = el.onchange = e => {
      this.state[e.target.dataset.f] = e.target.value; window.App.reRender();
    });
    root.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      const id = b.dataset.id;
      if (b.dataset.act === "new") this.form();
      if (b.dataset.act === "edit") this.form(DB.productById(id));
      if (b.dataset.act === "del") UI.confirm(`محصول «${DB.productById(id).name}» حذف شود؟`, () => { DB.remove("products", id); DB.log("حذف محصول"); UI.toast("محصول حذف شد"); window.App.reRender(); });
      if (b.dataset.act === "dup") {
        const p = DB.productById(id);
        DB.add("products", { ...p, id: undefined, name: p.name + " (کپی)", slug: p.slug + "-copy", sold: 0, views: 0, createdAt: DB.iso(new Date()) });
        UI.toast("کپی ساخته شد"); window.App.reRender();
      }
      if (b.dataset.act === "cats") this.catModal();
      if (b.dataset.act === "brands") this.brandModal();
    };
  },
  form(p) {
    const d = DB.data;
    const fields = [
      { name: "name", label: "نام محصول", value: p?.name || "" },
      { name: "brand", label: "برند", type: "select", options: d.brands.map(b => ({ value: b.name, label: b.name })), value: p?.brand || "هفت قلم" },
      { name: "category", label: "دسته‌بندی", type: "select", options: d.categories.map(c => ({ value: c.id, label: c.name })), value: p?.category || d.categories[0].id },
      { name: "price", label: "قیمت (تومان)", type: "number", min: 0, value: p?.price ?? 0 },
      { name: "oldPrice", label: "قیمت قبل از تخفیف", type: "number", min: 0, value: p?.oldPrice ?? 0 },
      { name: "stock", label: "موجودی", type: "number", min: 0, value: p?.stock ?? 0 },
      { name: "lowStock", label: "حد هشدار موجودی", type: "number", min: 0, value: p?.lowStock ?? 5 },
      { name: "badge", label: "برچسب", value: p?.badge || "", placeholder: "پرفروش / جدید / ویژه" },
      { name: "slug", label: "نامک URL", value: p?.slug || "", help: "مثال: vitamin-c-serum" },
      { name: "status", label: "وضعیت", type: "select", options: [{ value: "active", label: "فعال" }, { value: "inactive", label: "غیرفعال" }], value: p?.status || "active" },
      { name: "desc", label: "توضیحات", type: "textarea", full: true, value: p?.desc || "" }
    ];
    UI.modal({
      title: p ? "ویرایش محصول" : "افزودن محصول", fields, wide: true, submitLabel: "ذخیره محصول",
      onSubmit: v => {
        const item = {
          name: v.name, brand: v.brand, category: v.category,
          price: Number(v.price), oldPrice: Number(v.oldPrice), stock: Number(v.stock),
          lowStock: Number(v.lowStock), badge: v.badge, slug: v.slug || DB.slugify(v.name),
          status: v.status, desc: v.desc,
          metaTitle: p?.metaTitle || `${v.name} | ${v.brand}`,
          metaDesc: p?.metaDesc || v.desc.slice(0, 120),
          alt: p?.alt || `تصویر ${v.name}`
        };
        if (p) DB.update("products", p.id, item);
        else DB.add("products", { ...item, options: [{ name: "استاندارد", price: Number(v.price) }], rating: 0, sold: 0, views: 0, related: [], upsell: [], createdAt: DB.iso(new Date()) });
        DB.log(p ? "ویرایش محصول" : "افزودن محصول");
        UI.toast(p ? "محصول به‌روزرسانی شد" : "محصول اضافه شد");
        window.App.reRender();
      }
    });
  },
  catModal() {
    const rows = DB.data.categories.map(c => `<div class="row" style="justify-content:space-between;border-bottom:1px solid var(--adm-line);padding:7px 0">
      <span>${c.icon || "•"} ${UI.esc(c.name)} <span class="tiny muted">(${c.id})</span></span>
      <button class="linkbtn danger" data-del-cat="${c.id}">حذف</button></div>`).join("");
    const bd = UI.modal({
      title: "مدیریت دسته‌بندی‌ها", wide: true,
      fields: [{ name: "name", label: "نام دستهٔ جدید", value: "" }, { name: "icon", label: "آیکون (ایموجی)", value: "✨" }],
      body: `<div style="margin-bottom:12px">${rows}</div>`, submitLabel: "افزودن دسته",
      onSubmit: v => {
        if (!v.name) return false;
        DB.add("categories", { id: DB.slugify(v.name) || ("cat" + Date.now()), name: v.name, icon: v.icon, active: true, slug: DB.slugify(v.name) });
        UI.toast("دسته اضافه شد"); window.App.reRender(); return true;
      }
    });
    bd.querySelectorAll("[data-del-cat]").forEach(b => b.onclick = () => {
      DB.remove("categories", b.dataset.delCat); UI.toast("دسته حذف شد"); window.App.reRender();
    });
  },
  brandModal() {
    const rows = DB.data.brands.map(b => `<div class="row" style="justify-content:space-between;border-bottom:1px solid var(--adm-line);padding:7px 0">
      <span>${UI.esc(b.name)} ${b.active ? UI.chip("فعال", "ok") : UI.chip("غیرفعال", "")}</span>
      <button class="linkbtn danger" data-del-brand="${b.id}">حذف</button></div>`).join("");
    const bd = UI.modal({
      title: "مدیریت برندها", wide: true,
      fields: [{ name: "name", label: "نام برند جدید", value: "" }],
      body: `<div style="margin-bottom:12px">${rows}</div>`, submitLabel: "افزودن برند",
      onSubmit: v => { if (!v.name) return false; DB.add("brands", { name: v.name, active: true }); UI.toast("برند اضافه شد"); window.App.reRender(); return true; }
    });
    bd.querySelectorAll("[data-del-brand]").forEach(b => b.onclick = () => { DB.remove("brands", b.dataset.delBrand); UI.toast("برند حذف شد"); window.App.reRender(); });
  }
};

/* --------------------------------- موجودی --------------------------------- */
M.inventory = {
  title: "مدیریت موجودی", icon: "📦", group: "عملیات فروش",
  render() {
    const d = DB.data;
    const low = DB.lowStock(), out = DB.outOfStock();
    const value = d.products.reduce((s, p) => s + p.price * p.stock, 0);
    return `<div class="page">
      <div class="kpi">
        <div class="k"><span>ارزش انبار</span><b>${UI.fa(value)}</b><small>تومان</small></div>
        <div class="k"><span>کم‌موجود</span><b>${UI.fa(low.length)}</b><small>نیاز به تأمین</small></div>
        <div class="k"><span>ناموجود</span><b>${UI.fa(out.length)}</b><small>توقف فروش</small></div>
        <div class="k"><span>کل موجودی</span><b>${UI.fa(d.products.reduce((s, p) => s + p.stock, 0))}</b><small>عدد</small></div>
      </div>

      ${(low.length || out.length) ? `<div class="card" style="margin-top:16px;border-color:#f0d3a8;background:#fdfaf3">
        <div class="card-h"><h2>⚠️ هشدار اتمام کالا</h2></div>
        <p class="tiny">${[...out.map(p => p.name + " (ناموجود)"), ...low.map(p => p.name + " (" + p.stock + " عدد)")].map(UI.esc).join(" · ")}</p>
      </div>` : ""}

      <div class="card" style="margin-top:16px">
        <div class="card-h"><h2>کنترل موجودی</h2><span class="spacer"></span><button class="btn primary sm" data-act="move">ثبت ورود/خروج کالا</button></div>
        ${UI.table([
          { label: "محصول", render: p => `<b>${UI.esc(p.name)}</b><div class="tiny muted">${UI.esc(DB.catName(p.category))}</div>` },
          { label: "موجودی فعلی", render: p => `<input style="width:80px;padding:6px 8px;border:1px solid var(--adm-line);border-radius:9px" type="number" min="0" value="${p.stock}" data-stock="${p.id}">` },
          { label: "حد هشدار", cls: "num", render: p => UI.fa(p.lowStock ?? 5) },
          { label: "وضعیت", render: p => p.stock <= 0 ? UI.chip("ناموجود", "bad") : p.stock <= (p.lowStock ?? 5) ? UI.chip("کم‌موجود", "warn") : UI.chip("مناسب", "ok") },
          { label: "", render: p => `<button class="btn sm" data-act="save-stock" data-id="${p.id}">ذخیره</button>` }
        ], d.products)}
      </div>

      <div class="card" style="margin-top:16px">
        <div class="card-h"><h2>گردش انبار</h2></div>
        ${UI.table([
          { label: "تاریخ", render: m => UI.date(m.date) },
          { label: "محصول", render: m => UI.esc(DB.productById(m.pid)?.name || "-") },
          { label: "نوع", render: m => UI.chip(m.type === "in" ? "ورود" : "خروج", m.type === "in" ? "ok" : "warn") },
          { label: "تعداد", cls: "num", render: m => UI.fa(m.qty) },
          { label: "دلیل", render: m => UI.esc(m.reason) },
          { label: "ثبت‌کننده", render: m => UI.esc(m.by || "-") }
        ], d.stockMoves)}
      </div>
    </div>`;
  },
  mount(root) {
    root.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      if (b.dataset.act === "save-stock") {
        const inp = root.querySelector(`[data-stock="${b.dataset.id}"]`);
        const p = DB.productById(b.dataset.id);
        const val = Number(inp.value);
        DB.update("products", p.id, { stock: val });
        DB.add("stockMoves", { pid: p.id, type: val >= p.stock ? "in" : "out", qty: Math.abs(val - p.stock), reason: "ویرایش دستی موجودی", date: DB.iso(new Date()), by: DB.session.get()?.name || "مدیر" });
        UI.toast("موجودی ذخیره شد"); window.App.reRender();
      }
      if (b.dataset.act === "move") {
        UI.modal({
          title: "ثبت گردش انبار",
          fields: [
            { name: "pid", label: "محصول", type: "select", options: DB.data.products.map(p => ({ value: p.id, label: p.name })) },
            { name: "type", label: "نوع", type: "select", options: [{ value: "in", label: "ورود" }, { value: "out", label: "خروج" }] },
            { name: "qty", label: "تعداد", type: "number", min: 1, value: 1 },
            { name: "reason", label: "دلیل", value: "ورود از تأمین‌کننده" }
          ],
          onSubmit: v => {
            const p = DB.productById(v.pid), qty = Number(v.qty);
            DB.update("products", p.id, { stock: Math.max(0, p.stock + (v.type === "in" ? qty : -qty)) });
            DB.add("stockMoves", { pid: p.id, type: v.type, qty, reason: v.reason, date: DB.iso(new Date()), by: DB.session.get()?.name || "مدیر" });
            UI.toast("گردش انبار ثبت شد"); window.App.reRender();
          }
        });
      }
    };
  }
};

/* -------------------------------- سفارش‌ها -------------------------------- */
M.orders = {
  title: "مدیریت سفارش‌ها", icon: "🧾", group: "عملیات فروش",
  state: { status: "" },
  render() {
    const d = DB.data, st = this.state;
    const list = d.orders.filter(o => !st.status || o.status === st.status);
    return `<div class="page">
      <div class="kpi">
        ${Object.entries({ pending: "در انتظار پرداخت", processing: "در حال پردازش", shipped: "ارسال شده", delivered: "تحویل شده" }).map(([k, l]) =>
          `<div class="k"><span>${l}</span><b>${UI.fa(d.orders.filter(o => o.status === k).length)}</b></div>`).join("")}
      </div>
      <div class="card" style="margin-top:16px">
        <div class="card-h"><h2>سفارش‌ها</h2><span class="spacer"></span>
          <select id="ord-filter" style="padding:7px 10px;border:1px solid var(--adm-line);border-radius:10px">
            <option value="">همه وضعیت‌ها</option>
            ${Object.entries(DB.orderStatusLabel).map(([k, l]) => `<option value="${k}" ${st.status === k ? "selected" : ""}>${l}</option>`).join("")}
          </select>
        </div>
        ${UI.table([
          { label: "کد سفارش", render: o => `<b>${o.code}</b><div class="tiny muted">${UI.date(o.createdAt)}</div>` },
          { label: "مشتری", render: o => `${UI.esc(o.customer)}<div class="tiny muted">${UI.esc(o.city)} · ${UI.esc(o.phone)}</div>` },
          { label: "اقلام", cls: "num", render: o => UI.fa(o.items.length) },
          { label: "مبلغ", cls: "num", render: o => UI.fa(o.total) },
          { label: "پرداخت", render: o => UI.chip(o.payment.status === "paid" ? "پرداخت شده" : o.payment.status === "refunded" ? "بازگشت" : "پرداخت‌نشده", o.payment.status === "paid" ? "ok" : o.payment.status === "refunded" ? "bad" : "warn") },
          { label: "وضعیت", render: o => UI.chip(DB.orderStatusLabel[o.status], DB.orderStatusChip[o.status]) },
          { label: "عملیات", render: o => `<button class="linkbtn" data-act="view" data-id="${o.id}">مشاهده</button>
              <button class="linkbtn" data-act="status" data-id="${o.id}">تغییر وضعیت</button>` }
        ], list)}
      </div>
    </div>`;
  },
  mount(root) {
    root.querySelector("#ord-filter").onchange = e => { this.state.status = e.target.value; window.App.reRender(); };
    root.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      const o = DB.find("orders", b.dataset.id);
      if (b.dataset.act === "view") {
        const items = o.items.map(it => {
          const p = DB.productById(it.pid);
          return `<tr><td>${UI.esc(p?.name || "-")}</td><td class="num">${UI.fa(it.qty)}</td><td class="num">${UI.fa(it.price)}</td><td class="num">${UI.fa(it.qty * it.price)}</td></tr>`;
        }).join("");
        UI.modal({
          title: "سفارش " + o.code, wide: true, body: `
            <div class="grid g2" style="margin-bottom:12px">
              <dl class="kv"><dt>مشتری</dt><dd>${UI.esc(o.customer)}</dd><dt>تلفن</dt><dd>${UI.esc(o.phone)}</dd><dt>شهر</dt><dd>${UI.esc(o.city)}</dd><dt>تاریخ</dt><dd>${UI.date(o.createdAt)}</dd></dl>
              <dl class="kv"><dt>وضعیت</dt><dd>${DB.orderStatusLabel[o.status]}</dd><dt>روش پرداخت</dt><dd>${o.payment.method === "gateway" ? "درگاه" : o.payment.method === "cod" ? "در محل" : "کیف پول"} (${o.payment.status})</dd><dt>کد رهگیری</dt><dd>${UI.esc(o.shipping.tracking || "-")}</dd><dt>یادداشت</dt><dd>${UI.esc(o.note || "-")}</dd></dl>
            </div>
            <table class="tbl"><thead><tr><th>کالا</th><th>تعداد</th><th>قیمت واحد</th><th>جمع</th></tr></thead><tbody>${items}</tbody></table>
            <div class="hl" style="margin-top:12px">
              جمع کل: <b>${UI.fa(o.subtotal)}</b> · تخفیف: <b>${UI.fa(o.discount)}</b> · ارسال: <b>${UI.fa(o.shippingCost)}</b> · قابل پرداخت: <b>${UI.fa(o.total)} تومان</b>
            </div>`,
          extraButtons: `<button class="btn" type="button" id="ord-invoice">چاپ فاکتور</button>`
        });
        document.getElementById("ord-invoice").onclick = () => window.print();
      }
      if (b.dataset.act === "status") {
        UI.modal({
          title: "تغییر وضعیت سفارش " + o.code,
          fields: [
            { name: "status", label: "وضعیت سفارش", type: "select", options: Object.entries(DB.orderStatusLabel).map(([k, l]) => ({ value: k, label: l })), value: o.status },
            { name: "tracking", label: "کد رهگیری مرسوله", value: o.shipping.tracking },
            { name: "shipStatus", label: "وضعیت مرسوله", type: "select", options: [{ value: "در انتظار ارسال", label: "در انتظار ارسال" }, { value: "در مسیر", label: "در مسیر" }, { value: "تحویل شد", label: "تحویل شد" }], value: o.shipping.status }
          ],
          onSubmit: v => {
            DB.update("orders", o.id, { status: v.status, updatedAt: DB.iso(new Date()), shipping: { ...o.shipping, tracking: v.tracking, status: v.shipStatus } });
            DB.log("تغییر وضعیت سفارش " + o.code); UI.toast("وضعیت به‌روزرسانی شد"); window.App.reRender();
          }
        });
      }
    };
  }
};

/* -------------------------------- مشتریان --------------------------------- */
M.customers = {
  title: "مدیریت مشتریان", icon: "👥", group: "عملیات فروش",
  render() {
    const d = DB.data;
    const rows = d.customers.map(c => {
      const orders = d.orders.filter(o => o.customerId === c.id);
      const spent = orders.filter(o => o.status !== "canceled").reduce((s, o) => s + o.total, 0);
      return { ...c, orderCount: orders.length, spent };
    });
    return `<div class="page">
      <div class="kpi">
        <div class="k"><span>کل مشتریان</span><b>${UI.fa(d.customers.length)}</b></div>
        <div class="k"><span>خریداران فعال</span><b>${UI.fa(rows.filter(r => r.orderCount).length)}</b></div>
        <div class="k"><span>باشگاه وفاداری</span><b>${UI.fa(rows.filter(r => r.tier === "طلایی").length)}</b><small>مشتری طلایی</small></div>
        <div class="k"><span>جمع کیف پول‌ها</span><b>${UI.fa(rows.reduce((s, r) => s + r.wallet, 0))}</b><small>تومان</small></div>
      </div>
      <div class="card" style="margin-top:16px">
        <div class="card-h"><h2>فهرست مشتریان</h2></div>
        ${UI.table([
          { label: "مشتری", render: c => `<b>${UI.esc(c.name)}</b><div class="tiny muted">${UI.esc(c.email)}</div>` },
          { label: "تلفن / شهر", render: c => `${UI.esc(c.phone)}<div class="tiny muted">${UI.esc(c.city)}</div>` },
          { label: "سفارش‌ها", cls: "num", render: c => UI.fa(c.orderCount) },
          { label: "جمع خرید", cls: "num", render: c => UI.fa(c.spent) },
          { label: "کیف پول", cls: "num", render: c => UI.fa(c.wallet) },
          { label: "امتیاز", render: c => UI.chip(UI.fa(c.points), "brand") + " " + UI.chip(c.tier, c.tier === "طلایی" ? "warn" : c.tier === "نقره‌ای" ? "info" : "") },
          { label: "عملیات", render: c => `<button class="linkbtn" data-act="view" data-id="${c.id}">سوابق خرید</button>
              <button class="linkbtn" data-act="credit" data-id="${c.id}">کیف پول/امتیاز</button>` }
        ], rows)}
      </div>
    </div>`;
  },
  mount(root) {
    root.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      const c = DB.find("customers", b.dataset.id);
      if (b.dataset.act === "view") {
        const orders = DB.data.orders.filter(o => o.customerId === c.id);
        UI.modal({
          title: "سوابق خرید — " + c.name, wide: true,
          body: `<dl class="kv" style="margin-bottom:12px"><dt>تلفن</dt><dd>${UI.esc(c.phone)}</dd><dt>ایمیل</dt><dd>${UI.esc(c.email)}</dd><dt>شهر</dt><dd>${UI.esc(c.city)}</dd><dt>عضویت</dt><dd>${UI.date(c.createdAt)}</dd><dt>سطح</dt><dd>${UI.esc(c.tier)}</dd></dl>
            ${UI.table([
              { label: "کد", render: o => o.code },
              { label: "تاریخ", render: o => UI.date(o.createdAt) },
              { label: "مبلغ", cls: "num", render: o => UI.fa(o.total) },
              { label: "وضعیت", render: o => UI.chip(DB.orderStatusLabel[o.status], DB.orderStatusChip[o.status]) }
            ], orders, "این مشتری هنوز خریدی ثبت نکرده است.")}`
        });
      }
      if (b.dataset.act === "credit") {
        UI.modal({
          title: "کیف پول و امتیاز — " + c.name,
          fields: [
            { name: "wallet", label: "موجودی کیف پول (تومان)", type: "number", min: 0, value: c.wallet },
            { name: "points", label: "امتیاز باشگاه", type: "number", min: 0, value: c.points },
            { name: "tier", label: "سطح", type: "select", options: DB.data.loyalty.tiers.map(t => ({ value: t.name, label: t.name })), value: c.tier }
          ],
          onSubmit: v => { DB.update("customers", c.id, { wallet: Number(v.wallet), points: Number(v.points), tier: v.tier }); UI.toast("حساب مشتری به‌روزرسانی شد"); window.App.reRender(); }
        });
      }
    };
  }
};

/* ---------------------------- پرداخت و تخفیف ------------------------------ */
M.payments = {
  title: "پرداخت و تخفیف", icon: "💳", group: "عملیات فروش",
  state: { tab: "gateways" },
  render() {
    const d = DB.data, tab = this.state.tab;
    const tabs = `<div class="tabs">${[["gateways", "درگاه پرداخت"], ["coupons", "کدهای تخفیف"], ["discounts", "تخفیف محصولات"]].map(([k, l]) =>
      `<button class="${tab === k ? "on" : ""}" data-tab="${k}">${l}</button>`).join("")}</div>`;
    let body = "";
    if (tab === "gateways") {
      body = `<div class="card"><div class="card-h"><h2>درگاه‌های پرداخت</h2></div>
        ${UI.table([
          { label: "درگاه", render: g => `<b>${UI.esc(g.name)}</b>` },
          { label: "مرچنت", render: g => `<span class="mono" style="padding:3px 7px">${UI.esc(g.merchant || "-")}</span>` },
          { label: "کارمزد", render: g => UI.fa(g.fee) + "٪" },
          { label: "وضعیت", render: g => g.active ? UI.chip("فعال", "ok") : UI.chip("غیرفعال", "") },
          { label: "", render: g => `<button class="linkbtn" data-act="gw" data-id="${g.id}">تنظیمات</button>` }
        ], d.gateways)}</div>`;
    }
    if (tab === "coupons") {
      body = `<div class="card"><div class="card-h"><h2>کدهای تخفیف</h2><span class="spacer"></span><button class="btn primary sm" data-act="new-coupon">+ کد جدید</button></div>
        ${UI.table([
          { label: "کد", render: c => `<b class="mono" style="padding:2px 6px">${UI.esc(c.code)}</b>` },
          { label: "نوع", render: c => c.type === "percent" ? UI.chip(c.value + "٪", "brand") : c.type === "fixed" ? UI.chip(UI.fa(c.value) + " ت", "info") : UI.chip("ارسال رایگان", "ok") },
          { label: "حداقل خرید", cls: "num", render: c => UI.fa(c.minOrder) },
          { label: "استفاده", render: c => `${UI.fa(c.used)} / ${UI.fa(c.limit)}<div class="progress" style="margin-top:4px"><i style="width:${UI.pct(c.used, c.limit)}%"></i></div>` },
          { label: "انقضا", render: c => UI.date(c.expiresAt) },
          { label: "وضعیت", render: c => c.active ? UI.chip("فعال", "ok") : UI.chip("غیرفعال", "") },
          { label: "", render: c => `<button class="linkbtn" data-act="toggle-coupon" data-id="${c.id}">${c.active ? "غیرفعال" : "فعال"} کن</button>
              <button class="linkbtn danger" data-act="del-coupon" data-id="${c.id}">حذف</button>` }
        ], d.coupons)}</div>`;
    }
    if (tab === "discounts") {
      body = `<div class="card"><div class="card-h"><h2>تخفیف محصولات</h2><span class="hint">درصد تخفیف را تعیین کنید؛ قیمت قبلی خودکار محاسبه می‌شود.</span></div>
        ${UI.table([
          { label: "محصول", render: p => UI.esc(p.name) },
          { label: "قیمت", cls: "num", render: p => UI.fa(p.price) },
          { label: "قیمت قبل", cls: "num", render: p => p.oldPrice ? UI.fa(p.oldPrice) : "-" },
          { label: "تخفیف فعلی", render: p => p.oldPrice ? UI.chip(Math.round((1 - p.price / p.oldPrice) * 100) + "٪", "ok") : UI.chip("ندارد", "") },
          { label: "", render: p => `<button class="btn sm" data-act="disc" data-id="${p.id}">تعیین تخفیف</button>` }
        ], d.products)}</div>`;
    }
    return `<div class="page">${tabs}${body}</div>`;
  },
  mount(root) {
    root.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { this.state.tab = b.dataset.tab; window.App.reRender(); });
    root.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      const act = b.dataset.act, id = b.dataset.id;
      if (act === "gw") {
        const g = DB.find("gateways", id);
        UI.modal({
          title: "تنظیمات " + g.name,
          fields: [
            { name: "merchant", label: "شناسهٔ پذیرنده (Merchant ID)", value: g.merchant },
            { name: "fee", label: "کارمزد (٪)", type: "number", step: "0.1", value: g.fee },
            { name: "active", label: "فعال باشد", type: "checkbox", value: g.active }
          ],
          onSubmit: v => { DB.update("gateways", g.id, { merchant: v.merchant, fee: Number(v.fee), active: v.active }); UI.toast("درگاه ذخیره شد"); window.App.reRender(); }
        });
      }
      if (act === "new-coupon") {
        UI.modal({
          title: "کد تخفیف جدید",
          fields: [
            { name: "code", label: "کد", placeholder: "NOWRUZ20" },
            { name: "type", label: "نوع", type: "select", options: [{ value: "percent", label: "درصدی" }, { value: "fixed", label: "مبلغ ثابت" }, { value: "freeShipping", label: "ارسال رایگان" }] },
            { name: "value", label: "مقدار (٪ یا تومان)", type: "number", min: 0, value: 10 },
            { name: "minOrder", label: "حداقل خرید", type: "number", min: 0, value: 0 },
            { name: "limit", label: "سقف استفاده", type: "number", min: 1, value: 100 },
            { name: "expiresAt", label: "تاریخ انقضا", type: "date", value: DB.iso(new Date(Date.now() + 30 * 86400000)) }
          ],
          onSubmit: v => {
            if (!v.code) return false;
            DB.add("coupons", { code: v.code.toUpperCase(), type: v.type, value: Number(v.value), minOrder: Number(v.minOrder), limit: Number(v.limit), used: 0, expiresAt: v.expiresAt, active: true });
            UI.toast("کد تخفیف ساخته شد"); window.App.reRender();
          }
        });
      }
      if (act === "toggle-coupon") { const c = DB.find("coupons", id); DB.update("coupons", id, { active: !c.active }); window.App.reRender(); }
      if (act === "del-coupon") UI.confirm("این کد تخفیف حذف شود؟", () => { DB.remove("coupons", id); UI.toast("حذف شد"); window.App.reRender(); });
      if (act === "disc") {
        const p = DB.productById(id);
        UI.modal({
          title: "تخفیف — " + p.name,
          fields: [{ name: "percent", label: "درصد تخفیف (۰ = حذف تخفیف)", type: "number", min: 0, value: p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0 }],
          onSubmit: v => {
            const pc = Number(v.percent);
            if (pc <= 0) DB.update("products", p.id, { oldPrice: 0 });
            else { const base = p.oldPrice || p.price; DB.update("products", p.id, { oldPrice: base, price: Math.round(base * (1 - pc / 100)) }); }
            UI.toast("تخفیف اعمال شد"); window.App.reRender();
          }
        });
      }
    };
  }
};

/* ---------------------------------- ارسال --------------------------------- */
M.shipping = {
  title: "مدیریت ارسال", icon: "🚚", group: "عملیات فروش",
  render() {
    const d = DB.data;
    const shipments = d.orders.filter(o => o.status === "shipped" || o.status === "delivered");
    return `<div class="page">
      <div class="card">
        <div class="card-h"><h2>روش‌های ارسال</h2><span class="spacer"></span><button class="btn primary sm" data-act="new">+ روش جدید</button></div>
        ${UI.table([
          { label: "روش", render: m => `<b>${UI.esc(m.name)}</b>` },
          { label: "هزینه", cls: "num", render: m => m.cost ? UI.fa(m.cost) : "پس‌کرایه" },
          { label: "زمان تحویل", render: m => `${UI.fa(m.minDays)} تا ${UI.fa(m.maxDays)} روز` },
          { label: "ارسال رایگان از", cls: "num", render: m => m.freeOver ? UI.fa(m.freeOver) : "-" },
          { label: "وضعیت", render: m => m.active ? UI.chip("فعال", "ok") : UI.chip("غیرفعال", "") },
          { label: "", render: m => `<button class="linkbtn" data-act="edit" data-id="${m.id}">ویرایش</button>
              <button class="linkbtn danger" data-act="del" data-id="${m.id}">حذف</button>` }
        ], d.shipping)}
      </div>
      <div class="card" style="margin-top:16px">
        <div class="card-h"><h2>پیگیری مرسولات</h2></div>
        ${UI.table([
          { label: "سفارش", render: o => o.code },
          { label: "مشتری", render: o => UI.esc(o.customer) },
          { label: "روش", render: o => UI.esc(o.shipping.method) },
          { label: "کد رهگیری", render: o => o.shipping.tracking ? `<span class="mono" style="padding:2px 6px">${UI.esc(o.shipping.tracking)}</span>` : UI.chip("ثبت نشده", "warn") },
          { label: "وضعیت مرسوله", render: o => UI.chip(o.shipping.status, o.shipping.status === "تحویل شد" ? "ok" : o.shipping.status === "در مسیر" ? "info" : "warn") },
          { label: "", render: o => `<button class="linkbtn" data-act="track" data-id="${o.id}">به‌روزرسانی</button>` }
        ], shipments)}
      </div>
    </div>`;
  },
  mount(root) {
    root.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      const act = b.dataset.act, id = b.dataset.id;
      if (act === "new" || act === "edit") {
        const m = act === "edit" ? DB.find("shipping", id) : null;
        UI.modal({
          title: m ? "ویرایش روش ارسال" : "روش ارسال جدید",
          fields: [
            { name: "name", label: "نام روش", value: m?.name || "" },
            { name: "cost", label: "هزینه (تومان)", type: "number", min: 0, value: m?.cost ?? 60000 },
            { name: "minDays", label: "کمترین روز", type: "number", min: 0, value: m?.minDays ?? 2 },
            { name: "maxDays", label: "بیشترین روز", type: "number", min: 0, value: m?.maxDays ?? 4 },
            { name: "freeOver", label: "رایگان از مبلغ", type: "number", min: 0, value: m?.freeOver ?? 0 },
            { name: "active", label: "فعال", type: "checkbox", value: m ? m.active : true }
          ],
          onSubmit: v => {
            const item = { name: v.name, cost: Number(v.cost), minDays: Number(v.minDays), maxDays: Number(v.maxDays), freeOver: Number(v.freeOver), active: v.active };
            m ? DB.update("shipping", m.id, item) : DB.add("shipping", item);
            UI.toast("ذخیره شد"); window.App.reRender();
          }
        });
      }
      if (act === "del") UI.confirm("این روش ارسال حذف شود؟", () => { DB.remove("shipping", id); UI.toast("حذف شد"); window.App.reRender(); });
      if (act === "track") {
        const o = DB.find("orders", id);
        UI.modal({
          title: "به‌روزرسانی مرسوله " + o.code,
          fields: [
            { name: "tracking", label: "کد رهگیری", value: o.shipping.tracking },
            { name: "status", label: "وضعیت", type: "select", options: [{ value: "در انتظار ارسال", label: "در انتظار ارسال" }, { value: "در مسیر", label: "در مسیر" }, { value: "تحویل شد", label: "تحویل شد" }], value: o.shipping.status }
          ],
          onSubmit: v => {
            const patch = { shipping: { ...o.shipping, tracking: v.tracking, status: v.status } };
            if (v.status === "تحویل شد") patch.status = "delivered";
            if (v.status === "در مسیر") patch.status = "shipped";
            DB.update("orders", o.id, patch); UI.toast("مرسوله به‌روزرسانی شد"); window.App.reRender();
          }
        });
      }
    };
  }
};

/* ---------------------------------- نظرات --------------------------------- */
M.reviews = {
  title: "مدیریت نظرات", icon: "💬", group: "عملیات فروش",
  state: { status: "pending" },
  render() {
    const d = DB.data, st = this.state;
    const list = d.reviews.filter(r => st.status === "all" || r.status === st.status);
    return `<div class="page">
      <div class="tabs">
        ${[["pending", "در انتظار تأیید"], ["approved", "تأیید شده"], ["rejected", "رد شده"], ["all", "همه"]].map(([k, l]) =>
          `<button class="${st.status === k ? "on" : ""}" data-f="${k}">${l} ${k === "pending" ? `(${UI.fa(d.reviews.filter(r => r.status === "pending").length)})` : ""}</button>`).join("")}
      </div>
      <div class="card">
        <div class="card-h"><h2>دیدگاه مشتریان</h2></div>
        ${UI.table([
          { label: "محصول", render: r => UI.esc(DB.productById(r.pid)?.name || "-") },
          { label: "مشتری", render: r => `${UI.esc(r.customer)}<div class="tiny muted">${UI.date(r.createdAt)}</div>` },
          { label: "امتیاز", render: r => "⭐".repeat(r.rating) },
          { label: "متن", render: r => `<div style="max-width:320px">${UI.esc(r.text)}</div>${r.reply ? `<div class="tiny" style="color:var(--brand-dark);margin-top:4px">↩ ${UI.esc(r.reply)}</div>` : ""}` },
          { label: "وضعیت", render: r => UI.chip(r.status === "approved" ? "تأیید شده" : r.status === "rejected" ? "رد شده" : "در انتظار", r.status === "approved" ? "ok" : r.status === "rejected" ? "bad" : "warn") },
          { label: "عملیات", render: r => `
              ${r.status !== "approved" ? `<button class="linkbtn" data-act="ok" data-id="${r.id}">تأیید</button>` : ""}
              ${r.status !== "rejected" ? `<button class="linkbtn danger" data-act="no" data-id="${r.id}">رد</button>` : ""}
              <button class="linkbtn" data-act="reply" data-id="${r.id}">پاسخ</button>
              <button class="linkbtn danger" data-act="del" data-id="${r.id}">حذف</button>` }
        ], list, "دیدگاهی با این فیلتر وجود ندارد.")}
      </div>
    </div>`;
  },
  mount(root) {
    root.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { this.state.status = b.dataset.f; window.App.reRender(); });
    root.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      const act = b.dataset.act, id = b.dataset.id, r = DB.find("reviews", id);
      if (act === "ok") { DB.update("reviews", id, { status: "approved" }); UI.toast("دیدگاه تأیید شد"); window.App.reRender(); }
      if (act === "no") { DB.update("reviews", id, { status: "rejected" }); UI.toast("دیدگاه رد شد"); window.App.reRender(); }
      if (act === "del") UI.confirm("این دیدگاه حذف شود؟", () => { DB.remove("reviews", id); UI.toast("حذف شد"); window.App.reRender(); });
      if (act === "reply") {
        UI.modal({
          title: "پاسخ به " + r.customer,
          fields: [{ name: "reply", label: "متن پاسخ", type: "textarea", full: true, value: r.reply || "" }],
          onSubmit: v => { DB.update("reviews", id, { reply: v.reply, status: "approved" }); UI.toast("پاسخ ثبت شد"); window.App.reRender(); }
        });
      }
    };
  }
};

/* -------------------------------- گزارش‌ها -------------------------------- */
M.reports = {
  title: "گزارش‌گیری", icon: "📈", group: "عملیات فروش",
  state: { range: 14 },
  render() {
    const s = DB.stats(), d = DB.data;
    const series = DB.salesSeries(this.state.range);
    const monthly = DB.monthlySeries(6);
    const top = [...d.products].sort((a, b) => b.sold - a.sold);
    return `<div class="page">
      <div class="kpi">
        <div class="k"><span>فروش امروز</span><b>${UI.fa(s.salesToday)}</b></div>
        <div class="k"><span>فروش ۳۰ روز</span><b>${UI.fa(s.salesMonth)}</b></div>
        <div class="k"><span>سود برآوردی</span><b>${UI.fa(s.profit)}</b><small>حاشیه ۲۸٪</small></div>
        <div class="k"><span>میانگین سبد</span><b>${UI.fa(s.aov)}</b></div>
      </div>
      <div class="grid g2" style="margin-top:16px">
        <div class="card"><div class="card-h"><h2>فروش روزانه</h2><span class="spacer"></span>
          <select id="rep-range" style="padding:6px 9px;border:1px solid var(--adm-line);border-radius:9px">
            <option value="7" ${this.state.range === 7 ? "selected" : ""}>۷ روز</option>
            <option value="14" ${this.state.range === 14 ? "selected" : ""}>۱۴ روز</option>
            <option value="30" ${this.state.range === 30 ? "selected" : ""}>۳۰ روز</option>
          </select></div>
          ${UI.bars(series, x => UI.fa(new Date(x.date).getDate()))}</div>
        <div class="card"><div class="card-h"><h2>فروش ماهانه</h2></div>${UI.bars(monthly)}</div>
      </div>
      <div class="card" style="margin-top:16px">
        <div class="card-h"><h2>محصولات پرفروش</h2><span class="spacer"></span><button class="btn sm" data-act="csv">خروجی CSV</button></div>
        ${UI.table([
          { label: "#", render: (p) => UI.fa(top.indexOf(p) + 1) },
          { label: "محصول", render: p => UI.esc(p.name) },
          { label: "دسته", render: p => UI.esc(DB.catName(p.category)) },
          { label: "تعداد فروش", cls: "num", render: p => UI.fa(p.sold) },
          { label: "درآمد برآوردی", cls: "num", render: p => UI.fa(p.sold * p.price) },
          { label: "موجودی", render: p => UI.fa(p.stock) },
          { label: "سهم فروش", render: p => `<div class="progress" style="min-width:90px"><i style="width:${UI.pct(p.sold, top[0].sold)}%"></i></div>` }
        ], top)}
      </div>
    </div>`;
  },
  mount(root) {
    const sel = root.querySelector("#rep-range");
    if (sel) sel.onchange = e => { this.state.range = Number(e.target.value); window.App.reRender(); };
    root.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      if (b.dataset.act === "csv") {
        const rows = [["محصول", "دسته", "فروش", "قیمت", "درآمد"]];
        DB.data.products.forEach(p => rows.push([p.name, DB.catName(p.category), p.sold, p.price, p.sold * p.price]));
        UI.download("haft-ghalam-sales.csv", "\uFEFF" + rows.map(r => r.join(",")).join("\n"), "text/csv;charset=utf-8");
      }
    };
  }
};

/* ---------------------------- صفحات سایت -------------------------------- */
M.pages = {
  title: "مدیریت صفحات", icon: "📄", group: "عملیات فروش",
  render() {
    const d = DB.data;
    return `<div class="page"><div class="card">
      <div class="card-h"><h2>صفحات ثابت سایت</h2><span class="hint">درباره ما، تماس، قوانین و مجوزها</span><span class="spacer"></span>
        <button class="btn primary sm" data-act="new">+ صفحهٔ جدید</button></div>
      ${UI.table([
        { label: "عنوان", render: p => `<b>${UI.esc(p.title)}</b><div class="tiny muted">/${UI.esc(p.slug)}</div>` },
        { label: "متا", render: p => `<div class="tiny">${UI.esc(p.metaTitle || "-")}</div><div class="tiny muted">${UI.esc((p.metaDesc || "").slice(0, 60))}</div>` },
        { label: "به‌روزرسانی", render: p => UI.date(p.updatedAt) },
        { label: "وضعیت", render: p => p.status === "published" ? UI.chip("منتشر شده", "ok") : UI.chip("پیش‌نویس", "warn") },
        { label: "", render: p => `<button class="linkbtn" data-act="edit" data-id="${p.id}">ویرایش</button>
            <a class="linkbtn" href="${UI.esc(p.slug)}.html" target="_blank">پیش‌نمایش</a>
            <button class="linkbtn danger" data-act="del" data-id="${p.id}">حذف</button>` }
      ], d.pages)}</div></div>`;
  },
  mount(root) {
    root.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      const act = b.dataset.act, id = b.dataset.id;
      if (act === "new" || act === "edit") {
        const p = act === "edit" ? DB.find("pages", id) : null;
        UI.modal({
          title: p ? "ویرایش صفحه" : "صفحهٔ جدید", wide: true,
          fields: [
            { name: "title", label: "عنوان", value: p?.title || "" },
            { name: "slug", label: "نامک (URL)", value: p?.slug || "" },
            { name: "metaTitle", label: "عنوان متا (SEO)", value: p?.metaTitle || "" },
            { name: "metaDesc", label: "توضیحات متا", value: p?.metaDesc || "" },
            { name: "status", label: "وضعیت", type: "select", options: [{ value: "published", label: "منتشر شده" }, { value: "draft", label: "پیش‌نویس" }], value: p?.status || "draft" },
            { name: "body", label: "متن صفحه", type: "textarea", full: true, rows: 6, value: p?.body || "" }
          ],
          onSubmit: v => {
            const item = { title: v.title, slug: v.slug || DB.slugify(v.title), metaTitle: v.metaTitle, metaDesc: v.metaDesc, status: v.status, body: v.body, updatedAt: DB.iso(new Date()) };
            if (p) DB.update("pages", p.id, item); else DB.add("pages", { ...item, id: item.slug });
            UI.toast("صفحه ذخیره شد"); window.App.reRender();
          }
        });
      }
      if (act === "del") UI.confirm("این صفحه حذف شود؟", () => { DB.remove("pages", id); UI.toast("حذف شد"); window.App.reRender(); });
    };
  }
};

/* ---------------------------- کاربران پنل --------------------------------- */
M.users = {
  title: "کاربران پنل", icon: "🔑", group: "عملیات فروش",
  render() {
    const d = DB.data;
    const permList = ["داشبورد", "محصولات", "موجودی", "سفارش‌ها", "مشتریان", "پرداخت و تخفیف", "ارسال", "نظرات", "گزارش‌ها", "صفحات", "کاربران", "بازاریابی", "سئو"];
    return `<div class="page">
      <div class="card">
        <div class="card-h"><h2>کاربران پنل و سطوح دسترسی</h2><span class="spacer"></span><button class="btn primary sm" data-act="new">+ کاربر جدید</button></div>
        ${UI.table([
          { label: "نام", render: u => `<b>${UI.esc(u.name)}</b><div class="tiny muted">${UI.esc(u.username)}</div>` },
          { label: "نقش", render: u => UI.chip(DB.ROLES[u.role]?.label || u.role, DB.ROLES[u.role]?.color || "") },
          { label: "آخرین ورود", render: u => UI.date(u.lastLogin) },
          { label: "وضعیت", render: u => u.active ? UI.chip("فعال", "ok") : UI.chip("غیرفعال", "bad") },
          { label: "", render: u => `<button class="linkbtn" data-act="edit" data-id="${u.id}">ویرایش</button>
              <button class="linkbtn" data-act="toggle" data-id="${u.id}">${u.active ? "غیرفعال" : "فعال"} کن</button>
              ${u.role !== "admin" ? `<button class="linkbtn danger" data-act="del" data-id="${u.id}">حذف</button>` : ""}` }
        ], d.users)}
      </div>
      <div class="card" style="margin-top:16px">
        <div class="card-h"><h2>ماتریس دسترسی</h2></div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>بخش</th>${Object.entries(DB.ROLES).map(([, r]) => `<th>${r.label}</th>`).join("")}</tr></thead>
        <tbody>${permList.map(p => `<tr><td>${p}</td>${Object.values(DB.ROLES).map(r => `<td>${r.perms.includes("*") ? "✅" : (r.perms.length && permList.indexOf(p) > -1 ? "—" : "")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
        <p class="tiny muted" style="margin-top:10px">مدیر کل به همهٔ بخش‌ها دسترسی دارد. انباردار: محصولات، موجودی، سفارش‌ها، ارسال، گزارش‌ها و کالاهای ناموجود. اپراتور: سفارش‌ها، مشتریان، نظرات، صفحات، وبلاگ و اعلان‌ها.</p>
      </div>
    </div>`;
  },
  mount(root) {
    root.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      const act = b.dataset.act, id = b.dataset.id;
      if (act === "new" || act === "edit") {
        const u = act === "edit" ? DB.find("users", id) : null;
        UI.modal({
          title: u ? "ویرایش کاربر" : "کاربر جدید پنل",
          fields: [
            { name: "name", label: "نام و نام خانوادگی", value: u?.name || "" },
            { name: "username", label: "نام کاربری", value: u?.username || "" },
            { name: "pass", label: "رمز عبور", value: u?.pass || "" },
            { name: "role", label: "نقش", type: "select", options: Object.entries(DB.ROLES).map(([k, r]) => ({ value: k, label: r.label })), value: u?.role || "operator" },
            { name: "active", label: "فعال", type: "checkbox", value: u ? u.active : true }
          ],
          onSubmit: v => {
            if (!v.username) return false;
            const item = { name: v.name, username: v.username, pass: v.pass, role: v.role, active: v.active };
            if (u) DB.update("users", u.id, item); else DB.add("users", { ...item, lastLogin: DB.iso(new Date()) });
            UI.toast("کاربر ذخیره شد"); window.App.reRender();
          }
        });
      }
      if (act === "toggle") { const u = DB.find("users", id); DB.update("users", id, { active: !u.active }); window.App.reRender(); }
      if (act === "del") UI.confirm("این کاربر حذف شود؟", () => { DB.remove("users", id); UI.toast("حذف شد"); window.App.reRender(); });
    };
  }
};
