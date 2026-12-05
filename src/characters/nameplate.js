const colors = {
  common:'#91ffc0', rare:'#9ff8ff', epic:'#dda1ff', legendary:'#ffa564',
  mythic:'#ffe38b', limited:'#a4caff'
};
const frames = new Map();

function frameFor(rarity) {
  if (!Object.hasOwn(colors, rarity)) return;
  if (!frames.has(rarity)) {
    const image = new Image();
    image.src = new URL(`../../assets/ui/achievements/${rarity}.webp`, import.meta.url).href;
    frames.set(rarity, image);
  }
  return frames.get(rarity);
}

export function drawNameplate(ctx, hero, x, y, {local, showHealth, reducedEffects, now}) {
  const {achievement, name, realm, skin, hp, maxHp} = hero;
  if (!name) return;
  const overhead = skin && skin !== 'default' ? 55 : 49;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y - overhead));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#0a141c';
  ctx.font = '700 8px Lora, serif';
  ctx.fillStyle = local ? '#c6f5d8' : '#fff0c9';
  ctx.strokeText(name, 0, -9, 102);
  ctx.fillText(name, 0, -9, 102);
  if (realm) {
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
  if (achievement) {
    const image = frameFor(achievement.rarity);
    if (image?.complete && image.naturalWidth) {
      ctx.font = '700 6.5px Lora, serif';
      const width = Math.max(73, Math.min(108, ctx.measureText(achievement.name).width / .62));
      const height = width / 4;
      const top = -14 - height;
      ctx.drawImage(image, -width / 2, top, width, height);
      ctx.fillStyle = '#fff2cd';
      ctx.fillText(achievement.name, 0, top + height * .60, width * .62);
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
