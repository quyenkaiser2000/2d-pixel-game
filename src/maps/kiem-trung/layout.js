import {field} from '../tong-mon/terrain-field.js';

/* Kiếm Trủng: thung lũng chôn kiếm. Từ cổng nam lên bi lâm, hai điện canh mộ ở tây và đông, Vạn Kiếm Đài ở cực bắc.
   Máy chủ và máy khách dùng chung lưới này để tính chỗ đi được. */
export const mapWidth=7200, mapHeight=5760, cell=8, cols=mapWidth/cell+1, rows=mapHeight/cell+1;
// Only survey points scale. Keep building dimensions and offsets in world pixels.
const point=(x,y)=>[x*1.5,y*1.5];
export const spawn=point(2400,3496);
export const altar={x:3600,y:960,rx:470,ry:292};
export const throne={x:altar.x,y:altar.y-332,half:142,depth:34};
export const pool={x:5844,y:3984,rx:420,ry:230};
export const ROCK=0, LAND=1, ROAD=2, WATER=3;

export const sites=[
  ['Kiếm Trủng Khẩu',...spawn,430,232],
  ['Đoạn Kiếm Lộ',...point(2400,2848),560,318],
  ['Táng Kiếm Cốc',...point(984,2704),712,408],
  ['Tẩy Kiếm Trì',...point(3840,2704),736,420],
  ['Vạn Kiếm Bi Lâm',...point(2400,2040),770,408],
  ['Tây Kiếm Lư',...point(896,1584),498,322],
  ['Đông Kiếm Mộ',...point(3904,1584),498,322],
  ['Khóa Kiếm Môn',...point(2400,1344),430,208],
  ['Vạn Kiếm Đài',altar.x,altar.y,790,452]
].map(([name,x,y,w,h])=>[name,x,y,w*1.3,h*1.3]);
export const [entry,crossing,valley,spring,forest,forge,tomb,lock,summit]=sites;
export const local=([,x,y],dx=0,dy=0)=>[x+dx,y+dy];
export const gates=[
  {x:entry[1],y:entry[2]-173,size:1,sealed:false},
  // Keep the lintel south of the altar steps. The seal meets the front of both plinths.
  {x:lock[1],y:lock[2]-158,size:1.18,sealed:true}
];
export const sealY=gates[1].y+4;
// Điểm dẫn đường của Tẩy Kiếm Trì nằm trên đường phía nam hồ, không ở giữa nước.
export const markers=sites.map(([name,x,y])=>({name,x,y:name==='Tẩy Kiếm Trì'?pool.y+400:y,kind:'site'}));
export function zoneAt(x,y) {
  let best=Infinity, label;
  for (const [name,u,v] of sites) {
    const d=(x-u)**2+(y-v)**2;
    if (d<best) { best=d; label=name; }
  }
  return label;
}
export const plans=[
  [...local(entry,0,19),284,133,81,121,20,'#8adccc','n'],
  [...local(crossing),246,137,116,146,0,'#8dc5ce','nsew'],
  [...local(valley,17),174,96,30,137,0,'#ffc48c','ne'],
  [...local(forest),303,172,92,208,0,'#8de3d8','nesw'],
  [...local(forge,0,4),243,162,54,119,35,'#ffad58','es'],
  [...local(tomb,0,50),211,208,0,125,-14,'#c3afff','ws'],
  [...local(lock,0,-24),252,176,62,134,16,'#79dbf8','ns']
];
export function onCourt(x,y,pad=0){
  return plans.some(([a,b,w,h,cut])=>{
    const u=Math.abs(x-a)-w,v=Math.abs(y-b)-h;
    return u<pad&&v<pad&&u+v*2<3*pad-cut;
  });
}

export const mound={x:tomb[1],y:tomb[2]-404,rx:260,height:180};
export const brokenSword={hilt:[278,-155],tip:[-176,-177],length:211,angle:-.19};

export const roadRadius=48, stairOffset=40, stairRun=37;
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
export const paths=[
  [...approach(0,'n'),...arrive(1,'s')],
  [...approach(1,'w'),point(1600,2830),...arrive(2,'e')],
  [...approach(2,'n'),point(800,2380),point(720,2060),...arrive(4,'s')],
  [...approach(4,'e'),point(1620,1880),...arrive(3,'w')],
  [...approach(1,'e'),point(3200,2860),junction],
  [junction,[pool.x+552,bridge.y],[pool.x+621,pool.y+210],[pool.x+612,pool.y-320],local(tomb,392,1024),local(tomb,0,1012),avenue],
  [...approach(5,'w'),point(3180,1880),...arrive(3,'e')],
  [...approach(1,'n'),...arrive(3,'s')],
  [landing(3,'n'),landing(6,'s')],
  [landing(6,'n'),[altar.x,altar.y+altar.ry]],
  [junction,[junction[0],pool.y+380]]
].map(roundRoad);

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
        const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/length)), k=at(x,y);
        road[k]=Math.min(road[k],Math.hypot(x-ax-t*dx,y-ay-t*dy));
      }
  }
  for (let j=0,k=0;j<rows;j++) for (let i=0;i<cols;i++,k++) {
    const x=i*cell, y=j*cell;
    road[k]=Math.min(road[k],Math.max(0,Math.hypot(x-fork[0],y-fork[1])-fork[2]+roadRadius));
    let m=-900;
    for (const [,u,v,w,h] of sites) {
      const dx=(x-u)/w, dy=(y-v)/h;
      if (Math.abs(dx)<1.5 && Math.abs(dy)<1.7) m=Math.max(m,(1-Math.hypot(dx,dy))*Math.min(w,h));
    }
    m=Math.max(m,147-road[k]);
    m+=(field(x/190,y/120,811)-.5)*118+(field(x/52,y/38,812)-.5)*40+(field(x/17,y/13,813)-.5)*12;
    const ax=Math.abs(x-altar.x),ay=y-altar.y;
    if(ax<1200&&ay<520){
      const rock=(field(ax/85,y/64,162)-.5)*64;
      const wall=Math.min(744-ax,433+ay-.00037*ax*ax)+rock;
      m=Math.min(m,wall+Math.max(0,ay-320)*2);
      m=Math.max(m,Math.min(660-ax,385+ay-.00035*ax*ax,280-ay));
    }
    const tx=x-tomb[1],ty=y-tomb[2];
    if(Math.abs(tx)<440&&ty>0&&ty<1050){
      const shoulder=224-Math.abs(tx)+field(x/86,y/63,513)*44;
      m=Math.max(m,Math.min(shoulder,1010-ty,ty+32));
    }
    // The gorge meets both plinths and opens into the forecourt below.
    const offset=Math.abs(x-gates[1].x),dy=y-sealY;
    if(offset<1200&&dy>-486&&dy<600){
      const width=dy<0?149+Math.max(0,-dy-16)*.23+Math.max(0,-dy-273)*4:
        149+Math.min(194,Math.max(0,dy-12)*2.9)+Math.max(0,dy-310)*2.8;
      const striation=(field(x/58,y/70,68)-.5)*39*Math.min(1,Math.abs(dy)/60);
      m=Math.min(m,width+striation-offset);
    }
    // Pinch the northern pass into the two gate piers. Keep a clear landing
    // between the piers and the north stair.
    const gate=gates[0],depth=y-gate.y;
    if(depth>=-245&&depth<=120){
      const width=170+Math.max(0,Math.abs(depth)-8)*(depth<0?2:6);
      m=Math.max(m,Math.min(42,Math.max(0,depth)*3+170-Math.abs(x-gate.x)));
      m=Math.min(m,width-Math.abs(x-gate.x));
    }
    const u=x-pool.x,v=y-pool.y;
    const water=lakeDepth(x,y);
    if(Math.abs(u)<700&&Math.abs(v)<700){
      // Extend the ridge to the water, and pinch the outlet at the south wall.
      const north=v+202-Math.abs(u)*.16+7*Math.sin(u/53);
      m=Math.min(m,Math.max(north,Math.abs(u)-358,120-road[k]));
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
  return cache={margin,road,shore,solid,props};
}

export function kindAt(x,y) {
  if (!(x>=0 && y>=0 && x<=mapWidth && y<=mapHeight)) return ROCK;
  const {margin,road,shore}=landscape(), k=at(x,y);
  return margin[k]<6?ROCK:shore[k]>=0?WATER:road[k]<=roadRadius?ROAD:LAND;
}
export function canWalk(x,y,open=true) {
  if (!(x>=0 && y>=0 && x<=mapWidth && y<=mapHeight)) return false;
  if (!open && y<sealY && Math.abs(x-spawn[0])<1010*1.5) return false;
  return !landscape().solid[at(x,y)];
}

// Nơi quái đứng. Quái thường đi đôi, chốt có Kiếm Nô canh.
export const camps=[
  [1,2300,3010],[0,2540,2800,1],[2,2080,2790],[3,2720,2960],
  [1,1590,2820],[2,1240,2560,1],[0,900,2890],[1,640,2660],[3,1220,2870,1],[0,790,2360],
  [2,3190,2880],[3,3560,2470,1],[0,4250,2940],[2,4390,2600],[1,3500,2790,1],[3,4170,2300],
  [0,2110,2200],[1,2720,2180,1],[2,2010,1890,1],[3,2820,1900],[0,2400,1760,1],
  [1,1420,1740],[2,3400,1740]
].map(([type,x,y,...extra])=>[type,...point(x,y),...extra]);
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
  sentinel:[36,14,12],brazier:[23,8],anvil:[30,11],trough:[52,18],coal:[52,18],
  grave:[32,11],censer:[27,11,8.64],cairn:[54,17,0,-10],sword:[7,3]
};
export function footprints(p){
  if(p.kind==='weaponStand')return [-55,55].map(dx=>[p.x+dx,p.y,10,6]);
  if(p.kind==='rack')return [-65,67].map(dx=>[p.x+dx,p.y,5,6]);
  if(p.kind==='tip'){
    const {length,angle}=brokenSword;
    return Array.from({length:16},(_,i)=>{
      const d=(i+.5)*length/16;
      return [p.x-d*Math.cos(angle),p.y-d*Math.sin(angle),11,Math.max(5,17-i*.65)];
    });
  }
  if(p.kind==='throne')return [[p.x,p.y,throne.half,throne.depth,36]];
  if(p.pillar)return [[p.x,p.y,24,11,9]];
  if(p.fallen)return [[p.x,p.y,39,14]];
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
    place(entry,'lamp',329,47);

    place(crossing,'lamp',110,-163);
    // Stagger the courses so the crowns show through the preceding gaps.
    for(const side of [-1,1]){
      const rows=side<0?[
        [[150,211],[310,211],[461,211]],
        [[230,395],[390,303]],
        [[143,444],[315,428],[480,381]],
        [[395,446],[545,328],[548,129]]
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
    for(let i=0;i<4;i++)add('sentinel',avenue[0]+d*141,avenue[1]+149+i*141,{flip:d>0,variant:i});
    for(const [i,y] of [-132,-34,222].entries())place(tomb,'stele',296,y,1,i+(d>0?1:0));
    place(forge,'brazier',179,201);
    place(forge,'anvil',305,-83);
    place(forge,'weaponStand',327,-173);
    place(forge,d<0?'trough':'coal',306,199);
    add('censer',plans[2][0]+d*127,plans[2][1]-174);
    add('lamp',plans[2][0]+520,plans[2][1]+53+d*128);

    for(const dy of [-210,220])add('lamp',...local(summit,d*276,dy),{pillar:true});
    for(const index of [1,3]){
      const [x,y]=landing(index,d<0?'w':'e');
      const label=index===1?(d<0?'← Táng Kiếm Cốc':'Tẩy Kiếm Trì →'):(d<0?'← Tây Kiếm Lư':'Đông Kiếm Mộ →');
      add('marker',x+d*65,y+(index===1?115:-113),{label});
    }
  }
  add('throne',throne.x,throne.y);
  for(const d of [-1,1]){
    // The sockets follow the outer faces of the dodecagonal stair.
    [[247,-303],[417,-242],[526,-126],[571,0],[564,136]].forEach(([x,y],variant)=>
      add('great',...local(summit,d*x,y),{variant,flip:d>0}));
  }

  function grove(site,kind,points){
    points.forEach(([dx,dy,w],i)=>{
      const [x,y]=local(site,dx,dy);
      add(kind,x,y,{w,size:w,planY:y,variant:i,flip:!!(i%2),white:site===tomb});
    });
  }
  grove(entry,'ember',[[-462,-48,201],[-427,114,129]]);
  grove(entry,'ember',[[462,-48,209],[427,114,134]]);
  add('hilt',...local(crossing,...brokenSword.hilt));
  add('tip',...local(crossing,...brokenSword.tip));

  grove(valley,'dead',[[480,400,142],[640,392,208]]);
  const [cx,cy]=plans[2],units=encounters();
  for(let row=0;row<4;row++){
    const n=[15,18,20,21][row];
    for(let i=0;i<n;i++){
      const angle=(i+.25+.5*(row%2))*2*Math.PI/n;
      const x=Math.round(cx+(309+row*114)*Math.cos(angle));
      const y=Math.round(cy+(239+row*69)*Math.sin(angle));
      if(road[at(x,y)]<125||margin[at(x,y)]<46)continue;
      if(units.some(u=>Math.hypot((u.x-x)/75,(u.y-y)/60)<1))continue;
      if(props.some(p=>Math.hypot((p.x-x)/96,(p.y-y)/80)<1))continue;
      add('grave',x,y,{row,angle,variant:i});
    }
  }
  grove(valley,'dead',[[-800,-152,166],[-720,-256,215],[-560,-312,135]]);

  grove(spring,'pine',[[-720,-264,152],[-640,-320,211],[-800,-168,124]]);
  add('rack',dock.x,dock.y+14);
  grove(spring,'pine',[[832,-24,178],[906,92,130]]);


  grove(forest,'pine',[[-700,-304,178],[-830,-262,140]]);
  grove(forest,'pine',[[700,-304,185],[780,-224,144]]);
  grove(forge,'ember',[[-405,-257,222],[405,-257,222]]);
  grove(tomb,'dead',[[320,-280,174],[480,-216,221],[560,-126,126]]);
  grove(tomb,'dead',[[-480,-224,198],[-320,-344,139]]);
  for(const [i,dx] of [-219,-160,-98,-39,34,105,166,220].entries()){
    const y=mound.y-Math.round(mound.height*Math.sqrt(1-(dx/mound.rx)**2))+33+(i%3)*7;
    add('sword',mound.x+dx,y,{variant:i*2,flip:true,cluster:mound.x});
  }

  return props.sort((a,b)=>a.y-b.y);
}
