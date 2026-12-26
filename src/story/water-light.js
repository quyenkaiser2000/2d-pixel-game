import {caustic} from '../maps/van-moc/water-art.js';
import {graphics} from '../engine/graphics.js';

let rays;
export function refract(g,sites,time,still){
  if(!graphics.water)return;
  rays??=[caustic(19),caustic(107)];
  g.save();
  g.globalCompositeOperation='screen';
  for(const [i,[x,y,width]] of sites.entries()){
    const t=(still?0:time*.53)+i*1.9;
    g.globalAlpha=.19+.075*Math.sin(t);
    g.drawImage(rays[i%2],x-width*.5+Math.sin(t)*9,y-width*.24,width,width*.48);
  }
  g.restore();
}
