# Theo dõi tiến độ hệ vật phẩm và đồ rơi

**Quy tắc hiện tại.** Đổi thưởng chỉ có ngoại trang. Quái, thủ lĩnh và boss có thể rơi nguyên liệu, bản vẽ còn dùng được và ngoại trang. Đã gỡ trang bị chiến đấu khỏi quầy và bảng rơi. Hai bộ Băng Mạch và Bắc Minh đã ngừng phát, không có công thức chế tạo. Trang bị đã nhận vẫn dùng được. Rương cũ giữ phần nguyên liệu và ngoại trang khi nhận. Bản Vẽ Băng Mạch đã ngừng sử dụng.

Các mốc và tỷ lệ dưới đây ghi lại phiên bản trước khi gỡ trang bị.

**Phạm vi.** 150 mục từ Phàm Nhân tới Trúc Cơ tầng 1.

**Nhánh triển khai.** `feat/vat-pham-va-do-roi`, trên nền `main` tại `c3e01cb`.

## Nhật ký nghiệm thu

- Bản đầu `cf365fa` nối danh mục, kho, thu thập, tỷ lệ rơi, thưởng quái và boss, đổi đồ, bản vẽ, di vật và ngoại hình. Bản tiếp theo hoàn tất các mục còn mở trong checklist.
- Đã chơi trong trình duyệt các mốc thức tỉnh linh căn, rèn áo Tùng Mộc, hái Linh thảo, luyện Nhập Môn Đan và tiến lên Luyện Khí ở Linh Trì. Ở Khê Trúc, đã lướt ra khỏi đường kiếm, chém phản kích và nhận cả bản vẽ lẫn ngoại hình. Độn Hành Phù đưa nhân vật về cửa Động Băng Mạch trong cùng lượt, đồng thời lưu vị trí mới.
- Đã chạy lại chuỗi tiến tầng với một linh căn qua công thức và phần thưởng thực của game, mô phỏng thời gian tu luyện. Tuyến tự luyện từ Phàm Nhân đến Trúc Cơ tầng 1 dùng 47 lượt hái Linh thảo và 30 lần hạ Tuyết Lang. Người chơi có thể nhận thêm vật liệu hoặc đan từ hướng dẫn và hoạt động khác.
- Hai kết nối cùng đánh Hàn Băng Huyền Thú và Côn Tổ trên máy chủ kiểm tra. Mỗi tài khoản có đóng góp nhận đúng một phần thưởng. Tài khoản đứng xem không nhận. Trận kiểm tra dùng chỉ số cao để rút thời gian và bắt đầu Côn Tổ với lượng máu còn lại đã đặt trước.
- Đã kiểm tra trên SQLite và PostgreSQL 16 với schema Supabase. Mỗi lượt nhận rương chỉ ghi một lần, hai tab tranh thao tác được chặn, thưởng có trang bị vẫn chờ khi túi đầy và nhận được sau khi vào game lại. Đã nhận rương, đổi lõi, dùng Vảy Côn, nâng Vọng Triều và giữ cấp rèn.
- Đối chiếu vị trí các bãi săn với bản đồ, các nguồn nguyên liệu với công thức và đủ 16 ngoại hình với điều kiện mở khóa và ô trang bị. Bổ sung 12 sprite quái và 65 PNG icon gốc cho bộ vật phẩm.

**Khi phát hành lên Supabase.** Áp dụng migration `supabase/migrations/20261210233000_loot_receipts.sql` trước khi chạy phiên bản này nếu dự án chưa áp dụng migration. Bản PostgreSQL kiểm tra đã giữ được tài khoản có từ trước migration. Bản chơi thử vẫn dùng dữ liệu SQLite riêng. Cân rơi theo giờ bên dưới dùng mô hình cấu hình, hiện chưa có số liệu người chơi thật.

## Bản sửa sau review

- Quái vùng, Tuyết Lang, dơi Băng Mạch, Hàn Băng Huyền Thú và Côn Tổ dùng một trạng thái chung trong tiến trình game. Quái thường, dơi, tinh anh và thủ lĩnh vùng trả phần thưởng cho người kết liễu. Boss Băng Mạch giữ điều kiện vào cửa theo tổ đội và trả rương cho người đủ sát thương trong lượt. Côn giữ ngưỡng 160 sát thương và hai lượt thưởng mỗi ngày.
- Đi tới điểm xuất phát của khu hiện tại để chuyển bản đồ. Cổng Linh Trì nằm ở Tông Môn. Lối Biển Bắc Minh nằm gần Quầy đổi tại Trấn Vọng Triều. Server xác nhận điểm đến, đường đi qua địa hình và loại bỏ báo sát thương tự khai. Hồi Tông Phù cấp một lượt truyền tống về Tông Môn. Độn Hành Phù đưa về cửa của khu đang đứng.
- Cả hai nút Phân rã dùng cùng công thức. Trang bị vùng rơi trực tiếp trả Vụn Linh Thiết và 50% Linh Thiết tích theo cấp rèn. Quầy Bắc Minh yêu cầu chọn đúng món Vọng Triều sẽ dùng làm phôi. Tỷ lệ Tuyết Lang đọc cùng bảng với danh mục đồ rơi.
- Giới hạn thưởng theo loại cho mỗi tài khoản, tính theo giờ. Quái thường tối đa 60, Tuyết Đinh Tinh Anh tối đa 8, Tuyết Lang tối đa 12 và thủ lĩnh vùng tối đa 4. Ấn Kiếm Đấu chỉ tính ở Liên Vụ Đàm, mỗi cặp tài khoản có một lượt hợp lệ mỗi ngày, với trần ba ấn mỗi nhân vật.
- Biên nhận đã nhận được giữ 30 ngày. Hồi chiêu và dấu mốc thu thập một lần nằm trong bảng riêng. Quái có phần thưởng chưa ghi sẽ chờ trước khi hồi sinh. Bí cảnh hết hạn sẽ đóng ngay và giữ phần chờ ghi riêng để thử lại. Các phần thưởng đang chờ mất nếu tiến trình chết trong lúc cơ sở dữ liệu ngừng hoạt động.
- Khi nâng cấp Supabase, chạy thêm `20261211010000_loot_action_clock.sql`. Bảng nội bộ dùng kết nối PostgreSQL của backend có quyền BYPASSRLS. Máy khách gọi API của game. Dùng một tiến trình game có thẩm quyền để tất cả người chơi cùng vào một vòng boss.

## 1. Danh mục, kho và dữ liệu

- [x] Có Linh Thạch, túi trang bị, sáu ô mặc đồ, Chế tạo, Rèn đồ, tinh luyện, bán và phân rã.
- [x] Có Đan Phòng với năm công thức từ Nhập Môn Đan đến Trúc Cơ Đan.
- [x] Chuẩn hóa ID, tên, icon, độ hiếm, loại, công dụng, số lượng xếp chồng, mốc sử dụng, nguồn kiếm và công thức.
- [x] Đưa đồ hiện có vào danh mục chung. Giữ nguyên dữ liệu túi, đồ đang mặc, cấp rèn và nguyên liệu của tài khoản cũ khi nạp lại.
- [x] Bổ sung kho nguyên liệu, đồ tiêu hao, bản vẽ, di vật và phần thưởng chờ nhận.
- [x] Chuẩn bị chuyển đổi dữ liệu cần thiết cho SQLite và PostgreSQL/Supabase.

## 2. Phát thưởng và tỷ lệ rơi

- [x] Tuyết Lang đã có server phát thưởng, gồm 12% Phù Hộ Rèn và 0,5% Cực Linh Tủy.
- [x] Dùng chung luồng thưởng cho quái, thủ lĩnh, bí cảnh, boss thế giới và nhiệm vụ. Server xác nhận lần hạ, tính người đủ điều kiện và quay thưởng.
- [x] Ghi thưởng và trạng thái đã phát cùng nhau, theo tài khoản và mã lần hạ, lượt bí cảnh hoặc đời boss. Xử lý nhận lại khi mất kết nối, mở hai tab hoặc thao tác được gửi lại.
- [x] Chuyển đồ sang mục chờ nhận khi túi đầy. Hiện lý do và cho nhận lại sau khi đăng nhập.
- [x] Đưa việc xác nhận hạ quái trại Rừng Tuyết lên server trước khi mở farm lặp. Dùng chung quy tắc cho các vùng tiếp theo.
- [x] Dùng một bảng cấu hình cho cả server và giao diện hiển thị tỷ lệ.

| Nguồn | Phần bảo đảm hoặc ô chính | Ô thưởng thêm |
|---|---|---|
| Quái thường | 65% rớt nguyên liệu chính | Quay riêng 12% rớt nguyên liệu phụ |
| Tinh anh | 1–2 nguyên liệu vùng | 15% nguyên liệu phụ, 4% trợ chế/rèn, 1% bản vẽ |
| Tuyết Lang | Giữ gói thưởng hiện có | Giữ 12% Phù Hộ Rèn và 0,5% Cực Linh Tủy. Thêm 0,5% ngoại hình Kiếm Bạch Nha |
| Thủ lĩnh vùng | 1 lõi vùng và vật liệu phụ | 5% trợ chế, 3% bản vẽ, 2% trang bị vùng |
| Dơi Băng Mạch | 65% Hàn tinh | Quay riêng 12% Linh Thiết. Tối đa 3 lượt quay đủ điều kiện/người/lượt bí cảnh |
| Hàn Băng Huyền Thú | 1 Băng Mạch Tinh Hạch + 2 Hàn tinh + 15 Linh Thạch | 6% Hàn Sương Băng Tâm, 2% bản vẽ, 1% trang bị, 0,5% ngoại hình Kiếm Quang Băng Vũ |
| Côn Tổ Bắc Minh | 1 Vảy Côn Tổ khi đủ điều kiện | 5% Hải Linh Châu, 0,75% phụ kiện Bắc Minh, 0,25% ngoại hình vây Lam Ngọc |

Ô thưởng thêm của tinh anh và boss quay một lần, trả tối đa một mục trong ô. Phần thưởng boss tính riêng cho từng người đủ điều kiện.

## 3. Vòng kiếm đồ ở 10 địa điểm

- [x] **Tông Môn** — Nối Linh thảo, Tùng Mộc Tâm, Trúc Bì và Linh Lộ vào hướng dẫn chế đồ, luyện đan. Tài khoản mới đủ nguyên liệu tự chế món đầu.
- [x] **Võ Quán Khê Trúc** — Giữ bài nối ba thức kiếm ở tuyến nhập môn. Bổ sung bài đọc đường kiếm, lướt né và chém phản kích ở Khê Trúc. Thưởng bản vẽ Tùng Mộc Kiếm và ngoại hình Kiếm Trúc Tập theo mốc.
- [x] **Khu tĩnh tu** — Nối thu hoạch Linh Lộ và Tụ Linh Hương với tiến độ tu vi. Dùng chung danh mục với Tông Môn.
- [x] **Rừng Tuyết** — Làm bảng rơi riêng cho Hàn Nha Thử, Tuyết Đinh Trùng và Sương Bì Trư. Nối Tuyết Lang, bộ Sương Liệp và tuyến nguyên liệu đan solo.
- [x] **Liên Vụ Đàm** — Thêm tuyến hái sen, Thủy Tức Oa, Vụ Lân Ngư và Liên Đàm Yêu Ngư. Nối với bộ Liên Vụ và Hồi Khí Tán.
- [x] **Trấn Vọng Triều** — Thêm việc bến cảng, trục vớt, bộ Vọng Triều và quầy đổi thưởng Côn Tổ.
- [x] **Xích Phong Sa Mạc** — Mở nguồn Gai Phong Nha, quặng và Sa Giáp Hạch. Thêm Sa Giáp Thủ Lĩnh cho tuyến Thanh Phong và Trấn Sa.
- [x] **Động Băng Mạch** — Nối thưởng dơi, nguồn Vảy Hàn Tinh và rương Hàn Băng Huyền Thú. Hoàn thiện đường chế Hàn Sương và đổi Băng Mạch.
- [x] **Dung Nham** — Thêm Hỏa Nham Tích, Xích Giáp Trùng, điểm thu Hỏa Tinh và Dung Nham Hỏa Tích. Nối với Xích Lô, Thanh Nhiệt Đan và chuyển rèn.
- [x] **Biển Bắc Minh** — Côn Tổ, bãi cát triều và di vật ngoài khơi. Nguyệt Ảnh Chu rơi Tơ Nguyệt Ảnh tại Liên Vụ Đàm. Hải Giáp Trùng xuất hiện ở bến Trấn Vọng Triều.

## 4. Danh mục 150 mục

| Nhóm | Số mục |
|---|---:|
| Nguyên liệu vùng | 32 |
| Đan dược và đồ tiêu hao | 18 |
| Vật phẩm chế tạo và rèn | 12 |
| Trang bị gốc | 60 |
| Ngoại hình và thành tích | 16 |
| Bản vẽ và di vật | 12 |
| **Tổng** | **150** |

### 32 nguyên liệu vùng

- [x] Tông Môn, Khê Trúc, khu tĩnh tu — Linh thảo, Tùng Mộc Tâm, Trúc Bì, Linh Lộ.
- [x] Rừng Tuyết — Nanh Tuyết Lang, Da Tuyết Lang, Yêu Đan Tuyết Lang, Da Sương Bì.
- [x] Liên Vụ Đàm — Thanh Liên Tử, Vụ Lân, Thủy Tức Nang, Liên Tâm Châu.
- [x] Vọng Triều — Hải Diêm, Vỏ Hải Loa, Dây Hải Đằng, Triều Ngọc.
- [x] Sa Mạc — Gai Phong Nha, Sa Thiết, Xích Sa Thạch, Sa Giáp Hạch.
- [x] Băng Mạch — Hàn tinh, Hàn Tinh Luyện Đan, Vảy Hàn Tinh, Băng Mạch Tinh Hạch.
- [x] Dung Nham — Hỏa Tinh, Hắc Diệu Thạch, Giáp Xích Nham, Dung Hỏa Tâm.
- [x] Bắc Minh — Lam Triều Sa, Tơ Nguyệt Ảnh, Hải Linh Châu, Vảy Côn Tổ.

Mỗi mục cần có ít nhất một nguồn kiếm và một công dụng. Ưu tiên mở nguồn Gai Phong Nha, Vảy Hàn Tinh và Tơ Nguyệt Ảnh vì công thức đã có.

### 18 đan dược và đồ tiêu hao

- [x] Năm đan tiến cảnh — Nhập Môn Đan, Luyện Khí Đan Sơ kỳ, Trung kỳ và Hậu kỳ, Trúc Cơ Đan.
- [x] Bảy món PvE — Hồi Xuân Tán, Hồi Khí Tán, Dưỡng Tức Tán, Chỉ Huyết Tán, Ôn Mạch Đan, Thanh Nhiệt Đan, Tị Độc Đan.
- [x] Sáu tiện ích — Độn Hành Phù, Hồi Tông Phù, Linh Hỏa Đăng, Khinh Hành Phù, Tụ Linh Hương, Dẫn Yêu Hương.
- [x] Đặt hồi chiêu chung cho ba món hồi phục. Xác định đồ được dùng trong PvP và điều kiện thoát hoặc dịch chuyển ngoài giao tranh.

### 12 vật phẩm chế tạo và rèn

- [x] Có Linh Thiết, Phù Hộ Rèn và Cực Linh Tủy.
- [x] Hoàn thiện nguồn kiếm cho Tùng Mộc Chi Tủy, Thanh Phong Linh Phấn, Hàn Sương Băng Tâm và Nguyệt Hoa Linh Lộ. Tùng Mộc Chi Tủy đã có trong hướng dẫn.
- [x] Thêm Vụn Linh Thiết, Phôi Tái Rèn, Ấn Chuyển Rèn, Băng Tôi Thạch và Hỏa Tôi Thạch.
- [x] Cân giá bán, tỷ lệ thu hồi khi phân rã và lượng cấp giữ được khi chuyển rèn giữa hai món cùng ô.

### 60 trang bị gốc

- [x] Có bốn bộ Tùng Mộc, Thanh Phong, Hàn Sương và Nguyệt Hoa, tương ứng 24 mẫu đã định nghĩa.
- [x] Thêm sáu bộ Sương Liệp, Liên Vụ, Vọng Triều, Trấn Sa, Băng Mạch và Xích Lô, tương ứng 36 mẫu mới.
- [x] Mỗi bộ đủ kiếm, pháp y, hộ uyển, hài, nhẫn và ngọc bội. Đặt mốc mặc, phẩm chất và hiệu ứng bộ 2/4/6 món.
- [x] Xây Bắc Minh thành nhánh nâng của Vọng Triều, dùng món đang sở hữu cộng nguyên liệu Côn. Nhánh nâng nằm ngoài 60 mẫu gốc.
- [x] Cân phương án phối bộ, bao gồm 4 Thanh Phong + 2 Hàn Sương và 4 Nguyệt Hoa + 2 Băng Mạch.

### 16 ngoại hình và thành tích

- [x] Tuyết Lâm — Danh hiệu Thợ Săn Tuyết Lâm, khung Tuyết Nha, áo choàng da sói, ngoại hình Kiếm Bạch Nha.
- [x] Băng Mạch — Danh hiệu Phá Băng, khung Huyền Băng, Kiếm Quang Băng Vũ, bước chân Hàn Vụ.
- [x] Bắc Minh — Danh hiệu Bắc Minh Trấn Hải, khung Hải Triều, vệt sóng và vây Lam Ngọc cho Côn cưỡi.
- [x] Võ Quán/PvP/nghề — Kiếm Trúc Tập, danh hiệu Kiếm Đấu, khung Võ Đài, hiệu ứng búa rèn Linh Hỏa.
- [x] Nối từng mục với điều kiện mở khóa, giao diện trang bị và hiển thị trong game.

### 12 bản vẽ và di vật

- [x] Bốn bản vẽ nhập môn — Tùng Mộc Kiếm, Pháp Y Sương Liệp, Ngọc Bội Liên Vụ, Hài Vọng Triều.
- [x] Bốn bản vẽ chuyên sâu — Kiếm Thanh Phong, Pháp Y Trấn Sa, Hộ Uyển Băng Mạch, Pháp Y Xích Lô.
- [x] Bốn di vật — Mảnh Bia Trấn Uyên, La Bàn Cổ Vọng Triều, Ấn Cát Xích Phong, Vảy Hóa Thạch Bắc Minh.
- [x] Bản vẽ học một lần. Di vật có sổ theo dõi và phần thưởng hoàn thành tại Tàng Vân Các.

## 5. Thưởng boss và quầy đổi

- [x] **Hàn Băng Huyền Thú** — Phát rương cho thành viên đã vào lượt và có tham chiến. Người gục sau khi đã đóng góp vẫn được nhận khi đội thắng. Giữ giới hạn lượt vào bí cảnh hiện tại.
- [x] **Quầy Băng Mạch** — 3 Tinh Hạch đổi một món tự chọn. Hộ Uyển thiên phòng ngự và Ngọc Bội thiên chân khí có giá 3 Tinh Hạch. Kiếm Băng Mạch cần thêm 1 Băng Tôi Thạch.
- [x] **Côn Tổ** — Dùng sát thương do server xác nhận theo từng đời boss, tính cả đòn cuối. Đặt ngưỡng tham gia có thể cân chỉnh và công bố trong giao diện.
- [x] **Lượt thưởng Côn** — Ưu tiên cấu hình 2 lượt có thưởng/ngày, tách khỏi nhịp hồi sinh boss. Hiện số lượt còn trước khi vào đánh.
- [x] **Quầy Bắc Minh** — 6 Vảy đổi vệt sóng hoặc danh hiệu. Nâng nhánh cần 4 Vảy, một món Vọng Triều cùng ô và vật liệu biển theo món.

## 6. Giao diện, cân bằng và nghiệm thu

- [x] Từ túi hoặc công thức, xem được nguồn kiếm, tỷ lệ, lượng bảo đảm, giới hạn và nơi đổi. Phân biệt Hàn tinh rèn với Hàn Tinh Luyện Đan.
- [x] Giao diện boss hiện thưởng, ngưỡng đóng góp, lượt còn và tiến độ tích lõi. Sau trận hiện gói thưởng của người chơi.
- [x] Đồng bộ icon giữa túi, Chế tạo, Đan Phòng, quầy đổi và thông báo nhận đồ.
- [x] Cân Sương Liệp theo khoảng 6–10 quái cho phần nguyên liệu chính của món tự chế đầu tiên từ săn quái. Đặt mốc 3–5 lần thắng thủ lĩnh cho một món chỉ định.
- [x] Giữ đường solo kiếm đủ nguyên liệu Trúc Cơ Đan. Cân chỉ số theo cảnh giới, hồi phục trong PvP và khả năng phối đồ.
- [x] Rà lượng Linh Thạch, Linh Thiết và vật liệu sinh theo giờ ở bãi tự đánh, đồng thời đối chiếu với bán, phân rã và chi phí rèn.
- [x] Nghiệm thu các đường chơi từ tài khoản mới đến món đầu, Luyện Khí đến Trúc Cơ, bí cảnh đến nhận rương và Côn Tổ đến đổi Vảy trên môi trường riêng. Kiểm tra tài khoản cũ, túi đầy, nối lại phiên và chống nhận thưởng trùng.

## 7. Mốc cân bằng đã đối chiếu

| Hạng mục | Giá trị theo cấu hình |
|---|---|
| Kiếm hoặc pháp y Sương Liệp | 4 Da Sương Bì. Với tỷ lệ 65%, trung bình 6,15 Sương Bì Trư. Da thuộc nhóm được bảo toàn khi chế thất bại. |
| Trang bị chỉ định từ thủ lĩnh Liên Vụ, Trấn Sa và Dung Nham | Mỗi lần thắng cho 1 lõi. Đổi một món chỉ định sau đúng 3 lần, có thêm cơ hội rơi thẳng 2% mỗi trận. |
| Kiếm Linh Thạch và Linh Thiết ở Tuyết Lang | 12 Linh Thạch và 2 Linh Thiết mỗi lần có thưởng. Trần 12 lần/giờ cho 144 Linh Thạch và 24 Linh Thiết, chưa tính nhiệm vụ. |
| Quái thường có thêm ô Linh Thiết | Ở mức 60 lần hạ đủ điều kiện/giờ, kỳ vọng 39 nguyên liệu chính và 7,2 Linh Thiết nếu bảng rơi của loài dùng ô 12% cho Linh Thiết. |
| Rèn từ +0 đến +3 | 50 Linh Thạch và 6 Linh Thiết nếu cả ba lần đều thành công, trước khi cộng chi phí rèn lại. |
| Bán, phân rã, chuyển rèn | Đồ boss bán bằng 60% giá chuẩn cùng phẩm. Đồ vùng tự chế hoàn 70% nguyên liệu chế và 50% Linh Thiết đã tích theo cấp rèn, làm tròn xuống. Đồ cùng ô giữ 75% số cấp rèn, làm tròn xuống. |
| 4 Thanh Phong + 2 Hàn Sương | Dùng Hộ Uyển và Ngọc Bội Hàn Sương Trung phẩm. 3.026 chiến lực so với 3.001 của đủ bộ Thanh Phong Trung phẩm. Thêm 22 Máu, 7,2 Chân khí và 0,6 Phòng ngự, đổi 10 Thể lực. |
| 4 Nguyệt Hoa + 2 Băng Mạch | Dùng Hộ Uyển và Ngọc Bội Băng Mạch Trung phẩm. 3.276 chiến lực so với 3.302 của đủ bộ Nguyệt Hoa Trung phẩm. Thêm 9,24 Máu, giảm 5,03 Chân khí và 1,68 Phòng ngự. |
| Khinh Hành Phù | Tốc độ chạy ×1,12 trong 45 giây. Server tạm ngừng hiệu ứng chạy nhanh khi nhân vật vào giao tranh. |
| Hồi phục trong PvP | Server khóa vật phẩm trong 12 giây sau lần giao tranh PvP gần nhất. Nhóm hồi phục và phòng hộ dùng chung hồi chiêu 30 giây. |

Các phép so phối đồ dùng Trúc Cơ tầng 1, sáu món Trung phẩm và cấp rèn +0. Tốc độ hạ quái theo giờ là giả định để so sức mua, chưa phải dữ liệu vận hành.

**Mở rộng sau Trúc Cơ tầng 1.** Thêm vùng săn, lõi vùng và công thức nâng nhánh trên cùng hệ dữ liệu và phát thưởng. Cho một số món đã rèn làm phôi nâng cấp. Mỗi vùng mới có cơ chế đánh riêng, nguồn nguyên liệu, nhánh trang bị hoặc tiêu hao, cùng một phần thưởng sưu tầm.

**Tiêu chí hoàn thành.** Mỗi món có cách kiếm hoặc mở khóa. Mỗi vùng có nguồn thưởng riêng. Boss trả thưởng theo đóng góp và mỗi phần thưởng có công dụng hoặc điểm đổi.

**Tham chiếu code:** [Danh mục trang bị](https://github.com/quyenkaiser2000/2d-pixel-game/blob/c3e01cb/src/characters/equipment.js) · [Đan Phòng](https://github.com/quyenkaiser2000/2d-pixel-game/blob/c3e01cb/src/characters/alchemy.js) · [Thưởng Tuyết Lang](https://github.com/quyenkaiser2000/2d-pixel-game/blob/c3e01cb/scripts/wolf-reward.mjs) · [Đóng góp boss thế giới](https://github.com/quyenkaiser2000/2d-pixel-game/blob/c3e01cb/scripts/world-boss.mjs)
