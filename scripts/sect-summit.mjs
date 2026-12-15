// Use a local static preview that serves scripts/ and src/ as ES modules.
// In its browser console run (await import('/scripts/sect-summit.mjs')).downloadSummit()
// and save the WebP in assets/maps/tong-mon/ before rebuilding the overview.
import {canvas,clamp,pixel,polygon,randomFrom} from '../src/engine/pixels.js';
import {courtAxis,hallCliff,summitBounds} from '../src/maps/tong-mon/plaza-layout.js';
import {flow,springs} from '../src/maps/tong-mon/citadel-mountain.js';
import {drawHallCliffFoot} from '../src/maps/tong-mon/mountain-art.js';
import {wash} from '../src/maps/tong-mon/inlay-art.js';
import {pine} from '../src/tower/groves.js';

const {w,h,y:north}=summitBounds;
const saturate=x=>clamp(x,0,1);
const smooth=x=>{const t=saturate(x);return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;

// Each summit has an axis, elevation, spread 300 units below the tip,
// inclination and fore/aft offset. Overlapping cross sections form saddles
// and buttresses rather than separate silhouettes outlined against the sky.
const ranges=[
  [
    [-1105,74,108,-.27,0],[-1015,-9,123,.16,25],[-970,36,106,.08,75],
    [-900,-154,160,-.22,3],[-847,-102,71,-.06,25],[-779,-87,126,.04,0],
    [-594,-180,158,.18,12],[-549,-115,71,.12,32],[-464,-39,90,-.08,26],
    [-276,-199,130,.1,2],[-167,-285,118,.4,0],[133,-214,145,-.16,44],
    [351,-103,174,-.21,48],[456,-135,86,-.1,30],[562,-178,161,.07,14],
    [654,-99,83,.07,66],[720,-95,131,.12,0],[882,-41,166,.04,0],
    [987,-145,180,.24,33],[1034,-85,121,.23,0],[1140,51,84,-.15,28]
  ],[
    [-995,99,124,.28,14],[-866,17,127,-.18,34],[-745,-91,154,-.25,30],
    [-655,-27,75,-.17,118],[-579,-23,104,-.11,15],[-467,43,138,.3,34],
    [-379,-36,141,-.15,20],[-229,-150,99,-.1,28],[109,-198,111,.15,29],
    [223,-86,116,.06,55],[283,-48,116,.16,11],[483,-56,152,.23,8],
    [753,-144,116,.03,5],[788,-83,67,.24,61],[862,17,152,.24,22],[978,78,120,.19,0]
  ],[
    [-833,94,122,-.22,3],[-700,51,107,-.07,30],[-641,-26,117,-.11,45],
    [-478,52,148,-.19,28],[-348,-89,112,-.19,44],[-305,-44,81,-.24,80],
    [-146,-161,71,-.17,7],[-41,-315,156,-.22,2],[-27,-304,140,.12,47],
    [48,-236,76,.06,16],[93,-117,87,.11,23],[175,-36,115,.09,117],
    [287,-5,119,.19,7],[365,-141,125,.08,8],[421,-40,85,.09,77],
    [567,61,155,.21,4],[690,25,129,.06,15],[808,56,113,.32,62],[881,126,130,.27,55]
  ],[
    [-611,176,122,-.08,45],[-551,17,100,-.20,14],[-476,-31,111,-.14,18],
    [-371,112,140,-.11,51],[-278,67,174,-.26,20],[-134,4,159,-.23,65],
    [15,130,205,.16,55],[219,97,151,.07,72],[353,61,128,.09,80],
    [463,69,116,.19,97],[537,-16,115,.19,7],[641,166,132,.11,76]
  ]
];

// Buttresses, their small catchment shelves and the trees rooted in them
// share the same anchors. Bare ledges carry the cascades.
const ledges=[
  [],[],
  [[-651,23,19,-1,.17],[-351,-43,27,-1,.21],[-160,-64,26,-1,.24],
    [108,-44,23,1,.19],[388,-66,29,1,.29],[691,64,22,1,.21],
    ...springs.filter(source=>source[4]===2).map(([x,y,,width])=>[x,y,width*3])],
  [[-478,21,25,1,.23],[-552,65,37,-1,.39],[-492,241,44,-1,.43],
    [545,59,39,1,.38],[580,103,24,1,.18],[477,293,38,1,.39],
    [-547,86,26],[540,118,29],[-512,375,35,-1,.28],[508,394,32,1,.27]]
];

function rockNoise(seed) {
  const random=randomFrom(seed);
  const table=Float32Array.from({length:65536},()=>random()*2-1);
  return (u,v)=>{
    const x=Math.floor(u),y=Math.floor(v),a=x&255,b=(x+1)&255,c=(y&255)*256,d=((y+1)&255)*256;
    return mix(mix(table[c+a],table[c+b],u-x),mix(table[d+a],table[d+b],u-x),v-y);
  };
}

// A depth buffer seen from the hall. Columns widen towards the foot;
// joints cut across them at an angle and erosion follows the rock grain.
function relief(peaks,shelves,noise) {
  const z=new Float32Array(w*h).fill(-1000);
  for(let row=0;row<h;row++) {
    const y=row+north;
    for(let col=0;col<w;col++) {
      const x=col-w/2,i=row*w+col;
      const warp=noise(x/64,y/119)*15+noise(x/21,y/44)*5+noise(x/6,y/8)*2.2;
      const u=x+warp;
      const v=y+noise(x/48,y/62)*23+noise(x/12,y/14)*7+noise(x/3,y/4)*2.3;
      let front=-1000;
      for(const [axis,tip,span,lean,offset] of peaks) {
        const drop=v-tip;
        if(drop<0) continue;
        const shoulder=smooth((drop-39-offset*.66)/32);
        const width=span*(.024+.12*smooth(drop/35)+.15*shoulder+.7*drop/300);
        const distance=Math.abs(u-axis-drop*lean);
        if(distance>=width) continue;
        const face=width*(1-(distance/width)**1.5)**.64;
        front=Math.max(front,offset+face+.13*drop);
      }
      if(front===-1000) continue;
      const grain=u+v*.035+noise(u/37,v/112)*5;
      const fault=noise(u/103,(v+u*.34)/49)+noise(u/45,v/58)*.33;
      const ledge=smooth(fault*6);
      const flutes=33*noise(grain/34,v/157)+13*noise(grain/13,v/90)+
        4.7*noise(grain/4.4,v/43)+1.46*noise(grain/1.7,v/12);
      z[i]=front+flutes+ledge*10+noise(u/8,v/13)*1.47+noise(u/2,v/2)*.62;
    }
  }
  for(const [x,y,r] of shelves) {
    for(let v=-8;v<r*3;v++) for(let u=-r;u<=r;u++) {
      const i=(v+y-north)*w+u+x+w/2;
      if(z[i]===-1000) continue;
      const s=u/r+.11*noise(u/6,v/31);
      const drop=v-u*.13+noise(u/11,v/8)*2;
      const rib=1-smooth(Math.abs(s));
      z[i]+=rib*r*.81*smooth((drop+5)/7)*(1-smooth(drop/(r*3)));
    }
  }
  return z;
}

// Shade from the surface normal and test the same ray against the higher
// terrain to the northwest. Sky light still reaches shaded joints.
function paintRock(peaks,layer) {
  const noise=rockNoise(739+layer*103),random=randomFrom(11+layer*17);
  const depth=relief(peaks,ledges[layer],noise);
  const art=canvas(w,h),g=art.getContext('2d'),image=g.createImageData(w,h);
  const sunSlope=.28;
  const reach=[3,5,8,12,18,26,36,48,63,83,112,145,191];
  for(let row=0;row<h;row++) for(let col=0;col<w;col++) {
    const i=row*w+col,z=depth[i];
    if(z===-1000) continue;
    const x=col-w/2,y=row+north;
    const horizontal=Math.abs(x);
    const lip=horizontal+noise(x/41,y/66)*11+noise(x/6,y/24)*4;
    const foot=layer===3?mix(584,346,smooth((lip-516)/84)):[142,227,284][layer];
    const blend=layer===3?122:172;
    const alpha=(1-smooth((y-foot+blend)/blend))*smooth((w/2-horizontal)/206);
    if(alpha===0) continue;
    const dz=k=>Math.abs(depth[k]-z)<25?depth[k]-z:0;
    const dx=(dz(i+1)-dz(i-1))*.26+(dz(i+3)-dz(i-3))*.08;
    const dy=(dz(i+w)-dz(i-w))*.26+(dz(i+w*3)-dz(i-w*3))*.08;
    const normal=1/Math.hypot(1,dx,dy);
    const light=saturate((.77*dx+.64*dy+.094)*normal);
    let shade=0;
    for(const r of reach) {
      if(r>row || r>col) break;
      const wall=depth[i-r*w-r]-z-r*sunSlope;
      shade=Math.max(shade,smooth(wall/(4+r*.19)));
    }
    const ochre=noise(x/43,y/36)*.5+noise(x/13,y/17)*.23;
    const grain=(random()-.5)*9;
    const high=smooth((171-y)/318);
    const sun=light*(1-shade*.93)*(.19+high*.81);
    const sky=saturate((dy+.51)*normal)*.48+normal*.19;
    const base=sky*48+grain+ochre*14;
    let red=14+base+sun*201,green=35+base+sun*139,blue=55+base+sun*83;
    const growth=noise(x/23,y/16)+noise(x/7,y/5)*.42+grain*.055;
    const moss=smooth((dy*normal+.32*ochre-.33)*2.8)*smooth((growth+.11)*3);
    red-=moss*(4+sun*59);
    green+=moss*(8-sun*19);
    blue-=moss*(19+sun*35);
    const valley=y+noise(x/104,y/71)*41+noise(x/30,y/33)*9;
    const fog=[.76,.48,.085,.022][layer]+[.23,.52,.63,.16][layer]*smooth((valley+134-layer*65)/214);
    const west=Math.exp(-(((x+434)/393)**2+((y+142)/265)**2));
    const depthHaze=saturate(fog+.15*west);
    const k=i*4;
    image.data[k]=mix(red,126+west*137,depthHaze);
    image.data[k+1]=mix(green,181+west*43,depthHaze);
    image.data[k+2]=mix(blue,207-west*40,depthHaze);
    image.data[k+3]=alpha*255;
  }
  g.putImageData(image,0,0);
  g.translate(w/2,-north);
  if(layer>=2) {
    // Locate the actual skyline instead of distributing trees on a
    // horizontal baseline. Leave exposed rock between groups of pines.
    g.globalAlpha=layer===2?.61:.81;
    for(let col=46;col<w-46;col++) {
      let row=0;
      while(row<h && depth[row*w+col]===-1000) row++;
      const x=col-w/2,y=row+north;
      if(y< -138 || y>87 || Math.abs(x)>825 || noise(x/45,y/33)+noise(x/14,y/14)*.6<.24) continue;
      const i=row*w+col;
      if(image.data[i*4+3]<248 || depth[i+w*4-4]===-1000 || depth[i+w*4+4]===-1000 ||
        depth[i+w*8]===-1000 || depth[i+w*14]===-1000) continue;
      if(random()<.12) {
        const size=(.025+random()*.071)*(.48+layer*.2);
        g.save();
        g.translate(x,y+2);
        g.scale(x<0?-size:size,size);
        pine(g,random);
        g.restore();
      }
      if(random()<.35) moss(g,random,x,y+3,2+random()*4);
    }
    g.globalAlpha=1;
  }
  for(const [x,y,r,lean,size] of ledges[layer]) {
    if(size) ledge(g,random,x,y,r,lean,size);
  }
  return art;
}

function moss(g,random,x,y,r) {
  for(let k=0;k<r*1.6;k++) {
    const dx=(random()-.5)*2;
    const u=x+dx*r,v=y+(random()-.5)*r*.21+Math.sin(dx*5)*r*.11;
    const h=1+random()**5*r*.43;
    pixel(g,u,v,2+random()*3,h+1,'#193638ba');
    pixel(g,u-1,v-1,4,2,random()<.54?'#435947':'#37524a');
    if(random()<.52) pixel(g,u-1,v-2,1+random()*3,1,random()<.78?'#86a066':'#c9bf78');
  }
}

function spring(g,random,x,y,h,w) {
  g.save();
  g.translate(x,y);
  const dir=Math.sign(x);
  g.scale(dir,1);
  // A rocky runoff channel narrows before the lip. The free sheet
  // accelerates outwards and breaks into wind-blown strands below.
  wash(g,0,w*.72,w*2.2,w*2.1,'#07192aaf');
  polygon(g,'#1d3546ae',[[-2*w,-.7*w],[-.45*w,-w],[1.2*w,-3],[1.5*w,3],[.3*w,12],[-1.6*w,4]]);
  const run=g.createLinearGradient(-2*w,-w,0,0);
  run.addColorStop(0,'#49748000');
  run.addColorStop(.7,'#6f969c');
  run.addColorStop(1,'#acdfda');
  polygon(g,run,[[-2.6*w,-1.43*w],[-1.48*w,-.83*w],[-.47*w,-.72*w],
    [.25*w,-1],[.16*w,2],[-.86*w,1],[-w,-.32*w],[-1.91*w,-.59*w]]);
  moss(g,random,-1.28*w,-2,w*.78);
  moss(g,random,.98*w,-2,w*.67);
  wash(g,0,0,w*2.5,w*1.4,'#b1fff44d');
  wash(g,0,h*.35,w*2.4,h*.48,'#78e5ff45');
  const sheet=g.createLinearGradient(0,0,0,h);
  sheet.addColorStop(0,'#c8f7ed');
  sheet.addColorStop(.18,'#9ed8e89e');
  sheet.addColorStop(.7,'#accff74a');
  sheet.addColorStop(1,'#e8f4ff00');
  for(let i=0;i<w+3;i++) {
    const dx=(random()-.5)*w;
    const edge=[];
    for(let j=0;j<=15;j++) {
      const t=j/15;
      edge.push([dx*(1+t*t*2.6)+flow(w,t)+random()*t*3,h*t*t]);
    }
    g.globalAlpha=.27+random()*.59;
    polygon(g,sheet,[...edge,...edge.map(([u,v])=>[u+1.2+2*v/h,v]).reverse()]);
  }
  g.globalAlpha=1;
  wash(g,w,h*.8,w*4.5,h*.26,'#daf4ff38');
  g.restore();
}


function ledge(g,random,x,y,r,lean,size) {
  g.save();
  g.translate(x,y);
  g.scale(lean,1);
  // Project the sun-facing corners of the shelf above the contact shadow.
  // Each flake of granite tapers back into the parent wall at a different depth.
  wash(g,-r*.12,r*.53,r*1.18,r*.94,'#04152a99');
  const stone=randomFrom(7351+x+y);
  for(let j=0;j<14;j++) {
    const u=r*(j/9-.9),v=u*.17+Math.sin(u*.24)*2+1;
    const span=r*(.09+.13*stone()),length=r*(1.06+stone())*(1-.64*Math.abs(u/r));
    const dark=stone()<.45;
    const face=g.createLinearGradient(0,v,0,v+length);
    face.addColorStop(0,dark?'#192b3dee':'#435564e6');
    face.addColorStop(1,'#25394c00');
    polygon(g,face,[[u,v],[u+span,v+2],[u+span*.7,v+length*.45],[u-r*.29,v+length],[u-r*.2,v+length*.39]]);
    polygon(g,dark?'#485452':'#849085',[[u,v+1],[u+span*.8,v-3],[u+span,v+2],[u-span*.36,v+5]]);
  }
  for(let n=0;n<15;n++) {
    const u=(random()*1.5-.89)*r,v=u*.17+Math.sin(u*.24)*2+random()*6;
    moss(g,random,u,v,r*(.08+random()*.19));
  }
  for(let n=0;n<4;n++) {
    const u=-r*random(),s=(.18+random()*.3)*size;
    g.save();
    g.translate(u,u*.17+2);
    g.scale(s,s);
    pine(g,random);
    g.restore();
  }
  g.scale(size,size);
  g.transform(1,0,random()*.62-.57,.73+random()*.34,0,0);
  pine(g,random);
  g.restore();
}

export function buildSummit() {
  const art=canvas(w,h),g=art.getContext('2d');
  g.translate(w/2,-north);
  const sky=g.createLinearGradient(-w/2,0,w/2,0);
  sky.addColorStop(0,'#adbdd800');
  sky.addColorStop(.22,'#d6dadd');
  sky.addColorStop(.56,'#bbd5db');
  sky.addColorStop(.78,'#adc7dc');
  sky.addColorStop(1,'#b1cbe300');
  g.fillStyle=sky;
  g.fillRect(-w/2,north,w,320-north);
  wash(g,-447,-114,462,351,'#ffedbdfb');
  const mist=g.createLinearGradient(0,0,0,295);
  mist.addColorStop(0,'#0000');
  mist.addColorStop(1,'#000');
  g.globalCompositeOperation='destination-out';
  g.fillStyle=mist;
  g.fillRect(-w/2,0,w,325);
  g.globalCompositeOperation='source-over';
  g.save();
  g.translate(-courtAxis,0);
  drawHallCliffFoot(g,hallCliff);
  g.restore();
  const random=randomFrom(90237);
  for(let layer=0;layer<ranges.length;layer++) {
    g.drawImage(paintRock(ranges[layer],layer),-w/2,north);
    for(const source of springs) if(source[4]===layer) spring(g,random,...source);
    if(layer===1) {
      wash(g,-395,-114,412,191,'#ffe8b6c9');
      wash(g,507,-57,352,187,'#c5f1ff8d');
    }
    if(layer===2) {
      wash(g,-389,-90,195,135,'#ffd99950');
      wash(g,-466,61,383,112,'#d2e8ea80');
      wash(g,401,31,287,133,'#b2dbeb78');
    }
  }
  return art.toDataURL('image/webp',.96);
}

export function downloadSummit() {
  const link=document.createElement('a');
  link.download='dai-son-thien-mon.webp';
  link.href=buildSummit();
  link.click();
}
