# وضعیت دیپلوی — هفت قلم ۲٫۴

| بخش | وضعیت | آدرس |
|---|---|---|
| 🌐 پیش‌نمایش زنده (عمومی، نمایشی) | ✅ فعال | https://abwalfdlbadamy8-web.github.io/haft-ghalam-demo/ |
| 🛠️ پنل در پیش‌نمایش | ✅ ۳۱ بخش | …/admin.html — `admin` / `1234` |
| 📦 ریپوی خصوصی (کد کامل) | ✅ آپلود شد | https://github.com/abwalfdlbadamy8-web/haft-ghalam |
| 📦 ریپوی عمومی (با دکمهٔ Deploy) | ✅ کامل + `render.yaml` | https://github.com/abwalfdlbadamy8-web/haft-ghalam-demo |
| 🚀 Render (بک‌اند واقعی با دیسک) | ⏳ یک کلیک باقی است | https://dashboard.render.com/blueprint/new?repo=https://github.com/abwalfdlbadamy8-web/haft-ghalam-demo |
| ⚙️ GitHub Actions (CI) | ⏳ نیاز به scope `workflow` | محتوا: `.ci-templates/ci.yml` |
| 🌍 دامنهٔ haftqalamcosmetics.com | ⏳ منتظر خرید + DNS | — |
| 🧪 تست‌ها | ✅ ۲۲/۲۲ API · صفحات ۲۰۰ · ۴۰۴ واقعی · ۰ خطای JS | — |

## نسخهٔ ۲٫۴ — چه چیزی اصلاح شد
اگر پوشهٔ داده قابل نوشتن نباشد (مثلاً پلن رایگان Render بدون دیسک)، سرور قبلاً با
`EACCES: mkdir /data/uploads` **کرش می‌کرد**. حالا:
- به پوشهٔ موقت سیستم برمی‌گردد و هشدار می‌دهد
- سرور بالا می‌آید، محصولات از seed داخلی می‌آیند و ورود مدیر کار می‌کند
- برای دادهٔ پایدار: دیسک روی `/data` (پلن Starter) یا میزبان با دیسک (لیارا)

## دکمهٔ Deploy to Render چه می‌کند
1. سرویس Node (start: `node server/index.js`، health: `/api/health`)
2. دیسک ۱GB روی `/data`
3. متغیرها: `SITE_URL`, `NODE_ENV`, `DATA_DIR`, `UPLOAD_DIR`, `JWT_SECRET` (تصادفی)
4. بعد از آن: Custom Domains → `.com`, `www`, `.ir` + رکوردهای DNS

## بدون کارت بین‌المللی
در `render.yaml` مقدار `plan: starter` → `plan: free` و بلوک `disk:` را حذف کنید
(سایت بالا می‌آید اما داده پایدار نیست) — یا مسیر ایرانی: `docs/HOSTING.md` → لیارا.
