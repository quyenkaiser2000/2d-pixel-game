import {drawFalls} from '../maps/xich-diem/lava-falls.js';
import {falls, LAVA} from '../maps/xich-diem/layout.js';
import {drawOre} from '../maps/xich-diem/basalt.js';
import {drawBrazier} from '../maps/xich-diem/fire-art.js';
import {area, basin} from './caldera-terrain.js';

import {drawDais,lamps} from './caldera-dais.js';
export {area};
// Reuse individual vents from Xích Diễm in their own local coordinates.
const outlets=[[2,68,181,.72],[0,480,57,.72],[3,892,181,.72]];
const molten=()=>LAVA, flat=()=>0;
function drawOutlet(g,[index,x,y,scale],time,still){
  const [u,v,h]=falls[index];
  g.save();
  g.translate(x,y);
  g.scale(scale,scale);
  g.translate(-u,-v-h);
  drawFalls(g,{x:u-12,y:v,width:1,height:1},time,still,molten,flat);
  g.restore();
}

export function drawMagmaCourt(g,time,still,heat){
  g.save();
  g.imageSmoothingEnabled=false;
  g.drawImage(basin(),area.left,area.top);
  for(const outlet of outlets)drawOutlet(g,outlet,time,still);
  g.restore();
  drawDais(g,time,still,heat);
}

export const columns=[
  [5,350,62],[955,350,62],
  ...lamps
];
export function drawColumn(g,[x,y,size],time,still){
  g.save();
  g.translate(x,y);
  if(size)drawOre(g,{x,size,variant:Math.floor(y/17)},still?0:time,still);
  else drawBrazier(g,still?0:time,still,0);
  g.restore();
}

export function drawEmbers(g, time, still, heat) {
  g.save();
  const count = Math.round(46 + heat * 50);
  for (let i = 0; i < count; i++) {
    const t = still ? i * .37 % 1 : (time * (.1 + i % 5 * .03) + i * .37) % 1, sway = still ? 0 : Math.sin(time * 1.4 + i) * 12;
    g.globalAlpha = Math.sin(t * Math.PI) * .85;
    g.fillStyle = i % 4 ? '#ff9a32' : '#ffe69a';
    const size = 1.4 + i % 3 * .7;
    g.fillRect(area.left + 120 + i * 151.3 % (area.width - 240) + sway, 700 - t * 760, size, size);
  }
  g.restore();
}
