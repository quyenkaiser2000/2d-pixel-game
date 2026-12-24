import {createHunt} from './regional-hunts.mjs';
import {iceGuardianSpecies,icePackSpawns,icePackStats} from '../src/maps/dong-bang-mach/pack-rules.js';

const activeRange=620, viewRange=700;

// Quái thường, tinh anh và boss phụ của một lượt Động Băng Mạch. Hạ rồi không hồi sinh trong lượt đó.
export function createIcePacks({mode=0,size=1,canWalk,hitPlayer,multiplier,onGuardian}) {
  const packs=new Map(), units=[];
  for (const [index,{species,x,y,pack}] of icePackSpawns().entries()) {
    if (!packs.has(pack)) packs.set(pack,new Set());
    const base={...species,...icePackStats(species,mode,size),contribute() {}};
    units.push(createHunt(base,{x,y},{index,slot:index%5},canWalk,
      ({id})=>{ if (id===iceGuardianSpecies) onGuardian(); },hitPlayer,()=>true,packs.get(pack),multiplier));
  }
  const within=(range,point)=>unit=>{
    const foe=unit.target();
    return foe && Math.hypot(foe.x-point.x,foe.y-point.y)<=range;
  };
  return {
    nearby:point=>units.filter(within(activeRange,point)),
    near:point=>units.some(within(activeRange,point)),
    tick(dt,now,players) { for (const unit of units) if (unit.target()) unit.tick(players,now,dt); },
    // Giữ thêm con vừa gục để máy khách vẽ cảnh ngã.
    snapshots:(point,now)=>units.map(unit=>unit.snapshot(now)).filter(mob=>
      (mob.hp>0 || mob.downAge<600) && Math.hypot(mob.x-point.x,mob.y-point.y)<=viewRange)
  };
}
