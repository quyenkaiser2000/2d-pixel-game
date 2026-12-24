import {graphics} from '../../engine/graphics.js';
import {drawArchitecture} from './architecture.js';
import {relic} from './relics.js';
import {monument} from './monuments.js';
import {onCourt} from './court.js';
import {drawEmberTree,emberCover} from '../xich-diem/ember-tree.js';
import {drawGrove} from '../thien-loi/grove.js';
import {wash} from '../tong-mon/inlay-art.js';

const trees=[
  // The entrance and fire shrine have red maples. Other groves follow the wet
  // eastern bank, the bleached valley and the evergreen forest of inscriptions.
  ['ember',[[2040,3360,194],[2760,3360,224],[2055,3585,160],[2760,3614,156],
    [552,1478,203],[1190,1500,225],[1300,1690,161],[749,1872,159],
    [664,2672,156],[1230,2928,172],[1427,2820,138],[1514,3024,177]]],
  ['pine',[[2190,3140,177],[2597,3138,195],[2012,2705,189],[2690,2734,190],[2760,3002,156],
    [1900,3094,128],[1687,2924,145],[2096,2416,141],[2630,2468,187],
    [2001,2048,204],[2780,1983,187],[2018,2230,155],[2868,2250,169],[1831,1918,140],
    [1560,1952,154],[3076,1878,169],[3141,2053,142],[3223,2740,195],
    [3622,2496,160],[4258,2825,156],[4124,2370,155],[4324,2659,173],
    [2050,1275,213],[2746,1270,197],[2110,1504,151],[2706,1518,146],
    [1750,700,190],[3030,690,202],[1786,414,158],[3050,430,174]]],
  ['maple',[[3596,1490,212],[4212,1475,199],[3508,1615,174],[4166,1810,162],
    [3980,2068,147],[4248,2125,147],[3740,2345,180],[3426,2708,136],
    [2966,2934,171],[3030,2748,171]]],
  ['dead',[[555,2468,185],[806,2495,185],[1343,2730,194],[796,2932,166],[975,2197,169],[507,2140,161],[1630,2720,171]]]
];

// All collision-bearing objects retain their original feet. Replace the tallest
// ones directly in the sight lines with low offerings on the same sockets.
function dress(p){
  if(p.kind==='stele'&&onCourt(p.x,p.y))return {...p,kind:'censer'};
  if(p.kind==='great'&&(p.y>3500||p.x===2655&&p.y===3092))return {...p,kind:'votive'};
  if(p.kind==='cairn'&&p.x<1300&&p.y>2450&&p.y<2850)return {...p,kind:'votive'};
  if(p.kind==='sword'){
    if(onCourt(p.x,p.y,50)||Math.abs(p.x-3896)<210&&p.y>2430&&p.y<2550)return;
    if(p.x>1400&&p.variant%3!==0)return;
  }
  return {...p};
}
export function stage(props){
  const out=props.map(dress).filter(Boolean);
  for(const [kind,plants] of trees){
    plants.forEach(([x,y,w],i)=>out.push({kind,x,y,w,planY:y,size:w,variant:i%3,flip:!!(i%2)}));
  }
  for(const d of [-1,1]){
    const place=(kind,x,y,scale=1,variant=0)=>out.push({kind,x:2400+d*x,y,scale,flip:d>0,variant});
    place('guardian',218,3392,.86);
    place('split',231,2811,.82);
    place('tablet',108,1915,1.05,d<0?3:1);
    place('tablet',244,1930,.94,d<0?0:2);
    place('cord',176,1931);
    place('tablet',246,2120,.75,d<0?1:3);
    place('tablet',318,1880,.8,d<0?2:0);
    place('tablet',375,2068,.62,d<0?3:2);
  }
  for(const [x,y,label] of [[2238,2959,'← Táng Kiếm Cốc'],[2562,2959,'Tẩy Kiếm Trì →'],
    [2245,2190,'← Tây Kiếm Lư'],[2555,2190,'Đông Kiếm Mộ →']])
    out.push({kind:'marker',x,y,label});
  return out.sort((a,b)=>a.y-b.y);
}

const sizes={ember:[340,262],gate:[550,286],tomb:[490,302],forge:[490,314],great:[124,218],
  sword:[52,80],lamp:[52,88],cairn:[204,146],stele:[66,84],tablet:[91,166],marker:[170,77],
  split:[120,186],censer:[62,125],votive:[168,127],cord:[176,152],guardian:[157,179]};
export const frameOf=p=>sizes[p.kind]??[p.w*1.3,p.w*1.2];
const scale=p=>p.kind==='gate'?p.size:p.scale??1;
const architecture=new Set(['gate','forge','tomb']);
const ancient=new Set(['stele','lamp','sword','cairn','great']);

export function covers(p,x,y) {
  if(p.kind==='sword'||p.kind==='lamp'||p.kind==='cord')return false;
  if(p.kind==='ember')return emberCover(p,x,y)>0;
  const [w,h]=frameOf(p), depth=(p.y-y)/scale(p);
  if(depth<=2||depth>(p.kind==='censer'?52:h-14))return false;
  const dx=Math.abs(x-p.x)/scale(p);
  if(p.kind==='split')return dx<30&&depth<(p.flip?154:90);
  if(p.kind==='gate')return dx<w/2+10&&(dx>112||depth>138);
  return dx<w/2+6;
}

export function drawProp(g,p,time,{cover=0,charge=0,reduced=false}={}){
  const [w]=frameOf(p),k=p.kind;
  g.save();
  if(cover)g.globalAlpha=1-.76*cover;
  if(p.w&&k!=='ember'){
    drawGrove(g,p,time,reduced);
    g.restore();return;
  }
  g.translate(p.x,p.y);
  g.scale(scale(p),scale(p));
  if(p.flip)g.scale(-1,1);
  if(architecture.has(k))drawArchitecture(g,p,time,reduced);
  else if(k==='ember')drawEmberTree(g,p,time,reduced);
  else{
    if(graphics.shadows&&k!=='cord'){
      const radius=k==='sword'?12:k==='marker'?21:w*.65;
      wash(g,3,3,radius,Math.min(25,radius*.34),'#040820ca');
    }
    if(ancient.has(k))relic(g,k,p.variant);
    else monument(g,p,time,reduced);
    if(graphics.light&&(k==='great'||k==='lamp')){
      const beat=1+.14*Math.sin(time*3+p.x)+.07*Math.sin(time*7+p.y);
      g.globalCompositeOperation='lighter';
      if(k==='lamp')wash(g,0,-54,43*beat,47*beat,'#59e9da77');
      else{
        wash(g,9,-155,34*beat,35*beat,'#52bfce3b');
        if(charge){
          g.globalAlpha*=charge*beat*.56;
          wash(g,6,-94,38,142,'#4dfde0a9');
        }
      }
    }
  }
  g.restore();
}
