import {clamp,ellipse,polygon} from '../../engine/pixels.js';
import {arc,diamond,outline,TAU,wash} from '../tong-mon/inlay-art.js';
import {jewel,mirrored,etch,scroll} from '../tong-mon/seal-stone-art.js';
import {carve,course,ink,line,bronze,schist,marble,plinth,jade,gold,pearl,prism,shape,star,tint} from './halls-stone.js';
import {iceGates,iceCrystal,projectY,bridgeInfo,bridgeOffset,bridgeStation} from './layout.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {graphics} from '../../engine/graphics.js';
import {loop,spur,halfGauge,railHeight} from './mine-track.js';
import {drawCrystalVeil,drawVeilPost} from './crystal-veil.js';
import {paving} from './ice-paving.js';
import {bays} from './ground-bridge.js';

export function seal(tone,r,ry) {
  return carve(2*r+24,ry+16,ry+16,g=>{
    ellipse(g,'#10325a66',0,0,r,ry);
    for(const [k,w,c] of [[1,6,ink],[1,2,tone],[.972,1,gold],[.83,3,ink],[.83,1,tone],[.72,1,tone],[.38,2,tone],[.23,1,gold]]) {
      arc(g,0,0,k*r,k*ry,0,TAU,c,w);
    }
    for(let i=0;i<72;i++){
      const angle=i*TAU/72;
      const at=(u,offset=0)=>[r*u*Math.cos(angle+offset),ry*u*Math.sin(angle+offset)];
      if(i%6===0) {
        const p=[at(.38),at(.54,-.108),at(.8),at(.54,.108)];
        shape(g,p,'#27517a9b');outline(g,p,tone,1.2);
        line(g,[at(.43),at(.57,-.036),at(.7)],pearl);
        jewel(g,...at(.91),r*.041,ry*.048,tone);
      }else{
        line(g,[at(.85),at(i%3===0?.956:.91)],i%3===0?tone:gold,1.4);
      }
    }
    g.save();g.scale(1,ry/r);star(g,0,0,r*.33,tone);g.restore();
  },r<=130?2:1);
}

function spire(g) {
  plinth(g,34);
  course(g,20,28,33,marble);
  course(g,17,33,37,bronze);
  course(g,15,37,95,schist);
  mirrored(g,()=>{
    etch(g,[[2,-38],[5,-40],[5,-79],[2,-84]]);
    etch(g,[[7,-43],[10,-47],[10,-73]]);
  });
  jewel(g,0,-60,6,14,jade);
  course(g,18,90,93,bronze);
  course(g,23,93,99,marble);
  course(g,21,99,104,schist);
  course(g,17,104,106,bronze);
  mirrored(g,()=>{
    const support=[[0,-100],[23,-115],[31,-140],[16,-123],[3,-117]];
    shape(g,support,schist[0]);etch(g,support);
    scroll(g,20,-114,.67);
    line(g,[[12,-113],[21,-117],[26,-130]],pearl,1);
  });
  jewel(g,0,-106,6,9,jade);
}
const obelisk=carve(114,177,24,spire);
// The frozen surface scatters light. Fade the inverted spire before the
// lake rim and keep its contact shadow directly under the stone plinth.
export const spireReflection=carve(172,48,148,g=>{
  g.save();
  g.translate(0,14);
  g.scale(1.2,-.74);
  obelisk(g,0,0);
  prism(g,0,-135,12,27,.2);
  g.restore();
  g.globalCompositeOperation='destination-in';
  g.fillStyle=tint(g,0,4,0,134,'#fff8','#fff4','#fff2','#fff0');
  g.fillRect(-86,-48,172,196);
  g.globalCompositeOperation='source-over';
  wash(g,0,113,32,19,'#76fbff2d');
  wash(g,12,9,70,32,'#051e38dc');
  arc(g,0,1,47,23,.15,2.66,'#9ce4fc77',1.3);
});
export function obeliskAt(g,t,tone,charge=1,scale=1) {
  g.save();g.scale(scale,scale);
  wash(g,4,4,56,22,'#041530dd');
  obelisk(g,0,0);
  const y=-135+Math.sin(t*1.83)*3;
  wash(g,0,y,47,57,tone+'6c');
  prism(g,0,y,12,27,t,tone!==jade);
  g.globalCompositeOperation='lighter';
  g.globalAlpha*=charge;
  wash(g,0,y,32,35,tone+'68');
  wash(g,0,-57,16,55,tone+'8d');
  g.restore();
}

export function makeMineGate(prop) {
  const {x,y}=iceGates.mine;
  let opening;
  const posts=[-1,1].map(s=>prop(x+s*220,y,114,184,(g,env)=>drawVeilPost(g,env,s)));
  const door=prop(x,y,464,164,(g,env)=>{
    if(!env.progress?.crystal){opening=undefined;drawCrystalVeil(g,env,0);return;}
    if(env.reduced||!Number.isFinite(env.mineOpening))return;
    // The altar is a full screen away. After the lock breaks, the remaining
    // wisps retreat from the banks once they are actually in the viewport.
    if(opening===undefined&&projectY(x,y)>env.bounds.top+84){
      opening=env.time-Math.min(.56,env.mineOpening);
    }
    const elapsed=opening===undefined?Math.min(.56,env.mineOpening):env.time-opening;
    if(elapsed<1.65)drawCrystalVeil(g,env,elapsed);
  });
  return [door,...posts];
}

// The same bay count as the floor renderer. Each gem lights just ahead of
// the player's feet, then fades as the party moves on to the next slab.
const {ax,ay,bx,by}=bridgeInfo;
const deckLength=Math.hypot(bx-ax,by-ay);
const gems=Array.from({length:bays},(_,i)=>{
  const u=(i+.5)/bays;
  const x=ax+(bx-ax)*u,y=ay+(by-ay)*u;
  return {x,y:projectY(x,y),s:u*deckLength};
});
function illuminateBridge(g,hero,t) {
  if(!hero||hero.y<by-160||hero.y>ay+160||Math.abs(bridgeOffset(hero.x,hero.y))>168)return;
  const current=bridgeStation(hero.x,hero.y);
  g.save();
  g.globalCompositeOperation='lighter';
  for(const {x,y,s} of gems){
    const u=1-Math.abs(s-current-31)/190;
    if(u<=0)continue;
    g.globalAlpha=u*(.74+.12*Math.sin(t*3.6));
    wash(g,x,y,53,41,'#33b6ffbd');
    diamond(g,x,y,3,8,'#b8ffff');
    diamond(g,x,y,8,3,'#dfffff');
  }
  g.restore();
}

// Phase is measured along the track, not by sample index. Six pulses
// fit the full circuit; the siding picks up the same phase at the switch.
const period=loop.at(-1).d/6;
const reflection=smallSprite(40,12,12,g=>wash(g,0,0,17,9,'#7cdfff99'),{density:1});
const channels=[loop,spur].map(track=>track.filter((_,i)=>i%3===0||i===track.length-1).map(p=>({
  d:p.d,fade:track===spur?clamp((p.d-80)/96,0,1):1,
  edges:[p.at(-halfGauge,railHeight),p.at(halfGauge,railHeight)]
})));
// Trace the actual flagstones as the released energy travels across the
// rail track and up the incline. Each chevron follows its local tangent.
const way=paving.filter(p=>p.x>=iceCrystal.x+242&&p.planY>=iceGates.mine.y&&p.planY<iceCrystal.y+160);
const trail=way.flatMap((p,i)=>{
  if(i%3||!way[i+1])return [];
  const angle=Math.atan2((way[i+1].y-p.y)/.64,way[i+1].x-p.x);
  return [{x:p.x,y:p.y,angle,i}];
});
function lightPath(g,env,age){
  const {time,reduced,bounds:b}=env;
  for(const {x,y,angle,i} of trail){
    if(x+32<b.left||x-32>b.right||y+24<b.top||y-24>b.bottom)continue;
    const lit=clamp((age-i*.047)*4,0,1);
    if(!lit)continue;
    const wave=reduced ? .48 : (.5+.5*Math.cos(time*3.4-i*.49))**2;
    g.save();g.translate(x,y);g.scale(1,.64);g.rotate(angle);
    g.globalAlpha*=lit*(.36+wave*.62);
    if(graphics.light)wash(g,0,0,34,35,'#5cefffbd');
    const arrow=[[-10,-11],[7,0],[-10,11]];
    line(g,arrow,ink,3.4);line(g,arrow,jade,1.9);
    diamond(g,-4,0,4,3,pearl);g.restore();
  }
}
export function createMineCharge() {
  let activated,armed;
  return (g,env)=>{
    const {hero,progress,reduced,bounds:b,time}=env;
    if(b.bottom>projectY(bx,by)-180&&b.top<projectY(ax,ay)+180)illuminateBridge(g,hero,reduced?0:time);
    if(armed&&progress?.crystal)activated=time;
    armed=!progress?.crystal;
    const centerY=projectY(iceCrystal.x,iceCrystal.y);
    if(reduced||armed)activated=undefined;
    const age=activated===undefined?Infinity:Math.max(0,time-activated);
    env.mineOpening=age;
    if(armed)return;
    if(b.top<centerY+162&&b.bottom>projectY(iceGates.mine.x,iceGates.mine.y)-30)lightPath(g,env,age);
    if(reduced||b.top>centerY+580||b.bottom<centerY-580)return;
    if(age>0&&age<1.58){
      const p=age/1.58;
      g.save();g.translate(iceCrystal.x,projectY(iceCrystal.x,iceCrystal.y));
      g.globalAlpha=.8*Math.sin(Math.PI*p);
      for(let i=0;i<3;i++){
        const r=24+p*(520-57*i);
        arc(g,0,0,r,r*.55,0,TAU,i===1?pearl:jade,i===1?1.2:2.5);
      }
      g.restore();
    }
    if(!graphics.light)return;
    g.save();g.globalCompositeOperation='lighter';
    for(const track of channels)for(let i=1;i<track.length;i++){
      const {d,edges,fade}=track[i];
      const [x,y]=edges[0];
      if(x+76<b.left||x-76>b.right||y+76<b.top||y-76>b.bottom)continue;
      const phase=(time*.42+d/period)%1;
      if(phase>.31)continue;
      const bright=Math.sin(Math.PI*phase/.31)**2;
      for(let j=0;j<2;j++){
        const p=edges[j];
        g.globalAlpha=bright*fade*.61;
        line(g,[track[i-1].edges[j],p],jade,1.7);
        reflection(g,...p);
      }
    }
    g.restore();
  };
}
