import {canvas,clamp,detailLine,pixel,randomFrom} from '../../engine/pixels.js';

// These fractures follow the front faces and ridges of the rock in the archived terrain.
const fractures=[
  {
    start:.02, end:.99, width:4,
    points:[[1118,307],[1114,315],[1115,319],[1123,325],[1121,339],[1133,347],[1130,354],[1140,361],
      [1147,373],[1144,380],[1157,384],[1153,394],[1161,403],[1157,410],[1167,417],[1164,424],
      [1176,431],[1173,440],[1183,447],[1184,454]]
  },
  {
    start:.30, end:.60, width:2,
    points:[[1130,354],[1125,352],[1118,355],[1111,351],[1106,347],[1097,351]]
  },
  {
    start:.56, end:.80, width:3,
    points:[[1157,384],[1162,378],[1172,379],[1176,384],[1184,380],[1189,382],[1195,377]]
  },
  {
    start:.63, end:.88, width:3,
    points:[[1153,394],[1147,400],[1134,398],[1127,407],[1112,407],[1110,414],[1102,417],[1095,425]]
  },
  {
    start:.77, end:.97, width:2,
    points:[[1167,417],[1177,415],[1188,418],[1194,416],[1202,421]]
  }
];
const lightSites=[
  {x:1123,y:339,rx:26,ry:18,threshold:.23},
  {x:1144,y:375,rx:34,ry:22,threshold:.45},
  {x:1155,y:400,rx:41,ry:22,threshold:.55},
  {x:1172,y:426,rx:32,ry:22,threshold:.70},
  {x:1181,y:444,rx:22,ry:16,threshold:.81}
];
const left=1089, top=301, width=124, height=161;
const smooth=value=>value*value*(3-2*value);

function createGlow() {
  const sprite=canvas(80,80), ctx=sprite.getContext('2d');
  const light=ctx.createRadialGradient(40,40,1,40,40,40);
  light.addColorStop(0,'#ed4c2e91');
  light.addColorStop(.32,'#dd372859');
  light.addColorStop(.64,'#b52f2a29');
  light.addColorStop(1,'#b52f2a00');
  ctx.fillStyle=light;
  ctx.fillRect(0,0,80,80);
  return sprite;
}

function traceFracture({points,start,end,width}) {
  const segments=[];
  let distance=0;
  for (let i=1;i<points.length;i++) {
    const [x,y]=points[i-1], [nx,ny]=points[i];
    const length=Math.hypot(nx-x,ny-y);
    segments.push({x,y,dx:nx-x,dy:ny-y,length,distance});
    distance+=length;
  }
  return segments.map(segment=>({
    ...segment,width,threshold:start+(end-start)*(segment.distance+segment.length*.6)/distance
  }));
}

function bakeFractures(segments) {
  const sprite=canvas(width,height), ctx=sprite.getContext('2d');
  ctx.translate(-left,-top);
  for (const {x,y,dx,dy,width} of segments) {
    detailLine(ctx,x,y,x+dx,y+dy,'#1c171ec4',width);
    detailLine(ctx,x+width-1,y+1,x+dx+width-1,y+dy+1,'#6a484047');
  }
  return sprite;
}

function heatedAt(charge,threshold) {
  return smooth(clamp((charge-threshold+.09)/.15,0,1));
}

export function createIslandFissures() {
  const segments=fractures.flatMap(traceFracture);
  const rock=bakeFractures(segments), glow=createGlow();
  const random=randomFrom(14087);
  const sparks=Array.from({length:11},(_,i)=>({
    x:1156+random()*32,y:397+random()*43,start:random(),lift:11+random()*23,
    speed:.42+random()*.62,drift:4+random()*13,size:i%4===0?2:1
  }));

  return (g,{charge=0,flash=0,time=0,reduced=false}={})=>{
    g.save();
    const opacity=g.globalAlpha;
    const clock=reduced ? 0 : time;
    const pressure=reduced ? .15 : charge;
    const radiance=reduced ? 0 : flash;
    const temperature=.22+.78*smooth(pressure);
    g.drawImage(rock,left,top);
    for (const {x,y,rx,ry,threshold} of lightSites) {
      const heat=Math.max(heatedAt(pressure,threshold)*temperature*.84,radiance);
      if (heat<=0) continue;
      g.globalAlpha=opacity*heat*(.63+.37*Math.sin(y*.08+clock*5)**2);
      g.drawImage(glow,x-rx,y-ry,rx*2,ry*2);
    }
    for (const {x,y,dx,dy,width,threshold} of segments) {
      const heat=Math.max(heatedAt(pressure,threshold)*temperature,radiance);
      const flicker=reduced ? 1 : .88+.12*Math.sin(clock*8.7+x*.34);
      const intensity=heat*flicker;
      g.globalAlpha=opacity*(.35+intensity*.63);
      detailLine(g,x+1,y,x+dx+1,y+dy,heat>.48?'#c44a2c':'#702b29',Math.max(1,width-2));
      if (heat>.18) {
        g.globalAlpha=opacity*intensity;
        detailLine(g,x+1,y,x+dx+1,y+dy,heat>.83?'#ffab5d':heat>.55?'#f46b3a':'#c6442b');
        if (heat>.88 && width>2) {
          g.globalAlpha=opacity*intensity*.82;
          detailLine(g,x+dx*.26+1,y+dy*.26,x+dx*.69+1,y+dy*.69,'#ffd88b');
        }
      }
    }
    if (!reduced && (pressure>.65 || radiance>.06)) {
      for (const {x,y,start,lift,speed,drift,size} of sparks) {
        const age=(clock*speed+start)%1;
        const activity=Math.max((pressure-.65)*1.24,radiance*.65);
        g.globalAlpha=opacity*activity*Math.sin(age*Math.PI);
        pixel(g,x+drift*age,y-lift*age,size,1,age<.25?'#ffc57d':'#e7683f');
      }
    }
    g.restore();
  };
}
