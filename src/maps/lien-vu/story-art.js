import {omen} from '../encounter-signs.js';
import {arc, wash} from '../tong-mon/inlay-art.js';
import {drawLotusBank} from './reeds.js';
import {drawPassage} from './lotus-passage.js';
import {drawLotus} from './foliage.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {canvas, clamp, ellipse, polygon} from '../../engine/pixels.js';
import {drawStoryProp} from '../story-props.js';
import {drawPatrol, patrolFrames} from '../../story/sprites.js';
import {lightning} from '../../story/storm-court.js';
import {vineGate, brokenPost, floodPosts, nestRoots, patrolSpot, riverRocks, wormNest} from './story-layout.js';

const waterLight = '#b9dcd3', waterShade = '#1f5058';
function ripple(g, x, y, radius, time, phase, still) {
  g.save();
  g.lineWidth = 1;
  g.strokeStyle = waterLight;
  for (let i = 0; i < 2; i++) {
    const t = still ? .35 + i * .3 : (time * .38 + phase + i * .5) % 1;
    g.globalAlpha = (1 - t) * .5;
    g.beginPath();
    g.ellipse(x, y, radius * (.7 + t * .9), radius * (.3 + t * .38), 0, 0, Math.PI * 2);
    g.stroke();
  }
  g.restore();
}

// Vật đứng trong nước: che phần chân bằng màu nước rồi thêm gợn sóng.
function standInWater(g, sheet, art, x, y, radius, time, phase, still) {
  g.save();
  g.globalAlpha = .4;
  ellipse(g, waterShade, x, y + 1, radius * 1.15, radius * .46);
  g.restore();
  drawStoryProp(g, sheet, art, x, y);
  g.save();
  g.globalAlpha = .62;
  ellipse(g, '#3a7d80', x, y + 1.5, radius * .82, radius * .26);
  g.restore();
  ripple(g, x, y + 1, radius, time, phase, still);
}

// Dải vải báo hiệu của đội tuần buộc trên cọc.
function drawCloth(g, x, y, time, still) {
  const wave = i => still ? Math.sin(i * 1.1) * 2 : Math.sin(time * 5 - i * .9) * (1 + i * .55);
  const top = [], low = [];
  for (let i = 0; i <= 6; i++) {
    top.push([x + i * 4.4, y + wave(i) - 2.4 + i * .3]);
    low.unshift([x + i * 4.4, y + wave(i) + 2.2 - i * .1]);
  }
  polygon(g, '#6d2020', [...top, ...low].map(([u, v]) => [u, v + 1]));
  polygon(g, '#c2483a', [...top, ...low]);
}

// Mốc mặt nước ở hàng 481. Mỗi chân rễ có bóng và gợn riêng.
const nestFrames = [
  {sx:0, width:512, size:73, feet:[[-23, 10], [16, 17]]},
  {sx:512, width:556, size:82, feet:[[-24, 15], [30, 7]]},
  {sx:1068, width:468, size:40, feet:[[0, 17]]}
];
function drawNest(g, sheet, kind, x, y, time, still) {
  const {sx, width, size, feet} = nestFrames[kind];
  const scale = size / width;
  g.save();
  g.translate(x, y);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  for (const [dx, r] of feet) {
    ellipse(g, '#092e3866', dx + 1, 1, r, 3);
    ellipse(g, '#07293288', dx, 0, r * .8, 1.6);
  }
  g.drawImage(sheet, sx, 0, width, 512, -size / 2, -481 * scale, size, 512 * scale);
  for (const [dx, r] of feet) {
    const t = still ? .3 : (time * .42 + (dx + 30) / 60) % 1;
    arc(g, dx, 0, r, 1.7, .25, 1.3, '#acded599', .6);
    arc(g, dx, 0, r, 1.7, 1.9, 3.2, '#87caca99', .6);
    g.globalAlpha = .45 * (1 - t);
    arc(g, dx, 0, r + t * 6, 2 + t * 5, .5, 2.8, waterLight, .55);
    g.globalAlpha = 1;
  }
  g.restore();
}

// Các vật dựng sẵn trên hồ, xếp lớp theo y cùng cây và nhân vật. motion.story: nhiệm vụ đã tới đâu.
export function storyScenery({storyProps:sheet, storyPatrol, storyRoots, passageLotus}, motion) {
  const item = (x, y, h, draw) => ({x, y, w:60, h, draw:g => draw(g, motion.time, motion.still)});
  return [
    {...item(vineGate.x,vineGate.y-18,80,(g,time,still)=>{
      drawPassage(g,passageLotus,vineGate,motion.story?.roots && motion.story.rescued,time,still);
    }),w:98},
    ...floodPosts.map(({x, y, art}, index) => item(x, y, 84, (g, time, still) => {
      standInWater(g, sheet, art, x, y, 13, time, index * .4, still);
      drawCloth(g, x + 3, y - 63, time + index, still);
    })),
    ...riverRocks.map(({x,y,art},index)=>{
      const bank=smallSprite(90,60,20,g=>{
        const side=index===0?-1:1;
        drawLotusBank(g,side*13,-2,.87,74+index);
        drawStoryProp(g,sheet,art,0,0,{scale:[.86,1,.77][index]});
        ellipse(g,'#266063aa',0,0,18,3);
        drawLotus(g,-side*13,3,.82,index+63);
      });
      return item(x,y,64,g=>bank(g,x,y));
    }),
    item(brokenPost.x,brokenPost.y,65,(g,time,still)=>{
      const {x,y}=brokenPost;
      const waiting=motion.story?.roots && !motion.story.rescued;
      standInWater(g,sheet,motion.story?.rescued?'broken-post':'broken-post-tube',x,y,13,time,.7,still);
      if(waiting){
        // The patrol light marks the broken post until the rescue.
        const t=still?0:time;
        wash(g,x,y-13,35,35,'#ffb04c8c');
        for(let i=0;i<8;i++){
          const u=x+Math.cos(i*3.6+t)*6;
          g.fillStyle=i%3?'#ffcf798a':'#fff3afa1';
          g.fillRect(u-4,y+1+i*2,4+Math.sin(i+t)*3,1);
        }
      }
    }),
    item(patrolSpot.x, patrolSpot.y, 60, (g, time, still) => {
      if (!motion.story?.waiting) return;
      for(const d of [-1,1])drawLotusBank(g,patrolSpot.x+d*28,patrolSpot.y,.65,21+d);
      wash(g,patrolSpot.x,patrolSpot.y,36,18,'#ffe6a077');
      const {x,y}=patrolSpot;
      g.save();
      g.beginPath();
      g.rect(x-32,y-64,64,64);
      g.clip();
      drawPatrol(g,storyPatrol,patrolFrames.standing+(still?0:Math.floor(time*1.4)%2),x,y+4,{shadow:false});
      g.restore();
      ellipse(g,'#1236398c',x,y,14,2);
      for(const dx of [-9,3])ellipse(g,'#acd6c699',x+dx,y,5,.65);
      ripple(g,x,y,12,time,.1,still);
    }),
    ...[...nestRoots, {...wormNest, kind:2}].map(({x, y, kind}) =>
      item(x, y, 76, (g, time, still) => drawNest(g, storyRoots, kind, x, y, time, still)))
  ];
}

// Hôm Hắc Giao độ kiếp: bóng nó lượn dưới Lạch Nước Sâu, kiếp vân xoáy phía trên lạch.
const channel = {x:1938, y:500, rx:128, ry:54}, vortex = {x:1892, y:318};
export function drawGiaoShadow(g, time, still) {
  const at = t => { const a = t * 1.9, far = 1 + .16 * Math.sin(a * 3); return [channel.x + Math.cos(a) * channel.rx * far, channel.y + Math.sin(a) * channel.ry * far]; };
  const now = still ? .4 : time * .3, spine = Array.from({length:40}, (_, i) => at(now - i * .043));
  g.save();
  const murk = g.createRadialGradient(0, 0, 20, 0, 0, 200);
  murk.addColorStop(0, '#061420a0');
  murk.addColorStop(1, '#06142000');
  g.save();
  g.translate(channel.x - 20, channel.y - 10);
  g.scale(1.3, .5);
  g.fillStyle = murk;
  g.fillRect(-200, -200, 400, 400);
  g.restore();
  omen(g,'giao',channel.x,channel.y,time,still);
  g.lineCap = g.lineJoin = 'round';
  for (const [grow, color] of [[9, '#0a1f3038'], [0, '#050f1cb0']]) {
    g.strokeStyle = color;
    for (let i = 1; i < spine.length; i++) {
      const t = i / spine.length;
      g.lineWidth = Math.max(1, (t < .16 ? 11 + t * 50 : 20 * (1 - (t - .16) / .84) + 1) + grow);
      g.beginPath();
      g.moveTo(...spine[i - 1]);
      g.lineTo(...spine[i]);
      g.stroke();
    }
  }
  // Đầu có sừng và râu, chân bơi hai bên thân.
  const [[hx, hy], [nx, ny]] = spine, angle = Math.atan2(hy - ny, hx - nx);
  const limb = (x, y, turn, long, width) => polygon(g, '#050f1cb0', [[x + Math.cos(turn + 1.57) * width, y + Math.sin(turn + 1.57) * width], [x + Math.cos(turn) * long, y + Math.sin(turn) * long * .8], [x - Math.cos(turn + 1.57) * width, y - Math.sin(turn + 1.57) * width]]);
  limb(hx, hy, angle, 21, 8);
  for (const side of [-1, 1]) {
    limb(hx, hy, angle + Math.PI + side * .5, 23, 2.6);
    for (const i of [10, 22]) limb(...spine[i], angle + Math.PI + side * (1.1 + (still ? 0 : .3 * Math.sin(time * 3 + i))) - i * .08, 23, 4);
  }
  ripple(g, hx, hy, 20, time, .3, still);
  g.restore();
}

// Cụm mây: nhiều múi tròn, đỉnh sáng đáy tối. shade: 0 là mây sẫm ở vành ngoài, 1 là mây nhạt cuộn phía trên.
const puffs = [];
function cloudPuff(shade) {
  if (puffs[shade]) return puffs[shade];
  const puff = puffs[shade] = canvas(160, 104), g = puff.getContext('2d');
  const lobes = [[44, 58, 32], [80, 46, 40], [116, 58, 32], [80, 64, 34]];
  for (const [colors, dx, dy, k] of [[['#101628f0', '#141b3000'], 0, 4, 1.12], [shade ? ['#4c5886e0', '#38436c00'] : ['#2c365aec', '#232c4a00'], 0, 0, 1], [shade ? ['#8591c04c', '#6d79aa00'] : ['#56638f58', '#3d487000'], -4, -10, .8]]) for (const [x, y, r] of lobes) {
    const glow = g.createRadialGradient(x + dx, y + dy, r * k * .35, x + dx, y + dy, r * k);
    glow.addColorStop(0, colors[0]);
    glow.addColorStop(1, colors[1]);
    g.fillStyle = glow;
    g.fillRect(0, 0, 160, 104);
  }
  return puff;
}
export function drawTribulation(g, time, still) {
  const {x, y} = vortex, beat = still ? 0 : time, cycle = still ? 9 : time % 4.6, turn = Math.floor(time / 4.6);
  const strike = cycle < .42 ? 1 - cycle / .42 : 0, spark = still ? .3 : clamp(Math.sin(time * 2.3) * Math.sin(time * 6.1) * 1.5 - .35, 0, 1);
  g.save();
  g.imageSmoothingEnabled = true;
  // Mây xoáy thành vòng, càng vào giữa càng nhanh, chừa một mắt bão sáng điện.
  for (const [count, rx, ry, speed, size, shade] of [[15, 164, 46, .12, 1.05, 0], [12, 118, 32, .2, .8, 1], [9, 70, 18, .32, .55, 0]]) for (let i = 0; i < count; i++) {
    const a = i / count * Math.PI * 2 + beat * speed, w = 128 * size * (.9 + .2 * Math.sin(i * 2.7)), near = Math.sin(a);
    g.globalAlpha = .5 + .17 * near;
    g.drawImage(cloudPuff(shade), x + Math.cos(a) * rx - w / 2, y + near * ry - w * .3, w, w * .65);
  }
  const light = Math.max(spark * .7, strike);
  if (light) {
    const glow = g.createRadialGradient(x, y + 6, 3, x, y + 6, 130);
    glow.addColorStop(0, '#dbe6ff');
    glow.addColorStop(.35, '#8da9ff90');
    glow.addColorStop(1, '#6f8cff00');
    g.globalAlpha = light * .8;
    g.fillStyle = glow;
    g.fillRect(x - 130, y - 124, 260, 260);
  }
  g.globalAlpha = 1;
  if (strike) {
    const sx = channel.x + Math.sin(turn * 2.4) * 110, sy = channel.y - 6 + Math.cos(turn * 3.7) * 34;
    lightning(g, sx, sy, turn + 3, strike, sy - y);
    g.globalAlpha = strike * .7;
    ellipse(g, '#cfe0ff', sx, sy, 34 * (1.4 - strike), 11 * (1.4 - strike));
  }
  g.restore();
}
