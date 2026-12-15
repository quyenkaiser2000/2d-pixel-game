import {ellipse,polygon} from '../../engine/pixels.js';
import {arc,beveled,diamond,outline,TAU,wash} from './inlay-art.js';
import {jewel} from './seal-stone-art.js';
import {gameFont} from '../../engine/game-font.js';

import {swordPalette} from './van-kiem-palette.js';

const {ink,gold,ivory}=swordPalette;
const brass='#a36336';

function bladeMark(g,x,y,k) {
  g.save();
  g.translate(x,y);
  g.scale(k,k);
  const edge=[[0,16],[-2.4,-3],[-4,-6],[4,-6],[2.4,-3]];
  polygon(g,'#a9eaff',edge);
  polygon(g,ivory,[[0,16],[-2.4,-3],[-3,-5],[0,-5]]);
  outline(g,[[0,-15],[0,-5]],gold,2,false);
  outline(g,[[-9,-4],[-6,-7],[0,-6],[6,-7],[9,-4]],gold,1.6,false);
  jewel(g,0,-6,2.1,3,'#71f7ff');
  g.restore();
}

export function hangingSilk(g,x,y,side) {
  g.save();
  g.translate(x,y);
  g.scale(side,1);
  const hem=[[-10,1],[10,1],[10,36],[12,53],[7,50],[2,57],[-8,52],[-10,35]];
  polygon(g,'#0d1327a1',hem.map(([u,v])=>[u+3,v+2]));
  const silk=g.createLinearGradient(-11,0,11,0);
  for(const [v,c] of [[0,'#121b51'],[.26,'#3152a7'],[.45,'#547bcd'],[.74,'#243978'],[1,'#1e2963']])
    silk.addColorStop(v,c);
  polygon(g,silk,hem);
  outline(g,hem,ink,2.6);
  outline(g,hem,gold,1);
  for(const s of [-1,1]) {
    const u=s*8;
    outline(g,[[u,2],[u,32],[u+1,45],[u-3*s+1,42],[u,39]],'#a5d4ff',.8,false);
    diamond(g,u,5,1.8,3,gold);
  }
  bladeMark(g,0,26,.78);
  outline(g,[[-8,49],[2,54],[7,47],[11,50]],ivory,1,false);
  for(const [w,c] of [[4,ink],[2.6,brass],[1.2,gold]]) outline(g,[[-13,0],[13,0]],c,w,false);
  g.restore();
}

export function palaceLamp(g,x,y,k=1) {
  g.save();
  g.translate(x,y);
  g.scale(k,k);
  outline(g,[[0,-1],[0,10]],ink,2.2,false);
  outline(g,[[0,-1],[0,10]],gold,1,false);
  diamond(g,0,5,1.7,3,ivory);
  wash(g,0,16,25,28,'#ff923495');
  const frame=beveled(0,16,5,7,2);
  polygon(g,'#ff923b',frame);
  outline(g,frame,ink,2.5);
  outline(g,frame,gold,.9);
  polygon(g,'#ffea91',beveled(0,16,3.7,6,1.6));
  ellipse(g,'#fff8cd',0,16,2.1,5.5);
  for(const s of [-1,1]) outline(g,[[s*2,10],[s*3,16],[s*2,22]],'#cb7036',.8,false);
  for(const py of [9,23]) {
    polygon(g,ink,beveled(0,py,5,1.6,1));
    outline(g,[[-4,py],[4,py]],gold,1,false);
  }
  outline(g,[[0,24],[0,31]],'#ed9c46',1.35,false);
  diamond(g,0,26,2,2.4,gold);
  wash(g,0,16,14,14,'#ffcc6182');
  g.restore();
}

// The two leaves meet exactly at the head of the stairs. Light follows the
// centre seam and spills out over the sill, not over the player sprite.
export function swordPortal(g,x,y,name) {
  g.save();
  g.translate(x,y);
  const pane=g.createLinearGradient(0,-69,0,0);
  pane.addColorStop(0,ink);
  pane.addColorStop(.55,'#234482');
  pane.addColorStop(1,'#498de3');
  g.fillStyle=ink;
  g.fillRect(-30,-75,60,75);
  g.fillStyle=pane;
  g.fillRect(-26,-66,52,66);
  for(const s of [-1,1]) {
    g.save();
    g.scale(s,1);
    for(const [offset,c,w] of [[0,brass,3],[0,gold,1.2],[3,ivory,.8]]) {
      outline(g,[[0,-62+offset],[14,-62+offset],[25-offset,-51],[25-offset,0]],c,w,false);
    }
    for(const u of [5,17,29,41]) {
      diamond(g,19,-u,1.6,2.6,brass);
      diamond(g,19,-u-.5,1,1.7,gold);
    }
    outline(g,[[1,-60],[1,0]],gold,1.25,false);
    outline(g,[[4,-57],[14,-52],[16,-47],[13,-47],[8,-52]],gold,1,false);
    outline(g,[[1,-8],[12,-17],[15,-14],[14,-11],[11,-12],[11,-13]],gold,1,false);
    g.restore();
  }
  wash(g,0,-33,29,37,'#517affbf');
  for(const [r,w,c] of [[16,2,ink],[16,1,gold],[14,.75,ivory]])
    arc(g,0,-32,r,r,0,TAU,c,w);
  for(let i=0;i<12;i++) {
    const a=i*TAU/12;
    diamond(g,16*Math.cos(a),-32+16*Math.sin(a),1.4,2.4,ivory);
  }
  bladeMark(g,0,-31,1.45);
  wash(g,0,-1,34,12,'#ffdb7cbd');
  wash(g,0,-6,9,35,'#fffbd1d4');
  ellipse(g,ivory,0,-1,16,1.1);
  g.translate(0,-73);
  const frame=beveled(0,0,46,10,3);
  polygon(g,'#112044',frame);
  for(const [w,c] of [[4.8,ink],[2.7,brass],[1.1,ivory]]) outline(g,frame,c,w);
  for(const s of [-1,1]) {
    jewel(g,s*45,0,3,5,'#84ecff');
    outline(g,[[s*44,-7],[s*37,-7],[s*41,-4],[s*44,-4]],gold,.7,false);
  }
  g.textAlign='center';
  g.font=gameFont(10.1);
  g.fillStyle=ivory;
  g.fillText(name,0,3.4,76);
  g.restore();
}
