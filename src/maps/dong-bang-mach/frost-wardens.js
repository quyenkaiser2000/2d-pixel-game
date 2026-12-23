import {clamp,ellipse} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {diamond,wash} from '../tong-mon/inlay-art.js';
import {jewel,stoneCourse} from '../tong-mon/seal-stone-art.js';
import {bronze,carve,gold,ink,jade,line,marble,schist,tint} from './halls-stone.js';
import {temple} from './layout.js';

// A carved snow fox sits on each lamp. Artwork faces right. The stone stays
// still: only the light in its pupil and a wisp from the wick follow the hero.
const ice=['#f3ffff','#abcada','#5e8ca8','#355478'];
const shade=['#b2ddea','#567b9d','#2c4967','#12233d'];
const white=['#ffffff','#daeffa','#82aec7','#536d96'];
function cut(g,d,color,w=1){
  g.strokeStyle=color;g.lineWidth=w;g.stroke(new Path2D(d));
}
function carvePart(g,d,y,h,palette=ice){
  const p=new Path2D(d);
  g.fillStyle=tint(g,0,y,0,y+h,...palette);g.fill(p);
  g.save();g.clip(p);
  g.translate(.5,1.5);g.strokeStyle='#d9ffffaa';g.lineWidth=2.5;g.stroke(p);
  g.translate(-.5,-3);g.strokeStyle='#13243c91';g.stroke(p);g.restore();
  g.strokeStyle=ink;g.lineWidth=1.4;g.stroke(p);
}
function gilt(g,d){
  cut(g,d,ink,3.6);cut(g,d,'#b37d46',2.4);
  g.save();g.translate(0,-.7);cut(g,d,'#ffe5a0',1.3);g.restore();
}
const warden=carve(154,183,24,g=>{
  const base=(r,d,b,h,m)=>stoneCourse(g,0,r,d,r*.37,b,h,m);
  base(23,21,0,5,schist);base(22,19,5,8,marble);base(20,18,8,11,bronze);
  base(17,16,11,38,schist);
  g.fillStyle=tint(g,-10,0,10,0,'#c25b37','#ffcb6b','#fffdd8','#ffbb68','#ac4c2e');
  g.fillRect(-9,-29,18,23);
  for(const x of [-8,-5,5,8])line(g,[[x,-30],[x,-6]],'#653639',1);
  for(const y of [-26,-10])line(g,[[-9,y],[9,y]],'#723f35',1);
  diamond(g,0,-18,4,7,'#fff8c9');
  base(19,16,37,41,bronze);base(25,21,41,46,schist);base(26,22,46,50,marble);
  ellipse(g,'#102137b4',-2,-50,22,8);
  // The rear tail rises behind the shoulder; the other coils around the hock.
  carvePart(g,'M-7 -55C-53 -47 -29 -95 -55 -119Q-37 -117 -31 -98L-31 -107Q-10 -85 -7 -55Z',-119,64,shade);
  cut(g,'M-49 -113Q-29 -95 -23 -72M-36 -93Q-28 -89 -24 -83','#cdf4ff',1.5);
  carvePart(g,'M-2 -52Q-47 -43 -54 -68Q-68 -85 -57 -101C-55 -88 -49 -86 -40 -81L-45 -91Q-30 -84 -26 -68Z',-100,53);
  cut(g,'M-57 -94Q-54 -80 -38 -74Q-46 -75 -52 -79Q-43 -61 -23 -59','#e1f9ff',2);
  carvePart(g,'M12 -52L-10 -50Q-28 -51 -22 -70Q-17 -81 -15 -90L-20 -88Q-9 -96 -9 -107L19 -107L22 -83L18 -71Z',-106,59,shade);
  carvePart(g,'M16 -80Q25 -72 22 -59L27 -55Q31 -51 26 -51L15 -51L11 -77Z',-81,33);
  carvePart(g,'M-2 -81L9 -85L9 -58Q16 -54 13 -49H1Q-4 -52 -2 -59Z',-82,35,white);
  carvePart(g,'M-21 -54Q-26 -81 -10 -79Q4 -77 -8 -57Q2 -56 0 -51H-18Z',-80,31);
  carvePart(g,'M-4 -47C-29 -42 -46 -52 -54 -68Q-39 -58 -35 -64Q-27 -56 -16 -58Q-8 -58 -4 -47Z',-67,26,white);
  cut(g,'M-45 -59Q-27 -48 -11 -51M-26 -56Q-19 -51 -12 -54','#edfaff',1.3);
  cut(g,'M5 -49L5 -52M9 -49L9 -52M22 -51L22 -54M25 -51L25 -53',ink);
  // Ruffs overlap down the throat. The chain rests on the lowest tuft.
  carvePart(g,'M-7 -111Q-12 -99 -23 -94L-14 -94Q-18 -87 -21 -84L-9 -88L-12 -80L-4 -85L2 -74L6 -79L14 -69L21 -83L25 -79Q26 -88 22 -94L27 -90Q27 -105 19 -109Z',-111,43,white);
  cut(g,'M-13 -95Q-11 -86 0 -85L-3 -89Q4 -85 7 -80M18 -87L21 -96L20 -91','#4a7493',1.5);
  gilt(g,'M-10 -89Q-1 -77 13 -78Q22 -78 24 -86');
  jewel(g,12,-77,4,7,jade);
  carvePart(g,'M12 -114Q15 -129 31 -135L25 -122L26 -125L24 -110Z',-135,27,shade);
  carvePart(g,'M-7 -107Q-17 -114 -17 -138Q-5 -131 0 -123L3 -126L6 -120Q15 -122 22 -115L25 -106L38 -100Q35 -91 20 -91L13 -89L9 -92L-4 -97L-16 -95L-12 -100L-21 -102Z',-132,43);
  carvePart(g,'M-12 -132L1 -115Q-6 -111 -9 -118Z',-132,21,shade);
  carvePart(g,'M-13 -103L-3 -105Q3 -99 12 -99L20 -104L35 -100L32 -96L23 -93L14 -92L3 -96L-10 -96L-6 -99Z',-105,14,white);
  cut(g,'M11 -98Q18 -94 23 -95L31 -97M33 -100L37 -99L35 -97',ink,2);
  cut(g,'M0 -110L11 -107L16 -102Q6 -101 0 -110M23 -109L24 -106',ink,2.6);
  cut(g,'M3 -108L12 -105L13 -103L8 -104Z',jade,1.6);
  gilt(g,'M-4 -119Q9 -119 17 -111L22 -116');
  jewel(g,17,-112,3.2,5,jade);
  cut(g,'M-13 -134L-9 -127M19 -121L28 -132M-19 -60Q-21 -73 -13 -76','#e9ffff',1.3);
  wash(g,0,-18,23,26,'#ffa54491');
});

const breath=carve(40,20,20,g=>wash(g,0,0,20,20,'#9ddffa9f'),1);
export function sentinel(g,{time,reduced,hero},s){
  const t=reduced?0:time;
  const dx=hero?(hero.x-temple.x)*-s+159:0,dy=hero?hero.y-temple.y-115:0;
  const strength=hero&&!reduced?clamp(1-Math.hypot(dx,dy*1.55)/357,0,1):0;
  g.save();g.scale(-s,1);
  warden(g,0,0);
  const eye=10+strength*clamp((dx-36)/100,-1,1);
  ellipse(g,'#eaffff',eye,-105,1.6,1.15);
  if(graphics.light){
    g.globalCompositeOperation='lighter';
    wash(g,0,-18,55,52,'#ffac4455');wash(g,0,-18,14,21,'#ffeaa676');
    wash(g,eye,-105,12+12*strength,7+8*strength,'#71eaffbc');
    wash(g,12,-77,16,21,'#58e9ff95');
  }
  if(!reduced&&graphics.mist){
    const phase=(t+1.4*s+2)%5.7;
    const opacity=g.globalAlpha*(.32+strength*.41);
    for(let i=0;i<12;i++){
      const f=(phase-i*.062)/1.42;
      if(f<=0||f>=1)continue;
      const x=36+f*(37+i*.9),y=-97+f*(28-46*f+Math.sin(i*1.2+4*f)*11);
      g.save();g.translate(x,y);g.scale(.27+f*.8,.14+f*.55);
      g.globalAlpha=opacity*Math.sin(f*Math.PI);breath(g,0,0);g.restore();
    }
  }
  g.restore();
}
