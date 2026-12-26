import {field} from '../tong-mon/terrain-field.js';

// Lưới mặt bằng dùng chung cho máy chủ, tìm đường và bản đồ nhỏ.
// Từ vành Tây Nam, đi theo chiều kim đồng hồ rồi xuống đáy từ Đông Nam.
export const mapWidth=7200, mapHeight=5760, cell=8, cols=mapWidth/cell+1, rows=mapHeight/cell+1;
export const spawn=[960,5056];
export const altar={x:3392,y:2784,rx:470,ry:292};
export const throne={x:altar.x,y:altar.y-332,half:142,depth:34};
export const pool={x:5760,y:3856,rx:420,ry:230};
export const ROCK=0, LAND=1, ROAD=2, WATER=3;

// Giữ thứ tự địa danh cho các công trình và biểu tượng sẵn có.
export const sites=[
  ['Kiếm Trủng Khẩu',...spawn,560,316],
  ['Đoạn Kiếm Lộ',1976,3880,640,414],
  ['Táng Kiếm Cốc',1152,2552,940,552],
  ['Tẩy Kiếm Trì',pool.x-84,pool.y+72,971,588],
  ['Vạn Kiếm Bi Lâm',3656,880,1012,574],
  ['Tây Kiếm Lư',1696,1136,678,435],
  ['Đông Kiếm Mộ',5632,1736,706,489],
  ['Khóa Kiếm Môn',4152,4464,600,384],
  ['Vạn Kiếm Đài',altar.x,altar.y,926,560]
];
export const [entry,crossing,valley,spring,forest,forge,tomb,lock,summit]=sites;
export const local=([,x,y],dx=0,dy=0)=>[x+dx,y+dy];
export const gates=[
  {x:entry[1],y:entry[2]-173,size:1,sealed:false},
  // The piers stand on the pass beyond the stair, clear of both side approaches.
  {x:lock[1],y:lock[2]-284,size:1.18,sealed:true}
];
export const sealY=gates[1].y+4;
// Điểm dẫn đường của Tẩy Kiếm Trì nằm trên đường phía nam hồ, không ở giữa nước.
export const markers=sites.map(([name,x,y])=>({name,x,y:name==='Tẩy Kiếm Trì'?pool.y+400:y,kind:'site'}));
export const plans=[
  [...local(entry,0,19),284,133,81,121,20,'#8adccc','n'],
  [...local(crossing),246,137,116,146,0,'#8dc5ce','sew'],
  [...local(valley,17),174,96,30,137,0,'#ffc48c','ne'],
  [...local(forest),303,172,92,208,0,'#8de3d8','ew'],
  [...local(forge,0,4),243,162,54,119,35,'#ffad58','es'],
  [...local(tomb,0,50),211,208,0,125,-14,'#c3afff','ws'],
  [...local(lock,0,-24),252,176,62,134,16,'#79dbf8','new']
];
export function onCourt(x,y,pad=0){
  return plans.some(([a,b,w,h,cut])=>{
    const u=Math.abs(x-a)-w,v=Math.abs(y-b)-h;
    return u<pad&&v<pad&&u+v*2<3*pad-cut;
  });
}

export const mound={x:tomb[1],y:tomb[2]-404,rx:260,height:180};
// Width stations along the fallen half, from the fracture to the tip.
// Only the transverse axis is foreshortened when the blade lies flat.
export const brokenSword={
  hilt:[278,-155],tip:[-176,-177],length:211,angle:-.19,
  projection:.76,edge:[[22,0],[20,65],[16,132],[11,172],[0,211]]
};

export const roadRadius=48, stairOffset=40, stairRun=37;
const shoulderRadius=166;
const axes={n:[0,-1],s:[0,1],e:[1,0],w:[-1,0]};
export const flights=plans.map(([x,y,w,h,,,,,exits],index)=>Array.from(exits,side=>{
  const [dx,dy]=axes[side];
  return {side,dx,dy,x:x+dx*w,y:y+dy*h+(dx&&index!==2&&index!==3?stairOffset:0),half:index===3?85:index===2?80:dx?56:68,run:stairRun};
}));
export function landing(index,side){
  const f=flights[index].find(f=>f.side===side);
  return [f.x+f.dx*f.run,f.y+f.dy*f.run];
}

// Sample the octagon and the stair cheeks on the same grid as movement.
// A cell corner can reach four pixels in both axes across a chamfer.
function blockCourts(solid){
  plans.forEach(([cx,cy,w,h,cut],index)=>{
    const pad=stairRun+cell;
    for(let y=Math.floor((cy-h-pad)/cell)*cell;y<=cy+h+pad;y+=cell){
      for(let x=Math.floor((cx-w-pad)/cell)*cell;x<=cx+w+pad;x+=cell){
        const u=Math.abs(x-cx)-w,v=Math.abs(y-cy)-h;
        const edge=Math.max(u,v,(u+cut)/2+v);
        let blocked=edge>=-9&&edge<=(y>cy?18:10);
        for(const f of flights[index]){
          const a=x-f.x,b=y-f.y,d=a*f.dx+b*f.dy;
          if(d< -18||d>f.run+4)continue;
          const across=Math.abs(a*f.dy-b*f.dx);
          if(across<=f.half-(d>=f.run-8?4:5))blocked=false;
          else if(across<=f.half+10)blocked=true;
        }
        if(blocked)solid[at(x,y)]=1;
      }
    }
  });
}
function approach(index,side){
  const [x,y]=landing(index,side),[dx,dy]=axes[side];
  return [[x,y],[x+dx*164,y+dy*164]];
}
const arrive=(index,side)=>approach(index,side).reverse();
export const avenue=landing(5,'s');
// Interleave the outer and inner pairs. A full figure and its capstone
// fit within two intervals, leaving the road and the eastern bend clear.
const wardRows=Array.from({length:4},(_,i)=>({dx:i===1?176:i===3?152:304,y:avenue[1]+153+i*144}));
export const sentinelFoot=[52,20,18];
export const fork=[markers[3].x,markers[3].y,90];
const junction=fork.slice(0,2);
export const dock={x:junction[0],y:pool.y+200,half:100};
export const bridge={x:pool.x+316,y:junction[1],half:54};
export const creekX=v=>316-54*Math.max(0,Math.min(1,(290-v)/151))+
  (v<320?12*Math.sin((v-320)/37):v>470?18*Math.sin((v-470)/38):0);
export const creekEnd=530;
export const lakeDepth=(x,y)=>(1-Math.hypot((x-pool.x)/pool.rx,(y-pool.y)/pool.ry))*pool.ry+
  (field(x/67,y/49,815)-.5)*35+(field(x/174,y/106,819)-.5)*42;

// Round each bend once for both paving and collision. Leave at least 100
// pixels of the normal at either stair before the first curved course.
function roundRoad(points){
  const out=[points[0]];
  for(let i=1;i<points.length-1;i++){
    const [x,y]=points[i];
    const trim=([u,v])=>{
      const t=Math.min(.38,115/Math.hypot(u-x,v-y));
      return [(u-x)*t,(v-y)*t];
    };
    const [a,b]=trim(points[i-1]),[c,d]=trim(points[i+1]);
    for(let j=0;j<=6;j++){
      const t=j/6;
      out.push([x+a*(1-t)**2+c*t*t,y+b*(1-t)**2+d*t*t]);
    }
  }
  return [...out,points.at(-1)];
}
// Each leg begins and ends perpendicular to its stair. The shortcut
// goes only to the outer court, with no camps needed for progression.
export const paths=[
  [...approach(0,'n'),[1008,4512],[1288,4392],[1696,4472],...arrive(1,'s')],
  [...approach(1,'w'),[1264,3872],[1112,3592],[1216,3320],[1648,3080],[1776,2744],...arrive(2,'e')],
  [...approach(2,'n'),[1024,1936],[1216,1760],[1512,1728],...arrive(4,'s')],
  [...approach(4,'e'),[2440,1120],[2672,816],[2944,768],...arrive(3,'w')],
  [...approach(3,'e'),[4512,920],[4784,1176],[4720,1488],[4904,1776],...arrive(5,'w')],
  [avenue,local(tomb,0,1012),[6136,2816],[6392,3104],[6456,3656],[6408,4064],
    [pool.x+532,bridge.y],junction],
  [junction,[5272,bridge.y],[4880,4480],...arrive(6,'e')],
  [...approach(1,'e'),[2656,3984],[2792,4376],[3080,4616],[3400,4696],...arrive(6,'w')],
  [...approach(6,'n'),[3984,3808],[3512,3536],[altar.x,altar.y+480],[altar.x,altar.y+altar.ry]],
  [junction,[dock.x,pool.y+380]]
].map(roundRoad);

// Name long bends by progress along the trail. The nearest landmark
// across a wall can belong to a completely different level.
const endpoints=[
  [entry,crossing],[crossing,valley],[valley,forge],[forge,forest],
  [forest,tomb],[tomb,spring],[spring,lock],[crossing,lock],[lock,summit],[spring,spring]
];
const trails=paths.map((path,i)=>{
  let length=0;
  const sections=path.slice(1).map(([x,y],j)=>{
    const [u,v]=path[j],dx=x-u,dy=y-v,start=length,len=Math.hypot(dx,dy);
    length+=len;
    return {u,v,dx,dy,len,start};
  });
  return {sections,length,ends:endpoints[i]};
});
export function zoneAt(x,y){
  let label=entry[0],best=Infinity;
  for(const [name,u,v,w,h] of sites){
    const d=((x-u)/w)**2+((y-v)/h)**2;
    if(d<best){best=d;label=name;}
  }
  if(best<=1)return label;
  best=Infinity;
  for(const {sections,length,ends} of trails)for(const {u,v,dx,dy,len,start} of sections){
    const a=x-u,b=y-v,t=Math.max(0,Math.min(1,(a*dx+b*dy)/(len*len)));
    const d=(a-dx*t)**2+(b-dy*t)**2;
    if(d<best){best=d;label=ends[start+t*len<length*.5?0:1][0];}
  }
  return label;
}

const at=(x,y)=>Math.round(y/cell)*cols+Math.round(x/cell);
let cache;
/* margin: số điểm ảnh tới mép vách, dương là trong thung lũng. road: tới tim đường. */
export function landscape() {
  if (cache) return cache;
  const size=cols*rows, margin=new Float32Array(size), road=new Float32Array(size), shore=new Float32Array(size), solid=new Uint8Array(size);
  // Chỉ dò quanh từng đoạn đường, ngoài tầm đó coi như xa đường.
  const reach=240;
  road.fill(900);
  for (const path of paths) for (let i=1;i<path.length;i++) {
    const [ax,ay]=path[i-1], dx=path[i][0]-ax, dy=path[i][1]-ay, length=dx*dx+dy*dy;
    for (let y=Math.floor((Math.min(ay,ay+dy)-reach)/cell)*cell;y<=Math.max(ay,ay+dy)+reach;y+=cell)
      for (let x=Math.floor((Math.min(ax,ax+dx)-reach)/cell)*cell;x<=Math.max(ax,ax+dx)+reach;x+=cell) {
        if (x<0 || y<0 || x>mapWidth || y>mapHeight) continue;
        const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/length)), k=at(x,y);
        road[k]=Math.min(road[k],Math.hypot(x-ax-t*dx,y-ay-t*dy));
      }
  }
  // Widen the path at each pack without flattening the intervening bends.
  // Restrict the work to the clearing itself, rather than scanning all
  // camps at every grid point. The long axis leaves room to circle a guard.
  margin.fill(-900);
  for(const [,cx,cy,guard] of camps){
    const w=guard?290:244,h=guard?220:192;
    for(let y=Math.ceil((cy-h)/cell)*cell;y<=cy+h;y+=cell)for(let x=Math.ceil((cx-w)/cell)*cell;x<=cx+w;x+=cell){
      const k=at(x,y);
      margin[k]=Math.max(margin[k],(1-Math.hypot((x-cx)/w,(y-cy)/h))*h);
    }
  }
  for (let j=0,k=0;j<rows;j++) for (let i=0;i<cols;i++,k++) {
    const x=i*cell, y=j*cell;
    road[k]=Math.min(road[k],Math.max(0,Math.hypot(x-fork[0],y-fork[1])-fork[2]+roadRadius));
    let m=margin[k];
    for (const [,u,v,w,h] of sites) {
      const dx=(x-u)/w, dy=(y-v)/h;
      if (Math.abs(dx)<1.5 && Math.abs(dy)<1.7) m=Math.max(m,(1-Math.hypot(dx,dy))*Math.min(w,h));
    }
    m=Math.max(m,shoulderRadius-road[k]);
    m+=(field(x/190,y/120,811)-.5)*118+(field(x/52,y/38,812)-.5)*40+(field(x/17,y/13,813)-.5)*12;
    const ax=Math.abs(x-altar.x),ay=y-altar.y;
    if(ax<1200&&ay>-760&&ay<520){
      const rock=(field(ax/85,y/64,162)-.5)*64;
      const wall=510*(1-Math.hypot(ax/816,(ay-22)/480))+rock;
      m=Math.min(m,wall+Math.max(0,ay-310)*1.5);
      m=Math.max(m,Math.min(660-ax,385+ay-.00035*ax*ax,280-ay));
    }
    const tx=x-tomb[1],ty=y-tomb[2];
    if(Math.abs(tx)<440&&ty>0&&ty<1050){
      // Solid stone spurs continue underneath both outer pairs of statues.
      const bulge=Math.max(0,1-((y-wardRows[0].y)/205)**2,1-((y-wardRows[2].y)/195)**2);
      const shoulder=224+166*bulge-Math.abs(tx)+field(x/86,y/63,513)*44;
      m=Math.max(m,Math.min(shoulder,1010-ty,ty+32));
    }
    // The gorge meets both plinths and opens into the forecourt below.
    const offset=Math.abs(x-gates[1].x),dy=y-sealY;
    if(offset<820&&dy>-440&&dy<460){
      const width=dy<0?149+Math.max(0,-dy-16)*.65+Math.max(0,-dy-165)*3.5:
        149+Math.max(0,dy-6)*2.8;
      const striation=(field(x/58,y/70,68)-.5)*39*Math.min(1,Math.abs(dy)/60);
      // Fade the outer cheek into the hillside. The approach from the
      // lake passes this gate at the same latitude, on the next shoulder.
      const outer=548+60*Math.cos((dy+10)/144)+52*(field(x/104,y/88,698)-.5);
      m=Math.min(m,Math.max(width+striation-offset,offset-outer));
    }
    // Constrain the spawn pass only, never other routes at this latitude.
    const gate=gates[0],depth=y-gate.y;
    const lateral=Math.abs(x-gate.x);
    if(lateral<800&&depth>=-400&&depth<=320){
      const width=depth<0?158+Math.max(0,-depth-128)*.68+Math.max(0,-depth-233)*3.8:
        158+Math.max(0,depth-6)*3.25;
      const edge=(field(x/84,y/71,817)-.5)*53*Math.min(1,Math.abs(depth)/60);
      m=Math.min(m,Math.max(width+edge-lateral,lateral-584));
    }
    const u=x-pool.x,v=y-pool.y;
    const water=lakeDepth(x,y);
    if(Math.abs(u)<700&&Math.abs(v)<700){
      // Extend the ridge to the water, and pinch the outlet at the south wall.
      const north=v+202-Math.abs(u)*.16+7*Math.sin(u/53)+310*(u/420)**4;
      m=Math.min(m,Math.max(north,120-road[k]));
      m=Math.min(m,creekEnd-v+Math.abs(u-creekX(creekEnd))*.7);
    }
    margin[k]=Math.min(m,x-225,mapWidth-225-x,y-225,mapHeight-180-y);
    const stream=v>=130&&v<=creekEnd?36-Math.abs(u-creekX(v)):-900;
    const deck=Math.abs(x-bridge.x)<=85&&Math.abs(y-bridge.y)<=bridge.half;
    const pier=Math.abs(x-dock.x)<=dock.half&&y>=dock.y&&y<=dock.y+90;
    shore[k]=deck||pier?-1:Math.max(water,stream);
  }
  // The mound seals the pocket between the mausoleum and the ridge.
  for(let y=mound.y-192;y<mound.y+32;y+=cell){
    for(let x=mound.x-mound.rx;x<=mound.x+mound.rx;x+=cell){
      if(y>=mound.y-mound.height*Math.sqrt(1-((x-mound.x)/mound.rx)**2))solid[at(x,y)]=1;
    }
  }
  blockCourts(solid);
  const props=plant(solid,road,margin);
  // Chỉ giữ phần nối được với cổng vào, để lướt hay tìm mục tiêu không rơi vào ngách kín.
  const queue=new Uint32Array(size), seen=new Uint8Array(size);
  let end=0;
  const visit=k=>{ if (!seen[k] && !solid[k] && margin[k]>=6 && shore[k]<0) { seen[k]=1; queue[end++]=k; } };
  visit(at(...spawn));
  for (let n=0;n<end;n++) { const k=queue[n]; visit(k-1); visit(k+1); visit(k-cols); visit(k+cols); }
  for (let k=0;k<size;k++) solid[k]=seen[k]?0:1;
  // Flood only the inner bowl, stopping at the segment between the piers.
  // Marking the entire enclosed side also rejects blink and respawn targets.
  const sealed=new Uint8Array(size);
  const center=at(gates[1].x,sealY),halfSpan=Math.ceil(150*gates[1].size/cell);
  sealed.fill(1,center-halfSpan,center+halfSpan+1);
  end=0;
  const enclose=k=>{
    if(solid[k]||sealed[k])return;
    sealed[k]=1; queue[end++]=k;
  };
  enclose(at(altar.x,altar.y));
  for(let i=0;i<end;i++){const k=queue[i];enclose(k-1);enclose(k+1);enclose(k-cols);enclose(k+cols);}
  return cache={margin,road,shore,solid,sealed,props};
}

export function inArena(x,y){
  return Math.abs(x-altar.x)<summit[3]&&Math.abs(y-altar.y)<summit[4];
}

export function kindAt(x,y) {
  if (!(x>=0 && y>=0 && x<=mapWidth && y<=mapHeight)) return ROCK;
  const {margin,road,shore}=landscape(), k=at(x,y);
  return margin[k]<6?ROCK:shore[k]>=0?WATER:road[k]<=roadRadius?ROAD:LAND;
}
export function canWalk(x,y,open=true) {
  if (!(x>=0 && y>=0 && x<=mapWidth && y<=mapHeight)) return false;
  const {solid,sealed}=landscape(),k=at(x,y);
  return !solid[k]&&(open||!sealed[k]);
}

// Nơi quái đứng. Quái thường đi đôi, chốt có Kiếm Nô canh.
// In travel order. Neither the return trail nor the sealed approach has
// compulsory kills. Types index the existing Kiếm Trủng roster.
export const camps=[
  // Cổng vào → Đoạn Kiếm Lộ
  [1,1168,4464],[0,1664,4464],[3,1976,3880,1],
  // Táng Kiếm Cốc → Tây Kiếm Lư
  [2,1336,3872],[1,1160,3440,1],[3,1624,3072],[0,1704,2520],
  [2,1168,2192,1],[1,1304,1744],
  // Sống núi → Vạn Kiếm Bi Lâm
  [3,2320,1144],[0,2808,776],[2,3656,880,1],
  // Đông Kiếm Mộ
  [3,4400,912],[0,4784,1296,1],[1,4904,1776],
  // Thần đạo → bờ đông Tẩy Kiếm Trì
  [2,5632,2360],[1,5944,2800,1],[3,6400,3256],[0,6416,3840],[2,6288,4224],
  // Qua cầu → sân ngoài Khóa Kiếm Môn
  [3,5464,4256,1],[1,4896,4448],[0,4152,4472,1]
];
export function encounters() {
  const units=[];
  camps.forEach(([type,x,y,guard],pack)=>{
    for (const s of [-1,1]) units.push({rank:'normal',type,x:x+s*46,y:y+s*[14,-18,8][pack%3],pack});
    if (guard) units.push({rank:'elite',type:0,x,y:y-72,pack});
  });
  [forge,tomb].forEach(([,x,y],i)=>units.push({rank:'mini',type:0,x,y,pack:40+i}));
  units.push({rank:'boss',type:0,x:throne.x,y:throne.y+65,pack:50});
  return units;
}

// Radii of the feet, independent of the height of each sprite. The third
// value cuts corners on the stone bases in the same 2:1 plan as stoneCourse.
const feet={
  forge:[163,20.5,29.52,-5],tomb:[150,20.5,29.52,-5],guardian:[55,18,18],
  hilt:[26,12],tablet:[42,11,13.44],marker:[14,6,4.48],
  great:[35,12,15.4],lamp:[18,8,7.92],stele:[28,10.5,12.32,-1],
  sentinel:sentinelFoot,brazier:[23,8],anvil:[30,11],trough:[52,18],coal:[52,18],
  grave:[32,11],censer:[27,11,8.64],cairn:[54,17,0,-10],sword:[7,3]
};
export function footprints(p){
  if(p.kind==='weaponStand')return [-55,55].map(dx=>[p.x+dx,p.y,10,6]);
  if(p.kind==='rack')return [-65,67].map(dx=>[p.x+dx,p.y,5,6]);
  if(p.kind==='tip'){
    const {length,angle,projection,edge}=brokenSword;
    const n=Math.ceil(length/cell);
    // Keep the very last tip on the grid even if it falls between rows.
    return Array.from({length:n+1},(_,i)=>{
      const d=i*length/n;
      const j=edge.findIndex(([,v],j)=>j>0&&v>=d);
      const [a,u]=edge[j-1],[b,v]=edge[j];
      const width=projection*(a+(b-a)*(d-u)/(v-u));
      // Centre between the top face (-4) and the underside of the steel.
      return [p.x-d*Math.cos(angle),p.y-2-d*Math.sin(angle),cell+1,Math.max(cell,width+2)];
    });
  }
  if(p.kind==='throne')return [[p.x,p.y,throne.half,throne.depth,36]];
  if(p.pillar)return [[p.x,p.y,24,11,9]];
  if(p.fallen)return [[p.x,p.y,39,14,18]];
  if(p.kind==='cord')return [];
  if(p.kind==='gate')return [-1,1].map(s=>[p.x+s*150*p.size,p.y-5*p.size,36*p.size,17.5*p.size,17.28*p.size]);
  const [w,h,cut=0,dy=0]=p.w?[p.w*.105,p.w*.05]:feet[p.kind], k=p.scale??1;
  return [[p.x,p.y+dy*k,w*k,h*k,cut*k]];
}

function plant(solid,road,margin){
  const props=[];
  function add(kind,x,y,extra={}){
    const p={kind,x:Math.round(x),y:Math.round(y),flip:false,variant:0,...extra};
    props.push(p);
    for(const [cx,cy,w,h,cut] of footprints(p)){
      for(let v=Math.ceil((cy-h)/cell)*cell;v<=cy+h;v+=cell){
        for(let u=Math.ceil((cx-w)/cell)*cell;u<=cx+w;u+=cell){
          const dx=Math.abs(u-cx),dy=Math.abs(v-cy);
          if(cut?dx<=w&&dy<=h&&dx+2*dy<=w+2*h-cut:(dx/w)**2+(dy/h)**2<=1)solid[at(u,v)]=1;
        }
      }
      solid[at(cx,cy)]=1;
    }
  }
  for(const gate of gates)add('gate',gate.x,gate.y,gate);
  add('forge',...local(forge,0,-203));
  add('tomb',...local(tomb,0,-203));
  for(const d of [-1,1]){
    const place=(site,kind,x,y,scale=1,variant=0)=>add(kind,...local(site,d*x,y),{scale,variant,flip:d>0});
    place(entry,'guardian',340,-41,.86);
    place(entry,'censer',186,100);
    place(entry,'lamp',329,81);

    place(crossing,'lamp',110,-163);
    // Stagger the courses so the crowns show through the preceding gaps.
    for(const side of [-1,1]){
      const rows=side<0?[
        [[150,211],[310,211],[461,211]],
        [[230,395],[390,303]],
        [[143,444],[315,428],[480,381]],
        [[395,446],[545,328],[548,164]]
      ]:[
        [[150,320],[310,320],[590,230]],
        [[231,355],[405,364]],
        [[145,395],[320,395],[499,369]],
        [[230,427],[405,415],[550,337]]
      ];
      rows.forEach((positions,row)=>positions.forEach(([x,y],i)=>{
        const fallen=row===3&&i===(side<0?0:1);
        const height=[170,130,95,60][row];
        const variant=(i*2+row+(d>0?2:0)+(side>0?3:0))%6;
        add('tablet',...local(forest,d*x,side*y),{
          height,row,variant,fallen,scale:fallen?1:height/156,
          lean:row<2?0:d*(i%2?-.13:.18)
        });
      }));
    }
    place(forest,'cord',230,-210);
    place(forest,'lamp',218,123);
    place(lock,'lamp',198,-61);
    place(tomb,'lamp',190,294);
    place(tomb,'censer',122,294);
    wardRows.forEach(({dx,y},variant)=>add('sentinel',avenue[0]+d*dx,y,{variant}));
    for(const [i,y] of [-132,-34,222].entries())place(tomb,'stele',i===2?405:296,y,1,i+(d>0?1:0));
    place(forge,'brazier',179,201);
    place(forge,'anvil',305,-83);
    place(forge,'weaponStand',327,-173);
    place(forge,d<0?'trough':'coal',306,199);
    add('censer',plans[2][0]+d*127,plans[2][1]-174);
    add('lamp',plans[2][0]+327,plans[2][1]+d*128);

    for(const dy of [-210,220])add('lamp',...local(summit,d*276,dy),{pillar:true});
    for(const index of [1,3]){
      const [x,y]=landing(index,d<0?'w':'e');
      const label=index===1?(d<0?'← Táng Kiếm Cốc':'Lối tắt đến cổng →'):(d<0?'← Tây Kiếm Lư':'Đông Kiếm Mộ →');
      add('marker',x+d*65,y+(index===1?115:-113),{label});
    }
  }
  add('throne',throne.x,throne.y);
  for(const d of [-1,1]){
    // The sockets follow the outer faces of the dodecagonal stair.
    [[228,-310],[417,-242],[517,-136],[571,-60],[474,233]].forEach(([x,y],variant)=>
      add('great',...local(summit,d*x,y),{variant,flip:d>0}));
  }

  // The root collar determines collision. A leaning elder can spread far
  // beyond it. Choose the direction of growth independently at each socket.
  function grove(site,kind,variety,points){
    points.forEach(([dx,dy,w,lean,elder=false,windPruned=false],i)=>{
      const [x,y]=local(site,dx,dy);
      add(kind,x,y,{w,variety,lean,elder,windPruned,variant:i,white:site===tomb});
    });
  }
  grove(entry,'ember','maple',[[-462,-48,201,1,true],[-427,114,129,-1],[462,-48,209,-1,true],[427,114,134,1]]);
  add('hilt',...local(crossing,...brokenSword.hilt));
  add('tip',...local(crossing,...brokenSword.tip));

  grove(valley,'dead','scar',[[784,248,142,1],[808,-152,208,-1,true]]);
  const [cx,cy]=plans[2],units=encounters();
  for(let row=0;row<4;row++){
    const n=[15,18,20,21][row];
    for(let i=0;i<n;i++){
      const angle=(i+.25+.5*(row%2))*2*Math.PI/n;
      const x=Math.round(cx+(309+row*114)*Math.cos(angle));
      const y=Math.round(cy+(239+row*69)*Math.sin(angle));
      if(road[at(x,y)]<shoulderRadius||margin[at(x,y)]<46)continue;
      if(units.some(u=>Math.hypot((u.x-x)/75,(u.y-y)/60)<1))continue;
      if(props.some(p=>Math.hypot((p.x-x)/96,(p.y-y)/80)<1))continue;
      add('grave',x,y,{row,angle,variant:i});
    }
  }
  grove(valley,'dead','scar',[[-800,-152,166,-1],[-720,-256,215,1,true],[-560,-312,135,1]]);

  grove(spring,'pine','willow',[[-720,-264,152,-1],[-640,-320,211,1,true],[-800,-168,124,-1]]);
  add('rack',dock.x,dock.y+14);
  // Wind from the open water prunes the road side of the eastern willows.
  grove(spring,'pine','willow',[[884,-40,178,1,false,true],[906,92,130,1,false,true]]);
  grove(forest,'pine','pine',[[-700,-304,178,1,true],[-792,-248,140,-1],
    [700,-304,185,-1,true],[780,-224,144,1]]);
  grove(forge,'ember','cinder',[[-405,-257,222,-1,true],[405,-257,222,1,true]]);
  grove(tomb,'dead','plum',[[368,-296,174,-1],[480,-216,221,1,true],[560,-126,126,1],
    [-480,-224,198,-1,true],[-320,-344,139,1]]);
  // Sparse windbreaks on the outside of the bends. Leave the gate piers,
  // the duelling floor and the foreground of the broken sword open.
  grove(crossing,'pine','pine',[[-126,-352,184,-1,true],[220,-328,121,1],
    [884,176,132,1],[1380,656,159,-1],[1580,536,97,1]]);
  grove(entry,'ember','maple',[[-4,-688,120,-1]]);
  grove(forge,'dead','scar',[[-620,568,129,-1]]);
  grove(forest,'pine','pine',[[-1036,-200,124,-1],[796,328,138,1]]);
  grove(tomb,'dead','plum',[[-644,-136,129,-1]]);
  grove(spring,'pine','willow',[[-680,240,158,-1]]);
  grove(spring,'pine','pine',[[682,-1080,155,1]]);
  for(const [i,dx] of [-219,-160,-98,-39,34,105,166,220].entries()){
    const y=mound.y-Math.round(mound.height*Math.sqrt(1-(dx/mound.rx)**2))+33+(i%3)*7;
    add('sword',mound.x+dx,y,{variant:i,cluster:mound.x});
  }

  return props.sort((a,b)=>a.y-b.y);
}
