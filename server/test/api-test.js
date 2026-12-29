#!/usr/bin/env node
/* تست دودی API هفت قلم — اجرا:  node server/test/api-test.js
   نیاز: سرور روی BASE (پیش‌فرض http://127.0.0.1:8080) در حال اجرا باشد. */
const BASE = process.env.BASE || "http://127.0.0.1:8080";
let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => {
  if (cond) { pass++; console.log(`  ✅ ${name}`); }
  else { fail++; console.log(`  ❌ ${name} ${extra}`); }
};
const call = async (path, { method = "GET", body, token } = {}) => {
  const res = await fetch(BASE + path, {
    method,
    headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: "Bearer " + token } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  let json = null;
  try { json = await res.json(); } catch {}
  return { status: res.status, json };
};

(async () => {
  console.log("\n— تست API هفت قلم —", BASE, "\n");
  const ADMIN_USER = process.env.ADMIN_USER || "admin";
  const ADMIN_PASS = process.env.ADMIN_PASS || "1234";

  const health = await call("/api/health");
  ok("health 200", health.status === 200 && health.json.ok === true, JSON.stringify(health.json));

  const bad = await call("/api/auth/login", { method: "POST", body: { username: ADMIN_USER, password: "wrong" } });
  ok("ورود با رمز اشتباه → 401", bad.status === 401);

  const login = await call("/api/auth/login", { method: "POST", body: { username: ADMIN_USER, password: ADMIN_PASS } });
  ok("ورود مدیر → توکن", login.status === 200 && typeof login.json.token === "string");
  const token = login.json.token;

  const guarded = await call("/api/state");
  ok("دسترسی بدون توکن → 401", guarded.status === 401);

  const state = await call("/api/state", { token });
  ok("دریافت وضعیت با توکن", state.status === 200 && Array.isArray(state.json.doc.products));
  ok("رمز عبور در خروجی نیست", !("pass" in (state.json.doc.users[0] || {})) && !("passHash" in (state.json.doc.users[0] || {})));

  const me = await call("/api/auth/me", { token });
  ok("auth/me نقش مدیر", me.status === 200 && me.json.user.role === "admin");

  // ---- محصول جدید از طریق ذخیرهٔ وضعیت ----
  const doc = state.json.doc;
  const newId = Math.max(...doc.products.map(p => Number(p.id) || 0)) + 1;
  doc.products.push({
    id: newId, name: "محصول تست API", brand: "هفت قلم", category: doc.categories[0].id,
    price: 123000, oldPrice: 0, stock: 5, lowStock: 2, badge: "", desc: "ساخته‌شده در تست",
    slug: "api-test-" + newId, status: "active", sold: 0, views: 0, related: [], upsell: []
  });
  const saved = await call("/api/state", { method: "PUT", token, body: { doc } });
  ok("ذخیرهٔ وضعیت (PUT /api/state)", saved.status === 200 && saved.json.ok);
  const after = await call("/api/state", { token });
  ok("محصول جدید ماندگار شد", after.json.doc.products.some(p => p.id === newId));

  // ---- سفارش ----
  const target = after.json.doc.products.find(p => p.id === newId);
  const order = await call("/api/orders", {
    method: "POST",
    body: { name: "تست سفارش", phone: "09120000001", address: "تهران، تست", items: [{ id: target.id, qty: 2 }], payment: "cod" }
  });
  ok("ثبت سفارش → 201", order.status === 201 && order.json.order.code, JSON.stringify(order.json));
  const st2 = await call("/api/state", { token });
  const p2 = st2.json.doc.products.find(p => p.id === newId);
  ok("کاهش موجودی پس از سفارش", p2.stock === target.stock - 2, `stock=${p2.stock}`);
  ok("سفارش در فهرست سفارش‌ها", st2.json.doc.orders[0].code === order.json.order.code);

  const oversell = await call("/api/orders", {
    method: "POST",
    body: { name: "تست", phone: "09120000002", items: [{ id: target.id, qty: 9999 }] }
  });
  ok("جلوگیری از فروش بیش از موجودی → 409", oversell.status === 409);

  const badCoupon = await call("/api/orders", {
    method: "POST",
    body: { name: "تست", phone: "09120000003", items: [{ id: target.id, qty: 1 }], coupon: "NOPE" }
  });
  ok("کد تخفیف نامعتبر → 400", badCoupon.status === 400);

  // ---- آپلود ----
  const png1x1 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
  const up = await call("/api/uploads", { method: "POST", token, body: { data: png1x1 } });
  ok("آپلود تصویر → آدرس فایل", up.status === 201 && up.json.url.startsWith("/uploads/"));
  if (up.json?.url) {
    const file = await fetch(BASE + up.json.url);
    ok("فایل آپلودشده قابل دسترسی است", file.status === 200 && file.headers.get("content-type") === "image/png");
  }

  // ---- تغییر حساب کاربری (نام / نام کاربری / رمز) ----
  const acctBad = await call("/api/auth/account", { method: "PUT", token, body: { currentPassword: "wrong-pass", newPassword: "NewPass#123" } });
  ok("تغییر حساب با رمز فعلی اشتباه → 403", acctBad.status === 403);

  const acctShort = await call("/api/auth/account", { method: "PUT", token, body: { currentPassword: ADMIN_PASS, newPassword: "12" } });
  ok("رمز جدید خیلی کوتاه → 400", acctShort.status === 400);

  const acctName = await call("/api/auth/account", { method: "PUT", token, body: { currentPassword: ADMIN_PASS, name: "مدیر تست" } });
  ok("تغییر نام نمایشی → 200", acctName.status === 200 && acctName.json.user.name === "مدیر تست");

  const TEMP_PASS = "Temp#" + Date.now().toString().slice(-6);
  const acctPass = await call("/api/auth/account", { method: "PUT", token, body: { currentPassword: ADMIN_PASS, newPassword: TEMP_PASS } });
  ok("تغییر رمز → 200 و توکن جدید", acctPass.status === 200 && !!acctPass.json.token && acctPass.json.changed.password === true);

  const oldLogin = await call("/api/auth/login", { method: "POST", body: { username: ADMIN_USER, password: ADMIN_PASS } });
  ok("ورود با رمز قدیمی پس از تغییر → 401", oldLogin.status === 401);

  const newLogin = await call("/api/auth/login", { method: "POST", body: { username: ADMIN_USER, password: TEMP_PASS } });
  ok("ورود با رمز جدید → 200", newLogin.status === 200 && !!newLogin.json.token);

  const token2 = newLogin.json.token;
  const revert = await call("/api/auth/account", { method: "PUT", token: token2, body: { currentPassword: TEMP_PASS, newPassword: ADMIN_PASS, name: "مدیر فروشگاه" } });
  ok("بازگرداندن رمز و نام → 200", revert.status === 200);

  const backLogin = await call("/api/auth/login", { method: "POST", body: { username: ADMIN_USER, password: ADMIN_PASS } });
  ok("ورود با رمز اصلی دوباره کار می‌کند", backLogin.status === 200);

  // ---- 404 و sitemap ----
  const nf = await call("/api/404", { method: "POST", body: { path: "/test-404-" + Date.now() } });
  ok("ثبت خطای ۴۰۴", nf.status === 201);
  const sm = await fetch(BASE + "/sitemap.xml");
  const xml = await sm.text();
  ok("sitemap.xml شامل محصولات", sm.status === 200 && xml.includes("<urlset") && xml.includes("/product.html?id="));
  const rb = await fetch(BASE + "/robots.txt");
  ok("robots.txt شامل Sitemap", rb.status === 200 && (await rb.text()).includes("Sitemap:"));

  // ---- امنیت ----
  const secret = await fetch(BASE + "/server/data/db.json");
  ok("دسترسی به db.json مسدود", secret.status === 403 || secret.status === 404);
  const env = await fetch(BASE + "/.env");
  ok("دسترسی به .env مسدود", env.status === 403 || env.status === 404);
  const trav = await fetch(BASE + "/../etc/passwd");
  ok("جلوگیری از path traversal", trav.status === 403 || trav.status === 404 || trav.status === 400);

  console.log(`\nنتیجه: ${pass} موفق، ${fail} ناموفق\n`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error("خطای تست:", e); process.exit(1); });
