import {area,current,wolfGround} from './wolf-ground.js';
import {clamp, ellipse} from '../engine/pixels.js';
import {createGuardianRenderer, guardianFrame} from '../tower/guardian-art.js';
import {drawBeastImpacts, drawBeastThreats} from '../tower/beast-zone.js';
import {drawStoryProp} from '../maps/story-props.js';
import {drawStunMark} from '../effects/stun-mark.js';
import {drawSnowfall} from './snow-ground.js';
import {patrolMound} from './wolf-stage.js';

export function createWolfView(g, {art, storyProps, known}) {
  const sheet = wolfGround(art.ravine), drawWolf = createGuardianRenderer(art);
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
      current(g,time,still);
      if (!finished) drawBeastThreats(g, frosted(state.attacks), still);
    },
    items(state, time, still, {ending, hero}) {
      const list = [];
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
