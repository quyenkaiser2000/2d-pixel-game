import {playerScale} from './player-scale.js';
import {drawCostumeFrame} from './costume-frame.js';

export function riderSheet(atlases,player) {
  if (player.skin==='lam-phong') return atlases.azureRide;
  if (player.skin==='truc-anh') return atlases.heroineBambooRide;
}

// Each row has five views from front to rear. The caller mirrors westward
// views and applies the mount's pitch, bob and foreground occlusion.
const seats={tiger:[0,.168],deer:[1,.153],crane:[2,.156],kun:[3,.16]};
export function drawRobeRider(ctx,sheet,view,mount='crane') {
  const [row,density]=seats[mount];
  const scale=density*playerScale;
  // Keep the brim behind the crane head and the far boot behind the deer.
  if (mount==='crane' && view>0 && view<4) ctx.translate(view===3?-3:-6,0);
  if ((mount==='deer' || mount==='crane') && view===1) {
    ctx.beginPath();
    ctx.moveTo(-36,-52);
    ctx.lineTo(36,-52);
    ctx.lineTo(36,-3);
    ctx.lineTo(5,-3);
    ctx.lineTo(2,1);
    ctx.lineTo(0,6);
    ctx.lineTo(0,26);
    ctx.lineTo(-36,26);
    ctx.closePath();
    ctx.clip();
  }
  // All forty poses have the saddle contact at (144,222).
  drawCostumeFrame(ctx,sheet,view*288,row*336,288,336,
    -144*scale,-222*scale,288*scale,336*scale);
}
