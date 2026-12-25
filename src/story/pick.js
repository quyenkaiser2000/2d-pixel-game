// Chọn mục tiêu bằng tay: trúng vào thân con vật trên màn hình.
export const pickBeast = (enemy, x, y) => {
  const size = enemy.boss ? 48 : 30;
  return ((x - enemy.x) / size) ** 2 + ((y - enemy.y + size * .7) / size) ** 2 <= 1;
};
