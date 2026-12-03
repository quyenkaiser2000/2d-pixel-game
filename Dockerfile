# Server game (trang tĩnh + API tài khoản + SQLite) chạy trên Fly.io
FROM node:22-slim
WORKDIR /app
COPY package.json ./
COPY index.html ./
COPY scripts ./scripts
COPY src ./src
COPY assets ./assets
ENV HOST=0.0.0.0 \
    PORT=8080 \
    GAME_DB_FILE=/data/game.sqlite \
    GAME_DATA_FILE=/data/accounts.json \
    NODE_ENV=production
EXPOSE 8080
CMD ["node", "scripts/serve.mjs"]
