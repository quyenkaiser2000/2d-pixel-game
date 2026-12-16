import {clamp,detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {beveled,diamond,outline,path,wash} from './inlay-art.js';
import {field} from './terrain-field.js';
import {stoneCourse} from './seal-stone-art.js';
import {drawStoneChip} from './rock-art.js';
import {distantPine} from './van-kiem-trees.js';
import {swordExitStair,swordMoatAt,swordPlaza,swordRunoffX} from './island-layout.js';
import {canGrowWildPlant} from './planting-layout.js';
import {swordGroveObstacles} from './van-kiem-garden.js';
import {swordPalette} from './van-kiem-palette.js';

const {ink,lapis,blue,silver,ice,gold}=swordPalette;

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
        const pineGreen=ledge && fracture>.46 ? 16 : 0;
        const alpha=depth*unit((1-v)*3.1)*unit(-margin/25);
        const k=4*((y-top)*width+x-left);
        const over=data[k+3]/255*(1-alpha),sum=over+alpha;
        if(!sum) continue;
        const haze=(1-depth)*65+fog*67;
        data[k]=(data[k]*over+(31+light+haze)*alpha)/sum;
        data[k+1]=(data[k+1]*over+(50+light+haze+pineGreen)*alpha)/sum;
        data[k+2]=(data[k+2]*over+(82+light*.96+haze*1.12-pineGreen*.8)*alpha)/sum;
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
    g.scale(size,-Math.abs(size));
    g.globalAlpha=.78;
    distantPine(g,randomFrom(x*3+y));
    g.restore();
  }
  for(const [x,y,w,h] of [[418,432,235,38],[642,372,213,29],[918,346,178,34],[809,466,354,40],
    [336,567,214,48],[1033,527,157,41]]) wash(g,x,y,w,h,'#c0dcff70');
}

const grit=['#182b46','#354864','#627990','#869aae',silver];
const {platform,spouts}=swordPlaza;
const wallFoot=platform.y+platform.h+20;

// Allow for the full projected bases of the stele, low aprons and wall.
function turfAt(land,x,y,r) {
  if(land.biomeAt(x,y)!==2 || land.marginAt(x,y)<r+7) return false;
  if(Math.abs(x-420)<64+r && Math.abs(y-896)<59+r ||
    Math.abs(x-486)<32+r && Math.abs(y-918)<25+r) return false;
  if(y>platform.y && y<wallFoot+r && x>platform.x-r && x<platform.x+platform.w+r) return false;
  if(y>swordExitStair.top && Math.abs(x-swordExitStair.x)<45+r) return false;
  return !swordMoatAt(x,y,r+8) && canGrowWildPlant(land,x,y,r);
}

// Small flakes of the same slate that emerges along the cliff. The short
// face points south, while the quartz seam catches light along the top.
function schist(g,x,y,r,rand) {
  const d=r*(.26+rand()*.16),h=1+Math.floor(r*.19);
  const cap=[[-1,0],[-.59,-.8],[.42,-1],[.95,-.32],[.71,.42],[.18,.66],[-.63,.62]]
    .map(([u,v])=>[x+r*(u+rand()*.15),y+d*(v+rand()*.32)]);
  polygon(g,'#11203d9c',cap.map(([u,v])=>[u+2,v+h+1]));
  polygon(g,'#263953',cap.map(([u,v])=>[u,v+h]));
  polygon(g,rand()<.52?'#556882':'#506975',cap);
  polygon(g,'#73899893',[cap[0],cap[1],cap[2],[x+r*.06,y],[x-r*.33,y+.6]]);
  outline(g,cap.slice(0,3),'#adc4dda6',1,false);
  if(r>10) {
    outline(g,[cap[5],[x-1,y],[x+2,y-d*.32],[x,y-d*.8]],'#253858b8',1,false);
    pixel(g,x-r*.46,y-d*.52,3,1,'#b8e0efbf');
  }
}

const shadeGrass=['#172d40','#25565c','#4a8279','#7eac91','#adcfa3'];
const sunGrass=['#1a344e','#356d76','#5aa695','#94dfc5','#cff4db'];

// The long silver leaves bow in the same direction within each clump.
function tuft(g,x,y,h,rand,bright=false,bloom=false) {
  const colors=bright?sunGrass:shadeGrass;
  const lean=field(x/47,y/30,921)*.62-.05;
  ellipse(g,'#0e253990',x+1,y+1,h*.87,h*.26);
  for(let k=0;k<7;k++) {
    const side=(k-3)/3,dx=h*(side*.88+lean);
    const reach=h*(1-.56*Math.abs(side))*(.67+rand()*.49);
    const bx=x+side*h*.3,by=y+rand()*1.5;
    const tipX=x+dx,tipY=y-reach;
    const mx=bx+(tipX-bx)*.35,my=by-reach*.69;
    polygon(g,colors[0],[[bx-1,by],[bx+2,by],[mx+1, my],[tipX,tipY]]);
    detailLine(g,bx,by-1,mx,my,colors[1+(k%2)]);
    detailLine(g,mx,my,tipX,tipY,colors[2+Math.floor(rand()*2)]);
    if(bright && k%3===1) pixel(g,tipX,tipY,1,1,colors[4]);
  }
  if(!bloom) return;
  const u=Math.round(x+lean*h),v=Math.round(y-h-2);
  detailLine(g,x,y-3,u,v,'#629e99');
  wash(g,u,v,12,9,'#589eff58');
  pixel(g,u-2,v,5,2,'#4778cc');
  pixel(g,u-1,v-3,2,5,'#a5cfff');
  pixel(g,u-4,v-2,2,2,silver);
  pixel(g,u-2,v-1,2,2,'#d7edff');
  pixel(g,u+1,v-1,2,2,ice);
  pixel(g,u+2,v-2,2,1,'#e9ffff');
  pixel(g,u-1,v-3,1,2,'#efffff');
  pixel(g,u,v,1,1,gold);
  pixel(g,u-1,v+1,2,1,'#fffbe4');
}

function roots(g,land) {
  for(const {x,y,type,kind,size,lean=0,footprint} of swordGroveObstacles) {
    const tree=type==='tree',frost=kind==='silver',rand=randomFrom(x*61+y);
    const r=tree?size*46:footprint.rx*1.55;
    const dx=x+lean*r*.19;
    wash(g,dx,y,r*1.17,r*.58,tree?'#0d2e4395':'#101f3bac');
    for(let i=0;i<r*(tree?1.75:.92);i++) {
      const t=rand()*Math.PI*2,dist=Math.sqrt(rand())*r;
      const u=dx+Math.cos(t)*dist,v=y+Math.sin(t)*dist*.48;
      if(!turfAt(land,u,v,3)) continue;
      if(i%11===0) tuft(g,u,v,3+rand()*4,rand,frost);
      else {
        const leaf=frost?(i%3?'#87bce097':'#d5f2ffce'):
          kind==='fern'?(i%3?'#caab618b':'#f5da9aad'):(i%3?'#43857baf':'#9fbd9891');
        pixel(g,u+1,v+1,3,1,'#10243985');
        pixel(g,u,v,1+rand()*2,1,leaf);
      }
    }
  }
}

function surface(g,land) {
  const rand=randomFrom(23275);
  // Move the detail into groups and let long stretches of the ground
  // show through, especially next to the axes of the practice court.
  for(let n=0;n<1800;n++) {
    const x=296+rand()*867,y=478+rand()*702;
    if(!turfAt(land,x,y,6)) continue;
    const cover=field(x/74,y/40,917),radius=6+rand()*13;
    if(n%5===0 && turfAt(land,x,y,radius)) schist(g,x,y,radius,rand);
    else if(n%3===0) drawStoneChip(g,x,y,1+rand()*3,rand()-.5,grit);
    for(let i=0;i<8;i++) {
      const u=x+(rand()-.5)*2*radius,v=y+(rand()-.5)*radius;
      if(!turfAt(land,u,v,3)) continue;
      pixel(g,u,v,1+rand()*3,1,i%3?'#132b4880':cover>.45?'#a8d3b088':'#9fbad78a');
      if(i===1 && rand()<cover) tuft(g,u,v,4+rand()*4,rand,cover>.73);
    }
  }
  roots(g,land);
  // Alpine flowers are sheltered by the groves, with smaller clumps
  // rooted on the damp shoulders of the two runoff channels.
  for(const [cx,cy,r] of [[402,688,25],[467,755,29],[348,834,17],[474,844,18],
    [456,983,23],[507,1084,22],[674,1100,17],[907,1091,20],[1014,1101,16],
    [1104,1020,21],[1098,784,17],[1046,705,23]]) {
    const rng=randomFrom(cx*17+cy);
    for(let i=0;i<r*.6;i++) {
      const off=(rng()-.5)*r*2,u=cx+off,v=cy+off*.16+(rng()-.5)*r*.62;
      if(turfAt(land,u,v,8)) tuft(g,u,v,5+rng()*6,rng,true,i%4===0);
    }
  }
  for(const spout of spouts) {
    for(const side of [-1,1]) for(let y=spout.pool.y+19;y<spout.edge-7;y+=3+rand()*7) {
      const x=swordRunoffX(spout,y)+side*(18+rand()*9);
      if(turfAt(land,x,y,6)) tuft(g,x,y,5+rand()*4,rand,true,rand()<.29);
    }
  }
  // Wind-swept, discontinuous low growth just above the exposed lip.
  // The same patches carry the lichen on the blue slate in van-kiem-cliff.
  for(let y=565;y<1184;y+=5) for(let x=297;x<1157;x+=6) {
    const margin=land.marginAt(x,y);
    if(margin<11 || margin>30 || field(x/45,y/27,901)<.57 || rand()>.47) continue;
    const u=x+rand()*5,v=y+rand()*4;
    if(!turfAt(land,u,v,5)) continue;
    tuft(g,u,v,3+rand()*4,rand,rand()<.32);
    pixel(g,u-3,v+1,4,1,'#7da7887a');
  }
}

const slate=['#566b88','#6d83a4','#8297b4','#5e7395','#697f9c'];
function pavement(g,x,y,w,h,cut) {
  const random=randomFrom(x+y);
  const shape=beveled(x,y,w,h,cut);
  g.save();
  path(g,shape);
  g.clip();
  pixel(g,x-w,y-h,w*2,h*2,'#314261');
  for(let v=y-h,i=0;v<y+h;v+=11,i++) for(let u=x-w-(i%2)*12;u<x+w;u+=25) {
    pixel(g,u,v,24,10,slate[Math.floor(random()*5)]);
    pixel(g,u,v,24,1,'#dfedff7b');
    pixel(g,u,v+9,24,1,'#21325260');
    pixel(g,u+3+random()*11,v+3+random()*4,2+random()*6,1,silver+'62');
  }
  g.restore();
  outline(g,shape,ink,3);
  outline(g,beveled(x,y,w-2,h-2,cut-1),silver,1.5);
}

function terraces(g) {
  const dark=['#304369','#617ba1',ink,'#4b6382',silver];
  g.save();
  g.translate(420,896);
  wash(g,4,16,80,62,'#091928d9');
  stoneCourse(g,0,64,99,29,-11,-6,dark);
  stoneCourse(g,0,62,98,29,-6,-2,dark);
  stoneCourse(g,0,64,99,29,-2,0,dark);
  g.restore();
  pavement(g,420,896,63,49,24);
  for(const [d,c] of [[8,ink],[10,gold],[13,lapis]])
    outline(g,beveled(420,896,63-d,49-d,21-d*.5),c,d===8?3:1);
  wash(g,410,880,61,34,ink+'e3');
  pavement(g,486,918,31,24,7);
  for(const d of [-1,1]) {
    pixel(g,454,918+d*18,51,3,ink);
    pixel(g,454,919+d*18,51,1,gold);
    diamond(g,461,919+d*18,5,3,ice);
  }
  for(const [r,color] of [[16,ink],[12,gold],[9,lapis],[4,ice]])
    diamond(g,414,914,r,r*.55,color);

  // A paved landing narrows to meet the curved southern bridge.
  const {x,top,bottom,width}=swordExitStair,half=width/2;
  const approach=[[x-half,bottom-3],[x+half,bottom-3],[x+half,bottom+13],[x+30,1123],
    [x+25,1159],[x-26,1159],[x-30,1123],[x-half,bottom+13]];
  g.save();
  path(g,approach);
  g.clip();
  pavement(g,x,1117,46,45,4);
  g.restore();
  for(const s of [-1,1]) {
    const edge=[[x+s*(half-3),bottom],[x+s*(half-3),bottom+13],[x+s*27,1123],[x+s*22,1156]];
    outline(g,edge,lapis,6,false);
    outline(g,edge,gold,1.5,false);
    for(const [u,v] of edge.slice(1,-1)) diamond(g,u,v,4,3,ice);
  }
  for(const [r,color] of [[19,ink],[16,gold],[13,blue],[7,ice]])
    diamond(g,x,top+64,r,r*.44,color);
}

export function drawSwordLandscape(g,land) {
  skyline(g,land);
  surface(g,land);
  terraces(g);
}
