import {ellipse} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {wash} from '../tong-mon/inlay-art.js';
import {cell,LAVA,sealLamps} from './layout.js';
import {sealTiming} from './fire-art.js';
import {heatPulse} from './lava-flow.js';

// An elliptical neighbourhood in plan space. Bilinear samples prevent a
// bright rim from blinking on and off as feet cross a navigation cell.
const probes=[];
for(let i=0;i<12;i++){
  const u=Math.cos(i*Math.PI/6),v=Math.sin(i*Math.PI/6);
  for(const [r,k] of [[38,.084],[84,.065],[138,.032]]){
    probes.push({x:u*r,y:v*r*.72,u,v,k});
  }
}
function hot(at,x,y){
  const a=Math.floor(x/cell)*cell,b=Math.floor(y/cell)*cell;
  const u=(x-a)/cell,v=(y-b)/cell;
  return (1-v)*((1-u)*(at(a,b)===LAVA)+u*(at(a+cell,b)===LAVA))+
    v*((1-u)*(at(a,b+cell)===LAVA)+u*(at(a+cell,b+cell)===LAVA));
}
export function reflectedHeat(at,x,y){
  let dx=0,dy=0,power=0;
  for(const p of probes){
    const amount=hot(at,x+p.x,y+p.y)*p.k;
    dx+=p.u*amount;dy+=p.v*amount;power+=amount;
  }
  if(power<.004)return null;
  // On a narrow crossing, opposing sources cancel the directed shadow
  // while the diffuse red reflection remains on both sides.
  return {dx,dy,power:Math.min(1,power)};
}

const reflection=smallSprite(84,20,20,g=>{
  wash(g,0,0,41,18,'#ff6117af');
  wash(g,0,0,22,8,'#ffba4b9a');
},{density:1});
const shade=smallSprite(58,12,12,g=>{
  wash(g,0,0,28,11,'#100919da');
  ellipse(g,'#11091669',0,0,17,4.8);
},{density:1});
const bounce=smallSprite(44,36,7,g=>{
  wash(g,0,-13,21,22,'#ff4814a0');
  wash(g,0,-7,11,12,'#ffac43a1');
},{density:2});

// A wick, a crystal and a wall of lava are different light sources. Their
// projected contributions can cancel a directional shadow, but not the glow.
export function nearbyLights(props,bounds,t,reduced,ritual){
  const visible=[];
  if(!graphics.light)return visible;
  for(const p of props){
    if(p.x<bounds.x-182||p.x>bounds.x+bounds.width+182||
       p.y<bounds.y-135||p.y>bounds.y+bounds.height+135)continue;
    const flame=p.kind==='brazier',sealed=flame&&p.planY===sealLamps.y;
    const power=sealed?Math.max(0,1-ritual.age/sealTiming.extinguish):1;
    if(!power)continue;
    const pulse=reduced?1:.92+.055*Math.sin(t*4.7+p.x)+.025*Math.sin(t*8+p.y);
    visible.push({x:p.x,y:p.y,r:flame?169:124,energy:power*pulse*(flame?.88:.48)});
  }
  return visible;
}

export function incidentLight(at,x,y,planY,sources){
  let heat=reflectedHeat(at,x,planY);
  for(const source of sources){
    const u=source.x-x,v=(source.y-y)/.71;
    const d=u*u+v*v;
    if(d>=source.r*source.r)continue;
    const amount=source.energy*(1-d/(source.r*source.r))**2;
    const weight=amount/Math.sqrt(24*24+d);
    heat??={dx:0,dy:0,power:0};
    heat.dx+=u*weight;heat.dy+=v*weight;
    heat.power=Math.min(1,heat.power+amount);
  }
  return heat;
}

export function drawWarmActor(g,layer,t,reduced,at,sources=[]){
  if(!graphics.light||layer.x===undefined)return layer.draw();
  const {x,y,planY}=layer;
  const heat=incidentLight(at,x,y,planY,sources);
  if(!heat)return layer.draw();
  const {dx,dy,power}=heat;
  const pulse=reduced||!graphics.water?.5:heatPulse(x+dx*68,planY+dy*55,t);
  const energy=power*(.69+.31*pulse);
  g.save();
  if(graphics.shadows){
    g.globalAlpha*=Math.min(1,Math.hypot(dx,dy)*.94);
    shade(g,x-14*dx,y-8*dy);
  }
  g.globalAlpha=.46*energy;
  g.globalCompositeOperation='lighter';
  reflection(g,x+dx*19,y+dy*9);
  g.restore();
  layer.draw();
  // Keep glints below the waist, well clear of names and health bars.
  g.save();
  g.globalCompositeOperation='lighter';
  g.globalAlpha*=.43*energy;
  bounce(g,x+11*dx,y+3*dy);
  g.restore();
}
