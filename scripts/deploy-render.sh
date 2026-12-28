#!/usr/bin/env bash
# ============================================================================
#  استقرار روی Render.com با API — یک فرمان
#
#  استفاده:
#     RENDER_API_KEY=rnd_xxxxxxxx  GH_REPO=https://github.com/USER/haft-ghalam \
#       bash scripts/deploy-render.sh
#
#  ساخت کلید API (۱ دقیقه):
#     https://dashboard.render.com/u/settings#api-keys  →  Create API Key
#  امنیت: بعد از اتمام، کلید را Revoke کنید.
#
#  اگر هر مرحله با خطا روبه‌رو شد، اسکریپت متوقف نمی‌شود و در پایان
#  «مسیر دستی» همان مرحله را چاپ می‌کند.
# ============================================================================
set -uo pipefail

KEY="${RENDER_API_KEY:-}"
REPO="${GH_REPO:-}"
NAME="${RENDER_NAME:-haft-ghalam}"
REGION="${RENDER_REGION:-frankfurt}"
PLAN="${RENDER_PLAN:-starter}"
BRANCH="${RENDER_BRANCH:-main}"
SITE="${SITE_URL:-https://haftqalamcosmetics.com}"
DISK_GB="${RENDER_DISK_GB:-1}"

API="https://api.render.com/v1"
c_ok=$'\e[32m'; c_warn=$'\e[33m'; c_err=$'\e[31m'; c_off=$'\e[0m'
say(){ printf "%s==>%s %s\n" "$c_ok" "$c_off" "$*"; }
warn(){ printf "%s!!%s %s\n" "$c_warn" "$c_off" "$*"; }
die(){ printf "%s×%s %s\n" "$c_err" "$c_off" "$*"; exit 1; }

[[ -n "$KEY" ]] || die "کلید API رندر لازم است:  RENDER_API_KEY=rnd_... bash scripts/deploy-render.sh"
[[ -n "$REPO" ]] || die "آدرس ریپو لازم است:  GH_REPO=https://github.com/USER/haft-ghalam bash scripts/deploy-render.sh"
command -v curl >/dev/null || die "curl لازم است."
command -v python3 >/dev/null || die "python3 لازم است (برای خواندن JSON)."

jqget(){ python3 -c "import sys,json;d=json.load(sys.stdin);
k='$1'.split('.')
for p in k:
    d = d[int(p)] if p.isdigit() else d.get(p)
v=d if not isinstance(d,(dict,list)) else json.dumps(d,ensure_ascii=False)
print(v if v is not None else '')" 2>/dev/null; }

FAILED=()

# ---------------------------------------------------------------- ۰) بررسی کلید
say "بررسی کلید API…"
code=$(curl -sS -o /tmp/r_owners.json -w '%{http_code}' -H "Authorization: Bearer $KEY" "$API/owners")
if [[ "$code" != "200" ]]; then
  head -c 300 /tmp/r_owners.json; echo
  die "کلید معتبر نیست (کد $code)."
fi
OWNER_ID="$(cat /tmp/r_owners.json | jqget '0.owner.id')"
[[ -n "$OWNER_ID" ]] || OWNER_ID="$(cat /tmp/r_owners.json | jqget '0.ownerId')"
say "مالک حساب: $OWNER_ID"

# ------------------------------------------------- ۱) آیا سرویس از قبل هست؟
SERVICE_ID=""
code=$(curl -sS -o /tmp/r_svc.json -w '%{http_code}' -H "Authorization: Bearer $KEY" "$API/services?limit=100")
if [[ "$code" == "200" ]]; then
  SERVICE_ID="$(python3 - "$NAME" <<'PY'
import sys, json
name = sys.argv[1]
try:
    data = json.load(open('/tmp/r_svc.json'))
except Exception:
    data = []
for item in data:
    svc = item.get('service', item)
    if svc.get('name') == name:
        print(svc.get('id', '')); break
PY
)"
fi

# ---------------------------------------------------------------- ۲) ساخت سرویس
if [[ -n "$SERVICE_ID" ]]; then
  say "سرویس «$NAME» از قبل وجود دارد: $SERVICE_ID (فقط تنظیمات به‌روز می‌شود)"
else
  say "ساخت سرویس وب روی Render…"
  cat > /tmp/r_payload.json <<JSON
{
  "type": "web_service",
  "name": "$NAME",
  "ownerId": "$OWNER_ID",
  "repo": "$REPO",
  "branch": "$BRANCH",
  "autoDeploy": "yes",
  "envVars": [
    { "key": "NODE_ENV", "value": "production" },
    { "key": "SITE_URL", "value": "$SITE" },
    { "key": "DATA_DIR", "value": "/data" },
    { "key": "UPLOAD_DIR", "value": "/data/uploads" },
    { "key": "JWT_SECRET", "generateValue": true }
  ],
  "serviceDetails": {
    "env": "node",
    "plan": "$PLAN",
    "region": "$REGION",
    "healthCheckPath": "/api/health",
    "envSpecificDetails": {
      "buildCommand": "echo \"no build step needed\"",
      "startCommand": "node server/index.js"
    },
    "disk": { "name": "${NAME}-data", "mountPath": "/data", "sizeGB": $DISK_GB }
  }
}
JSON
  code=$(curl -sS -o /tmp/r_new.json -w '%{http_code}' -X POST "$API/services" \
         -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" \
         --data @/tmp/r_payload.json)
  if [[ "$code" == "201" || "$code" == "200" ]]; then
    SERVICE_ID="$(cat /tmp/r_new.json | jqget 'service.id')"
    [[ -n "$SERVICE_ID" ]] || SERVICE_ID="$(cat /tmp/r_new.json | jqget 'id')"
    say "سرویس ساخته شد: $SERVICE_ID"
  else
    warn "ساخت سرویس با کد $code پاسخ داد:"; head -c 400 /tmp/r_new.json; echo
    FAILED+=("ساخت سرویس")
  fi
fi

# ---------------------------------------------------------------- ۳) دیسک پایدار
if [[ -n "$SERVICE_ID" ]]; then
  say "اطمینان از دیسک پایدار (mount: /data)…"
  code=$(curl -sS -o /tmp/r_disks.json -w '%{http_code}' -H "Authorization: Bearer $KEY" "$API/disks?serviceId=$SERVICE_ID")
  has_disk=0
  if [[ "$code" == "200" ]]; then
    has_disk="$(python3 - <<'PY'
import json
try:
    d = json.load(open('/tmp/r_disks.json'))
except Exception:
    d = []
print(1 if d else 0)
PY
)"
  fi
  if [[ "$has_disk" == "1" ]]; then
    say "دیسک از قبل هست."
  else
    cat > /tmp/r_disk.json <<JSON
{ "name": "${NAME}-data", "mountPath": "/data", "sizeGB": $DISK_GB, "ownerId": "$OWNER_ID", "serviceId": "$SERVICE_ID" }
JSON
    code=$(curl -sS -o /tmp/r_diskout.json -w '%{http_code}' -X POST "$API/disks" \
           -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" --data @/tmp/r_disk.json)
    if [[ "$code" == "201" || "$code" == "200" ]]; then say "دیسک ساخته شد."
    else warn "ساخت دیسک با کد $code — از پنل: Settings → Disks (mount path: /data)"; FAILED+=("دیسک"); fi
  fi
fi

# ---------------------------------------------------------------- ۴) دامنه‌ها
if [[ -n "$SERVICE_ID" ]]; then
  for d in "haftqalamcosmetics.com" "www.haftqalamcosmetics.com" "haftqalamcosmetics.ir"; do
    say "افزودن دامنهٔ $d…"
    code=$(curl -sS -o /tmp/r_dom.json -w '%{http_code}' -X POST "$API/services/$SERVICE_ID/custom-domains" \
           -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" \
           -d "{\"name\":\"$d\"}")
    if [[ "$code" == "201" || "$code" == "200" ]]; then
      say "  ✓ افزوده شد"
    elif [[ "$code" == "409" ]]; then
      say "  از قبل هست"
    else
      warn "  کد $code — از پنل: Settings → Custom Domains → $d"
      FAILED+=("دامنه $d")
    fi
  done
fi

# ---------------------------------------------------------------- ۵) جمع‌بندی
echo
if [[ -n "$SERVICE_ID" ]]; then
  say "سرویس: https://dashboard.render.com/web/$SERVICE_ID"
  say "آدرس موقت: https://${NAME}.onrender.com   (health: /api/health)"
fi
if [[ ${#FAILED[@]} -gt 0 ]]; then
  echo
  warn "این بخش‌ها دستی انجام شوند (کلیک‌های پنل Render):"
  for f in "${FAILED[@]}"; do echo "   • $f"; done
fi
echo
echo "── مرحلهٔ DNS (در پنل دامنه، DNS هر دو دامنه) ──"
echo "   Render در صفحهٔ Custom Domains دقیقاً می‌گوید کدام رکورد لازم است؛ معمولاً:"
echo "     A      @      <IP نمایش‌داده‌شده در Render>        (برای ریشه یا ALIAS/ANAME)"
echo "     CNAME  www    ${NAME}.onrender.com"
echo "   برای دامنهٔ .ir هم همان رکوردها، یا ریدایرکت ۳۰۱ به https://haftqalamcosmetics.com"
echo
echo "── بررسی نهایی ──"
echo "   curl -s $SITE/api/health"
echo "   https://$SITE.admin.html   → ورود admin / 1234 → رمز را عوض کنید"
