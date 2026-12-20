import {createHunt} from './regional-hunts.mjs';
import {huntSpecies} from '../src/maps/regional-hunts.js';
import {trialModes,trialSpawns,geography,trialGroups} from '../src/maps/trials.js';

// One instance per admitted run. The boss does not exist in the target registry until the last kill.
export function createTrialRoom(plan,room,size,hitPlayer,multiplier,announce){
  const difficulty=trialModes[room.mode??0];
  const roster=trialSpawns(plan),boss=roster.pop();
  const packs=new Map(),alive=new Map(),counts=[0,0,0],contributors=new Set();
  let open=false,openedAt=0;
  const layout=geography(plan.id);
  const canWalk=(x,y)=>layout.canWalk(x,y,open);
  const contribute=p=>contributors.add(Number(p.accountId));
  function spawn(slot,index){
    const {rank,species,x,y,pack}=slot;
    const i=trialGroups.indexOf(rank);
    const base=huntSpecies.get(species);
    const foe={...base,contribute,swim:layout.swimRules?.(base.skin,{x,y},canWalk),theme:i===3?plan.theme:undefined,
      hp:Math.round(plan.hp*[.019,.055,.23,1][i]*difficulty.hp*(1+(size-1)*.35)),
      defense:Math.round(plan.defense*[.38,.62,.85,1][i]*difficulty.armor),
      attack:Math.round(plan.attack*[.32,.53,.78,1][i]*difficulty.damage),
      attacks:base.attacks.map(a=>({...a,windup:Math.round(a.windup/difficulty.speed),recovery:Math.round(a.recovery/difficulty.speed)}))};
    if(!packs.has(pack))packs.set(pack,new Set());
    function defeat(_,key,killer,ids,now){
      if(!alive.delete(key))return;
      if(i===3){
        room.defeatedAt=now;
        room.attackers=new Set(contributors);
        announce(plan.boss+' đã bị tiêu diệt!');
      }else{
        counts[i]++;
        if(!alive.size){
          open=true;openedAt=now;
          spawn(boss,roster.length);
          announce('Kết giới đã mở · '+plan.boss+' xuất hiện ở '+(plan.id==='van-moc'?'Cổ Thụ Ngàn Năm':plan.id==='xich-diem'?'Ma Viên Điện':plan.id==='thien-loi'?'Cửu Thiên Lôi Điện':'phía bắc')+'!');
        }
      }
    }
    const unit=createHunt(foe,{x,y},{index,slot:index%5},canWalk,defeat,hitPlayer,()=>true,packs.get(pack),multiplier);
    alive.set(unit.key,{unit,i});
  }
  roster.forEach(spawn);
  function* nearby(point){
    for(const {unit} of alive.values()){
      const p=unit.target();
      if(p && Math.hypot(p.x-point.x,p.y-point.y)<=620)yield unit;
    }
  }
  return {canWalk,nearby,
    tick(dt,now,players){
      for(const {unit} of alive.values())unit.tick(players,now,dt);
    },
    snapshot(now){
      const dots=[],mobs=[];
      for(const {unit,i} of alive.values()){
        const mob=unit.snapshot(now);
        dots.push([mob.x,mob.y,i]);
        mobs.push(mob);
      }
      return {mobs,progress:{id:plan.id,mode:room.mode,revives:room.revives,counts:[...counts],open,dots,
        cleared:!!room.defeatedAt,openedAge:open?now-openedAt:undefined,remaining:Math.max(0,room.expiresAt-now)}};
    }};
}
