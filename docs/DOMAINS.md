# فعال‌سازی دامنه‌ها — haftqalamcosmetics.com و haftqalamcosmetics.ir

راهنمای کامل و مرحله‌به‌مرحله. کد پروژه از قبل برای این دو دامنه آماده شده است؛
فقط سه کار بیرونی می‌ماند: **خرید دامنه**، **تنظیم DNS**، **گرفتن SSL**.

---

## ۰) وضعیت فعلی (بررسی‌شده در ۱۴۰۵/۱۰/۰۶)

| دامنه | نتیجهٔ استعلام | معنی |
|---|---|---|
| `haftqalamcosmetics.ir` | RDAP رسمی Verisign → **۴۰۴** | **آزاد است** و می‌توانید ثبتش کنید |
| `haftqalamcosmetics.com` | از سرورهای بیرون ایران قابل استعلام نبود (IRNIC دسترسی را محدود می‌کند) | باید در `nic.ir` یا پنل یک نمایندگی چک شود |

> ❗ من نمی‌توانم دامنه را به نام شما ثبت کنم (نیاز به حساب کاربری، پرداخت و مدارک هویتی خودتان دارد).
> کاری که کردم: کل پروژه را برای این دو دامنه پیکربندی کردم + اسکریپت و پیکربندی آمادهٔ نصب.

---

## ۱) خرید دامنه

### الف) `.com` — آسان، بدون مدارک
| ثبت‌کننده | هزینهٔ تقریبی سالانه | نکته |
|---|---|---|
| **Cloudflare Registrar** (پیشنهاد) | ~۱۰–۱۱ دلار (به‌قیمت تمام‌شده) | نیاز به کارت بین‌المللی؛ DNS و SSL رایگان و سریع |
| **Porkbun** | ~۱۰–۱۲ دلار | رابط ساده، whois حریم‌خصوصی رایگان |
| **Namecheap** | ~۱۱–۱۵ دلار | گزینه‌های زیاد، تخفیف سال اول |
| **ایران‌سرور / پارس‌پک** | ~۴۰۰–۷۰۰ هزار تومان | پرداخت ریالی، مناسب اگر کارت بین‌المللی ندارید |

مراحل: جستجوی نام → افزودن به سبد → ساخت حساب → **تأیید ایمیل** (ICANN) → پرداخت.
> ⚠️ ایمیل تأیید را حتماً کلیک کنید، وگرنه دامنه بعد از ۱۵ روز معلق می‌شود.

### ب) `.ir` — نیاز به مدارک ایرانی
1. سراغ یکی از **نمایندگی‌های رسمی ایرنیک** بروید (ایران‌سرور، پارس‌پک، میهن‌وب‌هاست، نت‌افراز، آسامن، …)
   یا مستقیم از `nic.ir` (بخش ثبت دامنه).
2. مدارک: **کد ملی** (شخص حقیقی) یا **شناسهٔ ملی + اساسنامه** (شخص حقوقی)، شمارهٔ تماس، ایمیل، آدرس.
3. هزینه: معمولاً **۱۵۰–۴۰۰ هزار تومان در سال**.
4. تمدید: هر سال؛ اگر تمدید نشود دامنه آزاد می‌شود (grace period کوتاه است).
5. برای فعال شدن، دامنه باید **نیم‌سرور (Nameserver)** داشته باشد — یا نیم‌سرورهای میزبان ایرانی،
   یا (در بیشتر نمایندگی‌ها) نیم‌سرورهای خارجی مثل Cloudflare. اگر نمایندگی اجبار کرد، همان نیم‌سرورهایش را بزنید.

> 💡 **نکتهٔ مهم دربارهٔ انتخاب `.com` به‌عنوان دامنهٔ اصلی:**
> انتخاب `.com` از نظر برند و سئو کاملاً درست است. فقط بدانید برای **اینماد** و **درگاه پرداخت مستقیم ایرانی**
> معمولاً سایت باید روی **میزبان ایرانی** یا دامنهٔ `.ir` باشد. دو راه دارید:
> ۱) فعلاً `.com` اصلی بماند و پرداخت را «کارت‌به‌کارت / پرداخت در محل» بگذارید؛
> ۲) بعداً `.ir` را اصلی کنید (فقط `SITE_URL` و بلوک‌های Nginx را جابه‌جا می‌کنیم — ۵ دقیقه کار).
> در هر دو حالت، دامنهٔ دوم به‌طور خودکار به اصلی ریدایرکت می‌شود.

---

## ۲) تنظیم DNS (مهم‌ترین مرحله)

در پنل دامنه (Cloudflare یا پنل ثبت‌کننده) این رکوردها را برای **هر دو دامنه** بسازید:

| Type | Name | Value | TTL |
|---|---|---|---|
| `A` | `@` | **IP سرور شما** | Auto / ۳۰۰ |
| `A` | `www` | **IP سرور شما** | Auto / ۳۰۰ |
| `A` | `@` | همان IP (برای `.com` هم تکرار) | Auto |
| `A` | `www` | همان IP (برای `.com` هم تکرار) | Auto |

اگر از **Cloudflare** استفاده می‌کنید:
- ابر نارنجی (Proxy) را **روشن** بگذارید → CDN + SSL رایگان + پنهان‌شدن IP.
- در بخش SSL/TLS حالت را روی **Full (strict)** بگذارید.
- در بخش Rules یک **Redirect Rule** بسازید: `hostname = haftqalamcosmetics.ir` → `https://haftqalamcosmetics.com/$1` (301).

پس از ذخیره، در ترمینال چک کنید:

```bash
dig +short haftqalamcosmetics.com
dig +short www.haftqalamcosmetics.com
dig +short haftqalamcosmetics.ir
dig +short www.haftqalamcosmetics.ir
# هر چهار خط باید IP سرور را نشان دهند
```

پخش شدن DNS: معمولاً **۵ تا ۶۰ دقیقه** (حداکثر ۲۴ ساعت).

---

## ۳) نصب روی سرور (یک فرمان)

```bash
cd /var/www/haft-ghalam        # یا هر مسیری که پروژه را گذاشته‌اید
sudo bash scripts/setup-domains.sh
```

این اسکریپت خودش:
1. `nginx` و `certbot` را نصب می‌کند،
2. **DNS چهار نام** را چک می‌کند و اگر جایی اشتباه بود، دقیقاً می‌گوید چه رکوردی کم است،
3. پیکربندی Nginx را می‌نویسد (فاز HTTP)،
4. گواهی SSL رایگان برای **هر چهار نام** می‌گیرد،
5. پیکربندی نهایی را فعال می‌کند: `https://haftqalamcosmetics.com` + هدایت `www` و `.com` به آن،
6. در پایان هر چهار آدرس را تست می‌کند و کد وضعیت را نشان می‌دهد.

بعد از آن، در `.env`:

```env
SITE_URL=https://haftqalamcosmetics.com
```

و ری‌استارت:

```bash
systemctl restart haft-ghalam
```

### یا نصب دستی (بدون اسکریپت)

```bash
sudo apt install -y nginx certbot python3-certbot-nginx
sudo cp deploy/nginx.conf.example /etc/nginx/sites-available/haft-ghalam
sudo ln -s /etc/nginx/sites-available/haft-ghalam /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d haftqalamcosmetics.com -d www.haftqalamcosmetics.com \
             -d haftqalamcosmetics.ir -d www.haftqalamcosmetics.ir
```

> در پیکربندی نمونه، مسیرهای `/api/` با `^~` محافظت شده‌اند تا قواعد مسدودسازی فایل‌ها، API را نبندد.

---

## ۴) چه چیزی در کد تغییر کرد (انجام‌شده)

| مورد | وضعیت |
|---|---|
| `SITE_URL` و تولید `sitemap.xml` / `robots.txt` با دامنهٔ جدید | ✅ |
| `sitemap.xml` و `robots.txt` استاتیک (۲۳ آدرس) با دامنهٔ جدید | ✅ |
| تگ **canonical** + **Open Graph** + **Twitter Card** روی همهٔ صفحات | ✅ |
| تصویر اشتراک‌گذاری `assets/img/brand/og-cover.png` (۱۲۰۰×۶۳۰) | ✅ |
| canonical پویا برای صفحهٔ محصول (`?id=`) و مقالهٔ وبلاگ (`blog/<slug>`) | ✅ |
| **هدایت ۳۰۱ در خود سرور**: `.ir` و `www` → `.com` (وقتی پشت Nginx نیستید) | ✅ |
| بلوک‌های Nginx برای هر چهار نام + HSTS + gzip + کش + بلاک فایل‌های حساس | ✅ |
| اسکریپت خودکار `scripts/setup-domains.sh` (DNS check + SSL + تست) | ✅ |
| ایمیل پیش‌فرض: `info@haftqalamcosmetics.com` | ✅ |
| `noindex` روی `admin`, `cart`, `login`, `404` | ✅ |

---

## ۵) بعد از آنلاین شدن — چک‌لیست سئو

- [ ] `https://haftqalamcosmetics.com/api/health` → `{"ok":true,...}`
- [ ] `https://haftqalamcosmetics.com/sitemap.xml` → ۲۳ آدرس با دامنهٔ `.ir`
- [ ] `https://haftqalamcosmetics.com/robots.txt` → خط `Sitemap:` درست
- [ ] `http://haftqalamcosmetics.ir/shop.html` → هدایت ۳۰۱ به نسخهٔ `.ir`
- [ ] **Google Search Console**: هر دو دامنه را اضافه کنید (`.ir` به‌صورت «پیشوند URL»، `.com` هم اضافه و درخواست حذف/انتقال بدهید)
- [ ] sitemap را در Search Console ثبت کنید
- [ ] **Bing Webmaster** هم ثبت کنید (ساده و مفید)
- [ ] در پنل → سئو → اتصال ابزارها: شناسهٔ GA4 و کد تأیید گوگل
- [ ] تست سرعت: PageSpeed Insights روی دامنهٔ اصلی

### ایمیل روی دامنه (اختیاری ولی توصیه‌شده)
- **Cloudflare Email Routing**: رایگان، `info@haftqalamcosmetics.com` را به جیمیل شما فوروارد می‌کند.
- یا Zoho Mail (پلن رایگان برای یک دامنه).
- برای ارسال ایمیل تراکنشی، SPF/DKIM/DMARC را ست کنید تا به اسپم نرود:
  ```
  TXT  @   v=spf1 include:_spf.mailprovider.com ~all
  TXT  _dmarc   v=DMARC1; p=quarantine; rua=mailto:info@haftqalamcosmetics.com
  ```

---

## ۶) عیب‌یابی سریع

| نشانه | علت | راه‌حل |
|---|---|---|
| `DNS_PROBE_FINISHED_NXDOMAIN` | رکورد A ساخته نشده یا پخش نشده | `dig` بزنید، TTL را کم کنید، صبر کنید |
| `ERR_TOO_MANY_REDIRECTS` | Cloudflare روی حالت Full + ریدایرکت Nginx هم‌زمان، یا حلقهٔ http→https | SSL را Full (strict) کنید؛ ریدایرکت را فقط در یک لایه بگذارید |
| `SSL_ERROR`/`NET::ERR_CERT_AUTHORITY_INVALID` | گواهی برای دامنهٔ دیگر صادر شده | `sudo certbot certificates` و دوباره `setup-domains.sh` |
| certbot رد می‌شود | DNS هنوز به IP اشاره نمی‌کند یا پورت ۸۰ بسته است | `curl http://<domain>/.well-known/acme-challenge/test` را چک کنید |
| سایت باز می‌شود ولی «حالت نمایشی» است | Node روی سرور اجرا نیست و فقط فایل‌ها سرو می‌شوند | `systemctl status haft-ghalam` |
| ۵۰۲ Bad Gateway | Nginx به پورت ۸۰۸۰ وصل نمی‌شود | `ss -lntp \| grep 8080` و لاگ `journalctl -u haft-ghalam -n 50` |
| فونت/تصویر لود نمی‌شود | بلاک شدن `.woff2` در Nginx | `nginx -t`، بلوک استاتیک را چک کنید |

---

## ۷) سه چیزی که برای تمام‌کردن لازم دارم

1. **IP سرور** (یا: «سرور ندارم» تا راهنمای میزبانی بدهم)
2. **ثبت‌کنندهٔ دامنه** (Cloudflare / Namecheap / ایران‌سرور / …) تا رکوردها را دقیق بگویم
3. ~~انتخاب دامنهٔ اصلی~~ → **تصمیم گرفته شد: `.com` اصلی است و `.ir` به آن ریدایرکت می‌شود.**

با داشتن این سه مورد، پیکربندی نهایی را دقیقاً برای محیط شما تنظیم می‌کنم.
