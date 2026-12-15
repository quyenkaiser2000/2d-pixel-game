import {crestY,mountainRoof} from './mountain-roof.js';
import {arc,beveled,diamond,outline,wash} from './inlay-art.js';
import {canvas,detailLine,ellipse,pixel,polygon} from '../../engine/pixels.js';
import {gateFootings} from './scenery-collision.js';
import {carveStone,etch,jewel,mirrored,scroll,stoneCourse} from './seal-stone-art.js';
import {gameFont} from '../../engine/game-font.js';
import {artFrame,artTime,createArtCache} from '../../engine/art-cache.js';
import {swordPalette as sword} from './van-kiem-palette.js';

const wood=['#281928','#592735','#a33f30','#db7243'];
const metal=['#574532','#a87a44','#d4a75d','#ffe0a0'];
const shale=['#485e5a','#859182','#2b4042','#9aa992','#dfd4af'];
const basalt=['#28474a','#486965','#172e37','#65847a','#b6c5a3'];
const brass=['#93673e','#d8ac6f','#563d34','#cf9858','#ffe2ac'];

function rail(g,y,left,right) {
  pixel(g,left,y,right-left,8,wood[0]);
  pixel(g,left+1,y,right-left-2,2,wood[3]);
  pixel(g,left+1,y+2,right-left-2,3,wood[2]);
  pixel(g,left+2,y+5,right-left-4,1,wood[1]);
  pixel(g,left+2,y+7,right-left-4,1,metal[1]);
}

function bracket(g,x,y,width) {
  polygon(g,wood[0],[[x-width,y],[x+width,y],[x+width-3,y+5],[x+7,y+5],
    [x+7,y+11],[x+3,y+11],[x+3,y+16],[x-4,y+16],[x-4,y+11],[x-8,y+11],
    [x-8,y+6],[x-width+3,y+6]]);
  pixel(g,x-width+2,y+2,(width-2)*2,2,wood[3]);
  pixel(g,x-7,y+6,13,3,wood[2]);
  pixel(g,x-4,y+10,7,3,wood[3]);
  pixel(g,x-2,y+4,4,3,metal[2]);
  pixel(g,x-1,y+4,2,1,metal[3]);
}

function entranceFoot(g,x,half,depth) {
  g.save();
  g.translate(x,0);
  g.scale(half/19,depth/26);
  stoneCourse(g,0,19,14,6,3,8,basalt);
  stoneCourse(g,0,18,13,5,8,11,shale);
  stoneCourse(g,0,16,12,5,11,20,basalt);
  polygon(g,'#122d32',beveled(0,-9.5,10,3.6,1.5));
  mirrored(g,()=>{
    outline(g,[[2,-9],[6,-12],[9,-10],[7,-8],[6,-9]],'#c6ab74',1,false);
    outline(g,[[12,-7],[12,-13]],'#a2ad8e',.85,false);
  });
  jewel(g,0,-9.5,2,2,'#57e9ca');
  stoneCourse(g,0,18,13,6,20,23,shale);
  stoneCourse(g,0,16,12,5,23,25,basalt);
  stoneCourse(g,0,13,11,4,25,28,brass);
  g.restore();
}

function entrancePost(g,x,half,depth,top) {
  entranceFoot(g,x,half,depth);
  const bottom=-depth+5, trunk=Math.round(half*.62);
  const shaft=g.createLinearGradient(x-trunk,0,x+trunk,0);
  for(const [at,color] of [[0,wood[1]],[.23,wood[3]],[.39,wood[2]],[.73,wood[1]],[1,wood[0]]])
    shaft.addColorStop(at,color);
  pixel(g,x-trunk,top,trunk*2,bottom-top,shaft);
  ellipse(g,shaft,x,bottom-3,trunk,3);
  for(let grain=0;grain<7;grain++){
    const gx=x-trunk+2+(grain*11%(2*trunk-4));
    const gy=top+11+grain*4;
    const length=Math.max(0,Math.min(11+grain*2,bottom-gy-6));
    pixel(g,gx,gy,1,length,grain%3===0?wood[1]+'60':wood[3]+'61');
  }
  for(const band of [top+2,bottom-8]){
    pixel(g,x-trunk-1,band,trunk*2+2,4,metal[0]);
    pixel(g,x-trunk-1,band,trunk*2+2,1,metal[2]);
    pixel(g,x-trunk+2,band+1,3,1,metal[3]);
    pixel(g,x+trunk-2,band+1,2,2,metal[1]);
  }
  pixel(g,x-trunk-2,top-1,trunk*2+4,3,wood[0]);
  pixel(g,x-trunk-2,top-1,trunk*2+4,1,wood[3]);
}

export function warmLantern(g,x,y,size=1) {
  g.save();
  g.translate(x,y);
  g.scale(size,size);
  polygon(g,'#713d32',[[-6,-8],[5,-8],[8,-4],[8,4],[5,8],[-5,8],[-8,3],[-8,-4]]);
  polygon(g,'#df723d',[[-5,-7],[5,-7],[7,-3],[7,3],[4,7],[-4,7],[-7,3],[-7,-3]]);
  polygon(g,'#efb262',[[-4,-7],[3,-7],[5,-3],[5,4],[3,7],[-3,7],[-5,3],[-5,-4]]);
  pixel(g,-3,-5,2,10,'#ffdf8f');
  pixel(g,1,-4,1,8,'#ffeba6');
  pixel(g,4,-2,1,5,'#cf7240');
  pixel(g,-3,-8,6,1,'#f9cc7f');
  pixel(g,-4,7,8,2,'#99603f');
  pixel(g,-1,9,2,4,'#c88149');
  g.restore();
}

function gateInscription(g,name) {
  g.save();
  g.translate(0,-74);
  g.font=gameFont(13);
  g.textAlign='center';
  const w=Math.ceil(g.measureText(name).width/2)+11;
  const rim=beveled(0,0,w,11,4);
  polygon(g,'#102133',rim);
  outline(g,rim,'#21192b',4.5);
  outline(g,rim,'#b87943',2.5);
  outline(g,rim,'#ffe29b',1);
  outline(g,beveled(0,0,w-2.5,8.5,3),'#598374',.9);
  wash(g,0,1,w,12,'#40725e91');
  mirrored(g,()=>{
    jewel(g,w-3,0,2.4,4.2,'#82ffe2');
    etch(g,[[w-16,11],[w-11,13],[w-6,13],[w-3,10]]);
    pixel(g,w-10,-9,4,1,'#fbd289');
  });
  diamond(g,0,11,6,3,'#db9d54');
  diamond(g,0,11,3,1.7,'#baffec');
  g.fillStyle='#120f20';
  g.fillText(name,.75,5.25);
  g.fillStyle='#fff2b6';
  g.fillText(name,0,4.25);
  g.restore();
}

function gatePendant(g,x,y,lantern) {
  g.save();
  g.translate(x,y);
  // The hook, links and ferrule overlap so the suspended ornaments meet the lintel.
  const hook=lantern?-21:-30;
  for(let dy=hook;dy<=-10;dy+=3) {
    arc(g,0,dy,1.2,2.3,0,Math.PI*2,'#372733',1.8);
    arc(g,0,dy,1.1,2.1,0,Math.PI*2,'#dba965',.9);
  }
  if(lantern) {
    const silk=g.createLinearGradient(-8,0,8,0);
    for(const [p,tone] of [[0,'#802e22'],[.3,'#f47d38'],[.55,'#ffe7a2'],[.85,'#d75321'],[1,'#6d2d23']])
      silk.addColorStop(p,tone);
    ellipse(g,'#402025',0,0,9,10);
    ellipse(g,silk,0,0,8,9);
    for(const r of [2.2,5.6]) arc(g,0,0,r,8.8,0,Math.PI*2,'#872e229e',.85);
    for(const dy of [-8,8]) {
      polygon(g,'#56312b',beveled(0,dy,5,2,1));
      pixel(g,-4,dy-1,8,1,'#f4ba6b');
    }
    mirrored(g,()=>{
      etch(g,[[0,-12],[4,-9],[8,-8],[10,-10]]);
      etch(g,[[0,11],[5,8],[9,8]]);
    });
    diamond(g,0,0,2.3,5,'#fff5ab');
    diamond(g,0,11,1.6,2.2,'#eca752');
    for(const dx of [-1,0,1]) pixel(g,dx,13,1,5-Math.abs(dx),dx?'#933623':'#fa9c4f');
  } else {
    mirrored(g,()=>{
      etch(g,[[0,-14],[6,-9],[9,-2],[5,6],[0,11]]);
      scroll(g,3,-6,.57);
      pixel(g,3,12,1,8,'#ca5635');
    });
    jewel(g,0,0,6,12,'#55ffdd');
    diamond(g,0,0,2.1,7.8,'#e2fff2');
    pixel(g,-1,12,2,6,'#d6a56a');
    jewel(g,0,20,1.4,3.3,'#95f9cd');
  }
  g.restore();
}

function pillarInlay(g,x) {
  g.save();
  g.translate(x,-51);
  const panel=beveled(0,0,6,19,4);
  polygon(g,'#112736',panel);
  outline(g,panel,'#3a1f26',2.6);
  outline(g,panel,'#d69e5a',1);
  mirrored(g,()=>{
    etch(g,[[0,-17],[4,-11],[4,-7],[2,-9]]);
    etch(g,[[0,17],[4,12],[4,9],[2,11]]);
    // Paired bronze leaves spread from the stone collar.
    const leaf=[[0,22],[6,17],[11,12],[10,20],[7,23]];
    polygon(g,'#855137',leaf);
    outline(g,leaf,'#e9b765',1);
    outline(g,[[2,19],[7,15],[9,9],[8,5]],'#ffe097',.85,false);
  });
  jewel(g,0,0,3.5,8,'#6cffdd');
  diamond(g,0,0,1.2,4.7,'#fffbc7');
  g.restore();
}

function gateBrace(g) {
  const beam=[[71,-86],[108,-89],[103,-81],[94,-78],[87,-71],[82,-60],[74,-57]];
  polygon(g,'#50212a',beam);
  outline(g,beam,'#1a1b2b',2.5);
  outline(g,beam,'#d69953',1);
  etch(g,[[78,-65],[83,-74],[91,-81],[101,-84]]);
  scroll(g,75,-70,.86);
  jewel(g,96,-83,2,2.7,'#63ebd2');
  // The outer chain hangs from the curled eave to the jade pendant.
  const chain=Array.from({length:17},(_,i)=>{
    const t=i/16;
    return [98+27*t,-85-29*t+56*t*(1-t)];
  });
  outline(g,chain,'#142132',2.7,false);
  outline(g,chain,'#f4c27a',1,false);
  for(const i of [5,9,13]) diamond(g,...chain[i],1.6,2.4,'#a4fcdc');
  gatePendant(g,111,-68,false);
}

export function entranceGate(item) {
  const w=282,h=234,anchor=9;
  const base=canvas(w*2,h*2),upper=canvas(w*2,h*2),image=canvas(w*2,h*2);
  const ground=base.getContext('2d'),g=upper.getContext('2d');
  for(const ctx of [ground,g]) {
    ctx.setTransform(2,0,0,2,w,(h-anchor)*2);
    ctx.lineJoin='round';
  }
  const y=-83,span=252;
  for(const footing of gateFootings(item)) {
    const x=footing.x-item.x;
    const rear=x*.89;
    ground.save();
    ground.translate(rear,-20);
    entrancePost(ground,0,14,18,y+5);
    ground.restore();
    polygon(ground,'#2b2324',[[rear-11,y-15],[rear+11,y-15],[x+13,y+7],[x-13,y+7]]);
    detailLine(ground,rear-10,y-14,x-12,y+5,'#b78950',2);
    polygon(ground,'#213636',[[rear-14,-24],[rear+14,-24],[x+18,1],[x-18,1]]);
    polygon(ground,'#697d70',[[rear-14,-25],[rear+14,-25],[x+18,-5],[x-18,-5]]);
    wash(ground,x,-2,31,11,'#0a2022b0');
    entrancePost(ground,x,footing.rx,26,y);
    pillarInlay(ground,x);
    bracket(g,x,y-11,13);
  }
  rail(g,y-4,-span*.41,span*.41);
  for(const x of [-.32,-.23,-.15,.15,.23,.32]) bracket(g,x*span,y-11,6);
  mirrored(g,()=>gateBrace(g));
  mountainRoof(g);
  gateInscription(g,item.name);
  for(const side of [-1,1]) gatePendant(g,side*51,y+20,true);
  const composite=image.getContext('2d');
  composite.drawImage(base,0,0);
  composite.drawImage(upper,0,0);
  return {image,w,h,anchor,entranceLayers:{base,upper}};
}

// Wind bends the trailing end while the first point stays at the dragon's jaw.
function dragonBreath(ctx,side,t) {
  const drift=Math.sin(t*1.4+side)*4;
  ctx.save();
  ctx.scale(side,1);
  ctx.translate(131,-114);
  wash(ctx,0,0,15,12,'#62ffdf66');
  ctx.beginPath();
  ctx.moveTo(0,0);
  ctx.bezierCurveTo(23,-2,14+drift,-21,1+drift,-24);
  ctx.bezierCurveTo(-12+drift,-27,-18,-33,-13+drift,-41);
  ctx.bezierCurveTo(-25,-31,-11+drift,-24,-2+drift,-22);
  ctx.bezierCurveTo(13+drift,-18,14,-3,0,0);
  ctx.fillStyle='#68ffdf57';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0,0);
  ctx.bezierCurveTo(21,-3,12+drift,-20,drift,-23);
  ctx.bezierCurveTo(-8+drift,-25,-14,-30,-9,-33);
  ctx.strokeStyle='#a3ffeaac';
  ctx.lineWidth=.75;
  ctx.stroke();
  diamond(ctx,0,0,2,2.6,'#afffed');
  ctx.restore();
}

// Ánh sáng cổng chuyển động chậm: vẽ 20 lần mỗi giây vào ảnh tạm rồi dùng lại.
const gateLightCaches=new WeakMap();
export function drawMountainGateLight(ctx,item,time,reduced,cover) {
  let cache=gateLightCaches.get(item);
  if(!cache) gateLightCaches.set(item,cache=createArtCache({left:-185,top:-245,width:370,height:240}));
  const frame=reduced?-1:artFrame(time),shade=Math.round(cover*32);
  ctx.save();
  ctx.translate(item.x,item.y);
  cache(ctx,frame*64+shade,g=>paintMountainGateLight(g,reduced?0:artTime(frame),reduced,shade/32));
  ctx.restore();
}

function paintMountainGateLight(ctx,time,reduced,cover) {
  ctx.save();
  const t=reduced?0:time;
  const pulse=Math.sin(t*1.7);
  for(const side of [-1,1]) {
    wash(ctx,side*51,-63,28+side*pulse,32,'#ffad485a');
    wash(ctx,side*74,-51,13,22,'#64ffce56');
    wash(ctx,side*111,-68,23+3*pulse,30,'#5bffdb78');
    if(!reduced) dragonBreath(ctx,side,t);
  }
  // Keep the opaque parts of the crest on the masked roof layer.
  ctx.globalAlpha*=1-cover*.64;
  wash(ctx,0,crestY,47+4*pulse,41,'#46ffd34e');
  wash(ctx,0,-136,23,19,'#6effd647');
  if(!reduced) {
    for(let i=0;i<8;i++) {
      const a=t*.38+i*Math.PI/4;
      arc(ctx,0,crestY,23,23,a,a+.46,i%2?'#95ffe9ac':'#edce83b8',.8);
      diamond(ctx,23*Math.cos(a),crestY+23*Math.sin(a),1.1,1.7,'#fff4bb');
    }
    for(let i=0;i<30;i++) {
      const side=i%2?1:-1;
      const age=(t*.26+i*.382)%1;
      const crest=i%3===0;
      const px=side*((crest?17:111)+Math.sin(t+i*4)*6+age*12);
      const py=(crest?crestY+11:-60)-age*42;
      const size=Math.sin(age*Math.PI);
      diamond(ctx,px,py,size,2*size,i%4?'#a6ffe8':'#ffe59f');
    }
  }
  ctx.restore();
}

// The two finishes share one carving, but each has its own baked sprite.
const jadeLamp={
  basalt,shale,ink:'#162b34',tile:['#1c3841','#246062','#347471','#88a996','#578479'],
  crest:'#67ffdc',base:'#142d34',edge:'#86a394',jewel:'#67ffe2',glass:'#122e38',rim:'#539486',
  halo:'#41ffcd54',light:'#5effe0b0',crystal:'#2ac7b4',facet:'#8cffdf',spark:'#bcffed'
};
const swordLamp={
  basalt:[sword.lapis,'#526a92',sword.ink,'#748bb1',sword.silver],
  shale:['#4a5e7b','#8a9eb7','#2d405e',sword.silver,sword.ivory],
  ink:sword.ink,tile:[sword.lapis,sword.blue,'#4267a9',sword.silver,'#789cd8'],
  crest:sword.ice,base:sword.ink,edge:sword.silver,jewel:sword.ice,glass:'#142248',rim:'#7998ce',
  halo:sword.glow+'72',light:sword.ice+'a9',crystal:'#4688ef',facet:sword.ice,spark:'#caf6ff'
};
// Tile courses fan from a raised ridge. Cut the side planes back to expose the eave.
function lampCanopy(g,{ink,tile:colors,crest}) {
  polygon(g,ink,[[-17,-66],[-10,-70],[10,-70],[17,-66],[12,-59],[7,-57],[-7,-57],[-12,-59]]);
  const point=(t,v)=>{
    const edge=Math.abs(t);
    return [t*(5+12*v),-71+v*11-Math.pow(edge,3)*(1+5*v)];
  };
  for(let row=0;row<3;row++) {
    const v=row/3,end=(row+1)/3;
    for(let i=-6;i<6;i++) {
      const left=i/6,right=(i+1)/6;
      const tile=[point(left,v),point(right,v),point(right,end),point(left,end)];
      polygon(g,i>=4?colors[0]:row===1?colors[1]:colors[2],tile);
      outline(g,tile,ink,.7);
      outline(g,[tile[0],tile[3]],i<2?colors[3]:colors[4],.55,false);
      if(row===2) diamond(g,...point((i+.5)/6,end),.9,.65,'#ddbc82');
    }
  }
  mirrored(g,()=>{
    outline(g,[[0,-71],[5,-72],[10,-68],[17,-66]],ink,3,false);
    outline(g,[[0,-71],[5,-72],[10,-68],[17,-66]],'#efbd75',1.2,false);
    scroll(g,15,-65,.42);
  });
  jewel(g,0,-73,1.8,3.3,crest);
}

function mountainLampArt(finish) {
  const {basalt,shale}=finish;
  return carveStone(48,80,10,923,[[-10,-3],[6,-7],[8,-36]],g=>{
    g.translate(0,-2);
    stoneCourse(g,0,15,13,6,0,5,basalt);
    stoneCourse(g,0,13,11,5,5,9,shale);
    stoneCourse(g,0,10,9,4,9,11,brass);
    stoneCourse(g,0,8,8,3,11,34,basalt);
    polygon(g,finish.base,beveled(0,-19,4,10,2));
    mirrored(g,()=>{
      outline(g,[[6,-10],[6,-26],[5,-29]],finish.edge,.8,false);
      outline(g,[[0,-11],[3,-16],[3,-21],[0,-26]],'#cd995d',1,false);
    });
    jewel(g,0,-18.5,1.8,3.6,finish.jewel);
    stoneCourse(g,0,10,9,4,32,35,brass);
    stoneCourse(g,0,13,11,5,35,39,shale);
    stoneCourse(g,0,11,9,4,39,42,basalt);
    polygon(g,finish.glass,beveled(0,-50,10,11,3));
    mirrored(g,side=>{
      pixel(g,8,-60,3,20,'#5a4734');
      pixel(g,8,-60,1,19,side<0?'#ffdc8c':'#c08f54');
      pixel(g,7,-59,1,17,finish.rim);
      outline(g,[[3,-41],[9,-45],[9,-53],[5,-58]],'#cfaa63',1.1,false);
      scroll(g,7,-39,.45);
    });
    lampCanopy(g,finish);
  });
}

export function drawMountainLamp(ctx,{x,y,type,theme},time,reduced) {
  const finish=theme==='sword'?swordLamp:jadeLamp;
  finish.art??=mountainLampArt(finish);
  ctx.save();
  ctx.translate(x,y);
  if(type==='court-lamp') ctx.scale(.76,.76);
  wash(ctx,3,-1,26,9,'#122530da');
  ctx.drawImage(finish.art,-24,-80,48,90);
  const pulse=reduced?0:Math.sin(time*1.65+x);
  ctx.translate(0,-51+pulse*.75);
  wash(ctx,0,0,29+pulse*3,26,finish.halo);
  wash(ctx,0,0,13,15,finish.light);
  diamond(ctx,0,0,5.7,8.7,finish.crystal);
  polygon(ctx,finish.facet,[[-5.7,0],[0,-8.7],[0,5]]);
  diamond(ctx,0,0,2.8,6,'#edfff0');
  diamond(ctx,-1,-2,1.7,2.4,'#fffdd3');
  if(!reduced) for(let i=0;i<5;i++) {
    const age=(time*.3+i*.2+x*.03)%1;
    const dx=(i%2?1:-1)*(7+age*8)+Math.sin(age*5+i)*2;
    const r=Math.sin(age*Math.PI);
    diamond(ctx,dx,4-age*27,r,r*1.9,i%3?finish.spark:'#ffe9b3');
  }
  ctx.restore();
}
