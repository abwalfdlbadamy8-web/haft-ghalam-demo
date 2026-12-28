# هفت قلم — فروشگاه لوازم آرایشی و بهداشتی

سایت کامل + پنل مدیریت ۳۱ بخش + سرور Node.js **بدون هیچ وابستگی**.

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/abwalfdlbadamy8-web/haft-ghalam-demo)

| | |
|---|---|
| 🌐 **پیش‌نمایش آنلاین (نمایشی)** | <https://abwalfdlbadamy8-web.github.io/haft-ghalam-demo/> |
| 🛠️ **پنل مدیریت** | `/admin.html` — `admin` / `1234` |
| 📚 **راهنما** | [README-DEPLOY.md](README-DEPLOY.md) · [docs/HOSTING.md](docs/HOSTING.md) · [docs/DOMAINS.md](docs/DOMAINS.md) |

> نسخهٔ GitHub Pages **نمایشی** است: داده در مرورگر (`localStorage`) ذخیره می‌شود.
> برای فروشگاه واقعی (سفارش و ذخیره روی سرور) با دکمهٔ بالا روی **Render** دیپلوی کنید.

---

## اجرای محلی (۳۰ ثانیه)

```bash
node server/index.js
# سایت:  http://localhost:8080
# پنل:   http://localhost:8080/admin.html   (admin / 1234)
node server/test/api-test.js   # ۲۲ تست API
```

بدون `npm install` — صفر وابستگی.

---

## دیپلوی روی Render (دکمهٔ بالا)

دکمهٔ *Deploy to Render* فایل `render.yaml` را می‌خواند و این‌ها را می‌سازد:

- سرویس وب Node (start: `node server/index.js`، health: `/api/health`)
- **دیسک ۱ گیگابایتی** روی `/data` (وگرنه داده با هر ری‌استارت پاک می‌شود)
- متغیرها: `SITE_URL=https://haftqalamcosmetics.com` · `NODE_ENV` · `DATA_DIR` · `UPLOAD_DIR` · `JWT_SECRET` (تصادفی)

بعد از دیپلوی: **Settings → Custom Domains** و افزودن `haftqalamcosmetics.com`، `www`، `haftqalamcosmetics.ir`
(رکوردهای DNS را همان صفحه نشان می‌دهد).

**اگر کارت بین‌المللی ندارید:** در `render.yaml` مقدار `plan: starter` را به `plan: free` تغییر دهید و
بلوک `disk:` را حذف کنید — سایت بالا می‌آید ولی داده پایدار نیست (مناسب فقط برای دمو).
گزینهٔ ریالی و ایرانی: [docs/HOSTING.md](docs/HOSTING.md) → لیارا (`liara.json` آماده است).

---

## چه چیزی داخل است؟

```
index.html shop.html product.html cart.html login.html blog.html 404.html admin.html brand-kit.html
assets/        css · js (سایت + پنل ۳۱ بخش) · فونت وزیرمتن · لوگو
server/        index.js · lib/{store,auth}.js · test/api-test.js · data/seed.json
scripts/       install-service.sh · setup-domains.sh · backup.sh · push-to-github.sh · deploy-render.sh
deploy/        nginx.conf.example
Dockerfile · docker-compose.yml · ecosystem.config.cjs · liara.json · render.yaml · Procfile
docs/          ADMIN-GUIDE · HOSTING · DOMAINS · GITHUB-RENDER · DEPLOY-STATUS
```

## امنیت

- رمزها با **scrypt + salt**، ورود با **JWT** (HS256) + کوکی HttpOnly
- محدودیت نرخ روی ورود/سفارش/دیدگاه، بلاک `.env` و `server/`، ضد path traversal
- محاسبهٔ قیمت و تخفیف **در سرور**
- `db.json` / `uploads` / `.secret` در `.gitignore` هستند (هیچ داده‌ای در ریپو نیست)

> ⚠️ رمز پیش‌فرض `admin` / `1234` را بعد از دیپلوی فوراً عوض کنید.
