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

Map có trận đánh riêng có thể export thêm `createSession(ctx, atlases, input, hud, reducedEffects)`. Phiên Rừng Tuyết lắp địa hình từ `snow-forest.js`, atlas từ `characters/snow-atlases.js`, AI từ `npcs/snow-wolf.js` và hiệu ứng từ `effects/snow-effects.js`. Mỗi lần đổi map, menu tạo một phiên mới.

## Thêm nhân vật hoặc NPC

- **Nhân vật chơi.** Tham khảo `characters/swordsman.js` cho trạng thái và di chuyển, `render-swordsman.js` cho hoạt ảnh, và `atlas.js` cho đường dẫn sprite. Khi game có màn chọn nhân vật, thay bước chọn kiếm khách hiện tại trong `engine/game.js` bằng danh mục các nhân vật.
- **NPC tương tác.** Tạo module có hàm khởi tạo, cập nhật và vẽ trong `npcs/`. Map khai báo vị trí của NPC. Hệ thống hội thoại hoặc AI có thể được lắp vào vòng cập nhật chung trong `engine/game.js`. Bản hiện tại có NPC dạng bù nhìn tập đánh.

## Thêm chiêu và hệ thống mới

- **Bộ chiêu kiếm.** `skills/sword-combo.js` giữ ID, tầm đánh và các mốc chuẩn bị, ra đòn, hồi chiêu và nối đòn. `skills/combat.js` giữ bộ đệm nhập liệu, va chạm và thời điểm tác động. Các hiệu ứng đọc hồ sơ gió của từng đòn.
- **Đòn hoặc vũ khí mới.** Khai báo ID và dữ liệu đòn trong module kỹ năng riêng. Khi thay số đòn trong combo hiện tại, cập nhật hàng sprite tương ứng và cách vẽ vệt chém trong `characters/render-swordsman.js`. Cập nhật luôn mốc thời gian, hiệu ứng theo đòn và các bài kiểm tra.
- **Tính năng ngoài chiến đấu.** Đặt trạng thái và quy tắc vào module riêng, ví dụ `inventory/` hoặc `quests/`, và khởi tạo từ `engine/game.js` khi tích hợp. Dùng ID của map, NPC và chiêu khi cần lưu tiến trình.
