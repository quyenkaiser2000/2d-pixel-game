// The server, minimap and pathfinder use ground coordinates. Render projection is
// monotone along the ascent, including at the two ends of the suspended bridge.
export const iceVeinMapId='dong-bang-mach';
export const mapWidth=5376,mapHeight=9984,cell=12;
export const positionScale=2; // ratio between the playfield and account storage
export const spawn=[2670,9144];
export const temple={x:2670,y:8969},shrineSite={x:889,y:7597};
export const campFire={x:1200,y:4090},tentSites=[{x:1060,y:3930},{x:1745,y:3920}];
export const springs=[{x:2200,y:1954},{x:3140,y:2143}];
export const iceGates={mine:{x:4330,y:5784},bats:{x:3010,y:4664,dx:300,dy:220}};
// The approach is from the east. The north socket sits farther east than
// the south one. Continue the cut into the banks only as far as the posts.
const gate=iceGates.bats;
export const batGatePosts=[-1,1].map(side=>({x:gate.x-side*gate.dx,y:gate.y+side*gate.dy,side}));
export const batGateX=y=>gate.x-gate.dx*Math.max(-1,Math.min(1,(y-gate.y)/gate.dy));
const batMargin=Math.ceil(8*Math.hypot(1,gate.dx/gate.dy));
export const batGateStop=y=>batGateX(y)+batMargin;
export const iceCrystal={x:3610,y:6454},iceCheckpoint={x:1410,y:4114};
export const bridgeInfo={ax:1740,ay:3514,bx:2740,by:2214,halfWidth:150};
const room=(x,y,rx,ry,name)=>({x,y,rx,ry,name});
export const rooms={
  entrance:room(2670,9224,974,484,'Cửa Động'),
  garden:room(1350,7814,1005,665,'Dược Cốc'),
  mine:room(3610,6534,1020,591,'Mỏ Hàn Tinh'),
  bats:room(4170,5074,880,546,'Hang Dơi Hàn Dực'),
  camp:room(1410,4114,956,646,'Bãi Nghỉ'),
  bridge:room(2240,2864,150,820,'Huyền Băng Kiều'),
  lake:room(3080,1344,1280,742,'Hồ Lõi'),
  vault:room(3080,424,470,237,'Thạch Thất')
};
const roomList=Object.values(rooms);
export const landmarks=roomList.slice(0,7).map(({name,x,y})=>({type:'cave',name,x,y}));
const clamp=t=>Math.min(1,Math.max(0,t));
const smooth=t=>t*t*(3-2*t);
const ramps=[[2194,3544,140],[4274,4844,42],[5504,6144,48],[6764,7474,64],[8244,8934,66]];
export function elevation(x,y){
  let rise=360;
  for(const [start,end,h] of ramps){
    if(y<=start)break;
    rise-=h*smooth(clamp((y-start)/(end-start)));
  }
  return rise;
}
export const projectY=(x,y)=>y-elevation(x,y);
export function unprojectY(x,sy){
  let y=sy;
  for(let i=0;i<6;i++)y=sy+elevation(x,y);
  return y;
}
export const project=(x,y,z=0,groundX=x,groundY=y)=>[x,y-elevation(groundX,groundY)-z];
export const groundPointAt=(x,sy)=>({x,y:unprojectY(x,sy)});

function smoothPath(points){
  const output=[];
  for(let j=1;j<points.length;j++){
    const p=points[j-2]??points[j-1],a=points[j-1],b=points[j],q=points[j+1]??b;
    const count=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/35);
    for(let i=0;i<count;i++){
      const t=i/count,u=1-t;
      output.push(a.map((v,k)=>v+(b[k]-v)*smooth(t)+.5*t*u*((b[k]-p[k])*u-(q[k]-v)*t)));
    }
  }
  return [...output,points.at(-1)];
}
const approach=smoothPath([spawn,[2670,8969],[2660,8820],[2520,8712],[2170,8810],[1570,8950],[900,8820],[596,8450],
  [550,8080],[603,7900],[880,7814],[1260,7814],[1700,7814],[1980,7624],[2140,7294],[2590,7184],
  [3130,6964],[3330,6644],[3610,6534],[4030,6494],[4290,6184],[4330,5784],[4330,5454],
  [4170,5074],[3840,4824],[3440,4684],[3010,4664],[2560,4664],[2180,4504],[1880,4184],[1630,4104],
  [1410,4114],[1440,3884],[1640,3644],[1740,3514]]);
const summit=smoothPath([[2740,2214],[2840,2084],[3030,1944],[3080,1744]]);
export const road=[...approach,...summit];
// Flow downhill, from the upper spring to the south-facing lip of Dược Cốc.
export const gardenStream=smoothPath([[1370,7245],[1390,7340],[1430,7474],[1350,7634],
  [1260,7814],[1310,8064],[1440,8184],[1350,8380],[1350,8575]]);
export const gardenBridges=[{x:1260,y:7814,w:270,h:132},{x:1430,y:7474,w:222,h:96}];
export const streamWidth=56;
export const mineRail=smoothPath([[2960,6364],[3160,6704],[3520,6874],[3960,6834],[4210,6594],
  [4020,6284],[3660,6154],[3210,6224],[2960,6364],[2890,6534]]);
export const beds=[
  [990,8288],[1195,8139],[1100,8009],[1210,7368],[689,7490],[862,7424],[1070,7452],
  [1650,8194],[1894,8044],[1700,7994],[1720,7634],[1720,7474],[1580,7364]
].map(([x,y],i)=>({x,y,w:132+16*(i%3),h:64+(i%2)*14}));
export const pillars=[-425,425].flatMap(dy=>[-732,732].map(dx=>({x:rooms.lake.x+dx,y:rooms.lake.y+dy})));

const {ax,ay,bx,by,halfWidth}=bridgeInfo;
const length=Math.hypot(bx-ax,by-ay),ux=(bx-ax)/length,uy=(by-ay)/length;
export const bridgeStation=(x,y)=>(x-ax)*ux+(y-ay)*uy;
export const bridgeOffset=(x,y)=>(x-ax)*uy-(y-ay)*ux;
const cols=mapWidth/cell+1,rows=mapHeight/cell+1;
let field;
// Bake the union once, in ground space, instead of traversing every piece of
// the road for every footstep, fog sample or tile pixel.
function buildField(){
  field=new Int16Array(cols*rows).fill(-960);
  function shelf(cx,cy,w,h){
    const left=Math.max(0,Math.floor((cx-w-720)/cell)),right=Math.min(cols-1,Math.ceil((cx+w+720)/cell));
    const top=Math.max(0,Math.floor((cy-h-720)/cell)),bottom=Math.min(rows-1,Math.ceil((cy+h+720)/cell));
    for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
      const dx=(i*cell-cx)/w,dy=(j*cell-cy)/h;
      const v=(1-Math.sqrt(dx*dx+dy*dy))*Math.min(w,h),k=j*cols+i;
      if(v>field[k])field[k]=Math.round(v);
    }
  }
  for(const area of roomList)if(area!==rooms.bridge)shelf(area.x,area.y,area.rx,area.ry);
  shelf(3080,1344,1440,843);
  shelf(springs[0].x,springs[0].y-23,136,93);
  shelf(3080,584,320,300);
  shelf(4330,5784,277,290);
  shelf(3010,4664,284,269);
  shelf(1650,3664,373,251);
  shelf(2850,2064,393,252);
  for(const path of [approach,summit])for(let i=0;i<path.length;i+=2){
    const [x,y]=path[i];
    const r=Math.abs(y-iceGates.mine.y)<260||x>2770&&x<3240&&y<4984?224:295+36*Math.sin(i*.18);
    shelf(x,y,r,r);
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const x=i*cell,y=j*cell,k=j*cols+i;
    const gate=Math.min(Math.abs(y-iceGates.mine.y),Math.hypot(x-iceGates.bats.x,y-iceGates.bats.y));
    const amt=clamp((gate-75)/250);
    field[k]+=amt*(32*Math.sin(x*.008+y*.013)+18*Math.sin(x*.024-y*.017)+
      11*Math.cos(x*.037+y*.052)+6*Math.sin(x*.12-y*.1));
  }
}
export function bankField(x,y){
  if(x<0||y<0||x>=mapWidth||y>=mapHeight)return -960;
  if(!field)buildField();
  const u=x/cell,v=y/cell,i=Math.floor(u),j=Math.floor(v),k=j*cols+i,a=u-i,b=v-j;
  return (1-b)*(field[k]*(1-a)+field[k+1]*a)+b*(field[k+cols]*(1-a)+field[k+cols+1]*a);
}
export function landField(x,y){
  const bank=bankField(x,y);
  if(y<by-180||y>ay+170)return bank;
  const s=bridgeStation(x,y);
  return Math.max(bank,Math.min(s,length-s,halfWidth-Math.abs(bridgeOffset(x,y))));
}
const inside=(x,y,r)=>((x-r.x)/r.rx)**2+((y-r.y)/r.ry)**2<=1;
export const isBossRoom=(x,y)=>inside(x,y,rooms.lake);
export function iceStageAt(x,y){
  if(y>8504)return 1;
  if(y>7244||x<2050&&y>7024)return 2;
  if(y>=iceGates.mine.y)return 3;
  if(y>=4984||x>=batGateX(y)&&y>4284)return 4;
  if(y>ay)return 5;
  return y>by?6:7;
}
export function floorAt(x,y){
  if(landField(x,y)<0)return 0;
  const stage=iceStageAt(x,y);
  if(stage===7&&inside(x,y,rooms.vault))return 9;
  return stage+1;
}
export const zoneAt=(x,y)=>roomList[floorAt(x,y)-2]?.name??'Hành lang Băng Mạch';
export function gardenStreamAt(x,y,radius=streamWidth){
  if(x<1150||x>1610||y<7170||y>8650)return false;
  for(let i=1;i<gardenStream.length;i++){
    const [a,b]=gardenStream[i-1],[c,d]=gardenStream[i];
    if(y<b-radius||y>d+radius)continue;
    const dx=c-a,dy=d-b,t=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy));
    if((x-a-t*dx)**2+(y-b-t*dy)**2<=radius*radius)return true;
  }
  return false;
}
const base=(x,y,rx,ry,sprite='foot')=>({x,y,rx,ry,sprite});
// The rendering tangent comes from the rail at each fixed cart centre.
export const fixtures=[[3520,6874],[3660,6154]].map(([x,y])=>base(x,y,52,21,'cart'));
export const obstacles=[
  ...fixtures,
  base(iceCrystal.x,iceCrystal.y,66,32),
  ...pillars.map(p=>base(p.x,p.y,33,19,'pillar')),
  ...[-1,1].map(s=>base(temple.x+195*s,temple.y,39,21)),
  ...[-1,1].map(s=>base(temple.x+s*159,temple.y+115,18,13)),
  base(...gardenStream[0],75,27),
  base(shrineSite.x,shrineSite.y,136,55),
  ...[-1,1].map(s=>base(shrineSite.x+158*s,shrineSite.y+77,16,12)),
  base(campFire.x,campFire.y,34,17),...tentSites.map(p=>base(p.x,p.y,97,52)),
  ...[-1,1].map(s=>base(iceGates.mine.x+s*220,iceGates.mine.y,33,16)),
  ...batGatePosts.map(p=>base(p.x,p.y,33,16)),
  // Close the gap from the northern plinth to the snowbank with visible rock.
  base(gate.x+gate.dx+8,gate.y-gate.dy-41,37,23,'boulder'),
  base(gate.x+gate.dx-2,gate.y-gate.dy-86,33,23,'boulder'),
  ...springs.map(p=>base(p.x,p.y,50,24)),
  ...[-1,1].map(s=>base(rooms.vault.x+s*300,rooms.vault.y,38,23)),
  base(rooms.vault.x,rooms.vault.y-80,132,38),
  base(3976,5157,38,22,'boulder')
];
const sectors=new Map();
function register(p){
  const k=(p.y>>8)*32+(p.x>>8);
  if(!sectors.has(k))sectors.set(k,[]);
  sectors.get(k).push(p);
}
for(const p of obstacles)register(p);
function blocked(x,y,extra=5){
  for(let j=(y>>8)-1;j<=(y>>8)+1;j++)for(let i=(x>>8)-1;i<=(x>>8)+1;i++){
    const bucket=sectors.get(j*32+i);
    if(bucket)for(const p of bucket)if(((x-p.x)/(p.rx+extra))**2+((y-p.y)/(p.ry+extra))**2<=1)return true;
  }
  return false;
}
export function canWalk(x,y){
  scenery();
  if(landField(x,y)<14)return false;
  if(y>by-230&&y<ay+220){
    const s=bridgeStation(x,y),lateral=Math.abs(bridgeOffset(x,y));
    if(s>=-10&&s<=length+10&&lateral>halfWidth-27&&lateral<halfWidth+12)return false;
  }
  if(y>7170&&y<8650){
    let crossing=false;
    for(const b of gardenBridges){
      const dy=Math.abs(y-b.y);
      if(Math.abs(x-b.x)>b.w/2+8)continue;
      if(Math.abs(dy-(b.h/2-4))<10)return false;
      if(dy<b.h/2-10)crossing=true;
    }
    if(!crossing&&gardenStreamAt(x,y,streamWidth+6))return false;
    if(beds.some(b=>Math.abs(x-b.x)<b.w/2+6&&Math.abs(y-b.y)<b.h/2+6))return false;
  }
  return !blocked(x,y);
}
export function canCrossIce(x,y,progress){
  if(!progress?.crystal&&y<=iceGates.mine.y+8)return false;
  if(!(progress?.bats>=3)&&y<4984&&(y<=4284||x<batGateStop(y)))return false;
  return canWalk(x,y);
}

// Shared seed and footprints keep the server, map labels and rendered props
// in agreement. Generate only on first entry, never for other maps' workers.
let grove;
export function scenery(){
  if(grove)return grove;
  grove=obstacles.filter(p=>p.sprite==='boulder');
  let seed=372091;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const near=(x,y,points,r)=>points.some(([u,v])=>Math.abs(y-v)<r&&Math.abs(x-u)<r);
  for(let i=0;i<7400;i++){
    const x=Math.round(310+random()*4756),y=Math.round(253+random()*9500);
    const inset=bankField(x,y);
    if(inset<73||inset>350&&random()<.61||y<ay+30&&y>by-230)continue;
    if(y<2164&&(inside(x,y,rooms.lake)||Math.abs(x-3080)<490))continue;
    if(near(x,y,road,168)||near(x,y,mineRail,75)||near(x,y,gardenStream,134))continue;
    if(y<8654&&y>7124&&beds.some(b=>Math.abs(x-b.x)<b.w/2+95&&Math.abs(y-b.y)<b.h/2+74))continue;
    if(Math.abs(y-iceGates.mine.y)<265||y<5514&&y>4484&&inset>160||Math.hypot(x-4620,y-5264)<150)continue;
    if(blocked(x,y,68)||Math.hypot(x-temple.x,y-temple.y)<400||Math.hypot(x-iceCheckpoint.x,y-iceCheckpoint.y)<400)continue;
    const chance=random(),mine=y<7234&&y>4614;
    const sprite=chance<.24?'boulder':mine?'ore':chance<.68&&y>3634?'pine':'crystals';
    const scale=.65+random()*.95;
    // Reserve the full projection of the upright glass. In particular a pine
    // behind it must not be sorted over the middle of the pane by its roots.
    if(Math.abs(x-gate.x)<gate.dx+40 && Math.abs(y-gate.y+(x-gate.x)*gate.dy/gate.dx)<155)continue;
    const p=base(x,y,(sprite==='pine'?16:sprite==='boulder'?33:23)*scale,13*scale,sprite);
    p.scale=scale;grove.push(p);obstacles.push(p);register(p);
  }
  return grove;
}
