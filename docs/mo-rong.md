# Mở rộng project Luyện Kiếm

## Thêm map

1. Tạo module trong `src/maps/`. Tham khảo `khe-truc.js` cho cấu trúc map luyện kiếm dùng vòng lặp chung, hoặc `snow-session.js` cho map có trận đánh và HUD riêng.
2. Đặt sprite riêng của map vào `assets/maps/<id>/`. Thêm map trong `src/maps/index.js` với ID ổn định, tên hiển thị, hàm `load` và các ảnh cần nạp. Menu và đường dẫn tự lấy dữ liệu từ đây.
3. Export `createMap(ctx, atlases)`. Hàm khởi tạo map cần cung cấp các nhóm dữ liệu sau.

| Dữ liệu hoặc hàm | Vai trò |
| --- | --- |
| `title`, `spawn`, `mapWidth`, `mapHeight` | Tên HUD, điểm xuất hiện và kích thước thế giới |
| `ground`, `objects`, `trainingPosts`, `terrainNoise` | Canvas nền, vật thể theo tọa độ thế giới, mục tiêu luyện và nhiễu bề mặt |
| `canWalk`, `leavesFootprint`, `emitsDashDust` | Va chạm và điều kiện xuất hiện hiệu ứng |
| `environment` | Màu, vùng phản ứng của bề mặt và vùng có thể tạo gợn nước |
| `createRenderer(character, renderer, effects)` | Tạo camera và trả hàm vẽ `(dt, time)` cho vòng lặp chung |

Sắp xếp vật thể theo tọa độ chân trên trục Y để nhân vật đi được trước hoặc sau chúng. Hãy kiểm tra điểm xuất hiện, vùng va chạm, camera sát biên và khung hình điện thoại của từng map.

Map có trận đánh riêng có thể export thêm `createSession(ctx, atlases, input, hud, reducedEffects)`. Cả phiên riêng và vòng lặp mặc định trong `engine/game.js` đều dùng `createCombat` từ `skills/combat.js` và `createSwordsmanRenderer` từ `characters/render-swordsman.js`. Phiên Rừng Tuyết truyền các hàm kiểm tra khả năng ra đòn, hướng khóa mục tiêu và trúng đòn để tích hợp Tuyết Lang. Map cung cấp va chạm, mục tiêu và hiệu ứng địa hình. Mỗi lần đổi map, menu tạo một phiên mới.

## Thêm nhân vật hoặc NPC

- **Nhân vật chơi.** Tham khảo `characters/swordsman.js` cho trạng thái và di chuyển, `characters/swordsman-poses.js` cho sprite và tư thế theo tám hướng, và `characters/atlas.js` cho đường dẫn sprite dùng chung.
- **NPC tương tác.** Tạo module có hàm khởi tạo, cập nhật và vẽ trong `npcs/`. Map khai báo vị trí của NPC. Hệ thống hội thoại hoặc AI có thể được lắp vào vòng cập nhật chung trong `engine/game.js`. Bản hiện tại có NPC dạng bù nhìn tập đánh.

## Quái và boss PvE mới

Mỗi quái hoặc boss mới có một trạng thái chung cho mọi người trong cùng khu vực online. Máy chủ tính di chuyển, máu, mục tiêu, nhịp ra đòn và hồi sinh. Client gửi lệnh điều khiển và dùng trạng thái máy chủ để vẽ. Khi báo đòn, giữ mục tiêu tới khi đòn kết thúc và gửi kết quả riêng cho từng người có mặt trong trận. Tham khảo [boss Hồ Lõi](../scripts/pve-ice-boss.mjs) và [di chuyển phía máy chủ](../scripts/pve-motion.mjs).

## Thêm chiêu và hệ thống mới

- **Bộ chiêu kiếm.** `skills/sword-combo.js` giữ ID, tầm đánh và các mốc chuẩn bị, ra đòn, hồi chiêu và nối đòn. `skills/combat.js` giữ bộ đệm nhập liệu, va chạm và thời điểm tác động. Các hiệu ứng đọc hồ sơ gió của từng đòn.
- **Đòn hoặc vũ khí mới.** Khai báo ID và dữ liệu đòn trong module kỹ năng riêng. Khi thay số đòn trong combo hiện tại, cập nhật hàng sprite tương ứng và cách vẽ vệt chém trong `characters/render-swordsman.js`. Cập nhật luôn mốc thời gian, hiệu ứng theo đòn và các bài kiểm tra.
- **Tính năng ngoài chiến đấu.** Đặt trạng thái và quy tắc vào module riêng, ví dụ `inventory/` hoặc `quests/`, và khởi tạo từ `engine/game.js` khi tích hợp. Dùng ID của map, NPC và chiêu khi cần lưu tiến trình.

## Gắn thức tỉnh Linh căn vào nhiệm vụ

Khi nhiệm vụ xác nhận thức tỉnh, gọi `player.awakenSpiritRoots()` để gieo và lưu kết quả theo ID nhân vật. Các lần gọi tiếp theo lấy kết quả đã lưu. [Danh mục và tỷ lệ Linh căn](../src/characters/spirit-roots.js)

Bảng Linh căn dùng hồ sơ để hiện thiên phú và kỹ năng của từng hệ. Các mục này đang ở dạng xem trước. Bảng admin trong Tu vi cho thêm, bỏ hoặc gieo lại trên hồ sơ thử của phiên chạy. Nút hoàn tác đưa bảng Linh căn về hồ sơ nhân vật đã lưu.

## Cân bằng chỉ số chiến đấu

Bảng gốc trong [cultivation-tiers.js](../src/characters/cultivation-tiers.js) bắt đầu ở **100 Máu, 60 Chân khí, 100 Thể lực, 10 Tấn công và 3 Phòng ngự**. Chỉ số tăng dần trong từng kỳ. Khi sang Trung kỳ, Hậu kỳ, Viên Mãn hoặc Trúc Cơ, chiến lực gốc tăng khoảng 1,8 đến 2 lần so với mốc ngay trước đó.

- **Sát thương.** Dùng [combat-stats.js](../src/skills/combat-stats.js) cho cả đòn của người chơi và quái. Sát thương trước khi làm tròn bằng Tấn công × hệ số đòn × `40 / (40 + Phòng ngự)`. 40 Phòng ngự giảm 50% sát thương. Đòn đã trúng có Tấn công và hệ số dương gây ít nhất 1 sát thương. Bảng nhân vật tính tổng combo ở 0 Phòng ngự để dễ so sánh.
- **Tài nguyên và chiến lực.** Mỗi lượt lướt tiêu 20 Thể lực. Chiến lực so sánh sát thương combo, lượng sát thương có thể chịu và số lượt lướt liền với mốc nhập môn, theo trọng số 55/35/10. Kiếm Khí cơ bản dùng miễn phí, nên Chân khí chưa góp vào chiến lực.
- **Trang bị.** Chỉ số cuối bằng chỉ số cảnh giới cộng chỉ số từng món đã cường hóa và hiệu ứng bộ đang kích hoạt. Phẩm chất và cường hóa giữ phần lẻ đến hai chữ số. Khi đặt chỉ số cho bộ đồ mới, kiểm tra mức tăng khi mặc cả bộ ở kỳ phù hợp và so với sức mạnh gốc của kỳ kế tiếp.
- **Cường hóa.** Cộng dồn tỷ lệ trên chỉ số gốc của món theo [các mốc cường hóa](../src/characters/equipment-growth.js). Tấn công hưởng toàn bộ mức tăng, Máu và Chân khí hưởng 65%, Phòng ngự 30% và Thể lực 25%. Ở +10, Tấn công của món tăng 116%, còn Phòng ngự tăng 34,8%.
- **Quái.** Dùng Tuyết Lang làm mốc mở đầu với 78 Máu, 12 Tấn công và 5 Phòng ngự. Kiếm tu tầng 1 dùng kiếm gỗ hạ Tuyết Lang sau bốn đòn nếu nối đủ combo. Khi thêm quái, tính thử số đòn cần để hạ quái và sức chịu đòn của người chơi ở kỳ dự kiến, rồi kiểm tra lại trong trận.
