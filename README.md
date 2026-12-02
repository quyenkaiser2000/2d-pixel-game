# Luyện Kiếm · Game Pixel 2D

Game luyện kiếm trên trình duyệt. **Tông Môn** là bản đồ khởi đầu, từ sơn môn nhỏ dưới chân núi đến đại điện và bốn đỉnh bao quanh. Dùng `#tong-mon`, `#rung-tuyet` hoặc `#khe-truc` để mở thẳng một bản đồ. Khi đổi map, nhân vật xuất hiện tại điểm bắt đầu của map mới.

Giữ hai phím hướng cùng lúc để đi, chém hoặc lướt chéo. Ở **Tông Môn**, leo bậc đá tới quảng trường rồi theo hướng dẫn nhập môn. Nhấn **E** hoặc chạm nút tương tác khi đứng gần NPC, linh thảo hay ấn môn.

Trong **Rừng Tuyết**, giữ hai phím hướng cùng lúc để đi và chém chéo. Qua cầu phía tây để đấu Tuyết Lang. Dùng Shift né cú vồ và nối combo khi sói hồi sức.

## Chạy project

Cài Node.js 20 trở lên. Từ thư mục repo, chạy:

```bash
npm start
```

Mở [http://127.0.0.1:8000](http://127.0.0.1:8000). Có thể chạy trực tiếp máy chủ bằng `node scripts/serve.mjs`. Project dùng ES modules và Canvas 2D. Trình duyệt cần địa chỉ HTTP để tải các module, vì mở `index.html` trực tiếp qua `file://` sẽ bị chặn. Máy chủ phát triển có sẵn và không cần cài gói JavaScript. Có thể đưa thư mục project lên máy chủ tĩnh bằng cách giữ nguyên cấu trúc thư mục.

| Thao tác | Bàn phím hoặc chuột |
| --- | --- |
| Di chuyển và chọn hướng chém | WASD hoặc các phím mũi tên |
| Chém và nối ba đòn | J, Space hoặc chuột trái trong khung game |
| Lướt | Shift hoặc nút Lướt |
| Khóa hoặc bỏ khóa Tuyết Lang | Q hoặc nút Khóa mục tiêu |
| Tương tác ở Tông Môn | E hoặc nút hiện khi tới gần |

Trên điện thoại, dùng các nút di chuyển, Chém, Lướt và Khóa mục tiêu trên màn hình.

## Tìm mã theo tính năng

| Thư mục | Trách nhiệm |
| --- | --- |
| `src/maps/` | Danh sách map, địa hình, điểm xuất hiện, va chạm và cách vẽ từng cảnh |
| `src/characters/` | Di chuyển, hướng, hoạt ảnh và sprite của kiếm khách |
| `src/npcs/` | Cọc luyện kiếm, AI Tuyết Lang, máu và khóa mục tiêu |
| `src/skills/` | Dữ liệu bộ chiêu kiếm, xử lý nối đòn, trúng đòn và lướt |
| `src/effects/` | Hạt, gió kiếm, gợn nước và phản ứng của cây, mặt đất |
| `src/engine/` | Vòng lặp, nhập liệu, tải ảnh và lắp ghép mỗi phiên chơi |
| `assets/` | Sprite PNG của nhân vật và từng bản đồ |
| `tests/` | Kiểm tra danh mục, dữ liệu chiêu và chơi trên trình duyệt |

Xem [hướng dẫn mở rộng](docs/mo-rong.md) để thêm map, NPC hay chiêu theo luồng hiện tại.

## Kiểm tra

```bash
npm test
```

Bài kiểm tra trình duyệt dùng Python và Playwright. Thiết lập một lần rồi chạy script từ thư mục repo:

```bash
python -m pip install playwright
python -m playwright install chromium
python tests/browser_smoke.py
```

Có thể đặt `BROWSER_EXECUTABLE` thành đường dẫn Chromium có sẵn. Script tự phục vụ project qua HTTP, kiểm tra bản đồ khởi đầu và thử điều khiển bàn phím lẫn cảm ứng.
