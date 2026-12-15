import {clamp,detailLine,pixel,randomFrom} from '../../engine/pixels.js';
import {beveled,diamond,outline,path,wash} from './inlay-art.js';
import {field} from './terrain-field.js';
import {stoneCourse} from './seal-stone-art.js';
import {drawStoneChip} from './rock-art.js';
import {pine} from '../../tower/groves.js';
import {swordExitStair} from './island-layout.js';

// The rock needles are scenery beyond the north bank. Work in a single
// coordinate frame so fractures and patches of mist continue across tiles.
const peaks=[
  // summit x, y, spread, base, lean, depth
  [257,387,90,640,-28,.36],[405,262,112,576,34,.45],
  [662,184,144,537,-42,.41],[792,295,122,534,24,.38],
  [948,234,110,554,-9,.44],[1033,355,103,561,-36,.39],
  [301,438,76,645,23,.72],[438,376,100,634,-22,.78],
  [539,239,121,600,-51,.92],[659,339,74,558,-32,.76],
  [888,362,92,534,33,.65],[990,411,94,587,-16,.79]
];
const unit=n=>clamp(n,0,1);

function skyline(g,land) {
  const left=90,top=132,width=1116,height=544;
  const layer=g.createImageData(width,height),data=layer.data;
  for(const [cx,cy,r,base,lean,depth] of peaks) {
    const seed=cy+cx*7;
    for(let y=cy-6;y<base;y++) {
      const v=Math.max(0,(y-cy)/(base-cy));
      const axis=cx+lean*v+Math.sin(v*13+seed)*v*6;
      const span=r*(.12+.5*Math.sqrt(v)+.41*v);
      const fog=unit((v-.45)*1.89);
      for(let x=Math.floor(axis-span-15);x<axis+span+15;x++) {
        const dx=x-axis;
        const grain=field(x/3,y/4,seed+3);
        const fracture=field(x/18,y/47,seed+1);
        const distance=span-Math.abs(dx)+(fracture-.52)*26+(grain-.5)*5;
        const lip=y-cy-Math.abs(dx)*.65+(grain-.5)*8;
        if(distance<0 || lip<0) continue;
        const margin=y<435?-35:land.marginAt(x,y);
        if(margin>0) continue;
        const across=dx+fracture*17+grain*2;
        const rib=field(across/12,y/96,seed);
        const notch=field(across/4,y/41,seed+5);
        const bed=(y+across*.43+fracture*11+grain*2)%39;
        const ledge=bed<2 || distance<4 || lip<3;
        const sun=unit(.42-dx/span*.52);
        const light=(sun*42+(rib-.5)*64+(notch-.5)*33+grain*11+(ledge?15:0))*(1-fog*.77);
        const pineGreen=ledge && fracture>.46 ? 13 : 0;
        const alpha=depth*unit((1-v)*3.1)*unit(-margin/25);
        const k=4*((y-top)*width+x-left);
        const over=data[k+3]/255*(1-alpha),sum=over+alpha;
        if(!sum) continue;
        const haze=(1-depth)*65+fog*67;
        data[k]=(data[k]*over+(28+light+haze)*alpha)/sum;
        data[k+1]=(data[k+1]*over+(55+light+haze+pineGreen)*alpha)/sum;
        data[k+2]=(data[k+2]*over+(72+light*.91+haze*1.1-pineGreen*.66)*alpha)/sum;
        data[k+3]=sum*255;
      }
    }
  }
  // putImageData ignores the current transform. This canvas is the dedicated
  // terrain stamp and still empty at this point.
  const matrix=g.getTransform();
  g.putImageData(layer,left+matrix.e,top+matrix.f);
  for(const [x,y,size] of [[439,390,-.17],[535,256,-.22],[514,309,-.14],[578,336,.15],
    [400,460,-.18],[321,501,.12],[887,382,.11],[1015,468,.17]]) {
    g.save();
    g.translate(x,y);
    g.scale(size,Math.abs(size));
    g.globalAlpha=.78;
    pine(g,randomFrom(x*3+y));
    g.restore();
  }
  for(const [x,y,w,h] of [[418,432,235,38],[642,372,213,29],[918,346,178,34],[809,466,354,40],
    [336,567,214,48],[1033,527,157,41]]) wash(g,x,y,w,h,'#bdd9ec70');
}

const lichen=['#355456','#547267','#64877b','#92a678'];
const grit=['#20383f','#344f51','#728378','#87988b','#b2b991'];

function surface(g,land) {
  const rand=randomFrom(23275);
  for(let y=460;y<1184;y+=3) for(let x=296;x<1156;x+=3) {
    if(x>500 && x<1070 && y>734 && y<1053) continue;
    if(land.biomeAt(x,y)!==2 || land.marginAt(x,y)<13 || land.nearBridge(x,y) || land.onRoad(x,y,7)) continue;
    const f=field(x/52,y/33,116)*.64+field(x/17,y/9,22)*.36;
    const light=unit((f-.39)*2.6);
    g.globalAlpha=.19+light*.48;
    pixel(g,x,y,3,3,lichen[Math.min(2,Math.floor(light*3))]);
    if(rand()<.07) {
      g.globalAlpha=.48;
      if(rand()<.2) drawStoneChip(g,x,y,1+rand()*4,rand()-.5,grit);
      else pixel(g,x,y,1+rand()*4,1,lichen[2+Math.round(light)]);
    }
    if(f<.6 || rand()>.024 || x>358 && x<501 && y>836 && y<952) continue;
    g.globalAlpha=.85;
    for(let j=-3;j<=3;j++) {
      const u=x+j*1.5,v=y+rand()*3;
      detailLine(g,u,v,u+j*.58,v-2-rand()*5,lichen[1+Math.floor(rand()*3)]);
      if(rand()<.12) pixel(g,u+j*.58,v-7,2,1,'#b5ecde');
    }
  }
  g.globalAlpha=1;
}

const slate=['#597378','#6e8988','#79948a','#617c7e','#688385'];
function pavement(g,x,y,w,h,cut) {
  const random=randomFrom(x+y);
  const shape=beveled(x,y,w,h,cut);
  g.save();
  path(g,shape);
  g.clip();
  pixel(g,x-w,y-h,w*2,h*2,'#314a54');
  for(let v=y-h,i=0;v<y+h;v+=11,i++) for(let u=x-w-(i%2)*12;u<x+w;u+=25) {
    pixel(g,u,v,24,10,slate[Math.floor(random()*5)]);
    pixel(g,u,v,24,1,'#d5dcc17b');
    pixel(g,u,v+9,24,1,'#27394360');
    pixel(g,u+3+random()*11,v+3+random()*4,2+random()*6,1,'#aab9a662');
  }
  g.restore();
  outline(g,shape,'#1e343d',3);
  outline(g,beveled(x,y,w-2,h-2,cut-1),'#b7c6ac',1.5);
}

function terraces(g) {
  const dark=['#344e56','#658285','#152b3d','#547272','#a3b594'];
  g.save();
  g.translate(420,896);
  wash(g,4,16,80,62,'#091928d9');
  stoneCourse(g,0,64,99,29,-11,-6,dark);
  stoneCourse(g,0,62,98,29,-6,-2,dark);
  stoneCourse(g,0,64,99,29,-2,0,dark);
  g.restore();
  pavement(g,420,896,63,49,24);
  for(const [d,c] of [[8,'#233f48'],[10,'#d1b579'],[13,'#2c545b']])
    outline(g,beveled(420,896,63-d,49-d,21-d*.5),c,d===8?3:1);
  wash(g,410,880,61,34,'#122537e3');
  pavement(g,486,918,31,24,7);
  for(const d of [-1,1]) {
    pixel(g,454,918+d*18,51,3,'#283b45');
    pixel(g,454,919+d*18,51,1,'#d2b371');
    diamond(g,461,919+d*18,5,3,'#7edbc5');
  }
  for(const [r,color] of [[16,'#274552'],[12,'#bc9f6c'],[9,'#24535d'],[4,'#aaedcf']])
    diamond(g,414,914,r,r*.55,color);

  // A paved landing narrows to meet the curved southern bridge.
  const {x,top,bottom}=swordExitStair;
  const approach=[[x-43,bottom-3],[x+43,bottom-3],[x+43,bottom+13],[x+30,1123],
    [x+25,1159],[x-26,1159],[x-30,1123],[x-43,bottom+13]];
  g.save();
  path(g,approach);
  g.clip();
  pavement(g,x,1117,46,45,4);
  g.restore();
  for(const s of [-1,1]) {
    const edge=[[x+s*40,bottom],[x+s*40,bottom+13],[x+s*27,1123],[x+s*22,1156]];
    outline(g,edge,'#244450',6,false);
    outline(g,edge,'#c8b079',1.5,false);
    for(const [u,v] of edge.slice(1,-1)) diamond(g,u,v,4,3,'#a9ead5');
  }
  for(const [r,color] of [[19,'#193743'],[16,'#ceaa6e'],[13,'#426169'],[7,'#9ccdc2']])
    diamond(g,x,top+64,r,r*.44,color);
}

export function drawSwordLandscape(g,land) {
  skyline(g,land);
  surface(g,land);
  terraces(g);
}
