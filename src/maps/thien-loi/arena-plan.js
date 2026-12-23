// World units, before projecting the five courses onto the summit.
export const arena={name:'Cửu Thiên Lôi Đài',x:4200,y:672,w:680,h:410,cut:172,run:60,rise:30,steps:5};
export const sockets=[[-527,-234],[527,-234],[-527,234],[527,234]];
export const tipHeight=i=>i<2?330:190;
export const isArena=(x,y)=>x===arena.x&&y===arena.y;
export function apronDistance(u,v){
  const dx=Math.abs(u)-arena.w,dy=Math.abs(v)-arena.h;
  return Math.max(dx,dy,(dx+dy+arena.cut)*Math.SQRT1_2);
}
