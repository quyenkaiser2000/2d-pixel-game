// Heights are measured from the foot of the building, before projection.
// Each strike, travelling reflection and floor pulse uses the same clock.
export const west={x:2096,y:1480,base:1376,rise:346,period:9.1,phase:.9,entry:-200,skew:-.84,
  radius:225,offset:37,metal:'#e4ae68',light:'#ffc689',gem:'#d8a4ff',glow:'#be5aff',stone:'#352747'};
export const east={x:6296,y:1480,base:1376,rise:489,period:8.2,phase:2.6,entry:176,skew:.72,
  radius:230,offset:36,metal:'#aacde6',light:'#c2ffff',gem:'#77f4ff',glow:'#309dff',stone:'#102f50'};
export const halls=[west,east];
export function hallAt(x,y){
  return halls.find(h=>h.x===x&&h.y===y);
}
export function hallActive(hall,room){
  if(room?.open||room?.counts?.[2]===2)return false;
  if(room?.counts?.[2]!==1)return true;
  const survivor=room.dots?.find(p=>p[2]===2);
  return !survivor||(survivor[0]<4200)===(hall===west);
}
export const strikeAge=(hall,t)=>(t+hall.phase)%hall.period;
