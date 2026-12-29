#!/usr/bin/env node
/* ==========================================================================
   هفت قلم — سرور آمادهٔ به‌کارگیری (Node.js خالص، بدون وابستگی بیرونی)
   اجرا:  node server/index.js
   ========================================================================== */
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

/* ---------- بارگذاری .env ---------- */
(function loadEnv() {
  const f = path.join(__dirname, "..", ".env");
  if (!fs.existsSync(f)) return;
  fs.readFileSync(f, "utf8").split(/\r?\n/).forEach(line => {
    const m = line.match(/^\s*([\w.]+)\s*=\s*(.*)\s*$/);
    if (m && !line.trim().startsWith("#")) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  });
})();

const store = require("./lib/store");
const auth = require("./lib/auth");

const ROOT = path.join(__dirname, "..");                 // ریشهٔ سایت
const UPLOAD_DIR = store.ensureDir(process.env.UPLOAD_DIR || path.join(__dirname, "uploads"), "haft-ghalam-uploads");
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || "0.0.0.0";
const MAX_BODY = Number(process.env.MAX_BODY_MB || 10) * 1024 * 1024;
const LOG_FILE = path.join(store.DATA_DIR, "app.log");


store.load();

/* ---------- لاگ ---------- */
function log(line) {
  const out = `[${new Date().toISOString()}] ${line}`;
  if (process.env.NODE_ENV !== "test") console.log(out);
  try { fs.appendFileSync(LOG_FILE, out + "\n"); } catch {}
  if (fs.existsSync(LOG_FILE) && fs.statSync(LOG_FILE).size > 5 * 1024 * 1024) {
    try { fs.renameSync(LOG_FILE, LOG_FILE + ".1"); } catch {}
  }
}

/* ---------- کمکی‌ها ---------- */
const MIME = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".md": "text/markdown; charset=utf-8", ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".ico": "image/x-icon",
  ".woff2": "font/woff2", ".woff": "font/woff", ".pdf": "application/pdf", ".webmanifest": "application/manifest+json",
  ".map": "application/json", ".zip": "application/zip"
};

const json = (res, code, obj, extra = {}) => {
  const body = JSON.stringify(obj);
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Content-Length": Buffer.byteLength(body), "Cache-Control": "no-store", ...extra });
  res.end(body);
};
const fail = (res, code, msg) => json(res, code, { ok: false, error: msg });

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on("data", c => {
      size += c.length;
      if (size > MAX_BODY) { reject(Object.assign(new Error("payload too large"), { code: 413 })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}
async function readJSON(req) {
  const raw = await readBody(req);
  if (!raw) return {};
  try { return JSON.parse(raw); } catch (e) { throw Object.assign(new Error("JSON نامعتبر"), { code: 400 }); }
}


/* ---------- هدایت دامنه (canonical) ----------
   دامنهٔ اصلی از SITE_URL خوانده می‌شود. هر نام دیگری (.com / www) با ۳۰۱
   به همان دامنهٔ اصلی فرستاده می‌شود. با CANONICAL_REDIRECT=off خاموش می‌شود.
   اگر پشت Nginx باشد، Nginx هم همین کار را می‌کند؛ این لایه برای اجرای مستقیم است. */
function canonicalRedirect(req) {
  if ((process.env.CANONICAL_REDIRECT || "on").toLowerCase() === "off") return null;
  let base;
  try { base = new URL(process.env.SITE_URL || ""); } catch { return null; }
  if (!base.hostname) return null;
  const host = String(req.headers.host || "").split(":")[0].toLowerCase();
  if (!host || !/haftqalamcosmetics\.(ir|com)$/.test(host)) return null; // دامنه‌های دیگر (IP، localhost) دست نمی‌خورند
  const isMain = host === base.hostname.toLowerCase();
  if (isMain) return null;
  return `${base.protocol}//${base.host}${req.url}`;
}

const clientIP = req => (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.socket.remoteAddress || "-";
const securityHeaders = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-XSS-Protection": "1; mode=block",
  "Permissions-Policy": "geolocation=(), microphone=(), camera=()"
};

/* ---------- فایل استاتیک ---------- */
function serveStatic(req, res, urlPath) {
  let rel = decodeURIComponent(urlPath.split("?")[0]);
  if (rel === "/" || rel === "") rel = "/index.html";
  if (rel === "/sitemap.xml" && !fs.existsSync(path.join(ROOT, "sitemap.xml"))) { try { fs.writeFileSync(path.join(ROOT, "sitemap.xml"), buildSitemap()); } catch {} }
  if (rel === "/robots.txt" && !fs.existsSync(path.join(ROOT, "robots.txt"))) { try { fs.writeFileSync(path.join(ROOT, "robots.txt"), buildRobots()); } catch {} }

  const safeRel = path.normalize(rel).replace(/^(\.\.[/\\])+/, "");
  let file = path.join(ROOT, safeRel);
  if (!file.startsWith(ROOT)) return fail(res, 403, "forbidden");
  if (rel.startsWith("/uploads/")) file = path.join(UPLOAD_DIR, safeRel.replace(/^\/uploads\//, ""));
  if (rel.startsWith("/server") || rel.includes("/data/db.json") || rel.includes(".secret") || path.basename(file).startsWith(".")) {
    return fail(res, 403, "forbidden");
  }
  if (!fs.existsSync(file) && !path.extname(file)) {
    for (const ext of [".html"]) if (fs.existsSync(file + ext)) { file += ext; break; }
  }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");

  if (!fs.existsSync(file)) {
    const nf = path.join(ROOT, "404.html");
    res.writeHead(404, { "Content-Type": "text/html; charset=utf-8", ...securityHeaders });
    res.end(fs.existsSync(nf) ? fs.readFileSync(nf) : "404 — صفحه پیدا نشد");
    return;
  }
  const ext = path.extname(file).toLowerCase();
  const type = MIME[ext] || "application/octet-stream";
  const stat = fs.statSync(file);
  const etag = `"${stat.size.toString(16)}-${stat.mtimeMs.toString(16)}"`;
  if (req.headers["if-none-match"] === etag) { res.writeHead(304, { ETag: etag }); return res.end(); }
  const cache = ext === ".html" ? "no-cache" : (/\.(png|jpg|jpeg|webp|svg|woff2|ico)$/.test(ext) ? "public, max-age=2592000" : "public, max-age=3600");
  res.writeHead(200, {
    "Content-Type": type, "Content-Length": stat.size, "Cache-Control": cache, ETag: etag,
    "Last-Modified": stat.mtime.toUTCString(), ...securityHeaders
  });
  if (req.method === "HEAD") return res.end();
  fs.createReadStream(file).pipe(res);
}

/* ---------- تولید sitemap و robots ---------- */
function siteBase(req) {
  return process.env.SITE_URL || `${req.headers["x-forwarded-proto"] || "http"}://${req.headers.host}`;
}
function buildSitemap(base = process.env.SITE_URL || "https://haftqalamcosmetics.com") {
  const d = store.get();
  const urls = [{ loc: `${base}/`, pri: "1.0", freq: "daily" },
    ...(d.categories || []).map(c => ({ loc: `${base}/shop.html?cat=${c.id}`, pri: "0.8", freq: "weekly" })),
    ...(d.products || []).filter(p => p.status !== "inactive").map(p => ({ loc: `${base}/product.html?id=${p.id}`, pri: "0.7", freq: "weekly" })),
    ...(d.pages || []).filter(p => p.status === "published").map(p => ({ loc: `${base}/${p.slug}.html`, pri: "0.5", freq: "monthly" })),
    ...(d.blog || []).filter(b => b.status === "published").map(b => ({ loc: `${base}/blog/${b.slug}`, pri: "0.6", freq: "monthly" }))];
  const stamp = new Date().toISOString().slice(0, 10);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${stamp}</lastmod>\n    <changefreq>${u.freq}</changefreq>\n    <priority>${u.pri}</priority>\n  </url>`).join("\n")}\n</urlset>\n`;
}
function buildRobots() {
  const d = store.get();
  return (d.seo?.robots || "User-agent: *\nAllow: /\nDisallow: /admin.html\n").replace(/\s*$/, "") + `\n\nSitemap: ${process.env.SITE_URL || "https://haftqalamcosmetics.com"}/sitemap.xml\n`;
}

/* ---------- API ---------- */
async function handleApi(req, res, url) {
  const p = url.pathname.replace(/^\/api/, "") || "/";
  const method = req.method.toUpperCase();
  const ip = clientIP(req);

  /* --- سلامت --- */
  if (p === "/health") {
    return json(res, 200, { ok: true, service: "haft-ghalam", version: "2.5.0", time: new Date().toISOString(), products: store.get().products.length });
  }

  /* --- دادهٔ عمومی برای فروشگاه (اسکریپت sync) --- */
  if (p === "/boot.js") {
    const body = `/* دادهٔ زندهٔ فروشگاه از سرور هفت قلم */\nwindow.__HG_BOOT__ = ${JSON.stringify(store.publicBoot())};\n`;
    res.writeHead(200, { "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "no-store", ...securityHeaders });
    return res.end(body);
  }
  if (p === "/boot.json") return json(res, 200, store.publicBoot());

  /* --- دادهٔ عمومی --- */
  if (p === "/products" && method === "GET") return json(res, 200, { ok: true, items: store.publicBoot().products });
  if (p === "/categories" && method === "GET") return json(res, 200, { ok: true, items: store.publicBoot().categories });
  if (p === "/settings" && method === "GET") return json(res, 200, { ok: true, settings: store.get().settings });
  if (p === "/reviews" && method === "GET") {
    const pid = url.searchParams.get("product");
    const items = (store.get().reviews || []).filter(r => r.status === "approved" && (!pid || String(r.pid) === String(pid)));
    return json(res, 200, { ok: true, items });
  }

  /* --- sitemap/robots --- */
  if (p === "/sitemap.xml") {
    const xml = buildSitemap(siteBase(req));
    res.writeHead(200, { "Content-Type": "application/xml; charset=utf-8" });
    return res.end(xml);
  }
  if (p === "/robots.txt") {
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
    return res.end(buildRobots());
  }

  /* --- ورود --- */
  if (p === "/auth/login" && method === "POST") {
    if (!auth.rateLimit(`login:${ip}`, 12, 10 * 60 * 1000)) return fail(res, 429, "تلاش بیش از حد. چند دقیقه بعد دوباره امتحان کنید.");
    const { username, password } = await readJSON(req);
    const db = store.get();
    const user = (db.users || []).find(u => u.username === String(username || "").trim());
    if (!user || user.active === false || !store.verifyPassword(password, user.passHash)) {
      log(`LOGIN FAIL ip=${ip} user=${username}`);
      return fail(res, 401, "نام کاربری یا رمز عبور اشتباه است.");
    }
    user.lastLogin = new Date().toISOString().slice(0, 10);
    store.save();
    const token = auth.sign({ sub: user.username, uid: user.id, role: user.role });
    log(`LOGIN OK ip=${ip} user=${username} role=${user.role}`);
    return json(res, 200, { ok: true, token, user: { id: user.id, name: user.name, username: user.username, role: user.role } },
      { "Set-Cookie": `hg_token=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${auth.TTL}` });
  }
  if (p === "/auth/logout" && method === "POST") {
    return json(res, 200, { ok: true }, { "Set-Cookie": "hg_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0" });
  }
  if (p === "/auth/me" && method === "GET") {
    const u = auth.currentUser(req);
    if (!u) return fail(res, 401, "unauthorized");
    return json(res, 200, { ok: true, user: { id: u.id, name: u.name, username: u.username, role: u.role }, perms: auth.ROLE_PERMS[u.role] || [] });
  }

  /* --- تغییر اطلاعات حساب خودِ کاربر (نام، نام کاربری، رمز) --- */
  if ((p === "/auth/account" || p === "/auth/change-password") && (method === "PUT" || method === "POST")) {
    if (!auth.rateLimit(`acct:${ip}`, 12, 10 * 60 * 1000)) return fail(res, 429, "تلاش بیش از حد. چند دقیقه بعد دوباره امتحان کنید.");
    const me = auth.currentUser(req);
    if (!me) return fail(res, 401, "unauthorized");
    const body = await readJSON(req);
    const db = store.get();
    const user = (db.users || []).find(x => x.id === me.id);
    if (!user) return fail(res, 404, "کاربر یافت نشد.");

    const currentPassword = String(body.currentPassword || "");
    if (!store.verifyPassword(currentPassword, user.passHash)) {
      log(`ACCOUNT FAIL ip=${ip} user=${user.username}`);
      return fail(res, 403, "رمز فعلی اشتباه است.");
    }

    const wantName = body.name != null ? String(body.name).trim() : "";
    const wantUser = body.newUsername != null ? String(body.newUsername).trim() : (body.username != null ? String(body.username).trim() : "");
    const wantPass = body.newPassword != null ? String(body.newPassword) : (body.password != null ? String(body.password) : "");

    if (!wantName && !wantUser && !wantPass) return fail(res, 400, "چیزی برای تغییر ارسال نشده است.");
    let changedName = false, changedUser = false, changedPass = false;

    if (wantName && wantName !== user.name) {
      if (wantName.length < 2 || wantName.length > 60) return fail(res, 400, "نام نمایشی باید ۲ تا ۶۰ نویسه باشد.");
      user.name = wantName; changedName = true;
    }
    if (wantUser && wantUser !== user.username) {
      if (!/^[A-Za-z0-9_.-]{3,32}$/.test(wantUser)) return fail(res, 400, "نام کاربری باید ۳ تا ۳۲ نویسهٔ انگلیسی، عدد، نقطه، خط تیره باشد.");
      const taken = (db.users || []).some(x => x.id !== user.id && String(x.username).toLowerCase() === wantUser.toLowerCase());
      if (taken) return fail(res, 409, "این نام کاربری قبلاً استفاده شده است.");
      user.username = wantUser; changedUser = true;
    }
    if (wantPass) {
      if (wantPass.length < 4) return fail(res, 400, "رمز جدید باید حداقل ۴ نویسه باشد (توصیه: ۸ نویسه و ترکیبی).");
      if (wantPass === currentPassword) return fail(res, 400, "رمز جدید با رمز فعلی یکسان است.");
      if (wantPass.toLowerCase() === String(user.username).toLowerCase()) return fail(res, 400, "رمز نباید با نام کاربری یکسان باشد.");
      user.passHash = store.hashPassword(wantPass);
      user.passChangedAt = new Date().toISOString(); changedPass = true;
    }
    user.updatedAt = new Date().toISOString();
    store.save();

    const token = auth.sign({ sub: user.username, uid: user.id, role: user.role });
    log(`ACCOUNT OK ip=${ip} user=${user.username} passChanged=${changedPass} userChanged=${changedUser} nameChanged=${changedName}`);
    return json(res, 200, {
      ok: true, token,
      user: { id: user.id, name: user.name, username: user.username, role: user.role },
      changed: { name: changedName, username: changedUser, password: changedPass }
    }, { "Set-Cookie": `hg_token=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${auth.TTL}` });
  }

  /* --- از این‌جا به بعد نیاز به ورود --- */
  const user = auth.currentUser(req);
  if (["/state", "/uploads", "/reports/summary", "/backup"].includes(p) && !user) return fail(res, 401, "unauthorized");

  if (p === "/state" && method === "GET") {
    return json(res, 200, { ok: true, doc: store.publicDoc(), user: { id: user.id, name: user.name, role: user.role }, perms: auth.ROLE_PERMS[user.role] || [] });
  }

  if (p === "/state" && (method === "PUT" || method === "POST")) {
    if (!auth.can(user, "products") && !auth.can(user, "orders")) return fail(res, 403, "forbidden");
    const body = await readJSON(req);
    const doc = body.doc || body;
    if (!doc || typeof doc !== "object" || !Array.isArray(doc.products)) return fail(res, 400, "ساختار داده نامعتبر است.");
    const current = store.get();
    // رمزهای کاربران را حفظ کن مگر اینکه رمز جدید داده شده باشد
    doc.users = (doc.users || []).map(u => {
      const old = (current.users || []).find(x => x.id === u.id);
      let passHash = old ? old.passHash : undefined;
      if (u.pass) passHash = store.hashPassword(u.pass);
      delete u.pass;
      if (!passHash) passHash = store.hashPassword(crypto.randomBytes(8).toString("hex"));
      return { ...u, passHash };
    });
    Object.keys(doc).forEach(k => { current[k] = doc[k]; });
    current.meta = { ...(current.meta || {}), lastSaved: new Date().toISOString(), savedBy: user.username };
    store.save();
    log(`STATE SAVED by=${user.username} products=${doc.products.length}`);
    return json(res, 200, { ok: true, savedAt: current.meta.lastSaved });
  }

  /* --- ساخت سفارش از سبد خرید سایت --- */
  if (p === "/orders" && method === "POST") {
    if (!auth.rateLimit(`order:${ip}`, 30, 10 * 60 * 1000)) return fail(res, 429, "درخواست زیاد");
    const body = await readJSON(req);
    const db = store.get();
    const items = Array.isArray(body.items) ? body.items : [];
    if (!items.length) return fail(res, 400, "سبد خرید خالی است.");
    const lines = [];
    for (const it of items) {
      const prod = db.products.find(x => String(x.id) === String(it.id));
      if (!prod) return fail(res, 400, `محصول ${it.id} یافت نشد.`);
      const qty = Math.max(1, Math.min(99, Number(it.qty) || 1));
      if (prod.stock < qty) return fail(res, 409, `موجودی «${prod.name}» کافی نیست.`);
      lines.push({ pid: prod.id, qty, price: Number(prod.price), name: prod.name });
    }
    const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
    let discount = 0, couponCode = null;
    if (body.coupon) {
      const c = (db.coupons || []).find(x => x.code.toLowerCase() === String(body.coupon).toLowerCase() && x.active);
      if (!c) return fail(res, 400, "کد تخفیف نامعتبر است.");
      if (subtotal < (c.minOrder || 0)) return fail(res, 400, `حداقل مبلغ برای این کد ${c.minOrder} تومان است.`);
      couponCode = c.code;
      discount = c.type === "percent" ? Math.round(subtotal * c.value / 100) : c.type === "fixed" ? Math.min(c.value, subtotal) : 0;
      c.used = (c.used || 0) + 1;
    }
    const ship = (db.shipping || []).find(s => String(s.id) === String(body.shippingId)) || (db.shipping || [])[0] || { name: "پست پیشتاز", cost: 60000 };
    const settings = db.settings || {};
    const shippingCost = subtotal - discount >= (settings.freeShippingThreshold || 0) ? 0 : Number(ship.cost || 0);
    const total = subtotal - discount + shippingCost;

    const cust = {
      name: String(body.name || "").slice(0, 80), phone: String(body.phone || "").slice(0, 20),
      address: String(body.address || "").slice(0, 300), city: String(body.city || "").slice(0, 60)
    };
    if (!cust.name || !cust.phone) return fail(res, 400, "نام و شماره تماس الزامی است.");

    let customer = db.customers.find(c => c.phone === cust.phone);
    if (!customer) {
      customer = { id: store.nextId(db.customers), name: cust.name, phone: cust.phone, email: body.email || "", city: cust.city, createdAt: new Date().toISOString().slice(0, 10), wallet: 0, points: 0, tier: "برنزی", active: true };
      db.customers.unshift(customer);
    }

    const code = "HG-" + (10420 + db.orders.length + 1);
    const order = {
      id: store.nextId(db.orders), code, customerId: customer.id, customer: cust.name, phone: cust.phone, city: cust.city,
      items: lines.map(l => ({ pid: l.pid, qty: l.qty, price: l.price })),
      subtotal, discount, shippingCost, total, coupon: couponCode,
      status: "pending",
      payment: { method: body.payment === "cod" ? "cod" : "gateway", status: body.payment === "cod" ? "unpaid" : "unpaid", ref: "" },
      shipping: { method: ship.name, cost: shippingCost, tracking: "", status: "در انتظار ارسال" },
      address: cust.address, note: String(body.note || "").slice(0, 300),
      createdAt: new Date().toISOString().slice(0, 10), updatedAt: new Date().toISOString().slice(0, 10)
    };
    db.orders.unshift(order);
    lines.forEach(l => {
      const prod = db.products.find(x => String(x.id) === String(l.pid));
      prod.stock = Math.max(0, prod.stock - l.qty);
      prod.sold = (prod.sold || 0) + l.qty;
      db.stockMoves = db.stockMoves || [];
      db.stockMoves.unshift({ id: store.nextId(db.stockMoves), pid: prod.id, type: "out", qty: l.qty, reason: "فروش آنلاین (" + code + ")", date: order.createdAt, by: "سایت" });
    });
    const pts = Math.round(total / (db.loyalty?.pointsPer || 10000));
    customer.points = (customer.points || 0) + pts;
    store.save();
    log(`ORDER ${code} total=${total} items=${lines.length} ip=${ip}`);
    return json(res, 201, { ok: true, order: { code, total, subtotal, discount, shippingCost, points: pts }, paymentUrl: null });
  }

  /* --- ثبت دیدگاه --- */
  if (p === "/reviews" && method === "POST") {
    if (!auth.rateLimit(`review:${ip}`, 10, 60 * 60 * 1000)) return fail(res, 429, "درخواست زیاد");
    const body = await readJSON(req);
    const db = store.get();
    if (!db.products.some(x => String(x.id) === String(body.pid))) return fail(res, 400, "محصول نامعتبر");
    const review = {
      id: store.nextId(db.reviews), pid: Number(body.pid), customer: String(body.name || "مهمان").slice(0, 60),
      rating: Math.min(5, Math.max(1, Number(body.rating) || 5)), text: String(body.text || "").slice(0, 1000),
      status: "pending", reply: "", createdAt: new Date().toISOString().slice(0, 10)
    };
    db.reviews.unshift(review); store.save();
    return json(res, 201, { ok: true, review: { id: review.id, status: review.status } });
  }

  /* --- آپلود تصویر (base64) --- */
  if (p === "/uploads" && method === "POST") {
    const body = await readJSON(req);
    const m = String(body.data || "").match(/^data:(image\/(png|jpe?g|webp|gif));base64,(.+)$/);
    if (!m) return fail(res, 400, "فقط تصویر PNG/JPG/WEBP/GIF مجاز است.");
    const buf = Buffer.from(m[3], "base64");
    if (buf.length > Number(process.env.MAX_UPLOAD_MB || 4) * 1024 * 1024) return fail(res, 413, "حجم تصویر زیاد است.");
    const ext = m[2] === "jpeg" ? "jpg" : m[2];
    const name = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${ext}`;
    fs.writeFileSync(path.join(UPLOAD_DIR, name), buf);
    log(`UPLOAD ${name} ${buf.length}B by=${user.username}`);
    return json(res, 201, { ok: true, url: `/uploads/${name}`, size: buf.length });
  }

  /* --- گزارش خلاصه --- */
  if (p === "/reports/summary" && method === "GET") {
    const db = store.get();
    const valid = db.orders.filter(o => o.status !== "canceled");
    const monthAgo = Date.now() - 30 * 86400000;
    const month = valid.filter(o => new Date(o.createdAt).getTime() >= monthAgo);
    const sum = a => a.reduce((s, o) => s + o.total, 0);
    return json(res, 200, {
      ok: true,
      salesToday: sum(db.orders.filter(o => o.createdAt === new Date().toISOString().slice(0, 10))),
      salesMonth: sum(month), ordersMonth: month.length,
      aov: month.length ? Math.round(sum(month) / month.length) : 0,
      profit: Math.round(sum(month) * 0.28),
      lowStock: db.products.filter(x => x.stock > 0 && x.stock <= (x.lowStock || 5)).length,
      outOfStock: db.products.filter(x => x.stock <= 0).length
    });
  }

  /* --- ثبت خطاهای ۴۰۴ برای پنل سئو --- */
  if (p === "/404" && method === "POST") {
    const body = await readJSON(req);
    const path404 = String(body.path || "").slice(0, 200);
    if (!path404) return fail(res, 400, "path required");
    const seo = store.get().seo = store.get().seo || {};
    seo.notFound = seo.notFound || [];
    const hit = seo.notFound.find(n => n.path === path404);
    if (hit) { hit.hits = (hit.hits || 0) + 1; hit.date = new Date().toISOString().slice(0, 10); }
    else seo.notFound.unshift({ id: store.nextId(seo.notFound), path: path404, hits: 1, date: new Date().toISOString().slice(0, 10), handled: false });
    seo.notFound = seo.notFound.slice(0, 100);
    store.save();
    return json(res, 201, { ok: true });
  }

  /* --- پشتیبان‌گیری دستی --- */
  if (p === "/backup" && method === "POST") {
    const file = store.backup();
    return json(res, 200, { ok: !!file, file: file ? path.basename(file) : null });
  }

  return fail(res, 404, "مسیر API پیدا نشد.");
}

/* ---------- سرور ---------- */
const server = http.createServer(async (req, res) => {
  const started = Date.now();
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  try {
    const redirectTo = canonicalRedirect(req);
    if (redirectTo) {
      res.writeHead(301, { Location: redirectTo, ...securityHeaders });
      log(`301 ${req.headers.host}${req.url} → ${redirectTo}`);
      return res.end();
    }
    if (url.pathname.startsWith("/api/")) {
      await handleApi(req, res, url);
    } else if (req.method === "GET" || req.method === "HEAD") {
      if (/^\/blog\/[\w\-\u0600-\u06FF]+\/?$/.test(url.pathname)) {
        const slug = url.pathname.replace(/^\/blog\//, "").replace(/\/$/, "");
        res.writeHead(302, { Location: `/blog.html?post=${encodeURIComponent(slug)}`, ...securityHeaders });
        return res.end();
      }
      serveStatic(req, res, url.pathname);
    } else {
      fail(res, 405, "method not allowed");
    }
  } catch (e) {
    const code = e.code === 413 ? 413 : e.code === 400 ? 400 : 500;
    log(`ERROR ${req.method} ${url.pathname} → ${e.message}`);
    if (!res.headersSent) fail(res, code, code === 500 ? "خطای داخلی سرور" : e.message);
  } finally {
    const ms = Date.now() - started;
    if (!url.pathname.startsWith("/assets")) log(`${req.method} ${url.pathname} ${res.statusCode} ${ms}ms`);
  }
});

server.listen(PORT, HOST, () => {
  log(`✅ هفت قلم روی http://${HOST}:${PORT} اجرا شد | داده: ${store.DB_FILE}`);
  console.log(`\n  هفت قلم — سرور آماده است`);
  console.log(`  سایت:   http://localhost:${PORT}/`);
  console.log(`  پنل:    http://localhost:${PORT}/admin.html`);
  console.log(`  سلامت:  http://localhost:${PORT}/api/health\n`);
});

/* ---------- پشتیبان روزانه و خاموشی تمیز ---------- */
setInterval(() => store.backup(), 24 * 3600 * 1000).unref?.();
store.backup();
const shutdown = sig => {
  log(`SIG${sig} → خاموشی تمیز`);
  store.flush(); store.backup();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 3000);
};
process.on("SIGINT", () => shutdown("INT"));
process.on("SIGTERM", () => shutdown("TERM"));
process.on("uncaughtException", e => log("uncaught: " + e.stack));
