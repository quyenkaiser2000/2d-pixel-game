import {terrace,crest} from './seal-work.js';
import {valley} from './valley.js';
import {paintSnow} from './snow-ground.js';
import {ellipse,randomFrom} from '../engine/pixels.js';
import {ink,line} from '../maps/dong-bang-mach/halls-stone.js';
import {wash,outline,beveled} from '../maps/tong-mon/inlay-art.js';
import {at,chain,waveSeal,rail,lantern} from './craft.js';

export function dam(g,upper){
  const hue=upper?'#ff7840':'#67f6de';
  if(!upper)valley(g,'sluice');
  at(g,480,324,1,()=>{
    terrace(g,false,randomFrom(upper?762:89));
    if(!upper){
      wash(g,0,0,629,470,'#03534dd9');
      const rand=randomFrom(131);
      for(let i=0;i<920;i++){
        const u=rand()*730-365,v=rand()*438-219;
        const width=2+rand()**3*31;
        ellipse(g,i%3?'#7fd9cb1c':'#071f2e42',u,v,width,.7);
      }
    }
  });
  for(const side of [-1,1]){
    const x=480+side*400;
    at(g,x,104,1,()=>{
      if(upper){g.scale(-side,1);g.rotate(Math.PI/2);rail(g,0,0,478);}
      else for(let i=0;i<3;i++)chain(g,0,i*160-30,0,i*160+130,28);
    });
    for(const y of [102,260,410,553]){
      line(g,[[x,y],[x,y-36]],ink,7);
      lantern(g,x,y-11,hue);
    }
    if(upper)rail(g,side<0?80:564,78,316);
  }
  if(upper)at(g,480,324,1,()=>{
    for(const d of [-1,1])for(const v of [-1,1]){
      const path=[[136*d,58*v],[232*d,106*v],[317*d,106*v],[376*d,76*v]];
      for(const [w,c] of [[8,ink],[5,'#bb8850'],[3,'#304a58']])line(g,path,c,w);
    }
    crest(g,181,false);
  });
  else {
    for(let i=0;i<6;i++){
      const p=Array.from({length:54},(_,j)=>{
        const a=i*Math.PI/3+j*.035;
        return [480+Math.cos(a)*(99+j*4),334+Math.sin(a)*(56+j*2.2)];
      });
      line(g,p,'#081b29',12);line(g,p,'#317073',8);line(g,p,'#76bebb',1.2);
      for(let j=7;j<53;j+=3){
        const [x,y]=p[j];
        ellipse(g,'#c0a365',x,y,2.2,1.4);
      }
      const [x,y]=p.at(-1);
      waveSeal(g,x,y,25,.58,6,hue);
    }
    waveSeal(g,480,334,104,.6,12,hue);
  }
}

export function frozenSeal(g){
  const random=randomFrom(302);
  const snow=paintSnow({left:-246,top:-92,width:1452,height:822,seed:291});
  g.drawImage(snow.sheet,-246,-92,1452,822);
  valley(g,'frost');
  at(g,480,320,1,()=>{
    terrace(g,true,random);
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6;
      const p=[];
      for(let i=0;i<30;i++){
        const angle=a+.033*Math.sin(i*.33)+random()*.026;
        p.push([Math.cos(angle)*(170+i*7),Math.sin(angle)*(170+i*7)*.58]);
      }
      line(g,p,'#1a3048',4);line(g,p,'#aeeaff91',1.5);
    }
    crest(g,193,true);
  });
}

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
