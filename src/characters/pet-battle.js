import {abilities,petStats,unlock} from './linh-thu.js';
import {companion} from './mount-combat.js';
import {craneNames,craneXpThresholds} from './crane.js';
import {groundByKind} from './mount-stable.js';

const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function createPetBattle({targets,allies,cleanse,combat}) {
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
      state={ratio:1,medicine:s.medicine,rest:0,last:now};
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
    return {kind,tier:a.tier,name:r.name,level:r.level,hp:Math.ceil(r.stats.hp*r.ratio),max:r.stats.hp,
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
    const heal=(ally,f)=>{if(ally.health.hp>0&&!ally.health.deadUntil)
      ally.health.hp=Math.min(ally.stats.maxHp,ally.health.hp+Math.ceil(ally.stats.maxHp*f*boost));};
    const fighting=now-h.lastCombatAt<6500;
    if(!fighting) player.petEnemy=undefined;
    if(!fighting) r.ratio=Math.min(1,r.ratio+dt*(h.meditator?.00006:.00002));
    if(r.regen>now && now>=r.healAt){heal(player,.02);r.healAt=now+1000;}
    if(h.meditator||player.disconnectUntil||player.stunUntil>now||now<owner.next) return;
    owner.next=now+300;
    const foes=s.mode===2||pvp?[]:targets(player,now)
      .filter(t=>dist(t,pos)<=180 && (s.mode===1||fighting&&(t.key===player.petEnemy||t.boss&&!player.petEnemy)))
      .sort((u,v)=>(s.boss?Number(v.boss)-Number(u.boss):0)||dist(u,pos)-dist(v,pos));
    const enemy=foes[0];
    const hurt=h.hp<=stats.maxHp*s.threshold/100;
    const strike=(t,m)=>{
      const amount=Math.max(1,Math.round(stat.attack*m*(Math.random()*100<stat.crit?1.5:1)*(r.broken===t.key&&r.breakEnd>now?1.15:1)));
      if(t.hit(amount)){combat(player,now);return true;}
    };
    if(enemy&&r.bleed===enemy.key&&r.ticks&&now>=r.bleedAt&&now<r.end){
      strike(enemy,.4);r.ticks--;r.bleedAt=now+1000;
    }
    const canUse=i=>{
      if(a.tier<unlock[i]||(s.off&(1<<i))||now<owner.ready[i]) return false;
      if(kind==='deer') return hurt;
      if(kind==='crane') return i===0?fighting||pos.st>0:i===1?hurt:player.tideUntil>now||player.cranePveSlowUntil>now||
        (player.petQi??player.bossSkills??player.wolfBattle)?.qi()<stats.maxQi*.75;
      if(kind==='kun'&&i===0) return hurt;
      return Boolean(enemy);
    };
    const i=[s.priority,0,1,2].find(canUse);
    const aim=enemy&&(kind==='tiger'||kind==='kun'&&i>0||i===undefined)?enemy:pos;
    if(i===undefined&&!enemy) return;
    r.fx={at:now,i:i??-1,x:Math.round(aim.x),y:Math.round(aim.y)};
    owner.next=now+Math.max(760,1550-stat.agility*5);
    if(i===undefined){strike(enemy,1);return;}
    owner.ready[i]=now+abilities[kind][i][3]*1000*(kind==='crane'&&a.tier===5?.8:1)*(a.trait===2?.9:1);
    if(kind==='deer'){
      if(i===1){r.regen=now+5700;r.healAt=now+1000;}
      else {
        heal(player,i===0?.1:.12);
        if(i===2) for(const ally of allies(player)) if(dist(ally.state,pos)<=140) heal(ally,now-ally.health.lastPvpAt<12000&&!pvp?.06:.12);
      }
    }else if(kind==='crane'&&i===0) r.speed=now+4000;
    else if(kind==='crane'&&i===2){
      cleanse(player);
      (player.petQi??player.bossSkills??player.wolfBattle)?.restoreQi(stats.maxQi*.1);
    }else if(kind==='crane'||kind==='kun'&&i===0){
      r.shield=Math.ceil(stats.maxHp*(kind==='crane'?.1:.14)*boost);r.shieldUntil=now+6000;
    }else if(kind==='tiger'){
      if(i===2){r.broken=enemy.key;r.breakEnd=now+6000;}
      else if(strike(enemy,i===0?1.8:1.2)&&i===1){
        r.bleed=enemy.key;r.bleedAt=now+1000;r.ticks=3;r.end=now+5000;
      }
    }else{
      if(i===2) r.ward=now+4000;
      for(const t of foes.slice(0,5)) if(dist(t,enemy)<=95){
        if(i===1) strike(t,1.3);
        else if(!t.boss&&strike(t,.6)) t.pull?.(enemy);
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
