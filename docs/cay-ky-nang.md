# Kế hoạch hệ thống hóa cây kỹ năng · Kiếm Tu và Căn Cơ chung

> **Đã triển khai Đợt 0 và Đợt 1** (khung cây, giao diện Cây kỹ năng, 8 kỹ năng Căn Cơ). Các chiêu còn lại hiện **Sắp mở** trong cây. Dữ liệu: [skill-tree.js](../src/skills/skill-tree.js), [foundation-skills.js](../src/skills/foundation-skills.js). Khác bản đề xuất: Căn Cơ đợt này không tốn linh thạch, và Thần Thức Tảo Quét chỉ hiện quái săn, chưa hiện điểm hái thuốc.

## 1. Hiện trạng đã đọc trong code

- Chỉ **Kiếm Tu** chơi được (`classId: 'kiem-tu'`). Thể Tu (8 quyền pháp trong `body-combat.js`) và Phù Tu (4 phù trong `talisman.js`) mới là nguyên mẫu.
- Kiếm Tu có **13 võ kỹ**, **6 tâm pháp**, 5 bậc thông thạo (0/15/60/150/300 điểm), 2 Biến thức mỗi chiêu ở 60 điểm, 3 Tuyệt kỹ dùng 100 Kiếm Ý. 8 ô võ kỹ (ô 1 cố định Kiếm Khí), 3 ô tâm pháp, 3 bộ chiêu.
- Điều kiện học nằm trong `sword-study.js`: phẩm cấp, nguồn học, tầng Luyện Khí tối thiểu và điểm thông thạo của chiêu đi trước hoặc một bài học trong Chương 1.
- Điều kiện cao nhất hiện tại chỉ đến **Luyện Khí tầng 5**. Từ tầng 6 đến Viên Mãn và Trúc Cơ tầng 1 chưa có chiêu nào để học. Đây là khoảng trống chính cần lấp.
- Sổ Kiếm Phổ đang là danh sách phẳng, chưa có nhánh hay đường nối giữa các chiêu.

## 2. Cấu trúc cây

Cây có ba lớp, xếp theo hai trục: **nhánh** (lối đánh) và **tầng** (cảnh giới).

| Lớp | Ai dùng | Nội dung |
| --- | --- | --- |
| **Căn Cơ** | Mọi loại tu | Thân pháp, điều tức, hộ thân, thần thức, Ngũ Hành tiểu thuật theo linh căn |
| **Đạo Thống** | Theo loại tu | Kiếm Tu mở. Thể Tu, Phù Tu hiện dạng thẻ khóa "Chưa khai mở" |
| **Kỳ Ngộ** | Theo loại tu | Chiêu lấy từ thủ lĩnh, bí cảnh, khám phá. Không thuộc nhánh nào |

### Tầng theo cảnh giới

| Tầng | Cảnh giới | Phẩm cấp chiêu | Trạng thái |
| --- | --- | --- | --- |
| I | Luyện Khí Sơ kỳ (tầng 1–3) | Hoàng giai | Mở |
| II | Luyện Khí Trung kỳ (tầng 4–6) | Huyền giai | Mở |
| III | Luyện Khí Hậu kỳ (tầng 7–Viên Mãn) | Địa giai | Mở, lấp khoảng trống |
| IV | Trúc Cơ | Thiên giai | Hiện tên vài chiêu, khóa |
| V | Kim Đan | Tiên giai | Ô trống, khóa |
| VI | Nguyên Anh | Thánh giai | Ô trống, khóa |
| VII | Hóa Thần | Thần giai | Ô trống, khóa |

Tên phẩm cấp từ tầng V trở đi chỉ là chỗ giữ chỗ, có thể đổi sau.

### Quy tắc mở khóa (giữ đúng cơ chế đang có)

Mỗi nút có bốn điều kiện, giống `sword-study.js` hiện tại nên không thêm loại tiền mới:

1. **Cảnh giới tối thiểu.**
2. **Chiêu đi trước** đạt số điểm thông thạo (đường nối trong cây), hoặc hoàn thành bài học/nhiệm vụ tương ứng.
3. **Nguồn học**: Kiếm sư, Tàng Vân Các, bí kíp ngoài bản đồ, truyền thừa thử luyện.
4. Riêng Căn Cơ: một số chiêu tốn **linh thạch** để đổi ở Tàng Vân Các (đã có hệ tiền `linhThach`).

Bốn trạng thái hiển thị như kế hoạch cũ: chưa tìm thấy nguồn, còn thiếu điều kiện, có thể học, đã học. Thêm trạng thái thứ năm **Chưa khai mở** cho tầng và loại tu bị khóa.

**Không đổi điều kiện của 19 chiêu và tâm pháp hiện có**, để hồ sơ cũ và người chơi mới không bị chậm lại.

## 3. Cây Kiếm Tu · 5 nhánh võ kỹ và 1 nhánh tâm pháp

Ký hiệu: **(có)** là chiêu hiện có, **(mới)** là đề xuất. LK = Luyện Khí. Sát thương tính theo % Tấn công.

### 3.1 Kiếm Thuật · cận chiến, cơ động

Mạnh: áp sát, lướt xuyên, sát thương ổn định. Yếu: phải đứng gần, ít khống chế.

| Chiêu | Phẩm cấp | Mở | Đi trước | Ý tưởng | Chân khí / hồi |
| --- | --- | --- | --- | --- | --- |
| Kiếm Khí (có) | Hoàng Hạ | Có sẵn | — | Ba thức, ô 1 | 0 / 0 |
| Phá Phong Kiếm (có) | Hoàng Hạ | LK1 | Bài lướt sân gỗ | Lao đâm xuyên hàng | 6 / 4s |
| Đoạn Mạch Kiếm (mới) | Hoàng Trung | LK2 | Kiếm Khí 15 | Điểm mạch 130%, ngắt vận chiêu, câm 1s (PvP 0,6s) | 8 / 10s |
| Nhất Kiếm Cách Thế (có) | Địa Hạ | LK2 | Phá Phong 15 | Tụ lực lướt chém. **Tuyệt kỹ nhánh** | 18 / 12s |
| Lưu Vân Tam Điệp (mới) | Huyền Trung | LK4 | Phá Phong 60 | Ba lần lướt ngắn đổi hướng được, mỗi lần 70% | 14 / 11s |
| Nhất Tuyến Đoạn Giang (mới) | Địa Trung | LK7 | Cách Thế 60 | Rút kiếm tụ 0,6s, một tuyến cực hẹp dài 220, 480%, xuyên 20% phòng ngự | 26 / 16s |
| Phân Quang Hóa Ảnh (mới) | Địa Thượng | LK9 | Đoạn Giang 60 | Kiếm ảnh lặp lại mỗi thức Kiếm Khí với 45% sức trong 6s | 30 / 30s |
| *Trúc Cơ: Kiếm Quang Phân Hóa* | Thiên giai | Khóa | — | Chỉ hiện tên | — |

### 3.2 Ngự Kiếm · phi kiếm, tầm xa

Mạnh: đánh xa, vừa chạy vừa đánh. Yếu: sát thương rải nhịp, dễ né khi đối thủ chạy khỏi vòng.

| Chiêu | Phẩm cấp | Mở | Đi trước | Ý tưởng | Chân khí / hồi |
| --- | --- | --- | --- | --- | --- |
| Phi Kiếm Thuật (mới) | Hoàng Hạ | LK1 | Bài học Kiếm sư | Phóng một thanh thẳng 160, 90%, quay về đánh thêm 40% | 4 / 3s |
| Linh Kiếm Hộ Thân (có) | Huyền Trung | LK2 | Việc Tàng Vân Các | Linh kiếm bay theo 10s | 20 / 16s |
| Ngự Kiếm Phi Hồng (có) | Huyền Thượng | LK2 | Phá Phong 10 | Kiếm luân 20 thanh rồi nổ | 20 / 12s |
| Ngự Kiếm Phi Hành (mới) | Huyền Hạ | LK4 | Phi Kiếm Thuật 15 | Đạp kiếm bay 4s, +60% tốc độ, không đánh được, trúng đòn thì rơi | 10 / 25s |
| Truy Hồn Kiếm (mới) | Huyền Thượng | LK5 | Linh Kiếm 60 | Đánh dấu 8s. Mọi phi kiếm trúng mục tiêu dấu +15%. Bấm lại để 3 kiếm đâm 3×80% | 18 / 14s |
| Vạn Kiếm Quy Tông (có) | Địa Thượng | LK5 | Phi Hồng 60 | **Tuyệt kỹ nhánh** | 38 / 60s |
| Kiếm Hà Bôn Lưu (mới) | Địa Trung | LK8 | Truy Hồn 60 | Kéo vẽ một đường, dòng kiếm chảy dọc đường đó 12×25% | 28 / 18s |
| *Trúc Cơ: Bản Mệnh Phi Kiếm* | Thiên giai | Khóa | — | Gắn với hệ rèn kiếm sau này | — |

### 3.3 Kiếm Trận · vùng, khống chế

Mạnh: gom quái, chặn đường, khống chế. Yếu: có vùng báo, cần đặt đúng chỗ, sát thương trực tiếp thấp.

| Chiêu | Phẩm cấp | Mở | Đi trước | Ý tưởng | Chân khí / hồi |
| --- | --- | --- | --- | --- | --- |
| Lưỡng Nghi Hồi Kiếm (có) | Huyền Hạ | LK1 | Qua cầu Rừng Tuyết | Sáu kiếm xoay, thu, tản | 16 / 9s |
| Tỏa Phong Ấn (mới) | Hoàng Thượng | LK3 | Lưỡng Nghi 15 | Kiếm ấn ở lối hẹp, kẻ đầu tiên qua chịu 80% và chậm 40% trong 2s | 10 / 12s |
| Kiếm Vực (có) | Huyền Thượng | LK3 | Lưỡng Nghi 15 | Mưa kiếm khí, choáng | 25 / 18s |
| Kiếm Dẫn Tinh Hà (có) | Địa Trung | LK3 | Lưỡng Nghi 15 | Hút rồi nổ. **Tuyệt kỹ nhánh** | 22 / 14s |
| Tứ Tượng Kiếm Trận (mới) | Địa Hạ | LK6 | Kiếm Vực 60 | Bốn kiếm cắm bốn góc thành lồng 5s, chạm cạnh bị đẩy lại và chịu 40% | 26 / 22s |
| Bát Quái Mê Tung Trận (mới) | Địa Thượng | LK9 | Tứ Tượng 60 | Vùng lớn 6s, quái đi lạc hướng, người chơi chậm 30%, khép trận nổ 300% | 34 / 40s |
| *Trúc Cơ: Chu Thiên Kiếm Trận* | Thiên giai | Khóa | — | Chỉ hiện tên | — |

### 3.4 Hộ Kiếm · phòng thủ, phản đòn

Mạnh: sống sót, trừng phạt đối thủ ra chiêu sai. Yếu: gần như không gây sát thương nếu đối thủ không tấn công.

| Chiêu | Phẩm cấp | Mở | Đi trước | Ý tưởng | Chân khí / hồi |
| --- | --- | --- | --- | --- | --- |
| Kiếm Khí Hộ Thể (có) | Huyền Hạ | LK1 | Kiếm Khí 8 | Chặn trọn một kỹ năng | 15 / 20s |
| Phản Phong Thức (mới) | Hoàng Thượng | LK2 | Hộ Thể 15 | Thế thủ 0,4s. Đón nhát cận chiến phía trước thì phản 160% và choáng 0,8s. Trượt thì hở thế 0,5s | 6 / 8s |
| Hoành Kiếm Đoạn Lưu (mới) | Huyền Trung | LK4 | Phản Phong 60 | Dựng kiếm chắn phía trước 2s, chặn đòn bay và phi kiếm từ hướng trước, không chặn vùng | 12 / 16s |
| Kiếm Tâm Bất Động (mới) | Địa Hạ | LK7 | Hoành Kiếm 60 | 3s miễn choáng, hất, hút. Giảm 30% sát thương. Không lướt được trong lúc đó | 20 / 35s |
| Kiếm Cương Phản Chấn (mới) | Địa Thượng | LK10 | Bất Động 60 | Hộ thuẫn 4s hấp thu tới 15% Máu tối đa. Vỡ hoặc hết giờ thì nổ trả 50% lượng đã hấp thu. **Tuyệt kỹ nhánh** | 30 / 40s |
| *Trúc Cơ: Kiếm Cương Bất Hoại* | Thiên giai | Khóa | — | Chỉ hiện tên | — |

### 3.5 Trọng Kiếm · bổ mạnh, dồn sát thương

Mạnh: sát thương một nhát rất cao. Yếu: tụ lực lâu, có dải báo, dễ bị né.

| Chiêu | Phẩm cấp | Mở | Đi trước | Ý tưởng | Chân khí / hồi |
| --- | --- | --- | --- | --- | --- |
| Liệt Thạch Thức (mới) | Hoàng Trung | LK2 | Kiếm Khí 15 | Tụ 0,5s, bổ dọc 200%, quật ngã quái thường | 8 / 7s |
| Thiên Kiếm Trảm (có) | Địa Hạ | LK4 | Phi Hồng 15 **hoặc** Liệt Thạch 60 | Cự kiếm bổ dải dài | 25 / 14s |
| Thiên Kiếm Liệt Địa (có) | Địa Trung | LK5 | Thiên Kiếm Trảm 15 | Đại kiếm cắm điểm chọn | 24 / 15s |
| Kiếm Phá Thương Khung (mới) | Địa Thượng | LK8 | Liệt Địa 60 | Nhảy lên bổ xuống điểm chọn, nổ hình nón. Trúng tâm phá hộ thể. **Tuyệt kỹ nhánh** | 32 / 30s |
| *Trúc Cơ: Nhất Kiếm Khai Thiên* | Thiên giai | Khóa | — | Chỉ hiện tên | — |

Thiên Kiếm Trảm thêm một đường vào mới (Liệt Thạch 60), đường cũ vẫn giữ.

### 3.6 Kỳ Ngộ Kiếm Tu

| Chiêu | Phẩm cấp | Nguồn | Ý tưởng | Chân khí / hồi |
| --- | --- | --- | --- | --- |
| Kim Lang Phệ (có) | Huyền Thượng | Hạ Tuyết Lang | Giữ nguyên | 24 / 14s |
| Băng Phách Kiếm (mới) | Huyền Thượng | Thủ lĩnh Động Băng Mạch | Kiếm băng nổ vùng 220%, chậm 35% trong 3s | 20 / 15s |
| Hỏa Liên Kiếm (mới) | Địa Hạ | Thủ lĩnh Dung Nham | Sen lửa nở dưới chân mục tiêu, 150% rồi đốt 60% trong 4s. Dùng lại hiệu ứng sen lửa đã có | 24 / 16s |

### 3.7 Tâm pháp Kiếm Tu (thụ động, 3 ô)

Giữ 6 tâm pháp cũ, thêm 8 cái mới. Mỗi tâm pháp gắn với một nhánh để người chơi chọn theo lối đánh.

| Tâm pháp | Nhánh | Mở | Hiệu ứng |
| --- | --- | --- | --- |
| Dẫn Khí Quy Kiếm (có) | Kiếm Thuật | LK1 | Giữ nguyên |
| Đạp Tuyết (có) | Kiếm Thuật | LK1 | Giữ nguyên |
| Tụ Khí (có) | Chung | LK1 | Giữ nguyên |
| Kiếm Ảnh (có) | Ngự Kiếm | LK1 | Giữ nguyên |
| Thủ Trận (có) | Kiếm Trận | LK1 | Giữ nguyên |
| Kiếm Tâm (có) | Trọng Kiếm | LK1 | Giữ nguyên |
| Phong Nhận (mới) | Kiếm Thuật | LK3 | Sau mỗi lần lướt, thức Kiếm Khí kế tiếp +20%. Hồi 5s |
| Hậu Phát Chế Nhân (mới) | Hộ Kiếm | LK4 | Chặn hoặc phản thành công thì hoàn 30% thời gian hồi của chiêu đó |
| Linh Kiếm Thông Tâm (mới) | Ngự Kiếm | LK5 | Khi chân khí trên 70%, Linh Kiếm Hộ Thân có thêm 1 thanh |
| Trận Tâm Kiên Cố (mới) | Kiếm Trận | LK6 | Mọi kiếm trận kéo dài thêm 1s |
| Trọng Kiếm Vô Phong (mới) | Trọng Kiếm | LK6 | Chiêu Trọng Kiếm +15% lên mục tiêu dưới 30% Máu |
| Quy Nhất Kiếm Ý (mới) | Chung | LK7 | Nhận thêm 15% Kiếm Ý |
| Kiếm Tâm Thông Minh (mới) | Chung | LK8 | Mỗi 4 lần võ kỹ trúng đích, thức Kiếm Khí kế tiếp +30% và +6 Kiếm Ý |
| Vô Ngã Kiếm Ý (mới) | Chung | Viên Mãn | Tung Tuyệt kỹ thì giảm 1s hồi chiêu mọi võ kỹ khác |

Đề xuất **ô tâm pháp thứ 4 mở ở Trúc Cơ** (hiện là ô khóa), làm phần thưởng đột phá.

### Tổng số Kiếm Tu

| | Hiện có | Thêm | Sau kế hoạch |
| --- | ---: | ---: | ---: |
| Võ kỹ | 13 | 19 | 32 |
| Tâm pháp | 6 | 8 | 14 |
| Tuyệt kỹ (Kiếm Ý) | 3 | 2 | 5, mỗi nhánh một cái |
| Chỗ khóa Trúc Cơ | 0 | 5 | 5 |

Mọi võ kỹ mới đều có 5 bậc thông thạo và 2 Biến thức ở 60 điểm như chiêu cũ.

## 4. Căn Cơ · kỹ năng cơ bản cho mọi loại tu

Không gắn với loại tu. Thể Tu, Phù Tu khi mở sau này dùng lại nguyên bộ. Có hai loại:

- **Căn cơ thụ động**: luôn bật, không chiếm ô, chỉ cộng nhỏ.
- **Thuật chủ động**: dùng chung 7 ô võ kỹ (ô 2–8), nên người chơi phải cân nhắc đổi một võ kỹ lấy tiện ích.

| Kỹ năng | Nhóm | Loại | Mở | Nguồn | Hiệu ứng |
| --- | --- | --- | --- | --- | --- |
| Khinh Thân Thuật | Thân pháp | Thụ động | LK1 | Nhập môn | +5% tốc chạy ngoài giao tranh |
| Truy Phong Bộ | Thân pháp | Thụ động | LK3 | Tàng Vân Các, linh thạch | Lướt tốn ít hơn 10% thể lực |
| Thuấn Bộ | Thân pháp | Chủ động | LK5 | Thử luyện Tông Môn | Dịch chuyển 60 theo hướng chạy |
| Điều Tức Pháp | Điều tức | Thụ động | LK1 | Nhập môn | Ngồi thiền hồi chân khí +20% |
| Hồi Xuân Thuật | Điều tức | Chủ động | LK3 | Linh Dược Đường | Hồi 12% Máu trong 4s, trúng đòn thì ngắt |
| Ngưng Thần Quyết | Điều tức | Chủ động | LK6 | Tàng Vân Các | Thoát choáng và chậm ngay, hồi 45s |
| Linh Khí Hộ Thuẫn | Hộ thân | Chủ động | LK2 | Kiếm sư | Khiên 8% Máu tối đa trong 4s |
| Cố Bản Bồi Nguyên | Hộ thân | Thụ động | LK4 | Linh thạch | +3% Máu tối đa |
| Linh Mục Thuật | Thần thức | Thụ động | LK1 | Nhập môn | Xem cảnh giới và linh căn của quái |
| Thần Thức Tảo Quét | Thần thức | Chủ động | LK2 | Tàng Vân Các | Hiện quái, điểm hái thuốc trong bán kính 300 trên bản đồ nhỏ 10s |

**Ngũ Hành tiểu thuật**: chỉ học được nếu có linh căn tương ứng, nối tiếp hệ linh căn đã có.

| Thuật | Linh căn | Mở | Hiệu ứng |
| --- | --- | --- | --- |
| Kim Quang Phá | Kim | LK3 | Đòn kế tiếp xuyên thêm 15% phòng ngự |
| Mộc Linh Hồi Sinh | Mộc | LK3 | Hồi 2% Máu mỗi giây trong 6s |
| Thủy Kính Thuật | Thủy | LK3 | Giảm 40% sát thương của đòn kế tiếp nhận vào |
| Hỏa Cầu Thuật | Hỏa | LK3 | Cầu lửa bay thẳng 140% |
| Thổ Thuẫn Thuật | Thổ | LK3 | Tường đất chặn đường trước mặt 3s |
| Ngũ Hành Quy Nguyên (có) | Đủ 5 | Giữ nguyên | Đỉnh của nhóm Ngũ Hành |

Tổng Căn Cơ: **15 kỹ năng mới** (5 thụ động, 10 chủ động) cộng Ngũ Hành Quy Nguyên đã có.

## 5. Cân bằng

### Ngân sách theo phẩm cấp

Đo bằng tổng hệ số sát thương một lần tung và số chân khí so với chân khí tối đa ở cảnh giới mở chiêu (LK1: 60, LK4: 110, LK7: 190, Viên Mãn: 360, Trúc Cơ 1: 540).

| Phẩm cấp | Tổng sát thương | Chân khí | Hồi chiêu |
| --- | --- | --- | --- |
| Hoàng | 90–200% | 4–10 | 3–10s |
| Huyền | 200–450% | 10–25 | 9–20s |
| Địa | 400–700%, Tuyệt kỹ tới ~1000% | 18–38 | 12–60s |

### Nguyên tắc

- Mỗi nhánh có một điểm mạnh và một điểm yếu rõ ràng. Không chiêu nào vừa sát thương cao, vừa khống chế, vừa cơ động.
- Khống chế trong PvP rút còn khoảng 60% thời gian và luôn có vùng báo hoặc dấu hiệu vận chiêu.
- Một vòng chiêu đầy đủ ở cảnh giới mở chiêu nên tốn 70–90% chân khí tối đa, để Dẫn Khí, Tụ Khí và Thủy căn có giá trị.
- Chiêu phản đòn và chặn đòn có cái giá là hở thế khi đoán sai.
- Căn Cơ thụ động cộng nhỏ (≤5%) để không bắt buộc, chỉ tiện hơn.

### Điểm cần xem lại (không sửa trong kế hoạch này)

Ngự Kiếm Phi Hồng tổng khoảng 1080% Tấn công với hồi 12s, cao hơn hẳn chiêu cùng phẩm cấp (Kiếm Vực khoảng 220% kèm choáng, Lưỡng Nghi khoảng 420%). Có thể vì các thanh phải trúng mới tính. Đề xuất đo lại sau khi chơi thử, chưa đụng tới.

## 6. Giao diện cây trong Kiếm Phổ

- Tab trên cùng: **Căn Cơ · Kiếm Tu · Thể Tu (khóa) · Phù Tu (khóa)**.
- Trong Kiếm Tu: 5 cột nhánh võ kỹ, 1 cột tâm pháp, hàng ngang là tầng I đến VII. Đường nối giữa các nút là điều kiện "chiêu đi trước".
- Tầng IV–VII hiện mờ với chữ **Chưa khai mở · cần Trúc Cơ / Kim Đan / …**.
- Bấm một nút: bảng chi tiết đang có (nguồn, điều kiện, thông thạo, Biến thức) giữ nguyên.
- Trên điện thoại: mỗi nhánh một trang cuộn dọc, chọn nhánh bằng thanh trên cùng.

## 7. Thứ tự làm

| Đợt | Nội dung | Kết quả chơi thử |
| --- | --- | --- |
| **0. Khung cây** | Dữ liệu nhánh, tầng, nút, đường nối. Giao diện cây. Tầng và loại tu khóa. Chiêu mới hiện "chưa khai mở" | Thấy toàn bộ cây, chiêu cũ học và dùng như trước, hồ sơ cũ không đổi |
| **1. Căn Cơ đợt đầu** | 5 thụ động, Linh Khí Hộ Thuẫn, Hồi Xuân Thuật, Thần Thức Tảo Quét | Học, gán ô, dùng trên bản đồ và online |
| **2. Hoàng giai mới** | Đoạn Mạch, Phản Phong, Tỏa Phong Ấn, Phi Kiếm Thuật, Liệt Thạch Thức, Phong Nhận | Thử PvE và PvP từng chiêu |
| **3. Huyền giai mới** | Lưu Vân, Ngự Kiếm Phi Hành, Truy Hồn, Hoành Kiếm, Băng Phách, các tâm pháp LK4–6 | |
| **4. Địa giai hậu kỳ** | 8 chiêu LK6–10, 2 Tuyệt kỹ mới, tâm pháp LK7+ | Có chiêu để học tới Viên Mãn |
| **5. Căn Cơ còn lại** | Thuấn Bộ, Ngưng Thần, Ngũ Hành tiểu thuật | |

Mỗi võ kỹ mới cần dữ liệu, hoạt ảnh, hiệu ứng, mô phỏng trên máy chủ (sát thương phải khớp giữa máy khách và máy chủ) và bài kiểm tra. Vì vậy chia nhỏ để mỗi đợt chơi thử được.

## 8. Đã chốt

1. Đợt đầu làm **Đợt 0 + Đợt 1**.
2. Thuật Căn Cơ chủ động dùng chung ô võ kỹ 2–8.
3. Còn mở: tên và hiệu ứng các chiêu Sắp mở, ô tâm pháp thứ 4 ở Trúc Cơ.

## 9. Bản v3 đã làm: Tham Ngộ theo từng bí kíp

Bản v3 thay cho "mỗi cảnh giới một giai". Bản thiết kế đầy đủ: [Cây kỹ năng v3](https://claude.ai/artifact/VDojKX282NBRa6T7HPiBQZ).

- Mỗi bí kíp có hồ sơ riêng: phẩm (Hoàng/Huyền/Địa/Thiên/Tiên/Thần × Hạ/Trung/Thượng), ngưỡng thử, mốc ngộ 50%, mốc phát huy đủ, linh căn hợp tính. Mã: `src/skills/comprehension.js`, `src/skills/skill-grades.js`.
- Đã chốt: ngộ tính ẩn 3–8; tẩu hỏa chỉ khi tỷ lệ dưới 15%, có cảnh báo, phạt 5 phút; Tâm Đắc +8% mỗi lần thất bại.
- 15 võ kỹ mới có đủ hồ sơ trong `src/skills/sword-designs.js`, hiện "Sắp mở" trong cây, chưa chơi được.
- Cây: cột theo phẩm giai, mỗi nút hiện tỷ lệ theo tu vi người chơi.

Khác bản thiết kế, cần làm tiếp:

- Đạp Tuyết và Kiếm Khí Hộ Thể cho thử từ Phàm Nhân (ngưỡng 0) để người mới không bị chặn.
- Mốc phát huy đủ của chiêu đang có giữ tối đa Trúc Cơ tầng 1, để nhân vật hiện tại không yếu đi.
- Tẩu hỏa chỉ chặn tham ngộ 5 phút, không trừ Chân khí trên máy chủ (máy chủ không lưu Chân khí).
- Chưa làm: cộng tỷ lệ theo nơi (Tàng Vân Các, Kiếm Trủng), đan dược, sư phụ chỉ điểm, thời gian vận công.
- Lực bất tòng tâm chỉ áp cho chiêu ngộ được qua Tham Ngộ khi tu vi còn dưới mốc phát huy đủ (lưu trong `tham-ngo.early`). Chiêu đã học trước bản v3 giữ đủ uy lực. Áp vào đòn Kiếm Tu ở trình duyệt và PvP; sát thương quái do máy chủ PvE tính chưa áp.
