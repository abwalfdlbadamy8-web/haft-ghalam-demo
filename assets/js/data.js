// داده‌های نمونه فروشگاه — برای اتصال به بک‌اند، این فایل را با fetch از API جایگزین کنید.
const CATEGORIES = [
  { id: "skin", name: "مراقبت پوست", icon: "✨" },
  { id: "makeup", name: "لوازم آرایشی", icon: "💄" },
  { id: "hair", name: "مراقبت مو", icon: "💇‍♀️" },
  { id: "body", name: "مراقبت بدن", icon: "🧴" },
  { id: "perfume", name: "عطر و ادکلن", icon: "🌸" },
  { id: "tools", name: "ابزار آرایشی", icon: "🖌️" }
];

const PRODUCTS = [
  { id: 1, name: "سرم ویتامین C روشن‌کننده", brand: "هفت قلم", category: "skin", price: 485000, oldPrice: 620000, rating: 4.8, sold: 320, stock: 12, badge: "پرفروش", desc: "سرم سبک و زودجذب برای روشن‌تر و شفاف‌تر شدن پوست.", options: [{ name: "30ml", price: 485000 }, { name: "50ml", price: 720000 }] },
  { id: 2, name: "کرم مرطوب‌کننده آبرسان", brand: "هفت قلم", category: "skin", price: 390000, oldPrice: 0, rating: 4.6, sold: 210, stock: 20, badge: "", desc: "مرطوب‌کننده روزانه با بافت سبک و بدون چربی.", options: [{ name: "50ml", price: 390000 }] },
  { id: 3, name: "رژ لب مات ماندگار", brand: "هفت قلم", category: "makeup", price: 285000, oldPrice: 340000, rating: 4.7, sold: 540, stock: 8, badge: "تخفیف", desc: "رژ لب مات با پوشش یکدست و ماندگاری بالا.", options: [{ name: "قرمز", price: 285000 }, { name: "نود", price: 285000 }, { name: "صورتی", price: 295000 }] },
  { id: 4, name: "ریمل حجم‌دهنده", brand: "هفت قلم", category: "makeup", price: 320000, oldPrice: 0, rating: 4.5, sold: 180, stock: 15, badge: "", desc: "ریمل با برس فیبری برای حجم و حالت مژه‌ها.", options: [{ name: "مشکی", price: 320000 }] },
  { id: 5, name: "شامپو بدون سولفات", brand: "هفت قلم", category: "hair", price: 265000, oldPrice: 310000, rating: 4.4, sold: 150, stock: 25, badge: "", desc: "شامپوی ملایم برای موهای خشک و رنگ‌شده.", options: [{ name: "250ml", price: 265000 }, { name: "400ml", price: 390000 }] },
  { id: 6, name: "ماسک مو ترمیم‌کننده", brand: "هفت قلم", category: "hair", price: 340000, oldPrice: 0, rating: 4.7, sold: 95, stock: 10, badge: "جدید", desc: "ماسک مغذی برای نرم و ابریشمی شدن مو.", options: [{ name: "200ml", price: 340000 }] },
  { id: 7, name: "لوسیون بدن", brand: "هفت قلم", category: "body", price: 210000, oldPrice: 260000, rating: 4.3, sold: 260, stock: 30, badge: "", desc: "لوسیون بدن با جذب سریع و رایحه ملایم.", options: [{ name: "300ml", price: 210000 }] },
  { id: 8, name: "ادکلن زنانه ۵۰ میل", brand: "هفت قلم", category: "perfume", price: 890000, oldPrice: 1050000, rating: 4.9, sold: 75, stock: 6, badge: "ویژه", desc: "عطر گلی-میوه‌ای با ماندگاری مناسب برای استفاده روزانه.", options: [{ name: "50ml", price: 890000 }, { name: "100ml", price: 1450000 }] },
  { id: 9, name: "براش آرایشی ست ۱۲ عددی", brand: "هفت قلم", category: "tools", price: 450000, oldPrice: 0, rating: 4.6, sold: 130, stock: 18, badge: "", desc: "ست براش نرم و باکیفیت برای صورت و چشم.", options: [{ name: "۱۲ عددی", price: 450000 }] },
  { id: 10, name: "ضدآفتاب SPF50", brand: "هفت قلم", category: "skin", price: 375000, oldPrice: 430000, rating: 4.8, sold: 410, stock: 22, badge: "پرفروش", desc: "ضدآفتاب سبک با محافظت بالا و بدون سفیدی.", options: [{ name: "50ml", price: 375000 }] },
  { id: 11, name: "پالت سایه چشم", brand: "هفت قلم", category: "makeup", price: 560000, oldPrice: 0, rating: 4.5, sold: 88, stock: 9, badge: "", desc: "پالت سایه با رنگ‌های کاربردی روزانه و مهمانی.", options: [{ name: "گرم", price: 560000 }, { name: "سرد", price: 560000 }] },
  { id: 12, name: "روغن آرگان مو", brand: "هفت قلم", category: "hair", price: 295000, oldPrice: 350000, rating: 4.7, sold: 175, stock: 14, badge: "", desc: "روغن سبک برای براقیت و کاهش وز مو.", options: [{ name: "100ml", price: 295000 }] }
];

// محصولات ساخته‌شده از پنل مدیریت (localStorage) — در نسخه نهایی از API خوانده می‌شود.
try {
  const custom = JSON.parse(localStorage.getItem("haftghalam_custom_products") || "[]");
  for (const p of custom) if (!PRODUCTS.some(x => x.id === p.id)) PRODUCTS.push(p);
} catch (e) {}

// همگام‌سازی با پنل مدیریت جدید (haftghalam_db_v2):
// محصولات، دسته‌بندی‌ها و تخفیف‌هایی که مدیر در پنل تغییر می‌دهد در سایت هم دیده می‌شود.
try {
  const raw = localStorage.getItem("haftghalam_db_v2");
  const db = raw ? JSON.parse(raw) : null;
  if (db && Array.isArray(db.products) && db.products.length) {
    const live = db.products.filter(p => p.status !== "inactive");
    PRODUCTS.length = 0;
    live.forEach(p => PRODUCTS.push({ ...p, price: Number(p.price), oldPrice: Number(p.oldPrice || 0), stock: Number(p.stock || 0) }));
    if (Array.isArray(db.categories) && db.categories.length) {
      CATEGORIES.length = 0;
      db.categories.filter(c => c.active !== false).forEach(c => CATEGORIES.push({ id: c.id, name: c.name, icon: c.icon || "•" }));
    }
    if (db.settings) Object.assign(window.STORE_CONFIG || {}, db.settings);
  }
} catch (e) {}

// دادهٔ زنده از سرور (اگر سایت روی سرور Node در حال اجراست) — بالاترین اولویت
try {
  const boot = window.__HG_BOOT__;
  if (boot && Array.isArray(boot.products) && boot.products.length) {
    PRODUCTS.length = 0;
    boot.products.forEach(p => PRODUCTS.push({ ...p, price: Number(p.price), oldPrice: Number(p.oldPrice || 0), stock: Number(p.stock || 0) }));
    if (Array.isArray(boot.categories) && boot.categories.length) {
      CATEGORIES.length = 0;
      boot.categories.forEach(c => CATEGORIES.push({ id: c.id, name: c.name, icon: c.icon || "•" }));
    }
    if (boot.settings) Object.assign(window.STORE_CONFIG || {}, boot.settings);
    window.HG_COUPONS = boot.coupons || [];
    window.HG_SHIPPING = boot.shipping || [];
    window.HG_ONLINE = true;
  }
} catch (e) {}

const faNum = n => Number(n || 0).toLocaleString("fa-IR");
const byId = id => PRODUCTS.find(p => p.id === Number(id));
const catName = id => (CATEGORIES.find(c => c.id === id) || {}).name || id;

// تصویر جایگزین آفلاین (SVG) تا پروژه بدون عکس هم کامل دیده شود.
function placeholder(p, size = 600) {
  // پالت هم‌رنگ با لوگوی رزگلد/مشکی برند
  const palettes = [
    ["#f7ded8", "#e6b7ae"],
    ["#fae8de", "#e3c4a9"],
    ["#f6dbdd", "#d9a3a7"],
    ["#fdf1e7", "#e9cfae"],
    ["#f3d7d2", "#cfa9a0"],
    ["#fbeee9", "#e6c2b4"]
  ];
  const pal = palettes[(p.id || 1) % palettes.length];
  const label = (p.brand || "هفت قلم") + " • " + (p.name || "").slice(0, 18);
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}' viewBox='0 0 ${size} ${size}'>
    <defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
      <stop offset='0' stop-color='${pal[0]}'/><stop offset='1' stop-color='${pal[1]}'/>
    </linearGradient></defs>
    <rect width='${size}' height='${size}' fill='url(#g)'/>
    <circle cx='${size * 0.5}' cy='${size * 0.42}' r='${size * 0.16}' fill='white' opacity='.55'/>
    <text x='50%' y='72%' text-anchor='middle' font-family='Tahoma' font-size='${size * 0.055}' fill='#5c2a2f'>${label}</text>
  </svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
