// Chọn mục tiêu bằng tay: trúng vào thân con vật trên màn hình.
export const pickBeast = (enemy, x, y) => {
  const size = enemy.boss ? 48 : 30;
  return ((x - enemy.x) / size) ** 2 + ((y - enemy.y + size * .7) / size) ** 2 <= 1;
};
export const pickLord = (enemy, x, y) => enemy.boss
  ? ((x - enemy.x) / 62) ** 2 + ((y - enemy.y + 58) / 74) ** 2 <= 1
  : pickBeast(enemy, x, y);
