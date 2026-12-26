import {refract} from './water-light.js';
import {clamp, ellipse, polygon} from '../engine/pixels.js';
import {drawStunMark} from '../effects/stun-mark.js';
import {drawFlurries} from '../tower/bamboo-court.js';
import {drawLord, lordLift} from './lord-art.js';
import {area as moonArea, drawMoonCourt, drawPillar} from './moon-court.js';
import {moonMoves, moonPillars} from './moon-stage.js';
import {serpentMoves, sluiceMouth} from './serpent-stage.js';
import {drawThreats} from './threats.js';
import {area as waterArea, courtSheet, drawRipples, drawSluice, spray} from './water-court.js';

const shapeSkill = {slam:'slam', mark:'bite', jet:'spit', rush:'rush', ring:'ring', row:'row'};
const sinkSeconds = .8, holdSeconds = .3;

/* Phần chung của trận đại yêu: dấu báo, thanh thế, lời báo.
   court: nền sân. props: vật đứng trên sân. burst: nét vẽ khi đòn trúng đất. ending: khung hình lúc bại.
   ground: vẽ thêm trên nền trước dấu báo, trả về true thì đòn đó tự vẽ dấu của mình. fall: vật đang rơi tới lúc đòn còn vận.
   rest: khung hình trước khi vào trận. hint: lời báo khi đại yêu chưa ra đòn. badge: chữ trên thanh thế.
   lead: đưa khung hình lên cao thêm, là số hoặc hàm (state, hero, chiều cao khung, still), tall: chỗ hiện số sát thương, size: vòng mục tiêu dưới chân. */
export function createLordView(g, {art}, {bounds, court, props, moves, burst, defeat, water, weather, dry, ground, fall, rest, hint, badge, lead, tall = 118, size = 56}) {
  let banner = '', until = 0, hiddenAt, wasHidden = false, shownAt = -9;
  const fallen = [];
  function tide(state) {
    const boss = state.enemies.find(enemy => enemy.boss);
    if (boss && boss.hidden !== wasHidden) {
      wasHidden = boss.hidden;
      if (wasHidden) hiddenAt = state.elapsed;
      else shownAt = state.elapsed;
    }
    // Lặn xuống và trồi lên từ từ.
    return boss?.hidden ? clamp((state.elapsed - hiddenAt) / sinkSeconds, 0, 1) : 1 - clamp((state.elapsed - shownAt) / sinkSeconds, 0, 1);
  }
  const lanes = attacks => attacks.map(attack => ({...attack, skill:shapeSkill[attack.shape]}));
  return {
    // Đại yêu cao quá đầu người: đưa khung hình lên phía trên nhân vật để không bị thanh máu che mất.
    bounds, lead,
    drawGround(state, time, still, finished) {
      court(state, time, still);
      if (!finished) drawThreats(g, lanes(ground ? state.attacks.filter(a => !ground(a, state, time, still)) : state.attacks), still);
    },
    items(state, time, still, {ending, intro}) {
      const list = props(state, time, still), sunk = tide(state);
      while (fallen.length && state.elapsed - fallen[0].at > .7) fallen.shift();
      for (const body of fallen) list.push({y:body.y, draw:() => drawLord(g, art, {...body, fallAge:(state.elapsed-body.at)*1000, kind:body.kind, facing:1}, time, still, {frame:0, alpha:1 - (state.elapsed - body.at) / .7, sink:Math.min(.95, (state.elapsed - body.at) * 1.3)})});
      for (const enemy of state.enemies) {
        if (!enemy.hp && !(enemy.boss && ending !== undefined)) continue;
        list.push({y:enemy.y, draw() {
          if (enemy.boss && !enemy.hp) return defeat(enemy, ending, time, still);
          if (enemy.boss && sunk >= 1) return;
          if (enemy.boss && sunk > 0) spray(g, enemy.x, enemy.y, time, still, 18, 70);
          const impact = state.attacks.find(a => a.owner === enemy.id && a.resolved && a.age - a.windup - (a.travel ?? 0) < holdSeconds);
          const strikeAge = impact && (impact.age - impact.windup - (impact.travel ?? 0)) * 1000;
          drawLord(g, art, {...enemy, struck:impact?.skill, strikeAge}, time, still,
            enemy.boss ? {sink:sunk, frame:rest?.(intro, state)} : {});
          if (!enemy.boss && water) spray(g, enemy.x, enemy.y, time, still, 4, 16);
          if (enemy.stun > 0) drawStunMark(g, enemy.x, enemy.y - lordLift(enemy.kind) * (enemy.boss ? .72 : 1), time * 1000, enemy.boss ? 34 : 14);
        }});
      }
      return list;
    },
    drawAbove(state, label, still) {
      for (const a of state.attacks) {
        const after = a.age - a.windup - (a.travel ?? 0);
        if (after >= 0 && after < .34) burst(a, after / .34, still);
        else if (after < 0 && a.age > 0) fall?.(a, a.age / a.windup, still, state.elapsed);
      }
      for (const enemy of state.enemies) {
        if (!(enemy.hp > 0) || enemy.hidden) continue;
        const wide = enemy.boss ? 62 : 28, top = enemy.y - lordLift(enemy.kind) * (enemy.boss && enemy.stun > 0 ? .8 : 1) - 8;
        g.fillStyle = '#142026';
        if (enemy.boss) {
          g.fillRect(enemy.x - wide / 2 - 1, top - 1, wide + 2, 5);
          g.fillStyle = '#ffd174';
          g.fillRect(enemy.x - wide / 2, top, wide * enemy.poise / enemy.guard, 3);
          const [text, color] = enemy.stun > 0 ? ['Phá thế', '#ffde85'] : badge ?? [];
          if (text) label(text, enemy.x, top - 5, color, 9);
        } else {
          g.fillRect(enemy.x - wide / 2 - 1, top - 1, wide + 2, 4);
          g.fillStyle = '#ff8b66';
          g.fillRect(enemy.x - wide / 2, top, wide * enemy.hp / enemy.maxHp, 2);
        }
      }
    },
    weather,
    note(event, state) {
      if (event.type === 'phase') { banner = event.text; until = state.elapsed + 2.4; }
      if (event.type === 'death' && event.brood) fallen.push({kind:'thuy-am-xa', x:event.x, y:event.y, at:event.at});
    },
    warning(state) {
      if (state.elapsed < until) return banner;
      const boss = state.enemies.find(enemy => enemy.boss);
      if (boss.hidden) return `Còn ${state.enemies.filter(enemy => !enemy.boss && enemy.hp > 0).length} rắn con đang nuôi máu`;
      return moves[boss.skill]?.tip ?? hint?.(state) ?? '';
    },
    prompt() {}, numberLift:event => event.brood ? 48 : event.enemyId?.startsWith('con-') ? 48 : tall,
    markRadius:enemy => enemy.boss ? size : 20, dry
  };
}

export function createSerpentView(g, assets) {
  const {art} = assets;
  return createLordView(g, assets, {bounds:waterArea, moves:serpentMoves, water:true, dry:() => true,
    court(state, time, still) {
      g.fillStyle = '#0a1f29';
      g.fillRect(-700, -500, 2400, 1700);
      g.imageSmoothingEnabled = true;
      g.drawImage(courtSheet('gate'), waterArea.left, waterArea.top, waterArea.width, waterArea.height);
      drawRipples(g, time, still);
      refract(g,[[208,205,172],[721,202,195],[332,426,172],[694,473,199],[480,204,231]],time,still);
    },
    props:(state, time, still) => [{y:sluiceMouth.y, draw:() => drawSluice(g, sluiceMouth.x, sluiceMouth.y, time, still, state.won ? .1 : .6, 1.15)}],
    burst({shape, tx, ty, radius}, t, still) {
      if (shape === 'rush') return;
      const tall = shape === 'mark' ? 118 : 46, count = shape === 'slam' ? 12 : 1;
      g.save();
      g.globalAlpha = 1 - t;
      for (let i = 0; i < count; i++) {
        const a = i / count * Math.PI * 2, x = tx + (count > 1 ? Math.cos(a) * radius * .8 : 0), y = ty + (count > 1 ? Math.sin(a) * radius * .8 : 0);
        const w = (shape === 'mark' ? radius * .62 : 13) * (still ? .8 : 1 - t * .3), h = tall * Math.sin(Math.min(1, t * 1.5 + .2) * Math.PI * .6);
        polygon(g, '#4f9fae', [[x - w, y], [x - w * .7, y - h * .7], [x, y - h], [x + w * .7, y - h * .7], [x + w, y]]);
        polygon(g, '#bdeee9', [[x - w * .5, y], [x - w * .4, y - h * .6], [x - w * .05, y - h * .92], [x + w * .1, y]]);
        ellipse(g, '#e6fffa', x, y, w * 1.25, w * .4);
      }
      g.restore();
    },
    defeat(enemy, age, time, still) {
      const sink = clamp((age - .7) / 1.8, 0, 1);
      if (sink >= 1) return;
      spray(g, enemy.x, enemy.y, time, still, 22, 76);
      drawLord(g, art, {...enemy, fallAge:age*1000, hurt:0}, time, still, {frame:7, sink});
    }});
}

export function createMoonView(g, assets) {
  const {art} = assets;
  const ice = (x, y, h, w) => {
    polygon(g, '#4f8fc4', [[x - w, y], [x, y - h], [x + w, y]]);
    polygon(g, '#e2f6ff', [[x - w * .6, y], [x, y - h], [x + w * .1, y]]);
  };
  return createLordView(g, assets, {bounds:moonArea, moves:moonMoves, dry:() => true,
    court:(state, time, still) => drawMoonCourt(g, time, still),
    props(state, time, still) {
      const phase = state.enemies.find(enemy => enemy.boss)?.phase ?? 3;
      return moonPillars.map(([x, y], i) => ({y, draw:() => drawPillar(g, x, y, !state.won && phase > i, time, still)}));
    },
    weather(time, still) { if (!still) drawFlurries(g, time, 'ape'); },
    burst({shape, tx, ty, radius, inner}, t) {
      if (shape === 'rush') return;
      g.save();
      g.globalAlpha = 1 - t;
      if (shape === 'ring') {
        g.lineWidth = (radius - inner) * (1 - t * .5);
        g.strokeStyle = '#d6f1ff70';
        g.beginPath();
        g.arc(tx, ty, (radius + inner) / 2, 0, Math.PI * 2);
        g.stroke();
      }
      const count = shape === 'mark' ? 5 : shape === 'jet' ? 3 : 14, far = shape === 'mark' ? radius * .55 : shape === 'jet' ? 12 : shape === 'ring' ? (radius + inner) / 2 : radius * .8;
      for (let i = 0; i < count; i++) {
        const a = i / count * Math.PI * 2 + .4;
        ice(tx + Math.cos(a) * far, ty + Math.sin(a) * far, (24 + i * 13 % 22) * Math.min(1, .4 + t * 3), 8);
      }
      g.restore();
    },
    // Băng rơi khỏi mặt, Trấn Linh ngồi xuống nghỉ.
    defeat(enemy, age, time, still) {
      const calm = age > 1.1;
      drawLord(g, art, {...enemy, fallAge:age*1000, hurt:0}, time, still, {frame:calm ? 11 : 10});
      if (calm && age < 2.4) for (let i = 0; i < 12; i++) {
        const t = (age - 1.1) / 1.3;
        g.save();
        g.globalAlpha = 1 - t;
        ice(enemy.x + (i * 37 % 100 - 50) * (1 + t * .6), enemy.y - 110 + i * 13 % 60 + t * t * 110, 11, 4);
        g.restore();
      }
    }});
}
