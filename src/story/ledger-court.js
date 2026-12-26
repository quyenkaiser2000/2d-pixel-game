import {inscription} from '../maps/kiem-trung/inscriptions.js';
import {at,lantern} from './craft.js';
import {line,gold,ink} from '../maps/dong-bang-mach/halls-stone.js';
import {canvas, clamp, ellipse, polygon, randomFrom} from '../engine/pixels.js';

// Mực cảnh trong sổ trực: nền giấy cũ kẻ cột son, chữ mực mờ và con dấu giả khổng lồ ở giữa.
const area = {left:-260, top:-70, width:1480, height:820}, density = 2, tau = Math.PI * 2;
const seal = {x:480, y:322, size:206};

// Matched lacquer spindles and the frayed silk binding of the ledger.
function binding(g,side){
  at(g,480+side*395,320,1,()=>{
    const shade=g.createLinearGradient(-25,0,25,0);
    ['#160f1d','#974531','#e39854','#632235','#1b1426'].forEach((c,i)=>shade.addColorStop(i/4,c));
    g.fillStyle=shade;g.fillRect(-25,-318,50,636);
    for(const h of [-282,-250,246,278]){
      for(let i=0;i<5;i++)line(g,[[-27,h+i*4],[27,h+i*4]],i%2?gold:ink,3);
    }
    for(let i=0;i<22;i++){
      const y=-218+i*21;
      line(g,[[0,y],[-12,y+10],[0,y+21],[12,y+10],[0,y]],gold,1.3);
    }
    lantern(g,side*37,-182,'#ff5131');
  });
}

function paintSeal(g, random) {
  const {x, y, size} = seal, half = size / 2, red = '#a3271f';
  g.save();
  g.translate(x, y);
  g.scale(1, .62);
  g.globalAlpha = .3;
  g.lineJoin = 'round';
  g.strokeStyle = red;
  for (const [pad, width] of [[0, 9], [-15, 3]]) {
    g.lineWidth = width;
    g.strokeRect(-half - pad, -half - pad, size + pad * 2, size + pad * 2);
  }
  g.globalAlpha=.6;
  for(const [i,u,v] of [[0,42,-43],[5,42,43],[4,-42,-43],[3,-42,43]])
    inscription(g,i,u,v,69,red);
  // Mực son loang lỗ chỗ.
  g.globalAlpha = .22;
  for (let i = 0; i < 70; i++) ellipse(g, i % 3 ? '#e4d3a8' : red, (random() - .5) * size * 1.06, (random() - .5) * size * 1.06, 1 + random() * 3.4, 1 + random() * 2.4);
  g.restore();
}

let paper;
function sheet() {
  if (paper) return paper;
  paper = canvas(area.width * density, area.height * density);
  const g = paper.getContext('2d'), random = randomFrom(2207);
  g.scale(density, density);
  g.translate(-area.left, -area.top);
  const base = g.createRadialGradient(480, 320, 120, 480, 320, 800);
  base.addColorStop(0, '#eadbb4');
  base.addColorStop(.55, '#d8c493');
  base.addColorStop(1, '#8d7a55');
  g.fillStyle = base;
  g.fillRect(area.left, area.top, area.width, area.height);
  for (let i = 0; i < 5200; i++) {
    g.globalAlpha = .08 + random() * .1;
    g.fillStyle = i % 2 ? '#7c6437' : '#fff6d8';
    g.fillRect(area.left + random() * area.width, area.top + random() * area.height, 2 + random() * 9, .7);
  }
  // Vết ố và nếp gấp của cuốn sổ cũ.
  for (let i = 0; i < 16; i++) {
    g.globalAlpha = .05;
    ellipse(g, '#5d441f', area.left + random() * area.width, area.top + random() * area.height, 40 + random() * 90, 24 + random() * 46);
  }
  g.globalAlpha = .16;
  for (const x of [100, 480, 860]) {
    const fold = g.createLinearGradient(x - 16, 0, x + 16, 0);
    fold.addColorStop(0, '#6b512900');
    fold.addColorStop(.5, '#4a3517');
    fold.addColorStop(.52, '#fff3cf');
    fold.addColorStop(1, '#fff3cf00');
    g.fillStyle = fold;
    g.fillRect(x - 16, area.top, 32, area.height);
  }
  g.globalAlpha = .5;
  g.fillStyle = '#a8483a';
  for (let x = area.left + 14; x < area.left + area.width; x += 76) g.fillRect(x, area.top, 1.2, area.height);
  for (const y of [70, 572]) { g.fillRect(area.left, y, area.width, 2.4); g.fillRect(area.left, y + (y < 300 ? -6 : 7), area.width, 1); }
  // Dòng ghi giao ca. Giữa sân nhạt để không lẫn với nhân vật.
  for (let x = area.left + 52; x < area.left + area.width; x += 76) for (let y = area.top + 34; y < area.top + area.height; y += 46) {
    if (random() < .22) continue;
    const middle = clamp(1.35 - Math.hypot((x - 480) / 420, (y - 320) / 270), 0, 1);
    g.globalAlpha = .34 - middle * .23;
    if (Math.hypot(x-480,y-322)>145) inscription(g,[0,4,5,3,2][Math.floor(random()*5)],x,y,24,'#453027');
  }
  g.globalAlpha = 1;
  paintSeal(g, random);
  // Mực tràn từ ngoài vào, khép thành bờ sân.
  for (let i = 0; i < 170; i++) {
    const a = i / 170 * tau, far = 1.02 + random() * .3, x = 480 + Math.cos(a) * 452 * far, y = 320 + Math.sin(a) * 306 * far;
    g.globalAlpha = .5 + random() * .35;
    ellipse(g, i % 4 ? '#191a24' : '#2a2b3a', x + Math.cos(a) * 40, y + Math.sin(a) * 30, 34 + random() * 46, 22 + random() * 30);
  }
  g.globalAlpha = 1;
  const dark = g.createRadialGradient(480, 320, 430, 480, 320, 860);
  dark.addColorStop(0, '#12131c00');
  dark.addColorStop(.42, '#12131ce0');
  dark.addColorStop(1, '#0c0d14');
  g.fillStyle = dark;
  g.fillRect(area.left, area.top, area.width, area.height);
  // Layered ink wash peaks behind the scroll.
  for(let k=0;k<3;k++){
    const ridge=[];
    for(let x=-260;x<1230;x+=4){
      const y=-65+k*36+18*Math.sin(x*.043)+26*Math.cos(x*.018+k)+random()*10;
      ridge.push([x,y]);
      g.fillStyle='#17162738';g.fillRect(x,y,3,random()*24);
    }
    polygon(g,['#8e725b','#51434a','#242333'][k],[[-260,-90],...ridge,[1230,-90]]);
  }
  for(const side of [-1,1])binding(g,side);
  return paper;
}

export function drawLedgerCourt(g, time, still) {
  g.fillStyle = '#0c0d14';
  g.fillRect(-700, -500, 2400, 1700);
  g.imageSmoothingEnabled = true;
  g.drawImage(sheet(), area.left, area.top, area.width, area.height);
  // Con dấu giả đập như mạch.
  const beat = still ? .3 : .5 + .5 * Math.sin(time * 1.8), glow = g.createRadialGradient(seal.x, seal.y, 8, seal.x, seal.y, 190);
  glow.addColorStop(0, `rgba(226,58,40,${.1 + beat * .14})`);
  glow.addColorStop(1, 'rgba(226,58,40,0)');
  g.fillStyle = glow;
  g.fillRect(seal.x - 190, seal.y - 190, 380, 380);
  if (still) return;
  for (let i = 0; i < 34; i++) {
    const t = (time * (.1 + i % 5 * .02) + i * .137) % 1, x = 120 + i * 197 % 720 + Math.sin(time + i) * 10, y = 560 - t * 470;
    g.globalAlpha = Math.sin(t * Math.PI) * .6;
    ellipse(g, i % 6 ? '#22222e' : '#b0342a', x, y, 1.6 + i % 3 * .8, 2 + i % 3);
  }
  g.globalAlpha = 1;
}

// Vệt mực và ánh son quấn dưới chân kiếm tu ấn giả.
export function drawSealAura(g, foe, time, still, shown) {
  g.save();
  g.globalAlpha = shown * .8;
  const glow = g.createRadialGradient(foe.x, foe.y - 16, 3, foe.x, foe.y - 16, 46);
  glow.addColorStop(0, '#ff4a3870');
  glow.addColorStop(1, '#ff4a3800');
  g.fillStyle = glow;
  g.fillRect(foe.x - 46, foe.y - 62, 92, 92);
  for (let i = 0; i < 9; i++) {
    const t = still ? .4 : (time * .7 + i / 9) % 1, a = i * 2.2 + time * .8;
    g.globalAlpha = shown * Math.sin(t * Math.PI) * .75;
    ellipse(g, i % 3 ? '#181824' : '#c23a2c', foe.x + Math.cos(a) * (12 + t * 14), foe.y - t * 52, 3.4 - t * 2, 4.6 - t * 2.6);
  }
  g.restore();
}
