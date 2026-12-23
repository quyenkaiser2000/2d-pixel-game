import {ellipse,pixel,polygon} from '../../engine/pixels.js';
import {diamond,wash,TAU} from '../tong-mon/inlay-art.js';
import {jewel,mirrored} from '../tong-mon/seal-stone-art.js';
import {carve,gold,ink,line,pearl,sample,shape,star,tint} from './halls-stone.js';

const canvasTent=carve(316,209,71,g=>{
  wash(g,6,4,149,65,'#0c1c36b7');
  ellipse(g,'#0b1429a3',0,8,105,49);
  shape(g,[[-95,23],[-37,-44],[52,-57],[102,21],[52,52],[-55,52]],'#261f31');
  const peak=[0,-115];
  for(const s of [-1,1]){
    wash(g,s*92,30,61,23,'#030f23b0');
    ellipse(g,'#0e1e32c2',s*132,40,14,5);
    const cloth=tint(g,0,-115,s*100,52,'#6b3536','#c77249','#8f4743','#ffcb78','#9d4640');
    const shade=tint(g,s*31,0,s*101,0,'#5d3040','#623541','#ac5d46','#522b3b');
    const side=[peak,[4,-151],[52,-101],[74,-61],[103,23],[60,50]];
    shape(g,side.map(([x,y])=>[x*s,y]),shade);
    for(let j=0;j<4;j++){
      const pleat=sample(13,f=>[s*(32+(29+j*13)*f+7*Math.sin(f*3.14)), -98+(143-j*7)*f]);
      line(g,pleat,'#381d3375',4.2);
      line(g,pleat.map(([x,y])=>[x-s*2,y]),'#ffbd777d',1.2);
    }
    line(g,[[s*65,37],[s*96,17],[s*78,-38]],'#f1be81',1.6);
    for(let j=0;j<=5;j++){
      const x=s*(60+j*9),y=50-j*5+Math.sin(3*j)*2;
      ellipse(g,'#5b7b93',x,y,9,4);
      ellipse(g,'#c2dfec',x-1,y-2,8,3);
    }
    const at=(f,v)=>[s*(f*(55+v*5)+23*Math.sin(f*Math.PI)*(.72+v*.15)), -115+162*f+v*(3+Math.sin(f*Math.PI)*8)];
    shape(g,[peak,[59*s,53],...sample(15,f=>at(1-f,0))],cloth);
    line(g,sample(16,f=>at(f,.24)),'#ffca877a',1.3);
    line(g,[peak,[57*s,52]],gold,3);
    line(g,[[44*s,-13],[135*s,34]],'#2b1d24',3);line(g,[[44*s,-14],[135*s,33]],'#ddae6d');
    line(g,[[134*s,22],[135*s,42]],ink,6);line(g,[[133*s,22],[134*s,42]],'#c48e5f',2);
    line(g,[[s*2,-145],[s*54,-79],[s*78,-20],[s*95,26],[s*64,41]],'#db975d',2);
    line(g,[[s*16,-15],[s*52,-20]],'#381d2c',3);
    line(g,[[s*19,-15],[s*53,-20]],gold,1);
    line(g,[[s*52,-20],[s*62,4]],ink,2);
    diamond(g,s*62,4,3,6,gold);
  }
  polygon(g,tint(g,0,-60,0,49,'#150e21','#743034','#e88649'),[[0,-102],[34,42],[-34,42]]);
  for(let i=-3;i<=3;i++){
    pixel(g,-35,31+4*i,70,3,i%2?'#9c5848':'#cd8654');
  }
  line(g,[[-51,53],[0,-109],[51,53]],ink,5);
  line(g,[[-51,53],[0,-109],[51,53]],gold,2);
  const lip=v=>sample(32,t=>[(t-.5)*176,-72+v-28*(t*2-1)**4-9*(t*2-1)**2]);
  shape(g,[[0,-159],...lip(0)],tint(g,0,-153,0,-75,'#735367','#b5735c','#8d4141'));
  for(let u=2;u<32;u+=4){
    const [x,y]=lip(0)[u];
    const seam=sample(10,f=>[f*x, -159+f*(y+159)+6*Math.sin(Math.PI*f)]);
    line(g,seam,'#522e426e',4);
    line(g,seam.map(([a,b])=>[a-1.7,b]),'#ffe5ada1',1.2);
  }
  shape(g,lip(0).concat(lip(11).reverse()),'#35435c');
  line(g,lip(10),gold,2.2);
  line(g,lip(-2).map(([x,y],i)=>[x,y-2*Math.sin(i*.7)]),'#d8f4fa',5);
  mirrored(g,()=>line(g,[[0,-159],[28,-135],[66,-120],[88,-109]],pearl,2));
  for(let u=2;u<32;u+=3)diamond(g,...lip(5)[u],3,3,gold);
  for(const s of [-1,1]){
    const x=64*s;
    line(g,[[x,-79],[x,-44]],ink,2);
    line(g,[[x,-79],[x,-45]],gold,1);
    shape(g,[[x-5,-67],[x+5,-67],[x+6,-55],[x,-51],[x-6,-55]],
      tint(g,x-6,0,x+6,0,'#a94c33','#fff3b4','#ec924a'));
    wash(g,x,-59,24,26,'#ffbd567e');
    diamond(g,x,-45,2,5,pearl);
  }
  star(g,0,-103,20,pearl);jewel(g,0,-103,5,7,'#ffec98');
  line(g,[[0,-173],[0,-156]],ink,6);
  jewel(g,0,-170,5,10,'#f6c46e');
});

export function tent(g,{time,reduced}) {
  canvasTent(g,0,0);
  wash(g,0,18,52,52,'#ff8f495c');
  wash(g,0,42,reduced?54:54+Math.sin(time*4)*4,21,'#ffbf556b');
}

function ring(g,front) {
  for(let i=0;i<8;i++){
    const a=(front?0:Math.PI)+(i+.5)*Math.PI/8;
    const x=Math.cos(a)*35,y=Math.sin(a)*16;
    const w=i%2?6:8,h=6+(i*7)%5;
    shape(g,[[x-w,y],[x-w,y-h],[x+w*.66,y-h-2],[x+w,y],[x+1,y+2]],'#443849');
    polygon(g,front?'#a55f42':'#927272',[[x-w,y-h],[x,y-h-3],[x+w*.66,y-h-2],[x,y-h+3]]);
  }
}

const logs=carve(100,48,24,g=>{
  ellipse(g,'#191825',0,0,40,18);
  ring(g,false);
  for(const v of [-1,1]){
    line(g,[[-23,v*-10],[23,v*10]],ink,9);
    line(g,[[-23,v*-10],[23,v*10]],'#853f2e',6);
    line(g,[[-23,v*-10-2],[23,v*10-2]],'#f27e39',2);
    ellipse(g,'#ed8b4c',23*v,10,3,4);
  }
});
const stones=carve(100,26,24,g=>ring(g,true));

export function fire(g,{time,reduced}) {
  const t=time*(reduced?.8:3.4);
  wash(g,0,2,147,77,'#fa7e2f78');
  logs(g,0,0);
  wash(g,0,-17,81+Math.sin(t)*5,81,'#ff8329b5');
  for(let i=-3;i<=3;i++) {
    const a=i*4.23+t*1.46;
    const x=i*6,y=3-Math.abs(i)*1.7;
    const h=54+8*Math.sin(a)+7*Math.sin(t*2+i)-Math.abs(i)*9;
    const strand=(f,s,k)=>[x+(5*Math.sin(6*f-a)+6*Math.sin(t*.8+i))*f+9*s*(1-f*f)*k,y-h*f];
    for(const [c,k] of [['#ef4c24cd',1],['#ffad32',.74],['#fff6a4',.48]]){
      polygon(g,c,sample(9,f=>strand(f,-1,k)).concat(sample(9,f=>strand(1-f,1,k))).map(([u,v])=>[u,k*v]));
    }
  }
  if(!reduced)for(let i=0;i<17;i++){
    const f=(i*.317+time*(.45+.08*(i%5)))%1;
    const x=15*Math.sin(i*17)+7*f*Math.sin(i+time*3)+16*f*f;
    const y=-8-(67+i%4*12)*f;
    if(i%4===0) wash(g,x,y-39,12+f*17,19+f*17,'#b0856840');
    pixel(g,x,y,2*(1-f),3*(1-f),i%2?'#ffbc49':'#fff198');
  }
  stones(g,0,0);
}
