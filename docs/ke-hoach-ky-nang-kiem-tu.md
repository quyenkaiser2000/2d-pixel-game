# Kế hoạch kỹ năng Kiếm Tu

> **Bản đã triển khai** có 22 võ kỹ, 15 tâm pháp, 5 bậc thông thạo và 3 bộ chiêu. Mỗi võ kỹ mở hai Biến thức ở 60 điểm. Nhất Kiếm Cách Thế, Kiếm Dẫn Tinh Hà và Vạn Kiếm Quy Tông dùng 100 Kiếm Ý để thi triển Tuyệt kỹ. Ba hướng [Kiếm Đạo](../README.md#ba-hướng-kiếm-đạo) mở từ Luyện Khí tầng 4. Dẫn Khí Quy Kiếm là tâm pháp. Xem [cách chơi Kiếm Phổ](../README.md#kiếm-phổ) và [danh mục hiện hành](../src/skills/sword-study.js). Các phần bên dưới lưu lại ý tưởng thiết kế ban đầu.

## Giai và cấp của võ kỹ

Mỗi võ kỹ được xếp theo **giai** và **cấp**. Thứ tự đề xuất cho khung hiện tại là **Hoàng → Huyền → Địa → Thiên**. Mỗi giai có ba cấp **Hạ → Trung → Thượng**. Trên sổ kỹ năng hiển thị tên đầy đủ như **Ngự Kiếm Phi Hồng · Huyền giai Thượng cấp**.

Phẩm cấp mô tả độ hiếm, độ phức tạp khi thi triển và sức ảnh hưởng của võ kỹ. Cảnh giới như Luyện Khí hay Trúc Cơ là tiến độ của nhân vật. Một bí kíp có thể yêu cầu tu vi tối thiểu lúc học, tùy chiêu. Các ngưỡng cụ thể sẽ được chốt cùng nguồn học.

Ở bản thử đầu, đề xuất **mỗi võ kỹ có một phẩm cấp cố định và học một lần**. Người chơi có thể học thẳng một chiêu Huyền giai Trung cấp khi tìm được bí kíp và đáp ứng yêu cầu của chiêu. Nếu về sau muốn luyện một chiêu lên Hạ, Trung, Thượng, thử trước với một chiêu chủ lực có truyền thừa rõ ràng và giữ cùng ô kỹ năng. Phần này vẫn đang mở để bàn, cùng với số linh kiếm, kích thước hiệu ứng và hệ số sát thương.

## Đề xuất cách học võ kỹ

Dùng một luồng chung **tìm nguồn học → xem điều kiện → xác nhận học → gán vào ô**. Tông Môn dạy những chiêu nền tảng. Nhiệm vụ và khám phá mở thêm lựa chọn dành cho từng lối đánh. Mỗi chiêu có một nguồn chính trong bản thử để người chơi biết mình cần đi đâu.

| Nguồn học | Người chơi làm gì | Chiêu phù hợp |
| --- | --- | --- |
| **Kiếm sư truyền thụ** | Học qua đối thoại hoặc thử một động tác trên sân tập Tông Môn. Sau khi hoàn thành, Kiếm sư mở quyền học trong sổ. | Chiêu nhập môn, bộ pháp, điểm mạch, phản đòn. |
| **Bí kíp từ nhiệm vụ hoặc khám phá** | Nhận bí kíp khi xong một tuyến phụ hoặc tìm được điểm cất giấu được gợi ý. Có thể mang về trước, xem điều kiện còn thiếu và học sau. | Kiếm trận, linh kiếm, các chiêu bổ sung cho một lối đánh. |
| **Truyền thừa qua thử luyện** | Gặp người truyền thụ hoặc tìm di tích, tập cơ chế của chiêu, rồi hoàn thành một thử luyện có phần thưởng xác định. | Đại chiêu cần đọc vùng báo, căn thời điểm hoặc chọn đúng vị trí. |

- **Võ kỹ đầu tiên**. Giữ Kiếm Khí có sẵn ở ô 1. Kiếm sư hướng dẫn ba thức và cho thử Phá Phong Kiếm qua một bài đâm theo hàng cọc ở sân tập. Qua bài thì học và gán Phá Phong Kiếm vào ô trống.
- **Võ kỹ tìm được ngoài Tông Môn**. Ví dụ, một việc phụ quanh Rừng Tuyết mở đường lấy bí kíp Lưỡng Nghi Hồi Kiếm. Sổ ghi người chơi đã có bí kíp và chỉ rõ điều kiện còn thiếu. Học xong có thể về sân tập để thử pha xoay, thu rồi tản kiếm.
- **Võ kỹ truyền thừa**. Ví dụ, thử luyện Thiên Kiếm Liệt Địa cho người chơi tập chốt điểm giáng kiếm và đánh trúng tâm. Vượt bài thử thì nhận quyền học. Tu vi tối thiểu, nếu cần, được ghi ngay từ lúc mở thử luyện.

Sổ kỹ năng cần hiển thị **chưa tìm thấy nguồn học**, **đã mở nguồn và còn thiếu điều kiện**, **có thể học** hoặc **đã học**. Trong bản thử, ưu tiên phần thưởng rõ ràng sau nhiệm vụ và giữ công sức rèn luyện ở những bài tập trực tiếp dạy cách dùng chiêu.

## Danh mục dự kiến từ nhập môn đến Trúc Cơ

Giữ tám chiêu hiện có và năm ý tưởng bổ sung. Việc xếp giai, cấp và chọn nguồn dưới đây dùng để thảo luận. Các chiêu tạo thế hoặc phòng thủ có thể vẫn hữu dụng khi người chơi đã học đại chiêu giai cao hơn.

| Võ kỹ | Giai và cấp đề xuất | Vai trò | Nguồn học đề xuất |
| --- | --- | --- | --- |
| **Kiếm Khí** · Hiện có | Hoàng giai Hạ cấp | Ba thức cận chiến. Xuyên Tuyết tiến bước đâm theo đường hẹp. | Có sẵn khi nhập môn, Kiếm sư hướng dẫn. |
| **Phá Phong Kiếm** | Hoàng giai Hạ cấp | Hạ vai, chĩa mũi kiếm và lao thẳng, đâm mỗi mục tiêu dọc đường một lần. | Bài đâm theo hàng cọc ở sân tập Tông Môn. |
| **Đoạn Mạch Kiếm** · Mới | Hoàng giai Trung cấp | Áp sát và điểm mạch để ngắt pha vận chiêu cho phép gián đoạn. | Kiếm sư dạy qua bài đọc động tác vận chiêu. |
| **Phản Phong Thức** · Mới | Hoàng giai Thượng cấp | Đón một nhát cận chiến từ trước mặt, phản kiếm nếu căn đúng nhịp. | Thử luyện phản đòn với Kiếm sư. |
| **Tỏa Phong Ấn** · Mới | Hoàng giai Thượng cấp | Đặt một nét kiếm ấn ở lối hẹp, làm chậm kẻ địch đầu tiên băng qua. | Bí kíp từ tuyến phụ liên quan đến trạm gác. |
| **Lưỡng Nghi Hồi Kiếm** · Hiện có | Huyền giai Hạ cấp | Xoay sáu kiếm quanh điểm thi triển, thu về chém tâm rồi tản sáu hướng để gỡ vây. | Bí kíp từ một việc phụ ở Rừng Tuyết. |
| **Kiếm Khí Hộ Thể** · Hiện có | Huyền giai Hạ cấp | Đỡ trọn lần thi triển đầu tiên của một kỹ năng địch trúng người. | Bài luyện phòng thủ ở Tông Môn. |
| **Linh Kiếm Hộ Thân** · Hiện có | Huyền giai Trung cấp | Duy trì sức ép bằng linh kiếm bay theo sau lưng, phóng rồi quay về. | Bí kíp từ nhiệm vụ thu phục linh kiếm. |
| **Dẫn Khí Quy Kiếm** · Mới | Huyền giai Trung cấp | Thu kiếm lấy hơi, hoàn chân khí khi hoàn thành chuỗi Kiếm Khí và đánh trúng thức cuối. | Bài luyện nối ba thức của Kiếm sư. |
| **Ngự Kiếm Phi Hồng** · Hiện có | Huyền giai Thượng cấp | Phóng một tràng kiếm rồi nổ cuối ở vùng đánh dấu, ép mục tiêu di chuyển. | Truyền thụ sau bài điều khiển kiếm ở xa. |
| **Kiếm Vực** · Hiện có | Huyền giai Thượng cấp | Dựng kiếm trận để khống chế một khu vực. Khi cân PvP, ưu tiên dấu báo và cơ hội thoát vùng. | Thử luyện dựng kiếm trận. |
| **Thiên Kiếm Trảm** · Hiện có | Địa giai Hạ cấp | Hội thành cự kiếm rồi bổ xuống theo một dải thẳng dài. | Truyền thừa với bài chém qua hàng mục tiêu. |
| **Thiên Kiếm Liệt Địa** · Hiện có | Địa giai Trung cấp | Đại kiếm cắm vào điểm đã chốt, gây sát thương dồn ở tâm và chấn động vành ngoài. | Truyền thừa với bài ngắm điểm giáng kiếm. |

### Dành cho phần sau

Game có dữ liệu đến Trúc Cơ tầng 1. Để mở Địa giai Thượng cấp và các cấp Thiên giai sau khi có nội dung phù hợp. Ba ý tưởng dự trữ là **Kiếm Tâm Thông Minh** đọc nhịp và cường hóa thức kiếm kế tiếp, **Nhất Tuyến Đoạn Giang** rút kiếm đánh qua điểm cắt hẹp, và **Quy Nhất Kiếm Ý** tích kiếm ý bằng ba thức Kiếm Khí rồi giải phóng trong một nhát. Xếp phẩm cấp cho chúng khi thiết kế phần đó.

## Vai trò trong bộ chiêu

- **Đi bản đồ**. Phá Phong Kiếm lao qua hàng quái, Lưỡng Nghi Hồi Kiếm gỡ vây, Ngự Kiếm Phi Hồng dọn cụm và Linh Kiếm Hộ Thân duy trì sát thương khi di chuyển.
- **Đấu tay đôi**. Phá Phong Kiếm mở giao tranh bằng một nhát đâm thẳng. Đoạn Mạch Kiếm bắt vận chiêu. Phản Phong Thức dùng để đọc nhát cận chiến, Kiếm Khí Hộ Thể dùng để đỡ một kỹ năng dự đoán trước, và Tỏa Phong Ấn giúp cắt đường truy đuổi.
- **Đánh thủ lĩnh**. Kiếm Khí và Linh Kiếm Hộ Thân giữ sát thương giữa các pha. Dẫn Khí Quy Kiếm hoàn chân khí khi có đủ thời gian nối ba thức. Chọn Thiên Kiếm Liệt Địa để đánh dồn vào tâm hoặc Thiên Kiếm Trảm để chém cùng lúc các mục tiêu trong một dải.

Kiếm Khí giữ ô 1. Bảy ô còn lại dùng cho các kỹ năng chủ động đã học, gồm cả kỹ năng linh căn phù hợp. Khi kiểm tra cân bằng, so sát thương trúng tâm và trúng một phần, mức chân khí, nhịp hồi, thời gian hở thế và cửa né trong PvP. Giữ chất thép và vệt linh khí ngọc của bộ chiêu, dùng hình vùng đánh khác nhau để người chơi đọc được từng đòn.

## Thứ tự thực hiện

| Bước | Nội dung | Mốc chơi thử |
| --- | --- | --- |
| **1. Chốt quy tắc học** | Duyệt cách xếp giai, cấp và phương án một phẩm cấp cố định ở bản đầu. Chọn nguồn học và điều kiện cho hai chiêu mẫu. | Biết người chơi lấy võ kỹ ở đâu, cần gì để học và học xong làm gì. |
| **2. Dựng luồng học qua Kiếm sư** | Dùng Kiếm Khí làm bài nhập môn rồi đưa Phá Phong Kiếm vào luồng nhận truyền thụ, xác nhận học và gán ô. | Nhân vật mới học được qua bài tập. Tải lại hoặc đổi bản đồ vẫn giữ chiêu và ô đã gán. |
| **3. Thử nguồn bí kíp** | Dùng một chiêu hiện có như Lưỡng Nghi Hồi Kiếm để thử lấy bí kíp từ việc phụ, xem điều kiện và học. Giữ quyền sử dụng của các hồ sơ đã học chiêu. | Người chơi lấy bí kíp trước rồi học sau được. Màn hình giải thích đúng điều kiện còn thiếu. |
| **4. Mở dần danh mục** | Từng đợt làm Đoạn Mạch Kiếm, Phản Phong Thức, Tỏa Phong Ấn và Dẫn Khí Quy Kiếm. Gắn nguồn học cho các chiêu hiện có theo mạch truyện. | Từng chiêu được chơi thử PvE và PvP theo đúng vai trò trước khi sang đợt kế. |
| **5. Thử truyền thừa đại chiêu** | Dùng một chiêu Địa giai để làm bài thử luyện mẫu. Rà lại điều kiện tu vi sau khi chơi qua các nguồn học thấp hơn. | Bài thử dạy người chơi một cách dùng chiêu và chỉ cấp quyền học một lần. |

Phương án học hiện là bản đề xuất. Phần tăng tiến theo tu vi được bàn ở mốc riêng sau khi đã chơi thử cách nhận và học võ kỹ.

[Danh mục chiêu hiện có](../src/skills/skill-catalog.js) · [Sổ kỹ năng](../src/skills/skill-book.js) · [Tông Môn](../src/maps/tong-mon/layout.js) · [Kế hoạch cốt truyện Luyện Khí](ke-hoach-luyen-khi.md)
