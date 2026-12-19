import {abilities,petStats,unlock,petSkillName} from './linh-thu.js';
import {companion} from './mount-combat.js';
import {craneNames,craneXpThresholds} from './crane.js';
import {groundByKind} from './mount-stable.js';

const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function createPetBattle({targets,pvpTargets=()=>[],allies,cleanse,combat}) {
  // Retain wounds per animal, cooldowns per account, even across map changes.
  const accounts=new Map();
  function read(player,now) {
    const pet=companion(player);
    if(!pet?.animal.spirit) return;
    const {kind,animal:a}=pet,s=a.spirit;
    let owner=accounts.get(player.accountId);
    if(!owner) {
      owner={animals:new Map(),ready:[0,0,0],next:0};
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
      if(!r.ratio) r.rest=now+60000;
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
    if(!fighting) player.petEnemy=undefined;
    if(!fighting) r.ratio=Math.min(1,r.ratio+dt*(h.meditator?.00006:.00002));
    if(r.regen>now && now>=r.healAt){heal(player,.02,1);r.healAt=now+1000;}
    if(h.meditator||player.disconnectUntil||player.stunUntil>now) return;
    const bleeding=r.ticks&&now>=r.bleedAt&&now<r.end;
    if(now<owner.next&&!bleeding) return;
    const foes=s.mode===2?[]:(pvp?pvpTargets(player,now):targets(player,now))
      .filter(t=>dist(t,pos)<=180 && (pvp||s.mode===1||fighting&&(t.key===player.petEnemy||t.boss&&!player.petEnemy)))
      .sort((u,v)=>(s.boss?Number(v.boss)-Number(u.boss):0)||dist(u,pos)-dist(v,pos));
    // The same attack, skill and critical coefficients apply against monsters and players.
    const strike=(t,m,i)=>{
      const critical=Math.random()*100<stat.crit;
      const amount=Math.max(1,Math.round(stat.attack*m*(critical?1.5:1)*(r.broken===t.key&&r.breakEnd>now?1.15:1)));
      const dealt=t.hit(amount,{name:r.name,skill:petSkillName(kind,i),critical});
      if(dealt===false||dealt==null) return false;
      report(i,t,{damage:dealt===true?amount:dealt,critical:critical||undefined});
      if(dealt) combat(player,now);
      return !!dealt;
    };
    if(bleeding){
      const victim=foes.find(t=>t.key===r.bleed);
      if(victim) strike(victim,.4,-2);
      r.ticks--;r.bleedAt=now+1000;
    }
    if(now<owner.next) return;
    owner.next=now+300;
    const enemy=foes.find(t=>!t.defeated?.());
    const hurt=h.hp<=stats.maxHp*s.threshold/100;
    const canUse=i=>{
      if(a.tier<unlock[i]||(s.off&(1<<i))||now<owner.ready[i]) return false;
      if(kind==='deer') return hurt;
      if(kind==='crane') return i===0?fighting||pos.st>0:i===1?hurt:player.tideUntil>now||player.cranePveSlowUntil>now||
        (player.petQi??player.bossSkills??player.wolfBattle)?.qi()<stats.maxQi*.75;
      if(kind==='kun'&&i===0) return hurt;
      return Boolean(enemy);
    };
    if(h.deadUntil||r.rest) return;
    const i=[s.priority,0,1,2].find(canUse);
    const aim=enemy&&(kind==='tiger'||kind==='kun'&&i>0||i===undefined)?enemy:pos;
    if(i===undefined&&!enemy) return;
    r.fx={at:now,i:i??-1,x:Math.round(aim.x),y:Math.round(aim.y)};
    owner.next=now+Math.max(760,1550-stat.agility*5);
    if(i===undefined){strike(enemy,1,-1);return;}
    owner.ready[i]=now+abilities[kind][i][3]*1000*(kind==='crane'&&a.tier===5?.8:1)*(a.trait===2?.9:1);
    if(kind==='deer'){
      if(i===1){report(i,pos);r.regen=now+5700;r.healAt=now+1000;}
      else {
        heal(player,i===0?.1:.12,i);
        if(i===2) for(const ally of allies(player)) if(dist(ally.state,pos)<=140) heal(ally,now-ally.health.lastPvpAt<12000&&!pvp?.06:.12,i);
      }
    }else if(kind==='crane'&&i===0){report(i,pos);r.speed=now+4000;}
    else if(kind==='crane'&&i===2){
      report(i,pos);
      cleanse(player);
      (player.petQi??player.bossSkills??player.wolfBattle)?.restoreQi(stats.maxQi*.1);
    }else if(kind==='crane'||kind==='kun'&&i===0){
      r.shield=Math.ceil(stats.maxHp*(kind==='crane'?.1:.14)*boost);r.shieldUntil=now+6000;
      report(i,pos,{shield:r.shield});
    }else if(kind==='tiger'){
      if(i===2){report(i,enemy);r.broken=enemy.key;r.breakEnd=now+6000;}
      else if(strike(enemy,i===0?1.8:1.2,i)&&i===1){
        r.bleed=enemy.key;r.bleedAt=now+1000;r.ticks=3;r.end=now+5000;
      }
    }else{
      if(i===2) r.ward=now+4000;
      for(const t of foes.slice(0,5)) if(dist(t,enemy)<=95){
        if(i===1) strike(t,1.3,i);
        else if(!t.boss&&strike(t,.6,i)) t.pull?.(enemy);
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
