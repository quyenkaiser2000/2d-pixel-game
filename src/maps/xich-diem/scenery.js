import {canvas,polygon,clamp} from '../../engine/pixels.js';
import {wash,outline,beveled,diamond} from '../tong-mon/inlay-art.js';
import {gameFont} from '../../engine/game-font.js';
import {sealLamps} from './layout.js';
import {drawBrazier} from './fire-art.js';
import {drawStele,groundContact,octagon} from './footing.js';
import {drawBasalt,drawOre} from './basalt.js';
import {drawEmberTree,emberCover} from './ember-tree.js';
import {drawArchitecture} from './architecture.js';
import {drawEffigy} from './effigy.js';

function plaque(text){
  const img=canvas(440,144),g=img.getContext('2d');
  g.setTransform(2,0,0,2,220,126);
  g.font=gameFont(13);g.textAlign='center';
  const w=g.measureText(text).width/2+16;
  octagon(g,-5,10,5);
  g.fillStyle='#231421';g.fillRect(-5,-39,10,36);
  g.fillStyle='#976451';g.fillRect(-4,-39,2,36);
  for(const y of [-4,-15,-51]){
    const frame=beveled(0,y,6,2.5,1);
    polygon(g,'#6d4238',frame);outline(g,frame,'#c38b57',1);
  }
  polygon(g,'#21131f',beveled(0,-31,w+2,15,7));
  for(const [offset,ink] of [[0,'#331b25'],[3,'#c28750'],[4,'#271b28']]){
    const rim=beveled(0,-34,w-offset,16-offset,7-offset*.4);
    polygon(g,ink,rim);outline(g,rim,offset?'#764232':'#dfae60',1);
  }
  wash(g,0,-30,w,11,'#b4512a6d');
  for(const s of [-1,1]){
    diamond(g,s*(w-7),-34,4,7,'#653127');
    diamond(g,s*(w-7),-34,2.4,4.5,'#ffc85a');
    diamond(g,s*(w-7),-34,1,2,'#fff29e');
  }
  g.fillStyle='#0e0c14';g.fillText(text,0,-28);
  g.fillStyle='#ffe7b4';g.fillText(text,0,-29.5);
  return img;
}

// Coverage measured against the projected head and torso. A person below
// the lintel stays visible through the opening without fading the whole gate.
const heights={spire:1.54,gem:.9,tree:1.12,needle:1.36,sign:.71,brazier:1.18,idol:1.34};
export function obscures(p,x,y){
  const depth=p.y-y,w=p.size,dx=Math.abs(p.x-x);
  if(depth<=0||depth>1.65*w+24||dx>p.width*.72+12)return 0;
  if(p.kind==='tree')return emberCover(p,x,y);
  const across=clamp((p.width*.51+11-dx)/15,0,1);
  const above=clamp((w*(heights[p.kind]??1.15)+8-depth)/22,0,1);
  if(p.kind==='gate'&&dx<w*.156)return across*above*clamp((depth+53-w*.28)/34,0,1);
  return across*above;
}

export function scenery(){
  const signs=new Map();
  // On the flight behind a roof, only the patch covering the traveller
  // should recede. Share the layer between all visible foreground pieces.
  let layer;
  function reveal(g,p,t,reduced,heroX,foot,ritual){
    layer??=canvas(960,1024).getContext('2d');
    const s=layer;
    s.save();
    s.setTransform(2,0,0,2,480,864);
    s.clearRect(-240,-432,480,512);
    if(p.kind==='tree')drawEmberTree(s,p,t,reduced);
    else drawArchitecture(s,p,t,reduced,ritual);
    s.translate((heroX-p.x)*(p.flip?-1:1),foot-p.y-32);
    s.scale(1,1.32);
    const shade=s.createRadialGradient(0,0,35,0,0,125);
    shade.addColorStop(0,'#000f');
    shade.addColorStop(.48,'#0009');
    shade.addColorStop(1,'#0000');
    s.globalCompositeOperation='destination-out';
    s.globalAlpha=.92*p.cover;
    s.fillStyle=shade;
    s.fillRect(-125,-125,250,250);
    s.restore();
    g.drawImage(s.canvas,-240,-432,480,512);
  }
  return function paint(g,p,t,reduced=false,age=0,heroX,foot,ritual){
    const {kind,x,y,flip,variant,text}=p;
    const phase=(reduced?0:t)+variant*.73;
    g.save();g.translate(x,y);
    groundContact(g,p);
    if(flip)g.scale(-1,1);
    if(p.cover&&heroX!==undefined&&
      (kind==='gate'||kind==='ruin'||kind==='forge'||kind==='jail'||kind==='tree')){
      reveal(g,p,t,reduced,heroX,foot,ritual);
      g.restore();
      return;
    }
    if(p.cover)g.globalAlpha*=1-.71*p.cover;
    switch(kind){
      case 'needle':drawBasalt(g,p,phase);break;
      case 'gem':drawOre(g,p,phase,reduced);break;
      case 'spire':drawStele(g,p,phase,reduced);break;
      case 'tree':drawEmberTree(g,p,t,reduced);break;
      case 'gate':case 'jail':case 'forge':case 'ruin':drawArchitecture(g,p,t,reduced,ritual);break;
      case 'idol':case 'lion':drawEffigy(g,p,t,reduced,ritual);break;
      case 'sign':
        if(!signs.has(text))signs.set(text,plaque(text));
        g.drawImage(signs.get(text),-110,-63,220,72);
        break;
      case 'brazier':
        drawBrazier(g,phase,reduced,(p.planY??p.y)===sealLamps.y?age:0);
        break;
    }
    g.restore();
  };
}
