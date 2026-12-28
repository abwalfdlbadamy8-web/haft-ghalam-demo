# هفت قلم — راهنمای آماده‌سازی و راه‌اندازی

این پروژه در دو حالت کار می‌کند:

| حالت | چه چیزی لازم است | چه چیزی کار می‌کند |
|---|---|---|
| **استاتیک (نمایشی)** | فقط آپلود فایل‌ها روی هر هاست | کل سایت + پنل مدیریت، اما داده‌ها در مرورگر (`localStorage`) ذخیره می‌شود |
| **سرور (واقعی)** ✅ | Node.js 18+ روی سرور | سایت + پنل + **ذخیره‌سازی واقعی روی سرور**، ورود با توکن، ثبت سفارش واقعی، آپلود تصویر، sitemap/robots پویا |

نسخهٔ فعلی **بدون هیچ وابستگی بیرونی** است: `npm install` لازم ندارد.

---

## ۱) اجرا در ۳۰ ثانیه (روی سیستم خودتان)

```bash
cd haft-ghalam
cp .env.example .env          # اختیاری برای اجرای محلی
node server/index.js
```

سپس:

- سایت: <http://localhost:8080>
- پنل: <http://localhost:8080/admin.html> — `admin` / `1234`
- سلامت سرور: <http://localhost:8080/api/health>

برای تست خودکار API:

```bash
node server/test/api-test.js     # ۲۲ تست: ورود، سفارش، آپلود، امنیت، sitemap
```

---

## ۲) استقرار

سه مسیر آماده است — یکی را انتخاب کنید:

| مسیر | مناسب | راهنما |
|---|---|---|
| 🐙 **GitHub + Render** (بدون سرور) | هیچ سروری ندارید | [docs/GITHUB-RENDER.md](docs/GITHUB-RENDER.md) |
| ☁️ **لیارا** (ایرانی، پرداخت ریالی) | می‌خواهید ریالی پرداخت کنید | [docs/HOSTING.md](docs/HOSTING.md) |
| 🖥️ **VPS** (systemd/PM2/Docker) | سرور اختصاصی دارید | ادامهٔ همین بخش |

### استقرار روی VPS (systemd — توصیه‌شده)

### الف) نصب یک‌مرحله‌ای با systemd

```bash
# روی سرور اوبونتو/دبیان
sudo apt update && sudo apt install -y unzip
unzip haft-ghalam-full-project.zip -d /tmp/hg
cd /tmp/hg/haft-ghalam
sudo bash scripts/install-service.sh
```

اسکریپت این کارها را انجام می‌دهد: نصب Node 20 (اگر نبود)، کپی پروژه به `/var/www/haft-ghalam`،
ساخت `.env` با `JWT_SECRET` تصادفی، و ساخت سرویس `haft-ghalam` که با بوت سرور بالا می‌آید.

بررسی:

```bash
systemctl status haft-ghalam
curl -s http://127.0.0.1:8080/api/health
journalctl -u haft-ghalam -n 30 --no-pager
```

### ب) با PM2

```bash
npm i -g pm2
pm2 start ecosystem.config.cjs
pm2 save && pm2 startup
```

### ج) با Docker

```bash
docker compose up -d --build
docker compose logs -f
```

داده‌ها در volume می‌مانند: `./server/data` (دیتابیس) و `./server/uploads` (تصاویر).

---

## ۳) دامنه و SSL (haftqalamcosmetics.com + haftqalamcosmetics.ir)

پروژه از قبل برای این دو دامنه پیکربندی شده است: `sitemap`/`robots`، تگ canonical و Open Graph،
هدایت `.com` و `www` به `https://haftqalamcosmetics.com`، و پیکربندی آمادهٔ Nginx.

```bash
# ۱) در پنل هر دو دامنه، رکورد A برای @ و www به IP سرور بدهید
# ۲) سپس روی سرور:
sudo bash scripts/setup-domains.sh      # DNS check + Nginx + SSL برای هر ۴ نام + تست
```

یا دستی:

```bash
sudo apt install -y nginx certbot python3-certbot-nginx
sudo cp deploy/nginx.conf.example /etc/nginx/sites-available/haft-ghalam
sudo ln -s /etc/nginx/sites-available/haft-ghalam /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d haftqalamcosmetics.com -d www.haftqalamcosmetics.com \
             -d haftqalamcosmetics.ir -d www.haftqalamcosmetics.ir
```

سپس در `.env`:

```env
SITE_URL=https://haftqalamcosmetics.com
```

> دامنهٔ اصلی **`.com`** است و `.ir` به آن ریدایرکت می‌شود (در `.env`، `SITE_URL` همین را تنظیم می‌کند).
> راهنمای کامل (خرید دامنه، DNS، ردایرکت‌ها، Search Console، ایمیل دامنه، عیب‌یابی):
> **[docs/DOMAINS.md](docs/DOMAINS.md)**

## ۴) پیکربندی `.env`

| کلید | توضیح |
|---|---|
| `PORT` / `HOST` | پورت و آدرس گوش‌دادن (پیش‌فرض `8080` / `0.0.0.0`) |
| `SITE_URL` | آدرس عمومی سایت، برای `sitemap.xml`، `robots.txt` و لینک‌های مطلق |
| `JWT_SECRET` | کلید امضای توکن ورود — **حتماً تغییر دهید**: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `TOKEN_TTL_HOURS` | مدت اعتبار ورود (پیش‌فرض ۱۲ ساعت) |
| `DATA_DIR` | مسیر فایل داده (پیش‌فرض `server/data`) |
| `UPLOAD_DIR` | مسیر تصاویر آپلودی (پیش‌فرض `server/uploads`) |
| `MAX_BODY_MB` / `MAX_UPLOAD_MB` | سقف حجم درخواست و تصویر |
| `ZARINPAL_MERCHANT_ID` | مرچنت درگاه (برای مرحلهٔ پرداخت) |
| `KAVENEGAR_API_KEY` | کلید پیامک (برای اطلاع‌رسانی) |

---

## ۵) کارهای ضروری بعد از نصب (چک‌لیست)

1. **رمز پیش‌فرض را عوض کنید** — پنل → کاربران پنل → `admin` → تغییر رمز.
2. کاربران `anbar` و `operator` را با رمز جدید بسازید یا غیرفعال کنید.
3. `.env` را با `JWT_SECRET` و `SITE_URL` کامل کنید.
4. نام/تلفن/آدرس فروشگاه را در پنل → صفحات/تنظیمات اصلاح کنید.
5. تصاویر واقعی محصولات را جایگزین کنید (فعلاً تصویر جایگزین SVG است).
6. زمان‌بندی پشتیبان روزانه:
   ```bash
   crontab -e
   0 3 * * * /var/www/haft-ghalam/scripts/backup.sh >> /var/log/haft-ghalam-backup.log 2>&1
   ```
7. `sitemap.xml` را در Google Search Console ثبت کنید.
8. در پنل → سئو → اتصال ابزارها، شناسهٔ GA4 و کد تأیید گوگل را وارد کنید.

---

## ۶) پشتیبان‌گیری و بازیابی

```bash
# پشتیبان دستی
bash scripts/backup.sh
# یا از داخل پنل: منوی سیستم → خروجی داده‌ها (JSON)

# بازیابی
systemctl stop haft-ghalam
cp server/data/backups/db-2026-01-01-030000.json server/data/db.json
systemctl start haft-ghalam
```

سرور روزانه یک نسخهٔ خودکار می‌سازد و ۱۴ نسخهٔ آخر را نگه می‌دارد
(`server/data/backups/`). بازیابی از پنل هم ممکن است: منوی سیستم → بازیابی داده‌ها.

---

## ۷) اتصال درگاه پرداخت (زرین‌پال)

در نسخهٔ فعلی سفارش با وضعیت «در انتظار پرداخت» ثبت می‌شود و موجودی کم می‌شود.
برای پرداخت آنلاین واقعی، در `server/index.js` بعد از ساخت سفارش این فراخوانی را اضافه کنید:

```js
// 1) درخواست پرداخت
const z = await fetch("https://api.zarinpal.com/pg/v4/payment/request.json", {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    merchant_id: process.env.ZARINPAL_MERCHANT_ID,
    amount: total * 10,                       // ریال
    description: `سفارش ${code} — هفت قلم`,
    callback_url: `${process.env.SITE_URL}/api/payment/verify`
  })
}).then(r => r.json());
// 2) بازگرداندن کاربر به درگاه
return json(res, 201, { ok: true, order: {...}, paymentUrl: `https://www.zarinpal.com/pg/StartPay/${z.data.authority}` });
```

و مسیر `GET /api/payment/verify` را برای تأیید تراکنش و تغییر `payment.status` به `paid` اضافه کنید.
(سندباکس: `https://sandbox.zarinpal.com/pg/v4/payment/request.json`)

---

## ۸) وضعیت پیامک

مسیر «سبدهای رها شده» و «پیامک و اعلان‌ها» در حال حاضر پیام را در فهرست اعلان‌ها ثبت می‌کنند.
برای ارسال واقعی، در `server/index.js` یک مسیر `POST /api/sms/send` اضافه کنید:

```js
const r = await fetch(`https://api.kavenegar.com/v1/${process.env.KAVENEGAR_API_KEY}/sms/send.json`, {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({ receptor: phone, sender: process.env.KAVENEGAR_SENDER, message: text })
});
```

---

## ۹) آپلود تصویر محصول

```bash
curl -X POST http://localhost:8080/api/uploads \
  -H "Authorization: Bearer <TOKEN>" -H "Content-Type: application/json" \
  -d '{"data":"data:image/png;base64,....."}'
# → {"ok":true,"url":"/uploads/1712345-ab12cd.png"}
```

فایل در `server/uploads/` ذخیره و از `/uploads/...` سرو می‌شود؛ در پنل، فیلد تصویر محصول را با این آدرس پر کنید.

---

## ۱۰) امنیت — چه چیزهایی پیاده شده

- ورود با **توکن JWT (HS256)** + کوکی `HttpOnly` + انقضای قابل تنظیم
- رمزها با **scrypt + salt** (نه متن ساده) و هرگز در API برنمی‌گردند
- محدودیت نرخ: ورود ۱۲ تلاش/۱۰ دقیقه، سفارش ۳۰/۱۰ دقیقه، دیدگاه ۱۰/ساعت (بر اساس IP)
- مسدودسازی دسترسی وب به `server/`, `.env`, `db.json`, فایل‌های مخفی و جلوگیری از path traversal
- هدرهای امنیتی: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`
- سقف حجم بدنه و آپلود؛ اعتبارسنجی ورودی‌ها؛ محاسبهٔ **قیمت و تخفیف در سرور** (نه در مرورگر)
- لاگ درخواست‌ها و رخدادهای امنیتی در `server/data/app.log`
- پشتیبان خودکار و نگه‌داری نسخه‌های قبلی

**باقی‌مانده (توصیه):** فعال‌سازی HTTPS اجباری در Nginx، افزودن CAPTCHA به فرم دیدگاه،
۲FA برای مدیر، و مهاجرت دادهٔ JSON به PostgreSQL/MySQL در صورت رشد زیاد.

---

## ۱۱) ساختار پروژه

```
haft-ghalam/
├── index.html shop.html product.html cart.html login.html
├── blog.html 404.html admin.html brand-kit.html
├── manifest.webmanifest  sw.js  robots.txt  sitemap.xml
├── assets/
│   ├── css/style.css  admin.css
│   ├── js/{config,data,cart,layout,main,api-boot}.js
│   ├── js/admin/{db,ui,modules-shop,modules-growth,modules-seo,app}.js
│   ├── fonts/  img/brand/
├── server/
│   ├── index.js            ← سرور و API (بدون وابستگی)
│   ├── lib/{store,auth}.js ← داده و احراز هویت
│   ├── data/{seed.json,db.json,backups/}
│   ├── uploads/
│   └── test/api-test.js
├── scripts/{install-service.sh,backup.sh}
├── deploy/nginx.conf.example
├── Dockerfile  docker-compose.yml  ecosystem.config.cjs  .env.example
├── docs/ADMIN-GUIDE.md
└── tools/build_single.py   ← ساخت نسخهٔ تک‌فایل آفلاین
```

---

## ۱۲) محدودیت‌های شناخته‌شده

| مورد | وضعیت |
|---|---|
| ذخیره‌سازی | فایل JSON با نوشتن اتمی؛ برای فروشگاه کوچک/متوسط کافی است. برای چند سرور همزمان → PostgreSQL |
| تصاویر محصول | جایگزین SVG؛ آپلود واقعی از طریق `/api/uploads` آماده است |
| درگاه پرداخت | سفارش ثبت می‌شود، اما انتقال به درگاه نیاز به مرچنت شما دارد (بخش ۷) |
| پیامک/ایمیل | مسیر ارسال آماده نیست؛ نیاز به کلید سرویس (بخش ۸) |
| پنل مدیریت | کاملاً کاربردی؛ فقط بخش‌های «کمپین/وفاداری» داده‌محور و بدون اثر خودکار روی قیمت‌ها هستند |
