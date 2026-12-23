import {ellipse} from '../../engine/pixels.js';
import {arc,diamond,TAU,wash} from '../tong-mon/inlay-art.js';
import {carve,course,bronze,schist,marble,star,prism,line} from './halls-stone.js';

// A shattered altar beyond the lake, on axis with the portal. It only
// responds after victory. The usable exit is always at the centre of the ice.
export const vaultFloor=carve(795,200,197,g=>{
  wash(g,0,16,395,190,'#030d21e6');
  for(const [h,r,c] of [[10,362,'#19243e'],[3,360,'#64798e'],[0,345,'#243c58']]){
    ellipse(g,c,0,h,r,r*.455);
  }
  for(const [r,w,c] of [[353,2,'#c3e6fc'],[341,2,'#bd985d'],[300,3,'#d2ad74'],[291,3,'#83baca']]){
    arc(g,0,0,r,r*.455,0,TAU,c,w);
  }
  for(let i=0;i<36;i++){
    const a=TAU*i/36;
    const at=r=>[r*Math.cos(a),r*.455*Math.sin(a)];
    line(g,[at(304),at(357)],'#111c33',2);
    diamond(g,...at(321),7,4,'#d4bb91');
  }
  g.save();g.scale(1,.45);star(g,0,0,170,'#5b88a2');g.restore();
},1);
const reliquary=carve(379,193,71,g=>{
  course(g,146,0,14,schist,82);course(g,139,14,21,marble,77);
  course(g,123,21,47,schist,65);course(g,132,47,51,bronze,70);
  course(g,126,51,59,marble,62);
  for(let i=-3;i<=3;i++){
    const x=i*29;
    diamond(g,x,-10,7,9,'#162339');diamond(g,x,-10,4,6,'#83ccdf');
  }
  for(const s of [-1,1]){
    g.save();g.translate(s*78,-61);
    for(let i=0;i<4;i++){
      g.translate(s*8,0);g.rotate(s*.15);
      prism(g,0,-22,9,27+i*3,i);
    }
    g.restore();
  }
});
export function vault(g,{boss,time}){
  reliquary(g,0,0);
  const open=boss?.hp===0;
  g.globalAlpha*=open?1:.5;
  const y=-90+Math.cos(time*1.47)*6;
  wash(g,0,y,112,103,open?'#8ffce9d9':'#88bbff68');
  prism(g,0,y,18,38,time*.5);
  if(open)star(g,0,y,56,'#cbffffb7');
}
