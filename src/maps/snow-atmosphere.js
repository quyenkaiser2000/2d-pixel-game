import {canvas, pixel, randomFrom} from '../engine/pixels.js';
import {graphics} from '../engine/graphics.js';
import {createMountainAir} from '../effects/mountain-air.js';

// Foot of each shaft on the ground. The first light comes from the north-west,
// through breaks in the pines. The mine stays colder than the southern valleys.
const shafts=[
  [151,375,123,376,'ice',.57],[374,356,124,440,'dawn',.75],
  [477,313,189,452,'dawn',.76],[610,142,110,323,'ice',.61],
  [735,205,114,365,'jade',.63],[927,274,208,414,'ice',.71],
  [1187,222,132,419,'ice',.76],[1266,423,198,498,'ice',.63],
  [568,576,163,456,'dawn',.73],[817,496,201,437,'ice',.65],
  [316,859,138,401,'ice',.67],[705,846,145,393,'ice',.68],
  [997,878,186,460,'dawn',.66],[1331,804,168,455,'ice',.61],
  [1612,380,165,522,'lilac',.54],[1852,485,166,464,'ice',.78],
  [2014,426,108,495,'jade',.58],[2314,297,205,420,'ice',.71],
  [1720,737,116,471,'ice',.60],[2097,809,258,568,'lilac',.59],
  [2449,751,163,439,'ice',.66],[1610,999,210,527,'dawn',.82],
  [375,1217,187,546,'dawn',.70],[746,1121,143,443,'ice',.63],
  [1132,1190,218,462,'ice',.65],[1447,1378,150,527,'ice',.53],
  [1936,1257,116,445,'jade',.63],[2211,1458,180,491,'dawn',.70],
  [2503,1263,173,458,'ice',.59],[182,1610,173,487,'ice',.58],
  [540,1701,221,462,'ice',.65],[915,1620,186,467,'dawn',.72],
  [1079,1491,107,422,'jade',.56],[1296,1853,246,565,'ice',.59],
  [1713,1707,173,448,'ice',.60],[2037,1830,149,408,'jade',.66],
  [2448,1736,210,550,'ice',.62]
];

const banks=[
  [121,139,337,75,0,.57],[259,409,361,98,0,.52],[465,181,429,94,0,.41],
  [796,153,318,74,1,.47],[1097,101,430,144,0,.73],[1247,465,354,82,0,.52],
  [744,451,495,113,0,.48],[379,730,526,142,0,.56],[1266,728,366,85,0,.54],
  [854,803,543,104,0,.49],[1658,155,790,162,2,.51],[2109,196,632,174,0,.64],
  [1909,500,455,89,1,.40],[2456,516,564,121,0,.51],[1579,827,534,122,0,.52],
  [1845,933,423,115,2,.43],[2254,851,557,97,0,.50],[232,1127,442,133,0,.54],
  [720,1088,475,107,0,.54],[1239,1195,501,142,0,.61],[1806,1284,358,94,1,.44],
  [2253,1337,501,121,1,.50],[131,1567,460,117,0,.58],[521,1701,566,116,0,.61],
  [861,1482,430,108,1,.50],[1185,1704,496,113,0,.52],[1621,1550,625,150,0,.57],
  [1643,1904,686,160,0,.64],[2064,1806,516,141,1,.45],[2416,1703,609,158,0,.54]
];

const wisps=[
  [112,146,61,23,'ice',11],[446,311,135,67,'dawn',16],
  [602,105,62,35,'jade',10],[884,173,213,79,'ice',22],
  [1114,151,49,21,'jade',9],[1583,965,115,43,'dawn',18],
  [1910,420,138,77,'ice',21],[2130,1390,135,77,'jade',20],
  [930,1530,129,77,'dawn',17]
];

// The lake is frozen. The reflected curtains of light breathe slowly and
// independently while the tiny scratches catching the light stay fixed.
function polarLight(phase) {
  const image=canvas(200,60),g=image.getContext('2d');
  const random=randomFrom(941+phase);
  for(let x=0;x<image.width;x++) {
    const u=x/image.width;
    const y=22+Math.sin(u*13+phase)*7+Math.sin(u*23+phase*.4)*3;
    const fall=16+random()*13;
    const beam=g.createLinearGradient(0,y-10,0,y+fall);
    beam.addColorStop(0,'#72faff00');
    beam.addColorStop(.28,phase?'#74ffdf':'#a7acff');
    beam.addColorStop(.56,'#4ce7ff80');
    beam.addColorStop(1,'#68c4ff00');
    g.globalAlpha=(.35+.65*random())*Math.sin(Math.PI*u)**2;
    g.fillStyle=beam;
    g.fillRect(x,0,1,image.height);
  }
  return image;
}

function createIceLight() {
  const green=polarLight(2),blue=polarLight(0);
  const rand=randomFrom(343);
  const facets=Array.from({length:42},()=>{
    const angle=rand()*Math.PI*2,radius=Math.sqrt(rand());
    return {x:887+Math.cos(angle)*radius*188,y:169+Math.sin(angle)*radius*71,
      rate:.19+rand()*.15,phase:rand(),width:2+rand()*6};
  });
  return (g,time,reduced)=>{
    g.save();
    g.imageSmoothingEnabled=true;
    g.globalCompositeOperation='lighter';
    g.globalAlpha=.20+.065*Math.sin(time*.55);
    g.drawImage(blue,687+Math.sin(time*.23)*11,130,399,93);
    g.globalAlpha=.26+.075*Math.cos(time*.44);
    g.drawImage(green,702+Math.sin(time*.19)*16,104,373,106);
    if(!reduced) for(const {x,y,rate,phase,width} of facets) {
      const age=(time*rate+phase)%1;
      if(age>.22) continue;
      const light=Math.sin(age*Math.PI/.22)**2;
      g.globalAlpha=.36*light;
      pixel(g,x-width*.5,y,width,1,'#8df9ff');
      if(width>5 && light>.63) {
        g.globalAlpha=light-.63;
        pixel(g,x,y-2,1,5,'#e7fffe');
      }
    }
    g.restore();
  };
}

// Tiny, short-lived streams shed from a snowy bough. A moving crown never
// drags the already airborne powder. They share the tree's depth and fade.
export function drawBranchSnow(g,tree,time) {
  const {x,y,size}=tree;
  const seed=(Math.floor(x)*37+Math.floor(y)*59)%179;
  if(seed*100>=graphics.particles*179) return;
  const age=(time+seed*.35)%(12+seed%12);
  if(age>2.4) return;
  const startX=x+size*(seed%2?-1:1)*(9+seed%13),startY=y-size*(37+seed%32);
  const opacity=g.globalAlpha;
  for(let i=0;i<5;i++) {
    const t=(age-i*.13)/(1.38+.12*i);
    if(t<0 || t>1) continue;
    const px=startX+13*t+(15+3*i)*t*t+Math.sin(i*7+t*4)*5;
    const py=startY+(12+3*i)*t+(15-i)*t*t;
    g.globalAlpha=opacity*.81*Math.sin(t*Math.PI);
    pixel(g,px,py,i%2+1,1,'#f0faff');
  }
  g.globalAlpha=opacity;
}

export function createSnowAtmosphere() {
  const air=createMountainAir({seed:40741,ambient:.045,shafts,banks,wisps,lights:[
    [595,102,43,20,'jade',.16],[1113,149,46,20,'ice',.18],
    [1904,426,109,64,'ice',.12],[2134,1390,125,52,'jade',.11]
  ]});
  const iceLight=createIceLight();
  function drawGround(g,view,sky) {
    air.drawGround(g,view,sky);
    if(graphics.light && graphics.water && view.x<1100 && view.x+view.width>670 &&
      view.y<245 && view.y+view.height>94) iceLight(g,sky.time,sky.reduced);
    air.drawWisps(g,view,sky);
  }
  return {frame:air.frame,drawAir:air.drawAir,drawGround};
}
