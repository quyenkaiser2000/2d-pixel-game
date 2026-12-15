import {artifactGuard,artifactHit,syncArtifactState} from '../src/skills/artifact-combat.js';

// This is transient combat state shared with the character's health. Only
// the server knows the character's gear and can emit a cast to their room.
export function artifactStrike(player,target,now,raw,defense,maxHp,pvp=false) {
  if (!player.artifact || !(raw>0)) return target.mitigate?.(raw)??raw;
  const hp=player.health;
  const state=hp.artifactState??={};
  const result=artifactHit(state,player.artifact,now,hp,player.stats,
    {hp:target.hp,maxHp,defense,spiritRoots:target.spiritRoots,mitigate:target.mitigate},raw,pvp);
  if (result.cast) player.onArtifactCast?.(player,target,result.cast,now);
  return result.damage;
}

export function artifactProtection(player,now,damage,pvp=false) {
  if (!player.artifact || !(damage>0)) return damage;
  return artifactGuard(player.health.artifactState??={},player.artifact,now,player.health,player.stats,damage,pvp);
}

export function equipCombatArtifact(player,pair) {
  player.artifact=pair;
  if (player.health.artifactState) syncArtifactState(player.health.artifactState,pair);
}
