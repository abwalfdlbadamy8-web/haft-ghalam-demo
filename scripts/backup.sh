#!/usr/bin/env bash
# پشتیبان‌گیری از داده‌های هفت قلم
# crontab پیشنهادی:  0 3 * * * /var/www/haft-ghalam/scripts/backup.sh >> /var/log/haft-ghalam-backup.log 2>&1
set -euo pipefail
APP_DIR="${APP_DIR:-$(cd "$(dirname "$0")/.." && pwd)}"
STAMP="$(date +%Y-%m-%d-%H%M)"
DEST="${BACKUP_DEST:-$APP_DIR/server/data/backups}"
mkdir -p "$DEST"

cp "$APP_DIR/server/data/db.json" "$DEST/db-$STAMP.json"
tar -czf "$DEST/uploads-$STAMP.tar.gz" -C "$APP_DIR/server" uploads 2>/dev/null || true
# نگه‌داشتن ۳۰ نسخهٔ آخر
ls -1t "$DEST"/db-*.json 2>/dev/null | tail -n +31 | xargs -r rm -f
ls -1t "$DEST"/uploads-*.tar.gz 2>/dev/null | tail -n +8 | xargs -r rm -f
echo "$(date -Is) backup ok → $DEST/db-$STAMP.json"
