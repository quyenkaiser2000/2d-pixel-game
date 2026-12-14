import {pixel} from '../../engine/pixels.js';
import {createMountainAir} from '../../effects/mountain-air.js';
import {drawWaterRing} from './terrain.js';

const turn=Math.PI*2;

// A cold spring in the shade of the garden. The sun touches the west bank
// first, then the lotus beds. The other lights come from the plants and stone.
const retreat={
  seed:88123,ambient:.28,
  // Foot of beam, width, length, tint, strength, slope.
  shafts:[
    [488,334,262,515,'dawn',.96,.61],[577,413,119,563,'jade',.75,.58],
    [724,318,113,430,'ice',.67],[845,554,197,550,'ice',.86],
    [530,640,188,567,'jade',.80,.60],[697,751,119,497,'dawn',.67,.56],
    [322,473,90,305,'dawn',.63],[1060,388,198,504,'lilac',.72],
    [251,788,257,540,'ice',.71],[1079,825,168,457,'dawn',.65]
  ],
  // Low vapor breaks over the steps. Broader cloud banks hide the edge
  // of the garden without following the camera.
  banks:[
    [233,182,592,165,2,.66],[770,130,650,164,0,.75],[1150,245,522,165,1,.59],
    [132,458,415,118,0,.54],[1140,560,562,139,2,.57],
    [172,829,631,185,1,.65],[694,894,706,146,0,.66],[1156,829,559,169,2,.76],
    [541,267,457,86,1,.64],[754,355,366,101,0,.56],[387,457,381,115,1,.59],
    [834,496,407,97,2,.56],[576,588,438,104,0,.53],[767,660,342,75,1,.44]
  ],
  lights:[
    [346,273,188,128,'peach',.22],[950,695,173,111,'peach',.2],
    [460,532,235,137,'jade',.12],[776,358,217,140,'ice',.13],
    [640,733,179,75,'jade',.18],[644,196,193,86,'ice',.15],
    [404,651,116,77,'jade',.18],[876,651,116,77,'jade',.18],
    [496,312,66,35,'jade',.26],[726,277,58,30,'lilac',.27],[427,427,60,32,'jade',.26],
    [810,391,60,31,'lilac',.25],[535,561,67,36,'ice',.23],[713,604,60,33,'jade',.23],
    [857,503,64,37,'ice',.21]
  ],
  wisps:[
    [640,471,110,49,'jade',28],[539,382,175,121,'dawn',33],
    [782,444,161,149,'ice',38],[554,620,165,85,'jade',32],[803,689,154,85,'dawn',18],
    [303,311,148,115,'peach',25],[987,755,135,115,'peach',23],
    [160,551,162,263,'jade',25],[1105,428,166,246,'ice',27],
    [655,189,263,134,'ice',26],[521,870,300,95,'dawn',20]
  ]
};

const petalDrift=[
  {x:400,y:354,dx:31,dy:13,period:9.3,phase:.25},
  {x:853,y:587,dx:-25,dy:-7,period:12.1,phase:.52},
  {x:434,y:368,dx:26,dy:10,period:11.6,phase:.87}
];

function drawPetals(g,time) {
  for(const {x,y,dx,dy,period,phase} of petalDrift) {
    const age=(time/period+phase)%1,fall=.23;
    if(age<fall) {
      const progress=age/fall,sway=Math.sin(progress*turn)*5;
      g.globalAlpha=Math.min(1,progress*4)*.72;
      pixel(g,x-8*(1-progress)+sway,y-34*(1-progress),1.5+Math.abs(sway)*.3,1,'#efb0aa');
      continue;
    }
    const float=(age-fall)/(1-fall);
    const px=x+dx*float,py=y+dy*float+Math.sin(float*turn)*2;
    g.globalAlpha=(1-float**3)*.75;
    pixel(g,px-1,py+1,4,1,'#41656b');
    pixel(g,px,py,3,1,'#e0a19c');
    pixel(g,px+1,py-1,1,1,'#f8d0be');
    const sinceLanding=(age-fall)*period;
    if(sinceLanding<1.45) {
      const wave=sinceLanding/1.45,radius=2+11*(1-(1-wave)**2);
      g.globalAlpha=Math.sin(wave*Math.PI)*(1-wave)*.50;
      drawWaterRing(g,x,y,radius,radius*.37,.32,3.07,'#c0e4d1');
    }
  }
  g.globalAlpha=1;
}

// A few tiny luminous moths drift between the lotus pads. The two wings
// beat around a fixed thorax. Their reflection breaks up across the water.
const flights=[
  [488,312,1.2,'#ffda9f'],[724,593,3.2,'#9dfff1'],[814,399,5.6,'#c6deff'],
  [421,435,3.7,'#f6bbfa'],[536,549,6.5,'#a6f5ff']
];

function drawMoths(g,time) {
  for(const [x,y,phase,color] of flights) {
    const angle=time*(.46+phase*.033)+phase;
    const px=x+Math.cos(angle)*24+Math.sin(angle*2.9)*8;
    const surface=y+Math.sin(angle*2)*13;
    const py=surface-20-Math.cos(time*1.77+phase)*4-Math.sin(angle)*9;
    const beat=Math.sin(time*(15+phase*.46)+phase);
    const wing=1+Math.abs(beat)*2;
    const glow=.72+.22*Math.cos(angle*2.31);
    g.globalAlpha=glow*.38;
    pixel(g,px-3,surface,6,1,color);
    pixel(g,px+Math.sin(time*4+phase)*2,surface+2,3,1,color);
    g.globalAlpha=glow;
    for(const side of [-1,1]) {
      pixel(g,px+side*wing-1,py-beat*2,2,2,color);
      pixel(g,px+side*wing*.6,py+1,1,1,'#ecffe5');
    }
    pixel(g,px,py,1,2,'#fffbd2');
  }
}

export function createAtmosphere() {
  const air=createMountainAir(retreat);
  function drawSurface(g,sky) {
    if(sky.reduced) return;
    g.save();
    drawPetals(g,sky.time);
    drawMoths(g,sky.time);
    g.restore();
  }
  return {...air,drawSurface};
}
