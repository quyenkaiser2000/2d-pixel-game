import {reveal} from './visibility.js';
import {burialCovers} from './burial-art.js';
import {drawThrone,drawPillar} from './sword-throne.js';
import {drawGreat,drawOffering,greatCovers} from './giant-swords.js';
import {tools,drawTool} from './smithy.js';
import {graphics} from '../../engine/graphics.js';
import {drawArchitecture} from './architecture.js';
import {relic} from './relics.js';
import {monument} from './monuments.js';
import {drawTree,treeCovers,treeFrame} from './sword-grove.js';
import {wash} from '../tong-mon/inlay-art.js';
import {heightAt,tangentAt} from './elevation.js';

// Keep collision/overview coordinates untouched. Standing props are lifted at
// their roots only, and the order is stable across camera and zoom changes.
export const stage=props=>props.map(p=>({...p,planY:p.y,y:p.y-heightAt(p.x,p.y),
  plane:p.w?tangentAt(p.x,p.y):null}))
  .sort((a,b)=>a.y-b.y);

const sizes={throne:[410,326],sentinel:[136,264],weaponStand:[152,112],anvil:[118,82],brazier:[80,126],coal:[120,80],trough:[118,106],gate:[550,286],tomb:[490,302],forge:[490,314],great:[356,342],
  sword:[140,150],lamp:[52,88],cairn:[204,146],stele:[68,102],tablet:[112,184],marker:[124,59],
  rack:[152,86],grave:[124,128],hilt:[320,286],tip:[462,64],censer:[62,125],votive:[168,127],cord:[126,161],guardian:[172,202]};
export const frameOf=p=>p.pillar?[60,124]:p.variety?treeFrame(p):sizes[p.kind];
const scale=p=>p.kind==='gate'?p.size:p.scale??1;
const architecture=new Set(['gate','forge','tomb']);
const detailed=new Set(['tablet','stele','cord','sentinel','guardian','grave','hilt','great','throne']);
export const localCover=p=>!!p.variety||detailed.has(p.kind);
const unflipped=new Set(['great','sword','tablet','stele']);

export function covers(p,x,y) {
  if(p.kind==='great')return greatCovers(p,x,y);
  if(p.kind==='tablet'){
    const depth=(p.y-y)/p.scale;
    if(p.fallen)return depth>0&&depth<20&&Math.abs(p.x-x)<40;
    return depth>0&&depth<156&&Math.abs((x-p.x)/p.scale-p.lean*Math.max(0,depth-32))<(depth<32?42:34);
  }
  if(p.kind==='cord'){
    const u=(x-p.x)/52,d=p.y-y;
    const top=131-23.25*(1-u*u);
    return Math.abs(u)<1.14&&d<top+3&&d+48>top-34;
  }
  if(p.kind==='sword'||p.kind==='lamp')return false;
  if(p.kind==='grave'||p.kind==='tip'||p.kind==='hilt')return burialCovers(p,x,y);
  if(p.variety)return treeCovers(p,x,y);
  const [w,h]=frameOf(p), depth=(p.y-y)/scale(p);
  if(depth<=2||depth>(p.kind==='censer'?52:h-8))return false;
  const dx=Math.abs(x-p.x)/scale(p);
  if(p.kind==='guardian')return dx<(depth<45?60:74);
  if(p.kind==='sentinel')return dx<(depth<46?57:depth<184?62:depth<220?33:20);
  if(p.kind==='stele')return dx<(depth<26?31:25);
  if(p.kind==='gate')return dx<w/2+10&&(dx>112||depth>138);
  return dx<w/2+6;
}

export function drawProp(g,p,time,{cover=0,charge=0,reduced=false}={}){
  if(p.variety)return drawTree(g,p,time,reduced,cover);
  g.save();g.translate(p.x,p.y);
  if(cover&&p.spots&&detailed.has(p.kind)){
    const [w,h]=frameOf(p);
    reveal(g,p,cover,1,1,w+40,h+6,p.kind==='great'?102:p.kind==='throne'?48:32,
      c=>paintProp(c,p,time,charge,reduced));
  }else{
    if(cover)g.globalAlpha*=1-.76*cover;
    paintProp(g,p,time,charge,reduced);
  }
  g.restore();
}

function paintProp(g,p,time,charge,reduced){
  const [w]=frameOf(p),k=p.kind;
  g.save();
  g.scale(scale(p),scale(p));
  if(k==='throne'){drawThrone(g,time,charge);g.restore();return;}
  if(p.pillar){drawPillar(g);g.translate(0,-31);}
  if(p.flip&&!unflipped.has(k))g.scale(-1,1);
  if(architecture.has(k))drawArchitecture(g,p,time,reduced);
  else{
    if(graphics.shadows&&k!=='cord'&&k!=='grave'&&k!=='tip'&&k!=='hilt'){
      const radius=k==='sword'?12:k==='marker'?15:k==='great'?57:w*.65;
      wash(g,3,3,radius,Math.min(25,radius*.34),'#040820ca');
    }
    if(tools[k])drawTool(g,p,time,reduced);
    else if(k==='lamp'||k==='cairn')relic(g,k,p.variant);
    else if(k==='great')drawGreat(g,p,time,reduced,charge);
    else if(k==='sword')drawOffering(g,p);
    else monument(g,p,time,reduced);
    if(graphics.light&&k==='lamp'){
      const beat=1+.14*Math.sin(time*3+p.x)+.07*Math.sin(time*7+p.y);
      g.globalCompositeOperation='lighter';
      wash(g,0,-54,43*beat,47*beat,'#59e9da77');
    }
  }
  g.restore();
}
