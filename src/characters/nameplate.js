import {drawTowerTitle} from '../ui/tower-title.js';
import {gameFont} from '../engine/game-font.js';
import {drawHuntFrame,drawHuntTitle,hasHuntNameplate,huntFrameHalfHeight} from '../effects/hunt-appearance.js';

const colors = {
  common:'#91ffc0', rare:'#9ff8ff', epic:'#dda1ff', legendary:'#ffa564',
  mythic:'#ffe38b', limited:'#a4caff'
};
const frames = new Map();
const titleArea = .46;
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

export function drawNameplate(ctx, hero, x, y, {local, showHealth, reducedEffects, now, compact}) {
  const {achievement, frame, name, realm, skin, hp, maxHp} = hero;
  if (!name) return;
  const overhead = (skin==='thanh-lien' ? 79 : skin && skin !== 'default' ? 55 : 49) + (local ? 5 : 0);
  const framed = frame && !compact;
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
  ctx.strokeText(name, 0, nameY, compact ? 56 : 102);
  ctx.fillText(name, 0, nameY, compact ? 56 : 102);
  if (realm && !compact) {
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
  if (hero.towerTitle && !compact) {
    drawTowerTitle(ctx,0,titleBottom-9,hero.towerTitle,reducedEffects?0:now);
  } else if (achievement && !compact) {
    const customTitle=hasHuntNameplate(achievement);
    if (customTitle) drawHuntTitle(ctx,achievement,framed ? titleBottom - 8 : -28,reducedEffects?0:now);
    const image = customTitle ? undefined : frameFor(achievement.rarity);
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
        ctx.fillStyle = colors[achievement.rarity];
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
