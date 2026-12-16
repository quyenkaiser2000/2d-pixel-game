import {clamp,detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {outline,wash} from './inlay-art.js';
import {field} from './terrain-field.js';
import {canGrowWildPlant} from './planting-layout.js';
import {herbSprings,springSection,valleySolidAt} from './valley-layout.js';
import {herbCliffLip} from './herb-island-cliff.js';
import {herbPond} from './island-layout.js';
import {herbGroveObstacles} from './herb-island-groves.js';

export const herbLandscapeBounds={x:0,y:1100,w:1216,h:846};

// Limestone pillars across the western ravine are tucked behind the herb
// bank. Color and opacity are per ridge so their feet dissolve into the sea.
const westernRidges=[
  {x:16,y:1240,spread:76,base:1590,tilt:48,opacity:.42},
  {x:84,y:1154,spread:68,base:1491,tilt:-24,opacity:.53},
  {x:181,y:1217,spread:66,base:1606,tilt:-14,opacity:.48},
  {x:47,y:1336,spread:68,base:1753,tilt:-19,opacity:.72},
  {x:137,y:1272,spread:62,base:1682,tilt:43,opacity:.79},
  {x:84,y:1452,spread:84,base:1849,tilt:13,opacity:.81}
];

function distantRidges(ctx,land) {
  const width=249,height=780,top=herbLandscapeBounds.y;
  const image=ctx.createImageData(width,height),p=image.data;
  for(const ridge of westernRidges) {
    const seed=ridge.y+ridge.x*29,rise=ridge.base-ridge.y;
    for(let y=ridge.y;y<ridge.base;y++) {
      const t=(y-ridge.y)/rise;
      const lean=field(seed%13,y/102,seed+17)-.5;
      const tip=ridge.x+ridge.tilt*t+lean*t*30;
      const span=ridge.spread*(.09+.73*Math.sqrt(t)+.26*t*t)*(.91+lean*.37);
      for(let x=Math.max(0,Math.floor(tip-span-10));x<=Math.min(width-1,tip+span+10);x++) {
        const joint=field((x+y*.092)/13,y/61,seed);
        const chip=field(x/4,y/8,seed+1)-.5;
        const buttress=(x>tip?12:-9)*t;
        const dist=span-Math.abs(x-tip)+buttress+7*chip+10*(joint-.52);
        if(dist<=0 || t*rise<Math.abs(x-tip)*(x<tip?1.35:2.10)) continue;
        const margin=land.marginAt(x,y);
        if(margin>=0 || x>198 && land.marginAt(x,y-62)>0) continue;
        const seam=(x+joint*23+y*.075+field(x/29,y/39,seed+5)*13)%31;
        const shelf=(y+joint*17-x*.093)%34;
        const light=(seam<1.25?-26:seam<3.2?22:seam<9?13:seam>22?-12:0)+
          (shelf<2?17:shelf<6?-13:0)+(joint-.5)*42+chip*12+(tip-x)/span*14;
        const deep=clamp((t-.16)*1.23,0,1),haze=deep*47+(1-ridge.opacity)*44;
        const moss=clamp((joint-.47)*2.5,0,1)*(1-deep)*(shelf<8?47:31);
        const fall=Math.abs(x-ridge.x-ridge.tilt*.23-3*t-chip*.91);
        const drip=ridge.opacity>.65 && fall<4 && t>.20 ? (4-fall)*29*(1-deep) : 0;
        const fade=clamp((width-x-1)/18,0,1);
        const a=ridge.opacity*clamp((1-t)*3,0,1)*clamp(-margin/10,0,1)*Math.min(1,dist/3)*fade;
        const i=4*((y-top)*width+x),old=p[i+3]/255*(1-a),alpha=a+old;
        if(!alpha) continue;
        p[i]=(p[i]*old+(51+haze+light+drip*.78)*a)/alpha;
        p[i+1]=(p[i+1]*old+(85+haze+light+moss+drip)*a)/alpha;
        p[i+2]=(p[i+2]*old+(105+haze+light*.83-moss*.63+drip*.91)*a)/alpha;
        p[i+3]=alpha*255;
      }
    }
  }
  const transform=ctx.getTransform();
  ctx.putImageData(image,transform.e,top+transform.f);
}

const greens=[
  ['#294e42','#406950','#6c9564','#a9c884'],
  ['#3d5837','#607d43','#91ae61','#d0d598']
];
const petals=[
  ['#644087','#ac82de','#f3ceff','#ffeda3'],
  ['#2f8a8a','#73d5c0','#e0fff1','#ffe780'],
  ['#9c4b63','#ff989c','#fff0de','#ffc86b'],
  ['#a26436','#f4af54','#fff2b3','#fff9cf']
];
const allowed=(land,x,y,r)=>land.biomeAt(x,y)===3 && land.marginAt(x,y)>r+4 &&
  ((x-herbPond.x)/(herbPond.rx+13+r))**2+((y-herbPond.y)/(herbPond.ry+12+r))**2>1 &&
  !valleySolidAt(x,y) && canGrowWildPlant(land,x,y,r);

function fern(ctx,x,y,size,random,sun) {
  const [stem,shade,leaf,light]=greens[sun?1:0];
  ellipse(ctx,'#203e3558',x+1,y+1,size*.72,size*.24);
  const fronds=3+Math.floor(random()*3);
  for(let i=0;i<fronds;i++) {
    const lean=(i/(fronds-1)-.5)*2.5;
    const dx=(lean+(random()-.5)*.22)*size;
    const h=size*(.58+random()*.55)*(1-.28*Math.min(1,Math.abs(lean)));
    let px=x,py=y;
    for(let step=1;step<=5;step++) {
      const t=step/5;
      const u=x+dx*t*t,v=y-h*(2*t-t*t);
      detailLine(ctx,px,py,u,v,step===1?stem:shade);
      px=u;py=v;
      const length=(.18+Math.sin(Math.PI*t)*.26)*size*(1-t*.55);
      for(const side of [-1,1]) {
        const tip=u+length*side,top=v-length*.67;
        polygon(ctx,side===-1?leaf:shade,[[u,v],[tip,top],[u+length*.17*side,top]]);
        if(i%2===0 && side===-1) pixel(ctx,tip,top,2,1,light);
      }
    }
  }
}

function blossom(ctx,x,y,h,kind,random) {
  const [wine,color,bright,heart]=petals[kind];
  const dx=(random()-.47)*7,tipX=x+dx,tipY=y-h;
  ellipse(ctx,'#19372e91',x+2,y+1,h*.65,h*.21);
  detailLine(ctx,x,y,tipX,tipY,'#587f59');
  for(const side of [-1,1]) {
    const w=side*h*(.42+random()*.28);
    const leaf=[[x,y],[x+w*.23,y-h*.45],[x+w,y-h*.53],[x+w*.63,y-h*.16]];
    polygon(ctx,'#35745a',leaf);
    polygon(ctx,side<0?'#a5c968':'#73ad65',leaf.slice(0,3));
    pixel(ctx,x+w,y-h*.53,2,1,'#c0de90');
  }
  const r=h*.37;
  // Lower petals mask the stem. Vary foreshortening with bloom angle.
  const tilt=.42+random()*.31;
  for(let i=0;i<5;i++) {
    const a=(i-1)*Math.PI*.4+.13*dx;
    const u=tipX+Math.cos(a)*r,v=tipY+Math.sin(a)*r*tilt;
    detailLine(ctx,tipX,tipY,u,v,2===i?bright:wine,2);
    pixel(ctx,u-1,v-1,3,2,color);
    pixel(ctx,u-1,v-1,i===1?2:1,1,bright);
  }
  pixel(ctx,tipX-1,tipY,3,2,wine);
  pixel(ctx,tipX,tipY-1,2,2,heart);
  pixel(ctx,tipX-1,tipY-1,1,1,bright);
}

function chalkStone(ctx,x,y,r,random) {
  const cap=[[-1,.02],[-.64,-.34],[.11,-.51],[.73,-.33],[1,.05],[.43,.33],[-.45,.29]]
    .map(([u,v])=>[x+(u+random()*.12)*r,y+v*r]);
  const drop=r*.17;
  polygon(ctx,'#283d325f',cap.map(([u,v])=>[u+3,v+drop+2]));
  polygon(ctx,'#4b6158',cap.map(([u,v])=>[u,v+drop]));
  polygon(ctx,'#7a8e80',cap);
  polygon(ctx,'#95a999',[cap[0],cap[1],cap[2],[x+r*.26,y-r*.19],[x-r*.23,y+r*.15]]);
  outline(ctx,cap.slice(0,3),'#bec9abac',1,false);
  if(r>9) {
    outline(ctx,[cap[2],[x+r*.26,y-r*.18],[x+r*.10,y],[cap[5][0],cap[5][1]+drop]],'#3b514a80',.9,false);
    pixel(ctx,x-r*.66,y+r*.1,4,2,'#769364');
  }
}

// Thin limestone beds break through the earth on the slopes. Sketch
// only the exposed downhill side, letting the back merge into the turf.
const banks=[
  [637,1334,63,11,-.15],[682,1390,30,7,.25],
  [836,1353,51,8,.17],[928,1383,67,11,-.22],
  [287,1514,56,10,-.06],[345,1522,32,6,.12],
  [233,1563,23,8,-.33],[259,1686,25,7,.47],[338,1778,37,8,.41],
  [438,1820,29,6,.29],[552,1862,48,8,.17],[724,1882,69,8,.025],
  [821,1882,38,6,-.15],[990,1474,28,6,.18],[1066,1498,53,9,.31],
  [990,1573,42,7,-.28],[1090,1621,40,10,.12],[1036,1658,72,8,-.22],
  [1112,1687,30,7,-.13],[996,1810,54,7,-.20]
];

function blades(g,x,y,h,rng,sun) {
  const lean=field(x/39,y/29,566)*.61-.19;
  const deep=sun?'#3b592f':'#1d493b',mid=sun?'#779442':'#427a4f';
  const edge=sun?'#b3c567':'#80b36a';
  ellipse(g,'#1a312f8c',x+1,y+.3,h*.81,h*.18);
  for(let i=0;i<5;i++) {
    const side=i*.5-1,u=x+side*h*.31,v=y+rng();
    const dx=h*(side*.52+lean),dy=h*(.97+rng()*.42-.47*Math.abs(side));
    const a=[u+dx*.3,v-dy*.71],b=[u+dx,v-dy];
    polygon(g,deep,[[u-1,v],[u+1,v],b,a]);
    detailLine(g,u,v-1,...a,mid);
    detailLine(g,...a,...b,i%3?edge:mid);
    if(i===1 && sun) pixel(g,...b,2,1,'#e3e197');
  }
}

function turfBanks(g,land) {
  for(const [x,y,half,height,tilt] of banks) {
    const rng=randomFrom(x*27+y);
    const crest=[],toe=[];
    for(let u=-half;u<=half;u+=2) {
      const t=u/half,cover=field((x+u)/26,y/13,326);
      const rise=Math.sqrt(1-t*t);
      const z=y+u*tilt+rise*((cover-.6)*11+rng()*2);
      const drop=rise*height*(.43+.67*field((x+u)/14,y/17,312));
      if(land.marginAt(x+u,z+drop)<6 || land.onRoad(x+u,z+drop,1)) {
        if(crest.length>=5) break;
        crest.length=toe.length=0;
        continue;
      }
      crest.push([x+u,z]);
      toe.push([x+u,z+drop]);
    }
    if(crest.length<5) continue;
    const face=[...crest,...toe.slice().reverse()];
    polygon(g,'#132d2880',face.map(([u,v])=>[u+1,v+2.6]));
    polygon(g,'#243a33',face);
    for(let k=0;k<crest.length-1;) {
      const end=Math.min(crest.length-1,k+3+Math.floor(rng()*6));
      const edge=crest.slice(k,end+1),foot=toe.slice(k,end+1).reverse();
      polygon(g,rng()<.5?'#516457':'#405851',[...edge,...foot]);
      const [u,v]=edge[0],[a,b]=foot.at(-1);
      polygon(g,'#273735b3',[[u,v],[u+3,v+1],[a+1,b],[a,b]]);
      detailLine(g,u+2,v,u+3,b-1,'#85957b');
      const top=edge.map(([p,q])=>[p,q-1.4-rng()*3]);
      polygon(g,rng()>.62?'#829278':'#708061',[...top,...edge.slice().reverse()]);
      outline(g,edge,'#c7c998ab',.8,false);
      k=end;
    }
    for(const [k,[u,v]] of crest.entries()) {
      const colony=field(u/18,v/17,943);
      if(colony<.3) continue;
      const drop=toe[k][1]-v;
      const fringe=(.23+.84*rng())*drop*colony;
      pixel(g,u,v-3,3,3+fringe,'#354f33');
      pixel(g,u,v-3,2,2+fringe*.61,'#667f42');
      pixel(g,u,v-3,2,1,'#acb368');
      if(rng()<.23) blades(g,u,v-2,3+rng()*4,rng,colony>.6);
    }
  }
}

// Damp troughs above the falls taper back to a spring in the limestone.
// The last segment of each follows the exact crest of the falling curtain.
function springs(g,land) {
  for(const [x,width] of herbSprings) {
    const rng=randomFrom(x*421);
    const y=herbCliffLip(land,x);
    const mouth=Array.from({length:width+1},(_,i)=>{
      const u=x-width/2+i;
      return [u,herbCliffLip(land,u)];
    });
    const run=width*.55+8;
    // The little springs widen over a shallow sill before spilling.
    const course=t=>mouth.map(([u,v],i)=>{
      const [a,b]=springSection(x,width,u,v,t);
      return [a,b+(field(i/7,t*4,x)-.5)*2*t];
    });
    const head=course(1),shoulder=course(.54);
    const ledge=[...mouth,shoulder.at(-1),...head.toReversed(),shoulder[0]];
    wash(g,x,y-run*.5,width+13,run,'#183937f0');
    outline(g,ledge,'#1c3634',4);
    const shade=g.createLinearGradient(x,y-run,x,y);
    shade.addColorStop(0,'#103a41');
    shade.addColorStop(.4,'#14635e');
    shade.addColorStop(.8,'#288a81');
    shade.addColorStop(1,'#3aaca2');
    polygon(g,shade,ledge);
    for(let i=1;i<width-1;i++) {
      const [a,b]=mouth[i],[u,v]=head[i];
      detailLine(g,a,b,u,v,i%6<3?'#68e8be17':'#17434415');
      if(i%4===0) {
        const [p,q]=shoulder[i];
        pixel(g,p,q,1+rng()*3,1,'#90e9ce8c');
      }
    }
    // A sheltered, wet cleft feeds each runnel. The bright broken arcs
    // face the approaching current, just below the overhanging stones.
    const [cx,cy]=head[Math.floor(width/2)];
    ellipse(g,'#152f2deb',cx,cy,width*.29,4.2);
    for(let j=0;j<3;j++) {
      const row=course(.82-j*.085);
      for(let k=3+j;k<width-3;k+=4+Math.floor(rng()*4)) {
        const [u,v]=row[k];
        pixel(g,u,v,1+rng()*3,1,j===0?'#bae8cb':'#74bca9');
      }
    }
    for(let k=0;k<head.length;k+=5+Math.floor(rng()*4)) {
      const [u,v]=head[k];
      const r=4+rng()*5;
      chalkStone(g,u,v-2,r,rng);
      if(k%2===0) blades(g,u-2,v-3,3+rng()*3,rng,false);
    }
    for(const s of [-1,1]) {
      const [u,v]=s<0?mouth[0]:mouth.at(-1);
      for(let j=0;j<6;j++) {
        const a=u+s*(2+rng()*4)-s*j*.7,b=v-j*run*.17-3;
        if(land.marginAt(a,b)<3) continue;
        if(j%2===0) chalkStone(g,a,b,3+rng()*5,rng);
        blades(g,a+s*3,b,4+rng()*4,rng,false);
      }
    }
  }
}

const glades=[
  // Orchid brakes near the spring, red berries inland, and yellow umbels
  // on the sunlit southern meadows. Keep patches offset from every road.
  [279,1498,34,0],[338,1554,39,1],[394,1541,24,0],[402,1713,38,2],
  [474,1697,28,0],[444,1772,42,1],[538,1848,47,3],[615,1871,26,2],
  [732,1858,41,3],[838,1858,39,0],[904,1813,29,2],[1074,1784,23,3],
  [944,1745,26,3],[1126,1694,29,0],[1109,1478,24,1],[980,1419,19,2],
  [991,1492,47,0],[1048,1511,35,2],[1030,1565,45,1],[972,1646,32,3],
  [943,1781,22,3],[1123,1665,25,0],[1094,1791,22,2],
  [874,1368,38,0],[822,1338,31,2],[704,1349,30,3],[967,1358,23,1],
  [291,1415,28,0],[237,1549,30,2],[234,1655,25,1],[294,1710,25,0]
];

function roots(ctx,land) {
  for(const {x,y,size,type,kind,footprint} of herbGroveObstacles) {
    const random=randomFrom(x*937+y*173);
    const r=type==='tree'?size*35:footprint.rx+7;
    // The darkest part stays against the base. The wider shadow follows
    // the local floor, so a boulder never casts an oval beyond the cliff.
    const reach=Math.min(land.marginAt(x,y)*.69,r*.86);
    if(reach>3) {
      wash(ctx,x+2,y+1,reach,reach*.32,'#273b2ec5');
      wash(ctx,x-2,y+2,reach*.54,reach*.23,'#293327b6');
    }
    if(type==='rock' && size>.48) {
      const flow=(field(x/68,y/47,243)-.5)*.68;
      for(let k=0;k<5;k++) {
        const side=k%2===0?-1:1,d=footprint.rx+(5+k*3.1)*size;
        const u=x+side*d,v=y+side*d*flow+(k%3-1)*5*size;
        const chip=2.4+size*(5-k*.72);
        if(allowed(land,u,v,chip)) chalkStone(ctx,u,v,chip,random);
      }
    }
    const tint=kind==='wisteria'?'#c8aad6a0':kind==='magnolia'?'#e8d7a393':
      kind==='medicinalPlum'?'#d998aa9e':'#b0bd7d7b';
    for(let i=0;i<r;i++) {
      const a=random()*Math.PI*2,d=Math.sqrt(random())*r;
      const u=x+Math.cos(a)*d+1,v=y+Math.sin(a)*d*.53+3;
      if(!allowed(land,u,v,3)) continue;
      pixel(ctx,u-1,v+1,2,1,'#284b3b75');
      pixel(ctx,u,v,1+random()*2,1,tint);
      if(i%8===0 && d>size*13) fern(ctx,u,v,3+random()*4,random,kind==='magnolia');
    }
  }
}

function meadows(ctx,land) {
  const random=randomFrom(108442);
  for(let i=0;i<1960;i++) {
    const x=206+random()*978,y=1254+random()*668;
    if(!allowed(land,x,y,6)) continue;
    const wet=field(x/37,y/28,244);
    if(wet<.30 && i%9!==0) continue;
    const size=3+random()*11;
    if(i%7===0 && allowed(land,x,y,size)) chalkStone(ctx,x,y,size,random);
    else if(i%5===0) fern(ctx,x,y,Math.min(7.3,size),random,wet>.67);
    else if(i%3===0) blades(ctx,x,y,3+random()*6,random,wet>.52);
    for(let seed=0;seed<8;seed++) {
      const u=x+(random()-.5)*22,v=y+(random()-.5)*14;
      if(!allowed(land,u,v,2)) continue;
      const len=1+random()*4;
      pixel(ctx,u,v+1,len+1,1,'#18392e8c');
      pixel(ctx,u,v,len,1,seed%3?'#7e9a5b91':'#ccdb889d');
      if(seed===3 && wet>.48) blades(ctx,u,v,2.5+random()*3.5,random,wet>.65);
    }
  }
  roots(ctx,land);
  for(const [x,y,r,kind] of glades) {
    const scatter=randomFrom(x*53+y*726);
    // Little colonies have dense, dark centres and stray buds at the
    // edges. Depth-sort the sprays once while baking the island stamp.
    const slope=(scatter()-.5)*.81,plants=[];
    for(let group=0;group<4;group++) {
      const offset=group/2-.72+scatter()*.18;
      const u=x+r*offset,v=y+r*(slope*offset+scatter()*.38-.19);
      const radius=r*(.23+scatter()*.29);
      if(allowed(land,u,v,radius)) wash(ctx,u,v,radius,radius*.51,'#123b34c2');
      for(let i=0;i<radius*.69;i++) {
        const a=scatter()*Math.PI*2,d=radius*Math.sqrt(scatter());
        const px=u+Math.cos(a)*d,py=v+Math.sin(a)*d*.59;
        if(allowed(land,px,py,8)) plants.push([px,py,i]);
      }
    }
    for(const [u,v,i] of plants.sort((a,b)=>a[1]-b[1])) {
      if(i%3===0) blossom(ctx,u,v,6+scatter()*9,kind,scatter);
      else fern(ctx,u,v,4+scatter()*6,scatter,kind===2 || kind===3);
    }
  }
}

export function drawHerbIslandLand(ctx,land) {
  distantRidges(ctx,land);
  turfBanks(ctx,land);
  meadows(ctx,land);
  springs(ctx,land);
}
