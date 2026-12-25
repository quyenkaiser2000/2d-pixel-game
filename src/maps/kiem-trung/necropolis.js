import {canvas,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {diamond,wash} from '../tong-mon/inlay-art.js';
import {carve,line,shape,tint} from '../dong-bang-mach/halls-stone.js';
import {mound} from './layout.js';

const dark='#262539',lit='#bbbaca',slate='#606079',edge='#9694ad';
const {rx,height}=mound;
function drawMound(g){
  const rand=randomFrom(7083);
  const top=x=>-height*Math.sqrt(Math.max(0,1-(x/rx)**2));
  const ridge=[];
  for(let x=-rx;x<=rx;x+=4)ridge.push([x,top(x)-rand()*5]);
  shape(g,[...ridge,[rx,22],[-rx,22]],tint(g,-62,-180,0,15,'#827785','#5d5265','#332e44'));
  for(let j=0;j<4800;j++){
    const x=(rand()*2-1)*rx,y=top(x)+(20-top(x))*rand();
    pixel(g,x,y,rand()*5+1,rand()*2+1,j%3?'#241b3055':'#e6c8ba38');
  }
  for(let j=0;j<120;j++){
    const x=(rand()*2-1)*235,y=top(x)+rand()*95;
    line(g,[[x,y],[x+5,y+2],[x+12,y+1]],j%2?'#29263574':'#aca5b154',1.4);
  }
  for(let tier=0;tier<3;tier++){
    const radius=rx-6-tier*18;
    const at=a=>[radius*Math.cos(a),-(height-14-tier*31)*Math.sin(a)+tier*4];
    for(let j=0;j<39;j++){
      const a=j*Math.PI/39,b=(j+1)*Math.PI/39;
      const [x,y]=at(a),[u,v]=at(b);
      if(tier>0&&rand()<.31)continue;
      const h=4+rand()*6;
      shape(g,[[x,y],[u,v],[u+3,v+h],[x,y+h]],['#565365','#615c71','#46455b'][j%3],1);
      line(g,[[x,y],[u,v]],edge,1.5);
    }
  }
  for(const d of [-1,1]){
    for(let j=0;j<54;j++){
      const x=d*(175+rand()*88),y=26-(260-Math.abs(x))*.68-rand()*21,r=3+rand()*8;
      shape(g,[[x-r,y],[x-4,y-r],[x+r,y-4],[x+r-1,y+3],[x-4,y+5]],slate,1);
      line(g,[[x-r,y],[x-4,y-r],[x+r,y-4]],edge);
    }
  }
  wash(g,0,-21,233,95,'#9379df3d');
}
let barrow;
export function paintMound(g){
  if(!barrow){
    barrow=typeof OffscreenCanvas==='function'?new OffscreenCanvas(566,256):canvas(566,256);
    const ctx=barrow.getContext('2d');ctx.translate(283,210);drawMound(ctx);
  }
  g.drawImage(barrow,mound.x-283,mound.y-210);
}

// Stone guards rest both hands on the pommel, facing the processional way.
export const sentinel=carve(100,136,21,g=>{
  const metal=tint(g,-25,0,25,0,edge,slate,'#434158');
  for(const [w,y,c] of [[36,0,dark],[35,-5,slate],[31,-12,dark],[30,-16,edge]]){
    shape(g,[[-w,y-4],[-w+9,y-10],[w-9,y-10],[w,y-4],[w,y+7],[w-9,y+13],[9-w,y+13],[-w,y+7]],c,1.5);
    line(g,[[1-w,y+4],[9-w,y+8],[w-10,y+8],[w-1,y+3]],lit,1.4);
  }
  for(const d of [-1,1]){
    const x=d*12-4;
    shape(g,[[x-7,-36],[x+5,-36],[x+6,-23],[x+14,-18],[x+13,-14],[x-8,-15]],metal);
  }
  shape(g,[[-17,-71],[-32,-27],[-12,-20],[16,-28],[14,-67]],metal);
  for(let i=-2;i<=2;i++)line(g,[[i*5-6,-62],[i*9-8,-27]],dark,2);
  shape(g,[[-23,-83],[-5,-94],[17,-84],[11,-54],[-19,-54]],metal);
  for(let i=0;i<5;i++){
    const y=-75+i*6;
    line(g,[[-18,y],[0,y+4],[14,y]],dark,4);
    line(g,[[-18,y-1],[0,y+3],[14,y-1]],edge,1.6);
  }
  shape(g,[[-16,-103],[12,-106],[14,-91],[6,-84],[-15,-89]],'#403e54');
  shape(g,[[-21,-92],[-17,-109],[-5,-117],[9,-112],[17,-102],[2,-101],[-4,-89]],metal);
  line(g,[[-18,-107],[-6,-117],[8,-112]],lit,2);
  line(g,[[-6,-114],[0,-103],[15,-102]],lit,2);
  line(g,[[5,-97],[12,-98]],'#cdc5ec',2);
  shape(g,[[0,-114],[-10,-127],[-27,-123],[-32,-112],[-18,-118],[-9,-114]],slate);
  for(let i=0;i<3;i++){
    const y=-87+i*6;
    shape(g,[[-31,y+11],[-23,y],[-10,y-1],[-5,y+10],[-22,y+8]],metal,1.4);
    line(g,[[-30,y+9],[-23,y],[-10,y-1]],lit,1.4);
  }
  shape(g,[[15,-59],[25,-59],[21,-13]],'#494866');
  polygon(g,lit,[[16,-58],[20,-58],[21,-15]]);
  line(g,[[20,-78],[20,-54]],dark,6);
  line(g,[[10,-58],[30,-58]],lit,4);
  diamond(g,20,-58,4,5,'#a795c9');
  shape(g,[[-23,-70],[-17,-58],[19,-67],[22,-77],[-10,-72]],metal);
  for(let i=0;i<4;i++)line(g,[[i*5-8,-71],[i*5-6,-62]],dark,2);
  for(const y of [-74,-68]){
    ellipse(g,dark,20,y,7,5);
    ellipse(g,edge,19,y-1,6,3);
  }
  diamond(g,20,-80,5,5,lit);
  const rand=randomFrom(903);
  for(let i=0;i<190;i++){
    const y=-111+rand()*84,x=(rand()-.5)*(y<-85?19:31)-5;
    pixel(g,x,y,1+rand()*1.5,1+rand(),i%2?'#eceaff50':'#211e3959');
  }
  line(g,[[-16,-43],[-10,-37],[-14,-35],[-10,-29]],dark,1.2);
  diamond(g,-5,-56,4,4,edge);
});
