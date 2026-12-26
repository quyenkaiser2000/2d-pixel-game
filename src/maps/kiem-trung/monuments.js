import {drawKeeper} from './keepers.js';
import {drawStele} from './stelae.js';
import {ellipse,pixel} from '../../engine/pixels.js';
import {gameFont} from '../../engine/game-font.js';
import {arc,beveled,outline,wash,TAU} from '../tong-mon/inlay-art.js';
import {bronze,carve,gold,ink,line,pearl,sample,schist,shape,tint} from '../dong-bang-mach/halls-stone.js';
import {jewel,mirrored,stoneCourse} from '../tong-mon/seal-stone-art.js';
import {drawBurial} from './burial-art.js';
import {blade,relic} from './relics.js';

const basalt=['#213044','#475467','#121a2d','#354a59','#73919c'];
const jade='#9effe5';
const base=(g,w,d,y,h,m)=>stoneCourse(g,0,w,d,w*.32,y,h,m);
const {sin}=Math;

function cornice(g,w,y){
  base(g,w,22,y,y+5,basalt);
  base(g,w-3,20,y+5,y+7,bronze);
  base(g,w+1,23,y+7,y+10,schist);
}

const censer=carve(90,74,20,g=>{
  cornice(g,27,0);
  mirrored(g,()=>{
    line(g,[[10,-19],[16,-7]],ink,7);line(g,[[10,-19],[16,-7]],gold,3);
    arc(g,21,-28,9,8,0,TAU,ink,5);arc(g,21,-28,9,8,0,TAU,gold,2);
  });
  shape(g,[[-18,-14],[-24,-24],[-21,-33],[21,-33],[24,-24],[18,-14]],tint(g,-25,0,24,0,'#965833','#cd9650','#633d34','#263039'));
  ellipse(g,gold,0,-32,24,7);ellipse(g,ink,0,-32,21,5);
  ellipse(g,'#a39b8a',0,-31,18,3);
  jewel(g,0,-20,3,5,jade);
  for(let j=-1;j<=1;j++){
    const x=j*7,y=-61+4*j*j;
    line(g,[[x*.45,-31],[x,y]],'#841f19',2);line(g,[[x*.59,-41],[x,y]],'#dba962',1.2);
    wash(g,x,y,6,6,'#ffa23dbb');pixel(g,x,y,2,2,'#fff0b9');
  }
});

const signs=new Map();
function marker(g,label){
  if(!signs.has(label)){
    signs.set(label,carve(128,65,12,c=>{
      const w=label.length*3+13;
      base(c,14,12,0,5,basalt);base(c,6,7,5,38,bronze);
      shape(c,beveled(0,-36,w,12,6),ink);
      outline(c,beveled(0,-36,w-2,10,5),gold,1);
      jewel(c,0,-51,3,5,jade);
      c.font=gameFont(11);c.textBaseline="middle";c.textAlign='center';c.fillStyle=pearl;
      c.fillText(label,0,-36,2*w-16);
    }));
  }
  signs.get(label)(g,0,0);
}

export function monument(g,p,t,reduced){
  if(p.kind==='guardian'||p.kind==='sentinel')return drawKeeper(g,p,t,reduced);
  if(p.kind==='rack'){
    for(const x of [-68,64]){g.fillStyle='#36262b';g.fillRect(x,-49,7,55);}
    for(const y of [-39,-12]){g.fillStyle='#532f27';g.fillRect(-74,y,148,8);g.fillStyle='#c09765';g.fillRect(-74,y,148,2);}
    for(let i=0;i<6;i++){
      g.save();g.translate(i*23-58,4);g.rotate(.08);g.scale(.28,.28);blade(g,i%2);g.restore();
    }
    return;
  }
  if(p.kind==='grave'||p.kind==='tip'||p.kind==='hilt')return drawBurial(g,p,t,reduced);
  if(p.kind==='marker')marker(g,p.label);
  if(p.kind==='cord'||p.kind==='stele'||p.kind==='tablet')return drawStele(g,p,t,reduced);
  if(p.kind==='censer'){
    censer(g,0,0);
    if(!reduced)for(let i=0;i<3;i++){
      const smoke=sample(18,s=>[(i-1)*6+sin(s*8-t*2+i*.55)*s*12+14*s,-57-s*62]);
      line(g,smoke,'#bcddd830',1.5);
    }
  }
  if(p.kind==='votive'){
    g.save();g.scale(.79,.79);relic(g,'cairn',2);g.restore();
    censer(g,0,0);
  }
}
