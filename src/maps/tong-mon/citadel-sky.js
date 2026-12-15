import {drawStaticSprite} from './static-sprite.js';
import {canvas,ellipse,pixel} from '../../engine/pixels.js';
import {arc,diamond,outline,TAU,wash} from './inlay-art.js';
import {citadelView} from './plaza-layout.js';

// The full astrolabe sits behind the three roofs. The ridge hides its lower
// rim, so star trails can pass behind the eaves without a per-frame mask.
const cy=-207,radius=184;
export const skyHeight=418;
const gold='#f6d28c',light='#e4fff4',jade='#78ffdd';
const polar=(a,r)=>[Math.sin(a)*r,cy-Math.cos(a)*r];

function aureole(g) {
  wash(g,0,cy,370,210,'#0b243dce');
  wash(g,0,cy-73,254,140,'#197e838f');
  wash(g,0,cy-110,197,96,'#50fdd04c');
  ellipse(g,'#12374557',0,cy,radius,radius);
  for(const [r,color,w] of [[1,'#3effc817',35],[1,'#60f6da51',11],[1,'#8fffdbb8',4],
    [1,light,1.3],[.976,gold,1],[.94,'#59c6b58e',1],[.898,gold,1],[.88,jade,1.4],
    [.84,'#88ffcd82',.75],[.732,'#fff3a561',1]]) arc(g,0,cy,radius*r,radius*r,0,TAU,color,w);
  for(let i=-45;i<=45;i++) {
    const a=i*TAU/144;
    outline(g,[polar(a,166),polar(a,i%3?170:177)],i%3?'#b0ffe3a0':'#ffe4a3',i%3?.9:1.5,false);
    if(i%3===0) diamond(g,...polar(a,180),1.65,1.7,gold);
    if(i%6) continue;
    g.save();
    g.translate(...polar(a,171));
    g.rotate(a);
    diamond(g,0,0,7,16,'#255260');
    diamond(g,0,0,6,14,gold);
    diamond(g,0,0,4.5,11,'#204659');
    diamond(g,0,0,2.6,7,jade);
    diamond(g,0,0,1.3,5,light);
    g.restore();
    const b=a+TAU/24;
    outline(g,[polar(a,156),polar((a+b)/2,142),polar(b,156)],'#9bfce7a4',1,false);
  }
}

// One billowing cloud, with the light catching only its upper edge.
function cloud() {
  const image=canvas(528,150),g=image.getContext('2d');
  g.setTransform(3,0,0,3,222,87);
  g.beginPath();
  g.moveTo(-72,5);
  g.bezierCurveTo(-37,8,-34,-17,-9,-12);
  g.bezierCurveTo(2,-33,35,-29,34,-8);
  g.bezierCurveTo(42,-13,54,-10,56,-3);
  g.bezierCurveTo(68,2,85,-5,100,-6);
  g.bezierCurveTo(54,5,37,14,12,7);
  g.quadraticCurveTo(-5,2,-36,9);
  const mist=g.createLinearGradient(0,-25,0,12);
  mist.addColorStop(0,'#acfff0a4');
  mist.addColorStop(.45,'#4dbeae8a');
  mist.addColorStop(1,'#6dd4df00');
  g.fillStyle=mist;
  g.fill();
  g.strokeStyle='#b2fff197';
  g.lineWidth=1.1;
  g.stroke();
  g.beginPath();
  g.moveTo(-61,2);
  g.bezierCurveTo(-38,3,-25,-18,-7,-11);
  g.bezierCurveTo(3,-35,36,-22,26,-7);
  g.bezierCurveTo(16,5,2,-7,12,-12);
  g.quadraticCurveTo(20,-15,19,-8);
  g.moveTo(-18,1);
  g.bezierCurveTo(0,-7,12,10,37,1);
  g.moveTo(14,12);
  g.quadraticCurveTo(32,18,64,6);
  g.strokeStyle='#ddfff2';
  g.lineWidth=1.7;
  g.stroke();
  return image;
}

const clouds=[
  [-216,-213,-1.36],[-320,-258,-.87],[-163,-312,-.75],[-81,-365,-.55],
  [274,-195,1.36],[340,-228,.87],[163,-284,.75],[81,-355,.55]
];
let sky,mist;
function paintSky() {
  const image=canvas(1872,skyHeight*2),g=image.getContext('2d');
  g.setTransform(2,0,0,2,image.width/2,image.height);
  aureole(g);
  for(const side of [-1,1]) wash(g,side*302,-158,150,130,'#0d263fa3');
  const beam=g.createLinearGradient(0,-skyHeight,0,-320);
  beam.addColorStop(0,'#98ffed00');
  beam.addColorStop(.55,'#a2ffea64');
  beam.addColorStop(1,'#b6fff4ec');
  for(const [w,opacity] of [[46,.13],[21,.27],[7,.47],[2,.97]]) {
    g.globalAlpha=opacity;
    pixel(g,-w/2,-skyHeight,w,skyHeight-320,beam);
  }
  return image;
}

export function drawCitadelSky(g,{x},time,reduced) {
  sky??=paintSky();
  mist??=cloud();
  g.save();
  g.translate(x,citadelView.doorY);
  g.imageSmoothingEnabled=true;
  drawStaticSprite(g,sky,-468,-skyHeight,936,skyHeight);
  for(const [x,y,scale] of clouds) {
    const phase=(reduced?0:time)*(.23+.09*Math.abs(scale))+x*.027;
    g.save();
    g.translate(x+11*Math.sin(phase),y+3*Math.sin(phase*1.4));
    g.scale(scale,Math.abs(scale));
    g.globalAlpha*=.76+.1*Math.cos(phase);
    g.drawImage(mist,-74,-29,176,50);
    g.restore();
  }
  if(!reduced) {
    const alpha=g.globalAlpha;
    for(let i=0;i<7;i++) {
      const a=time*.115+TAU*i/7,r=i%2?radius:radius*.882;
      const [u,v]=polar(a,r);
      if(v>-135) continue;
      arc(g,0,cy,r,r,a-Math.PI/2-.29,a-Math.PI/2,'#e5fff3df',1.9);
      wash(g,u,v,18,18,'#58ffcaac');
      diamond(g,u,v,3,6,light);
      diamond(g,u,v,7,1.5,light);
    }
    for(let i=0;i<46;i++) {
      const age=(i*.618+time*(.1+.014*(i%6)))%1;
      const u=(i%2?1:-1)*(130+(i*47)%291)+Math.sin(time+i)*9;
      const v=-125-(i*23)%90-age*115;
      g.globalAlpha=alpha*Math.sin(age*Math.PI);
      diamond(g,u,v,i%5?1:2,i%5?2:4,i%3?jade:gold);
    }
  }
  g.restore();
}
