import {clamp, ellipse, polygon} from '../engine/pixels.js';
import {drawLord} from './lord-art.js';
import {createLordView} from './lord-view.js';
import {area as caveArea, drawCaveCourt, drawCaveLight} from './cave-court.js';
import {caveMoves, caveSeat} from './cave-stage.js';
import {area as magmaArea, columns, drawColumn, drawEmbers, drawMagmaCourt} from './magma-court.js';
import {createMagmaBody} from './magma-art.js';
import {magmaMoves} from './magma-stage.js';
import {area as stormArea, drawStormCourt, drawStormSky, lightning} from './storm-court.js';
import {stormMoves} from './storm-stage.js';
import {spray} from './water-court.js';

// Ba cơ duyên của người Trúc Cơ: động phủ dưới cát, Hỏa Quy trong lòng núi lửa, Hắc Giao độ kiếp dưới thác.
const tau = Math.PI * 2;
const lord = state => state.enemies.find(enemy => enemy.boss);

function halo(g, x, y, radius, width, color) {
  g.lineWidth = width;
  g.strokeStyle = color;
  g.beginPath();
  g.arc(x, y, radius, 0, tau);
  g.stroke();
}

// Kiếm quang: mũi đặt ở (x, y), thân kéo về phía sau theo hướng angle.
function lightBlade(g, x, y, angle, length, width, alpha = 1) {
  g.save();
  g.globalAlpha *= alpha;
  g.translate(x, y);
  g.rotate(angle);
  for (const [scale, color] of [[1.7, '#ffb03c40'], [1, '#e8962c'], [.66, '#ffdf94'], [.24, '#fffdf0']]) {
    const w = width * scale / 2, tip = width * 1.3 * scale;
    polygon(g, color, [[scale > 1 ? 6 : 0, 0], [-tip, -w], [-length, -w * .8], [-length, w * .8], [-tip, w]]);
  }
  if (width > 9) {
    polygon(g, '#a8641c', [[-length + 2, -width * .95], [-length - 5, -width], [-length - 5, width], [-length + 2, width * .95]]);
    polygon(g, '#7c2430', [[-length - 5, -width * .2], [-length - width * 1.7, -width * .18], [-length - width * 1.7, width * .18], [-length - 5, width * .2]]);
  }
  g.restore();
}

// Tọa độ các khe trên mặt đá ở hai vách của sảnh, ngoài sân kiếm trận.
const plantedAt = [[41,219,.14],[925,221,-.18],[30,476,.21],[917,474,-.12]];

export function createCaveView(g, assets) {
  const {art} = assets, relics = art['cave-relics'];
  return createLordView(g, assets, {bounds:caveArea, moves:caveMoves, dry:() => true, tall:112, size:44,
    court:() => drawCaveCourt(g,art),
    props(state, time, still) {
      const boss = lord(state), roused = !state.won && boss?.phase > 1, casting = boss?.skill === 'array' || boss?.skill === 'cross';
      return [{y:caveSeat.y + 40, draw() {
          const x = caveSeat.x, y = caveSeat.y + 37;
          ellipse(g, '#170e12b0', x, y - 4, 56, 8);
          g.imageSmoothingEnabled = true;
          g.drawImage(relics, 0, 0, 512, 512, x - 55, y - 100, 110, 100);
        }},
        ...plantedAt.map(([x, y, tilt], i) => ({y, draw() {
          const beat = still ? .6 : .55 + .45 * Math.sin(time * 4 + i), shake = casting && !still ? Math.sin(time * 60 + i * 2) * 1.2 : 0;
          if (roused) {
            const glow = g.createRadialGradient(x, y - 26, 2, x, y - 26, 40);
            glow.addColorStop(0, `rgba(255,205,110,${.5 * beat})`);
            glow.addColorStop(1, 'rgba(255,170,60,0)');
            g.fillStyle = glow;
            g.fillRect(x - 40, y - 66, 80, 80);
          }
          g.imageSmoothingEnabled = true;
          g.save();
          g.translate(x, y);
          polygon(g, '#100c11da', [[-11,2],[-4,-2],[7,-2],[12,-4],[6,1],[-3,3]]);
          g.rotate(tilt);
          // Tua kiếm hướng vào sân, lưỡi rung quanh điểm cắm khi thi triển kiếm trận.
          g.transform(1, 0, -shake / 80, 1, 0, 0);
          if (x > caveSeat.x) g.scale(-1, 1);
          g.drawImage(relics, 512, 0, 256, 391, -23, -78, 51.2, 78.2);
          polygon(g, '#26191a', [[-6,0],[-2,-2],[2,0],[6,-1],[4,2],[-5,2]]);
          g.restore();
        }}))];
    },
    weather:(time, still) => drawCaveLight(g, time, still),
    // Kiếm mưa rơi từ trần, kiếm trận lơ lửng ở đầu luồng chờ quét xuống.
    fall({skill, shape, x, y, tx, ty}, t, still) {
      if (skill === 'rain' && t > .55) lightBlade(g, tx, ty - (1 - (t - .55) / .45) * 330, Math.PI / 2, 92, 17, clamp((t - .55) * 6, 0, 1));
      else if (shape === 'row' && t < 1) {
        const angle = Math.atan2(ty - y, tx - x), bob = still ? 0 : Math.sin(t * 26) * 1.6;
        lightBlade(g, x + Math.cos(angle) * (24 + bob), y + Math.sin(angle) * (24 + bob), angle, 60, 14, clamp(t * 3, 0, 1));
      }
    },
    burst({shape, skill, x, y, tx, ty, radius}, t, still) {
      if (shape === 'rush') return;
      g.save();
      g.globalAlpha = 1 - t;
      if (shape === 'slam') {
        halo(g, tx, ty, radius * (.5 + t * .5), 14 * (1 - t) + 2, '#ffd98a');
        halo(g, tx, ty, radius * (.38 + t * .5), 3, '#fffbe6');
        for (let i = 0; i < 10; i++) {
          const a = i / 10 * tau + .3, far = radius * (.55 + t * .5);
          lightBlade(g, tx + Math.cos(a) * far, ty + Math.sin(a) * far, a, 34, 8);
        }
      } else if (shape === 'mark') {
        lightBlade(g, tx, ty, Math.PI / 2, 92, 17);
        halo(g, tx, ty, radius * (.3 + t * .7), 5 * (1 - t) + 1, '#ffe2a0');
        for (let i = 0; i < 7; i++) {
          const a = i / 7 * tau + 1;
          polygon(g, i % 2 ? '#d9b478' : '#8d7260', [[tx + Math.cos(a) * radius * t - 3, ty + Math.sin(a) * radius * .6 * t], [tx + Math.cos(a) * radius * t, ty + Math.sin(a) * radius * .6 * t - 9 * Math.sin(t * Math.PI) - 5], [tx + Math.cos(a) * radius * t + 4, ty + Math.sin(a) * radius * .6 * t]]);
        }
      } else {
        // Kiếm khí và kiếm trận chạy hết luồng.
        const angle = Math.atan2(ty - y, tx - x), run = still ? 1 : Math.min(1, t * 1.5), far = Math.hypot(tx - x, ty - y) * run, wide = shape === 'row';
        g.globalAlpha = 1 - Math.max(0, t - .6) * 2.5;
        lightBlade(g, x + Math.cos(angle) * far, y + Math.sin(angle) * far, angle, wide ? 118 : 46, wide ? 26 : radius * 1.3);
        g.globalAlpha *= .35;
        g.lineWidth = wide ? radius * 1.1 : radius * .9;
        g.strokeStyle = '#ffd98a';
        g.beginPath();
        g.moveTo(x + Math.cos(angle) * far * .3, y + Math.sin(angle) * far * .3);
        g.lineTo(x + Math.cos(angle) * far, y + Math.sin(angle) * far);
        g.stroke();
      }
      g.restore();
    },
    // Kiếm ý thu kiếm, cúi chào rồi tan thành đốm sáng bay về phía đài.
    defeat(enemy, age, time, still) {
      const fade = clamp((age - 1.7) / 1.1, 0, 1);
      if (fade < 1) drawLord(g, art, {...enemy, hurt:0}, time, still, {frame:age < .7 ? 9 : 10, alpha:1 - fade});
      if (age < 1.4) return;
      g.save();
      for (let i = 0; i < 40; i++) {
        const t = clamp((age - 1.4 - i * .022) / 1.3, 0, 1), sx = enemy.x + (i * 37 % 60 - 30), sy = enemy.y - i * 23 % 150;
        if (!t || t === 1) continue;
        g.globalAlpha = Math.sin(t * Math.PI);
        ellipse(g, i % 3 ? '#ffd98a' : '#fffbe6', sx + (caveSeat.x - sx) * t * t, sy + (caveSeat.y - 10 - sy) * t * t - Math.sin(t * Math.PI) * 24, 2.4, 2.4);
      }
      g.restore();
    }});
}

export function createMagmaView(g, assets) {
  const {art} = assets;
  const body = createMagmaBody(g, art);
  let heat = 0;
  const flame = (x, y, w, h, beat) => {
    polygon(g, '#e4491580', [[x - w, y], [x - w * .7, y - h * .6], [x + beat, y - h], [x + w * .7, y - h * .5], [x + w, y]]);
    polygon(g, '#ffb23ccc', [[x - w * .6, y], [x - w * .3, y - h * .5], [x + beat * .6, y - h * .74], [x + w * .5, y - h * .4], [x + w * .6, y]]);
    polygon(g, '#fff2b4', [[x - w * .25, y], [x + beat * .3, y - h * .4], [x + w * .25, y]]);
  };
  return createLordView(g, assets, {bounds:magmaArea, moves:magmaMoves, drawBody:body,
    lead:(_,hero,height) => Math.max(-height*.26,Math.min(height*.33,(hero.y-275)*.88)), dry:() => true, tall:104, size:74, badge:['Mai cứng', '#d8c4ba'],
    rest:intro => intro > .3 ? 13 : undefined,
    court(state, time, still) {
      const target = state.won ? .1 : [.25, .6, 1][(lord(state)?.phase ?? 1) - 1];
      heat = still ? target : heat + (target - heat) * .03;
      drawMagmaCourt(g, art.caldera, time, still, heat);
    },
    // Vũng dung nham còn cháy sau khi đá lửa rơi.
    ground({linger, resolved, age, windup, tx, ty, radius, id}, state, time, still) {
      const after = age - windup;
      if (!linger || after < 0) return false;
      const alpha = clamp((linger - after) / .5, 0, 1), beat = still ? 0 : time;
      g.save();
      g.globalAlpha = alpha;
      const blob = far => Array.from({length:22}, (_, i) => { const a = i / 22 * tau, r = radius * far * (1 + .05 * Math.sin(a * 5 + id + beat * 2)); return [tx + Math.cos(a) * r, ty + Math.sin(a) * r]; });
      polygon(g, '#2b1210d0', blob(1));
      polygon(g, '#c43a10', blob(.93));
      polygon(g, '#f58220', blob(.76));
      polygon(g, '#ffc24a', blob(.5));
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4 + id, far = radius * (.25 + i * .09), t = still ? .6 : (beat * 1.3 + i * .31) % 1;
        flame(tx + Math.cos(a) * far, ty + Math.sin(a) * far + 5, 6, 12 + 14 * Math.sin(t * Math.PI), Math.sin(beat * 6 + i) * 3);
      }
      g.restore();
      return resolved;
    },
    props:(_, time, still) => columns.map(column => ({y:column[1], draw:() => drawColumn(g, column, time, still)})),
    fall({skill, tx, ty}, t, still, time) {
      if (skill !== 'ember' || t < .4) return;
      // Đá lửa rơi chéo xuống giữa vòng.
      const k = 1 - (t - .4) / .6, x = tx + k * 90, y = ty - k * 340;
      g.save();
      for (let i = 5; i > 0; i--) {
        g.globalAlpha = .5 - i * .07;
        ellipse(g, i > 2 ? '#e8551a' : '#ffb340', x + i * 5, y - i * 18, 13 - i * 1.4, 15 - i);
      }
      g.globalAlpha = 1;
      const spin = still ? 0 : time * 5;
      polygon(g, '#ffb340', Array.from({length:8}, (_, i) => [x + Math.cos(i / 8 * tau + spin) * 16, y + Math.sin(i / 8 * tau + spin) * 16]));
      polygon(g, '#3a2226', Array.from({length:7}, (_, i) => [x + Math.cos(i / 7 * tau + spin) * (11 + i % 3 * 2), y + Math.sin(i / 7 * tau + spin) * (11 + i % 2 * 3)]));
      g.restore();
    },
    weather:(time, still) => drawEmbers(g, time, still, heat),
    burst({shape, skill, x, y, tx, ty, radius, inner}, t, still) {
      if (shape === 'rush' || skill === 'bite') return;
      g.save();
      g.globalAlpha = 1 - t;
      if (shape === 'jet') {
        const angle = Math.atan2(ty - y, tx - x), far = Math.hypot(tx - x, ty - y), head = still ? 1 : Math.min(1, t * 1.7);
        for (let i = 0; i < 13; i++) {
          const part = i / 13 * head, wave = Math.sin(i * 1.9 + t * 9) * radius * .3;
          const px = x + Math.cos(angle) * far * part - Math.sin(angle) * wave, py = y + Math.sin(angle) * far * part + Math.cos(angle) * wave;
          ellipse(g, i % 3 ? '#f2701c' : '#ffc24a', px, py - 5, radius * (.62 + i * .03), radius * (.5 + i * .02));
          if (i % 2) ellipse(g, '#fff0ac', px, py - 7, radius * .32, radius * .26);
        }
      } else if (shape === 'ring') {
        halo(g, tx, ty, inner + (radius - inner) * (.2 + t * .7), (radius - inner) * .5 * (1 - t * .5), '#ff7a2470');
        for (let i = 0; i < 22; i++) {
          const a = i / 22 * tau, far = inner + (radius - inner) * (.25 + t * .6 + i % 3 * .08);
          flame(tx + Math.cos(a) * far, ty + Math.sin(a) * far, 12, 34 * (1 - t * .5) + i % 4 * 6, 3);
        }
      } else {
        const slam = shape === 'slam', count = slam ? 13 : 7;
        halo(g, tx, ty, radius * (.4 + t * .6), 9 * (1 - t) + 2, '#ffb24a');
        for (let i = 0; i < count; i++) {
          const a = i / count * tau + .2, far = radius * (slam ? .55 + t * .45 : .3 + t * .6), px = tx + Math.cos(a) * far, py = ty + Math.sin(a) * far, hop = Math.sin(Math.min(1, t * 1.2) * Math.PI) * (slam ? 26 : 34);
          if (i % 2) flame(px, py, 7, 20, 2);
          polygon(g, '#40292c', [[px - 7, py - hop], [px - 2, py - hop - 10], [px + 7, py - hop - 5], [px + 4, py - hop + 3]]);
          polygon(g, '#8a665f', [[px - 7, py - hop], [px - 2, py - hop - 10], [px + 1, py - hop - 5]]);
        }
      }
      g.restore();
    },
    // Hỏa Quy lật lại được thì thôi đánh, nằm xuống ngủ tiếp.
    defeat(enemy, age, time, still) {
      body({...enemy, hurt:0}, null, [], time, still, age < 1.1 ? 12 : 13);
      if (age < 1.6 || still) return;
      g.save();
      g.fillStyle = '#ffe3b8';
      for (let i = 0; i < 3; i++) {
        const t = clamp((age - 1.6 - i * .4) / 1.4, 0, 1);
        if (!t || t === 1) continue;
        const size = 5 + i * 2.5, x = enemy.x - enemy.facing * -92 + t * 18, y = enemy.y - 44 - t * 46;
        g.globalAlpha = Math.sin(t * Math.PI);
        polygon(g, '#ffe3b8', [[x, y], [x + size, y], [x + size, y + 2], [x + 3, y + size - 2], [x + size, y + size - 2], [x + size, y + size], [x, y + size], [x, y + size - 2], [x + size - 3, y + 2], [x, y + 2]]);
      }
      g.restore();
    }});
}

export function createStormView(g, assets) {
  const {art} = assets;
  const reach = (a, boss) => boss?.hp > 0 && !boss.changing && Math.hypot(boss.x - a.tx, boss.y - a.ty) <= a.radius + boss.radius;
  let flash = 0, rage = 0, rise;
  return createLordView(g, assets, {bounds:stormArea, moves:stormMoves, dry:() => false, tall:138, size:64,
    // Hắc Giao rất cao: nó ở phía trên thì khung hình ngước lên cho thấy đầu, nó ở phía dưới thì hạ xuống.
    lead(state, hero, high, still) {
      const boss = lord(state), want = boss ? clamp(70 + (hero.y - boss.y) * .3, 20, high < 500 ? 118 : 96) : 70;
      return rise = still || rise === undefined ? want : rise + (want - rise) * .06;
    },
    hint:state => state.attacks.some(a => a.smite && !a.resolved && a.age > 0) ? 'Kiếp lôi sắp đánh · Dẫn vòng sét vào Hắc Giao' : '',
    court(state, time, still) {
      const strike = state.attacks.find(a => a.smite && a.resolved);
      flash = strike ? clamp(1 - (strike.age - strike.windup) / .3, 0, 1) : 0;
      const target = state.won ? 0 : [.2, .6, 1][(lord(state)?.phase ?? 1) - 1];
      rage = still ? target : rage + (target - rage) * .03;
      drawStormCourt(g, time, still);
    },
    // Vòng kiếp lôi: xanh điện, đổi sang vàng khi Hắc Giao cũng đứng trong tầm.
    ground(a, state, time, still) {
      if (!a.smite) return false;
      const after = a.age - a.windup;
      if (a.age < 0 || after > .5) return true;
      const {tx, ty, radius, id} = a, t = clamp(a.age / a.windup, 0, 1), both = reach(a, lord(state)), [edge, core] = both ? ['#ffe27a', '#ffd24a'] : ['#b7d2ff', '#7ea4ff'];
      g.save();
      g.globalAlpha = after > 0 ? 1 - after / .5 : 1;
      const glow = g.createRadialGradient(tx, ty, 3, tx, ty, radius);
      glow.addColorStop(0, core + 'a0');
      glow.addColorStop(1, core + '28');
      g.fillStyle = glow;
      g.beginPath();
      g.arc(tx, ty, radius, 0, tau);
      g.fill();
      halo(g, tx, ty, radius, 2.4, edge);
      if (after < 0) halo(g, tx, ty, radius * (1.55 - t * .55), 1.6, edge + '90');
      g.strokeStyle = '#ffffff';
      g.lineWidth = 1.5;
      const tick = still ? 0 : Math.floor(time * 15);
      for (let i = 0; i < 5; i++) {
        const a0 = i / 5 * tau + tick * 1.7 + id, jag = k => radius * (.35 + k * .2 + .12 * Math.sin(tick * 3.1 + i * 7 + k * 5));
        g.beginPath();
        for (let k = 0; k < 4; k++) { const b = a0 + Math.sin(tick + k * 2.3 + i) * .3; g[k ? 'lineTo' : 'moveTo'](tx + Math.cos(b) * jag(k), ty + Math.sin(b) * jag(k)); }
        g.stroke();
      }
      g.restore();
      return true;
    },
    props(state, time, still) {
      const boss = lord(state), list = [];
      if (boss?.hp > 0) list.push({y:boss.y + .5, draw:() => spray(g, boss.x, boss.y - 2, time, still, 16, 92)});
      return list;
    },
    weather:(time, still) => drawStormSky(g, time, still, rage, flash),
    fall({skill, tx, ty}, t, still, time) {
      if (skill !== 'orbs' || t < .3) return;
      const k = 1 - (t - .3) / .7, y = ty - k * k * 300 - 8, beat = still ? 0 : Math.sin(time * 30) * 2;
      g.save();
      const glow = g.createRadialGradient(tx, y, 2, tx, y, 30);
      glow.addColorStop(0, '#e9f2ff');
      glow.addColorStop(.35, '#7ea4ffb0');
      glow.addColorStop(1, '#5d7dff00');
      g.fillStyle = glow;
      g.fillRect(tx - 30, y - 30, 60, 60);
      ellipse(g, '#8fb2ff', tx, y, 12 + beat * .4, 12 + beat * .4);
      ellipse(g, '#ffffff', tx - 2, y - 2, 6, 6);
      g.restore();
    },
    burst(a, t, still) {
      const {shape, x, y, tx, ty, radius, inner, smite, id} = a;
      if (smite) {
        lightning(g, tx, ty, id + (still ? 0 : Math.floor(t * 5)), 1 - t * t, 520);
        g.save();
        g.globalAlpha = 1 - t;
        halo(g, tx, ty, radius * (.4 + t * .9), 8 * (1 - t) + 1, '#dbe8ff');
        g.restore();
        return;
      }
      if (shape === 'rush') return;
      g.save();
      g.globalAlpha = 1 - t;
      const plume = (px, py, w, h) => {
        const up = h * Math.sin(Math.min(1, t * 1.5 + .2) * Math.PI * .6);
        polygon(g, '#2f6a86', [[px - w, py], [px - w * .7, py - up * .7], [px, py - up], [px + w * .7, py - up * .7], [px + w, py]]);
        polygon(g, '#bfe9ee', [[px - w * .5, py], [px - w * .4, py - up * .6], [px - w * .05, py - up * .92], [px + w * .1, py]]);
        ellipse(g, '#ecfffc', px, py, w * 1.25, w * .4);
      };
      if (shape === 'jet') {
        // Hắc thủy phun thành dải, đầu dải tung bọt.
        const angle = Math.atan2(ty - y, tx - x), far = Math.hypot(tx - x, ty - y) * (still ? 1 : Math.min(1, t * 1.7));
        g.translate(x, y - 6);
        g.rotate(angle);
        const ribbon = (color, size, shift) => {
          const upper = [], lower = [];
          for (let i = 0; i <= 12; i++) {
            const part = i / 12, half = radius * size * (.3 + part * .75), sway = Math.sin(i * 1.1 + t * 12 + id) * radius * .22 * part + shift;
            upper.push([far * part, sway - half]);
            lower.unshift([far * part, sway + half]);
          }
          polygon(g, color, [...upper, [far + radius * size * .7, shift], ...lower]);
        };
        ribbon('#141d3a', 1, 0);
        ribbon('#2c4884', .66, -1);
        ribbon('#7fa8dc', .2, -radius * .34);
        for (let i = 0; i < 6; i++) ellipse(g, i % 2 ? '#d9ecff' : '#7fa8dc', far - i * 9 % 34 + 6, Math.sin(i * 2.6 + t * 9) * radius * .9, 3.4, 2.6);
      } else if (shape === 'ring') {
        halo(g, tx, ty, inner + (radius - inner) * (.3 + t * .5), (radius - inner) * .6 * (1 - t * .5), '#8fd0e060');
        for (let i = 0; i < 18; i++) {
          const b = i / 18 * tau + t, r = inner + (radius - inner) * (.3 + i % 3 * .22);
          plume(tx + Math.cos(b) * r, ty + Math.sin(b) * r, 13, 40 + i % 4 * 9);
        }
      } else if (shape === 'slam') for (let i = 0; i < 13; i++) { const b = i / 13 * tau; plume(tx + Math.cos(b) * radius * .8, ty + Math.sin(b) * radius * .8, 14, 48); }
      else {
        halo(g, tx, ty, radius * (.3 + t * .7), 5 * (1 - t) + 1, '#cfe0ff');
        for (let i = 0; i < 6; i++) {
          const b = i / 6 * tau + id;
          g.strokeStyle = '#e8f1ff';
          g.lineWidth = 1.8;
          g.beginPath();
          g.moveTo(tx, ty - 6);
          g.lineTo(tx + Math.cos(b) * radius * .5 + 4, ty + Math.sin(b) * radius * .5 - 4);
          g.lineTo(tx + Math.cos(b + .2) * radius * .95, ty + Math.sin(b + .2) * radius * .95);
          g.stroke();
        }
      }
      g.restore();
    },
    // Đạo sét cuối đánh trúng Hắc Giao, nó hóa rồng không thành và chìm về đáy lạch.
    defeat(enemy, age, time, still) {
      const sink = clamp((age - 1.2) / 1.6, 0, 1);
      if (sink < 1) {
        spray(g, enemy.x, enemy.y, time, still, 22, 96);
        drawLord(g, art, {...enemy, hurt:age > .3 && age < .55 ? 1 : 0}, time, still, {frame:age < .7 ? 9 : 7, sink:sink * .46});
      }
      if (age > .25 && age < .75 && !still) lightning(g, enemy.x, enemy.y - 120, Math.floor(age * 12), 1 - (age - .25) * 2, 520);
    }});
}
