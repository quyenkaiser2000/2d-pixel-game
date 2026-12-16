import {ellipse} from '../../engine/pixels.js';
import {diamond} from './inlay-art.js';

export const herbCrownHeight=54;

export function paintHerbCrown(g,x,y) {
  g.save();
  g.translate(x,y);
  g.lineJoin='round';
  const metal=g.createLinearGradient(-14,0,14,0);
  ['#694329','#cf9650','#ffe6a0','#bb8746','#78522e','#e8b962'].forEach((c,i)=>metal.addColorStop(i/5,c));
  function shape(path,fill,edge='#23282a',width=1.2) {
    const p=new Path2D(path);
    g.fillStyle=fill;
    g.fill(p);
    g.strokeStyle=edge;
    g.lineWidth=width;
    g.stroke(p);
  }
  ellipse(g,'#0a201ea8',2,3,27,3);
  // Swept ridge brackets carry the cup out onto the tiles.
  for(const side of [-1,1]){
    g.save();
    g.scale(side,1);
    shape('M5 3 L8 -10 Q17 -1 29 -5 Q33 -7 30 -10 Q37 -8 33 -3 Q29 1 18 3 Z','#966838');
    shape('M12 -5 Q28 2 33 -6 Q29 0 13 0 Z','#fae09a','#e7bd72',.6);
    g.restore();
  }
  shape('M-16 0 Q-16 -6 0 -6 Q16 -6 16 0 L16 3 Q0 9 -16 3 Z',metal);
  shape('M-14 0 Q0 5 14 0 L11 -8 H-11 Z','#22514b','#f4ce82',1);
  shape('M-11 -7 Q0 -3 11 -7 L8 -13 H-8 Z',metal);
  const light=g.createRadialGradient(-1,-25,1,0,-24,29);
  light.addColorStop(0,'#ffffbfed');
  light.addColorStop(.42,'#77ffc278');
  light.addColorStop(1,'#51e4ad00');
  g.fillStyle=light;
  g.fillRect(-30,-53,60,59);
  // Rear sepals frame the translucent bud.
  for(const side of [-1,1]){
    g.save();
    g.scale(side,1);
    shape('M3 -12 Q18 -14 16 -33 Q7 -29 3 -12Z','#19564d','#d6ac63');
    shape('M6 -15 Q15 -22 15 -31 Q10 -26 6 -15Z','#68c999','#abefad',.65);
    g.restore();
  }
  const gem=g.createRadialGradient(-3,-29,1,0,-26,12);
  ['#ffffe4','#bdffcf','#56cfa6','#126555'].forEach((c,i)=>gem.addColorStop(i/3,c));
  shape('M0 -44 C-1 -38 -10 -32 -9 -24 Q-8 -16 0 -13 Q8 -16 9 -24 C10 -32 1 -38 0 -44Z',gem,'#523e2b',2.4);
  shape('M0 -43 C-1 -38 -10 -32 -9 -24 Q-8 -16 0 -13 Q8 -16 9 -24 C10 -32 1 -38 0 -43Z',gem,'#ffdf8c');
  diamond(g,-3,-29,1.3,4,'#ffffef');
  for(const side of [-1,1]){
    g.save();
    g.scale(side,1);
    shape('M0 -9 C15 -8 20 -18 26 -23 C15 -21 6 -24 0 -9Z','#113b36','#322b24',2);
    shape('M1 -10 Q14 -10 25 -23 Q7 -22 1 -10Z',side<0?'#439479':'#246655','#f0c87d');
    shape('M5 -12 Q12 -19 21 -21 Q13 -16 5 -12Z','#a2e6a2','#93cc87',.5);
    g.restore();
  }
  shape('M0 -26 Q-15 -15 0 -7 Q15 -15 0 -26Z',metal);
  shape('M0 -23 Q-10 -15 0 -10 Q10 -15 0 -23Z','#247b62','#ffe6a5');
  diamond(g,0,-16,2,4,'#c9ffbc');
  diamond(g,0,-45,2.2,5,'#ffdf90');
  g.restore();
}
