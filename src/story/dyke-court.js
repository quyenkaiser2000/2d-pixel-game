import {ellipse} from '../engine/pixels.js';
import {drawSwordsman} from '../maps/vong-trieu/story-art.js';
import {area, courtSheet, drawPost, drawRipples, posts} from './water-court.js';

// Mặt đập Vọng Triều lúc luận kiếm. Tạ Hành đứng ngoài nhìn, chỉ có kiếm ý của ông vào sân.
export const dykeGround = art => (g, time, still) => {
  g.fillStyle = '#1d3744';
  g.fillRect(-700, -500, 2400, 1700);
  g.imageSmoothingEnabled = true;
  g.drawImage(courtSheet('dyke'), area.left, area.top, area.width, area.height);
  drawRipples(g, time, still, '#cfe9ea');
  for (const [x, y] of posts) drawPost(g, x, y);
  drawSwordsman(g, art.swordsman, {x:480, y:84}, time, still);
};

// Kiếm ý xanh nhạt xoay quanh thân.
export function drawSwordWill(g, foe, time, still, shown) {
  g.save();
  const glow = g.createRadialGradient(foe.x, foe.y - 18, 3, foe.x, foe.y - 18, 50);
  glow.addColorStop(0, '#9fdcff66');
  glow.addColorStop(1, '#9fdcff00');
  g.globalAlpha = shown;
  g.fillStyle = glow;
  g.fillRect(foe.x - 50, foe.y - 68, 100, 100);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2 + (still ? 0 : time * 1.3), x = foe.x + Math.cos(a) * 25, y = foe.y - 16 + Math.sin(a) * 9;
    g.globalAlpha = shown * (.45 + .3 * Math.sin(a));
    g.save();
    g.translate(x, y);
    g.rotate(.2 * Math.cos(a));
    g.fillStyle = '#e6f7ff';
    g.beginPath();
    g.moveTo(0, -13);
    g.lineTo(1.9, 7);
    g.lineTo(0, 10);
    g.lineTo(-1.9, 7);
    g.fill();
    g.restore();
    ellipse(g, '#bfe8ff', x, foe.y + Math.sin(a) * 9, 2.4, 1);
  }
  g.restore();
}
