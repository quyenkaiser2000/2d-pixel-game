import {clamp,ellipse,pixel,randomFrom} from '../../engine/pixels.js';
import {arc,contour,diamond,outline,TAU,wash} from './inlay-art.js';
import {etch,jewel,mirrored} from './seal-stone-art.js';

const ink='#101c30',bronze='#875338',gold='#e3b264',ivory='#ffedb2',jade='#85ffde';
const sealY=-40;

function stroke(g,tone,w) {
  g.lineWidth=w;
  g.strokeStyle=tone;
  g.stroke();
}

function lacquer(g) {
  const wood=g.createLinearGradient(0,-95,0,0);
  for(const [stop,tone] of [[0,'#201e30'],[.27,'#0c2b3b'],[.68,'#195152'],[1,'#102332']])
    wood.addColorStop(stop,tone);
  pixel(g,-55,-99,110,99,ink);
  pixel(g,-44,-90,88,87,wood);
  const rng=randomFrom(713);
  for(let i=0;i<220;i++) {
    const x=rng()*84-42,y=rng()*71-84;
    pixel(g,x,y,1,1+rng()*8,i%4?'#0e1f373e':'#90ffcf26');
  }
  mirrored(g,()=>{
    for(let x=3;x<=40;x+=9) {
      pixel(g,x,-82,1,77,'#1020389e');
      pixel(g,x+1,-82,1,77,'#abdaa62a');
    }
    pixel(g,2,-87,1,84,gold);
    pixel(g,40,-75,1,71,gold);
    pixel(g,44,-98,10,96,'#512530');
    pixel(g,46,-98,4,96,'#954433');
    pixel(g,47,-98,1,96,'#e49456');
    for(const y of [-59,-47,-35,-23,-11]) {
      ellipse(g,ink,48,y,3.2,3.3);
      ellipse(g,bronze,48,y,2.3,2.5);
      ellipse(g,gold,47.7,y-.6,2,1.8);
      pixel(g,47,y-2,1,1,ivory);
    }
    etch(g,[[3,-6],[25,-6],[30,-11],[40,-11]]);
    for(const x of [10,20,30]) diamond(g,x,-4,1.7,1.2,ivory);
    jewel(g,36,-16,2.5,3,jade);
  });
  pixel(g,-1,-85,2,83,'#43e2c8');
  pixel(g,0,-85,1,83,'#dbfff5');
  pixel(g,-55,-2,110,1,gold);
}

function canopy(g) {
  mirrored(g,()=>{
    // Cusped arch with a stepped cloud at each spring point.
    g.beginPath();
    g.moveTo(0,-87);
    g.bezierCurveTo(12,-78,27,-89,32,-74);
    g.bezierCurveTo(34,-69,43,-75,43,-62);
    g.lineTo(54,-62);
    g.lineTo(54,-98);
    g.lineTo(0,-98);
    g.fillStyle='#253542';
    g.fill();
    stroke(g,ink,2);
    stroke(g,gold,1);
    g.beginPath();
    g.moveTo(0,-91);
    g.bezierCurveTo(14,-82,29,-94,36,-77);
    g.quadraticCurveTo(46,-77,47,-67);
    stroke(g,bronze,5);
    stroke(g,ivory,1.25);
    g.beginPath();
    g.moveTo(8,-96);
    g.bezierCurveTo(28,-96,31,-97,38,-86);
    g.bezierCurveTo(47,-73,52,-85,47,-89);
    g.bezierCurveTo(42,-93,39,-85,44,-85);
    stroke(g,gold,1.65);
    for(const y of [-71,-68,-65]) pixel(g,44,y,10,1,gold);
    diamond(g,30,-92,2.6,3.8,jade);
  });
  jewel(g,0,-90,6,7,jade);
  diamond(g,0,-90,2,4,ivory);
}

export function dragon(g) {
  wash(g,23,-46,27,42,'#2bc79a54');
  // The broad upper coil tapers into a cloud at the sill.
  g.beginPath();
  g.moveTo(16,-66);
  g.bezierCurveTo(33,-67,40,-56,31,-44);
  g.bezierCurveTo(25,-36,26,-29,37,-32);
  g.bezierCurveTo(31,-23,21,-26,16,-18);
  g.quadraticCurveTo(13,-13,7,-11);
  g.bezierCurveTo(14,-22,12,-24,24,-29);
  g.bezierCurveTo(10,-46,40,-58,15,-61);
  g.closePath();
  const glaze=g.createLinearGradient(0,-67,0,-12);
  for(const [stop,tone] of [[0,'#b6f2c8'],[.2,'#43b496'],[.52,'#14646b'],[.87,'#38b897'],[1,jade]])
    glaze.addColorStop(stop,tone);
  g.fillStyle=glaze;
  g.fill();
  stroke(g,ink,3.6);
  stroke(g,jade,1.25);
  g.beginPath();
  g.moveTo(23,-63);
  g.bezierCurveTo(46,-54,8,-38,29,-30);
  stroke(g,'#e0ffdc',1);
  for(const [x,y] of [[30,-58],[30,-53],[28,-48],[25,-43],[23,-38],[24,-33]])
    outline(g,[[x-2,y-1],[x,y+1],[x+2,y]],'#185255',1,false);
  // Swept antlers and a recurved lower jaw read in profile at court zoom.
  g.beginPath();
  g.moveTo(13,-69);
  g.bezierCurveTo(19,-78,24,-69,29,-76);
  g.moveTo(22,-73);
  g.quadraticCurveTo(18,-75,20,-78);
  stroke(g,ink,4);
  stroke(g,gold,1.8);
  contour(g,[[17,-59],[13,-59],[8,-57],[7,-59],[14,-62],[9,-63],
    [5,-61],[5,-66],[10,-67],[13,-71],[20,-70],[25,-72],[23,-68],
    [29,-67],[23,-64],[24,-60],[19,-61],[16,-56]],true,.24);
  g.fillStyle='#419a89';
  g.fill();
  stroke(g,ink,3);
  stroke(g,'#b0ffe4',1.35);
  outline(g,[[11,-68],[15,-68],[20,-69],[16,-65]],ink,2,false);
  diamond(g,14,-67,2.4,1.3,ivory);
  g.beginPath();
  g.moveTo(8,-64);
  g.bezierCurveTo(3,-59,4,-54,10,-54);
  g.quadraticCurveTo(16,-54,13,-50);
  g.moveTo(38,-48);
  g.bezierCurveTo(39,-41,29,-39,34,-36);
  g.quadraticCurveTo(38,-34,37,-40);
  g.moveTo(15,-11);
  g.bezierCurveTo(21,-12,22,-23,29,-21);
  g.bezierCurveTo(36,-19,28,-13,27,-17);
  stroke(g,ink,3.1);
  stroke(g,gold,1.15);
}

function lock(g) {
  g.save();
  g.translate(0,sealY);
  ellipse(g,ink,0,0,18.5,18.5);
  for(const [r,tone,w] of [[16.5,bronze,3],[17.5,ivory,1],[12.6,gold,1.4],[10.5,jade,.9]])
    arc(g,0,0,r,r,0,TAU,tone,w);
  for(let i=0;i<8;i++) {
    g.rotate(TAU/8);
    diamond(g,0,15,2.7,2.6,i%2?gold:ivory);
    diamond(g,0,15,1.4,1.5,i%2?ink:jade);
    arc(g,0,0,14.6,14.6,.21,.57,gold,1);
  }
  jewel(g,0,0,6,9,jade);
  diamond(g,0,0,2.6,6,'#ecffdb');
  g.restore();
}

export function paintCitadelPortal(g) {
  g.save();
  g.lineCap=g.lineJoin='round';
  lacquer(g);
  mirrored(g,()=>dragon(g));
  canopy(g);
  lock(g);
  g.restore();
}

export function drawPortalLight(g,time,reduced,proximity=0) {
  const near=clamp(proximity,0,1),t=reduced?0:time;
  g.save();
  const alpha=g.globalAlpha;
  g.globalAlpha=alpha*(.56+.28*near+.15*Math.sin(t*1.91));
  wash(g,0,sealY,22,23,'#63ffcdbe');
  wash(g,0,-71,10,16,'#39ffdda0');
  wash(g,0,-11,16,11,'#6affdc94');
  if(!reduced) {
    for(const side of [-1,1]) {
      const angle=t*.68+(side<0?Math.PI:0);
      arc(g,0,sealY,12.6,12.6,angle-.58,angle,'#befff4',1.35);
      diamond(g,12.6*Math.cos(angle),sealY+12.6*Math.sin(angle),1.7,2,ivory);
    }
    for(let i=0;i<10;i++) {
      const age=(t*(.29+.024*(i%3))+i*.39)%1;
      const x=(i%2?1:-1)*(4+Math.sin(age*Math.PI)*23+Math.sin(i*8+t*2)*4);
      g.globalAlpha=alpha*(.46+.54*near)*Math.sin(age*Math.PI);
      diamond(g,x,-8-68*age,.95,2.3,i%3?jade:ivory);
    }
  }
  g.restore();
}
