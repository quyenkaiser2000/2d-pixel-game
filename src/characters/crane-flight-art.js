import {craneFlightHeight,craneEscortLanding} from './crane.js';
import {craneSpriteDensity,craneSpriteFrames} from './crane-sprite-frames.js';
import {craneAtlasNames,craneMounts} from './mounts.js';
import {ellipse} from '../engine/pixels.js';

const rows = [2, 3, 1, 4, -2, -3, -1, -4];
const poses = new WeakMap();
const launch = [1, 2, 3, 4];
const flap = [5, 6, 7, 8, 9, 10];
const glide = [11, 12];
const land = [13, 14, 15, 16];
const wind = [17, 18, 19, 20, 21];
const launchStep = .082, landStep = .088;
const riderSize=64;
const riderSeat=[32,42];
const riderSkins={'nu-kiem-tu':0,'thanh-van':1,'nguyet-hoa':2,'truc-anh':3,'lam-phong':4};
const riderLean=[0,0,.04,.08,.075,.07,.06,.035,.03,.04,.05,.06,.055,.04,.025,.02,0,.07,.085,.09,.08,.07];

function windFrame(progress, reduced) {
  if (progress < .27) return wind[Math.min(2, Math.floor(progress / .09))];
  if (progress < .78) return reduced ? wind[3] : wind[3 + (Math.floor((progress - .27) * 8) % 2)];
  return land[Math.min(3, Math.floor((progress - .78) * 4 / .22))];
}

function frameFor(hero, time, reduced, evolved, moving=hero.stride>0) {
  let pose = poses.get(hero);
  if (!pose || time - pose.time > .65 || pose.mount !== hero.mounted) {
    pose = {phase:'stand', since:time, time, mount:hero.mounted};
    poses.set(hero, pose);
  }
  pose.time = time;
  if (evolved && Number.isFinite(hero.craneFlight)) {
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
    const frame = Math.floor((time - pose.since) / launchStep);
    if (frame < launch.length) return launch[frame];
    pose.phase = 'flap';
    pose.since = time;
  }
  if (pose.phase === 'flap') {
    if (moving) {
      if (reduced) return glide[0];
      const frame = Math.floor((time - pose.since) / .086) % (flap.length + glide.length);
      return frame < flap.length ? flap[frame] : glide[frame - flap.length];
    }
    pose.phase = 'land';
    pose.since = time;
  }
  if (pose.phase === 'land') {
    const frame = Math.floor((time - pose.since) / landStep);
    if (moving) {
      pose.phase = frame < 2 ? 'flap' : 'launch';
      pose.since = time;
      return frame < 2 ? flap[0] : launch[0];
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
  return craneSpriteFrames[rank][row>4?rows.length-row:row][frame];
}

function sprite(ctx,image,rect,mirror) {
  if (!rect) return;
  const [x,y,width,height,left,top]=rect;
  if (mirror) ctx.scale(-1,1);
  ctx.drawImage(image,x,y,width,height,
    left/craneSpriteDensity,top/craneSpriteDensity,width/craneSpriteDensity,height/craneSpriteDensity);
  if (mirror) ctx.scale(-1,1);
}

function snapOrigin(ctx) {
  const transform=ctx.getTransform();
  ctx.imageSmoothingEnabled=Math.hypot(transform.a,transform.b)<craneSpriteDensity;
  ctx.imageSmoothingQuality='low';
  ctx.setTransform(transform.a,transform.b,transform.c,transform.d,
    Math.round(transform.e),Math.round(transform.f));
}

const wildScale=.66;

export function drawWildCrane(ctx,art,crane,time,reduced) {
  ctx.save();
  ctx.translate(crane.x,crane.y);
  ctx.scale(wildScale,wildScale);
  snapOrigin(ctx);
  const row=Math.max(0,rows.indexOf(crane.d));
  const frame=crane.wounded?18:frameFor(crane,time,reduced,false,crane.moving)||17;
  const body=craneFrame(0,row,frame)[2];
  sprite(ctx,art,body,row>4);
  ctx.restore();

  // Pointer selection follows the last painted silhouette, including an open wing.
  const [, ,width,height,left,top]=body;
  const scale=wildScale/craneSpriteDensity;
  crane.hitBox={
    x:crane.x+(row>4?-left-width:left)*scale,y:crane.y+top*scale,
    w:width*scale,h:height*scale
  };
}

export function drawCrane(ctx, atlases, hero, time, reduced, withRider=true) {
  const row = Math.max(0, rows.indexOf(hero.direction));
  const rank=Math.max(0,craneMounts.findIndex(mount=>mount.id===hero.mounted));
  const art=atlases[craneAtlasNames[rank]];
  const frame=frameFor(hero,time,reduced,rank>0);
  const [seatX,seatY,body,foreground]=craneFrame(rank,row,frame);
  const routeLift = Number.isFinite(hero.craneFlight) ? craneFlightHeight(hero.craneFlight) : 0;
  const pose = poses.get(hero);
  pose.nameplate = -seatY + routeLift - 15;

  ctx.save();
  const shadowScale = Math.max(.56, 1 - routeLift / 140);
  ellipse(ctx, '#17273355', 0, 2, (frame === 0 ? 18 : 24) * shadowScale, 5 * shadowScale);
  ctx.translate(0,-routeLift);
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
    ctx.rotate(heading*riderLean[frame]);
    const riderArt=atlases.craneRiders;
    const riderTile=riderArt.naturalWidth/rows.length;
    const riderTransform=ctx.getTransform();
    ctx.imageSmoothingEnabled=Math.hypot(riderTransform.a,riderTransform.b)<riderTile/riderSize;
    ctx.drawImage(riderArt,row*riderTile,skin*riderTile,riderTile,riderTile,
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
  const frames=moving&&!reduced?flap:glide;
  const frame=frames[Math.floor(time*9)%frames.length];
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
