export const mapWidth=1512;
export const mapHeight=1160;
export const spawn=[744,243];

export const square={x:744,y:485,rx:269,ry:161};
export const stairs={x:747,top:655,bottom:820,width:124};
export const bell={kind:'bell',x:878,y:1027,w:308,rx:108,ry:49,type:'shrine',name:'Chuông Trấn Triều'};

export const quay=[
  [68,642],[164,668],[379,668],[430,682],
  [stairs.x-stairs.width/2,682],[stairs.x+stairs.width/2,682],
  [1052,682],[1101,668],[1342,668],[1452,642]
];

export const bank=[
  [54,96],[159,48],[1378,48],[1464,101],[1455,356],[1429,500],
  ...quay.slice().reverse(),[85,498],[52,417]
];

export const riverbed=[
  [282,892],[337,850],[451,827],[606,835],[668,796],[816,792],[870,823],
  [1034,810],[1167,813],[1254,862],[1271,960],[1221,1039],[1116,1088],
  [956,1089],[853,1115],[662,1106],[522,1096],[411,1062],[327,1022],[267,966]
];

export const buildings=[
  {kind:'gate',x:744,y:178,w:246,rx:0,ry:15,type:'gate',name:'Cổng Trấn'},
  {kind:'watch',x:277,y:260,w:128,rx:48,ry:26,flip:true,type:'tower',name:'Lầu Canh Tây'},
  {kind:'watch',x:1208,y:260,w:128,rx:48,ry:26,type:'tower',name:'Lầu Canh Đông'},
  {kind:'house',x:502,y:326,w:237,rx:91,ry:34,type:'hall',name:'Nhà Hội Thương'},
  {kind:'forge',x:990,y:326,w:228,rx:90,ry:28,type:'hall',name:'Lò Rèn Bến Nước'}
];

export const stalls=[
  {kind:'stallRed',x:410,y:449,w:103,rx:41,ry:17},
  {kind:'stallBlue',x:1078,y:448,w:103,rx:41,ry:17,flip:true},
  {kind:'stallBlue',x:410,y:603,w:100,rx:39,ry:18},
  {kind:'stallRed',x:1078,y:603,w:100,rx:39,ry:18,flip:true}
];

export const lampPosts=[
  [636,202],[852,202],[646,351],[842,351],[522,426],[966,426],[500,563],[988,563],
  [688,701],[806,701],
  [316,277],[1171,277],[346,476],[1140,476],
  [508,876],[986,862],[574,1022],[916,1032]
].map(([x,y])=>({kind:'lamp',x,y,w:30,rx:8,ry:5}));

export const planters=[
  [450,335],[555,335],[935,335],[1048,335],[367,452],[449,452],[1037,452],[1119,452],
  [367,607],[449,607],[1037,607],[1119,607],
  [552,577],[936,577]
].map(([x,y])=>({kind:'planter',x,y,rx:7,ry:5}));

export const banners=[
  [677,281],[811,281],[601,612],[887,612]
].map(([x,y])=>({kind:'banner',x,y,rx:7,ry:5}));

export const trees=[
  [148,217,65],[210,153,58],[372,159,55],[445,122,65],[1033,111,57],
  [1112,146,56],[1290,160,65],[1352,222,67],[190,349,68],[243,402,50],
  [1245,362,58],[1315,410,55],[1383,351,59],[158,556,59],[220,598,55],
  [276,635,45],[1240,621,63],[1327,580,59],[1385,539,66]
].map(([x,y,w])=>({kind:'tree',x,y,w,rx:w*.13,ry:9}));

export const riverRocks=[
  [331,927,99],[428,882,76],[499,997,62],[390,996,58],[533,1061,81],
  [582,904,49],[647,1058,53],[904,887,87],[1005,973,64],[1112,872,94],
  [1171,959,88],[1058,1042,65],[930,1085,68],[680,904,49],[832,918,61]
].map(([x,y,w])=>({kind:'rock',x,y,w,rx:w*.36,ry:w*.2}));

export const landmarks=[
  {id:'ferry',kind:'person',x:676,y:624,sprite:'ferry',label:'Hỏi người giữ đập'},
  {id:'sluice',kind:'lever',x:810,y:648,type:'outpost',name:'Tời cửa đập',label:'Mở cửa xả'},
  {id:'bell',kind:'stele',x:873,y:1078,label:'Khảo sát Chuông Trấn Triều'}
];

// Tạ Hành đứng canh nước dưới chân Lầu Canh Tây.
export const swordsmanSpot={x:334,y:312};
export const villagers=[
  {kind:'person',x:566,y:468,sprite:'fruit'},{kind:'person',x:936,y:462,sprite:'fish'},
  {kind:'person',x:593,y:554,sprite:'lotus'},{kind:'person',x:900,y:371,sprite:'apprentice'},
  {kind:'person',x:677,y:330,sprite:'accountant'},{kind:'person',x:854,y:553,sprite:'lantern'},
  {kind:'person',x:1144,y:510,sprite:'porter'}
];

export const trainingSites=[[477,951],[1007,925],[1084,980]];

export const pavedStreets=[
  [[744,54],[744,373]],
  [[327,496],[486,496]],
  [[1002,496],[1161,496]],
  [[744,595],[744,665]]
];

export const frontagePaths=[
  [[277,251],[277,350],[744,350]],
  [[1208,251],[1208,350],[744,350]],
  [[327,350],[327,496]],
  [[1161,350],[1161,496]],
  [[502,315],[502,349]],[[990,315],[990,349]],
  [[410,439],[410,649],[625,649]],
  [[1078,439],[1078,649],[863,649]]
];

const obstructions=[...buildings.filter(item=>item.kind!=='gate'),...stalls,...lampPosts,...planters,...banners,...trees,...riverRocks,bell,
  {x:square.x,y:square.y,rx:29,ry:15},{x:810,y:643,rx:12,ry:8}];

export function inside(x,y,polygon) {
  let hit=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const [ax,ay]=polygon[i],[bx,by]=polygon[j];
    if((ay>y)!==(by>y) && x<ax+(bx-ax)*(y-ay)/(by-ay)) hit=!hit;
  }
  return hit;
}

export function onStairs(x,y) {
  return y>=stairs.top && y<=stairs.bottom && Math.abs(x-stairs.x)<stairs.width/2;
}

export function walkable(x,y,open) {
  if(x<20 || x>mapWidth-20 || y<23 || y>mapHeight-24) return false;
  const crossing=onStairs(x,y);
  if(crossing && !open && y>stairs.top+39) return false;
  if(!crossing && !inside(x,y,bank) && !(open && inside(x,y,riverbed))) return false;
  const gate=buildings[0];
  if(y>=gate.y-25 && y<=gate.y+3 && Math.abs(x-gate.x)>30 && Math.abs(x-gate.x)<gate.w/2+2) return false;
  return !obstructions.some(item=>((x-item.x)/item.rx)**2+((y-item.y+item.ry*.34)/item.ry)**2<1);
}

export function riverAt(x,y,open) {
  if(inside(x,y,bank)) return false;
  if(onStairs(x,y)) return !open && y>stairs.top+39;
  return !(open && inside(x,y,riverbed));
}

export function district(x,y) {
  if(y>=819) return 'Lòng Sông Cạn';
  if(y>=599) return 'Bến Vọng Triều';
  if(y>=368) return 'Chợ Đèn Vọng Triều';
  return 'Phố Hội Thương';
}
