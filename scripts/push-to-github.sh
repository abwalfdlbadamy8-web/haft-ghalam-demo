#!/usr/bin/env bash
# ============================================================================
#  ساخت ریپوی گیت‌هاب و آپلود پروژه — یک فرمان
#
#  استفاده:
#     GH_TOKEN=ghp_xxxxxxxx  GH_USER=username  bash scripts/push-to-github.sh
#     (نام ریپو پیش‌فرض: haft-ghalam  — با GH_REPO=... عوض می‌شود)
#
#  ساخت توکن (۲ دقیقه):
#     https://github.com/settings/tokens/new  →  Scope: «repo» (یا Fine-grained:
#     فقط دسترسی Contents + Administration روی همین ریپو)  →  مدت کوتاه بدهید.
#  امنیت: بعد از اتمام کار، توکن را Revoke کنید.
# ============================================================================
set -euo pipefail

TOKEN="${GH_TOKEN:-${GITHUB_TOKEN:-}}"
USER="${GH_USER:-${GITHUB_USER:-}}"
REPO="${GH_REPO:-haft-ghalam}"
BRANCH="main"
PRIVATE="${GH_PRIVATE:-true}"

c_ok=$'\e[32m'; c_warn=$'\e[33m'; c_err=$'\e[31m'; c_off=$'\e[0m'
say(){ printf "%s==>%s %s\n" "$c_ok" "$c_off" "$*"; }
warn(){ printf "%s!!%s %s\n" "$c_warn" "$c_off" "$*"; }
die(){ printf "%s×%s %s\n" "$c_err" "$c_off" "$*"; exit 1; }

[[ -n "$TOKEN" ]] || die "توکن گیت‌هاب لازم است:  GH_TOKEN=ghp_... bash scripts/push-to-github.sh"
command -v git >/dev/null || die "git نصب نیست."

# اگر نام کاربری داده نشده، از API می‌خوانیم
if [[ -z "$USER" ]]; then
  say "خواندن نام کاربری از توکن…"
  USER="$(curl -fsS -H "Authorization: Bearer $TOKEN" -H "Accept: application/vnd.github+json" \
          https://api.github.com/user | sed -n 's/.*"login"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' | head -1)"
  [[ -n "$USER" ]] || die "توکن معتبر نیست (نام کاربری خوانده نشد)."
fi
say "کاربر: $USER · ریپو: $REPO"

cd "$(dirname "$0")/.."

# ---------------------------------------------------------------- ۱) گیت محلی
if [[ ! -d .git ]]; then
  say "ساخت مخزن گیت محلی…"
  git init -q -b "$BRANCH"
  git config user.name  "${GIT_NAME:-Haft Ghalam}"
  git config user.email "${GIT_EMAIL:-dev@haftqalamcosmetics.com}"
fi

if ! git rev-parse HEAD >/dev/null 2>&1; then
  say "ثبت اولین کامیت…"
  git add -A
  git commit -q -m "هفت قلم v2.3 — فروشگاه + پنل ۳۱ بخش + سرور Node.js" || warn "چیزی برای کامیت نبود."
fi
git branch -M "$BRANCH" 2>/dev/null || true

# ---------------------------------------------------------------- ۲) ساخت ریپو
say "ساخت ریپو در گیت‌هاب (اگر نباشد)…"
payload=$(printf '{"name":"%s","private":%s,"description":"هفت قلم — فروشگاه لوازم آرایشی و بهداشتی (سایت + پنل مدیریت + سرور Node.js)","auto_init":false}' \
          "$REPO" "$PRIVATE")
http=$(curl -sS -o /tmp/gh_create.json -w '%{http_code}' \
  -X POST https://api.github.com/user/repos \
  -H "Authorization: Bearer $TOKEN" -H "Accept: application/vnd.github+json" \
  -d "$payload" || echo 000)

case "$http" in
  201) say "ریپو ساخته شد: https://github.com/$USER/$REPO" ;;
  422) warn "ریپو از قبل وجود دارد — ادامه می‌دهیم (push روی همان)." ;;
  *)   warn "ساخت ریپو با کد $http پاسخ داد:"; cat /tmp/gh_create.json 2>/dev/null | head -5
       warn "اگر ریپو دستی ساخته‌اید، همین‌جا ادامه می‌دهیم." ;;
esac

# ---------------------------------------------------------------- ۳) push
say "ارسال کد…"
REMOTE_URL="https://x-access-token:${TOKEN}@github.com/${USER}/${REPO}.git"
git remote remove origin 2>/dev/null || true
git remote add origin "$REMOTE_URL"
git push -q -u origin "$BRANCH" --force
# توکن را از remote پاک می‌کنیم (امنیت)
git remote set-url origin "https://github.com/${USER}/${REPO}.git"

say "انجام شد ✅"
echo "   ریپو:   https://github.com/$USER/$REPO"
echo "   Actions: https://github.com/$USER/$REPO/actions   ${c_off}(تست‌ها خودکار اجرا می‌شوند)${c_off}"
echo
echo "   قدم بعدی — دیپلوی روی Render:"
echo "     RENDER_API_KEY=rnd_xxx GH_REPO=https://github.com/$USER/$REPO bash scripts/deploy-render.sh"
echo "   یا از پنل: Render → New → Blueprint → انتخاب همین ریپو (فایل render.yaml آماده است)."
