import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {diamond,outline,wash} from './inlay-art.js';
import {eaveCut,eaveLift,fasciaDepth} from './herb-hall-layout.js';

const ink='#0b2528',bronze='#86502c',gold='#e6ae5a',glint='#fff1b4';
const mix=(a,b,t)=>a+(b-a)*t;
const sample=(fn,n=20)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const shift=(points,dy)=>points.map(([x,y])=>[x,y+dy]);
const stroke=(ctx,line,tone,w)=>outline(ctx,line,tone,w,false);

function moulding(g,line,size) {
  stroke(g,line,ink,4.1*size);
  stroke(g,line,bronze,3*size);
  stroke(g,shift(line,-.45),gold,1.85*size);
  stroke(g,shift(line,-.94),glint,.7*size);
}

// A cast leaf grows out of each hip. Its lower jaw covers the joint
// between the front fascia and the returning eave on the same corner.
function leafTip(g,[x,y],side,scale,pendant) {
  g.save();
  g.translate(x,y);
  g.scale(side*scale,scale);
  const tip=new Path2D('M-16 7 Q-7 5 -8 -4 Q-4 -3 -3 0 Q3 -2 5 -12 Q9 1 -4 5 L-13 8Z');
  g.fillStyle=bronze;
  g.fill(tip);
  for(const [w,c] of [[3.4,ink],[1.65,gold],[.65,glint]]) {
    g.lineWidth=w;g.strokeStyle=c;g.stroke(tip);
  }
  stroke(g,[[-10,6],[-2,3],[3,-2],[5,-9]],'#fff4bb',1);
  diamond(g,-4,2,2.2,3,ink);
  diamond(g,-4,2,1.3,1.9,'#a6ffcb');
  if(pendant) {
    stroke(g,[[-4,5],[-4,16]],ink,2.7);
    stroke(g,[[-4,5],[-4,16]],gold,1);
    ellipse(g,bronze,-4,9,1.9,1.6);
    ellipse(g,glint,-4.5,8.6,.95,.83);
    for(const [r,h,c] of [[4,7,ink],[3.1,6,gold],[2.2,4.6,'#187d6d'],[1.3,3.2,'#c1ffb6']])
      diamond(g,-4,18,r,h,c);
    wash(g,-4,18,8,10,'#96ffc584');
    diamond(g,-4,27,1.35,3.9,'#7ad7ac');
  }
  g.restore();
}

const glaze=[
  ['#0c2629','#165250','#23736a','#164740','#092629'],
  ['#163739','#367465','#5ca78b','#338275','#153d38'],
  ['#0e302d','#1c5c55','#398c7b','#237268','#10393b'],
  ['#092525','#133d3e','#216357','#164941','#0c2a2e'],
  ['#0a2223','#0d3836','#1c504d','#12403e','#0a262e']
];

function tileField(g,surface,face,length) {
  const [x,y]=surface(.5,0),[u,v]=surface(.5,1);
  const tint=g.createLinearGradient(x,y,u,v);
  glaze[face].forEach((c,i)=>tint.addColorStop(i/4,c));
  const across=t=>sample(s=>surface(s,t),36);
  const ribs=t=>sample(s=>surface(t,s),10);
  const hem=across(1);
  const shape=[...across(0),...ribs(1),...hem.slice().reverse(),...ribs(0).reverse()];
  polygon(g,tint,shape);
  // Tile joints follow the two curved rails, including the saddle above the door.
  const count=Math.max(4,Math.round(length/(face===2?3.45:4.1)));
  const rows=Math.max(3,Math.round(Math.hypot(u-x,v-y)/6.4));
  const rnd=randomFrom(Math.floor(length*73)+face*229);
  for(let i=0;i<count*rows*.65;i++) {
    const [a,b]=surface(.03+rnd()*.94,.12+rnd()*.76);
    pixel(g,a,b,rnd()*1.4+1,1,rnd()>.6?'#a2ecb675':'#031b245b');
  }
  for(let i=1;i<count;i++) {
    const rib=ribs(i/count);
    stroke(g,rib,'#062329c7',1.45);
    stroke(g,rib.map(([a,b])=>[a-.63,b-.1]),i%3?'#a0dbb693':'#cbffe8b0',.68);
  }
  for(let row=1;row<rows;row++) {
    const r=row/rows;
    stroke(g,across(r),'#0a252ba6',.91);
    for(let i=0;i<count;i++) if((row+i)%3!==0)
      stroke(g,[surface((i+.11)/count,r+.02),surface((i+.66)/count,r+.02)],'#b5f7d872',.6);
  }
  if(face===0 || face===4) {
    // The side returns are seen edge on. Show the coping, not the round
    // ends of front-facing tiles seen through the roof in elevation.
    stroke(g,hem,ink,3.4);
    stroke(g,hem,'#946f44',1.74);
    stroke(g,shift(hem,-.65),'#efd697',.66);
    return;
  }
  const underside=face===2?fasciaDepth:5.5;
  polygon(g,'#112728',[...hem,...shift(hem,underside).reverse()]);
  stroke(g,shift(hem,underside),ink,1.9);
  stroke(g,shift(hem,underside-1),gold,.86);
  stroke(g,shift(hem,2.2),bronze,2);
  stroke(g,shift(hem,1.7),glint,.9);
  stroke(g,across(.912),ink,2.2);
  stroke(g,across(.912),gold,.86);
  for(let i=0;i<count;i++) {
    const [a,b]=surface((i+.5)/count,1);
    ellipse(g,ink,a,b,1.46,1.22);
    ellipse(g,i%4===0?glint:'#71aa90',a-.12,b-.12,.88,.72);
    if(face===2 && i%2) {
      diamond(g,a,b+4.4,1.84,1.43,bronze);
      diamond(g,a,b+4.2,.96,.89,i%4===1?glint:'#87cfac');
    }
  }
}

// The four hips are clipped at the front corners. Every field shares
// its boundary with its neighbour, from the wall plate down to the drip.
export function herbRoof(g,project,{left,right,front,back,eave,hip,rise,arch=0},upper) {
  const axis=(left+right)/2,span=(right-left)/2,mid=(front+back)/2;
  const large=span>60,cut=eaveCut(span),curl=large?18:11;
  const inset=large?12:6;
  const rim=[
    [left+inset,back,eave+curl*.33],[left,front-cut,eave+curl],
    [left+cut,front,eave+3],[right-cut,front,eave+3],
    [right,front-cut,eave+curl],[right-inset,back,eave+curl*.33]
  ];
  let plate;
  if(upper) {
    const {left:l,right:r,front:d,back:b,z}=upper;
    const bevel=Math.min((r-l)*.14,10);
    plate=[[l,b,z],[l,d-bevel,z],[l+bevel,d,z],[r-bevel,d,z],[r,d-bevel,z],[r,b,z]];
  } else {
    const a=[left+hip,mid,eave+rise],b=[right-hip,mid,eave+rise];
    plate=[a,a,a,b,b,b];
  }
  const surface=(i,u,t)=>{
    const a=plate[i],b=plate[i+1],c=rim[i],d=rim[i+1];
    const at=k=>mix(mix(a[k],b[k],u),mix(c[k],d[k],u),t);
    const bow=Math.sin(Math.PI*u);
    const lip=i===2?eaveLift(bow,arch):i===1||i===3?-3*bow:-4*bow;
    const side=i===0?1:i===4?-1:0;
    const waist=side*bow*t*(large?5:2);
    return project(at(0)+waist,at(1),at(2)-Math.sin(Math.PI*t)*(large?5.2:3.6)+lip*t**3);
  };
  g.save();
  g.lineJoin='round';g.lineCap='round';
  // Close the far pitch before painting the two side slopes.
  const far=sample(t=>project(mix(left+inset,right-inset,t),back,eave+curl*.33-9*Math.sin(Math.PI*t)));
  polygon(g,'#123a36',[...far,...sample(t=>surface(4,1,1-t)),...sample(t=>surface(0,0,t))]);
  moulding(g,far,.58);
  for(const i of [0,4,1,3,2]) {
    const a=rim[i],b=rim[i+1];
    tileField(g,(u,t)=>surface(i,u,t),i,Math.hypot(b[0]-a[0],b[1]-a[1]));
  }
  if(arch) {
    const drip=sample(u=>surface(2,u,1),40);
    const [,base]=surface(2,.27,1);
    const shade=g.createLinearGradient(0,base+4,0,base+24);
    shade.addColorStop(0,'#061c21c9');
    shade.addColorStop(.55,'#0b232748');
    shade.addColorStop(1,'#0c222500');
    polygon(g,shade,[...shift(drip,fasciaDepth),...shift(drip,32).reverse()]);
  }
  for(const i of [0,1,2,3,4,5]) {
    const line=sample(t=>surface(Math.min(4,i),i===5?1:0,t));
    moulding(g,line,i===1||i===4?1.05:.68);
    if(i===1||i===4) leafTip(g,line.at(-1),i===1?-1:1,large?1:.76,large && upper);
  }
  if(!upper) {
    const peak=sample(t=>project(mix(left+hip,right-hip,t),mid,eave+rise+4*(2*t-1)**4));
    moulding(g,peak,.98);
  } else {
    // Cast shade from the projecting balcony onto the glazed tiles.
    const at=t=>sample(u=>surface(2,u,t));
    const [x,y]=surface(2,.5,0);
    const shade=g.createLinearGradient(0,y,0,y+15);
    shade.addColorStop(0,'#02181ade');
    shade.addColorStop(1,'#09242700');
    polygon(g,shade,[...at(0),...at(.48).reverse()]);
  }
  if(arch) {
    for(const s of [-1,1]) {
      const rib=sample(t=>surface(2,.5+s*(.07+.135*t),t));
      moulding(g,rib,.67);
    }
    const [x,y]=surface(2,.5,1);
    for(const s of [-1,1]) {
      const twig=[[0,3],[s*6,-1],[s*13,2],[s*19,6],[s*23,5],[s*24,2],[s*21,1],[s*20,3]];
      moulding(g,twig.map(([u,v])=>[x+u,y+v]),.69);
    }
    for(const [r,h,c] of [[5.5,10,ink],[4.6,8.9,gold],[3.5,7,'#197c64'],[1.7,4,'#ddffbc']])
      diamond(g,x,y,r,h,c);
    wash(g,x,y,14,15,'#acffb763');
  }
  g.restore();
  if(!upper) return project(axis,mid,eave+rise);
}
