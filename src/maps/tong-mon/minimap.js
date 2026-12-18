import {danElder,guides,sites,spiritStone} from './layout.js';
import {retreatEntrance} from '../cultivation-retreat.js';
import {ring} from './plaza-layout.js';
import {towerKeeper} from '../../tower/site.js';

// Label placement around the crowded central court. Destinations always use world coordinates.
const left=new Set(['trainer','moon','library','warden','citadel','herb','great','small']);
const offsets={moon:-26,herb:25,instructor:-26};
function pin(item,kind,name=item.name) {
  const {x,y,id,style}=item;
  return {x,y,name,kind,left:left.has(id??style),dy:offsets[id??style]??0};
}

export const sectMarkers=[
  ...sites.filter(site=>site.name || site.style==='moon').map(site=>pin(site,'site',site.name??'Nguyệt Đài')),
  pin(ring,'site','Võ đài'),
  {...pin(spiritStone,'site',spiritStone.label),left:true,dy:-26},
  pin(retreatEntrance,'site',retreatEntrance.label),
  {...pin(towerKeeper,'site',towerKeeper.label),target:{x:towerKeeper.x,y:towerKeeper.y+17}},
  {...pin(danElder,'npc'),left:true,target:{x:danElder.x,y:danElder.y+20}},
  ...guides.map(guide=>pin(guide,'npc'))
];
