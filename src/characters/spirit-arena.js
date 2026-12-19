// The arena is a separate, turn-based way to earn the same breakthrough.
export const arenaNames={tiger:'Hổ Vương',deer:'Ma Đằng',crane:'Phong Yêu',kun:'Hải Xà',sky:'Lôi Thần'};
export const laneNames=['trái','giữa','phải'];
export function newArena(tier) {
  return {hp:3,boss:5+tier*2,lane:1,turn:0,charge:0};
}
export function restoreArena(a) {
  if (!a || ![a.hp,a.boss,a.lane,a.turn,a.charge].every(Number.isInteger)) return;
  if (a.hp<1 || a.hp>3 || a.boss<1 || a.boss>11 || a.lane<0 || a.lane>2 ||
      a.turn<0 || a.turn>=15 || a.charge<0 || a.charge>2) return;
  return {hp:a.hp,boss:a.boss,lane:a.lane,turn:a.turn,charge:a.charge};
}
export function warning(q) {
  const a=q.arena;
  const sweep=a.turn%4===3;
  const danger=sweep?[0,1,2]:a.turn%4===2?[q.answer,(q.answer+1)%3]:[q.answer];
  return {sweep,danger};
}
export function arenaTurn(q,action) {
  const a={...q.arena};
  const {danger,sweep}=warning(q);
  if (action==='left') a.lane--;
  else if (action==='right') a.lane++;
  else if (action==='strike') {
    a.boss-=1+a.charge;
    a.charge=0;
  } else if (action!=='guard') return;
  if (a.lane<0 || a.lane>2) return;
  if (danger.includes(a.lane)) {
    if (action!=='guard') a.hp--;
    else if (sweep) a.boss--;
  } else if (action!=='strike') a.charge=Math.min(2,a.charge+1);
  a.turn++;
  return a;
}
