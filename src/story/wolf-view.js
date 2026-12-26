import {ravine} from './wild-banks.js';
import {clamp, ellipse, randomFrom} from '../engine/pixels.js';
import {createGuardianRenderer, guardianFrame} from '../tower/guardian-art.js';
import {drawBeastImpacts, drawBeastThreats} from '../tower/beast-zone.js';
import {drawStoryProp} from '../maps/story-props.js';
import {drawStunMark} from '../effects/stun-mark.js';
import {drawPine, drawRock, drawSnowfall, paintSnow, pawPrint} from './snow-ground.js';
import {patrolMound} from './wolf-stage.js';

const area = {left:-250, top:-190, width:1460, height:930};
const inside = (x, y, pad = 0) => x > 84 - pad && x < 876 + pad && y > 66 - pad && y < 574 + pad;
const streamAt = y => -96 + Math.sin(y / 118) * 26;

// Rừng tùng bao quanh khoảng trống: hàng trong thưa, hàng ngoài dày.
const pines = (() => {
  const random = randomFrom(417), list = [];
  for (let i = 0; i < 230 && list.length < 64; i++) {
    const x = area.left + 20 + random() * (area.width - 40), y = area.top + 60 + random() * (area.height - 40);
    if (y<90 && Math.abs(x-385)<135 || inside(x, y, 10) || y > 610 && x > 90 && x < 870 && i % 3 || Math.abs(x - streamAt(y)) < 62) continue;
    if (list.some(tree => Math.hypot(tree[0] - x, (tree[1] - y) * 1.6) < 62)) continue;
    list.push([x, y, Math.floor(random() * 90), .92 + random() * .4]);
  }
  return list;
})();
const rocks = [[82, 214, 1.1], [892, 160, 1.3], [884, 470, 1.1], [74, 552, 1.2], [690, 74, .9], [250, 70, 1]];

let ground;
function groundSheet() {
  if (ground) return ground;
  const worn = (x, y) => clamp(1.25 - Math.hypot((x - 470) / 330, (y - 300) / 200), 0, 1);
  const {sheet, g} = paintSnow({...area, worn, stream:(x, y) => Math.min(Math.abs(x - streamAt(y)),Math.abs(y-61-Math.sin(x/82)*9))});
  const random = randomFrom(88);
  // Vết sói đi vòng quanh chỗ chôn hộp.
  for (let i = 0; i < 74; i++) {
    const a = i / 74 * Math.PI * 4.2, r = 120 + i * 2.7;
    pawPrint(g, 470 + Math.cos(a) * r + (i % 2 ? 6 : -6), 300 + Math.sin(a) * r * .58 + random() * 4, a + Math.PI, 1.05);
  }
  ravine(g);
  return ground = sheet;
}

export function createWolfView(g, {art, storyProps, known}) {
  const sheet = groundSheet(), drawWolf = createGuardianRenderer(art);
  let phaseText = '', phaseUntil = 0;
  const frosted = attacks => attacks.map(attack => attack.skill === 'howl' ? {...attack, tone:'frost'} : attack);

  // Hơi lạnh tỏa quanh Lang Vương.
  function breath(enemy, time, still) {
    const glow = g.createRadialGradient(enemy.x, enemy.y - 8, 4, enemy.x, enemy.y - 8, 66);
    glow.addColorStop(0, '#8fdcff55');
    glow.addColorStop(1, '#8fdcff00');
    g.fillStyle = glow;
    g.fillRect(enemy.x - 66, enemy.y - 74, 132, 132);
    if (still) return;
    for (let i = 0; i < 7; i++) {
      const t = (time * .5 + i / 7) % 1, a = i * 2.4 + time * .4;
      g.globalAlpha = Math.sin(t * Math.PI) * .7;
      ellipse(g, '#e9f8ff', enemy.x + Math.cos(a) * 44, enemy.y - 6 - t * 40, 2, 1.6);
    }
    g.globalAlpha = 1;
  }

  return {
    bounds:area,
    between:guardianFrame,
    drawGround(state, time, still, finished) {
      g.fillStyle = '#b8cfe1';
      g.fillRect(area.left - 200, area.top - 200, area.width + 400, area.height + 400);
      g.imageSmoothingEnabled = true;
      g.drawImage(sheet, area.left, area.top, area.width, area.height);
      if (!finished) drawBeastThreats(g, frosted(state.attacks), still);
    },
    items(state, time, still, {ending, hero}) {
      const list = pines.map(([x, y, seed, scale]) => ({y, draw:() => drawPine(g, x, y, seed, scale)}));
      // Cây tùng cổ có hộp chôn dưới gốc.
      list.push({y:92, draw:() => drawPine(g, 520, 92, 4, 2)});
      for (const [x, y, size] of rocks) list.push({y, draw:() => drawRock(g, x, y, size)});
      const dug = ending === undefined ? 0 : Math.min(2, Math.max(0, Math.floor((ending - .9) / .7)));
      if (!known) list.push({y:patrolMound.y, draw:() => drawStoryProp(g, storyProps, `patrol-box-${dug}`, patrolMound.x, patrolMound.y, {scale:1.15})});
      const fade = ending === undefined ? 0 : clamp(ending / 1.3, 0, 1);
      for (const enemy of state.enemies) {
        if (!enemy.hp && !(enemy.boss && fade > 0 && fade < 1)) continue;
        list.push({y:enemy.y, draw:() => {
          if (enemy.boss) breath(enemy, time, still);
          drawWolf(g, enemy, hero, state, still, enemy.hp ? 0 : fade);
          if (enemy.stun > 0 && enemy.hp) drawStunMark(g, enemy.x, enemy.y - (enemy.boss ? 118 : 70), time * 1000, enemy.boss ? 30 : 18);
        }});
      }
      return list;
    },
    drawAbove(state, label) {
      drawBeastImpacts(g, frosted(state.attacks), false);
      const boss = state.enemies.find(enemy => enemy.boss);
      if (boss?.hp && boss.poise < boss.guard) {
        g.fillStyle = '#142026';
        g.fillRect(boss.x - 24, boss.y - 113, 48, 5);
        g.fillStyle = '#ffd174';
        g.fillRect(boss.x - 23, boss.y - 112, 46 * boss.poise / boss.guard, 3);
        if (!boss.poise) label('Phá thế', boss.x, boss.y - 117, '#ffde85', 9);
      }
      for (const cub of state.enemies) if (!cub.boss && cub.hp > 0 && cub.hp < cub.maxHp) {
        g.fillStyle = '#142026';
        g.fillRect(cub.x - 16, cub.y - 60, 32, 5);
        g.fillStyle = '#ff9a7a';
        g.fillRect(cub.x - 15, cub.y - 59, 30 * cub.hp / cub.maxHp, 3);
      }
    },
    weather(time, still) { drawSnowfall(g, area, time, still, 110); },
    note(event, state) {
      if (event.type !== 'phase') return;
      phaseText = event.text;
      phaseUntil = state.elapsed + 1.6;
    },
    warning(state) {
      if (state.elapsed < phaseUntil) return phaseText;
      const skill = state.enemies.find(enemy => enemy.boss)?.skill;
      return {rush:'Hạ vai · Né ngang đường lao', pack:'Gọi bầy · Hai sói con sắp tới', howl:'Hú rét · Rời vòng băng', bite:'Vồ cắn · Lùi khỏi vòng đỏ'}[skill] ?? '';
    },
    prompt() {},
    numberLift:event => event.enemyId?.endsWith('-1') ? 101 : 74,
    markRadius:enemy => enemy.boss ? 47 : 23,
    dry:() => true
  };
}
