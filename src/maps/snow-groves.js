import {clamp,ellipse,polygon,randomFrom} from '../engine/pixels.js';
import {dab,layeredTreeSprite} from './tong-mon/grove-tree-art.js';

// Layered grove coordinates point up from the root collar. The same joint
// indices drive branch geometry, hero visibility and the shedding surfaces.
const pine={
  breadth:276,height:176,aspect:.39,needle:true,
  stem:[[0,0,14],[5,16,10],[-6,27,8],[-13,45,7],[-5,64,6],[16,75,5],[20,93,4],[10,111,3],[17,122,2],[36,135,1]],
  back:[[2,18,34,40,38,24],[4,-26,66,-48,68,24],[6,43,102,59,98,23],[7,-8,118,-28,117,18]],
  front:[[3,-36,40,-59,47,24],[4,13,55,38,59,25],[5,-9,83,-27,86,22],[6,1,94,-12,96,16],[8,28,112,52,116,22]],
  crown:31,bark:['#171f31','#333043','#514352','#745949','#977964','#bca58a'],
  shades:['#172944','#23435b','#24556c','#39768b','#82acbf','#b4d5e6','#d6edf5','#f2fcff']
};
const windswept={...pine,
  stem:[[0,0,13],[-6,13,11],[-7,29,8],[4,42,7],[17,49,6],[30,65,5],[24,84,4],[18,96,3],[22,108,2],[14,116,1]],
  back:[[3,-12,43,-39,49,26],[4,47,57,63,67,22],[7,-8,96,-24,91,26]],
  front:[[2,-24,33,-56,30,19],[4,2,57,-28,68,25],[6,51,89,68,93,23],[7,33,98,41,110,18]],
  crown:28
};
const plum={...pine,needle:false,aspect:.55,flower:blossom,
  bark:['#241e32','#442737','#663b46','#8a5854','#b67b63','#e2b98f'],
  stem:[[0,0,9],[-5,12,7],[-4,25,6],[7,41,5],[14,56,4],[11,72,3],[23,87,2],[31,104,1]],
  back:[[2,-23,40,-40,56,19],[3,30,51,52,54,21],[4,-14,74,-24,88,24]],
  front:[[3,-15,54,-35,58,18],[4,37,68,54,79,22],[5,8,93,-8,103,18]],
  crown:23,shades:['#502f4c','#7c3959','#af5770','#d17685','#e697a0','#ffc9ca','#ffe8e8','#fffafb']};
// A low winter plum below the silk nests keeps the southern approach clear.
const dwarfPlum={...plum,breadth:136,height:80,crown:15,
  stem:[[0,0,8],[-7,9,6],[-5,18,5],[2,27,4],[6,39,1]],
  back:[[2,19,20,31,29,15]],
  front:[[1,-21,15,-33,21,14],[2,13,13,25,12,12],[3,-12,29,-14,35,10]]
};
const elder={...pine,
  bark:['#12253b','#23364d','#3e4957','#6e6259','#938570','#c8b697'],
  stem:[[0,0,16],[2,17,12],[-5,31,11],[-9,49,10],[4,61,8],[11,76,7],[6,94,6],[-3,110,4],[4,121,3],[15,135,2]],
  back:[[2,-25,32,-55,31,27],[4,41,49,70,58,27],[6,-25,88,-49,98,28],[8,29,123,53,122,21]],
  front:[[3,23,46,49,39,26],[4,-38,60,-69,71,30],[5,38,72,64,85,32],[6,8,95,26,99,18],[7,-28,115,-36,119,23]],
  shades:['#132b3e','#193443','#164956','#266565','#609c93','#a1d0d1','#d1ebee','#edffff']};

const crooked={...pine,crown:27,
  stem:[[0,0,12],[-4,18,10],[-15,35,8],[-28,54,7],[-32,68,6],[-26,81,5],[-7,91,4],[3,107,3],[19,119,1]],
  back:[[2,12,31,42,36,22],[4,-57,62,-72,66,19],[5,14,92,41,85,24]],
  front:[[2,-37,32,-46,44,19],[3,14,58,50,63,29],[5,-57,97,-63,94,23],[7,-15,102,-42,111,22]]
};
const spire={...pine,crown:21,aspect:.47,
  stem:[[0,0,13],[6,18,11],[9,41,8],[-3,58,7],[-7,72,7],[2,93,6],[5,107,4],[-4,126,3],[2,138,1]],
  back:[[2,29,37,56,38,22],[3,-38,55,-52,60,23],[5,32,86,45,90,19],[6,-16,107,-38,113,16]],
  front:[[2,-27,29,-50,32,26],[3,15,65,42,57,31],[4,-31,80,-48,81,24],[5,2,92,-16,95,18],[6,28,107,37,114,18]]
};
const weeping={...plum,crown:21,
  stem:[[0,0,10],[4,15,8],[21,26,7],[29,43,6],[23,57,5],[3,69,4],[-23,80,3],[-45,89,1]],
  back:[[2,-12,29,-44,35,17],[4,50,63,69,58,18],[5,-5,90,-14,104,21]],
  front:[[3,40,30,59,37,17],[4,-11,54,-27,57,21],[5,18,79,41,88,23],[6,-47,73,-68,68,17]]
};
const forms=[pine,spire,crooked,windswept];

function blossom(g,x,y,r,lit) {
  const c=lit?'#ffddd9':'#db6c91';
  dab(g,x-r,y-r,r*2.4,r*2,'#a34163');
  dab(g,x-r*1.5,y,.95*r,1.2*r,c);
  dab(g,x+r*.55,y,r,1.2*r,c);
  dab(g,x-r*.7,y-r,1.2*r,2.45*r,c);
  dab(g,x-.38,y,.84,.84,lit?'#ffab56':'#ffd49e');
}

// A broken blue lower lip is kept below each powder layer. Work in short
// columns so the snow edge follows the game's half-pixel needle texture.
function drift(g,x,y,w,h,rear,rand) {
  const phase=rand()*6,tilt=rand()*.24-.12;
  for(let i=-w;i<w;i+=1) {
    const u=i/w;
    const arch=Math.sqrt(1-u*u);
    const d=arch*(.71+.15*Math.sin(phase+u*7)+.14*rand());
    const base=y+h*(tilt*u-.32*d+.12*rand());
    const depth=h*d+.4;
    dab(g,x+i,base-.85,1,depth,rear?'#345270':'#557ca2');
    dab(g,x+i,base,1,depth,rear?'#829fbd':'#a8c8e2');
    dab(g,x+i,base+depth*.31,1,depth*.71,rear?'#b1cade':'#d7edff');
    dab(g,x+i,base+depth*.68,1,depth*.37+.4,rear?'#d5e7fa':'#f6fdff');
    if(rand()<.21) dab(g,x+i,base+depth,1.5,.8,rear?'#c2d9ef':'#ffffff');
  }
}

function ice(g,x,y,len) {
  polygon(g,'#487c9d',[[x-1.1,y],[x+1.3,y+.4],[x,y-len-.6]]);
  polygon(g,'#9ae4f6',[[x-.9,y],[x+.55,y],[x,y-len]]);
  dab(g,x-.6,y-len*.43,.6,len*.5,'#edffff');
  dab(g,x-.3,y-len+.5,.6,1.4,'#c5ffff');
}

// Overlapping sprays hang below the branch on the windward side. The
// flowering sprays are rounder and have lighter, narrower caps than pine.
function spray(g,form,{x,y,r},rear,rand,ledges) {
  const {needle,aspect,shades}=form;
  const h=r*aspect,tilt=(rand()-.5)*.52;
  for(const [u,v,s] of [[-.33,-.3,.58],[.38,-.27,.55],[-.8,.07,.32],[.79,.1,.34],
    [.36,.33,.41],[-.4,.29,.47],[0,.51,.49]]) {
    const px=x+(u+(rand()-.5)*.2)*r,py=y+(v+u*tilt+(rand()-.5)*.26)*h;
    const w=r*s*(.9+.18*rand()),d=h*s*(1.08+.21*rand());
    const tone=(rear?0:1)+(v>0?1:0);
    ellipse(g,shades[0],px,py-.7,w,d);
    ellipse(g,shades[tone+1],px,py,w*.94,d*.89);
    const count=Math.ceil(2.4*w);
    for(let i=0;i<count;i++) {
      const a=i*2.4,dist=Math.sqrt((i+1)/count);
      const dx=Math.cos(a)*dist,dy=Math.sin(a)*dist;
      const tx=px+w*dx,ty=py+d*dy;
      const light=clamp(tone+Math.floor(1+rand()*2+dy*1.36-dx*.56),1,5);
      if(needle) {
        const dir=dx<0?-1:1,length=1+rand()*2.6;
        const left=dir<0?tx-length:tx;
        dab(g,left,ty-1,length+1,1.6,shades[light-1]);
        dab(g,left+dir,ty,length,1.2,shades[light]);
        dab(g,left+dir*1.5,ty+1,length*.66,1,shades[light+1]);
        if(i%4===1) dab(g,tx+dir,ty,.8,2.2,shades[light+1]);
      } else {
        dab(g,tx-1.25,ty-1,2.7,2,shades[light-1]);
        dab(g,tx-1.25,ty,2.4,1.4,shades[light]);
        if(i%3===0) blossom(g,tx,ty,.6+rand()*.8,light>3);
      }
    }
    if(v>0 || rand()<(needle?.67:.36)) {
      const snowY=py+d*(needle?.07:.36);
      drift(g,px,snowY,w*(needle?1:.88),Math.max(1.7,d*(needle?1.26:.82)),rear,rand);
      if(!rear && w>7 && rand()<(needle?.33:.11)) {
        const ix=px+Math.sign(u)*w*.7,iy=snowY-d*.18;
        ice(g,ix,iy,4+rand()*7);
        ice(g,ix+1.9,iy,2+rand()*3);
      }
    }
  }
  if(!rear && r>=(form.crown===dwarfPlum.crown?9:15)) {
    ledges.push({x,y:y+h*.76,w:r*.52});
  }
}

// Sample only the exposed upper contours at bake time. Matching real bark
// rather than tracing the original joints keeps snow off steep limbs and
// prevents white lines crossing foliage where branches pass behind it.
function frostBoughs(g,form,rand) {
  const {a:scale,e:cx,f:foot}=g.getTransform();
  const half=Math.min(72,form.breadth/2-5),w=2*half*scale;
  const pixels=g.getImageData(cx-half*scale,0,w,foot).data;
  for(let x=2;x<w-2;x+=scale) {
    for(let y=6;y<foot-9*scale;y+=scale) {
      const k=(y*w+x)*4;
      if(pixels[k+3]<195 || pixels[k-2*w*4+3]>40) continue;
      const below=k+w*(scale+1)*4;
      // Warm wood between the charcoal rim and the central growth rings.
      if(pixels[below]<65 || pixels[below]<pixels[below+2]+4) continue;
      if(pixels[below+4*scale+3]<180 || pixels[below-4*scale+3]<180) continue;
      const u=x/scale-half,v=(foot-y)/scale,d=1+rand()*2.2;
      dab(g,u-.5,v-1,2,1.4,'#6589a6');
      dab(g,u-.5,v,2,d,'#bed7eb');
      dab(g,u,v+d-.75,1.5,1,'#e9f9ff');
    }
  }
}

function buryRoots(g,rand) {
  // A deep drift on the lee side, with exposed roots on the other.
  const lee=rand()<.72?1:-1;
  const bank=10+rand()*5;
  drift(g,lee*bank,1+rand()*2,bank,5+rand()*3,false,rand);
  drift(g,lee*19,-1.3,5+rand()*6,3+rand()*1.6,false,rand);
  drift(g,-lee*(12+rand()*3),-.4,5+rand()*4,2.6+rand()*2.2,false,rand);
  drift(g,lee*(rand()*16-6),-4.6,7+rand()*6,3.8+rand()*1.7,false,rand);
  for(let i=0;i<19;i++) {
    dab(g,lee*(rand()*49-20),-3-rand()*4.4,1+rand()*2,.8,i%3?'#f8ffff':'#7c9fba');
  }
}

const trees=new WeakMap();
export function snowGroveSprite(item) {
  if(trees.has(item)) return trees.get(item);
  const {x,y,kind,size}=item;
  const form=kind==='plum'?(size<.5?dwarfPlum:(x+y)%2?plum:weeping):
    kind==='elder'?elder:forms[(x+3*y)%forms.length];
  const ledges=[];
  const art=layeredTreeSprite(item,{...form,
    stone:['#263d57','#5a7a92','#9bbac8'],
    spray:(...args)=>spray(...args,ledges)
  });
  const g=art.image.getContext('2d');
  frostBoughs(g,form,randomFrom(x*139+y));
  buryRoots(g,randomFrom(x*367+y*17));
  art.snowShelves=ledges.slice(-7);
  trees.set(item,art);
  return art;
}
