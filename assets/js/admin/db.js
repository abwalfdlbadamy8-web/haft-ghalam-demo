/* ==========================================================================
   هفت قلم — لایهٔ دادهٔ پنل مدیریت (نسخهٔ نمایشی، localStorage)
   در نسخهٔ نهایی، همین توابع با درخواست‌های API به بک‌اند جایگزین می‌شوند.
   ========================================================================== */
window.DB = (() => {
  const KEY = "haftghalam_db_v2";
  const SESSION = "haftghalam_admin_session";
  const DAY = 86400000;
  const today = new Date();
  const iso = d => d.toISOString().slice(0, 10);
  const daysAgo = n => iso(new Date(Date.now() - n * DAY));
  const slugify = s => String(s || "").trim().replace(/\s+/g, "-").replace(/[^\u0600-\u06FF\w-]/g, "").toLowerCase();

  /* ---------- نقش‌ها و سطوح دسترسی ---------- */
  const ROLES = {
    admin:     { label: "مدیر کل",  color: "brand", perms: ["*"] },
    warehouse: { label: "انباردار", color: "info",  perms: ["dash", "products", "inventory", "orders", "shipping", "reports", "seo-oos"] },
    operator:  { label: "اپراتور",  color: "ok",    perms: ["dash", "orders", "customers", "reviews", "pages", "blog", "notifications", "abandoned"] }
  };

  /* ---------- سازندهٔ دادهٔ نمونه ---------- */
  function seed() {
    const baseCats = (typeof CATEGORIES !== "undefined" ? CATEGORIES : [
      { id: "skin", name: "مراقبت پوست", icon: "✨" }, { id: "makeup", name: "لوازم آرایشی", icon: "💄" },
      { id: "hair", name: "مراقبت مو", icon: "💇‍♀️" }, { id: "body", name: "مراقبت بدن", icon: "🧴" },
      { id: "perfume", name: "عطر و ادکلن", icon: "🌸" }, { id: "tools", name: "ابزار آرایشی", icon: "🖌️" }
    ]);
    const baseProducts = (typeof PRODUCTS !== "undefined" ? PRODUCTS : []);

    const products = baseProducts.map((p, i) => ({
      id: p.id,
      name: p.name, brand: p.brand || "هفت قلم", category: p.category,
      price: p.price, oldPrice: p.oldPrice || 0,
      stock: p.stock ?? 10, lowStock: 5,
      badge: p.badge || "", desc: p.desc || "",
      options: p.options || [], rating: p.rating || 4.5,
      sold: p.sold || 0, views: (p.sold || 50) * 11 + i * 37,
      slug: slugify(p.name) || ("product-" + p.id),
      metaTitle: `${p.name} | ${p.brand || "هفت قلم"}`,
      metaDesc: (p.desc || "").slice(0, 120),
      alt: `تصویر ${p.name}`,
      related: [], upsell: [], status: "active", createdAt: daysAgo(60 - i * 3)
    }));
    // چند محصول ناموجود و کم‌موجود برای نمایش هشدارها
    if (products[3]) products[3].stock = 0;
    if (products[6]) products[6].stock = 2;

    const brands = [
      { id: "b1", name: "هفت قلم", active: true },
      { id: "b2", name: "لورآل", active: true },
      { id: "b3", name: "میبلین", active: true },
      { id: "b4", name: "سینره", active: true },
      { id: "b5", name: "اردن", active: false }
    ];

    const names = ["سارا محمدی", "نگار رضایی", "مریم احمدی", "الهام کریمی", "فاطمه موسوی", "زهرا شریفی", "پریسا نوری", "مینا تهرانی"];
    const cities = ["تهران", "مشهد", "اصفهان", "شیراز", "تبریز", "کرج", "رشت", "اهواز"];
    const customers = names.map((n, i) => ({
      id: 100 + i, name: n, phone: "0912" + String(1000000 + i * 13457).slice(0, 7),
      email: "customer" + (i + 1) + "@mail.ir", city: cities[i],
      createdAt: daysAgo(120 - i * 9), wallet: [0, 120000, 45000, 0, 300000, 0, 80000, 15000][i],
      points: [120, 340, 90, 40, 610, 25, 180, 60][i],
      tier: ["نقره‌ای", "طلایی", "برنزی", "برنزی", "طلایی", "برنزی", "نقره‌ای", "برنزی"][i],
      active: true
    }));

    const statuses = ["delivered", "shipped", "processing", "pending", "canceled", "delivered", "pending", "shipped", "delivered", "processing"];
    const payMethods = [{ id: "gateway", name: "درگاه اینترنتی" }, { id: "cod", name: "پرداخت در محل" }, { id: "wallet", name: "کیف پول" }];
    const orders = [];
    for (let i = 0; i < 24; i++) {
      const cust = customers[i % customers.length];
      const items = [
        { pid: products[i % products.length].id, qty: 1 + (i % 3), price: products[i % products.length].price },
        { pid: products[(i + 3) % products.length].id, qty: 1, price: products[(i + 3) % products.length].price }
      ];
      const subtotal = items.reduce((s, it) => s + it.qty * it.price, 0);
      const discount = i % 4 === 0 ? Math.round(subtotal * 0.1) : 0;
      const shippingCost = subtotal > 500000 ? 0 : 60000;
      const st = statuses[i % statuses.length];
      orders.push({
        id: 5000 + i, code: "HG-" + (10420 + i),
        customerId: cust.id, customer: cust.name, phone: cust.phone, city: cust.city,
        items, subtotal, discount, shippingCost, total: subtotal - discount + shippingCost,
        status: st,
        payment: { method: payMethods[i % 3].id, status: st === "canceled" ? "refunded" : (i % 5 === 0 ? "unpaid" : "paid"), ref: "ZP" + (88112233 + i * 7) },
        shipping: { method: i % 3 === 0 ? "پست پیشتاز" : "تیپاکس", cost: shippingCost, tracking: st === "shipped" || st === "delivered" ? "TRK" + (700001 + i * 13) : "", status: st === "delivered" ? "تحویل شد" : st === "shipped" ? "در مسیر" : "در انتظار ارسال" },
        note: i % 6 === 0 ? "لطفاً هدیه بسته‌بندی شود." : "",
        createdAt: daysAgo(i * 1.6 | 0), updatedAt: daysAgo(i * 1.2 | 0)
      });
    }

    const reviews = [
      { id: 1, pid: products[0].id, customer: "سارا محمدی", rating: 5, text: "خیلی زود جذب شد، پوستم شفاف‌تر شده. بسته‌بندی هم عالی بود.", status: "approved", reply: "ممنون از اعتمادتون 🌸", createdAt: daysAgo(4) },
      { id: 2, pid: products[2].id, customer: "نگار رضایی", rating: 4, text: "رنگش خیلی قشنگه ولی ماندگاری‌اش می‌تونه بیشتر باشه.", status: "pending", reply: "", createdAt: daysAgo(2) },
      { id: 3, pid: products[7].id, customer: "مریم احمدی", rating: 5, text: "رایحه‌اش دقیقاً همون چیزی بود که می‌خواستم.", status: "approved", reply: "", createdAt: daysAgo(9) },
      { id: 4, pid: products[4].id, customer: "فاطمه موسوی", rating: 2, text: "برای موهای من زیاد مناسب نبود و کف زیادی داشت.", status: "pending", reply: "", createdAt: daysAgo(1) },
      { id: 5, pid: products[9].id, customer: "الهام کریمی", rating: 5, text: "بدون سفیدی روی پوست، عالیه.", status: "rejected", reply: "دیدگاه تکراری تشخیص داده شد.", createdAt: daysAgo(12) },
      { id: 6, pid: products[5].id, customer: "زهرا شریفی", rating: 4, text: "بوی خوبی داره و موهام نرم شد.", status: "pending", reply: "", createdAt: daysAgo(3) }
    ];

    const coupons = [
      { id: 1, code: "HAFT10", type: "percent", value: 10, minOrder: 300000, expiresAt: daysAgo(-20), limit: 200, used: 64, active: true },
      { id: 2, code: "WELCOME", type: "fixed", value: 100000, minOrder: 500000, expiresAt: daysAgo(-40), limit: 100, used: 37, active: true },
      { id: 3, code: "FREESHIP", type: "freeShipping", value: 0, minOrder: 250000, expiresAt: daysAgo(-10), limit: 500, used: 210, active: true },
      { id: 4, code: "YALDA", type: "percent", value: 25, minOrder: 400000, expiresAt: daysAgo(5), limit: 150, used: 148, active: false }
    ];

    const gateways = [
      { id: "zarinpal", name: "زرین‌پال", active: true, merchant: "zarin-xxxx-7788", fee: 1.0 },
      { id: "idpay", name: "آیدی‌پی", active: false, merchant: "", fee: 0.9 },
      { id: "cod", name: "پرداخت در محل", active: true, merchant: "-", fee: 0 }
    ];

    const shipping = [
      { id: 1, name: "پست پیشتاز", cost: 60000, minDays: 2, maxDays: 4, active: true, freeOver: 500000 },
      { id: 2, name: "تیپاکس (پس‌کرایه)", cost: 0, minDays: 1, maxDays: 2, active: true, freeOver: 0 },
      { id: 3, name: "پیک تهران", cost: 90000, minDays: 0, maxDays: 1, active: true, freeOver: 0 }
    ];

    const pages = [
      { id: "about", slug: "about", title: "درباره ما", body: "هفت قلم با هدف ساده‌سازی خرید لوازم آرایشی و بهداشتی اصل راه‌اندازی شد.", metaTitle: "درباره هفت قلم", metaDesc: "داستان برند هفت قلم و تعهد ما به اصالت کالا.", status: "published", updatedAt: daysAgo(20) },
      { id: "contact", slug: "contact", title: "تماس با ما", body: "تلفن: ۰۲۱-۰۰۰۰۰۰۰۰ — ایمیل: info@haftqalamcosmetics.com", metaTitle: "تماس با هفت قلم", metaDesc: "راه‌های ارتباط با پشتیبانی هفت قلم.", status: "published", updatedAt: daysAgo(18) },
      { id: "terms", slug: "terms", title: "قوانین و مقررات", body: "شرایط استفاده از سایت و رویهٔ بازگشت کالا.", metaTitle: "قوانین و مقررات", metaDesc: "شرایط خرید، مرجوعی و گارانتی در هفت قلم.", status: "published", updatedAt: daysAgo(30) },
      { id: "licenses", slug: "licenses", title: "مجوزها", body: "مجوز کسب و کار الکترونیکی و نماد اعتماد.", metaTitle: "مجوزهای هفت قلم", metaDesc: "مجوزها و نمادهای اعتماد فروشگاه هفت قلم.", status: "draft", updatedAt: daysAgo(5) }
    ];

    const users = [
      { id: 1, name: "مدیر هفت قلم", username: "admin", pass: "1234", role: "admin", active: true, lastLogin: daysAgo(0) },
      { id: 2, name: "رضا انباردار", username: "anbar", pass: "1234", role: "warehouse", active: true, lastLogin: daysAgo(1) },
      { id: 3, name: "سمیرا اپراتور", username: "operator", pass: "1234", role: "operator", active: true, lastLogin: daysAgo(2) }
    ];

    const abandoned = [
      { id: 1, customer: "نگار رضایی", phone: "09121112233", items: 3, value: 940000, lastSeen: daysAgo(1), notified: false, stage: "سبد رها شده" },
      { id: 2, customer: "مهمان (بدون ورود)", phone: "-", items: 2, value: 610000, lastSeen: daysAgo(0), notified: false, stage: "مرحلهٔ پرداخت" },
      { id: 3, customer: "پریسا نوری", phone: "09127778899", items: 1, value: 375000, lastSeen: daysAgo(3), notified: true, stage: "سبد رها شده" }
    ];

    const campaigns = [
      { id: 1, name: "یلدا با هفت قلم", type: "percent", value: 25, start: daysAgo(10), end: daysAgo(-8), active: true, channel: "همه محصولات" },
      { id: 2, name: "هفتهٔ پوست", type: "percent", value: 15, start: daysAgo(2), end: daysAgo(-12), active: true, channel: "دستهٔ مراقبت پوست" },
      { id: 3, name: "خرید دوم رایگان‌تر", type: "freeShipping", value: 0, start: daysAgo(30), end: daysAgo(10), active: false, channel: "همه" }
    ];

    const referrals = [
      { id: 1, name: "زهرا شریفی", code: "ZAHRA20", rate: 8, clicks: 420, sales: 12, commission: 1180000, active: true },
      { id: 2, name: "بلاگر زیبایی — نیلوفر", code: "NILOO15", rate: 12, clicks: 1830, sales: 47, commission: 5320000, active: true },
      { id: 3, name: "سارا محمدی", code: "SARA10", rate: 5, clicks: 96, sales: 3, commission: 210000, active: false }
    ];

    const notifications = [
      { id: 1, title: "اطلاع‌رسانی کمپین یلدا", channel: "sms", audience: "همه مشتریان", text: "یلدا با هفت قلم: ۲۵٪ تخفیف تا پایان هفته 🌸 haftqalamcosmetics.com", status: "sent", date: daysAgo(9) },
      { id: 2, title: "موجود شدن سرم ویتامین C", channel: "push", audience: "علاقه‌مندان محصولات پوست", text: "سرم ویتامین C دوباره موجود شد.", status: "scheduled", date: daysAgo(-2) },
      { id: 3, title: "یادآوری سبد رها شده", channel: "sms", audience: "سبدهای رها شده", text: "سبد خرید شما منتظر شماست؛ ارسال رایگان تا ۲۴ ساعت.", status: "draft", date: daysAgo(0) }
    ];

    const stockMoves = [
      { id: 1, pid: products[0].id, type: "in", qty: 20, reason: "ورود از تأمین‌کننده", date: daysAgo(12), by: "انباردار" },
      { id: 2, pid: products[0].id, type: "out", qty: 8, reason: "فروش", date: daysAgo(6), by: "سیستم" },
      { id: 3, pid: products[3].id, type: "out", qty: 15, reason: "فروش", date: daysAgo(3), by: "سیستم" }
    ];

    const blog = [
      { id: 1, title: "روتین پوستی سه‌مرحله‌ای برای مبتدی‌ها", slug: "routine-3-step", excerpt: "از پاک‌کننده تا ضدآفتاب؛ ساده‌ترین مسیر برای شروع.", body: "برای شروع، سه محصول کافی است: پاک‌کننده، مرطوب‌کننده و ضدآفتاب...", author: "تیم محتوا", status: "published", date: daysAgo(6), metaTitle: "روتین پوستی سه‌مرحله‌ای | هفت قلم", metaDesc: "راهنمای شروع روتین پوستی با سه محصول اصلی.", coverAlt: "زن جوان در حال استفاده از سرم پوستی" },
      { id: 2, title: "چطور رژ لب ماندگار انتخاب کنیم؟", slug: "long-lasting-lipstick", excerpt: "تفاوت فرمول مات، ساتن و لیکوئید.", body: "فرمول مات ماندگاری بیشتری دارد اما نیاز به لایهٔ مرطوب‌کننده دارد...", author: "تیم محتوا", status: "draft", date: daysAgo(2), metaTitle: "انتخاب رژ لب ماندگار | هفت قلم", metaDesc: "مقایسهٔ فرمول‌های رژ لب برای ماندگاری بیشتر.", coverAlt: "رژ لب قرمز روی پس‌زمینهٔ روشن" }
    ];

    const redirects = [
      { id: 1, from: "/product-1", to: "/product.html?id=1", code: 301, active: true, hits: 84 },
      { id: 2, from: "/old-shop", to: "/shop.html", code: 301, active: true, hits: 31 }
    ];
    const notFound = [
      { id: 1, path: "/shop/cream-old", hits: 22, date: daysAgo(1), handled: false },
      { id: 2, path: "/product.php?id=9", hits: 14, date: daysAgo(2), handled: false },
      { id: 3, path: "/wp-login.php", hits: 9, date: daysAgo(4), handled: true }
    ];
    const internalLinks = [
      { id: 1, from: "product:serm-vitc", to: "product:krem-abresan", anchor: "کرم آبرسان مکمل", active: true },
      { id: 2, from: "category:skin", to: "blog:routine-3-step", anchor: "روتین پوستی سه‌مرحله‌ای", active: true },
      { id: 3, from: "blog:routine-3-step", to: "product:sunscreen-spf50", anchor: "ضدآفتاب SPF50", active: false }
    ];

    const headings = {
      home:    { h1: "زیبایی، از هفت قلم شروع می‌شود", h2: ["دسته‌بندی‌ها", "پیشنهاد ویژه", "پرفروش‌ها"], h3: [] },
      shop:    { h1: "فروشگاه هفت قلم", h2: ["فیلترها", "محصولات"], h3: [] },
      product: { h1: "نام محصول", h2: ["توضیحات", "دیدگاه‌ها", "محصولات مرتبط"], h3: ["مشخصات"] }
    };

    return {
      version: 2,
      createdAt: iso(today),
      settings: {
        name: "هفت قلم", tagline: "فروشگاه لوازم آرایشی و بهداشتی",
        phone: "021-00000000", email: "info@haftqalamcosmetics.com", address: "تهران، خیابان نمونه، پلاک ۷",
        instagram: "#", telegram: "#", whatsapp: "#",
        freeShippingThreshold: 500000, shippingCost: 60000, currency: "تومان",
        lowStockThreshold: 5, taxRate: 0
      },
      categories: baseCats.map(c => ({ ...c, active: true, slug: c.id })),
      brands, products, customers, orders, reviews, coupons, gateways, shipping, pages, users,
      abandoned, campaigns, referrals, notifications, stockMoves, blog,
      seo: {
        redirects, notFound, internalLinks, headings,
        analytics: { ga4: "G-XXXXXXXXXX", gsc: "sc-domain:haftqalamcosmetics.com", verification: "google-site-verification=XXXX", gtm: "" },
        robots: "User-agent: *\nAllow: /\nDisallow: /admin.html\nDisallow: /cart.html\n\nSitemap: https://haftqalamcosmetics.com/sitemap.xml",
        schema: { product: true, review: true, faq: true, localBusiness: false, faqItems: [
          { q: "ارسال چقدر طول می‌کشد؟", a: "۲ تا ۴ روز کاری با پست پیشتاز." },
          { q: "کالاها اصل هستند؟", a: "بله، همهٔ کالاها با ضمانت اصالت عرضه می‌شوند." }
        ] }
      },
      loyalty: {
        enabled: true, pointsPer: 10000, walletEnabled: true,
        tiers: [
          { name: "برنزی", min: 0, perks: "۱٪ امتیاز بازگشتی" },
          { name: "نقره‌ای", min: 300, perks: "۳٪ امتیاز + ارسال رایگان" },
          { name: "طلایی", min: 600, perks: "۵٪ امتیاز + پشتیبانی اختصاصی" }
        ]
      },
      log: []
    };
  }

  /* ---------- ذخیره/بارگذاری ---------- */
  let data;
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) { const d = JSON.parse(raw); if (d && d.version === 2) return d; }
    } catch (e) {}
    const s = seed(); localStorage.setItem(KEY, JSON.stringify(s)); return s;
  }
  data = load();

  /* ---------- لایهٔ سرور (اختیاری) ----------
     اگر سایت روی سرور Node (پوشهٔ server/) اجرا شود، داده‌ها روی سرور ذخیره
     می‌شوند و بین همهٔ دستگاه‌ها مشترک است. در غیر این صورت حالت نمایشی
     (localStorage) فعال می‌ماند. */
  /* توکن: با «مرا به خاطر بسپار» در localStorage، وگرنه فقط در sessionStorage */
  const readToken = () => sessionStorage.getItem("hg_token") || localStorage.getItem("hg_token") || "";
  function setToken(t, remember = true) {
    remote.token = t || "";
    try {
      if (remember) { localStorage.setItem("hg_token", t); sessionStorage.removeItem("hg_token"); }
      else { sessionStorage.setItem("hg_token", t); localStorage.removeItem("hg_token"); }
    } catch (e) {}
  }
  function clearToken() {
    remote.token = "";
    try { localStorage.removeItem("hg_token"); sessionStorage.removeItem("hg_token"); } catch (e) {}
  }
  const remote = { online: false, token: readToken(), timer: null, lastSaved: null };
  async function apiFetch(path, opts = {}) {
    const headers = { ...(opts.body ? { "Content-Type": "application/json" } : {}), ...(remote.token ? { Authorization: "Bearer " + remote.token } : {}), ...(opts.headers || {}) };
    return fetch(path, { ...opts, headers, credentials: "same-origin" });
  }
  async function hydrate() {
    try {
      const h = await apiFetch("/api/health");
      let hj = null;
      try { hj = await h.json(); } catch (e) { hj = null; }
      // باید پاسخ واقعی سرور هفت قلم باشد (نه صفحهٔ ۲۰۰ هاست استاتیک)
      if (!h.ok || !hj || hj.service !== "haft-ghalam" || hj.ok !== true) { remote.online = false; return false; }
      remote.online = true;
    } catch (e) { remote.online = false; return false; }
    if (remote.token) {
      try {
        const r = await apiFetch("/api/state");
        if (r.ok) {
          const j = await r.json();
          if (j && j.doc && Array.isArray(j.doc.products)) {
            data = j.doc;
            localStorage.setItem(KEY, JSON.stringify(data));
          }
        } else if (r.status === 401) { clearToken(); }
      } catch (e) {}
    }
    return true;
  }
  function pushRemote() {
    if (!remote.online || !remote.token) return;
    clearTimeout(remote.timer);
    remote.timer = setTimeout(async () => {
      try {
        const r = await apiFetch("/api/state", { method: "PUT", body: JSON.stringify({ doc: data }) });
        if (r.ok) {
          const j = await r.json();
          remote.lastSaved = j.savedAt || new Date().toISOString();
          document.dispatchEvent(new CustomEvent("hg:saved", { detail: remote.lastSaved }));
        }
      } catch (e) { console.warn("ذخیره روی سرور ناموفق بود", e); }
    }, 700);
  }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { console.warn("storage error", e); } };
  const persist = () => { save(); pushRemote(); };

  /* ---------- کمکی‌ها ---------- */
  const nextId = arr => arr.reduce((m, x) => Math.max(m, Number(x.id) || 0), 0) + 1;
  const coll = name => data[name] || (data[name] = []);
  const add = (name, item) => { const c = coll(name); item.id = item.id || nextId(c); c.unshift(item); persist(); return item; };
  const update = (name, id, patch) => {
    const c = coll(name); const i = c.findIndex(x => String(x.id) === String(id));
    if (i < 0) return null; c[i] = { ...c[i], ...patch }; persist(); return c[i];
  };
  const remove = (name, id) => { data[name] = coll(name).filter(x => String(x.id) !== String(id)); persist(); };
  const find = (name, id) => coll(name).find(x => String(x.id) === String(id)) || null;
  const log = action => { data.log.unshift({ action, at: new Date().toISOString() }); data.log = data.log.slice(0, 60); persist(); };
  const fac = n => Number(n || 0).toLocaleString("fa-IR");
  const money = n => fac(n) + " تومان";
  const productById = id => data.products.find(p => String(p.id) === String(id)) || null;
  const catName = id => (data.categories.find(c => c.id === id) || {}).name || id;
  const lowStock = () => data.products.filter(p => p.stock > 0 && p.stock <= (p.lowStock ?? data.settings.lowStockThreshold));
  const outOfStock = () => data.products.filter(p => p.stock <= 0);
  const orderStatusLabel = { pending: "در انتظار پرداخت", processing: "در حال پردازش", shipped: "ارسال شده", delivered: "تحویل شده", canceled: "لغو شده", returned: "مرجوعی" };
  const orderStatusChip = { pending: "warn", processing: "info", shipped: "brand", delivered: "ok", canceled: "bad", returned: "bad" };

  /* ---------- آمار ---------- */
  function stats() {
    const todayStr = iso(new Date());
    const monthAgo = Date.now() - 30 * DAY;
    const valid = data.orders.filter(o => o.status !== "canceled");
    const todayOrders = data.orders.filter(o => o.createdAt === todayStr);
    const monthOrders = valid.filter(o => new Date(o.createdAt).getTime() >= monthAgo);
    const sum = a => a.reduce((s, o) => s + o.total, 0);
    const profit = Math.round(sum(monthOrders) * 0.28);
    return {
      salesToday: sum(todayOrders), ordersToday: todayOrders.length,
      salesMonth: sum(monthOrders), ordersMonth: monthOrders.length,
      aov: monthOrders.length ? Math.round(sum(monthOrders) / monthOrders.length) : 0,
      profit,
      products: data.products.length,
      low: lowStock().length, out: outOfStock().length,
      customers: data.customers.length,
      reviewsPending: data.reviews.filter(r => r.status === "pending").length,
      abandonedValue: data.abandoned.filter(a => !a.notified).reduce((s, a) => s + a.value, 0),
      pendingOrders: data.orders.filter(o => o.status === "pending" || o.status === "processing").length,
      couponsActive: data.coupons.filter(c => c.active).length,
      topProducts: [...data.products].sort((a, b) => b.sold - a.sold).slice(0, 5)
    };
  }

  /* ---------- سری زمانی فروش ---------- */
  function salesSeries(days = 14) {
    const out = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = iso(new Date(Date.now() - i * DAY));
      const total = data.orders.filter(o => o.createdAt === d && o.status !== "canceled").reduce((s, o) => s + o.total, 0);
      out.push({ date: d, total });
    }
    return out;
  }

  function monthlySeries(months = 6) {
    const out = [];
    const now = new Date();
    for (let i = months - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = d.toISOString().slice(0, 7);
      const total = data.orders.filter(o => o.createdAt.startsWith(key) && o.status !== "canceled").reduce((s, o) => s + o.total, 0);
      out.push({ label: d.toLocaleDateString("fa-IR", { month: "long" }), total });
    }
    return out;
  }

  /* ---------- نشست ---------- */
  const session = {
    get: () => { try { return JSON.parse(localStorage.getItem(SESSION) || "null"); } catch { return null; } },
    set: u => localStorage.setItem(SESSION, JSON.stringify({ id: u.id, name: u.name, role: u.role, username: u.username })),
    clear: () => localStorage.removeItem(SESSION),
    can: (mod) => {
      const s = session.get(); if (!s) return false;
      const perms = (ROLES[s.role] || {}).perms || [];
      return perms.includes("*") || perms.includes(mod);
    }
  };

  function reset() { localStorage.removeItem(KEY); data = load(); }
  function exportJSON() { return JSON.stringify(data, null, 2); }
  function importJSON(txt) { const d = JSON.parse(txt); if (!d.version) throw new Error("invalid"); data = d; persist(); }

  return {
    get data() { return data; }, save: persist, reset, exportJSON, importJSON,
    hydrate, remote, apiFetch, setToken, clearToken,
    ROLES, session, add, update, remove, find, coll, nextId, log,
    fac, money, productById, catName, lowStock, outOfStock, stats, salesSeries, monthlySeries,
    orderStatusLabel, orderStatusChip, slugify, iso, daysAgo, seed
  };
})();
