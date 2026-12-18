# Thanh Liên 1,5× · Ba thức kiếm tám hướng ở Tông Môn

Chạy `node prototypes/thanh-lien/bundle.cjs` từ thư mục gốc để tạo ba tệp mở trực tiếp trong Edge hoặc Chrome. Bản thử dùng địa hình, vật cản và camera Tông Môn của dự án. Không cần máy chủ hay tài khoản.

- `test-results/thanh-lien-dai-chien.html` mở thẳng trận đấu kiếm kỹ ở cảnh giới Trúc Cơ.
- `test-results/thanh-lien-dau-lam-phong.html` mở thẳng trận đấu với Lam Phong trên sân hoa sen trước cổng.
- `test-results/thanh-lien-combo-8-huong.html` mở sân tập với bia cố định.

## Đại chiến kiếm tu

Nhấn **M** để mở trận kiếm kỹ, **N** để xem lại, **B** để tự điều khiển Thanh Liên. Âm thanh trong trình duyệt được bật sau lần nhấn phím hoặc chạm màn hình đầu tiên. Dùng **T** để xem chậm 0,5×.

Hai bên mặc định là Trúc Cơ tầng 1, dùng linh căn Thủy và Thổ, khởi đầu với 2.820 máu, 895 chân khí và 185 thể lực. Mỗi bên có tám ô chiêu. Lam Phong dùng Thiên Kiếm Liệt Địa thay cho Vạn Kiếm Quy Tông ở ô cuối. Các nút kiếm kỹ khóa mục tiêu vào đối thủ. Vị trí va chạm được tính lại khi chiêu đến nơi.

| Phím | Chiêu của Thanh Liên | Cách dùng |
|---|---|---|
| J | Kiếm Khí | Giữ để nối ba đòn cận chiến |
| K | Phá Phong Kiếm | Lao xuyên đối thủ |
| 1 | Ngự Kiếm Phi Hồng | Phóng 20 thanh kiếm vào vị trí đối thủ ở từng nhịp |
| 2 | Lưỡng Nghi Hồi Kiếm | Quét ba vòng, thu về tâm rồi tỏa kiếm |
| 3 | Thiên Kiếm Trảm | Tụ kiếm và bổ theo một đường thẳng |
| 4 | Kiếm Vực | Mở trận tại vị trí thi triển, gây khống chế và sát thương theo nhịp |
| 5 | Kiếm Khí Hộ Thể | Đỡ toàn bộ một lần thi triển kỹ năng trong 4 giây chờ, kể cả các nhịp sau |
| 6 | Vạn Kiếm Quy Tông | Bay lên, phóng bốn đợt phi kiếm rồi giáng thần kiếm xuống vùng đã chọn |

[cultivator.js](cultivator.js) nối sổ chiêu, chân khí, hồi chiêu, hộ thể và sát thương với [bộ xử lý chiến đấu hiện có](../../src/skills/combat.js). Hiệu ứng trên mặt đất và trên không dùng các lớp vẽ kỹ năng của game. Thanh Liên và Lam Phong dùng lại các tư thế kiếm theo nhịp của từng kỹ năng. Trong mô phỏng, máy xử lý va chạm ở 120 bước mỗi giây. Không có độ trễ mạng hay xác nhận từ máy chủ.

Lần trúng đầu của Kiếm Vực dùng luật PvP với 650 ms khống chế và làm chậm 30% trong 1,5 giây tính từ lúc trúng. Nếu đang ở 50–160 ms của cú lướt, người chơi thoát khống chế nhưng vẫn chịu sát thương. Hộ thể không bị tiêu hao khi trúng chém thường.

## Đấu với Lam Phong

- **N** mở trận tự động mới. **B** hoặc một phím di chuyển, ra đòn hay lướt cho phép tiếp quản Thanh Liên giữa trận. **B** khi đang điều khiển hoặc sau khi trận kết thúc sẽ bắt đầu một trận tự đấu mới. **T** chuyển tốc độ phát. **R** trở về sân tập.
- [Lam Phong](duel-ai.js) áp sát, đổi góc, đọc tư thế lấy đà, thử các điểm đáp hợp lệ và đánh trả khi có cơ hội. Hai bên dùng cùng lệnh di chuyển, chém và lướt. Khi tự điều khiển, có thể bấm **K** dùng Phá Phong Kiếm. Khi không giữ hướng, Thanh Liên tự nhắm đối thủ.
- [Trận đấu](duel.js) chạy cục bộ ở 120 bước mỗi giây. Hai bên có cùng chỉ số khởi đầu. Vị trí được lấy mẫu trước khi xử lý hai đòn cùng nhịp. Máy quay đi theo trung điểm và giới hạn sân tập giữ hai nhân vật trong quảng trường. Tông Môn trong game chính vẫn là vùng an toàn.
- [Luật PvP](../../src/net/pvp-rules.js) xác định vùng chém và điểm đáp của cú lướt sau va chạm với địa hình. Chỉ tính né khi điểm xuất phát trong vùng chém và điểm đáp ở ngoài. Ba đòn liên tiếp trúng cùng mục tiêu, cách nhau tối đa 750 ms, gây ngã 400 ms. Bộ đếm **Phản công** ghi nhận đòn trúng đầu tiên trong 0,92 giây sau một lần né thành công. Đây là thống kê của bản thử, không cộng sát thương.

## Xem và điều khiển

- **P** hoặc **Combo 8 hướng** chạy bài diễn quanh một bia cố định trước cổng Tông Môn. Thanh Liên đánh khi đang chạy, vòng qua vai bia ngay sau đòn thứ ba và chạy tiếp sang hướng kế tiếp. Dùng **T** để xem ở tốc độ 0,5×, **R** để trở về vị trí ban đầu.
- **V** chuyển giữa **PvP mô phỏng** và **Bia thường**, đồng thời đặt lại sân. Bấm vào nền sân để đặt bia ở vị trí muốn thử. Bia có thể nhận nhiều chuỗi đòn để đo sát thương cộng dồn.
- **J** xuất một đòn. Bấm J ba lần liên tiếp hoặc giữ J để đánh đủ ba thức. Trên điện thoại, chạm hoặc giữ nút **Liên chiêu**. Lệnh chờ giữ hướng đã chọn khi bấm. Bấm nền sân để đặt bia tập, bấm la bàn để chọn hướng.
- **WASD** hoặc các phím mũi tên di chuyển. Giữ hai phím để chạy chéo. **H** xem vòng chạy tám hướng, **Space** lướt và **K** dùng Phá Phong Kiếm.

## Bước chạy trên sân

Ở tỷ lệ 1,5×, Thanh Liên đi 50 đơn vị mặt đất giữa hai lần đặt chân liên tiếp và 100 đơn vị cho một vòng đủ hai chân. Khi chạy hết tốc độ, nhịp là 2,73 bước mỗi giây. Tốc độ ngang vẫn là 136,5 và tốc độ dọc là 102 đơn vị bản đồ mỗi giây.

- [stride.js](stride.js) tính nhịp từ quãng đường thật sau khi kiểm tra vật cản, có bù độ thu ngắn theo chiều sâu. Trong pha chịu lực, độ lệch của bàn chân so với nhân vật thay đổi ngược chiều với quãng đường đi được để giữ đế giày trên cùng điểm sân.
- [boots.js](boots.js) dùng chung hình bàn chân khi tiếp đất và khi thân đi qua chân trụ. Khớp gối, cổ chân và bóng tiếp xúc được căn theo từng góc. Khi đổi hướng, chân trụ được đặt lại theo hướng di chuyển mới.
- [sole-data.js](sole-data.js) lưu các điểm đế giày theo từng hình. [sword-poses.js](sword-poses.js) dùng chân sau làm trụ khi lấy đà, sau đó giữ mũi chân trước tại điểm tiếp đất trong 50, 52 và 79 ms theo thứ tự ba đòn. Bù theo quãng đường thực tế nên chém hụt hay đụng tường vẫn giữ được điểm trụ. Góc xoay được áp dụng cho cả chuôi và mũi kiếm.
- `node --test --test-isolation=none prototypes/thanh-lien/motion.test.js prototypes/thanh-lien/duel.test.js` kiểm tra bước chân, điểm trụ, điểm đáp bị chặn, phản công, ngã, hồi phục, tiếp quản nhân vật và kết quả trận đấu ở nhiều tốc độ khung hình.
- [motion.test.js](motion.test.js) kiểm tra độ dài bước và tọa độ chân trụ ở cả tám hướng tại 24, 60 và 144 khung hình/giây, cùng các trường hợp đẩy nhẹ cần, đụng tường và chạy dọc tường.

## Nhịp từng thức

Các mốc tính từ đầu mỗi thức theo [bộ chiêu Kiếm Tu](../../src/skills/sword-combo.js). Khi trúng, nhân vật giữ ngắn tư thế ra đòn trong lúc bộ đếm chiêu và bước chân vẫn tiến theo thời gian. Đánh hụt bỏ qua phần giữ tư thế và tia va chạm.

| Thức | Chạm | Giữ tư thế khi trúng | Nối đòn | Kết thúc |
| --- | ---: | ---: | ---: | ---: |
| 1 · Hoành Trảm | 135 ms | 14 ms | 258 ms | 290 ms |
| 2 · Nghịch Vũ | 164 ms | 24 ms | 287 ms | 320 ms |
| 3 · Xuyên Tuyết | 224 ms | 50 ms | — | 460 ms |

- Khi nối ngay, ba lần xét trúng diễn ra ở 135, 422 và 769 ms từ đầu chuỗi. Hết thức ba ở 1.005 ms. Lần mở chuỗi kế tiếp sớm nhất là 1.228 ms tính từ lúc bắt đầu thức một.
- Giữ hướng chạy để điều khiển cả trong khi chém. [Bộ xử lý chiến đấu](../../src/skills/combat.js) dùng [hệ số di chuyển](../../src/skills/sword-motion.js) 70%, 60% và 35%, tăng dần về 100% trong pha thu kiếm. Buông hướng thì chiêu tự bước vào theo tầm quy định. Mỗi đòn giữ hướng đã nhận, bước chạy có thể đổi hướng độc lập.
- [Nhịp tư thế](../../src/skills/sword-poses.js) điều khiển độ nghiêng, hạ gối và thu kiếm. Khi tiếp tục chạy, bước chân trở lại trong phần cuối của pha thu kiếm. Quãng đường di chuyển suốt ba thức đã được tính vào đúng nhịp chạy.
- Mỗi góc có chín hình chiến đấu riêng cùng hai tư thế chuyển tiếp. Điểm đỡ chân, chuôi và mũi kiếm được đặt riêng cho từng hình. Giữ kích thước 1,5× trong không gian bản đồ. Mức thu phóng trên màn hình vẫn thay đổi theo camera Tông Môn.
- Đòn đánh thường và Phá Phong Kiếm dùng lại tư thế đâm theo hướng. Kỹ năng K đưa nhân vật lao dọc đường kiếm, còn Xuyên Tuyết chỉ bước tới ngắn và phóng kiếm khí.

## Mã và hình nguồn

- [Bộ hình, lời nhắc ImageGen và các tệp tọa độ](COMBAT-ART.md).
- `motion.js` xử lý quán tính, lệnh chờ, hướng và va chạm. `sword-poses.js` chọn hình. `effects.js` vẽ vệt chém, đường đâm và phản hồi va chạm. `sparring.js` điều khiển bài diễn qua cùng cơ chế nhận lệnh với người chơi.
- `locomotion.js` xử lý đứng, chớp mắt, nhịp thở và chạy. `tour.js` là bài chạy. `main.js` kết nối giao diện với `stage.js` và `actor.js`.
- Chạy `node prototypes/thanh-lien/motion.test.js` để kiểm tra tư thế, vùng ảnh, mốc ra đòn, lệnh chờ, vật cản và đường chạy trước cổng.

## Phạm vi

Đây là sân thử độc lập trên bản đồ an toàn Tông Môn. [practice.js](practice.js) xét bia cố định theo [vùng đánh của game](../../src/net/pvp-rules.js), đường đi qua địa hình và [công thức sát thương](../../src/skills/combat-stats.js). Tỷ lệ ảnh 1,5× chỉ thay đổi kích thước hiển thị.

- PvP mô phỏng dùng chỉ số Luyện Khí tầng 1 cho cả hai phía, công 10 và thủ 3. Bia được bù 4 đơn vị theo quy tắc cận chiến PvP. Ba lần trúng liên tiếp cùng bia cách nhau tối đa 750 ms mỗi lần gây 3 + 4 + 6 sát thương và đánh ngã 400 ms. Đánh hụt hoặc đặt lại bia sẽ ngắt chuỗi trúng.
- Bia thường có thủ 0, không bù tầm, nhận 4 + 5 + 6 sát thương. Cả hai chế độ đo sát thương cơ bản, bỏ qua chí mạng ngẫu nhiên, trang bị và thiên phú.
- Đánh thường miễn phí. Lướt dùng 20 thể lực. K dùng 6 chân khí, hồi 4 giây theo [Phá Phong Kiếm](../../src/skills/pha-phong-kiem.js). Bản thử dùng bộ quản lý tài nguyên và lệnh chờ của game.
- Bia đứng yên, không phản công hay né và không có giới hạn máu. Bản thử không kết nối máy chủ, không mô phỏng độ trễ và không mở PK ở Tông Môn.
