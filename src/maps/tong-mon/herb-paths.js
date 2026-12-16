import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,diamond,outline,TAU} from './inlay-art.js';
import {createLand,roads} from './layout.js';
import {herbCulverts,herbGarden} from './herb-garden-layout.js';
import {herbBrookCrossing,herbKiln} from './valley-layout.js';
import {sealPathRows} from './tran-uyen-ground.js';
import {bridgeOffset} from './bridges.js';

const ink='#253d39',jade='#386958',brass='#ceac69',ivory='#f8eac1';
const flag=['#c7c5aa','#b5bba1','#d1c8a5','#b8b798','#c1b99d'];
const slate=['#a0aa8f','#969d85','#beaf8e','#abb19a','#b5b092','#8e9d88'];
const stroke=(g,pts,color,w=1)=>outline(g,pts,color,w,false);
const lerp=([x,y],[u,v],t)=>[x+(u-x)*t,y+(v-y)*t];
const shift=(pts,h)=>pts.map(([x,y])=>[x,y+h]);
const pick=(colors,rng)=>colors[Math.floor(rng()*colors.length)];

// Interpolate the ends of each course in the ground plane. At bends this
// gives adjacent stones the same radial joint instead of two tangent cuts.
function flagstone(g,a,b,l,r,tone,rng,rough) {
  const from=a(l),to=a(r),end=b(r),back=b(l);
  const p=(u,v)=>lerp(lerp(from,to,u),lerp(back,end,u),v);
  const cut=rough?.12:.045;
  const pts=[p(cut+rng()*cut,.04),p(.9,.035),p(.98,cut),p(.98,.96-rng()*cut),
    p(.94-cut,.96),p(.07,.96),p(.02,.9),p(.02,.1+cut*rng())];
  polygon(g,rough?'#374b3d':'#586150',shift(pts,1.8));
  polygon(g,tone,pts);
  // Lit bevels face northwest even when the road turns back on itself.
  const [cx,cy]=p(.5,.5);
  for(let k=0;k<8;k++) {
    const u=pts[k],v=pts[(k+1)%8];
    const dark=(u[0]+v[0]-2*cx)*.39+(u[1]+v[1]-2*cy)>0;
    stroke(g,[u,v],dark?'#374c435f':'#fff6d8ac',.84);
  }
  if(rng()<(rough?.45:.14)) {
    const t=.17+rng()*.57;
    const crack=[p(t,.04),p(t-.05,.24),p(t+.14,.37),p(t+.08,.61)];
    stroke(g,shift(crack,.9),'#f4edbe96',.7);
    stroke(g,crack,'#435143ac',.78);
  }
  for(let i=0;i<7;i++) {
    const [x,y]=p(.12+rng()*.71,.1+rng()*.75);
    pixel(g,x,y,1+rng()*2.6,1,i%3?'#384e4237':'#f7ecc08a');
  }
}

function ribbon(g,rows,w,c,z=0) {
  const points=[...rows.map(a=>a(-w)),...rows.map(a=>a(w)).reverse()];
  polygon(g,c,shift(points,z));
}

function verge(g,rows,rng,rough) {
  for(const s of [-1,1]) {
    // Creep out in small islands of moss, not a continuous gravel seam.
    for(let i=1;i<rows.length;i++) {
      const a=rows[i-1],b=rows[i],t=rng();
      const [x,y]=lerp(a(s),b(s),t);
      if(rng()<.39) continue;
      ellipse(g,'#24463365',x+1,y+2,6+rng()*6,2+rng()*2);
      for(let k=0;k<14;k++) {
        const d=s*(1+rng()*(rough?.51:.31));
        const [u,v]=lerp(a(d),b(d),t+(rng()-.5)*.67);
        const w=1+rng()*3;
        pixel(g,u,v+1,w+1,1,'#263d3194');
        pixel(g,u,v,w,1,k%4===0?'#b1bb7d':k%3?'#718045':'#849d60');
        if(k===1 || k===5) {
          polygon(g,'#68965c',[[u-2,v],[u-4,v-4],[u,v-1],[u+3,v-6],[u+1,v]]);
          pixel(g,u+2,v-5,1,2,'#d4d583');
        }
      }
    }
  }
}

function avenue(g,rows,seed) {
  const rng=randomFrom(seed);
  ribbon(g,rows,1.1,'#102d285b',5);
  verge(g,rows,rng,false);
  ribbon(g,rows,1.02,'#344c42',3);
  ribbon(g,rows,1,'#75806b');
  for(let i=1;i<rows.length;i++) {
    const a=rows[i-1],b=rows[i];
    const joint=(i%2?.17:-.17)+(rng()-.5)*.17;
    for(const [l,r] of [[-.78,joint],[joint,.78]])
      flagstone(g,a,b,l,r,pick(flag,rng),rng,false);
    for(const s of [-1,1]) {
      const block=[a(s),b(s),b(s*.77),a(s*.77)];
      polygon(g,i%2?'#557360':'#607e69',block);
      stroke(g,block.slice(0,2),'#e1d6ad',1.3);
      stroke(g,[a(s*.79),b(s*.79)],ink,2.7);
      stroke(g,[a(s*.79),b(s*.79)],brass,1);
      stroke(g,[a(s),a(s*.8)],'#2f493c',1.1);
      if(i%3===2) {
        const center=lerp(a(s*.9),b(s*.9),.5);
        diamond(g,...center,3.7,2.1,ink);
        diamond(g,...center,2.6,1.42,'#ebcf8c');
        diamond(g,...center,1.3,.86,'#67ddac');
      }
    }
  }
}

function lane(g,points,seed,half) {
  const rng=randomFrom(seed);
  const rows=sealPathRows(points.map(([x,y],i)=>[x,y,half*(.96+.06*Math.sin(i*1.7))]),half<12?12:17);
  // Warm earth is packed between the stones. The shoulders feather into
  // the meadow, revealing a little of the subsoil at the low outer lip.
  for(const [w,c,z] of [[1.26,'#2f3a274a',2],[1.12,'#8a885789',0],[.99,'#82795c',0],[.92,'#5d6650',1]])
    ribbon(g,rows,w,c,z);
  verge(g,rows,rng,true);
  for(let i=1;i<rows.length;i++) {
    const a=rows[i-1],b=rows[i];
    const left=-.99+rng()*.2,right=.99-rng()*.17;
    if(half>12 && rng()<.62) {
      const joint=(rng()-.5)*.56;
      flagstone(g,a,b,left,joint-.02,pick(slate,rng),rng,true);
      flagstone(g,a,b,joint+.02,right,pick(slate,rng),rng,true);
    } else flagstone(g,a,b,left,right,pick(slate,rng),rng,true);
    for(const s of [-1,1]) {
      const side=s*(.94+rng()*.24);
      for(let k=0;k<6;k++) {
        const [x,y]=lerp(a(side),b(side),rng());
        pixel(g,x,y,1+rng()*2,1,k%2?'#c9bf95b7':'#4e5b3ba1');
      }
    }
  }
}

// Only the main garden axis carries a flower seal. The fork is a level
// stone landing with its corners clipped back to meet the three roads.
function junction(g,x,y) {
  const rng=randomFrom(471);
  g.save();
  g.translate(x,y);
  const border=[[-21,-20],[22,-20],[36,-10],[36,9],[19,20],[-22,20],[-36,10],[-36,-10]];
  polygon(g,ink,shift(border,2));
  polygon(g,'#657760',border);
  outline(g,border,ink,2);
  const edge=border.map(([u,v])=>[u*.93,v*.89]);
  outline(g,edge,'#e2cc91',1);
  for(let row=0;row<4;row++) {
    const cut=row%2?.23:-.22;
    const at=i=>t=>[t*(i===0 || i===4?18:32),i*8.25-16.5];
    for(const [l,r] of [[-1,cut],[cut,1]]) flagstone(g,at(row),at(row+1),l,r,pick(flag,rng),rng,false);
  }
  for(const [w,c] of [[24,ink],[22,brass],[20,jade]]) diamond(g,0,0,w,w*.59,c);
  for(const s of [-1,1]) {
    polygon(g,'#c6d991',[[0,6],[s*2,.4],[s*13,-2],[s*9,3]]);
    stroke(g,[[0,6],[s*8,1]],'#4c895f',1);
  }
  diamond(g,0,-3,3.6,6.5,ivory);
  diamond(g,0,-3,1.6,4,'#86d3a4');
  g.restore();
}

function herbRoundel(g,x,y,r) {
  const rng=randomFrom(x+y);
  ellipse(g,'#24363282',x+1,y+3,r+1,r*.6+1);
  ellipse(g,ink,x,y+2,r,r*.6);
  g.save();
  g.translate(x,y);
  g.scale(1,.6);
  const n=r>30?16:12;
  ellipse(g,ink,0,0,r,r);
  for(let i=0;i<n;i++) {
    const a=i*TAU/n,b=(i+1)*TAU/n;
    arc(g,0,0,r-5,r-5,a+.014,b-.012,pick(flag,rng),8.4);
    arc(g,0,0,r-1,r-1,a+.016,b-.016,i>=n/2?ivory:'#a8ae8d',1.4);
    if(i%2===0) {
      const m=(a+b)/2,u=Math.cos(m)*(r-5),v=Math.sin(m)*(r-5);
      diamond(g,u,v,3.3,2.8,jade);
      diamond(g,u,v,1.6,1.5,'#f5d27c');
    }
  }
  g.scale((r-9)/26,(r-9)/26);
  for(const [d,c] of [[26,ink],[25,brass],[23,'#234941'],[20,'#3e705c']]) ellipse(g,c,0,0,d,d);
  for(let i=0;i<6;i++) {
    g.rotate(TAU/6);
    const leaf=[[0,-3],[-5,-10],[-4,-15],[0,-21],[5,-14],[5,-10]];
    polygon(g,'#8cbf86',leaf);
    polygon(g,'#38795f',leaf.slice(0,4));
    outline(g,leaf,'#f1d698',1);
    stroke(g,[[0,-3],[0,-17]],'#c4dea7',.96);
    diamond(g,10,-17,1.5,2,ivory);
  }
  diamond(g,0,0,6,6,ink);
  diamond(g,0,0,4.6,4.6,brass);
  diamond(g,0,0,2.7,2.7,'#bdffe0');
  g.restore();
}

// A short fan of courses turns the bridge's cut end into the projected
// cross-section of the road. The same first joint is shared by both.
export function herbApproachRows(land,road) {
  const bridge=land.crossings.find(b=>b.id===road.approach);
  const start=bridge.entries[0]==='herb';
  const station=bridge.along(start?bridge.start:bridge.end);
  const deck=s=>bridgeOffset(station,(start?-1:1)*s*bridge.width/2);
  const spine=road.points.slice(0,start?-2:3);
  const route=[...spine,fork].map(([x,y])=>[x,y,road.width+2]);
  const rows=sealPathRows(route,18);
  const joint=rows[0];
  const count=Math.max(1,Math.round((start?bridge.start:bridge.length-bridge.end)/12));
  const landing=Array.from({length:count},(_,i)=>s=>lerp(deck(s),joint(s),i/count));
  // Ease each edge through the join, keeping the actual deck cut fixed.
  const before=landing.at(-1);
  rows[0]=s=>lerp(joint(s),lerp(before(s),rows[1](s),.5),.66);
  return [...landing,...rows];
}

function approach(g,land,road,seed) {
  const rows=herbApproachRows(land,road);
  avenue(g,rows,seed);
  stroke(g,[rows[0](-1),rows[0](1)],ink,1.3);
}

const routes=roads.filter(r=>r.surface==='herb');
const east=routes.find(r=>r.approach==='southwest'),north=routes.find(r=>r.approach==='west-loop');
const spring=routes.find(r=>r.loop==='spring'),orchard=routes.find(r=>r.loop==='orchard');
const {axis}=herbGarden;
const fork=[744,1427],turn=east.points[2],hub=[axis,herbGarden.y-32];
const lower=[axis,herbGarden.y+herbGarden.h+35];

export function drawHerbPavedPaths(g,land=createLand()) {
  g.save();
  g.lineJoin='round';
  // Narrow cross paths meet the four little culverts over the irrigation
  // channels. The canal-side lane stops at the edge of the old spring bridge.
  lane(g,[[494,1540],[498,1573],[499,1625],[496,1687],[485,1744],[489,1793]],618,9);
  for(const {x,y,w,h} of herbCulverts) {
    const u=x+w/2,v=y+h/2;
    if(u<axis) lane(g,[[u,v],[496,v]],v,8);
    else lane(g,[[u,v],[892,v],[922,v-2]],v+1,9);
  }
  lane(g,[[910,1758],[942,1761],[984,1753]],782,11);
  lane(g,[[herbKiln.x,1426],[herbKiln.x,1469]],843,17);
  lane(g,[[herbBrookCrossing.x+8,1539],...spring.points.slice(3,-3),[591,1822],lower],606,spring.width);
  lane(g,[...orchard.points.slice(0,-2),[770,1825],lower],707,orchard.width);
  avenue(g,sealPathRows([[axis,1780,24],[...lower,25]],16),322);

  // One fork above the garden replaces the overlapping ends of the two
  // bridge roads. The court and the stair each sit over their final course.
  approach(g,land,east,105);
  approach(g,land,north,106);
  avenue(g,sealPathRows([[...fork,27],[...hub,25]],16),307);
  avenue(g,sealPathRows([[...hub,25],[axis,1510,24]],15),236);
  avenue(g,sealPathRows([[641,1462,23],[...hub,23]],18),333);
  // A flush lozenge marks the orchard turn without hiding the bend.
  for(const [w,c] of [[15,ink],[13,brass],[11,jade],[6,ivory],[4,'#82c192']])
    diamond(g,...turn,w,w*.55,c);
  junction(g,...fork);
  g.restore();
}

export function gardenLandings(g) {
  herbRoundel(g,...hub,39);
  herbRoundel(g,...lower,33);
}
