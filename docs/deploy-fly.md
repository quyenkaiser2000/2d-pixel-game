# Đưa server game lên Fly.io (dữ liệu trên Supabase)

- Server: `scripts/serve.mjs` (trang game + API tài khoản) chạy trên Fly.io, vùng Singapore (sin).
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

## Truyền âm và kiểm duyệt

Áp dụng [bảng xã hội](../supabase/migrations/20261216090000_social.sql) rồi [bảng kiểm duyệt](../supabase/migrations/20261217090000_chat_tools.sql) trên Supabase trước khi cập nhật server. SQLite tự tạo bảng khi khởi động.

Biến môi trường `GAME_CHAT_MODERATORS` nhận danh sách ID tài khoản quản trị cách nhau bằng dấu phẩy. Tra đúng `game.accounts.id` trong cơ sở dữ liệu của môi trường đang chạy. Khi biến trống, người chơi vẫn gửi được báo cáo nhưng không ai có quyền xử lý. Khởi động lại máy chủ sau khi thay đổi quyền.

- Người chơi nhấn cờ cạnh tin nhận được và chọn lý do. Máy chủ lưu riêng tin bị báo cáo, mã người báo và kết quả xử lý. Giới hạn 10 báo cáo mỗi giờ cho mỗi tài khoản.
- Quản trị viên vào **Truyền âm → Bộ lọc → Kiểm duyệt**. Chọn bỏ qua, khóa gửi ở mọi kênh trong 1 giờ hoặc 24 giờ, hoặc mở khóa sớm. Quản trị viên khác phải xử lý báo cáo về chính bạn.
- Lịch sử lưu tối đa 60 tin thế giới kèm thông báo và 60 tin riêng gần nhất cho mỗi tài khoản, kể cả tin chưa đọc. Tin khu vực và tổ đội chỉ hiện trong phiên. Bộ lọc khung thu gọn lưu theo tài khoản trên trình duyệt.
- Từ thư mục gốc, chạy `node scripts/chat-load.mjs` để thử 40 kết nối WebSocket với máy chủ cục bộ và SQLite tạm. Bài thử không kết nối tới cơ sở dữ liệu đang vận hành.
