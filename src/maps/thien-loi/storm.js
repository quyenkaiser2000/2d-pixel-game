import {randomFrom,ellipse,clamp} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {wash,outline,TAU,diamond,arc} from '../tong-mon/inlay-art.js';
import {cloudDeck} from '../tong-mon/cloud-sea.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {createCloudLight} from '../../effects/cloud-light.js';
import {landscape,cell,mapWidth,mapHeight,sealY,canWalk} from './layout.js';
import {project,terrainHeightAt,rockBounds} from './elevation.js';
import {drawIsle} from './islets.js';
import {createPond} from './pond.js';
import {receiver} from './discharge.js';
import {hallActive,halls,strikeAge} from './hall-circuit.js';
import {skyStrike} from './thunderstroke.js';

const {cos,sin,PI}=Math;
const visible=(b,x,y,w,h)=>x+w>b.x&&x-w<b.x+b.width&&y+h>b.y&&y-h<b.y+b.height;

// Soft openings in the upper cloud deck. A narrow shaft and its spill
// share a footprint, including when it falls across a raised court.
const shaft=smallSprite(532,640,96,g=>{
  g.save();g.transform(1,0,.33,1,0,0);
  for(const [x,w] of [[-30,68],[35,10],[77,27],[115,6]]){
    const glow=g.createLinearGradient(x-w,0,x+w,0);
    glow.addColorStop(0,'#829fff00');glow.addColorStop(.45,'#b0dfff6c');glow.addColorStop(1,'#b2ceff00');
    g.fillStyle=glow;g.fillRect(x-w,-640,w*2,690);
  }
  g.globalCompositeOperation='destination-in';
  const mask=g.createLinearGradient(0,-640,0,60);
  mask.addColorStop(0,'#fff0');mask.addColorStop(.48,'white');mask.addColorStop(.87,'#fffa');mask.addColorStop(1,'#fff0');
  g.fillStyle=mask;g.fillRect(-320,-640,800,720);
  g.restore();
  wash(g,25,0,180,84,'#8ecfff6a');
},{density:.5});
const windows=[[4010,5790],[4350,4756],[1540,4390],[6570,4640],[1144,3080],[7072,3136],
  [4464,3280],[1880,1524],[6464,1552],[4080,1796]].map(([x,y])=>project(x,y));

// Subdivide a seeded discharge, preserving the endpoints across its afterglow.
// Branches inherit the channel's direction; never point a bolt at the hero.
function bolt(g,x,y,u,v,seed,power){
  if(power<.015)return;
  const rand=randomFrom(seed),length=Math.hypot(x-u,y-v),n=Math.ceil(length/13);
  const dx=(u-x)/length,dy=(v-y)/length;
  const points=[[x,y]],phase=rand()*TAU;
  g.save();g.lineJoin='round';g.globalAlpha*=power;
  for(let i=1;i<n;i++){
    const f=i/n;
    const width=sin(PI*f)*Math.min(39,length*.12);
    const jag=width*(sin(f*9+phase)*.74+sin(f*23)*.39+(rand()-.5)*.88);
    const a=x+dx*f*length-dy*jag,b=y+dy*f*length+dx*jag;
    points.push([a,b]);
    if(i%6===2){
      const twig=[[a,b]],side=rand()<.5?1:-1;
      for(let j=1;j<6;j++){
        const reach=j*(9+rand()*5),turn=j*(5+rand()*7)*side;
        twig.push([a+dx*reach-dy*turn,b+dy*reach+dx*turn]);
      }
      outline(g,twig,'#8d7cff68',4,false);outline(g,twig,'#d3cdffbc',1,false);
    }
  }
  points.push([u,v]);
  for(const [w,c] of [[19,'#6b4fff23'],[9,'#795bff51'],[4,'#6daaffae'],[1.6,'#f0feff']])outline(g,points,c,w,false);
  wash(g,u,v,74,62,'#8bc6ffc4');
  diamond(g,u,v,4,14,'#eaffff');diamond(g,u,v,18,2,'#fff');
  g.restore();
}

// Terrain interpolates the bank between 8px samples. Skip a block only
// when all samples (including one cell of padding) are on solid ground.
export function skyMask(bank,projected=false){
  const size=cell*8,cols=Math.ceil(mapWidth/size),rows=Math.ceil(mapHeight/size);
  const exposed=new Uint8Array(cols*rows);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const k=j*cols+i;
    for(let y=j*size-cell;y<=(j+1)*size+cell && !exposed[k];y+=cell){
      for(let x=i*size-cell;x<=(i+1)*size+cell;x+=cell){
        if(bank(x,y)<0){exposed[k]=1;break;}
      }
    }
  }
  return (g,b)=>{
    const left=Math.floor(b.x/size),right=Math.ceil((b.x+b.width)/size);
    const bottom=Math.ceil((b.y+b.height)/size);
    g.beginPath();
    let visible=false;
    for(let j=Math.floor(b.y/size);j<bottom;j++){
      let start=left;
      for(let i=left;i<=right;i++){
        if(i<right && exposed[j*cols+i])continue;
        if(i>start){
          const y=j*size;
          const {high,low}=projected?rockBounds(start*size,y,(i-start)*size,size):{high:0,low:0};
          const top=y-high,bottom=y+size-low;
          g.rect(start*size,top,(i-start)*size,bottom-top);
          visible=true;
        }
        start=i+1;
      }
    }
    if(visible)g.clip();
    return visible;
  };
}


const seal=project(4200,sealY)[1];
// The closed threshold extends beyond the columns across both shoulders.
const bars=[];
export function drawSeal(g,b,t,age,open){
  if(age>=1280||!visible(b,4200,seal,820,240))return;
  if(!bars.length){
    for(let x=3150;x<=5250;x+=6)if(canWalk(x,sealY,true))bars.push(project(x,sealY));
  }
  const f=open?clamp(age/1280,0,1):0;
  g.save();
  const beam=g.createLinearGradient(0,seal-109,0,seal);
  beam.addColorStop(0,'#735bff00');beam.addColorStop(.7,'#7756f349');beam.addColorStop(1,'#a988ffbf');
  for(const [x,y] of bars){
    const d=Math.abs(x-4200);
    if(d<1050*f)continue;
    const v=y-5*sin(x*.036+t*2);
    g.globalAlpha=1-f;
    g.fillStyle=beam;g.fillRect(x-3,v-105,6,105+y-v);
    g.fillStyle='#b3efff';g.fillRect(x-3,y-3,6,3);
    const a=(x*.037+t*.3)%1;
    g.globalAlpha*=sin(PI*a);
    diamond(g,x,y-76*a,1.7,5,'#faf7ff');
  }
  g.translate(4200,seal-53);
  g.globalAlpha=1-f;
  wash(g,0,0,113,87,'#5f37ffd1');
  g.save();g.rotate(t*.35+f*3);
  for(const r of [33,42,47])arc(g,0,0,r+f*130,r+f*130,0,TAU,'#efcd98',1.3);
  for(let i=0;i<8;i++){
    g.rotate(PI/4);diamond(g,42+130*f,0,8,4,'#ffebc9');diamond(g,42+130*f,0,4,2,'#77bfff');
  }
  g.restore();
  g.font='bold 14px serif';g.textAlign='center';g.lineWidth=4;g.strokeStyle='#201346';
  const title=open?'Đã phá phong ấn':'Phong ấn Lôi Long';
  g.strokeText(title,0,5);g.fillStyle='#fff0b0';g.fillText(title,0,5);
  if(open){
    g.globalAlpha=sin(PI*f);
    for(let i=0;i<44;i++){
      const a=i*2.4,r=f*(64+((i*91)%146));
      diamond(g,cos(a)*r,sin(a)*r-f*64,2,6,'#d5faff');
    }
    wash(g,0,0,220,140,'#acbeff99');
  }
  g.restore();
}

export function createStorm(){
  const {at,bank}=landscape();
  const mask=skyMask(bank,true);
  const low=cloudDeck(9123,1672,766),high=cloudDeck(2357,963,419);
  const rand=randomFrom(4718),islets=[];
  for(let i=0;i<1000&&islets.length<32;i++){
    const x=rand()*mapWidth,y=rand()*mapHeight;
    if(!at(x,y)&&[0,1,2,3,4,5,6,7].every(k=>!at(x+195*cos(TAU*k/8),y+190*sin(TAU*k/8)))&&
      islets.every(([u,v])=>Math.hypot(u-x,v-y)>518))islets.push([x,y,85+Math.round(rand()*111)]);
  }
  function sky(g,b,plan,t){
    g.save();
    const north=-terrainHeightAt(0,0);
    g.fillStyle='#22294b';g.fillRect(b.x,b.y,b.width,b.height);
    // Allow the cloud sea to extend continuously behind the high crown.
    if(b.y>=north&&!mask(g,plan)){g.restore();return;}
    if(!graphics.sea)t=0;
    low(g,b,5*t,t,.86);
    for(const [x,y,w] of islets){
      const v=y-terrainHeightAt(x,y);
      if(visible(b,x,v,w,w))drawIsle(g,x,v,w,t);
    }
    high(g,b,14*t,2*t,.54);
    g.restore();
  }
  const strikes=[[receiver.x,receiver.y,receiver.rise,receiver.period,receiver.phase],
    [4200,1576,363,8,4.2]];
  const crowns=halls.map(hall=>({hall,tip:project(hall.x,hall.base,hall.rise)[1],cache:{}}));
  function charge(g,b,t,reduced,room,combat){
    if(!graphics.light||reduced)return;
    for(const [x,y,h,period,phase] of strikes){
      const [,tip]=project(x,y,h);
      if(!visible(b,x,tip-218,236,370)||(y===sealY&&room?.open))continue;
      const age=(t+phase)%period;
      if(age>.85)continue;
      const seed=Math.floor((t+phase)/period)+x;
      const intensity=Math.exp(-age*4)*(.8+.2*cos(age*26));
      bolt(g,x+172*cos(seed),tip-607,x,tip,seed,intensity);
      wash(g,x,tip+63,230,240,'rgba(125,159,255,'+intensity*.41+')');
    }
    for(const {hall,tip,cache} of crowns){
      const {x,period,phase}=hall;
      if(!visible(b,x,tip-250,396,469)||!hallActive(hall,combat))continue;
      const f=strikeAge(hall,t),age=f>period-.15?f-period:f;
      if(age>.84)continue;
      const seed=x+Math.round((t+phase-age)/period);
      skyStrike(g,x,tip,age,seed,cache,b.y<tip-579);
      g.save();g.globalAlpha=age<0?.16*(1+age/.15):.48*Math.exp(-age*4.4);
      wash(g,x,tip+77,222,266,hall.glow);
      g.restore();
    }
  }
  const shadows=createCloudLight(758,0);
  function air(g,b,t,reduced){
    if(graphics.rays){
      g.save();g.globalCompositeOperation='lighter';
      for(const [x,y] of windows){
        if(!visible(b,x,y-260,306,380))continue;
        g.globalAlpha=.29+.104*cos(t*.55+x);
        shaft(g,x+32*sin(t*.32+y),y);
      }
      g.restore();
    }
    if(graphics.mist)high(g,b,11*t,-4*t,.093);
    if(reduced||!graphics.particles)return;
    g.save();
    for(let i=Math.floor((b.x-64)/180);i<=(b.x+b.width+64)/180;i++)
      for(let j=Math.floor((b.y-80)/146);j<=(b.y+b.height+80)/146;j++){
        const seed=i*913+j*469;
        for(let k=0;k<graphics.particles/25;k++){
          const p=seed+k*63.35,cycle=t*(.13+.03*cos(p))+p;
          const f=cycle-Math.floor(cycle),a=sin(f*PI);
          const x=(i+.5+.47*sin(p))*180+f*52+11*cos(6*f+p);
          const y=(j+.5+.45*cos(p*3))*146-68*f;
          g.globalAlpha=a*a*.8;
          if(k===0){
            diamond(g,x,y,1,4,'#e2fcff');diamond(g,x,y,4,1,'#b3ecff');
          }else ellipse(g,k===2?'#e5bfff':'#c8efff',x,y,1.4,1);
        }
      }
    g.restore();
  }
  return {sky,water:createPond(),charge,air,shadows};
}
