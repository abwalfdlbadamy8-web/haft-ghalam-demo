# وضعیت دیپلوی — به‌روزرسانی ۱۴۰۵/۱۰/۰۷

| بخش | وضعیت | آدرس |
|---|---|---|
| ریپوی کد اصلی (خصوصی) | ✅ آپلود شد | https://github.com/abwalfdlbadamy8-web/haft-ghalam |
| پیش‌نمایش آنلاین (Pages، عمومی، نمایشی) | ✅ فعال | https://abwalfdlbadamy8-web.github.io/haft-ghalam-demo/ |
| مخزن گیت محلی | ✅ کامیت‌شده | — |
| تست‌ها | ✅ ۲۲/۲۲ (API) + صفحات ۲۰۰ + ۴۰۴ واقعی | — |
| GitHub Actions (CI) | ⏳ منتظر scope `workflow` | محتوا: `.ci-templates/ci.yml` |
| Render (بک‌اند واقعی) | ⏳ منتظر Render API Key | `render.yaml` آماده است |
| دامنه | ⏳ منتظر خرید + DNS | `haftqalamcosmetics.com` |

## پیش‌نمایش Pages چیست و چه نیست

- ✅ کل سایت + پنل ۳۱ بخش (ورود `admin` / `1234`) + وبلاگ + ۴۰۴
- ❌ داده روی سرور ذخیره نمی‌شود (localStorage) — سفارش واقعی ثبت نمی‌شود
- برای فروشگاه واقعی: Render (یا لیارا) با دیسک پایدار

## فعال‌سازی CI (یک کلیک)

https://github.com/abwalfdlbadamy8-web/haft-ghalam/new/main?filename=.github/workflows/ci.yml
→ محتوای `.ci-templates/ci.yml` را پیست کنید.
(یا توکنی با تیک `workflow` بدهید تا خودکار آپلود شود.)

## Render

```bash
RENDER_API_KEY=rnd_xxx GH_REPO=https://github.com/abwalfdlbadamy8-web/haft-ghalam \
  bash scripts/deploy-render.sh
```

## حذف پیش‌نمایش عمومی (در صورت نیاز)

https://github.com/abwalfdlbadamy8-web/haft-ghalam-demo/settings → Delete this repository
