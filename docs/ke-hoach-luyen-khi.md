# Kế hoạch triển khai cốt truyện Luyện Khí

Thiết kế Chương 1 đang dùng nằm ở [Vết Nứt Dưới Trận Nguyệt](chuong-1-luyen-khi/cot-truyen.md), cùng [lộ trình từng bước](chuong-1-luyen-khi/trien-khai.md), [danh mục sinh vật](chuong-1-luyen-khi/sinh-vat.md) và [bản mô phỏng](chuong-1-luyen-khi/mo-phong.html). Bản đề cương ban đầu được lưu bên dưới.

## Kế hoạch hiện tại · Kết thúc nhập môn ở tầng 1 và làm lại bảng Tu vi

### Đợt 1 · Tu vi và kết thúc nhập môn

Giữ đủ các bài nhập môn đến lần tiến Luyện Khí tầng 1 ở Linh Trì. Sau khi tiến tầng thành công, ghi hoàn tất nhập môn và mở bảng Hoạt động. Gỡ việc tự giao chính tuyến sau tầng 1 cùng các cờ truyện cũ đang chặn cổng tiến tầng nhỏ. Hồ sơ đang nhập môn tiếp tục bước hiện tại. Hồ sơ đã lên tầng giữ cảnh giới, tu vi, vật phẩm và thưởng đã nhận. Điều kiện đột phá Trúc Cơ dùng đường chuẩn bị riêng.

**Dùng một popup Tu vi cho cả trong lẫn ngoài Linh Trì.** Nút Tu vi ở HUD, thao tác mở Tu vi tại Linh Trì và luồng nhiệm vụ nhập môn cùng vào popup này. Khung, phông chữ và nút dùng bộ giao diện vàng đồng và xanh đậm của game. Đầu bảng hiện cảnh giới và vị trí, sau đó là danh sách tiến độ từng Linh căn đã thức tỉnh. Làm nổi căn đang dẫn khí và hiện tốc độ tại chỗ. Linh thạch và đan cần dùng nằm gần các nút thao tác. Footer giữ vị trí khi nội dung cuộn trên màn hình thấp.

| Trạng thái | Nội dung chính | Hành động |
| --- | --- | --- |
| **Ngoài Linh Trì** | Tu vi hiện tại và tốc độ **0,001%/giây**. | **Vận công** hoặc **Dừng vận công** là nút chính. **Đến Linh Trì** là nút phụ cùng kiểu khung. |
| **Trong map Linh Trì, còn trên bờ** | Ghi rõ vị trí trên bờ và tốc độ hiện tại. | Có **Xuống Linh Trì** để dẫn tới vùng nước. |
| **Trong vùng nước Linh Trì** | Tốc độ **1% mỗi 10 giây** cho căn đang luyện, hoặc **1,5% mỗi 10 giây** khi tăng tốc. | Vận công là nút chính. **Dùng Linh thạch** cho chọn số lượng, hiện thời lượng nạp thêm và đếm ngược khi đang tăng tốc. |
| **Đủ tu vi và đủ điều kiện** | Hiện tầng sắp đạt. | Nút chính thành **Tiến tầng** hoặc **Đột phá Trúc Cơ**. Khi xác nhận, đóng popup, chạy hoạt ảnh, báo kết quả rồi mở lại Tu vi. |
| **Chưa đủ điều kiện** | Hiện một dòng chỉ rõ bước còn thiếu. | Cho dẫn đến bước có thể làm, chẳng hạn học Pháp quyết, hoàn thành bài nhập môn hoặc xuống vùng nước cho lần tiến tầng 1. |

Kiểm tra cả lần đầu lên tầng 1, người chơi đã qua nhập môn, ngoài hồ, trên bờ, trong hồ, đang vận công, dùng linh thạch và lỗi khi máy chủ xác nhận. [Hai luồng mở Tu vi hiện tại](https://github.com/quyenkaiser2000/2d-pixel-game/blob/615568f/src/main.js#L1047-L1078)

#### Tốc độ Tu vi, Linh thạch và từng Linh căn

- Áp dụng **1% mỗi 10 giây trong vùng nước Linh Trì**. Kế hoạch tạm giữ mức **0,001%/giây** ngoài hồ để Linh Trì có vai trò riêng. Tích liên tục theo thời gian. UI hiển thị **số nguyên làm tròn xuống**, chỉ hiện 100% khi đã đầy thật. Chưa chốt hạn mức ngày. Đo tốc độ mới cùng yêu cầu đầy từng căn trước khi thêm hạn mức.
- **Linh thạch Hạ phẩm ×1,5 trong 60 giây vận công mỗi viên.** Chọn số lượng để dùng một lần. Nhiều viên nối thời lượng với nhau, chẳng hạn 5 viên cho 5 phút. Tạm dừng bộ đếm khi dừng vận công, rời vùng nước hoặc căn đang luyện đã đầy. Số giây còn lại giữ qua đổi căn, tải lại và tiến tầng.
- Mỗi **Linh căn đã thức tỉnh có tiến độ riêng trong tầng hiện tại**. Một phiên chỉ tăng căn đang chọn. Căn đầy thì dừng và hiện nút chọn căn tiếp theo. Muốn tiến tầng cần mọi căn đang sở hữu đủ 100%. Thức tỉnh thêm căn thì căn mới bắt đầu ở 0% của tầng hiện tại. Khi tiến tầng thành công, bắt đầu tiến độ mới cho từng căn.
- Dữ liệu cũ có một thanh chung. Phương án chuyển dữ liệu là giữ cảnh giới và đưa phần trăm cũ vào căn đang dẫn khí. Giữ số giây Linh thạch còn lại và Trúc Cơ Đan đã có. Các căn khác bắt đầu từ 0% của tầng đang luyện.

#### Luyện Đan

Mỗi lần tiến tầng cần tiêu **một viên đan tương ứng** khi máy chủ xác nhận thành công. Sau bài rèn và kiểm tra Phòng ngự, Phàm Nhân hái Linh thảo tại Linh Dược Các rồi luyện Nhập Môn Đan trong Đan Phòng. Khi đứng dưới nước Linh Trì, bấm **Dùng Nhập Môn Đan** trong bảng Tu Vi để lên thẳng Luyện Khí tầng 1 từ bất kỳ mức Tu Vi nào. Yêu cầu đầy từng Linh căn bắt đầu từ lần tiến lên tầng 2. Sau đó Luyện Khí Sơ kỳ, Trung kỳ và Hậu kỳ có công thức riêng. **Trúc Cơ Đan** dành cho đột phá từ Viên Mãn lên Trúc Cơ. Bảng Tu vi hiện tên viên đan cần và số đang có ngay cạnh nút Tiến tầng.

**Đan Phòng** có nút riêng trên thanh chức năng. Bảng Tu Vi chỉ hiển thị viên đan cần dùng và số lượng đang có. Đan Phòng dùng luồng quen thuộc của Chế tạo trang bị. Chọn công thức, kiểm tra tồn kho, xem nguồn nguyên liệu và xác nhận luyện. Linh dược lấy từ thu thập và ủy thác. Yêu đan lấy từ quái đủ điều kiện. Phụ liệu đến từ bãi săn, phó bản hoặc trao đổi. Đề xuất cho công thức đan tiến tầng bản đầu thành công khi nộp đủ nguyên liệu.

Máy chủ giữ tiến độ từng căn, thời gian Linh thạch, tồn kho đan và giao dịch luyện đan. Kiểm tra đúng phiên chơi, số nguyên liệu và điều kiện cảnh giới. Trừ đan cùng lần ghi cảnh giới và reset tiến độ để gửi lại yêu cầu chỉ tính một lần. Bản lưu thông thường của trình duyệt không được ghi đè các giá trị này.

### Các đợt hoạt động sau nhập môn

1. **Nhiệm vụ Tông Môn ngày.** Mỗi ngày có việc đánh quái thật như dẹp bãi hoặc săn tinh anh và việc thực địa như thu thập hoặc tiếp tế. Bài chém cọc, nối đòn và đỡ đòn thuộc sân tập hoặc buổi học chiêu.
2. **Nhiệm vụ đường.** Người chơi đăng món cần và treo tiền hoặc vật phẩm. Máy chủ giữ thưởng, trao đổi một lần khi có người nộp đủ, hoàn lại khi hủy hoặc hết hạn.
3. **Phó bản Động Băng Mạch.** Mở thường trực, có nhánh quặng và nhánh bia kiếm, thưởng thêm luân phiên theo ngày.
4. **Boss thế giới.** Thử trận chung tại Rừng Tuyết, với lịch, máu, đóng góp và thưởng do máy chủ giữ. Dùng kết quả để mở rộng sang Long Lân và boss biển.

## Lộ trình chính tuyến trước khi chốt kết thúc ở tầng 1

Bản rà soát dựa trên [commit 615568f](https://github.com/quyenkaiser2000/2d-pixel-game/tree/615568f). Phạm vi ưu tiên là **Kiếm tu từ Luyện Khí đến Trúc Cơ**, dùng cốt truyện **Vết Nứt Dưới Trận Nguyệt**. Ráp một đoạn chơi hoàn chỉnh và xác nhận nhịp trước khi mở chặng tiếp theo.

**Điểm lệch cần xử lý trước.** Code gán tầng cho các nhiệm vụ theo vị trí trong danh sách. Vì vậy Tuyết Lang đang gắn tầng 3, Băng ngược dòng tầng 7 và Lệnh bài dưới tuyết tầng 9. Cốt truyện dự kiến đánh Tuyết Lang ở tầng 2, nộp báo cáo ở tầng 3 và nhận đầu mối lệnh bài ở tầng 4. Ghi điều kiện mở trực tiếp trên từng nhiệm vụ và định nghĩa riêng mốc cần để tiến cảnh. Nhận công các cờ nhiệm vụ cũ đã có, giữ nguyên cảnh giới và phần thưởng của hồ sơ hiện hữu. [Mốc nhiệm vụ trong code](../src/quests/chapter-one.js)

| Đợt | Tuyến chính và nội dung chơi song song | Mốc nghiệm thu |
| --- | --- | --- |
| **0 · Rà nhập môn và cổng tầng** | Giữ tuyến đang có từ thức tỉnh, học Pháp quyết, luyện kiếm, rèn mặc áo tới Linh Trì lên tầng 1. Hướng dẫn bắt buộc chỉ khóa thao tác cần dạy. Gắn điều kiện theo từng bước thay cho vị trí danh sách. | Hồ sơ mới và cũ vào được đúng bước. Nhật ký chỉ rõ điều kiện còn thiếu. Đổi map hoặc tải lại giữ tiến độ và phần thưởng chỉ cấp một lần. |
| **1 · Sơ kỳ 1–3** | Tầng 1 xử lý ấn môn và nhận lệnh tuần. Tầng 2 qua cầu, khóa mục tiêu, đánh Tuyết Lang và lấy mẫu. Tầng 3 đối chứng mẫu, tìm dấu Mạc Tầm và nộp báo cáo. Làm **Ủy thác ngày**, một mục tiêu **rèn trang bị** và một nhánh thử được của **Động Băng Mạch** để người chơi tự chọn việc giữa các mốc. | Có thể chơi từ tầng 1 đến cửa tầng 4. Một buổi chưa lên tầng vẫn đạt mục tiêu về trang bị, bí kíp hoặc săn quái. Đo thời gian chơi thật trước khi chỉnh tốc độ tu vi. |
| **2 · Trung kỳ 4–6** | Tầng 4 lấy và đối chiếu Lệnh Bài Khuyết. Tầng 5 khảo sát cọc lũ ở Liên Vụ Đàm, đưa Mạc Tầm ra ngoài và thu Mảnh Ấn Thật. Tầng 6 đối chiếu sổ ở Tàng Vân Các để mở chặng Vọng Triều. Xích Phong Sa Mạc có nhánh điều tra ấn giả và nguồn vật liệu riêng. | Theo được đường bằng chứng từ Rừng Tuyết đến Vọng Triều. Hoàn thành khám phá Sa Mạc vẫn lưu theo tuyến riêng. |
| **3 · Hậu kỳ 7–9** | Tầng 7 đọc mực nước và chốt đường sơ tán. Tầng 8 đặt đèn, đưa dân về bến cao và nhận Bản Ghi Đổi Dòng. Tầng 9 thử tời, vượt khu van và đóng van hạ lưu. | Cứu dân, xử lý van và nộp bằng chứng tạo thay đổi đọc được ở Trấn Vọng Triều. Tiến độ giữ qua đổi map và tải lại. |
| **4 · Tầng 10, Viên Mãn và Trúc Cơ** | Dùng ba bằng chứng để phục hồi Nguyệt Đài. Sau trận làm bài ổn định căn cơ. Khi Viên Mãn, chọn nhận đan qua công trạng hoặc tự luyện theo đơn phương. Người chơi xác nhận thử đột phá. | Hai đường đều kiếm được đan. Xác nhận và cấp thưởng xử lý một lần. Quy tắc kết quả và thử lại cần chốt trước khi thay luồng tiến cảnh hiện hành. |

**Nhịp và phạm vi song song.** Mốc Luyện Khí 1 → 3 hiện cần 600 linh khí. Với tốc độ Linh Trì 10 linh khí/giây, riêng phần vận công chỉ khoảng một phút nếu không tăng tốc, trước khi tính nhiệm vụ và di chuyển. Giữ mục tiêu vài buổi có kết quả ở Sơ kỳ, đo săn, rèn, bí cảnh và vận công riêng rồi mới cân tốc độ. Vận công ngoài Linh Trì tiếp tục theo mức hiện có. Tuyết Lang tập kích, boss thế giới, thử luyện tuần và mùa nằm trong tuyến hoạt động ở dưới. Côn Bắc Minh, map biển và Côn Bằng là nhánh nội dung riêng. Bản main đã có thú cưỡi Côn và hoạt ảnh cưỡi, còn Vô Nhai Hải chưa có trong danh mục bản đồ. [Thông số tu vi](../src/characters/intro-cultivation.js) · [Danh mục bản đồ](../src/maps/index.js)

**Điểm cần chốt khi đụng tới nhập môn.** Bản hiện tại vẫn dùng bài chọn hệ dẫn khí và chiêu Linh căn đang có. Thiết kế mới là tự chọn Linh căn bằng vật phẩm và nhận bị động. Khi sửa hệ Linh căn, cập nhật đồng thời bài hướng dẫn và giữ quyền đi tiếp của hồ sơ cũ.

## Ghi chú thảo luận về vòng chơi Kiếm tu

Phạm vi thiết kế hiện tại là **Kiếm tu, từ Luyện Khí đến Trúc Cơ**. Dùng **Luyện Khí tầng 1–3** để thiết kế vòng chơi đầu tiên. Chính tuyến giới thiệu nơi săn, Xưởng rèn và thử luyện. Sau phần giới thiệu, người chơi tự chọn mục tiêu. Một buổi chơi ở nguyên tầng vẫn phải có kết quả cụ thể, như hoàn thành một món trang bị, học một biến thức hoặc cùng nhóm hạ tinh anh.

| Hoạt động | Mục đích trong vòng chơi |
| --- | --- |
| Săn quái và tinh anh | Chọn bãi theo nguyên liệu cần, học đòn từng loài và có mục tiêu để lập nhóm. |
| Thu thập và chế tạo | Dùng quặng, linh dược và vật liệu săn được để chuẩn bị đồ. Cân nhắc trao đổi nguyên liệu giữa người chơi. |
| Thăm dò bí cảnh | Chọn đường lấy nguyên liệu hoặc vào sâu lấy bí kíp. Dùng trang bị và chiêu đã chuẩn bị để vượt thử thách. |
| Luyện kiếm và thử thách | Tập một cách đánh cụ thể, thử biến thức, rồi đem vào giao tranh. Kỹ năng chơi có thể mở bí kíp và thành tựu. |
| Sinh hoạt Tông Môn | Trở về chuẩn bị chuyến đi, tìm nhóm, nhận ủy thác hoặc tỉ thí tự chọn. |

**Vòng mẫu:** Tông Môn → Rừng Tuyết → Xưởng rèn → một bí cảnh ngắn. Ví dụ, người chơi ở tầng 3 muốn rèn kiếm thiên về đâm xuyên. Họ xem công thức, đi lấy quặng và tự chọn săn tinh anh cùng bạn hoặc trao đổi vật liệu. Rèn xong, họ thử thanh kiếm trong bí cảnh có quái đi thành hàng. Kết quả là có kiếm mới, hiểu thêm cách đánh và biết chuyến sau muốn tìm bí kíp nào.

- **Tu vi và nội dung song song.** Vận công mở cảnh giới. Săn, rèn, khám phá và luyện kiếm cho tiến độ ngay trong tầng hiện tại. Năm phút đầu đủ để chọn mục tiêu và bắt đầu chuyến đầu tiên. Tầng 3 dự kiến phải có nội dung cho vài buổi chơi. Đo một vòng chơi thực tế trước khi cân tốc độ tu vi.
- **Mỗi tầng có thay đổi đáng cảm nhận.** Có thể mở chiêu, cách nối đòn, biến thức hoặc tình huống giao tranh mới. Tầng thấp cần đủ thời gian để các chiêu và trang bị của tầng đó có đất dùng.
- **Linh căn là bị động.** Người chơi dùng vật phẩm để tự chọn Linh căn muốn thức tỉnh. Linh căn bổ trợ bộ kiếm và không chiếm ô kỹ năng chủ động.

**Còn cần bàn:** mục tiêu và phần thưởng của từng buổi ở tầng 1–3, bãi săn và tinh anh đầu tiên, công thức rèn mẫu, bố cục bí cảnh, nguồn bí kíp, cách chia thưởng nhóm, phạm vi trao đổi và thời lượng thực tế trước khi tiến tầng. Đây là ghi chú thiết kế để bàn tiếp.

## Hoạt động, sự kiện và boss thế giới

Giữ săn bãi, thu thập, rèn đồ, khám phá và tỉ thí mở thường trực. Bảng **Hoạt động** là một icon cạnh **Thành tựu**, bên trái minimap. Bảng cho người chơi thấy hoạt động đang mở, lượt kế tiếp, nơi tham gia, thời lượng ước tính, quy mô nhóm và phần thưởng. Khi đang giao tranh, người chơi nhận một thông báo nhỏ để tự mở bảng sau.

| Hoạt động | Nhịp mở và nội dung | Phần thưởng đề xuất |
| --- | --- | --- |
| **Ủy thác ngày** | Chọn việc ngắn ở Tông Môn. Ví dụ, lấy nhựa tùng để sửa ba đèn ở Bậc Tùng Nhai, hái linh dược hoặc lần dấu vuốt trong tuyết để săn tinh anh. Giữ tiến độ khi dừng giữa buổi. | Quặng, dược liệu hoặc vật liệu rèn theo việc đã nhận. |
| **Bí cảnh ngày** | **Động Băng Mạch** mở thường trực cho 1–3 người. Thưởng thêm luân phiên theo ngày giữa nhánh quặng và nhánh bia kiếm. Nhánh quặng có giao tranh ngắn, nhánh bia có cơ quan và hộ vệ. Hai nhánh gặp ở cửa cuối, nơi nhóm có thể kết thúc chuyến hoặc vào sâu săn tinh anh. | Nguyên liệu đặc trưng từ nhánh quặng, nguồn bí kíp hoặc biến thức từ nhánh bia kiếm. |
| **Biến cố ngoài bản đồ** | **Tuyết Lang tập kích** mở nhiều lượt trong ngày. Chuông trạm gác báo sự kiện. Người chơi giữ đường rút và hộ tống đệ tử, chia nhau thắp đèn trấn, rồi đánh sói đầu đàn khi đường tới bãi đá mở. Cân nhắc giới hạn chỉ số người vượt xa khu vực. | Tính đóng góp khi giao chiến, hộ tống và giữ mục tiêu. Lượt đầu có thưởng đáng kể, các lượt sau vẫn có vật liệu thường để người chơi giúp bạn. |
| **Boss thế giới** | **Bạch Nha Lang Vương** xuất hiện ở Rừng Tuyết theo nhiều khung giờ. Đây là trận công cộng lớn có chung thanh máu và pha đánh. Người chơi có thể tham gia trực tiếp khi đến khu săn. | Thưởng cá nhân theo đóng góp. Nanh Lang Vương đổi vật liệu hoặc vật phẩm ngoại hình. Có thể thêm mốc thưởng tuần và danh hiệu theo điều kiện thắng. |
| **Thử luyện tuần** | **Kiếm Đài** có thử thách đổi theo tuần, như giữ hai lối vào, bảo vệ trận nhãn hoặc đấu một chuỗi tinh anh. Người chơi chọn lúc vào trong tuần. | Bí kíp hoặc danh hiệu theo mốc thử luyện. |
| **Đại sự theo mùa** | **Lễ Hội Nguyệt Đài** kéo dài nhiều ngày. Tông Môn đổi cảnh, người chơi thắp đèn và góp vào mục tiêu chung theo một tuyến truyện ngắn. | Danh hiệu Giới hạn, khung và ngoại trang. Chiêu nền Kiếm tu vẫn có nguồn truyền thụ và thử luyện thường trực. |

### Bạch Nha Lang Vương

Trạm gác báo trước giờ xuất hiện và minimap đánh dấu khu săn. Người chơi Luyện Khí Sơ kỳ có việc vừa sức trong trận. Người đến muộn có thể tham gia khi còn đủ thời gian ghi nhận đóng góp.

1. **Vồ xuyên bãi.** Boss chốt hướng, báo một dải nguy hiểm, vồ rồi hãm chân. Người chơi né ngang và phản công trong nhịp hồi.
2. **Gọi bầy.** Sói nhỏ đánh vào đèn trấn. Một nhóm giữ đèn, nhóm còn lại kéo hướng boss ra khỏi lối vào.
3. **Phá giáp băng.** Giáp nứt tạo một khoảng dồn sát thương. Có thể trao thành tựu riêng nếu hạ boss khi cả hai đèn vẫn sáng.

Máy chủ quyết định lịch xuất hiện, máu, va chạm, chuyển pha, đóng góp và quyền nhận thưởng. Ghi nhận sát thương boss, dọn sói nhỏ và giữ đèn. Chốt ngưỡng đóng góp, phạm vi chia sẻ trận, lịch mở và giới hạn thưởng khi thiết kế chi tiết.

**Phạm vi vòng chơi đầu tiên** gồm Ủy thác ngày, Động Băng Mạch và Tuyết Lang tập kích cho tầng 1–3. Boss thế giới là hạng mục riêng cần thiết kế cùng vòng chơi vì dùng chung Rừng Tuyết. Thử luyện tuần và lễ hội theo mùa mở rộng sau khi chốt nhịp chơi thường trực.

## Mục tiêu và phạm vi

Triển khai **Hàn Mạch dưới Nguyệt Đài** thành một phần truyện chơi được, từ lúc kiếm khách nhập môn ở Tông Môn đến khi đóng van nhánh, cứu thôn hạ lưu, đạt Luyện Khí Viên Mãn và thử đột phá. Cảnh giới lên chậm và khó. Mỗi nút thắt lớn cần cho người chơi thấy mình đang chuẩn bị để đi đâu, học gì hoặc nhận trách nhiệm nào.

Phạm vi gồm **Luyện Khí tầng 1–10, Luyện Khí Viên Mãn và kết quả đột phá**. Thành công ghi nhận Trúc Cơ tầng 1 và khép phần truyện này. Cốt truyện Trúc Cơ thuộc phần tiếp theo.

## Luật đã chốt

- Theo dõi tầng tu vi và tiến độ chính tuyến riêng. Đạt tầng yêu cầu vẫn cần hoàn thành các điều kiện cốt truyện. Hoàn thành việc chính trước khi đủ tầng thì nhật ký hiển thị điều kiện còn thiếu.
- Chính tuyến mở theo chặng. Trong lúc chờ, người chơi có thể làm tuyến phụ, nhận việc giang hồ, khám phá và tu luyện. Nếu một nhiệm vụ là điều kiện bắt buộc, ghi rõ trong nhật ký.
- Phân biệt **linh khí** thu từ hoạt động, **tu vi** tích lũy qua vận công và **chân khí** dùng trong chiến đấu. Cân lượng linh khí để nhiều kiểu hoạt động có thể nuôi tiến độ tu luyện.
- Tầng 10 là giới hạn tu vi của cảnh giới. Đạt **Viên Mãn** còn cần vượt bài ổn định căn cơ.
- Đột phá Trúc Cơ bắt buộc có **Trúc Cơ Đan**. Người chơi tự xác nhận dùng đan. Thất bại mất đúng một viên, giữ nguyên tu vi Viên Mãn và các mốc truyện. Có thể kiếm viên khác bằng công trạng mới hoặc nguyên liệu cho mẻ mới trên tuyến đã mở.

## Điểm xuất phát trong game

Tông Môn có NPC hướng dẫn, thử luyện, linh thảo, HUD nhiệm vụ và tương tác bằng **E**. Rừng Tuyết có đường qua cầu và trận Tuyết Lang. Bản chơi đầu tiên tận dụng những địa điểm và cơ chế này. [Hoạt động Tông Môn](../src/maps/tong-mon/activities.js) · [Danh mục bản đồ](../src/maps/index.js)

Tiến độ kể chuyện cần đi theo hồ sơ người chơi. Luồng hiện tại tạo phiên mới khi đổi bản đồ, nên hồ sơ sẽ giữ tầng, tu vi, nhiệm vụ, vật phẩm và phần thưởng đã nhận qua cả đổi bản đồ lẫn tải lại trang. [Luồng đổi bản đồ](../src/main.js)

## Bảng nhiệm vụ cần chuẩn bị

Mỗi nhiệm vụ cần ghi mã cố định, chặng, tuyến, điều kiện mở, NPC, địa điểm, việc cần làm, sự kiện xác nhận hoàn thành, phần thưởng và thay đổi trong thế giới. Phân biệt **chính tuyến**, **tuyến phụ có câu chuyện riêng** và **việc giang hồ có thể làm lại**. Ghi rõ phần thưởng nào chỉ nhận một lần.

Ví dụ, **Lệnh bài dưới tuyết** là nhiệm vụ chính tầng 4. Điều kiện mở là đạt Luyện Khí tầng 4 và đã nộp báo cáo *Băng ngược dòng*. Người chơi có thể làm việc phụ hoặc khám phá để thu linh khí, vận công lên tầng 4, rồi quay lại nhận lệnh. Cả hai thứ tự hoàn thành điều kiện đều phải mở nhiệm vụ đúng.

## Các mốc triển khai và nghiệm thu

| Mốc | Phần cần dựng | Điều kiện nghiệm thu |
| --- | --- | --- |
| **A. Nền dùng chung** | Hồ sơ lưu tiến độ, nhật ký và điều kiện mở, ghi nhận tương tác và chiến đấu, cấp thưởng một lần. | Nhận việc ở một bản đồ, hoàn thành ở bản đồ khác, tải lại vẫn giữ tiến độ. Nộp hoặc tải lại nhiều lần chỉ nhận một phần thưởng. |
| **B. Tầng 1–3 và cửa tầng 4** | Nhập môn → tuần cầu → Tuyết Lang → dấu băng ngược dòng → báo cáo. Có một tuyến phụ ngắn và lượt vận công đầu tiên. | Chơi được từ nhân vật mới đến cuối hồi I. Nhật ký cho thấy vì sao chính tuyến dừng. Người chơi có nguồn linh khí để lên tầng 4 và mở hồi tiếp theo. |
| **C. Tầng 4–6** | Tìm lệnh bài, cứu Mạc Tầm, đối chiếu sổ Nguyệt Đài. Dựng nhiệm vụ điều tra, cứu người và bài vận công chống hàn khí. | Lên tầng trước hoặc tìm đủ bằng chứng trước đều mở đúng chặng. NPC đổi lời thoại theo những việc đã hoàn thành. |
| **D. Tầng 7–10** | Điều tra trạm ấn, cứu dân, đóng van nhánh. Mở hai đường kiếm đan là lập công để được cấp hoặc theo Đan Phòng để tự luyện. | Thôn thay đổi sau khi đóng van. Cả hai con đường đều có thể tự hoàn tất để nhận Trúc Cơ Đan. |
| **E. Viên Mãn và đột phá** | Bài ổn định căn cơ, kiểm tra đan, xác nhận dùng, kết quả và đường thử lại. | Kiểm tra cả thắng lẫn thua. Thua mất đúng một viên, giữ tu vi và mốc truyện, rồi có thể kiếm thêm đan. Thắng ghi nhận Trúc Cơ tầng 1. |
| **F. Chơi xuyên suốt và cân độ khó** | Rà lời thoại, chỉ dẫn, điểm kẹt, nguồn linh khí và nhịp lên tầng qua từng hồi. | Người chơi hiểu mình còn thiếu tu vi, công pháp, bằng chứng hay tài nguyên. Có nhiều việc để chọn khi chuẩn bị cho nút thắt tiếp theo. |

## Phân công và điểm bàn giao

| Phạm vi | Trách nhiệm |
| --- | --- |
| **Nhân vật, NPC, quái và hệ thống** | Phụ trách kiếm khách, NPC và tạo hình liên quan, lời thoại, quy tắc tương tác, hành vi quái, kiếm chiêu, tu luyện, mục tiêu nhiệm vụ và phần thưởng. |
| **Bản đồ** | Dựng địa hình, đường đi, vị trí đặt NPC và quái theo yêu cầu, điểm tương tác, cổng, lối về và cảnh quan trước và sau biến cố. |
| **Bàn giao chung** | Chốt mã bản đồ, mã NPC, mã địa điểm, vùng kích hoạt, điểm xuất hiện và các trạng thái cảnh quan cần thể hiện. Bản đồ cung cấp vị trí và báo sự kiện. Hệ thống quyết định sự kiện có cập nhật nhiệm vụ hoặc trao thưởng hay không. |

Ví dụ, *Dấu băng ở suối* có mã cố định ở Rừng Tuyết và được kiểm tra bằng **E**. Người dựng map có thể dời dấu băng để hợp đường đi, còn hệ thống dùng mã đã thống nhất để ghi nhận tiến độ.

## Bước tiếp theo

Chốt bảng nhiệm vụ chi tiết **tầng 1–3 và cửa mở tầng 4**, gồm lời thoại NPC, điểm tương tác trên hai bản đồ và điều kiện mở cụ thể. Sau đó dựng một lượt từ nhập môn đến báo cáo Tuyết Lang, kiểm tra khả năng đổi bản đồ, lưu tiến độ và tiếp tục tu luyện trong khoảng dừng của chính tuyến trước khi mở rộng các hồi sau.
