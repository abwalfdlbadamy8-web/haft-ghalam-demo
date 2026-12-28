// منطق صفحه‌ها: خانه، فروشگاه، جزئیات کالا، سبد و ورود.
const qs = () => new URLSearchParams(location.search);
const money = n => faNum(n) + " تومان";
const offPct = p => p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;

function productCard(p) {
  const off = offPct(p);
  return `<article class="card">
    <a class="card-img" href="product.html?id=${p.id}"><img src="${placeholder(p)}" alt="${p.name}" loading="lazy">${p.badge ? `<span class="pill">${p.badge}</span>` : ""}${off ? `<span class="pill off">${off}٪</span>` : ""}</a>
    <div class="card-body">
      <small>${catName(p.category)} • ${p.brand}</small>
      <a class="card-title" href="product.html?id=${p.id}">${p.name}</a>
      <div class="stars">★ ${p.rating} <span>(${faNum(p.sold)} فروش)</span></div>
      <div class="price">${p.oldPrice ? `<s>${money(p.oldPrice)}</s>` : ""}<b>${money(p.price)}</b></div>
      <button class="btn primary block" data-add="${p.id}" ${p.stock <= 0 ? "disabled" : ""}>${p.stock <= 0 ? "ناموجود" : "افزودن به سبد"}</button>
    </div></article>`;
}

function initHome() {
  const cats = document.getElementById("home-cats");
  if (cats) cats.innerHTML = CATEGORIES.map(c => {
    const p = PRODUCTS.find(x => x.category === c.id) || PRODUCTS[0];
    return `<a class="cat-tile" href="shop.html?cat=${c.id}"><img src="${placeholder(p, 500)}" alt=""><span>${c.icon} ${c.name}</span></a>`;
  }).join("");
  const best = document.getElementById("home-best");
  if (best) best.innerHTML = [...PRODUCTS].sort((a, b) => b.sold - a.sold).slice(0, 8).map(productCard).join("");
  const sale = document.getElementById("home-sale");
  if (sale) sale.innerHTML = PRODUCTS.filter(p => p.oldPrice).slice(0, 8).map(productCard).join("");
}

function initShop() {
  const grid = document.getElementById("shop-grid"); if (!grid) return;
  const q = qs(); let list = [...PRODUCTS];
  const cat = q.get("cat"), term = (q.get("q") || "").trim(), sort = q.get("sort") || "new", sale = q.get("sale") === "1";
  if (cat) list = list.filter(p => p.category === cat);
  if (term) list = list.filter(p => (p.name + p.brand + catName(p.category)).includes(term));
  if (sale) list = list.filter(p => p.oldPrice);
  if (sort === "cheap") list.sort((a, b) => a.price - b.price);
  if (sort === "exp") list.sort((a, b) => b.price - a.price);
  if (sort === "rate") list.sort((a, b) => b.rating - a.rating);
  if (sort === "new") list.sort((a, b) => b.id - a.id);

  const side = document.getElementById("shop-cats");
  if (side) side.innerHTML = `<a href="shop.html" class="${!cat ? "on" : ""}">همه محصولات</a>` + CATEGORIES.map(c =>
    `<a href="shop.html?cat=${c.id}" class="${cat === c.id ? "on" : ""}">${c.icon} ${c.name}<span>${faNum(PRODUCTS.filter(p => p.category === c.id).length)}</span></a>`).join("");

  const per = 8, page = Math.max(1, Number(q.get("page") || 1)), pages = Math.max(1, Math.ceil(list.length / per));
  grid.innerHTML = list.length ? list.slice((page - 1) * per, page * per).map(productCard).join("") : `<p class="muted">محصولی پیدا نشد.</p>`;
  const pg = document.getElementById("shop-pages");
  if (pg) {
    const link = n => { const u = new URLSearchParams(q); u.set("page", n); return "shop.html?" + u.toString(); };
    pg.innerHTML = Array.from({ length: pages }, (_, i) => `<a class="${i + 1 === page ? "on" : ""}" href="${link(i + 1)}">${faNum(i + 1)}</a>`).join("");
  }
  const title = document.getElementById("shop-title");
  if (title) title.textContent = term ? `نتایج جستجو: ${term}` : cat ? catName(cat) : "فروشگاه";
}

function initProduct() {
  const box = document.getElementById("product-box"); if (!box) return;
  const p = byId(qs().get("id"));
  if (!p) { box.innerHTML = `<p class="muted">این کالا پیدا نشد.</p>`; return; }
  document.title = p.name + " | " + STORE_CONFIG.name;
  const off = offPct(p);
  const imgs = [0, 1, 2].map(i => placeholder({ ...p, id: p.id * 10 + i }, 700));
  // پیشنهادهای ثبت‌شده در پنل مدیریت (Cross-Sell / Upsell)
  const relItems = (p.related || []).map(id => byId(id)).filter(Boolean);
  const upItems = (p.upsell || []).map(id => byId(id)).filter(Boolean);
  const relBlock = relItems.length ? `<section class="section"><div class="section-head"><h2>این را هم ببینید</h2><span class="muted">پیشنهاد مکمل</span></div>
    <div class="grid">${relItems.slice(0, 4).map(productCard).join("")}</div></section>` : "";
  const upBlock = upItems.length ? `<section class="section"><div class="section-head"><h2>پیشنهاد ارتقا</h2><span class="muted">کیفیت بالاتر، تجربهٔ بهتر</span></div>
    <div class="grid">${upItems.slice(0, 4).map(productCard).join("")}</div></section>` : "";
  box.innerHTML = `
  <section class="product-layout">
    <div class="gallery"><img id="main-img" src="${imgs[0]}" alt="${p.name}">
      <div class="thumbs">${imgs.map((s, i) => `<button data-thumb="${s}" class="${i === 0 ? "on" : ""}"><img src="${s}" alt=""></button>`).join("")}</div></div>
    <div class="product-info">
      <small>${catName(p.category)} • ${p.brand}</small><h1>${p.name}</h1>
      <div class="stars">★ ${p.rating} <span>(${faNum(p.sold)} فروش)</span></div>
      <p class="muted">${p.desc}</p>
      <div class="price big">${p.oldPrice ? `<s>${money(p.oldPrice)}</s>` : ""}<b id="p-price">${money(p.price)}</b>${off ? `<span class="pill off">${off}٪ تخفیف</span>` : ""}</div>
      ${p.options?.length > 1 ? `<div class="options"><b>انتخاب گزینه:</b><div>${p.options.map((o, i) => `<button data-opt="${i}" class="${i === 0 ? "on" : ""}">${o.name}</button>`).join("")}</div></div>` : ""}
      <div class="buy-row"><label>تعداد <input id="p-qty" type="number" min="1" value="1"></label>
      <button class="btn primary" id="p-add" ${p.stock <= 0 ? "disabled" : ""}>${p.stock <= 0 ? "ناموجود" : "افزودن به سبد خرید"}</button></div>
      <ul class="meta"><li>موجودی: ${p.stock > 0 ? faNum(p.stock) + " عدد" : "ناموجود"}</li><li>ارسال: ${STORE_CONFIG.freeShippingThreshold} تومان به بالا رایگان</li><li>ضمانت: اصالت و سلامت کالا</li></ul>
    </div>
  </section>
  <section class="tabs">
    <div class="tab-btns"><button class="on" data-tab="desc">معرفی</button><button data-tab="spec">مشخصات</button><button data-tab="cm">دیدگاه‌ها</button></div>
    <div class="tab-panel" id="tab-desc"><p>${p.desc}</p><p>این متن نمونه است؛ در نسخه نهایی از پنل مدیریت یا API خوانده می‌شود.</p></div>
    <div class="tab-panel" id="tab-spec" hidden><table class="spec"><tr><td>برند</td><td>${p.brand}</td></tr><tr><td>دسته</td><td>${catName(p.category)}</td></tr><tr><td>امتیاز</td><td>${p.rating} از ۵</td></tr></table></div>
    <div class="tab-panel" id="tab-cm" hidden><p class="muted">هنوز دیدگاهی ثبت نشده است.</p></div>
  </section>
  ${relBlock}${upBlock}
  <section class="section"><div class="section-head"><h2>کالاهای مرتبط</h2><a href="shop.html?cat=${p.category}">مشاهده همه</a></div>
  <div class="grid">${PRODUCTS.filter(x => x.category === p.category && x.id !== p.id).slice(0, 4).map(productCard).join("")}</div></section>`;
  let selected = p.options?.[0] || { name: "", price: p.price };
  box.addEventListener("click", e => {
    const th = e.target.closest("[data-thumb]"); if (th) { document.getElementById("main-img").src = th.dataset.thumb; box.querySelectorAll("[data-thumb]").forEach(b => b.classList.toggle("on", b === th)); }
    const op = e.target.closest("[data-opt]"); if (op) { selected = p.options[Number(op.dataset.opt)]; box.querySelectorAll("[data-opt]").forEach(b => b.classList.toggle("on", b === op)); document.getElementById("p-price").textContent = money(selected.price); }
    const tb = e.target.closest("[data-tab]"); if (tb) { box.querySelectorAll("[data-tab]").forEach(b => b.classList.toggle("on", b === tb)); box.querySelectorAll(".tab-panel").forEach(pn => pn.hidden = pn.id !== "tab-" + tb.dataset.tab); }
  });
  document.getElementById("p-add")?.addEventListener("click", () => {
    Cart.add(p.id, Number(document.getElementById("p-qty").value || 1), selected.name);
    Layout.renderCart(); Layout.toast("به سبد خرید اضافه شد");
  });
}

function initCart() {
  const box = document.getElementById("cart-page"); if (!box) return;
  const state = { coupon: localStorage.getItem("hg_coupon") || "", shippingId: "", pay: "gateway", form: { name: "", phone: "", address: "" } };
  const online = !!window.HG_ONLINE;

  const calc = () => {
    const items = Cart.load();
    const subtotal = Cart.total();
    let discount = 0, code = null;
    if (state.coupon) {
      const c = (window.HG_COUPONS || []).find(x => x.code.toLowerCase() === state.coupon.toLowerCase());
      if (c && subtotal >= (c.minOrder || 0)) {
        code = c.code;
        discount = c.type === "percent" ? Math.round(subtotal * c.value / 100)
          : c.type === "fixed" ? Math.min(c.value, subtotal) : 0;
      }
    }
    const free = subtotal - discount >= STORE_CONFIG.freeShippingThreshold;
    const methods = (window.HG_SHIPPING && window.HG_SHIPPING.length) ? window.HG_SHIPPING : [{ id: 1, name: "پست پیشتاز", cost: STORE_CONFIG.shippingCost }];
    const ship = methods.find(m => String(m.id) === String(state.shippingId)) || methods[0];
    state.shippingId = ship.id;
    const shipCost = free ? 0 : Number(ship.cost || 0);
    return { items, subtotal, discount, code, ship, methods, shipCost, total: subtotal - discount + shipCost };
  };

  const render = () => {
    // مقادیر فرم را قبل از بازسازی DOM نگه می‌داریم
    const fName = document.getElementById("co-name"), fPhone = document.getElementById("co-phone"), fAddr = document.getElementById("co-address"), fPay = document.getElementById("co-pay");
    if (fName) state.form = { name: fName.value, phone: fPhone.value, address: fAddr.value };
    if (fPay) state.pay = fPay.value;
    const c = calc();
    if (!c.items.length) {
      box.innerHTML = `<div class="empty"><h2>سبد خرید خالی است</h2><a class="btn primary" href="shop.html">شروع خرید</a></div>`;
      return;
    }
    box.innerHTML = `<div class="cart-layout"><div class="cart-list">${c.items.map(i => { const p = byId(i.id); return p ? `
      <div class="cart-row"><img src="${placeholder(p, 220)}" alt=""><div><a href="product.html?id=${p.id}"><b>${p.name}</b></a><small>${i.option || ""}</small>
      <div class="qty"><button data-qty="-1" data-id="${p.id}" data-opt="${i.option}">−</button><span>${faNum(i.qty)}</span><button data-qty="1" data-id="${p.id}" data-opt="${i.option}">+</button></div></div>
      <div class="cart-side"><b>${money(p.price * i.qty)}</b><button class="link" data-remove data-id="${p.id}" data-opt="${i.option}">حذف</button></div></div>` : ""; }).join("")}
      <div class="checkout-card">
        <h3>اطلاعات تحویل</h3>
        <div class="checkout-grid">
          <label>نام و نام خانوادگی<input id="co-name" value="${(state.form.name || "").replace(/"/g, "&quot;")}" placeholder="مثلاً سارا محمدی" required></label>
          <label>شماره موبایل<input id="co-phone" inputmode="tel" value="${(state.form.phone || "").replace(/"/g, "&quot;")}" placeholder="09120000000" required></label>
          <label class="wide">آدرس کامل<input id="co-address" value="${(state.form.address || "").replace(/"/g, "&quot;")}" placeholder="شهر، خیابان، پلاک، واحد"></label>
          <label>روش ارسال<select id="co-ship">${c.methods.map(m => `<option value="${m.id}" ${String(m.id) === String(c.ship.id) ? "selected" : ""}>${m.name}${m.cost ? " — " + faNum(m.cost) + " تومان" : " — پس‌کرایه"}</option>`).join("")}</select></label>
          <label>روش پرداخت<select id="co-pay"><option value="gateway" ${state.pay === "gateway" ? "selected" : ""}>پرداخت اینترنتی</option><option value="cod" ${state.pay === "cod" ? "selected" : ""}>پرداخت در محل</option></select></label>
        </div>
      </div></div>
      <aside class="summary"><h3>جمع سبد</h3>
      <div class="row-between"><span>جمع کالاها</span><b>${money(c.subtotal)}</b></div>
      <div class="coupon-box"><input id="co-coupon" value="${state.coupon}" placeholder="کد تخفیف"><button class="btn sm" id="co-apply">اعمال</button></div>
      ${c.code ? `<div class="row-between" style="color:#2f7d5d"><span>تخفیف (${c.code})</span><b>−${money(c.discount)}</b></div>` : ""}
      <div class="row-between"><span>هزینه ارسال</span><b>${c.shipCost ? money(c.shipCost) : "رایگان"}</b></div><hr>
      <div class="row-between total"><span>قابل پرداخت</span><b>${money(c.total)}</b></div>
      <button class="btn primary block" id="co-submit">ثبت سفارش</button>
      <p class="tiny muted" id="co-note" style="min-height:18px">${online ? "سفارش روی سرور ثبت می‌شود." : "حالت نمایشی: سفارش ثبت واقعی نمی‌شود."}</p>
      <a class="btn ghost block" href="shop.html">ادامه خرید</a></aside></div>`;
  };

  box.addEventListener("click", e => {
    const q = e.target.closest("[data-qty]"), r = e.target.closest("[data-remove]");
    if (q) { const it = Cart.load().find(i => i.id === Number(q.dataset.id) && i.option === q.dataset.opt); if (it) Cart.setQty(it.id, it.option, it.qty + Number(q.dataset.qty)); Layout.renderCart(); render(); }
    if (r) { Cart.remove(r.dataset.id, r.dataset.opt); Layout.renderCart(); render(); }
    if (e.target.closest("#co-apply")) {
      state.coupon = (document.getElementById("co-coupon").value || "").trim();
      localStorage.setItem("hg_coupon", state.coupon);
      const c = calc();
      Layout.toast(c.code ? "کد تخفیف اعمال شد" : "کد تخفیف معتبر نیست");
      render();
    }
    if (e.target.closest("#co-submit")) submit();
  });
  box.addEventListener("change", e => {
    if (e.target.id === "co-ship") { state.shippingId = e.target.value; render(); }
  });

  async function submit() {
    const name = document.getElementById("co-name").value.trim();
    const phone = document.getElementById("co-phone").value.trim();
    const address = document.getElementById("co-address").value.trim();
    const note = document.getElementById("co-note");
    if (name.length < 3) { Layout.toast("نام و نام خانوادگی را کامل وارد کنید"); return; }
    if (!/^09\d{9}$/.test(phone)) { Layout.toast("شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود"); return; }
    const c = calc();
    const payload = {
      name, phone, address, city: address.split("،")[0] || "",
      coupon: c.code, shippingId: c.ship.id, payment: document.getElementById("co-pay").value,
      items: c.items.map(i => ({ id: i.id, qty: i.qty }))
    };
    if (!online) { Layout.toast("حالت نمایشی — برای ثبت واقعی، سایت را روی سرور اجرا کنید"); return; }
    const btn = document.getElementById("co-submit");
    btn.disabled = true; btn.textContent = "در حال ثبت…";
    try {
      const res = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "خطا در ثبت سفارش");
      Cart.clear(); localStorage.removeItem("hg_coupon"); Layout.renderCart();
      box.innerHTML = `<div class="empty"><h2>سفارش ثبت شد ✅</h2>
        <p>کد پیگیری: <b>${j.order.code}</b></p>
        <p>مبلغ قابل پرداخت: <b>${money(j.order.total)}</b> · امتیاز باشگاه: <b>${faNum(j.order.points)}</b></p>
        <p class="muted tiny">همکاران ما برای هماهنگی ارسال تماس می‌گیرند.</p>
        <a class="btn primary" href="shop.html">ادامه خرید</a></div>`;
      Layout.toast("سفارش شما ثبت شد");
    } catch (err) {
      btn.disabled = false; btn.textContent = "ثبت سفارش";
      if (note) { note.textContent = err.message; note.style.color = "#a8323c"; }
    }
  }

  render();
}

function initAuth() {
  const tabs = document.querySelectorAll("[data-auth-tab]"), forms = document.querySelectorAll("[data-auth-form]");
  tabs.forEach(t => t.addEventListener("click", () => { tabs.forEach(x => x.classList.toggle("on", x === t)); forms.forEach(f => f.hidden = f.dataset.authForm !== t.dataset.authTab); }));
  document.getElementById("login-form")?.addEventListener("submit", e => { e.preventDefault(); localStorage.setItem("haftghalam_user", new FormData(e.target).get("phone") || "کاربر"); location.href = "index.html"; });
  document.getElementById("register-form")?.addEventListener("submit", e => { e.preventDefault(); localStorage.setItem("haftghalam_user", new FormData(e.target).get("name") || "کاربر"); location.href = "index.html"; });
}

document.addEventListener("DOMContentLoaded", () => {
  Layout.mount();
  const page = document.body.dataset.page;
  if (page === "home") initHome();
  if (page === "shop") initShop();
  if (page === "product") initProduct();
  if (page === "cart") initCart();
  if (page === "login") initAuth();
  document.addEventListener("click", e => {
    const add = e.target.closest("[data-add]");
    if (add) { Cart.add(add.dataset.add); Layout.renderCart(); Layout.toast("به سبد خرید اضافه شد"); }
    if (e.target.closest("[data-demo]")) { e.preventDefault(); Layout.toast("این بخش در نسخه نمایشی است"); }
  });
  document.addEventListener("submit", e => { if (e.target.matches("[data-demo]")) { e.preventDefault(); Layout.toast("ثبت شد (نمایشی)"); } });
});
