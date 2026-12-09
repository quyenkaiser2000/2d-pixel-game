import {canvas,clamp,detailLine,ellipse,polygon} from '../../engine/pixels.js';
import {caldera,isMagma} from './expedition-layout.js';
import {createIslandEruption} from './island-eruption.js';
import {createIslandFissures} from './island-fissures.js';
import {bridge} from './layout.js';

const area={x:1020,y:248,width:260,height:242};
const rasterScale=2;
const period=6.8;
const vents=[
  {x:1232,y:430,drift:.36,strength:1.18,delay:0},
  {x:1048,y:430,drift:-.58,strength:.72,delay:.14},
  {x:1262,y:400,drift:.60,strength:.80,delay:.32}
].filter(({x,y})=>isMagma(x,y));

// Artwork contours separate the exposed rock faces from the lava surface.
const silhouette=[
  [1042,371],[1045,351],[1051,330],[1063,309],[1077,301],[1086,293],
  [1097,295],[1104,268],[1111,259],[1123,269],[1129,259],[1137,260],
  [1143,272],[1161,285],[1173,280],[1195,295],[1203,308],[1214,323],
  [1227,343],[1232,357],[1229,369],[1236,382],[1229,397],[1220,413],
  [1216,434],[1208,450],[1193,455],[1184,465],[1166,468],[1160,477],
  [1142,470],[1127,476],[1108,470],[1095,451],[1086,456],[1074,438],
  [1064,426],[1059,410],[1054,405],[1041,388]
];
const rim=[
  [1052,355],[1065,370],[1079,374],[1091,370],[1105,380],[1122,383],
  [1136,390],[1149,401],[1167,403],[1181,394],[1199,391],[1214,379],[1229,366]
];

function pathThrough(g,points) {
  g.beginPath();
  for (const point of points) g.lineTo(...point);
  g.closePath();
}

const ease=(value,start,end)=>{
  const t=clamp((value-start)/(end-start),0,1);
  return t*t*(3-2*t);
};

function makeRockDepth(source) {
  const {x,y,width,height}=area;
  const rasterWidth=width*rasterScale, rasterHeight=height*rasterScale;
  const shade=canvas(rasterWidth,rasterHeight), g=shade.getContext('2d',{willReadFrequently:true});
  g.imageSmoothingEnabled=false;
  g.drawImage(source,x,y,width,height,0,0,rasterWidth,rasterHeight);
  const original=g.getImageData(0,0,rasterWidth,rasterHeight).data;
  const rock=canvas(rasterWidth,rasterHeight), paint=rock.getContext('2d',{willReadFrequently:true});
  paint.scale(rasterScale,rasterScale);
  paint.translate(-x,-y);

  paint.save();
  pathThrough(paint,silhouette);
  paint.clip();
  const surface=paint.createLinearGradient(1105,269,1160,461);
  surface.addColorStop(0,'#a6a6af30');
  surface.addColorStop(.48,'#89848c27');
  surface.addColorStop(.72,'#2f22333d');
  surface.addColorStop(1,'#3a222859');
  paint.fillStyle=surface;
  paint.fillRect(x,y,width,height);

  const undercut=[
    ...rim,[1225,417],[1208,454],[1184,465],[1144,482],[1093,465],[1063,436],[1048,390]
  ];
  polygon(paint,'#1e182616',undercut);
  polygon(paint,'#221a2937',[[1048,333],[1078,303],[1093,321],[1080,357],[1083,395],
    [1098,421],[1091,449],[1066,421],[1063,383]]);
  polygon(paint,'#ad9a8329',[[1115,285],[1131,269],[1153,293],[1170,340],[1151,365],
    [1118,353],[1106,325]]);
  polygon(paint,'#b6a39529',[[1145,386],[1166,365],[1192,353],[1210,363],[1200,384],
    [1177,403],[1155,407]]);
  polygon(paint,'#c171492d',[[1201,324],[1228,348],[1230,381],[1214,418],[1200,443],
    [1183,456],[1184,436],[1202,409],[1214,371]]);

  // Broken strata catch light above a darker seam along the front wall.
  for (let i=1;i<rim.length;i++) {
    const [ax,ay]=rim[i-1], [bx,by]=rim[i];
    detailLine(paint,ax,ay,bx,by,i%3?'#b0a09754':'#af82694f');
    detailLine(paint,ax,ay+2,bx,by+2,'#21192383');
  }
  for (const [x1,y1,x2,y2] of [[1077,396,1091,421],[1096,396,1110,428],
    [1118,410,1126,444],[1142,417,1140,453],[1161,422,1159,455],
    [1188,403,1190,439],[1210,390,1209,413]]) {
    detailLine(paint,x1,y1,x2,y2,'#21192565',2);
    detailLine(paint,x1+2,y1,x2+2,y2,'#9974614a');
  }
  paint.restore();

  const rockPixels=paint.getImageData(0,0,rasterWidth,rasterHeight);
  const contact=g.createImageData(rasterWidth,rasterHeight);
  for (let row=0;row<rasterHeight;row++) {
    for (let col=0;col<rasterWidth;col++) {
      const p=(row*rasterWidth+col)*4;
      const r=original[p], green=original[p+1], b=original[p+2];
      if (r<=101 || r<=green*1.36 || r<=b*1.95) continue;
      rockPixels.data[p+3]=0;
      const wx=x+col/rasterScale, wy=y+row/rasterScale;
      const cast=Math.hypot((wx-1117)/126,(wy-451)/36);
      const heel=Math.hypot((wx-1131)/103,(wy-439)/47);
      const alpha=(1-ease(cast,.16,1))*65+(1-ease(heel,.42,1))*36;
      contact.data[p]=44;
      contact.data[p+1]=17;
      contact.data[p+2]=30;
      contact.data[p+3]=Math.round(alpha);
    }
  }
  paint.putImageData(rockPixels,0,0);
  g.putImageData(contact,0,0);
  g.drawImage(rock,0,0);
  return shade;
}

function makeHeatWash() {
  const art=canvas(96,96), g=art.getContext('2d');
  const heat=g.createRadialGradient(48,48,0,48,48,48);
  heat.addColorStop(0,'#f981408a');
  heat.addColorStop(.38,'#eb532b4f');
  heat.addColorStop(1,'#ed422700');
  ellipse(g,heat,48,48,48,48);
  return art;
}

function createBridgeLipClip() {
  const clip=new Path2D();
  const lip=bridge.slice(0,24);
  clip.moveTo(caldera.x+lip[0][0],145);
  clip.lineTo(caldera.x+lip.at(-1)[0],145);
  for (const [x,y] of lip.toReversed()) clip.lineTo(caldera.x+x,caldera.y+y);
  clip.closePath();
  return clip;
}

export function createBasaltIsland(source) {
  const shade=makeRockDepth(source);
  const wash=makeHeatWash();
  const eruption=createIslandEruption();
  const fissures=createIslandFissures();
  const clip=createBridgeLipClip();
  const phaseAt=time=>time%period-3.4;

  function visible(view) {
    const {x,y,width,height}=area;
    return view.x<x+width+45 && view.x+view.width>x-45 && view.y<y+height && view.y+view.height>y-20;
  }

  function drawSurface(g,view,time) {
    if (!visible(view)) return;
    const age=phaseAt(time);
    for (const vent of vents) eruption.drawSurface(g,vent,age-vent.delay,vent.strength);
  }

  function draw(g,view,time,reduced) {
    if (!visible(view)) return;
    const {x,y,width,height}=area;
    const age=reduced ? -3.4 : phaseAt(time);
    const charge=age<0 ? ease(age,-2.5,0) : 1-ease(age,.08,1.48);
    const flash=ease(age,0,.13)*(1-ease(age,.19,.88));

    g.save();
    g.clip(clip);
    g.drawImage(shade,x,y,width,height);
    if (!reduced && (charge>0 || flash>0)) {
      const opacity=g.globalAlpha;
      for (const vent of vents) {
        const glow=ease(age-vent.delay,0,.15)*(1-ease(age-vent.delay,.23,1.28));
        g.globalAlpha=opacity*(charge*.13+glow*.5)*vent.strength;
        g.drawImage(wash,vent.x-48,vent.y-60,96,82);
      }
      g.globalAlpha=opacity;
    }
    fissures(g,{charge,flash,time,reduced});
    if (!reduced) for (const vent of vents) eruption.drawPlume(g,vent,age-vent.delay,vent.strength);
    g.restore();
  }
  return {draw,drawSurface};
}
