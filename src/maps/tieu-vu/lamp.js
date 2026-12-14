import {canvas, detailLine, ellipse, pixel, polygon} from '../../engine/pixels.js';
import {drawLotusFire,drawLotusLight,flameFrame,lotusTones} from '../../effects/lotus-fire.js';

const stone=['#acb39a','#728e85','#486963','#314d50','#657c70'];
const stoneLight=['#c6c4a8','#a1ac91','#668075','#415d57','#8f9f8b'];
const bronze=['#b5a175','#887851','#5c5b45','#414d3f','#867d53'];

function course(g,y,r,depth,height,colors) {
  const [top,left,front,right,edge]=colors;
  const rim=[[-r,y],[-r*.58,y-depth],[r*.54,y-depth],[r,y],[r*.59,y+depth],[-r*.61,y+depth]];
  for(const [i,color] of [[3,right],[4,front],[5,left]]) {
    const [x1,y1]=rim[i], [x2,y2]=rim[(i+1)%rim.length];
    polygon(g,color,[[x1,y1],[x2,y2],[x2,y2+height],[x1,y1+height]]);
  }
  polygon(g,top,rim);
  detailLine(g,...rim[0],...rim[1],edge);
  detailLine(g,...rim[5],...rim[4],edge);
}

function lotusPetal(g,x,y,dx,dy,width,light,shade,edge) {
  const root=[x,y], tip=[x+dx,y+dy];
  const fold=[x+dx*.57,y+dy*.42];
  const shoulder=[fold[0]-width,fold[1]-2];
  polygon(g,shade,[root,shoulder,tip,[fold[0]+width,fold[1]+1]]);
  polygon(g,light,[root,shoulder,tip,fold]);
  detailLine(g,...shoulder,...tip,edge);
}

export function drawLampStone(g) {
  course(g,-4,24,4,4,stone);
  course(g,-8,22,5,3,stoneLight);
  course(g,-12,18,4,3,stone);
  course(g,-16,14,4,2,stoneLight);

  polygon(g,'#344f50',[[-11,-16],[-9,-26],[-12,-44],[12,-44],[10,-24],[12,-16],[6,-13],[-7,-13]]);
  polygon(g,'#8f9f8a',[[-11,-17],[-9,-26],[-12,-44],[-6,-43],[-4,-27],[-6,-15]]);
  polygon(g,'#69827a',[[-6,-43],[6,-43],[5,-27],[6,-15],[-6,-15],[-4,-27]]);
  polygon(g,'#4b655d',[[6,-43],[12,-44],[10,-24],[12,-17],[6,-15],[5,-27]]);
  detailLine(g,-7,-42,-5,-28,'#b5b79a');
  detailLine(g,7,-40,6,-26,'#354d4a');
  polygon(g,'#405d55',[[-4,-36],[0,-39],[4,-36],[4,-23],[0,-20],[-4,-23]]);
  polygon(g,'#6f8a71',[[-3,-35],[0,-37],[3,-35],[3,-25],[0,-22],[-3,-25]]);
  polygon(g,'#2f4e48',[[0,-35],[2,-31],[0,-29],[-2,-31]]);
  pixel(g,0,-33,1,2,'#d0b783');
  detailLine(g,-2,-26,1,-26,'#9aa780');
  pixel(g,0,-25,1,2,'#9aa780');
  course(g,-43,14,4,3,stone);
  course(g,-46,18,5,2,stoneLight);
  course(g,-48,19,5,2,bronze);

  // Cuts and mineral stains follow the stone faces and the individual courses.
  detailLine(g,-16,-8,-12,-8,'#546e5d');
  detailLine(g,-13,-7,-7,-7,'#738563');
  detailLine(g,-12,-12,-9,-11,'#e0d5ac');
  detailLine(g,-9,-21,-10,-17,'#637e65');
  detailLine(g,10,-16,7,-15,'#819268');
  detailLine(g,16,-2,20,-3,'#73866b');
  detailLine(g,-7,1,-4,1,'#9a9f80');
  pixel(g,-15,-2,4,2,'#78896c');
  pixel(g,-13,-1,6,1,'#5f765f');
  pixel(g,7,-5,4,1,'#466252');
  pixel(g,12,-10,2,1,'#b4b492');
  pixel(g,-7,-23,1,2,'#536d60');
  pixel(g,8,-32,1,2,'#6a7b63');

  // The soot-darkened bowl sits inside two overlapping layers of bronze petals.
  lotusPetal(g,-4,-47,-19,-16,4,'#838a66','#545e48','#aa9b6b');
  lotusPetal(g,0,-48,-11,-24,4,'#b5a675','#65735a','#d6bb82');
  lotusPetal(g,2,-49,8,-25,4,'#a89b6b','#5c6c56','#c4a877');
  lotusPetal(g,5,-48,17,-18,4,'#8a8963','#536852','#a49a6b');
  ellipse(g,'#b29b67',0,-52,17,5);
  ellipse(g,'#69593c',0,-52,15,4);
  ellipse(g,'#303b32',0,-52,12,3);
  pixel(g,-7,-52,4,1,'#a65c36');
  pixel(g,2,-52,5,1,'#a66a3f');
}

export function drawLampRim(g) {
  lotusPetal(g,-5,-47,-18,-14,4,'#aea77d','#647660','#dbbf8b');
  lotusPetal(g,5,-47,18,-14,4,'#9b9c73','#5c715b','#b9ac7e');
  lotusPetal(g,-6,-45,-11,-10,3,'#a5a17a','#637861','#c7b181');
  lotusPetal(g,6,-45,11,-10,3,'#8d9570','#536d5a','#b9aa79');
  lotusPetal(g,-1,-45,-4,-11,3,'#bab084','#748367','#dfc28d');
  lotusPetal(g,1,-45,5,-10,3,'#a9a77c','#64795f','#ceba87');
  detailLine(g,-6,-44,6,-44,'#665e42');
  pixel(g,-2,-45,4,1,'#a89561');
}

function makeGlow(color,opacity) {
  const light=canvas(96,96), g=light.getContext('2d');
  const falloff=g.createRadialGradient(48,48,0,48,48,48);
  falloff.addColorStop(0,`rgba(${color},${opacity})`);
  falloff.addColorStop(.34,`rgba(${color},${opacity*.57})`);
  falloff.addColorStop(.70,`rgba(${color},${opacity*.15})`);
  falloff.addColorStop(1,`rgba(${color},0)`);
  g.fillStyle=falloff;
  g.fillRect(0,0,96,96);
  return light;
}

const flameScale=.77, coalY=-52;
const colors=lotusTones.jade;
const flicker=t=>flameFrame(t).pulse;

export function createLampLight() {
  const groundGlow=makeGlow('77,241,209',.50);
  const contactShadow=makeGlow('30,50,53',.56);
  return {
    drawGround(g,t) {
      g.globalAlpha=.37+flicker(t)*.37;
      g.drawImage(groundGlow,-51,-18,102,39);
      g.drawImage(groundGlow,-28,-11,56,23);
      g.globalAlpha=1;
      g.drawImage(contactShadow,-28,-8,56,21);
    },
    drawFire(g,t) {
      const frame=flameFrame(t);
      drawLotusFire(g,colors,frame,0,coalY,flameScale);
      return frame;
    },
    drawFireLight(g,frame) {
      drawLotusLight(g,colors,frame,0,coalY,flameScale,.88);
    },
    drawReflection(g,x,y,dx,dy,t) {
      const intensity=flicker(t);
      g.globalAlpha=.40+intensity*.25;
      g.drawImage(groundGlow,x-23,y-20,46,40);
      for(let row=0;row<12;row++) {
        const wave=t*2.6+row*.83,depth=row/11;
        const px=x+dx*depth+Math.sin(wave)*(1+depth*4);
        const py=y+dy*depth;
        const width=2+row*.7+(1+Math.sin(wave+1))*2;
        g.globalAlpha=(1-depth)*(.24+.13*(1+Math.cos(wave)))*intensity;
        pixel(g,px-width/2,py,width,1,row%4===0?colors[6]:colors[4]);
      }
      g.globalAlpha=1;
    },
    drawRimLight(g,t) {
      g.globalAlpha=flicker(t)*.75;
      detailLine(g,-8,-53,-5,-57,colors[4]);
      detailLine(g,-3,-53,-1,-56,colors[6]);
      detailLine(g,2,-53,5,-57,colors[3]);
      detailLine(g,-11,-44,5,-44,colors[5]);
      pixel(g,-4,-51,3,1,colors[5]);
      pixel(g,4,-51,3,1,'#ec9c55');
      g.globalAlpha=1;
    }
  };
}
