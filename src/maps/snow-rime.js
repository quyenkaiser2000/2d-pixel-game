import {polygon} from '../engine/pixels.js';
import {outline} from './tong-mon/inlay-art.js';

// Gravity is vertical in the camera projection. Only the shadow follows
// the light from upper left. The ledge is painted over the ice roots.
export function iceFringe(g,x,y,r,h) {
  if(h<1 || r<=0) return;
  const at=(u,v)=>[x+u*r,y+v*h];
  const tip=at(-.08,1);
  const cast=Math.min(r*1.56,h*.17);
  polygon(g,'#0b224f62',[[x+cast-r,y],[x+cast+r,y],[x+cast*1.35,y+h+cast]]);
  polygon(g,'#477ea4',[at(-1,0),at(1,0),at(.71,.38),tip,at(-.68,.47)]);
  polygon(g,'#9fe5f3',[at(-.92,0),at(.73,0),at(.24,.48),tip,at(-.6,.42)]);
  polygon(g,'#e6fbff',[at(-.87,0),at(-.12,0),at(-.36,.35),tip,at(-.54,.54)]);
  if(r<.88 || h<6) return;
  polygon(g,'#3086b0ac',[at(-.06,.18),at(.61,.29),at(.05,.7)]);
  polygon(g,'#d6ffff',[at(.48,.3),at(.49,.55),at(-.13,.64)]);
  outline(g,[at(-.65,.06),at(-.52,.38),at(-.15,.85)],'#ffffffdf',.64,false);
  outline(g,[at(-.48,.34),at(.68,.24)],'#e8ffffdd',.6,false);
}
