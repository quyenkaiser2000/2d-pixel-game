// Each planting bed shares its centre and footprint with the collision mask.
export const beds=[
  {x:3400,y:4882,scale:.83,model:0},
  {x:3800,y:4882,scale:.83,model:1},
];
export const fixtures=[];
function pair(kind,x,y,d,gate){
  for(const side of [-1,1])fixtures.push({kind,x:x+side*d,y,index:fixtures.length,size:96,gate});
}
pair('lamp',3600,4913,94);
pair('lamp',1580,1415,144,0);
for(const y of [698,1004])fixtures.push({kind:'lamp',x:2400,y,size:90,gate:1});
for(const [x,y,text] of [[3505,4770,'← Rừng Trúc'],[3695,4770,'Hang Nhện →'],[1370,3840,'Hồ Linh Tuyền ↑'],
  [6120,3100,'Đầm Lầy'],[4900,1850,'Rừng Độc ↑'],[1685,1500,'Cổ Thụ ↑'],[6050,4380,'Hang Nhện →']])
  fixtures.push({kind:'sign',x,y,text,size:60});

// Both thresholds draw their light back into the seal on the same room clock.
export const drawInMs=420;
export const releaseMs=1560;
// The room sends progress every 66 ms. Anchor once to its opening time and
// advance between packets, even if the player is looking away from the gate.
export function createSealClock(){
  let start;
  return (data,reduced,now)=>{
    if(!data?.open){start=undefined;return 0;}
    if(reduced || !Number.isFinite(data.openedAge) || data.openedAge>=releaseMs){
      start=-Infinity;
      return Infinity;
    }
    start??=now-Math.max(0,data.openedAge);
    return now-start;
  };
}

export function lampPower(p,age){
  return p.gate===undefined?1:Math.max(0,1-age/drawInMs);
}
