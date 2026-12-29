# رکوردهای DNS — هفت قلم

دامنهٔ اصلی: **haftqalamcosmetics.com** · دامنهٔ دوم: **haftqalamcosmetics.ir** (ریدایرکت ۳۰۱ به `.com`)

> مقدارها را در پنل **DNS** همان جایی که دامنه را خریدید وارد کنید
> (Porkbun: Domain → DNS Records · Cloudflare: DNS → Records · ایران‌سرور: پنل → دامنه‌ها → DNS).

---

## حالت ۱ — همین امروز سایت روی دامنه بیاید (GitHub Pages، نمایشی)

اگر عجله دارید و می‌خواهید تا آماده‌شدن Render، دامنه به سایت وصل باشد:

| Type | Name / Host | Value | TTL |
|---|---|---|---|
| `A` | `@` (یا خالی) | `185.199.108.153` | 300 / Auto |
| `A` | `@` | `185.199.109.153` | 300 |
| `A` | `@` | `185.199.110.153` | 300 |
| `A` | `@` | `185.199.111.153` | 300 |
| `CNAME` | `www` | `abwalfdlbadamy8-web.github.io` | 300 |

بعد از پخش DNS (۵–۳۰ دقیقه) به من بگویید تا در تنظیمات ریپو `Custom domain` را روی
`haftqalamcosmetics.com` بگذارم و **Enforce HTTPS** را روشن کنم.

> ⚠️ در این حالت سایت **نمایشی** است (داده در مرورگر). برای سفارش واقعی → حالت ۲.

---

## حالت ۲ — حالت نهایی و واقعی (Render)

**ترتیب کار مهم است:** اول روی Render دیپلوی کنید، بعد در Render → Settings → **Custom Domains**
دامنه‌ها را اضافه کنید. Render برای هر دامنه **مقدار دقیق** را نشان می‌دهد؛ همان را وارد کنید.
الگوی معمول:

| Type | Name / Host | Value | برای |
|---|---|---|---|
| `A` | `@` | `<IP-که-Render-می‌دهد>` | `haftqalamcosmetics.com` |
| `CNAME` | `www` | `haft-ghalam.onrender.com` | `www.haftqalamcosmetics.com` |
| `A` | `@` | همان IP بالا | `haftqalamcosmetics.ir` |
| `CNAME` | `www` | `haft-ghalam.onrender.com` | `www.haftqalamcosmetics.ir` |

- اگر ثبت‌کننده‌ات `ALIAS` / `ANAME` / `CNAME flattening` دارد، برای ریشه از آن استفاده کن (بهتر از A).
- `@` یعنی «ریشهٔ دامنه». در بعضی پنل‌ها باید خالی بگذاری یا نام کامل دامنه را بنویسی.
- ریدایرکت `.ir` → `.com` را **خودِ سرور** انجام می‌دهد (۳۰۱)؛ لازم نیست پنل ثبت‌کننده تنظیم شود.

---

## تنظیمات Cloudflare (اگر دامنه را آنجا آوردی)

| تنظیم | مقدار |
|---|---|
| Proxy (ابر نارنجی) هنگام دریافت گواهی Render | **خاموش (DNS only)** تا Render گواهی بگیرد |
| بعد از صدور گواهی | می‌توانی روشن کنی — ولی SSL = **Full (strict)** |
| SSL/TLS mode | **Full (strict)** (هرگز Flexible → حلقهٔ ریدایرکت می‌دهد) |
| Always Use HTTPS | روشن |
| Redirect Rule برای `.ir` | `hostname = haftqalamcosmetics.ir` → `https://haftqalamcosmetics.com/$1` (301) — اختیاری، چون سرور هم انجام می‌دهد |

---

## تست بعد از ثبت

```bash
# باید IP/آدرس درست را نشان دهد
dig +short haftqalamcosmetics.com
dig +short www.haftqalamcosmetics.com
dig +short haftqalamcosmetics.ir

# در ویندوز:
nslookup haftqalamcosmetics.com
```

- https://dnschecker.org — پخش شدن جهانی را ببین
- https://www.whatsmydns.net — جایگزین
- گواهی: https://www.ssllabs.com/ssltest/analyze.html?d=haftqalamcosmetics.com

---

## اشتباهات رایج

| اشتباه | نتیجه | درست |
|---|---|---|
| نوشتن `haftqalamcosmetics.com` در فیلد Name به‌جای `@` | رکورد `haftqalamcosmetics.com.haftqalamcosmetics.com` ساخته می‌شود | `@` یا خالی |
| فراموش کردن `www` | `www` باز نمی‌شود | رکورد CNAME برای `www` |
| TTL خیلی بالا (۲۴ ساعت) هنگام مهاجرت | تغییرات دیر اعمال می‌شود | الان `300` بگذار، بعداً زیاد کن |
| Cloudflare روی Flexible | `ERR_TOO_MANY_REDIRECTS` | Full (strict) |
| رکورد AAAA قدیمی | بعضی کاربران به IPv6 اشتباه می‌روند | رکورد AAAA بی‌مورد را حذف کن |
| دو رکورد A مختلف برای ریشه | ترافیک نصف‌نصف و خطای تصادفی | فقط یک هدف (یا یک IP یا ALIAS) |

---

## ایمیل روی دامنه (اختیاری، رایگان)

با **Cloudflare Email Routing** (یا Zoho) می‌توانی `info@haftqalamcosmetics.com` داشته باشی:

| Type | Name | Value |
|---|---|---|
| `MX` | `@` | `route1.mx.cloudflare.net` (اولویت ۱۰) |
| `MX` | `@` | `route2.mx.cloudflare.net` (اولویت ۲۰) |
| `MX` | `@` | `route3.mx.cloudflare.net` (اولویت ۳۰) |
| `TXT` | `@` | `v=spf1 include:_spf.mx.cloudflare.net ~all` |
| `TXT` | `_dmarc` | `v=DMARC1; p=none; rua=mailto:info@haftqalamcosmetics.com` |

> این رکوردها فقط برای **دریافت** ایمیل‌اند؛ برای ارسال (خبرنامه/سفارش) به سرویس تراکنشی جدا نیاز است.

---

## خلاصهٔ ۳ خطی

1. دامنه را بخر → در پنل DNS دو رکورد بزن: `A @` و `CNAME www`
2. مقدار را از Render (حالت نهایی) یا از جدول Pages (حالت سریع) بردار
3. ۵–۳۰ دقیقه صبر کن؛ `.ir` را هم به همان مقصد بده — ریدایرکت به `.com` خودکار است
