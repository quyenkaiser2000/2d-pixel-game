export function traceWalk(canWalk, x, y, dx, dy, stepSize = 2.5) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / stepSize));
  const stepX = dx / steps, stepY = dy / steps;
  for (let index = 0; index < steps; index++) {
    const nextX = x + stepX, nextY = y + stepY;
    if (!canWalk(nextX, nextY)) return {x,y,blocked:true};
    x = nextX;
    y = nextY;
  }
  return {x,y,blocked:false};
}

// Đòn đánh có bị vật chặn không, xét tới mép người mục tiêu chứ không tới tâm. Hai bên đã chạm nhau
// thì chân cờ hay gốc cây không chắn được, nếu không cả hai đứng sát nhau mà mãi không ai trúng ai.
export function strikeBlocked(canWalk, from, to, radius = 0) {
  const dx = to.x - from.x, dy = to.y - from.y, distance = Math.hypot(dx, dy);
  if (distance <= radius) return false;
  const reach = 1 - radius / distance;
  return traceWalk(canWalk, from.x, from.y, dx * reach, dy * reach).blocked;
}

// Chiêu giáng xuống hoặc nổ tại chỗ: chỉ xét vật chặn từ chỗ nổ ra. Rơi trúng ngọn cây, tảng đá thì
// chính vật đó không che được, tính từ mép của nó.
export function blastBlocked(canWalk, center, to, radius = 0) {
  const dx = to.x - center.x, dy = to.y - center.y, distance = Math.hypot(dx, dy);
  let edge = 0;
  while (edge < distance - radius && !canWalk(center.x + dx * edge / distance, center.y + dy * edge / distance)) edge += 2.5;
  if (edge >= distance - radius) return false;
  return strikeBlocked(canWalk, {x:center.x + dx * edge / distance, y:center.y + dy * edge / distance}, to, radius);
}

// Chiêu của người chơi có tới được con quái không. Quái ngoài đồng, quái bí cảnh và Trấn Uyên dùng chung,
// sửa luật trúng thì chỉ sửa ở đây.
// from: chỗ ra chiêu, xa nhất range. over: chỗ chiêu giáng xuống hoặc nổ, vật chặn xét từ đó.
// area: chiêu phủ kín cả vùng, nơi gọi đã xét quái nằm trong vùng nên trúng luôn.
// home, homeRange: tổ quái, đứng quá xa tổ thì không đánh được.
// sealed: trong bí cảnh luôn xét từ người ra chiêu, để không đánh vọng qua cửa phong ấn.
export function strikeReaches(canWalk, {from, to, radius, range, over, area, home, homeRange, sealed = false}) {
  if (area && !sealed) return true;
  const gap = point => Math.hypot(point.x - from.x, point.y - from.y);
  if (gap(to) > range || home && gap(home) > homeRange) return false;
  return !(over && !sealed ? blastBlocked(canWalk, over, to, radius) : strikeBlocked(canWalk, from, to, radius));
}

// A network step can include a turn along an obstacle between two updates.
export function clearAxisTurn(canWalk, previous, dx, dy) {
  for (const xFirst of [true, false]) {
    const first = traceWalk(canWalk, previous.x, previous.y, xFirst ? dx : 0, xFirst ? 0 : dy, 1);
    if (!first.blocked && !traceWalk(canWalk, first.x, first.y, xFirst ? 0 : dx, xFirst ? dy : 0, 1).blocked) {
      return true;
    }
  }
  return false;
}
