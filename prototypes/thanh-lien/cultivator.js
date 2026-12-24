import {createPlayer} from '../../src/characters/player.js';
import {foundationTier} from '../../src/characters/cultivation-tiers.js';
import {getSkillCatalog} from '../../src/skills/skill-catalog.js';
import {createGuardState,raiseGuard,guardAgainst} from '../../src/skills/sword-guard.js';
import {swordDomainEffect,swordDomainPvpControl} from '../../src/skills/sword-domain.js';
import {domainGrade} from '../../src/skills/tuyet-hoc.js';
import {calculateHitDamage} from '../../src/skills/combat-stats.js';

export const spells=new Map(getSkillCatalog('kiem-tu').map(s=>[s.action,s]));
export const spellKeys=['flying-sword','moon-sword','heaven-blade','sword-domain','sword-guard','myriad-swords'];
const methods={
  'flying-sword':'castFlyingSword','moon-sword':'castMoonSword','heaven-blade':'castHeavenBlade',
  'sword-domain':'castSwordDomain','sword-guard':'castSwordGuard','heaven-sword':'castHeavenSword',
  'sword-lunge':'castSwordLunge'
};

export function master(isNpc){
  const actions=['basic-attack','sword-lunge',...spellKeys];
  if(isNpc)actions[7]='heaven-sword';
  const slots=actions.map(action=>spells.get(action).id);
  return createPlayer(foundationTier,{savedSkills:{learned:slots,slots},
    savedSpiritRoots:{awakened:true,rootIds:['thuy','tho']}});
}

// The local opponent is a combat target for the original projectile solvers.
// Keep a stable key for multi-hit casts and a separate identity per activation.
export function createArts(hero,foe,target,clock,atlases){
  const guard=createGuardState(),casts=new WeakMap(),pending=[];
  const book=hero.player.skillBook,slots=new Map();
  for(let i=1;i<=8;i++)slots.set(book.skillAt(i).action,i);
  const victim={
    key:'sparring:opponent',serverOwned:true,
    get x(){return target.x},get y(){return target.y},get hp(){return foe.hero.hp},
    hitSkill(cast,multiplier,direct,opening){
      // Phá Phong Kiếm uses the separate PvP swept-path check with slack.
      if(cast instanceof Set)return false;
      // Moon Sword is the one local announce callback with no cast argument.
      const action=casts.get(cast)??'moon-sword';
      const first=action==='sword-domain'&&cast.pulsed===1&&!cast.exploded;
      pending.push({cast,action,multiplier,direct:first||direct,opening:first||opening,first});
    }
  };
  const remember=action=>cast=>{
    casts.set(cast,action);
    if(action==='flying-sword')cast.pvp=true;
  };
  const targets=()=>target.enabled?[victim]:[];
  const options={
    ...atlases,hasPvpOpponent:()=>true,
    flyingSwordTargets:targets,domainTargets:targets,
    flyingSwordLock:()=>target.enabled?victim:undefined,
    announceGuard:()=>raiseGuard(guard,clock()*1000),
    announceFlyingSword:remember('flying-sword'),announceHeavenBlade:remember('heaven-blade'),
    announceHeavenSword:remember('heaven-sword'),announceSwordDomain:remember('sword-domain'),
    announceSwordArt:remember('myriad-swords')
  };
  const arts={options,guard,pending,last:null,serial:0,
    bind(combat,casting){
      arts.remaining=action=>casting.remaining(hero.player,spells.get(action).id);
      arts.ready=action=>slots.has(action)&&casting.canCast(hero,spells.get(action));
      arts.cast=action=>{
        if(!slots.has(action)||action==='basic-attack'||!target.enabled)return false;
        const ok=casting.cast(hero,slots.get(action),()=>action==='myriad-swords'
          ?combat.castSwordArt(action):combat[methods[action]]());
        if(ok){
          arts.last={action,at:clock(),x:hero.x,y:hero.y,tx:target.x,ty:target.y,id:++arts.serial};
          if(action!=='sword-guard')arts.attack=arts.last;
        }
        return ok;
      };
      arts.lunge=(axis,multiplier)=>pending.push({cast:arts.attack,action:'sword-lunge',axis,multiplier,direct:true,opening:true});
      arts.breakGuard=source=>combat.guardBroken(hero,source);
      arts.slow=(slow,fraction)=>combat.applyStatus({slow,fraction});
      arts.draw=(ctx,project,layer)=>{
        if(layer==='back')combat.drawSwordGround(ctx,project);
        combat.drawSpiritEffects(ctx,project,layer);
      };
      arts.clear=combat.clearSpiritEffects;
    }};
  return arts;
}

// As on the server, guard consumes an entire spell, including its later
// pulses and blast. Normal sword combos bypass this path.
export function resolveSpell(a,b,packet,time){
  const {cast,action,multiplier,direct,opening,first}=packet;
  const defence=b.motion.arts;
  const {blocked,broke}=guardAgainst(defence.guard,cast,time*1000);
  if(action==='heaven-blade')cast.result=blocked?'blocked':'hit';
  if(blocked){
    if(broke)defence.breakGuard(a.hero);
    return {blocked,broke};
  }
  const {hero:h}=b;
  const amount=calculateHitDamage(multiplier,a.hero.player.stats.attack,h.player.stats.defense,{
    attackerRoots:a.hero.player.spiritRoots,defenderRoots:h.player.spiritRoots,
    targetHp:h.hp,targetMaxHp:h.player.stats.maxHp,direct,opening});
  const result={amount,first};
  if(first){
    const {dodgeStartMs,dodgeEndMs}=swordDomainPvpControl;
    const {slowSeconds,slowFraction}=swordDomainEffect,{stunSeconds}=cast.grade??domainGrade(3);
    const age=b.dash?.age*1000;
    if(age>=dodgeStartMs&&age<=dodgeEndMs)result.evaded=true;
    else{
      if(stunSeconds&&!b.down)result.down=stunSeconds;
      defence.slow(stunSeconds+slowSeconds,slowFraction);
    }
  }
  return result;
}
