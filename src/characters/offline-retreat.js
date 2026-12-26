import {barSeconds,practiceCultivation,secondsToFull} from './intro-cultivation.js';
import {canCultivateTier} from '../quests/chapter-one.js';
import {featureLevels,realmLevel} from './realm.js';

const dayMs=86400000, offset=7*3600000;
const dayOf=at=>Math.floor((at+offset)/dayMs);
export const sameDay=(a,b)=>dayOf(a)===dayOf(b);
const dayEnd=at=>(dayOf(at)+1)*dayMs-offset;
// Mỗi ngày: 3 giờ vận công online trong nước Linh Trì và 60 phút tu offline, đặt lại lúc 0 giờ Việt Nam.
// Hai quỹ tách nhau. Tu vi và dung hợp hành dùng chung, vì cùng là ngồi vận công.
export const poolQuota=3*3600000;
export const quota=3600000;
const realmOf=player=>player.journeys.realm ??= {kept:Object.keys(featureLevels)};

export function poolLeft(player,now) {
  const record=player.journeys?.realm?.pool;
  return record?.day===dayOf(now) ? Math.max(0,poolQuota-record.used) : poolQuota;
}

// Cộng tu vi cho khoảng [from, until] của một lượt vận công online. Trong Linh Trì chỉ tính tới hết quỹ của từng ngày
// và chỉ trừ thời gian thực dùng. Ngoài Linh Trì không giới hạn.
export function practiceSpan(player,from,until,inPool) {
  if (!inPool) return {ms:until-from,gained:practiceCultivation(player,(until-from)/1000,false)};
  let ms=0;
  for (let at=from;at<until && player.cultivation.progress<1;) {
    const end=Math.min(until,dayEnd(at)), left=poolLeft(player,at);
    const use=Math.min(end-at,left,Math.ceil(secondsToFull(player)*1000));
    if (use>0) {
      if (!practiceCultivation(player,use/1000,true)) break;
      realmOf(player).pool={day:dayOf(at),used:poolQuota-left+use};
      ms+=use;
    }
    at=end;
  }
  return {ms,gained:ms>0};
}

export function remaining(player,now) {
  const record=player.journeys?.realm?.retreat;
  return record?.day===dayOf(now) ? Math.max(0,quota-record.used) : quota;
}

// Chỉ gọi khi thoát lúc đang vận công trong nước Linh Trì, hoặc đứng trong nước mà đã dùng hết quỹ online hôm nay.
export function leavePool(player,at) {
  if (realmLevel(player.tier)<1 || !canCultivateTier(player) || player.cultivation.progress>=1) return false;
  realmOf(player).retreat={day:dayOf(at),used:quota-remaining(player,at),since:at,element:player.cultivation.initiation.element};
  return true;
}

// Như settleRetreat, kèm mọi số để bảng báo ghi đúng số của máy chủ, kể cả khi không nhận được gì:
// vắng bao lâu, tính được bao lâu, thanh nào, từ đâu tới đâu, và vì sao không tính đủ.
// stop: 'quota' hết 60 phút trong ngày, 'full' đã đầy, 'changed' đã đổi Linh căn, không có là tính đủ.
export function claimRetreat(player,now) {
  const {element}=player.cultivation.initiation, from=player.cultivation.progress;
  const record=player.journeys?.realm?.retreat;
  const away=Math.max(0,now-record?.since), changed=record?.element!==element;
  const ms=settleRetreat(player,now);
  if (ms===undefined) return;
  const to=player.cultivation.progress;
  const stop=changed ? 'changed' : to>=1 ? 'full' : ms<away ? 'quota' : undefined;
  return {ms,away,element,from,to,...(stop && {stop})};
}

export function settleRetreat(player,now) {
  const record=player.journeys?.realm?.retreat;
  if (!Number.isFinite(record?.since)) return;
  const {since,element}=record;
  delete record.since;
  const {initiation}=player.cultivation;
  if (element!==initiation.element || since>=now) return 0;
  let gained=0;
  // Mỗi ngày vắng mặt có 60 phút riêng. Thanh Trúc Cơ dài hơn một ngày hạn mức nên có thể gom nhiều ngày, dừng khi đầy một thanh.
  for (let at=since;at<now && player.cultivation.progress<1;) {
    const day=dayOf(at), end=Math.min(now,dayEnd(at));
    const available=remaining(player,at);
    const ms=Math.min(end-at,available,Math.ceil((1-player.cultivation.progress)*1000*barSeconds(player)));
    if (ms>0) {
      const stones=initiation.stoneTime;
      initiation.stoneTime=0;
      const ok=practiceCultivation(player,ms/1000,true);
      initiation.stoneTime=stones;
      if (!ok) break;
      gained+=ms;
      Object.assign(record,{day,used:quota-available+ms});
    }
    at=end;
  }
  return gained;
}
