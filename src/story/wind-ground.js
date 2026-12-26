import {canvas,clamp,ellipse,polygon,randomFrom} from '../engine/pixels.js';
import {field} from '../maps/tong-mon/terrain-field.js';
import {arc,outline,wash,TAU} from '../maps/tong-mon/inlay-art.js';
import {paintBoulder} from '../maps/dong-bang-mach/frost-boulder.js';
import {crystalCluster} from '../maps/dong-bang-mach/frost-prisms.js';
import {bankStone} from '../maps/snow-ice.js';
import {drawPine} from './snow-ground.js';
import {at} from './craft.js';
import {windCenter} from './wind-stage.js';

// Băng sẫm dưới lòng hồ, tuyết đọng thành vạt quanh chân đá.
function ice(g,{left,top,width,height},rng){
  const base=canvas(width,height),ctx=base.getContext('2d'),image=ctx.createImageData(width,height);
  const {data}=image;
  for(let row=0,i=0;row<height;row++){
    const y=row+top,v=Math.abs(y-windCenter.y)/265;
    for(let col=0;col<width;col++,i+=4){
      const x=left+col,u=Math.abs(x-windCenter.x)/416;
      const cloud=field(x/104,y/59,23),snow=field(x/41,y/17,63),dust=field(x/8,y/4,76);
      const edge=u**6+v**6+cloud*.47+snow*.24+dust*.1;
      const shelf=clamp((edge-1.12)*2.9,0,1),frost=clamp((edge-.81)*1.6,0,1);
      const light=cloud*26+snow*8+dust*5+rng()*5+field(x/56,y/3,14)*6;
      const drift=clamp(1.58-u**4-v**4,0,1);
      const shade=light+frost*22+shelf*(27+drift*74+(dust-.5)*32);
      data[i]=9+shade;
      data[i+1]=41+shade+cloud*24-shelf*10;
      data[i+2]=70+shade+cloud*18-shelf*19;
      data[i+3]=255;
    }
  }
  ctx.putImageData(image,0,0);
  g.drawImage(base,left,top);
}

// Ấn cổ nằm dưới băng, nét khắc đứt quãng vì sương.
function seal(g,rng){
  at(g,windCenter.x,windCenter.y,1,()=>{
    g.scale(1,.59);
    wash(g,0,0,300,300,'#4bdde64d');
    for(let i=0;i<24;i++){
      const a=i*TAU/24,b=a+TAU/24-.009;
      g.globalAlpha=.22+rng()*.31;
      arc(g,0,0,172,172,a,b,'#0a2941',18);
      for(const r of [146,162,181,187])arc(g,0,0,r,r,a,b,'#a3e3ec',1.2);
      g.save();g.rotate(a+.123);
      for(const x of [168,173,178])outline(g,[[x,-11],[x,11]],'#90d7e2',1,false);
      if(i%3===0){
        outline(g,[[44,0],[120,-14],[155,0],[120,14]],'#a6eaf0',1.8);
        polygon(g,'#85d4e0',[[113,0],[127,-5],[144,0],[127,5]]);
      }
      g.restore();
    }
  });
}

function fracture(g,rng,x,y,a,length,depth){
  const points=[[x,y]];
  for(let left=length;left>0;){
    const span=Math.min(left,7+rng()*31),angle=a+rng()-.5;
    x+=span*Math.cos(angle);y+=span*Math.sin(angle)*.68;
    points.push([x,y]);
    left-=span;
    if(depth && rng()<.26)fracture(g,rng,x,y,a+(rng()<.5?-1:1)*.85,left*.62,depth-1);
  }
  outline(g,points,'#0a254b77',depth+1,false);
  outline(g,points.map(([x,y])=>[x,y-.9]),'#a3f1ff83',.47+depth*.29,false);
}

function glaze(g,rng){
  for(const [x,y,a,length] of [[90,194,.32,226],[273,62,1.1,227],[867,241,2.81,267],
    [642,72,1.87,132],[225,574,-1.03,282],[868,458,3.62,182],[584,566,-1.94,216]]){
    fracture(g,rng,x,y,a,length,2);
  }
  for(let i=0;i<2900;i++){
    const x=rng()*960,y=rng()*640;
    if(field(x/78,y/41,8)<.42)continue;
    g.fillStyle=i%4?'#d0f9ff19':'#11305525';
    g.fillRect(x,y,1+28*rng()**4,.5+rng());
  }
  for(const x of [220,572,740]){
    g.save();g.translate(x,208);g.transform(1,0,-.43,1,0,0);
    for(let i=0;i<6;i++)wash(g,rng()*94,0,7+rng()*38,306,'#a9eaff13');
    g.restore();
  }
}

function rim(g,rng,gate){
  const props=[];
  function rocks(x,y,count,size){
    for(let j=0;j<count;j++){
      const s=size*(.23+rng()*.71);
      props.push([x+(rng()-.5)*90,y+rng()*24,s,Math.floor(rng()*6)]);
    }
  }
  for(let x=-230;x<1210;x+=45+rng()*42){
    if(Math.abs(x-480)>94)rocks(x,36+rng()*23,5,1.68);
    rocks(x,630+rng()*46,5,1.4);
  }
  for(const side of [-1,1]){
    for(let y=0;y<750;y+=36+rng()*48){
      rocks(480+side*(476+rng()*32),y,6,1.45);
      for(let j=0;j<5;j++)props.push([480+side*(525+rng()*200),y+rng()*48,1+rng()*.82,-1]);
    }
    for(const y of [92,164,390,455,551])props.push([480+side*(449+rng()*46),y,1.05+rng()*.55,-1]);
  }
  for(const [x,y,s] of [[64,58,1.4],[162,62,1.64],[224,42,1],[310,57,1.13],[708,61,1.46],
    [786,58,1.2],[830,47,1.6],[103,685,1.35],[239,702,1],[735,713,1.29],[925,713,1.7]]){
    props.push([x,y,s,-1]);
  }
  for(const [x,y,s,k] of [[111,80,.7,3],[343,72,.68,2],[591,57,.85,1],[902,291,.8,0],
    [45,340,.92,6],[147,620,.71,7],[689,638,.87,5],[885,601,.66,2]]){
    props.push([x,y,s,k+6]);
  }
  props.push([480,86,1,-2]);
  props.sort((a,b)=>a[1]-b[1]);
  for(const [x,y,s,k] of props){
    wash(g,x+7*s,y+5*s,65*s,20*s,'#081b35d9');
    if(k===-1)drawPine(g,x,y,Math.floor(rng()*12),s);
    else if(k===-2){
      wash(g,x,y-23,90,117,'#0e2b4c');
      wash(g,x,y-33,54,102,'#6ffbff');
      g.save();
      g.filter='grayscale(55%) brightness(1.16)';
      g.drawImage(gate,x-96,y-144,192,144);
      g.restore();
      wash(g,x,y,92,41,'#66e5ff80');
    }else if(k<6)at(g,x,y,s,()=>paintBoulder(g,k,'frost'));
    else {
      wash(g,x,y-s*32,78*s,95*s,'#23ccff85');
      at(g,x,y,s,()=>crystalCluster(k-6,'frost').paint(g));
    }
  }
}

export function frozenSeal(g,area,gate){
  const rng=randomFrom(302);
  ice(g,area,rng);
  seal(g,rng);
  glaze(g,rng);
  // Rừng sau ấn môn và ngoài chân vách phía nam.
  for(let x=80;x<960;x+=52){
    drawPine(g,x,-24,x,1.14);
    drawPine(g,x+27,-4,x+2,.91);
    drawPine(g,x,744,x+3,.75);
  }
  rim(g,rng,gate);
  // Đá vụn nhỏ bám chân vách, chừa trống lối vào ấn môn.
  for(const [x,y,w,h] of [[76,171,17,38],[318,83,46,8],[592,84,34,7],[847,77,47,11],
    [882,326,15,43],[890,510,25,37],[95,531,22,27],[315,594,45,16],[656,584,69,13]]){
    for(let i=0;i<29;i++){
      const u=x+(rng()*2-1)*w,v=y+(rng()*2-1)*h;
      bankStone(g,u,v,1+rng()**3*7,rng);
    }
  }
  const shade=g.createRadialGradient(480,320,240,480,320,594);
  shade.addColorStop(0,'#04153400');
  shade.addColorStop(1,'#02112dc9');
  g.fillStyle=shade;
  g.fillRect(area.left,area.top,area.width,area.height);
}
