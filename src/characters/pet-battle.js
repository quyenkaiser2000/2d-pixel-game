import {abilities,petStats,unlock} from './linh-thu.js';
import {companion} from './mount-combat.js';
import {craneNames,craneXpThresholds} from './crane.js';
import {groundByKind} from './mount-stable.js';

const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// Only amplify a hit already made by the player. A companion never creates a hit.
export function petAttackRate(player,now=Date.now()) {
  const buff=player.petFury;
  if(!buff||buff.until<=now) return 1;
  const pet=companion(player);
  return pet?.kind==='tiger'&&pet.animal.id===buff.id?1.1:1;
}

export function createPetBattle({allies=()=>[],cleanse=()=>{}}={}) {
  // Retain wounds per animal, cooldowns per account, even across map changes.
  const accounts=new Map();
  function read(player,now) {
    const pet=companion(player);
    if(!pet?.animal.spirit) return;
    const {kind,animal:a}=pet,s=a.spirit;
    let owner=accounts.get(player.accountId);
    if(!owner) {
      owner={animals:new Map(),ready:[0,0,0]};
      accounts.set(player.accountId,owner);
    }
    owner.last=now;
    let state=owner.animals.get(a.id);
    if(!state) {
      state={events:[],seq:0,ratio:1,medicine:s.medicine,rest:0,last:now};
      owner.animals.set(a.id,state);
    }
    if(state.animal!==a){
      state.animal=a;
      state.level=a.level??craneXpThresholds.filter(x=>x<=a.xp).length;
      state.stats=petStats({...a,level:state.level},kind);
      state.name=a.name||(groundByKind(kind)?.names??craneNames)[a.tier-1];
    }
    if(state.rest && (now>=state.rest||s.medicine>state.medicine)){
      state.rest=0;
      state.ratio=1;
    }
    state.medicine=s.medicine;
    return {state,kind,a,s,owner};
  }

  function view(player,now){
    const pet=read(player,now);
    if(!pet) return;
    const {state:r,kind,a}=pet;
    if(r.events.length && r.events[0].at<=now-650) r.events=r.events.filter(e=>e.at>now-650);
    return {events:r.events.length?r.events.slice():undefined,kind,tier:a.tier,name:r.name,level:r.level,hp:Math.ceil(r.stats.hp*r.ratio),max:r.stats.hp,
      wait:r.rest?Math.ceil((r.rest-now)/1000):undefined,fx:r.fx?.at>now-520?r.fx:undefined};
  }
  function absorb(player,damage,now,pvp=false){
    const pet=read(player,now);
    if(!pet||pet.state.rest||damage<=0) return 0;
    const r=pet.state;
    let saved=r.ward>now?Math.floor(damage*(pvp?.1:.2)):0;
    const block=r.shieldUntil>now?Math.min(r.shield,damage-saved):0;
    if(block){r.shield-=block;saved+=block;}
    const remaining=damage-saved;
    if(remaining>0){
      const share=Math.min(Math.ceil(r.ratio*r.stats.hp),Math.ceil(remaining*(pvp?.05:.15)));
      r.ratio=Math.max(0,r.ratio-Math.ceil(remaining*.35*80/(80+r.stats.defense))/r.stats.hp);
      if(!r.ratio){r.rest=now+60000;player.petFury=undefined;}
      saved+=Math.min(share,Math.floor(remaining*.2));
    }
    return saved;
  }
  function tick(player,now){
    const pet=read(player,now);
    if(!pet||pet.state.rest) return;
    const {state:r,kind,a,s,owner}=pet,stat=r.stats;
    const {health:h,stats,state:pos}=player;
    const dt=Math.min(1000,now-r.last);
    r.last=now;
    const pvp=now-h.lastPvpAt<12000;
    const boost=(1+stat.spirit/500)*(kind==='deer'&&a.tier===5?1.25:1)*(pvp?.5:1);
    const report=(i,target,values)=>{
      r.events.push({at:now,id:++r.seq,i,x:Math.round(target.x),y:Math.round(target.y),...values});
      if(r.events.length>10) r.events.shift();
    };
    const heal=(ally,f,i)=>{
      const hp=ally.health.hp;
      if(hp<=0||ally.health.deadUntil) return;
      ally.health.hp=Math.min(ally.stats.maxHp,hp+Math.ceil(ally.stats.maxHp*f*boost));
      if(ally.health.hp>hp) report(i,ally.state,{heal:Math.ceil(ally.health.hp-hp)});
    };
    const fighting=now-h.lastCombatAt<6500;
    if(!fighting) r.ratio=Math.min(1,r.ratio+dt*(h.meditator?.00006:.00002));
    if(r.regen>now && now>=r.healAt){heal(player,.02,1);r.healAt=now+1000;}
    if(h.meditator||player.disconnectUntil||player.stunUntil>now) return;
    const qi=player.petQi??player.bossSkills??player.wolfBattle;
    const moving=pos.st>0||pos.stride>0;
    function triggered(i){
      const hurt=h.hp<=stats.maxHp*s.threshold/100;
      switch(kind){
        case 'deer': return hurt;
        case 'crane':
          if(i===0) return fighting||moving;
          if(i===1) return hurt;
          return player.tideUntil>now||player.cranePveSlowUntil>now||qi?.qi()<stats.maxQi*.75;
        case 'tiger': return i===2?hurt:fighting&&(i===0||moving);
        case 'kun': return i===2?fighting:hurt;
      }
    }
    // Each skill responds to its own condition. There is no attack cycle or target.
    for(let i=0;i<3;i++){
      if(a.tier<unlock[i]||(s.off&(1<<i))||now<owner.ready[i]||!triggered(i)) continue;
      owner.ready[i]=now+abilities[kind][i][3]*1000*(kind==='crane'&&a.tier===5?.8:1)*(a.trait===2?.9:1);
      r.fx={at:now,i};
      if(kind==='deer'){
        if(i===1){
          report(i,pos);
          r.regen=now+5700;
          r.healAt=now+1000;
        }else{
          heal(player,i===0?.1:.12,i);
          if(i===2) for(const ally of allies(player)) if(dist(ally.state,pos)<=140) heal(ally,now-ally.health.lastPvpAt<12000&&!pvp?.06:.12,i);
        }
      }else if((kind==='crane'&&i===0)||(kind==='tiger'&&i===1)){
        r.speed=now+4000;
        report(i,pos);
      }else if(kind==='crane'&&i===2){
        cleanse(player);
        qi?.restoreQi(stats.maxQi*.1);
        report(i,pos);
      }else if(kind==='tiger'&&i===0){
        player.petFury={id:a.id,until:now+4000};
        report(i,pos);
      }else if(kind==='kun'&&i===1){
        heal(player,.08,i);
      }else if(kind==='kun'&&i===2){
        r.ward=now+4000;
        report(i,pos);
      }else{
        r.shield=Math.ceil(stats.maxHp*(kind==='kun'?.14:.1)*boost);
        r.shieldUntil=now+6000;
        report(i,pos,{shield:r.shield});
      }
    }
  }
  function expire(now){
    for(const [key,o] of accounts) if(now-o.last>300000) accounts.delete(key);
    else for(const [id,r] of o.animals) if(now-r.last>300000) o.animals.delete(id);
  }
  return {view,tick,absorb,expire,speed:(p,now)=>{
    const r=read(p,now)?.state;
    return r?.speed>now&&!r.rest?1.15:1;
  }};
}
