import {activeArtifact,canUseArtifact} from '../characters/artifact-catalog.js';
import {artifactActivate,artifactHit,artifactGuard,artifactStatus,syncArtifactState} from './artifact-combat.js';

// Only used by offline encounters. The overworld server resolves online hits.
const states=new WeakMap();
export function localArtifactCombat(hero,show) {
  const {player}=hero;
  const state=states.get(player)??{};
  states.set(player,state);
  function equipment() {
    const item=activeArtifact(player.equipment);
    return item && canUseArtifact(player.tier,item) ? [item.id,item.level] : undefined;
  }
  return {
    onStrike(target,raw,stats) {
      const hit=artifactHit(state,equipment(),performance.now(),hero,player.stats,
        {hp:target.hp,maxHp:stats.maxHp,defense:stats.defense},raw);
      if (hit.cast) show({...hit.cast,x:hero.x,y:hero.y,tx:target.x,ty:target.y});
      return hit.damage;
    },
    // Slot 9. Returns the same status shape as artifactActivate.
    activate() {
      const result=artifactActivate(state,equipment(),performance.now(),hero,player.stats);
      if (result.cast) show({...result.cast,x:hero.x,y:hero.y,tx:hero.x,ty:hero.y});
      return result;
    },
    onGuard:raw=>artifactGuard(state,equipment(),performance.now(),hero,player.stats,raw),
    update(now) {
      const pair=equipment();
      syncArtifactState(state,pair);
      hero.artifactStatus=pair && artifactStatus(state,now);
    }
  };
}
