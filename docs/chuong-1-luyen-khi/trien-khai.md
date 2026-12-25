# Lộ trình triển khai Chương 1

**Vết Nứt Dưới Trận Nguyệt** bắt đầu ở Luyện Khí tầng 1 và khép lại khi người chơi vượt cửa đột phá. Tầng 1–3 là Sơ kỳ, tầng 4–6 là Trung kỳ, tầng 7–10 là Hậu kỳ. Viên Mãn có bài kiểm tra căn cơ riêng. [Cốt truyện và nhiệm vụ](cot-truyen.md) · [Danh mục sinh vật](sinh-vat.md) · [Bản mô phỏng](mo-phong.html)

Chặng Sơ kỳ trong game kết thúc khi Kỷ Tàng giao đầu mối *Lệnh bài dưới tuyết* ở tầng 4. Luồng này dùng hai bản đồ thật, nhật ký nhiệm vụ, ba lần vận công và hệ thống lưu tiến độ. Việc phụ đang có gồm luyện cọc, giúp các NPC trong Tông Môn và tuần tra Rừng Tuyết. Các hồi từ Trung kỳ trở đi có trong thiết kế và bản mô phỏng.

| Nhiệm vụ trong bản chơi | Bãi quái thường | Mục tiêu |
| --- | --- | --- |
| Chính · Giữ mốc tuần | Hàn Nha Thử ở bờ đông cầu, gần đường tuần | Hạ 3 con rồi kiểm tra mốc tuần. |
| Phụ · Dấu chân dưới băng | Tuyết Đinh Trùng quanh vết rạn ven hồ | Hạ 3 con rồi khảo sát vết rạn. |
| Chính · Trạm tuần tắt lửa | Sương Bì Trư ở đường vào trạm gác | Hạ 3 con rồi kiểm tra dấu của Mạc Tầm. |

Các bãi mở khi đã qua nhập môn và đạt Luyện Khí tầng 2. Mỗi bãi hiện dùng sprite tạm, đòn đánh gần có báo trước và quái hồi sinh tại điểm đứng sau 18 giây. Tiến độ nhiệm vụ tính theo từng vị trí quái trong bãi và lưu sau mỗi lần hạ hợp lệ. Linh khí nhận khi hoàn tất mục tiêu nhiệm vụ.

## Thứ tự triển khai

| Mốc | Công việc và phụ thuộc | Tiêu chí hoàn thành |
| --- | --- | --- |
| **0 · Duyệt nhịp truyện** | Chơi bản mô phỏng từ lễ thức tỉnh tới Nguyệt Đài. Duyệt các cổng tầng, nhiệm vụ bổ sung và cách đọc đòn. Chốt mã địa điểm giữa người phụ trách map và người dựng NPC, hệ thống. | Đi được đến Viên Mãn theo cả hai đường tìm đan. Người thử chỉ ra tầng, bằng chứng hoặc thử luyện còn thiếu và tìm được việc chuẩn bị tại mỗi cửa. |
| **1 · Bản chơi tầng 1–3** | Đặt **Lễ thức tỉnh Linh căn** tại Sơn Môn trước bài nhập môn. Sau đó thêm nhật ký, quy tắc nhận và nộp việc, lưu tiến độ. Tận dụng thử luyện Tông Môn, thao tác **E**, chiến đấu với Tuyết Lang và hồ sơ nhân vật hiện có. Dựng các lựa chọn khám phá, tập kiếm và tuần tra. | Nhân vật mới nhận linh căn rồi chơi liền mạch qua ba tầng, xem báo cáo *Băng ngược dòng* và thấy cửa tầng 4. Đổi map hoặc tải lại giữ nguyên kết quả lễ và bước truyện. |
| **2 · Trung kỳ 4–6** | Tuyết Lang Vương giữ lệnh bài, luyện Giải Hàn Đan, đuổi yêu thú khỏi ba cọc lũ, hạ Thanh Đằng Yêu Tướng cứu Mạc Tầm, hộ tống người về, đấu kiếm tu ấn giả và trụ giữa hàn khí. Thêm việc giữ đường đầm và mở nhánh vật liệu ấn giả ở Xích Phong Sa Mạc. | Có đủ bằng chứng để mở Vọng Triều khi đạt tầng 7. Tiến độ tu luyện có cả đường khám phá lẫn đường giao chiến. Tuyến Sa Mạc, kết quả linh căn và phẩm cấp trang bị đều độc lập với việc mở chặng. |
| **3 · Hậu kỳ 7–9** | Chia việc báo lũ, đặt đèn, cứu dân, kiểm tra trạm ấn và đóng van nhánh thành các mục có thể nghỉ giữa chặng. Dùng diễn biến bến và chuông ở Vọng Triều làm điểm ráp cảnh, đặt Triều Tịch Xà Quân tại khu van. | Người chơi đưa dân đến nơi an toàn, tìm được ít nhất hai cách tích linh khí trong lúc chuẩn bị trước trận và thấy dân cùng mực nước đổi trạng thái sau khi đóng van. |
| **4 · Tầng 10 và Viên Mãn** | Ráp đường từ Vọng Triều về Nguyệt Đài, triển khai trận Hàn Nguyệt Trấn Linh và ba trụ khai ấn. Sau trận mở bài ổn định căn cơ. Sau Viên Mãn mở đường công trạng và đường Đan Phòng. | Sau khi giải quyết hạ lưu và vượt bài thử tầng 9, người chơi có thể vận công lên tầng 10. Hai đường đều cấp được Trúc Cơ Đan. Thử đột phá thất bại mất đúng một viên và giữ Viên Mãn, tu vi, nhiệm vụ. Thành công ghi nhận Trúc Cơ tầng 1 và kết chương. |
| **5 · Chơi xuyên chương** | Thử nhân vật mới, hồ sơ hiện hữu và người chơi quay lại sau khi thoát. Cân nguồn linh khí, thời gian di chuyển, kịch bản NPC và phần thưởng. Hoàn thiện tạo hình, hoạt ảnh, âm thanh theo thứ tự xuất hiện khi các trận mẫu đã đứng vững. | Có thể hoàn thành bằng Kiếm Khí, lướt và trang bị chế tạo thông thường. Những trận tinh anh phụ mở thêm lựa chọn săn nguyên liệu. |

### Bản chơi đầu tiên

1. Tại Sơn Môn, **Đệ tử dẫn đường** hướng dẫn chạm **Đá Thử Linh** bằng **E** hoặc nút tương tác. Lấy kết quả ngẫu nhiên theo hệ thống hiện có, lưu vào hồ sơ rồi hướng dẫn mở bảng Linh căn. Nhân vật mới hoàn tất lễ trước khi được chỉ tới bài thử nhập môn. [Hoạt động Tông Môn](../../src/maps/tong-mon/activities.js) · [Hệ thống Linh căn](../../src/characters/spirit-roots.js)
2. Nối hướng dẫn ba cọc và ba trụ ở Tông Môn với phần nhìn thấy vết lạnh chạy ngược lên ấn. Mở việc khảo sát gần Sơn Môn và Khê Trúc để tích linh khí cho lần lên tầng đầu.
3. Tầng 2 mở nhiệm vụ sang Rừng Tuyết, hạ Tuyết Lang rồi kiểm tra dấu băng. Ghi rõ tín hiệu lấy đà vồ và khoảng an toàn để lướt. Thua có thể hồi phục và thử lại tại lối vào bãi. [Phiên Rừng Tuyết](../../src/maps/snow-session.js) · [Tuyết Lang](../../src/npcs/snow-wolf.js)
4. Tầng 3 đối chiếu hướng băng chảy và nộp báo cáo. Trong khoảng chờ tầng 4, cho chọn giúp người Khê Trúc, khảo sát Rừng Tuyết hoặc nhận việc giang hồ. Vận công chuyển linh khí thành tu vi.
5. Chạy hai trình tự thử cổng *Lệnh bài dưới tuyết*. Một người tích đủ linh khí trước khi nộp báo cáo. Một người nộp báo cáo và vượt thử thách trước khi tích đủ. Khi đã đáp ứng cả hai điều kiện, mỗi người chỉ mở đúng một lượt nhận nhiệm vụ và một lượt nhận thưởng.

## Dữ liệu nhiệm vụ, NPC và lưu game

Mỗi nhiệm vụ có mã ổn định, loại tuyến, điều kiện mở, mục tiêu và sự kiện tương ứng, NPC giao và nhận, mã vị trí trên map, phần thưởng, cờ truyện và điều kiện thử lại. Nhật ký dùng cùng điều kiện với phần nhận việc để hiển thị chính xác mục còn thiếu. Nhiệm vụ có thể ở các trạng thái khóa, có thể nhận, đang làm, chờ báo cáo hoặc đã nộp. Việc giang hồ có mã lượt riêng.

| Bên phát sinh | Dữ liệu tối thiểu | Lời hứa với bên nhận |
| --- | --- | --- |
| Map và tương tác NPC | `mapId`, `anchorId`, `npcId` nếu có, loại tương tác | Mỗi điểm có mã cố định qua các lần sửa tọa độ. Lời thoại đổi theo trạng thái truyện và chỉ ghi nhận khi người chơi hoàn thành tương tác. |
| Lễ Đá Thử Linh | Hồ sơ linh căn thật của nhân vật và mã sự kiện hoàn thành lễ | Dùng kết quả linh căn đã lưu làm điều kiện hoàn thành. Tương tác hoặc tải lại sau lần đầu trả cùng kết quả, kể cả khi mở bảng admin thử linh căn khác. |
| Trận quái hoặc boss | `encounterId`, `attemptId`, kết quả, mã mục tiêu nếu trận có nhiều phần | Phân biệt thắng, thua, rời trận và cách vượt phi sát thương. Xác nhận trận một lần dù sự kiện phát lại sau đổi map. |
| Tu luyện, đồ và phần thưởng | Mã tầng, tiến độ, mã nguyên liệu và mã lần nhận thưởng | Kiểm tra xác nhận đột phá và giữ một lần tiêu đan cho mỗi lượt. Phần thưởng chính tuyến cấp cùng lúc với ghi nhận đã nộp để việc thử lại hoặc tải lại an toàn. |

Lưu lịch sử theo hồ sơ nhân vật, gồm bước đang làm, các bằng chứng xác định, mốc truyện, nhiệm vụ đã nộp, phần thưởng đã cấp và trạng thái đan. Tính lại điều kiện mở khi tải hồ sơ hoặc khi tu vi, bằng chứng hay cờ truyện thay đổi. Lưu bằng chứng và cờ truyện qua đổi map, còn trận chưa thắng bắt đầu lại tại điểm an toàn. Dùng quy ước mã ASCII dạng `chuong-1/<mã nhiệm vụ>` trong tài liệu kỹ thuật, rồi cố định theo bảng cốt truyện trước khi làm phần lưu.

Trước khi lưu Chương 1 thật, cập nhật luồng snapshot và restore cùng cả hai kho tài khoản đang vận hành. Bản khôi phục hiện đã nhận biết cờ cũ ở Tông Môn, Xích Phong và Vọng Triều. Hồ sơ cũ giữ cảnh giới và vật phẩm, nhận công các mục nhập môn có bằng chứng lưu sẵn, rồi được chỉ đến bước truyện còn thiếu. Mốc từng thắng Tuyết Lang hoặc từng đóng van ở nhiệm vụ mới cần bằng chứng đúng phiên bản. Dùng helper tu luyện hiện có để kiểm chứng điều kiện thử đột phá, gồm tu vi 100% tại Viên Mãn, mốc truyện hợp lệ và một viên đan. [Hồ sơ người chơi](../../src/characters/player-save.js) · [SQLite](../../scripts/account-store.mjs) · [PostgreSQL](../../scripts/pg-account-store.mjs) · [Tu luyện](../../src/characters/cultivation.js)

Hồ sơ đã có linh căn thật được công nhận lễ từ dữ liệu sẵn có. Hồ sơ đã bắt đầu nhập môn và còn thiếu linh căn giữ bước đang làm, có thể quay về Đá Thử Linh khi thuận tiện. Với nhân vật mới, yêu cầu hoàn thành lễ áp dụng cho bước chính tuyến nhập môn. Các bản đồ luyện tập vẫn truy cập được.

## Giao việc giữa map và hệ thống

| Khu vực | Người dựng map bàn giao | Người phụ trách hệ thống và NPC bàn giao |
| --- | --- | --- |
| Tông Môn và Khê Trúc | Đặt điểm tương tác Đá Thử Linh ở cạnh Đệ tử dẫn đường, sân cọc, Linh Dược, Tàng Vân Các, ấn môn, chỗ giao tuyến phụ. | Lễ và kết quả linh căn đã lưu, chuỗi lời thoại nhập môn, ba cọc và ba trụ, cờ nhận nhiệm vụ tại Rừng Tuyết và các tuyến phụ có kết thúc riêng. |
| Rừng Tuyết | Điểm an toàn trước cầu, bãi Tuyết Lang, dấu băng và lối về. | Hành vi sói, giới hạn truy đuổi, sự kiện thắng, tương tác dấu băng và báo cáo. |
| Liên Vụ Đàm | Ba vị trí tìm dấu, hành lang dẫn dụ, chỗ Mạc Tầm ẩn nấp và tuyến đưa về. | Nhiệm vụ cứu người, lựa chọn vượt Thanh Đằng Yêu Tướng, lời thoại và sổ bằng chứng. |
| Xích Phong Sa Mạc | Nhánh di tích bên đường, đá khắc và vị trí đặt tinh anh. | Tuyến phụ ấn giả, nhật ký khám phá và phần thưởng riêng. |
| Trấn Vọng Triều | Điểm tập kết dân, bờ an toàn, bệ né sóng, khóa van và trạng thái bến trước/sau đóng van. | Lời thoại Đỗ Vọng, sự kiện cứu dân, quy tắc trận Xà Quân và bằng chứng đóng van. |
| Nguyệt Đài | Đấu trường, ba trụ đọc được từ hướng camera, lối lui, phiên bản trận yên sau phục hồi. | Đợt đòn của hộ vệ, phản hồi từng trụ, kết thúc phục hồi, bài ổn định căn cơ và mở hai đường kiếm đan. |

Đợt thử đầu dùng vùng cảnh báo, hình tạm và nhãn tên cho quái mới. Đòn, thời gian báo hiệu và vùng trúng được duyệt trước khi vẽ sprite. Thay hình sau khi xong thử nghiệm; mã, điểm neo và giãn cách va chạm đi cùng hồ sơ trận. [Thông số bàn giao sinh vật](sinh-vat.md)

## Nhịp tu luyện và kiểm thử

- Tách **linh khí** thu từ hoạt động, **tu vi** tích qua vận công và **chân khí** tiêu trong chiến đấu. Mỗi tầng có một thử thách thực hành mở sau hành động chính tuyến đã dạy cơ chế tương ứng. Người chơi phải hoàn thành thử thách và tích đủ linh khí mới được vận công. Làm sai được thử lại, linh khí và các nhiệm vụ đã xong được giữ. Tầng 10 vẫn cần bài ổn định căn cơ để vào Viên Mãn. Viên Mãn có bài thử và vòng tích lũy riêng trước khi dùng đan.
- Mỗi chặng có chính tuyến, tuyến phụ một lần theo chặng, bốn lựa chọn theo từng tầng và việc giang hồ có thể nhận lại. Bốn lựa chọn theo tầng gồm khảo sát, hộ tống, giao chiến và điều tức. Sau khi lên tầng, người chơi chuyển sang bộ mục tiêu mới. Để người chơi vẫn có cách đi tiếp nếu bỏ một nhánh phụ, mỗi vùng cần có việc giang hồ bù linh khí và một lựa chọn không cần giao chiến.
- Khi cân bản chơi, dùng bảng dưới làm mục tiêu cho số hoạt động có kết quả riêng để bù linh khí sau chính tuyến. Một chuyến có nhiều bước được tính là một hoạt động. Mốc số lượng dành cho chơi thử, còn thời lượng và phần thưởng tích hợp vào game chốt sau khi đo.

| Cửa tu vi | Mục tiêu số hoạt động bổ sung | Nhịp chuẩn bị cần thấy khi chơi thử |
| --- | --- | --- |
| Tầng 1 → 2 và 2 → 3 | Khoảng 5–7 việc mỗi lần lên tầng, cùng một bài thử | Người mới làm được một việc an toàn ở Tông Môn hoặc Khê Trúc trước khi chọn tuần tra hay khảo sát. |
| Tầng 3 → 4 và 6 → 7 | Khoảng 7–10 việc mỗi cửa, cùng điều kiện chính tuyến tương ứng | Người chơi có thể tích linh khí trước hoặc trong khi thu bằng chứng. Nhật ký chỉ rõ còn thiếu linh khí, bài thử hay một bước truyện. |
| Tầng 4 → 5 và 5 → 6 | Khoảng 6–9 việc mỗi lần lên tầng, cùng một bài thử | Đổi loại hoạt động giữa cứu người, khảo sát địa hình và giao chiến. |
| Tầng 7 → 8, 8 → 9 và 9 → 10 | Khoảng 7–11 việc mỗi lần lên tầng, cùng một bài thử | Chia thành nhiều chuyến quanh trấn và các vùng đã mở. Có chỗ hồi sức giữa các trận lớn. |
| Tầng 10 → Viên Mãn | Khoảng 8–12 việc kèm bài thử hồi âm và bài ổn định căn cơ | Người chơi chuẩn bị tu vi và nộp Ấn An Mạch trước khi xác nhận Viên Mãn. |
| Viên Mãn → thử Trúc Cơ | Một chuỗi công trạng hoặc chuỗi Đan Phòng, một bài thử tĩnh thất và vận công đến 100% | Cả hai đường cấp đan có điều kiện xác định. Hoạt động trong chuỗi hỗ trợ phần tu vi còn thiếu. |

Mô phỏng dùng các mốc linh khí lần lượt là **44, 62, 84, 104, 128, 156, 184, 218, 254, 300** và **350** tại Viên Mãn. Một việc giang hồ nhận thưởng đầy đủ ở lượt đầu và khoảng một phần ba khi làm lại trong cùng tầng. Túi giữ tối đa đủ linh khí của tầng hiện tại cộng mức dư tối đa bằng 20% yêu cầu của tầng kế. Các chỉ số thử này nằm trong bản mô phỏng.

- Khi thiếu linh khí, nhật ký chỉ ra nguồn hợp tầng và loại việc đang mở. Mỗi hoạt động thử theo một lượt hoàn thành bình thường, tính cả thời gian đi lại, chuẩn bị và thử lại. Lượt sao chép lời thoại hay đánh lặp một bãi cấp thấp cần cho hiệu quả thấp hơn chuyến điều tra hoặc hợp đồng phù hợp. Nhiệm vụ bắt buộc và nguồn đan có phần thưởng xác định, mọi kết quả thức tỉnh đều vượt được bằng bộ kỹ năng cơ bản.
- Đo riêng thời gian làm nhiệm vụ, di chuyển, vận công và thử lại boss. Dùng ba lượt thử bản tầng 1–3, gồm người chưa chơi, người đã biết phím và hồ sơ lên tầng sẵn. Kiểm tra người chơi tự tìm được hướng đi trong khoảng dừng giữa các hồi. Chốt lượng linh khí thật sau khi có số đo, theo thứ tự ưu tiên sửa chỗ mắc kẹt, nguồn thu đơn điệu và chênh quá lớn giữa các đường.
- Thử nhận và trả việc nhiều lần, thoát lúc đang chiến đấu, tải lại ngay lúc nhận thưởng, tích linh khí trước hoặc sau bằng chứng, xem lời thoại ở phiên bản map trước và sau biến cố. Với lễ đầu game, thử nhân vật mới, nhân vật cũ còn thiếu linh căn, hồ sơ một căn và nhiều căn. Mở thử nghiệm admin trước lễ rồi xác minh nhân vật vẫn đi đúng bước và chỉ nhận một kết quả thật. Với các quái mốc, kiểm tra luôn nút né, vật cản, điểm hồi sinh và phản hồi khi sai cơ chế.
- Chạy hết hai đường đan với túi đầy, bấm xác nhận lặp, hủy hộp xác nhận, thất bại và thử lại. Xác minh đan từ lượt mới, tu vi giữ nguyên sau thất bại và kết chương chỉ được ghi một lần khi thành công.
