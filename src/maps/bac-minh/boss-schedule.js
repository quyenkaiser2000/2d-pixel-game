// Côn Tổ Bắc Minh chỉ xuất hiện theo khung giờ, tính theo giờ Việt Nam (UTC+7).
export const worldBossWindows = [
  {hour:12, minute:0, minutes:60},
  {hour:20, minute:0, minutes:60}
];

const hourMs = 60*60*1000, dayMs = 24*hourMs, offsetMs = 7*hourMs;

// Trả về khung đang mở (nếu có) và lần mở tiếp theo.
export function worldBossSchedule(now = Date.now(), windows = worldBossWindows) {
  const dayStart = Math.floor((now+offsetMs)/dayMs)*dayMs-offsetMs;
  const list = [];
  for (let day=-1; day<=2; day++) {
    for (const {hour,minute,minutes} of windows) {
      const start = dayStart+day*dayMs+hour*hourMs+minute*60_000;
      list.push({start,end:start+minutes*60_000});
    }
  }
  list.sort((a,b)=>a.start-b.start);
  const current = list.find(({start,end})=>start<=now && now<end);
  const next = list.find(({start})=>start>now);
  return {open:Boolean(current), windowStart:current?.start, closesAt:current?.end, opensAt:current ? undefined : next.start,
    nextStart:next.start};
}
