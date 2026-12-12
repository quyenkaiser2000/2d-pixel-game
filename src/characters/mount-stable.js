import {craneJourney,mountSlotCount,craneAptitude} from './crane.js';
import {deerBranch} from './deer.js';
import {tigerBranch} from './tiger.js';

export const groundBranches=[deerBranch,tigerBranch];
export const groundByKind=kind=>groundBranches.find(branch=>branch.kind===kind);
export const groundByMount=id=>groundBranches.find(branch=>branch.mountIds.includes(id));
export const groundBySite=site=>groundBranches.find(branch=>branch.sites.includes(site));
export const journeyKeys=[craneJourney,...groundBranches.map(branch=>branch.journey)];

export function setDefaultMount(player,kind) {
  for (const {journey,kind:species} of groundBranches) {
    const stable=player.journeys[journey];
    if (stable) stable.selected=species===kind;
  }
  const cranes=player.journeys[craneJourney];
  if (cranes) cranes.selected=kind==='crane'?'hac':'con';
}

export function mountStableSlots(player) {
  const rosters=journeyKeys.map(key=>player?.journeys?.[key]?.slots).filter(Boolean);
  return Array.from({length:mountSlotCount-1},(_,index)=>rosters.find(slots=>slots[index])?.[index]??null);
}

// The companion can occupy another stable slot of the ridden species.
export function otherCompanion(player) {
  for (const {kind,journey} of [{kind:'crane',journey:craneJourney},...groundBranches]) {
    const stable=player.journeys[journey];
    const animal=stable?.slots?.find(slot=>slot?.deployed && slot.id!==stable.activeId);
    if (animal) return {kind,animal:{...animal,aptitude:craneAptitude(animal)}};
  }
  return null;
}

export function setMountCompanion(player,companion,deployed) {
  if (deployed) {
    for (const mount of mountStableSlots(player)) if (mount && mount!==companion) mount.deployed=false;
  }
  companion.deployed=deployed;
}
