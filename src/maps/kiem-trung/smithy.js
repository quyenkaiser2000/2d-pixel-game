import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {diamond,wash} from '../tong-mon/inlay-art.js';
import {carve,line,shape,tint} from '../dong-bang-mach/halls-stone.js';
import {drawBrazier} from '../xich-diem/fire-art.js';
import {blade} from './relics.js';

const iron='#262434',rim='#a89a89',brass='#dc9656';
const stand=carve(152,112,12,g=>{
  for(const x of [-55,55]){
    ellipse(g,iron,x,0,10,6);
    ellipse(g,'#865235',x,-3,10,5);
    g.fillStyle='#44232a';g.fillRect(x-6,-91,12,89);
    g.fillStyle='#965135';g.fillRect(x-5,-89,4,84);
    for(const y of [-89,-74,-21,-9]){
      g.fillStyle=brass;g.fillRect(x-6,y,12,3);
    }
    diamond(g,x,-92,6,8,brass);
  }
  for(const y of [-72,-28]){
    g.fillStyle='#291b29';g.fillRect(-68,y,136,11);
    g.fillStyle='#834431';g.fillRect(-67,y+1,134,6);
    g.fillStyle=brass;g.fillRect(-67,y,133,2);
    for(const x of [-55,55])diamond(g,x,y+5,3,3,brass);
  }
  for(let i=-2;i<=2;i++){
    g.save();g.translate(i*19,-6);
    g.scale(.31,.36+.012*(2-Math.abs(i)));
    blade(g,1);g.restore();
    line(g,[[i*19-5,-23],[i*19,-20],[i*19+5,-23]],brass,2);
  }
});

const anvil=carve(118,82,16,g=>{
  ellipse(g,iron,0,0,30,11);
  g.fillStyle=tint(g,-29,0,29,0,'#854832','#472630','#281e2a');
  g.fillRect(-29,-27,58,27);
  for(let x=-25;x<27;x+=7)line(g,[[x,-24],[x+1,3]],'#2f1925',2);
  for(const y of [-22,-6]){
    ellipse(g,iron,0,y,30,9);
    ellipse(g,'#64515a',0,y-3,30,9);
    ellipse(g,'#452628',0,y-6,29,9);
  }
  for(let x=-24;x<29;x+=8)line(g,[[x,-17],[x+1,-9]],"#b66e48",1.2);
  line(g,[[-26,-4],[-14,0],[10,1],[26,-3]],rim,1.5);
  shape(g,[[-25,-27],[-13,-35],[-16,-46],[17,-46],[12,-36],[26,-28],[24,-23],[-24,-23]],iron);
  line(g,[[-23,-28],[-11,-35],[-13,-44]],rim,3);
  shape(g,[[-44,-53],[35,-53],[35,-41],[17,-40],[10,-36],[-16,-40],[-21,-46]],'#484050');
  shape(g,[[-48,-54],[-18,-61],[34,-61],[35,-52],[-25,-52]],'#999195');
  line(g,[[-47,-54],[-19,-61],[34,-61]],'#dac6ad',2);
  wash(g,0,-55,56,29,'#ff401595');
  polygon(g,'#fc451b',[[-42,-56],[-31,-60],[24,-58],[24,-53],[-29,-54]]);
  line(g,[[-41,-56],[-26,-58],[22,-56]],'#ffda6e',3);
  line(g,[[23,-56],[43,-55]],'#a84a2c',4);
  line(g,[[31,-56],[48,-68]],rim,2);
  line(g,[[31,-56],[49,-61]],rim,2);
});

const trough=carve(118,62,23,g=>{
  for(const [y,w,h,c] of [[0,52,18,iron],[-8,52,18,'#544553'],[-27,52,18,iron],[-30,52,18,rim],[-30,46,14,'#201c2b'],[-27,44,11,'#314451']]){
    ellipse(g,c,0,y,w,h);
    if(y===-8)g.fillRect(-52,-27,104,19);
  }
  for(let i=-3;i<=3;i++){
    const x=i*12,y=-27+i%2*4;
    line(g,[[x-5,y],[x+5,y]],i%2?'#e2955e':'#98abb3',1.5);
    diamond(g,x,-6-x*x*.004,2,3,brass);
  }
  for(const x of [-44,-29,29,44]){
    const y=-11-Math.abs(x)*.16;
    line(g,[[x,y],[x,y+21]],iron,5);
    line(g,[[x-1,y],[x-1,y+19]],rim,1);
    diamond(g,x,y+8,2,3,brass);
  }
  line(g,[[-36,-57],[12,-25]],'#251e2b',7);
  line(g,[[-35,-57],[12,-25]],'#ef8343',3);
  ellipse(g,"#ffad68",10,-26,11,1);
  wash(g,10,-26,24,9,'#ff713577');
});

const coal=carve(120,80,24,g=>{
  const rand=randomFrom(362);
  ellipse(g,'#130f1b',0,0,52,18);
  for(let i=0;i<105;i++){
    const y=-42+55*i/105,x=(rand()-.5)*88*Math.sqrt(1-((y+9)/36)**2);
    const r=4+rand()*6;
    shape(g,[[x-r,y],[x-r*.6,y-r],[x+4,y-r*.8],[x+r,y],[x+2,y+5]],i%4?'#272432':'#3a3441',1);
    line(g,[[x-r,y],[x-r*.6,y-r],[x+4,y-r*.8]],i%9?'#58505a':'#ff7325',1.6);
  }
});

export const tools={
  brazier:drawBrazier,weaponStand:stand,anvil,coal,trough
};
export function drawTool(g,p,t,reduced){
  if(p.kind==='brazier')return drawBrazier(g,reduced?0:t+p.x*.013,reduced,0);

  tools[p.kind](g,0,0);
  if(p.kind==='trough'&&graphics.mist){
    for(let i=0;i<15;i++){
      const f=(i/15+(reduced?0:t*.48))%1;
      wash(g,8+12*Math.sin(i*7+f*5)+14*f,-28-f*68,9+f*16,7+f*13,'#fff0d82c');
    }
  }
}
