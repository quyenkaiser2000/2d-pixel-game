import {graphics} from '../../engine/graphics.js';
import {clamp} from '../../engine/pixels.js';
import {huntSpecies} from '../regional-hunts.js';
import {diamond,outline,TAU,wash} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {fieldNode} from '../tong-mon/terrain-field.js';
import {surfaceHeightAt,project} from './elevation.js';
import {shine} from './fire-art.js';

const {sin,cos,PI}=Math;
const unit=f=>clamp(f,0,1);
const dust=smallSprite(56,18,20,g=>{
  wash(g,0,0,27,17,'#271628a3');wash(g,0,2,22,9,'#cf796384');
},{density:1});

// Interpolate network age only within the observed phase. Local artwork
// cannot predict the impact or extend an attack beyond its server window.
export function attackClock(){
  const active=new Map();
  return (mobs,now)=>{
    const visible=[];
    for(const m of mobs){
      const a=m.attack;
      if(!m.hp||!a||!(m.phase==='windup'||m.phase==='recovery'))continue;
      const species=huntSpecies.get(m.species),skill=species?.attacks[a.index];
      if(!skill||species.area!=='xich-diem')continue;
      const windup=m.phase==='windup';
      const duration=a.duration??(windup?skill.windup:skill.recovery);
      const elapsed=clamp(duration-a.remaining,0,duration);
      let hit=active.get(m.id);
      if(!hit||hit.windup!==windup||hit.index!==a.index||hit.species!==species||elapsed<hit.packet){
        const angle=Math.atan2(m.dy||0,m.dx||0);
        // Một chiêu có thể đánh nhiều vùng cùng lúc, mỗi vùng có vết nứt riêng.
        const zones=(a.zones??[a]).map(({x,y,dx=cos(angle),dy=sin(angle)},i)=>({x,y,dx,dy,seed:a.index+i*9}));
        hit={skill,species,windup,index:a.index,zones,start:now-elapsed};
        active.set(m.id,hit);
      }
      hit.packet=elapsed;hit.last=now;
      const age=Math.min(duration,elapsed+110,Math.max(elapsed,now-hit.start));
      hit.f=windup?unit(age/duration):unit(age/(skill.linger??(species.elite?580:330)));
      if(windup||hit.f<1)for(const zone of hit.zones)visible.push({...hit,...zone});
    }
    for(const [id,hit] of active)if(hit.last!==now)active.delete(id);
    return visible;
  };
}

// Every inlay and impact is measured in the monster's attack coordinates,
// then individually projected. On steps even the centreline bends.
export function strikePoint(hit,f,v,z=0){
  const {x,y,dx,dy,skill}=hit;
  if(skill.shape==='circle'){
    const inner=skill.inner??0,r=inner+(skill.reach-inner)*f;
    return project(x+r*cos(v),y+r*sin(v),z);
  }
  const u=skill.reach*f,w=skill.width*v;
  return project(x+u*dx-w*dy,y+u*dy+w*dx,z);
}

function shatter(g,hit,ring,t){
  const {f,skill,windup,species}=hit;
  const large=species.rank==='boss',burn=!!skill.linger;
  const burst=windup?0:unit(f*(burn?4:1));
  const spread=windup?f*.36:.36+.63*(1-(1-burst)**3);
  const fade=windup?.63*f*f:Math.min(1,(1-f)*(burn?5:1.55));
  const bands=ring?(large?10:7):large?5:3;
  const glow=windup?'#ee8332':burn?'#ff611c':'#ffaa45';
  for(let j=0;j<bands;j++){
    const side=ring?(j+.6*fieldNode(j,hit.seed,32))*TAU/bands+.37:(j/(bands-1)-.5)*1.54;
    const reach=spread*(.57+fieldNode(j,hit.seed,76)*.41);
    const points=[];
    for(let k=0;k<=8;k++){
      const n=fieldNode(j,k,363)-.5;
      const v=side+(ring?.27:.34)*n;
      const r=.026+(.975*reach)*(k+(k%2?n*.98:0))/8;
      points.push(strikePoint(hit,r,v));
    }
    g.globalAlpha=fade;
    outline(g,points,'#200f21',large?5.3:3,false);
    outline(g,points,glow,large?2.35:1.25,false);
    outline(g,points.slice(0,5),'#fff199',1,false);
    if(large&&ring){
      const arm=side+(j%2?.25:-.25);
      const fork=[points[4],strikePoint(hit,reach*.65,arm),strikePoint(hit,reach*.82,arm+.08)];
      outline(g,fork,'#38152a',2.9,false);outline(g,fork,glow,1.26,false);
      if(graphics.light)shine(g,...points[4],21,14,.64);
    }
    if(windup)continue;
    const [x,y]=points[8];
    if(burn){
      g.globalAlpha=fade*(.55+.33*sin(t*8+j));
      shine(g,x,y-4,24,25,.9);
      const h=7+5*sin(j+t*6);
      diamond(g,x,y-h,2,h,'#ff8826');
      diamond(g,x,y-h*.5,1.2,h*.54,'#ffe9a9');
    }
    if(burst>=1||!graphics.particles)continue;
    g.globalAlpha=(1-burst)*.68;
    dust(g,x,y-burst*15);
    const height=burst*(1-burst)*(large?180:89);
    const [u,v]=strikePoint(hit,Math.min(.99,reach+burst*.12),side,height*(.56+fieldNode(j,7,879)));
    g.globalAlpha=sin(PI*burst);
    diamond(g,u,v,3,4.5,'#290e1f');
    diamond(g,u-.7,v-1.2,2.2,2.4,'#ffb962');
  }
  if(!windup&&burst<1){
    g.globalAlpha=sin(PI*burst)*.87;
    const path=[];
    for(let j=0;j<=48;j++){
      const ripple=ring?.945+.055*cos(7*j*TAU/48):1;
      path.push(strikePoint(hit,spread*ripple,ring?j*TAU/48:j/24-1));
    }
    outline(g,path,'#ff6118',4.4,false);
    outline(g,path,'#ffef95',1.7,false);
  }
}

// Shallow streaks in the direction of a charge, or an outward scatter
// for the armoured beetle. They dry out before the next telegraph.
function smallStrike(g,hit,ring){
  const {f}=hit;
  if(hit.windup||!graphics.particles)return;
  const scorpion=hit.species.skin==='xich-hat';
  g.globalAlpha=(1-f)**1.5;
  for(let j=0;j<8*graphics.particles/100;j++){
    const v=ring?j*TAU/8:(fieldNode(7,j,841)-.5)*1.8;
    const r=(1-(1-f)**3)*(.55+fieldNode(j,53,40)*.44);
    const [x,y]=strikePoint(hit,r,v,14*f*(1-f));
    const [u,w]=strikePoint(hit,r*.79,v);
    outline(g,[[u,w],[x,y]],scorpion?'#ff6970':'#ffaf46',1.5,false);
    diamond(g,x,y,1.65,1.4,'#ffe6a4');
  }
}

export function drawImpacts(g,b,t,hits){
  if(!hits.length)return;
  g.save();
  for(const hit of hits){
    const {skill,x,y,species}=hit,r=skill.reach+60;
    const v=y-surfaceHeightAt(x,y);
    if(x+r<b.x||x-r>b.x+b.width||v+r+165<b.y||v-r-165>b.y+b.height)continue;
    const ring=skill.shape==='circle';
    if(species.elite)shatter(g,hit,ring,t);
    else smallStrike(g,hit,ring);
  }
  g.restore();
}
