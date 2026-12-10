import {canvas,clamp} from '../engine/pixels.js';
import {convergence,fiveElements} from '../skills/five-elements.js';
import {playCombatCue} from './combat-sound.js';

const tau=Math.PI*2;
const assets=new Map();
const tinted=new Map();
const ready=image=>image?.complete && image.naturalWidth>0;
const strength=value=>clamp(value,0,1);

function sprite(name) {
  if (typeof Image==='undefined') return;
  if (!assets.has(name)) {
    const image=new Image();
    image.src=new URL(`../../assets/ui/ngu-hanh/${name}.webp`,import.meta.url).href;
    assets.set(name,image);
  }
  return assets.get(name);
}

export function loadConvergenceArt() {
  for (const name of ['bud','half','lotus','stream','shock','wisp','ring','mote']) sprite(name);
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

export function drawFiveElementsAura(g,hero,project,now,reduced) {
  if (hero.ko || hero.hp<=0) return;
  const roots=hero.meditating ? (hero.ngRoots ?? hero.player?.spiritRoots?.rootIds ?? []) : undefined;
  const count=roots?.length ?? hero.ngCount ?? 0;
  if (!count || (!roots && count===5 && hero.ngBurst)) return;
  const [x,y]=project(hero.x,hero.y);
  const time=reduced?0:now;
  g.save();
  g.translate(x,y+2);
  g.imageSmoothingEnabled=true;
  blit(g,sprite('ring'),-33,-15,66,30,.83+.13*Math.sin(time*2.6));
  for (const [index,entry] of fiveElements.entries()) {
    if (roots ? !roots.includes(entry.id) : index>=count) continue;
    const angle=time*(roots ? .7 : 2.3)+index*tau/5;
    const rx=Math.cos(angle)*26, ry=Math.sin(angle)*10;
    if (roots) {
      const rise=48+Math.sin(time*2.8+index)*11;
      g.globalCompositeOperation='lighter';
      blit(g,colored('wisp',entry.color),rx-11,ry-rise,22,rise+3,.85);
      blit(g,colored('mote',entry.color),rx-5,ry-rise-5,10,10,.57+.25*Math.cos(time*3+index));
      g.globalCompositeOperation='source-over';
    } else {
      const dot=colored('mote',entry.color);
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

export function drawConvergence(g,hero,project,now,reduced,onImpact) {
  const effect=hero.ngBurst;
  if (!effect) return;
  const elapsed=now*1000-effect.at;
  if (elapsed>=convergence.lifeMs) { hero.ngBurst=undefined; return; }
  const progress=strength(elapsed/convergence.windupMs);
  const impact=(elapsed-convergence.windupMs)/(convergence.lifeMs-convergence.windupMs);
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
    if (progress<.53) lotus(g,'bud',.64+progress,Math.min(1,progress*5));
    else {
      const open=strength((progress-.53)/.34);
      lotus(g,'bud',1.12,1-open);
      lotus(g,'half',.83+open*.21,open);
    }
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
  const reach=radius*strength(1-(1-strength(impact/.52))**2+.13);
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
  lotus(g,'lotus',.93+Math.min(1,impact*7)*.24,Math.max(0,1-impact**1.45));
  g.restore();
}
