import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,beveled,contour,diamond,outline,path,TAU,wash} from '../tong-mon/inlay-art.js';
import {jewel,mirrored,stoneCourse} from '../tong-mon/seal-stone-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';

const ink='#142e30',gold='#dab06b',ivory='#ffebaf',jade='#83fbc4';
const granite=['#51685e','#748576','#364e4e','#87977c','#e4dbad'];
const basalt=['#2e4946','#56695d','#21393d','#49665b','#93af8a'];
const bronze=['#996540','#ce9a52','#76523a',gold,ivory];
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const {cos,sin,PI}=Math;
const half=142,depth=94,rise=16,pitch=.56;
const frame=n=>beveled(0,0,half-n,(depth-n)*2,30-n*.52).map(([x,y])=>[x,y*.5]);

function paving(g,rand){
  g.save();
  path(g,frame(2));g.clip();
  g.fillStyle='#354c49';g.fillRect(-half,-depth,half*2,depth*2);
  const tones=['#7b927b','#6f8a79','#7e9584','#788d7a','#697f6f'];
  for(let j=-5;j<5;j++)for(let i=-4;i<=4;i++){
    const x=i*44+j%2*22,y=(j+.5)*20;
    const tile=beveled(x,y,21.5,9.45,.75+rand()*1.4);
    polygon(g,tones[Math.floor(rand()*tones.length)],tile);
    line(g,[tile[6],tile[7],tile[0],tile[1]],'#d7e3b295');
    line(g,tile.slice(2,6),'#1f393f91');
    for(let n=0;n<18;n++){
      g.fillStyle=n%3?'#26433c36':'#fff7b72e';
      g.fillRect(x-20+rand()*36,y-9+rand()*17,1+rand()*4,1);
    }
    if(rand()<.32){
      const u=x-20+rand()*38;
      line(g,[[u,y-9],[u-4,y-7],[u-2,y-6],[u-3,y-3]],'#33484498');
    }
  }
  const shade=g.createLinearGradient(-77,-78,73,90);
  shade.addColorStop(0,'#ffeda635');shade.addColorStop(.5,'#a3dcad00');shade.addColorStop(1,'#032c3c49');
  g.fillStyle=shade;g.fillRect(-half,-depth,half*2,depth*2);
  g.restore();
  for(const [n,c,w] of [[2,ivory,1],[8,ink,9],[8,'#1e5246',6],[5,gold,1],[11,gold,1],[15,'#374c3f',1]]){
    outline(g,frame(n),c,w);
  }
  // Bronze tendrils follow the clipped corners, on the same plane as the tiles.
  mirrored(g,()=>{
    for(const s of [-1,1]){
      g.save();g.scale(1,s);
      for(const p of [[[21,76],[42,76],[69,67],[87,57],[102,42],[111,44],[110,52],[101,53],[100,48],[104,47]],
        [[69,67],[93,64],[118,60],[123,45],[122,28],[116,24],[112,28],[115,34],[118,30]]]){
        contour(g,p);
        g.strokeStyle=ink;g.lineWidth=4;g.stroke();
        g.strokeStyle=gold;g.lineWidth=1.6;g.stroke();
      }
      for(const [x,y,a] of [[21,76,-.18],[58,72,-.41],[108,62,-.52],[122,28,-1.73]]){
        g.save();g.translate(x,y);g.rotate(a);
        const bud=[[-12,0],[-2,-3],[6,0],[-1,3]];
        polygon(g,'#29614e',bud);
        outline(g,bud,ink,2.6);outline(g,bud,gold,1.2);
        line(g,[[-8,0],[3,0]],jade,.95);g.restore();
      }
      jewel(g,134,72,4.3,3,jade);
      for(let x=14;x<100;x+=20)diamond(g,x,86,3.2,1.7,x===54?jade:gold);
      g.restore();
    }
    jewel(g,134,0,4,6,jade);
  });
}

function lichen(g,x,y,rand){
  const count=3+rand()*8;
  for(let n=0;n<count;n++){
    const u=x+rand()*12-6,v=y+rand()*5-2;
    ellipse(g,'#203931',u,v+1,3.2,1.8);
    ellipse(g,n%2?'#597948':'#406749',u,v,2+rand()*2,1+rand());
    g.fillStyle=n%3?'#a5ba68':'#7f965b';g.fillRect(u-1,v-1.5,1+rand(),1);
  }
}

function landing(g,end,rand){
  wash(g,0,end,119,32,'#223028c5');
  wash(g,0,end+9,85,26,'#9d86586b');
  for(let j=-1;j<=1;j++){
    const tile=beveled(j*35,end+4,17,6,2+rand()*2);
    polygon(g,basalt[2],tile.map(([x,y])=>[x,y+2]));
    polygon(g,j?'#798a72':'#8c9a80',tile);outline(g,tile,ink,.8);
    line(g,tile.slice(3,6),'#b4b896');
  }
  for(let i=0;i<96;i++){
    const x=(rand()-.5)*137,y=end+rand()*18;
    if(Math.abs(x)>50||y>end+10){
      const r=.5+rand()**3*4;
      ellipse(g,'#203b35',x,y+1,r,.6+r*.52);
      ellipse(g,i%2?'#737a5b':'#9a9d7b',x,y,r,.5+r*.51);
    }else{
      g.fillStyle=i%3?'#314d404c':'#cdd5ad71';g.fillRect(x,y,1+rand()*4,1);
    }
  }
  for(const x of [-62,-51,-35,17,49])lichen(g,x,end+6+rand()*6,rand);
}

// Project distance along the steps before subtracting height. The lower
// edge of each riser is the very next tread; on the far side it is hidden.
function flight(g,side){
  const count=4,drop=rise/count,run=10;
  const rand=randomFrom(445+side);
  // Keep the trail entrance open between the two signs on the back rim.
  const width=side>0?64:35;
  const point=(step,s,z=step)=>[s*(width-step*2),side*(depth+run*step)+z*drop];
  const end=point(count,0)[1];
  if(side>0)landing(g,end,rand);
  else wash(g,3,end+2,width+20,19,'#102524ad');
  for(let i=0;i<count;i++){
    const k=side>0?i:count-1-i;
    const a=point(k,-1),b=point(k,1),c=point(k+1,1,k),d=point(k+1,-1,k);
    const shade=g.createLinearGradient(0,a[1],0,d[1]);
    shade.addColorStop(0,'#455650');shade.addColorStop(.3,'#74886f');shade.addColorStop(1,'#a8ae8d');
    polygon(g,shade,[a,b,c,d]);
    for(let n=0;n<36;n++){
      const x=(rand()*2-1)*(c[0]-4),y=a[1]+side*(1+rand()*7);
      g.fillStyle=n%3?'#21393150':'#e2dbaa72';g.fillRect(x,y,rand()*4+1,1);
    }
    line(g,[a,b],ink,1.5);
    const seam=(side>0?17:12)*(k%2?1:-1);
    for(const x of [seam-34,seam,seam+34]){
      if(Math.abs(x)<c[0]-4)line(g,[[x,a[1]],[x,d[1]]],'#3547389c');
    }
    if(side>0){
      polygon(g,'#425653',[d,c,point(k+1,1),point(k+1,-1)]);
      for(const x of [-39,-17,17,39])line(g,[[x,c[1]],[x,c[1]+4]],ink);
      line(g,[c,d],'#d3d2ab',1.25);
      line(g,[[d[0],d[1]+1.4],[c[0],c[1]+1.4]],'#202e37a4');
      line(g,[point(k+1,-1),point(k+1,1)],ink,1.5);
      const u=(k%2?1:-1)*(19+rand()*24);
      line(g,[[u,c[1]+.5],[u-3,c[1]-2],[u,c[1]-4],[u-1,c[1]-6]],'#3647389e');
      const y=a[1]+5;
      diamond(g,0,y,8,3.6,'#365146');
      diamond(g,0,y,5.5,2.2,gold);
      diamond(g,0,y,2.5,1.5,'#4e8067');
    }else line(g,[[a[0],a[1]-1.5],[b[0],b[1]-1.5]],'#c2c798');
  }
  mirrored(g,()=>{
    const edge=(s,dx,h)=>[point(s,1)[0]+dx,point(s,1)[1]-h];
    const p=[edge(0,-4,3),edge(0,5,3),edge(count,5,3),edge(count,-4,3)];
    const shade=g.createLinearGradient(width-25,0,width,0);
    shade.addColorStop(0,'#12343500');shade.addColorStop(1,'#132d32bb');
    polygon(g,shade,[edge(0,-25,0),edge(0,0,0),edge(count,0,0),edge(count,-25,0)]);
    polygon(g,basalt[2],[p[0],p[3],edge(count,-4,0),edge(0,-4,0)]);
    polygon(g,granite[3],p);outline(g,p,ink,1.4);
    line(g,[edge(0,0,3),edge(count,0,3)],ink,5);
    line(g,[edge(0,0,3),edge(count,0,3)],gold,1.25);
    for(let i=1;i<count;i++)line(g,[edge(i,-4,3),edge(i,5,3)],ink);
    for(const k of [0,count]){
      g.save();g.translate(...point(k,1));
      stoneCourse(g,0,7,7,3,0,4,basalt);
      stoneCourse(g,0,6,6,3,4,6,granite);
      diamond(g,0,-6,4.5,2,ink);diamond(g,0,-6,3,1.35,gold);
      g.restore();
    }
  });
}

function masonry(g,rand){
  wash(g,6,40,196,125,'#102525db');
  // The bamboo beds stand on lower stone wings, leaving room for the
  // neighbouring ferns at (+/-260,70) to take root in actual soil.
  for(const s of [-1,1]){
    g.save();g.translate(s*196,40);
    wash(g,5,16,94,51,'#112523c7');
    stoneCourse(g,0,71,73,32,-14,-10,basalt);
    stoneCourse(g,0,67,70,30,-10,-4,basalt);
    stoneCourse(g,0,69,72,31,-4,0,granite);
    const rim=beveled(0,0,64,64,30).map(([x,y])=>[x,y*.5]);
    outline(g,rim,ink,2);outline(g,rim,gold,.94);
    g.restore();
  }
  flight(g,-1);
  stoneCourse(g,0,half+3,depth*2+5,31,-rise,-12,basalt);
  stoneCourse(g,0,half-1,depth*2-2,30,-12,-6,basalt);
  stoneCourse(g,0,half,depth*2,30,-6,-4,bronze);
  stoneCourse(g,0,half,depth*2,30,-4,0,granite);
  paving(g,rand);
  mirrored(g,()=>{
    for(let i=0;i<4;i++){
      const x=74+i*12;
      diamond(g,x,102,4.5,2.65,ink);
      diamond(g,x,102,3.2,1.8,i%2?gold:'#94ae7b');
    }
  });
  flight(g,1);
  for(const x of [-133,-106,-98,-95,-74,78,117,124,134]){
    const y=111-Math.max(0,Math.abs(x)-113)*.5;
    lichen(g,x,y-1,rand);
  }
}

const ring=(g,r,c,w)=>arc(g,0,0,r,r,0,TAU,c,w);
const tip=95;
function leafSeal(g,rand){
  wash(g,2,3,131,128,'#071e21e8');
  ellipse(g,ink,0,0,115,115);
  ellipse(g,'#245244',0,0,111,111);
  ellipse(g,'#103d3c',0,0,90,90);
  wash(g,0,0,87,87,'#319471');
  for(let i=0;i<1150;i++){
    const r=109*Math.sqrt(rand()),a=rand()*TAU;
    g.fillStyle=i%2?'#05202152':'#ffffd536';
    g.fillRect(r*cos(a),r*sin(a),.5+rand()*2.1,.8);
  }
  for(const [r,c,w] of [[113,gold,1.5],[108,ink,3],[108,ivory,1],[102,gold,1],[90,gold,1.9],[86,'#77c896',1],[70,gold,1.4]]){
    ring(g,r,c,w);
  }
  for(let i=0;i<144;i++){
    g.rotate(TAU/144);
    line(g,[[103,0],[i%3?105:107,0]],i%3?'#988357':ivory,1.4);
  }
  for(let i=0;i<6;i++){
    g.rotate(PI/3);
    // The facets share a curved central vein and turn away from the light.
    for(const s of [-1,1]){
      g.save();g.scale(1,s);
      g.beginPath();g.moveTo(12,0);
      g.bezierCurveTo(32,0,41,2,59,0);
      g.bezierCurveTo(47,16,19,23,12,0);
      const facet=g.createLinearGradient(12,0,59,0);
      facet.addColorStop(0,s<0?'#367257':'#155048');
      facet.addColorStop(.42,s<0?'#56b580':'#286354');
      facet.addColorStop(1,s<0?'#a4dfa1':'#3e9372');
      g.fillStyle=facet;g.fill();
      g.strokeStyle=ink;g.lineWidth=4;g.stroke();
      g.strokeStyle=s<0?ivory:gold;g.lineWidth=1.5;g.stroke();
      for(const x of [24,34,44])line(g,[[x,1],[x+5,(55-x)*.31]],'#d1f9a9',1.2);
      contour(g,[[32,18],[48,15],[62,4],[75,4],[81,9],[80,19],[72,21],[68,16],[73,10],[75,14]]);
      g.strokeStyle=ink;g.lineWidth=4;g.stroke();
      g.strokeStyle=gold;g.lineWidth=1.8;g.stroke();
      g.restore();
    }
    line(g,[[16,0],[58,0]],'#d8ffb7',1.5);
    jewel(g,tip,0,11,6,jade);
    g.rotate(PI/6);
    const socket=[[34,0],[61,-9],[87,0],[61,9]];
    polygon(g,'#1f5648',socket);outline(g,socket,ink,4);outline(g,socket,gold,1.4);
    diamond(g,62,0,16,4.4,jade);diamond(g,62,0,9,1.7,'#f2ffce');
    diamond(g,tip,0,8,3,gold);
    g.rotate(-PI/6);
  }
  ellipse(g,ink,0,0,17,17);ring(g,17,ivory,1.6);ring(g,13,gold,1.5);
  jewel(g,0,0,7,10,jade);
}

// The entire plate, including the stone joints and carvings, is immutable.
// Only the wave of light across the jade and drifting pollen are animated.
const court=smallSprite(600,156,176,g=>{
  g.lineJoin='round';g.lineCap='round';
  const rand=randomFrom(40729);
  masonry(g,rand);
  g.scale(1,pitch);
  leafSeal(g,rand);
},{density:3});
const shimmer=smallSprite(70,20,20,g=>{
  wash(g,0,0,34,19,'#5ffa93d6');
  wash(g,0,0,12,7,'#bbffc87b');
},{density:2});

export function drawWoodCourt(g,x,y,time,reduced){
  court(g,x,y);
  if(!graphics.light)return;
  g.save();g.translate(x,y);
  g.globalCompositeOperation='lighter';
  const t=reduced?0:time;
  for(let i=0;i<6;i++){
    const a=i*PI/3,phase=t*1.63-a,power=.35+.19*cos(phase);
    const u=tip*cos(a),v=tip*sin(a)*pitch;
    g.globalAlpha=power;shimmer(g,u,v);
    shimmer(g,38*cos(a),38*sin(a)*pitch);
    if(!reduced){
      const q=t*.79+a;
      g.globalAlpha=.74;
      arc(g,0,0,86,86*pitch,q-.23,q,'#92fedb',1.5);
      diamond(g,86*cos(q),86*sin(q)*pitch,2.2,1.4,ivory);
      if(i*100>=6*graphics.particles)continue;
      const age=(t*(.21+.036*(i%3))+i*.618)%1;
      const dx=sin(6*age+i)*9,dy=age*(29+i%3*6);
      g.globalAlpha=sin(PI*age);
      diamond(g,u+dx,v-dy,1.6,3,i%2?jade:ivory);
    }
  }
  g.restore();
}
