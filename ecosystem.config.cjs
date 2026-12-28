/* اجرای هفت قلم با PM2:  pm2 start ecosystem.config.cjs */
module.exports = {
  apps: [{
    name: "haft-ghalam",
    script: "server/index.js",
    cwd: __dirname,
    instances: 1,               // داده در فایل JSON است؛ یک نمونه کافی است
    exec_mode: "fork",
    autorestart: true,
    max_memory_restart: "300M",
    env: { NODE_ENV: "production", PORT: 8080, TZ: "Asia/Tehran" },
    out_file: "server/data/pm2-out.log",
    error_file: "server/data/pm2-err.log",
    time: true
  }]
};
