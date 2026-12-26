import {omen} from '../encounter-signs.js';
import {ellipse, polygon} from '../../engine/pixels.js';

// Khe nứt trên mặt đá Nguyệt Đài: vuốt nhọn hai đầu, có hai nhánh nhỏ. open: trăng đã lên, cấm chế hé ra.
const cracks = [
  [[-31, 3, 0], [-22, 0, 1.1], [-14, 2, 1.9], [-6, -2, 2.5], [2, 1, 2.8], [10, -3, 2.2], [19, -1, 1.4], [31, -5, 0]],
  [[-13, 1, .9], [-18, 7, .7], [-25, 9, 0]], [[9, -2, .9], [14, 4, .7], [23, 6, 0]]
];
const split = (g, color, scale) => {
  for (const line of cracks) polygon(g, color, [...line.map(([u, v, w]) => [u, v - w * scale]), ...line.toReversed().map(([u, v, w]) => [u, v + w * scale])]);
};
export function drawMoonSeal(g, {x, y}, open, time, still) {
  g.save();
  g.translate(x, y);
  if (open) {
    omen(g,'moon',0,0,time,still);
    const beat = still ? .7 : .6 + .3 * Math.sin(time * 2), glow = g.createRadialGradient(0, -8, 2, 0, -8, 54);
    glow.addColorStop(0, `rgba(190,232,255,${beat})`);
    glow.addColorStop(1, 'rgba(150,205,255,0)');
    g.fillStyle = glow;
    g.fillRect(-54, -62, 108, 108);
  }
  split(g, '#182340', 1.25);
  if (open) {
    split(g, '#8fd0ff', .95);
    split(g, '#f2fbff', .5);
    for (let i = 0; i < 9; i++) {
      const t = still ? .4 : (time * .4 + i / 9) % 1;
      g.globalAlpha = Math.sin(t * Math.PI) * .85;
      ellipse(g, '#dff4ff', i * 6.4 - 26 + Math.sin(i * 2 + time) * 2, -t * 40, 1.3, 2);
    }
  }
  g.restore();
}
