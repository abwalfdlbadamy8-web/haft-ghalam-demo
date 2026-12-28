/* هفت قلم — لایهٔ ذخیره‌سازی سرور (فایل JSON، بدون هیچ وابستگی بیرونی) */
const fs = require("fs");
const path = require("path");
const os = require("os");
const crypto = require("crypto");


/* ---------- انتخاب پوشهٔ نوشتنی ----------
   روی پلتفرم‌هایی مثل Render (پلن رایگان) پوشهٔ /data وجود ندارد یا قابل نوشتن نیست.
   در آن صورت به پوشهٔ موقت سیستم برمی‌گردیم تا سرور کرش نکند. */
function ensureDir(preferred, fallbackName) {
  try {
    fs.mkdirSync(preferred, { recursive: true });
    fs.accessSync(preferred, fs.constants.W_OK);
    return preferred;
  } catch (e) {
    const fb = path.join(os.tmpdir(), fallbackName || "haft-ghalam");
    try { fs.mkdirSync(fb, { recursive: true }); } catch {}
    console.warn(`⚠️  «${preferred}» قابل نوشتن نیست (${e.code}) → استفاده از پوشهٔ موقت: ${fb}`);
    console.warn("    داده‌ها با ری‌استارت پاک می‌شوند؛ برای فروشگاه واقعی یک دیسک پایدار وصل کنید.");
    return fb;
  }
}

const DATA_DIR = ensureDir(process.env.DATA_DIR || path.join(__dirname, "..", "data"), "haft-ghalam-data");
const DB_FILE = path.join(DATA_DIR, "db.json");
const SEED_FILE = path.join(DATA_DIR, "seed.json");
// دادهٔ نمونه‌ای که همراه پروژه می‌آید (برای استقرار روی پلتفرم‌هایی مثل Render/Liara
// که پوشهٔ داده خالی است)
const BUNDLED_SEED = path.join(__dirname, "..", "data", "seed.json");
const SECRET_FILE = path.join(DATA_DIR, ".secret");
const BACKUP_DIR = path.join(DATA_DIR, "backups");

/* ---------------- رمز عبور ---------------- */
function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(String(pw), salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}
function verifyPassword(pw, stored) {
  if (!stored) return false;
  if (!stored.startsWith("scrypt$")) return String(pw) === String(stored); // سازگاری با دادهٔ نمونه
  const [, salt, hash] = stored.split("$");
  const test = crypto.scryptSync(String(pw), salt, 64).toString("hex");
  const a = Buffer.from(test, "hex"), b = Buffer.from(hash, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/* ---------------- کلید امضای توکن ---------------- */
function getSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(SECRET_FILE)) return fs.readFileSync(SECRET_FILE, "utf8").trim();
  const s = crypto.randomBytes(48).toString("hex");
  fs.writeFileSync(SECRET_FILE, s, { mode: 0o600 });
  return s;
}

/* ---------------- بارگذاری / ذخیره ---------------- */
let db = null;

function migrate(doc) {
  doc.version = doc.version || 2;
  doc.users = (doc.users || []).map(u => {
    if (!u.passHash && u.pass) u.passHash = hashPassword(u.pass);
    delete u.pass;
    return u;
  });
  for (const k of ["products", "categories", "orders", "customers", "reviews", "coupons", "pages", "blog", "users", "shipping", "campaigns", "referrals", "notifications"]) {
    if (!Array.isArray(doc[k])) doc[k] = [];
  }
  doc.meta = doc.meta || {};
  doc.meta.schemaVersion = 2;
  // اگر هیچ کاربر مدیری نبود (مثلاً پوشهٔ داده خالی بود)، یک مدیر پیش‌فرض بساز
  if (!doc.users.some(u => u && (u.role === "admin" || u.username === "admin"))) {
    doc.users.push({
      id: (doc.users.reduce((m, u) => Math.max(m, u.id || 0), 0) || 0) + 1,
      name: "مدیر فروشگاه", username: "admin", role: "admin", active: true,
      passHash: hashPassword("1234"), createdAt: new Date().toISOString()
    });
    console.warn("⚠️  کاربر مدیر پیش‌فرض ساخته شد: admin / 1234 — همین حالا رمز را عوض کنید.");
  }
  return doc;
}

function load() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(DB_FILE)) {
    try {
      db = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
      return (db = migrate(db));
    } catch (e) {
      console.error("db.json خراب است، از نسخهٔ پشتیبان استفاده می‌شود:", e.message);
      const latest = listBackups()[0];
      if (latest) { db = migrate(JSON.parse(fs.readFileSync(latest, "utf8"))); save(); return db; }
    }
  }
  let seed = null;
  for (const f of [SEED_FILE, BUNDLED_SEED]) {
    if (!fs.existsSync(f)) continue;
    try { seed = JSON.parse(fs.readFileSync(f, "utf8")); break; } catch (e) { console.error("seed خوانده نشد:", f, e.message); }
  }
  db = migrate(seed || { version: 2, users: [] });
  save();
  return db;
}

function listBackups() {
  try {
    return fs.readdirSync(BACKUP_DIR).filter(f => f.endsWith(".json")).sort().reverse().map(f => path.join(BACKUP_DIR, f));
  } catch { return []; }
}

let saveTimer = null, dirty = false;
function save() {
  dirty = true;
  if (saveTimer) return;
  saveTimer = setTimeout(flush, 250);
}
function flush() {
  saveTimer = null;
  if (!dirty || !db) return;
  dirty = false;
  try {
    const tmp = DB_FILE + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(db));
    fs.renameSync(tmp, DB_FILE);
  } catch (e) {
    console.error("خطای ذخیره‌سازی:", e.message);
  }
}
function backup() {
  try {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    const file = path.join(BACKUP_DIR, `db-${stamp}.json`);
    flush();
    if (fs.existsSync(DB_FILE)) fs.copyFileSync(DB_FILE, file);
    const all = listBackups();
    all.slice(14).forEach(f => fs.unlinkSync(f)); // نگه‌داشتن ۱۴ نسخهٔ آخر
    return file;
  } catch (e) { console.error("پشتیبان‌گیری ناموفق:", e.message); return null; }
}

/* ---------------- کمکی‌ها ---------------- */
const get = () => db;
const nextId = arr => arr.reduce((m, x) => Math.max(m, Number(x.id) || 0), 0) + 1;
function publicDoc() {
  const clone = JSON.parse(JSON.stringify(db));
  clone.users = (clone.users || []).map(({ passHash, ...u }) => u);
  clone.log = [];
  return clone;
}
function publicBoot() {
  const d = db;
  return {
    settings: d.settings,
    categories: (d.categories || []).filter(c => c.active !== false),
    products: (d.products || []).filter(p => p.status !== "inactive"),
    coupons: (d.coupons || []).filter(c => c.active),
    shipping: (d.shipping || []).filter(s => s.active),
    pages: (d.pages || []).filter(p => p.status === "published").map(({ body, ...p }) => p),
    blog: (d.blog || []).filter(b => b.status === "published"),
    seo: d.seo ? { analytics: d.seo.analytics, headings: d.seo.headings, schema: d.seo.schema } : {},
    loyalty: d.loyalty
  };
}

module.exports = { load, save, flush, backup, get, nextId, publicDoc, publicBoot, hashPassword, verifyPassword, getSecret, ensureDir, DATA_DIR, DB_FILE };
