import {crystalPads} from '../src/maps/dong-bang-mach/crystal-pads.js';
import {createHunt} from './regional-hunts.mjs';
import {icePlan,icePackSpawns,icePackStats} from '../src/maps/dong-bang-mach/pack-rules.js';

const activeRange=620, viewRange=700;

// Quái thường, tinh anh và boss phụ của một lượt Động Băng Mạch. Hạ rồi không hồi sinh trong lượt đó.
export function createIcePacks({mode=0,size=1,canWalk,hitPlayer,multiplier,onCleared,cleared=false}) {
  const packs=new Map(), units=[], counts=[0,0,0];
  const ranks=['normal','elite','mini'];
  for (const [index,{species,x,y,pack}] of icePackSpawns().entries()) {
    if(cleared){counts[ranks.indexOf(species.rank)]++;continue;}
    if (!packs.has(pack)) packs.set(pack,new Set());
    const base={...species,...icePackStats(species,mode,size),contribute() {}};
    units.push(Object.assign(createHunt(base,{x,y},{index,slot:index%5},canWalk,
      ({rank})=>{ counts[ranks.indexOf(rank)]++; if (counts.reduce((a,b)=>a+b)===units.length) onCleared(); },hitPlayer,()=>true,packs.get(pack),multiplier),{rank:ranks.indexOf(species.rank)}));
  }
  const within=(range,point)=>unit=>{
    const foe=unit.target();
    return foe && Math.hypot(foe.x-point.x,foe.y-point.y)<=range;
  };
  return {
    counts,
    dots:()=>units.map(unit=>[unit.target(),unit.rank]).filter(([foe])=>foe).map(([{x,y},rank])=>[Math.round(x),Math.round(y),rank]),
    nearby:point=>units.filter(within(activeRange,point)),
    near:point=>units.some(within(activeRange,point)),
    tick(dt,now,players) { for (const unit of units) if (unit.target()) unit.tick(players,now,dt); },
    // Giữ thêm con vừa gục để máy khách vẽ cảnh ngã.
    snapshots:(point,now)=>units.map(unit=>unit.snapshot(now)).filter(mob=>
      (mob.hp>0 || mob.downAge<600) && Math.hypot(mob.x-point.x,mob.y-point.y)<=viewRange)
  };
}

// Tiến độ của một phòng, cùng dạng với ba bí cảnh kia. goals: mục tiêu của chặng đang đi, cho nút Tìm.
export function iceTrialProgress({ice,packs,bats,boss,mode,revives,expiresAt,defeatedAt},now) {
  const {crystal,bats:slain}=ice.progress, open=slain>=bats.length;
  const spot=(foe,rank)=>foe ? [[Math.round(foe.x),Math.round(foe.y),rank]] : [];
  const mobs=packs.dots(), flock=bats.flatMap(bat=>spot(bat.target(),1)), lord=open ? spot(boss.target(),3) : [];
  const {ritual}=ice.progress;
  const pads=ritual && crystalPads(ritual.required).filter((_,i)=>!(ritual.mask & (1<<i))).map(p=>[p.x,p.y]);
  return {id:icePlan.id,mode:mode??0,revives,ritual,counts:[...packs.counts,slain],crystal,open,cleared:Boolean(defeatedAt),
    remaining:Math.max(0,expiresAt-now),dots:[...mobs,...(open ? [] : flock),...lord],
    goals:open ? lord : crystal ? flock : pads ?? mobs};
}
