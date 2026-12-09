import {clamp,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';

const lipY=176, landingY=262;
const landingX=1123;
// This silhouette follows the painted cascade and stops behind the central spire.
const silhouette=[
  [1119,175],[1124,174],[1126,182],[1128,187],[1131,193],[1133,199],[1131,207],
  [1132,215],[1129,223],[1128,231],[1129,240],[1129,247],[1127,256],[1128,262],
  [1126,266],[1122,263],[1118,255],[1118,246],[1115,240],[1117,231],[1117,224],
  [1114,218],[1115,212],[1110,208],[1109,201],[1110,194],[1114,187],[1116,180]
];

function fallX(y) {
  const widen=Math.sin(Math.PI*clamp((y-lipY)/48,0,1));
  return 1121+widen*.7+Math.sin((y-lipY)*.14)*1.15+(y-lipY)*.022;
}

function halfWidth(y) {
  const spread=clamp((y-lipY)/23,0,1);
  const taper=clamp((y-204)/(landingY-204),0,1);
  return 2.3+spread*7.7-taper*6.4;
}

function glow(g,x,y,rx,ry,color,alpha) {
  g.save();
  g.translate(x,y);
  g.scale(1,ry/rx);
  const halo=g.createRadialGradient(0,0,1,0,0,rx);
  halo.addColorStop(0,`rgba(${color},${alpha})`);
  halo.addColorStop(.4,`rgba(${color},${alpha*.46})`);
  halo.addColorStop(1,`rgba(${color},0)`);
  ellipse(g,halo,0,0,rx,rx);
  g.restore();
}

function drawFlow(g,time,pulse,strands) {
  g.save();
  g.beginPath();
  for (const [x,y] of silhouette) g.lineTo(x,y);
  g.closePath();
  g.clip();

  const body=g.createLinearGradient(1109,0,1133,0);
  body.addColorStop(0,'#8c2528c4');
  body.addColorStop(.24,'#e75024cf');
  body.addColorStop(.48,'#ff8d31d1');
  body.addColorStop(.67,'#e75920d9');
  body.addColorStop(1,'#8b2624d1');
  g.fillStyle=body;
  g.fillRect(1107,173,27,95);

  // Long uninterrupted dark ribbons give the brighter moving threads form.
  for (let i=0;i<3;i++) {
    const offset=[-.78,.18,.82][i];
    const points=[];
    for (let y=lipY;y<=landingY+6;y+=5) {
      const sway=Math.sin(y*.12-time*4+i*2)*.7;
      points.push([Math.round(fallX(y)+halfWidth(y)*offset+sway),y]);
    }
    const thickness=i===1?1.2:1.7;
    polygon(g,i===1?'#c9562aaa':'#ac3827d4',
      [...points,...points.toReversed().map(([x,y])=>[x+thickness,y])]);
  }

  const distance=landingY-lipY+5;
  for (const strand of strands) {
    const progress=(strand.phase+time*strand.speed)%1;
    // Acceleration follows the drop. The streak grows as it reaches the foot.
    const head=lipY+distance*(progress*.57+progress*progress*.43);
    const tail=strand.length*(.62+progress*.87);
    for (let d=0;d<tail;d+=3) {
      const y=head-d;
      if (y<lipY) break;
      const sway=Math.sin(y*.085-time*3.2+strand.phase*5)*.85;
      const x=fallX(y)+strand.lane*halfWidth(y)+sway;
      const strength=Math.sin(Math.PI*progress)**.42*(1-d/tail);
      g.globalAlpha=(strand.hot?.84:.68)*strength*pulse;
      pixel(g,x,y,strand.width,d<3?4:3,strand.hot?'#ffd375':'#ff9e45');
      if (strand.hot && d===0 && strand.lane<.5) {
        pixel(g,x,y+1,1,3,'#fff0b4');
      }
    }
  }
  g.restore();
}

function drawImpact(g,time,pulse,sparks) {
  // The central spire hides the impact below this small visible crest.
  g.save();
  g.beginPath();
  for (const [x,y] of [[1096,248],[1109,243],[1138,243],[1144,249],
    [1136,259],[1127,265],[1121,265],[1118,257],[1098,256]]) g.lineTo(x,y);
  g.closePath();
  g.clip();
  glow(g,landingX,landingY-2,19,9,'255,92,21',.62*pulse);
  g.globalAlpha=.70*pulse;
  polygon(g,'#f7742a',[[1114,259],[1118,255],[1120,259],[1125,254],[1128,257],
    [1131,256],[1133,260],[1127,263],[1119,263]]);
  g.globalAlpha=.62*pulse;
  pixel(g,1121,259,7,2,'#ffb054');
  pixel(g,1123,260,3,1,'#ffdc83');
  g.restore();

  for (const spark of sparks) {
    const phase=(time*spark.rate+spark.phase)%1;
    if (phase>=.53) continue;
    const progress=phase/.53;
    const x=landingX+spark.offset*progress;
    const y=landingY-2-4*progress*(1-progress)*spark.height-progress*2;
    g.globalAlpha=(1-progress)**1.45*.78;
    pixel(g,x,y,spark.size,spark.size===2?2:1,spark.color);
    if (spark.size===2) {
      g.globalAlpha*=.45;
      pixel(g,x-spark.offset*.043,y+1,1,2,'#fd632e');
    }
  }
  g.globalAlpha=1;
}

export function createWaterfall() {
  const random=randomFrom(84119);
  const strands=Array.from({length:30},(_,i)=>({
    phase:random(),lane:(random()-.5)*1.75,speed:.92+random()*.73,length:5+random()*15,
    width:i%5===0?2:1,hot:i%3!==1
  }));
  const sparks=Array.from({length:13},(_,i)=>({
    phase:random(),rate:.52+random()*.65,offset:(i%2?1:-1)*(6+random()*29),
    height:7+random()*21,size:i%4===0?2:1,color:i%3===0?'#ffdb83':'#ff9746'
  }));
  const wisps=Array.from({length:6},()=>({
    phase:random(),speed:.24+random()*.29,x:1111+random()*25,lift:38+random()*27
  }));

  return (g,time,reduced)=>{
    const t=reduced?0:time;
    const pulse=.91+Math.sin(t*5.1)*.065+Math.sin(t*10.6)*.025;
    g.save();
    // A wide low-alpha halo warms the rock, while retaining the painted facets.
    glow(g,1118,188,44,23,'246,108,44',.30*pulse);
    glow(g,1120,219,36,52,'255,106,27',.24*pulse);
    glow(g,1129,251,35,22,'250,97,27',.21*pulse);
    if (!reduced) {
      for (const wisp of wisps) {
        const age=(wisp.phase+t*wisp.speed)%1;
        const x=wisp.x+Math.sin(age*4+wisp.phase*8)*10+age*14;
        const fade=Math.sin(Math.PI*age);
        glow(g,x,landingY-6-age*wisp.lift,10+age*17,4+age*7,'237,115,53',fade*.14);
        if (wisp.phase>.37) {
          g.globalAlpha=fade*.43;
          pixel(g,x+3,landingY-9-age*(wisp.lift+5),1,2,'#ffd284');
          g.globalAlpha=1;
        }
      }
    }
    drawFlow(g,t,pulse,strands);
    drawImpact(g,t,pulse,reduced?[]:sparks);
    g.restore();
  };
}
