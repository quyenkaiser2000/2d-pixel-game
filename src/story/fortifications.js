import {randomFrom} from '../engine/pixels.js';
import {ink,line,prism,course,bronze,schist} from '../maps/dong-bang-mach/halls-stone.js';
import {wash,outline,beveled} from '../maps/tong-mon/inlay-art.js';
import {at,chain,lantern,medallion,rail,shrine} from './craft.js';
import {monument} from '../maps/kiem-trung/monuments.js';
import {relic} from '../maps/kiem-trung/relics.js';
import {drawBasalt,drawOre} from '../maps/xich-diem/basalt.js';
import {drawBrazier} from '../maps/xich-diem/fire-art.js';

export function dam(g,upper){
  const hue=upper?'#ff7840':'#67f6de';
  g.fillStyle=upper?'#15254060':'#041e29aa';g.fillRect(72,84,816,500);
  for(const [d,c,w] of [[0,ink,10],[0,'#d7b576',2],[7,'#8aaea9',1],[22,'#a07a4d',2]]){
    outline(g,beveled(480,334,395-d,244-d,32),c,w);
  }
  for(const side of [-1,1]){
    const x=480+side*400;
    at(g,x,104,1,()=>{
      if(upper){g.scale(-side,1);g.rotate(Math.PI/2);rail(g,0,0,478);}
      else for(let i=0;i<3;i++)chain(g,0,i*160-30,0,i*160+130,28);
    });
    for(const y of [100,260,420,590])at(g,x,y,.72,()=>{
      if(upper)drawBrazier(g,0,true,0);
      else relic(g,'lamp');
    });
    if(upper){
      rail(g,side<0?80:590,87,290);
      at(g,480+side*290,78,.56,()=>monument(g,{kind:'guardian',flip:side>0},0,true));
    }else{
      for(let i=0;i<3;i++){
        const u=480+side*(166+i*86);
        chain(g,u,51,u-side*86,51,26);
        at(g,u,83,.78,()=>{course(g,30,0,9,schist);course(g,22,9,133,schist);course(g,27,34,40,bronze);});
      }
      for(let i=0;i<13;i++)wash(g,480+side*(90+i*23),100,52,35,'#4ac0b157');
    }
  }
  if(upper)at(g,480,82,1,()=>shrine(g,139,70,hue));
  if(upper)medallion(g,480,334,156,.64,8,'#f2be74','sword');
  else {
    for(let i=0;i<8;i++){
      const p=Array.from({length:54},(_,j)=>{
        const a=i*Math.PI/4+j*.04;
        return [480+Math.cos(a)*(99+j*4),334+Math.sin(a)*(56+j*2.2)];
      });
      line(g,p,'#081b29',10);line(g,p,'#317073',5);line(g,p,'#73cec5',1.3);
    }
    medallion(g,480,334,104,.6,12,hue,'wave');
  }
}

export function frozenSeal(g){
  const random=randomFrom(302);
  g.fillStyle='#102642';g.fillRect(108,85,744,471);
  for(let row=0;row<13;row++)for(let i=0;i<12;i++){
    const x=108+i*62,y=85+row*36;
    g.fillStyle=['#223959','#213755','#293e60','#283e5b'][Math.floor(random()*4)];
    g.fillRect(x,y,61,35);
    g.fillStyle='#8db1d33a';g.fillRect(x,y,60,1);
  }
  for(const s of [-1,1]){
    const x=480+s*344;
    for(let i=0;i<9;i++)prism(g,480+s*(148+i*20),32+random()*18,10+random()*10,18+random()*24,i);
    for(const h of [144,365,526])for(let i=0;i<4;i++)prism(g,480+s*(408+random()*32),h+random()*18,9,14+random()*24,i);
    chain(g,x,55,480+s*90,80,26);
    at(g,x,79,.82,()=>monument(g,{kind:'guardian',flip:s>0},0,true));
    for(const y of [207,420])at(g,480+s*399,y,.85,()=>relic(g,'lamp'));
    line(g,[[x,112],[480+s*235,207],[480+s*267,217],[480+s*168,262]],'#70d9ff73',2);
  }
  wash(g,480,320,420,268,'#1977b385');
  medallion(g,480,320,234,.67,12,'#76edff','ice');
  at(g,480,81,1,()=>shrine(g,132,67,'#65eaff'));
}

export function swordHall(g){
  for(const s of [-1,1]){
    for(const offset of [174,342]){
      at(g,480+s*offset,129,1,()=>{
        course(g,32,0,10,schist);course(g,22,10,188,schist);
        for(const h of [16,26,117,125])course(g,25,h,h+4,bronze);
      });
    }
    chain(g,480+s*174,23,480+s*342,23,35);
    at(g,480+s*253,125,.74,()=>monument(g,{kind:'sentinel',flip:s>0},0,true));
    for(const y of [273,458])at(g,480+s*397,y,.85,()=>drawBrazier(g,0,true,0));
    lantern(g,480+s*139,78,'#ff863c');
  }
  at(g,480,134,1,()=>shrine(g,171,108,'#ff8231'));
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
  medallion(g,480,358,70,.68,10,'#ffcc79','sword');
}

export function caldera(g){
  for(const [i,x] of [4,46,212,304,406,490,654,736,792,946].entries())
    at(g,x,93-i%3*12,1,()=>drawBasalt(g,{width:141,size:128+i%4*24,variant:i},0));
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const x=480+s*(460-Math.cos(i*1.35)*38),y=224+i*103;
      at(g,x,y,.85,()=>drawOre(g,{size:53+i%3*21,x:Math.abs(x),variant:i},0,true));
    }
  }
  const random=randomFrom(77);
  for(let i=0;i<34;i++){
    let a=i*6.28/34;
    const path=Array.from({length:6+Math.floor(random()*9)},(_,j)=>{
      a+=(random()-.5)*.065;
      return [480+(382-12*j)*Math.cos(a),342+(218-7*j)*Math.sin(a)];
    });
    for(const [c,w] of [['#3b1516',6],['#c44218',3],['#ffaf47',1]])line(g,path,c,w);
  }
  wash(g,480,342,331,199,'#371d24a8');
}
