import {canvas,clamp,ellipse,pixel,polygon} from '../engine/pixels.js';
import {graphics} from '../engine/graphics.js';
import {gameFont} from '../engine/game-font.js';
import {cragArt} from './snow-crags.js';
import {drawFrostRoof,frost} from './snow-landmarks.js';
import {springFlow,steam} from './snow-trails-art.js';
import {beam,column,slab} from './tong-mon/architecture-materials.js';
import {beveled,diamond,outline,wash} from './tong-mon/inlay-art.js';
import {etch,jewel,mirrored,scroll} from './tong-mon/seal-stone-art.js';
import {lotusWings} from './tong-mon/mountain-roof.js';
import {smallSprite} from './tong-mon/static-sprite.js';
import {groveCover} from './tong-mon/grove-tree-art.js';
import {snowGroveSprite} from './snow-groves.js';
export {snowGroveSprite};
export {paintValleyFloor} from './snow-trails-art.js';

const ink='#1a253d',gold='#dbb46f',high='#ffe2a1',aqua='#85efe8';
const granite={edge:'#223248',dark:'#354963',face:'#526881',light:'#91abbc',trim:'#dae6ef'};
const lacquer={edge:'#2b1926',dark:'#522636',face:'#96392c',light:'#cc6a43',trim:gold};
const project=(x,d,z)=>[x,d*.52-z*.86];

// Keep the lantern silhouette, carved panel and ribs legible even without bloom.
function fixture(g,x,y) {
  g.save();
  g.translate(x,y);
  const lantern=beveled(0,0,6.5,8.6,2.8);
  const paper=g.createLinearGradient(-6,0,6,0);
  for(const [u,c] of [[0,'#b43517'],[.3,'#ffaf39'],[.5,'#fff598'],[.77,'#ff9726'],[1,'#892e1a']])
    paper.addColorStop(u,c);
  polygon(g,paper,lantern);
  outline(g,lantern,ink,1.35);
  for(const s of [-1,1]) {
    const x=3.5*s;
    outline(g,[[x,-8],[x*1.28,-5],[x*1.28,5],[x,8]],'#86431d',.74,false);
    pixel(g,-5,s*8-1,10,3,ink);
    pixel(g,-4,s*8,8,1,gold);
    etch(g,[[s*5,-8],[s*8,-8.5],[s*9,-10.2]]);
    diamond(g,0,s*5,1,2,gold);
  }
  diamond(g,0,0,3.6,5.9,'#ae541c');
  diamond(g,0,0,2.9,4.8,'#fffccc');
  diamond(g,0,0,1.1,2.2,'#ffe57b');
  g.restore();
}

function frieze(g,x,y) {
  const stone=beveled(x,y,6.4,11,2.5);
  polygon(g,ink,stone);outline(g,stone,gold,.82);
  polygon(g,'#14505c',beveled(x,y,5,10,2));
  for(const s of [-1,1]) {
    outline(g,[[x-4,y+s*7],[x,y+s*9],[x+4,y+s*7]],high,.8,false);
    diamond(g,x,y+s*7,1,1.6,aqua);
  }
  jewel(g,x,y,3.2,4.6,aqua);
}

export const beacon=smallSprite(68,68,18,g=>{
  g.lineJoin='round';
  wash(g,4,1,16,6,'#283850cb');
  slab(g,project,-8,8,-8,8,0,5,granite,3);
  slab(g,project,-6,6,-6,6,5,9,granite,2);
  column(g,project,0,0,8,23,3.8,granite,granite);
  jewel(g,0,-17,2.1,4,gold);
  pixel(g,-4,-9,8,1,gold);
  frost(g,[[-9,1],[-7,0],[-4,1],[-2,3],[-6,3],[-9,2]],.9);
  slab(g,project,-7,7,-6,6,29,32,granite);
  fixture(g,0,-35);
  for(const x of [-7,7]) pixel(g,x,-42,1,15,ink);
  drawFrostRoof(g,12,3,-51,9,41);
  jewel(g,0,-54,2.1,4,aqua);
});

const gate=smallSprite(252,158,35,g=>{
  g.lineJoin='round';g.lineCap='round';
  wash(g,13,8,112,25,'#223c6144');
  for(const side of [-1,1]) wash(g,side*58+4,2,29,12,'#1a324fbd');
  mirrored(g,side=>{
    const x=58;
    // Carved block courses and brass clamps give each red cedar post a stone foot.
    for(const [w,base,h] of [[16,0,4],[14,4,4],[11,8,14],[13,22,4]]) {
      slab(g,project,x-w,x+w,-w,w,base,base+h,granite,3);
    }
    for(const y of [-14,-2,2]) pixel(g,x-9,y,18,1,ink);
    jewel(g,x,-7.1,5.5,4,aqua);
    for(const s of [-1,1]) diamond(g,x+7.5*s,-7,1.1,1.55,high);
    frost(g,[[x-14,-2],[x-8,-2.7],[x-4,-1.2],[x-6,.2],[x-13,1]],1.68);
    column(g,project,x,0,25,70,8,lacquer,granite);
    const varnish=g.createLinearGradient(x-6*side,0,x+6*side,0);
    for(const [u,c] of [[0,'#87302b'],[.19,'#da7347'],[.42,'#b04932'],[1,'#52212b']])
      varnish.addColorStop(u,c);
    pixel(g,x-6,-65,12,35,varnish);
    for(const z of [39,72,80]) {
      slab(g,project,x-8,x+8,-5,5,z,z+2,granite,1);
      pixel(g,x-6,-z*.86+2,12,1,gold);
    }
    frieze(g,x,-46);
    // Interlocking curved brackets carry the projecting ends of the roof.
    const brace=[[20,-77],[53,-77],[53,-40],[49,-44],[47,-53],[43,-59],[35,-65],[27,-66]];
    polygon(g,'#1d4055',brace);
    outline(g,brace,ink,2.3);
    outline(g,brace,gold,1.1);
    etch(g,[[28,-70],[40,-68],[47,-64],[50,-55],[50,-70]]);
    scroll(g,38,-61,.59);
    diamond(g,49,-66,1.7,2.3,aqua);
    for(const i of [0,1,2]) {
      const w=11+4*i;
      slab(g,project,x-w,x+w,-6,5,87+i*4,91+i*4,lacquer,2);
    }
    pixel(g,75,-78,2,26,ink);
    pixel(g,75,-74,1,12,gold);
    jewel(g,76,-64,1.2,2,aqua);
    fixture(g,76,-50);
    pixel(g,75,-41,2,9,'#9a2530');
    pixel(g,75,-40,1,8,'#ee6941');
    diamond(g,76,-38,1.8,2.2,gold);
    for(let i=-1;i<=1;i++) outline(g,[[76,-35],[76+i*1.6,-30]],lacquer.face,.86,false);
  });
  beam(g,project,-85,85,2,88,[-75,-58,-41,0,41,58,75],lacquer);
  mirrored(g,()=>{
    pixel(g,36,-81,49,9,ink);
    pixel(g,37,-80,47,7,'#174552');
    pixel(g,37,-74,47,1,gold);
    for(const x of [45,55,65,75]) {
      outline(g,[[x-5,-75],[x,-79],[x+5,-75]],'#c39864',.96,false);
      diamond(g,x,-76,1.6,1.2,aqua);
    }
    for(const x of [44,58,76]) jewel(g,x,-71,2.5,2.6,aqua);
  });
  drawFrostRoof(g,105,68,-120,33,415);
  drawFrostRoof(g,57,20,-133,34,109);
  lotusWings(g,-135,.68);
  jewel(g,0,-136,6,10,aqua);
  diamond(g,0,-136,1.8,4.3,'#f4ffef');
  // Gilded corners, a pair of jade insets and a snowy cap surround the name.
  for(const [w,h,c] of [[41,11,ink],[39.8,10,gold],[38.7,8.9,'#217073'],[37.5,7.9,'#122d40']]) {
    polygon(g,c,beveled(0,-77,w,h,4));
  }
  mirrored(g,()=>{
    for(const y of [-86,-68]) {
      const s=y===-86?1:-1;
      etch(g,[[29,y],[38,y],[40,y+2*s],[36,y+4*s],[34,y+2*s],[36,y+2*s]]);
    }
    jewel(g,39,-77,2.6,4.1,aqua);
    scroll(g,36,-87,.64);
  });
  frost(g,[[-33,-87],[-25,-89],[-18,-89.5],[-12,-88],[-3,-87],[-14,-86.5],[-27,-86]],1);
  lotusWings(g,-89,.4);
  jewel(g,0,-89,3.4,4,aqua);
  g.font=gameFont(7.55,800);g.textAlign='center';g.textBaseline='middle';
  g.fillStyle='#040f24';g.fillText('Thiên Tuyết Quan',0,-75.6,64);
  g.fillStyle='#ffebbb';g.fillText('Thiên Tuyết Quan',0,-76.5,64);
});

function crystal(g,x,y,s,angle) {
  g.save();g.translate(x,y);g.rotate(angle);g.scale(s,s);
  const p=(c,a)=>polygon(g,c,a);
  const points=[[0,-63],[10,-47],[8,-4],[1,0],[-9,-4],[-11,-45]];
  const body=g.createLinearGradient(0,-60,0,0);
  for(const [t,c] of [[0,'#beffff'],[.29,'#4bdfea'],[.65,'#267bba'],[1,'#222e5c']]) body.addColorStop(t,c);
  p(body,points);outline(g,points,'#214561',1.5);
  p('#234383ab',[[10,-47],[3,-39],[1,0],[8,-4]]);
  p('#b9ffff99',[[-11,-45],[-4,-39],[-3,-6],[-9,-4]]);
  p('#d1ffff',[[0,-63],[-4,-39],[-11,-45]]);
  p('#6183d6',[[0,-63],[10,-47],[3,-39]]);
  outline(g,[[-10,-45],[-4,-39],[3,-39],[10,-47]],'#e2ffff',1,false);
  outline(g,[[-4,-39],[-3,-9]],'#eeffff',.84,false);
  p('#e4ffff63',[[-9,-23],[9,-37],[9,-33],[-9,-20]]);
  p('#bdfcfe90',[[-9,-17],[5,-27],[-9,-15]]);
  // Laminated fracture planes, with glancing reflections on the left faces.
  p('#3954a4a3',[[-4,-39],[3,-39],[-2,-26],[-4,-14]]);
  p('#9afdff8a',[[-4,-39],[3,-39],[2,-22],[0,-31],[-3,-17]]);
  p('#42439587',[[3,-39],[10,-47],[9,-30],[5,-24]]);
  p('#d0fffb74',[[-3,-17],[6,-32],[4,-20],[0,-15]]);
  p('#214289c5',[[-8,-5],[4,-23],[1,-10],[7,-14],[8,-4],[1,0]]);
  outline(g,[[0,-63],[-4,-39],[-3,-8]],'#f5ffff',.84,false);
  outline(g,[[10,-46],[3,-39],[2,-21]],'#87faff',.67,false);
  outline(g,[[-8,-11],[-6,-16],[-2,-18],[0,-23],[4,-25]],'#c2f7ff',.63,false);
  for(const [u,v] of [[-6,-32],[-4,-21],[1,-32],[7,-37],[6,-23],[-2,-12]]) {
    diamond(g,u,v,.68,1.4,'#d5ffff');
  }
  g.restore();
}

const vein=smallSprite(96,85,21,g=>{
  wash(g,4,2,37,12,'#273956c2');
  polygon(g,'#264062',[[-26,0],[-21,-5],[-13,-8],[18,-6],[28,0],[22,6],[11,9],[-19,7]]);
  for(const args of [[-4,-3,.69,-.51],[10,-2,.77,.36],[-1,2,1.12,-.11],[6,4,.58,.68],[-8,4,.4,-.72],[2,5,.31,.15],
    [-13,5,.22,-.33],[-21,3,.14,-.89],[16,5,.24,.78],[9,6,.17,.35]]) crystal(g,...args);
  for(const [x,y,w] of [[-20,4,6],[16,5,5],[-9,7,4],[8,8,3]]) {
    const rock=[[x-w,y],[x-.4*w,y-w],[x+.6*w,y-w*.85],[x+w,y],[x,y+1]];
    polygon(g,'#395370',rock);
    polygon(g,'#85a6bf',[rock[0],rock[1],rock[2],[x,y]]);
    frost(g,[rock[0],rock[1],rock[2],[x+w*.5,y-w*.4],[x-w*.4,y-w*.32]],1.1);
  }
  frost(g,[[-21,5],[-12,5],[-7,6],[1,4],[12,6],[19,5],[24,6],[8,9],[-9,9]],1.6);
  for(const x of [-13,-6,-4,12,20]) diamond(g,x,7,1.7,1.2,'#658fa9');
});

const crags=new WeakMap();
let occlusion,mask;

// Erase only the portion of the foreground around the player's projected
// body. Using a separate buffer leaves the background and the cached rock
// intact, even when two ridges overlap one another on screen.
function revealHero(g,image,w,above,below,dx,dy) {
  if(!mask) {
    mask=canvas(224,284);
    const p=mask.getContext('2d');
    p.setTransform(112,0,0,142,112,142);
    const fade=p.createRadialGradient(0,0,.25,0,0,1);
    fade.addColorStop(0,'#000000e0');
    fade.addColorStop(.39,'#000000c8');
    fade.addColorStop(.82,'#00000022');
    fade.addColorStop(1,'#00000000');
    p.fillStyle=fade;
    p.fillRect(-1,-1,2,2);
  }
  const {width,height}=image;
  if(!occlusion) occlusion=canvas(width,height);
  if(occlusion.width<width) occlusion.width=width;
  if(occlusion.height<height) occlusion.height=height;
  const p=occlusion.getContext('2d');
  p.clearRect(0,0,width,height);
  p.drawImage(image,0,0);
  p.globalCompositeOperation='destination-out';
  p.drawImage(mask,2*(w+dx)-112,2*(above-dy-29)-142);
  p.globalCompositeOperation='source-over';
  g.drawImage(occlusion,0,0,width,height,-w,-above,w*2,above+below);
}

function crag(g,item,hero,t) {
  const {cullWidth:w,cullHeight:above,cullBelow:below}=item;
  if(!crags.has(item)) {
    const image=canvas(4*w,2*(above+below)),p=image.getContext('2d');
    p.setTransform(2,0,0,2,2*w,above*2);
    const glints=cragArt(p,item);
    crags.set(item,{image,glints});
  }
  const {image,glints}=crags.get(item);
  if(hero && item.y>hero.y && Math.abs(item.x-hero.x)<w+56 &&
     item.y-hero.y<above+42) {
    revealHero(g,image,w,above,below,hero.x-item.x,item.y-hero.y+(hero.jumpHeight??0));
  } else {
    g.drawImage(image,-w,-above,w*2,above+below);
  }
  if(!t || !graphics.light || !graphics.particles || !glints.length) return;
  // A glint stays fixed on the ice that refracts it. Neighbouring ranges
  // have independent phases and only one point can sparkle at a time.
  const phase=t*.48+item.x*.137+item.y*.016;
  const a=1-Math.abs(phase%1-.5)*9;
  if(a<=0) return;
  const [x,y]=glints[Math.floor(phase)%glints.length];
  g.save();g.globalAlpha*=a;
  diamond(g,x,y,3.4,.68,'#dcffff');
  diamond(g,x,y,.62,4.2,'#ffffff');
  g.restore();
}

function glints(g,t,n,r,h,color) {
  for(let i=0;i<n*graphics.particles/100;i++) {
    const p=(i*.618+t*.26)%1;
    const x=Math.sin(4.13*i+p*.95)*r+6*p, y=-p*h;
    const a=Math.sin(p*Math.PI);
    g.save();g.globalAlpha*=a;
    diamond(g,x,y,a*(1+i%2*.53),a*2.3,color);
    g.restore();
  }
}

export function drawSnowScenery(g,item,time,reduced,hero,drawSnowCaps,bend=0) {
  const {x,y,type,kind,size}=item;
  if(!['crag','area','gate','frostTree','vein','beacon'].includes(type)) return false;
  const t=reduced?0:time,dx=hero?hero.x-x:Infinity,dy=hero?y-hero.y:Infinity;
  g.save();g.translate(x,y);
  if(type==='frostTree') {
    const art=snowGroveSprite(item);
    if(hero) g.globalAlpha*=1-.72*groveCover({...art,x,y},hero);
    const shear=graphics.foliage && !reduced?Math.sin(x+t*1.51)*.007-bend:0;
    if(shear) g.transform(1,0,shear,1,0,0);
    g.drawImage(art.image,-art.w/2,art.anchor-art.h,art.w,art.h);
    drawSnowCaps?.(g,item,art,-shear);
    if(kind==='elder' && graphics.treeAura) {
      g.save();
      g.scale(size,size);
      g.globalCompositeOperation='screen';
      wash(g,7,-79,97,89,'#9bffea51');
      wash(g,-6,-22,28,28,'#54ffcb72');
      if(!reduced) glints(g,t,42,85,148,'#d5fff0');
      g.restore();
    }
    if(kind==='plum' && graphics.foliage && !reduced) {
      for(let i=0;i<11*graphics.particles/100;i++) {
        const p=(t*(.094+.011*(i%5))+.618*i+x*.053)%1;
        const u=(Math.sin(i*57+x)*52+Math.sin(t+i)*7+p*23)*size;
        g.save();g.globalAlpha*=Math.sin(p*Math.PI);
        ellipse(g,'#ffccdb',u,(p-.96)*(size<.5?32:83)*size,1.5,.87);
        g.restore();
      }
    }
  } else if(type==='crag') {
    crag(g,item,hero,t);
  } else if(type==='area') {
    if(graphics.water && !reduced) springFlow(g,t);
    if(graphics.mist) steam(g,t);
  } else {
    if(dy>0) {
      const w=type==='gate'?106:item.rx;
      const h=type==='gate'?144:type==='beacon'?60:type==='vein'?69*size:item.height;
      const dist=Math.max(Math.abs(dx)-w,dy-h);
      g.globalAlpha*=.27+.73*clamp((dist+2)/16,0,1);
    }
    if(type==='gate') {
      gate(g,0,0);
      if(graphics.light) {
        g.save();
        g.globalCompositeOperation='screen';
        for(const s of [-1,1]) {
          const r=23+1.1*Math.sin(t*3+s);
          wash(g,s*76,-50,r,r,'#ffa743bb');
        }
        wash(g,0,-136,21,22,'#89fffc8b');
        g.restore();
      }
      if(!reduced) glints(g,t,10,52,117,'#fff6b8');
    }
    if(type==='beacon') {
      beacon(g,0,0);
      if(graphics.light) {
        const r=24+Math.sin(t*3+x)*1.3;
        g.globalCompositeOperation='screen';
        wash(g,0,-35,r,r,'#ffb03bb2');
        wash(g,0,0,24,11,'#ffb65789');
      }
    }
    if(type==='vein') {
      g.scale(size,size);vein(g,0,0);
      if(graphics.light) {
        g.globalCompositeOperation='screen';
        wash(g,0,-32,44,50,'#3cefeb58');
        wash(g,-6,-44,14,18,'#a5fff58a');
      }
      if(!reduced) glints(g,t,9,28,77,'#efffff');
    }
  }
  g.restore();
  return true;
}
