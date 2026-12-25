import {canvas, clamp, ellipse, polygon} from '../engine/pixels.js';
import {drawWillow} from '../maps/lien-vu/foliage.js';
import {drawStoryProp} from '../maps/story-props.js';
import {drawStunMark} from '../effects/stun-mark.js';
import {drawCurrent, drawWade, paintLake, scatterLotus} from './lake-ground.js';
import {drawPatrol, drawRoot, patrolFrames, rootFrames} from './sprites.js';
import {captive, channelReach, channels, isDry, nest, sandbars} from './vine-stage.js';
import {plankCount, sweepFront, vineIntro, vineMoves} from './vine-battle.js';

const tau = Math.PI * 2;
const area = {left:-250, top:-60, width:1460, height:800};
export const vineBounds = area;
const bossScale = .36;                         // ô 600x480, chân ở (300,440)
const nestDeep = {x:nest.x, y:nest.y, rx:nest.rx * .9, ry:nest.ry * .9};

const outside = (x, y) => x < 92 || x > 868 || y < 70 || y > 572;
const clearOf = (x, y) => channels.every(({path}) => path.every(([px, py]) => Math.hypot(px - x, py - y) > 40));
const arches = [
  [70, 176, 0], [52, 352, 1], [84, 520, 2], [246, 64, 2], [352, 40, 0], [508, 66, 1], [742, 58, 0], [900, 118, 1], [914, 300, 2], [892, 470, 0],
  [176, 632, 1], [318, 648, 0], [470, 640, 2], [784, 640, 0], [900, 622, 1], [-60, 260, 1], [1010, 210, 0], [1030, 420, 1], [-40, 470, 0]
];
const willows = [[-20, 118, 1.15, 11], [30, 640, 1.1, 27], [964, 72, 1.2, 19], [996, 610, 1.15, 35], [-150, 380, 1.2, 43], [1110, 330, 1.2, 51]];

function stroke(g, points, width, color) {
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.lineWidth = width;
  g.strokeStyle = color;
  g.stroke();
}

// Mạng rễ dưới đáy nước, tỏa từ ổ ra khắp bãi.
function rootWeb(g) {
  const ends = [[318, 430], [470, 250], [548, 320], [690, 250], [790, 230], [640, 420], [430, 540], [210, 380], [130, 300], [840, 420]];
  g.save();
  g.globalAlpha = .34;
  ends.forEach(([x, y], i) => {
    const bend = i % 2 ? 34 : -34, dx = x - nest.x, dy = y - nest.y, far = Math.hypot(dx, dy) || 1;
    for (const [width, color] of [[9, '#12302c'], [5, '#2f4d38'], [1.6, '#6d7f4d']]) {
      g.beginPath();
      g.moveTo(nest.x, nest.y);
      g.bezierCurveTo(nest.x + dx * .3 - dy / far * bend, nest.y + dy * .3 + dx / far * bend, nest.x + dx * .68 + dy / far * bend, nest.y + dy * .68 - dx / far * bend, x, y);
      g.lineWidth = width * (1 - i % 3 * .16);
      g.strokeStyle = color;
      g.stroke();
    }
  });
  g.restore();
}

function paintNest(g) {
  for (const [k, color] of [[1.28, '#1b3c3a8f'], [1.05, '#122b2dcf'], [.82, '#0a1c21'], [.5, '#050f14']]) ellipse(g, color, nest.x, nest.y, nest.rx * k, nest.ry * k);
  for (let i = 0; i < 15; i++) {
    const a = i / 15 * tau, out = 1.18 + i % 3 * .1, turn = a + .42;
    const from = [nest.x + Math.cos(a) * nest.rx * out, nest.y + Math.sin(a) * nest.ry * out];
    const mid = [nest.x + Math.cos(turn) * nest.rx * .84, nest.y + Math.sin(turn) * nest.ry * .84];
    const end = [nest.x + Math.cos(turn + .5) * nest.rx * .48, nest.y + Math.sin(turn + .5) * nest.ry * .48];
    for (const [width, color] of [[7, '#1d140f'], [4.6, i % 2 ? '#5d432b' : '#35613d'], [1.4, i % 2 ? '#a07a49' : '#79ad62']]) {
      g.beginPath();
      g.moveTo(...from);
      g.quadraticCurveTo(...mid, ...end);
      g.lineWidth = width;
      g.strokeStyle = color;
      g.stroke();
    }
  }
}

let ground;
function groundSheet() {
  return ground ??= paintLake({...area, sandbars, channels, deeps:[nestDeep], before:rootWeb,
    lotus:scatterLotus(area, 520, 23, (x, y) => outside(x, y) && clearOf(x, y))});
}

export function createVineView(g, {art, storyProps}, {rescue}) {
  const sheet = groundSheet();
  const web = canvas(260, 150), ink = web.getContext('2d');
  ink.translate(130 - nest.x, 75 - nest.y);
  ink.lineCap = 'round';
  paintNest(ink);
  const stumps = [];
  let phaseText = '', phaseUntil = 0, fellAt;

  const rootSprite = (...place) => drawRoot(g, art.stage, ...place);

  // ---- Nền và dòng nước ----
  function flow(path, amount, alpha, time, still) {
    let length = 0;
    for (let i = 1; i < path.length; i++) length += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
    const run = still ? 0 : time * 120;
    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.globalAlpha = alpha;
    g.setLineDash([length * amount, length * 2]);
    stroke(g, path, 24, '#4fb0b088');
    stroke(g, path, 15, '#8fdcd2a0');
    // Bọt trắng chạy trên mặt dòng, chỉ trong đoạn nước đã tới.
    const reach = length * amount, dashes = [];
    for (let at = -(26 - run % 26); at < reach; at += 26) dashes.push(at);
    for (const [shift, width] of [[-5, 1.6], [0, 2.4], [5, 1.4]]) {
      const pattern = [];
      let cursor = 0;
      for (const at of dashes) {
        const a = clamp(at + shift * 2, 0, reach), b = clamp(at + shift * 2 + 12, 0, reach);
        if (b - a < 1) continue;
        pattern.push(a - cursor, b - a);
        cursor = b;
      }
      if (!pattern.length) continue;
      g.setLineDash([0, ...pattern, length * 2, 0].slice(0, 2 * Math.floor((pattern.length + 3) / 2)));
      stroke(g, path.map(([x, y]) => [x + shift * .5, y + shift]), width, '#f1fff8');
    }
    g.restore();
  }

  function drawGround(state, time, still, finished) {
    g.fillStyle = '#28575b';
    g.fillRect(area.left - 200, area.top - 200, area.width + 400, area.height + 400);
    g.imageSmoothingEnabled = true;
    g.drawImage(sheet, area.left, area.top, area.width, area.height);
    drawCurrent(g, area, time, still, isDry);
    for (const [i, gate] of state.gates.entries()) {
      const {path} = channels[i];
      if (gate.open) flow(path, clamp((state.elapsed - (gate.since ?? state.elapsed)) / .9 + .25, .25, 1), .95, time, still);
      else if (gate.flood > 0) flow(path, 1, clamp(gate.flood * 1.6, 0, .95), time, still);
      else if (gate.planks) flow(path, .1 + .12 * gate.planks / plankCount, .35 + .4 * gate.planks / plankCount, time, still);
    }
    g.drawImage(web, nest.x - 130, nest.y - 75);
    g.save();
    g.strokeStyle = '#8fd0c2';
    for (let i = 0; i < 3; i++) {
      const t = still ? .3 + i * .25 : 1 - (time * .28 + i / 3) % 1;
      g.globalAlpha = .5 * Math.sin(t * Math.PI);
      g.lineWidth = 1.2;
      g.beginPath();
      g.ellipse(nest.x, nest.y, nest.rx * t, nest.ry * t, 0, i * 2 + time * (still ? 0 : 1.6), i * 2 + time * (still ? 0 : 1.6) + 4.1);
      g.stroke();
    }
    g.restore();
    if (!finished) for (const attack of state.attacks) {
      if (attack.skill === 'sweep') drawSweepZone(attack, time, still);
      else drawSnareZone(attack, time, still);
    }
  }

  // ---- Dấu báo đòn ----
  function drawSnareZone({tx, ty, radius, age, windup}, time, still) {
    if (age < 0) return;
    const t = clamp(age / windup, 0, 1), after = clamp((age - windup) / .3, 0, 1);
    g.save();
    g.globalAlpha = 1 - after;
    g.beginPath();
    g.arc(tx, ty, radius, 0, tau);
    g.fillStyle = '#ff7a2e26';
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = '#ffb15ccc';
    g.stroke();
    g.beginPath();
    g.arc(tx, ty, radius * t, 0, tau);
    g.fillStyle = '#ff6a2438';
    g.fill();
    // Rễ con xoay vào tâm khi sắp trồi.
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * tau + (still ? 0 : time * .8), far = radius * (1 - .42 * t), near = far - 12;
      stroke(g, [[tx + Math.cos(a) * far, ty + Math.sin(a) * far], [tx + Math.cos(a + .32) * near, ty + Math.sin(a + .32) * near]], 3, '#5a3b20dd');
    }
    g.restore();
  }

  function sector(attack, from, to, inner = 0) {
    const {x, y, radius, aim} = attack;
    g.beginPath();
    g.arc(x, y, radius, aim + from, aim + to, from > to);
    if (inner) g.arc(x, y, inner, aim + to, aim + from, from <= to);
    else g.lineTo(x, y);
    g.closePath();
  }
  function drawSweepZone(attack, time, still) {
    const {side, age, windup, travel, radius, aim, x, y} = attack;
    const {half} = vineMoves.sweep, front = sweepFront(attack);
    const t = clamp(age / windup, 0, 1), after = clamp((age - windup - travel) / .3, 0, 1);
    g.save();
    g.globalAlpha = 1 - after;
    // Phần đã quét qua thì hết nguy hiểm.
    sector(attack, front, side * half);
    g.fillStyle = `rgba(255,112,52,${.09 + .13 * t})`;
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = '#ffab6ab8';
    g.stroke();
    if (age < windup) {
      // Mũi tên chạy theo chiều dây sắp quất.
      const pace = still ? .35 : time * 1.25 % 1;
      for (let i = 0; i < 5; i++) {
        const at = -side * half + side * 2 * half * ((i + pace) / 5), a = aim + at;
        g.save();
        g.globalAlpha *= (.35 + .6 * t) * Math.sin((i + pace) / 5 * Math.PI);
        g.translate(x + Math.cos(a) * radius * .72, y + Math.sin(a) * radius * .72);
        g.rotate(a + side * Math.PI / 2);
        polygon(g, '#ffe0a0', [[-9, -11], [9, 0], [-9, 11], [-3, 0]]);
        g.restore();
      }
      sector(attack, -side * half, -side * half + side * .2 * t, 34);
      g.fillStyle = '#fff0b8aa';
      g.fill();
    }
    g.restore();
  }

  // Thân dây đang quét: dày ở gốc, có gai và lá, kéo theo bụi nước.
  function drawWhip(attack, time, still) {
    const {x, y, radius, aim, side, age, windup, travel} = attack;
    if (age < windup || age > windup + travel) return;
    const angle = aim + sweepFront(attack), points = [], count = 26;
    for (let i = 0; i <= count; i++) {
      const u = i / count, r = 26 + (radius - 26) * u;
      const wave = still ? 0 : Math.sin(u * 7 - age * 30) * 5 * u;
      points.push([x + Math.cos(angle) * r - Math.sin(angle) * wave, y + Math.sin(angle) * r + Math.cos(angle) * wave - 9 - 16 * (1 - u) ** 2]);
    }
    g.save();
    g.lineCap = g.lineJoin = 'round';
    g.save();
    for (let i = 1; i <= 7; i++) {
      const back = angle - side * i * .085;
      g.globalAlpha = .34 * (1 - i / 8);
      g.beginPath();
      g.moveTo(x + Math.cos(back) * 60, y + Math.sin(back) * 60);
      g.lineTo(x + Math.cos(back) * radius, y + Math.sin(back) * radius);
      g.lineWidth = 9;
      g.strokeStyle = '#d6f3e8';
      g.stroke();
    }
    g.restore();
    stroke(g, points.map(([u, v]) => [u, v + 11]), 9, '#0c2a2f66');
    for (const [extra, color, lift] of [[5, '#12211a', 0], [0, '#2f6a42', 0], [-4.4, '#6fb060', -1.6]]) {
      for (let i = 1; i <= count; i++) {
        const width = 13 - 8.5 * i / count + extra;
        if (width > .6) stroke(g, [points[i - 1], points[i]].map(([u, v]) => [u, v + lift]), width, color);
      }
    }
    for (let i = 3; i < count; i += 2) {
      const [px, py] = points[i], out = angle + (i % 4 === 3 ? 1 : -1) * 1.35, wide = 5.4 - 3 * i / count;
      const at = (r, w) => [px + Math.cos(out) * r - Math.sin(out) * w, py + Math.sin(out) * r + Math.cos(out) * w];
      polygon(g, '#2a1a10', [at(2, -3.4), at(wide + 8, 0), at(2, 3.4)]);
      polygon(g, '#d9b776', [at(2, -2), at(wide + 6, 0), at(2, 2)]);
    }
    if (!still) for (let i = 0; i < 16; i++) {
      const u = (i * .377 + age * 3) % 1, r = 60 + (radius - 60) * u, back = angle - side * (.05 + i % 4 * .05);
      ellipse(g, '#e9fff7', x + Math.cos(back) * r, y + Math.sin(back) * r - 4 - i % 5 * 4, 2.2, 1.7);
    }
    g.restore();
  }

  // ---- Thanh Đằng ----
  function bossPose(boss, state, time, ending) {
    if (!boss.hp) return ['nga', Math.min(5, Math.floor((ending ?? 0) * 7))];
    if (state.leaving) return ['di', Math.floor(time * 11) % 6];
    if (boss.stun > 0) return ['nga', 1 + Math.floor(time * 3) % 2];
    if (boss.changing > 0) return ['troi', 2 + Math.floor(time * 9) % 2];
    const cast = state.attacks.find(a => a.owner === boss.id && !a.secondary && !a.cancelled && a.age < a.windup + (a.travel ?? .3));
    if (cast?.skill === 'snare') return ['troi', cast.age < cast.windup ? Math.min(3, Math.floor(cast.age / cast.windup * 4.4)) : 4 + (cast.age > cast.windup + .16)];
    if (cast) {
      const t = cast.age / cast.windup;
      if (cast.second) return ['quat', t < 1 ? 5 : cast.age < cast.windup + cast.travel / 2 ? 4 : 1];
      return ['quat', t < 1 ? Math.min(3, Math.floor(t * 4.2)) : cast.age < cast.windup + cast.travel / 2 ? 4 : 5];
    }
    return boss.moving ? ['di', Math.floor(time * 7) % 6] : ['dung', Math.floor(time * 5) % 6];
  }
  function drawBoss(boss, state, time, still, {rise = 1, ending, alpha = 1} = {}) {
    const [name, frame] = bossPose(boss, state, still ? 0 : time, ending);
    // Chìm hoặc trồi: chỉ vẽ phần thân ở trên mặt nước.
    const depth = (1 - rise) * 158, x = Math.round(boss.x), y = Math.round(boss.y);
    const paint = () => g.drawImage(art[name], frame * 600, 0, 600, 480, -300 * bossScale, -440 * bossScale + depth, 600 * bossScale, 480 * bossScale);
    g.save();
    g.globalAlpha *= alpha;
    ellipse(g, '#0c2a2f70', x, y + 1, 52, 13);
    g.beginPath();
    g.rect(x - 130, y - 190, 260, 195);
    g.clip();
    g.translate(x, y);
    if (boss.facing > 0) g.scale(-1, 1);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    paint();
    if (boss.hurt > 0) {
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = .5 * alpha;
      paint();
    }
    g.restore();
    g.save();
    g.globalAlpha *= alpha;
    drawWade(g, x, y + 1, 47, time, still);
    g.restore();
    if (boss.stun > 0 && boss.hp) drawStunMark(g, x, y - 146, time * 1000, 40);
  }

  function drawSprout(root, state, time, still) {
    const grown = clamp((state.elapsed - root.born) / .2, .1, 1), left = clamp(root.left / .25, 0, 1);
    const {x, y} = root;
    const frame = root.hold ? rootFrames.holding + (Math.floor(time * 5) % 2) : rootFrames.standing + (still ? 0 : Math.floor(time * 4 + x) % 3);
    rootSprite(frame, x, y + (root.hold ? 3 : 0), {stretch:Math.min(grown, .3 + .7 * left), scale:root.hold ? .84 : .92, alpha:.35 + .65 * left});
    drawWade(g, x, y + 1, 19, time, still);
    if (grown < 1 && !still) for (let i = 0; i < 9; i++) ellipse(g, '#e2fff4', x + Math.cos(i * .7) * 30 * grown, y - Math.sin(i * .7 + .3) * 24 * grown, 2.4, 2);
  }

  function drawCaptive(time, still, free) {
    const {x, y} = captive;
    drawStoryProp(g, storyProps, 'broken-post-tube', x + 17, y - 3, {scale:1.05});
    drawPatrol(g, art.macTam, free ? patrolFrames.kneeling : patrolFrames.bound + (still ? 0 : Math.floor(time * 1.6) % 2), x, y);
  }

  function drawGate(gate, i) {
    const {x, y} = channels[i];
    rootSprite(rootFrames.gate + (gate.open || gate.flood > .02 ? plankCount : gate.planks), x, y - 13, {scale:.94});
  }

  // Các vật xếp lớp theo y cùng nhân vật.
  function items(state, time, still, {intro, ending, hero}) {
    const list = arches.map(([x, y, kind], i) => ({y, draw:() => {
      rootSprite(rootFrames.arch + kind, x, y, {scale:1.12 + i % 3 * .14, flip:i % 2 === 1});
      drawWade(g, x, y, 30, time + i, still);
    }}));
    for (const [x, y, scale, seed] of willows) list.push({y, draw:() => drawWillow(g, x, y, scale, seed)});
    state.gates.forEach((gate, i) => list.push({y:channels[i].y - 13, draw:() => drawGate(gate, i)}));
    if (rescue) list.push({y:captive.y, draw:() => drawCaptive(time, still, ending !== undefined)});
    for (const stump of stumps) {
      const age = state.elapsed + (ending ?? 0) - stump.at;
      if (age < 1.5) list.push({y:stump.y - 1, draw:() => rootSprite(rootFrames.stump, stump.x, stump.y, {scale:.92, alpha:clamp((1.5 - age) * 2, 0, 1)})});
    }
    for (const attack of state.attacks) {
      if (attack.skill !== 'snare' || attack.resolved || attack.age < .05 || ending !== undefined) continue;
      const t = clamp(attack.age / attack.windup, 0, 1);
      list.push({y:attack.ty + 4, draw:() => {
        if (!still) {
          const glow = g.createRadialGradient(attack.tx, attack.ty - 14, 1, attack.tx, attack.ty - 14, 26 + 10 * t);
          glow.addColorStop(0, `rgba(255,170,70,${.2 + .45 * t})`);
          glow.addColorStop(1, 'rgba(255,120,40,0)');
          g.fillStyle = glow;
          g.fillRect(attack.tx - 40, attack.ty - 54, 80, 80);
        }
        rootSprite(rootFrames.bulb + Math.min(2, Math.floor(t * 3)), attack.tx, attack.ty + 5);
      }});
    }
    for (const enemy of state.enemies) {
      if (enemy.kind === 'root') {
        if (enemy.hp > 0) list.push({y:enemy.y + (enemy.hold ? 4 : 0), draw:() => drawSprout(enemy, state, time, still)});
        continue;
      }
      const rise = intro > 0 ? clamp((vineIntro - .5 - intro) / 1.1, 0, 1) : 1;
      if (rise <= 0) continue;
      const lured = state.wonBy === 'mo-lach', gone = ending !== undefined ? clamp((ending - (lured ? .1 : 1)) / 1.2, 0, 1) : 0;
      list.push({y:enemy.y, draw:() => {
        g.save();
        // Boss đứng phía trước thì mờ đi để vẫn thấy nhân vật.
        const dx = Math.abs(enemy.x - hero.x), dy = enemy.y - hero.y;
        if (dy > 0) g.globalAlpha = 1 - .6 * clamp(Math.min(62 - dx, 128 - dy) / 14, 0, 1);
        drawBoss(enemy, state, time, still, {rise:rise * (1 - gone), ending});
        g.restore();
      }});
      if (ending === undefined) for (const attack of state.attacks) {
        if (attack.skill === 'sweep') list.push({y:attack.y + Math.max(0, Math.sin(attack.aim + sweepFront(attack))) * 120, draw:() => drawWhip(attack, time, still)});
      }
    }
    return list;
  }

  // ---- Lớp trên cùng: thanh máu rễ, tiến độ rút then ----
  function bar(x, y, width, value, color) {
    g.fillStyle = '#142026';
    g.fillRect(x - width / 2 - 1, y - 1, width + 2, 5);
    g.fillStyle = color;
    g.fillRect(x - width / 2, y, width * clamp(value, 0, 1), 3);
  }
  function drawAbove(state, label) {
    for (const enemy of state.enemies) {
      if (enemy.kind === 'root' && enemy.hp > 0 && (enemy.hold || enemy.hp < enemy.maxHp)) {
        bar(enemy.x, enemy.y - 62, 34, enemy.hp / enemy.maxHp, '#ffb066');
        if (enemy.hold) label('Chém rễ!', enemy.x, enemy.y - 66, '#ffe0a0', 9);
      } else if (enemy.boss && enemy.hp && enemy.poise < enemy.guard && !state.leaving) {
        bar(enemy.x, enemy.y - 140, 46, enemy.poise / enemy.guard, '#ffd174');
        if (!enemy.poise) label('Phá thế', enemy.x, enemy.y - 144, '#ffde85', 9);
      }
    }
    state.gates.forEach((gate, i) => {
      if (gate.open || !gate.busy && !gate.planks) return;
      const {x, y} = channels[i];
      for (let k = 0; k < plankCount; k++) {
        const px = x - 24 + k * 13, done = k < gate.planks;
        g.fillStyle = '#142026';
        g.fillRect(px, y - 68, 11, 6);
        g.fillStyle = done ? '#8be3c1' : '#ffd98a';
        const part = done ? 1 : k === gate.planks ? gate.progress : 0;
        if (part) g.fillRect(px + 1, y - 67, 9 * part, 4);
      }
    });
    if (rescue && !state.won) label('Mạc Tầm', captive.x, captive.y - 58, '#cfe9ff', 8);
  }

  return {
    bounds:area,
    drawGround, items, drawAbove,
    // Dấu vết để lại sau sự kiện của trận.
    note(event, state) {
      if (event.type === 'death' && event.skill === 'cut') {
        stumps.push({x:event.x, y:event.y, at:event.at});
        if (stumps.length > 5) stumps.shift();
      }
      if (event.type === 'phase' || event.type === 'wrong') {
        phaseText = event.text;
        phaseUntil = state.elapsed + (event.text.length > 24 ? 3 : 1.6);
      }
    },
    warning(state) {
      const boss = state.enemies[0];
      if (state.leaving) return 'Nước đã về ổ · Thanh Đằng bỏ đi theo dòng';
      if (state.enemies.some(enemy => enemy.hold)) return 'Bị rễ trói · Chém rễ để thoát';
      if (state.elapsed < phaseUntil) return phaseText;
      if (boss.skill === 'snare') return 'Rễ sáng mắt · Rời vòng, nhảy hoặc lên bãi khô';
      if (boss.skill === 'sweep') return 'Dây co lại · Nhảy lên hoặc lùi ra xa';
      if (state.rage > 0) return 'Nước tràn sai lạch · Nó ra đòn dồn dập';
      return '';
    },
    // Việc làm được ở chỗ đang đứng: hiện trên nút tương tác.
    prompt(state, hero) {
      const i = state.gates.findIndex(gate => !gate.open && Math.hypot(gate.x - hero.x, gate.y - hero.y) <= channelReach);
      if (i < 0 || state.leaving || state.won) return;
      const gate = state.gates[i];
      return gate.busy ? {label:`Đứng yên để rút then · ${gate.planks}/${plankCount}`, busy:true}
        : {label:gate.planks ? `Rút then tiếp · ${gate.planks}/${plankCount}` : channels[i].label};
    },
    numberLift:event => event.enemyId === 'thanh-dang' ? 112 : 58,
    markRadius:enemy => enemy.kind === 'vine' ? 58 : 21,
    dry:isDry
  };
}
