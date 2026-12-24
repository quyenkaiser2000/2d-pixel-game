import {activeArtifact} from '../characters/artifact-catalog.js';
import {loadArtifactArt} from './artifact-skill-fx.js';

const sprites = new Map();
const turn = Math.PI * 2;
const sealLaunches = new WeakMap();

// Map casts use the renderer clock. Tower duels already expose the active cast.
export function launchSeal(owner,startSeconds) {
  sealLaunches.set(owner,startSeconds);
}

function sealOpacity(hero,now) {
  if (hero.artifactCast?.id==='loi-an') return 0;
  const start=sealLaunches.get(hero);
  if (start===undefined) return 1;
  const age=now-start;
  if (age<.08) return Math.max(0,1-age/.08);
  return Math.max(0,Math.min(1,(age-.84)/.22));
}

function spriteFor(id) {
  if (!sprites.has(id)) {
    const image = new Image();
    image.src = new URL(`../../assets/ui/artifacts/${id}.png`, import.meta.url).href;
    sprites.set(id,image);
  }
  return sprites.get(id);
}

// The two halves straddle the sprite. Their travelling highlights meet at
// the edge of the ellipse, so a mote can vanish behind the treasure.
function ribbon(ctx, radius, tilt, phase, front, color, light) {
  const start = front ? 0 : Math.PI;
  const angle = phase % turn;
  const alpha = ctx.globalAlpha;
  ctx.save();
  ctx.rotate(tilt);
  ctx.globalAlpha = alpha * (front ? .66 : .36);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.ellipse(0,0,radius,radius*.37,0,start,start+Math.PI);
  ctx.stroke();
  ctx.lineWidth = .48;
  ctx.strokeStyle = light;
  ctx.stroke();
  if ((angle<Math.PI) === front) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#ffffdc';
    ctx.fillRect(Math.cos(angle)*radius-.75,Math.sin(angle)*radius*.37-.75,1.5,1.5);
  }
  ctx.restore();
}

function mote(ctx,id,x,y,size,color) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(size,size);
  ctx.fillStyle=color;
  ctx.beginPath();
  if (id==='thanh-lien' || id==='xich-ho-lo') {
    ctx.moveTo(-1,1);
    ctx.quadraticCurveTo(-1.2,-1.1,1,-1.5);
    ctx.quadraticCurveTo(1.4,.8,-1,1);
  } else if (id==='loi-an') {
    ctx.moveTo(1,-2); ctx.lineTo(-1.2,0); ctx.lineTo(0,.1);
    ctx.lineTo(-.7,2); ctx.lineTo(1.4,-.3); ctx.lineTo(0,-.3);
  } else if (id==='huyen-chung' || id==='nhat-nguyet') {
    ctx.arc(0,0,1,0,turn);
  } else {
    ctx.moveTo(0,-1.8); ctx.lineTo(.85,0); ctx.lineTo(0,1.8); ctx.lineTo(-.85,0);
  }
  ctx.fill();
  ctx.restore();
}

// Actor-local units, drawn behind the body and the weapon. Keep the ornament
// on a small shoulder orbit, below the nameplate and outside the head.
export function drawArtifactOrbit(ctx,hero,now,reduced,crowded) {
  if (hero.ko || hero.hp<=0 || hero.mounted || !hero.player.equipment?.artifacts?.active) return;
  const treasure=activeArtifact(hero.player.equipment);
  if (!treasure) return;
  const {id,level,color,light}=treasure;
  loadArtifactArt(id);
  const opacity=id==='loi-an' && !reduced ? sealOpacity(hero,now) : 1;
  if (!opacity) return;
  const sprite=spriteFor(id);
  if (!sprite.naturalWidth) return;
  const animated=!reduced && !crowded;
  const phase=animated ? now*1.75 + (hero.name?.length ?? 0)*.47 + level*.29 : .72;
  const radius=hero.talismanStance ? 34 : 24;
  const x=radius+2*Math.cos(phase*.66);
  const y=(hero.meditating ? -22 : -28)+1.75*Math.sin(phase);
  const size=crowded ? 14 : 15+level;
  const alpha=ctx.globalAlpha*opacity;
  ctx.save();
  ctx.globalAlpha=alpha;
  ctx.translate(x,y);
  ctx.imageSmoothingEnabled=false;
  if (!crowded) {
    const glow=ctx.createRadialGradient(0,0,1,0,0,size*.84);
    glow.addColorStop(0,light);
    glow.addColorStop(.55,color);
    glow.addColorStop(1,'transparent');
    ctx.globalAlpha=alpha*(.26+.036*level+.06*Math.sin(phase*1.8));
    ctx.fillStyle=glow;
    ctx.fillRect(-size,-size,size*2,size*2);
    ctx.globalAlpha=alpha;
    ribbon(ctx,size*.61,-.25,phase,false,color,light);
    if (level>=4) ribbon(ctx,size*.69,.38,phase*.71+Math.PI,false,color,'#ffdb89');
  }
  ctx.drawImage(sprite,-size/2,-size/2,size,size);
  if (!crowded) {
    ribbon(ctx,size*.61,-.25,phase,true,color,light);
    if (level>=4) ribbon(ctx,size*.69,.38,phase*.71+Math.PI,true,color,'#ffdb89');
    const count=animated ? 1+level : 1;
    for(let i=0;i<count;i++) {
      const age=animated ? (phase*.33+i/count)%1 : .6;
      const side=i%2 ? -1 : 1;
      ctx.globalAlpha=alpha*Math.sin(age*Math.PI);
      mote(ctx,id,side*(size*.46+2*Math.cos(phase+i)),12-age*23,
        .65+age*.68,i%3===2?'#ffdf92':light);
    }
  }
  ctx.restore();
}
