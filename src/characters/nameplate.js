import {achievementFrame,titleWidth} from './achievement-frame.js';
import {playerScale} from './player-scale.js';
import {drawTowerTitle} from '../ui/tower-title.js';
import {gameFont} from '../engine/game-font.js';
import {drawHuntFrame,drawHuntTitle,hasHuntNameplate,huntFrameHalfHeight} from '../effects/hunt-appearance.js';

const colors = {
  common:'#91ffc0', rare:'#9ff8ff', epic:'#dda1ff', legendary:'#ffa564',
  mythic:'#ffe38b', limited:'#a4caff', 'kiem-vuc':'#74ffef'
};
const frames = new Map();
const titleFontSize = 6.5;

function frameFor(rarity) {
  if (!Object.hasOwn(colors, rarity)) return;
  if (!frames.has(rarity)) {
    const image = new Image();
    image.src = new URL(`../../assets/ui/achievements/${rarity}.webp`, import.meta.url).href;
    frames.set(rarity, image);
  }
  return frames.get(rarity);
}

function overheadFor({skin,mounted},local,spriteScale=playerScale) {
  const height=skin==='thanh-lien' ? 79 : skin && skin !== 'default' ? 55 : 49;
  // Mounted art has its own seat offset. Keep the gap and label text at their original size.
  const lift=mounted ? 0 : Math.round((height-10)*(spriteScale-1));
  return height + lift + (local ? 5 : 0);
}

// Hit testing uses the same fixed anchor as drawing, independent of nearby players.
export function nameplateBounds(ctx, hero, x, y, local=false) {
  const overhead=overheadFor(hero,local);
  const titled=hero.towerTitle || hero.achievement;
  let half=62;
  if (!titled) {
    ctx.save();
    ctx.font=gameFont(8);
    const nameWidth=Math.min(102,ctx.measureText(hero.name || '').width);
    ctx.font=gameFont(6,600);
    const realmWidth=Math.min(102,ctx.measureText(hero.realm || '').width);
    ctx.restore();
    half=Math.ceil(Math.max(16,realmWidth/2,nameWidth/2+(hero.frame?16:0)))+3;
  }
  const height=(hero.frame?30:15)+(titled?31:0);
  const bottom=y-overhead+10;
  return {x,half,top:bottom-10-height,bottom};
}

export function drawNameplate(ctx, hero, x, y, {local, showHealth, reducedEffects, now, spriteScale}) {
  const {achievement, frame, name, realm, hp, maxHp} = hero;
  if (!name) return;
  const overhead = overheadFor(hero,local,spriteScale);
  const framed = frame;
  const nameY = framed ? -10 - huntFrameHalfHeight : -9;
  const titleBottom = framed ? nameY - huntFrameHalfHeight - 2 : -14;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y - overhead));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#0a141c';
  ctx.font = gameFont(8);
  ctx.fillStyle = local ? '#c6f5d8' : '#fff0c9';
  if (framed) {
    const width=Math.min(106,ctx.measureText(name).width+18);
    drawHuntFrame(ctx,frame,width,nameY,reducedEffects?0:now);
  }
  ctx.strokeText(name, 0, nameY, 102);
  ctx.fillText(name, 0, nameY, 102);
  if (realm) {
    ctx.font = gameFont(6, 600);
    ctx.fillStyle = '#b8dacd';
    ctx.strokeText(realm, 0, -1, 102);
    ctx.fillText(realm, 0, -1, 102);
  }
  if (showHealth && maxHp) {
    const fill = Math.max(0, Math.min(1, hp / maxHp));
    ctx.fillStyle = '#10181dcc'; ctx.fillRect(-14, 4, 28, 4);
    ctx.fillStyle = fill > .35 ? '#d9534a' : '#ff8a3a'; ctx.fillRect(-13, 5, Math.round(26 * fill), 2);
  }
  if (hero.towerTitle) {
    drawTowerTitle(ctx,0,titleBottom-9,hero.towerTitle,reducedEffects?0:now);
  } else if (achievement) {
    const customTitle=hasHuntNameplate(achievement);
    if (customTitle) drawHuntTitle(ctx,achievement,framed ? titleBottom - 8 : -28,reducedEffects?0:now);
    const art = achievementFrame(achievement);
    const titleArea = titleWidth(art);
    const image = customTitle ? undefined : frameFor(art);
    if (image?.complete && image.naturalWidth) {
      ctx.font = gameFont(titleFontSize);
      const text = ctx.measureText(achievement.name);
      const inkWidth = 2 * Math.max(text.actualBoundingBoxLeft, text.actualBoundingBoxRight, text.width / 2);
      const width = Math.max(82, Math.min(118, (inkWidth + 2) / titleArea));
      const height = width / 4;
      const top = titleBottom - height;
      ctx.drawImage(image, -width / 2, top, width, height);
      const scale = Math.min(1, (width * titleArea - 2) / inkWidth);
      ctx.font = gameFont(titleFontSize * scale);
      ctx.fillStyle = '#fff2cd';
      ctx.fillText(achievement.name, 0, top + height * .60, width * titleArea - 2);
      if (!reducedEffects) {
        const pulse = Math.max(0, Math.sin(now * 2.5)) ** 3;
        ctx.globalAlpha *= pulse;
        ctx.fillStyle = colors[art];
        const lift = pulse * 2;
        for (const side of [-1, 1]) {
          const tip = Math.round(side * width * .41);
          ctx.fillRect(tip - 1, top + height * .48 - lift, 3, 1);
          ctx.fillRect(tip, top + height * .48 - 1 - lift, 1, 3);
        }
      }
    }
  }
  ctx.restore();
}
