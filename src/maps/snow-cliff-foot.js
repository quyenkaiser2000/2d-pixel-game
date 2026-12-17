import {clamp,ellipse,pixel,polygon,randomFrom} from '../engine/pixels.js';
import {outline,wash} from './tong-mon/inlay-art.js';
import {field} from './tong-mon/terrain-field.js';
import {drawStoneChip} from './tong-mon/rock-art.js';
import {springRadius} from './snow-valley.js';
import {dryCreekEdge,lakeEdge} from './snow-expansion.js';
import {onPaving} from './snow-court-art.js';

// The lip of the soil follows the collision ellipse. A few pixels of broken
// relief blend its outline into the snow without moving the walkable edge.
export function footProfile({x,y,rx,ry}) {
  const seed=x*173+y;
  return u=>{
    const k=Math.sqrt(Math.max(0,1-(u/rx)**2));
    const rubble=field(u/13,0,seed)*4.8+field(u/3,1,seed)*1.6;
    return k*(ry+rubble-3.15);
  };
}

export function footSurface(x,y) {
  if(springRadius(x,y)<1) return 'water';
  if(lakeEdge(x,y)<.99) return 'ice';
  if(dryCreekEdge(x,y)<25) return 'gravel';
  return onPaving(x,y)?'stone':'snow';
}

// Cast and contact shadows differ in scale. Long shadows fall southeast;
// the deepest, narrow band always follows the actual interface with rock.
export function paintCliffShadow(g,item) {
  const {x,y,rx,ry,height}=item;
  const edge=footProfile(item);
  const reach=clamp(height*.26,12,51);
  for(let u=-rx;u<=rx;u+=9) {
    const k=Math.sqrt(Math.max(0,1-(u/rx)**2));
    const v=edge(u),s=reach*k*(.59+field(u/39,y,21)*.7);
    if(footSurface(x+u,y+v+2)==='water') continue;
    wash(g,x+u+s*.47,y+v+s*.17,14+s*.53,7+s*.67,'#29466c40');
    wash(g,x+u+1,y+v-1,14,10,'#1e3c597e');
  }
  // Soften the two corners where the contact turns towards the far side.
  for(const side of [-1,1]) {
    wash(g,x+side*(rx-2),y+1,14,ry*.67,'#203b5a77');
  }
}

// The front bank is buried deeper where wind has packed the powder into
// concave joins. At either end its leading edge feathers into the floor.
function bank(g,x,y,w,h,rise,rand) {
  const lip=[],base=[],crest=[];
  const n=Math.ceil(w);
  for(let k=0;k<=n;k++) {
    const t=2*k/n-1,bulge=Math.max(0,1-t*t);
    const u=x+t*w,v=y+t*rise;
    const a=bulge*(.74+rand()*.24+.14*Math.cos(t*7));
    lip.push([u,v-h*a]);
    crest.push([u,v-h*a*.48]);
    base.push([u,v+h*bulge*(.33+rand()*.32)]);
  }
  const strip=(upper,lower,c)=>polygon(g,c,[...upper,...lower.toReversed()]);
  strip(lip,base.map(([u,v])=>[u+.57,v+1.2]),'#43627f9b');
  strip(lip,base,'#9cb8cf');
  strip(lip,crest,'#d1e8f6');
  outline(g,lip.slice(2,-1),'#f4fcff',.77,false);
  for(let j=0;j<w*.52;j++) {
    const i=Math.floor(rand()*n),[u,v]=base[i];
    pixel(g,u,v+rand()*2,1+rand()*3,1,j%3?'#b7d5e5ab':'#596f8c7d');
  }
}

function wetFoot(g,x,y,rand) {
  // The spring wets the base. Broken turquoise reflections follow the
  // pool, never the dry snow beyond it.
  wash(g,x,y,10,5,'#0a3646b3');
  for(let i=0;i<6;i++) {
    const u=x+rand()*6-3,v=y+rand()*5;
    pixel(g,u,v,1+rand()*6,1,i%3?'#1b71738a':'#9bdddc90');
  }
  pixel(g,x-2,y-.7,3+rand()*4,1,'#79cabbb5');
}

function debris(g,x,y,s,tones,rand,icy) {
  const lean=.32-rand()*.61;
  ellipse(g,'#20365175',x+s*.41,y+.38,s*1.52,s*.46);
  drawStoneChip(g,x,y,s,lean,tones);
  if(icy && s>1.65) {
    const u=x+lean*s,v=y-s*.79;
    polygon(g,'#9fbed2',[[x-s*.72,v+s*.34],[u,v],[x+s*.69,v+s*.29],[x+s*.11,v+s*.57]]);
    pixel(g,u-s*.39,v-.16,s*.77,1,'#edfaff');
  }
}

// Called only while baking the cliff. Small fragments travel farther than
// large blocks. A wet or paved patch cannot inherit a dry pile from above.
export function dressFoot(g,left,right,edge,material,tones,seed) {
  const rand=randomFrom(seed);
  const fragments=[];
  for(let x=left+2;x<right-1;x+=2) {
    const y=edge(x),surface=material(x,y);
    if(surface==='water') {
      if(rand()<.45) wetFoot(g,x,y,rand);
      continue;
    }
    const k=field(x/27,.84,seed);
    wash(g,x+.8,y-.2,5,1.9+k*3.2,'#132b46b0');
    if(surface==='stone') continue;
    const snow=surface==='snow';
    const spread=surface==='ice'?4:5+12*field(x/39,1.4,seed);
    if(rand()<.24) {
      wash(g,x+2,y+1,8+rand()*10,2+rand()*4,snow?'#82a1b761':'#46637c85');
    }
    if(rand()<.2) {
      const reach=Math.min(x-left,right-x,5+rand()*13);
      const slope=(edge(x+reach)-edge(x-reach))*.5;
      if(snow && k>.23 && reach>=4 && Math.abs(slope)<reach*.65 &&
         material(x-reach,edge(x-reach))==='snow' && material(x+reach,edge(x+reach))==='snow') {
        bank(g,x,y+.42,reach,2.2+rand()*4.5,slope,rand);
      }
    }
    const count=Math.floor(.5+rand()*(.55+3.4*(1-k)));
    for(let i=0;i<count;i++) {
      const d=rand()**2;
      const u=x+rand()*4-2,v=y+d*spread-1.4;
      const r=.6+(1-d)*rand()**2*(k<.54?6.5:3.4);
      const to=material(u,v);
      if(to==='stone' || to==='water') continue;
      fragments.push([u,v,r,snow && to==='snow']);
    }
    if(rand()<.41) {
      const v=y+rand()*spread;
      if(material(x,v)===surface) pixel(g,x,v,1+rand()*2,1,rand()<.6?'#68809990':'#e4f7ffb0');
    }
  }
  fragments.sort((a,b)=>a[1]-b[1]);
  for(const [u,v,r,snow] of fragments) {
    if(r<1.44) {
      pixel(g,u+.6,v,1+r,1,'#334e687d');
      pixel(g,u,v-1,1+r,1,'#cde2efce');
    } else debris(g,u,v,r,tones,rand,snow && rand()<.69);
  }
}
