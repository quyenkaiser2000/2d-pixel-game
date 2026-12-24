# Server game (trang tĩnh + API tài khoản, dữ liệu trên Supabase). Railway dựng game bằng file này.
# Bước 1: gói code và CSS vào dist/. Vite chỉ có ở bước này, không vào image cuối.
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html vite.config.js ./
COPY src ./src
RUN npm run build

# Bước 2: image chạy server.
FROM node:22-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY index.html ./
COPY scripts ./scripts
COPY src ./src
COPY assets ./assets
COPY --from=build /app/dist ./dist
ENV HOST=0.0.0.0 \
    PORT=8080 \
    NODE_ENV=production
# PORT ở trên chỉ là mặc định, Railway tự đặt lại. DATABASE_URL (Supabase) đặt trong mục Variables
# của Railway, không nằm trong image. NODE_ENV=production thì server dùng bản đã gói trong dist/.
EXPOSE 8080
CMD ["node", "scripts/serve.mjs"]
