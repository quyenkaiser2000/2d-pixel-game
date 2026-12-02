export const mapWidth=1650;
export const mapHeight=1030;
export const spawn=[268,862];

export const oasis={x:1240,y:659,w:385,h:287};
export const gate={x:849,y:491,w:348,h:247};

export const walls=[
  [184,522,345],[458,533,372],[624,492,258],[1070,502,277],[1320,438,299],[1510,365,285],
  [109,363,285],[97,228,232],[223,169,303],[458,160,365],[790,116,367],[1099,126,362],[1413,151,359],
  [81,728,236],[125,985,286],[1575,1002,302],[1610,795,202],[1608,575,197]
].map(([x,y,w],index)=>({x,y,w,kind:'wall',flip:index%3===1}));

export const towers=[
  [398,819,252],[1011,604,187],[1502,833,199],[495,1001,195],
  [46,946,153],[1438,318,198],[308,306,182],[545,390,154],[1078,251,190],[923,353,123],
  [1366,907,98],[876,929,102],[214,686,109],[1529,534,129],[731,300,109]
].map(([x,y,w],index)=>({x,y,w,kind:'tower',flip:index%3===0}));

export const rockArches=[
  {x:169,y:808,w:176,kind:'rockArch',flip:true},
  {x:658,y:681,w:275,kind:'rockArch'},
  {x:1131,y:923,w:224,kind:'rockArch',flip:true}
];

export const deadwoods=[
  [265,792,72],[543,789,107],[396,976,95],[1036,705,108],[1422,676,134],
  [1137,798,81],[878,999,108],[1176,225,105],[601,388,88],[745,387,72],[1466,412,97]
].map(([x,y,w],index)=>({x,y,w,kind:'deadwood',flip:index%2===1}));

export const roads=[
  [[268,862],[377,903],[535,865],[699,803],[839,730],[858,597],[849,487],[849,348],[780,261],[663,243]],
  [[629,830],[823,845],[994,823],[1081,749],[1165,721]],
  [[1034,806],[1182,839],[1350,814],[1472,745],[1504,592],[1450,463],[1366,349],[1231,309],[1111,330],[1004,385],[849,391]],
  [[742,312],[800,240],[943,202],[1080,189]]
];

export const markers=[
  {id:'trail',x:320,y:871,label:'Đọc bảng đường cát',
    text:'Theo đường cát về phía đông. Sau bãi thạch trụ có Thanh Tuyền và cổng cổ.'},
  {id:'oasis',x:1162,y:725,label:'Khảo sát Thanh Tuyền',
    text:'Thanh Tuyền nằm dưới vách đá phía đông. Con đường qua bờ nam vòng lên cổ thành.'},
  {id:'gate',x:805,y:591,label:'Đọc bia cổng cổ',
    text:'Đoàn lữ hành khắc dấu gốm xanh trên cổng. Qua vòm đá sẽ thấy sân cổ bị vùi trong cát.'},
  {id:'ruin',x:787,y:249,label:'Khảo sát đài đá',
    text:'Từ đài đá có thể vòng về Thanh Tuyền theo con đường sát vách đông.'}
];

const shoreline=[
  [.10,.61],[.18,.51],[.34,.43],[.52,.39],[.69,.43],[.81,.49],[.92,.61],
  [.89,.72],[.77,.83],[.64,.91],[.48,.96],[.33,.91],[.19,.82],[.11,.71]
];

export function inOasis(x,y) {
  const rx=(x-oasis.x)/oasis.w+.5,ry=(y-oasis.y)/oasis.h+1;
  if(rx<.1 || rx>.93 || ry<.39 || ry>.96) return false;
  let inside=false;
  for(let i=0;i<shoreline.length;i++) {
    const [ax,ay]=shoreline[i],[bx,by]=shoreline[(i+1)%shoreline.length];
    if((ay>ry)!==(by>ry) && rx<ax+(bx-ax)*(ry-ay)/(by-ay)) inside=!inside;
  }
  return inside;
}

export function desertZone(x,y) {
  if(y<477 && x>320) return 'Cổ Thành Vùi Cát';
  if(x>1055 && y>482 && y<793) return 'Ốc đảo Thanh Tuyền';
  if(x<410 && y>687) return 'Hẻm Xích Phong';
  return 'Bãi Thạch Trụ';
}

function insideBase(x,y,column,offset=0,rx=.34,ry=.12,depth=13) {
  return ((x-column.x-offset*column.w)/(column.w*rx))**2+
    ((y-column.y+depth)/(column.w*ry))**2<1;
}

export function canWalk(x,y) {
  if(x<23 || x>mapWidth-23 || y<27 || y>mapHeight-21 || inOasis(x,y)) return false;
  if(Math.abs(y-gate.y+8)<23 && Math.abs(x-gate.x)>52 && Math.abs(x-gate.x)<gate.w*.48) return false;
  if(walls.some(wall=>insideBase(x,y,wall,0,.47))) return false;
  if(towers.some(tower=>insideBase(x,y,tower))) return false;
  if(rockArches.some(arch=>insideBase(x,y,arch,-.29,.15,.09) || insideBase(x,y,arch,.3,.17,.09))) return false;
  return !deadwoods.some(tree=>insideBase(x,y,tree,0,.1,.06,3));
}
