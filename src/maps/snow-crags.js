import {clamp,ellipse,pixel,polygon,randomFrom} from '../engine/pixels.js';
import {contour,outline,wash} from './tong-mon/inlay-art.js';
import {shoulder,stoneTones} from './snow-cliff-art.js';
import {dressFoot,footProfile,footSurface} from './snow-cliff-foot.js';
import {icicle} from './snow-landmarks.js';

const line=(g,points,color,width=1)=>outline(g,points,color,width,false);
const mix=([x,y],[u,v],t)=>[x+(u-x)*t,y+(v-y)*t];

// Low, windswept pines on narrow ledges. The leader and shoot positions
// share the ridge's seed. Needle, snow and bark details use a separate
// stream so additional flecks cannot change the next rock's silhouette.
const pineForms=[
  {stem:[0,-1,3,1,7,6,10],arms:[12,-8,10,-6,1],lift:1},
  {stem:[0,2,7,6,11,16,15],arms:[-6,12,-8,9,0],lift:.77},
  {stem:[0,-1,1,-2,2,2,4],arms:[-11,11,-7,6,1],lift:1.1},
  {stem:[0,3,2,8,5,9,7],arms:[11,7,-9,6,-2],lift:.92}
];
const needles=[['#10273a','#1e514e','#488478'],['#10263c','#234764','#54899f'],
  ['#0e2837','#1b4954','#377469']];

function snowBough(g,tufts,tones,detail) {
  // The outer fans droop under the load. Keep a dark fringe below the
  // needles to separate the mantle from the next layer of snow.
  const lip=[],crest=[];
  for(const [x,y,r] of tufts) {
    const h=1.8+detail()*1.7;
    polygon(g,tones[0],[[x-r,y+2.4],[x-r*.61,y-1],[x,y-h],[x+r*.62,y-.67],
      [x+r,y+2.3],[x+r*.43,y+1.7],[x+r*.57,y+3.36],[x,y+2.54],[x-r*.6,y+3.4],[x-r*.4,y+2.2]]);
    ellipse(g,tones[1],x,y+.78,r*.87,1.62);
    for(let j=0;j<4;j++) pixel(g,x+(detail()-.5)*r*1.62,y+.64+detail()*1.3,1,1,tones[2]);
    lip.push([x-r*.31,y-.4],[x+r*.26,y+.15+detail()*.7]);
    crest.push([x-r*.34,y-h],[x+r*.3,y-h+.69*detail()]);
    if(detail()<.11) icicle(g,x-r*.53,y,.48,2.2+detail()*2.7);
  }
  const mantle=[...crest,...lip.reverse()];
  for(const [dy,c] of [[.79,'#709ebc'],[0,'#bedfec'],[-.77,'#ecfbff']]) {
    contour(g,mantle.map(([x,y])=>[x,y+dy]),true,.39);
    g.fillStyle=c;
    g.fill();
  }
  for(const [x,y] of tufts) {
    pixel(g,x-1,y-2.5,1+detail()*1.8,1,'#fffff9');
    pixel(g,x,y-1,1,1,'#d3ebf7');
  }
}

export function cliffPine(g,x,y,size,side,rng) {
  const branches=Array.from({length:5},()=>({
    bend:rng(),shoots:Array.from({length:5},()=>[rng(),rng()])
  }));
  const detail=randomFrom(Math.round(branches[0].bend*2147483647));
  const {stem,arms,lift}=pineForms[Math.floor(detail()*pineForms.length)];
  const tones=needles[Math.floor(detail()*needles.length)];
  const slope=(detail()-.5)*.92;
  const trunk=stem.map((u,i)=>i?[u+slope*i+detail()*2-1,(-5*i+detail()*1.9)*lift]:[0,0]);
  g.save();
  g.translate(x,y);
  g.scale(side*size,size);
  g.lineJoin='round';
  ellipse(g,'#40597773',1,0,6,1.57);
  polygon(g,'#172534',[[-4,.28],trunk[1],[4,.12],[.7,-.27]]);
  for(const [width,color] of [[2.92,'#152334'],[1.29,'#815940']]) {
    contour(g,trunk,false,.28);
    g.lineWidth=width;
    g.strokeStyle=color;
    g.stroke();
  }
  line(g,[mix(trunk[0],trunk[1],.36),trunk[1],mix(trunk[1],trunk[2],.64)],'#d2a978',.63);
  for(const dx of [-3,2]) {
    ellipse(g,'#9fbdd1',dx,.36,1.84,.96);
    ellipse(g,'#ecfaff',dx-.31,-.28,1.56,.7);
  }
  for(const [i,{bend,shoots}] of branches.entries()) {
    const [a,b]=trunk[i+2],tip=i===4;
    const dx=arms[i]*(.75+detail()*.41);
    const u=a+dx,v=b-(tip?1.6:1.3)+bend*3-1.5;
    const elbow=[a+dx*.55,b+detail()*1.86];
    const reach=tip?4.1+detail()*2.1:5.1+detail()*2.72-i*.58;
    if(!tip) {
      line(g,[[a,b],elbow,[u,v]],'#182632',1.98);
      line(g,[elbow,[u-dx*.14,v+1],[u+Math.sign(dx)*reach*.73,v+.52]],'#132531',1.28);
      line(g,[[a,b-.61],[elbow[0],elbow[1]-.78],[u,v-.7]],'#d8f2fb',1);
    }
    const tufts=shoots.map(([rise,r],j)=>{
      const px=u+(j-2)*reach*.46;
      const py=v+rise*1.62+Math.abs(j-2)*(tip?1.5:.68)+(j-2)*(bend-.52)*1.22;
      return [px,py,reach*(.41+r*.21)];
    });
    snowBough(g,tufts,tones,detail);
  }
  g.restore();
}

// Break the ridge into an uneven skyline, overlapping buttresses and
// talus at the foot. Its ground contact follows the same ellipse as movement.
function buttresses(item,rand) {
  const {rx,ry,height}=item,blocks=[];
  const summit=rand()*.6-.3,style=Math.floor(rand()*4),wind=rand()<.5?1:-1;
  const crest=t=>Math.sqrt(Math.max(0,1-t*t));
  const bend=wind*(.08+rand()*.25);
  for(let rank=0;rank<3;rank++) {
    const count=Math.max(3,Math.round(rx/[44,30,20][rank]+rand()*1.9));
    let start=-1;
    for(let i=0;i<count;i++) {
      const end=i===count-1?1:2*(i+1+(rand()-.5)*.67)/count-1;
      const t=(start+end)*.5,k=crest(t);
      const w=Math.min(rx*(1-Math.abs(t))+2,rx*(end-start)*(.63+rand()*.31));
      start=end;
      const peak=1-Math.abs(t-summit)*.38;
      const broken=style===0?.93-.23*Math.sin(4*t+summit):style===1?.63+rand()*.47:
        style===2?.64+Math.abs(t)*.69:1.02-Math.abs(t)*.49;
      const rise=clamp(peak*broken*(.88+rand()*.34),.33,1);
      const y=ry*k*([-.36,.16,.72][rank]+(rand()-.5)*.13);
      const h=height*k*rise*[1,.63,.25][rank]*(rank?.72+rand()*.63:1);
      const d=ry*k*[.42,.35,.27][rank];
      const sharp=rank===0 && (style===3 || i%3===1);
      const cap=sharp?.28+rand()*.22:.47+rand()*.39;
      const lean=w*(bend+(rand()-.5)*.54)*(1-.44*Math.abs(t));
      const tilt=clamp(rand()*.42-.21+bend,-.39,.39)*Math.min(h*.79,w*1.05);
      blocks.push({x:t*rx,y,w,d,h:Math.max(5,h),lean,cap,tilt,rank,seed:Math.floor(rand()*1e8)});
    }
  }
  return blocks.sort((a,b)=>a.rank-b.rank || a.y+a.d-b.y-b.d);
}

// Carry the foot across the notches between the front boulders. The
// top of this narrow band is behind the stone, its bottom touches soil.
function apron(g,rx,edge,colors) {
  const top=[],bottom=[];
  for(let x=-rx;x<=rx;x+=2) {
    const y=edge(x);
    top.push([x,y*.68]);
    bottom.push([x,y]);
  }
  if(bottom.at(-1)[0]!==rx) {
    top.push([rx,0]);
    bottom.push([rx,0]);
  }
  polygon(g,colors[1],[...top,...bottom.toReversed()]);
  for(let i=1;i<top.length;i++) {
    const a=top[i-1],b=top[i],c=bottom[i],d=bottom[i-1];
    const k=Math.floor((Math.sin(a[0]*.23)+1)*1.45);
    polygon(g,colors[k]+'76',[a,b,c,d]);
  }
}

export function cragArt(g,item) {
  const {x,y,rx,ry,height}=item;
  const rand=randomFrom(Math.imul(x+17,y*743+89));
  const colors=stoneTones[Math.floor(rand()*stoneTones.length)];
  const blocks=buttresses(item,rand),tips=[];
  g.lineJoin='round';
  const edge=footProfile(item);
  polygon(g,'#20334eb5',Array.from({length:36},(_,i)=>{
    const a=2*Math.PI*i/36;
    return [rx*Math.cos(a)*.974,ry*Math.sin(a)*(i<18?.88:.43)];
  }));
  // A dark spine joins the separate outcrops, including narrow notches.
  polygon(g,colors[1],[...blocks.filter(b=>!b.rank).sort((a,b)=>a.x-b.x)
    .map(b=>[b.x,b.y-b.h*.54]),[rx*.96,0],[0,ry*.6],[-rx*.96,0]]);
  for(let rank=0;rank<=2;rank++) {
    if(rank===2) apron(g,rx,edge,colors);
    for(const b of blocks) {
      if(b.rank!==rank) continue;
      const local=randomFrom(b.seed);
      if(rank) wash(g,b.x+2,b.y,Math.min(b.w*1.35,rx+27-Math.abs(b.x)),b.d*1.32,'#081e38d8');
      const [u,v]=shoulder(g,b,colors,local,tips,edge);
      if(b.h>38 && b.w>21 && rank!==2) {
        // A thin slab split from the main face still leans against its parent.
        const side=b.lean>0?-1:1;
        const shard={x:b.x+side*b.w*.48,y:b.y+b.d*.46,
          w:b.w*(.24+local()*.26),d:b.d*.58,h:b.h*(.33+local()*.49),
          lean:b.lean*.65,cap:.34+local()*.36,tilt:-side*b.w*.15,rank};
        shoulder(g,shard,colors,local,tips,edge);
      }
      // Pines grow out of the deeper middle terraces. Their root collars
      // are placed on the projected stone surface, not the point of a peak.
      if(rank===1 && b.h>16 && b.w*b.cap>10 && Math.abs(u)<rx-9 && local()<.61) {
        cliffPine(g,u,v,.63+local()*.62,u<0?-1:1,local);
      }
    }
    if(!rank) wash(g,-rx*.09,-height*.44,rx*.98,height*.49,'#8cbcdf6d');
  }
  dressFoot(g,-rx,rx,edge,(u,v)=>footSurface(x+u,y+v),colors,53*x+997*y);
  return tips;
}
