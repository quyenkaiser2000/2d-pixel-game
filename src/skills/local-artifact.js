import {activeArtifact,canUseArtifact} from '../characters/artifact-catalog.js';
import {artifactHit,artifactGuard,artifactStatus,syncArtifactState} from './artifact-combat.js';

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
    onGuard:raw=>artifactGuard(state,equipment(),performance.now(),hero,player.stats,raw),
    update(now) {
      const pair=equipment();
      syncArtifactState(state,pair);
      hero.artifactStatus=pair && artifactStatus(state,now);
    }
  };
}
