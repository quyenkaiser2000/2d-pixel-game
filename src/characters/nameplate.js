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
  const overhead = (skin && skin !== 'default' ? 55 : 49) + (local ? 5 : 0);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y - overhead));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#0a141c';
  ctx.font = '700 8px Lora, serif';
  ctx.fillStyle = local ? '#c6f5d8' : '#fff0c9';
  if (frame && !compact) {
    const width=Math.min(106,ctx.measureText(name).width+18);
    ctx.fillStyle='#122632ec';
    ctx.fillRect(-width/2,-15,width,12);
    ctx.lineWidth=1;
    ctx.strokeStyle=frame.color;
    ctx.strokeRect(-width/2,-15,width,12);
    ctx.fillStyle=frame.color;
    ctx.fillRect(-width/2-2,-11,3,4);
    ctx.fillRect(width/2-1,-11,3,4);
    ctx.lineWidth=2;
    ctx.strokeStyle='#0a141c';
    ctx.fillStyle=local?'#c6f5d8':'#fff0c9';
  }
  ctx.strokeText(name, 0, -9, 102);
  ctx.fillText(name, 0, -9, 102);
  if (realm && !compact) {
    ctx.font = '600 6px Lora, serif';
    ctx.fillStyle = '#b8dacd';
    ctx.strokeText(realm, 0, -1, 102);
    ctx.fillText(realm, 0, -1, 102);
  }
  if (showHealth && maxHp) {
    const fill = Math.max(0, Math.min(1, hp / maxHp));
    ctx.fillStyle = '#10181dcc'; ctx.fillRect(-14, 4, 28, 4);
    ctx.fillStyle = fill > .35 ? '#d9534a' : '#ff8a3a'; ctx.fillRect(-13, 5, Math.round(26 * fill), 2);
  }
  if (achievement && !compact) {
    const image = frameFor(achievement.rarity);
    if (image?.complete && image.naturalWidth) {
      ctx.font = `700 ${titleFontSize}px Lora, serif`;
      const text = ctx.measureText(achievement.name);
      const inkWidth = 2 * Math.max(text.actualBoundingBoxLeft, text.actualBoundingBoxRight, text.width / 2);
      const width = Math.max(82, Math.min(118, (inkWidth + 2) / titleArea));
      const height = width / 4;
      const top = -14 - height;
      ctx.drawImage(image, -width / 2, top, width, height);
      const scale = Math.min(1, (width * titleArea - 2) / inkWidth);
      ctx.font = `700 ${titleFontSize * scale}px Lora, serif`;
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
