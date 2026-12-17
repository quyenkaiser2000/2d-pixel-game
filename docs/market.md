# Phường Thị

## Vận hành

Với PostgreSQL, áp dụng `supabase/migrations/20261219090000_market.sql` sau các migration cũ và trước khi chạy máy chủ mới. Máy chủ đọc và ghi bảng khóa khi lưu nhân vật, kể cả khi người chơi chưa mở chợ. SQLite tạo bảng lúc khởi động.

## Hạn mức

| Cảnh giới | Số món tối đa | Trong đó trang bị tối đa |
| --- | ---: | ---: |
| Luyện Khí 3–4 | Chỉ mua | 0 |
| Luyện Khí 5–6 | 3 | 2 |
| Luyện Khí 7–8 | 5 | 2 |
| Luyện Khí 9 và Viên Mãn | 7 | 3 |
| Trúc Cơ 1 | 10 | 3 |

Mỗi đơn vị trong lô chiếm một chỗ. Máy chủ cộng hàng còn treo với hàng đã bán từ 0 giờ Việt Nam. Mốc 0 giờ chỉ xóa phần đã bán của ngày trước. Hàng còn treo tiếp tục chiếm chỗ cho tới khi hết hạn sau 24 giờ, thu hồi hoặc bán được.

Ví dụ, treo 3 Nanh Tuyết Lang rồi bán 1 thì đang treo 2, đã bán 1 và còn trống 0. Thu hồi 2 trả ngay 2 chỗ, kể cả khi chưa nhận vật phẩm về túi. Đăng lại 2 vừa đủ hạn mức. Nhận tiền không thay đổi bộ đếm.

Chỉnh khung giá và hạn mức riêng trong `src/characters/market.js`. Mỗi lệnh `band` khai báo giá sàn, giá trần, số món và danh sách mã. Cực Linh Tủy có giá 16–64 linh thạch, tối đa 2 viên. Mỗi mẫu trang bị được bán tối đa 1 chiếc. Kiểm tra các lô đang mở trước khi thay đổi bảng giá vì các lô đã đăng giữ nguyên giá. Phí 5% tính trên doanh thu tích lũy từng lô, làm tròn lên đến một linh thạch.

## Đối soát

Lịch sử trong game hiển thị 30 ngày. Nhật ký máy chủ lưu các giao dịch ở `market_log`. Cờ `price-ceiling` ghi nhận giao dịch ở giá trần. Cờ `repeat-pair` được ưu tiên từ lần mua thứ 5 giữa cùng người mua và người bán trong 24 giờ. Dùng để rà soát, không tự kết luận tài khoản phụ.

Trang bị đã cường hóa tiếp tục bị khóa sau khi chuyển rèn. Với dữ liệu cũ, máy chủ chỉ khôi phục được mức cường hóa còn lưu và dự trù phần quà điểm danh theo số lượng còn giữ. Không truy lại được các lần chuyển rèn về +0 trước khi có bảng khóa.

## Hộp thư

Áp dụng thêm `supabase/migrations/20261220090000_mail.sql` sau migration Phường Thị. Mỗi giao dịch mua thành công trong 30 ngày gần nhất hiện thành một thư cho mỗi bên, kể cả khi người bán ngoại tuyến. Thư dựa trên nhật ký giao dịch nên giao dịch cũ trong thời hạn này cũng xuất hiện. Mỗi người lưu trạng thái đọc riêng trong `mail_reads`.

Thư chỉ thông báo. Vật phẩm vào túi khi mua thành công. Người bán mở Gian hàng để nhận tiền sau thuế. Đọc thư không thay đổi số dư, túi hoặc hạn mức.
