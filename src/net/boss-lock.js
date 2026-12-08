// Cờ cho biết đang khoá boss thế giới: pvp đặt mỗi khung hình, bản đồ vẽ vòng đỏ dưới bóng boss.
export const bossLock = {active:false};

export function drawBossLockRing(g, x, y, rx, ry, time) {
  if (!bossLock.active) return;
  const pulse = 1 + .03 * Math.sin(time * 6);
  g.save();
  g.lineWidth = 3;
  g.strokeStyle = '#ff3a2fcc';
  g.beginPath(); g.ellipse(x, y, rx * pulse, ry * pulse, 0, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 2;
  g.strokeStyle = '#ff9a4f88';
  g.beginPath(); g.ellipse(x, y, rx * 1.08 * pulse, ry * 1.1 * pulse, 0, 0, Math.PI * 2); g.stroke();
  g.restore();
}
