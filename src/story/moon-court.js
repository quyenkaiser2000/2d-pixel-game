import {field} from '../maps/tong-mon/terrain-field.js';
import {course,marble,bronze,schist,prism} from '../maps/dong-bang-mach/halls-stone.js';
import {jewel,scroll} from '../maps/tong-mon/seal-stone-art.js';
import {at} from './craft.js';
import {lunar} from './wild-banks.js';
import {canvas, ellipse, pixel, polygon, randomFrom} from '../engine/pixels.js';
import {moonPillars} from './moon-stage.js';

// Nguyệt Đài trong cấm chế: sân đá tròn nổi trên biển mây, trăng tròn phía bắc.
export const area = {left:-260, top:-190, width:1480, height:920};
const density = 2, tau = Math.PI * 2, center = [480, 330], rim = [404, 256];
const moon = [480, -26, 56];

function ring(g, scale, color, width) {
  g.beginPath();
  g.ellipse(...center, rim[0] * scale, rim[1] * scale, 0, 0, tau);
  g.lineWidth = width;
  g.strokeStyle = color;
  g.stroke();
}
let court;
function sheet() {
  if (court) return court;
  court = canvas(area.width * density, area.height * density);
  const g = court.getContext('2d'), random = randomFrom(4177);
  g.scale(density, density);
  g.translate(-area.left, -area.top);
  const sky = g.createLinearGradient(0, area.top, 0, area.top + area.height);
  for (const [t, color] of [[0, '#0d1738'], [.3, '#22376a'], [.6, '#35568a'], [1, '#141f46']]) sky.addColorStop(t, color);
  g.fillStyle = sky;
  g.fillRect(area.left, area.top, area.width, area.height);
  for (let i = 0; i < 260; i++) {
    g.globalAlpha = .3 + random() * .6;
    pixel(g, area.left + random() * area.width, area.top + random() * 230, 1 + random(), 1 + random(), i % 5 ? '#e4eeff' : '#ffe9b8');
  }
  g.globalAlpha = 1;
  const [mx, my, mr] = moon, glow = g.createRadialGradient(mx, my, mr * .8, mx, my, 330);
  glow.addColorStop(0, '#d9e9ffb0');
  glow.addColorStop(1, '#9cc0ff00');
  g.fillStyle = glow;
  g.fillRect(mx - 330, my - 330, 660, 660);
  ellipse(g, '#f3f7ff', mx, my, mr, mr);
  g.save();
  g.beginPath();
  g.arc(mx, my, mr, 0, tau);
  g.clip();
  for (const [x, y, rx, ry] of [[-26, -14, 24, 17], [14, -30, 15, 11], [22, 14, 26, 19], [-18, 30, 18, 11], [44, -12, 9, 9]]) ellipse(g, '#c5d3ec', mx + x, my + y, rx, ry);
  g.restore();
  // Mây xa mỏng hơn ở chân trời, thành từng lớp dày dưới chân đài.
  const mist=canvas(area.width,area.height), ctx=mist.getContext('2d');
  const clouds=ctx.createImageData(area.width,area.height);
  for(let y=170;y<area.height;y++)for(let x=0;x<area.width;x++){
    const u=x/132,v=y/52;
    const density=field(u,v,71)+.46*field(u*3,v*3,11)+.21*field(u*8,v*9,29)+.09*field(u*19,v*21,31);
    const k=(y*area.width+x)*4;
    const light=Math.max(0,1-Math.abs(density-1.06)*2);
    clouds.data.set([111+88*light,143+76*light,211+43*light,Math.min(1,(y-170)/150)*Math.max(0,Math.min(152,(density-.59)*255))],k);
  }
  ctx.putImageData(clouds,0,0);
  g.drawImage(mist,area.left,area.top);
  // Vách sân.
  for (let i = 34; i >= 0; i -= 2) {
    g.beginPath();
    g.ellipse(center[0], center[1] + i, rim[0], rim[1], 0, 0, tau);
    g.fillStyle = i > 30 ? '#0c1431' : i % 8 ? '#2b3b62' : '#3d5180';
    g.fill();
  }
  // Mặt đá: các vòng phiến lát theo hướng tâm.
  const bands = [1, .87, .72, .56, .4, .24];
  for (let b = 0; b < bands.length; b++) {
    const outer = bands[b], inner = bands[b + 1] ?? 0, count = Math.max(8, Math.round(46 * outer));
    for (let i = 0; i < count; i++) {
      const a = (i + (b % 2) * .5) / count * tau, z = (i + 1 + (b % 2) * .5) / count * tau, shade = (random() - .5) * 17 + (b % 2 ? 6 : 0);
      const point = (angle, r) => [center[0] + Math.cos(angle) * rim[0] * r, center[1] + Math.sin(angle) * rim[1] * r];
      const m = (a + z) / 2;
      polygon(g, `rgb(${118 + shade},${142 + shade},${182 + shade})`, [point(a, outer), point(m, outer), point(z, outer), point(z, inner), point(m, inner), point(a, inner)]);
      g.beginPath();
      g.moveTo(...point(a, outer));
      g.lineTo(...point(a, inner));
      g.lineWidth = 1.2;
      g.strokeStyle = '#33476f90';
      g.stroke();
      for (let k = 0; k < 7; k++) {
        const [x, y] = point(a + random() * (z - a), inner + random() * (outer - inner));
        pixel(g, x, y, 1 + random() * 5, 1, k % 2 ? '#dcebff55' : '#20305455');
      }
    }
    ring(g, outer, '#33476faa', 2);
    ring(g, outer - .006, '#d3e4ff4d', 1);
  }
  // Nguyệt văn giữa sân.
  g.save();
  g.translate(...center);
  g.scale(1, rim[1] / rim[0]);
  g.strokeStyle = '#e9f3ffb0';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(0, 0, 74, .5, 5.3);
  g.stroke();
  g.beginPath();
  g.arc(24, -10, 58, .75, 4.9);
  g.stroke();
  for (let i = 0; i < 28; i++) {
    const a = i / 28 * tau;
    g.lineWidth = i % 7 ? 1.4 : 3.4;
    g.beginPath();
    g.moveTo(Math.cos(a) * 325, Math.sin(a) * 325);
    g.lineTo(Math.cos(a) * (i % 7 ? 338 : 346), Math.sin(a) * (i % 7 ? 338 : 346));
    g.stroke();
  }
  g.restore();
  // Băng bám dày ở mép sân, nhất là quanh ba trụ.
  for (let i = 0; i < 420; i++) {
    const near = i < 210, a = random() * tau, [px, py] = moonPillars[i % 3], far = random();
    const x = near ? px + (480 - px) * far * .3 + Math.cos(a) * far * 66 : center[0] + Math.cos(a) * rim[0] * (.8 + random() * .19);
    const y = near ? py + (330 - py) * far * .3 + Math.sin(a) * far * 34 : center[1] + Math.sin(a) * rim[1] * (.8 + random() * .19);
    if (((x - center[0]) / rim[0]) ** 2 + ((y - center[1]) / rim[1]) ** 2 > .97) continue;
    g.globalAlpha = .1 + random() * .22;
    ellipse(g, i % 3 ? '#e3f4ff' : '#9fd4f5', x, y, 5 + random() * 17, 2 + random() * 6);
  }
  g.globalAlpha = 1;
  lunar(g);
  return court;
}

export function drawMoonCourt(g, time, still) {
  g.fillStyle = '#0d1738';
  g.fillRect(-700, -600, 2400, 1800);
  g.imageSmoothingEnabled = true;
  g.drawImage(sheet(), area.left, area.top, area.width, area.height);
  g.save();
  for (let i = 0; i < 16; i++) {
    const wide = 230 + i % 4 * 70, x = area.left - 200 + (((i * 257 + (still ? 0 : time * (7 + i % 4 * 4))) % (area.width + 400)) + area.width + 400) % (area.width + 400);
    g.globalAlpha = .1;
    ellipse(g, '#e8f2ff', x, 636 + i % 4 * 26, wide, 24);
  }
  g.restore();
}

// Trụ ấn: sáng lên khi Trấn Linh mượn sức của nó.
export function drawPillar(g, x, y, lit, time, still) {
  const beat = still ? .7 : .65 + .35 * Math.sin(time * 3 + x);
  ellipse(g, '#0c143199', x + 4, y + 4, 30, 11);
  at(g,x,y,1,()=>{
    course(g,29,0,8,schist);course(g,26,8,13,bronze);
    course(g,17,13,76,marble);
    for(const b of [18,70,80])course(g,20,b,b+3,bronze);
    course(g,24,83,89,schist);
    for(const side of [-1,1])scroll(g,side*12,-31,.53);
    jewel(g,0,-51,11,18,lit?'#abffff':'#424866');
    prism(g,0,-105,12,23,0,!lit);
  });
  if (!lit) return;
  const glow = g.createRadialGradient(x, y - 98, 2, x, y - 98, 56);
  glow.addColorStop(0, `rgba(220,246,255,${beat})`);
  glow.addColorStop(1, 'rgba(130,200,255,0)');
  g.fillStyle = glow;
  g.fillRect(x - 56, y - 154, 112, 112);
  ellipse(g, '#f5fcff', x, y - 100, 8, 8);
}
