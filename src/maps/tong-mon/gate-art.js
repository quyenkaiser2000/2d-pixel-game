import {arc,beveled,diamond,outline,wash} from './inlay-art.js';
import {canvas,detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {gateFootings} from './scenery-collision.js';
import {carveStone,jewel,mirrored,scroll,stoneCourse} from './seal-stone-art.js';
import {gameFont} from '../../engine/game-font.js';

const styles={
  jade:{
    tiles:['#132a34','#20454b','#2e5f60','#527f77','#95ad8c'],
    wood:['#362829','#603831','#934d38','#c2784c','#edbb78'],
    metal:['#574532','#a87a44','#d4a75d','#ffe0a0'],
    stone:['#344548','#4b6260','#6d8279','#9eaa92','#d4ccb0'],
    enamel:'#203f43'
  }
};
const shale=['#485e5a','#859182','#2b4042','#9aa992','#dfd4af'];
const basalt=['#28474a','#486965','#172e37','#65847a','#b6c5a3'];
const brass=['#93673e','#d8ac6f','#563d34','#cf9858','#ffe2ac'];

function rail(g,y,left,right,wood,metal) {
  pixel(g,left,y,right-left,8,wood[0]);
  pixel(g,left+1,y,right-left-2,2,wood[3]);
  pixel(g,left+1,y+2,right-left-2,3,wood[2]);
  pixel(g,left+2,y+5,right-left-4,1,wood[1]);
  pixel(g,left+2,y+7,right-left-4,1,metal[1]);
}

function bracket(g,x,y,style,width) {
  const {wood,metal}=style;
  polygon(g,wood[0],[[x-width,y],[x+width,y],[x+width-3,y+5],[x+7,y+5],
    [x+7,y+11],[x+3,y+11],[x+3,y+16],[x-4,y+16],[x-4,y+11],[x-8,y+11],
    [x-8,y+6],[x-width+3,y+6]]);
  pixel(g,x-width+2,y+2,(width-2)*2,2,wood[3]);
  pixel(g,x-7,y+6,13,3,wood[2]);
  pixel(g,x-4,y+10,7,3,wood[3]);
  pixel(g,x-2,y+4,4,3,metal[2]);
  pixel(g,x-1,y+4,2,1,metal[3]);
}

function ridgeEnd(g,x,y,side,style,large) {
  const {metal}=style, lift=large?10:7;
  const form=(color,points)=>polygon(g,color,points.map(([dx,dy])=>[x+dx*side,y+dy]));
  form(metal[0],[[-8,3],[-3,-1],[0,-4],[1,-lift],[5,-lift-2],[7,-lift],
    [5,-lift+2],[5,-3],[1,1],[-4,4]]);
  form(metal[2],[[-7,2],[-2,-2],[1,-5],[2,-lift],[5,-lift-1],
    [6,-lift],[3,-lift+2],[3,-3],[-1,0]]);
  pixel(g,x+side*3,y-lift,2,1,metal[3]);
}

function ridgeCap(g,x,y,style) {
  const {metal}=style;
  polygon(g,metal[0],[[x-7,y+1],[x-7,y-2],[x-4,y-5],[x-2,y-6],[x-1,y-10],
    [x+2,y-10],[x+3,y-6],[x+6,y-5],[x+7,y-2],[x+7,y+1]]);
  polygon(g,metal[2],[[x-6,y-1],[x-3,y-4],[x-1,y-5],[x,y-9],[x+1,y-7],
    [x+2,y-5],[x+5,y-4],[x+6,y-1],[x+3,y-2],[x-2,y-2]]);
  pixel(g,x-1,y-5,2,3,metal[3]);
  pixel(g,x-5,y,11,1,metal[1]);
}

function entranceRoof(g,width,eave,depth,style,ornament=false) {
  const {tiles,wood,metal}=style;
  const half=width/2, ridge=half*.62;
  const eaveFor=t=>eave-(Math.max(0,Math.abs(t)-.70)/.30)**2*15;
  const point=(t,v)=>[
    t*(ridge+(half-ridge)*v),
    eave-depth+Math.abs(t)*2+(eaveFor(t)-eave+depth-Math.abs(t)*2)*v**.81
  ];
  const ribs=Math.round(width/5.7);
  const edge=Array.from({length:ribs+1},(_,i)=>point(i/ribs*2-1,1));
  const front=edge.slice().reverse();
  const back=[point(-1,0),point(0,0),point(1,0)];
  polygon(g,wood[0],[...edge.map(([x,y])=>[x,y-1]),
    ...front.map(([x,y])=>[x*.96,y+7])]);
  const random=randomFrom(width*31+depth*47);
  polygon(g,tiles[0],[...back,...front]);
  for(let i=0;i<ribs;i++){
    const t=-1+2*i/ribs,next=t+2/ribs;
    const mid=t+(next-t)*.41,far=t+(next-t)*.81;
    const cool=random()>.48;
    for(let course=0;course<5;course++){
      const row=course/5,end=(course+1)/5;
      const cut=end-.026;
      const bright=course===0 || course===4;
      polygon(g,tiles[cool?2:1],[point(t,row),point(next,row),point(next,cut),point(t,cut)]);
      polygon(g,tiles[bright?3:2],[point(t,row),point(mid,row),point(mid,cut),point(t,cut)]);
      polygon(g,tiles[1],[point(far,row),point(next,row),point(next,cut),point(far,cut)]);
      // Raised glazed ribs catch the light on their upper left edges.
      outline(g,[point(mid,row),point(mid,cut)],'#102a32',.7,false);
      outline(g,[point(t,row),point(t,cut)],bright?'#9cb898':'#547e70',.55,false);
      outline(g,[point(t,cut),point(mid,cut)],'#80ac96',.65,false);
      const [lx,ly]=point(t+(next-t)*.24,row+.045);
      if(bright || (i+course*3)%4===0) pixel(g,lx,ly,bright?2:1,1,tiles[(i+course)%5===0?4:3]);
    }
    const [ex,ey]=point(mid,1);
    ellipse(g,tiles[0],ex,ey+1.4,2,1.8);
    ellipse(g,tiles[2],ex,ey+1.2,1.45,1.3);
    arc(g,ex,ey+1.2,1.35,1.3,Math.PI,Math.PI*1.8,tiles[4],.65);
    diamond(g,ex,ey+1.2,.65,.6,metal[2]);
    pixel(g,ex-1,ey+4,2,1,wood[3]);
  }
  for(const side of [-1,1]){
    const [rx,ry]=point(side,0);
    const [ex,ey]=point(side,1);
    const elbow=point(side,.62);
    polygon(g,metal[0],[[rx,ry-2],[elbow[0],elbow[1]],[ex+side*2,ey-4],
      [ex+side,ey+1],[elbow[0],elbow[1]+3],[rx-side*2,ry+2]]);
    detailLine(g,rx,ry-1,elbow[0],elbow[1],metal[2]);
    detailLine(g,elbow[0],elbow[1],ex,ey-3,metal[1]);
    ridgeEnd(g,ex-side*2,ey-1,side,style,ornament);
  }
  const crown=eave-depth;
  polygon(g,metal[0],[[-ridge,crown],[-ridge+6,crown-3],[-ridge/2,crown-2],[ridge/2,crown-2],
    [ridge-6,crown-3],[ridge,crown],[ridge-6,crown+2],[-ridge+6,crown+2]]);
  detailLine(g,-ridge+7,crown-1,ridge-7,crown-1,metal[2]);
  for(const side of [-1,1]) ridgeEnd(g,side*(ridge-3),crown,side,style,false);
  if(ornament) ridgeCap(g,0,crown,style);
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

function entrancePost(g,x,half,depth,top,style) {
  const {wood,metal}=style;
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

function gateInscription(g,name,y,style) {
  const {metal}=style;
  g.font=gameFont(9);
  g.textAlign='center';
  const width=Math.ceil(g.measureText(name).width/2)+9;
  const edge=[[-width+2,y], [width-2,y],[width,y+2],[width,y+12],
    [width-2,y+14],[-width+2,y+14],[-width,y+12],[-width,y+2]];
  polygon(g,'#2e2d2e',edge);
  pixel(g,-width+1,y+1,width*2-2,12,metal[1]);
  pixel(g,-width+3,y+3,width*2-6,8,style.enamel);
  pixel(g,-width+3,y+3,width*2-6,1,'#75826f');
  pixel(g,-width+3,y+1,width*2-6,1,metal[3]);
  for(const side of [-1,1]) pixel(g,side*(width-2)-1,y+5,2,3,metal[2]);
  g.fillStyle='#fff1cb';
  g.fillText(name,0,y+10);
}

function gatePendant(g,x,y,lantern) {
  g.save();
  g.translate(x,y);
  // The hook, links and ferrule overlap so the suspended ornaments meet the lintel.
  const hook=lantern?-19:-16;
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
    diamond(g,0,11,1.6,2.2,'#eca752');
    for(const dx of [-1,0,1]) pixel(g,dx,13,1,5-Math.abs(dx),dx?'#933623':'#fa9c4f');
  } else {
    jewel(g,0,0,4.6,9.3,'#78ffdc');
    mirrored(g,()=>scroll(g,1,-5,.41));
    pixel(g,-1,10,2,6,'#593d33');
    pixel(g,-1,10,1,6,'#d6a56a');
    jewel(g,0,18,1.3,2.7,'#95f9cd');
  }
  g.restore();
}

function gateGallery(g,y,style) {
  // Inset a backlit lattice between the shadow of the upper eave and the sill.
  const {wood,metal}=style;
  polygon(g,wood[0],[[-50,y+12],[-44,y-17],[44,y-17],[50,y+12]]);
  rail(g,y-12,-47,47,wood,metal);
  const amber=g.createLinearGradient(0,y-6,0,y+7);
  amber.addColorStop(0,'#752e21');
  amber.addColorStop(.55,'#ffc371');
  amber.addColorStop(1,'#c75734');
  mirrored(g,()=>{
    pixel(g,9,y-5,31,11,amber);
    for(let i=0;i<6;i++){
      const x=10+i*5;
      outline(g,[[x,y-5],[x+2.5,y-2],[x,y+1],[x+2.5,y+4],[x+5,y+1],[x+2.5,y-2],[x+5,y-5]],
        '#692d22',.8,false);
    }
    for(const x of [9,20,30,40]) {
      pixel(g,x-1,y-6,3,14,wood[0]);
      pixel(g,x-1,y-5,1,11,wood[3]);
      pixel(g,x-1,y+5,3,1,metal[2]);
    }
    pixel(g,7,y+7,37,2,wood[1]);
    pixel(g,7,y+7,37,1,metal[1]);
    scroll(g,4,y+4,.49);
  });
  jewel(g,0,y,5.6,7.2,'#88ffdd');
}

function gateCrest(g) {
  g.save();
  g.translate(0,-193);
  for(const [r,c,w] of [[12,'#372934',2.2],[12,'#e3b96d',1],[10,'#9d784f',.65]])
    arc(g,0,0,r,r,0,Math.PI*2,c,w);
  mirrored(g,()=>{
    const leaf=[[2,12],[12,9],[21,-2],[16,7],[12,11],[6,12]];
    polygon(g,'#866047',leaf);
    outline(g,leaf,'#e8be76',1);
    scroll(g,7,9,.6);
    diamond(g,12,0,1.8,2.7,'#f5d68d');
  });
  jewel(g,0,0,5,10,'#71ffdf');
  diamond(g,-.6,-1,1.9,5.4,'#f1fff1');
  stoneCourse(g,0,6,4,2,-12,-9,brass);
  stoneCourse(g,0,9,5,3,-14,-12,basalt);
  g.restore();
}

export function entranceGate(item) {
  const style=styles.jade;
  const w=282,h=220,anchor=9;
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
    entrancePost(ground,0,14,18,y+5,style);
    ground.restore();
    polygon(ground,'#2b2324',[[rear-11,y-15],[rear+11,y-15],[x+13,y+7],[x-13,y+7]]);
    detailLine(ground,rear-10,y-14,x-12,y+5,'#b78950',2);
    polygon(ground,'#213636',[[rear-14,-24],[rear+14,-24],[x+18,1],[x-18,1]]);
    polygon(ground,'#697d70',[[rear-14,-25],[rear+14,-25],[x+18,-5],[x-18,-5]]);
    wash(ground,x,-2,31,11,'#0a2022b0');
    entrancePost(ground,x,footing.rx,26,y,style);
    polygon(ground,style.metal[1],beveled(x,-50,6,18,3));
    polygon(ground,style.enamel,beveled(x,-50,5,17,3));
    for(const sign of [-1,1]) {
      const line=[[x,-50+sign*15],[x+3,-50+sign*10],[x,-50+sign*6],[x-3,-50+sign*10]];
      outline(ground,line,style.metal[2],1);
    }
    jewel(ground,x,-50,2.8,5.4,'#89ffdc');
    bracket(g,x,y-11,style,13);
  }
  rail(g,y-4,-span*.41,span*.41,style.wood,style.metal);
  for(const x of [-.32,-.23,-.15,.15,.23,.32]) bracket(g,x*span,y-11,style,6);
  for(const side of [-1,1]) {
    const x=side*74;
    const brace=[[x,y+27],[side*103,y],[side*89,y],[x,y+12]];
    polygon(g,style.wood[1],brace);
    outline(g,brace,style.metal[1]);
    outline(g,[[x,y+16],[side*87,y+5],[side*93,y+5],[side*93,y+8],[side*89,y+8]],style.metal[2],1.3,false);
    gatePendant(g,side*107,y+9,false);
  }
  entranceRoof(g,span,y-9,39,style,true);
  g.save();
  g.translate(0,-19);
  g.scale(1.35,1);
  gateGallery(g,y-38,style);
  entranceRoof(g,120,y-50,30,style,true);
  g.restore();
  gateCrest(g);
  g.save();
  g.translate(0,y);
  g.scale(1.4,1.35);
  gateInscription(g,item.name,0,style);
  g.restore();
  for(const side of [-1,1]) gatePendant(g,side*51,y+20,true);
  const composite=image.getContext('2d');
  composite.drawImage(base,0,0);
  composite.drawImage(upper,0,0);
  return {image,w,h,anchor,entranceLayers:{base,upper}};
}

export function drawMountainGateLight(ctx,{x,y},time,reduced,cover) {
  ctx.save();
  ctx.translate(x,y);
  const t=reduced?0:time;
  const pulse=Math.sin(t*1.7);
  for(const side of [-1,1]) {
    wash(ctx,side*51,-63,28+side*pulse,32,'#ffad484e');
    wash(ctx,side*74,-50,13,17,'#64ffce4f');
    wash(ctx,side*107,-74,23+3*pulse,27,'#5bffdb66');
  }
  wash(ctx,0,-193,36+4*pulse,34,'#55ffce59');
  wash(ctx,0,-193,12,18,'#82ffe373');
  ctx.save();
  ctx.globalAlpha*=1-cover*.9;
  wash(ctx,0,-140,24,21,'#89ffc962');
  ctx.restore();
  if(!reduced) {
    for(let i=0;i<18;i++) {
      const side=i%2?1:-1;
      const age=(t*.26+i*.382)%1;
      const crest=i%3===0;
      const px=side*((crest?9:107)+Math.sin(t+i*4)*6+age*9);
      const py=(crest?-183:-69)-age*36;
      const size=Math.sin(age*Math.PI);
      diamond(ctx,px,py,size,2*size,i%4?'#a6ffe8':'#ffe59f');
    }
  }
  ctx.restore();
}

let lampArt;
// Tile courses fan from a raised ridge. Cut the side planes back to expose the eave.
function lampCanopy(g) {
  const ink='#162b34';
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
      polygon(g,i>=4?'#1c3841':row===1?'#246062':'#347471',tile);
      outline(g,tile,ink,.7);
      outline(g,[tile[0],tile[3]],i<2?'#88a996':'#578479',.55,false);
      if(row===2) diamond(g,...point((i+.5)/6,end),.9,.65,'#ddbc82');
    }
  }
  mirrored(g,()=>{
    outline(g,[[0,-71],[5,-72],[10,-68],[17,-66]],ink,3,false);
    outline(g,[[0,-71],[5,-72],[10,-68],[17,-66]],'#efbd75',1.2,false);
    scroll(g,15,-65,.42);
  });
  jewel(g,0,-73,1.8,3.3,'#67ffdc');
}

function mountainLampArt() {
  return carveStone(48,80,10,923,[[-10,-3],[6,-7],[8,-36]],g=>{
    g.translate(0,-2);
    stoneCourse(g,0,15,13,6,0,5,basalt);
    stoneCourse(g,0,13,11,5,5,9,shale);
    stoneCourse(g,0,10,9,4,9,11,brass);
    stoneCourse(g,0,8,8,3,11,34,basalt);
    polygon(g,'#142d34',beveled(0,-19,4,10,2));
    mirrored(g,()=>{
      outline(g,[[6,-10],[6,-26],[5,-29]],'#86a394',.8,false);
      outline(g,[[0,-11],[3,-16],[3,-21],[0,-26]],'#cd995d',1,false);
    });
    jewel(g,0,-18.5,1.8,3.6,'#67ffe2');
    stoneCourse(g,0,10,9,4,32,35,brass);
    stoneCourse(g,0,13,11,5,35,39,shale);
    stoneCourse(g,0,11,9,4,39,42,basalt);
    polygon(g,'#122e38',beveled(0,-50,10,11,3));
    mirrored(g,side=>{
      pixel(g,8,-60,3,20,'#5a4734');
      pixel(g,8,-60,1,19,side<0?'#ffdc8c':'#c08f54');
      pixel(g,7,-59,1,17,'#539486');
      outline(g,[[3,-41],[9,-45],[9,-53],[5,-58]],'#cfaa63',1.1,false);
      scroll(g,7,-39,.45);
    });
    lampCanopy(g);
  });
}

export function drawMountainLamp(ctx,{x,y},time,reduced) {
  lampArt??=mountainLampArt();
  wash(ctx,x+3,y-1,26,9,'#122530da');
  ctx.drawImage(lampArt,x-24,y-80,48,90);
  const pulse=reduced?0:Math.sin(time*1.65+x);
  ctx.save();
  ctx.translate(x,y-51+pulse*.75);
  wash(ctx,0,0,29+pulse*3,26,'#41ffcd54');
  wash(ctx,0,0,13,15,'#5effe0b0');
  diamond(ctx,0,0,5.7,8.7,'#2ac7b4');
  polygon(ctx,'#8cffdf',[[-5.7,0],[0,-8.7],[0,5]]);
  diamond(ctx,0,0,2.8,6,'#edfff0');
  diamond(ctx,-1,-2,1.7,2.4,'#fffdd3');
  if(!reduced) for(let i=0;i<5;i++) {
    const age=(time*.3+i*.2+x*.03)%1;
    const dx=(i%2?1:-1)*(7+age*8)+Math.sin(age*5+i)*2;
    const r=Math.sin(age*Math.PI);
    diamond(ctx,dx,4-age*27,r,r*1.9,i%3?'#bcffed':'#ffe9b3');
  }
  ctx.restore();
}
