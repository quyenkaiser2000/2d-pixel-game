import {ellipse,polygon} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {gameFont} from '../../engine/game-font.js';
import {drawStill,fontKey} from '../../engine/art-cache.js';
import {arc,beveled,diamond,outline,TAU,wash} from '../tong-mon/inlay-art.js';
import {jewel,mirrored,stoneCourse,etch,scroll} from '../tong-mon/seal-stone-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {halls,strikeAge} from './hall-circuit.js';

const ink='#151329',gilt='#dbb574',ivory='#ffefba',ice='#79f5ff',lilac='#c89bff';
const slate=['#394361','#647194','#242337','#657896','#b8ceed'];
const obsidian=['#1f223d','#43476f','#18142f','#343859','#938cb5'];
const bronze=['#9d6741','#d6a35f','#56323d','#daa862','#ffeab1'];
const {sin}=Math;
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
function face(g,p,c,edge=ink,w=1.4){
  polygon(g,c,p);outline(g,p,edge,w);
}
function block(g,w,d,z,h,material=slate){
  stoneCourse(g,0,w,d,Math.min(w,d)*.54,z,h,material);
}
function facets(g,x,y,w,h,tone){
  diamond(g,x,y,w+1,h+2,ink);
  diamond(g,x,y,w,h,tone);
  polygon(g,'#4232959e',[[x-w,y],[x,y+h],[x+w,y],[x+1,y+h*.36]]);
  polygon(g,'#defaffbb',[[x-w,y],[x,y-h],[x-1,y+h*.48]]);
  diamond(g,x,y,w*.28,h*.68,'#eeffff');
  line(g,[[x-w,y],[x,y-h],[x+w,y]],'#e4ffff');
}
function plinth(g,r,d){
  block(g,r,d,0,6,obsidian);
  block(g,r-2,d-1,6,9);
  block(g,r-6,d-4,9,22,obsidian);
  block(g,r-4,d-2,21,24,bronze);
  block(g,r-2,d,24,29);
  const y=d*.5-17;
  mirrored(g,()=>{
    const x=r-.54*d-6;
    etch(g,[[2,y],[7,y+3],[x,y+3],[x+3,y],[x,y-3],[x-4,y-3],[x-4,y]]);
  });
  jewel(g,0,y,4,4,lilac);
}

// The prongs have a shadowed outer bevel and a bright inner edge facing the crystal.
function claw(g,x,y,s){
  g.save();g.translate(x,y);g.scale(s,s);
  const p=[[0,1],[3,-6],[12,-12],[14,-19],[12,-25],[19,-21],[18,-13],[14,-6],[5,0]];
  face(g,p,'#855043');
  polygon(g,gilt,[[0,1],[4,-5],[15,-13],[15,-21],[12,-25],[18,-21],[17,-12],[10,-4]]);
  line(g,p.slice(0,5),ivory,1.2);
  line(g,[[4,-2],[15,-10],[17,-18]],'#663946',1);
  g.restore();
}
function pillar(g){
  plinth(g,31,22);
  block(g,20,16,29,35,bronze);
  block(g,17,15,35,97,obsidian);
  mirrored(g,()=>{
    etch(g,[[2,-32],[7,-37],[7,-51],[3,-55],[7,-60],[7,-80],[2,-85]]);
    etch(g,[[10,-32],[14,-38],[14,-77],[10,-83]]);
    line(g,[[13,-47],[13,-68]],ice,1);
  });
  jewel(g,0,-55,6,12,ice);
  block(g,20,16,93,98,bronze);
  block(g,23,18,98,105);
  block(g,25,21,105,109,obsidian);
  block(g,23,19,109,112,bronze);
  ellipse(g,ink,0,-112,18,8);
  arc(g,0,-112,14,6,0,TAU,ice);
  facets(g,0,-131,10,21,lilac);
  mirrored(g,()=>{
    claw(g,3,-106,1.16);
    scroll(g,18,-100,.72);
  });
  jewel(g,0,-103,6,8,ice);
}

function lamp(g){
  block(g,14,10,0,5,obsidian);
  block(g,12,9,5,8);
  block(g,8,7,8,36,obsidian);
  jewel(g,0,-17,3,7,lilac);
  block(g,10,8,31,35,bronze);
  block(g,13,11,35,39);
  block(g,11,9,39,59,['#98ddff','#eee3ff','#6466b8','#efefff','#ffffff']);
  mirrored(g,()=>{
    line(g,[[6,-35],[6,-55]],ink,2);
    line(g,[[7,-36],[7,-56]],gilt);
    face(g,[[0,-68],[10,-59],[22,-62],[15,-54],[0,-52]],obsidian[3]);
    line(g,[[0,-53],[14,-55],[22,-62]],gilt,2);
    line(g,[[1,-66],[7,-57],[12,-56]],'#8798c6');
    scroll(g,15,-55,.48);
  });
  jewel(g,0,-67,3.5,5,ice);
  diamond(g,0,-45,3,8,'#ffffff');
}

function sign(g,text){
  g.font=gameFont(12);
  const w=Math.ceil(g.measureText(text).width*.5)+16;
  block(g,12,9,0,6);
  block(g,6,5,6,34,bronze);
  face(g,beveled(0,-28,w,13,6),obsidian[0],ink,5);
  outline(g,beveled(0,-28,w,13,6),gilt,1.5);
  mirrored(g,()=>jewel(g,w-7,-28,3.4,6,ice));
  g.fillStyle=ivory;g.textAlign='center';g.fillText(text,0,-24);
}

const courtLamps=new Map(halls.map(hall=>[hall,smallSprite(66,99,16,g=>{
  g.lineJoin=g.lineCap='round';
  block(g,18,13,0,5,obsidian);
  block(g,16,12,5,9);
  block(g,13,11,9,12,bronze);
  block(g,10,9,12,35,obsidian);
  mirrored(g,()=>line(g,[[6,-9],[6,-32]],hall.metal,1.4));
  jewel(g,0,-19,4,9,hall.gem);
  block(g,15,14,32,36,bronze);
  block(g,18,14,36,40);
  block(g,16,14,40,43,obsidian);
  block(g,13,13,43,68,[hall.gem,hall.light,'#6567af',ivory,ivory]);
  const lens=g.createLinearGradient(-7,0,7,0);
  lens.addColorStop(0,hall.gem);lens.addColorStop(.45,'#ffffed');lens.addColorStop(1,hall.light);
  g.fillStyle=lens;g.fillRect(-7,-64,14,27);
  mirrored(g,()=>{
    for(const x of [7,13]){
      const off=x===7?0:5;
      line(g,[[x,-37-off],[x,-64-off]],ink,3.1);
      line(g,[[x-1,-37-off],[x-1,-64-off]],gilt,1.1);
    }
    line(g,[[0,-39],[6,-47],[6,-54],[0,-62]],'#694d5d',1);
  });
  diamond(g,0,-51,2,6,ivory);
  block(g,17,13,65,69,bronze);
  mirrored(g,()=>{
    face(g,[[0,-84],[12,-76],[24,-74],[28,-80],[26,-70],[15,-62],[0,-60]],obsidian[0]);
    for(let j=1;j<=5;j++)line(g,[[j*1.3,-83+j],[3.9*j,-64-1.1*j]],slate[4],.9);
    line(g,[[0,-61],[14,-63],[24,-69],[28,-80]],hall.metal,2);
    line(g,[[0,-84],[12,-76],[24,-74]],gilt,1.7);
    jewel(g,23,-72,2,3,hall.gem);
  });
  facets(g,0,-84,5,9,hall.gem);
},{density:2.5})]));

const halo=smallSprite(128,64,64,g=>{
  wash(g,0,0,64,64,'#6754dcb8');
  wash(g,0,0,36,36,'#819dfacc');
  wash(g,0,0,21,21,'#8cf7ffba');
},{density:1});
function glow(g,x,y,w,h,power){
  if(!graphics.light)return;
  g.save();g.translate(x,y);g.scale(w/64,h/64);
  g.globalAlpha*=power;g.globalCompositeOperation='lighter';
  halo(g,0,0);g.restore();
}

const designs={
  lamp:[lamp,15,0,-45,47],
  pillar:[pillar,31,0,-131,51]
};
const sprites={};
for(const [kind,[paint,r]] of Object.entries(designs)){
  sprites[kind]=smallSprite(r*4+12,kind==='lamp'?80:221,19,g=>{
    g.lineJoin='round';g.lineCap='round';paint(g);
  },{density:2.5});
}
const footprint=smallSprite(128,48,48,g=>{
  wash(g,4,0,60,24,'#11132dee');
  ellipse(g,'#0c10286b',5,4,36,11);
},{density:1});

export function drawRelic(g,p,t,reduced,open,hero,age,power=1){
  if(reduced)t=0;
  g.save();g.translate(p.x,p.y);
  const kind=p.kind;
  if(graphics.shadows){
    const r=kind==='sign'?12:designs[kind][1];
    g.save();g.scale(r/32,r/32);footprint(g,0,0);g.restore();
  }
  if(p.hall){
    courtLamps.get(p.hall)(g,0,0);
    if(graphics.light&&power){
      const beat=reduced?0:Math.exp(-Math.abs(strikeAge(p.hall,t)-.8)*7);
      g.globalAlpha*=.57+.09*sin(t*2+p.x)+.31*beat;
      g.globalCompositeOperation='lighter';
      wash(g,0,-51,51,60,p.hall.glow+'b5');
      wash(g,0,-51,22,28,p.hall.light+'87');
      wash(g,0,2,49,19,p.hall.glow+'a0');
    }
  }else if(kind==='sign'){
    drawStill(g,p,{left:-94,top:-50,width:188,height:62},ctx=>sign(ctx,p.text),fontKey(gameFont(12)));
  }else{
    if(p.flip)g.scale(-1,1);
    const [,r,x,y,reach]=designs[kind],pulse=.57+.09*sin(t*2.2+p.x);
    if(kind==='lamp'||kind==='pillar')glow(g,0,0,r*2.8,r*1.25,pulse*.76);
    sprites[kind](g,0,0);
    glow(g,x,y,reach,reach,pulse);
  }
  g.restore();
}
