import {drawCostumeFrame} from './costume-frame.js';

// Front, front-right, right, back-right, back. Mirror the entire pose,
// including the painted sword, for the three remaining directions.
const views={2:0,3:1,1:2,4:3,'-2':4,'-3':3,'-1':2,'-4':1};
export const robeView=direction=>views[direction]??0;
export const facingLeft=direction=>direction<0 && direction!==-2;

export function robeSheets(atlases,player) {
  if (player.skin==='lam-phong') return {
    hem:0,idle:atlases.azureIdle,walk:atlases.azureMotion,move:atlases.azureMove,
    fight:atlases.azureAttack,extra:atlases.azureExtra,reaction:atlases.azureReaction,scale:.5
  };
  if (player.skin==='truc-anh') return {
    hem:1,idle:atlases.heroineBambooIdle,walk:atlases.heroineBamboo,move:atlases.heroineBambooMove,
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
  const tips=player.skin==='lam-phong'?lamTips:trucTips;
  const [x,y]=tips[robeView(direction)][loaded?0:combo+1];
  return [facingLeft(direction)?-x:x,y];
}

const lamEdges=[[35,69,21,91],[35,69,21,91],[43,71,40,94],[60,71,71,91],[65,70,77,90]];
const trucEdges=[[31,69,15,90],[34,69,18,90],[37,70,23,91],[59,69,70,90],[64,69,77,90]];
export function robeEdge(player,direction,frame) {
  const male=player.skin==='lam-phong';
  const view=robeView(direction);
  const edge=(male?lamEdges:trucEdges)[view];
  if (frame && view===2) return male?[43,71,39,94]:[40,70,35,92];
  return edge;
}

// Each family has its own silhouette. Align the pelvis rather than the
// boots with the mount's animated saddle. Kun uses the folded lotus pose.
const seats={
  tiger:{column:2,top:38,x:[-2,-1,2,1,0]},
  deer:{column:4,top:38,x:[0,-1,-1,-2,0]},
  crane:{column:5,top:40,x:[-4,-5,-5,-10,-5]},
  kun:{column:0,top:47,x:[0,-1,0,-1,0]}
};

// Rein sockets in saddle space, ordered from front to rear. The front
// neck layer covers the far strap, and the coat hides both from behind.
const reins={
  deer:[null,[2,-7,12,0],[7,-8,20,-5],[7,-8,15,-7]],
  tiger:[null,[6,1,15,6],[15,0,21,12],[17,-2,20,4]]
};

// Cut along the inner hem where a far boot would otherwise be painted
// over the animal. Coordinates are in the unmirrored 288 × 336 tile.
const hems={
  tiger:[
    [[0,248],[47,235],[78,241],[82,271],[93,275],[98,336],[0,336]],
    [[0,253],[61,242],[96,251],[118,269],[120,336],[0,336]]
  ],
  deer:[
    [[159,236],[177,232],[192,218],[222,215],[288,215],[288,336],[159,336]],
    [[173,233],[190,227],[211,217],[288,217],[288,336],[173,336]]
  ],
  crane:[
    [[196,269],[214,252],[235,250],[260,245],[288,245],[288,336],[196,336]],
    [[207,264],[221,252],[254,247],[288,247],[288,336],[207,336]]
  ]
};

function drawRein(ctx,mount,view,rank) {
  const socket=reins[mount]?.[view];
  if (!socket) return;
  const [handX,handY,x,y]=socket;
  const reach=1+rank*.09;
  const endX=x*reach,endY=y*reach;
  ctx.beginPath();
  ctx.moveTo(handX,handY);
  ctx.quadraticCurveTo((handX+endX)/2,(handY+endY)/2+5,endX,endY);
  ctx.lineCap='round';
  ctx.strokeStyle='#28192a';
  ctx.lineWidth=1.4;
  ctx.stroke();
  ctx.strokeStyle='#e2b465';
  ctx.lineWidth=.55;
  ctx.stroke();
  ctx.fillStyle='#523225';
  ctx.fillRect(endX-1,endY-1,2,2);
  ctx.fillStyle='#ffdc84';
  ctx.fillRect(endX-.5,endY-.5,1,1);
}

export function drawRobeRider(ctx,art,view,mount='crane',rank=0) {
  const {column,top,x}=seats[mount];
  drawRein(ctx,mount,view,rank);
  const left=x[view]-24;
  const seam=hems[mount];
  if (seam && view===(mount==='tiger'?3:1)) {
    ctx.beginPath();
    ctx.rect(left,-top,48,56);
    const [start,...edge]=seam[art.hem];
    ctx.moveTo(left+start[0]/6,start[1]/6-top);
    for (const [u,v] of edge) ctx.lineTo(left+u/6,v/6-top);
    ctx.closePath();
    ctx.clip('evenodd');
  }
  drawCostumeFrame(ctx,art.extra,column*288,view*336,288,336,left,-top,48,56);
}
