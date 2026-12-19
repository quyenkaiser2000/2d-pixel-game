import {loadout} from './beast-gear.js';
import {craneXpThresholds} from './crane.js';
import {defaultAnimal,groundBranches,mountStableSlots} from './mount-stable.js';
import {growth} from './spirit-growth.js';

export const keys=['attack','maxHp','defense','maxStamina','maxQi'];
const weights={tiger:[1.4,.9,1,1,1],deer:[1,1.2,1,1,1.4],crane:[1.1,1,.9,1.4,1],kun:[.9,1.3,1.4,1,1]};
export const levelOf=a=>craneXpThresholds.filter(x=>x<=a.xp).length;
export function available(a,s=growth(a)) {
  return 3*(levelOf(a)-1)-s.values.reduce((x,y)=>x+y,0);
}
export function linkedPair(player) {
  if (!player.journeys) return [];
  const slots=mountStableSlots(player).filter(Boolean);
  if (!slots.length) return [];
  const main=slots.find(a=>a.spirit?.linked)??defaultAnimal(player,player.journeys.kun?.legacy);
  return [main,slots.find(a=>a!==main&&a.deployed)];
}
export function contribution(player,a,base,secondary=false) {
  const branch=groundBranches.find(b=>player.journeys[b.journey]?.slots?.some(item=>item?.id===a.id));
  const kind=branch?.kind??'crane';
  const rate=secondary?(a.tier>=(branch?.companionTier??3)?[0,0,0,10,12,15][a.tier]:0):25+5*a.tier;
  const s=growth(a);
  const strength=.064+.034*(a.tier-1)+.0012*(levelOf(a)-1)+.007*s.grade+
    ((a.bond??0)+s.heart)/50000+.005*s.trial;
  const points=available(a,s)<0?traitsZero:s.values;
  const kit=loadout(player,a,kind);
  const bonus=keys.map((key,i)=>{
    const pathBonus=(s.path===1&&i===0)||(s.path===2&&i===1) ? .15 : 0;
    const specialization=[[],[0],[1,2],[3,4]][s.gift].includes(i) ? .12 : 0;
    const factor=specialization+weights[kind][i]*(.85+s.aptitude[i]/400+pathBonus)+points[i]/500;
    return Math.round(base[key]*(Math.min(.18,strength*factor*rate/100)+Math.min(.10,kit.stats[i]/1000)*rate/100));
  });
  return {rate,bonus,kind};
}
const traitsZero=[0,0,0,0,0];
export function resonate(player,base) {
  const result={...base};
  linkedPair(player).forEach((a,index)=>{
    if (!a) return;
    const {bonus}=contribution(player,a,base,index===1);
    keys.forEach((key,i)=>result[key]+=bonus[i]);
  });
  return result;
}
