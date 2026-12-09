import {canvas, detailLine, ellipse, pixel, polygon} from '../../engine/pixels.js';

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

const flicker=t=>.75+Math.sin(t*8.7)*.11+Math.sin(t*16.3+1)*.08+Math.sin(t*23.4)*.06;

function drawFlame(g,t,intensity) {
  const sway=Math.sin(t*5.1)*2.4+Math.sin(t*11.7)*1.2;
  const tip=Math.round(sway+2);
  const top=Math.round(-72-intensity*11);
  const curl=Math.round(Math.sin(t*8.3)*3);
  polygon(g,'#bd583a',[[-9,-54],[-10,-59],[-7,-65],[-7+curl,-70],[-2,-66],[-3,top+9],
    [tip,top],[tip+5,top+8],[tip+4,-66],[8,-69],[10,-62],[9,-56],[5,-51],[-4,-51]]);
  polygon(g,'#f48b43',[[-7,-55],[-7,-61],[-4,-65],[-4+curl,-69],[-1,-63],[0,top+9],
    [tip,top+2],[tip+3,top+10],[tip+2,-65],[7,-66],[8,-61],[5,-54],[2,-51]]);
  polygon(g,'#ffbc54',[[-5,-54],[-5,-60],[-2,-63],[1,-67],[tip,top+7],
    [tip+2,top+13],[tip+1,-64],[5,-60],[4,-55],[2,-52]]);
  polygon(g,'#ffefad',[[-3,-54],[-3,-59],[0,-62],[tip+1,Math.round(-69-intensity*4)],
    [tip+2,-64],[3,-59],[3,-55],[0,-53]]);
  pixel(g,-1,-57,3,3,'#fff5cf');
}

export function createLampLight() {
  const groundGlow=makeGlow('251,183,99',.52);
  const airGlow=makeGlow('255,167,68',.72);
  const contactShadow=makeGlow('30,50,53',.54);
  return {
    drawGround(g,t) {
      g.globalAlpha=.44+flicker(t)*.30;
      g.drawImage(groundGlow,-48,-18,96,46);
      g.globalAlpha=1;
      g.drawImage(contactShadow,-28,-8,56,21);
    },
    drawFire(g,t) {
      const intensity=flicker(t);
      g.globalAlpha=.63+intensity*.22;
      g.drawImage(airGlow,-35,-98,70,64);
      g.drawImage(groundGlow,-24,-76,48,44);
      g.globalAlpha=1;
      drawFlame(g,t,intensity);
      for(let i=0;i<7;i++) {
        const age=(t*(.47+i*.036)+i*.381)%1;
        const x=(i%2===0?-1:1)*(2+age*(5+i))+Math.sin(t*2.2+age*4+i)*3;
        const y=-60-age*(25+(i%3)*5);
        g.globalAlpha=Math.sin(age*Math.PI)*(1-age*.52);
        pixel(g,x,y,1,i%3===0?2:1,age<.38?'#ffdf8a':'#ed9b54');
      }
      g.globalAlpha=1;
    },
    drawRimLight(g,t) {
      g.globalAlpha=flicker(t)*.58;
      detailLine(g,-8,-53,-5,-57,'#ffd39a');
      detailLine(g,-3,-53,-1,-56,'#ffe3af');
      detailLine(g,2,-53,5,-57,'#e8ba77');
      detailLine(g,-11,-44,5,-44,'#e5ae76');
      g.globalAlpha=1;
    }
  };
}
