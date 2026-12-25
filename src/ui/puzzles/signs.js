// Ký hiệu của đội tuần, vẽ bằng nét trong ô 40x40 để khắc lên bài, lên bảng ký hiệu hay lên sổ đều được.
const strokes = {
  sen:'M20 8C14 14 13 22 20 30C27 22 26 14 20 8ZM13 14C7 18 8 26 19 30M27 14C33 18 32 26 21 30M7 22C5 28 11 32 20 31C29 32 35 28 33 22M11 36C17 34 23 34 29 36',
  song:'M4 14C8 8 13 8 17 14C21 20 26 20 30 14C32 11 34 10 37 11M4 23C8 17 13 17 17 23C21 29 26 29 30 23C32 20 34 19 37 20M4 32C8 26 13 26 17 32C21 38 26 38 30 32C32 29 34 28 37 29',
  coc:'M16 4V37M22 4V37M16 4L19 1L22 4M16 13H22M16 20H22M16 27H22M22 8H32M32 8V14M29 14H35L34 20H30ZM11 37H27',
  truc:'M14 38V27M14 24V14M14 11V3M12 25.500H16M12 12.500H16M25 38V24M25 21V9M23 22.500H27M14 13C20 13 23 9 24 4C18 5 15 8 14 13M25 23C31 22 34 18 35 13C29 14 26 18 25 23M14 26C8 25 5 21 4 16C10 17 13 21 14 26',
  nha:'M3 18C9 16 14 11 20 4C26 11 31 16 37 18M8 17V35M32 17V35M5 35H35M16 35V24H24V35M8 21H32',
  da:'M3 34L9 20L17 15L22 24L24 34ZM17 15L22 6L31 9L36 22L38 34H24M9 20L14 25M31 9L28 18'
};
const paths = new Map();

export function drawSign(g, id, x, y, size, color, width = 2.6) {
  if (!paths.has(id)) paths.set(id, new Path2D(strokes[id]));
  g.save();
  g.translate(x - size / 2, y - size / 2);
  g.scale(size / 40, size / 40);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = g.lineJoin = 'round';
  g.stroke(paths.get(id));
  g.restore();
}

// Ảnh tĩnh cho bảng ký hiệu, nét rõ trên màn hình nhiều điểm ảnh.
export function signImage(id, size, color) {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = size * 2;
  sprite.style.width = sprite.style.height = `${size}px`;
  sprite.setAttribute('aria-hidden', 'true');
  drawSign(sprite.getContext('2d'), id, size, size, size * 1.8, color);
  return sprite;
}
