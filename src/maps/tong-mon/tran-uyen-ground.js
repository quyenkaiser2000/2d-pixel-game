import {clamp,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,diamond,outline,TAU,wash} from './inlay-art.js';
import {sealNorthStair,sealPlaza,sealPlazaEdge,sealTerraceStair} from './island-layout.js';
import {sealPlanting} from './seal-groves.js';

const {sin,cos,floor}=Math;
const line=(g,points,color,w=1)=>outline(g,points,color,w,false);
const ink='#211e35',bronze='#aa8663';
const pitch=.60;
const {terrace}=sealPlaza;
export const sealGroundBounds={x:2380,y:960,w:1000,h:820};

// Aligned to the same raster as the cliff cap, with a narrow transition at the lip.
// One stamp is shared by all the terrain tiles on this island.
function grain(x,y) {
  let v=Math.imul(x,3694139)^Math.imul(y,275604541);
  v=Math.imul(v^(v>>>13),1274126177);
  return ((v^(v>>>16))>>>0)/4294967296;
}

function field(x,y) {
  const i=floor(x),j=floor(y),u=x-i,v=y-j;
  return (grain(i,j)*(1-u)+grain(i+1,j)*u)*(1-v)+(grain(i,j+1)*(1-u)+grain(i+1,j+1)*u)*v;
}

function moor(g,land) {
  const {x:left,y:top,w,h}=sealGroundBounds,img=g.createImageData(w,h);
  const pixels=img.data,quad=[0,4,w*4,w*4+4];
  for(let j=0;j<h;j+=2) for(let i=0;i<w;i+=2) {
    const x=left+i,y=top+j;
    const margin=land.marginAt(x,y);
    if(margin<10 || land.biomeAt(x,y)!==5) continue;
    const micro=grain(x,y)-.5;
    const scale=field(x*.065,y*.087)-.5;
    const patches=field(x*.016+scale*.22,y*.026)+scale*.3+micro*.044;
    const fold=field((x+y*.29)*.035,y*.064)+scale*.28;
    const shelf=patches>.62;
    const edge=patches>.60 && !shelf;
    const moss=clamp((field(x*.012+3,y*.018+6)-.52+scale*.35)*3.1,0,1);
    const value=57+patches*20+scale*8+micro*3+(fold>.6?4:0)+(edge?-6:shelf?7:0);
    const a=Math.min(1,(margin-10)/10);
    const r=value-16*moss,green=value-4+7*moss,b=value+19-6*moss;
    for(const n of quad) {
      const k=(i+j*w)*4+n;
      pixels[k]=r; pixels[k+1]=green; pixels[k+2]=b; pixels[k+3]=a*255;
    }
  }
  g.putImageData(img,0,0);
}

function outsideCourt(x,y,r) {
  return sealPlazaEdge(x,y)<-r && (x<terrace.x-r || x>terrace.x+terrace.w+r || y<terrace.y-r || y>terrace.bottom+r);
}

// Thin exfoliated plates sit almost flush with the soil. Tall outcrops and their
// collision footprints are separate scenery so that the player can walk behind them.
export function flake(g,x,y,r,rand) {
  const d=r*(.24+rand()*.21),h=Math.min(4,r*.22);
  const shape=[[-1,.1],[-.68,-.82],[-.16,-1],[.65,-.79],[1,-.16],[.7,.67],[.1,1],[-.7,.78]]
    .map(([a,b])=>[x+(a+rand()*.18)*r,y+(b+rand()*.21)*d]);
  polygon(g,'#292137ad',shape.map(([u,v])=>[u+1,v+h+1]));
  polygon(g,'#393449',shape.map(([u,v])=>[u,v+h]));
  polygon(g,rand()<.51?'#55526a':'#5e5970',shape);
  polygon(g,'#74718289',[shape[0],shape[1],shape[2],[x+r*.37,y-d*.5],[x-r*.27,y+d*.1]]);
  line(g,shape.slice(0,4),'#a698aa88',.9);
  line(g,shape.slice(5),'#393248',.8);
  if(r>12) line(g,[shape[6],[x+r*.19,y],[x-r*.06,y-d*.13],[x+r*.09,y-d*.66]],'#373344a4',1);
}

export function sedge(g,x,y,rng,bright) {
  ellipse(g,'#211c397a',x,y,5,1.7);
  const palette=bright?['#2b3a48','#406960','#699783','#b7beb2']:['#332840','#544357','#876172','#db9879'];
  for(let i=0;i<6;i++) {
    const dx=rng()*13-6.5,h=1.8+rng()*5.8;
    const tip=[x+dx,y-h];
    polygon(g,palette[i%3],[[x-2,y],[x+1,y+.5],tip]);
    pixel(g,...tip,i%2?1:2,1,palette[i===4?3:2]);
  }
}

function floorDetails(g,land) {
  const rng=randomFrom(56298);
  for(let k=0;k<810;k++) {
    const x=2404+rng()*940,y=980+rng()*786;
    if(land.marginAt(x,y)<27 || !outsideCourt(x,y,21) || land.nearBridge(x,y)) continue;
    const r=4+rng()*14;
    if(k%4===0) flake(g,x,y,r,rng);
    else if(k%3===0) sedge(g,x,y,rng,field(x*.012+3,y*.018+6)>.37);
    for(let j=0;j<6;j++) {
      const px=x+(rng()-.5)*r*2.4,py=y+(rng()-.5)*r*1.1;
      pixel(g,px,py,1+rng()*4,1,j%3?'#2e283e87':'#aaa4b27c');
      if(j%3===1) pixel(g,px,py-1,2,1,'#b8a8ac85');
    }
  }
  for(const {x,y,kind,size,lean} of sealPlanting) {
    const maple=kind==='maple',r=size*(kind==='fern'?22:68);
    wash(g,x,y,r,r*.52,maple?'#52192bbb':'#13343bb2');
    for(let i=0;i<r*1.6;i++) {
      const a=rng()*TAU,d=Math.sqrt(rng())*r;
      const px=x+d*cos(a)+lean*r*.17,py=y+d*sin(a)*.41;
      if(land.marginAt(px,py)<13 || land.onRoad(px,py) || land.nearBridge(px,py) || !outsideCourt(px,py,8)) continue;
      if(i%12===0) sedge(g,px,py,rng,!maple);
      else pixel(g,px,py,1+rng()*3,1+Math.round(rng()*.6),maple?(i%3?'#a2424196':'#e2835696'):(i%3?'#5e87787e':'#87aa9690'));
    }
  }
}


// Smooth the centerline in the ground plane first, then project the transverse
// joints. Stone courses keep their scale through the bends and narrow in depth.
export function sealPathRows(points,step) {
  const samples=[];
  let x,y,distance=0;
  for(let i=0;i<points.length-1;i++) {
    const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(i+2,points.length-1)];
    const count=Math.ceil(Math.hypot(c[0]-b[0],(c[1]-b[1])/pitch)/3);
    for(let k=i?1:0;k<=count;k++) {
      const t=k/count;
      const at=j=>b[j]+t*.5*(c[j]-a[j]+t*((2*a[j]-5*b[j]+4*c[j]-d[j])+t*(3*(b[j]-c[j])+d[j]-a[j])));
      const px=at(0),py=at(1);
      if(samples.length) distance+=Math.hypot(px-x,(py-y)/pitch);
      samples.push({x:px,y:py,w:at(2),distance});
      x=px;y=py;
    }
  }
  const count=Math.round(distance/step),rows=[];
  let j=1;
  for(let i=0;i<=count;i++) {
    const s=i/count*distance;
    while(j<samples.length-1 && samples[j].distance<s) j++;
    const a=samples[j-1],b=samples[j],t=(s-a.distance)/(b.distance-a.distance);
    const dx=b.x-a.x,dy=(b.y-a.y)/pitch,length=Math.hypot(dx,dy);
    const w=a.w+(b.w-a.w)*t;
    rows.push((cross=0,along=0)=>[a.x+dx*t+(along*dx-cross*w*dy)/length,
      a.y+dy*t*pitch+(along*dy+cross*w*dx)*pitch/length]);
  }
  return rows;
}

function ribbon(g,rows,color,dy=0) {
  polygon(g,color,[...rows.map(at=>at(-1)),...rows.map(at=>at(1)).reverse()].map(([x,y])=>[x,y+dy]));
}

function slab(g,a,b,from,to,color,rng,wear) {
  const chip=wear*(.03+.10*rng());
  const corners=[a(from+chip,.9),a(to-.035,.9),a(to,2),b(to,-.7),
    b(from+.03,-.7),b(from,-1.7),a(from,1.5+chip*20)];
  polygon(g,color,corners);
  line(g,corners.slice(0,3),'#c3b9c87e',1);
  line(g,corners.slice(3,6),'#312e467b',1);
  for(let j=0;j<6;j++) {
    const point=a(from+(to-from)*(.17+.6*rng()),2+rng()*8);
    pixel(g,...point,1+rng()*3,1,j%2?'#dccecb3b':'#382f4b61');
  }
  if(rng()<.14*wear) {
    const u=from+(to-from)*.45;
    line(g,[a(u,.8),a(u-.06,3),a(u+.04,4),a(u+.01,7)],'#362d4c88',1);
  }
}

export function causeway(g,points,seed) {
  const rows=sealPathRows(points,17),rng=randomFrom(seed);
  const colors=['#78748c','#747088','#837d93','#716d83','#80798f'];
  ribbon(g,rows,'#1d192f85',4);
  ribbon(g,rows,'#363148');
  for(let i=1;i<rows.length;i++) {
    const a=rows[i-1],b=rows[i],joint=i%2?.19:-.19;
    for(const [from,to] of [[-.78,joint-.015],[joint+.015,.78]]) {
      slab(g,a,b,from,to,colors[floor(rng()*colors.length)],rng,1);
    }
    for(const side of [-1,1]) {
      const edge=[a(.81*side,.4),a(.983*side,.4),b(.983*side,-.8),b(.81*side,-.8)];
      polygon(g,i%2?'#524c65':'#5f576d',edge);
      line(g,edge.slice(0,3),'#b2a6b28c');
      line(g,[a(.83*side),b(.83*side)],bronze,1.15);
      if(i%3===0) {
        diamond(g,...a(.89*side,7),3,2,ink);
        diamond(g,...a(.89*side,7),1.75,1.15,'#e6bc7d');
      }
    }
  }
}

export function footpath(g,points,seed,colors=['#89738b49','#757184b8','#857b8cb2']) {
  const rows=sealPathRows(points,15),rng=randomFrom(seed);
  ribbon(g,rows,colors[0]);
  for(let i=1;i<rows.length;i++) {
    const a=rows[i-1],b=rows[i];
    for(let j=0;j<12;j++) {
      const px=(j%2?1:-1)*(.72+rng()*.48),py=rng()*15;
      pixel(g,...a(px,py),rng()*4+1,1+rng(),j%3?'#352b447e':'#95879c86');
    }
    if(i%9===0 || rng()<.05) continue;
    const left=-.65-rng()*.23,right=.64+rng()*.24;
    const split=rng()>.47;
    const joint=rng()*.45-.25;
    const tint=()=>rng()>.5?colors[1]:colors[2];
    slab(g,a,b,left,split?joint-.04:right,tint(),rng,2);
    if(split) slab(g,a,b,joint+.04,right,tint(),rng,2);
  }
}

// A low bronze compass at the fork points to the two bridges and the stair.
export function compass(g,x,y) {
  g.save();
  g.translate(x,y);
  g.scale(1,pitch);
  ellipse(g,'#1c1b31b5',1,4,53,53);
  ellipse(g,'#353048',0,0,52,52);
  for(let i=0;i<20;i++) {
    const a=i*TAU/20;
    arc(g,0,0,45,45,a+.009,a+.307,i%3?'#746e86':'#847d8d',10);
    arc(g,0,0,49,49,a+.016,a+.296,i%5?'#a69dad':'#d9b47c',1.4);
  }
  for(const [r,c] of [[39,bronze],[36,ink],[34,'#70647e'],[29,'#bfa173'],[28,'#3e3954']]) ellipse(g,c,0,0,r,r);
  for(let i=0;i<8;i++) {
    g.rotate(TAU/8);
    const len=i%2?28:19;
    polygon(g,'#8b7492',[[0,-len],[6,-7],[0,-3],[-6,-7]]);
    polygon(g,'#d3b683',[[0,-len],[0,-7],[-5,-7]]);
    outline(g,[[0,-len],[6,-7],[0,-3],[-6,-7]],ink,1);
    diamond(g,0,-34,2.6,3.6,'#dfbd88');
  }
  for(const [r,c] of [[11,ink],[9,bronze],[7,'#282941'],[4,'#84cbe1']]) diamond(g,0,0,r,r,c);
  g.restore();
}

// Curves meet the aprons within their last tiled course. The narrow pilgrimage
// paths skirt the buttresses and the actual root bed of Huyết Phong.
export const sealPaths={
  west:[[2528,1153,29],[2585,1135,32],[2670,1112,33],[2720,1108,35],[2770,1110,34]],
  east:[[2986,1035,27],[2911,1049,30],[2848,1062,31],[2793,1093,32],[2770,1110,32]],
  north:[[2770,1110,33],[2810,1138,34],[2838,1169,39],[2845,1190,44],
    [sealNorthStair.x,sealNorthStair.top+2,sealNorthStair.width/2]],
  westernTrail:[[2642,1119,16],[2604,1169,19],[2583,1253,18],[2582,1341,19],[2602,1438,18],
    [2634,1511,19],[2654,1590,18],[2675,1666,19],[2761,1702,20],[2845,1712,24]],
  easternTrail:[[2834,1166,20],[2898,1185,18],[2962,1207,17],[3021,1244,17],[3071,1308,16],
    [3086,1360,16],[3076,1410,11],[3070,1440,9],[3084,1502,16],[3119,1530,19]],
  southernTrail:[[2845,1712,21],[2929,1701,18],[3009,1680,17],[3053,1650,16],[3090,1598,17],[3119,1530,19],[3192,1523,16]]
};

function roads(g) {
  const {west,east,north,westernTrail,easternTrail,southernTrail}=sealPaths;
  for(const route of [westernTrail,easternTrail,southernTrail]) footpath(g,route,route[0][0]*47);
  for(const route of [west,east,north]) causeway(g,route,route[0][0]*29);
  compass(g,2770,1110);
  const {x,bottom,width}=sealTerraceStair;
  causeway(g,[[x,bottom-3,width/2],[x,bottom+12,45],[x,bottom+29,38],[x,bottom+39,25]],921);
  // Last threshold is flat with a broken edge where the two outer trails meet.
  for(let i=-2;i<=2;i++) {
    const px=x+i*11,py=bottom+39-Math.abs(i)*2;
    polygon(g,'#383044',[[px-5,py-1],[px+5,py-1],[px+5,py+3],[px-4,py+4]]);
    pixel(g,px-5,py-2,10,4,i%2?'#6e687f':'#827a8e');
    pixel(g,px-4,py-2,9,1,'#c5b1a8');
  }
}

export function drawSealGround(g,land) {
  moor(g,land);
  floorDetails(g,land);
  roads(g);
}
