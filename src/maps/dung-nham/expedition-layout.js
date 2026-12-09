import {
  breaker,bridge,bubbleSites,flowChannels,lavaMapId,
  mapHeight as craterHeight,mapWidth as craterWidth,west,east
} from './layout.js';

export {lavaMapId};
export const mapWidth=2260;
export const mapHeight=1536;
export const caldera={x:568,y:105,width:craterWidth,height:craterHeight};
export const spawn=[1134,1420];

export const entrance=[
  [956,1518],[974,1470],[1013,1423],[1015,1364],[1062,1305],[1177,1299],
  [1234,1332],[1262,1407],[1294,1458],[1280,1518]
];

export const combatSites=[
  {
    id:'tro-den',
    name:'Bãi Tro Đen',
    center:[306,522],
    polygon:[[91,449],[119,400],[176,368],[246,362],[289,377],[358,357],[417,382],[446,421],
      [495,439],[517,484],[492,532],[486,583],[447,634],[416,671],[357,693],[279,677],[230,690],
      [193,668],[143,659],[113,629],[119,578],[87,539],[83,494]],
    spawnPoints:[[205,468],[349,446],[435,534],[307,613],[175,578]]
  },
  {
    id:'cot-bazan',
    name:'Bãi Cột Bazan',
    center:[1951,516],
    polygon:[[1738,432],[1763,385],[1822,378],[1860,345],[1921,330],[1977,346],[2040,338],[2095,358],
      [2115,396],[2151,407],[2181,456],[2162,502],[2169,559],[2146,593],[2090,606],[2053,657],
      [1993,680],[1954,666],[1898,682],[1846,658],[1821,625],[1776,614],[1738,573],[1751,516],[1717,467]],
    spawnPoints:[[1834,472],[1940,425],[2069,461],[2019,585],[1878,599]]
  },
  {
    id:'nham-thach',
    name:'Bãi Nham Thạch',
    center:[1130,1130],
    polygon:[[898,1084],[886,1034],[918,993],[968,1001],[1016,971],[1072,957],[1127,976],[1180,960],
      [1237,980],[1287,967],[1335,1002],[1362,1047],[1354,1091],[1384,1138],[1372,1190],[1339,1217],
      [1316,1260],[1270,1280],[1239,1320],[1180,1326],[1132,1310],[1077,1333],[1024,1310],
      [991,1269],[937,1255],[907,1216],[920,1175],[891,1138]],
    spawnPoints:[[1001,1062],[1150,1032],[1265,1078],[1268,1183],[1066,1213]]
  }
];

export const trails=[
  [[437,469],[491,450],[529,456],[575,439],[633,453],[653,482],[639,527],[598,548],
    [542,550],[501,576],[462,560],[438,527]],
  [[1598,449],[1663,439],[1710,453],[1758,432],[1811,449],[1831,486],[1816,526],
    [1758,557],[1713,546],[1667,566],[1624,550],[1600,514]],
  [[286,628],[367,612],[405,638],[423,704],[459,758],[525,785],[551,836],[597,875],
    [675,899],[722,932],[757,997],[829,1019],[901,1053],[961,1049],[990,1091],[966,1138],
    [911,1150],[830,1124],[758,1110],[701,1071],[666,1015],[635,988],[548,974],[489,931],
    [454,884],[400,866],[363,831],[326,774],[305,718],[267,687]],
  [[1917,627],[1980,619],[2027,663],[1994,742],[1953,786],[1933,847],[1879,892],[1808,910],
    [1787,938],[1728,972],[1658,986],[1619,1012],[1592,1071],[1541,1119],[1468,1153],
    [1389,1147],[1319,1154],[1284,1126],[1295,1084],[1338,1060],[1397,1056],[1460,1054],
    [1504,1020],[1535,957],[1597,906],[1681,887],[1726,865],[1760,824],[1831,813],[1862,781],
    [1867,719],[1890,684]]
];

const featureHeights={109:64,207:94,302:67};
export const combatSiteProps=[
  [141,436,32,42,'ash',108],[254,398,27,30,'ash',109],[111,550,24,33,'ash',112],
  [176,641,25,30,'ash',115],[386,647,28,37,'ash',116],[473,560,31,39,'ash',117],
  [1795,410,26,52,'column',206],[1890,378,33,55,'column',207],[2028,375,31,56,'column',209],
  [2150,500,26,47,'column',211],[2124,571,26,43,'column',212],[1979,640,29,49,'column',213],
  [984,1008,25,30,'slag',301],[1228,997,23,37,'slag',302],[1326,1048,28,40,'slag',303],
  [1348,1173,29,35,'slag',304],[1219,1277,26,33,'slag',305],[1008,1264,25,34,'slag',306]
].map(([x,y,rx,archiveHeight,kind,seed])=>({
  x,y,rx,ry:11,kind,seed,archiveHeight,
  height:featureHeights[seed] ?? archiveHeight,
  feature:Object.hasOwn(featureHeights,seed)
}));
const landmarks=[...combatSiteProps,{x:1016,y:1433,rx:29,ry:11},{x:1250,y:1443,rx:26,ry:11}];

export function isInside(x,y,polygon) {
  let hit=false;
  for (let i=0,j=polygon.length-1;i<polygon.length;j=i++) {
    const [ax,ay]=polygon[i], [bx,by]=polygon[j];
    if ((ay>y)!==(by>y) && x<(bx-ax)*(y-ay)/(by-ay)+ax) hit=!hit;
  }
  return hit;
}

const inWorld=polygon=>polygon.map(([x,y])=>[x+caldera.x,y+caldera.y]);
const craterLand=[west,east,bridge].map(polygon=>({polygon:inWorld(polygon),material:'ridge'}));

// The lower shore extends into the strip of rock above Bãi Nham Thạch.
export const lavaBasin=inWorld([
  [524,73],[584,66],[630,79],[651,101],[693,106],[722,127],[777,136],[821,155],[861,166],
  [895,180],[958,201],[974,231],[952,270],[934,313],[900,346],[897,384],[913,428],[928,477],
  [953,509],[982,553],[1005,585],[990,628],[963,662],[932,678],[912,712],[865,737],
  [832,739],[807,772],[756,789],[712,790],[671,811],[616,824],[564,816],[527,827],
  [474,810],[432,816],[381,793],[344,802],[310,783],[263,780],[240,748],[199,735],
  [176,705],[140,686],[122,649],[105,612],[129,563],[152,541],[188,525],[211,503],
  [240,472],[257,443],[262,409],[235,383],[215,364],[185,337],[167,315],[165,284],
  [149,260],[141,230],[167,198],[205,196],[240,180],[280,174],[313,152],[348,157],
  [385,124],[414,124],[452,100],[494,97]
]);

export const craterRocks=[
  inWorld(breaker),
  inWorld([[95,91],[369,35],[499,30],[522,74],[496,100],[464,113],[425,111],[395,145],
    [361,148],[330,176],[304,166],[275,196],[242,191],[197,215],[175,206],[141,230],[95,217]]),
  inWorld([[573,45],[703,27],[897,55],[1035,144],[996,226],[956,205],[925,207],[891,180],
    [856,190],[831,169],[794,164],[770,146],[737,150],[704,127],[670,125],[642,105],[609,115],
    [588,91],[566,87]])
];
const siteMaterials=['ash','column','slag'];
export const landPolygons=[
  {polygon:entrance,material:'trail'},
  ...trails.map(polygon=>({polygon,material:'trail'})),
  ...craterLand,
  ...combatSites.map(({polygon},index)=>({polygon,material:siteMaterials[index]}))
];

export const magmaChannels=[
  ...flowChannels.map(({points,width,speed})=>({points:inWorld(points),width,speed})),
  {points:inWorld([[590,506],[613,565],[610,630],[585,696],[574,753],[547,808]]),width:92,speed:43},
  {points:inWorld([[440,516],[411,559],[403,610],[431,666],[473,722],[521,775]]),width:78,speed:30},
  {points:inWorld([[649,510],[702,557],[739,612],[743,655],[708,704],[643,764],[568,798]]),width:90,speed:37}
];

export function isSolidLand(x,y) {
  return landPolygons.some(({polygon})=>isInside(x,y,polygon));
}

export function isMagma(x,y) {
  return isInside(x,y,lavaBasin) && !isSolidLand(x,y) &&
    !craterRocks.some(polygon=>isInside(x,y,polygon) || isInside(x,y-28,polygon));
}

export const magmaBubbles=[
  ...bubbleSites.map(([x,y,r])=>[x+caldera.x,y+caldera.y,r]),
  ...inWorld([[310,694],[416,745],[523,760],[620,785],[702,747],[804,708],[900,652]])
    .map(([x,y],i)=>[x,y,12+i%3*3])
].filter(([x,y])=>isMagma(x,y));

export function canWalk(x,y) {
  if (x<=12 || x>=mapWidth-12 || y<=12 || y>=mapHeight-12) return false;
  if (!isSolidLand(x,y)) return false;
  return !landmarks.some(prop=>Math.hypot((x-prop.x)/prop.rx,(y-prop.y+2)/prop.ry)<1);
}

export function zoneAt(x,y) {
  const site=combatSites.find(({polygon})=>isInside(x,y,polygon));
  if (site) return site.name;
  if (isInside(x,y,entrance)) return 'Lối vào';
  if (craterLand.some(({polygon})=>isInside(x,y,polygon))) return 'Miệng núi lửa';
  return 'Dung Nham';
}
