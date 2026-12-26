import {ink,line} from '../maps/dong-bang-mach/halls-stone.js';
import {outline,beveled} from '../maps/tong-mon/inlay-art.js';
import {at,waveSeal} from './craft.js';

export function swordHall(g){
  for(const s of [-1,1])for(const side of [-1,1]){
    at(g,480+s*318,360+side*174,1,()=>{
      g.scale(-s,-side);
      const key=[[0,52],[0,0],[82,0],[82,11],[16,11],[16,34],[45,34],[45,23],[29,23]];
      line(g,key,ink,6);line(g,key,'#dbac62',2.5);
    });
  }
  for(const d of [0,6,18])outline(g,beveled(480,360,382-d,227-d,46),'#d2a655',1.5);
  // Ten bronze sword channels converge on the burial seal.
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5;
    at(g,480,358,1,()=>{
      g.scale(1,.68);g.rotate(a);
      const p=[[62,0],[161,-8],[185,0],[161,8]];
      outline(g,p,ink,5);outline(g,p,'#edc77f',2);
      line(g,[[172,-17],[164,0],[172,17]],'#e4c07f',5);
      line(g,[[169,0],[213,0]],ink,8);line(g,[[169,0],[213,0]],'#d69b50',4);
    });
  }
  waveSeal(g,480,358,80,.61,10,'#e5b463');
}
