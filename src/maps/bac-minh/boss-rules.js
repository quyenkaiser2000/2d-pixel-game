export const kunArena=Object.freeze({left:1400,right:3260,top:620,bottom:1680});

const home=Object.freeze({x:2800,y:1130});
export const kunBoss = {
  id:'kun-boss',
  name:'Côn Tổ Bắc Minh',
  home,
  mouth:{x:home.x-361,y:home.y-23},
  flank:{x:home.x-180,y:home.y+81},
  focus:{x:home.x-145,y:home.y},
  maxHp:32_000,
  hitRadius:360,
  bodyHalfLength:220,
  lockRange:1180,
  // Điểm gần nhất trên thân (đầu tới giữa lưng) để chiêu khoá kiểm tầm và rơi trúng thân, không rơi xuống nước trống.
  bodyPoint(x) { return {x:Math.max(this.focus.x-160,Math.min(this.focus.x+345,x)),y:this.focus.y}; },
  tail:{name:'Vẫy Đuôi Triều',windup:1260,duration:650,recovery:1400,range:610,halfAngle:.93,damage:1.30},
  surge:{name:'Côn Xuyên Hải',windup:1450,duration:1640,recovery:1550,range:1050,halfWidth:46,depth:66,damage:1.68},
  breach:{name:'Trồi Khỏi Vực',windup:1600,duration:980,recovery:1860,radius:162,damage:1.85},
  tide:{name:'Hải Triều Lan',windup:1660,duration:2650,recovery:1700,radius:1350,halfWidth:54,damage:1.25}
};

export function inKunWaters(x,y) {
  return x>=kunArena.left && x<=kunArena.right && y>=kunArena.top && y<=kunArena.bottom;
}

export function tideRadius(progress) {
  return 52+(kunBoss.tide.radius-52)*progress;
}

export function kunAttackContains(attack,point,progress,previous=progress) {
  const dx=point.x-attack.x, dy=point.y-attack.y;
  if (attack.kind==='breach') {
    return previous<.43 && progress>=.43 && Math.hypot(dx,dy)<=kunBoss.breach.radius;
  }
  if (attack.kind==='tide') {
    const distance=Math.hypot(dx,dy);
    return distance>=tideRadius(previous)-kunBoss.tide.halfWidth && distance<=tideRadius(progress)+kunBoss.tide.halfWidth;
  }
  const along=dx*attack.dx+dy*attack.dy;
  if (attack.kind==='tail') {
    const distance=Math.hypot(dx,dy);
    return progress>=.31 && distance<=kunBoss.tail.range && along>=distance*Math.cos(kunBoss.tail.halfAngle);
  }
  const across=dx*attack.dy-dy*attack.dx;
  const {depth,halfWidth}=kunBoss.surge;
  return along>=Math.max(0,attack.length*previous-depth) &&
    along<=attack.length*progress && Math.abs(across)<=halfWidth;
}
