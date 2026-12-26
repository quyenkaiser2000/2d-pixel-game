import {field} from '../maps/tong-mon/terrain-field.js';
import {tint,line} from '../maps/dong-bang-mach/halls-stone.js';
import {arc,diamond,wash,TAU} from '../maps/tong-mon/inlay-art.js';
import {cloudDeck} from '../maps/tong-mon/cloud-sea.js';
import {paintBoulder} from '../maps/dong-bang-mach/frost-boulder.js';
import {drawPine} from './snow-ground.js';
import {at} from './craft.js';
import {canvas,clamp,ellipse,pixel,polygon,randomFrom} from '../engine/pixels.js';

export const area={left:-260,top:-190,width:1480,height:920};
const {left,top,width,height}=area;
const center=[480,330],rx=402,ry=250;
const polar=(a,r)=>[480+rx*r*Math.cos(a),330+ry*r*Math.sin(a)];
const ring=(g,r,c,w)=>arc(g,...center,rx*r,ry*r,0,TAU,c,w);

function moon(g){
  const x=171,y=80,r=53;
  wash(g,x,y,315,297,'#449eeabf');
  wash(g,x,y,133,131,'#8cefff');
  ellipse(g,'#f5ffff',x,y,r,r);
  for(let i=-r;i<r;i++)for(let j=-r;j<r;j++){
    const d=(i*i+j*j)/(r*r);
    if(d>.94)continue;
    const a=field(i/18,j/15,18)*.6+field(i/6,j/5,35)*.26+field(i/2,j/2,15)*.14;
    g.globalAlpha=clamp(.72-a,0,.47)*(1-d**5);
    pixel(g,x+i,y+j,1,1,'#65b7e1');
  }
  g.globalAlpha=1;
}

// Mặt nạ làm mờ mép trên và dưới của từng lớp mây.
function veil(y,h,paint){
  const sheet=canvas(width,h),g=sheet.getContext('2d');
  g.translate(-left,-y);
  paint(g,{x:left,y,width,height:h});
  g.globalCompositeOperation='destination-in';
  pixel(g,left,y,width,h,tint(g,0,y,0,y+h,'#fff0','#fff','#fff','#fff','#fff0'));
  return sheet;
}

// Ba lớp núi và mây, dưới cùng là biển mây bao quanh chân đài.
function sky(g,art,rng){
  pixel(g,left,top,width,height,tint(g,0,top,0,640,'#040a24','#162e5b','#4377a3','#252955','#0b1836'));
  for(let i=0;i<680;i++){
    const x=left+rng()*width,y=top+rng()*405;
    const r=.35+rng()**4*1.24;
    if(r>1.45)wash(g,x,y,7,7,'#a7ceff94');
    diamond(g,x,y,r,r*1.4,i%3?'#caecffad':'#83b5ff8f');
  }
  for(const [x,y,w,h] of [[-465,7,855,315],[257,-44,1008,333],[-548,98,991,514],[493,117,1022,565]]){
    const mountains=veil(y,h,layer=>{
      layer.filter='grayscale(.85)';
      layer.drawImage(art.peaks,x,y,w,h);
      layer.filter='none';
      layer.globalCompositeOperation='source-atop';
      pixel(layer,left,y,width,h,'#10316aa1');
    });
    g.drawImage(mountains,left,y);
  }
  moon(g);
  const far=cloudDeck(471,818,256),near=cloudDeck(822,1078,437);
  g.drawImage(veil(80,437,(ctx,b)=>far(ctx,b,21,141,.49)),left,80);
  g.drawImage(veil(110,670,(ctx,b)=>near(ctx,b,-220,42,.72)),left,110);
  for(const side of [-1,1]){
    for(let i=0;i<24;i++){
      const x=480+side*(478+rng()*245),y=366+rng()*328;
      at(g,x,y,1.35+rng()*2.1,()=>paintBoulder(g,i%6,'cavern'));
    }
  }
  pixel(g,left,268,width,462,tint(g,0,268,0,605,'#10214300','#18325c84','#0c143cbd'));
  for(const side of [-1,1]){
    for(let j=0;j<12;j++){
      const x=480+side*(478+rng()*142),y=376+j*26+rng()*28;
      drawPine(g,x,y,j,.54+rng()*.76);
    }
  }
  pixel(g,left,240,width,490,tint(g,0,240,0,636,'#0c204400','#1c396278','#091939a8'));
  g.drawImage(veil(343,480,(ctx,b)=>far(ctx,b,-173,22,.78)),left,343);
}

function foundation(g,rng){
  for(let i=0;i<46;i++){
    const a=i/45*Math.PI,[x,y]=polar(a,.88);
    at(g,x,y+45+rng()*75,1.5+rng(),()=>paintBoulder(g,i%6,'cavern'));
  }
  const stone=tint(g,75,0,885,0,'#152343','#425576','#1d3250','#132544','#091830');
  ellipse(g,stone,480,374,rx,ry);
  for(let i=0;i<48;i++){
    const a=Math.PI*i/48,[x,y]=polar(a,1);
    line(g,[[x,y],[x,y+45]],'#091229',2);
    line(g,[[x+1,y],[x+1,y+45]],'#6f8eb485',1);
    if(i%3===0)diamond(g,x,y+25,4,7,'#baa37a');
  }
  for(const [drop,c,w] of [[45,'#0a122b',5],[43,'#759bc1',1],[38,'#091734',4],[35,'#5e769a',2],
    [15,'#0b1834',5],[12,'#978365',2],[8,'#152742',6],[5,'#7da6c4',2]]){
    arc(g,480,330+drop,rx,ry,0,Math.PI,c,w);
  }
}

// Phiến đá xếp theo hướng tâm, viền đồng bám sát giới hạn di chuyển.
function paving(g,rng){
  ellipse(g,'#192940',...center,rx,ry);
  for(let row=0;row<12;row++){
    const r=1-row/12,inside=r-1/12,n=Math.round(58*r);
    for(let i=0;i<n;i++){
      const a=TAU*(i+row*.37)/n,b=a+TAU/n;
      const p=(t,s)=>polar(a+(b-a)*t,s);
      const v=Math.floor((row===0?75:54)+rng()*12);
      const face=[p(.01,r),p(.5,r),p(.99,r),p(.99,inside),p(.5,inside),p(.01,inside)];
      polygon(g,'rgb('+v+','+(v+22)+','+(v+47)+')',face);
      line(g,[face[0],face[5]],'#19253bca',1);
      line(g,[face[4],face[3],face[2]],'#b9ddff4d',.8);
      if(rng()<.27){
        const t=.24+rng()*.46;
        line(g,[p(t,r),p(t-.13,r-.027),p(t-.05,r-.036),p(t-.18,r-.059)],'#142b43a9',1);
      }
    }
    ring(g,r,'#122639b3',1.6);
    ring(g,r-.005,'#bfeafa3e',.9);
  }
  for(const [r,c,w] of [[.998,'#92b7d8',2],[.979,'#14233b',7],[.976,'#ae996e',1.6],
    [.924,'#15283e',4],[.918,'#bbac82',1.5],[.907,'#acdbed',1]])ring(g,r,c,w);
  for(let i=0;i<24;i++){
    const a=TAU*i/24;
    const [x,y]=polar(a,.951);
    diamond(g,x,y,5,3,'#172539');diamond(g,x,y,3,2,'#d4bc89');
  }
}

function hoarfrost(g,rng){
  const mist=canvas(810,510),ctx=mist.getContext('2d'),image=ctx.createImageData(810,510);
  for(let i=0,j=0;j<510;j++)for(let k=0;k<810;k++,i+=4){
    const x=k-405,y=j-255,d=(x/rx)**2+(y/ry)**2;
    if(d>.99)continue;
    const v=field(x/73,y/45,64)*.5+field(x/23,y/14,171)*.27+field(x/7,y/5,72)*.16+rng()*.07;
    const frost=clamp((v+d*.46-.93)*4,0,1);
    image.data[i]=8+frost*158;
    image.data[i+1]=31+frost*191;
    image.data[i+2]=59+frost*194;
    image.data[i+3]=v*109+frost*117+rng()*22;
  }
  ctx.putImageData(image,0,0);g.drawImage(mist,75,75);
  for(let i=0;i<2800;i++){
    const a=rng()*TAU,r=.99-rng()**2*.29;
    const [x,y]=polar(a,r);
    if(field(x/47,y/38,371)>.51)pixel(g,x,y,1+rng()*3,1,'#beeaff69');
  }
}

function build(art){
  const sheet=canvas(width*2,height*2),g=sheet.getContext('2d'),rng=randomFrom(4177);
  g.setTransform(2,0,0,2,-2*left,-2*top);
  sky(g,art,rng);
  foundation(g,rng);
  paving(g,rng);
  hoarfrost(g,rng);
  for(const x of [205,236,273,645]){
    g.save();g.translate(x,286);g.transform(1,0,.48,1,0,0);
    wash(g,0,0,17+rng()*65,391,'#91dfff2a');g.restore();
  }
  const shade=g.createRadialGradient(480,277,309,480,277,733);
  shade.addColorStop(0,'#05072600');shade.addColorStop(1,'#01061ed9');
  pixel(g,left,top,width,height,shade);
  const under=cloudDeck(679,width,275);
  const cloud=veil(526,328,(ctx,b)=>under(ctx,b,0,84,.75));
  return {sheet,cloud};
}

let court;
export function drawMoonCourt(g,time,still,art){
  const {sheet,cloud}=court??=build(art);
  g.imageSmoothingEnabled=true;
  g.drawImage(sheet,left,top,width,height);
  const drift=still?0:time*8%width;
  g.drawImage(cloud,left+drift-width,526);
  g.drawImage(cloud,left+drift,526);
}
