import {canvas,clamp,ellipse,pixel,polygon,randomFrom} from '../engine/pixels.js';
import {field} from '../maps/tong-mon/terrain-field.js';
import {beveled,outline,path,wash} from '../maps/tong-mon/inlay-art.js';
import {drawRetainingEdge,jadeCourtStone} from '../maps/tong-mon/masonry-art.js';
import {stoneCourse} from '../maps/tong-mon/seal-stone-art.js';
import {drawArchiveLantern} from '../maps/tong-mon/tang-van-lantern.js';
import {area} from './water-court.js';
import {at} from './craft.js';

const north=70,south=584;
const outlets=[[-88,366],[212,south],[480,south],[748,south],[1048,366]];
// Trụ đèn thay cho trụ lan can tại hai miệng cầu.
const entrances=[82,878],rails=[277,363];
const lamps=entrances.flatMap(x=>rails.map(y=>[x,y]));
const slate=['#435254','#778377','#273842','#95a38c','#d5c79c'];
const bronze=['#855437','#cf8e47','#55352b','#d5a35a','#ffe79e'];
const line=(g,p,c,w)=>outline(g,p,c,w,false);

// Màu trời chiều trên hồ chứa và dòng chảy sẫm dưới chân đập.
function reservoir(g,rng){
  const {width,height,left,top}=area;
  const sheet=canvas(width,height),ctx=sheet.getContext('2d'),image=ctx.createImageData(width,height);
  const data=image.data;
  for(let row=0,i=0;row<height;row++){
    const y=row+top;
    for(let col=0;col<width;col++,i+=4){
      const x=col+left,wind=field(x/42,y/4,28),ripple=field(x/13,y/1.8,55);
      const wave=field(x/124,y/48,97)*.65+wind*.24+ripple*.11;
      const shine=Math.max(0,wind+ripple-1.42)*78;
      const sun=Math.max(0,1-Math.abs(x-235+y*.22)/285)*clamp((175-y)/178,0,1);
      const glow=sun*(86+wave*74+shine*3);
      data[i]=6+wave*20+shine+glow;
      data[i+1]=35+wave*72+shine+glow*.55;
      data[i+2]=48+wave*67+shine+glow*.13;
      data[i+3]=255;
    }
  }
  ctx.putImageData(image,0,0);
  g.drawImage(sheet,left,top);
  for(let i=0;i<2200;i++){
    const x=rng()*width+left,y=rng()*height+top;
    pixel(g,x,y,rng()**2*23+2,.5+rng(),i%4?'#b4ebdc2c':'#081f3166');
  }
}

function slab(g,x,y,w,h,rng,curb){
  const cut=1+rng()*2.4;
  const p=beveled(x+w/2,y+h/2,w/2-.48,h/2-.46,cut);
  const gray=curb?122:91;
  const v=Math.floor(gray+rng()*13);
  polygon(g,'rgb('+v+','+(v+12)+','+(v+13)+')',p);
  line(g,[[x+1,y+h-cut],[x+1,y+cut],[x+cut,y+1],[x+w-cut,y+1]],'#d7ddc969',1);
  line(g,[[x+cut,y+h-1],[x+w-cut,y+h-1],[x+w-1,y+h-cut],[x+w-1,y+cut]],'#1c2f3d98',1.6);
  for(let i=0;i<w*.43;i++){
    pixel(g,x+2+rng()*(w-6),y+2+rng()*(h-4),1+rng()**3*4,.45+rng()*.65,i%3?'#152e392e':'#eee6cd3c');
  }
  if(rng()<.21){
    const u=x+w*.46;
    const crack=[[u,y],[u-5,y+5],[u-2,y+6],[u-4-rng()*6,y+h*.72]];
    line(g,crack.map(([a,b])=>[a+1,b]),'#e6d9ab49',.8);
    line(g,crack,'#20323d9c',1);
  }
}

// Hai lối đi ngang bắc qua cửa xả hai bên.
function paving(g,rng){
  g.save();
  path(g,[[-260,274],[70,274],[70,108],[108,north],[852,north],[890,108],[890,274],
    [1220,274],[1220,366],[890,366],[890,546],[852,south],[108,south],[70,546],[70,366],[-260,366]]);
  g.clip();
  pixel(g,-260,north,1480,520,'#36444b');
  for(let y=north;y<south;y+=22){
    for(let x=-260-rng()*51;x<1220;){
      const w=39+Math.floor(rng()*26);
      slab(g,x,y,w,22,rng,false);
      x+=w;
    }
  }
  for(const y of [north,560])for(let x=60;x<900;x+=42)slab(g,x,y,42,24,rng,true);
  for(const x of [70,862])for(let y=94;y<559;y+=31)if(y<274||y>=366)slab(g,x,y,28,31,rng,true);
  // Vệt ẩm, rêu ở mép và bóng nước trong các hõm đá.
  const coat=canvas(area.width,520),ctx=coat.getContext('2d'),data=ctx.createImageData(coat.width,coat.height);
  for(let y=0,i=0;y<520;y++)for(let col=0;col<coat.width;col++,i+=4){
    const x=col+area.left,d=Math.min(y,514-y,410-Math.abs(x-480));
    const a=field(x/90,y/47,304),b=field(x/26,y/9,42),c=field(x/6,y/3,71);
    const wet=a*.52+b*.29+c*.19;
    const moss=d<51 && b+c>1.26+Math.max(d,0)/111;
    const sheen=clamp((wet-.57)*6,0,1);
    const tone=moss?[65,85,41]:[9+sheen*20,25+sheen*46,43+sheen*53];
    data.data[i]=tone[0];data.data[i+1]=tone[1];data.data[i+2]=tone[2];
    data.data[i+3]=moss?107+rng()*90:19+wet*105+rng()*35;
  }
  ctx.putImageData(data,0,0);g.drawImage(coat,area.left,north);
  for(let i=0;i<330;i++){
    const x=rng()*980,y=north+rng()*504;
    wash(g,x,y,19+rng()*85,7+rng()*22,i%3?'#11203219':'#ccc99417');
  }
  // Kiếm tích cũ cắt ngang các phiến đá.
  for(const [x,y,dx,dy] of [[192,216,95,54],[204,198,52,40],[538,494,138,-100],[651,448,-68,-37],[778,205,-58,67]]){
    polygon(g,'#203240a3',[[x,y],[x+dx*.56,y+dy*.56-1.6],[x+dx,y+dy]]);
    line(g,[[x,y+1],[x+dx*.84,y+dy*.84+1]],'#c9c39963',.75);
  }
  wash(g,225,98,372,245,'#ffd18e72');
  for(const x of [187,240,642,681]){
    g.save();g.translate(x,260);g.transform(1,0,-.56,1,0,0);
    wash(g,0,0,53,380,'#ffe4a331');g.restore();
  }
  g.restore();
}

function parapet(g,x,y,u,v,n,ends=true){
  const point=(t,h)=>[x+(u-x)*t,y+(v-y)*t-h];
  if(y<550){
    line(g,[[x+7,y+12],[u+7,v+12]],'#0919284f',4);
    for(let j=0;j<=n;j++){
      const [a,b]=point(j/n,0);
      polygon(g,'#081c2c59',[[a-5,b],[a+4,b],[a+16,b+23],[a+5,b+22]]);
    }
  }
  for(const h of [4,16]){
    for(const [color,w,lift] of [['#172332',6,0],['#803e31',4,0],['#d9975c',1,2]])
      line(g,[point(0,h+lift),point(1,h+lift)],color,w);
  }
  if(!ends)return;
  for(let i=0;i<=n;i++){
    const [px,py]=point(i/n,0);
    if(lamps.some(([a,b])=>a===px && b===py))continue;
    ellipse(g,'#091b2e70',px+4,py,12,4);
    at(g,px,py,1,()=>{
      stoneCourse(g,0,8,5,2,0,4,slate);
      stoneCourse(g,0,5,4,2,4,21,slate);
      stoneCourse(g,0,7,5,2,21,24,bronze);
      stoneCourse(g,0,5,4,2,24,28,slate);
    });
  }
}

function outlet(g,x,y,rng){
  const bottom=y+105;
  wash(g,x,bottom,114,49,'#052533c9');
  wash(g,x,y+61,102,53,'#0a1f2ec7');
  for(let i=0;i<15;i++){
    const a=Math.PI+i*Math.PI/15;
    g.beginPath();g.ellipse(x,y+64,55,38,0,a+.008,a+.202);
    g.strokeStyle=i%2?'#7c8781':'#667376';g.lineWidth=14;g.stroke();
  }
  g.fillStyle='#0a1e29';g.beginPath();g.ellipse(x,y+64,48,31,0,Math.PI,2*Math.PI);
  g.lineTo(x+48,y+93);g.lineTo(x-48,y+93);g.fill();
  for(const side of [-1,1]){
    const u=x+side*56;
    for(let i=0;i<4;i++)slab(g,u-8,y+63+i*9,16,9,rng,true);
  }
  for(let j=0;j<9;j++){
    const u=x-45+10*j;
    pixel(g,u,y+51,10,5,'#422e21');
    pixel(g,u,y+51,9,1,'#997243');
    pixel(g,u+3,y+53,1,1,'#fcdf9e');
  }
  const flow=g.createLinearGradient(0,y+54,0,bottom);
  ['#18414c','#3e959a','#87cbc2','#b5ebe1'].forEach((c,i)=>flow.addColorStop(i/3,c));
  polygon(g,flow,[[x-47,y+54],[x+47,y+54],[x+57,bottom],[x-57,bottom]]);
  for(let i=0;i<108;i++){
    const dx=rng()*93-46.5;
    line(g,[[x+dx,y+54+rng()*32],[x+dx*1.21,bottom+rng()*8]],i%3?'#e4fff788':'#14627e52',rng()*2);
  }
  wash(g,x,bottom,112,45,'#83ece4bc');
  for(let i=0;i<340;i++){
    const a=rng()*6.28,r=Math.sqrt(rng());
    ellipse(g,i%3?'#eefff69c':'#66b5ac93',x+Math.cos(a)*73*r,bottom+Math.sin(a)*14*r,rng()*6+.5,rng()*2.8+.5);
  }
}

function build(){
  const sheet=canvas(area.width*2,area.height*2),g=sheet.getContext('2d'),rng=randomFrom(731);
  g.setTransform(2,0,0,2,-area.left*2,-area.top*2);
  reservoir(g,rng);
  for(const [a,b] of [[-260,70],[890,1220]]){
    drawRetainingEdge(g,[[a,365],[b,365]],88,jadeCourtStone,a);
  }
  drawRetainingEdge(g,[[70,545],[108,583],[852,583],[890,545]],88,jadeCourtStone);
  // Tường ướt dưới lan can và rêu ở các mạch vữa.
  for(const [a,b,y] of [[-260,70,366],[890,1220,366],[108,852,584]]){
    const shade=g.createLinearGradient(0,y,0,y+90);
    shade.addColorStop(0,'#08151edc');shade.addColorStop(.42,'#0a212b38');shade.addColorStop(1,'#051624ce');
    pixel(g,a,y,b-a,90,shade);
    wash(g,(a+b)/2,y+91,(b-a)*.68,33,'#021924a6');
    for(let i=0;i<b-a;i++){
      const x=a+rng()*(b-a),v=y+91+rng()**2*20;
      pixel(g,x,v,1+rng()**2*13,1,i%3?'#80e6d334':'#0823328a');
    }
    for(let i=0;i<(b-a)*1.5;i++){
      const x=a+rng()*(b-a),h=rng()**2*66+10;
      pixel(g,x,y,1+rng()*4,h,'#0f222824');
      if(field(x/26,y,953)>.53)for(let j=0;j<h*.21;j++){
        pixel(g,x+rng()*4,y+j*2,rng()*3+1,2,j%3?'#476043ba':'#81905b9c');
      }
    }
  }
  for(const [x,y] of outlets)outlet(g,x,y,rng);
  paving(g,rng);
  for(const x of entrances){
    const side=Math.sign(x-480),corner=480+side*366;
    parapet(g,x,110,x,rails[0],4);
    parapet(g,x,rails[1],x,546,4);
    for(const y of rails)parapet(g,x,y,480+side*746,y,8);
    parapet(g,corner,78,480+side*29,78,6);
    parapet(g,x,110,corner,78,1,false);
    parapet(g,x,546,corner,582,1,false);
  }
  parapet(g,114,582,846,582,14);
  for(const [x,y] of lamps)wash(g,x,y,62,41,'#ffb35a72');
  const dim=g.createRadialGradient(480,312,232,480,312,710);
  dim.addColorStop(0,'#08182900');dim.addColorStop(1,'#020e22ab');
  pixel(g,area.left,area.top,area.width,area.height,dim);
  return sheet;
}

let sheet;
export function drawDyke(g,time,still){
  sheet??=build();
  g.drawImage(sheet,area.left,area.top,area.width,area.height);
  for(const [x,y] of lamps)drawArchiveLantern(g,{x,y,scale:.87},time,still);
  if(still)return;
  g.save();
  for(const [x,y] of outlets){
    for(let i=0;i<45;i++){
      const t=(time*1.65+i*.391)%1,u=(i*43%91-45)*(1+.2*t);
      g.globalAlpha=.65*Math.sin(t*Math.PI);
      pixel(g,x+u,y+54+t*t*46,1.3,3+t*7,'#e2fffe');
      ellipse(g,'#ecffff',x+u*1.48,y+106-16*Math.sin(t*3.14)*(i%5)/5,1.6,1.1);
    }
  }
  for(let i=0;i<136;i++){
    const x=area.left+(i*117.1+time*13)%area.width,y=area.top+i*91.3%area.height;
    if((y>65 && y<694 && x>57 && x<903) || (y>268 && y<483))continue;
    g.globalAlpha=.25+.23*Math.sin(time*2+i);
    pixel(g,x,y,3+i%15,1,y<80?'#ffe3ad':'#b5f8ee');
  }
  g.restore();
}
