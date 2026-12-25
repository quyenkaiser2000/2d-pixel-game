// Kết toán một lượt bí cảnh cho riêng từng người. Không gửi phần của đồng đội.
// outcome: 'cleared' hạ boss, 'timeout' hết giờ, 'wiped' cả đội gục hết lượt hồi sinh.
export const resultMs=60_000;
export const roomFailed=room=>Boolean(room?.outcome && room.outcome!=='cleared');

// Đồ nhận trong cả lượt, gộp theo món.
export function mergeGifts(gifts) {
  const totals=new Map();
  for (const {id,name,count} of gifts) {
    const kept=totals.get(id);
    if (kept) kept.count+=count;
    else totals.set(id,{id,name,count});
  }
  return [...totals.values()];
}

// Thưởng đã ghi xong hết thì mới gửi kết toán, để bảng không thiếu món.
export const resultReady=room=>Boolean(room.outcome) && (room.preview ||
  !room.saving && !room.batRewards.length && (room.outcome!=='cleared' || Boolean(room.completed)));

export function dungeonResult(room,accountId,{inside,returnMap,exact,now}) {
  const seat=room.roster.get(accountId);
  if (!seat || !room.outcome) return;
  // Rương boss: đã nhận, hết lượt trong ngày, đã bị loại trước khi boss gục, hoặc chưa góp sát thương.
  const chest=room.outcome!=='cleared' ? undefined : seat.chest ?? (seat.out ? 'out' : 'idle');
  return {t:'dungeon-result',run:room.id,dungeon:room.map,mode:room.mode,outcome:room.outcome,preview:room.preview||undefined,
    elapsed:Math.max(0,room.endedAt-room.openedAt),gifts:mergeGifts(seat.loot),chest,left:seat.left,first:seat.first||undefined,
    team:room.roster.size>1 || undefined,inside,returnMap,exact:exact||undefined,closesIn:inside?Math.max(0,room.closesAt-now):undefined};
}
