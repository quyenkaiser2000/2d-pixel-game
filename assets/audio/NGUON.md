# Nguồn âm thanh

Nhạc soạn riêng cho game, chơi bằng mẫu thu từ nhạc cụ thật. Mọi kho mẫu đều cho dùng tự do, kể cả thương mại.

| Kho mẫu | Giấy phép | Dùng cho |
|---|---|---|
| [VCSL](https://github.com/sgossner/VCSL) | CC0 1.0 | đàn tranh, tiêu (sáo dọc), hạc cầm, đàn gảy, chuông, chiêng, trống, mõ, chũm chọe |
| [VSCO 2 CE](https://github.com/sgossner/VSCO-2-CE) | CC0 1.0 | dàn dây, sáo ngang, kèn, chiêng nhỏ |
| [aliexpress-erhu](https://github.com/sfzinstruments/aliexpress-erhu) | CC0 1.0 | đàn nhị |
| FluidR3 GM (Frank Wen) | MIT | hợp xướng trong nhạc Thiên Lôi, vài lớp trống, chuông, đàn trong tiếng chiêu |

- `nhac/`: nhạc nền. Đổi tệp thì tăng `edition` trong `src/engine/music.js`.
- `chieu.mp3`, `quai.mp3`: tiếng tạo riêng cho game.

## Sửa nhạc

1. Cài `ffmpeg`, `fluidsynth`, `fluid-soundfont-gm` cùng `numpy scipy mido`.
2. Tải ba kho CC0 ở trên vào một thư mục (khoảng 8 GB), đặt biến `KHO_MAU` trỏ tới đó.
3. Trong `scripts/am-thanh` chạy `python mau.py` một lần để cắt và dò cao độ mẫu, rồi `python bai.py <tên bài>`.
4. Chạy `python xuat.py` để chép vào game. Tiếng chiêu dựng bằng `python tieng.py`.
