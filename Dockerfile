# هفت قلم — ایمیج سبک بدون وابستگی (بدون npm install)
FROM node:20-alpine

RUN apk add --no-cache tini tzdata && \
    cp /usr/share/zoneinfo/Asia/Tehran /etc/localtime && echo "Asia/Tehran" > /etc/timezone

WORKDIR /app
COPY . .

ENV NODE_ENV=production PORT=8080 DATA_DIR=/data UPLOAD_DIR=/app/server/uploads
RUN mkdir -p /data /app/server/uploads && chown -R node:node /data /app

USER node
EXPOSE 8080
VOLUME ["/data"]
HEALTHCHECK --interval=30s --timeout=4s --start-period=10s \
  CMD wget -qO- http://127.0.0.1:8080/api/health || exit 1

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "server/index.js"]
