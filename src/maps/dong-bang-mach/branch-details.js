import {ellipse,randomFrom} from '../../engine/pixels.js';
import {wash,arc,TAU} from '../tong-mon/inlay-art.js';
import {carve} from './halls-stone.js';
import {projectY} from './layout.js';
export {mineProps} from './mine-cart.js';

const bed=carve(197,68,63,g=>{
  const rng=randomFrom(6310);
  wash(g,0,4,98,53,'#0a2a38da');
  for(let i=0;i<3;i++)ellipse(g,['#173944','#32454b','#284044'][i],0,5-i*3,86-i*3,42-i*3);
  for(let i=0;i<24;i++){
    const a=TAU*i/24;
    arc(g,0,3,84,40,a,a+.24,i%3?'#475865':'#526670',7);
    arc(g,0,0,84,40,a,a+.24,i%3?'#788c86':'#a0b9b1',5);
    arc(g,0,-1,84,40,a,a+.24,'#b2d4c5',1);
  }
  for(let i=0;i<125;i++){
    const a=rng()*TAU,r=Math.sqrt(rng());
    ellipse(g,i%2?'#6f9a742f':'#121c2b75',r*74*Math.cos(a),r*33*Math.sin(a),rng()*6+1,2.8);
  }
  wash(g,-13,-5,80,46,'#2ab2854d');
});
export function drawBeds(g,bounds,beds){
  for(const {x,y,w,h} of beds){
    const v=projectY(x,y);
    if(x+106<bounds.left||x-106>bounds.right||v+60<bounds.top||v-60>bounds.bottom)continue;
    g.save();g.translate(x,v);g.scale(w/160,h/75);bed(g,0,0);g.restore();
  }
}
