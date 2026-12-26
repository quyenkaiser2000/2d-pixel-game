import {valley} from './valley.js';
import {swordHall} from './fortifications.js';
import {canvas, ellipse, pixel, polygon, randomFrom} from '../engine/pixels.js';
import {caveHall, caveSeat} from './cave-stage.js';

// Động phủ vùi dưới cát: sảnh đá, đài tọa hóa trong hốc vách bắc, nắng và cát lọt qua khe trần.
export const area = {left:-260, top:-190, width:1480, height:920};
const density = 2, tau = Math.PI * 2, {left, right, top, bottom} = caveHall;
// Ô lát trùng với luồng của kiếm trận: 72 ngang, 68 dọc.
const slab = {x:120, y:158, wide:72, tall:68, columns:10, rows:6};
const beams = [[238, 268, 74], [706, 396, 88], [352, 508, 54]];

function wall(g, random) {
  const base = top + 4, crown = top - 150;
  const stone = g.createLinearGradient(0, crown, 0, base);
  stone.addColorStop(0, '#1c1518');
  stone.addColorStop(.5, '#46373a');
  stone.addColorStop(1, '#67524a');
  g.fillStyle = stone;
  g.fillRect(left - 46, crown, right - left + 92, base - crown);
  g.save();
  g.beginPath();
  g.rect(left - 46, crown, right - left + 92, base - crown);
  g.clip();
  for (let row = 0; row < 5; row++) for (let x = left - 46 - (row % 2 ? 40 : 0); x < right + 46; x += 80) {
    const y = base - 30 - row * 30, shade = random() * 16 - 8;
    g.fillStyle = `rgba(${150 + shade},${122 + shade},${104 + shade},${.34 - row * .055})`;
    g.fillRect(x + 1, y + 1, 78, 28);
    g.fillStyle = `rgba(255,232,196,${.2 - row * .035})`;
    g.fillRect(x + 1, y + 1, 78, 1.4);
    g.fillStyle = '#120c1055';
    g.fillRect(x + 1, y + 27, 78, 2);
    for (let i = 0; i < 9; i++) pixel(g, x + random() * 74, y + 3 + random() * 22, 1 + random() * 5, 1, i % 2 ? '#e8cda51c' : '#0d090c40');
  }
  g.restore();
  // Hốc đài tọa hóa.
  g.fillStyle = '#130e14';
  g.beginPath();
  g.moveTo(caveSeat.x - 104, base);
  g.lineTo(caveSeat.x - 104, top - 74);
  g.quadraticCurveTo(caveSeat.x, top - 168, caveSeat.x + 104, top - 74);
  g.lineTo(caveSeat.x + 104, base);
  g.fill();
  const glow = g.createRadialGradient(caveSeat.x, top - 40, 6, caveSeat.x, top - 40, 128);
  glow.addColorStop(0, '#ffdf9a5c');
  glow.addColorStop(1, '#ffc46400');
  g.fillStyle = glow;
  g.fillRect(caveSeat.x - 102, top - 132, 204, 134);
  g.lineWidth = 9;
  g.strokeStyle = '#8a7060';
  g.beginPath();
  g.moveTo(caveSeat.x - 104, base);
  g.lineTo(caveSeat.x - 104, top - 74);
  g.quadraticCurveTo(caveSeat.x, top - 168, caveSeat.x + 104, top - 74);
  g.lineTo(caveSeat.x + 104, base);
  g.stroke();
  g.lineWidth = 2;
  g.strokeStyle = '#d8bb93';
  g.stroke();
  // Trụ ốp vách.
  for (const x of [146, 262, 698, 814]) {
    polygon(g, '#3a2c2f', [[x - 17, base + 6], [x + 17, base + 6], [x + 14, crown + 20], [x - 14, crown + 20]]);
    polygon(g, '#7d6658', [[x - 15, base + 4], [x - 2, base + 4], [x - 2, crown + 20], [x - 12, crown + 20]]);
    for (const y of [base - 4, base - 96]) {
      polygon(g, '#9b8069', [[x - 21, y + 10], [x + 21, y + 10], [x + 18, y], [x - 18, y]]);
      g.fillStyle = '#e2c69d';
      g.fillRect(x - 18, y, 36, 1.6);
    }
  }
  // Kiếm phổ khắc trên vách: bốn dáng người múa kiếm.
  g.lineCap = 'round';
  for (const [x, lean, arm, blade, step] of [[203, -.1, -2.5, -2.2, .5], [324, .16, -.5, -.7, .8], [636, -.22, 2.7, 2.5, .7], [757, .06, -1.6, -1.55, .35]]) {
    const y = base - 62, hip = [x, y + 18], neck = [x + Math.sin(lean) * 22, y - 3], hand = [neck[0] + Math.cos(arm) * 14, neck[1] + 5 + Math.sin(arm) * 14];
    for (const [shift, color, width] of [[1.2, '#0e090caa', 3.4], [0, '#e9cfa3', 1.7]]) {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(hip[0] - step * 19, hip[1] + 21 + shift);
      g.lineTo(hip[0], hip[1] + shift);
      g.lineTo(hip[0] + step * 17, hip[1] + 21 + shift);
      g.moveTo(hip[0], hip[1] + shift);
      g.lineTo(neck[0], neck[1] + shift);
      g.lineTo(hand[0], hand[1] + shift);
      g.lineTo(hand[0] + Math.cos(blade) * 27, hand[1] + Math.sin(blade) * 27 + shift);
      g.moveTo(neck[0] + 5, neck[1] - 6 + shift);
      g.arc(neck[0], neck[1] - 6 + shift, 5, 0, tau);
      g.stroke();
    }
  }
  g.lineCap = 'butt';
}

function floor(g, random) {
  g.fillStyle = '#241a1d';
  g.fillRect(left - 46, top, right - left + 92, bottom - top + 34);
  for (let row = 0; row < slab.rows; row++) for (let column = 0; column < slab.columns; column++) {
    const x = slab.x + column * slab.wide, y = slab.y + row * slab.tall, shade = (random() - .5) * 15 + ((row + column) % 2 ? 5 : -3);
    g.fillStyle = `rgb(${124 + shade},${106 + shade},${92 + shade * .9})`;
    g.fillRect(x + 1, y + 1, slab.wide - 2, slab.tall - 2);
    g.fillStyle = '#ffe9c42e';
    g.fillRect(x + 1, y + 1, slab.wide - 2, 2);
    g.fillRect(x + 1, y + 1, 1.6, slab.tall - 2);
    g.fillStyle = '#150d1052';
    g.fillRect(x + 1, y + slab.tall - 3.4, slab.wide - 2, 2.4);
    g.fillRect(x + slab.wide - 2.6, y + 1, 1.8, slab.tall - 2);
    for (let i = 0; i < 34; i++) pixel(g, x + 3 + random() * (slab.wide - 10), y + 4 + random() * (slab.tall - 9), 1 + random() * 5, 1, i % 2 ? '#ffe7bd20' : '#1a10142c');
    // Bronze corner keys frame the 72 by 68 attack cells.
    for(const dx of [5,67])for(const dy of [5,63]){
      pixel(g,x+dx-1,y+dy-1,3,3,'#39252c');
      pixel(g,x+dx-1,y+dy-1,2,2,'#ddac66');
    }
    g.strokeStyle='#eac78340';
    g.lineWidth=.8;
    g.strokeRect(x+6,y+6,60,56);
    if (random() < .34) {
      g.strokeStyle = '#1d1216aa';
      g.lineWidth = 1;
      g.beginPath();
      let [cx, cy] = [x + random() * slab.wide, y + 2];
      g.moveTo(cx, cy);
      for (let i = 0; i < 4; i++) g.lineTo(cx += (random() - .5) * 26, cy += slab.tall / 4.6);
      g.stroke();
    }
  }
  // Rãnh trận khảm đồng giữa sảnh.
  g.strokeStyle = '#c99a5488';
  g.lineWidth = 2;
  for (const r of [118, 128, 52]) { g.beginPath(); g.ellipse(480, 360, r, r * .82, 0, 0, tau); g.stroke(); }
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * tau + tau / 16;
    g.beginPath();
    g.moveTo(480 + Math.cos(a) * 52, 360 + Math.sin(a) * 43);
    g.lineTo(480 + Math.cos(a) * 118, 360 + Math.sin(a) * 97);
    g.stroke();
  }
  // Vết kiếm cũ chém trên nền.
  for (let i = 0; i < 46; i++) {
    const x = left + 20 + random() * (right - left - 40), y = top + 26 + random() * (bottom - top - 46), a = random() * tau, long = 12 + random() * 44;
    const dx = Math.cos(a) * long, dy = Math.sin(a) * long * .8;
    polygon(g, '#1b1115b0', [[x - dx, y - dy], [x + dy * .04, y + 1.8], [x + dx, y + dy], [x - dy * .04, y - .4]]);
    g.strokeStyle = '#f3d8ab55';
    g.lineWidth = .7;
    g.beginPath();
    g.moveTo(x - dx * .8, y - dy * .8 + 1.8);
    g.lineTo(x + dx * .8, y + dy * .8 + 1.8);
    g.stroke();
  }
}

// Cát tràn vào từ chân vách và từ lối bậc phía nam.
function sand(g, random) {
  const heap = (x, y, rx, ry, count) => {
    for (let i = 0; i < count; i++) {
      const a = random() * tau, far = Math.sqrt(random());
      g.globalAlpha = .1 + (1 - far) * .4;
      ellipse(g, ['#d9b477', '#c29a5e', '#e8cb93'][i % 3], x + Math.cos(a) * rx * far, y + Math.sin(a) * ry * far, 5 + random() * 15, 2 + random() * 5);
    }
    g.globalAlpha = 1;
  };
  heap(140, 540, 92, 48, 190);
  heap(828, 552, 78, 36, 150);
  heap(818, 190, 62, 28, 110);
  heap(150, 186, 56, 22, 90);
  heap(480, 588, 150, 30, 260);
  for (const [x, y, r] of beams) heap(x, y, r * .7, r * .3, 70);
  g.globalAlpha = 1;
}

let court;
function sheet(art) {
  if (court) return court;
  court = canvas(area.width * density, area.height * density);
  const g = court.getContext('2d'), random = randomFrom(2903);
  g.scale(density, density);
  g.translate(-area.left, -area.top);
  g.fillStyle = '#0d0a0f';
  g.fillRect(area.left, area.top, area.width, area.height);
  // Đá gốc quanh sảnh.
  for (let i = 0; i < 900; i++) {
    const x = area.left + random() * area.width, y = area.top + random() * area.height, r = 8 + random() * 40;
    g.globalAlpha = .1 + random() * .16;
    ellipse(g, i % 3 ? '#2a2025' : '#3a2c2d', x, y, r, r * .5);
  }
  g.globalAlpha = 1;
  valley(g,'tomb');
  wall(g, random);
  floor(g, random);
  for (const [x, side] of [[left - 46, 1], [right + 6, -1]]) {
    g.fillStyle = '#2e2226';
    g.fillRect(x, top - 10, 40, bottom - top + 44);
    for (let y = top - 10; y < bottom + 30; y += 42) {
      g.fillStyle = '#54423d';
      g.fillRect(x + 1, y + 1, 38, 39);
      g.fillStyle = '#8b7160';
      g.fillRect(x + (side > 0 ? 36 : 1), y + 1, 2.4, 39);
      g.fillStyle = '#c4a47c55';
      g.fillRect(x + 1, y + 1, 38, 1.4);
    }
  }
  // Bậc thềm phía nam, nắng rọi từ cửa xuống.
  g.fillStyle = '#17101500';
  for (let i = 0; i < 5; i++) {
    const w = 78 + i * 7, y = bottom + 6 + i * 17;
    g.fillStyle = `rgb(${150 - i * 13},${124 - i * 11},${96 - i * 8})`;
    g.fillRect(480 - w, y, w * 2, 16);
    g.fillStyle = '#ffe6b04d';
    g.fillRect(480 - w, y, w * 2, 2);
  }
  sand(g, random);
  const day = g.createRadialGradient(480, bottom + 50, 10, 480, bottom + 50, 250);
  day.addColorStop(0, '#ffdf9a70');
  day.addColorStop(1, '#ffc87000');
  g.fillStyle = day;
  g.fillRect(230, bottom - 200, 500, 340);
  const dim = g.createRadialGradient(480, 350, 300, 480, 350, 760);
  dim.addColorStop(0, '#09060a00');
  dim.addColorStop(1, '#09060af2');
  g.fillStyle = dim;
  g.fillRect(area.left, area.top, area.width, area.height);
  swordHall(g,art);
  return court;
}

export function drawCaveCourt(g,art) {
  g.fillStyle = '#0d0a0f';
  g.fillRect(-700, -600, 2400, 1800);
  g.imageSmoothingEnabled = true;
  g.drawImage(sheet(art), area.left, area.top, area.width, area.height);
}

// Nắng xiên qua khe trần và cát rơi theo nắng, vẽ sau cùng.
export function drawCaveLight(g, time, still) {
  g.save();
  for (const [x, y, r] of beams) {
    const beam = g.createLinearGradient(0, y - 420, 0, y);
    beam.addColorStop(0, '#ffe2a600');
    beam.addColorStop(.35, '#ffe2a62e');
    beam.addColorStop(1, '#ffe2a614');
    polygon(g, beam, [[x + 96, y - 420], [x + 138, y - 420], [x + r * .66, y], [x - r * .66, y]]);
    g.fillStyle = '#ffe3a8';
    for (let i = 0; i < 16; i++) {
      const t = still ? i / 16 : (time * (.34 + i % 5 * .04) + i * .137) % 1;
      g.globalAlpha = .55 * Math.sin(t * Math.PI);
      g.fillRect(x + 116 * (1 - t) + (i * 37 % 20 - 10) * (1 - t * .3), y - 400 * (1 - t), 1.4, 5);
    }
    g.globalAlpha = 1;
  }
  for (let i = 0; i < 34; i++) {
    const drift = still ? 0 : time * (3 + i % 4), x = left + (i * 173.3 + drift * 2) % (right - left), y = top - 30 + (i * 97.7 + drift) % (bottom - top + 30);
    g.globalAlpha = .16 + .16 * Math.sin((still ? 0 : time) * 1.4 + i);
    g.fillStyle = '#ffeec6';
    g.fillRect(x, y, 1.6, 1.6);
  }
  g.restore();
}
