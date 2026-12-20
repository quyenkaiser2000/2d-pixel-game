import {canvas,clamp,ellipse,polygon,randomFrom} from '../engine/pixels.js';
import {dab,wood} from './tong-mon/grove-tree-art.js';
import {contour} from './tong-mon/inlay-art.js';

const cedarBark=['#192334','#332939','#544044','#835d48','#b78b5e','#ecd8a6'];
const foliage=[
  ['#10263b','#113845','#174956','#196163','#2d8077','#5ca28b','#95cabb','#d4eccf'],
  ['#14223b','#1c354e','#214966','#2f6381','#4a87a2','#75adc0','#a7cedd','#dbedec'],
  ['#132635','#17383f','#20504f','#2b6860','#498777','#77aa88','#a7c7a4','#d9e1b8']
];
const copper=['#272237','#432435','#763733','#a7583c','#cd8051','#f2bd81'];
const silver=['#1d2338','#323145','#46435b','#75646a','#b5947e','#dec8a5'];
const frost=['#395c81','#6492b4','#95bed9','#bcddec','#def3fc','#fffefa'];

// Local height points up as in the island groves. All root tips return to
// the same footprint even on windswept trees with a very crooked leader.
function rootBed(g,rnd,bark,alpine) {
  ellipse(g,'#23365665',1,0,15,3.5);
  ellipse(g,'#1724349c',0,.2,10,2.6);
  for(const dx of [-13,12,-6,5]) {
    const depth=Math.abs(dx)>8?rnd()*2:-1.5-rnd()*1.4;
    wood(g,[[0,12,.6],[dx*.21,6,2.7],[dx*.41,2+depth*.36,2],
      [dx*.7,.85+depth,.98],[dx,depth,.18]],false,bark);
    // Packed snow around the roots stays when wind strips the canopy.
    const x=dx*.88,y=depth-.45,r=2.6+rnd()*2;
    if(!alpine)continue;
    const lip=[[x-r*1.2,y-.42],[x-r*.47,y-1.3],[x+r*.81,y-.9],[x+r,y],[x-.6,y+1.3]];
    polygon(g,'#6996b4',lip);
    polygon(g,'#c0deed',lip.map(([a,b])=>[a-.5,b+.6]));
    dab(g,x-r*.68,y+.74,r*.86,.83,'#f7ffff');
  }
}

// Build a continuous mantle over adjacent shoots. Gaps and overhanging
// lobes follow the limb instead of making straight stripes across the tree.
function powder(g,ridge,load,lit,drift,shelves) {
  const lip=[],crest=[];
  for(let i=0;i<ridge.length;i++) {
    const [x,y]=ridge[i],edge=!i || i===ridge.length-1;
    const a=edge?.36:.75+drift()*.52;
    const cap=Math.min(121.7,y+load*a);
    if(i) {
      const [u,v]=ridge[i-1];
      const mid=(x+u)*.5,bottom=(y+v)*.5;
      crest.push([mid,(crest.at(-1)[1]+cap)*.5-1.6*drift()]);
      lip.push([mid,bottom-.5]);
    }
    crest.push([x,cap]);
    lip.push([x,y-(edge?.6:1.5+drift()*3.5)]);
  }
  const mantle=(points,color)=>{
    contour(g,points,true,.48);
    g.fillStyle=frost[color];
    g.fill();
  };
  const under=lip.toReversed();
  mantle([...crest,...under.map(([x,y])=>[x,y-1.25])],lit);
  mantle([...crest,...under],lit+1);
  mantle([...crest,...under.map(([x,y])=>[x,y+1.45])],lit+3);
  for(let i=1;i<crest.length;i+=2) {
    const [x,y]=crest[i],[u,v]=lip[i-1];
    dab(g,x-1.5,y-.9,1.6+drift()*2.4,.89,frost[Math.min(5,lit+4)]);
    dab(g,u-1,v+.42,1+drift()*1.6,.84,frost[lit+2]);
    if(load>3.2 && drift()<.115) {
      const h=3.5+drift()*5;
      polygon(g,'#8ec1dacc',[[u-1,v],[u+1,v],[u,v-h]]);
      dab(g,u-.5,v-h*.64,.55,h*.68,'#d5faff');
    }
  }
  // Follow the rounded profile near the outside of the bough. The extra
  // tuft should nest in the existing ridge rather than hover on its crest.
  if(!shelves) return;
  for(const f of [.83,.57]) {
    const j=Math.floor((crest.length-1)*f),[x,y]=crest[j];
    const w=Math.min(4.5,Math.abs(crest.at(-1)[0]-x)+.75);
    const h=y*.5+(crest[j-1][1]+crest[j+1][1])*.25-1.46;
    if(h<111) shelves.push({x,y:h,w,hidden:false});
  }
}

function spray(g,{x,y,reach,rise,side,rear,depth,short},tree) {
  const {rnd,drift,green,snowy,load,pine,hang,shelves}=tree;
  const lit=rear?0:side<0?2:1;
  const n=Math.max(3,Math.ceil(reach/4));
  const ridge=[],fringe=[];
  for(let i=0;i<=n;i++) {
    const t=i/n;
    const u=x+reach*side*t,v=y+rise*t-2.4*Math.sin(t*Math.PI);
    const height=depth*(.54+.51*Math.sin(t*Math.PI));
    ridge.push([u,v+height*(.43+rnd()*.49)]);
    fringe.push([u,v-height*(.6+rnd()*.48)]);
  }
  // Only exposed ledges can hold a detachable mound. Cull earlier snow
  // ridges covered by this higher branch without reading back the canvas.
  for(const shelf of shelves) {
    const t=(shelf.x-x)*side;
    if(shelf.hidden || t< -2 || t>reach+2) continue;
    const i=clamp(Math.round(n*t/reach),0,n);
    if(shelf.y>fringe[i][1]-(hang?3.5:1) && shelf.y<ridge[i][1]+load) shelf.hidden=true;
  }
  polygon(g,green[0],[...ridge,...fringe.toReversed()]);
  // Groups of needles fan out from the twigs. Taller firs have pendulous
  // shoots, while the old pines carry their foliage on upturned shelves.
  for(let i=n;i>=0;i--) {
    const [u,v]=ridge[i];
    const height=v-fringe[i][1],width=2.7+rnd()*1.6;
    const tone=lit+(i===n?1:0);
    ellipse(g,green[0],u,v-height*.53,width,height*.56);
    ellipse(g,green[tone+1],u,v-height*.27,width*.96,height*.46);
    for(let j=0;j<13;j++) {
      const t=rnd(),offset=(rnd()-.5)*width*1.9;
      const a=u+offset,b=v-height*t+1;
      const k=clamp(tone+Math.floor(4.4-4*t+rnd()*1.7)-1,1,6);
      const len=1.25+rnd()*1.8,dy=pine?.5-t:t<.23?.5:-1.12;
      const start=a-(side<0?len:0);
      dab(g,start,b-1.35,len+.5,1.5,green[k-1]);
      dab(g,start+side*.58,b-.52,len,1.18,green[k]);
      dab(g,start+side*1.67,b+dy,len*.71,.83,green[k+1]);
      if(j%3===0) dab(g,a,b-2.1,.89,2.3,green[k-1]);
      if(!pine && t>.84) {
        const tail=hang?2.4+rnd()*3.72:1.55+rnd()*2.3;
        dab(g,a,b-tail,1.53,tail,green[k-1]);
        dab(g,a+side,b-tail-.8,.9,tail+1.12,green[k]);
        if(hang) {
          dab(g,a+side*2,b-tail*.8,.8,1.2,green[k+1]);
          dab(g,a+side,b-tail,.9,1.3,green[k+2]);
        }
      }
    }
  }
  if(snowy && (!rear || drift()>.16)) {
    const start=n>4 && drift()<.46?1:0;
    powder(g,ridge.slice(start),load*(short?.59:.77)+drift()*2.48,lit,drift,!rear && !short && reach>=7?shelves:null);
  }
}

function crown(g,tree) {
  const {rnd,pine,kind,bark}=tree;
  const twin=kind===1,column=kind===2,cedar=kind===3;
  const dir=rnd()<.5?1:-1;
  const lean=dir*(pine?13+rnd()*8:column?rnd()*4:rnd()*10);
  const bend=pine?3.5+rnd()*4.6:cedar?3.6:1.6;
  const shape=pine?[0,-.6,.65,1,-.5,-.3,.61,-.4,0]:[0,.8,.33,-.71,-1,.4,.86,.71,0];
  const height=(cedar?90:column?105:99)+rnd()*9;
  const radius=(pine?6.4:column?4.4:5.2)+rnd()*1.3;
  const stem=shape.map((k,i)=>{
    const t=i/(shape.length-1),jitter=i && t<1?rnd()-.5:0;
    const lift=i && !pine && !cedar?18*(1-t):0;
    return [lean*t+dir*bend*(k+jitter),t*height+jitter*5+lift,.45+radius*(1-t)**1.28];
  });
  const rear=[],front=[];
  function limb([x,y,r],s,back,reach,drop) {
    const length=Math.min(39-s*x,reach*(.79+.38*rnd()));
    const lift=pine?4:cedar?3:1;
    const tip=y+drop,base=Math.min(length*.19,r*.62+.34);
    const crook=[x+length*s*.54,y+drop*.58-lift*.49,base*.57];
    const points=[[x,y-3,.42],[x+s*r*.51,y,base],[x+s*length*.25,y+drop*.25,base*.84],
      crook,[x+s*length*.8,tip-lift,base*.36],[x+s*length,tip,.28]];
    const from=pine?.14+rnd()*.24:cedar?.13:.06;
    const pad={x:x+s*length*from,y:y+drop*from+2,reach:length*(1-from),rise:drop*(1-from),
      side:s,rear:back,depth:(pine?5.6:cedar?5:6.8)+rnd()*2.4};
    (back?rear:front).push({points,pad});
  }
  const spread=.84+rnd()*.27;
  for(let i=pine || cedar?2:1;i<stem.length-1;i++) {
    const t=i/(stem.length-1),side=i%2?dir:-dir;
    const span=(pine?43-17*t:column?25-18*t**2:cedar?45-25*t**1.7:twin?39-30*t:46-41*t)*spread;
    const branch=stem[i];
    const drop=pine?1:cedar?-1:column?-7:-10;
    limb(branch,-side,true,span,(pine?1:-2)+rnd()*9);
    limb(branch,side,false,span,drop+rnd()*8);
    if(!pine || rnd()>.52) limb(branch,-side,false,span*(.53+rnd()*.43),(pine?1:-5)-rnd()*7);
  }
  // A second leader starts partway up the same trunk, turning out to
  // catch open sky. Its upper whorls sit behind the taller crown.
  let fork;
  if(twin) {
    const [x,y,r]=stem[2],offset=17+rnd()*6,h=83+rnd()*9;
    fork=[[x,y-6,r*.27],[x-dir*5,y+3,r*.8],[x-dir*offset*.75,y+9,r*.62],
      [-dir*offset,63,r*.51],[-dir*(offset+3),74,r*.38],[-dir*offset,h,.48]];
    for(let i=2;i<=4;i++) {
      limb(fork[i],-dir,false,31-i*4,-3-rnd()*5);
      limb(fork[i],dir,true,26-i*3,-rnd()*5);
    }
  }
  function drawLimbs(limbs) {
    for(const {points,pad} of limbs) {
      wood(g,points,pad.rear,bark);
      spray(g,pad,tree);
    }
  }
  function top([x,y]) {
    for(const side of [1,-1]) {
      spray(g,{x,y,reach:pine || cedar?11:6,rise:pine || cedar?-1:-5,depth:5,side},tree);
    }
    if(!pine && !cedar) {
      polygon(g,tree.green[2],[[x-4,y-2],[x,y+7],[x+5,y-3],[x,y]]);
      dab(g,x-1.5,y+2,1,3,tree.green[5]);
      if(tree.snowy) powder(g,[[x-2.5,y+2],[x,y+5],[x+2,y+1]],3,2,tree.drift);
    }
  }
  drawLimbs(rear);
  if(fork) wood(g,fork,false,bark);
  wood(g,stem,false,bark);
  rootBed(g,rnd,bark,tree.alpine);
  drawLimbs(front.sort((a,b)=>a.pad.y-b.pad.y));
  // Foreshortened whorls reach towards the viewer. Their snow is lit from
  // above even where the tall hanging fronds conceal the main leader.
  if(!pine && !cedar) {
    for(let i=1;i<=7;i++) {
      if(i%3===0 && rnd()<.6) continue;
      const [x,y]=stem[i],side=rnd()<.42?-dir:dir;
      const reach=(column?15:19)*(1-i*.06)+rnd()*4;
      spray(g,{x:x-side*reach*rnd()*.67,y:y-5+rnd()*7,reach,rise:-1-rnd()*5,
        side,depth:3.1+rnd()*1.9,short:true},tree);
    }
  }
  if(fork) top(fork.at(-1));
  top(stem.at(-1));
}

// Separate powder and branch seeds keep all needles in register as the
// renderer blends between snow cover levels during a gust.
export function coniferArt(seed,snowy,sceneryScale,alpine=true) {
  const art=canvas(98*sceneryScale,130*sceneryScale);
  const g=art.getContext('2d');
  g.setTransform(sceneryScale,0,0,-sceneryScale,49*sceneryScale,124*sceneryScale);
  const rnd=randomFrom(Math.imul(seed,seed+7531)),drift=randomFrom(seed*2191+844);
  const kind=seed%5,shelves=[];
  const tree={rnd,drift,alpine,green:foliage[alpine?seed%3:seed%2*2],snowy,pine:kind===0,kind,hang:kind===4,
    bark:kind===0?copper:kind===2?silver:cedarBark,load:5.3+rnd()*1.7,shelves};
  crown(g,tree);
  if(snowy) {
    // Prefer the outermost point of each shelf. Leave space between
    // adjacent mounds so a single gust can dislodge them independently.
    const exposed=[];
    for(const point of shelves) {
      const {x,y,w,hidden}=point;
      if(hidden || exposed.some(a=>Math.abs(a.x-x)<12 && Math.abs(a.y-y)<7)) continue;
      exposed.push({x,y,w});
    }
    const count=Math.min(5,exposed.length);
    art.snowShelves=Array.from({length:count},(_,i)=>exposed[Math.floor((i+.47)*exposed.length/count)]);
  }
  return art;
}
