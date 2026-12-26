import {refract} from './water-light.js';
import {paintBoulder} from '../maps/dong-bang-mach/frost-boulder.js';
import {wash} from '../maps/tong-mon/inlay-art.js';
import {cascade} from '../maps/dong-bang-mach/halls-cascade.js';
import {rosette} from '../maps/dong-bang-mach/frost-court.js';
import {rapids} from './wild-banks.js';
import {canvas, clamp, ellipse, pixel, polygon, randomFrom} from '../engine/pixels.js';
import {stormReef} from './storm-stage.js';

// Bãi đá ngầm dưới chân thác Liên Vũ: nước nông trên đá phẳng, thác ở phía bắc, kiếp vân sà ngay trên đầu.
export const area = {left:-260, top:-250, width:1480, height:980};
const density = 2, tau = Math.PI * 2, {x:cx, y:cy, rx, ry} = stormReef, foam = 114;
const falls = [[302,48,152],[480,75,251],[658,48,152]].map(([x,r,h])=>
  cascade(x,foam-h,r,h,0,false,true));
const bounds={left:area.left,top:area.top,right:area.left+area.width,bottom:area.top+area.height};

function water(g, random) {
  const pool = g.createLinearGradient(0, foam, 0, area.top + area.height);
  for (const [t, color] of [[0, '#4c7f92'], [.16, '#28566b'], [.5, '#17394e'], [1, '#0a1c2b']]) pool.addColorStop(t, color);
  g.fillStyle = pool;
  g.fillRect(area.left, foam - 30, area.width, area.height);
  for (let i = 0; i < 3000; i++) {
    g.globalAlpha = .05 + random() * .16;
    pixel(g, area.left + random() * area.width, foam + random() * 640, 6 + random() * 30, 1, i % 3 ? '#8fc6d2' : '#07141f');
  }
  g.globalAlpha = 1;
}

function cliffs(g, random) {
  const rock = g.createLinearGradient(0, area.top, 0, foam + 10);
  rock.addColorStop(0, '#0c121b');
  rock.addColorStop(1, '#2f3d45');
  g.fillStyle = rock;
  g.fillRect(area.left, area.top, area.width, foam - area.top - 4);
  for (let i = 0; i < 340; i++) {
    const x = area.left + random() * area.width, y = area.top + random() * (foam - area.top), w = 9 + random() * 26, h = 22 + random() * 62;
    polygon(g, ['#26323b', '#1a242d', '#35454c'][i % 3] + 'b0', [[x - w, y + h], [x - w * .8, y], [x + w * .1, y - h * .28], [x + w, y + h * .4], [x + w * .7, y + h]]);
    polygon(g, '#5d717455', [[x - w * .8, y], [x + w * .1, y - h * .28], [x, y - h * .16], [x - w * .7, y + 5]]);
  }
  // Rêu và cây bụi bám gờ đá.
  for (let i = 0; i < 240; i++) {
    g.globalAlpha = .4 + random() * .4;
    ellipse(g, ['#2c4a3e', '#3b6049', '#203a34'][i % 3], area.left + random() * area.width, area.top + 60 + random() * 260, 4 + random() * 12, 2 + random() * 5);
  }
  g.globalAlpha = 1;
  // Đá tảng ở chân thác.
  for (let i = 0; i < 40; i++) {
    const x = area.left + i * 38 + random() * 20, r = 16 + random() * 26, y = foam + random() * 12;
    polygon(g, '#1a242c', [[x - r, y + 8], [x - r * .8, y - r * .5], [x - r * .1, y - r * .9], [x + r * .8, y - r * .4], [x + r, y + 8]]);
    polygon(g, '#54676c', [[x - r * .8, y - r * .5], [x - r * .1, y - r * .9], [x + r * .2, y - r * .5], [x - r * .5, y - r * .1]]);
  }
}

function reef(g, random) {
  const outline = scale => Array.from({length:80}, (_, i) => {
    const a = i / 80 * tau, rough = scale + .03 * Math.sin(a * 6 + 1) + .022 * Math.sin(a * 13);
    return [cx + Math.cos(a) * rx * rough, cy + Math.sin(a) * ry * rough];
  });
  for (const [scale, color] of [[1.16, '#2b647566'], [1.09, '#3f7f8a77'], [1.03, '#5c9b9f99']]) polygon(g, color, outline(scale));
  g.save();
  g.beginPath();
  outline(1).forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y));
  g.clip();
  g.fillStyle = '#3c5c64';
  g.fillRect(cx - rx - 20, cy - ry - 20, rx * 2 + 40, ry * 2 + 40);
  // Đá phẳng chìm dưới lớp nước mỏng.
  for (let i = 0; i < 520; i++) {
    const a = random() * tau, far = Math.sqrt(random()), x = cx + Math.cos(a) * rx * far, y = cy + Math.sin(a) * ry * far, r = 13 + random() * 27, shade = (random() - .5) * 26, turns = 6 + i % 3;
    const points = Array.from({length:turns}, (_, k) => { const t = k / turns * tau + a, reach = r * (.78 + random() * .3); return [x + Math.cos(t) * reach, y + Math.sin(t) * reach * .62]; });
    polygon(g, '#22383f8c', points.map(([px, py]) => [px + 1.4, py + 2.4]));
    polygon(g, `rgb(${92 + shade},${118 + shade},${120 + shade})`, points);
    polygon(g, '#d8f0ea20', points.map(([px, py]) => [x + (px - x) * .72 - 1, y + (py - y) * .66 - 1.6]));
  }
  g.fillStyle = '#2f7f8f3c';
  g.fillRect(cx - rx - 20, cy - ry - 20, rx * 2 + 40, ry * 2 + 40);
  for (let i = 0; i < 700; i++) {
    g.globalAlpha = .1 + random() * .2;
    pixel(g, cx + (random() - .5) * rx * 2, cy + (random() - .5) * ry * 2, 5 + random() * 20, 1, i % 3 ? '#dff6f2' : '#17343c');
  }
  // Vết sét cũ cháy sém trên đá.
  for (let i = 0; i < 6; i++) {
    const a = i*tau/6, far = .65 + random() * .2, x = cx + Math.cos(a) * rx * far, y = cy + Math.sin(a) * ry * far, r = 12 + random() * 16;
    g.globalAlpha = .5;
    ellipse(g, '#101a22', x, y, r, r * .55);
    g.globalAlpha = .8;
    g.strokeStyle = '#141d26';
    g.lineWidth = 1.6;
    for (let k = 0; k < 6; k++) {
      const t = k / 6 * tau + random();
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(t) * r * .9 + 3, y + Math.sin(t) * r * .5 - 2);
      g.lineTo(x + Math.cos(t + .2) * r * 1.7, y + Math.sin(t + .2) * r * .95);
      g.stroke();
    }
  }
  g.globalAlpha = 1;
  g.restore();
}

let court;
function sheet() {
  if (court) return court;
  court = canvas(area.width * density, area.height * density);
  const g = court.getContext('2d'), random = randomFrom(8263);
  g.scale(density, density);
  g.translate(-area.left, -area.top);
  water(g, random);
  cliffs(g, random);
  reef(g, random);
  const dim = g.createRadialGradient(cx, cy, 340, cx, cy, 860);
  dim.addColorStop(0, '#050a1200');
  dim.addColorStop(1, '#050a12d0');
  g.fillStyle = dim;
  g.fillRect(area.left, area.top, area.width, area.height);
  rapids(g);
  g.save();g.translate(cx,cy);g.globalAlpha=.42;
  rosette(g,0,141,true);
  g.restore();
  return court;
}

export function drawStormCourt(g, time, still) {
  g.fillStyle = '#08111b';
  g.fillRect(-700, -700, 2400, 2000);
  g.imageSmoothingEnabled = true;
  g.drawImage(sheet(), area.left, area.top, area.width, area.height);
      refract(g,[[218,252,156],[688,260,193],[332,510,187],[594,518,215],[480,185,225]],time,still);
  g.save();
  for(const [i,fall] of falls.entries()){
    const x=302+178*i;
    wash(g,x,foam-77,89,131,'#76ceff92');
    const height=i===1?251:152;
    const glow=g.createLinearGradient(0,foam-height,0,foam);
    glow.addColorStop(0,'#c6ffff00');
    glow.addColorStop(.5,'#93e0f555');
    glow.addColorStop(1,'#bef8ffcc');
    for(let j=-26;j<=26;j++){
      const u=x+j*(i===1?2.8:1.78);
      const drift=Math.sin(j*.7)*5;
      g.fillStyle=glow;
      g.fillRect(u,foam-height+10,1.1+Math.cos(j)*.7,height+drift-7);
    }
    fall(g,{time,bounds,reduced:still});
    for(let j=0;j<50;j++){
      const age=still?.35:(time*.85+j*.317)%1;
      const u=x+Math.cos(j*2.9)*(i===1?71:48)*(1+age*.3);
      ellipse(g,'#cbf5ff72',u,foam-13+age*21-7*Math.sin(j),5+age*7,1.4+age*2);
      if(j%3===0)wash(g,u,foam-7,27,12,'#e0ffff75');
    }
  }
  // Vòng sóng lan từ chân thác qua bãi đá.
  g.lineWidth = 1.4;
  g.strokeStyle = '#d5f4f2';
  for (let i = 0; i < 8; i++) {
    const t = still ? i / 8 : (time * .09 + i / 8) % 1;
    g.globalAlpha = .26 * Math.sin(t * Math.PI);
    g.beginPath();
    g.ellipse(490, foam + 6, 130 + t * 420, 30 + t * 330, 0, .16, Math.PI - .16);
    g.stroke();
  }
  g.globalAlpha = 1;
  g.restore();
}

export const rocks = [[92, 296, 24], [108, 420, 20], [182, 536, 25], [330, 590, 18], [648, 592, 22], [796, 528, 26], [862, 404, 21], [872, 288, 25]];
export function drawRock(g, [x, y, r], time, still) {
  ellipse(g, '#bfe6e680', x, y + 2, r * 1.35, r * .42);
  g.save();g.translate(x,y);g.scale(r/39,r/43);
  paintBoulder(g,x%6,'cavern');
  g.restore();
  g.strokeStyle = '#ddf6f3';
  g.lineWidth = 1.2;
  const beat = still ? 0 : Math.sin(time * 2 + x) * 2;
  g.beginPath();
  g.ellipse(x, y + 2, r * 1.3 + beat, r * .4 + beat * .3, 0, .2, 2.9);
  g.stroke();
}

// Đường sét gấp khúc từ trời xuống một điểm, giữ nguyên hình theo seed.
export function lightning(g, x, y, seed, alpha, height = 420) {
  const random = randomFrom(seed * 7919 + 17), steps = 11, points = [[x + (random() - .5) * 90, y - height]];
  for (let i = 1; i < steps; i++) points.push([x + (points[0][0] - x) * (1 - i / steps) + (random() - .5) * 46, y - height * (1 - i / steps)]);
  points.push([x, y]);
  const branches = [3, 5, 7].map(i => {
    const side = random() < .5 ? -1 : 1, [bx, by] = points[i];
    return [[bx, by], [bx + side * (14 + random() * 20), by + 26], [bx + side * (30 + random() * 34), by + 44 + random() * 24]];
  });
  g.save();
  g.lineJoin = 'round';
  for (const [width, color, strength] of [[13, '#6f8cff', .3], [6, '#a9c9ff', .7], [2.4, '#ffffff', 1]]) {
    g.globalAlpha = alpha * strength;
    g.strokeStyle = color;
    for (const [i, line] of [points, ...branches].entries()) {
      g.lineWidth = i ? width * .45 : width;
      g.beginPath();
      line.forEach(([px, py], k) => g[k ? 'lineTo' : 'moveTo'](px, py));
      g.stroke();
    }
  }
  g.restore();
}

// Kiếp vân, mưa và ánh chớp. Mây bám mép trên khung hình nên đứng đâu cũng thấy nó trên đầu.
// rage: mức dữ của kiếp vân 0–1, flash: độ sáng của tia chớp vừa đánh.
export function drawStormSky(g, time, still, rage, flash) {
  g.save();
  const {d, f} = g.getTransform(), crest = Math.max(area.top, -f / d), low = crest + 34 + rage * 34;
  const murk = g.createLinearGradient(0, crest, 0, low + 70);
  murk.addColorStop(0, '#0b0f1cf0');
  murk.addColorStop(.45, '#141a2c90');
  murk.addColorStop(1, '#1a203300');
  g.fillStyle = murk;
  g.fillRect(area.left, crest, area.width, low + 70 - crest);
  for (let i = 0; i < 30; i++) {
    const wide = 90 + i % 5 * 26, span = area.width + 320, x = area.left - 160 + ((i * 131.7 + (still ? 0 : time * (9 + i % 4 * 5) * (1 + rage))) % span + span) % span;
    g.globalAlpha = .17;
    ellipse(g, i % 3 ? '#1a2033' : '#36405f', x, low - 40 + i % 6 * 9, wide, 20 + i % 3 * 6);
  }
  // Chớp ngầm trong mây.
  const spark = still ? 0 : clamp(Math.sin(time * 1.9) * Math.sin(time * 5.3) * 1.4 - .5, 0, 1);
  if (spark) {
    const x = 480 + Math.sin(Math.floor(time * .8) * 4.7) * 420, glow = g.createRadialGradient(x, low - 30, 4, x, low - 30, 210);
    glow.addColorStop(0, '#c9d8ffcc');
    glow.addColorStop(1, '#7d95ff00');
    g.globalAlpha = spark * .7;
    g.fillStyle = glow;
    g.fillRect(x - 210, low - 240, 420, 420);
  }
  g.globalAlpha = 1;
  g.strokeStyle = '#c4e2f0';
  g.lineWidth = 1;
  g.beginPath();
  for (let i = 0; i < 150; i++) {
    const t = still ? i * .618 % 1 : (time * (1.5 + i % 4 * .2) + i * .618) % 1, x = area.left + i * 97.31 % area.width - t * 60, y = area.top + 40 + t * 960;
    g.moveTo(x, y);
    g.lineTo(x - 3, y + 17);
  }
  g.globalAlpha = .34;
  g.stroke();
  if (flash > 0 && !still) {
    g.globalAlpha = flash * .2;
    g.fillStyle = '#dbe6ff';
    g.fillRect(-700, -700, 2400, 2000);
  }
  g.restore();
}
