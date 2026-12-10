export const spiritSmokeUrl=new URL('../../assets/maps/tong-mon/ngu-hanh-khoi.webp',import.meta.url).href;
export const spiritSmokeTiles={kim:0,moc:1,thuy:2,hoa:3,tho:4};

export function drawSpiritSmoke(ctx, atlas, element, radius, depth, angle, opacity) {
  if (!atlas?.naturalWidth || opacity <= 0) return;
  const tile = atlas.naturalHeight;
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.imageSmoothingEnabled = true;
  ctx.scale(1, depth);
  ctx.rotate(angle);
  const sourceX = element * tile;
  ctx.drawImage(atlas, sourceX, 0, tile, tile, -radius, -radius, radius * 2, radius * 2);
  // Reuse the smoke alpha for the emitted light so the fringes stay soft.
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = opacity * .15;
  ctx.drawImage(atlas, sourceX, 0, tile, tile, -radius, -radius, radius * 2, radius * 2);
  ctx.restore();
}
