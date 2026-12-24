import {randomFrom} from '../../engine/pixels.js';
import {field} from '../tong-mon/terrain-field.js';

/* Kiếm Trủng: thung lũng chôn kiếm. Từ cổng nam lên bi lâm, hai điện canh mộ ở tây và đông, Vạn Kiếm Đài ở cực bắc.
   Máy chủ và máy khách dùng chung lưới này để tính chỗ đi được. */
export const mapWidth=4800, mapHeight=3840, cell=8, cols=mapWidth/cell+1, rows=mapHeight/cell+1;
export const spawn=[2400,3496], sealY=1176;
export const altar={x:2400,y:640,rx:470,ry:292};
export const pool={x:3896,y:2656,rx:268,ry:142};
export const ROCK=0, LAND=1, ROAD=2, WATER=3;

export const sites=[
  ['Kiếm Trủng Khẩu',...spawn,430,232],
  ['Đoạn Kiếm Lộ',2400,2848,560,318],
  ['Táng Kiếm Cốc',984,2704,712,408],
  ['Tẩy Kiếm Trì',3840,2704,736,420],
  ['Vạn Kiếm Bi Lâm',2400,2040,770,408],
  ['Tây Kiếm Lư',896,1584,498,322],
  ['Đông Kiếm Mộ',3904,1584,498,322],
  ['Khóa Kiếm Môn',2400,1344,430,208],
  ['Vạn Kiếm Đài',altar.x,altar.y,790,452]
];
// Điểm dẫn đường của Tẩy Kiếm Trì nằm trên đường phía nam hồ, không ở giữa nước.
export const markers=sites.map(([name,x,y])=>({name,x,y:name==='Tẩy Kiếm Trì'?2872:y,kind:'site'}));
export function zoneAt(x,y) {
  let best=Infinity, label;
  for (const [name,u,v] of sites) {
    const d=(x-u)**2+(y-v)**2;
    if (d<best) { best=d; label=name; }
  }
  return label;
}
export const paths=[
  [spawn,[2400,3240],[2352,3050],[2400,2848]],
  [[2400,2848],[2010,2920],[1600,2830],[1330,2780],[984,2704]],
  [[984,2704],[800,2380],[720,2060],[896,1800],[896,1584]],
  [[896,1584],[1300,1690],[1620,1880],[2000,2010],[2400,2040]],
  [[2400,2848],[2800,2930],[3200,2860],[3500,2850],[3840,2872]],
  [[3840,2872],[4230,2760],[4180,2420],[4060,2100],[3904,1800],[3904,1584]],
  [[3904,1584],[3490,1690],[3180,1880],[2800,2010],[2400,2040]],
  [[2400,2848],[2440,2540],[2370,2280],[2400,2040]],
  [[2400,2040],[2400,1700],[2400,1344],[2400,1000],[altar.x,altar.y]]
];

const at=(x,y)=>Math.round(y/cell)*cols+Math.round(x/cell);
let cache;
/* margin: số điểm ảnh tới mép vách, dương là trong thung lũng. road: tới tim đường. */
export function landscape() {
  if (cache) return cache;
  const size=cols*rows, margin=new Float32Array(size), road=new Float32Array(size), shore=new Float32Array(size), solid=new Uint8Array(size);
  // Chỉ dò quanh từng đoạn đường, ngoài tầm đó coi như xa đường.
  const reach=190;
  road.fill(900);
  for (const path of paths) for (let i=1;i<path.length;i++) {
    const [ax,ay]=path[i-1], dx=path[i][0]-ax, dy=path[i][1]-ay, length=dx*dx+dy*dy;
    for (let y=Math.floor((Math.min(ay,ay+dy)-reach)/cell)*cell;y<=Math.max(ay,ay+dy)+reach;y+=cell)
      for (let x=Math.floor((Math.min(ax,ax+dx)-reach)/cell)*cell;x<=Math.max(ax,ax+dx)+reach;x+=cell) {
        if (x<0 || y<0 || x>mapWidth || y>mapHeight) continue;
        const u=x+(field(x/120,y/90,816)-.5)*64, v=y+(field(x/110,y/84,817)-.5)*52;
        const t=Math.max(0,Math.min(1,((u-ax)*dx+(v-ay)*dy)/length)), k=at(x,y);
        road[k]=Math.min(road[k],Math.hypot(u-ax-t*dx,(v-ay-t*dy)*1.25));
      }
  }
  for (let j=0,k=0;j<rows;j++) for (let i=0;i<cols;i++,k++) {
    const x=i*cell, y=j*cell;
    let m=-900;
    for (const [,u,v,w,h] of sites) {
      const dx=(x-u)/w, dy=(y-v)/h;
      if (Math.abs(dx)<1.5 && Math.abs(dy)<1.7) m=Math.max(m,(1-Math.hypot(dx,dy))*Math.min(w,h));
    }
    m=Math.max(m,128-road[k]);
    m+=(field(x/190,y/120,811)-.5)*118+(field(x/52,y/38,812)-.5)*40+(field(x/17,y/13,813)-.5)*12;
    // Vòng ngoài luôn là vách, không có lối ra mép bản đồ.
    margin[k]=Math.min(m,x-150,mapWidth-150-x,y-150,mapHeight-120-y);
    shore[k]=(1-Math.hypot((x-pool.x)/pool.rx,(y-pool.y)/pool.ry))*pool.ry+(field(x/41,y/29,815)-.5)*22;
  }
  const props=plant({margin,road,shore,solid});
  // Chỉ giữ phần nối được với cổng vào, để lướt hay tìm mục tiêu không rơi vào ngách kín.
  const queue=new Uint32Array(size), seen=new Uint8Array(size);
  let end=0;
  const visit=k=>{ if (!seen[k] && !solid[k] && margin[k]>=6 && shore[k]<0) { seen[k]=1; queue[end++]=k; } };
  visit(at(...spawn));
  for (let n=0;n<end;n++) { const k=queue[n]; visit(k-1); visit(k+1); visit(k-cols); visit(k+cols); }
  for (let k=0;k<size;k++) solid[k]=seen[k]?0:1;
  return cache={margin,road,shore,solid,props};
}

export function kindAt(x,y) {
  if (!(x>=0 && y>=0 && x<=mapWidth && y<=mapHeight)) return ROCK;
  const {margin,road,shore}=landscape(), k=at(x,y);
  return margin[k]<6?ROCK:shore[k]>=0?WATER:road[k]<50?ROAD:LAND;
}
export function canWalk(x,y,open=true) {
  if (!(x>=0 && y>=0 && x<=mapWidth && y<=mapHeight)) return false;
  if (!open && y<sealY && Math.abs(x-spawn[0])<1010) return false;
  return !landscape().solid[at(x,y)];
}

// Nơi quái đứng. Quái thường đi đôi, chốt có Kiếm Nô canh.
export const camps=[
  [1,2300,3010],[0,2540,2800,1],[2,2080,2790],[3,2720,2960],
  [1,1590,2820],[2,1240,2560,1],[0,900,2890],[1,640,2660],[3,1080,2790,1],[0,790,2360],
  [2,3190,2880],[3,3560,2470,1],[0,4170,2900],[2,4390,2600],[1,3500,2790,1],[3,4170,2300],
  [0,2110,2200],[1,2720,2180,1],[2,2010,1890,1],[3,2820,1900],[0,2400,1760,1],
  [1,1420,1740],[2,3400,1740]
];
export function encounters() {
  const units=[];
  camps.forEach(([type,x,y,guard],pack)=>{
    for (const s of [-1,1]) units.push({rank:'normal',type,x:x+s*46,y:y+s*[14,-18,8][pack%3],pack});
    if (guard) units.push({rank:'elite',type:0,x,y:y-72,pack});
  });
  [[896,1584],[3904,1584]].forEach(([x,y],i)=>units.push({rank:'mini',type:0,x,y,pack:40+i}));
  units.push({rank:'boss',type:0,x:altar.x,y:altar.y,pack:50});
  return units;
}

/* Kiếm, bia, đèn hồn và cổng. solid ghi chân những vật đủ lớn để chắn đường. */
function plant({margin,road,shore,solid}) {
  const rng=randomFrom(77120), props=[], units=encounters();
  const clear=(x,y,r)=>units.every(p=>Math.hypot(p.x-x,(p.y-y)*1.3)>r);
  function block(x,y,rx,ry) {
    for (let v=Math.ceil((y-ry)/cell)*cell;v<=y+ry;v+=cell) for (let u=Math.ceil((x-rx)/cell)*cell;u<=x+rx;u+=cell)
      if (((u-x)/rx)**2+((v-y)/ry)**2<=1) solid[at(u,v)]=1;
  }
  const add=(kind,x,y,size,extra)=>{ const p={kind,x:Math.round(x),y:Math.round(y),size,flip:rng()<.5,variant:Math.floor(rng()*24),...extra}; props.push(p); return p; };
  // Hai cổng kiếm bắt chéo: cổng vào và Khóa Kiếm Môn.
  for (const y of [3330,sealY+16]) {
    add('gate',spawn[0],y,y>2000?1:1.18,{flip:false});
    for (const s of [-1,1]) block(spawn[0]+s*(y>2000?150:178),y-4,34,18);
  }
  for (const [x,y,flip] of [[896,1410,false],[3904,1410,true]]) { add(flip?'tomb':'forge',x,y,1,{flip:false}); block(x,y-26,128,44); }
  // Mười hai cự kiếm quanh Vạn Kiếm Đài.
  for (let i=0;i<12;i++) {
    const a=(i+.5)*Math.PI/6, x=altar.x+Math.cos(a)*(altar.rx+96), y=altar.y+Math.sin(a)*(altar.ry+62);
    if (Math.abs(x-altar.x)<190 && y>altar.y) continue;
    add('great',x,y,1.05+.2*(i%2),{variant:i});
    block(x,y,30,15);
  }
  for (const [x,y] of [[2250,3430],[2550,3430],[2270,2700],[2540,2690],[2216,1980],[2584,1980],[2272,1490],[2528,1490],[2272,1290],[2528,1290],
    [740,1660],[1052,1660],[3748,1660],[4060,1660],[1180,2660],[800,2560],[3620,2620],[4190,2700],[2010,560],[2790,560],[2130,890],[2670,890]]) {
    add('lamp',x,y,1);
    block(x,y,13,8);
  }
  const wide=(x,y,r)=>[[r,0],[-r,0],[0,r*.6],[0,-r*.6]].every(([u,v])=>margin[at(x+u,y+v)]>10);
  const crowded=(x,y,r)=>props.some(p=>Math.abs(p.x-x)<r && Math.abs(p.y-y)<r*.7);
  const dry=(x,y,r)=>shore[at(x,y)]<-r;
  const court=(x,y)=>((x-altar.x)/(altar.rx+36))**2+((y-altar.y)/(altar.ry+30))**2<1;
  function scatter(kind,count,{gap,off,edge=0,guard=96,size,foot}) {
    for (let n=0,tries=0;n<count && tries<count*60;tries++) {
      const x=Math.round(rng()*(mapWidth-400)+200), y=Math.round(rng()*(mapHeight-400)+230), k=at(x,y);
      if (margin[k]<18+edge || road[k]<off || court(x,y) || !dry(x,y,26) || !wide(x,y,foot?foot[0]+14:10) || !clear(x,y,guard) || crowded(x,y,gap)) continue;
      add(kind,x,y,size());
      if (foot) block(x,y,...foot);
      n++;
    }
  }
  scatter('great',26,{gap:230,off:120,guard:140,size:()=>.8+rng()*.5,foot:[28,14]});
  scatter('cairn',26,{gap:190,off:112,guard:140,size:()=>.85+rng()*.4,foot:[50,20]});
  scatter('stele',46,{gap:120,off:84,guard:110,size:()=>.85+rng()*.35,foot:[22,10]});
  scatter('sword',430,{gap:34,off:58,guard:60,size:()=>.75+rng()*.65});
  props.sort((a,b)=>a.y-b.y);
  return props;
}
