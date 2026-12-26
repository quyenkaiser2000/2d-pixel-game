import {frozenSeal} from './fortifications.js';
import {ferry} from './wild-banks.js';
import {canvas, clamp, ellipse, polygon, randomFrom} from '../engine/pixels.js';
import {drawCourt, drawFlurries} from '../tower/bamboo-court.js';
import {drawWillow} from '../maps/lien-vu/foliage.js';
import {drawCurrent, drawWade, paintLake, scatterLotus} from './lake-ground.js';
import {drawPatrol, patrolFrames} from './sprites.js';
import {beastLift, drawBeast, drawFallen, drawShot} from './beast-art.js';
import {drawThreats} from './threats.js';
import {escortExit, escortWidth, laneAt, laneHalf, onLane} from './escort-stage.js';
import {coldRules, markSeconds} from './beast-battle.js';

const tau = Math.PI * 2;
const moveTips = {bite:'Sắp cắn · Lùi khỏi vòng', leap:'Sắp vồ · Rời vòng', rush:'Sắp lao · Né ngang', spit:'Sắp phun · Né khỏi đường', slam:'Sắp nện · Nhảy hoặc lùi xa'};

// Phần chung: bầy yêu thú, con vừa gục, dấu trồi lên, dấu báo đòn, thanh máu nhỏ và lời báo đợt.
function createBeasts(g, art, {spark, shot, mark}) {
  const fallen = [];
  let banner = '', until = 0;
  return {
    threats:(state, still) => drawThreats(g, state.attacks, still),
    marks(state, still) {
      for (const {x, y, left} of state.marks) if (left < markSeconds) mark(x, y, 1 - left / markSeconds, still);
    },
    items(state, time, still, ending) {
      const now = state.elapsed;
      while (fallen.length && now - fallen[0].at > .6) fallen.shift();
      const list = fallen.map(body => ({y:body.y - 1, draw:() => drawFallen(g, art, body, now - body.at, spark, still)}));
      if (ending === undefined) for (const enemy of state.enemies) if (enemy.hp > 0) list.push({y:enemy.y, draw:() => drawBeast(g, art, enemy, state, time, still)});
      return list;
    },
    above(state, label, still) {
      for (const a of state.attacks) drawShot(g, a, shot, still);
      for (const enemy of state.enemies) {
        if (!(enemy.hp > 0) || enemy.hp >= enemy.maxHp && !enemy.boss) continue;
        const wide = enemy.boss ? 60 : 30, top = enemy.y - beastLift(enemy.kind) - (enemy.lift ?? 0) - 6;
        g.fillStyle = '#142026';
        g.fillRect(enemy.x - wide / 2 - 1, top - 1, wide + 2, 5);
        g.fillStyle = '#ff8b66';
        g.fillRect(enemy.x - wide / 2, top, wide * enemy.hp / enemy.maxHp, 3);
        if (enemy.boss) {
          g.fillStyle = '#ffd174';
          g.fillRect(enemy.x - wide / 2, top + 4, wide * enemy.poise / enemy.guard, 1.5);
          if (!enemy.poise) label('Phá thế', enemy.x, top - 5, '#ffde85', 9);
        }
      }
    },
    note(event, state) {
      if (event.type === 'death') fallen.push({kind:event.kind, x:event.x, y:event.y, facing:event.facing, at:event.at});
      if (event.type === 'wave') { banner = event.text; until = state.elapsed + 2.4; }
      if (event.type === 'phase') { banner = event.text; until = state.elapsed + 1.4; }
    },
    warning(state) {
      if (state.elapsed < until) return `Đợt ${state.wave.index + 1}/${state.wave.count} · ${banner}`;
      const leader = state.enemies.find(enemy => enemy.boss && enemy.skill);
      return leader ? moveTips[leader.skill] : '';
    }
  };
}
const leaderMeter = state => state.enemies.filter(enemy => enemy.boss && enemy.hp > 0).map(({name, hp, maxHp}) => ({boss:true, name, hp, maxHp}));
const waveLabel = state => state.wave.index < 0 ? 'Chuẩn bị' : `Đợt ${state.wave.index + 1}/${state.wave.count}`;

/* Dìu người qua bến vắng: dải bãi khô chạy giữa đầm. */
const shore = {left:-60, top:-196, width:escortWidth + 220, height:976};
let shoreSheet;
function shoreGround() {
  if (shoreSheet) return shoreSheet;
  const sandbars = [];
  const from = shore.left - 20, to = shore.left + shore.width + 20;
  for (let x = from; x <= to; x += 84) sandbars.push({x, y:laneAt(x), rx:86, ry:laneHalf * .78});
  const random = randomFrom(613);
  return shoreSheet = paintLake({...shore, finish:ferry, sandbars, bank:{at:laneAt, half:laneHalf * .84, from, to},
    lotus:scatterLotus(shore, 620, 57, (x, y) => (y < 92 || y > 566 || Math.abs(y - laneAt(x)) > laneHalf + 74 && random() < .2))});
}
const willows = [[70, 90, 1.15, 5], [300, 58, 1.2, 14], [560, 74, 1.1, 23], [880, 60, 1.25, 32], [1180, 78, 1.1, 41], [1430, 64, 1.2, 50],
  [180, 640, 1.15, 59], [470, 652, 1.25, 68], [760, 636, 1.1, 77], [1060, 654, 1.2, 86], [1340, 640, 1.15, 95]];

function lantern(g, x, y, time, still, near) {
  polygon(g, '#3a2a1c', [[x - 2, y], [x + 2, y], [x + 2, y - 50], [x - 2, y - 50]]);
  polygon(g, '#5e452c', [[x - 1, y], [x + 1, y], [x + 1, y - 50], [x - 1, y - 50]]);
  polygon(g, '#3a2a1c', [[x, y - 52], [x + 15, y - 49], [x + 15, y - 47], [x, y - 49]]);
  const flame = still ? 0 : Math.sin(time * 6 + x) * 2, glow = g.createRadialGradient(x + 13, y - 38, 2, x + 13, y - 38, 34 + flame);
  glow.addColorStop(0, near ? '#ffe49acc' : '#ffcf7a88');
  glow.addColorStop(1, '#ffb74a00');
  g.fillStyle = glow;
  g.fillRect(x - 26, y - 78, 78, 78);
  polygon(g, '#7b2f22', [[x + 8, y - 46], [x + 18, y - 46], [x + 20, y - 38], [x + 17, y - 30], [x + 9, y - 30], [x + 6, y - 38]]);
  polygon(g, '#ffce72', [[x + 10, y - 44], [x + 16, y - 44], [x + 17, y - 38], [x + 15, y - 32], [x + 11, y - 32], [x + 9, y - 38]]);
}
const lanterns = [1190, 820, 450, escortExit - 14];

export function createEscortView(g, {art}) {
  const sheet = shoreGround();
  const beasts = createBeasts(g, art, {spark:'#c9f3e4', shot:'#a7e88a', mark(x, y, t, still) {
    g.save();
    g.strokeStyle = '#e4fff6';
    g.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) {
      const u = still ? (i + 1) / 3 : (t * 2 + i / 3) % 1;
      g.globalAlpha = (1 - u) * .9;
      g.beginPath();
      g.ellipse(x, y, 8 + u * 30, 3 + u * 12, 0, 0, tau);
      g.stroke();
    }
    g.globalAlpha = t * .7;
    ellipse(g, '#0e3a40', x, y, 20 * t, 8 * t);
    g.restore();
  }});

  function drawWard(ward, state, time, still) {
    const frame = !ward.hp ? patrolFrames.kneeling : ward.moving ? patrolFrames.walking + (still ? 0 : Math.floor(time * 7) % 6)
      : state.wave.fighting ? patrolFrames.kneeling : patrolFrames.standing + (still ? 0 : Math.floor(time * 1.4) % 2);
    // Vòng sáng dưới chân để luôn thấy người cần giữ.
    g.save();
    g.globalAlpha = .55 + (still ? 0 : .2 * Math.sin(time * 3));
    g.beginPath();
    g.ellipse(ward.x, ward.y, 24, 9, 0, 0, tau);
    g.strokeStyle = ward.hp < ward.maxHp * .4 ? '#ff8f72' : '#9fe6ff';
    g.lineWidth = 1.6;
    g.stroke();
    g.restore();
    drawPatrol(g, art.macTam, frame, ward.x, ward.y, {flip:ward.facing > 0});
    if (!onLane(ward.x, ward.y)) drawWade(g, ward.x, ward.y, 11, time, still);
  }

  return {
    bounds:shore,
    drawGround(state, time, still, finished) {
      g.fillStyle = '#28575b';
      g.fillRect(shore.left - 300, shore.top - 200, shore.width + 600, shore.height + 400);
      g.imageSmoothingEnabled = true;
      g.drawImage(sheet, shore.left, shore.top, shore.width, shore.height);
      drawCurrent(g, shore, time, still, onLane);
      if (finished) return;
      beasts.marks(state, still);
      beasts.threats(state, still);
    },
    items(state, time, still, {ending}) {
      const {ward} = state;
      return [...willows.map(([x, y, scale, seed]) => ({y, draw:() => drawWillow(g, x, y, scale, seed)})),
        ...lanterns.map(x => ({y:laneAt(x) - 58, draw:() => lantern(g, x, laneAt(x) - 58, time, still, Math.abs(ward.x - x) < 90)})),
        ...beasts.items(state, time, still, ending),
        {y:ward.y, draw:() => drawWard(ending === undefined ? ward : {...ward, moving:true, x:ward.x - ending * 40}, state, time, still)}];
    },
    drawAbove(state, label, still) {
      beasts.above(state, label, still);
      const {ward} = state, wide = 38;
      label(ward.name, ward.x, ward.y - 64, '#cfe9ff', 8);
      g.fillStyle = '#142026';
      g.fillRect(ward.x - wide / 2 - 1, ward.y - 61, wide + 2, 5);
      g.fillStyle = ward.hp < ward.maxHp * .4 ? '#ff7f66' : '#7fd8ff';
      g.fillRect(ward.x - wide / 2, ward.y - 60, wide * ward.hp / ward.maxHp, 3);
    },
    meters:state => [{boss:true, name:state.ward.name, hp:state.ward.hp, maxHp:state.ward.maxHp}, ...leaderMeter(state)],
    waveLabel, note:beasts.note,
    warning:state => beasts.warning(state) || (state.wave.fighting ? 'Giữ Mạc Tầm' : ''),
    prompt() {}, numberLift:event => event.kind ? beastLift(event.kind) : 58, markRadius:enemy => enemy.boss ? 44 : 23, dry:onLane
  };
}

/* Trụ giữa hàn khí trong ấn môn Trấn Uyên. */
let puffSheet;
function puff() {
  if (puffSheet) return puffSheet;
  puffSheet = canvas(128, 128);
  const g = puffSheet.getContext('2d'), soft = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  soft.addColorStop(0, '#d6f2ffff');
  soft.addColorStop(.4, '#c3e8ff8c');
  soft.addColorStop(1, '#b4dcff00');
  g.fillStyle = soft;
  g.fillRect(0, 0, 128, 128);
  return puffSheet;
}
let sealSheet;
export function createWindView(g, {art}) {
  const beasts = createBeasts(g, art, {spark:'#d9f6ff', shot:'#9fe4ff', mark(x, y, t, still) {
    g.save();
    g.globalAlpha = .3 + t * .6;
    const glow = g.createRadialGradient(x, y, 1, x, y, 34);
    glow.addColorStop(0, '#d4f5ffcc');
    glow.addColorStop(1, '#6cc6ff00');
    g.fillStyle = glow;
    g.fillRect(x - 34, y - 34, 68, 68);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * tau + (still ? 0 : t * 2), r = 26 - t * 12, h = 6 + t * 16;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * .5;
      polygon(g, '#bfeaff', [[px - 3, py], [px, py - h], [px + 3, py]]);
    }
    g.restore();
  }});
  const area = {left:-246, top:-92, width:1452, height:822};

  // Luồng hàn khí cuộn sát mặt đá, dày lên theo thanh hàn khí.
  function mist(cold, time, still) {
    const heavy = cold / 100, sheet = puff();
    g.save();
    g.imageSmoothingEnabled = true;
    for (let i = 0; i < 30; i++) {
      const speed = 14 + i % 5 * 7, x = -120 + (((i * 223 + (still ? 0 : time * speed)) % 1200) + 1200) % 1200, y = 96 + i * 71 % 460;
      const wide = 250 + i % 4 * 90, tall = 54 + i % 3 * 22;
      g.globalAlpha = (.09 + heavy * .2) * clamp((x + 120) / 160, 0, 1) * clamp((1080 - x) / 160, 0, 1);
      g.drawImage(sheet, x - wide / 2, y - tall / 2, wide, tall);
    }
    // Vệt gió sát đất.
    g.fillStyle = '#e6f8ff';
    for (let i = 0; i < 34; i++) {
      const x = -30 + (((i * 317 + (still ? 0 : time * (120 + i % 4 * 45))) % 1020) + 1020) % 1020, y = 92 + i * 113 % 466;
      g.globalAlpha = (.05 + heavy * .3) * Math.sin((x + 30) / 1020 * Math.PI);
      g.fillRect(x, y, 26 + i % 5 * 11, 1);
    }
    g.restore();
  }

  return {
    bounds:area,
    drawGround(state, time, still, finished) {
      drawCourt(g, {court:art.court}, time, still, 'ape');
      if(!sealSheet){
        sealSheet=canvas(2048,1280);
        const layer=sealSheet.getContext('2d');
        layer.setTransform(2,0,0,2,64,0);
        frozenSeal(layer);
      }
      g.drawImage(sealSheet,-32,0,1024,640);
      mist(finished ? 12 : state.cold, time, still);
      if (finished) return;
      beasts.marks(state, still);
      beasts.threats(state, still);
    },
    items:(state, time, still, {ending}) => beasts.items(state, time, still, ending),
    drawAbove:(state, label, still) => beasts.above(state, label, still),
    weather(time, still) { if (!still) drawFlurries(g, time, 'ape'); },
    // Sương giá bám dần từ mép màn hình khi hàn khí dâng.
    overlay(width, height, state) {
      const heavy = clamp((state.cold - 25) / 75, 0, 1);
      if (!heavy) return;
      const far = Math.hypot(width, height) / 2, rim = g.createRadialGradient(width / 2, height / 2, far * (1 - .55 * heavy), width / 2, height / 2, far);
      rim.addColorStop(0, '#dff6ff00');
      rim.addColorStop(1, `rgba(190,232,255,${.75 * heavy})`);
      g.fillStyle = rim;
      g.fillRect(0, 0, width, height);
    },
    meters:state => [{boss:true, name:state.cold >= coldRules.warn ? 'Hàn khí sắp đầy' : 'Hàn khí', hp:Math.ceil(state.cold), maxHp:100}, ...leaderMeter(state)],
    waveLabel, note:beasts.note,
    warning:state => beasts.warning(state) || (state.cold >= 100 ? 'Hàn khí ăn mòn · Hạ hàn linh ngay' : ''),
    prompt() {}, numberLift:event => event.kind ? beastLift(event.kind) : 58, markRadius:enemy => enemy.boss ? 44 : 22, dry:() => true
  };
}
