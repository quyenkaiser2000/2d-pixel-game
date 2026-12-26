import {omen} from '../encounter-signs.js';
import {canvas, ellipse, polygon} from '../../engine/pixels.js';
import {createStoryMarks} from '../../quests/story-marks.js';
import {encounterTalk, openToday} from '../../story/scenes.js';
import {turtleBank} from '../../story/magma-stage.js';
import {zoneAt} from './expedition-layout.js';

// Cơ duyên ở miệng núi lửa: hôm nào được rút thì Hỏa Quy nổi lên ngủ ngay dưới cầu đá.
export function createCraterStory(hero, hud) {
  const {player} = hero, asleep = () => openToday(player, 'hoa-quy');
  const meet = () => hud.openQuestDialogue?.(encounterTalk(player, 'hoa-quy', () => hud.enterStory?.('hoa-quy')));
  const story = createStoryMarks({hero, hud, zone:zoneAt, idleObjective:'Dạo quanh Dung Nham', canInteract:() => hero.hp > 0,
    places:() => asleep() ? [{...turtleBank, omen:'turtle', label:'Nhìn tảng đá đang thở', act:meet}] : []});
  return {...story, asleep};
}

// Thân ngập nửa dưới trong dung nham, mai nhô lên hạ xuống theo nhịp thở.
const bed = {x:1110, y:640}, cell = [528, 440], size = .45, wide = 82, rim = 13;
let warm;
function lavaGlow() {
  if (warm) return warm;
  warm = canvas(300, 120);
  const g = warm.getContext('2d'), glow = g.createRadialGradient(75, 60, 8, 75, 60, 60);
  glow.addColorStop(0, '#fff0a8d0');
  glow.addColorStop(.45, '#ffb340a0');
  glow.addColorStop(1, '#ff7a1c00');
  g.scale(2, 1);
  g.fillStyle = glow;
  g.fillRect(0, 0, 150, 120);
  return warm;
}

export function drawSleepingTurtle(g, sheet, time, still) {
  if (!sheet) return;
  const {x, y} = bed, breath = still ? .5 : .5 - .5 * Math.cos(time * 1.3), rise = 10 - breath * 9;
  g.save();
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  omen(g,'turtle',x,y,time,still);
  g.drawImage(lavaGlow(), x - 160, y - 54, 320, 116);
  g.save();
  g.beginPath();
  g.moveTo(x - wide, y - 170);
  g.lineTo(x + wide, y - 170);
  g.lineTo(x + wide, y);
  g.ellipse(x, y, wide, rim, 0, 0, Math.PI);
  g.closePath();
  g.clip();
  g.drawImage(sheet, 0, 0, ...cell, x - 271 * size, y - 330 * size + rise, cell[0] * size, cell[1] * size);
  g.restore();
  // Viền dung nham sáng quanh chỗ thân chìm, sóng lan ra mỗi khi mai hạ xuống.
  g.lineCap = 'round';
  for (const [width, color, drop] of [[7, '#e4481a', 3], [3.4, '#ffb03a', 1], [1.4, '#fff3b0', 0]]) {
    g.lineWidth = width;
    g.strokeStyle = color;
    g.beginPath();
    g.ellipse(x, y - 3 + drop, wide + 4, rim + 2, 0, .1, Math.PI - .1);
    g.stroke();
  }
  g.lineWidth = 1.6;
  g.strokeStyle = '#ffd98a';
  for (let i = 0; i < 3; i++) {
    const t = still ? .3 + i * .25 : (time * .207 + i / 3) % 1;
    g.globalAlpha = .55 * (1 - t);
    g.beginPath();
    g.ellipse(x, y + 2, wide + 8 + t * 52, rim + 5 + t * 22, 0, 0, Math.PI);
    g.stroke();
  }
  g.globalAlpha = 1;
  if (!still) {
    for (let i = 0; i < 9; i++) {
      const t = (time * (.32 + i % 3 * .07) + i * .31) % 1, side = Math.sin(i * 4.1) * wide;
      g.globalAlpha = Math.sin(t * Math.PI) * .85;
      ellipse(g, i % 2 ? '#ffc24a' : '#ff7a24', x + side + Math.sin(time + i) * 5, y - 12 - t * 78, 1.8, 1.8);
    }
    // Tiếng ngáy bay lên từ phía đầu.
    for (let i = 0; i < 3; i++) {
      const t = (time * .207 + i * .16) % 1, s = 5 + i * 2.4, u = x - 88 + t * 20 + i * 4, v = y - 44 - t * 52 - i * 5;
      if (t > .72) continue;
      g.globalAlpha = Math.sin(t / .72 * Math.PI);
      const z = d => [[u, v + d], [u + s, v + d], [u + s, v + 2 + d], [u + 3, v + s - 2 + d], [u + s, v + s - 2 + d], [u + s, v + s + d], [u, v + s + d], [u, v + s - 2 + d], [u + s - 3, v + 2 + d], [u, v + 2 + d]];
      polygon(g, '#4b1a14', z(1.4));
      polygon(g, '#fff0c8', z(0));
    }
  }
  g.restore();
}
