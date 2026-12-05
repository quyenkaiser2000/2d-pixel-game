# Kế hoạch triển khai cốt truyện Luyện Khí

Thiết kế Chương 1 đang dùng nằm ở [Vết Nứt Dưới Trận Nguyệt](chuong-1-luyen-khi/cot-truyen.md), cùng [lộ trình từng bước](chuong-1-luyen-khi/trien-khai.md), [danh mục sinh vật](chuong-1-luyen-khi/sinh-vat.md) và [bản mô phỏng](chuong-1-luyen-khi/mo-phong.html). Bản đề cương ban đầu được lưu bên dưới.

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
