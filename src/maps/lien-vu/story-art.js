import {ellipse, polygon} from '../../engine/pixels.js';
import {drawStoryProp} from '../story-props.js';
import {drawPatrol, drawRoot, patrolFrames, rootFrames} from '../../story/sprites.js';
import {brokenPost, floodPosts, nestRoots, patrolSpot, riverRocks, vineArches, wormNest} from './story-layout.js';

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

// Các vật dựng sẵn trên hồ, xếp lớp theo y cùng cây và nhân vật. motion.story: nhiệm vụ đã tới đâu.
export function storyScenery({storyProps:sheet, storyPatrol, storyRoots}, motion) {
  const item = (x, y, h, draw) => ({x, y, w:60, h, draw:g => draw(g, motion.time, motion.still)});
  return [
    ...floodPosts.map(({x, y, art}, index) => item(x, y, 84, (g, time, still) => {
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
    item(wormNest.x, wormNest.y, 40, (g, time, still) => standInWater(g, sheet, 'stump', wormNest.x, wormNest.y, 19, time, .2, still)),
    ...nestRoots.map(({x, y, kind}, index) => item(x, y, 90, (g, time, still) => {
      drawRoot(g, storyRoots, rootFrames.arch + kind, x, y, {scale:.7, flip:index === 1});
      ripple(g, x, y + 1, 22, time, index * .4, still);
    }))
  ];
}
