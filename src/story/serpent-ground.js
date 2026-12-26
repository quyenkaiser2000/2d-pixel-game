import {canvas,clamp,ellipse,pixel,randomFrom} from '../engine/pixels.js';
import {field} from '../maps/tong-mon/terrain-field.js';
import {arc,outline,wash,TAU} from '../maps/tong-mon/inlay-art.js';
import {drawRetainingEdge,jadeCourtStone} from '../maps/tong-mon/masonry-art.js';
import {drawArchiveLantern} from '../maps/tong-mon/tang-van-lantern.js';
import {createGorge} from '../maps/van-moc/gorge.js';
import {bank,centre} from '../maps/van-moc/spring.js';
import {flag} from '../maps/van-moc/old-road.js';
import {paintBoulder} from '../maps/dong-bang-mach/frost-boulder.js';
import {drawShorePlants} from '../maps/lien-vu/foliage.js';
import {at,chain} from './craft.js';
import {area} from './water-court.js';
import {refract} from './water-light.js';
import {sluiceMouth} from './serpent-stage.js';

const lights=[306,654];
const falls=[[61,219,.61],[899,179,.49]];
const gleams=[[215,205,174],[756,277,162],[323,441,207],[676,484,152],[471,168,191]];
const tiles=['#51655e','#4b645f','#526960','#455d58'];
const {left,top,width,height}=area;

// Mặt bệ đã vỡ ở cả bốn mép, những viên còn lại chìm dưới làn nước.
function riverbed(g,rng){
  pixel(g,left,top,width,height,'#102d32');
  for(let y=86;y<612;y+=22){
    for(let x=48+rng()*33;x<890;){
      const w=32+rng()*28;
      const edge=Math.min(x-103,805-x,y-139,549-y);
      if(edge+field(x/70,y/49,43)*99>44 && rng()>.07){
        flag(g,(u,v)=>[x+w/2+u,y+v],0,10.8,w*.49,2,tiles,rng);
      }
      x+=w;
    }
  }
  const glaze=canvas(width,height),ctx=glaze.getContext('2d'),image=ctx.createImageData(width,height);
  const data=image.data;
  for(let j=0,k=0;j<height;j++){
    const y=top+j;
    for(let i=0;i<width;i++,k+=4){
      const x=left+i;
      const swell=field(x/115,y/66,72),ripple=field(x/23,y/3.4,25);
      const current=field(x/44,y/18,104)*.26+swell*.52+ripple*.22;
      const depth=clamp(1.22-((x-480)/437)**6-((y-326)/277)**8,0,1);
      const light=depth*(.3+current*.7);
      const glint=clamp((ripple-.81)*110,0,22);
      data[k]=5+glint+current*6;
      data[k+1]=24+light*45+current*29+glint;
      data[k+2]=34+light*44+current*23+glint;
      data[k+3]=249-depth*(35+47*swell);
    }
  }
  ctx.putImageData(image,0,0);
  g.drawImage(glaze,left,top);
  for(let i=0;i<4100;i++){
    const x=rng()*width+left,y=rng()*height+top;
    if(field(x/63,y/23,117)<.48)continue;
    pixel(g,x,y,1+25*rng()**3,1,i%3?'#a3ebe326':'#05182347');
  }
  // Dòng nước tách đôi dưới cửa van rồi lượn quanh chỗ Xà Quân trồi lên.
  wash(g,480,115,135,75,'#60e2d870');
  for(let i=0;i<180;i++){
    const x=480+(rng()-.5)*124;
    const y=102+(1-Math.abs(x-480)/64)*12+rng()*10;
    ellipse(g,i%3?'#b1eeeb82':'#eaffffbb',x,y,rng()*3+.7,rng()*1.5+.5);
  }
  for(let i=0;i<94;i++){
    const x=480+(rng()-.5)*110,y=112+rng()*23;
    const s=x<480?-1:1;
    const p=Array.from({length:20},(_,j)=>[x+s*j*j*.25+Math.sin(j*.71+i)*1.6,y+j*(3+Math.sin(i)*1.8)]);
    outline(g,p,'#a3f6eb10',rng()*1.4+.3,false);
  }
}

function moss(g,x,y,length,rng){
  for(let i=0;i<length;i++){
    const u=x+Math.sin(i*.34)*2+rng()*5,v=y+i*1.45;
    pixel(g,u+1,v+2,4,3,'#0e251f9c');
    pixel(g,u,v,3,3,i%3?'#33533b':'#507043');
    pixel(g,u,v,2,1,i%4?'#719048':'#a1ad62');
  }
}

// Trụ chịu lực, vòm cuốn và xích neo cổng. Cánh van động vẽ riêng ở điểm tương tác.
function barrage(g,rng){
  const {x,y}=sluiceMouth;
  pixel(g,78,-110,804,36,'#142128');
  for(let j=0;j<25;j++)drawRetainingEdge(g,[[85+j*32,-86],[117+j*32,-86]],10,jadeCourtStone,j);
  wash(g,x,y,525,99,'#00101af2');
  drawRetainingEdge(g,[[94,-77],[866,-77]],157,jadeCourtStone,92);
  pixel(g,94,-77,772,157,'#091f29a3');
  for(let i=0;i<860;i++){
    const u=94+rng()*772;
    pixel(g,u,78-rng()*157,1+rng()*5,rng()*37,'#071b2330');
    if(i%7===0 && field(u/42,0,6)>.43)moss(g,u,rng()*83-39,rng()*25,rng);
  }
  for(const side of [-1,1]){
    chain(g,x+side*65,42,x+side*174,-14,42);
    chain(g,x+side*176,15,x+side*309,-15,35);
    for(const dist of [68,174,309]){
      const u=x+side*dist;
      wash(g,u+12,86,62,25,'#031621de');
      drawRetainingEdge(g,[[u-18,-79],[u+18,-79]],166,jadeCourtStone,dist);
      for(const v of [-12,42,71,82]){
        drawRetainingEdge(g,[[u-22,v],[u+22,v]],10,jadeCourtStone,dist+v);
      }
      moss(g,u-15,42,26,rng);
      moss(g,u+12,72,11,rng);
    }
  }
  ellipse(g,'#061925',x,y-70,51,42);
  for(let i=0;i<15;i++){
    const a=Math.PI+i*Math.PI/15;
    arc(g,x,y-69,60,53,a,a+.203,i%2?'#566966':'#4a605c',19);
    arc(g,x,y-69,60,53,a,a+.201,'#99a48c',1);
    arc(g,x,y-69,68,62,a,a+.203,'#a4ac95',2);
  }
  for(let i=0;i<58;i++){
    const u=110+rng()*740;
    if(Math.abs(u-x)<92 || lights.some(l=>Math.abs(u-l)<24))continue;
    at(g,u,78+rng()*13,.12+rng()*.4,()=>paintBoulder(g,i%6,'garden'));
    if(i%3===0)drawShorePlants(g,u,84,.58,i);
  }
  for(const u of lights){
    wash(g,u,78,57,52,'#ffa34159');
    for(let i=0;i<57;i++){
      const v=rng(),w=2+rng()*13;
      pixel(g,u-w/2+(rng()-.5)*(7+v*23),92+v*69,w,1,'#ffca6548');
    }
  }
}

function gorgeAt(g,[x,y,scale],paint){
  at(g,x,y,scale,()=>{
    g.translate(-centre,-bank(centre));
    paint();
  });
}

function banks(g,rng){
  const rocks=[];
  for(const side of [-1,1]){
    for(let y=-48;y<790;y+=43){
      for(let i=0;i<5;i++){
        const size=.7+rng()*1.44;
        const pool=y>80 && y<265 ? 57 : 0;
        const r=408+size*39+i*64+23*Math.sin(y/63+side)+pool;
        rocks.push([480+side*r,y+rng()*49,size]);
      }
    }
    for(let i=0;i<32;i++){
      const x=480+side*(335+rng()*165);
      rocks.push([x,48+rng()*39,.51+rng()*1.68]);
    }
    for(let y=240;y<660;y+=83){
      const x=480+side*(414+rng()*34);
      for(let i=0;i<10;i++)rocks.push([x+rng()*57-27,y+rng()*36,.13+rng()*.54]);
    }
  }
  for(let x=18;x<982;x+=49){
    const y=693+25*Math.sin(x/124);
    for(let i=0;i<6;i++)rocks.push([x+rng()*69,y+rng()*127,.51+rng()*.95]);
  }
  rocks.sort((a,b)=>a[1]-b[1]);
  for(const [x,y,s] of rocks){
    wash(g,x+4,y+10*s,s*72,s*32,'#031721de');
    at(g,x,y,s,()=>paintBoulder(g,Math.floor(rng()*6),'garden'));
    if(rng()<.67)drawShorePlants(g,x,y,s*.69,Math.floor(rng()*1112));
  }
}

function build(){
  const rng=randomFrom(3107),sheet=canvas(width*2,height*2),g=sheet.getContext('2d');
  g.setTransform(2,0,0,2,-2*left,-2*top);
  riverbed(g,rng);
  barrage(g,rng);
  const gorge=createGorge(x=>(bank(x)-bank(centre))*.71);
  banks(g,rng);
  for(const [x,y,s] of falls){
    wash(g,x,y+10,94,48,'#127d77ee');
    wash(g,x,y+15,71,32,'#37baa6b0');
    for(let i=0;i<48;i++){
      const a=rng()*TAU,r=26+rng()*47;
      arc(g,x,y+10,r,r*.39,a,a+.3,'#91f4d97c',.75);
    }
    at(g,x,y-s*200,s,()=>{
      for(let j=0;j<3;j++)at(g,0,4-j*42,1.49,()=>paintBoulder(g,j,'garden'));
      for(const side of [-1,1])at(g,side*51,17,.75,()=>paintBoulder(g,1,'garden'));
    });
  }
  for(const side of [-1,1]){
    for(const y of [287,412,536]){
      const x=480+side*(413+rng()*24);
      for(let j=0;j<28;j++){
        const u=x+(rng()-.5)*76,v=y+rng()*57;
        if(j%4===0)drawShorePlants(g,u,v,.43,j);
        else at(g,u,v,.06+rng()*.15,()=>paintBoulder(g,j%6,'garden'));
      }
    }
  }
  g.save();
  g.globalCompositeOperation='screen';
  for(const [x,y] of [[242,239],[705,315]]){
    g.save();g.translate(x,y);g.transform(1,0,-.45,1,0,0);
    for(let i=0;i<9;i++)wash(g,rng()*115-55,0,rng()*28+5,316,'#bcfff319');
    g.restore();
  }
  g.restore();
  const shade=g.createRadialGradient(480,318,206,480,318,602);
  shade.addColorStop(0,'#02162a00');shade.addColorStop(1,'#000a1ec7');
  pixel(g,left,top,width,height,shade);
  return {sheet,gorge};
}

let cache;
export function drawFloodCourt(g,time,still){
  const {sheet,gorge}=cache??=build();
  g.drawImage(sheet,left,top,width,height);
  for(const fall of falls){
    gorgeAt(g,fall,()=>gorge.drawFalls(g,time,still));
    const [x,y]=fall;
    if(!still)for(let i=0;i<3;i++){
      const t=(time*.53+i/3)%1;
      g.save();g.globalAlpha=(1-t)*.45;
      arc(g,x,y+10,23+t*58,8+t*21,.05,3.1,'#a6ffeb',.85);
      g.restore();
    }
  }
  for(const x of lights)drawArchiveLantern(g,{x,y:76,scale:.85},time,still);
  refract(g,gleams,time,still);
  if(still)return;
  g.save();
  for(let i=0;i<90;i++){
    const t=(time*.25+i*.171)%1;
    g.globalAlpha=Math.sin(t*Math.PI)*.26;
    const x=85+(i*71.82)%769+t*23,y=124+i*93.7%459;
    if(i%7===0)arc(g,x,y,13*t,5*t,0,TAU,'#c8fef3',.65);
    else pixel(g,x,y,1+i%13,1,'#a4f9f6');
  }
  g.restore();
}
