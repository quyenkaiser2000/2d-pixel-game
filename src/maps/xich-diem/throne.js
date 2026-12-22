import {clamp,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {diamond,outline,wash,TAU} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {throne,falls} from './layout.js';
import {terraces,sealPitch} from './court-plan.js';
import {project} from './elevation.js';
import {shine} from './fire-art.js';

const {sin,cos,PI}=Math;
const unit=x=>clamp(x,0,1);
const ramp=x=>{const f=unit(x);return f*f*(3-2*f);};
const court=terraces.find(d=>d.seal==='crown');
const [cx,cy]=project(...throne);
const outlets=falls.filter(([,y])=>y<throne[1]).map(([x,y,h])=>project(x,y,-h));
const crownLinks=Array.from({length:8},(_,i)=>{
  const a=(i-2)*TAU/8;
  return {u:cos(a),v:sin(a),delay:Math.min(i,8-i)*.195};
});

// Gate and hall are a walk apart. Only arm the approach sequence for a
// witnessed unlock. An admin warp or a reconnect starts in the live scene.
export function chamberClock(){
  let armed=false,wasLocked=false,start,prev;
  return (room,hero,ritual,now,reduced,boss)=>{
    if(!room||!ritual.open||reduced||ritual.cleared){
      start=undefined;armed=false;
    }else if(wasLocked)armed=true;
    wasLocked=!!room&&!room.open&&!reduced;
    const fighting=boss&&(boss.phase==='windup'||boss.phase==='recovery'||boss.hp<boss.maxHp);
    if(armed&&(fighting||hero&&hero.y<=1145&&Math.abs(hero.x-throne[0])<450)){
      armed=false;
      start=now;
    }
    const age=armed?0:start===undefined?Infinity:Math.max(0,(now-start)/1000);
    let charge=0;
    const attack=boss?.attack;
    if(fighting&&attack?.duration>0&&!reduced&&!ritual.cleared&&ritual.open){
      const f=unit(1-attack.remaining/attack.duration);
      charge=boss.phase==='windup'?f*f:1-ramp(f*3);
    }
    // Room packets step at a lower cadence than the renderer. Ease only
    // the decorative response, never the telegraph or collision.
    const dt=prev?Math.max(0,now-prev.now):0;
    if(prev&&dt<180&&!reduced&&ritual.open&&!ritual.cleared)
      charge=prev.charge+(charge-prev.charge)*-Math.expm1(-dt/70);
    prev={charge,now};
    const cooling=1-ramp(ritual.after/1680);
    const power=!ritual.open?0:ritual.cleared?cooling:ramp(age/.66);
    const flash=age<2.36?sin(PI*unit((age-.32)/2.04))**2:0;
    return {age,power,charge,flash,heat:unit(.56*power+flash*.6+charge*.43)};
  };
}

const plume=smallSprite(158,76,53,g=>{
  const random=randomFrom(6439);
  for(let i=0;i<28;i++){
    const x=random()*84-42,y=random()*53-35;
    wash(g,x,y,19+random()*18,13+random()*11,i%3?'#130f24ad':'#56274c87');
  }
  wash(g,1,18,50,24,'#ee413982');
},{density:1});
const reflection=smallSprite(292,118,112,g=>{
  wash(g,0,0,144,106,'#ff380c9f');
  wash(g,0,0,72,45,'#ff9d3880');
},{density:1});
const flare=smallSprite(134,238,46,g=>{
  wash(g,0,-97,64,140,'#ff3d0769');
  wash(g,0,-93,26,127,'#ff9c2862');
  wash(g,0,0,64,27,'#ffd65e79');
},{density:1});

// Pools and mist sit below the plinth. Their sources are the actual falling
// lips and their first contact with the melt, rather than screen positions.
export function vents(g,b,t,reduced,hall){
  if(!hall.heat||(!graphics.light&&!graphics.mist))return;
  for(const [x,y] of outlets){
    if(x+220<b.x||x-220>b.x+b.width||y+200<b.y||y-318>b.y+b.height)continue;
    g.save();g.translate(x,y);
    const s=x<cx?-1:1;
    if(graphics.light){
      g.save();g.globalCompositeOperation='lighter';
      g.globalAlpha=hall.heat*(reduced?.59:.6+.08*cos(t*2.3+s));
      reflection(g,s*7,39);flare(g,0,0);
      g.restore();
    }
    if(graphics.mist&&!reduced){
      for(let i=0;i<9;i++){
        const seed=i*2.362+s,f=(t*(.18+.038*sin(seed))+i*.618+2+s*.12)%1;
        const u=s*(55+19*sin(seed)+46*f)+18*sin(f*4+seed);
        const v=69+49*cos(i*7)-f*(177+54*sin(i*9));
        g.globalAlpha=hall.heat*sin(f*PI)*.62;
        plume(g,u,v);
      }
    }
    g.restore();
  }
}

// Project a pair of moving pulses down the four engraved claw ridges.
// The eight sockets light in pairs, from the idol towards the south stair.
export function crownPulse(g,b,t,reduced,hall){
  if(!hall.power||!graphics.light||cx+court.w<b.x||cx-court.w>b.x+b.width||
     cy+court.h<b.y||cy-court.h>b.y+b.height)return;
  const {age,power,charge,flash}=hall;
  g.save();g.translate(cx,cy);g.globalCompositeOperation='lighter';
  g.scale(court.r/100,court.r*sealPitch/100);
  for(const {u,v,delay} of crownLinks){
    const phase=age-delay-.34;
    const pulse=phase<.68?sin(PI*unit(phase/.68))**2:0;
    g.globalAlpha=power*ramp(phase/.35)*(.32+.28*charge+.4*pulse);
    shine(g,90*u,90*v,17,22,.82);
    diamond(g,90*u,90*v,3,2.7,'#ffb549');
    if(pulse>.01){
      g.globalAlpha=pulse;
      const r=91-52*ramp(phase/.68);
      shine(g,r*u,r*v,13,18,.9);
      diamond(g,r*u,r*v,1.6,2.8,'#fff5bd');
    }
  }
  g.globalAlpha=power*(.15+.42*flash+.36*charge);
  for(let i=0;i<4;i++){
    g.rotate(PI/2);
    outline(g,[[36,-42],[54,-23],[57,-4],[52,-16],[52,7]],'#ffae3e',1.16,false);
    shine(g,49,-25,12,15,.95);
  }
  g.restore();
  if(reduced||!graphics.particles)return;
  // Sparks lift from the joints along the sidestones. Keep the combat
  // footprint clear and leave the inner ring for attack indicators.
  g.save();g.translate(cx,cy);
  const strength=power*(.45+.32*flash+.23*charge);
  for(const side of [-1,1])for(let i=0;i<19*graphics.particles/100;i++){
    const seed=i*3.682+side,f=(t*(.32+.09*cos(seed))+i*.764+side*.14+1)%1;
    const x=side*(282+71*sin(seed*8)+15*sin(4*f+seed));
    const y=sin(i*11)*18-(84+39*sin(seed*2))*f;
    g.globalAlpha=strength*sin(PI*f);
    diamond(g,x,y,1.3,3.1,'#ffd382');
    if(i%5===0)shine(g,x,y,14,16,.55);
  }
  g.restore();
}
