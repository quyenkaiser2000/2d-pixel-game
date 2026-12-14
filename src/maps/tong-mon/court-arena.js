import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,contour,diamond,outline,path,TAU,wash} from './inlay-art.js';
import {drawMasonryCheeks,drawMasonryFlight,drawRetainingEdge,drawStairFootShadow} from './masonry-art.js';
import {arenaPlatformDepth,arenaStairs,arenaTargets,ring} from './plaza-layout.js';
import {jewel,mirrored} from './seal-stone-art.js';

const ink='#112337',gold='#ce9c61',ivory='#ffe6a5',jade='#83ffdb';
const basalt={
  tread:['#849d97','#93a89c','#7e9994'],riser:['#476665','#476066'],
  nose:'#ddd7b1',shadow:'#213648',joint:'#576e6a',riserJoint:'#283f48',fleck:'#27494a4d',
  wall:['#182f41','#3c5362','#2e4557','#607b80','#475f69','#d1ceaa','#637b7a','#687b72','#294453','#98b4a3'],
  groundShadow:'#1328399a'
};
const cheek=10,opening=arenaStairs.width/2+cheek;
const crestY=-29;

// Use the same corner cuts as hitsArenaEdge. The inner lip follows the
// playable octagon and the near wall descends to the stair landing.
function octagon(dx,dy) {
  const w=ring.rx-dx,h=ring.ry-dy,a=w*.63,b=h*.46;
  return [[-a,-h],[a,-h],[w,-b],[w,b],[a,h],[-a,h],[-w,b],[-w,-b]];
}

function foundation(g) {
  const top=octagon(0,0),[a,b,c,d]=top.slice(3,7);
  const walls=[[a,b,[opening,ring.ry]],[[-opening,ring.ry],c,d]];
  polygon(g,'#13253344',octagon(-6,-6).map(([x,y])=>[x+3,y+arenaPlatformDepth]));
  for(const [i,edge] of walls.entries()) {
    drawRetainingEdge(g,edge,arenaPlatformDepth,basalt,6264+i);
    for(const [height,color,width] of [[3,ink,3],[3,gold,1],[13,'#a88b64',.9]])
      outline(g,edge.map(([x,y])=>[x,y+height]),color,width,false);
    for(let j=1;j<edge.length;j++) {
      const [x,y]=edge[j-1],[u,v]=edge[j];
      const count=Math.round(Math.hypot(u-x,v-y)/23);
      for(let k=0;k<count;k++) {
        const t=(k+.5)/count;
        jewel(g,x+(u-x)*t,y+(v-y)*t+8,3,2,'#7ac7ab');
      }
    }
  }
  polygon(g,ink,top);
  const rim=octagon(1,1),inner=octagon(8,9);
  for(let i=0;i<8;i++) {
    const next=(i+1)%8;
    const start=rim[i],end=rim[next],foot=inner[i],last=inner[next];
    const count=Math.ceil(Math.hypot(start[0]-end[0],start[1]-end[1])/23);
    const mix=([x,y],[u,v],t)=>[x+(u-x)*t,y+(v-y)*t];
    for(let k=0;k<count;k++) {
      const a=k/count,b=(k+1)/count;
      const slab=[mix(start,end,a),mix(start,end,b),mix(foot,last,b),mix(foot,last,a)];
      polygon(g,(i+k)%2?'#496570':'#607b7b',slab);
      outline(g,slab,ink,.95);
      outline(g,[slab[0],slab[1]],'#bdc9b2',1.1,false);
      diamond(g,...mix(slab[0],slab[2],.5),1.9,1.3,gold);
    }
    jewel(g,...mix(start,foot,.5),4.2,2.7,jade);
  }
}

function floor(g) {
  const rng=randomFrom(34717),inner=octagon(8,9);
  g.save();
  path(g,inner);
  g.clip();
  const tiles=['#354e58','#3a545a','#445e60','#3b555e','#3b525a'];
  for(let j=-5;j<=4;j++) for(let i=-4;i<=3;i++) {
    const x=i*36+18*(j&1),y=j*14;
    pixel(g,x,y,35,13,tiles[Math.floor(rng()*tiles.length)]);
    pixel(g,x,y,35,1,'#a9c4af57');
    pixel(g,x+34,y+1,1,12,'#172d3d6e');
    for(let k=0;k<9;k++) {
      g.fillStyle=k%3?'#1a324646':'#d5dcab39';
      g.fillRect(x+1+rng()*29,y+1+rng()*11,1+rng()*3,.6);
    }
  }
  g.restore();
  outline(g,inner,ink,2.4);
  outline(g,inner,gold,1.2);
  outline(g,octagon(11,12),'#a2c2aa',.8);
  // A recessed training circle leaves open space around the practice posts.
  for(const [w,h,c,s] of [[92,54,ink,4],[92,54,gold,1.5],[88,51,'#9cafa3',.75]])
    arc(g,0,0,w,h,0,TAU,c,s);
  for(let i=0;i<32;i++) {
    const a=i*TAU/32,u=Math.cos(a),v=Math.sin(a);
    if(i%4) outline(g,[[88*u,51*v],[92*u,54*v]],ink,1,false);
    else jewel(g,90*u,52.5*v,3.8,2.3,i%8?'#7bc7af':jade);
  }
  mirrored(g,()=>{
    // Cloud scrolls occupy the two clear pockets beside the southern target.
    const scroll=[[17,33],[32,32],[49,19],[51,11],[44,6],[36,8],[33,14],
      [36,19],[42,18],[43,13],[40,12]];
    contour(g,scroll);
    g.strokeStyle=ink;
    g.lineWidth=3.7;
    g.stroke();
    g.strokeStyle=gold;
    g.lineWidth=1.35;
    g.stroke();
    outline(g,[[46,23],[59,21],[72,11],[74,5]],'#8eb59c',1.15,false);
    diamond(g,57,15,5.8,2.6,'#c1b080');
  });
}

// Keep the winged blade north of the nearest target's head.
function crest(g) {
  g.save();
  g.translate(0,crestY);
  ellipse(g,ink,0,0,34,20);
  arc(g,0,0,32,18.8,0,TAU,gold,1.3);
  ellipse(g,'#1c474d',0,0,27,15);
  arc(g,0,0,27,15,0,TAU,'#9da279',1);
  mirrored(g,()=>{
    for(let i=0;i<3;i++) {
      const tip=37-i*5,y=-10+i*7;
      g.beginPath();
      g.moveTo(3,3+i*3);
      g.bezierCurveTo(12,-9+i*5,21,1+i*4,tip,y);
      g.quadraticCurveTo(tip-4,y+9,16,4+i*4);
      g.lineTo(3,6+i*3);
      g.closePath();
      g.fillStyle=i===1?'#44897d':'#235661';
      g.fill();
      g.lineWidth=2.8;
      g.strokeStyle=ink;
      g.stroke();
      g.lineWidth=1.05;
      g.strokeStyle=i===1?ivory:gold;
      g.stroke();
    }
    polygon(g,'#7eaca6',[[0,6],[0,-23],[4,-13],[2.9,6]]);
  });
  polygon(g,'#eeffde',[[0,6],[0,-23],[-4,-13],[-3,6]]);
  outline(g,[[-3,6],[-4,-13],[0,-23],[4,-13],[3,6]],ink,1.2,false);
  outline(g,[[0,-16],[0,13]],'#207a72',1.3,false);
  const guard=[[-13,3],[-9,7],[0,6],[9,7],[13,3]];
  outline(g,guard,ink,4,false);
  outline(g,guard,ivory,1.65,false);
  jewel(g,0,6,3.6,4,jade);
  g.restore();
}

function drawArena(g) {
  g.save();
  g.lineJoin='round';
  g.translate(ring.x,ring.y);
  foundation(g);
  floor(g);
  crest(g);
  g.restore();
  for(const [x,y] of arenaTargets) {
    ellipse(g,ink,x,y,19,9);
    arc(g,x,y,18,8,0,TAU,gold,1.4);
    for(const side of [-1,1]) jewel(g,x+side*18,y,2.4,1.8,jade);
  }
  drawStairFootShadow(g,arenaStairs,cheek,basalt);
  drawMasonryFlight(g,arenaStairs,basalt);
  drawMasonryCheeks(g,arenaStairs,cheek,basalt);
  for(const side of [-1,1]) {
    const x=arenaStairs.x+side*(opening-cheek/2);
    pixel(g,x-2,arenaStairs.top-3,4,arenaStairs.bottom-arenaStairs.top-4,ink);
    pixel(g,x,arenaStairs.top-3,1,arenaStairs.bottom-arenaStairs.top-4,gold);
    for(const y of [arenaStairs.top,arenaStairs.bottom-8]) jewel(g,x,y,3,4,jade);
  }
}

function arenaGlow(g,time) {
  const {x,y}=ring;
  for(const side of [-1,1]) {
    const a=time*.33+(side<0?Math.PI:0);
    arc(g,x,y,92,54,a-.42,a,'#85ffceae',1.35);
    const u=x+92*Math.cos(a),v=y+54*Math.sin(a);
    wash(g,u,v,13,8,'#5effcf85');
    diamond(g,u,v,2.5,1.45,ivory);
    wash(g,x+side*(opening-cheek/2),arenaStairs.top,12,12,'#5effc94d');
  }
  wash(g,x,y+crestY+6,13+2*Math.sin(time*2),9,'#64fbd753');
}

export function drawArenaImpact(g,{x,y,recoil}) {
  const t=1-recoil/.29;
  if(t<0 || t>=1) return;
  g.save();
  g.globalAlpha*=1-t*t;
  const r=18+16*t;
  arc(g,x,y,r,r*.44,0,TAU,jade,1.6-t);
  wash(g,x,y,26,12,'#9effdd86');
  g.restore();
}

export const courtArenaLayer={
  bounds:{x:ring.x-ring.rx-14,y:ring.y-ring.ry-12,w:ring.rx*2+28,h:arenaStairs.bottom-ring.y+ring.ry+26},
  paint:drawArena,motion:arenaGlow,scale:2
};
