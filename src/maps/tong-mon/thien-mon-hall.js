import {drawStaticSprite} from './static-sprite.js';
import {clamp,ellipse,pixel,polygon} from '../../engine/pixels.js';
import {arc,beveled,diamond,outline,TAU,wash} from './inlay-art.js';
import {citadelPlan,citadelView,summitBounds} from './plaza-layout.js';
import {carveStone,etch,jewel,mirrored,scroll,stoneCourse} from './seal-stone-art.js';
import {glazedRoof,lotusWings} from './mountain-roof.js';
import {imperialBoard,palaceCrown,palaceLantern,windChime} from './citadel-ornaments.js';
import {paintCitadelPortal,drawPortalLight} from './citadel-portal.js';
import {drawCitadelSky,skyHeight} from './citadel-sky.js';
import {drawCitadelRails} from './citadel-ground.js';
import {drawHangingBanner} from './gate-flags.js';

const ink='#121e32',gold='#dcac66',ivory='#ffe8ac',jade='#89ffe0';
const basalt=['#354960','#697c81','#223144','#5e7676','#aebfa6'];
const brass=['#986236','#cc944e','#60392e','#dda963','#ffeca2'];
const {main,wings,wingsEnd}=citadelPlan;
const towerX=(wingsEnd[1].left+wingsEnd[1].right)/2;
const wingY=Math.round(wings[1].front*citadelView.depthScale);
const towerY=Math.round(wingsEnd[1].front*citadelView.depthScale);
const lanterns=[[85,-68,1.18],[189,-72,.86],[260,wingY-42,.76],[334,wingY-42,.76],
  [towerX,towerY-51,.87],[towerX-21,-205,.6],[towerX+21,-205,.6],[124,-199,.69]];
const chainPoint=t=>[191+t*(towerX-191),-249-8*t+4*t*(1-t)*32];
const chimes=[[247,-160,51],[193,-245,37],[139,-313,35],
  [towerX+52,-165,29],[towerX-49,-249,30],[...chainPoint(.5),32]];
const banners=[{x:-297,exposure:.66,rate:2.65,phase:.27,twist:.9,length:1.14},
  {x:297,exposure:.76,rate:2.31,phase:2.91,twist:-.73,length:1.1}];
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);

function post(g,x,base,h,r) {
  g.save();
  g.translate(x,base);
  const paint=g.createLinearGradient(-r,0,r,0);
  for(const [p,c] of [[0,'#361f32'],[.16,'#873a31'],[.32,'#bd603d'],[.52,'#91402f'],[.84,'#612833'],[1,'#331c2d']])
    paint.addColorStop(p,c);
  pixel(g,-r-1,-h,2*r+2,h,ink);
  pixel(g,-r,-h,2*r,h-6,paint);
  pixel(g,-r+1,-h,1,h-6,'#f6ba78a3');
  const a=r*1.45;
  stoneCourse(g,0,a,r,3,0,5,basalt);
  stoneCourse(g,0,a-1,r-1,3,5,8,brass);
  for(const v of [12,h-10]) {
    pixel(g,-r-1,-v-2,2*r+2,5,ink);
    pixel(g,-r-1,-v-1,2*r+2,3,'#ae743c');
    pixel(g,-r,-v-1,2*r,1,ivory);
    diamond(g,0,-v,r*.48,3,gold);
  }
  if(h>60) {
    const panel=beveled(0,-h*.5,r*.65,h*.5-18,3.5);
    polygon(g,'#143843',panel);
    outline(g,panel,gold,1);
    for(const y of [24,h-24]) diamond(g,0,-y,2.3,4,gold);
    jewel(g,0,-h*.5,r*.39,r*.96,jade);
  }
  // Bracket arms taper back to the column beneath the overhang.
  for(let i=0;i<3;i++) {
    const w=r+(3-i)*2.5,v=-h+4*i;
    pixel(g,-w,v,2*w,5,ink);
    pixel(g,-w+1,v,2*w-2,3,i%2?'#935133':'#3f6762');
    pixel(g,-w+1,v,2*w-2,1,i%2?gold:'#96b695');
  }
  g.restore();
}

function windowBay(g,x,y,w,h,cool) {
  g.save();
  g.translate(x,y);
  const a=w/2,b=h/2;
  const light=g.createLinearGradient(0,-b,0,b);
  const tones=cool?['#172d43','#297775','#84c8a2']:['#713233','#e98e45','#ffe39a'];
  tones.forEach((c,i)=>light.addColorStop(i*.5,c));
  const edge=beveled(0,0,a,b,Math.min(6,a*.34));
  polygon(g,light,edge);
  outline(g,edge,'#281c2d',4);
  outline(g,edge,'#d79e5b',1.25);
  const count=Math.max(1,Math.floor(w/14));
  for(let i=0;i<count;i++) {
    const u=(i+.5)*w/count-a,d=w/count*.44;
    if(i) pixel(g,u-w/count*.5-1,-b+1,2,h-2,'#442638');
    outline(g,[[u,-b+2],[u+d,0],[u,b-2],[u-d,0]],'#643334',1.65);
    diamond(g,u,0,2.5,4.5,'#7b4233');
    diamond(g,u,0,1.3,2.6,ivory);
  }
  for(const v of [-b+6,b-6]) pixel(g,-a+1,v,w-2,1.4,'#59313a');
  pixel(g,-a-3,b+2,w+6,4,ink);
  pixel(g,-a-2,b+2,w+4,1,gold);
  g.restore();
}

function chamber(g,axes,base,top,r,entry=false) {
  const left=axes[0],width=axes.at(-1)-left,h=base-top;
  pixel(g,left,top-10,width,h+10,ink);
  for(let i=1;i<axes.length;i++) {
    const u=axes[i-1],v=axes[i],x=(u+v)/2;
    if(entry && !x) continue;
    const w=v-u-2*r;
    pixel(g,u+r,top,w,h-3,'#592639');
    pixel(g,u+r+2,top+4,w-4,h-11,'#8a3e32');
    windowBay(g,x,base-h*.52,w-9,h*.53,i%3===0 && !entry);
    if(h>64) {
      const panel=beveled(x,base-13,w*.42,7,3);
      polygon(g,'#183440',panel);
      outline(g,panel,gold);
      diamond(g,x,base-13,w*.26,3.5,'#629484');
      diamond(g,x,base-13,3,3,gold);
    }
  }
  const shade=g.createLinearGradient(0,top,0,top+h*.57);
  shade.addColorStop(0,'#0a1326ee');
  shade.addColorStop(1,'#0e132c00');
  pixel(g,left,top,width,h*.57,shade);
  for(const x of axes) {
    const shade=g.createLinearGradient(x+r,0,x+r+13,0);
    shade.addColorStop(0,'#0a0e23aa');
    shade.addColorStop(1,'#0a0e2300');
    if(x!==axes.at(-1)) pixel(g,x+r,top,13,h,shade);
    post(g,x,base,h,r);
  }
  pixel(g,left-r*2,top-8,width+4*r,10,ink);
  pixel(g,left-r,top,width+2*r,2,gold);
  pixel(g,left-r,base-3,width+2*r,3,'#253948');
}

function balcony(g,half,y) {
  pixel(g,-half,y-8,2*half,12,ink);
  for(let u=-half+5;u<half;u+=7) pixel(g,u,y-7,2,8,'#85a194');
  for(const v of [-9,-2,2]) pixel(g,-half,y+v,half*2,1.5,v===-2?'#77978d':gold);
  for(const s of [-1,1]) for(let x=12;x<half;x+=28) {
    pixel(g,x*s-2,y-11,5,12,'#152c40');
    diamond(g,x*s,y-9,3.8,4,gold);
    diamond(g,x*s,y-9,2.3,2.4,jade);
  }
}

function roof(g,half,span,crown,depth,lift,cols,scale) {
  // Catch the cool skylight on the glazed hips. The central roof pitch
  // stays dark enough to keep the warm silhouette of the plaque legible.
  const pitch=g.createLinearGradient(-half,0,half,0);
  for(const [stop,tone] of [[0,'#1b294338'],[.15,'#78ffe140'],[.24,'#30818b10'],
    [.5,'#0b1b3f4f'],[.76,'#30818b10'],[.85,'#78ffe13c'],[1,'#1b294338']])
    pitch.addColorStop(stop,tone);
  glazedRoof(g,{half,span,crown,depth,lift,cols,dragonScale:scale,skylight:pitch});
  mirrored(g,()=>{
    for(const u of [.58,.77]) {
      const x=span*u;
      etch(g,[[x-12,crown-1],[x-4,crown-4],[x,crown-9],[x+4,crown-5],[x+11,crown-2]]);
      diamond(g,x,crown-4,2,3,jade);
    }
  });
}

function wing(g) {
  const start=wings[1].left,end=wings[1].right;
  chamber(g,[start,239,282,313,354,end],wingY,-125,5);
  g.save();
  g.translate((start+end)/2,0);
  roof(g,120,76,-172,42,18,36,.67);
  lotusWings(g,-172,.63);
  jewel(g,0,-176,4,8,jade);
  g.restore();
  g.save();
  g.translate(towerX,0);
  chamber(g,[-42,-16,16,42],towerY,-146,5.7);
  chamber(g,[-34,0,34],-169,-235,4.5);
  balcony(g,40,-169);
  roof(g,55,26,-267,31,20,18,.68);
  palaceCrown(g,-269,.56);
  roof(g,56,34,-182,31,18,18,.64);
  lotusWings(g,-178,.68);
  jewel(g,0,-179,5,11,jade);
  g.restore();
}

// A suspended string of votive stones crosses each recessed wing.
function chain(g) {
  const points=Array.from({length:49},(_,i)=>chainPoint(i/48));
  line(g,points,ink,3.4);
  line(g,points,gold,1.45);
  for(let i=1;i<24;i++) {
    const [x,y]=chainPoint(i/24);
    if(i%4===0) jewel(g,x,y,3.1,5,jade);
    else ellipse(g,ivory,x,y,1.15,1.25);
  }
}

function heart(g) {
  g.save();
  g.translate(0,-213);
  lotusWings(g,3,1.6);
  ellipse(g,ink,0,0,26,26);
  for(const [r,c,w] of [[24,gold,2],[21,ivory,1],[16,jade,1],[14,'#42887e',1]])
    arc(g,0,0,r,r,0,TAU,c,w);
  for(let i=0;i<12;i++) {
    g.rotate(TAU/12);
    diamond(g,19,0,3,2.1,i%3?gold:ivory);
  }
  // Twin peaks echo the mountain seal in the courtyard directly below.
  const mountains=[[-13,6],[-5,-8],[0,-2],[5,-5],[13,6],[0,8]];
  polygon(g,'#3fae92',mountains);
  outline(g,mountains,ivory,1.2);
  polygon(g,jade,[[-5,-8],[-4,-1],[-13,6]]);
  diamond(g,3,-9,2,2,ivory);
  g.restore();
}

function mainHall(g,name) {
  g.lineCap=g.lineJoin='round';
  mirrored(g,()=>{
    chain(g);
    wing(g);
  });
  // The roofs overlap the storey behind them. Their horizontal ridges mask
  // the feet of the upper pillars while leaving the upper galleries visible.
  chamber(g,[-106,-65,-25,25,65,106],-250,-292,4);
  balcony(g,110,-251);
  roof(g,146,79,-329,41,27,44,1.06);
  palaceCrown(g,-330,1.12);
  chamber(g,[-162,-109,-62,-22,22,62,109,162],-170,-217,5);
  balcony(g,166,-172);
  roof(g,199,116,-259,38,27,58,1.08);
  lotusWings(g,-259,.86);
  jewel(g,0,-264,6,11,jade);
  heart(g);
  chamber(g,[main.left+6,-159,-113,-66,66,113,159,main.right-6],0,-119,8.5,true);
  paintCitadelPortal(g);
  polygon(g,'#193142',beveled(0,-108,55,9,5));
  mirrored(g,()=>{
    // Paired bronze jambs frame the recessed door above the first tread.
    etch(g,[[57,-5],[57,-87],[39,-104],[17,-104]]);
    scroll(g,44,-79,.85);
    jewel(g,57,-60,3,7,jade);
    for(const [x,y,s] of lanterns) {
      const origin=y<-180?-227:(x>350?-151:-122);
      pixel(g,x-1,origin,2,y-origin,'#271f2c');
      pixel(g,x,origin,1,y-origin,gold);
      palaceLantern(g,x,y,s);
    }
  });
  roof(g,254,165,-181,53,33,76,1.24);
  palaceCrown(g,-159,.76);
  imperialBoard(g,name);
}

export function citadelHallSprite({width,name,y}) {
  const above=skyHeight,below=y-citadelView.doorY;
  const seams=[[-210,-7],[149,-4],[426,-74],[-294,-65],[115,-175]];
  const image=carveStone(width,above,below,9324,seams,g=>mainHall(g,name),3);
  return {image,w:width,h:above+below,anchor:0};
}

// The stair shares the same camera as the courtyard. Open up the view on
// approach and ease the framing down again when leaving by the side paths.
export function citadelFraming(viewport,hall,heroY,central,safeFeet,safeRoof) {
  const atHall=central*clamp((790-heroY)/140,0,1);
  const feet=clamp(safeFeet,.5,.72);
  const focus=central*clamp((775-heroY)/140,0,1);
  const lookUp=(feet-.5)*focus*focus*(3-2*focus);
  const roof=hall.y+hall.anchor-hall.h;
  // Reveal the saddle above the halo without pulling back past the north
  // edge or shrinking the player again on short screens with a tall HUD.
  const saddle=roof-158;
  const header=Math.min(safeRoof,feet*(saddle-summitBounds.y)/(heroY-summitBounds.y));
  const hallZoom=Math.min(viewport.width*.91/hall.w,viewport.height*(feet-header)/Math.max(1,heroY-saddle));
  return {atHall,lookUp,hallZoom,northLimit:summitBounds.y*atHall};
}

export function drawCitadel(g,item,hero,time,reduced) {
  const {image,x,y,w,h}=item;
  const t=reduced?0:time;
  const proximity=clamp(1-Math.hypot(hero.x-x,hero.y-citadelView.doorY)/147,0,1);
  g.save();
  drawCitadelSky(g,item,t,reduced);
  g.imageSmoothingEnabled=true;
  drawStaticSprite(g,image,x-w/2,y-h,w,h);
  g.save();
  g.translate(x,citadelView.doorY);
  g.lineJoin=g.lineCap='round';
  drawPortalLight(g,t,reduced,proximity);
  for(const side of [-1,1]) {
    for(const [u,v,s] of lanterns) {
      const a=t*2.14+u*.051+side;
      const r=s*(28+Math.sin(a)*3+Math.sin(a*1.79)*2);
      wash(g,u*side,v,r,r*1.16,'#ffae456b');
    }
    for(const [u,v,len] of chimes) windChime(g,side*u,v,len,u*.29+side*1.73,t);
    const a=t*.41+side*Math.PI/2;
    arc(g,0,-213,16,16,a-.83,a,'#b2ffe3',1.8);
  }
  g.save();
  g.translate(0,-60);
  for(const flag of banners) drawHangingBanner(g,flag,t);
  g.restore();
  wash(g,0,-334,54,52,'#58ffd975');
  wash(g,0,-213,28,28,'#78ffe444');
  wash(g,0,-163,21,21,'#64ffd655');
  if(!reduced) for(let i=0;i<22;i++) {
    const age=(t*.26+i*.618)%1;
    const u=(i%2?1:-1)*(55+age*130+6*Math.sin(t+i));
    const size=Math.sin(age*Math.PI);
    diamond(g,u,-age*85-7,size,size*2,i%3?jade:ivory);
  }
  g.restore();
  drawCitadelRails(g,time,reduced);
  g.restore();
}
