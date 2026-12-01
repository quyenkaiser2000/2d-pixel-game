# Luyện Kiếm · Game Pixel 2D

Game luyện kiếm trên trình duyệt với hai bản đồ **Rừng Tuyết** và **Võ Quán Khê Trúc**. Chọn map bằng nút trên màn hình. Cả hai dùng chung nhân vật, đòn nối ba nhịp và kỹ năng lướt. Bản đồ có đường dẫn riêng qua `#rung-tuyet` và `#khe-truc`. Khi đổi map, nhân vật xuất hiện tại điểm bắt đầu của map mới.

## Chạy project

Cài Node.js 20 trở lên. Từ thư mục repo, chạy:

```bash
npm start
```

Mở [http://127.0.0.1:8000](http://127.0.0.1:8000). Project dùng ES modules và Canvas 2D. Máy chủ phát triển có sẵn và không cần cài gói JavaScript. Có thể đưa thư mục project lên máy chủ tĩnh bằng cách giữ nguyên cấu trúc thư mục.

| Thao tác | Bàn phím hoặc chuột |
| --- | --- |
| Di chuyển và chọn hướng chém | WASD hoặc các phím mũi tên |
| Chém và nối ba đòn | J, Space hoặc chuột trái trong khung game |
| Lướt | Shift hoặc nút Lướt |

Trên điện thoại, dùng các nút di chuyển, Chém và Lướt trên màn hình.

## Tìm mã theo tính năng

| Thư mục | Trách nhiệm |
| --- | --- |
| `src/maps/` | Danh sách map, địa hình, điểm xuất hiện, va chạm và cách vẽ từng cảnh |
| `src/characters/` | Di chuyển, hướng, hoạt ảnh và sprite của kiếm khách |
| `src/npcs/` | Bù nhìn luyện kiếm, trạng thái và phản ứng khi trúng đòn |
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

Có thể đặt `BROWSER_EXECUTABLE` thành đường dẫn Chromium có sẵn. Script tự phục vụ project qua HTTP, chọn cả hai map và thử điều khiển bàn phím lẫn cảm ứng.
