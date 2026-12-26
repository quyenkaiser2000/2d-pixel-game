import {smallSprite} from '../tong-mon/static-sprite.js';
import {at} from '../../story/craft.js';
import {course,bronze,schist,line,ink} from '../dong-bang-mach/halls-stone.js';
import {jewel} from '../tong-mon/seal-stone-art.js';
import {pixel, polygon, randomFrom} from '../../engine/pixels.js';

// Động phủ vùi dưới cát, ngay phía bắc chỗ đứng. Hôm nào có cơ duyên thì cát trôi đi, lộ bậc đá; hôm khác chỉ còn gò cát.
const wide = 46, back = -76, lip = -18;

const lintel=smallSprite(150,90,15,g=>{
  for(const d of [-1,1])at(g,d*49,0,1,()=>{
    course(g,11,0,6,schist);
    course(g,7,6,50,bronze);
    course(g,10,50,56,schist);
    jewel(g,0,-32,4,9,'#ffc24b');
  });
  course(g,61,54,60,bronze,9);
  line(g,[[-44,-53],[44,-53]],ink,3);
  for(let i=-3;i<=3;i++)jewel(g,i*12,-56,4,4,'#ffde85');
  jewel(g,0,-53,9,11,'#fff2ab');
});

// Đụn cát thấp: mép lượn, sáng ở sườn tây bắc, thoải dần vào nền.
function drift(g, x, y, rx, ry, seed) {
  const random = randomFrom(seed), lumps = Array.from({length:24}, () => .88 + random() * .2);
  const shape = (scale, dx, dy) => lumps.map((lump, i) => { const a = i / 24 * Math.PI * 2; return [x + dx + Math.cos(a) * rx * lump * scale, y + dy + Math.sin(a) * ry * lump * scale]; });
  polygon(g, '#9c6f3f55', shape(1.08, 2, 3));
  polygon(g, '#c99a5e', shape(1, 0, 0));
  polygon(g, '#d6a96c', shape(.82, -rx * .06, -ry * .14));
  polygon(g, '#e0b67b', shape(.52, -rx * .16, -ry * .28));
  for (let i = 0; i < rx * .5; i++) pixel(g, x + (random() - .5) * rx * 1.5, y + (random() - .5) * ry * 1.2, 1 + random() * 3, 1, i % 2 ? '#b88a52' : '#ecc68c');
}

export function drawSunkenStairs(g, {x, y}, time, still, open) {
  g.save();
  g.translate(x, y);
  if (!open) {
    // Góc lanh tô đá còn nhô khỏi gò cát.
    drift(g, 0, -42, 56, 21, 11);
    polygon(g, '#6b4630', [[-27, -40], [-23, -57], [7, -62], [13, -47], [9, -38]]);
    polygon(g, '#b98556', [[-23, -57], [7, -62], [13, -54], [-17, -48]]);
    polygon(g, '#8f6140', [[-17, -48], [13, -54], [13, -46], [9, -38], [-17, -36]]);
    pixel(g, -10, -46, 1, 8, '#6b4630');
    drift(g, -14, -34, 30, 8, 12);
    drift(g, 20, -33, 24, 6, 13);
    g.restore();
    return;
  }
  // Khung đá quanh miệng bậc.
  polygon(g, '#5b3a2a55', [[-wide - 11, lip + 11], [wide + 16, lip + 11], [wide + 16, back - 2], [-wide - 11, back - 2]]);
  polygon(g, '#7d5236', [[-wide - 9, lip + 6], [wide + 9, lip + 6], [wide + 9, back - 9], [-wide - 9, back - 9]]);
  polygon(g, '#c4915f', [[-wide - 9, lip], [wide + 9, lip], [wide + 9, back - 11], [-wide - 9, back - 11]]);
  for (let i = 0; i < 5; i++) {
    pixel(g, -wide - 9 + i * 22, back - 11, 1, 11, '#8a5b3b');
    pixel(g, -wide - 9 + i * 22, back - 11, 21, 1, '#ebc18a');
  }
  for (let i = 0; i < 3; i++) for (const side of [-wide - 9, wide]) pixel(g, side, back + 12 + i * 16, 9, 1, '#8a5b3b');
  polygon(g, '#1b1016', [[-wide, lip - 1], [wide, lip - 1], [wide, back], [-wide, back]]);
  // Bậc càng xuống sâu càng tối.
  const treads = ['#b98a5c', '#95694a', '#6f4b39', '#4d332d', '#321f22', '#20141a'];
  treads.forEach((tread, i) => {
    const top = lip - 9 - i * 8, inset = i * 2.2;
    pixel(g, -wide + inset, top, (wide - inset) * 2, 7, tread);
    pixel(g, -wide + inset, top, (wide - inset) * 2, 1, i < 4 ? '#ffe0a740' : '#ffe0a716');
  });
  const beat = still ? .7 : .7 + .3 * Math.sin(time * 1.8), glow = g.createRadialGradient(0, back + 12, 2, 0, back + 12, 62);
  glow.addColorStop(0, `rgba(255,214,128,${.7 * beat})`);
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  g.fillStyle = glow;
  g.fillRect(-62, back - 50, 124, 124);
  lintel(g,0,lip-3);
  // Cát còn đọng hai bên miệng bậc, chảy dần xuống.
  drift(g, -wide - 9, lip + 1, 25, 9, 21);
  drift(g, wide + 11, lip - 6, 21, 10, 22);
  drift(g, wide + 1, back - 7, 19, 6, 23);
  if (!still) for (let i = 0; i < 12; i++) {
    const t = (time * (.5 + i % 3 * .14) + i * .37) % 1;
    g.globalAlpha = Math.sin(t * Math.PI) * .8;
    pixel(g, wide - 10 - t * 6 - i % 4 * 3, back + 2 + t * 34, 1, 3, '#f1cf94');
    // Kiếm ý bay lên thành đốm sáng.
    pixel(g, -32 + i * 23.7 % 64, back + 30 - t * 70, 1, 5, '#ffeab0');
  }
  g.restore();
}

// Thanh kiếm gãy cắm bên miệng động, hôm nào cũng thấy: khung thứ ba trong assets/story/dong-phu.webp.
export function drawBrokenSword(g, sheet, {x, y}) {
  if (!sheet) return;
  g.save();
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(sheet, 2 * 264, 0, 264, 272, x - 27, y - 52, 54, 55.6);
  g.restore();
}
