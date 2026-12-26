import {wash} from '../maps/tong-mon/inlay-art.js';
import {magmaSlab} from './magma-stage.js';

const {x,y,rx,ry}=magmaSlab;
// Mặt đá nằm giữa hàng 76 và 830. Phần vách thấp hơn chìm trong hồ.
const scaleY=2*ry/(830-76);
const seams=[[79,620],[352,790],[604,836],[795,850],[1044,842],[1208,820],[1360,760],[1516,675],[1638,500]];
export function drawDais(g,slab,t,still,heat){
  g.save();
  g.translate(x,y);
  g.imageSmoothingEnabled=true;
  const sx=rx/820;
  g.scale(sx,scaleY);
  g.translate(-828,-453);
  g.drawImage(slab,0,0);
  g.globalCompositeOperation='lighter';
  for(const [u,v] of seams){
    const pulse=still?1:.86+.14*Math.sin(3*t+u);
    g.globalAlpha=(.48+.5*heat)*pulse;
    wash(g,u,v,115,48,'#ff390890');
    wash(g,u,v,48,14,'#ffaf356e');
  }
  g.restore();
}
