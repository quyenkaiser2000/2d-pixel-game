# Đưa server game lên Fly.io (dữ liệu trên Supabase)

- Server: `scripts/serve.mjs` (trang game + API tài khoản) chạy trên Fly.io, vùng Tokyo.
- Dữ liệu người chơi: Postgres của Supabase, schema `game` (không mở qua REST API).
- Không có `DATABASE_URL` thì server tự dùng SQLite như cũ (để chạy trên máy).

## 1. Lấy chuỗi kết nối Supabase

Supabase → project **2d-pixel-game-tutien** → nút **Connect** (trên cùng) → tab **Connection string** → chọn **Session pooler** → copy.
Thay `[YOUR-PASSWORD]` bằng mật khẩu database (nếu quên: Project Settings → Database → Reset database password).
Đừng dán chuỗi này vào chat hay commit lên git.

## 2. Deploy lần đầu

Áp dụng các [migration trong Supabase](../supabase/migrations/) theo thứ tự tên tệp trước khi chạy `fly deploy`.

```powershell
iwr https://fly.io/install.ps1 -useb | iex      # cài flyctl, rồi mở lại PowerShell
fly auth login
fly launch --copy-config --no-deploy             # đặt tên app; hỏi Postgres/Redis thì chọn No
fly secrets set DATABASE_URL="<chuỗi Session pooler>"
fly deploy
```

Mở `https://<tên-app>.fly.dev`.

## 3. (Tuỳ chọn) Chép tài khoản đang có trên máy sang Supabase

```powershell
npm install
$env:DATABASE_URL="<chuỗi Session pooler>"
node scripts/migrate-to-supabase.mjs
```

## Các lần sau

Sau `git pull`, áp dụng các migration còn thiếu trong Supabase trước khi chạy `fly deploy`. [Migration tạo hình nhân vật](../supabase/migrations/20261204040000_character_appearances.sql) lưu tên nhân vật, lựa chọn nam hoặc nữ và ngoại trang đang mặc. SQLite tạo bảng này khi khởi động server.

## Chi phí

- Fly: 1 máy shared-cpu-1x 256 MB, tự dừng khi không ai chơi, tự bật khi có người vào.
- Supabase: gói Free.
