import {robePrefix} from './robe-prefix.js';
import {drawCostumeFrame} from './costume-frame.js';

// Front, front-right, right, back-right, back. Mirror the entire pose,
// including the painted sword, for the three remaining directions.
const views={2:0,3:1,1:2,4:3,'-2':4,'-3':3,'-1':2,'-4':1};
export const robeView=direction=>views[direction]??0;
export const facingLeft=direction=>direction<0 && direction!==-2;

export function robeSheets(atlases,player) {
  const prefix=robePrefix(player);
  if (prefix && atlases[prefix+'Walk']) {
    const walk=atlases[prefix+'Walk'];
    // The seated pose follows idle and all walking frames.
    return {meditationColumn:walk.naturalWidth===10*288 ? 9 : 4,
      seat:atlases[prefix+'LotusSeat'],flight:atlases[prefix+'Flight'],idle:walk,walk,fight:atlases[prefix+'Fight'],move:atlases[prefix+'Action'],
      magic:atlases[prefix+'Magic'],scale:prefix==='cloud' ? .5 : .47};
  }
  if (player.skin==='lam-phong') return {
    seat:atlases.azureLotusSeat,flight:atlases.azureFlight,idle:atlases.azureIdle,walk:atlases.azureMotion,move:atlases.azureMove,
    fight:atlases.azureAttack,extra:atlases.azureExtra,reaction:atlases.azureReaction,scale:.5
  };
  if (player.skin==='truc-anh') return {
    seat:atlases.heroineBambooLotusSeat,flight:atlases.heroineBambooFlight,idle:atlases.heroineBambooIdle,walk:atlases.heroineBamboo,move:atlases.heroineBambooMove,
    fight:atlases.heroineBambooAttack,extra:atlases.heroineBambooExtra,reaction:atlases.heroineBambooReaction,scale:.47
  };
}

// All poses share the standing frame's original foot anchor (144,294).
// Keep the game-space scale separate from the density of the artwork.
export function drawRobe(ctx,art,direction,action,column,offsetX=0,offsetY=0) {
  const view=robeView(direction);
  const sheet=action==='walk' && !column && !view ? art.idle : art[action];
  const k=art.scale;
  ctx.save();
  if (facingLeft(direction)) ctx.scale(-1,1);
  drawCostumeFrame(ctx,sheet,288*column,336*view,288,336,
    offsetX-48*k,offsetY-98*k,96*k,112*k);
  ctx.restore();
}

// Map the shared swordsman timeline to the new four-column sheets.
const motion=[
  ['walk',0],['walk',1],['walk',2],['walk',3],['walk',2],
  ['move',0],['move',1],['move',0],
  ['move',0],['move',2],['move',2],['move',0],
  // After lowering into the seat, keep the eyes closed through both breath cycles.
  ['extra',0],['move',0],['extra',0],['extra',0]
];
export function drawRobeMotion(ctx,art,direction,frame) {
  if (art.magic && motion[frame][0]==='extra') return drawRobe(ctx,art,direction,'walk',art.meditationColumn);
  drawRobe(ctx,art,direction,...motion[frame]);
}

export function drawRobeAttack(ctx,art,direction,combo,phase,x,y) {
  const column=[4,0,combo+1,5][phase];
  drawRobe(ctx,art,direction,'fight',column,x,y);
}

// Sword endpoints relative to the foot anchor, in map pixels.
// Windup, downward slash, rising slash, thrust.
const lamTips=[
  [[-14,-5],[15,0],[19,-43],[0,0]],
  [[-14,-7],[17,0],[18,-43],[7,0]],
  [[-15,-7],[20,-2],[20,-43],[23,-20]],
  [[-13,-7],[17,-3],[17,-43],[16,-38]],
  [[15,-8],[18,-7],[17,-43],[11,-37]]
];
const trucTips=[
  [[-12,-8],[14,0],[17,-39],[0,0]],
  [[-13,-9],[14,0],[17,-40],[0,0]],
  [[-13,-7],[16,-1],[18,-40],[20,-20]],
  [[-12,-7],[17,-3],[17,-41],[15,-35]],
  [[13,-7],[16,-6],[15,-40],[9,-37]]
];
export function robeTip(player,direction,combo,loaded) {
  const tips=player.appearance==='male'?lamTips:trucTips;
  const [x,y]=tips[robeView(direction)][loaded?0:combo+1];
  return [facingLeft(direction)?-x:x,y];
}

const lamEdges=[[35,69,21,91],[35,69,21,91],[43,71,40,94],[60,71,71,91],[65,70,77,90]];
const lamWalkEdges=[[32,69,21,88],[34,69,20,89],[42,71,38,93],[55,65,67,84],[62,66,74,88]];
const trucEdges=[[31,69,15,90],[34,69,18,90],[37,70,23,91],[59,69,70,90],[64,69,77,90]];
const outfitEdges={
  cloud:[[29,67,16,94],[28,69,15,94],[39,68,26,94],[54,68,66,92],[62,67,74,89]],
  jade:[[35,65,22,86],[35,65,22,86],[46,66,35,89],[55,65,49,91],[61,66,68,88]],
  moon:[[32,65,19,86],[37,65,25,86],[46,65,32,88],[60,63,72,85],[62,63,74,84]]
};
export function robeEdge(player,direction,frame) {
  const edges=outfitEdges[robePrefix(player)];
  if (edges) return edges[robeView(direction)];
  const male=player.appearance==='male';
  const view=robeView(direction);
  if (frame && player.skin==='lam-phong') return lamWalkEdges[view];
  const edge=(male?lamEdges:trucEdges)[view];
  if (frame && view===2) return male?[43,71,39,94]:[40,70,35,92];
  return edge;
}
