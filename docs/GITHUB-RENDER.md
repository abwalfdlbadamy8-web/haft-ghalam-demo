# گیت‌هاب + Render — دیپلوی خودکار (بدون سرور)

هدف: کد روی GitHub باشد، Render به‌طور خودکار از همان کد بالا بیاید، و با هر `git push`
نسخهٔ جدید منتشر شود. دامنه: `haftqalamcosmetics.com` (دامنهٔ دوم `.ir` ریدایرکت).

همهٔ فایل‌های لازم از قبل ساخته شده‌اند:

| فایل | کار |
|---|---|
| `.github/workflows/ci.yml` | با هر push: بررسی سینتکس، **۲۲ تست API**، تست ۲۰۰ شدن مسیرها و ۴۰۴ |
| `render.yaml` | تعریف سرویس Render + دیسک پایدار `/data` + متغیرها (Blueprint) |
| `Procfile` | فرمان اجرا برای پلتفرم‌های مبتنی بر Heroku/Render |
| `scripts/push-to-github.sh` | ساخت ریپو + push با یک فرمان |
| `scripts/deploy-render.sh` | ساخت سرویس + دیسک + دامنه‌ها روی Render با API |
| `.gitignore` / `.gitattributes` | جلوگیری از آپلود داده‌های حساس (db.json، .secret، uploads) |

> ✅ مخزن گیت محلی **از قبل ساخته و کامیت شده** است (۱۲۵ فایل، بدون هیچ فایل حساس).
> تست شد: `git clone` پروژه → سرور بالا می‌آید → ۲۲/۲۲ تست API موفق.

---

## راه ۱ — با توکن (من انجام می‌دهم / شما یک فرمان می‌زنید)

### گام ۱: توکن گیت‌هاب (۲ دقیقه)
1. برو به <https://github.com/settings/tokens/new>
2. Note: `haft-ghalam-deploy` · Expiration: **۷ روز**
3. Scope: تیک **`repo`** (اگر Fine-grained می‌خواهید: فقط *Contents: Read and write* + *Administration: Read and write*)
4. **Generate token** → توکن `ghp_...` را کپی کن.

### گام ۲: push
```bash
cd haft-ghalam
GH_TOKEN=ghp_xxxxxxxx  bash scripts/push-to-github.sh
```
این اسکریپت:
- اگر ریپو نباشد می‌سازد (`haft-ghalam`، خصوصی)
- همهٔ فایل‌ها را push می‌کند
- توکن را از remote پاک می‌کند (امنیت)
- آدرس Actions را نشان می‌دهد

> اگر می‌خواهی من این کار را انجام دهم، توکن را در چت بفرست (کوتاه‌مدت، فقط scope `repo`).
> بعد از اتمام، حتماً **Revoke** کن: <https://github.com/settings/tokens>

### گام ۳: Render
```bash
RENDER_API_KEY=rnd_xxxxxxxx  GH_REPO=https://github.com/USER/haft-ghalam \
  bash scripts/deploy-render.sh
```
کلید را از <https://dashboard.render.com/u/settings#api-keys> بگیر (Create API Key).
اسکریپت: سرویس می‌سازد، دیسک ۱ گیگ روی `/data` وصل می‌کند، `SRC` و `JWT_SECRET` را ست می‌کند،
و سه دامنه را اضافه می‌کند. اگر بخشی با خطا مواجه شد، همان بخش را برای کلیک دستی چاپ می‌کند.

---

## راه ۲ — بدون توکن (کلیک‌های پنل، ۵ دقیقه)

1. **ساخت ریپو**: <https://github.com/new> → نام `haft-ghalam` → Private → Create.
2. **آپلود کد** (پوشهٔ `haft-ghalam` که `.git` دارد):
   ```bash
   cd haft-ghalam
   git remote add origin https://github.com/USERNAME/haft-ghalam.git
   git push -u origin main
   ```
   (اگر رمز خواست: از توکن به‌عنوان password استفاده کن.)
3. **Render → New → Blueprint** → Connect GitHub → انتخاب ریپو → **Apply**.
   فایل `render.yaml` خودش سرویس، دیسک و متغیرها را می‌سازد.
4. اگر Blueprint را نمی‌خواهی: **New → Web Service** → ریپو → Runtime: **Node**
   · Build: `echo no build` · Start: `node server/index.js` · Plan: **Starter**
   · Health Check Path: `/api/health`
   · Environment: `SITE_URL=https://haftqalamcosmetics.com` · `NODE_ENV=production`
   · **Disks → Add Disk**: Name `hg-data` · Mount Path `/data` · Size 1 GB
   · (اختیاری) `DATA_DIR=/data` و `UPLOAD_DIR=/data/uploads`
5. **Custom Domains**: `haftqalamcosmetics.com` + `www` + `haftqalamcosmetics.ir`.

---

## DNS — دقیقاً چه رکوردی؟

Render در صفحهٔ **Custom Domains** برای هر دامنه رکورد لازم را نشان می‌دهد. معمولاً:

| Type | Name | Value | دامنه |
|---|---|---|---|
| `A` (یا `ALIAS`/`ANAME` اگر پشتیبانی شد) | `@` | IP نمایش‌داده‌شده در Render | `.com` |
| `CNAME` | `www` | `haft-ghalam.onrender.com` | `.com` |
| `CNAME` | `@` | `haft-ghalam.onrender.com` | `.ir` (اگر A ندارید) |

- روی **Cloudflare**: ابر نارنجی روشن، SSL = **Full (strict)**.
- **`.ir` → `.com`**: در Cloudflare یک **Redirect Rule** بساز (301) یا در پنل ثبت‌کنندهٔ `.ir`
  گزینهٔ Forwarding/Redirect به `https://haftqalamcosmetics.com`.
  (خود سرور هم اگر دامنهٔ دیگری ببیند، ۳۰۱ می‌دهد — لایهٔ دوم اطمینان.)
- گواهی SSL در Render خودکار صادر می‌شود (بعد از تأیید DNS، ۵–۳۰ دقیقه).

---

## بعد از انتشار — چک‌لیست

- [ ] `https://haftqalamcosmetics.com/api/health` → `{"ok":true,...,"version":"2.3.0"}`
- [ ] `https://haftqalamcosmetics.com/admin.html` → `admin` / `1234` → **رمز را عوض کن**
- [ ] یک محصول را ویرایش کن → صفحه را ببند و باز کن → تغییر مانده باشد (یعنی دیسک `/data` وصل است)
- [ ] `https://haftqalamcosmetics.ir` → ریدایرکت ۳۰۱ به `.com`
- [ ] `/sitemap.xml` → ۲۳ آدرس با دامنهٔ `.com`
- [ ] GitHub → **Actions** → جوب سبز (CI)
- [ ] Render → **Auto-Deploy** روشن (با هر push منتشر می‌شود)
- [ ] پشتیبان: پنل → منوی سیستم → خروجی JSON (نسخه‌ای در گوگل‌درایو)

---

## هزینه و نکات

| مورد | هزینه |
|---|---|
| GitHub (ریپوی خصوصی + Actions) | رایگان |
| Render Starter + Disk 1GB | ~۷ دلار در ماه |
| Render Free | رایگان، ولی **بدون دیسک** → داده با هر ری‌استارت پاک می‌شود و بعد از ۱۵ دقیقه بی‌کاری می‌خوابد |
| دامنهٔ `.com` | ~۱۰–۱۵ دلار در سال |

- اگر فعلاً فقط می‌خواهی سایت دیده شود: پلن **Free** بگذار (حالت نمایشی) و بعداً به Starter + Disk ارتقا بده.
- اگر پرداخت ایرانی/اینماد می‌خواهی: Render سرور خارجی است؛ در آن حالت میزبان ایرانی (لیارا) بهتر است.
- رمز پیش‌فرض `admin/1234` را **قبل از** عمومی‌کردن دامنه عوض کن.

---

## عیب‌یابی

| مشکل | علت | راه‌حل |
|---|---|---|
| Deploy failed: `Cannot find module` | فایل‌ها commit نشده‌اند | `git status` و `git add -A && git commit && git push` |
| سایت بالا می‌آید ولی داده‌ها پاک می‌شوند | دیسک وصل نیست | Render → Disks → mount `/data` + env `DATA_DIR=/data` |
| ۵۰۲ / crash در لاگ | پورت اشتباه | Render خودش `PORT` را می‌دهد؛ کد آن را می‌خواند — لاگ را ببین |
| دامنه تأیید نمی‌شود | رکورد DNS اشتباه | Render → Custom Domains → دکمهٔ Verify + مقایسهٔ رکورد |
| ورود پنل کار نمی‌کند | رمز عوض شده / دادهٔ قدیمی | خروجی JSON بگیر، یا `db.json` را از پشتیبان برگردان |
