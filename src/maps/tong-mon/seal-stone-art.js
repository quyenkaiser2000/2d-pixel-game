import {canvas,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,diamond,outline,path,TAU,wash} from './inlay-art.js';
import {sealPlaza} from './island-layout.js';

const ink='#1b192f', gold='#bd905b', glint='#ffe2a5';
const slate=['#51506a','#777791','#383653','#818199','#bfb9c3'];
const basalt=['#37354c','#5b586e','#29253e','#626079','#a4a0b8'];
const bronze=['#876044','#c3915f','#5a3f39','#d3a56c','#ffe4ae'];
// Shared masonry, bronze ornament and patina for the altar and its south gate.
export {course as stoneCourse,carving as carveStone,etch,jewel,scroll,mirrored};
export const fireY=-35;
export const runeHeight=70;
const sockets=[[-24,fireY],[24,fireY],[0,fireY+12]];
const tilts=[.34,-.34,0];

function line(g,points,color,width=1) {
  outline(g,points,color,width,false);
}

// The same oblique projection for the stones and their inlaid faces.
// Positive depth comes toward the camera. World height is measured upwards.
function course(g,angle,rx,depth,cut,base,top,stone=slate,endCut=cut) {
  const c=Math.cos(angle),s=Math.sin(angle);
  const plan=[[-rx+cut,-depth],[rx-cut,-depth],[rx,-depth+endCut],[rx,depth-endCut],
    [rx-cut,depth],[-rx+cut,depth],[-rx,depth-endCut],[-rx,-depth+endCut]];
  const rim=plan.map(([x,d])=>[x*c+d*s,(d*c-x*s)*.5-top]);
  const foot=rim.map(([x,y])=>[x,y+top-base]);
  polygon(g,ink,foot);
  for(let i=0;i<rim.length;i++) {
    const j=(i+1)%rim.length;
    const width=rim[i][0]-rim[j][0];
    if(width<=0) continue;
    const slope=(rim[j][1]-rim[i][1])/width;
    const side=[rim[i],rim[j],foot[j],foot[i]];
    polygon(g,stone[slope>.2?2:slope<-.2?1:0],side);
    line(g,[foot[i],foot[j]],ink,1.4);
    line(g,[rim[j],foot[j]],'#282238af',.8);
    if(top-base>3) {
      const bevel=[rim[i],rim[j],[foot[j][0],rim[j][1]+1.3],[foot[i][0],rim[i][1]+1.3]];
      polygon(g,'#201d388a',bevel);
    }
  }
  polygon(g,stone[3],rim);
  outline(g,rim,ink,1.15);
  line(g,rim.slice(3,7),stone[4],.85);
  return rim;
}

function face(g,angle,depth) {
  const c=Math.cos(angle),s=Math.sin(angle);
  g.transform(c,-.5*s,0,1,depth*s,depth*.5*c);
}

function mirrored(g,paint) {
  for(const side of [-1,1]) {
    g.save();
    g.scale(side,1);
    paint(side);
    g.restore();
  }
}

function jewel(g,x,y,w,h,tone) {
  diamond(g,x,y,w+1.6,h+1.7,ink);
  diamond(g,x,y,w+.8,h+.9,gold);
  diamond(g,x,y,w,h,'#172338');
  diamond(g,x,y,w*.76,h*.78,tone);
  polygon(g,'#e7ffff9e',[[x-w*.66,y],[x,y-h*.76],[x,y],[x-w*.22,y+h*.38]]);
}

// A curled bronze finial, repeated at the end of each stone shoulder.
function scroll(g,x,y,scale) {
  g.save();
  g.translate(x,y);
  g.scale(scale,scale);
  const curl=[[0,0],[6,-1],[10,-5],[10,-10],[7,-12],[4,-10],[5,-7],[7,-7]];
  line(g,curl,ink,5.1);
  line(g,curl,'#754932',3.3);
  g.translate(-.45,-.85);
  line(g,curl,'#d9a35e',1.8);
  line(g,curl.slice(2,6),glint,.8);
  g.restore();
}

function etch(g,points) {
  line(g,points,'#211c32',2.7);
  line(g,points,gold,1.15);
  line(g,points.slice(0,2),glint,.6);
}

// Bake the masonry, including chips in the exposed edges.
function carving(width,above,below,seed,seams,paint,density=2) {
  const image=canvas(width*density,(above+below)*density),g=image.getContext('2d');
  const random=randomFrom(seed);
  g.setTransform(density,0,0,density,image.width/2,density*above);
  g.lineJoin='round';
  paint(g);
  g.globalCompositeOperation='source-atop';
  for(let n=0;n<width*(above+below)/9;n++) {
    const x=random()*width-width/2,y=random()*(above+below)-above;
    const size=random()*1.6+.35;
    g.fillStyle=n%4?'#20193845':'#f3e3d047';
    g.fillRect(x,y,size,.5);
    if(n%11===0) g.fillRect(x+.5,y+.5,size*.7,.6);
  }
  // Small patches of verdigris in the cracks, kept off the carved glyphs.
  for(const [x,y] of seams) {
    for(let k=0;k<18;k++) {
      const u=random()*6-3,v=random()*3-1.5;
      g.fillStyle=k<7?'#25303bb0':k<15?'#4c746bcd':'#a2ac82c4';
      g.fillRect(x+u,y+v-k*.06,.6+random()*1.7,.6+random()*.8);
    }
  }
  return image;
}

// The three dark sockets on the raised rim are in the same order as the routes.
function basin(g) {
  const y=fireY;
  ellipse(g,'#17172da8',1,-23,31,14);
  ellipse(g,ink,0,y+10,29,13);
  ellipse(g,'#67617a',0,y+9,29,12.5);
  arc(g,0,y+9,28,12.5,.1,3.03,'#a59488',.85);
  for(let i=-6;i<=6;i++) {
    const a=i*.231;
    line(g,[[25*Math.sin(a),y+9+11*Math.cos(a)],[29*Math.sin(a),y+10+13*Math.cos(a)]],ink,1);
  }
  ellipse(g,'#32263b',0,y+9,25,11.5);
  ellipse(g,'#987254',0,y+7,26,12);
  ellipse(g,'#30293b',0,y+5,26,12);
  ellipse(g,'#554159',0,y+3,27,12);
  for(let i=-5;i<=5;i++) {
    const angle=i*.265,x=25*Math.sin(angle),dy=11*Math.cos(angle);
    const points=[[x*.84,y+dy+6],[x,y+dy+2],[x*1.04,y+dy-1]];
    line(g,points,ink,2.8);
    line(g,points,i<=0?gold:'#926748',1.2);
  }
  ellipse(g,ink,0,y,27,13);
  ellipse(g,gold,0,y-.5,26,12.2);
  ellipse(g,'#382e41',0,y-.6,24.3,11);
  ellipse(g,'#655570',0,y,22.8,10.2);
  ellipse(g,'#102137',0,y,20.6,8.6);
  ellipse(g,'#154659',0,y+.6,18.5,6.5);
  arc(g,0,y-.5,25.6,12,.2,2.91,glint,1);
  arc(g,0,y,19.8,8,.17,2.97,'#68adb4',1.3);
  for(let i=0;i<24;i++) {
    const a=i*TAU/24;
    arc(g,0,y,22.8,10,a+.05,a+.18,i%3?'#b79577':'#f2d399',1.2);
  }
  mirrored(g,side=>{
    const wing=[[20,y+8],[24,y+10],[33,y+5],[36,y-8],[31,y-12],[25,y-3],[21,y]];
    polygon(g,side<0?'#696589':'#48435e',wing);
    outline(g,wing,ink,1.5);
    polygon(g,'#28233c',[[24,y+8],[31,y-6],[33,y+3]]);
    line(g,[[22,y+7],[30,y-5],[32,y-9]],'#bcb0a1',1.4);
    scroll(g,25,y+3,1.07);
  });
  for(const [x,sy] of sockets) jewel(g,x,sy,4.2,3,'#7e6390');
}

function paintAltar(g) {
  const {rx,ry,cut}=sealPlaza.pedestal;
  course(g,0,rx,ry*2,cut,0,4,basalt,cut*2);
  course(g,0,rx-1,42,13,4,7);
  course(g,0,40,38,13,7,9,bronze);
  course(g,0,38,36,12,9,21,basalt);
  // Recessed drum, with a continuous bronze fret on the front and returns.
  mirrored(g,side=>{
    const cheek=[[26,-3],[38,-9],[38,3],[26,9]];
    polygon(g,side<0?'#535169':'#333047',cheek);
    outline(g,cheek,ink,1);
    line(g,[[28,5],[36,1],[36,-6],[28,-2],[28,5]],'#a38767',.95);
    diamond(g,32,-.5,2.4,2.7,'#1c1e39');
    diamond(g,32,-.5,1.1,1.8,'#ac9275');
    const fret=[[5,3],[10,3],[14,6],[21,6],[24,3],[21,1],[17,1],[16,3],[20,3]];
    etch(g,fret);
    line(g,[[1,13],[14,13],[20,12],[29,12],[40,6]],'#aea0ac',.8);
    line(g,[[29,16],[29,13],[32,11],[32,8]],ink,1);
    line(g,[[14,19],[14,16],[12,14]],ink,1);
    line(g,[[12,22],[12,13],[7,10],[0,16]],ink,3);
    line(g,[[12,22],[12,13],[7,10],[0,16]],gold,1.15);
    jewel(g,12,17,2.5,2.9,'#8977a3');
  });
  course(g,0,42,40,15,20,22,bronze);
  const table=course(g,0,43,42,16,22,26);
  g.save();
  path(g,table);
  g.clip();
  for(let i=0;i<16;i++) {
    const a=i*TAU/16,x=Math.cos(a),y=.5*Math.sin(a);
    line(g,[[30*x,-26+30*y],[60*x,-26+60*y]],'#504d66',1.3);
  }
  for(const [r,color,width] of [[38,ink,1.4],[36,'#d9af72',1.2],[33,'#353249',2]]) {
    arc(g,0,-26,r,r*.5,0,TAU,color,width);
  }
  for(let i=0;i<32;i++) {
    const a=i*TAU/32,x=Math.cos(a),y=.5*Math.sin(a);
    line(g,[[32*x,-26+32*y],[35*x,-26+35*y]],i%4?'#433d51':glint,i%4?.8:1.6);
  }
  g.restore();
  for(const x of [-29,-12,13,30]) {
    const y=Math.abs(x)>20?-7:-5;
    line(g,[[x-1,y-3],[x,y-1],[x-1,y],[x-1,y+3]],'#3d374c',.85);
  }
  basin(g);
  // A central lock binds the front socket to the lowest step.
  const lock=[[0,-17],[8,-8],[6,1],[0,10],[-6,1],[-8,-8]];
  polygon(g,ink,lock);
  outline(g,lock,'#422e37',1.6);
  outline(g,lock,'#d1a36d',.9);
  mirrored(g,()=>{
    etch(g,[[2,-11],[10,-5],[15,-5],[16,-8],[13,-9],[12,-7]]);
    line(g,[[1,7],[5,1],[6,-4]],gold,.8);
  });
  jewel(g,0,-3,3.6,6,'#4797a4');
}

let altar;
export function drawAltarStone(ctx,state,time) {
  altar??=carving(106,58,27,69271,[[-37,-15],[28,-8],[33,12],[-30,14],[38,-32],[-23,-28]],paintAltar,4);
  ctx.drawImage(altar,-53,-58,106,85);
  const {charge,runes,pulses,arrival,flare,reduced}=state;
  const breath=reduced?.5:.5+.5*Math.sin(time*TAU*3/5);
  const power=Math.max(arrival*.63,flare);
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha*=.38+.12*charge+.12*breath+.37*power;
  wash(ctx,0,fireY+4,40,22,'#2976dd98');
  arc(ctx,0,fireY,21.6,9.6,.16,2.96,'#83f3ff',1);
  wash(ctx,0,-4,17,16,'#24bafaaf');
  diamond(ctx,0,-3,1.6,4.2,'#9affff');
  mirrored(ctx,side=>{
    const i=side<0?0:1;
    if(runes[i]) {
      wash(ctx,32,0,12,8,'#308bfff0');
      diamond(ctx,32,-.5,1.65,2.2,'#a5ffff');
      arc(ctx,0,-26,33,16.5,.2,1.28,'#52e9ff',1.3);
    }
    if(runes[2]) {
      wash(ctx,12,17,7,6,'#1889ffce');
      diamond(ctx,12,17,1.55,2.1,'#96f6ff');
    }
  });
  ctx.restore();
  for(const [i,[x,y]] of sockets.entries()) {
    if(!runes[i]) continue;
    const light=Math.max(pulses[i],flare);
    wash(ctx,x,y,8+6*light,6+6*light,'#14ceffac');
    diamond(ctx,x,y,3.5,2.6,'#4fdcff');
    diamond(ctx,x,y,1.6+1.3*light,1.3+light,'#e7ffff');
  }
}

// Talismans in local coordinates on the vertical inset, never on the cap.
export const runeGlyphs=[
  [[[0,-9],[-5,-4],[1,-5],[-2,1],[5,-1],[-2,9],[0,3],[-5,4],[-3,0]],
    [[2,-8],[5,-5]],[[3,6],[5,4]]],
  [[[0,-9],[-5,-4],[-5,2],[0,7],[5,2],[4,-2],[0,2],[-2,0],[0,-4],[4,-6]],
    [[-3,8],[0,9],[3,8]]],
  [[[0,-10],[0,-5],[-5,0],[0,5],[5,0],[0,-5]],[[0,-1],[0,10]],
    [[-5,-7],[-3,-5]],[[5,-7],[3,-5]],[[-5,4],[-3,7],[3,7],[5,4]]]
];
function inscription(g,index,color,width) {
  g.save();
  face(g,tilts[index],9);
  g.translate(0,-30);
  for(const points of runeGlyphs[index]) line(g,points,color,width);
  g.restore();
}

function paintPillar(g,index) {
  const angle=tilts[index];
  course(g,angle,19,16,8,0,4,basalt);
  course(g,angle,18,15,7,4,7);
  course(g,angle,15,12,6,7,9,bronze);
  course(g,angle,14.5,12,5,9,12);
  course(g,angle,13,9,4,12,46,basalt);
  g.save();
  face(g,angle,9);
  const inset=[[-8,-43],[8,-43],[8,-19],[5,-16],[0,-14],[-5,-16],[-8,-19]];
  polygon(g,'#24233e',inset);
  outline(g,inset,'#17182c',2);
  outline(g,inset,'#928078',.8);
  mirrored(g,()=>{
    line(g,[[0,-40],[3,-42],[7,-42],[7,-38]],gold,.9);
    line(g,[[1,-15],[7,-19],[7,-23]],gold,.9);
    line(g,[[8,-19],[10,-16],[10,-11],[4,-11]],ink,3.3);
    line(g,[[8,-19],[10,-16],[10,-11],[4,-11]],gold,1.2);
  });
  jewel(g,0,-13,2.9,2.5,'#755f89');
  g.restore();
  inscription(g,index,'#120f28',3.4);
  inscription(g,index,'#b195d2',1.4);
  // Narrow edge rails, interrupted where the stele shoulders meet its crown.
  g.save();
  face(g,angle,5);
  mirrored(g,side=>{
    line(g,[[11,-42],[11,-18]],side<0?'#ada5a2':'#797187',1.05);
    line(g,[[9,-38],[12,-35],[11,-32],[13,-31]],'#322b40',.85);
    line(g,[[10,-20],[13,-23],[13,-26]],'#b9926f',1);
  });
  g.restore();
  course(g,angle,14,11,5,44,46,bronze);
  course(g,angle,16,12,6,46,50);
  course(g,angle,12,9,5,50,52,basalt);
  g.save();
  face(g,angle,9);
  mirrored(g,()=>{
    polygon(g,'#594762',[[1,-52],[7,-50],[13,-51],[14,-47],[3,-46]]);
    scroll(g,5,-46,.83);
    line(g,[[4,-46],[10,-46],[13,-48]],glint,.8);
  });
  const peak=[[0,-64],[4,-57],[6,-50],[0,-43],[-6,-50],[-4,-57]];
  polygon(g,'#302b43',peak);
  outline(g,peak,ink,2);
  polygon(g,'#8b8393',[[0,-63],[0,-52],[-5,-50],[-4,-55]]);
  line(g,[[-5,-50],[0,-62],[5,-50]],gold,1);
  jewel(g,0,-51,3.1,4.8,'#a087c3');
  g.restore();
}

const pillars=[];
export function drawRuneStone(ctx,item,{active,impact,echo},time,reduced,opacity) {
  const {x,y,runeIndex:i}=item;
  pillars[i]??=carving(52,63,12,2461+i,[[-13,-7],[11,-4],[i===1?-12:12,-36],[-8,-50]],g=>paintPillar(g,i),4);
  ctx.save();
  ctx.translate(x,y);
  ctx.globalAlpha*=opacity;
  ctx.drawImage(pillars[i],-26,-63,52,75);
  const flash=Math.max(impact,echo);
  const a=reduced?0:time*TAU/5;
  const pulse=reduced?.5:.5+.5*Math.sin(3*a+i*TAU/3);
  const glow=active?(.52+.16*pulse):.15;
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha*=Math.min(1,glow+.76*flash);
  wash(ctx,0,-26,17,26,active || flash?'#158cffcc':'#a065ffc7');
  wash(ctx,0,-47,10,12,active || flash?'#468dffff':'#9c6effce');
  ctx.restore();
  if(active || flash>0) {
    ctx.save();
    ctx.globalAlpha*=active?1:flash;
    ctx.lineJoin='round';
    inscription(ctx,i,'#298cd6',2.45);
    inscription(ctx,i,flash>.36?'#ffffff':'#93faff',1.35);
    face(ctx,tilts[i],9);
    diamond(ctx,0,-51,2.2,3.5,'#59e9ff');
    diamond(ctx,0,-51,1,2,'#ecffff');
    diamond(ctx,0,-13,1.8,1.5,'#70f2ff');
    ctx.restore();
  }
  if(!reduced && active) {
    const alpha=ctx.globalAlpha;
    for(let k=0;k<6;k++) {
      const t=(a/TAU*(2+k%3)+i*.31+k*.37)%1;
      const px=(k%2?1:-1)*(13+2.8*Math.sin(t*6+k)),py=-6-t*(39+k*3);
      ctx.globalAlpha=alpha*Math.sin(t*Math.PI)*(.6+.4*flash);
      pixel(ctx,px,py,1,k%3?1:2,k%2?'#75eaff':'#c3acff');
    }
    ctx.globalAlpha=alpha;
  }
  if(flash>0) {
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha*=flash;
    wash(ctx,0,-25,21,32,'#36cdffa8');
    arc(ctx,0,0,22,10,.14,3,'#76eaff',1.3);
  }
  ctx.restore();
}
