import {block} from './seal-work.js';
import {arc} from '../maps/tong-mon/inlay-art.js';
import {dam} from './fortifications.js';
import {canvas, ellipse, pixel, randomFrom} from '../engine/pixels.js';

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

/* Cửa van phụ: khung đá, cánh gỗ nẹp sắt và trục van. open: độ hé (0–1). Gốc ở giữa chân cửa. */
export function drawSluice(g, x, y, time, still, open = .5, scale = 1) {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  g.save();
  g.scale(.74,.84);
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
  g.restore();

  // Nước phun qua khe hở, cửa đóng thì không có.
  if (open) {
    g.scale(.68,.84);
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
  const dim = g.createRadialGradient(480, 330, 330, 480, 330, 800);
  dim.addColorStop(0, '#07131a00');
  dim.addColorStop(1, kind === 'dyke' ? '#07131a99' : '#050d13e8');
  g.fillStyle = dim;
  g.fillRect(area.left, area.top, area.width, area.height);
  dam(g,kind==='dyke');
  if(kind==='gate'){
    // Recess the working sluice into a continuous retaining wall.
    g.save();g.translate(480,92);
    for(const s of [-1,1]){
      g.save();g.scale(s,1);
      for(let i=0;i<5;i++){
        const start=48+i*3;
        for(let u=start;u<390;u+=52){
          const h=1-u/495;
          block(g,u,-(i+1)*17*h,52,17*h+2,false,random);
        }
      }
      for(let i=0;i<5;i++)block(g,46,-i*18-18,27,18,false,random);
      g.restore();
    }
    for(let i=0;i<15;i++){
      const a=Math.PI+i*Math.PI/15;
      arc(g,0,-72,59,38,a+.006,a+.203,i%2?'#485658':'#586469',24);
      arc(g,0,-72,59,49,a+.006,a+.203,'#9ca392',2);
    }
    for(let i=0;i<6;i++)block(g,-48+i*16,-87,16,16,false,random);
    g.restore();
  }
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
