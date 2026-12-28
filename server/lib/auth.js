/* هفت قلم — احراز هویت (JWT HS256) و محدودیت نرخ درخواست */
const crypto = require("crypto");
const store = require("./store");

const TTL = Number(process.env.TOKEN_TTL_HOURS || 12) * 3600;

const b64u = buf => Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = s => Buffer.from(String(s).replace(/-/g, "+").replace(/_/g, "/"), "base64");

function sign(payload) {
  const header = b64u(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = b64u(JSON.stringify({ ...payload, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + TTL }));
  const data = `${header}.${body}`;
  const sig = b64u(crypto.createHmac("sha256", store.getSecret()).update(data).digest());
  return `${data}.${sig}`;
}

function verify(token) {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [h, b, s] = parts;
  const expect = b64u(crypto.createHmac("sha256", store.getSecret()).update(`${h}.${b}`).digest());
  const a = Buffer.from(s), c = Buffer.from(expect);
  if (a.length !== c.length || !crypto.timingSafeEqual(a, c)) return null;
  try {
    const payload = JSON.parse(unb64u(b).toString("utf8"));
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch { return null; }
}

function tokenFrom(req) {
  const h = req.headers["authorization"] || "";
  if (h.startsWith("Bearer ")) return h.slice(7).trim();
  const cookie = req.headers["cookie"] || "";
  const m = cookie.match(/(?:^|;\s*)hg_token=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}

function currentUser(req) {
  const payload = verify(tokenFrom(req));
  if (!payload) return null;
  const db = store.get();
  const user = (db.users || []).find(u => u.id === payload.uid || u.username === payload.sub);
  if (!user || user.active === false) return null;
  return { ...user, passHash: undefined };
}

const ROLE_PERMS = {
  admin: ["*"],
  warehouse: ["dash", "products", "inventory", "orders", "shipping", "reports", "seo-oos"],
  operator: ["dash", "orders", "customers", "reviews", "pages", "blog", "notifications", "abandoned"]
};
const can = (user, mod) => {
  if (!user) return false;
  const perms = ROLE_PERMS[user.role] || [];
  return perms.includes("*") || perms.includes(mod);
};

/* ---------- محدودیت نرخ (در حافظه) ---------- */
const buckets = new Map();
function rateLimit(key, limit, windowMs) {
  const now = Date.now();
  const rec = buckets.get(key) || { hits: [], };
  rec.hits = rec.hits.filter(t => now - t < windowMs);
  rec.hits.push(now);
  buckets.set(key, rec);
  return rec.hits.length <= limit;
}
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of buckets) if (!v.hits.some(t => now - t < 600000)) buckets.delete(k);
}, 600000).unref?.();

module.exports = { sign, verify, currentUser, can, rateLimit, ROLE_PERMS, TTL };
