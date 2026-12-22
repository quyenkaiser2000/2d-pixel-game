import {tones} from './relief.js';
import {canvas} from '../../engine/pixels.js';
import {bridgeOffset} from '../tong-mon/bridges.js';
import {pier} from '../tong-mon/tran-uyen-art.js';
import {arc,diamond,outline,wash,TAU} from '../tong-mon/inlay-art.js';

const ink='#170f26',gold='#d4a878',bronze='#89614f';
const line=(g,points,c,w=1)=>outline(g,points,c,w,false);
// Rails are tall sprites, separated from the deck and sorted at the foot
// of each pier. Paint each curved segment just once at the same density as the deck.
export function bridgeRails(crossings){
  const rails=[];
  crossings.forEach((b,lane)=>{
    const at=(t,s)=>{
      const rail=b.rails[s<0?0:1];
      return bridgeOffset(b.along(rail.first+(rail.last-rail.first)*t),rail.lateral);
    };
    for(const s of [-1,1])for(let j=0;j<=4;j++){
      const [x,y]=at(j/4,s),h=j%2?32:46;
      const image=canvas(320,640),g=image.getContext('2d');
      g.setTransform(4,0,0,4,160-4*x,528-4*y);
      if(j){
        const sample=k=>at((j-1+k)/4,s);
        const edge=Array.from({length:13},(_,n)=>sample(n/12));
        for(const [offset,c,w] of [[3,ink,7],[0,bronze,4],[-2,gold,1]]){
          line(g,edge.map(([u,v])=>[u,v+offset]),c,w);
        }
        // Use alternating broad and edge-on links between the two capitals.
        for(let k=0;k<=13;k++){
          const t=k/13,[u,v]=sample(t),[px,py]=sample(Math.min(1,t+.02));
          const height=(78-h)*(1-t)+h*t-8-11*Math.sin(t*Math.PI);
          const slope=2*h-78-11*Math.PI*Math.cos(t*Math.PI);
          g.save();g.translate(u,v-height);g.rotate(Math.atan2(py-v-slope*.02,px-u));
          const a=k%2?1:2.5;
          arc(g,0,0,4.3,a,0,TAU,ink,3.3);arc(g,0,0,4.3,a,0,TAU,'#927881',1.8);
          arc(g,0,0,4.3,a,Math.PI,TAU,'#f4ce97',.85);
          g.restore();
        }
      }
      pier(g,x,y,h,10,true);
      wash(g,x,y-h-6,22,25,tones[lane]+'86');
      diamond(g,x,y-h-6,5,9,ink);diamond(g,x,y-h-6,3,7,tones[lane]);
      diamond(g,x,y-h-6,1,4,'#fffffa');
      rails.push({type:'rail',image,x,y,w:80,h:160});
    }
  });
  return rails;
}
