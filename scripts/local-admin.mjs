import {randomUUID} from 'node:crypto';
import {artifacts,maxArtifactLevel} from '../src/characters/artifact-catalog.js';
import {equipmentItems,equipmentMaterials,bagMaxSize,bagBaseSize} from '../src/characters/equipment.js';
import {forgeBoosters} from '../src/characters/equipment-crafting.js';
import {studyPlans,learnedPlanKey} from '../src/characters/collections.js';
import {spiritRoots} from '../src/characters/spirit-roots.js';
import {daoBarId} from '../src/characters/dao-co.js';
import {foundationTier,cultivationTiers,mortalTier} from '../src/characters/cultivation-tiers.js';
import {getSkillCatalog} from '../src/skills/skill-catalog.js';
import {masteryThresholds,swordPassives} from '../src/skills/sword-study.js';
import {craneGear,craneSkills,craneJourney,craneXpThresholds} from '../src/characters/crane.js';
import {groundBranches} from '../src/characters/mount-stable.js';
import {towerFloors,towerCosmetics,restoreTower} from '../src/tower/progress.js';
import {bagExtraKey} from '../src/characters/player-save.js';

const ids=list=>list.map(item=>item.id);
const fill=(keys,value)=>Object.fromEntries(keys.map(k=>[k,value]));
const actions=['all','tier','gear','materials','stones','skills','roots','mounts','alchemy','tower','artifacts','reset'];

// Only called in the disposable local SQLite database. Never accept an
// inventory or a serialized character from a browser.
export function grantTrial(saved,command) {
  const {action,tier,amount=100,level=5,item}=command;
  if (!actions.includes(action) || !Number.isSafeInteger(amount) || amount<1 || amount>1000000 ||
      !Number.isInteger(level) || level<1 || level>maxArtifactLevel) return;
  const p=structuredClone(saved);
  const e=p.equipment, m=e.materials, c=p.cultivation, init=c.initiation;
  const apply=k=>action==='all'||action===k;
  if (apply('roots') || (action==='alchemy' && !p.spiritRoots.awakened)) {
    init.learned=true;
    p.spiritRoots={awakened:true,rootIds:ids(spiritRoots),primaryId:p.spiritRoots.primaryId??spiritRoots[0].id,convergenceAwakened:true};
    init.rootFragments=amount;
  }
  if (apply('tier')) {
    const selected=action==='all'?foundationTier.id:tier;
    if (![mortalTier,...cultivationTiers].some(t=>t.id===selected)) return;
    p.tier=selected;
    c.progress=1;
    init.rootTiers={};
    init.rootProgress={...fill(p.spiritRoots.rootIds,1),[daoBarId]:1};
  }
  if (apply('artifacts')) {
    const list=item?artifacts.filter(a=>a.id===item):artifacts;
    if (!list.length) return;
    Object.assign(e.artifacts.levels,fill(ids(list),level));
  }
  if (apply('gear')) {
    const list=item?equipmentItems.filter(a=>a.id===item):equipmentItems;
    if (!list.length) return;
    e.inventory=[...new Set([...e.inventory,...ids(list)])];
    e.bagExtra=m[bagExtraKey]=bagMaxSize-bagBaseSize;
    for(const id of ids(list)) e.enhancements[id]=Math.max(e.enhancements[id]??0,10);
  }
  if (apply('materials')) {
    const keys=[...ids(equipmentMaterials),...ids(forgeBoosters)];
    if (item && !keys.includes(item)) return;
    for(const id of new Set(item?[item]:keys)) m[id]=(m[id]??0)+amount;
    if (!item) for(const plan of studyPlans) m[learnedPlanKey(plan.id)]=1;
  }
  if (apply('stones')) p.currency.linhThach+=action==='all'?1000000:amount;
  if (apply('alchemy')) {
    init.learned=true;
    c.breakthroughPills+=amount;
    for(const group of [init.alchemy.materials,init.alchemy.pills])
      for(const key of Object.keys(group)) group[key]+=amount;
  }
  if (apply('skills')) {
    const learned=ids(getSkillCatalog('kiem-tu'));
    const mastery=fill(learned,masteryThresholds.at(-1));
    p.skills={...p.skills,learned,sword:{...p.skills.sword,learned:ids(swordPassives),mastery,confirmed:mastery}};
  }
  if (apply('tower')) p.tower=restoreTower({...p.tower,highest:towerFloors,points:100000,cosmetics:ids(towerCosmetics)});
  if (apply('mounts')) {
    const branches=[{journey:craneJourney,gear:craneGear,skills:craneSkills},...groundBranches];
    branches.forEach(({journey,gear,skills},i)=>{
      const id=randomUUID(), slots=[null,null,null,null];
      slots[i]={id,tier:5,trait:1,xp:craneXpThresholds.at(-1),bond:100,practice:100,healed:true,
        skills:ids(skills),manuals:ids(skills),gear:fill(ids(gear),4),gearOn:ids(gear),potential:[544,544,544,544]};
      p.journeys[journey]={activeId:id,slots,selected:i===0?'hac':false};
    });
  }
  return p;
}
