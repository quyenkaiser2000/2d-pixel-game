import {plantGardens} from './gardens.js';
import {arena,sockets,apronDistance,isArena} from './arena-plan.js';
import {bell,remnants,ruin,isRuin,pool} from './eastern-plan.js';
import {field} from '../tong-mon/terrain-field.js';
import {buildBridge,bridgeOffset,fitBridgeToBanks} from '../tong-mon/bridges.js';
import {pathPoint} from './road-plan.js';
import {bridgeIndex,onRail,walkDeck} from './bridge-contact.js';
export {railOffset} from './bridge-contact.js';

export const mapWidth=8400,mapHeight=6400,cell=8,cols=mapWidth/cell,rows=mapHeight/cell;
export const VOID=0,LAND=1,ROAD=2,POOL=3,DECK=4;
export const spawn=[4200,5864],sealY=1576;
// Half extents on the ground. The two receding sides are foreshortened by half.
export const guardianBase={width:55,depth:36,cut:18};
// Anchor of each island, then principal radii. Two halls share a progression step.
export const sites=[
  ['Thiên Môn Khẩu',...spawn,604,367],
  ['Cổ Điện Phế Tích',4200,4736,958,563],
  ['Đoạn Vân Nhai',1760,4440,1050,568],
  [ruin.name,ruin.x,ruin.y,933,550],
  ['Lôi Kích Thạch Lâm',1280,2960,867,760],
  [pool.name,6904,2976,1000,712],
  ['Vạn Lôi Đài',4200,3168,920,740],
  ['Tây Lôi Điện',2096,1480,815,528],
  ['Đông Lôi Điện',6296,1480,791,519],
  ['Thiên Lôi Môn',4200,1744,698,432],
  [arena.name,arena.x,arena.y,891,525]
];
export const markers=sites.map(([name,x,y])=>({name,x,y,kind:'site'}));
export function zoneAt(x,y){
  let d=Infinity,label;
  for(const [name,u,v] of sites){
    const r=(u-x)**2+(v-y)**2;
    if(r<d){d=r;label=name;}
  }
  return label;
}
export const courts=[[4200,5864,263,208],[4200,4736,350,182],[ruin.x,ruin.y,ruin.w,ruin.h],
  [4200,3168,471,284],[2096,1480,366,209],[6296,1480,365,210],[4200,1688,288,190],
  [arena.x,arena.y,arena.w,arena.h]];
const routes=[
  [0,1,0],[1,2,-270],[1,3,182],[2,4,-250],[3,5,218],
  [4,7,-178],[5,8,205],[7,9,170],[8,9,-139],[9,10,0],
  [2,6,165],[3,6,-153],[4,6,148],[5,6,-120],[1,6,0],[6,9,0]
];
const index=(x,y)=>Math.round(y/cell)*cols+Math.round(x/cell);
export function railPosts({start,end}){
  const n=Math.max(2,Math.ceil((end-start)/94));
  return Array.from({length:n+1},(_,i)=>start+(end-start)*i/n);
}
// No dash destination may end up in a disconnected sliver of rock.
function retainPaths(grid,solid,margin){
  const queue=new Uint32Array(grid.length);
  let end=0;
  function visit(i){
    if(!solid[i]&&(grid[i]===LAND||grid[i]===ROAD||grid[i]===DECK)){
      solid[i]=2;
      queue[end++]=i;
    }
  }
  visit(index(...spawn));
  for(let n=0;n<end;n++){
    const i=queue[n];
    if(i%cols)visit(i-1);
    if(i%cols!==cols-1)visit(i+1);
    if(i>=cols)visit(i-cols);
    if(i<grid.length-cols)visit(i+cols);
  }
  for(let i=0;i<solid.length;i++){
    // A detached fleck of soil would seed an entire hanging wall. Keep
    // planted and built ground (solid=1), only discard unreachable soil.
    if(solid[i]===0&&grid[i]===LAND){
      margin[i]=-1;
      grid[i]=VOID;
    }
    solid[i]=solid[i]===2?0:1;
  }
}
let cache;
export function landscape(){
  if(cache)return cache;
  const grid=new Uint8Array(cols*rows),solid=new Uint8Array(grid.length),margin=new Int16Array(grid.length).fill(-900);
  const inside=(x,y)=>x>=0&&x<mapWidth-4&&y>=0&&y<mapHeight-4;
  const at=(x,y)=>inside(x,y)?grid[index(x,y)]:VOID;
  const bank=(x,y)=>inside(x,y)?margin[index(x,y)]:-900;
  function oval(x,y,w,h,fn){
    for(let v=Math.max(0,Math.ceil((y-h)/8)*8);v<=y+h&&v<mapHeight;v+=8)
      for(let u=Math.max(0,Math.ceil((x-w)/8)*8);u<=x+w&&u<mapWidth;u+=8){
        const d=((u-x)/w)**2+((v-y)/h)**2;
        if(d<=1)fn(index(u,v),d,u,v);
      }
  }
  // Overlapping shoulders break up the silhouette without changing the route anchors.
  const shoulders=[[1152,4632,664,332],[2240,4184,657,312],[3592,4880,580,328],
    [7008,4784,736,316],[768,3240,544,377],[1472,2472,620,441],
    [7432,2664,651,431],[6792,3416,780,376],[3656,3024,590,387],
    [2400,1248,720,390],[6848,1408,532,286],[4784,688,480,312]];
  for(const [x,y,w,h] of [...sites.map(s=>s.slice(1)),...shoulders]){
    oval(x,y,w+194,h+194,(k,d,u,v)=>{
      const edge=(1-Math.hypot((u-x)/w,(v-y)/h))*Math.min(w,h);
      const rough=(field(u/224,v/134,265)-.5)*165+(field(u/68,v/48,48)-.5)*53+(field(u/17,v/14,2)-.5)*15;
      margin[k]=Math.max(margin[k],Math.round(edge+rough));
      if(margin[k]>=0)grid[k]=LAND;
    });
  }
  // Continuous rock beneath all eight facets. Keep the southern bridge
  // landing fixed and leave an irregular ledge beyond the last tread.
  for(let v=0;v<=arena.y+arena.h+200;v+=cell){
    for(let u=arena.x-896;u<=arena.x+896;u+=cell){
      const dx=u-arena.x,dy=v-arena.y;
      const edge=apronDistance(dx,dy);
      if(edge>188)continue;
      const shelter=Math.min(1,Math.abs(dx)/260);
      const rough=(field(u/127,v/83,517)-.5)*86+(field(u/31,v/25,49)-.5)*22;
      const base=arena.run+36+(dy>0?shelter:1)*(31+rough);
      const k=index(u,v);
      margin[k]=Math.max(margin[k],Math.round(base-edge));
      if(margin[k]>=0)grid[k]=LAND;
    }
  }
  // Remove isolated slivers that would otherwise project into detached cliffs.
  const raw=margin.slice();
  for(let k=cols+1;k<margin.length-cols-1;k++){
    if(Math.abs(raw[k])>56)continue;
    margin[k]=Math.round((raw[k]*4+raw[k-1]+raw[k+1]+raw[k-cols]+raw[k+cols])/8);
    grid[k]=margin[k]>=0?LAND:VOID;
  }
  // The pool has an outlet over the southern lip and a dry bank to the west.
  // The paired sockets of the eastern court are recessed within its rim.
  for(const [x,y,w,h] of [[pool.x,pool.y,pool.rx,pool.ry],[7376,3264,154,198],[7384,3464,65,300],[6072,1320,70,26],[6520,1320,70,26]]){
    oval(x,y,w,h,(k,d,u,v)=>{if(grid[k]&&d<.94+.06*Math.sin(u/27+v/18))grid[k]=POOL;});
  }
  const bridges=[],paths=[];
  for(const [from,to,bow] of routes){
    const [,x,y]=from===3&&to===5?['',6880,4584]:sites[from],[,a,b]=sites[to],dx=a-x,dy=b-y,len=Math.hypot(dx,dy);
    const bend=[.33,.67].map(f=>[x+dx*f-bow*dy/len,y+dy*f+bow*dx/len]);
    // Compress the transverse axis of an east-west deck toward the road
    // pitch, retaining enough room for two feet beside the balusters.
    const width=bow?Math.round(110-20*(dx/len)**2):136;
    const bridge=fitBridgeToBanks(buildBridge({points:[[x,y],[a,b]],bend,width,id:'west',entries:['sword','sword']}),bank);
    bridge.chained=from===2||to===2;
    bridges.push(bridge);
    paths.push(bridge.stations.map(pathPoint));
    for(let i=0;i<=bridge.length;i+=4){
      const [u,v]=pathPoint(bridge.along(i));
      oval(u,v,62,56,k=>{if(grid[k]===LAND)grid[k]=ROAD;});
    }
    for(let i=bridge.start-6;i<bridge.end+6;i+=3)
      for(let j=7-bridge.width/2;j<=bridge.width/2-7;j+=3)grid[index(...bridgeOffset(bridge.along(i),j))]=DECK;
  }
  const props=[];
  function add(kind,x,y,w,r=0,flip=false,text){
    const prop={kind,x,y,w,flip,text};
    props.push(prop);
    if(r)oval(x,y,r,Math.max(10,r*.34),k=>solid[k]=1);
    return prop;
  }
  for(const [x,y,w,kind] of [[4200,5680,305,'gate'],[4200,sealY,387,'seal']]){
    add(kind,x,y,w);
    for(const s of [-1,1]){
      oval(x+s*w*.29,y-9,w*.13,22,k=>solid[k]=1);
      // Seat the entire plinth inside the chamfered court, clear of the
      // gate columns. Only the masonry at foot level obstructs a walker.
      const inner=kind==='seal',u=x+s*(inner?224:192),v=y+(inner?48:64);
      const {width,depth,cut}=guardianBase;
      props.push({kind:'qilin',x:u,y:v,w:width*2,flip:s>0,inner});
      for(let dy=-Math.floor(depth/(2*cell))*cell;dy<=depth/2;dy+=cell){
        const reach=width-Math.max(0,Math.abs(dy)*2-depth+cut);
        const n=Math.round(reach/cell),middle=index(u,v+dy);
        solid.fill(1,middle-n,middle+n+1);
      }
    }
  }
  add('bell',bell.x,bell.y,bell.rx*2);
  oval(bell.x,bell.y,bell.rx,bell.ry,k=>solid[k]=1);
  remnants.forEach(([dx,dy],i)=>{
    const x=ruin.x+dx,y=ruin.y+dy;
    add('remnant',x,y,64).fragment=i;
    oval(x,y,32,15,k=>solid[k]=1);
  });
  add('drum',2096,1376,286,134);
  add('tower',6296,1376,211,89);
  sockets.forEach(([dx,dy],socket)=>{
    const x=arena.x+dx,y=arena.y+dy;
    add('receiver',x,y,132).socket=socket;
    // Chamfered stoneCourse footprint, 132 by 62 with half-pitch cuts.
    for(let v=Math.ceil((y-31)/cell)*cell;v<=y+31;v+=cell){
      const reach=66-Math.max(0,2*Math.abs(y-v)-31);
      for(let u=Math.ceil((x-reach)/cell)*cell;u<=x+reach;u+=cell)solid[index(u,v)]=1;
    }
  });
  add('orb',4200,3168,222);
  for(let i=0;i<8;i++){
    const a=(i+.5)*Math.PI/4;
    add('pillar',Math.round(4200+420*Math.cos(a)),Math.round(3168+253*Math.sin(a)),80,30).spire=i;
  }
  for(const s of [-1,1]){
    add('ruin',4200+s*205,4624,256,118,s>0);
    add('hammer',2096+s*233,1440,144,58,s>0);
    add('spear',6296+s*233,1440,149,55,s>0);
    for(const [x,y,d] of [[4200,4872,308],[4200,1808,224]])
      add('pillar',x+s*d,y,80,31);
    for(const [x,y,w,h] of courts)if(!isArena(x,y)&&!isRuin(x,y)&&y!==3168)add('lamp',x+s*w*.59,y+h*.75,48,12);
  }
  plantGardens(add);
  for(const [x,y,text] of [[3864,5616,'Cổ Điện ↑'],[3976,4992,'← Đoạn Vân Nhai'],[4424,4992,'Lôi Chung →'],
    [1904,4632,'Thạch Lâm ↑'],[6744,4832,'Lôi Trì ↑'],[4064,1944,'Lôi Long ↑']])add('sign',x,y,116,9,false,text);
  retainPaths(grid,solid,margin);
  props.sort((a,b)=>a.y-b.y);
  return cache={at,bank,grid,solid,props,paths,bridges,bridgeAt:bridgeIndex(bridges)};
}
export function canWalk(x,y,open=true){
  if(!open&&y<sealY&&Math.abs(x-4200)<1050)return false;
  const {at,solid,bridgeAt}=landscape(),k=at(x,y);
  if((k!==ROAD&&k!==LAND&&k!==DECK)||solid[index(x,y)])return false;
  const b=bridgeAt(x,y);
  return !b||!onRail(b,x,y);
}
export function resolveStep(x,y,dx,dy,walk){
  const b=landscape().bridgeAt(x,y);
  if(b)return walkDeck(b,x,y,dx,dy,walk);
}

// Fixed flanks at the forks and courtyards, then four pairs on the lake.
const camps=[
  [2,4192,4912],
  [2,3744,4768,1],
  [1,4664,4760],
  [2,4088,4320,1],
  [1,2432,4616],
  [1,1736,4512,1],
  [1,1600,4152],
  [1,2120,4264],
  [2,6224,4608],
  [2,6560,4680,1],
  [2,6960,4560],
  [2,6840,4376],
  [3,1304,3424],
  [3,1304,3008,1],
  [3,1744,3008],
  [3,1384,2432],
  [2,6336,3024],
  [1,6848,3232,1],
  [1,6824,2520],
  [3,3656,3168,1],
  [2,4768,3152,1],
  [3,4200,3368],
  [3,4200,2904],
  [1,2512,1632,1],
  [2,5824,1624],
  [3,4200,2016,1],
];
const lake=[[7600,3032],[7528,3240],[7304,3400],[7080,3232],
  [7000,3032],[7096,2840],[7304,2752],[7520,2832]];
export function encounters(){
  const units=[];
  camps.forEach(([type,x,y,guard],pack)=>{
    for(const s of [-1,1])units.push({rank:'normal',type,x:x+s*80,y:y+s*8,pack});
    if(guard)units.push({rank:'elite',type:0,x,y:y-88,pack});
  });
  lake.forEach(([x,y],i)=>units.push({rank:'normal',type:0,x,y,pack:camps.length+Math.floor(i/2)}));
  for(const [i,x] of [2096,6296].entries())units.push({rank:'mini',type:0,x,y:1544,pack:30+i});
  units.push({rank:'boss',type:0,x:arena.x,y:arena.y,pack:32});
  return units;
}
export const waterAt=(x,y)=>landscape().at(x,y)===POOL;
export function shorePoint(x,y){
  if(canWalk(x,y))return {x,y};
  for(let r=8;r<=56;r+=4)for(let i=0;i<16;i++){
    const a=i*Math.PI/8,u=cell*Math.round((x+r*Math.cos(a))/cell),v=cell*Math.round((y+r*Math.sin(a))/cell);
    if(canWalk(u,v)&&canWalk(u+4*Math.cos(a),v+4*Math.sin(a)))return {x:u,y:v};
  }
}
export function swimRules(skin,home,walk){
  if(skin!=='loi-ngu')return;
  const bank=shorePoint(home.x,home.y);
  const horizontal=Math.abs(bank.x-home.x)<Math.abs(bank.y-home.y);
  const patrol={x:home.x+(horizontal?14:0),y:home.y+(horizontal?0:14)};
  const clear=(x,y)=>walk(x,y)||waterAt(x,y);
  const move=(x,y)=>Math.hypot(x-home.x,y-home.y)<=16&&waterAt(x,y)&&
    waterAt(x-10,y)&&waterAt(x+10,y)&&waterAt(x,y-10)&&waterAt(x,y+10)&&!!shorePoint(x,y);
  return {move,clear,patrol,waterAt};
}
