import {iceCrystal,campFire,tentSites,temple,shrineSite,pillars,projectY,rooms} from './layout.js';
import {entrance,supportAt,lamp,shrine} from './halls-temple.js';
import {entranceFloor,threshold} from './frost-court.js';
import {sentinel} from './frost-wardens.js';
import {fire,fireGround} from './halls-camp.js';
import {campTents} from './camp-tents.js';
import {crystal} from './crystal-spire.js';
import {createCrystalCourt} from './crystal-court.js';
import {createMineCharge,makeMineGate,obeliskAt} from './halls-seals.js';
import {createBatGate} from './bat-veil.js';
import {vault,vaultFloor} from './vault.js';
import {jade} from './halls-stone.js';
import {createCascades} from './halls-cascade.js';
import {iceBurst,lakeFloor} from './halls-lake.js';

function prop(x,y,w,h,paint) {
  const py=projectY(x,y);
  return {x,y,w,h,draw(g,env){
    g.save();g.translate(x,py);
    g.lineJoin='round';g.lineCap='round';
    paint(g,env);g.restore();
  }};
}

export function createIceHalls() {
  const falls=createCascades(),batGate=createBatGate(prop);
  const charge=createMineCharge(),court=createCrystalCourt();
  const {lake,vault:chamber}=rooms;
  const cy=projectY(lake.x,lake.y),altar=projectY(chamber.x,chamber.y);
  const gateY=projectY(temple.x,temple.y);
  const atLake=({bounds:b})=>b.left<lake.x+800&&b.right>lake.x-800&&
    b.top<cy+580&&b.bottom>cy-510;
  const objects=[
    prop(chamber.x,chamber.y-80,379,193,vault),
    ...[-1,1].map(s=>prop(chamber.x+s*300,chamber.y,138,220,(g,{time,boss})=>
      obeliskAt(g,time+s,jade,boss?.hp===0?1:.18,1.17))),
    ...[-1,1].map(s=>prop(temple.x+s*195,temple.y,138,220,supportAt)),
    {...prop(temple.x,temple.y,728,455,entrance),clearance:72},
    ...[-1,1].map(s=>prop(temple.x+s*159,temple.y+115,154,148,(g,env)=>sentinel(g,env,s))),
    prop(shrineSite.x,shrineSite.y,368,270,shrine),
    ...[-1,1].map(s=>prop(shrineSite.x+s*158,shrineSite.y+77,104,147,lamp)),
    prop(iceCrystal.x,iceCrystal.y,249,256,crystal),
    ...makeMineGate(prop),...batGate.objects,
    prop(campFire.x,campFire.y,154,175,fire),
    ...tentSites.map(({x,y},i)=>prop(x,y,294,203,campTents[i].draw)),
    ...pillars.map(({x,y},i)=>prop(x,y,165,256,(g,{time,reduced,boss})=>
      obeliskAt(g,reduced?0:time+i,jade,boss?.hp===0?.2:1,1.2)))
  ];
  return {
    objects,
    ground(g,env) {
      const {left,top,right}=env.bounds;
      if(top<gateY+286&&env.bounds.bottom>gateY-212&&left<3020&&right>2320){
        entranceFloor(g,temple.x,gateY);
        threshold(g,temple.x,gateY,env);
      }
      if(top<altar+210&&env.bounds.bottom>altar-210&&left<3478&&right>2682)vaultFloor(g,chamber.x,altar);
      const fireY=projectY(campFire.x,campFire.y);
      if(campFire.x+177>=left&&campFire.x-177<=right&&fireY+103>=top&&fireY-100<=env.bounds.bottom){
        g.save();g.translate(campFire.x,fireY);fireGround(g,env);g.restore();
      }
      for(const [i,{x,y}] of tentSites.entries()){
        const py=projectY(x,y);
        if(x+160<left||x-160>right||py+95<top||py-105>env.bounds.bottom)continue;
        g.save();g.translate(x,py);campTents[i].ground(g,env);g.restore();
      }
      falls(g,env);
      charge(g,env);
      batGate.ground(g,env);
      court(g,env);
      if(atLake(env))lakeFloor(g,env);
    },
    air(g,env) {
      if(atLake(env))iceBurst(g,env);
    }
  };
}
