import {robePrefix} from './robe-prefix.js';
import {playerScale} from './player-scale.js';
import {drawCostumeFrame} from './costume-frame.js';

export function riderSheet(atlases,player) {
  const prefix=robePrefix(player);
  if (prefix) return atlases[prefix+'Ride'];
  if (player.skin==='lam-phong') return atlases.azureRide;
  if (player.skin==='truc-anh') return atlases.heroineBambooRide;
}

// Each row has five views from front to rear. The caller mirrors westward
// views and applies the mount's pitch, bob and foreground occlusion.
// Coordinates are measured in the source tile, from the hat down to the
// contact between the thighs and the saddle. Keep seat motion in the caller.
const seats={
  tiger:{row:0,density:.174,anchors:[[144,239],[132,246],[167,242],[149,240],[144,237]]},
  deer:{row:1,density:.137,anchors:[[144,229],[111,212],[137,235],[144,234],[144,229]]},
  crane:{row:2,density:.133,anchors:[[144,224],[135,215],[145,227],[144,225],[144,224]]},
  kun:{row:3,density:.15,anchors:[[144,225],[141,222],[144,224],[142,224],[144,225]]}
};

// In the new tiger profiles the far boot must pass behind the flank.
// Trace the knee in profile, and the underside of the coat from the rear.
const tigerProfiles={
  cloud:{x:151},
  jade:{x:128,side:[[288,194],[177,194],[158,192],[164,205],[169,224],[159,245],[157,336]],
    rear:[[0,256],[90,266],[96,248],[110,250],[121,256],[119,336]]},
  moon:{x:153,side:[[288,192],[190,192],[204,202],[205,220],[193,244],[181,265],[180,336]],
    rear:[[0,296],[56,300],[74,269],[122,296],[127,263],[150,268],[153,336]]}
};

export function drawRobeRider(ctx,sheet,view,mount='crane',moving=false,player) {
  // The old gallop uses the windblown crane pose on non-axial headings.
  const gallop=mount==='deer' && moving && view>0 && view<4;
  const {row,density,anchors}=seats[gallop?'crane':mount];
  const profile=mount==='tiger' && player && tigerProfiles[robePrefix(player)];
  const [x,y]=profile && view===2 ? [profile.x,235] : anchors[view];
  const scale=density*playerScale;
  const edge=profile && (view===2?profile.side:view===3?profile.rear:null);
  if (edge) {
    ctx.beginPath();
    ctx.moveTo(-x*scale,-y*scale);
    ctx.lineTo((288-x)*scale,-y*scale);
    if (view===3) ctx.lineTo((288-x)*scale,(336-y)*scale);
    for (const [u,v] of view===3?[...edge].reverse():edge) ctx.lineTo((u-x)*scale,(v-y)*scale);
    if (view===2) ctx.lineTo(-x*scale,(336-y)*scale);
    ctx.closePath();
    ctx.clip();
  }
  if (view===1 && mount!=='tiger') {
    // Keep the hands and cut between the two legs in source coordinates.
    const seam=row===1?[[288,211],[172,211],[157,230],[146,268],[141,336]]:
      row===2?[[288,207],[181,207],[181,232],[177,262],[177,336]]:
      [[288,210],[176,210],[168,228],[163,256],[160,336]];
    ctx.beginPath();
    ctx.moveTo(-x*scale,-y*scale);
    ctx.lineTo((288-x)*scale,-y*scale);
    for (const [u,v] of seam) ctx.lineTo((u-x)*scale,(v-y)*scale);
    ctx.lineTo(-x*scale,(336-y)*scale);
    ctx.closePath();
    ctx.clip();
  }
  drawCostumeFrame(ctx,sheet,view*288,row*336,288,336,
    -x*scale,-y*scale,288*scale,336*scale);
}
