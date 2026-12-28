#!/usr/bin/env bash
# نصب هفت قلم روی سرور لینوکس (Ubuntu/Debian) به‌عنوان سرویس systemd
# اجرا با کاربر root یا sudo:  sudo bash scripts/install-service.sh
set -euo pipefail

APP_DIR="${APP_DIR:-/var/www/haft-ghalam}"
SERVICE="haft-ghalam"
NODE_BIN="$(command -v node || true)"

if [ -z "$NODE_BIN" ]; then
  echo "→ نصب Node.js 20 ..."
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  apt-get install -y nodejs
  NODE_BIN="$(command -v node)"
fi

echo "→ ساخت پوشهٔ برنامه در $APP_DIR"
mkdir -p "$APP_DIR"
cp -r ./* "$APP_DIR"/ 2>/dev/null || true
mkdir -p "$APP_DIR/server/uploads" "$APP_DIR/server/data"

if [ ! -f "$APP_DIR/.env" ]; then
  cp "$APP_DIR/.env.example" "$APP_DIR/.env"
  SECRET="$("$NODE_BIN" -e 'console.log(require("crypto").randomBytes(48).toString("hex"))')"
  sed -i "s|^JWT_SECRET=.*|JWT_SECRET=$SECRET|" "$APP_DIR/.env"
  echo "   فایل .env ساخته شد — SITE_URL را ویرایش کنید."
fi

echo "→ ساخت سرویس systemd"
cat > /etc/systemd/system/$SERVICE.service <<UNIT
[Unit]
Description=Haft Ghalam shop
After=network.target

[Service]
Type=simple
WorkingDirectory=$APP_DIR
EnvironmentFile=$APP_DIR/.env
ExecStart=$NODE_BIN $APP_DIR/server/index.js
Restart=always
RestartSec=3
User=www-data
Group=www-data
Environment=NODE_ENV=production TZ=Asia/Tehran

[Install]
WantedBy=multi-user.target
UNIT

chown -R www-data:www-data "$APP_DIR/server" || true
systemctl daemon-reload
systemctl enable --now $SERVICE
sleep 1
systemctl --no-pager --lines=5 status $SERVICE || true
echo "✅ نصب شد. تست: curl -s http://127.0.0.1:8080/api/health"
