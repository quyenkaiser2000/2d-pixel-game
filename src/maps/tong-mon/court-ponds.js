import {canvas,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,contour,diamond,outline,path,TAU,wash} from './inlay-art.js';
import {ritualPondEdge,ritualPondOutline,ritualPonds,pondRimWidth as waterline} from './plaza-layout.js';
import {jewel} from './seal-stone-art.js';
import {drawStaticSprite} from './static-sprite.js';

const ink='#112337',brass='#d4a668',jade='#8affe2';
const basins=ritualPonds.map((pond,index)=>({
  pond,index,water:ritualPondOutline(pond,waterline),
  flowers:index?[[32,-66,1],[-32,-32,.76],[25,34,.85],[-25,69,1.12]]:
    [[-30,-62,1.08],[34,-24,.82],[-31,27,.72],[27,67,1]]
}));

function coping(g,pond,random) {
  const outer=ritualPondOutline(pond,-3),inner=ritualPondOutline(pond,waterline);
  polygon(g,'#15283588',outer.map(([x,y])=>[x+1,y+3]));
  polygon(g,ink,outer);
  outline(g,outer,ink,1.8);
  for(let i=0;i<8;i++) {
    const next=(i+1)%8,[ax,ay]=outer[i],[bx,by]=outer[next];
    const count=Math.round(Math.hypot(bx-ax,by-ay)/19);
    const point=(ring,n)=>ring[i].map((v,k)=>v+(ring[next][k]-v)*n/count);
    for(let n=0;n<count;n++) {
      const a=point(outer,n),b=point(outer,n+1),c=point(inner,n+1),d=point(inner,n);
      polygon(g,random()<.5?'#435b62':'#526969',[a,b,c,d]);
      outline(g,[a,d],ink,1.1,false);
      outline(g,[a,b],i<3?'#e1d4a5':'#98af9f',1.15,false);
    }
    const cx=(ax+bx)/2,cy=(ay+by)/2;
    g.save();
    g.translate(cx,cy);
    g.rotate(Math.atan2(by-ay,bx-ax));
    g.translate(0,4.5);
    const reach=Math.hypot(bx-ax,by-ay)*.5-4;
    for(const side of [-1,1]) {
      const line=[[side*4,0],[side*reach,0]];
      outline(g,line,ink,3.3,false);
      outline(g,line,brass,1,false);
      if(reach>20) {
        const curl=[[5,1],[10,3],[18,3],[20,0],[17,-3],[14,-2],[15,0]];
        outline(g,curl.map(([x,y])=>[side*x,y]),'#ebc57d',1,false);
      }
    }
    jewel(g,0,0,i%2?4:6,3.3,jade);
    g.restore();
  }
  outline(g,inner,ink,2);
  outline(g,ritualPondOutline(pond,5),'#c2a36a',1);
}

function poolBed(g,{pond,water,index},random) {
  const {x,y,rx,ry}=pond;
  coping(g,pond,random);
  g.save();
  path(g,water);
  g.clip();
  // Shallow shelves grade into a blue well with a submerged lotus inlay.
  const gradient=g.createRadialGradient(x,y+9,7,x,y,ry);
  gradient.addColorStop(0,'#123452');
  gradient.addColorStop(.6,'#185465');
  gradient.addColorStop(1,'#29847e');
  polygon(g,gradient,water);
  for(const [width,color] of [[44,'#4fe9c525'],[26,'#78f5c522'],[14,'#83ffcd30']])
    outline(g,water,color,width);
  wash(g,x-25,y-49,86,91,'#64e7d38c');
  wash(g,x+38,y+59,55,99,'#132c587e');
  for(let i=0;i<280;i++) {
    const px=x+(random()*2-1)*rx,py=y+(random()*2-1)*ry;
    if(ritualPondEdge(px,py,pond)<21) {
      const r=1+random()*4;
      ellipse(g,i%2?'#0e3f519c':'#32655b8c',px,py,r,r*.58);
      pixel(g,px-r*.6,py-r*.38,r,1,'#aaddb984');
    } else pixel(g,px,py,random()*5+1,1,i%4?'#70c3ae49':'#0d3d5373');
  }
  g.save();
  g.translate(x,y);
  g.scale(1,.64);
  for(const r of [30,35]) arc(g,0,0,r,r,0,TAU,'#8de4cc54',.9);
  for(let i=0;i<8;i++) {
    g.rotate(TAU/8);
    g.beginPath();
    g.moveTo(0,-4);
    g.bezierCurveTo(-5,-10,-9,-17,0,-28);
    g.bezierCurveTo(9,-17,5,-10,0,-4);
    g.strokeStyle='#85dfc365';
    g.lineWidth=1.4;
    g.stroke();
    diamond(g,0,-32,2,3,'#e8c48178');
  }
  g.restore();
  // Broken light patterns stay below both the fish and their shadows.
  for(let row=0;row<22;row++) for(let col=0;col<7;col++) {
    const wave=(u,v)=>[x-rx+u*20+5*Math.sin(v*2+u+index),y-ry+v*10+3*Math.cos(u*3+v)];
    if(random()<.4) continue;
    contour(g,[wave(col,row),wave(col+.5,row+.4),wave(col+1,row),wave(col+1,row+1)]);
    g.strokeStyle='#bffddd23';
    g.lineWidth=.65+random();
    g.stroke();
  }
  outline(g,water.map(([a,b])=>[a,b+2]),'#0c283faf',6);
  outline(g,water,'#143441',2);
  outline(g,ritualPondOutline(pond,8).slice(3,7),'#9eeec6af',1,false);
  g.restore();
}

function lotus(g,white) {
  const hues=white?['#5ca7ae','#a4f4de','#e6fff2']:['#a64c81','#f694ac','#ffe5dc'];
  ellipse(g,'#0f3a49ce',1,1,10,3);
  for(const side of [-1,1]) for(const [dx,dy,rise] of [[2,-13,0],[8,-11,1],[11,-6,0],[5,-7,2]]) {
    const tip=side*dx;
    g.beginPath();
    g.moveTo(0,0);
    g.quadraticCurveTo(tip-5,dy*.32,tip,dy);
    g.quadraticCurveTo(tip+5,dy*.32,0,0);
    g.fillStyle=hues[rise];
    g.fill();
    g.strokeStyle=hues[2];
    g.lineWidth=.85;
    g.stroke();
  }
  ellipse(g,'#efb54d',0,-3,3,1.6);
  pixel(g,-2,-4,3,1,'#fffabe');
}

function lilyIsland(g,x,y,scale,white,random) {
  g.save();
  g.translate(x,y);
  g.scale(scale,scale);
  wash(g,1,3,29,16,'#0d2537ba');
  for(const [u,v,r] of [[-12,-6,7],[13,-4,8],[0,0,11],[-13,3,9],[10,6,7],[-4,9,5]]) {
    const a=random()*TAU;
    ellipse(g,'#0e3743',u+.8,v+1.5,r,r*.53);
    g.beginPath();
    g.moveTo(u,v);
    g.ellipse(u,v,r,r*.56,0,a,a+TAU-.45);
    g.closePath();
    g.fillStyle=random()<.5?'#469968':'#27785d';
    g.fill();
    arc(g,u,v,r,r*.56,3.4,5.5,'#a1d788',1);
    for(let i=1;i<=4;i++) {
      const b=a+i*1.2;
      outline(g,[[u,v],[u+r*.78*Math.cos(b),v+r*.4*Math.sin(b)]],'#a1d58977',.7,false);
    }
    pixel(g,u-2,v-1,2,1,'#c2eed7');
  }
  lotus(g,white);
  g.restore();
}

// Separate layers keep a fish swimming under the leaves without re-painting
// the stone, the bed or any of the individual petals during play.
function bake(basin) {
  const {pond:{x,y,rx,ry},index,flowers}=basin;
  const left=x-rx-7,top=y-ry-7,w=2*(rx+7),h=2*(ry+7);
  const random=randomFrom(1733+x);
  function layer(paint) {
    const image=canvas(w*2,h*2),g=image.getContext('2d');
    g.setTransform(2,0,0,2,-2*left,-2*top);
    g.lineJoin='round';
    paint(g);
    return image;
  }
  const bed=layer(g=>poolBed(g,basin,random));
  const pads=layer(g=>flowers.forEach(([u,v,s],i)=>lilyIsland(g,x+u,y+v,s,(i+index)%2,random)));
  return {bed,pads,left,top,w,h};
}

const shoal=[
  {speed:.43,r:39,span:59,scale:1,body:'#ffdb8b',patch:'#e8582d'},
  {speed:.43,r:36,span:57,scale:.86,body:'#e6f2ea',patch:'#ff7746'},
  {speed:-.61,r:19,span:34,scale:.74,body:'#ffb654',patch:'#fff6c4'}
];

function koi(g,{x,y},fish,i,t) {
  const {speed,r,span,scale,body,patch}=fish;
  const a=t*speed+i*2.53+.16*Math.sin(t*1.2+i);
  const px=x+r*Math.cos(a),py=y+span*Math.sin(a);
  const yaw=Math.atan2(span*Math.cos(a)*speed,-r*Math.sin(a)*speed);
  const beat=Math.sin(5*t+i*1.6);
  ellipse(g,'#1027375e',px+2,py+4,6*scale,3*scale);
  g.save();
  g.translate(px,py);
  g.rotate(yaw);
  g.scale(scale,scale);
  g.globalAlpha*=.83;
  const tail=beat*4;
  polygon(g,body,[[-3,-2],[-8,tail*.37-1],[-13,tail-4],[-11,tail],[-13,tail+4],[-8,tail*.37+1],[-3,2]]);
  polygon(g,body,[[3,0],[-2,-6],[-3,-3],[-1,0],[-3,3],[-2,6]]);
  ellipse(g,body,1,0,6.8,3.1);
  ellipse(g,patch,4,0,2.3,2.1);
  ellipse(g,patch,-1,1,2.6,1.8);
  pixel(g,5,-2,1,1,ink);
  pixel(g,5,1,1,1,ink);
  pixel(g,-3,-2,4,1,'#fffee5');
  g.restore();
}

function ripple(g,x,y,age,radius) {
  const r=2+radius*age*(2-age);
  g.save();
  g.globalAlpha*=Math.min(1,age*10)*(1-age);
  arc(g,x,y+1,r,r*.44,0,TAU,'#0e4258',1);
  arc(g,x,y,r,r*.44,-2.9,-.6,'#8ae4d1',1);
  arc(g,x,y,r,r*.44,.3,2.5,'#ceffde',.9);
  g.restore();
}

// Propagate small waves from a visited point on the coping, even after the
// player steps away. Do not spawn them from a flying mount or mid-jump.
const wakes=new WeakMap();
function footsteps(g,pond,hero,time) {
  if(!hero) return;
  let waves=wakes.get(hero);
  if(!waves) wakes.set(hero,waves=[]);
  while(waves.length && (time-waves[0].at>1 || time<waves[0].at)) waves.shift();
  if(hero.stride && !hero.mounted && !hero.jumpHeight && ritualPondEdge(hero.x,hero.y,pond)>=-3 &&
    (!waves.length || time-waves.at(-1).at>.2)) waves.push({x:hero.x,y:hero.y,at:time,pond});
  for(const wave of waves) if(wave.pond===pond) ripple(g,wave.x,wave.y,time-wave.at,30);
}

function surface(g,basin,t) {
  const {pond:{x,y},flowers}=basin;
  for(let i=0;i<24;i++) {
    const age=(t*.21+i*.382)%1;
    const u=x+Math.sin(i*5.1)*49+age*8,v=y+Math.cos(i*3.7)*84+Math.sin(age*TAU);
    const shine=Math.sin(age*Math.PI);
    pixel(g,u,v,shine*(4+i%9),1,'#7deddf81');
    if(i%3===0) diamond(g,u+3,v,shine*1.4,shine*2,'#f6ffe6');
  }
  for(const [i,[u,v]] of flowers.entries()) {
    ripple(g,x+u,y+v,(t*.3+.41*i)%1,25);
    const age=(t*.38+i*.63)%1;
    const px=x+u+Math.sin(t*1.2+i)*5,py=y+v-6-age*24;
    const size=Math.sin(age*Math.PI);
    wash(g,px,py,8,8,'#9affcf55');
    diamond(g,px,py,size,size*2,'#fff3b1');
  }
}

export function drawCourtPonds(ctx,x,y,w,h,time,reduced,hero) {
  for(const basin of basins) {
    const {pond,water,index}=basin;
    if(Math.abs(pond.x-x-w/2)>w/2+pond.rx+7 || Math.abs(pond.y-y-h/2)>h/2+pond.ry+7) continue;
    const art=basin.art??=bake(basin);
    const t=(reduced?0:time)+index*4.37;
    ctx.save();
    ctx.imageSmoothingEnabled=ctx.getTransform().a<2;
    drawStaticSprite(ctx,art.bed,art.left,art.top,art.w,art.h);
    path(ctx,water);
    ctx.clip();
    for(let i=0;i<shoal.length;i++) koi(ctx,pond,shoal[i],i,t);
    if(!reduced) {
      surface(ctx,basin,t);
      footsteps(ctx,pond,hero,time);
    }
    drawStaticSprite(ctx,art.pads,art.left,art.top,art.w,art.h);
    ctx.restore();
  }
}
