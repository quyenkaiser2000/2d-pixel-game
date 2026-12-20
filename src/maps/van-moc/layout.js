import {fixtures} from './landmarks.js';
import {randomFrom} from '../../engine/pixels.js';

export const mapWidth=7200,mapHeight=5400,spawn=[3600,4840];
export const bossSeat=[1580,850],den=[5570,4140];
export const sites=[
  ['Cửa Rừng',...spawn],['Rừng Trúc',1470,4000],['Hồ Linh Tuyền',970,2850],
  ['Hang Nhện',...den],['Đầm Lầy',6200,2850],['Rừng Độc',4770,1020],
  ['Cổ Thụ Ngàn Năm',...bossSeat]
];
export const markers=sites.map(([name,x,y])=>({name,x,y,kind:'site'}));
export function zoneAt(x,y){
  let min=Infinity,name;
  for(const [title,u,v] of sites){
    const d=(x-u)**2+(y-v)**2;
    if(d<min){min=d;name=title;}
  }
  return name;
}

// The two approaches to the grove share the same server-owned seal.
export const sealed=(x,y)=>x<2400 && y<1420;
export const gates=[[1580,1420,400,0],[2400,855,0,420]];
export const bridges=[[3420,3070,440,132],[5400,1930,344,132],[2550,4460,328,132]];
export const paths=[
  [spawn,[3600,4680],[3240,4560],[2750,4460],[2340,4460],[1900,4380],[1470,4000],[1050,3800],[760,3340],[810,2910],[910,2450],[1030,2010],[1580,1630],bossSeat],
  [[760,3340],[1360,3330],[1970,3160],[2360,2760],[2250,2130],[1930,1780],[1580,1630]],
  [[3600,4680],[3970,4660],[4540,4750],[4930,4430],den,[6110,3930],[6420,3470],[6160,3000],[6440,2610],[6130,2200],[5810,1930],[5130,1930],[4780,1540],[4770,1020]],
  [[4930,4430],[4770,3940],[5060,3400],[5470,3200],[5320,2660],[5730,2310],[5810,1930]],
  [[5470,3200],[6160,3000]],[[5730,2310],[6130,2200]],
  [[4770,1020],[4200,830],[3640,1240],[3080,1060],[2750,855],bossSeat],
  [[1970,3160],[2580,3350],[3010,3070],[3840,3070],[4380,3290],[5060,3400]]
];
const camps=[
  [0,3140,4530],[0,1970,4380],[0,1440,3940],[1,770,3300],
  [2,846,2710],[2,1090,1970],[1,2230,2110],[2,2320,2800],
  [1,2820,3190],[1,4060,3140],[0,4480,4710],[0,4960,4380],
  [0,6100,3930],[1,6360,3470],[1,6150,2990],[2,6370,2570],
  [1,5750,2080],[2,5330,2700],[1,5020,3390],[0,4790,3900],
  [0,4820,1610],[0,4640,970],[0,3870,1090],[1,2860,930]
];
export function encounters(){
  const slots=[];
  const add=(rank,type,x,y,pack)=>slots.push({rank,type,x,y,pack});
  camps.forEach(([type,x,y],i)=>{
    const a=i*2.4,dx=Math.round(72*Math.cos(a)),dy=Math.round(72*Math.sin(a));
    add('normal',type,x+dx,y+dy,i);
    if(i%3!==1)add('normal',type,x-dx,y-dy,i);
    if([2,5,8,13,18,22].includes(i))add('elite',0,x,y,i);
  });
  add('mini',0,...den,24);
  add('boss',0,...bossSeat,25);
  return slots;
}

// Eight-unit terrain cells are shared by pathfinding, combat, camera tiles and the overview.
export const cell=8,cols=mapWidth/cell,rows=mapHeight/cell;
export const FOREST=0,GRASS=1,PATH=2,WATER=3,DECK=4;
const index=(x,y)=>Math.round(y/cell)*cols+Math.round(x/cell);
let terrain;
export function landscape(){
  if(terrain)return terrain;
  const grid=new Uint8Array(cols*rows),solid=new Uint8Array(grid.length);
  const rng=randomFrom(8781),props=[];
  function oval(x,y,w,h,kind,rough=0){
    for(let j=Math.max(0,Math.floor((y-h*1.3)/cell));j<=Math.min(rows-1,(y+h*1.3)/cell);j++)
      for(let i=Math.max(0,Math.floor((x-w*1.3)/cell));i<=Math.min(cols-1,(x+w*1.3)/cell);i++){
        const u=(i*cell-x)/w,v=(j*cell-y)/h;
        const r=u*u+v*v;
        if(r<.65 || r<1.4 && r<1+rough*(Math.sin(i*.27+j*.13)+Math.sin(j*.33-i*.08)+Math.cos(i*.75+j*.65)*.32))grid[j*cols+i]=kind;
      }
  }
  function trail(points,w,kind){
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i-1],dx=points[i][0]-x,dy=points[i][1]-y;
      const n=Math.ceil(Math.hypot(dx,dy)/36);
      const [ax,ay]=points[i-2]??[x,y],[bx,by]=points[i+1]??points[i];
      // Keep timber decks and the two seal crossings straight.
      const straight=kind===WATER || bridges.some(([u,v])=>Math.min(Math.abs(y-v),Math.abs(y+dy-v))<85 &&
        Math.abs(x+dx/2-u)<540) || y<1500 && x<2800 || x===1580 && dx===0;
      function bend(t,d,a,b){
        return straight?0:t*(1-t)*((1-t)*(a-d)-t*(b-d))*.42;
      }
      for(let k=0;k<=n;k++){
        const t=k/n,r=w*(.94+.11*Math.sin((x+dx*t+y+dy*t)*.018));
        oval(x+dx*t+bend(t,dx,x-ax,bx-x-dx),y+dy*t+bend(t,dy,y-ay,by-y-dy),r,r,kind,.095);
      }
    }
  }
  for(const path of paths)trail(path,180,GRASS);
  for(const [,x,y] of camps)oval(x,y,325,265,GRASS,.105);
  for(const [x,y,w,h] of [[1580,850,580,480],[5570,4130,480,340],[3600,4810,440,300],[1540,2590,1010,925],[5900,2770,850,922],[4530,1070,520,400]])oval(x,y,w,h,GRASS,.09);
  for(const path of paths)trail(path,62,PATH);
  oval(1580,865,245,194,PATH,.115);
  for(const [x,y,w,h] of [[1560,2590,512,455],[5920,2700,246,244],[5630,3650,310,230],[2700,2450,196,334],[4320,1410,155,165]])oval(x,y,w,h,WATER,.064);
  for(const [x,y,w,h] of bridges){
    trail([[x+60,y-720],[x-28,y-355],[x,y],[x-24,y+260],[x+96,y+610]],(w-100)/2,WATER);
    for(let j=-h/2;j<h/2;j+=cell)for(let i=-w/2;i<w/2;i+=cell)grid[index(x+i,y+j)]=DECK;
  }
  const at=(x,y)=>x>=0&&x<mapWidth-4&&y>=0&&y<mapHeight-4?grid[index(x,y)]:FOREST;
  function prop(kind,x,y,size,block=0){
    props.push({kind,x,y,size,variant:Math.floor(rng()*5)});
    if(block)for(let j=-block;j<=block;j+=4)for(let i=-block;i<=block;i+=4)
      if(i*i+4*j*j<=block*block)solid[index(x+i,y+j)]=1;
  }
  prop('tree',1420,735,224,73);
  for(const item of fixtures){
    prop(item.kind,item.x,item.y,item.size,item.kind==='sign'?5:10);
    Object.assign(props.at(-1),item);
  }
  for(const [x,y] of [[1160,680],[1810,640],[2010,815],[1260,980],[1830,1050]])
    prop('cap',x,y,52);
  for(const [x,y,h] of [[1270,813,75],[1305,827,48],[1860,801,56],[1900,795,76],[1810,1058,44],[1280,1000,65],[1317,1009,42],[5625,4020,84],[5530,4060,51]])prop('rock',x,y,h,16);
  prop('cave',5390,4110,218,98);
  for(const [x,y] of [[5280,4120],[5300,4140],[5460,4110],[5490,4090],[5720,4075],[5700,4100]])prop('cap',x,y,35+rng()*22);
  for(const [x,y] of [[1250,3890],[1310,3830],[1680,3860],[1730,3890],[1830,4100],[1170,4000],[1430,4220],[2090,4250],[2310,4630],[1130,3530],[980,3670]]){
    prop('bamboo',x,y,165+rng()*55,25);
    prop('bamboo',x+62,y+15,118+rng()*45,19);
  }
  for(const x of [1440,1515,1595,1670])prop('rock',x,2220,137,56);
  for(const x of [3390,3810])prop('bamboo',x,4910,187,25);
  for(const x of [3450,3750])prop('rock',x,4930,82,24);
  for(let y=72;y<mapHeight;y+=76)for(let x=48;x<mapWidth;x+=83){
    const u=x+Math.floor(rng()*69),v=y+Math.floor(rng()*60);
    if(at(u,v)!==FOREST || v<665 && Math.abs(u-1580)<240)continue;
    const bamboo=u<2810 && v>3490,poison=u>3300 && v<1860;
    const species=poison?['purple','ash','violet','wisteria']:bamboo?['bamboo','jade','bamboo','fern']:['jade','pine','fern','magnolia','jade'];
    const kind=species[Math.floor(rng()*species.length)];
    prop(kind,u,v,Math.round(123+rng()*97));
    // Leave the sight lines to the seal pillars clear without reseeding the forest.
    if((Math.abs(u-1580)<242 && v>1400 && v<1610) ||
       (Math.abs(u-2400)<103 && v>685 && v<1190))props.pop();
  }
  const units=encounters();
  for(let i=0;i<8400;i++){
    const x=Math.floor(rng()*mapWidth),y=Math.floor(rng()*mapHeight);
    if(Math.hypot(x-1580,y-900)<335||Math.hypot(x-3600,y-4840)<294)continue;
    if(at(x,y)!==GRASS || [x-65,x+65].some(u=>at(u,y)===PATH) || at(x,y+65)===PATH || at(x,y-65)===PATH || at(x+40,y)===GRASS && at(x-40,y)===GRASS && at(x,y+40)===GRASS && at(x,y-40)===GRASS)continue;
    if(units.some(s=>Math.hypot(s.x-x,s.y-y)<85) || bridges.some(([u,v,w])=>Math.abs(x-u)<w/2+48&&Math.abs(y-v)<95))continue;
    const mushroom=rng()<(x>3800?.63:.19);
    prop(mushroom?'cap':'rock',x,y,mushroom?21+rng()*24:26+rng()*40,mushroom?0:16);
  }
  props.sort((a,b)=>a.y-b.y);
  terrain={grid,props,at,solid};
  return terrain;
}
export function canWalk(x,y,open=false){
  if(!open && sealed(x,y))return false;
  const {at,solid}=landscape(),k=at(x,y);
  return (k===GRASS || k===PATH || k===DECK) && !solid[index(x,y)];
}
