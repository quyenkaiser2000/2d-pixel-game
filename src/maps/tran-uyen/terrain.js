import {bindBridge,engrave,brokenCourt} from './inscriptions.js';
import {canvas,randomFrom,polygon,pixel,ellipse} from '../../engine/pixels.js';
import {sampleClimate} from '../tong-mon/range-art.js';
import {field} from '../tong-mon/terrain-field.js';
import {buildSealCliff} from '../tong-mon/tran-uyen-cliff.js';
import {drawIslandBridge,drawBridgeStructure} from '../tong-mon/bridge-art.js';
import {causeway,footpath,compass,flake,sedge} from '../tong-mon/tran-uyen-ground.js';
import {drawTranUyen,gateThreshold,pier,tile,gem} from '../tong-mon/tran-uyen-art.js';
import {beveled,outline,path,diamond,wash,arc,TAU} from '../tong-mon/inlay-art.js';
import {sealGate} from '../tong-mon/island-layout.js';
import {drawSealPaving} from '../tong-mon/seal-array.js';
import {axis,piers,sides,west,north,scale,mapWidth,mapHeight,trails,planting,lanes,portals,towers} from './layout.js';

export function project(g){
  g.scale(scale,scale);
  g.translate(-west,-north);
}

function crags(g,land){
  const w=mapWidth/scale,h=mapHeight/scale;
  const sample=sampleClimate(west,north,w,h,1,1),weather=new Float32Array(5);
  const image=g.createImageData(w,h),data=image.data;
  const cliffs=[[0,-1300,-700],[1900,0,940]].map(([south,base,cy])=>
    buildSealCliff(land,field,{west,east:west+w,base,south,cx:axis,cy}));
  for(let j=0;j<h;j++)for(let k=0;k<w;k++){
    const i=(j*w+k)*4,x=west+k,y=north+j,m=land.marginAt(x,y);
    const grain=((x*739^y*1531^x*y*71)>>>3&7)*.52-1.82;
    const south=y>0;
    const cliff=cliffs[Number(south)];
    data[i+3]=255;
    if(m>0){
      const shelf=field(x/22,y/12,91),fold=field(x/8,y/6,81);
      const moss=field(x/39,y/24,27)>.54 && south?14:0;
      const c=51+field(x/94,y/66,73)*21+Math.floor(shelf*6)*3+fold*6+grain;
      data[i]=c-moss-(south?8:19);
      data[i+1]=c-5+moss*.6-(south?9:48);
      data[i+2]=c+18-moss*.7-(south?6:44);
      if(m<14)cliff.rim(data,i,x,y,m,grain);
    }else{
      sample(x,y,weather);
      const gloom=Math.min(1,Math.max(0,(890-y)/1200));
      weather[0]*=.85-gloom*.22;weather[1]*=.77-gloom*.62;weather[2]*=.86-gloom*.56;
      const face=y>=cliffs[1].frontAt(x)?cliffs[1]:cliffs[0];
      if(y>=face.frontAt(x))face.face(data,i,x,y,weather,grain);
      else for(let c=0;c<3;c++)data[i+c]=weather[c]+grain;
    }
  }
  for(const cliff of cliffs)cliff.details(data,west,north,w,h);
  g.putImageData(image,0,0);
}

const slate=['#69677e','#605b70','#736c81','#625f79','#6d6679'];
const ash=['#56455d','#564a67','#463e54','#5f5067','#453854'];
function platform(g,x,y,w,h,cut,south=false){
  const ring=d=>beveled(x,y,w-d,h-d,cut-.58*d);
  const random=randomFrom(x+y),colors=south?ash:slate;
  polygon(g,'#211b35',ring(0).map(([a,b])=>[a,b+6]));
  g.save();path(g,ring(0));g.clip();
  for(let j=0,b=y-h;b<y+h;b+=15,j++)for(let a=x-w-j%2*18;a<x+w;a+=36){
    tile(g,[[a,b],[a+36,b],[a+36,b+15],[a,b+15]],colors[Math.floor(random()*5)]);
    for(let k=0;k<5;k++)pixel(g,a+random()*36,b+random()*15,1+random()*3,1,k%2?'#d6c8ef27':'#19132447');
  }
  g.restore();
  for(const d of [2,10,14]){
    outline(g,ring(d),'#271d35',d===10?5:3);
    outline(g,ring(d),south?'#bc745a':'#cdaa75',1.2);
  }
  for(const [a,b] of ring(10))gem(g,a,b,5,3);
}

function arena(g){
  const rng=randomFrom(363);
  platform(g,axis,-815,330,221,90,true);
  for(const portal of portals){
    g.save();g.translate(portal.x-axis,0);
    platform(g,axis,-1064,183,81,36,true);
    g.save();g.translate(0,portal.y-sealGate.y);gateThreshold(g);g.restore();
    g.restore();
  }
  g.save();g.translate(axis,-815);g.scale(1.32,.87);
  wash(g,0,0,242,242,'#1c0c2fd1');
  for(let i=0;i<16;i++){
    g.rotate(TAU/16);
    const a=Math.PI/16;
    const spot=(r,t)=>[r*Math.cos(t),r*Math.sin(t)];
    const rim=[[165,0],[141,-a],[100,-a],[112,0],[100,a],[141,a]].map(p=>spot(...p));
    polygon(g,'#2b2139',rim);outline(g,rim,'#97605e',1.4);
    diamond(g,144,0,10,4,'#c17258');
    for(let j=0;j<6;j++){
      const p=spot(186,j*TAU/96);
      diamond(g,...p,2,2,'#d29a75');
    }
    if(i%2){
      const pts=[[34,0]];
      for(let r=48;r<222;r+=9+rng()*15)pts.push([r,(rng()-.5)*20]);
      outline(g,pts,'#1c1027',5,false);outline(g,pts,'#e85c48',1.4,false);
    }
  }
  for(const r of [55,70,96,174,179,192]){
    arc(g,0,0,r,r,0,TAU,'#21152e',5);
    arc(g,0,0,r,r,0,TAU,'#a66859',1.5);
  }
  wash(g,0,0,90,90,'#e84d456b');
  diamond(g,0,0,29,48,'#f6965a');diamond(g,0,0,26,44,'#24152f');
  diamond(g,0,0,9,35,'#ff6f49');
  g.restore();
}

export function buildTerrain(land){
  const ground=canvas(mapWidth/scale,mapHeight/scale),g=ground.getContext('2d');
  crags(g,land);
  g.imageSmoothingEnabled=false;
  g.translate(-west,-north);
  const rng=randomFrom(83);
  for(let i=0;i<15900;i++){
    const x=west+rng()*ground.width,y=north+rng()*ground.height;
    if(land.marginAt(x,y)<20)continue;
    if(i%5===0&&y>100)flake(g,x,y,4+rng()*13,rng);
    else if(i%3===0&&y>600)sedge(g,x,y,rng,true);
    else pixel(g,x,y,4,1,'#cbb3d446');
  }
  for(const p of planting){
    wash(g,p.x,p.y,64,31,p.kind==='maple'?'#461330c9':'#192e38d9');
    for(let n=0;n<144;n++){
      const x=p.x+(rng()-rng())*76,y=p.y+(rng()-rng())*40;
      if(land.marginAt(x,y)>8)pixel(g,x,y,rng()*3+1,1.5,p.kind==='maple'?'#e0674590':'#8ab2958c');
    }
  }
  for(const route of trails)footpath(g,route,938);
  causeway(g,[[axis,1130,47],[axis,1170,48],[axis,1210,45]],77);

  for(const {side,upper,lower} of lanes){
    for(const road of [upper,lower]){
      causeway(g,road,road[0][0]);
      engrave(g,road,side);
    }
  }
  for(const {x:u,side:s} of lanes){
    platform(g,u,415,235,142,39);
    const color=s<0?'#7adef7':s>0?'#f9ac6f':'#e5a6fb';
    const points=beveled(u,415,71,43,24);
    polygon(g,'#353146',points);
    outline(g,points,'#cbab7c',2);
    outline(g,beveled(u,415,64,37,22),'#857390',1);
    for(const dx of [-1,1]){
      for(const d of [26,38,50]){
        const v=u+dx*d;
        outline(g,[[v,403],[v-dx*8,415],[v,427]],color,2,false);
      }
    }
    wash(g,u,415,42,29,color+'55');
    diamond(g,u,415,14,28,'#191526');
    diamond(g,u,415,11,24,color);
    diamond(g,u,415,8,19,'#28203c');
    diamond(g,u,415,4,11,color);

  }
  for(const [x,y] of piers)pier(g,x,y,18,7,true);
  for(const p of towers)platform(g,p.x,p.y-18,70,46,19);
  for(const [index,b] of land.crossings.entries()){
    // Pave both banks through the first full course under the deck.
    for(const [a,z] of [[0,b.start+12],[b.end-12,b.length]]){
      const rows=[];
      for(let i=0;i<=4;i++){
        const {x,y}=b.along(a+(z-a)*i/4);
        rows.push([x,y,b.width/2]);
      }
      causeway(g,rows,Math.round(a+z));
      engrave(g,rows,lanes[index].side);
    }
    drawBridgeStructure(g,b,land.marginAt);
    drawIslandBridge(g,b,land.marginAt);
    bindBridge(g,b,lanes[index].side);
  }
  platform(g,axis,1122,149,60,38);
  compass(g,axis,1122);
  platform(g,axis,1747,111,50,32);
  compass(g,axis,1747);
  drawTranUyen(g,{threshold:false});
  drawSealPaving(g);
  for(let i=0;i<3;i++){
    const y=1536+i*32;
    for(const s of sides){
      const pts=[[axis,y],[axis+s*28,y+11],[axis+s*28,y+17],[axis,y+7]];
      polygon(g,'#39314c',pts);outline(g,pts,'#c49e71',1);
    }
    gem(g,axis,y+4,5,8);
  }
  for(const {side,x} of lanes)if(side)brokenCourt(g,x,side);
  arena(g);
  const shadow=g.createLinearGradient(0,-360,0,300);
  shadow.addColorStop(0,'#2603204d');shadow.addColorStop(1,'#26032000');
  g.fillStyle=shadow;g.fillRect(west,north,ground.width,300-north);
  scars(g,land,rng);
  return ground;
}

function scars(g,land,rng){
  const line=(pts,c,w)=>outline(g,pts,c,w,false);
  for(let i=0;i<190;i++){
    let x=west+rng()*mapWidth/scale,y=north+rng()*1300;
    if(land.marginAt(x,y)<46||lanes.some(l=>Math.abs(x-l.x)<155)||Math.abs(x-axis)<346&&y<-560)continue;
    const pts=[[x,y]],angle=rng()*TAU;
    for(let j=0;j<12;j++){
      const a=angle+rng()*2-1;
      x+=22*Math.cos(a);y+=15*Math.sin(a);
      if(land.marginAt(x,y)<8)break;
      pts.push([x,y]);
    }
    if(pts.length<3)continue;
    line(pts,'#ef263928',21);line(pts,'#200f21',10);line(pts,'#951630',4);line(pts,'#ff603e',1.5);
    for(const [x,y] of pts){
      if(rng()<.32)wash(g,x,y,30,20,'#ff2d2d5c');
      line([[x,y],[x+5,y+6],[x+16,y+10]],'#170f2288',1);
    }
  }
  for(const {x,side} of lanes){
    for(const s of sides){
      const a=x+s*92,b=x+s*(side?304:332);
      for(const [u,v,h] of [[b,-1014,129],[b+s*52,-976,77],[b-s*35,-990,48],[x+s*191,-450,81]]){
        wash(g,u,v,69,22,'#110b1ae3');
        for(let i=0;i<5;i++){
          const z=u-32+i*15,t=v-h*(i===2?1:.3+rng()*.52);
          const pts=[[z-10,v],[z-7,t+21],[z+7*s,t],[z+11,t+17],[z+12,v]];
          polygon(g,'#1b1224',pts);outline(g,pts,'#0c0a17',2);
          polygon(g,'#52304b',[pts[1],pts[2],[z+2,t+28],[z-4,v]]);
          line([pts[0],pts[1],pts[2]],'#ac5254',1.5);
        }
      }
      for(let j=0;j<24;j++){
        if(j===12||j===13)continue;
        const t=j/23,u=a+(b-a)*t,v=-1141+76*t+Math.sin(t*Math.PI)*80;
        g.save();g.translate(u,v);g.rotate(s*Math.atan((76+251*Math.cos(t*Math.PI))/218));
        for(const [w,c] of [[8,'#170e21'],[4,'#9d635a'],[1,'#e7996e']])arc(g,0,0,8,j%2?2:5,0,TAU,c,w);
        g.restore();
      }
    }
  }
}
