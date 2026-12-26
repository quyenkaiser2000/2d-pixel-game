import {smallSprite} from '../maps/tong-mon/static-sprite.js';
import {bronze,course,schist} from '../maps/dong-bang-mach/halls-stone.js';
import {jewel} from '../maps/tong-mon/seal-stone-art.js';
import {at,chain} from './craft.js';
import {dam} from './fortifications.js';
import {canvas, ellipse, pixel, polygon, randomFrom} from '../engine/pixels.js';

// Sân đá ở đập Vọng Triều: mặt đập khi luận kiếm, và bệ đá trước cửa van dưới lòng sông.
export const area = {left:-260, top:-110, width:1480, height:860};
const density = 2;
const slab = {left:78, right:882, top:92, bottom:584};

function water(g, random, tones) {
  const sky = g.createLinearGradient(0, area.top, 0, area.top + area.height);
  tones.forEach((tone, i) => sky.addColorStop(i / (tones.length - 1), tone));
  g.fillStyle = sky;
  g.fillRect(area.left, area.top, area.width, area.height);
  for (let i = 0; i < 2600; i++) {
    const x = area.left + random() * area.width, y = area.top + random() * area.height;
    g.globalAlpha = .06 + random() * .16;
    pixel(g, x, y, 5 + random() * 26, 1, i % 3 ? '#7fb8bf' : '#0b2430');
  }
  g.globalAlpha = 1;
}

// Phiến đá so le, mép trên sáng, mép dưới tối, khe có rêu.
function paving(g, random, {tone, moss}) {
  const {left, right, top, bottom} = slab;
  g.fillStyle = '#0c1a23b0';
  g.fillRect(left - 12, top + 12, right - left + 24, bottom - top + 40);
  polygon(g, '#25323a', [[left - 8, bottom], [right + 8, bottom], [right + 8, bottom + 30], [left - 8, bottom + 30]]);
  for (let x = left - 8, i = 0; x < right + 8; x += 58, i++) {
    g.fillStyle = i % 2 ? '#3b4a50' : '#44545a';
    g.fillRect(x + 1, bottom + 2, 56, 25);
    g.fillStyle = '#6c7c7f';
    g.fillRect(x + 1, bottom + 2, 56, 2);
  }
  g.fillStyle = '#2b373d';
  g.fillRect(left - 8, top - 8, right - left + 16, bottom - top + 10);
  for (let y = top - 6, row = 0; y < bottom; y += 34, row++) {
    for (let x = left - 6 - (row % 2 ? 34 : 0); x < right + 6; x += 70) {
      const a = Math.max(left - 6, x), b = Math.min(right + 6, x + 68), h = Math.min(32, bottom - y);
      if (b - a < 4) continue;
      const shade = tone + (random() - .5) * 17, wear = random();
      g.fillStyle = `rgb(${shade - 9},${shade + 2},${shade + 4})`;
      g.fillRect(a, y, b - a, h);
      g.fillStyle = '#d5dfd42e';
      g.fillRect(a, y, b - a, 1.6);
      g.fillStyle = '#0d181e45';
      g.fillRect(a, y + h - 2, b - a, 2);
      for (let i = 0; i < 15; i++) pixel(g, a + random() * (b - a - 5), y + 2 + random() * (h - 5), 1 + random() * 4, 1, i % 2 ? '#e2e9dc26' : '#101c2233');
      if (wear < moss) for (let i = 0; i < 16; i++) {
        g.globalAlpha = .28 + random() * .3;
        ellipse(g, ['#4d6b4c', '#64815a', '#38543f'][i % 3], a + random() * (b - a), y + h - random() * 7, 2 + random() * 7, 1 + random() * 2.4);
      }
      g.globalAlpha = 1;
      if (wear > .86) {
        g.strokeStyle = '#17242a88';
        g.lineWidth = .8;
        g.beginPath();
        g.moveTo(a + 10 + random() * 20, y);
        g.lineTo(a + 20 + random() * 20, y + 15);
        g.lineTo(a + 14 + random() * 30, y + h);
        g.stroke();
      }
    }
  }
}

const gateFrame=smallSprite(246,142,24,g=>{
  for(const side of [-1,1]){
    at(g,side*78,0,1,()=>{
      course(g,24,0,8,schist);course(g,17,8,98,schist);
      for(const h of [13,66,85])course(g,19,h,h+5,bronze);
      jewel(g,0,-42,10,17,'#66efcb');
    });
    chain(g,side*71,-81,side*18,-91,22);
  }
  course(g,104,95,105,schist,17);course(g,95,105,109,bronze,16);
  for(let i=-4;i<=4;i++)jewel(g,i*21,-98,7,5,'#78dfc1');
  jewel(g,0,-95,17,19,'#9cffe2');
});
/* Cửa van phụ: khung đá, cánh gỗ nẹp sắt và trục van. open: độ hé (0–1). Gốc ở giữa chân cửa. */
export function drawSluice(g, x, y, time, still, open = .5, scale = 1) {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  polygon(g, '#1a262d', [[-92, 4], [92, 4], [92, -88], [70, -106], [-70, -106], [-92, -88]]);
  for (const side of [-1, 1]) {
    polygon(g, '#4c5c61', [[side * 90, 2], [side * 58, 2], [side * 58, -84], [side * 90, -84]]);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = i % 2 ? '#64757a' : '#738488';
      g.fillRect(Math.min(side * 88, side * 60), -82 + i * 21, 28, 18);
      g.fillStyle = '#a3b2ad';
      g.fillRect(Math.min(side * 88, side * 60), -82 + i * 21, 28, 1.6);
    }
  }
  polygon(g, '#66777b', [[-96, -84], [96, -84], [84, -106], [-84, -106]]);
  polygon(g, '#9aaaa6', [[-84, -106], [84, -106], [82, -102], [-82, -102]]);
  g.fillStyle = '#071319';
  g.fillRect(-58, -82, 116, 84);
  const lift = open && -14 - open * 34;
  for (let i = 0; i < 6; i++) {
    g.fillStyle = i % 2 ? '#4a3423' : '#5b412b';
    g.fillRect(-56 + i * 18.7, -82, 17.7, 82 + lift);
    g.fillStyle = '#8a6844';
    g.fillRect(-56 + i * 18.7, -82, 1.4, 82 + lift);
  }
  for (const v of [-68, lift - 12]) {
    g.fillStyle = '#2b3136';
    g.fillRect(-57, v, 114, 7);
    g.fillStyle = '#727c82';
    g.fillRect(-57, v, 114, 1.4);
    for (let i = 0; i < 7; i++) ellipse(g, '#a5adae', -51 + i * 17, v + 4, 1.5, 1.5);
  }
  gateFrame(g,0,0);
  // Nước phun qua khe hở, cửa đóng thì không có.
  if (open) {
    const gush = g.createLinearGradient(0, lift, 0, 22);
    gush.addColorStop(0, '#d8f3f2');
    gush.addColorStop(.6, '#6fb5bda0');
    gush.addColorStop(1, '#4f9aa500');
    g.fillStyle = gush;
    g.beginPath();
    g.moveTo(-54, lift);
    g.lineTo(54, lift);
    g.quadraticCurveTo(62, 8, 76, 24);
    g.lineTo(-76, 24);
    g.quadraticCurveTo(-62, 8, -54, lift);
    g.fill();
    g.fillStyle = '#f1fffb';
    for (let i = 0; i < 26; i++) {
      const t = still ? i * .37 % 1 : (time * 1.5 + i * .37) % 1, u = (i * 67 % 104 - 52) * (1 + t * .35);
      g.globalAlpha = (1 - t) * .7;
      g.fillRect(u, lift + t * (24 - lift), 1.4, 5 + i % 4 * 2);
    }
  }
  g.restore();
}

const sheets = new Map();
export function courtSheet(kind) {
  if (sheets.has(kind)) return sheets.get(kind);
  const sheet = canvas(area.width * density, area.height * density), g = sheet.getContext('2d'), random = randomFrom(kind === 'dyke' ? 731 : 1187);
  g.scale(density, density);
  g.translate(-area.left, -area.top);
  water(g, random, kind === 'dyke' ? ['#6e8a93', '#3f6570', '#2c4d59', '#1d3744'] : ['#0e2a34', '#164049', '#12343e', '#0a1f29']);
  paving(g, random, kind === 'dyke' ? {tone:104, moss:.22} : {tone:98, moss:.6});
  if (kind !== 'dyke') {
    // Vết quấn mòn quanh trục van và vũng nước đọng.
    g.lineWidth = 9;
    g.strokeStyle = '#16282f40';
    for (const r of [96, 150]) { g.beginPath(); g.ellipse(480, 270, r * 1.5, r * .72, 0, .3, 5.4); g.stroke(); }
    for (let i = 0; i < 13; i++) {
      const x = 150 + random() * 660, y = 170 + random() * 370, r = 18 + random() * 36;
      ellipse(g, '#1c454f78', x, y, r, r * .36);
      ellipse(g, '#8fd0cf30', x - r * .2, y - r * .08, r * .5, r * .1);
    }
  }
  const dim = g.createRadialGradient(480, 330, 330, 480, 330, 800);
  dim.addColorStop(0, '#07131a00');
  dim.addColorStop(1, kind === 'dyke' ? '#07131a99' : '#050d13e8');
  g.fillStyle = dim;
  g.fillRect(area.left, area.top, area.width, area.height);
  dam(g,kind==='dyke');
  sheets.set(kind, sheet);
  return sheet;
}

export function drawRipples(g, time, still, color = '#a8dfe0') {
  g.fillStyle = color;
  for (let i = 0; i < 90; i++) {
    const y = area.top + (i * 97.3 % area.height), x = area.left + (((i * 211.7 + (still ? 0 : time * (12 + i % 5 * 5))) % area.width) + area.width) % area.width;
    if (x > slab.left - 34 && x < slab.right + 8 && y > slab.top - 10 && y < slab.bottom + 30) continue;
    g.globalAlpha = .1 + .16 * (still ? .5 : .5 + .5 * Math.sin(time + i * 1.7));
    g.fillRect(x, y, 14 + i % 6 * 5, 1.2);
  }
  g.globalAlpha = 1;
}
export const spray = (g, x, y, time, still, count, radius) => {
  for (let i = 0; i < count; i++) {
    const t = still ? .5 : (time * .9 + i / count) % 1, a = i * 2.4;
    g.globalAlpha = Math.sin(t * Math.PI) * .8;
    ellipse(g, '#dff9f4', x + Math.cos(a) * radius * (.5 + t * .6), y + Math.sin(a) * radius * .3 - Math.sin(t * Math.PI) * 20, 2, 1.7);
  }
  g.globalAlpha = 1;
};
