#!/usr/bin/env bash
# ============================================================================
#  هفت قلم — فعال‌سازی دامنه‌ها روی سرور (Nginx + SSL + ریدایرکت)
#  دامنهٔ اصلی: haftqalamcosmetics.com   ·   دامنهٔ دوم: haftqalamcosmetics.ir
#
#  پیش‌نیاز: رکوردهای DNS هر چهار نام به IP همین سرور اشاره کنند.
#  اجرا:  sudo bash scripts/setup-domains.sh
# ============================================================================
set -euo pipefail

MAIN_DOMAIN="haftqalamcosmetics.com"
ALT_DOMAIN="haftqalamcosmetics.ir"
APP_DIR="${APP_DIR:-/var/www/haft-ghalam}"
EMAIL="${SSL_EMAIL:-admin@${MAIN_DOMAIN}}"
NODE_PORT="${PORT:-8080}"

c_ok=$'\e[32m'; c_warn=$'\e[33m'; c_err=$'\e[31m'; c_dim=$'\e[2m'; c_off=$'\e[0m'
say(){ printf "%s==>%s %s\n" "$c_ok" "$c_off" "$*"; }
warn(){ printf "%s!!%s %s\n" "$c_warn" "$c_off" "$*"; }
die(){ printf "%s×%s %s\n" "$c_err" "$c_off" "$*"; exit 1; }

[[ $EUID -eq 0 ]] || die "این اسکریپت را با sudo اجرا کنید."

# ---------------------------------------------------------------- ۱) ابزارها
say "بررسی و نصب پیش‌نیازها (nginx, certbot, dnsutils)…"
if command -v apt-get >/dev/null; then
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -qq
  apt-get install -y -qq nginx certbot python3-certbot-nginx dnsutils curl >/dev/null
elif command -v dnf >/dev/null; then
  dnf install -y -q nginx certbot python3-certbot-nginx bind-utils curl >/dev/null
else
  warn "مدیر بستهٔ ناشناخته — اطمینان دهید nginx و certbot نصب هستند."
fi
systemctl enable --now nginx >/dev/null 2>&1 || true

# ---------------------------------------------------------------- ۲) DNS
say "بررسی DNS برای چهار نام…"
SERVER_IP="$(curl -fsS --max-time 10 https://api.ipify.org || echo "")"
[[ -n "$SERVER_IP" ]] || die "IP عمومی سرور مشخص نشد (اینترنت سرور را بررسی کنید)."
echo "   ${c_dim}IP این سرور: $SERVER_IP${c_off}"

missing=0
for h in "$MAIN_DOMAIN" "www.$MAIN_DOMAIN" "$ALT_DOMAIN" "www.$ALT_DOMAIN"; do
  ip="$(dig +short A "$h" @1.1.1.1 | tail -n1)"
  if [[ "$ip" == "$SERVER_IP" ]]; then
    printf "   %s✓%s %-32s → %s\n" "$c_ok" "$c_off" "$h" "$ip"
  else
    printf "   %s×%s %-32s → %s\n" "$c_err" "$c_off" "$h" "${ip:-ثبت نشده}"
    missing=1
  fi
done

if [[ $missing -eq 1 ]]; then
  warn "برخی نام‌ها به این سرور اشاره نمی‌کنند."
  echo "   رکوردهای لازم در پنل دامنه (هر دو دامنه):"
  echo "     A     @      $SERVER_IP"
  echo "     A     www    $SERVER_IP"
  echo "   بعد از ذخیره، تا ۱۵ دقیقه صبر کنید و دوباره اجرا کنید."
  read -r -p "ادامه بدهیم؟ (y/N) " a; [[ "$a" =~ ^[yY]$ ]] || exit 1
fi

# ---------------------------------------------------------------- ۳) Nginx
say "نصب پیکربندی Nginx…"
mkdir -p /var/www/certbot
[[ -d "$APP_DIR" ]] || warn "پوشهٔ برنامه در $APP_DIR نیست (این اسکریپت فقط Nginx/SSL را می‌سازد)."

SRC_CONF="$(cd "$(dirname "$0")/.." && pwd)/deploy/nginx.conf.example"
[[ -f "$SRC_CONF" ]] || die "فایل deploy/nginx.conf.example پیدا نشد."
sed -e "s|/var/www/haft-ghalam|$APP_DIR|g" -e "s|127.0.0.1:8080|127.0.0.1:$NODE_PORT|g" \
    "$SRC_CONF" > /etc/nginx/sites-available/haft-ghalam

# مرحلهٔ اول: فقط بلوک HTTP (چون هنوز گواهی نداریم) — با یک فایل موقت
say "فاز ۱: راه‌اندازی HTTP برای گرفتن گواهی…"
cat > /etc/nginx/sites-available/haft-ghalam-bootstrap <<EOF
server {
    listen 80;
    listen [::]:80;
    server_name $MAIN_DOMAIN www.$MAIN_DOMAIN $ALT_DOMAIN www.$ALT_DOMAIN;
    root /var/www/certbot;
    location /.well-known/acme-challenge/ { default_type "text/plain"; try_files \$uri =404; }
    location / { proxy_pass http://127.0.0.1:$NODE_PORT; proxy_set_header Host \$host; }
}
EOF
rm -f /etc/nginx/sites-enabled/haft-ghalam
ln -sf /etc/nginx/sites-available/haft-ghalam-bootstrap /etc/nginx/sites-enabled/haft-ghalam
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

# ---------------------------------------------------------------- ۴) گواهی SSL
say "فاز ۲: گرفتن گواهی Let's Encrypt برای هر چهار نام…"
CERT_LIVE="/etc/letsencrypt/live/$MAIN_DOMAIN"
if [[ -d "$CERT_LIVE" ]]; then
  warn "گواهی از قبل وجود دارد — فقط تمدید بررسی می‌شود."
else
  certbot certonly --webroot -w /var/www/certbot \
    -d "$MAIN_DOMAIN" -d "www.$MAIN_DOMAIN" -d "$ALT_DOMAIN" -d "www.$ALT_DOMAIN" \
    --email "$EMAIL" --agree-tos --no-eff-email --non-interactive \
    || die "certbot ناموفق بود (اغلب: DNS هنوز کامل پخش نشده). بعداً دوباره اجرا کنید."
fi

# ---------------------------------------------------------------- ۵) پیکربندی نهایی
say "فاز ۳: فعال‌سازی پیکربندی نهایی (HTTPS + ریدایرکت‌ها)…"
rm -f /etc/nginx/sites-enabled/haft-ghalam
ln -sf /etc/nginx/sites-available/haft-ghalam /etc/nginx/sites-enabled/haft-ghalam
nginx -t && systemctl reload nginx

# تمدید خودکار
systemctl enable --now certbot.timer >/dev/null 2>&1 || true

# ---------------------------------------------------------------- ۶) تست
say "تست نهایی…"
for u in "https://$MAIN_DOMAIN/" "https://$MAIN_DOMAIN/api/health" "https://$ALT_DOMAIN/" "https://www.$MAIN_DOMAIN/"; do
  code="$(curl -o /dev/null -s -w '%{http_code}' -L --max-time 15 "$u" || echo 000)"
  loc="$(curl -o /dev/null -s -w '%{redirect_url}' --max-time 15 "$u" || true)"
  printf "   %-38s %s %s\n" "$u" "$code" "${loc:+→ $loc}"
done

echo
say "تمام شد ✅"
echo "   سایت: https://$MAIN_DOMAIN"
echo "   پنل : https://$MAIN_DOMAIN/admin.html"
echo "   .com به‌طور خودکار به .ir هدایت می‌شود (۳۰۱)."
echo
echo "${c_dim}گام‌های بعدی: در .env مقدار SITE_URL=https://$MAIN_DOMAIN را بگذارید و سرویس Node را ری‌استارت کنید:${c_off}"
echo "   systemctl restart haft-ghalam"
