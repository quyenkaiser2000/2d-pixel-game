import {canvas,ellipse,pixel,polygon,randomFrom} from '../engine/pixels.js';
import {gameFont} from '../engine/game-font.js';
import {arc,beveled,diamond,outline,path,TAU,wash} from '../maps/tong-mon/inlay-art.js';
import {towerHall} from './site.js';
import {artFrame,artTime,createArtCache} from '../engine/art-cache.js';

const ink='#101f2b',brass='#ba8544',gold='#e7b765',ivory='#ffe8ad',jade='#80ebca';
const tiers=[
  // Front of gallery, underside of roof, outer eave, front and rear corners of facade.
  {floor:-17,eave:-74,r:141,span:58,edge:91,drop:18,depth:37,bays:5},
  {floor:-99,eave:-136,r:118,span:46,edge:75,drop:15,depth:34,bays:5},
  {floor:-158,eave:-192,r:96,span:37,edge:60,drop:12,depth:30,bays:3},
  {floor:-211,eave:-243,r:76,span:29,edge:48,drop:10,depth:26,bays:3},
  {floor:-259,eave:-289,r:57,span:21,edge:35,drop:8,depth:28,bays:3}
];

function stroke(g,points,color,width=1) {
  outline(g,points,color,width,false);
}

function gilt(g,points,width) {
  stroke(g,points,'#211f25',width+1.8);
  stroke(g,points,'#83512e',width);
  stroke(g,points.map(([x,y])=>[x,y-width*.18]),gold,width*.55);
  stroke(g,points.map(([x,y])=>[x,y-width*.35]),ivory,.45);
}

function cutStone(g,x,y,w,h) {
  diamond(g,x,y,w+1,h+1,ink);
  diamond(g,x,y,w,h,gold);
  diamond(g,x,y,w*.7,h*.72,'#188577');
  polygon(g,jade,[[x-w*.7,y],[x,y-h*.72],[x,y+h*.4]]);
  pixel(g,x,y-h*.3,1,1,'#efffe8');
}

// Work in the local coordinates of each facet. Its masonry, joinery and parapet
// share the same vanishing slope, including their joints at both beveled corners.
function facets(g,span,edge,drop,draw) {
  const corners=[[-edge,-drop],[-span,0],[span,0],[edge,-drop]];
  for(const i of [0,2,1]){
    const [x,y]=corners[i],[right,back]=corners[i+1];
    g.save();
    g.transform(1,(back-y)/(right-x),0,1,x,y);
    draw(right-x,i);
    g.restore();
  }
}

function podium(g) {
  facets(g,65,101,20,(w,i)=>{
    const bright=i===0,dark=i===2;
    pixel(g,0,-17,w,18,ink);
    pixel(g,0,-14,w,12,dark?'#3f5253':bright?'#718478':'#526565');
    pixel(g,0,-4,w,2,dark?'#65766e':'#adbaa2');
    pixel(g,0,-15,w,2,'#c8c2a4');
    for(let x=7;x<w;x+=13) {
      if(!i || dark || Math.abs(x-w/2)>32) {
        const frame=beveled(x,-9,5.8,3.3,1.5);
        polygon(g,'#334952',frame);
        outline(g,frame,'#9baf99',.8);
        stroke(g,[[x-4,-10],[x-2,-8],[x,-10],[x+2,-8],[x+4,-10]],'#c8b988',.9);
      }
    }
  });
  polygon(g,'#a2ae99',[[-101,-36],[-65,-16],[65,-16],[101,-36],[90,-44],[-90,-44]]);
  for(const s of [-1,1]) {
    stroke(g,[[s*65,-16],[s*101,-36]],'#ded9b4',1.7);
    for(const [x,y] of [[63,-16],[97,-35],[34,-16]]) {
      const top=beveled(s*x,y,5.5,3,2);
      polygon(g,'#344852',top.map(([a,b])=>[a,b+10]));
      pixel(g,s*x-5,y,10,10,'#74867d');
      pixel(g,s*x+2,y,3,10,'#526463');
      polygon(g,'#e1d9af',top);
      diamond(g,s*x,y+6,2,3,'#36494b');
    }
  }
  for(let step=0;step<4;step++) {
    const r=27+step*1.25,y=-16+step*4;
    pixel(g,-r,y,2*r,5,'#405253');
    pixel(g,-r,y,2*r,2,'#b4b59e');
    pixel(g,-r,y+1,2*r,1,'#eddeb2');
  }
}

function lattice(g,x,y,w,h,side) {
  const glass=g.createLinearGradient(x,y,x,y+h);
  glass.addColorStop(0,'#823f28');
  glass.addColorStop(.26,'#e08b45');
  glass.addColorStop(.68,side===2?'#e89e48':'#ffe59a');
  glass.addColorStop(1,'#d98544');
  pixel(g,x-1,y-1,w+2,h+2,'#d39d56');
  pixel(g,x,y,w,h,'#391f24');
  const pane=beveled(x+w/2,y+h/2,w/2-1,h/2-1,Math.min(3,w*.22));
  polygon(g,glass,pane);
  g.save();
  path(g,pane);
  g.clip();
  const step=w>12?4:3;
  for(let j=-3;j<=3;j++) {
    const tx=x+w/2+j*step;
    stroke(g,[[tx,y],[tx,y+h]],'#673523',.9);
    for(const iy of [y+2,y+h-2]) {
      const sign=iy<y+h/2?1:-1;
      stroke(g,[[tx-step,iy],[tx,iy+3*sign],[tx+step,iy]],'#472624',.9);
    }
  }
  for(const yy of [y+2,y+h-2]) stroke(g,[[x,yy],[x+w,yy]],'#512723');
  if(w>11 && h>12) {
    const cx=x+w/2,cy=y+h*.5;
    diamond(g,cx,cy,4,6,'#622e23');
    diamond(g,cx,cy,3,4.5,'#ffd374');
    diamond(g,cx,cy,1.5,2.7,'#fff7bf');
  }
  g.restore();
}

function post(g,x,h,grand) {
  const r=grand?3.3:2;
  const varnish=g.createLinearGradient(x-r,0,x+r,0);
  for(const [t,color] of [[0,'#371e22'],[.19,'#b75a34'],[.45,'#783121'],[.82,'#512326'],[1,'#251e21']]) {
    varnish.addColorStop(t,color);
  }
  pixel(g,x-r-1,-h,r*2+2,h,ink);
  pixel(g,x-r,-h,r*2,h,varnish);
  for(const y of [-3,8-h]){
    pixel(g,x-r-1,y-2,r*2+2,4,'#59322a');
    pixel(g,x-r-1,y-2,r*2+2,1,brass);
    pixel(g,x-r-1,y,r*2+2,1,gold);
  }
  // Dougong: successive bracket arms spread out under the purlin.
  for(let j=0;j<3;j++){
    const y=-h+8-j*2.3,reach=r+j*1.45;
    const block=beveled(x,y,reach+1,1.7,1);
    polygon(g,j===1?'#8a4430':'#185154',block);
    outline(g,block,'#301e22',.7);
    pixel(g,x-reach,y-1.3,reach*2,1,j===1?gold:'#7eae91');
  }
  if(grand) cutStone(g,x,-h+8,2.2,3.8);
}

function door(g) {
  pixel(g,-22,-39,44,40,ink);
  for(const s of [-1,1]) {
    const x=s*9;
    pixel(g,x-8,-37,16,37,'#6c3025');
    outline(g,beveled(x,-18,7,16,2),brass,1.2);
    for(let j=0;j<4;j++) {
      const px=x-5+j*3.3;
      pixel(g,px,-31,1,26,'#48232a');
      for(const y of [-30,-8]) pixel(g,px,y,1,1,gold);
    }
    pixel(g,x-7,-5,14,1,brass);
  }
  for(const [r,c] of [[12,ink],[11,brass],[10,'#472a26'],[8.8,'#1b4144']]) ellipse(g,c,0,-18,r,r);
  for(let j=0;j<8;j++) {
    const a=j*TAU/8;
    g.save();
    g.translate(0,-18);g.rotate(a);
    stroke(g,[[-3,-5],[0,-8],[3,-5],[0,-2],[-3,-5]],gold,.75);
    g.restore();
  }
  pixel(g,-.5,-38,1,39,'#fbb358');
  cutStone(g,0,-18,3,5);
  wash(g,0,-18,13,17,'#a4ffcc73');
}

function gallery(g,tier,index) {
  const {span,edge,drop,floor,eave,bays}=tier;
  const base=index===0,h=floor-eave;
  g.save();
  g.translate(0,floor);
  facets(g,span,edge,drop,(w,side)=>{
    const count=side===1?bays:base?2:1;
    const l=base && side===1?[0,18,36,80,98,116]:Array.from({length:count+1},(_,j)=>j*w/count);
    pixel(g,0,-h,w,h+2,side===2?'#281e28':'#4f2523');
    for(let j=0;j<count;j++) {
      if(base && side===1 && j===2) continue;
      const a=l[j]+(base?3.3:2.4),b=l[j+1]-(base?3.3:2.4);
      lattice(g,a,10-h,b-a,h-(base?16:13),side);
    }
    const shade=g.createLinearGradient(0,-h,0,-h+19);
    shade.addColorStop(0,'#0c1323');
    shade.addColorStop(1,'#14182a00');
    pixel(g,0,-h,w,19,shade);
    if(base && side===1) {
      g.save();
      g.translate(w/2,0);
      door(g);
      g.restore();
    }
    if(side===2) pixel(g,0,-h,w,h,'#171a3147');
    for(const x of l) post(g,x,h,base);
    if(base) {
      for(let j=0;j<count;j++) {
        const a=l[j]+3.3,b=l[j+1]-3.3;
        if(side===1 && j===2) continue;
        const mid=(a+b)*.5;
        for(const k of [0,1]) {
          const y=k?-16:-h+16;
          stroke(g,[[a,y],[b,y]],'#4a2826',1.8);
          stroke(g,[[a,y-1],[b,y-1]],'#b4743e',.7);
        }
        diamond(g,mid,-h*.5,3.2,6,'#683629');
        diamond(g,mid,-h*.5,2.3,4.2,'#fac468');
        diamond(g,mid,-h*.5,1.3,2.6,'#fff2bb');
      }
    }
  });
  const ledge=tier.span+5;
  facets(g,ledge,edge+6,drop+2,(w,side)=>{
    const interval=side===1?Math.round(w/12):3;
    const pillar=x=>{
      pixel(g,x-1,-8,2,9,'#334f4f');
      pixel(g,x-1,-8,2,6,'#afbd9a');
      diamond(g,x,-8,1.8,1.8,gold);
    };
    for(let i=0;i<interval;i++) {
      const a=i*w/interval,b=(i+1)*w/interval;
      if(base && side===1 && Math.abs((a+b-w)/2)<27) continue;
      const width=b-a;
      pixel(g,a,-6,width,8,'#173135');
      pixel(g,a,-5,width,4,'#617e71');
      pixel(g,a,-6,width,1,'#cecc9e');
      pixel(g,a,1,width,1,brass);
      stroke(g,[[a+1,-4],[a+3,-2],[(a+b)/2,-4.5],[b-3,-2],[b-1,-4]],'#c0c497',.85);
      pillar(a);
      if(i===interval-1 || base && side===1 && b< w/2 && b>=w/2-26) pillar(b);
      if(side===2) pixel(g,a,-5,width,6,'#07182d45');
    }
  });
  g.restore();
}

// Position a tile on the flared octagonal eave. The same surface defines the
// hips, gilded edging, rafter ends and anchor points for the wind chimes.
function tile(tier,u,t) {
  const {eave,r,depth,drop}=tier;
  const crown=tier===tiers.at(-1),neck=crown?3:r*.52;
  const corner=Math.max(0,Math.abs(u)-.5)*2;
  const rise=corner*drop*1.38+Math.abs(u)**8*10;
  const hip=2.6*Math.abs(u)**3+2*Math.abs(u)**10;
  return [u*(neck+(r-neck)*t),eave-depth*(1-t)**1.42-
    (crown?0:corner*drop*.58)*(1-t)-(rise+hip)*t];
}

function hook(g,x,y,side,scale) {
  g.save();
  g.translate(x,y);
  g.scale(side*scale,scale);
  const body=[[-8,4],[-4,0],[0,-2],[2,-6],[1,-9],[4,-12],[8,-11],[9,-7],[7,-5],[4,-6],
    [5,-8],[6,-8],[5,-9],[4,-8],[5,-5],[4,-1],[1,1],[-4,4]];
  polygon(g,'#996138',body);
  outline(g,body,ink,1.4);
  stroke(g,[[-6,2],[0,-1],[3,-5],[2,-9],[5,-11],[8,-10],[8,-7],[6,-6]],gold,1.55);
  stroke(g,[[-4,0],[0,-2],[2,-6],[1.5,-9],[4,-11]],ivory,.65);
  g.restore();
}

function roof(g,tier,index,random) {
  const {r,eave}=tier,crown=index===tiers.length-1;
  const n=Math.round(r/7)*2,rows=crown?8:6;
  const rim=t=>Array.from({length:2*n+1},(_,i)=>tile(tier,i/n-1,t));
  const lip=rim(1),soffit=lip.map(([x,y])=>[x*.94,y+7]);
  polygon(g,ink,[...lip,...soffit.toReversed()]);
  stroke(g,soffit,'#0b1c26',3);
  stroke(g,soffit.map(([x,y])=>[x,y-1]),'#9f5a32',1.2);
  for(let i=1;i<lip.length-1;i++) {
    const [x,y]=lip[i],[bx,by]=soffit[i];
    stroke(g,[[x,y],[bx,by-1]],'#844833',2.3);
    pixel(g,bx-1,by-3,2,1,gold);
    pixel(g,bx,by-2,1,1,'#66b29b');
  }
  const palette=[
    ['#226365','#266e6b','#2e7775','#327b78'],
    ['#16444e','#194b56','#215561','#215d62'],
    ['#123341','#153b49','#17404a','#164850']
  ];
  polygon(g,'#102836',[...rim(0),...lip.toReversed()]);
  for(let i=-n;i<n;i++){
    const left=i/n,right=(i+1)/n;
    const row=palette[i<-n/2?0:i>=n/2?2:1];
    for(let j=0;j<rows;j++) {
      const top=j/rows,bottom=(j+1)/rows;
      const a=tile(tier,left,top),b=tile(tier,right,top),c=tile(tier,right,bottom),d=tile(tier,left,bottom);
      polygon(g,row[Math.floor(random()*4)],[a,b,c,d]);
      stroke(g,[d,c],'#11232cc9',.9);
      stroke(g,[[a[0],a[1]+.6],[b[0],b[1]+.6]],'#76aaa353',.65);
    }
    const rib=Array.from({length:rows+1},(_,j)=>tile(tier,left,j/rows));
    stroke(g,rib,'#0c252f',1.4);
    stroke(g,rib.map(([x,y])=>[x+.65,y]),i%3?'#528c82':'#79ada0',.7);
  }
  for(const [offset,color] of [[3,'#1684786b'],[0,'#15192a60']]) {
    const edge=rim(.31+offset*.04);
    stroke(g,edge,color,2);
  }
  const shade=g.createLinearGradient(0,eave-tier.depth,0,eave);
  shade.addColorStop(0,'#07172ea0');
  shade.addColorStop(.75,'#17535900');
  shade.addColorStop(1,'#05182f4b');
  polygon(g,shade,[...rim(0),...lip.toReversed()]);
  gilt(g,lip,2.7);
  // The roof facets meet at four raised ribs. A scalloped ridge finial grows
  // from each rib, with the taller pair on the outside sweep.
  for(const side of [-1,1]) {
    for(const u of [.5,1]) {
      const rib=Array.from({length:17},(_,j)=>tile(tier,side*u,j/16));
      gilt(g,rib,u===1?3.4:2.65);
      const [x,y]=rib.at(-1);
      hook(g,x,y,side,(u===1?1:.68)*(1-index*.06));
      if(u===1) {
        const [a,b]=rib[12];
        cutStone(g,a,b-1,2,3);
      }
    }
  }
  for(const s of [-1,1]){
    gilt(g,[[0,eave+1],[7*s,eave+1],[12*s,eave-2],[17*s,eave-2],[15*s,eave],[11*s,eave-1]],1.25);
    stroke(g,[[0,eave-5],[6*s,eave-3],[11*s,eave-6],[15*s,eave-5]],brass,.8);
  }
  cutStone(g,0,eave,4,6);
}

function inscription(g) {
  const y=-60;
  g.font=gameFont(10.5);
  const w=Math.ceil(g.measureText(towerHall.name).width*.5)+10;
  const shape=beveled(0,y,w,9.5,3);
  polygon(g,'#10232c',shape);
  outline(g,shape,'#221c21',4);
  outline(g,shape,gold,1.8);
  outline(g,beveled(0,y,w-2,7.5,2),'#9b6e40',.85);
  for(const s of [-1,1]) {
    cutStone(g,s*(w-2),y,2.5,4.1);
    stroke(g,[[s*w,y-5],[s*(w+4),y-5],[s*(w+4),y+1],[s*(w+2),y+4]],gold,.9);
  }
  g.fillStyle='#fff3c6';
  g.textAlign='center';
  g.textBaseline='middle';
  g.fillText(towerHall.name,0,y+.5);
}

function crown(g) {
  // The collar follows the pitch of the roof, with three stepped bronze lips.
  ellipse(g,'#05152899',0,-311,18,5);
  for(const [y,r] of [[-312,15],[-316,12],[-320,9]]) {
    ellipse(g,ink,0,y,r+1,4.5);
    ellipse(g,'#78402b',0,y-1,r,4);
    ellipse(g,gold,0,y-2,r,3.5);
    ellipse(g,'#164445',0,y-2,r-2,2.7);
    arc(g,0,y-2,r-1,3,.7,2.7,ivory,.7);
  }
  for(const side of [-1,1]) {
    g.save();
    g.scale(side,1);
    // Swept cloud horns curl inward at the tips.
    const horn=[[3,-321],[12,-324],[20,-331],[24,-340],[23,-348],
      [19,-354],[20,-346],[18,-338],[12,-331],[4,-328]];
    polygon(g,'#154149',horn);
    outline(g,horn,ink,2.5);
    outline(g,horn,gold,1.15);
    polygon(g,'#46988a',[[10,-327],[20,-335],[22,-346],[18,-336]]);
    gilt(g,[[14,-327],[23,-331],[29,-338],[30,-343],[27,-344],[26,-341]],1.5);
    cutStone(g,22,-337,2,3.5);
    for(const [x,y,w] of [[17,-334,7],[10,-336,5]]) {
      const petal=[[0,-320],[x*.65,-322],[x,-327],[x,y],[x-w,-330],[2,-328]];
      polygon(g,'#13545b',petal);
      outline(g,petal,ink,2);
      outline(g,petal,gold,.9);
      polygon(g,jade,[[3,-323],[x-1,y+2],[x-3,-327]]);
    }
    g.restore();
  }
  cutStone(g,0,-324,4,7);
}

function lantern(g,x) {
  g.save();
  g.translate(x,-40);
  stroke(g,[[0,-10],[0,11]],ink,2);
  pixel(g,0,-10,1,23,brass);
  const frame=beveled(0,0,4.8,7,2);
  polygon(g,'#f18d3f',frame);
  outline(g,frame,'#4d271e',1.8);
  pixel(g,-2,-6,4,12,'#ffd779');
  pixel(g,-1,-5,2,10,'#fff8c5');
  for(const y of [-7,6]) {
    pixel(g,-4,y,8,2,ink);
    pixel(g,-3,y,6,1,gold);
  }
  diamond(g,0,10,1.5,3,'#ec9b41');
  wash(g,0,0,18,21,'#ffb32f54');
  g.restore();
}

export function towerSprite() {
  const {w,h,anchor}=towerHall;
  const image=canvas(w*3,h*3),g=image.getContext('2d');
  g.setTransform(3,0,0,3,w*1.5,(h-anchor)*3);
  g.lineJoin='round';
  g.lineCap='round';
  const random=randomFrom(3742);
  podium(g);
  tiers.forEach((tier,index)=>{
    gallery(g,tier,index);
    roof(g,tier,index,random);
  });
  inscription(g);
  lantern(g,-25);
  lantern(g,25);
  crown(g);
  return {...towerHall,image};
}

// Draw the bell and link at the same camera resolution, even during rotation.
function bronzeBell(g) {
  arc(g,0,0,1.5,2,0,TAU,ink,2);
  arc(g,0,0,1.5,2,0,TAU,gold,.95);
  const metal=g.createLinearGradient(-5,0,5,0);
  for(const [u,c] of [[0,'#73402c'],[.19,'#cf833f'],[.34,'#ffdf87'],
    [.51,'#d99643'],[.78,'#824127'],[1,'#efb752']]) metal.addColorStop(u,c);
  g.beginPath();
  g.moveTo(-6,10);
  g.bezierCurveTo(-2.8,7,-5.2,1,0,1);
  g.bezierCurveTo(5.2,1,2.8,7,6,10);
  g.quadraticCurveTo(0,13,-6,10);
  g.closePath();
  g.strokeStyle=ink;
  g.lineWidth=2;
  g.stroke();
  g.fillStyle=metal;
  g.fill();
  for(const [y,r] of [[2.6,3],[8,4.5],[10,6]]) {
    arc(g,0,y,r,1.25,0,TAU,'#603524',1.35);
    arc(g,0,y-.36,r,1.25,0,TAU,gold,.78);
    arc(g,0,y-.36,r,1.25,1.6,2.9,ivory,.78);
  }
  diamond(g,0,6.5,1.6,2,'#663522');
  diamond(g,0,6.3,.86,1.25,jade);
  ellipse(g,'#432628',0,11,6.1,1.55);
  arc(g,0,10.7,6.1,1.65,0,Math.PI,gold,.92);
  arc(g,0,10.7,6.1,1.65,1.5,2.84,ivory,.82);
}

function chime(g,tier,level,s,t) {
  const [x,y]=tile(tier,s*.96,1);
  const phase=t*1.58+level*.82+s*.53;
  const swing=.14*Math.sin(phase)+.045*Math.sin(t*2.62+level);
  const lag=.18*Math.sin(phase-.83)+.06*Math.sin(t*2.62+level-.65);
  g.save();
  g.translate(x*.97,y+3);
  g.scale(1-level*.042,1-level*.042);
  // Recess the fixed eye under the eave, behind the swinging link.
  g.lineCap='round';
  for(const [color,width] of [[ink,2.2],['#bc7939',1.1]]) {
    arc(g,0,.45,1.15,1.42,0,Math.PI,color,width);
  }
  g.rotate(swing);
  g.save();
  g.translate(0,7);
  g.rotate(lag-swing);
  bronzeBell(g);
  g.restore();
  // Front half of the link crosses the bail and curls into its opening.
  g.beginPath();
  g.moveTo(0,1.3);
  g.quadraticCurveTo(5*(lag-swing)-.55,3,-.55,4.35);
  g.translate(0,7);
  g.rotate(lag-swing);
  g.bezierCurveTo(-.82,-1.3,-.52,-.55,.28,-.65);
  for(const [color,width] of [[ink,1.8],[gold,.88]]) {
    g.strokeStyle=color;
    g.lineWidth=width;
    g.stroke();
  }
  g.translate(0,11);
  g.rotate(.28*Math.sin(phase-1.5)-lag);
  ellipse(g,'#593425',0,1.2,1.55,1.9);
  ellipse(g,gold,-.3,1.4,1,1.25);
  stroke(g,[[0,2],[0,5]],brass,1);
  wash(g,0,6,9,10,'#5cffd986');
  diamond(g,0,6,2.65,4.35,'#123938');
  diamond(g,0,6,2.1,3.7,'#20aa94');
  polygon(g,'#b4ffe0',[[0,2.3],[-2.1,6],[0,9.7],[.7,6]]);
  diamond(g,0,5.7,.78,1.9,'#ffffdf');
  g.restore();
}

// Split the inclined orbit at the silhouette so the far side passes behind the jade.
function orbit(g,t,front) {
  g.save();
  g.rotate(-.25);
  const start=front?0:Math.PI;
  arc(g,0,0,29,7,start,start+Math.PI,'#89ffe574',.7);
  for(let i=0;i<3;i++) {
    const a=(t*.86+i*TAU/3)%TAU;
    const end=a<.48 && !front?a+TAU:a;
    const lo=Math.max(start,end-.48),hi=Math.min(start+Math.PI,end);
    if(hi>lo) arc(g,0,0,29,7,lo,hi,ivory,1);
    if((a<Math.PI)!==front) continue;
    const x=29*Math.cos(a),y=7*Math.sin(a);
    wash(g,x,y,5,5,'#fdf282af');
    diamond(g,x,y,1.55,2.8,'#fffbd7');
  }
  g.restore();
}

function relic(g,t) {
  const pulse=(1+Math.sin(t*1.7))*.5;
  g.save();
  g.translate(0,-345-2.4*pulse);
  g.globalCompositeOperation='lighter';
  wash(g,0,11,46,35,'#31ecd96b');
  wash(g,0,0,16,37,'#34ffe593');
  wash(g,0,-15,3,43,'#96ffeb88');
  for(let i=0;i<18;i++) {
    const age=(t*(.18+i%4*.027)+i*.618)%1;
    const x=Math.cos(i*2.4+age*2)*(10+age*26);
    g.save();
    g.globalAlpha*=Math.sin(age*Math.PI);
    diamond(g,x,19-age*51,.8,1.3+i%3*.7,i%3?jade:ivory);
    g.restore();
  }
  g.globalCompositeOperation='source-over';
  orbit(g,t,false);
  const gem=[[0,-16],[8,-5],[9,2],[0,14],[-9,2],[-8,-5]];
  polygon(g,'#07696b',gem);
  outline(g,gem,'#082b3b',2.5);
  outline(g,gem,'#befff1',1);
  const seam=2.6*Math.sin(t*1.1);
  for(const s of [-1,1]) {
    polygon(g,s<0?'#86ffe2':'#29caac',[[0,-16],[8*s,-5],[seam,2]]);
    polygon(g,s<0?'#20989e':'#0b686e',[[8*s,-5],[9*s,2],[seam,2]]);
    polygon(g,s<0?'#0f7278':'#52f6c5',[[seam,2],[9*s,2],[0,14]]);
  }
  wash(g,0,0,13,18,'#53fff4bf');
  diamond(g,0,-1,3.7,10,'#c8fff5');
  diamond(g,0,-1,2,7,'#ffffe9');
  orbit(g,t,true);
  const star=1+Math.pow(pulse,4);
  g.globalCompositeOperation='lighter';
  wash(g,0,-16,9*star,9*star,'#9dffe6bd');
  diamond(g,0,-16,1.2,5*star,'#fffce2');
  diamond(g,0,-16,5*star,.8,'#fffce2');
  g.restore();
}

// The ten swinging bells are a few hundred strokes each frame. They are drawn
// into a copy a few times a second; the additive relic glow stays live.
export function drawChimes(g,t) {
  for(const s of [-1,1]) {
    for(let i=0;i<tiers.length;i++) chime(g,tiers[i],i,s,t);
    wash(g,s*25,-40,20+Math.sin(t*3+s),21,'#ffb84d3f');
  }
  wash(g,0,-14,36,7,'#f8ba654a');
}

export const chimeBounds={left:-152,top:-314,width:304,height:310};
const chimeCache=createArtCache(chimeBounds);

export function drawPagoda(g,item,time,reduced) {
  const t=reduced?0:time,frame=reduced?-1:artFrame(time);
  g.drawImage(item.image,-item.w/2,item.anchor-item.h,item.w,item.h);
  // Only the spire reaches Trấn Uyên. At the foot of the tower the camera
  // often sees the bells but none of the relic, including its outer bloom.
  const {a,b,c,d,e,f}=g.getTransform();
  const visible=(radius,top,bottom)=>b || c || a<=0 || d<=0 ||
    (e+a*radius>=0 && e-a*radius<=g.canvas.width && f+d*bottom>=0 && f+d*top<=g.canvas.height);
  if(visible(156,-318,0)) chimeCache(g,frame,c=>drawChimes(c,reduced?0:artTime(frame)));
  if(visible(49,-410,-295)) relic(g,t);
}
