import {canvas, ellipse, polygon, randomFrom} from '../../engine/pixels.js';
import {drawStoryProp} from '../story-props.js';
import {drawLotus} from './foliage.js';
import {drawPatrol, drawRoot, patrolFrames, rootFrames} from '../../story/sprites.js';
import {brokenPost, floodPosts, northStump, patrolSpot, raftLane, riverRocks, vineArches} from './story-layout.js';

const waterLight = '#b9dcd3', waterShade = '#1f5058';
const raftWidth = 128, raftHeight = 76, raftDensity = 2;
const rafts = [];

function raftSprite(index) {
  if (rafts[index]) return rafts[index];
  const sprite = canvas(raftWidth * raftDensity, raftHeight * raftDensity), g = sprite.getContext('2d');
  const random = randomFrom(4100 + index * 37);
  g.scale(raftDensity, raftDensity);
  g.translate(raftWidth / 2, raftHeight / 2 + 4);
  ellipse(g, '#12373f66', 0, 7, 47, 17);
  // Lá sen bện thành bè: ba hàng gối lên nhau, hoa dày ở giữa.
  const pads = [];
  for (let row = -1; row <= 1; row++) {
    for (let i = -2; i <= 2; i++) pads.push([i * 17 + row * 6 + random() * 5, row * 9 + random() * 4, .84 + random() * .3]);
  }
  pads.sort((a, b) => a[1] - b[1]);
  for (const [x, y, scale] of pads) drawLotus(g, x, y, scale, Math.floor(random() * 90000) + 1);
  return rafts[index] = sprite;
}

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

// Dải vải trên cọc bay về đông: người chơi thấy gió ngược với chiều bè trôi.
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

export function drawRafts(g, time, left, top, width, height, still) {
  const {from, to, y, sway, speed, count} = raftLane;
  const span = from - to;
  for (let i = 0; i < count; i++) {
    const t = ((still ? 0 : time * speed / span) + i / count) % 1;
    const x = from - t * span, py = y + Math.sin(t * 5.2 + i * 1.7) * sway;
    if (x < left - 80 || x > left + width + 80 || py < top - 50 || py > top + height + 50) continue;
    g.save();
    // Hiện dần ở đầu dòng, chìm dần ở vũng phía tây.
    g.globalAlpha = Math.min(1, t * 9, (1 - t) * 9);
    g.strokeStyle = waterLight;
    g.lineWidth = 1;
    const alpha = g.globalAlpha;
    for (let k = 0; k < 3; k++) {
      g.globalAlpha = alpha * (.42 - k * .11);
      g.beginPath();
      g.moveTo(x + 42 + k * 11, py - 10 + k * 2);
      g.quadraticCurveTo(x + 58 + k * 13, py + 3, x + 42 + k * 11, py + 15 - k * 2);
      g.stroke();
    }
    g.globalAlpha = alpha;
    g.imageSmoothingEnabled = true;
    const bob = still ? 0 : Math.sin(time * 1.3 + i) * .9;
    g.drawImage(raftSprite(i % 3), x - raftWidth / 2, py - raftHeight / 2 + bob, raftWidth, raftHeight);
    g.restore();
  }
}

// Cánh hoa bị gió cuốn về đông quanh đường bè.
export function drawWindPetals(g, time, left, top, width, height, still) {
  if (still) return;
  const {from, to, y} = raftLane;
  const span = from - to + 260;
  for (let i = 0; i < 18; i++) {
    const t = (time * (.045 + i % 5 * .006) + i * .137) % 1;
    const x = to - 130 + t * span, py = y - 70 + (i * 53 % 190) + Math.sin(time * 1.7 + i * 2) * 9;
    if (x < left || x > left + width || py < top || py > top + height) continue;
    g.globalAlpha = Math.min(1, t * 8, (1 - t) * 8) * .85;
    ellipse(g, i % 3 ? '#ffd3df' : '#fff1ee', x, py, 2.2, 1.1);
  }
  g.globalAlpha = 1;
}

// Các vật dựng sẵn trên hồ, xếp lớp theo y cùng cây và nhân vật. motion.story: nhiệm vụ đã tới đâu.
export function storyScenery({storyProps:sheet, storyPatrol, storyRoots}, motion) {
  const item = (x, y, h, draw) => ({x, y, w:60, h, draw:g => draw(g, motion.time, motion.still)});
  return [
    ...Object.values(floodPosts).map(({x, y, art}, index) => item(x, y, 84, (g, time, still) => {
      standInWater(g, sheet, art, x, y, 13, time, index * .4, still);
      drawCloth(g, x + 3, y - 63, time + index, still);
    })),
    ...riverRocks.map(({x, y, art}, index) => item(x, y, 60, (g, time, still) => standInWater(g, sheet, art, x, y, 27, time, index * .3, still))),
    item(brokenPost.x, brokenPost.y, 46, (g, time, still) =>
      standInWater(g, sheet, motion.story?.rescued ? 'broken-post' : 'broken-post-tube', brokenPost.x, brokenPost.y, 13, time, .7, still)),
    ...vineArches.map(({x, y, kind}, index) => item(x, y, 90, (g, time, still) => {
      if (!motion.story?.roots) return;
      drawRoot(g, storyRoots, rootFrames.arch + kind, x, y, {scale:.9, flip:index === 1});
      ripple(g, x, y + 1, 26, time, index * .3, still);
    })),
    item(patrolSpot.x, patrolSpot.y, 60, (g, time, still) => {
      if (!motion.story?.waiting) return;
      drawPatrol(g, storyPatrol, patrolFrames.standing + (still ? 0 : Math.floor(time * 1.4) % 2), patrolSpot.x, patrolSpot.y);
      ripple(g, patrolSpot.x, patrolSpot.y + 1, 13, time, .1, still);
    }),
    item(northStump.x, northStump.y, 40, (g, time, still) => standInWater(g, sheet, 'stump', northStump.x, northStump.y, 19, time, .2, still))
  ];
}
