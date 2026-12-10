import {spawn as sect} from './tong-mon/layout.js';
import {spawn as retreat} from './tieu-vu/layout.js';
import {spawn as lake} from './lien-vu/layout.js';
import {spawn as market} from './vong-trieu/layout.js';
import {spawn as desert} from './sa-mac/layout.js';
import {spawn as lava} from './dung-nham/expedition-layout.js';
import {kheTrucLayout} from './khe-truc-layout.js';
import {sharedPveMaps} from './shared-pve.js';
import {retreatEntrance} from './cultivation-retreat.js';
import {tideExchange} from './harvest-sites.js';
import {rooms as iceRooms} from './dong-bang-mach/layout.js';

export const mapLandings=new Map([
  ['tong-mon',sect],['tieu-vu',retreat],['lien-vu',lake],['vong-trieu',market],['sa-mac',desert],
  ['dung-nham',lava],['khe-truc',kheTrucLayout.spawn],['rung-tuyet',[445,316]],
  ...Array.from(sharedPveMaps,([map,rule])=>[map,rule.spawn])
]);

export function travelPoint(from,to,{iceCleared=false}={}) {
  if (from==='tieu-vu') return to==='tong-mon' ? mapLandings.get(from) : undefined;
  if (to==='tieu-vu') return from==='tong-mon' ? [retreatEntrance.x,retreatEntrance.y] : undefined;
  if (from==='bac-minh') return to==='vong-trieu' ? mapLandings.get(from) : undefined;
  if (to==='bac-minh') return from==='vong-trieu' ? [tideExchange.x,tideExchange.y] : undefined;
  if (from==='dong-bang-mach' && iceCleared) return [iceRooms.lake.x,iceRooms.lake.y];
  return mapLandings.get(from);
}

export const atTravelPoint=(from,to,position,options)=>{
  const point=travelPoint(from,to,options);
  return point && position && Math.hypot(position.x-point[0],position.y-point[1])<=64;
};

export function mapLanding(from,to) {
  if (from==='tieu-vu' && to==='tong-mon') return [retreatEntrance.x,retreatEntrance.y+22];
  return mapLandings.get(to);
}
