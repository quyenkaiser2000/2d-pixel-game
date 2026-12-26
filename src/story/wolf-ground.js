import {clamp,ellipse,polygon,randomFrom} from '../engine/pixels.js';
import {field} from '../maps/tong-mon/terrain-field.js';
import {outline,wash} from '../maps/tong-mon/inlay-art.js';
import {drawWinterShrub,drawWinterTuft} from '../maps/snow-brush.js';
import {cragArt} from '../maps/snow-crags.js';
import {bankStone} from '../maps/snow-ice.js';
import {drawPine,drawRock,paintSnow,pawPrint} from './snow-ground.js';

export const area={left:-250,top:-190,width:1460,height:930};
const cache=new WeakMap();

// Suối vòng qua gốc tùng rồi đổ về phía đông nam, ngoài khoảng trống của đàn sói.
function channel(t,lane=0){
  const a=clamp((t-775)/204,0,1)*Math.PI/2;
  const x=Math.min(t,775)+143*Math.sin(a)+Math.max(t-979,0)*.09;
  const y=8+151*(1-Math.cos(a))+Math.max(t-979,0);
  return [x+Math.cos(y/51)*11-lane*Math.sin(a),y+Math.sin(x/71)*12+lane*Math.cos(a)];
}
function stream(g,rng){
  const edge=(t,s)=>s*(33+20*(field(t/64,s,85)-.5)+10*(field(t/16,s,98)-.5)+4*(field(t/6,s,141)-.5));
  const strip=(s,extra)=>Array.from({length:970},(_,i)=>{
    const t=i*2-300;
    return channel(t,edge(t,s)+extra*s*(.45+field(t/22,s,19))+rng()*2);
  });
  for(const [extra,c] of [[7,'#f6fbff'],[4,'#87aeca'],[2,'#3a6887'],[0,'#96cedf'],[-3,'#528fb1'],[-6,'#31789b'],[-10,'#206386'],[-14,'#1b577d']])
    polygon(g,c,[...strip(-1,extra),...strip(1,extra).reverse()]);
  for(let i=0;i<1750;i++){
    const t=rng()*1920-300,lane=(rng()-.5)*53;
    const [x,y]=channel(t,lane);
    ellipse(g,i%4?'#b2efff55':'#16335566',x,y,1+rng()*6,.4+rng()*.52);
  }
  for(let i=0;i<46;i++){
    const t=rng()*1900-300,s=rng()<.5?-1:1;
    for(let j=0;j<6;j++){
      const u=t+36*rng(),[x,y]=channel(u,edge(u,s)+rng()*18-8);
      bankStone(g,x,y,j?2+rng()*6:8+rng()*10,rng);
    }
  }
}

export function current(g,time,still){
  g.save();
  for(let i=0;i<145;i++){
    const t=(i*149+(still?0:time*(24+i%6*3)))%1900-275,lane=14*Math.sin(i*3.38);
    const [x,y]=channel(t,lane);
    if(x>130&&x<337||x>404&&x<674)continue;
    g.globalAlpha=.25+.16*Math.sin(i+(still?0:time*3));
    outline(g,[[x,y],channel(t+4+i%11,lane)],'#c5f9ff',.9,false);
  }
  g.restore();
}

// Hai hình trong cùng ảnh có tán rộng và chân hang lấn sang nửa bên cạnh.
function landmark(g,image,pine){
  const x=pine?500:235,y=pine?93:76,k=pine?.25:.185;
  wash(g,x+11,y-4,106,14,'#123365db');
  if(pine){
    wash(g,x+71,y+9,116,31,'#36528472');
    wash(g,x+120,y+25,88,24,'#35528855');
  }
  g.save();g.translate(x,y);g.scale(k,k);
  g.translate(pine?-325:-1310,-860);
  const cut=[[1000,0],[1000,435],[791,653],[791,887]],side=pine?0:1774;
  g.beginPath();g.moveTo(side,0);
  for(const [u,v] of cut)g.lineTo(u,v);
  g.lineTo(side,887);g.closePath();g.clip();
  g.drawImage(image,0,0);g.restore();
}

function tracks(g,rng){
  for(const [x,y,u,v,bend] of [[230,70,451,139,28],[449,149,388,288,-27],[77,444,392,290,49],[430,282,726,362,-41],[731,360,892,527,15]]){
    const n=Math.floor(Math.hypot(u-x,v-y)/15);
    for(let i=0;i<n;i++){
      const t=i/n,a=Math.atan2(v-y+bend*Math.PI*Math.cos(t*Math.PI),u-x),step=i%2?5:-5;
      g.globalAlpha=.42+rng()*.47;
      pawPrint(g,x+(u-x)*t-step*Math.sin(a),y+(v-y)*t+bend*Math.sin(t*Math.PI)+step*Math.cos(a),a+Math.PI/2,1+rng()*.28);
    }
  }
  g.globalAlpha=1;
}

// Bóng tùng kéo về đông nam, tuyết dồn ở chỗ rễ bám đất.
function roots(g,rng){
  wash(g,504,91,95,9,'#1932589e');
  for(const [u,v] of [[443,86],[538,94],[570,90],[601,86],[182,73],[299,74]]){
    for(let i=0;i<11;i++){
      const x=u+rng()*26-13,y=v+rng()*6-3,r=2+rng()*6;
      ellipse(g,'#85a3c6',x,y+1,r,r*.39);
      ellipse(g,'#e7f1ff',x-1,y,r,r*.36);
    }
    drawWinterTuft(g,{x:u+5,y:v+1,size:.77},0);
    if(u===601||u===182||u===443)drawWinterShrub(g,{x:u-4,y:v+3,size:1.06},0);
  }
}

function snowLight(g){
  const rng=randomFrom(945);
  g.save();
  g.translate(480,300);
  g.transform(1,0,-.66,1,0,0);
  for(const [x,r] of [[-232,106],[61,154],[325,55]]){
    wash(g,x,3,r,495,'#fff3d653');
    for(let i=0;i<9;i++)wash(g,x+(rng()-.5)*r,0,r*(.04+.28*rng()),415,'#fff9da14');
  }
  g.restore();
  for(let i=0;i<2600;i++){
    const x=97+rng()*783,y=77+rng()*491;
    g.fillStyle=i%4?'#ffffff7c':'#6384aa52';
    g.fillRect(x,y,.65+rng()*2,.7);
  }
}

export function wolfGround(image){
  if(cache.has(image))return cache.get(image);
  const rng=randomFrom(717),worn=(x,y)=>clamp(1.4-Math.hypot((x-465)/382,(y-307)/225),0,1);
  const {sheet,g}=paintSnow({...area,worn});
  g.fillStyle='#aec6e371';
  g.fillRect(area.left,area.top,area.width,area.height);
  stream(g,rng);
  snowLight(g);
  const props=[];
  for(let i=0;i<1150;i++){
    const x=-255+rng()*1500,y=-170+rng()*1050,size=.63+rng()*.8;
    if(x>102-47*size&&x<858+47*size&&y>77&&y<563+122*size)continue;
    if(y>-49&&y<110&&x<937||Math.abs(x-937)<71&&y<764)continue;
    if(y<0&&y>-120&&(Math.abs(x-178)<207||Math.abs(x-660)<194))continue;
    if(props.some(p=>Math.hypot(x-p.x,(y-p.y)*1.6)<49))continue;
    props.push({x,y,size,seed:i});
    wash(g,x+33*size,y+15,84*size,28*size,'#27498682');
  }
  for(const [x,y,rx,height] of [[-141,259,139,202],[-114,508,151,135],[178,-81,204,142],[660,-80,189,147],[1124,197,116,199],[1158,573,168,232]]){
    g.save();g.translate(x,y);cragArt(g,{x,y,rx,ry:52,height});g.restore();
  }
  for(const p of props.sort((a,b)=>a.y-b.y))drawPine(g,p.x,p.y,p.seed,p.size);
  for(const [x,y] of [[75,168],[65,339],[71,527],[260,610],[583,624],[796,604],[876,470],[872,257],[815,70],[354,71],[136,76]]){
    wash(g,x+24,y+3,85,26,'#34548677');
    for(let j=0;j<20;j++){
      const item={x:x+rng()*75-38,y:y+rng()*33-15,size:.6+rng()*.7};
      (j%6?drawWinterTuft:drawWinterShrub)(g,item,0);
    }
    drawRock(g,x,y,1+rng()*.64);
    drawRock(g,x-22,y+9,.53);
  }
  landmark(g,image,false);
  landmark(g,image,true);
  roots(g,rng);
  tracks(g,rng);
  g.save();g.translate(480,320);g.scale(1,.68);
  const dim=g.createRadialGradient(0,0,150,0,0,760);
  dim.addColorStop(0,'#264c8121');dim.addColorStop(.48,'#1735724a');dim.addColorStop(1,'#081936ed');
  g.fillStyle=dim;g.fillRect(-750,-800,1500,1600);g.restore();
  cache.set(image,sheet);
  return sheet;
}
