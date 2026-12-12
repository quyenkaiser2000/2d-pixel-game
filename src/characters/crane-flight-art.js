import {craneFlightHeight,craneEscortLanding} from './crane.js';
import {craneSpriteFrames} from './crane-sprite-frames.js';
import {craneAtlasNames,craneMounts} from './mounts.js';
import {directions} from './directions.js';
import {ellipse} from '../engine/pixels.js';

const rows = [2, 3, 1, 4, -2, -3, -1, -4];
const poses = new WeakMap();
const launch = [1, 2, 3, 4];
// The final two atlas frames are angled wing sweeps between the level and full strokes.
const flap = [8,9,-2,7,-1,6,5,-1,10,-2];
const glide = [11, 12];
const land = [13, 14, 15, 16];
const wind = [17, 18, 19, 20, 21];
const standardFlight={frames:flap, step:.069, launch:.082, land:.088};
const evolutionFlight=[
  {frames:[9,-2,7,-1,5,6,-1,10,-2,8,11,12], step:.055, launch:.070, land:.084},
  {frames:[8,9,-2,7,-1,5,6,-1,10,11,12,11,12], step:.087, launch:.094, land:.100},
  {frames:[9,-2,7,-1,6,5,-1,10,-2,8,11,12,11,12,11,12], step:.073, launch:.082, land:.106},
];
const riderSize=64;
const riderSeat=[32,42];
const riderSkins={'nu-kiem-tu':0,'thanh-van':1,'nguyet-hoa':2,'truc-anh':3,'lam-phong':4};
const riderLean=[0,0,.04,.08,.075,.07,.06,.035,.03,.04,.05,.06,.055,.04,.025,.02,0,.07,.085,.09,.08,.07];
const plumeColors=['#b9f5dc','#a3f8e7'];
const effectWidth=384, effectHeight=288;
const effectFrames=[0,1,2,3,2,1];
const trailRates=[.075,.12,.095];
const formationWidths=[94,106,118];

function windFrame(progress, reduced) {
  if (progress < .27) return wind[Math.min(2, Math.floor(progress / .09))];
  if (progress < .78) return reduced ? wind[3] : wind[3 + (Math.floor((progress - .27) * 8) % 2)];
  return land[Math.min(3, Math.floor((progress - .78) * 4 / .22))];
}

function flapFrame(style, elapsed) {
  return style.frames[Math.floor(elapsed/style.step)%style.frames.length];
}

function frameFor(hero, time, reduced, rank, moving=hero.stride>0) {
  const style=evolutionFlight[rank-2]??standardFlight;
  let pose = poses.get(hero);
  if (!pose || time - pose.time > .65 || pose.mount !== hero.mounted) {
    pose = {phase:'stand', since:time, time, mount:hero.mounted};
    poses.set(hero, pose);
  }
  pose.time = time;
  if (rank>0 && Number.isFinite(hero.craneFlight)) {
    pose.phase = 'wind';
    return windFrame(Math.max(0, hero.craneFlight), reduced);
  }
  if (pose.phase === 'wind') {
    pose.phase = moving ? 'flap' : 'stand';
    pose.since = time;
  }
  if (pose.phase === 'stand' && moving) {
    pose.phase = 'launch';
    pose.since = time;
  }
  if (pose.phase === 'launch') {
    const frame = Math.floor((time - pose.since) / style.launch);
    if (frame < launch.length) return launch[frame];
    pose.phase = 'flap';
    pose.since = time;
  }
  if (pose.phase === 'flap') {
    if (moving) {
      if (reduced) return glide[0];
      return flapFrame(style,time-pose.since);
    }
    pose.phase = 'land';
    pose.since = time;
  }
  if (pose.phase === 'land') {
    const frame = Math.floor((time - pose.since) / style.land);
    if (moving) {
      pose.phase = frame < 2 ? 'flap' : 'launch';
      pose.since = time;
      return frame < 2 ? style.frames[0] : launch[0];
    }
    if (frame < land.length) return land[frame];
    pose.phase = 'stand';
  }
  return 0;
}

export function craneNameplateHeight(hero) {
  return poses.get(hero)?.nameplate ?? 31;
}

function craneFrame(rank,row,frame) {
  return craneSpriteFrames[rank][row>4?rows.length-row:row].at(frame);
}

function sprite(ctx,image,rect,mirror) {
  if (!rect) return;
  const [x,y,width,height,left,top,density]=rect;
  const transform=ctx.getTransform();
  ctx.imageSmoothingEnabled=Math.hypot(transform.a,transform.b)<density;
  ctx.imageSmoothingQuality='low';
  if (mirror) ctx.scale(-1,1);
  ctx.drawImage(image,x,y,width,height,left/density,top/density,width/density,height/density);
  if (mirror) ctx.scale(-1,1);
}

function snapOrigin(ctx) {
  const transform=ctx.getTransform();
  ctx.setTransform(transform.a,transform.b,transform.c,transform.d,
    Math.round(transform.e),Math.round(transform.f));
}

function drawCranePlumes(ctx,direction,rank,time) {
  const axis=directions[direction]??directions[2];
  ctx.save();
  ctx.fillStyle=plumeColors[rank];
  const opacity=ctx.globalAlpha;
  for (let i=0;i<5+rank;i++) {
    const progress=(time*1.18+i*.21)%1;
    const distance=17+progress*48;
    const sway=(i%2?1:-1)*(9+progress*10)+Math.sin(time*3.1+i)*3;
    const x=Math.round(-axis.x*distance+axis.lx*sway);
    const y=Math.round(-44-axis.y*distance*.55+axis.ly*sway*.52+progress*13);
    ctx.globalAlpha=opacity*Math.sin(progress*Math.PI)*(.33+rank*.03);
    ctx.fillRect(x-1,y,3,1);
    if (i%3===0) ctx.fillRect(x,y-1,1,3);
  }
  ctx.restore();
}

function effectSprite(ctx,art,row,frame,x,y,width,height) {
  const transform=ctx.getTransform();
  ctx.imageSmoothingEnabled=Math.hypot(transform.a,transform.b)<effectWidth/width;
  ctx.imageSmoothingQuality='low';
  ctx.drawImage(art,frame*effectWidth,row*effectHeight,effectWidth,effectHeight,
    x,y,width,height);
}

function drawEvolutionTrail(ctx,art,direction,rank,time,pose) {
  const axis=directions[direction]??directions[2];
  const index=rank-2;
  const step=Math.floor((time+rank*.09)/trailRates[index]);
  const width=118-22*Math.abs(axis.y);
  const mirrored=axis.x<0;
  ctx.save();
  if (pose.phase==='land') ctx.globalAlpha*=Math.max(0,1-(time-pose.since)/.4);
  ctx.translate(0,-43);
  ctx.rotate(Math.atan2(axis.y*(mirrored?-.65:.65),Math.abs(axis.x)));
  if (mirrored) ctx.scale(-1,1);
  const height=width*effectHeight/effectWidth;
  effectSprite(ctx,art,index,effectFrames[step%effectFrames.length],-width-2,-height/2,width,height);
  ctx.restore();
}

function drawCraneFormation(ctx,art,rank,pose,time,reduced) {
  const index=rank-2;
  const style=evolutionFlight[index];
  const elapsed=time-pose.since;
  const width=formationWidths[index];
  const height=width*effectHeight/effectWidth*.84;
  const step=Math.floor((time+index*.13)/.11);
  const frame=reduced?1:effectFrames[step%effectFrames.length];
  ctx.save();
  if (pose.phase==='launch') ctx.globalAlpha*=Math.min(1,.22+elapsed/(launch.length*style.launch));
  if (pose.phase==='land') ctx.globalAlpha*=Math.max(0,1-elapsed/(land.length*style.land));
  effectSprite(ctx,art,index+3,frame,-width/2,2-height/2,width,height);
  ctx.restore();
}

const wildScale=.66;

export function drawWildCrane(ctx,art,crane,time,reduced) {
  ctx.save();
  ctx.translate(crane.x,crane.y);
  ctx.scale(wildScale,wildScale);
  snapOrigin(ctx);
  const row=Math.max(0,rows.indexOf(crane.d));
  const frame=crane.wounded?18:frameFor(crane,time,reduced,0,crane.moving)||17;
  const body=craneFrame(0,row,frame)[2];
  sprite(ctx,art,body,row>4);
  ctx.restore();

  // Pointer selection follows the last painted silhouette, including an open wing.
  const [, ,width,height,left,top,density]=body;
  const scale=wildScale/density;
  crane.hitBox={
    x:crane.x+(row>4?-left-width:left)*scale,y:crane.y+top*scale,
    w:width*scale,h:height*scale
  };
}

export function drawCrane(ctx, atlases, hero, time, reduced, withRider=true) {
  const row = Math.max(0, rows.indexOf(hero.direction));
  const rank=Math.max(0,craneMounts.findIndex(mount=>mount.id===hero.mounted));
  const art=atlases[craneAtlasNames[rank]];
  const frame=frameFor(hero,time,reduced,rank);
  const [seatX,seatY,body,foreground]=craneFrame(rank,row,frame);
  const routeLift = Number.isFinite(hero.craneFlight) ? craneFlightHeight(hero.craneFlight) : 0;
  const pose = poses.get(hero);
  const elapsed=Math.max(0,time-(pose.drawnAt??time));
  const ease=frame===0 || reduced ? 1 : -Math.expm1(-20*elapsed);
  const lean=frame<0?.048:riderLean[frame];
  pose.seat=(pose.seat??seatY)+ease*(seatY-(pose.seat??seatY));
  pose.lean=(pose.lean??lean)+ease*(lean-(pose.lean??lean));
  pose.drawnAt=time;
  pose.nameplate = -pose.seat + routeLift - 15;

  ctx.save();
  const shadowScale = Math.max(.56, 1 - routeLift / 140);
  ellipse(ctx, '#17273355', 0, 2, (frame === 0 ? 18 : 24) * shadowScale, 5 * shadowScale);
  const effects=atlases.craneEffects;
  if (rank>=2 && frame!==0 && effects) {
    drawCraneFormation(ctx,effects,rank,pose,time,reduced);
  }
  ctx.translate(0,pose.seat-seatY-routeLift);
  if (frame!==0 && !reduced) {
    if (rank<2) drawCranePlumes(ctx,hero.direction,rank,time+rank*.09);
    else if (effects) drawEvolutionTrail(ctx,effects,hero.direction,rank,time,pose);
  }
  if (hero.craneRibbon && hero.stride>0 && !reduced) {
    const angle=row*Math.PI/4;
    const dx=-Math.sin(angle), dy=-Math.cos(angle)*.45;
    for (let i=1;i<=8;i++) {
      const distance=i*7+4;
      const drift=Math.sin(time*7+i*.61)*3;
      ctx.fillStyle=i%3?'#92d7dd7a':'#ffdfa0b8';
      ctx.fillRect(Math.round(dx*distance-dy*drift),Math.round(-40+dy*distance+dx*drift),i<4?3:2,1);
    }
  }
  snapOrigin(ctx);
  sprite(ctx,art,body,row>4);

  if (withRider) {
    const {player}=hero;
    const skin=riderSkins[player.skin]??(player.appearance==='female'?0:1);
    ctx.save();
    ctx.translate(seatX,seatY);
    const heading=Math.sign(row===0 || row===4?0:row<4?1:-1);
    ctx.rotate(heading*pose.lean);
    const diagonal=row===1 || row===7;
    const riderArt=diagonal?atlases.craneDiagonalRiders:atlases.craneRiders;
    const riderTile=riderArt.naturalWidth/(diagonal?2:rows.length);
    const riderColumn=diagonal?Number(row===7):row;
    const riderTransform=ctx.getTransform();
    ctx.imageSmoothingEnabled=Math.hypot(riderTransform.a,riderTransform.b)<riderTile/riderSize;
    ctx.drawImage(riderArt,riderColumn*riderTile,skin*riderTile,riderTile,riderTile,
      -riderSeat[0],-riderSeat[1],riderSize,riderSize);
    ctx.restore();
  }

  // Keep the shoulder and nearer feathers in front of the far boot.
  sprite(ctx,art,foreground,row>4);
  ctx.restore();
}

export function drawCraneCompanion(ctx,atlases,rank,direction,moving,time,reduced) {
  const art=atlases[craneAtlasNames[rank-1]];
  if (!art) return;
  const row=Math.max(0,rows.indexOf(direction));
  const style=evolutionFlight[rank-3];
  const frames=moving&&!reduced?flap:glide;
  const frame=style&&moving&&!reduced?flapFrame(style,time):frames[Math.floor(time*9)%frames.length];
  ctx.save();
  ctx.translate(Math.round(-Math.sin(row*Math.PI/4)*29+19),Math.round(17+Math.cos(row*Math.PI/4)*13));
  ellipse(ctx,'#192d374b',0,1,11,3);
  ctx.translate(0,-10);
  ctx.scale(.47,.47);
  snapOrigin(ctx);
  sprite(ctx,art,craneFrame(rank-1,row,frame)[2],row>4);
  ctx.restore();
}

export function drawCraneEscort(ctx,atlases,hero,time,reduced) {
  const escort=hero.craneEscort;
  const art=atlases.craneBody;
  if (!escort || !art) return;
  const landing=escort.step===3;
  const row=Math.max(0,rows.indexOf(hero.direction));
  const phase=Math.floor(time*9);
  const steering=row*Math.PI/4;
  for (const side of [-1,1]) {
    const lift=Number.isFinite(hero.craneFlight)?craneFlightHeight(hero.craneFlight)*.78:0;
    ctx.save();
    ctx.translate(landing?craneEscortLanding.x-hero.x+side*16:Math.round(-Math.sin(steering)*49+side*25),
      landing?craneEscortLanding.y-hero.y+side*7:Math.round(Math.cos(steering)*24+side*10-lift));
    if (landing) {
      if (escort.hp===0) { ctx.restore(); continue; }
      const hp=escort.hp??4;
      ctx.fillStyle='#213943';
      ctx.fillRect(-10,-32,20,3);
      ctx.fillStyle='#8ad4ba';
      ctx.fillRect(-9,-31,18*hp/4,1);
    }
    ctx.scale(.43,.43);
    snapOrigin(ctx);
    const frame=landing?17:reduced?glide[0]:flap[(phase+(side>0?2:0))%flap.length];
    const view=landing?(side>0?1:7):row;
    sprite(ctx,art,craneFrame(0,view,frame)[2],view>4);
    ctx.restore();
  }
}
