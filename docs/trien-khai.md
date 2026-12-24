# Đưa server game lên Railway (dữ liệu trên Supabase)

- Server: `scripts/serve.mjs` (trang game + API tài khoản). Railway tự nhận `Dockerfile` ở thư mục gốc để dựng.
- Code và CSS được [Vite](../vite.config.js) gói vào `dist/` lúc dựng. Ảnh, nhạc và phông chữ vẫn gửi từ `assets/`.
- Dữ liệu người chơi: Postgres của Supabase, schema `game` (không mở qua REST API).
- Không có `DATABASE_URL` thì server tự dùng SQLite như cũ (để chạy trên máy).

## 1. Lấy chuỗi kết nối Supabase

Supabase → project **2d-pixel-game-tutien** → nút **Connect** (trên cùng) → tab **Connection string** → chọn **Session pooler** → copy.
Thay `[YOUR-PASSWORD]` bằng mật khẩu database (nếu quên: Project Settings → Database → Reset database password).
Đừng dán chuỗi này vào chat hay commit lên git.

## 2. Biến môi trường trên Railway

Trong service của game, mục **Variables**:

- `DATABASE_URL`: chuỗi Session pooler ở trên.
- `GAME_CHAT_MODERATORS`: tùy chọn, xem phần kiểm duyệt bên dưới.

Không cần đặt `PORT` (Railway tự cấp), `HOST` hay `NODE_ENV` (đã có trong `Dockerfile`).

Áp dụng các [migration trong Supabase](../supabase/migrations/) theo thứ tự tên tệp trước khi chạy bản mới. Trong log khởi động, dòng `(bản đã gói)` cho biết server đang dùng `dist/`.

## 3. (Tuỳ chọn) Chép tài khoản đang có trên máy sang Supabase

```powershell
npm install
$env:DATABASE_URL="<chuỗi Session pooler>"
node scripts/migrate-to-supabase.mjs
```

## Các lần sau

Sau `git pull`, áp dụng các migration còn thiếu trong Supabase trước khi đưa bản mới lên. [Migration tạo hình nhân vật](../supabase/migrations/20261204040000_character_appearances.sql) lưu tên nhân vật, lựa chọn nam hoặc nữ và ngoại trang đang mặc. SQLite tạo bảng này khi khởi động server.

## Truyền âm và kiểm duyệt

Áp dụng [bảng xã hội](../supabase/migrations/20261216090000_social.sql) rồi [bảng kiểm duyệt](../supabase/migrations/20261217090000_chat_tools.sql) trên Supabase trước khi cập nhật server. SQLite tự tạo bảng khi khởi động.

Biến môi trường `GAME_CHAT_MODERATORS` nhận danh sách ID tài khoản quản trị cách nhau bằng dấu phẩy. Tra đúng `game.accounts.id` trong cơ sở dữ liệu của môi trường đang chạy. Khi biến trống, người chơi vẫn gửi được báo cáo nhưng không ai có quyền xử lý. Khởi động lại máy chủ sau khi thay đổi quyền.

- Người chơi nhấn cờ cạnh tin nhận được và chọn lý do. Máy chủ lưu riêng tin bị báo cáo, mã người báo và kết quả xử lý. Giới hạn 10 báo cáo mỗi giờ cho mỗi tài khoản.
- Quản trị viên vào **Truyền âm → Bộ lọc → Kiểm duyệt**. Chọn bỏ qua, khóa gửi ở mọi kênh trong 1 giờ hoặc 24 giờ, hoặc mở khóa sớm. Quản trị viên khác phải xử lý báo cáo về chính bạn.
- Lịch sử lưu tối đa 60 tin thế giới kèm thông báo và 60 tin riêng gần nhất cho mỗi tài khoản, kể cả tin chưa đọc. Tin khu vực và tổ đội chỉ hiện trong phiên. Bộ lọc khung thu gọn lưu theo tài khoản trên trình duyệt.
- Từ thư mục gốc, chạy `node scripts/chat-load.mjs` để thử 40 kết nối WebSocket với máy chủ cục bộ và SQLite tạm. Bài thử không kết nối tới cơ sở dữ liệu đang vận hành.
