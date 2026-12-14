import {createMountainAir} from '../../effects/mountain-air.js';
import {peakMotes} from './peak-inlays.js';
import {createCloudSea} from './cloud-sea.js';
import {ritualPonds} from './plaza-layout.js';
import {islandPools} from './island-layout.js';

// The gate and high court face the first golden light. Silver mist gathers
// to the east. The seal valley is lit mainly by the altar and hot stone.
const shafts=[
  // Foot of beam, width, length, tint, strength, slope.
  [1634,1972,239,537,'dawn',.93,.61],[1799,2046,113,397,'jade',.69],
  [1513,1694,177,445,'jade',.75],[1725,1580,147,441,'dawn',.83],
  [1586,1318,243,575,'dawn',.86],[1870,1382,112,459,'ice',.69],
  [1485,1013,181,492,'jade',.75],[1849,1070,222,551,'dawn',.79],
  [2120,978,149,478,'ice',.57],[1507,670,307,733,'dawn',.90],
  [1746,665,108,698,'dawn',.73],[2049,646,231,659,'ice',.67],
  [1686,327,222,582,'dawn',.71],
  // Western peaks and the herb garden.
  [646,852,202,536,'jade',.81],[892,993,174,510,'dawn',.73],
  [1097,969,101,412,'jade',.54],[776,1182,170,467,'ice',.69],
  [551,1519,219,546,'dawn',.84],[467,1673,114,511,'jade',.74],
  [872,1648,198,558,'leaf',.88],[1080,1476,111,527,'dawn',.68],
  [1158,1310,148,463,'ice',.73],
  // Nguyệt Đài, Tàng Vân and the approaches to Trấn Uyên.
  [2403,716,183,498,'ice',.85],[2622,724,141,568,'ice',.75],
  [2898,692,167,544,'lilac',.65],[3248,687,211,540,'lilac',.76],
  [3504,620,178,535,'ice',.82],[3737,581,138,413,'lilac',.58],
  [2358,963,155,488,'ice',.66],[2361,1224,213,489,'lilac',.68],
  [3120,1069,251,564,'ice',.66],[2680,1404,189,522,'lilac',.68],
  [3003,1405,115,493,'ice',.61],[2896,1659,179,537,'peach',.59]
];

const banks=[
  [1396,1926,551,153,1,.58],[1955,1845,518,155,0,.65],[1547,2034,434,83,1,.48],
  [1407,1675,524,128,0,.52],[1848,1510,502,133,1,.62],[1517,1397,331,82,1,.44],
  [1924,1266,445,110,0,.41],[1311,1150,392,105,1,.51],[2071,1096,470,79,0,.44],
  [1223,693,559,135,1,.61],[2087,627,491,106,0,.59],
  [1380,308,693,193,0,.58],[2016,239,625,192,0,.62],[1701,49,968,188,0,.44],
  [520,721,476,118,1,.6],[1002,850,398,103,1,.49],[754,1131,685,136,0,.61],
  [454,1418,576,132,1,.62],[808,1384,439,96,1,.44],[913,1718,424,95,1,.43],
  [483,1764,556,99,0,.62],[2577,410,652,154,0,.6],[2444,783,421,89,0,.48],
  [3442,329,682,156,2,.57],[3120,642,430,118,2,.58],[3600,745,396,121,0,.5],
  [2630,1270,467,126,2,.54],[3047,1194,488,129,2,.46],[2889,1570,527,113,2,.48],
  [3165,1657,441,137,2,.54],[2905,1758,537,130,0,.68],
  ...ritualPonds.map(({x,y})=>[x,y+17,175,76,1,.51]),
  ...islandPools.map(({x,y,theme})=>[x,y+8,198,76,theme==='herb'?1:2,.54]),
  [2564,667,368,95,0,.66]
];

const lights=[
  [1700,1950,182,88,'dawn',.17],[1700,1311,223,132,'dawn',.14],
  [1700,584,249,125,'dawn',.21],[1700,970,145,121,'jade',.14],
  [787,790,157,89,'jade',.21],[462,1628,118,88,'jade',.24],
  [891,1606,203,118,'leaf',.10],[2557,656,213,147,'ice',.24],
  [3428,608,220,127,'lilac',.2],[2845,1374,209,155,'lilac',.15],
  [3154,1442,169,105,'peach',.2],
  ...ritualPonds.map(({x,y})=>[x,y,91,126,'jade',.17])
];

export function createSectAtmosphere(land,objects) {
  const sea=createCloudSea(land);
  const bridgeMotes=land.crossings.map(({along,length})=>{
    const {x,y}=along(length/2);
    return [x,y,Math.min(length*.55,155),86,'ice',14];
  });
  const lamps=objects.filter(({type})=>type==='lamp' || type==='moon-light' || type==='citadel-court-lantern')
    .map(({x,y,type})=>[x,y,57,26,type==='moon-light'?'ice':'dawn',.25]);
  const air=createMountainAir({
    seed:72183,ambient:.18,shafts,banks,lights:[...lights,...lamps],
    wisps:[...peakMotes,...bridgeMotes,
      [1702,1940,178,82,'dawn',28],[2580,629,245,133,'ice',29],
      [1694,1306,218,73,'dawn',27],[1361,553,152,89,'ice',26],
      [2022,547,158,122,'ice',28],[1865,1001,93,113,'jade',19],
      [1521,1001,91,104,'jade',17],[2057,972,114,76,'dawn',16],
      [1521,1736,127,93,'jade',20],[2869,1612,164,83,'peach',18]]
  });
  function drawGround(g,b,sky) {
    air.drawGround(g,b,sky);
    sea(g,b,sky);
  }
  return {...air,drawGround};
}
