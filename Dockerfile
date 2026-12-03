# Server game (trang tĩnh + API tài khoản, dữ liệu trên Supabase) chạy trên Fly.io
FROM node:22-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY index.html ./
COPY scripts ./scripts
COPY src ./src
COPY assets ./assets
ENV HOST=0.0.0.0 \
    PORT=8080 \
    NODE_ENV=production
# DATABASE_URL (Supabase) được Fly truyền vào từ "fly secrets", không nằm trong image.
EXPOSE 8080
CMD ["node", "scripts/serve.mjs"]
