// The two base outfits share the same saved skin id.
export function robePrefix(player) {
  if (player.skin==='nguyet-hoa') return 'moon';
  if (player.skin && player.skin!=='default') return;
  if (player.appearance==='male') return 'cloud';
  if (player.appearance==='female') return 'jade';
}
