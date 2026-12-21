import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {drawStoneChip} from '../tong-mon/rock-art.js';
import {wash,TAU} from '../tong-mon/inlay-art.js';
import {lotus} from './banks.js';
import {silk} from '../snow-hunt-ground.js';
import {camps,den,GRASS,WATER} from './layout.js';

const stones=['#23373a','#364b48','#51655b','#758776','#a0af85'];
const slate=['#26273b','#3a394f','#575772','#797894','#aeafbf'];
const nests=[...camps,[0,...den]];
function reeds(g,rand){
  ellipse(g,'#112f32a0',0,1,16,4);
  for(let i=-6;i<=6;i++){
    const h=7+rand()*19;
    polygon(g,i%2?'#648445':'#95ac5a',[[i,0],[i+2,0],[i*2.2,-h]]);
    if(i%4===0){
      g.fillStyle='#573f31';g.fillRect(i*2.2,-h-6,3,9);
      g.fillStyle='#eebc79';g.fillRect(i*2.2,-h-6,2,5);
    }
  }
}
// Each tile repeats the same seeded samples, including those crossing the edge.
export function drawHabitats(g,left,top,span,at){
  for(const [kind,x,y] of nests){
    if(x<left-300||x>left+span+300||y<top-200||y>top+span+200)continue;
    const rand=randomFrom(x*7381+y);
    wash(g,x,y,224,146,['#31223964','#7c883b2a','#248b8932'][kind]);
    for(let i=0;i<45;i++){
      const a=(i+rand())*TAU/45,r=127+rand()*71;
      const u=x+r*Math.cos(a),v=y+r*.68*Math.sin(a);
      if(at(u,v)!==GRASS)continue;
      if(i%7===0)wash(g,u,v,20,8,'#14233350');
      for(let n=0;n<2;n++)drawStoneChip(g,u+rand()*44-22,v+rand()*18-9,1.5+rand()**3*3,.22,kind?stones:slate);
      if(i%7===0){
        g.save();g.translate(u,v);
        if(kind)reeds(g,rand);
        else if(i%2===0)silk(g,rand);
        g.restore();
      }
    }
    if(!kind)continue;
    for(let i=0;i<120;i++){
      const u=x+rand()*490-245,v=y+rand()*380-190;
      if(at(u,v)!==WATER||at(u+12,v)!==WATER||at(u-12,v)!==WATER)continue;
      lotus(g,u,v,6+rand()*5,i%5===0,x<3600);
    }
  }
}
