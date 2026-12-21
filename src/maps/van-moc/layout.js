import {spring,bank,crest,west,east} from './spring.js';
import {fixtures,beds} from './landmarks.js';
import {randomFrom} from '../../engine/pixels.js';

export const mapWidth=7200,mapHeight=5400,spawn=[3600,4840];
export const bossSeat=[1580,850],den=[6680,4440];
export const sites=[
  ['Cửa Rừng',...spawn],['Rừng Trúc',1470,4000],['Hồ Linh Tuyền',970,2850],
  ['Hang Nhện',...den],['Đầm Lầy',6200,2850],['Rừng Độc',4770,1020],
  ['Cổ Thụ Ngàn Năm',...bossSeat]
];
// Keep the lake, the marsh shoals and both approaches to the guardian clear.
const labels={
  'Cổ Thụ Ngàn Năm':{left:true},'Hồ Linh Tuyền':{left:true},
  'Rừng Độc':{left:false},'Đầm Lầy':{left:false},'Hang Nhện':{left:false},
  'Cửa Rừng':{dy:24}
};
export const markers=sites.map(([name,x,y])=>({name,x,y,kind:'site',...labels[name]}));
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
export const bridges=[[1750,1760,190,86],[3420,3070,440,132],[5400,1930,344,132],[2550,4460,328,132]];
export const paths=[
  [spawn,[3600,4680],[3240,4560],[2750,4460],[2340,4460],[1900,4380],[1470,4000],[1050,3800],[760,3340],[810,2910],[912,2450],[1024,2270],[943,2130],[968,2040],[1090,1970],[1060,1870],[1200,1780],[1330,1735],[1480,1760],[1580,1630],[1580,1150]],
  [[760,3340],[1360,3410],[1740,3360],[1970,3160],[2360,2760],[2200,2340],[2280,2190],[2230,2110],[2168,2000],[2200,1900],[2110,1805],[1970,1760],[1870,1760],[1630,1760],[1480,1760]],
  [[3600,4680],[3970,4660],[4540,4750],[4930,4430],[5510,4250],[6020,4250],[6110,3930],[6420,3470],[6160,3000],[6440,2610],[6130,2200],[5810,1930],[5130,1930],[4780,1540],[4770,1020]],
  [[6020,4250],[6180,4470],[6410,4520]],
  [[4930,4430],[4770,3940],[5060,3400],[5470,3200],[5320,2660],[5730,2310],[5810,1930]],
  [[5470,3200],[6160,3000]],[[5730,2310],[5910,2120],[6130,2200]],
  [[4770,1020],[4200,830],[3640,1240],[3080,1060],[2750,855],[1930,855]],
  [[1970,3160],[2580,3350],[3010,3070],[3840,3070],[4380,3290],[5060,3400]]
];
// World-space clearings, independent of the road spline. The third
// coordinate pair, when present, is the guardian behind the two flankers.
export const camps=[
  [0,3060,4280],[0,1970,4660],[0,1510,3650],[1,505,3180],
  [2,1020,2660],[2,1530,3143],[1,2440,2270],[2,2380,3020],
  [1,3020,2770],[1,3860,2770],[0,4330,4450],[0,5060,4690],
  [0,6120,4760],[1,6030,3550],[1,6610,2130],[2,6010,2400],
  [1,5570,1670],[2,5620,2800],[1,5210,3640],[0,4540,4070],
  [0,5080,1420],[0,4850,770],[0,3850,690],[1,2860,1310]
];
export const pools=[
  [6570,1980,206,97],[385,3005,189,110],[2410,3205,139,88],[2860,2575,191,118],
  [3950,2570,220,133],[2800,1480,199,101],[6000,3370,143,87]
];
// Shallow-water homes are explicit so changing a shoreline cannot silently
// move an encounter to a different pool. Preserve pack and spawn ordering.
const shoals={
  4:[[1080,2616]],5:[[1528,3016],[1584,3024]],7:[[2384,3152]],
  15:[[5936,2488],[6016,2520]],17:[[5736,2824],[5712,2728]]
};
export function encounters(){
  const slots=[];
  const add=(rank,type,x,y,pack)=>slots.push({rank,type,x,y,pack});
  camps.forEach(([type,x,y],i)=>{
    const elite=[2,5,8,13,18,22].includes(i);
    const pair=i%3!==1;
    const vertical=[6,17].includes(i);
    const dy=elite?48:0,dx=pair?(vertical?9:76):0;
    const tilt=vertical?73:[18,-27,7,-14,24][i%5];
    if(shoals[i]){
      for(const [u,v] of shoals[i])add('normal',type,u,v,i);
      if(elite)add('elite',0,x+54,y-36,i);
      return;
    }
    // One frog waits in the shallows, its partner stays on the bank.
    const ford=i===3?[408,3112]:i===14?[6528,2080]:null;
    if(ford)add('normal',type,...ford,i);
    else add('normal',type,x-dx,y+dy+(pair?tilt:0),i);
    if(pair)add('normal',type,x+dx,y+dy-tilt,i);
    if(elite)add('elite',0,x,y-55,i);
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
  for(const [x,y,w,h] of [[1580,850,580,480],[...den,465,338],[3600,4810,440,300],[1540,2590,1010,925],[5900,2770,850,922],[4530,1070,520,400]])oval(x,y,w,h,GRASS,.09);
  for(const path of paths)trail(path,62,PATH);

  for(const [x,y,w,h] of [[1560,2590,512,455],[5920,2700,246,244],[5630,3650,310,230],[2700,2450,196,334],[4320,1410,155,165]])oval(x,y,w,h,WATER,.064);
  // The ridge rises behind the lake. Its footprint and the hollow under
  // the old tree form the back walls of the two clearings.
  for(let x=west;x<=east;x+=cell){
    const top=crest(x),foot=bank(x);
    for(let y=Math.floor(top/cell)*cell;y<=foot;y+=cell)grid[index(x,y)]=FOREST;
    // A recessed pool narrows under the falls and opens out to the south.
    if(x>1210&&x<1950)for(let y=foot+cell;y<2500;y+=cell){
      const reach=Math.max(0,Math.abs(x-1540)-240);
      if(y>foot+reach*.52)grid[index(x,y)]=WATER;
    }
  }
  trail(spring,32,WATER);
  oval(1580,630,353,99,FOREST,.055);
  // Close the east spur with a continuous rock face behind the cave.
  oval(den[0]+118,den[1]-322,484,175,FOREST,.06);
  for(const [x,y,w,h] of pools)oval(x,y,w,h,WATER,.105);
  for(const [x,y,w,h] of bridges){
    if(y!==1760)trail([[x+60,y-720],[x-28,y-355],[x,y],[x-24,y+260],[x+96,y+610]],(w-100)/2,WATER);
    for(let j=-h/2;j<h/2;j+=cell)for(let i=-w/2;i<w/2;i+=cell)grid[index(x+i,y+j)]=DECK;
  }
  const at=(x,y)=>x>=0&&x<mapWidth-4&&y>=0&&y<mapHeight-4?grid[index(x,y)]:FOREST;
  function prop(kind,x,y,size,block=0){
    props.push({kind,x,y,size,variant:Math.floor(rng()*5)});
    if(block)for(let j=-block;j<=block;j+=4)for(let i=-block;i<=block;i+=4)
      if(i*i+4*j*j<=block*block)solid[index(x+i,y+j)]=1;
  }
  for(const {x,y,scale,model} of beds){

    const rx=70*scale,ry=30*scale;
    for(let i=-rx;i<=rx;i+=4)for(let j=-ry;j<=ry;j+=4){
      if(rx-Math.abs(i)+2*(ry-Math.abs(j))>25*scale)solid[index(x+i,y+j)]=1;
    }
    prop('bamboo',x,y-9,131);
  }
  for(const item of fixtures){
    prop(item.kind,item.x,item.y,item.size,item.kind==='sign'?5:10);
    Object.assign(props.at(-1),item);
  }
  // Align the lairs to the encounter positions. Keep the front and both
  // approaches open, while the forest closes around the back of each nest.
  const [tx,ty]=bossSeat,[dx,dy]=den;
  prop('grove',tx,ty-166,346,51);
  prop('cave',dx,dy-175,305,111);
  for(const [ox,oy,size] of [[-358,-212,133],[-282,-205,189],[-190,-216,236],[-90,-245,262],
    [52,-240,301],[185,-228,247],[286,-191,226],[382,-148,257],[471,-115,204],
    [390,-35,155],[365,38,125],[345,101,94],[312,147,69]]){
    prop('rock',dx+ox,dy+oy,size,size*.32);
  }
  for(const [kind,x,y,h] of [
    ['pine',1350,647,147],['jade',1740,633,158],['pine',1820,634,190],
    ['jade',1180,748,212],['pine',1220,785,143],['fern',1170,823,109],
    ['jade',1960,737,222],['pine',1920,764,123],
    ['pine',1264,1925,88],['jade',1321,1954,134],['pine',1290,1904,96],
    ['pine',1382,1982,95],['jade',1460,2026,75],
    ['pine',1776,1972,103],['jade',1815,1941,87],['pine',1915,1880,100],
    ['jade',1970,1914,138],['pine',2030,1940,167],
    ['jade',1168,2267,148],['pine',1114,2270,140],['fern',1110,2310,89],
    ['pine',1990,2260,133],['jade',2035,2220,175],['pine',2088,2264,92],
    ['violet',dx-306,dy-153,173],['ash',dx-259,dy-166,151],
    ['violet',dx+283,dy-99,183],['purple',dx+330,dy-80,142],
    ['jade',3290,4890,185],['fern',3340,4910,102],['pine',3910,4890,195],['fern',3860,4910,124]
  ])prop(kind,x,y,h,16);
  for(const [x,y,h] of [[dx-161,dy-111,121],[dx+154,dy-114,99],[dx-214,dy-92,74],
    [dx+205,dy-88,67],[dx-116,dy-79,62]])prop('rock',x,y-68,h,h*.31);
  for(const [x,y,h] of [[dx-156,dy-82,43],[dx-182,dy-76,26],[dx+126,dy-82,48]])prop('cap',x,y-68,h);
  for(const [x,y] of [[1250,3840],[1310,3830],[1680,3860],[1730,3890],[1830,4100],[1170,4000],[1430,4220],[2090,4250],[2310,4630],[1130,3530],[1058,3640]]){
    prop('bamboo',x,y,165+rng()*55,25);
    prop('bamboo',x+62,y+15,118+rng()*45,19);
  }
  // Back each clearing with a small grove, keeping the front open for combat.
  const units=encounters();
  for(const [kind,x,y] of camps){
    const plant=randomFrom(x*393+y);
    const local=x<2400&&y>3400?'bamboo':y<1550&&x>3200?'violet':kind?'fern':'jade';
    const side=plant()<.5?1:-1;
    for(const [ox,oy,tree,h] of [[195,-87,local,159],[254,-68,local,112],
      [151,-66,kind?'pine':null,99],[-196,-97,kind?null:local,134],
      [-155,-67,kind?'fern':'cap',kind?73:41],[218,-42,kind?'fern':'cap',kind?65:32]]){
      const u=x+side*ox,v=y+oy+Math.floor(plant()*25);
      if(!tree||at(u,v)!==GRASS||[[-32,0],[32,0],[0,-34],[0,30]].some(([i,j])=>at(u+i,v+j)!==GRASS))continue;
      if(props.some(p=>Math.hypot(u-p.x,v-p.y)<43)||units.some(m=>Math.hypot(u-m.x,v-m.y)<102))continue;
      prop(tree,u,v,h+Math.floor(plant()*14),tree==='cap'?0:14);
    }
  }
  for(let y=72;y<mapHeight;y+=76)for(let x=48;x<mapWidth;x+=83){
    const u=x+Math.floor(rng()*69),v=y+Math.floor(rng()*60);
    if(bridges.some(([x,y,w])=>Math.abs(u-x)<w/2+86 && v>y && v<y+286))continue;
    if(at(u,v)!==FOREST)continue;
    if(Math.abs(u-1580)<362 && v>596 && v<735 ||
       u>=west-24 && u<=east+24 && v>crest(u)-20 && v<bank(u)+20 ||
       u>dx-405 && v>dy-343 && v<dy+170)continue;
    const bamboo=u<2810 && v>3490,poison=u>3300 && v<1860;
    const species=poison?['purple','ash','violet','wisteria']:bamboo?['bamboo','jade','bamboo','fern']:['jade','pine','fern','magnolia','jade'];
    const kind=species[Math.floor(rng()*species.length)];
    let height=Math.round(93+rng()*105);
    for(let rise=24;rise<height;rise+=10){
      if(at(u,v-rise)===PATH || at(u,v-rise)===WATER || at(u,v-rise)===DECK){
        height=rise-8;break;
      }
    }
    if(height<63 || units.some(s=>Math.abs(s.x-u)<62 && s.y<v && v-s.y<height+22) ||
       fixtures.some(s=>Math.abs(s.x-u)<78 && s.y<v && v-s.y<height+42))continue;
    prop(kind,u,v,height);
    // Keep the path under the crown and the sight lines to the seal pillars
    // clear. Consume the same variant draw to avoid reseeding the forest.
    if((Math.abs(u-tx)<320 && v>ty-328 && v<=596) ||
       (Math.abs(u-1580)<242 && v>1400 && v<1610) ||
       (Math.abs(u-2400)<103 && v>685 && v<1190))props.pop();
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

// Players still collide with the water. Only these two species can fight
// across it, and neither may cross a closed seal, cliff or solid prop.
export function waterAt(x,y){
  return landscape().at(x,y)===WATER && !sealed(x,y);
}
export function shorePoint(x,y){
  if(canWalk(x,y))return {x,y};
  for(let r=8;r<=56;r+=4)for(let i=0;i<16;i++){
    const a=i*Math.PI/8,u=cell*Math.round((x+r*Math.cos(a))/cell),v=cell*Math.round((y+r*Math.sin(a))/cell);
    if(canWalk(u,v)&&canWalk(u+4*Math.cos(a),v+4*Math.sin(a)))return {x:u,y:v};
  }
}
export function swimRules(skin,home,walk){
  const fish=skin==='dang-ngu';
  if(!fish && skin!=='linh-oa')return;
  const clear=(x,y)=>walk(x,y)||waterAt(x,y);
  function move(x,y){
    if(!waterAt(x,y))return !fish&&walk(x,y);
    if(!fish)return [[24,0],[-24,0],[0,24],[0,-24]].some(([u,v])=>walk(x+u,y+v));
    // Keep fish in a short run parallel to their own bank, even when pulled.
    return Math.hypot(x-home.x,y-home.y)<=18 &&
      waterAt(x-16,y)&&waterAt(x+16,y)&&waterAt(x,y-18)&&waterAt(x,y+8);
  }
  const bank=fish?shorePoint(home.x,home.y):null;
  const horizontal=bank&&Math.abs(bank.x-home.x)<Math.abs(bank.y-home.y);
  const patrol=fish?{x:home.x+(horizontal?15:0),y:home.y+(horizontal?0:15)}:null;
  return {move,clear,patrol,waterAt};
}
