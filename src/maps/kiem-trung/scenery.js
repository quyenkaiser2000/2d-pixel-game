import {drawThrone,drawPillar,tether} from './sword-throne.js';
import {tools,drawTool} from './smithy.js';
import {graphics} from '../../engine/graphics.js';
import {drawArchitecture} from './architecture.js';
import {relic} from './relics.js';
import {monument} from './monuments.js';
import {drawEmberTree,emberCover} from '../xich-diem/ember-tree.js';
import {drawGrove} from '../thien-loi/grove.js';
import {wash} from '../tong-mon/inlay-art.js';

export const stage=props=>props.map(p=>({...p}));

const sizes={throne:[410,326],sentinel:[96,132],weaponStand:[152,112],anvil:[118,82],brazier:[80,126],coal:[120,80],trough:[118,106],ember:[340,262],gate:[550,286],tomb:[490,302],forge:[490,314],great:[124,218],
  sword:[52,80],lamp:[52,88],cairn:[204,146],stele:[66,84],tablet:[108,184],marker:[124,59],
  rack:[152,86],grave:[98,104],hilt:[282,224],tip:[455,64],censer:[62,125],votive:[168,127],cord:[176,152],guardian:[157,179]};
export const frameOf=p=>p.pillar?[60,124]:sizes[p.kind]??[p.w*1.3,p.w*1.2];
const scale=p=>p.kind==='gate'?p.size:p.scale??1;
const architecture=new Set(['gate','forge','tomb']);
const ancient=new Set(['stele','lamp','sword','cairn','great']);

export function covers(p,x,y) {
  if(p.kind==='tablet'){
    const depth=(p.y-y)/p.scale;
    if(p.fallen)return depth>0&&depth<20&&Math.abs(p.x-x)<40;
    return depth>0&&depth<156&&Math.abs((x-p.x)/p.scale-p.lean*Math.max(0,depth-32))<(depth<32?42:34);
  }
  if(p.kind==='sword'||p.kind==='lamp'||p.kind==='cord')return false;
  if(p.kind==='ember')return emberCover(p,x,y)>0;
  const [w,h]=frameOf(p), depth=(p.y-y)/scale(p);
  if(depth<=2||depth>(p.kind==='censer'?52:h-14))return false;
  const dx=Math.abs(x-p.x)/scale(p);
  if(p.kind==="grave")return dx<10&&depth<78-p.row*16;
  if(p.kind==="tip")return false;
  if(p.kind==='hilt')return Math.abs(x-p.x-depth*.32)<(depth>128&&depth<163?74:25);
  if(p.kind==='gate')return dx<w/2+10&&(dx>112||depth>138);
  return dx<w/2+6;
}

export function drawProp(g,p,time,{cover=0,charge=0,reduced=false}={}){
  const [w]=frameOf(p),k=p.kind;
  g.save();
  if(cover)g.globalAlpha=1-.76*cover;
  if(p.w&&k!=='ember'){
    if(p.white)g.filter="grayscale(1) brightness(2.3)";
    drawGrove(g,p,time,reduced);
    g.restore();return;
  }
  g.translate(p.x,p.y);
  g.scale(scale(p),scale(p));
  if(k==='throne'){drawThrone(g,time,charge);g.restore();return;}
  if(p.pillar){drawPillar(g);g.translate(0,-31);}
  if(p.flip&&k!=='tablet'&&k!=='stele')g.scale(-1,1);
  if(architecture.has(k))drawArchitecture(g,p,time,reduced);
  else if(k==='ember')drawEmberTree(g,p,time,reduced);
  else{
    if(graphics.shadows&&k!=='cord'&&k!=='tip'&&k!=='hilt'){
      const radius=k==='sword'?12:k==='marker'?15:w*.65;
      wash(g,3,3,radius,Math.min(25,radius*.34),'#040820ca');
    }
    if(tools[k])drawTool(g,p,time,reduced);
    else if(ancient.has(k))relic(g,k,p.variant);
    else monument(g,p,time,reduced);
    if(k==='great'){
      g.save();if(p.flip)g.scale(-1,1);tether(g,p);g.restore();
      g.save();g.globalAlpha*=charge;
      g.rotate([0,.066,.112,.09,.04][p.variant]);
      wash(g,0,-147,56,92,'#ff6813cc');
      g.fillStyle='#ffb144';g.fillRect(-1,-150,3,110);g.restore();
    }
    if(graphics.light&&(k==='great'||k==='lamp')){
      const beat=1+.14*Math.sin(time*3+p.x)+.07*Math.sin(time*7+p.y);
      g.globalCompositeOperation='lighter';
      if(k==='lamp')wash(g,0,-54,43*beat,47*beat,'#59e9da77');
      else{
        wash(g,9,-155,34*beat,35*beat,'#52bfce3b');
        if(charge){
          g.globalAlpha*=charge*beat*.56;
          wash(g,6,-94,38,142,'#ff702ca9');
        }
      }
    }
  }
  g.restore();
}
