export const mapWidth=1650;
export const mapHeight=1030;
export const spawn=[268,862];

// Points follow the contact area of each sprite, in coordinates measured from its upper left.
const footprints={
  wall:[[[.03,.76],[.22,.67],[.48,.66],[.73,.69],[.95,.76],[.99,.86],
    [.98,.92],[.69,.97],[.45,1],[.16,.96],[.03,.91]]],
  tower:[[[.03,.85],[.20,.77],[.70,.72],[.89,.75],[.99,.86],[.96,.92],
    [.73,.97],[.43,.98],[.25,1],[.08,.97],[.01,.92]]],
  rockArch:[
    [[.02,.83],[.13,.72],[.22,.76],[.26,.86],[.38,.95],[.23,.98],[.10,1],[.02,.96]],
    [[.56,.92],[.65,.84],[.68,.69],[.83,.66],[.96,.74],[.99,.94],[.90,.98],[.67,1],[.52,.97]]
  ],
  deadwood:[[[.28,.92],[.37,.79],[.52,.77],[.65,.88],[.72,.96],[.52,.98],[.34,.97]]],
  gate:[
    [[0,.83],[.37,.83],[.37,1],[0,1]],
    [[.63,.83],[1,.83],[1,1],[.63,1]]
  ]
};

const ratios={wall:796/1260,tower:853/1260,rockArch:741/1120,deadwood:498/760,gate:816/1260,oasis:828/1260};

function place(kind,x,y,w,flip=false) {
  const h=w*ratios[kind];
  const project=([u,v])=>[x+(flip?.5-u:u-.5)*w,y+(v-1)*h];
  return {kind,x,y,w,h,flip,project,bases:(footprints[kind]??[]).map(points=>points.map(project))};
}

export const oasis=place('oasis',1240,659,410);
export const gate=place('gate',849,491,348);
const gateClearanceX=2, gateClearanceY=4;
const gateCollision=gate.bases.map(base=>{
  const [left,top]=base[0],[right,bottom]=base[2];
  return {
    left:left-gateClearanceX,right:right+gateClearanceX,
    top:top-gateClearanceY,bottom:bottom+gateClearanceY
  };
});
export const court={x:849,top:174,width:390,bottom:348};
export const trainingSites=[[743,213],[849,198],[955,213]];

const walls=[
  [124,496,318],[412,509,335,true],[616,483,252],[1081,471,186,true],
  [1228,374,294],[1515,405,285,true],[1593,575,189],
  [92,274,271],[236,168,298,true],[466,155,330],[790,120,367],
  [1100,123,342,true],[1417,155,349],[70,696,227,true],
  [116,995,270],[1596,1001,290,true],[1640,820,175]
].map(info=>place('wall',...info));

const towers=[
  [391,801,215],[1026,713,112,true],[1525,879,172],[481,996,182,true],
  [303,318,145,true],[562,349,119],[1157,236,144,true],[1376,915,85],
  [884,962,110],[237,663,91,true]
].map(info=>place('tower',...info));

export const rockArches=[
  place('rockArch',183,811,171,true),
  place('rockArch',665,657,257)
];

const deadwoods=[
  [267,790,76],[533,786,108,true],[391,977,92],[1090,727,91],
  [1448,701,117,true],[1123,869,90],[878,997,86,true],[1272,226,101],
  [589,384,82],[1137,294,68,true],[1481,469,93]
].map(info=>place('deadwood',...info));

const naturalScenery=[...walls,...towers,...rockArches,...deadwoods];
export const scenery=[...naturalScenery,gate];

export const roads=[
  [[268,862],[377,894],[535,846],[699,788],[816,711],[849,608],[849,490],[849,346]],
  [[685,795],[827,811],[985,798],[1087,755],[1165,721]],
  [[1034,806],[1182,823],[1350,809],[1467,755],[1500,643],[1461,496],[1412,433],[1328,403],[1187,403],[1040,380],[849,391]],
  [[849,344],[849,302],[849,258],[875,236]]
];

export const markers=[
  {id:'trail',x:320,y:871,label:'Đọc bảng đường cát',
    text:'Theo đường cát về phía đông. Sau bãi thạch trụ có Thanh Tuyền và cổng cổ.'},
  {id:'oasis',x:1162,y:725,label:'Khảo sát Thanh Tuyền',
    text:'Thanh Tuyền nằm dưới vách đá phía đông. Con đường qua bờ nam vòng lên cổ thành.'},
  {id:'gate',x:805,y:591,label:'Đọc bia cổng cổ',
    text:'Đoàn lữ hành khắc dấu gốm xanh trên cổng. Qua vòm đá sẽ thấy sân cổ bị vùi trong cát.'},
  {id:'ruin',x:849,y:271,label:'Khảo sát đài đá',
    text:'Từ đài đá có thể vòng về Thanh Tuyền theo con đường sát vách đông.'}
];

function inPolygon(x,y,points) {
  let inside=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++) {
    const [ax,ay]=points[i],[bx,by]=points[j];
    if((ay>y)!==(by>y) && x<ax+(bx-ax)*(y-ay)/(by-ay)) inside=!inside;
  }
  return inside;
}

// Include the dry upper embankment in collision, while only the visible water accepts ripples.
const water=[
  [.05,.63],[.12,.56],[.24,.47],[.38,.42],[.54,.42],[.70,.45],[.83,.53],[.93,.62],
  [.90,.71],[.81,.80],[.69,.90],[.52,.96],[.37,.94],[.24,.87],[.13,.78],[.07,.70]
].map(oasis.project);
export const oasisBank=[
  [.025,.61],[.12,.47],[.22,.41],[.34,.27],[.47,.24],[.61,.21],[.70,.28],
  [.78,.36],[.92,.46],[.985,.58],[.976,.65],[.90,.76],[.81,.83],[.69,.92],
  [.52,.975],[.38,.963],[.21,.87],[.09,.78],[.04,.70]
].map(oasis.project);

// The rock and root line in the oasis artwork, from the west to the east bank.
const northBankProfile=[
  [0,.58],[.06,.55],[.12,.51],[.20,.48],[.25,.425],[.34,.395],[.45,.39],
  [.55,.41],[.64,.435],[.72,.465],[.79,.515],[.86,.56],[.94,.61],[1,.65]
].map(oasis.project);

export function oasisBankDepth(x) {
  if(x<northBankProfile[0][0] || x>northBankProfile.at(-1)[0]) return -Infinity;
  for(let i=1;i<northBankProfile.length;i++) {
    const [right,bottom]=northBankProfile[i];
    if(x>right) continue;
    const [left,top]=northBankProfile[i-1];
    return top+(bottom-top)*(x-left)/(right-left);
  }
}

function byOasis(x,y,polygon) {
  return Math.abs(x-oasis.x)<oasis.w/2 && y>oasis.y-oasis.h && y<oasis.y && inPolygon(x,y,polygon);
}

export function inOasis(x,y) {
  return byOasis(x,y,water);
}

export function rippleOrigin(x,y) {
  return inOasis(x,y)?[x,y]:undefined;
}

export function desertZone(x,y) {
  if(y<477 && x>320) return 'Cổ Thành Vùi Cát';
  if(x>1055 && y>482 && y<793) return 'Ốc đảo Thanh Tuyền';
  if(x<410 && y>687) return 'Hẻm Xích Phong';
  return 'Bãi Thạch Trụ';
}

export function canWalk(x,y) {
  if(x<23 || x>mapWidth-23 || y<27 || y>mapHeight-21 || byOasis(x,y,oasisBank)) return false;
  if(gateCollision.some(({left,right,top,bottom})=>x>=left && x<=right && y>=top && y<=bottom)) return false;
  return !naturalScenery.some(item=>Math.abs(x-item.x)<item.w/2 && y>item.y-item.h && y<item.y &&
    item.bases.some(base=>inPolygon(x,y,base)));
}
