// Khi game được cập nhật lúc trang đang mở, trình duyệt vẫn giữ các module cũ đã tải
// (vd. tong-mon/terrain-field.js), còn bản đồ mở sau đó lại tải file mới. File mới cần
// một export mà module cũ chưa có, nên import lỗi. Thử lại không giúp gì, chỉ tải lại trang.
const staleImport = [
  /does not provide an export named/i, // Chrome, Edge
  /import not found/i, // Firefox
  /ambiguous indirect export/i, // Firefox
  /importing binding name .* is not found/i // Safari
];

export function isStaleCodeError(error) {
  const message = error?.message ?? String(error ?? '');
  return staleImport.some(pattern => pattern.test(message));
}

export function staleCodeMessage(mapName) {
  return `Game vừa được cập nhật trong lúc trang đang mở. Tải lại trang để vào ${mapName}.`;
}
