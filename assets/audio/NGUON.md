# Nguồn âm thanh

- `nhac/`: nhạc soạn riêng cho game, dựng bằng bộ nhạc cụ **FluidR3 GM** (Frank Wen, giấy phép MIT).
- `chieu.mp3`, `quai.mp3`: tiếng tạo riêng cho game. Vài lớp trống, chuông, đàn lấy từ cùng bộ FluidR3 GM.

Muốn sửa: cài `fluidsynth`, `fluid-soundfont-gm`, `ffmpeg` cùng `numpy scipy mido`, rồi trong `scripts/am-thanh` chạy
`python bai.py <tên bài>` cho nhạc, `python tieng.py` cho tiếng, cuối cùng `python xuat.py`.
