import {canvas,detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,beveled,diamond,outline,path,TAU,wash} from './inlay-art.js';
import {stoneCourse} from './seal-stone-art.js';
import {stairTreadAt} from './layout.js';
import {stairHalfWidthAt} from './island-layout.js';
import {herbHall,herbHallCheek,herbHallCourt,herbHallCrownRoof,herbHallFlights,
  herbHallLandings,herbHallView} from './herb-hall-layout.js';
import {drawMasonryFlight,drawStairFootShadow} from './masonry-art.js';

const bronze='#bd9864', gold='#e9cc8e', light='#f8efcc', jade='#477663', ink='#2d493e';
const limestone=['#dbd3b7','#e1d9bf','#ccc7a9','#d3cfb4','#d7ccb0'];
const plinth=['#979c85','#bdb89c','#737e6c','#d8d0b4','#fff0c6'];
export const herbStairStone={
  wall:['#33443b','#737c69','#4f6557','#b4b49a','#969d81','#eadfbb','#627664','#889178','#566a58','#b5b69b'],
  tread:['#d3c9ad','#c5bea5','#d8ceb1'],riser:['#7c826e','#73806d'],
  nose:'#eee3c3',shadow:'#364b40',joint:'#a69f85',riserJoint:'#44584a',fleck:'#8a8a6f67',
  groundShadow:'#233b2dba'
};

function leaf(ctx,x,y,angle,size,face=gold,shadow=jade) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  ctx.scale(size,size);
  polygon(ctx,shadow,[[0,2],[-4,-2],[-5,-7],[0,-14],[5,-8],[5,-4]]);
  polygon(ctx,face,[[0,1],[-3,-3],[-4,-7],[0,-13],[3,-8],[3,-4]]);
  detailLine(ctx,0,1,0,-10,shadow);
  detailLine(ctx,0,-4,-2,-6,shadow);
  ctx.restore();
}

export function herbRosette(ctx,x,y,r,tone=gold) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(1,.55);
  ellipse(ctx,'#3b584869',1,2,r+2,r+2);
  ellipse(ctx,'#878f75',0,0,r,r);
  ellipse(ctx,ink,0,0,r-1,r-1);
  arc(ctx,0,0,r-2,r-2,0,TAU,tone,1);
  arc(ctx,0,0,r*.69,r*.69,0,TAU,'#c6b890a3',.85);
  for(let i=0;i<6;i++){
    const a=i*TAU/6;
    leaf(ctx,Math.sin(a)*r*.17,-Math.cos(a)*r*.17,a,r*.052,tone,'#769676');
    diamond(ctx,Math.sin(a)*r*.84,-Math.cos(a)*r*.84,1.9,2.6,'#c6deb2');
  }
  diamond(ctx,0,0,r*.20,r*.22,light);
  diamond(ctx,0,0,r*.15,r*.16,'#91c4a2');
  ctx.restore();
}

// The straight drop belongs to the masonry face. The rim projects in
// the ground plane and overshadows the mortar under it.
export function herbRetainingFace(ctx,a,b,height,seed) {
  const [x,y]=a,[ux,uy]=b,dx=ux-x,dy=uy-y;
  const turn=Math.abs(dy)>1,shadow=dy*dx<0;
  const random=randomFrom(seed);
  const at=(t,z)=>[x+dx*t,y+dy*t+z];
  const band=(z,v)=>[at(0,z),at(1,z),at(1,v),at(0,v)];
  const cap=Math.min(4,height*.27),toe=Math.min(4,height*.28);
  polygon(ctx,'#2c433584',band(height-1,height+4).map(([u,v])=>[u+2,v+2]));
  polygon(ctx,shadow?'#354b42':'#475646',band(0,height));
  const count=Math.max(1,Math.round(Math.hypot(dx,dy)/26));
  const rows=height>=12?2:1;
  const course=(height-toe-2)/rows;
  for(let row=0;row<rows;row++) {
    const z=2+row*course,low=z+course-.65;
    for(let i=0;i<=count;i++) {
      const l=Math.max(0,(i-row*.45)/count),r=Math.min(1,(i+.96-row*.45)/count);
      if(r<=l) continue;
      const tint=shadow?['#526c60','#587365','#657b69']:['#7d8972','#88917a','#778570'];
      polygon(ctx,tint[Math.floor(random()*tint.length)],[at(l,z),at(r,z),at(r,low),at(l,low)]);
      outline(ctx,[at(l,z),at(r,z)],shadow?'#a1af8e5e':'#d9cda966',.7,false);
    }
  }
  polygon(ctx,'#283d307f',band(0,2.5));
  polygon(ctx,turn?'#657661':'#768876',band(height-toe,height-.8));
  outline(ctx,[at(0,height-toe+.5),at(1,height-toe+.5)],'#9fac8b',.85,false);
  outline(ctx,[at(0,height),at(1,height)],'#34493b',1,false);
  polygon(ctx,shadow?'#a5af93':'#c5bfa4',band(-cap,0));
  outline(ctx,[at(0,0),at(1,0)],'#e1d7b2',.95,false);
  for(let i=1;i<count;i++) {
    const t=i/count;
    outline(ctx,[at(t,-cap),at(t,0)],'#7e8e74',.9,false);
    if(random()<.28) {
      const [u,v]=at(t,0);
      outline(ctx,[[u,v-1],[u+1,v+2],[u+.6,v+5]],'#5b6a52',.85,false);
      for(let j=0;j<4;j++) pixel(ctx,u+(random()-.5)*5,v+random()*3-2,2,1,'#7f916791');
    }
  }
}

function courtPaving(ctx) {
  const random=randomFrom(36191);
  polygon(ctx,'#3648396c',herbHallCourt.map(([x,y])=>[x+5,y+13]));
  polygon(ctx,'#929781',herbHallCourt);
  ctx.save();
  path(ctx,herbHallCourt);
  ctx.clip();
  for(let y=1348,row=0;y<1518;y+=13,row++) for(let x=250-(row%2)*19;x<696;x+=38) {
    pixel(ctx,x,y,37,12,limestone[Math.floor(random()*limestone.length)]);
    pixel(ctx,x+1,y,35,1,'#fff2cc9e');
    pixel(ctx,x+1,y+11,35,1,'#82957b83');
    for(let i=0;i<4;i++) pixel(ctx,x+4+random()*29,y+3+random()*7,1+random()*3,1,
      i%3?'#90977852':'#f8ecca80');
    if(random()<.17) outline(ctx,[[x+18,y+7],[x+22,y+8],[x+28,y+6],[x+33,y+7]],'#f9edba8c',.7,false);
  }
  const shade=ctx.createLinearGradient(0,1430,0,1491);
  shade.addColorStop(0,'#102e28a3');
  shade.addColorStop(.39,'#28463447');
  shade.addColorStop(1,'#79957300');
  polygon(ctx,shade,herbHallCourt);
  outline(ctx,herbHallCourt,'#738370',13);
  outline(ctx,herbHallCourt,'#4a6355',9);
  outline(ctx,herbHallCourt,'#c5bb9b',6);
  ctx.restore();
  for(const flank of [herbHallCourt.slice(5,9),herbHallCourt.slice(10,15)]) {
    for(let i=1;i<flank.length;i++) {
      // The platform toes bend into the central walk at the last bays.
      const [a,b]=[flank[i-1],flank[i]].sort((p,q)=>p[0]-q[0]);
      const height=Math.min(12,5+Math.abs((a[0]+b[0])*.5-herbHall.x)*.04);
      herbRetainingFace(ctx,a,b,height,a[0]*71+b[1]);
    }
  }
  const seam=[[298,1450],[342,1474],[418,1489],[449,1505],[514,1505],[548,1493],[641,1493],[675,1470]];
  outline(ctx,seam,'#738875',3.5,false);
  outline(ctx,seam,'#dfcd9d',1,false);
  for(const [u,v] of seam.slice(1,-1)) {
    diamond(ctx,u,v,5.2,2.8,ink);
    diamond(ctx,u,v,3.9,1.7,gold);
    diamond(ctx,u,v,2.4,1.2,jade);
  }
}

function flightWidth(section,y) {
  return stairHalfWidthAt(section,y)*.52;
}

// Cloth wraps around the nosing in separate tread and riser planes.
function clothCourse(ctx,section,top,nose,bottom) {
  const {x}=section,a=flightWidth(section,top),b=flightWidth(section,bottom);
  const fabric=ctx.createLinearGradient(0,top,0,nose);
  fabric.addColorStop(0,'#153e36');
  fabric.addColorStop(.38,'#2f705b');
  fabric.addColorStop(1,'#4b9070');
  polygon(ctx,fabric,[[x-a,top],[x+a,top],[x+b,nose],[x-b,nose]]);
  if(nose<bottom) polygon(ctx,'#163d35',[[x-b,nose],[x+b,nose],[x+b,bottom],[x-b,bottom]]);
  for(const s of [-1,1]) {
    const edge=[[x+s*(a-2),top],[x+s*(b-2),nose],[x+s*(b-2),bottom]];
    outline(ctx,edge,ink,2.6,false);
    outline(ctx,edge.slice(0,2),gold,1.12,false);
    outline(ctx,edge.slice(1),'#987440',1,false);
    outline(ctx,[[x+s*(a-4),top],[x+s*(b-4),nose]],'#b7c899',.65,false);
  }
  if(nose<bottom) pixel(ctx,x-b+2,nose-1,2*b-4,1,'#c5d3a87a');
}

export function drawHerbFlight(ctx,section,markCloth=false) {
  const random=randomFrom(section.x*31+section.top*17);
  drawMasonryFlight(ctx,section,herbStairStone,random);
  const {x,top,bottom}=section;
  for(let y=top,row=0;y<bottom;row++) {
    const {nose,end}=stairTreadAt(section,y);
    const a=stairHalfWidthAt(section,y),b=stairHalfWidthAt(section,nose);
    const c=stairHalfWidthAt(section,end);
    const grade=ctx.createLinearGradient(0,y,0,nose);
    grade.addColorStop(0,'#53695385');
    grade.addColorStop(1,'#53695300');
    polygon(ctx,grade,[[x-a,y],[x+a,y],[x+b,nose],[x-b,nose]]);
    polygon(ctx,'#2d493d88',[[x-b,nose],[x+b,nose],[x+c,nose+1.25],[x-c,nose+1.25]]);
    pixel(ctx,x-c,end-1,c*2,1,'#304938');
    for(let k=0;k<3;k++) {
      const u=x-b+random()*2*b;
      pixel(ctx,u,nose-1,1+random()*3,1,k%2?'#adac92':'#b8b69b');
    }
    if(markCloth) {
      clothCourse(ctx,section,y,nose,end);
      if(nose-y>=3) {
        const center=(y+nose)*.5;
        if(row%2===0) {
          diamond(ctx,x,center,2.5,1.5,gold);
          for(const side of [-1,1]) {
            const reach=flightWidth(section,y)-6;
            outline(ctx,[[x+side*3,center],[x+side*reach*.62,y+1],[x+side*reach,y+1],[x+side*reach*.78,center+.5]],
              '#edca84',.86,false);
          }
        } else diamond(ctx,x,center,1.6,1.25,'#d9efbc');
      }
    }
    y=end;
  }
}

export function herbStairSides(ctx,section,cheek) {
  const {x,top,bottom}=section;
  for(const s of [-1,1]) {
    const u=x+s*stairHalfWidthAt(section,top),v=x+s*stairHalfWidthAt(section,bottom);
    const run=section.run?1:0;
    const a=[u,top-4-run*2],b=[v,bottom-4],c=[v+s*cheek,bottom-4],d=[u+s*cheek,top-4-run*2];
    const fade=ctx.createLinearGradient(u,top,u-s*(s===1?10:15),top);
    fade.addColorStop(0,s===1?'#273b318c':'#253c31b8');
    fade.addColorStop(1,'#30483f00');
    polygon(ctx,fade,[[u,top],[v,bottom],[v-s*8,bottom],[u-s*16,top]]);
    polygon(ctx,s===1?'#4c6055':'#637768',[d,c,[c[0],bottom+2],[d[0],top+2]]);
    polygon(ctx,'#42574b',[b,c,[c[0],bottom+3],[b[0],bottom+3]]);
    polygon(ctx,'#5a6f60',[a,b,[b[0],bottom+1],[a[0],top]]);
    polygon(ctx,s===1?'#a9ac90':'#bdbea3',[a,d,c,b]);
    outline(ctx,[a,b],'#e3d9b4',1,false);
    outline(ctx,[d,c],'#607965',1,false);
    if(bottom-top>=13) for(const t of [.29,.66]) {
      const px=a[0]+(b[0]-a[0])*t,py=a[1]+(b[1]-a[1])*t;
      outline(ctx,[[px,py],[px+s*cheek,py]],'#637762',.85,false);
      outline(ctx,[[px,py+.8],[px+s*cheek,py+.8]],'#d1c7a4',.65,false);
    }
  }
}

function stairs(ctx) {
  const lower=herbHallFlights.at(-1);
  drawStairFootShadow(ctx,lower,herbHallCheek,herbStairStone);
  for(const section of [...herbHallFlights,...herbHallLandings].sort((a,b)=>a.top-b.top)) {
    const {x,top,bottom,run,topWidth,width}=section;
    if(run) drawHerbFlight(ctx,section,true);
    else {
      polygon(ctx,limestone[0],[[x-topWidth/2,top],[x+topWidth/2,top],[x+width/2,bottom],[x-width/2,bottom]]);
      pixel(ctx,x-width/2,bottom-2,width,1,light);
      clothCourse(ctx,section,top,bottom,bottom);
      herbRosette(ctx,x,(top+bottom)*.5,8);
    }
    herbStairSides(ctx,section,herbHallCheek);
  }
}

const glass=['#aa8150','#e4c684','#526a53','#f4d99c','#fff1b5'];
const roof=['#3e6053','#5d826b','#294a3c','#51785f','#dfc183'];
function lantern(ctx,x,y) {
  ctx.save();
  ctx.translate(x,y);
  ellipse(ctx,'#39463882',2,2,9,4);
  wash(ctx,0,0,19,10,'#ffd17775');
  stoneCourse(ctx,0,7.2,5,2,0,4,plinth);
  stoneCourse(ctx,0,5.5,4,2,4,14,plinth);
  stoneCourse(ctx,0,6,4.5,2,14,17,roof);
  leaf(ctx,0,-7,0,.40,'#bfcdae',jade);
  stoneCourse(ctx,0,5.2,3.7,1.8,17,28,glass);
  pixel(ctx,-3,-27,7,11,'#ffda76');
  pixel(ctx,-3,-27,1,11,'#a67d4f');
  pixel(ctx,3,-27,1,11,'#8c623e');
  pixel(ctx,-1,-26,3,9,light);
  for(const s of [-1,1]) {
    outline(ctx,[[0,-22],[s*3,-25]],bronze,.74,false);
    outline(ctx,[[0,-22],[s*3,-19]],bronze,.74,false);
  }
  stoneCourse(ctx,0,7.5,5.7,2.5,28,30,roof);
  polygon(ctx,roof[2],[[-9,-32],[0,-36],[9,-32],[4,-28],[-4,-28]]);
  polygon(ctx,roof[1],[[-9,-32],[0,-36],[1,-28],[-4,-28]]);
  for(const s of [-1,1])
    outline(ctx,[[0,-36],[s*2,-32],[s*4,-28]],'#aebd8e',.9,false);
  outline(ctx,[[-9,-32],[-4,-28],[4,-28],[9,-32]],gold,1.15,false);
  diamond(ctx,0,-36,1.8,2.4,gold);
  wash(ctx,0,-21,20,23,'#ffc25d93');
  wash(ctx,0,-21,7,10,'#fff6cfa1');
  ctx.restore();
}

function rail(ctx,feet,height) {
  const top=feet.map(([x,y])=>[x,y-height]);
  const shadow=feet.map(([x,y])=>[x+2,y+1]);
  outline(ctx,shadow,'#243c327d',6,false);
  for(let i=0;i<feet.length;i++) {
    const [x,y]=feet[i];
    ctx.save();
    ctx.translate(x,y);
    stoneCourse(ctx,0,5,3.1,1.2,0,2.5,plinth);
    ctx.restore();
    polygon(ctx,'#344f42',[[x-2,y],[x-2.7,y-height],[x+2.6,y-height],[x+3,y]]);
    pixel(ctx,x-2,y-height,2,height-2,'#c3c3a5');
    pixel(ctx,x+1,y-height+1,1,height-3,'#829881');
    if(i!==0 && i!==feet.length-1) diamond(ctx,x,y-height+4,1,2,jade);
  }
  outline(ctx,top,'#223f36',6,false);
  outline(ctx,top,'#55806a',4,false);
  outline(ctx,top.map(([x,y])=>[x,y-1]),gold,1.35,false);
}

export function drawHerbHallCourt(ctx) {
  courtPaving(ctx);
  const {x}=herbHall, lower=herbHallFlights.at(-1);
  for(const side of [-1,1]) {
    const u=x+side*88,y=lower.bottom-11;
    outline(ctx,[[u-side*27,y],[u,y],[u+side*10,y+7]],bronze,1,false);
    herbRosette(ctx,u,y,16);
    leaf(ctx,u+side*23,y+6,side*.62,.55,'#608469','#97a98b');
  }
  stairs(ctx);
  for(const side of [-1,1]) {
    const near=Array.from({length:5},(_,i)=>{
      const y=lower.top+i*(lower.bottom-lower.top)/4;
      return [x+side*(stairHalfWidthAt(lower,y)+herbHallCheek/2),y];
    });
    const upper=herbHallFlights[0];
    const link=[x+side*(stairHalfWidthAt(upper,upper.bottom)+herbHallCheek/2),upper.bottom];
    rail(ctx,[link,...near],11);
    // The far post continues the upper handrail. A second tall lamp here
    // would be cut off behind the projected foundation of the hall.
    lantern(ctx,...near.at(-1));
  }
}

const {doorY,depthScale,heightScale}=herbHallView;
const {front,back,eave,rise}=herbHallCrownRoof;
const crownY=doorY+(front+back)*.5*depthScale-(eave+rise)*heightScale;
let amberLight,jadeLight;
function lightStamp(tone) {
  const image=canvas(96,96);
  wash(image.getContext('2d'),48,48,48,48,tone);
  return image;
}

// The ground lighting pass shades the rail and stairs with the terrain.
// Return warm light from the lanterns to both their glass and nearby stone.
export function drawHerbHallLight(ctx,time,reduced) {
  amberLight??=lightStamp('#ffc56f');
  jadeLight??=lightStamp('#8cffca');
  const {x}=herbHall,lower=herbHallFlights.at(-1);
  const pulse=reduced?0:Math.sin(time*1.55);
  const alpha=ctx.globalAlpha;
  const shine=(image,u,v,rx,ry,power)=>{
    ctx.globalAlpha=alpha*power;
    ctx.drawImage(image,u-rx,v-ry,2*rx,2*ry);
  };
  ctx.save();
  ctx.globalCompositeOperation='screen';
  shine(jadeLight,x,crownY-25,35,33,.32+.08*pulse);
  shine(amberLight,x,doorY-13,5,28,.56);
  shine(amberLight,x,doorY,41,12,.48+.05*pulse);
  for(const side of [-1,1]) {
    const u=x+side*(lower.width+herbHallCheek)*.5;
    const flicker=reduced?0:Math.sin(time*3.6+side)*.045;
    shine(amberLight,x+side*85,doorY-50,23,29,.4+flicker);
    shine(amberLight,x+side*174,doorY-53,22,22,.37-flicker);
    shine(amberLight,u,lower.bottom-21,7,11,.93+flicker);
    shine(amberLight,u,lower.bottom-21,32,33,.53-flicker);
    shine(amberLight,u,lower.bottom,34,12,.39+flicker);
  }
  ctx.restore();
}
