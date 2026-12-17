// Geometry is frozen at the warning so players can leave it before impact.
export const kingArts={
  roar:{label:'Lang Vương Hống',windup:.95,power:.65,radius:66},
  frost:{label:'Băng Nha',windup:.9,power:1.5,length:145,width:15},
  pack:{label:'Triệu hồi lang đàn',windup:1.35,power:1.25,length:115,width:12},
  triple:{label:'Tam Liên Vồ',windup:.52}
};
export const rotation=['roar','frost','pack','triple'];

export function lanes(wolf) {
  const {x,y,dx,dy,art}=wolf;
  if (art==='frost') return [{x,y,dx,dy}];
  if (art!=='pack') return [];
  return [-1,1].map(sign=>({
    x:x-dy*sign*42,y:y+dx*sign*42,
    dx:dx*.8+dy*sign*.6,dy:dy*.8-dx*sign*.6
  }));
}

export function inKingArt(wolf,point) {
  const skill=kingArts[wolf.art];
  if (skill.radius) return Math.hypot(wolf.x-point.x,wolf.y-point.y)<=skill.radius;
  return lanes(wolf).some(line=>{
    const x=point.x-line.x,y=point.y-line.y,d=x*line.dx+y*line.dy;
    return d>=0 && d<=skill.length && Math.abs(x*line.dy-y*line.dx)<=skill.width;
  });
}
