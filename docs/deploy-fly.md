# Đưa server game lên Fly.io

Server = `scripts/serve.mjs` (trang game + API tài khoản + SQLite). Database nằm trên ổ đĩa `/data` của Fly nên không mất khi deploy lại.

## Lần đầu

```bash
# 1. Cài flyctl (Windows PowerShell)
iwr https://fly.io/install.ps1 -useb | iex
# macOS / Linux:  curl -L https://fly.io/install.sh | sh

# 2. Đăng nhập
fly auth login

# 3. Tạo app từ fly.toml có sẵn (không deploy ngay). Chọn tên app khi được hỏi.
fly launch --copy-config --no-deploy

# 4. Tạo ổ đĩa 1 GB ở Singapore cho database
fly volumes create game_data --region sin --size 1

# 5. Deploy
fly deploy
```

Xong mở `https://<tên-app>.fly.dev`.

## Các lần sau

```bash
git pull
fly deploy
```

## Chi phí (gói Free, chưa gắn thẻ = 1 USD dùng thử)

- 1 máy shared-cpu-1x 256 MB + ổ 1 GB.
- `auto_stop_machines` bật: không ai chơi thì máy tự dừng, có người vào thì tự bật lại sau vài giây — tiết kiệm credit.
- Xem mức dùng: `fly dashboard` → Billing.
