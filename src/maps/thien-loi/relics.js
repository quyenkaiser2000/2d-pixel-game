import {ellipse,polygon} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {gameFont} from '../../engine/game-font.js';
import {drawStill,fontKey} from '../../engine/art-cache.js';
import {arc,beveled,diamond,outline,TAU,wash} from '../tong-mon/inlay-art.js';
import {jewel,mirrored,stoneCourse,etch,scroll} from '../tong-mon/seal-stone-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';

const ink='#151329',gilt='#dbb574',ivory='#ffefba',ice='#79f5ff',lilac='#c89bff';
const slate=['#394361','#647194','#242337','#657896','#b8ceed'];
const obsidian=['#1f223d','#43476f','#18142f','#343859','#938cb5'];
const bronze=['#9d6741','#d6a35f','#56323d','#daa862','#ffeab1'];
const {sin,cos,PI}=Math;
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

function weapon(g,spear){
  plinth(g,54,26);
  block(g,31,18,29,36,bronze);
  block(g,25,16,36,43,obsidian);
  g.save();g.translate(0,-40);g.rotate(-.17);
  block(g,7,6,0,104,obsidian);
  for(let i=0;i<12;i++)line(g,[[-6,-24-4*i],[6,-19-4*i]],i%3?slate[1]:gilt,2);
  for(const y of [13,18,75,82])block(g,10,9,y,y+4,bronze);
  g.translate(0,-84);
  if(spear){
    mirrored(g,()=>{
      face(g,[[0,1],[19,-26],[10,-35],[0,-86]],slate[2]);
      polygon(g,slate[4],[[0,-3],[17,-27],[9,-32],[0,-85],[4,-32]]);
      line(g,[[2,-6],[10,-26],[5,-32],[0,-73]],ice,1.5);
      claw(g,4,3,1.85);
      scroll(g,12,3,1);
    });
    facets(g,0,-29,5,28,ice);
  }else{
    block(g,44,19,1,44,obsidian);
    block(g,24,22,-4,48);
    mirrored(g,()=>{
      g.save();g.translate(40,0);
      block(g,12,23,-3,47,bronze);
      block(g,9,25,-1,46,obsidian);
      jewel(g,0,-10,4,11,lilac);
      g.restore();
      scroll(g,13,-26,1);
      etch(g,[[6,-4],[14,-1],[27,-7],[27,-22]]);
    });
    jewel(g,0,-13,13,19,lilac);
  }
  jewel(g,0,2,6,10,ice);
  g.restore();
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

const pearl=smallSprite(94,47,47,g=>{
  const glass=g.createRadialGradient(-13,-18,3,0,0,41);
  for(const [f,c] of [[0,'#beeeff'],[.31,'#7f9cf6'],[.62,'#453193'],[.84,'#191b59'],[.96,'#835cd4'],[1,'#beffff']])
    glass.addColorStop(f,c);
  ellipse(g,glass,0,0,41,41);
  arc(g,0,0,40,40,0,TAU,'#cbe7ff',1.5);
  arc(g,0,0,36,36,3.52,4.57,'#eeffffa8',2.5);
  arc(g,0,0,37,37,.52,1.72,'#b69bff',1.7);
  ellipse(g,'#faffffbc',-19,-23,4,3);
  wash(g,3,3,32,32,'#7edfffed');
  const rune=[[4,-31],[-14,4],[-2,3],[-6,30],[15,-7],[2,-5]];
  face(g,rune,'#eaffff','#79eeff',3);
  polygon(g,'#ffffff',rune);
},{density:2});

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

// The trailing and leading halves meet at the same projected diameter.
// The two great circles precess independently; each pearl threads both layers.
function orbit(g,t,i,front){
  const spin=t*(i?-.71:.53)+i*PI,azimuth=(i?-.71:.25)+.44*sin(spin);
  const r=i?64:73,h=r*(.42+.14*cos(spin*1.45));
  const start=front?0:PI;
  g.save();g.rotate(azimuth);
  arc(g,0,0,r,h,start,start+PI,ink,6);
  arc(g,0,0,r,h,start,start+PI,front?gilt:bronze[0],4);
  arc(g,0,-1,r,h,start,start+PI,front?ivory:gilt);
  for(let k=0;k<8;k++){
    const a=spin+k*TAU/8;
    if((sin(a)>=0)!==front)continue;
    const x=r*cos(a),y=h*sin(a);
    if(k%2)diamond(g,x,y,2,2,ivory);
    else{
      jewel(g,x,y,4,5,i?ice:lilac);
      if(front)glow(g,x,y,17,17,.75);
    }
  }
  g.restore();
}

function orb(g,t,reduced,open){
  const y=-119+sin(t*1.44)*5;
  glow(g,0,0,112,52,.48+.1*cos(t*1.44));
  g.translate(0,y);
  glow(g,0,0,148,133,open?.82:.62);
  for(let i=0;i<2;i++)orbit(g,t,i,false);
  pearl(g,0,0);
  if(!reduced && graphics.particles){
    for(let i=0;i<5;i++){
      const a=t*.6+TAU*i/5,points=[];
      for(let j=0;j<=14;j++){
        const f=j/14,r=7+32*f;
        const theta=a+f*.51+.21*sin(j*8+t*6+i*5)*sin(PI*f)+.08*cos(j*16-t*11);
        points.push([cos(theta)*r,sin(theta)*r]);
      }
      line(g,points,'#987dff91',3.4);
      line(g,points,i%2?'#aaf8ff':'#f6dfff',1);
    }
  }
  for(let i=0;i<2;i++)orbit(g,t,i,true);
  if(!reduced)for(let j=0;j<graphics.particles*.16;j++){
    const f=(t*.3+j*.382)%1,a=j*2.4+t;
    const r=48+20*cos(f*PI),x=cos(a)*r,v=96-176*f+sin(a)*13;
    diamond(g,x,v,1.6*sin(PI*f),4*sin(PI*f),j%2?ice:ivory);
  }
}

const designs={
  lamp:[lamp,15,0,-45,47],
  pillar:[pillar,31,0,-131,51],
  hammer:[g=>weapon(g,false),54,-17,-135,43],
  spear:[g=>weapon(g,true),54,-19,-150,44]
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

export function drawRelic(g,p,t,reduced,open){
  if(reduced)t=0;
  g.save();g.translate(p.x,p.y);
  const kind=p.kind;
  if(graphics.shadows){
    const r=kind==='orb'?47:kind==='sign'?12:designs[kind][1];
    g.save();g.scale(r/32,r/32);footprint(g,0,0);g.restore();
  }
  if(kind==='sign'){
    drawStill(g,p,{left:-94,top:-50,width:188,height:62},ctx=>sign(ctx,p.text),fontKey(gameFont(12)));
  }else if(kind==='orb'){
    orb(g,t,reduced,open);
  }else{
    if(p.flip)g.scale(-1,1);
    const [,r,x,y,reach]=designs[kind],pulse=.57+.09*sin(t*2.2+p.x);
    if(kind==='lamp'||kind==='pillar')glow(g,0,0,r*2.8,r*1.25,pulse*.76);
    sprites[kind](g,0,0);
    glow(g,x,y,reach,reach,pulse);
  }
  g.restore();
}
