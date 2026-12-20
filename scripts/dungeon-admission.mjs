// Lượt ngày đổi lúc 00:00 theo giờ Việt Nam.
const dayOffset=7*60*60*1000;
export const admissionDuration=6*60*60*1000;
export const dungeonDay=now=>new Date(now+dayOffset).toISOString().slice(0,10);

export function dungeonView({id,dailyLimit},row,now) {
  return {id,limit:dailyLimit,used:row?.day===dungeonDay(now)?Number(row.used):0,
    active:Number(row?.admitted_until)>now};
}

export function nextDungeonAdmission(dungeon,row,now) {
  const {used,limit,active}=dungeonView(dungeon,row,now);
  if (active || used>=limit) return;
  return {day:dungeonDay(now),used:used+1,admitted_until:now+admissionDuration};
}
