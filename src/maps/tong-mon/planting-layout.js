import {ascentLandings,entranceCourt} from './ascent-layout.js';
import {onHerbHallCourt} from './herb-hall-layout.js';
import {behindIslandHall,islandWaterAt,onIslandCourt,onSwordBed,sealPlaza,swordPlaza} from './island-layout.js';
import {herbGarden,stairs} from './layout.js';
import {moonTerrainMargin} from './moon-layout.js';
import {inTowerGrounds} from '../../tower/site.js';
import {hallCliff,insideCourt,skywalk,terraces,upperCourt} from './plaza-layout.js';

const {plinth,platform}=swordPlaza;
const {terrace}=sealPlaza;
const masonry=[...terraces,entranceCourt,...ascentLandings,skywalk.west,skywalk.east,herbGarden,platform,
  {...plinth,h:plinth.bottom-plinth.y}, {...terrace,h:terrace.bottom-terrace.y},
  {x:hallCliff.x,y:0,w:hallCliff.w,h:upperCourt.y},
  ...stairs.map(({x,top,bottom,width})=>({x:x-width/2-12,y:top,w:width+24,h:bottom-top+5}))];

export function canGrowWildPlant(land,x,y,clearance=0) {
  if(inTowerGrounds(x,y)) return false;
  if(land.marginAt(x,y)<8 || land.onRoad(x,y,6+clearance) || land.nearBridge(x,y)) return false;
  if(masonry.some(bounds=>insideCourt(x,y,bounds,clearance))) return false;
  if(moonTerrainMargin(x,y)>=-clearance || onHerbHallCourt(x,y,clearance) || behindIslandHall(x,y)) return false;
  return !onIslandCourt(x,y,clearance) && !islandWaterAt(x,y,clearance) && !onSwordBed(x,y,clearance);
}
