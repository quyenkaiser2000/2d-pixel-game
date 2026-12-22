import {randomFrom} from '../../engine/pixels.js';
import {sampleChannel} from '../snow-river.js';
import {courts,terraces,wallAt,onPavement,backRun} from './court-plan.js';
export {courts};

export const mapWidth=7800,mapHeight=6000,cell=8,cols=mapWidth/cell,rows=mapHeight/cell;
export const spawn=[3900,5496], throne=[3900,840], sealY=1432;
export const sealLamps={y:sealY+208,offset:142};
export const sites=[
  ['Địa Cung Khẩu',...spawn],['Phế Tích Cổ Thành',3900,4632],
  ['Hắc Nham Thạch Lâm',1256,3280],['Xích Hỏa Dung Hồ',6216,3240],
  ['Hỏa Ngục Tây Điện',1536,1656],['Dung Nham Đông Điện',6280,1624],
  ['Phong Ấn Đại Môn',3900,1576],['Ma Viên Điện',...throne],['Cầu Huyền Thiết',3900,3352]
];
export const markers=sites.map(([name,x,y])=>({name,x,y,kind:'site'}));
export function zoneAt(x,y){
  let best=Infinity,label;
  for(const [name,u,v] of sites){
    const d=(x-u)**2+(y-v)**2;
    if(d<best){best=d;label=name;}
  }
  return label;
}
export const paths=[
  [spawn,[3900,5096],[3816,4904],[3900,4632]],
  [[3900,4632],[3416,4560],[3160,4632],[2872,4800],[2368,4800],[1864,4672],[1544,4296],[944,4104],[704,3712],[952,3480],[1256,3280],[1440,2880],[1176,2600],[1240,2176],[1536,1936],[1536,1656]],
  [[1544,4296],[2152,3976],[2504,3576],[2128,3112],[2144,2656],[1816,2144],[1536,1936]],
  [[1256,3280],[1624,3384],[2128,3112]],
  [[3900,4632],[4440,4544],[4800,4384],[5432,4384],[5792,4584],[6616,4512],[7032,4104],[7096,3496],[6856,3240],[6496,3240],[6216,3240]],
  [[5432,4384],[5176,4048],[5440,3624],[5432,3240],[5632,3240],[6216,3240]],
  [[7096,3496],[7280,2920],[6984,2312],[6568,2064],[6280,1920],[6280,1624]],
  [[5432,3240],[5432,3144],[5520,2904],[5312,2528],[5848,2048],[6280,1920]],
  [[2504,3576],[2856,3464],[3352,3464],[3488,3352],[4288,3352],[4680,3160],[4776,2904],[5520,2904]],
  [[1536,1656],[1952,1600],[2240,1864],[2792,1864],[3192,2064],[3576,1800],[3900,1752],[3900,1432],throne],
  [[6280,1624],[5840,1504],[5520,1752],[4856,1752],[4440,1944],[3900,1752]],
  [[3192,2064],[2840,2424],[3032,2832],[3488,3352]],
  [[4440,1944],[4656,2456],[4416,2776],[4680,3160]]
];
// The long reaches bend away from the landings. Sample in world units for
// both banks, including where the river leaves the border of the map.
export const rivers=[
  [[0,2776,-.3],[950,2312,0],[1864,2520,0],[2400,2512,.2],[3080,2672,.8],[3464,3104,0],[3864,2864,-1],[4800,2616,0],[6000,1424,-1]],
  [[0,4768,.4],[990,5352,0],[1752,5200,0],[2400,4944,.3],[2856,5232,.3],[3400,4928,-.06],[4384,5112,0],[5040,5456,.8],[6000,6616,.9]],
  [[1936,3912,0],[2648,3704,.36],[3352,3900,0],[4040,4096,-.2],[4256,4064,0]]
];
export const bridges=[[3104,3464,368,120],[5240,2904,392,112],[2616,4800,392,120],[5112,4384,400,120],[2520,1864,360,112],[5200,1752,400,120],
  [3900,3352,528,144],[5752,3240,592,112],[6656,3240,432,112]];
export const falls=[[6208,2656,220,96],[6416,2720,164,46],[3376,536,206,64],[4424,536,206,64]];
export const RIDGE=0,ASH=1,ROAD=2,LAVA=3,DECK=4;
const key=(x,y)=>Math.round(y/cell)*cols+Math.round(x/cell);
export function bridgeFrame(w,h){
  const end=w/2-10,r=h/2,count=w>=420?6:4;
  const posts=Array.from({length:count+1},(_,i)=>Math.round(end*(2*i/count-1)));
  return {end,r,posts};
}

function blockBridgeRails(solid){
  for(const [x,y,w,h] of bridges){
    const {end,r,posts}=bridgeFrame(w,h);
    for(const side of [-1,1]){
      const railY=y+side*r;
      // Sample in world space, including the part of each foot on the bank.
      for(let v=Math.ceil((railY-16)/cell)*cell;v<=railY+16;v+=cell){
        for(let u=Math.ceil((x-end-18)/cell)*cell;u<=x+end+18;u+=cell){
          const dx=u-x,dy=Math.abs(v-railY);
          if((Math.abs(dx)<=end && dy<=12) ||
             posts.some(p=>Math.abs(dx-p)<=18 && Math.abs(dx-p)+dy<=28))
            solid[key(u,v)]=1;
        }
      }
    }
  }
}
let cache;
// Exclude isolated pockets between the banks, walls and rock. In particular,
// a dash or a target search must never land in a cell with no route back.
function retainPaths(grid,solid){
  const queue=new Uint32Array(grid.length);
  let end=0;
  function visit(i){
    if(!solid[i]&&(grid[i]===ASH||grid[i]===ROAD||grid[i]===DECK)){
      solid[i]=2;
      queue[end++]=i;
    }
  }
  visit(key(...spawn));
  for(let n=0;n<end;n++){
    const i=queue[n];
    if(i%cols)visit(i-1);
    if(i%cols!==cols-1)visit(i+1);
    if(i>=cols)visit(i-cols);
    if(i<grid.length-cols)visit(i+cols);
  }
  for(let i=0;i<solid.length;i++)solid[i]=solid[i]===2?0:1;
}
export function landscape(){
  if(cache)return cache;
  const grid=new Uint8Array(cols*rows),solid=new Uint8Array(grid.length),props=[];
  const at=(x,y)=>x>=0&&x<mapWidth-4&&y>=0&&y<mapHeight-4?grid[key(x,y)]:RIDGE;
  function oval(x,y,w,h,k,rough=.08,target=grid){
    for(let j=Math.max(0,Math.floor((y-1.25*h)/8));j<rows&&j*8<=y+1.25*h;j++)
      for(let i=Math.max(0,Math.floor((x-1.25*w)/8));i<cols&&i*8<=x+1.25*w;i++){
        const d=((i*8-x)/w)**2+((j*8-y)/h)**2;
        if(d<.7||d<1.32&&d<1+rough*(Math.sin(i*.25+j*.13)+Math.sin(j*.39-i*.12)+.34*Math.cos(i*.68+j*.4)))target[j*cols+i]=k;
      }
  }
  for(const [k,r] of [[ASH,245],[ROAD,62]]){
    if(k===ROAD){
      for(const [x,y,w,h] of courts)oval(x,y,w+230,h+195,ASH);
      for(const [x,y,w,h] of [[3900,808,748,534],[1432,3216,896,672],[6240,3176,1120,904],
        [2040,4352,532,482],[5760,4112,560,408],[1400,2352,504,440],[6736,2352,536,496],
        [3496,2288,500,392],[4144,2416,488,480],[3920,4960,488,560]])oval(x,y,w,h,ASH);
    }
    for(const route of paths)for(let i=1;i<route.length;i++){
      const [x,y]=route[i-1],dx=route[i][0]-x,dy=route[i][1]-y,n=Math.ceil(Math.hypot(dx,dy)/24);
      for(let j=0;j<=n;j++){
        const u=x+j*dx/n,v=y+j*dy/n,w=r*(1+.1*Math.cos((u+v)/83));
        oval(u,v,w,w,k);
      }
    }
  }
  for(const river of rivers)for(let y=river[0][0],i=0;y<=river.at(-1)[0];y+=8){
    if(y>river[i+1][0])i++;
    const x=sampleChannel(y,i,river),w=(river===rivers[2]?150:98)+17*Math.sin(y/103)+9*Math.cos(y/37);
    oval(x,y,w,52,LAVA,.09);
  }
  oval(6216,3192,584,424,LAVA,.052);
  oval(6216,3240,218,158,ASH,.075);
  for(const [x,y] of falls){
    oval(x,y-125,248,179,RIDGE,.05);
    oval(x,y+242,137,122,LAVA);
  }
  for(const [x,y,w,h] of bridges)
    for(let v=y-h/2;v<=y+h/2;v+=8)for(let u=x-w/2;u<=x+w/2;u+=8)grid[key(u,v)]=DECK;
  for(const p of terraces){
    const pad=backRun+cell;
    for(let y=Math.floor((p.y-p.h-pad)/cell)*cell;y<=p.y+p.h+pad;y+=cell)
      for(let x=Math.floor((p.x-p.w-pad)/cell)*cell;x<=p.x+p.w+pad;x+=cell){
        // Both fall basins abut the throne. Only exposed lava is hazardous,
        // never the pavement that overlaps the raw elliptical pool.
        if(at(x,y)===LAVA&&onPavement(p,x,y))grid[key(x,y)]=ASH;
        if(wallAt(p,x,y,cell/2))solid[key(x,y)]=1;
      }
  }
  // Reserve the full projected sprite, not just the cell under its centre.
  // Guard one extra sample on each side for the interpolated bank pixels.
  function dry(left,top,right,bottom){
    for(let y=Math.floor(top/cell)*cell;y<=Math.ceil(bottom/cell)*cell;y+=cell)
      for(let x=Math.floor(left/cell)*cell;x<=Math.ceil(right/cell)*cell;x+=cell)
        if(at(x,y)>=LAVA)return false;
    return true;
  }
  const rng=randomFrom(13097);
  function prop(kind,x,y,size,block=0,flip=false,text){
    const variant=Math.floor(rng()*12);
    const width=size;
    if(['tree','needle','gem','spire'].includes(kind)){
      const radius=size*.71,top=y-size*1.53;
      if(!dry(x-radius,top,x+radius,y+size*.2))return;
      if(y<1270&&Math.abs(x-1536)<225||y<1240&&Math.abs(x-6280)<180)return;
      if(kind==='spire'&&props.some(p=>p.kind==='tree'&&p.y>top&&p.y<y&&Math.abs(p.x-x)<size*.48+14))return;
    }
    props.push({kind,x,y,size,width,flip,text,variant});
    if(['jail','ruin','idol','forge'].includes(kind)){
      // The front stair remains accessible. Block the full rectangular
      // masonry instead of leaving two walkable corners inside the walls.
      const half=size*(kind==='forge'?.42:.49);
      for(let v=y-64;v<=y;v+=cell)for(let u=x-half;u<=x+half;u+=cell)solid[key(u,v)]=1;
    }else if(block)oval(x,y,block,Math.max(8,block*.39),1,0,solid);
  }
  for(const [x,y,size] of [[3900,5304,296],[throne[0],sealY,352]]){
    prop('gate',x,y,size);
    for(const s of [-1,1]){
      oval(x+s*.28*size,y-9,size*.103,24,1,0,solid);
      prop('lion',x+s*.61*size,y+(y===sealY?25:7),size*.34,size*.125,s<0);
    }
  }
  prop('idol',3900,656,336,152);
  prop('jail',1536,1504,364,165);
  prop('forge',6280,1472,257,102);
  prop('spire',6216,3192,86,29);
  for(const s of [-1,1]){
    for(const [x,y,dx] of [[3900,604,279],[3900,1016,335],[1536,1464,254],[6280,1440,248],[3900,4792,294]])
      prop('spire',x+s*dx,y,96,39);
    for(const [x,y,dx] of [[3900,5584,160],[3840,4960,114],[3900,4744,186],[throne[0],sealLamps.y,sealLamps.offset],
      [1536,1792,211],[6280,1752,211],[3900,1104,154],[6216,3312,88]])prop('brazier',x+s*dx,y,74,15);
    prop('ruin',3900+s*235,4472+s*8,264,113,s<0);
    prop('tree',3900+s*321,5464,206,29,s<0);
    // Both side stairs need a clear approach beneath the ruined galleries.
    prop('tree',3900+s*442,4784,184,27,s>0);
    prop('tree',1536+s*401,1504,157,20,s<0);
    prop('lion',6280+s*182,1544,94,41,s<0);
  }
  for(const [x,y,text] of [[3672,5136,'Cổ Thành ↑'],[3440,4464,'← Thạch Lâm'],[4392,4456,'Dung Hồ →'],
    [1160,3176,'Tây Điện ↑'],[5344,3104,'Đông Điện ↑'],[3224,3224,'Cầu Huyền Thiết →'],
    [3752,1904,'Ma Viên Điện ↑'],[1800,1936,'Tây Điện ↑'],[6440,1896,'Đông Điện ↑']])prop('sign',x,y,74,8,false,text);
  for(const [x,y,w] of [[1000,3152,190],[1200,3032,164],[1552,3184,210],[1184,3512,147],[1736,3560,185],[776,3312,135],[1976,2944,128]]){
    prop('needle',x,y,w,w*.32);
    prop('gem',x+54,y+18,63,22);
  }
  // The basalt wall is painted from the grid now. Preserve the original
  // random stream so the remaining trees and ore keep their positions.
  for(let y=24;y<mapHeight+140;y+=66)for(let x=0;x<mapWidth+70;x+=95){
    const u=x+Math.floor(rng()*69),v=y+Math.floor(rng()*52),k=at(u,v);
    if(k===RIDGE){
      if(falls.some(([a,b])=>Math.abs(a-u)<96&&v>b-50&&v<b+330))continue;
      let h=85+rng()*153;
      for(let j=15;j<h;j+=12)if(at(u,v-j)!==RIDGE){h=j;break;}
      if(h>=38)rng();
    }else if(k===ASH && rng()<.22 && !courts.some(([a,b,w,h])=>Math.abs(u-a)<w+94&&Math.abs(v-b)<h+80)
      && [at(u+62,v),at(u-62,v),at(u,v-76),at(u,v+56)].includes(RIDGE)
      && at(u,v-64)!==ROAD&&at(u,v-96)!==ROAD){
      const kind=rng()<.38?'gem':rng()<.46?'tree':'spire';
      prop(kind,u,v,kind==='tree'?109+rng()*77:kind==='gem'?29+rng()*39:59+rng()*35,14,rng()<.5);
    }
  }
  // Broken clusters of red maples and ore in the larger clearings.
  const scatter=randomFrom(4654);
  for(let i=0;i<2300;i++){
    const x=Math.floor(scatter()*mapWidth),y=Math.floor(scatter()*mapHeight);
    if(falls.some(([a,b])=>Math.abs(a-x)<280&&Math.abs(b-y)<260))continue;
    if(at(x,y)!==ASH||at(x,y-100)!==ASH||at(x,y-50)!==ASH)continue;
    if(courts.some(([a,b,w,h])=>Math.abs(x-a)<w+130&&Math.abs(y-b)<h+170))continue;
    if(props.some(p=>Math.abs(p.x-x)<166&&Math.abs(p.y-y)<128))continue;
    if([at(x+66,y),at(x-66,y),at(x,y+48),at(x-62,y-60),at(x+62,y-60)].includes(ROAD))continue;
    const kind=scatter()<.4?'tree':scatter()<.6?'gem':'needle';
    // Keep even the outer shoulder of a shard clear of the high rail lamps.
    const rail=bridges.some(([u,v,w,h])=>Math.abs(x-u)<w/2+72&&Math.abs(y-v)<h/2+85);
    prop(kind,x,y,kind==='tree'?144:kind==='gem'?61:rail?66:104,kind==='needle'?rail?20:31:17,scatter()<.5);
  }
  // The stone spouts project out over the strip between ridge and magma.
  // Keep the rock solid on both the client and the authority.
  for(const [x,y,h,w] of falls)oval(x,y+h*.41,w*.55+106,h*.56,1,0,solid);
  blockBridgeRails(solid);
  retainPaths(grid,solid);
  props.sort((a,b)=>a.y-b.y);
  return cache={grid,solid,at,props,dry};
}
export function canWalk(x,y,open=true){
  if(!open&&y<sealY&&Math.abs(x-3900)<920)return false;
  const {solid,at}=landscape(),kind=at(x,y);
  return (kind===ASH||kind===ROAD||kind===DECK)&&!solid[key(x,y)];
}

// Two beasts per camp. A guard shares the pack's attack budget at the
// guarded crossings. Keep spawn indices stable across client and server.
export const camps=[
  [0,3904,4796],[1,3904,4632,1],[3,3248,4600],[2,2152,4744,1],
  [3,1560,4296],[0,816,3880],[2,1256,3280,1],[2,1352,2808],
  [3,2112,3104],[1,2424,3616,1],[0,1512,1992],[1,2064,1688],
  [3,4680,4432],[1,5520,4424,1],[0,6416,4536],[3,7032,4064],
  [2,7088,3504,1],[0,6216,3192],[0,5440,3608],[2,5520,2904,1],
  [1,6992,2328],[3,6040,1960],[2,3192,2064],[1,4456,1944],
  [0,3904,1736,1]
];
export function encounters(){
  const units=[];
  camps.forEach(([type,x,y,guard],pack)=>{
    const vertical=[5,7,8,9,15,18,19].includes(pack);
    const dx=vertical?16:80,dy=vertical?80:[16,-24,8][pack%3];
    for(const s of [-1,1])units.push({rank:'normal',type,x:x+s*dx,y:y+s*dy,pack});
    if(guard)units.push({rank:'elite',type:0,x:x+(vertical?88:0),y:y-(vertical?0:80),pack});
  });
  [[1536,1656],[6280,1624]].forEach(([x,y],i)=>units.push({rank:'mini',type:0,x,y,pack:25+i}));
  units.push({rank:'boss',type:0,x:throne[0],y:throne[1],pack:27});
  return units;
}
