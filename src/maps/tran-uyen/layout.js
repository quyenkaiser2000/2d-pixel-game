import {runeLocations} from '../tong-mon/layout.js';
import {sealPlaza,sealGate,sealSolidAt,sealPlazaEdge} from '../tong-mon/island-layout.js';
import {sacredPlantings} from '../tong-mon/forest-layout.js';
import {createSceneryCollision} from '../tong-mon/scenery-collision.js';
import {buildBridge,fitBridgeToBanks,bridgeDistance,onBridgeRail,slideAlongBridge} from '../tong-mon/bridges.js';
import {field} from '../tong-mon/terrain-field.js';
import {sealPathRows} from '../tong-mon/tran-uyen-ground.js';

// Construction coordinates match the sect's seal machinery. The two banks
// and their approaches belong to this battlefield alone.
export const id='tran-uyen-thu-trieu',title='Trấn Uyên Thú Triều';
export const west=1117,north=-1400,scale=2,mapWidth=6912,mapHeight=7040;
export const world=(x,y)=>[(x-west)*scale,(y-north)*scale];
export const local=(x,y)=>[x/scale+west,y/scale+north];
export const axis=sealPlaza.x,sides=[-1,1];
export const maple=sacredPlantings.find(p=>p.id==='huyet-phong');
export const core=world(axis,sealPlaza.y);
// Physical edge of the octagonal pedestal, one terrain sample outside the
// blocked footprint. Attackers remain outside while damage goes to the core.
export function pedestalContact(origin){
  const dx=origin.x-core[0],dy=origin.y-core[1],d=Math.hypot(dx,dy);
  if(!d)return origin;
  const {rx,ry,cut}=sealPlaza.pedestal;
  const x=Math.abs(dx),y=Math.abs(dy);
  const k=Math.min(1,scale*Math.min(rx/x,ry/y,(rx+ry-cut)/(x+y))+3/d);
  return {x:core[0]+k*dx,y:core[1]+k*dy};
}
export const lanes=[-1,0,1].map(side=>{
  const x=axis+side*1080;
  const portal={...sealGate,x,y:-1090,anchor:side?304:332,name:['Tây Ma Môn','Ma Môn','Đông Ma Môn'][side+1]};
  const upper=[[x,-1080,64],[x,-815,95],[x+side*46,-520,86],[x,-280,78]];
  const lower=[[x,170,78],[x,415,95],[x-side*110,675,86],[axis+side*620,880,78],
    [axis+side*290,999,70],[axis,1122,59]];
  const bridge=buildBridge({id:['eastern','west-loop','east-loop'][side+1],width:156,customPaving:true,entries:['seal','seal'],
    points:[upper.at(-1),lower[0]],bend:[[x-side*60,-124],[x-side*60,35]]});
  return {side,x,portal,upper,lower,bridge};
});
export const shrines=lanes.map(({x,side})=>({x,y:-790,side}));
export const portals=lanes.map(l=>l.portal);
export const gate=world(axis,portals[1].y);
export const spawn=world(axis,1680);
export const rallyPoints=lanes.map(l=>world(l.x,510));
export const sites=[
  ['Tập kết',...spawn],['Trận nhãn',...world(axis-60,1410)],
  ['Trung quan',...world(axis,415)],['Tây quan',...world(axis-1080,415)],
  ['Đông quan',...world(axis+1080,415)],['Cầu Tây',...world(axis-1036,-50)],
  ['Cầu Đông',...world(axis+1036,-50)],['Đấu trường',...world(axis+66,-732)],
  ['Ma môn',...world(axis,-1050)],['Huyết Phong',...world(3145,1500)],
  ['Tây Ma Môn',...world(axis-1080,-1050)],['Đông Ma Môn',...world(axis+1080,-1050)],
  ['Cầu Trung tâm',...world(axis,-50)],['Nội thành',...world(axis,1122)],
  ['Tàn Nguyệt',...world(axis-1080+65,-732)],['Xích Nhật',...world(axis+1080+65,-732)],
  ['Đường Đông',...world(axis+720,830)]
];
export const markers=sites.map(([name,x,y])=>({name,x,y,kind:'site'}));
export function zoneAt(x,y){
  let best=Infinity,label=title;
  for(const [name,u,v] of sites){
    const d=(x-u)**2+(y-v)**2;
    if(d<best){best=d;label=name;}
  }
  return label;
}

export const roads=lanes.map(l=>l.lower);
export const trails=sides.map(side=>[[0,1124],[190,1190],[240,1330],[226,1410],[225,1450],[172,1650],[80,1758]]
  .map(([x,y])=>[axis+side*x,y,17]));
const trace=road=>sealPathRows(road,12).map(row=>row());
// Keep the approach on the centreline through both stairs.
export const approaches=lanes.map(({x,side,lower,bridge})=>[
  [x,-1090],[x,-615],[x+side*46,-520],[x,-280],
  ...bridge.stations.slice(1,-1).map(p=>[p.x,p.y]),...trace(lower),
  [axis,1180],[axis,1322]
].map(([x,y])=>world(x,y)));

export const towers=lanes.flatMap(l=>sides.map(s=>({type:'pavilion',x:l.x+s*310,y:445,width:134,style:'precinct'})));
export const pyres=lanes.flatMap(l=>sides.flatMap(s=>[[98,-1032],[205,530]].map(([dx,y])=>({
  type:'ritual-brazier',x:l.x+s*dx,y,phase:dx+s*10,h:64
}))));
export const piers=lanes.flatMap(l=>[-180,180].flatMap(dx=>[-106,106].map(dy=>[l.x+dx,415+dy])));
export const standards=[],planting=[];
function plant(x,y,kind,size,lean){
  planting.push({x,y,kind,size,lean,type:'tree',seed:x*97+y*41,footprint:{rx:10*size,ry:6*size}});
}
function post(x,y,kind='lamp'){
  standards.push({x,y,kind,type:'seal-ward',footprint:{rx:kind==='standard'?8:11,ry:5}});
}
for(const {x} of lanes)for(const s of sides){
  for(const y of [-298,190])post(x+s*102,y);
  post(x+s*177,-790,'standard');
  for(const y of [288,562])post(x+s*248,y,'standard');
  for(const y of [330,502])post(x+s*222,y);
}
for(const s of sides){
  for(const [dx,y] of [[176,1378],[106,1096],[482,1150],[235,1690]])post(axis+s*dx,y,'standard');
  for(const [dx,y] of [[70,1190],[67,1687],[142,1717],[544,1020],[702,711]])post(axis+s*dx,y);
  for(const [x,y,kind,k] of [[280,1215,'maple',.9],[336,1300,'pine',.82],
    [304,1604,'mist',.65],[382,1500,'pine',1],[420,1130,'maple',.88],[537,1095,'pine',.62],
    [260,889,'pine',.64],[323,850,'mist',.52],[781,1022,'maple',.9],[845,970,'pine',.8],
    [1250,710,'maple',.76],[1280,735,'mist',.62]]){
    if(s===1&&y>=1215&&y<1604)continue;
    plant(axis+s*x,y+(s===1?9:-7),kind,k*(1+.08*s),s);
  }
}
plant(2490,1420,'maple',1.1,-1);
plant(2545,1502,'pine',.73,-1);

export const ruins=lanes.flatMap(({x,portal})=>sides.flatMap(s=>[
  {x:x+s*portal.anchor,y:-1014,w:176,h:168,type:"basalt",s,variant:2},
  {x:x+s*191,y:-456,w:120,h:80,type:"basalt",s,variant:3},
  {x:x+s*170,y:-245+18*s,w:s<0?116:83,h:92,type:"basalt",s,variant:s<0?3:2},
  {x:x+s*174,y:184-14*s,w:s>0?128:79,h:86,type:"basalt",s,variant:3}
]));
export const snags=lanes.flatMap(({x,side})=>sides.flatMap(s=>[
  [x+s*345,-610+42*s,1.07],[x+s*205,-392+23*s,.75],
  [x+s*(side?276:378),-885+s*24,.82],[x+s*284,244,.76]
].map(([x,y,size],i)=>({x,y,size,s,type:'snag',w:165*size,h:165*size,variant:(i+side+1+(s>0?1:0))%2}))));
const shelves=[[0,1370,504,473],[0,992,722,284],[0,444,471,392],[1080,448,493,410],[715,843,576,264]];
const basin=[[0,-810,504,495],[1080,-798,479,469],[0,-505,355,382],[1110,-510,339,380]];
function margin(x,y){
  const u=Math.abs(x-axis);
  let d=-1000;
  for(const [a,b,w,h] of y>0?shelves:basin){
    const dx=(u-a)/w,dy=(y-b)/h;
    d=Math.max(d,(1-Math.sqrt(dx*dx+dy*dy))*Math.min(w,h));
  }
  return d+(field(x/81,y/48,31)-.5)*39+(field(x/21,y/14,66)-.5)*13+(field(x/6,y/5,22)-.5)*5;
}

export function createIsland(){
  const cols=mapWidth/scale,rows=mapHeight/scale;
  const grid=new Int16Array(cols*rows);
  for(let i=0;i<grid.length;i++)grid[i]=Math.round(margin(west+i%cols,north+Math.floor(i/cols))*8);
  function marginAt(x,y){
    const u=Math.round(x-west),v=Math.round(y-north);
    return u>=0&&u<cols&&v>=0&&v<rows?grid[v*cols+u]/8:-300;
  }
  const crossings=lanes.map(l=>fitBridgeToBanks(l.bridge,marginAt));
  const bridgeAt=(x,y)=>crossings.find(b=>x>b.bounds.left&&x<b.bounds.right&&y>b.bounds.top&&y<b.bounds.bottom);
  const land={cloudBottom:north+rows,biomeAt:()=>5,crossings,marginAt,nearBridge:bridgeAt,cloudTop:north,cloudRight:west+cols,abyss:true};
  const solid=createSceneryCollision([...portals,...standards,...planting,{...maple,type:'tree'}]);
  function canWalk(x,y){
    if(!(x>=0&&y>=0&&x<mapWidth&&y<mapHeight))return false;
    const [u,v]=local(x,y),bridge=bridgeAt(u,v);
    if(bridge){
      const hit=bridgeDistance(bridge,u,v);
      if(onBridgeRail(bridge,hit))return false;
      if(hit.side<bridge.width/2-8)return true;
    }
    if(marginAt(u,v)<6||sealSolidAt(u,v)||solid(u,v))return false;
    if(v<-600)for(const portal of portals){
      const dx=Math.abs(u-portal.x),dy=v-portal.y;
      if(dx>50&&dx<187&&Math.abs(dy+Math.max(0,dx-147)-82)<14)return false;
      if(dx>50&&dx<65&&dy>=70&&dy<=111)return false;
    }
    if(v<-600)for(const shrine of shrines){
      const dx=u-shrine.x,dy=v-shrine.y;
      if(Math.abs(dx)>232||Math.abs(dy)>175)continue;
      const a=axis+dx,b=sealPlaza.y+dy;
      if(dy<120&&sealSolidAt(a,b,false))return false;
      if(dy>=120&&Math.abs(dx)>40&&Math.abs(sealPlazaEdge(a,b))<5)return false;
      if(dy>=134&&Math.abs(Math.abs(dx)-47)<6)return false;
    }
    if(ruins.some(p=>Math.abs(u-p.x)<p.w*.39&&Math.abs(v-p.y)<p.w*.1))return false;
    if(snags.some(p=>Math.abs(u-p.x)<10&&Math.abs(v-p.y)<6))return false;
    if(pyres.some(p=>((u-p.x)/14)**2+((v-p.y)/7)**2<1))return false;
    if(piers.some(([x,y])=>Math.abs(u-x)<8&&Math.abs(v-y)<5))return false;
    if(towers.some(t=>Math.abs(u-t.x)<55&&v>t.y-50&&v<t.y+3))return false;
    return !runeLocations.some(([a,b])=>((u-a)/14)**2+((v-b)/8)**2<1);
  }
  function slideAlong(x,y,dx,dy){
    const [u,v]=local(x,y),bridge=bridgeAt(u,v);
    if(!bridge||bridgeDistance(bridge,u,v).side>bridge.width/2)return;
    const next=slideAlongBridge(bridge,u,v,dx/scale,dy/scale);
    if(next)return world(...next);
  }
  return {land,canWalk,slideAlong};
}
