import {canvas,clamp} from '../engine/pixels.js';
import {convergence,fiveElements} from '../skills/five-elements.js';
import {playCombatCue} from './combat-sound.js';
import {drawSpiritSmoke,spiritSmokeTiles,spiritSmokeUrl} from './spirit-smoke.js';

const tau=Math.PI*2;
const assets=new Map();
const tinted=new Map();
const ready=image=>image?.complete && image.naturalWidth>0;
const strength=value=>clamp(value,0,1);

function sprite(name) {
  if (typeof Image==='undefined') return;
  if (!assets.has(name)) {
    const image=new Image();
    image.src=name==='spirit-smoke'?spiritSmokeUrl:new URL(`../../assets/ui/ngu-hanh/${name}.webp`,import.meta.url).href;
    assets.set(name,image);
  }
  return assets.get(name);
}

export function loadConvergenceArt() {
  for (const name of ['bud','half','lotus','stream','shock','spirit-smoke','ring','mote']) sprite(name);
}

function colored(name,color) {
  const key=name+color;
  if (tinted.has(key)) return tinted.get(key);
  const source=sprite(name);
  if (!ready(source)) return;
  const image=canvas(source.naturalWidth,source.naturalHeight), g=image.getContext('2d');
  g.drawImage(source,0,0);
  g.globalCompositeOperation='multiply';
  g.fillStyle=color;
  g.fillRect(0,0,image.width,image.height);
  g.globalCompositeOperation='destination-in';
  g.drawImage(source,0,0);
  tinted.set(key,image);
  return image;
}

function blit(g,image,x,y,w,h,opacity=1) {
  if (!image || (image instanceof Image && !ready(image))) return;
  g.globalAlpha=strength(opacity);
  g.drawImage(image,x,y,w,h);
}

export function syncFiveElements(hero,snapshot,now) {
  hero.ngCount=snapshot?.ng ?? 0;
  const burst=snapshot?.ngBurst;
  if (burst && burst[2]!==hero.ngBurstId) {
    hero.ngBurstId=burst[2];
    hero.ngBurst={x:burst[0],y:burst[1],at:now-burst[3]};
  }
}

// Convert remaining times from the simulation into local HUD deadlines once
// per snapshot. The world and the tower can both render a frame many times.
export function syncPlayerElements(hero,snapshot,now) {
  if (!hero.ngCount && (snapshot?.ng || (snapshot?.ngBurst && snapshot.ngBurst[2]!==hero.ngBurstId))) loadConvergenceArt();
  syncFiveElements(hero,snapshot,now);
  if (hero.ngTimerSnapshot===snapshot) return;
  hero.ngTimerSnapshot=snapshot;
  hero.ngCooldownUntil=now+(snapshot?.ngCooldown ?? 0);
  hero.ngEffectUntil=snapshot?.ngEffects?.map(ms=>now+ms);
}

const meditationOrbits=[
  {height:20,radius:24},
  {height:15,radius:28},
  {height:11,radius:30},
  {height:7,radius:31},
  {height:3,radius:28}
];

export function drawFiveElementsAura(g,hero,project,now,reduced,front=false) {
  if (hero.ko || hero.hp<=0) return;
  const roots=hero.meditating ? (hero.ngRoots ?? hero.player?.spiritRoots?.rootIds ?? []) : undefined;
  const count=roots?.length ?? hero.ngCount ?? 0;
  if (!count || (!roots && (front || count===5 && hero.ngBurst))) return;
  const [x,y]=project(hero.x,hero.y);
  const time=reduced?0:now;
  g.save();
  g.translate(x,y+2);
  g.imageSmoothingEnabled=true;
  if (!front) blit(g,sprite('ring'),-33,-15,66,30,.83+.13*Math.sin(time*2.6));
  if (roots) {
    const smoke=sprite('spirit-smoke');
    for (const [index,{id}] of fiveElements.entries()) {
      if (!roots.includes(id)) continue;
      const {height,radius}=meditationOrbits[index];
      const angle=.58+time*(1.12+index*.015)+index*tau/5;
      g.save();
      g.translate(0,-height);
      g.beginPath();
      g.rect(-radius,front?0:-radius,radius*2,radius);
      g.clip();
      drawSpiritSmoke(g,smoke,spiritSmokeTiles[id],radius,.41,angle,front ? .82 : .64);
      g.restore();
    }
  } else {
    for (let index=0;index<Math.min(count,fiveElements.length);index++) {
      const angle=time*2.3+index*tau/5;
      const rx=Math.cos(angle)*26, ry=Math.sin(angle)*10;
      const dot=colored('mote',fiveElements[index].color);
      blit(g,dot,rx-6,ry-6,12,12);
      if (!reduced) {
        const a=angle-.24;
        blit(g,dot,Math.cos(a)*26-4,Math.sin(a)*10-4,8,8,.45);
      }
    }
  }
  g.restore();
}

function lotus(g,name,scale,opacity=1) {
  const sizes={bud:[40,42],half:[82,65],lotus:[150,99]};
  const [w,h]=sizes[name].map(value=>value*scale);
  blit(g,sprite(name),-w/2,-h*.78,w,h,opacity);
}

function easeBloom(t) {
  const u=strength(t);
  return u*u*(3-2*u);
}

export function drawConvergence(g,hero,project,now,reduced,onImpact) {
  const effect=hero.ngBurst;
  if (!effect) return;
  const elapsed=now*1000-effect.at;
  if (elapsed>=convergence.lifeMs) { hero.ngBurst=undefined; return; }
  const progress=strength(elapsed/convergence.windupMs);
  const impact=(elapsed-convergence.windupMs)/(convergence.lifeMs-convergence.windupMs);
  const bloom=easeBloom((progress-.55)/.45);
  const [x,y]=project(effect.x,effect.y);
  const radius=convergence.radius;
  g.save();
  g.translate(x,y);
  g.imageSmoothingEnabled=true;
  if (impact<0) {
    blit(g,sprite('ring'),-radius,-radius,radius*2,radius*2,.20+.24*progress);
    for (const [index,entry] of fiveElements.entries()) {
      const angle=index*tau/5+progress*1.5, reach=65*(1-progress);
      const xx=Math.cos(angle)*reach, yy=Math.sin(angle)*reach*.59;
      blit(g,colored('mote',entry.color),xx-9,yy-9,18,18,.8);
    }
    const open=easeBloom((progress-.18)/.46);
    lotus(g,'bud',.68+progress*.55,(1-open)*easeBloom(progress/.17));
    lotus(g,'half',.64+progress*.56,open*(1-bloom));
    lotus(g,'lotus',.72+bloom*.59,bloom);
    g.restore();
    return;
  }

  if (!effect.played) {
    effect.played=true;
    if (onImpact) {
      playCombatCue('convergence');
      onImpact();
    }
  }
  const reach=radius*strength(1-(1-strength(impact/.52))**2);
  const fade=1-impact, flash=Math.max(0,1-impact*7);
  blit(g,sprite('shock'),-reach,-reach,reach*2,reach*2,fade*.84);
  g.globalCompositeOperation='lighter';
  for (const [index,entry] of fiveElements.entries()) {
    const angle=index*tau/5-.6, width=(reduced?25:62)*(.23+fade*.77);
    g.save();
    g.rotate(angle);
    blit(g,colored('stream',entry.color),reach*.035,-width/2,reach*.97,width,Math.min(1,fade*1.37));
    if (!reduced) {
      const mote=colored('mote',entry.color);
      blit(g,mote,reach*.53,-width*.43,12,12,fade*.79);
      blit(g,mote,reach*.8,width*.25,10,10,fade*.72);
    }
    g.restore();
  }
  if (!reduced) blit(g,sprite('mote'),-36,-38,72,72,flash*.74);
  g.globalCompositeOperation='source-over';
  lotus(g,'lotus',1.31+.21*easeBloom(impact/.25),1-easeBloom((impact-.23)/.77));
  g.restore();
}
