import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {gameFont} from '../../engine/game-font.js';
import {graphics} from '../../engine/graphics.js';
import {arc,beveled,contour,diamond,outline,path,TAU,wash} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {cinders,fire,shine,smoke} from './fire-art.js';

// Each design is 360 wide. Positive depth comes towards the camera, each
// vertical unit lifts the corresponding footprint by one unit on screen.
const {sin,cos,PI}=Math;
const ink='#180f20',umber='#573137',brass='#bf753c',gold='#f1b663',sun='#fff3b5';
const iron=['#302737','#5a4650','#241b2b','#786067','#c39170'];
const gilt=['#995433','#c97a41','#66302b','#dc9852','#ffe69e'];
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const offset=(p,dy)=>p.map(([x,y])=>[x,y+dy]);
function gradient(g,x,y,u,v,...stops){
  const paint=g.createLinearGradient(x,y,u,v);
  stops.forEach((c,i)=>paint.addColorStop(i/(stops.length-1),c));
  return paint;
}
function mirror(g,paint){
  for(const s of [-1,1]){
    g.save();g.scale(s,1);paint(s);g.restore();
  }
}
function goldwork(g,points,w=3){
  line(g,points,ink,w+2.6);
  line(g,points,'#88442e',w+1);
  line(g,offset(points,-w*.23),gold,w*.48);
  line(g,offset(points,-w*.41),sun,.65);
}
function ruby(g,x,y,r,h){
  diamond(g,x,y,r+2,h+2,ink);
  diamond(g,x,y,r+1,h+1,gold);
  diamond(g,x,y,r,h,'#821e22');
  diamond(g,x,y,r*.71,h*.76,'#f65016');
  diamond(g,x-.4,y-1,r*.48,h*.59,'#ffce45');
  diamond(g,x-.6,y-1,r*.24,h*.45,'#fffcc9');
}
function emblem(g,x,y,r){
  g.save();g.translate(x,y);g.scale(r/24,r/24);
  ellipse(g,ink,0,0,24,24);
  for(const [radius,color,width] of [[22,brass,3],[23,sun,.9],[18,gold,1],[13,umber,4]])
    arc(g,0,0,radius,radius,0,TAU,color,width);
  mirror(g,()=>{
    const wing=[[1,16],[13,15],[23,9],[26,4],[36,1],[45,-8],[48,-17],
      [40,-12],[32,-12],[22,-8],[15,-14],[12,-22],[16,-32],[8,-27],[1,-17]];
    polygon(g,gradient(g,0,-26,0,15,gold,'#9b4523','#653032',brass),wing);
    outline(g,wing,ink,2.7);line(g,wing.slice(0,7),gold,1.9);
    line(g,wing.slice(6),sun,1.4);
    goldwork(g,[[13,6],[20,0],[32,-3],[40,-9]],2.4);
    polygon(g,'#ff7a21',[[5,9],[18,-2],[12,-6],[5,-4]]);
    diamond(g,10,-2,4,1.5,sun);
  });
  ruby(g,0,-6,8,20);ruby(g,0,18,5,8);
  g.restore();
}

function block(g,x,y,w,d,h,palette=iron){
  const cut=Math.min(d*.75,w*.36);
  const top=beveled(x,y-h,w,d,cut),bottom=offset(top,h);
  polygon(g,ink,bottom);
  for(const i of [3,4,5]){
    const face=[top[i],top[i+1],bottom[i+1],bottom[i]];
    polygon(g,palette[i===4?0:i===3?2:1],face);outline(g,face,ink,1.2);
    line(g,offset(face.slice(0,2),1.6),'#110c1b93',1.8);
    if(h>8)line(g,offset(face.slice(2),-1.6),palette[1],1);
  }
  polygon(g,palette[3],top);
  outline(g,top,ink,1.2);line(g,top.slice(3,7),palette[4],1.35);
}
function foundation(g){
  block(g,0,-27,176,29,10);
  block(g,0,-37,172,27,8);
  block(g,0,-45,176,30,4,iron);
  line(g,[[-155,-19],[155,-19]],brass,1.8);
  mirror(g,()=>{
    for(let j=0;j<3;j++){
      const x=71+j*31;
      line(g,[[x,-13],[x+3,-17],[x+3,-26]],ink,1.6);
      line(g,[[x,-8],[x,1]],ink,1.4);
      diamond(g,x+13,-5,6,3.7,brass);diamond(g,x+13,-5,3.5,2,ink);
    }
    wash(g,91,-20,68,11,'#0e0918db');
  });
  g.fillStyle=gradient(g,0,-34,0,-19,ink,'#211529a0','#1e131810');
  g.fillRect(-166,-34,332,15);
  for(let i=0;i<4;i++){
    const y=-17+i*10,w=52+i*3;
    block(g,0,y,w,2.5,5);
    line(g,[[-w*.86,y-2],[w*.86,y-2]],'#ffb670',.87);
    for(const u of [-1,1]){
      const x=u*(i%2?22:14);
      line(g,[[x,y-7],[x,y-3],[x,y+2]],ink,1.1);
      line(g,[[x-4,y-6],[x-.5,y-6]],'#f6c584',1);
    }
    for(const s of [-1,1])block(g,s*(w-3),y,6,5.4,10,i===0||i===3?gilt:iron);
  }
}
function brickwork(g,x,y,w,h,seed){
  const rand=randomFrom(seed),tones=['#403142','#332939','#433441','#533f47','#382c3c'];
  g.fillStyle=ink;g.fillRect(x,y,w,h);
  for(let i=0;i<h;i+=11){
    for(let j=i%2?-15:0;j<w;j+=30){
      const u=x+Math.max(0,j),len=Math.min(w,j+30)-Math.max(0,j);
      g.fillStyle=tones[Math.floor(rand()*tones.length)];g.fillRect(u+.3,y+i+.3,len-1,10);
      g.fillStyle='#a8785f92';g.fillRect(u+1,y+i+.7,len-2,.9);
      g.fillStyle='#1e1425a0';g.fillRect(u+1,y+i+9,len-2,1);
      if(rand()<.24)line(g,[[u+5,y+i],[u+9,y+i+5],[u+6,y+i+7],[u+8,y+i+10]],ink,1);
    }
  }
}
function shaft(g,x,bottom,top,r){
  const finish=gradient(g,x-r,0,x+r,0,'#201423','#883328','#c5552b','#883024','#561d24','#321522','#b04623');
  g.fillStyle=ink;g.fillRect(x-r-1,top-1,2*r+2,bottom-top+1);
  g.fillStyle=finish;g.fillRect(x-r,top,2*r,bottom-top);
  g.fillStyle='#f5ae6c4c';g.fillRect(x-r*.55,top,r*.15,bottom-top);
  for(const y of [bottom-9,top+11]){
    const lip=gradient(g,x-r,0,x+r,0,'#763730','#db8037','#f9c579','#9f512f','#5f2427','#b16033');
    // Raised bands follow the same curvature as the drum they bind.
    for(const [dy,h,c] of [[6,7,ink],[4,9,lip],[-5,1.6,sun],[2,1.2,brass]]){
      arc(g,x,y+dy-h*.5,r+1.1,r*.21,0,PI,c,h);
    }
    ruby(g,x,y,2.5,3.6);
  }
  g.fillStyle=gradient(g,0,top,0,bottom,'#160d20cc','#180d1514','#380e1933');
  g.fillRect(x-r,top,2*r,bottom-top);
}
function bracket(g,x,y,w){
  for(let j=0;j<3;j++){
    const half=w*(.64+.18*j);
    block(g,x,y-j*7,half,4,6,j===1?gilt:iron);
    for(let i=-1;i<=1;i++)diamond(g,x+half*.56*i,y-j*7,2,1.8,j===1?ink:gold);
  }
}

// Vertical seams follow the roof pitch. Horizontal overlaps fan out towards
// the viewer and the corner lift propagates through every course of tiles.
function roof(g,half,y,h,seed,smoked=false){
  const rand=randomFrom(seed),span=half*.54,cols=Math.round(half/3.7),rows=Math.ceil(h/10);
  const lift=Math.min(32,half*.19);
  const at=(u,v)=>[u*(span+(half-span)*v),y-h+h*v**.78-(4+lift*v)*u**6];
  const edge=v=>Array.from({length:cols+1},(_,i)=>at(i*2/cols-1,v));
  const rim=edge(1),soffit=rim.map(([x,b])=>[x*.93,b+14]);
  polygon(g,'#251324',[...rim,...soffit.toReversed()]);
  goldwork(g,soffit,3.2);
  for(const [x,b] of soffit){
    g.fillStyle='#853028';g.fillRect(x-2,b-10,4,7);
    g.fillStyle='#f49d44';g.fillRect(x-1.5,b-5,3,1.5);
  }
  const tiles=smoked?['#180f20','#261425','#36202f','#4d2937','#682834','#ae4930','#ff9345']:
    ['#341521','#53202a','#772328','#962b22','#bc3c21','#d95828','#ff9345'];
  for(let i=0;i<cols;i++){
    const u=i*2/cols-1,du=2/cols;
    const tone=(rand()>.57?1:0)-(Math.abs(u)>.72?1:0);
    for(let j=0;j<rows;j++){
      const v=j/rows,b=(j+1)/rows;
      const quad=[at(u,v),at(u+du,v),at(u+du,b),at(u,b)];
      const shade=1+Math.floor(3.2*sin((j+.22)/rows*PI))+tone;
      polygon(g,tiles[shade],quad);
      line(g,quad.slice(2),'#37182a',1.5);
      line(g,[at(u+.14*du,b-.03),at(u+.8*du,b-.03)],tiles[shade+1],.95);
      if(rand()<.28)line(g,[at(u+.32*du,v+.02),at(u+.28*du,b-.04)],'#ffdd8c66',.9);
    }
    const rib=Array.from({length:rows+1},(_,j)=>at(u,j/rows));
    line(g,rib,ink,2.4);line(g,rib.map(([x,b])=>[x-.95,b]),smoked?'#bd6550':'#ec7938',1.2);
    const [x,b]=rib.at(-1);
    ellipse(g,ink,x,b+1,3.4,3.4);ellipse(g,'#8b3326',x,b+1,2.5,2.5);
    arc(g,x,b+1,2.65,2.3,PI,TAU,'#f39845',1.4);
    diamond(g,x,b+1,1,.85,gold);
  }
  goldwork(g,edge(0),6);
  mirror(g,()=>{
    const strip=u=>Array.from({length:19},(_,i)=>at(u,i/18));
    polygon(g,gradient(g,half*.5,0,half,0,'#18142728','#170c2180'),[...strip(1),...strip(.69).reverse()]);
    for(const u of [1,.69]){
      const hip=strip(u);
      goldwork(g,hip,u===1?5:3.5);
      const [x,b]=hip.at(-1);
      if(u===1){
        g.save();g.translate(x,b);g.scale(lift/31,lift/31);
        // Swept horn and flame return along the lip of the eave.
        const horn=[[-35,11],[-16,7],[-3,-2],[3,-14],[1,-24],[9,-17],[10,-7],[6,3],[-3,9],[-23,13]];
        polygon(g,'#984326',horn);outline(g,horn,ink,3);
        line(g,horn.slice(0,5),sun,1.8);line(g,horn.slice(4),gold,1.7);
        line(g,[[-26,10],[-15,10],[-7,7],[1,1],[4,-10]],ink,2.8);
        line(g,[[-20,10],[-9,7],[0,0]],gold,1.2);
        ruby(g,1,0,3,5);g.restore();
      }else ruby(g,x,b,3,4);
    }
    // A short run of bronze ridge caps locks the hip to the upper beam.
    for(let i=1;i<=4;i++){
      const v=i*.166,[x,b]=at(.69,v);
      ellipse(g,ink,x,b,3.5,2.7);
      ellipse(g,brass,x,b,2.6,1.88);
      arc(g,x,b,2.6,1.88,PI,TAU,sun,1);
    }
    goldwork(g,[[span-15,y-h],[span,y-h-5],[span+6,y-h-10],[span+5,y-h-15],
      [span+1,y-h-17],[span-2,y-h-13]],3.8);
  });
}
function loft(g,y,w){
  const glass=gradient(g,0,y-23,0,y,'#231327','#be3213','#ffba3f');
  g.fillStyle=ink;g.fillRect(-w,y-28,w*2,32);
  for(let x=-w+3;x<w-7;x+=10){
    g.fillStyle=glass;g.fillRect(x,y-23,7,20);
    line(g,[[x,y-18],[x+7,y-12],[x,y-6]],'#813426',1);
  }
  goldwork(g,[[-w-1,y],[w+1,y]],3.5);
}


// The two rear columns are set back by 42 in plan. They are visible at
// the sides of the opening, never cutting across the player or the seal.
function gate(g,sealed){
  const r=360*.28;
  mirror(g,()=>{
    block(g,r-4,-28,28,13,25);
    shaft(g,r-4,-41,-203,18);
    const brace=[[0,-171],[87,-177],[83,-100],[60,-120],[56,-133],[31,-151],[0,-153]];
    polygon(g,'#3e1721',brace);outline(g,brace,ink,2);
    goldwork(g,[[1,-152],[19,-153],[35,-149],[51,-140],[61,-124],[66,-117],[75,-118]],3.6);
    goldwork(g,[[23,-162],[41,-151],[54,-149],[60,-154],[57,-160],[51,-158],[54,-154]],2.9);
    goldwork(g,[[64,-133],[59,-140],[65,-150],[70,-145]],2.7);
    const tie=[[18,-158],[28,-161],[45,-156],[54,-158],[62,-155],[72,-171]];
    line(g,tie,'#3a1621',6);line(g,tie,brass,2);
    line(g,[[65,-134],[69,-130],[67,-126],[64,-127]],gold,1.8);
    ruby(g,43,-156,2,4);
    block(g,r,-9,37,24,9);
    block(g,r,-18,35,23,5,gilt);
    block(g,r,-23,31,20,22);
    block(g,r,-45,33,20,6,gilt);
    block(g,r,-51,28,18,6);
    block(g,r,-57,24,16,7,gilt);
    ellipse(g,'#150d1ac7',r,-59,23,12);
    shaft(g,r,-46,-183,21);
    for(const dx of [-1,1]){
      const x=r+dx*18;
      line(g,[[x,-64],[x,-160]],ink,2.6);
      line(g,[[x,-64],[x,-160]],brass,1.3);
    }
    const shield=[[r-13,-155],[r+13,-155],[r+13,-84],[r,-64],[r-13,-84]];
    polygon(g,sealed?'#261725':'#4b1721',shield);
    outline(g,shield,ink,3);outline(g,shield,brass,1.25);
    for(const d of [-1,1]){
      goldwork(g,[[r,-136],[r+d*9,-129],[r+d*6,-118],[r+d*9,-105],[r,-90]],1.7);
      goldwork(g,[[r,-74],[r+d*8,-89],[r+d*3,-92]],1.65);
    }
    ruby(g,r,-113,4,13);ruby(g,r,-145,3,6);
    line(g,[[r-18,-5],[r-12,-14],[r-7,-14]],brass);
    line(g,[[r+18,-5],[r+12,-14],[r+7,-14]],brass);
    ruby(g,r,-14,5,6);
    g.fillStyle=gradient(g,0,-163,0,-111,ink,'#11081700');
    g.fillRect(r-21,-163,42,52);
    bracket(g,r,-154,33);
  });
  block(g,0,-184,143,12,19);
  block(g,0,-203,147,14,5,gilt);
  block(g,0,-208,151,13,7);
  mirror(g,()=>{
    polygon(g,'#742326',[[109,-183],[140,-214],[158,-216],[160,-203],[140,-196],[126,-179]]);
    goldwork(g,[[125,-178],[144,-202],[157,-202],[161,-206],[159,-210],[155,-208]],4);
    goldwork(g,[[139,-206],[150,-212],[150,-201]],2.7);
    for(let i=0;i<3;i++){
      const x=50+i*19;
      goldwork(g,[[x-8,-182],[x,-188],[x+8,-182],[x,-176],[x-8,-182]],1.9);
      diamond(g,x,-182,3,2.5,gold);
    }
    for(const x of [115,78,41])bracket(g,x,-190,16);
  });
  g.fillStyle=gradient(g,0,-211,0,-180,ink,'#20122000');
  g.fillRect(-137,-211,274,31);
  roof(g,169,-213,56,264,sealed);
  loft(g,-253,100);
  mirror(g,()=>{
    shaft(g,101,-249,-286,7);
    bracket(g,100,-270,16);
  });
  roof(g,131,-288,52,365,sealed);
  if(sealed){
    mirror(g,()=>{
      const horns=[[15,-337],[38,-353],[43,-364],[44,-384],[51,-370],[54,-350],[46,-335],[16,-325]];
      polygon(g,gradient(g,0,-380,0,-329,gold,umber,ink),horns);outline(g,horns,ink,3.5);
      line(g,horns.slice(0,4),sun,2.4);line(g,horns.slice(3),brass,2);
      ruby(g,42,-345,4,7);
    });
    emblem(g,0,-347,29);
    emblem(g,0,-190,24);
  }else{
    emblem(g,0,-346,21);
    ellipse(g,ink,0,-188,23,23);
    arc(g,0,-188,21,21,0,TAU,gold,2);
    arc(g,0,-188,17,17,0,TAU,brass,1);
    for(let i=0;i<8;i++){
      const a=i*TAU/8;
      diamond(g,21*cos(a),-188+21*sin(a),2,2,sun);
    }
    ruby(g,0,-188,9,14);
  }
}
const lamp=smallSprite(56,4,110,g=>{
  chain(g,0,0,0,18,0,3);
  for(const y of [4,15])ruby(g,0,y,2,3);
  const light=g.createRadialGradient(-3,48,1,0,51,24);
  for(const [k,c] of [[0,'#fffba4'],[.44,'#ff9d1d'],[.7,'#dd3822'],[1,'#581624']])light.addColorStop(k,c);
  ellipse(g,ink,0,49,20,26);ellipse(g,light,0,49,18,24);
  for(const r of [6,14]){
    arc(g,0,49,r,24,0,TAU,'#9b301a9e',1.3);
    arc(g,-1,49,r,24,PI*.5,PI*1.5,'#ffb34180',1);
  }
  mirror(g,()=>{
    for(const x of [9,16]){
      const rib=[[x*.49,26],[x,38],[x*1.12,51],[x,62],[x*.48,73]];
      line(g,rib,'#6f21267f',1.8);
      line(g,rib,'#ffc4558a',.83);
    }
  });
  for(const y of [25,73]){
    block(g,0,y,12,4,5,gilt);
    arc(g,0,y-5,10,3.2,0,PI,sun,1.1);
    for(const x of [-6,0,6])diamond(g,x,y+1,2.2,1.4,ink);
  }
  ruby(g,0,49,3,8);
  ruby(g,0,78,2,3);
},{density:2});
const fringe=smallSprite(22,3,41,g=>{
  line(g,[[0,0],[0,16]],ink,3.3);
  line(g,[[0,0],[0,16]],gold,1.5);
  for(let j=-2;j<=2;j++){
    const x=j*2.6,y=35-Math.abs(j)*2;
    line(g,[[0,12],[x*.7,22],[x,y]],'#59132a',3.2);
    line(g,[[0,12],[x*.7,22],[x,y-1]],j%2?'#ca3021':'#f37524',1.65);
  }
  ruby(g,0,11,2,4);
},{density:2});
// Short chains join the arched lintel. The name stays on the building
// while the wheel drops away and the passage underneath opens.
const nameplate=smallSprite(134,34,19,g=>{
  mirror(g,()=>{
    line(g,[[38,-26],[38,-9]],ink,4);
    line(g,[[38,-26],[38,-9]],brass,2);
    for(const y of [-23,-17,-11])diamond(g,38,y,2.2,3,gold);
  });
  const face=beveled(0,0,55,12,5);
  polygon(g,ink,offset(face,3));outline(g,offset(face,2),ink,2.4);
  polygon(g,gradient(g,0,-12,0,12,'#653137','#301728','#210f1e'),face);
  outline(g,face,brass,2.6);
  outline(g,beveled(0,0,53,10,4),gold,.94);
  line(g,[[-48,-12],[48,-12]],sun,1);
  for(const x of [-54,54])ruby(g,x,0,3.2,5.6);
},{density:3});

// The bronze on each jamb is keyed to its own guardian. Keep this pass
// inside the roof sprite so it fades with the masonry above a passing hero.
function awakenedArch(g,t,ritual){
  const {age,open,west,east,awaken}=ritual;
  const lit=graphics.light;
  nameplate(g,0,-131);
  g.save();
  g.font=gameFont(13);g.textAlign='center';
  g.fillStyle=ink;
  const label=open?'Ma Viên Điện':'Ấn Ma Viên';
  g.fillText(label,0,-125,94);
  g.fillStyle=open?sun:'#ffd78d';
  g.fillText(label,0,-126,94);
  g.restore();
  g.save();
  if(lit)g.globalCompositeOperation='lighter';
  mirror(g,s=>{
    const u=100.8,guard=s<0?west:east;
    if(!guard&&!awaken)return;
    const heat=guard*(open?.3:.83)+awaken*.66;
    g.globalAlpha=Math.min(.97,heat);
    const shade=open?'#ffca79':'#ff8338';
    for(const side of [-1,1]){
      const path=[[u,-136],[u+side*9,-129],[u+side*6,-118],[u+side*9,-105],[u,-90]];
      line(g,path,shade,1.26);
      line(g,[[u,-74],[u+side*8,-89],[u+side*3,-92]],shade,1.15);
    }
    for(const h of [-14,-113,-145]){
      diamond(g,u,h,3.1,h===-113?10:5,'#ffdb72');
      shine(g,u,h,23,30,.54);
    }
    if(age>200&&age<970&&lit){
      const f=(age-200)/770;
      const x=Math.min(1,(1-f)*2.75)*u,y=-14-171*Math.min(1,f*1.57);
      g.globalAlpha=sin(f*PI);
      shine(g,x,y,48,62,1);
      diamond(g,x,y,3,8,'#fff8b2');
    }
  });
  if(open){
    const f=Number.isFinite(age)?Math.min(1,Math.max(0,(age-700)/700)):1;
    g.globalAlpha=.46*f;
    arc(g,0,-190,17,17,0,TAU,'#ffe08c',1.7);
    shine(g,0,-190,73,62,.6+awaken);
    shine(g,0,-345,72,82,.62+awaken);
    if(awaken&&lit){
      g.globalAlpha=awaken;
      for(let i=0;i<12;i++){
        const a=i*TAU/12+t*.16;
        const r=23+age*.031;
        diamond(g,r*cos(a),-345+r*sin(a),1.2,3.6,'#fff0b6');
      }
    }
  }
  g.restore();
}
function gateLight(g,t,reduced,sealed){
  mirror(g,s=>{
    const pulse=.78+.15*sin(t*2+s);
    shine(g,101,-110,37,68,pulse*.67);
    shine(g,56,-262,83,22,pulse*.52);
    g.save();g.translate(150,-203);
    const motion=reduced?0:.053*sin(t*1.48+s)+.021*cos(t*2.17);
    g.rotate(motion);
    lamp(g,0,0);
    shine(g,0,49,86,96,pulse);
    g.translate(0,79);
    if(!reduced)g.rotate(.091*sin(t*1.48+s-.79)+.057*cos(t*2.17-1.12));
    fringe(g,0,0);
    g.restore();
    ellipse(g,ink,150,-204,5,4.4);
    arc(g,150,-204,3.6,2.8,0,TAU,brass,1.8);
    shine(g,102,-4,64,25,pulse*.4);
  });
  shine(g,0,-190,72,58,.75);
  shine(g,0,-345,84,102,.67);
  if(sealed)cinders(g,0,-353,t,.76,reduced);
}

function grate(g,x,y,w,h){
  const aperture=beveled(x,y,w,h,Math.min(h*.45,w*.45));
  polygon(g,ink,aperture);outline(g,aperture,ink,10);outline(g,aperture,brass,4.4);
  outline(g,offset(aperture,-1.6),gold,1.2);
}
function bars(g,x,y,w,h,n){
  g.save();path(g,beveled(x,y,w,h,Math.min(.45*w,.45*h)));g.clip();
  for(let i=1;i<n;i++){
    const u=x-w+i*2*w/n;
    g.fillStyle=gradient(g,u-3,0,u+3,0,ink,'#916254','#4c3440',ink);
    g.fillRect(u-3,y-h,6,2*h);
    g.fillStyle='#fb70368f';g.fillRect(u+1.3,y-h,1,2*h);
  }
  for(const v of [-.47,.45]){
    const b=y+v*h;
    g.fillStyle=ink;g.fillRect(x-w,b-4,w*2,8);
    g.fillStyle='#49313f';g.fillRect(x-w,b-2.8,w*2,4.7);
    line(g,[[x-w,b-2],[x+w,b-2]],'#b46f4b',1.3);
    for(let i=1;i<n;i++)diamond(g,x-w+i*2*w/n,b,1.7,1.6,gold);
  }
  g.restore();
}
function chain(g,x1,y1,x2,y2,sag,n){
  const link=i=>[x1+(x2-x1)*i,y1+(y2-y1)*i+sag*4*i*(1-i)];
  for(let i=0;i<n;i++){
    const [x,y]=link(i/n),[u,v]=link((i+1)/n);
    g.save();g.translate((x+u)*.5,(y+v)*.5);g.rotate(Math.atan2(v-y,u-x));
    const r=Math.hypot(u-x,v-y)*.5+1.4,d=i%2?1.45:3.4;
    arc(g,0,.8,r,d,0,TAU,ink,5.2);
    arc(g,0,0,r,d,0,TAU,'#79504a',3.5);
    arc(g,0,0,r,d,.06,PI,'#412631',1.8);
    arc(g,0,0,r,d,PI,TAU,'#e69a60',1.2);
    arc(g,0,-.52,r,d,3.3,4.45,sun,.8);
    g.restore();
  }
}
// A torn pennant hangs behind the retaining chain. Its head is pegged
// into the lintel and only its unbraced trailing edge can lift.
const pennant=smallSprite(54,7,106,g=>{
  const banner=[[-19,0],[19,0],[17,81],[12,75],[5,94],[-1,86],[-11,95],[-10,79],[-16,85]];
  polygon(g,gradient(g,-19,0,19,0,'#5d1527','#bb3722','#672126','#481529','#b2291f'),banner);
  outline(g,banner,ink,2.7);
  line(g,[[-15,3],[-13,70],[-2,79],[14,72],[15,3]],brass,1.4);
  for(const x of [-9,8]){
    polygon(g,'#340e22ac',[[x,4],[x+4,68],[x,79]]);
    line(g,[[x,5],[x-1,64]],'#ff90504d',1.4);
  }
  emblem(g,0,47,9);
  ruby(g,0,29,2,6);
  ruby(g,0,63,2,5);
},{density:2});
function jail(g){
  foundation(g);
  brickwork(g,-155,-200,310,165,43);
  brickwork(g,-83,-182,166,154,6302);
  const shadow=gradient(g,0,-212,0,-88,'#130f21ee','#18091612');
  g.fillStyle=shadow;g.fillRect(-155,-201,310,130);
  mirror(g,()=>{
    shaft(g,93,-32,-175,10);
    block(g,111,-18,15,10,152);
    block(g,111,-170,20,12,6,gilt);
    block(g,111,-176,23,12,8);
    block(g,151,-36,27,14,102);
    brickwork(g,132,-126,38,106,23);
    block(g,151,-138,29,16,7,gilt);
    block(g,151,-145,30,17,9);
    block(g,151,-154,21,11,14);
    for(const x of [140,162]){
      block(g,x,-168,8,8,18);
      block(g,x,-183,9,8,3,gilt);
      block(g,x,-186,10,8,4);
      diamond(g,x,-175,3.7,5,brass);
    }
    block(g,151,-12,29,11,10);
    block(g,151,-22,28,10,5,gilt);
    block(g,151,-27,23,10,15);
    line(g,[[136,-28],[166,-28]],brass,1.5);
    block(g,151,-42,26,10,5);
    for(const x of [136,166]){
      line(g,[[x,-121],[x,-41]],ink,5.5);
      line(g,[[x-.5,-121],[x-.5,-41]],'#96624e',1.5);
    }
    ruby(g,151,-113,7,16);
    for(const y of [-139,-70]){
      g.fillStyle='#bd6345';g.fillRect(128,y,47,2);
    }
    bracket(g,109,-185,30);
    for(const x of [18,48,77])bracket(g,x,-179,15);
    wash(g,96,-108,37,68,'#0c0918c9');
  });
  wash(g,0,-162,134,60,'#1b0b1adc');
  block(g,0,-170,73,7,8,gilt);
  block(g,0,-178,83,8,7);
  roof(g,167,-201,59,813,true);
  loft(g,-247,78);
  roof(g,111,-273,41,576,true);
  emblem(g,0,-316,18);
  emblem(g,0,-194,22);
  grate(g,0,-91,61,63);
  g.save();path(g,beveled(0,-91,61,63,27));g.clip();
  g.fillStyle=gradient(g,0,-138,0,-26,ink,'#431320','#bd2f13','#ffc84c');
  g.fillRect(-61,-154,122,126);
  for(let j=-4;j<=4;j++){
    const x=11*j;
    line(g,[[x,-34],[x,-155]],'#0b06159e',4.3);
    line(g,[[x+2,-34],[x+2,-155]],'#ff522550',.9);
  }
  g.restore();
}
const prisonDoor=smallSprite(366,183,8,g=>{
  bars(g,0,-91,61,63,10);
  mirror(g,()=>{
    goldwork(g,[[73,-150],[123,-150]],3.4);
    for(const x of [80,99,116])block(g,x,-146,3,2,9,gilt);
    ruby(g,123,-150,2,3);
    line(g,[[53,-154],[82,-97],[111,-67],[148,-56]],'#11091ac4',6);
    chain(g,54,-156,150,-61,32,16);
    for(const [x,y] of [[54,-156],[150,-61]]){
      ellipse(g,ink,x,y,11,11);arc(g,x,y,8,8,0,TAU,gold,2.7);
      ruby(g,x,y,4,5);
    }
    block(g,151,-80,14,7,7,gilt);
  });
},{density:2});
function jailLight(g,t,reduced){
  g.save();path(g,beveled(0,-91,61,63,27));g.clip();
  for(const s of [-1,1,0])fire(g,s*30,-31,t+(s+1)*.61,s?1.09:1.62,reduced);
  g.restore();
  mirror(g,s=>{
    g.translate(97,-151);
    const sway=reduced?0:s*(.039*sin(2*t+s)+.018*cos(t*4.21+s));
    g.transform(1,0,sway,1-3*sway*sway,0,0);
    pennant(g,0,0);
  });
  prisonDoor(g,0,0);
  shine(g,0,-57,145,94,.64+.07*sin(t*5));
  shine(g,0,-14,117,40,.48);
  for(const s of [-1,1])fire(g,s*151,-87,t+(s+1)*.39,.66,reduced);
}


// The furnace is turned around one vertical axis. All rings, ribs, vents
// and the recessed firebox share a curved profile and a front light.
function bronze(g,r){
  return gradient(g,-r,0,r,0,'#3a1e29','#9c492a','#ffe799','#db8b38','#914424','#542229','#c1793a');
}
function ring(g,y,r,d,h){
  const rim=bronze(g,r);
  ellipse(g,ink,0,y,r+1.5,d+2);
  ellipse(g,rim,0,y,r,d);
  g.fillStyle=rim;g.fillRect(-r,y-h,r*2,h);
  ellipse(g,ink,0,y-h,r+1,d+1);
  ellipse(g,'#bd7442',0,y-h,r,d);
  arc(g,0,y-h,r,d,0,PI,sun,1.7);
  arc(g,0,y,r,d,0,PI,'#693120',1.8);
}
function forge(g){
  for(const i of [0,-1,1]){
    g.save();g.translate(i*92,i?0:-18);
    if(i)g.scale(i,1);
    ellipse(g,'#100918c9',0,-8,32,15);
    block(g,0,-10,27,12,9);
    block(g,0,-19,24,11,5,gilt);
    const leg=[[-18,-21],[-7,-42],[-17,-78],[16,-82],[14,-56],[22,-22]];
    polygon(g,bronze(g,21),leg);outline(g,leg,ink,3);
    goldwork(g,[[-8,-25],[1,-48],[-4,-67]],3);
    ring(g,-26,22,7,6);
    ruby(g,1,-37,6,11);
    g.restore();
  }
  ring(g,-71,104,27,14);
  const skin=g.createRadialGradient(-68,-221,7,-15,-189,158);
  for(const [amount,c] of [[0,'#da9455'],[.24,'#8d5242'],[.49,'#4e3244'],[.79,'#24172b'],[.94,'#5f3235'],[1,'#af5d38']])skin.addColorStop(amount,c);
  const shell=[[0,-296],[71,-288],[113,-253],[137,-219],[146,-171],[135,-115],
    [109,-80],[67,-60],[0,-54]];
  contour(g,[...shell,...shell.slice(1,-1).reverse().map(([x,y])=>[-x,y])],true);
  g.strokeStyle=ink;g.lineWidth=8;g.stroke();g.fillStyle=skin;g.fill();
  g.strokeStyle='#c88754';g.lineWidth=2.1;g.stroke();
  // Geometric flutes splay from the neck and roll underneath the belly.
  // Space them in angular coordinates, so that side ribs foreshorten.
  for(let j=0;j<18;j++){
    const a=j*PI/18,b=(j+1)*PI/18,m=.5*(a+b);
    const shoulder=t=>[80*cos(t),-287+26*sin(t)];
    const lip=t=>[115*cos(t),-245+35*sin(t)];
    const tip=[100*cos(m),-263+29*sin(m)];
    polygon(g,j%2?'#c4803b':'#914d32',[shoulder(a),shoulder(b),tip]);
    const petal=[shoulder(a),[102*cos(a),-267+30*sin(a)],lip(a),tip,shoulder(b)];
    line(g,petal,ink,3.5);line(g,petal,gold,1.6);
    const foot=[106*cos(m),-86+25*sin(m)];
    const curl=[[117*cos(a),-110+35*sin(a)],foot,[117*cos(b),-110+35*sin(b)]];
    line(g,curl,brass,2.5);diamond(g,...foot,2.3,2.4,gold);
  }
  for(const [r,y,d] of [[116,-245,35],[84,-286,26],[120,-111,35]]){
    arc(g,0,y,r,d,0,PI,ink,11);
    arc(g,0,y,r,d,0,PI,bronze(g,r),7);
    arc(g,0,y-2,r,d,0,PI,sun,1.6);
  }
  arc(g,0,-175,142,47,0,PI,ink,13);
  arc(g,0,-176,142,47,0,PI,'#a55e3b',9);
  arc(g,0,-180,142,47,0,PI,'#f9af66',2);
  for(let j=0;j<18;j++){
    const a=(j+.5)*PI/18;
    ellipse(g,ink,142*cos(a),-175+47*sin(a),2.9,2.9);
    ellipse(g,gold,142*cos(a),-176+47*sin(a),1.8,1.8);
  }
  arc(g,0,-100,121,39,0,PI,ink,10);
  arc(g,0,-101,120,39,0,PI,brass,6);
  arc(g,0,-103,120,39,0,PI,gold,1.7);
  mirror(g,()=>{
    for(const y of [-202,-104]){
      g.save();g.translate(89,y);g.rotate(-.43);
      ellipse(g,ink,0,1,23,20);
      ellipse(g,'#59303a',0,0,21,18);
      arc(g,0,0,21,18,0,TAU,brass,2.2);
      goldwork(g,[[-21,9],[-13,-3],[-4,2],[3,-7],[10,-9],[13,-1],[10,3],[5,2]],4.4);
      goldwork(g,[[-5,14],[4,10],[10,10],[20,-5]],3.2);g.restore();
    }
    goldwork(g,[[91,-266],[111,-251],[129,-224],[138,-207]],3.4);
    line(g,[[96,-257],[112,-239],[121,-219]],sun,1.5);
    for(const [r,w,c] of [[30,16,ink],[30,12,brass],[32,3,gold],[26,3,'#6b2c2c']])
      arc(g,144,-168,r*.78,r*1.3,0,TAU,c,w);
    const claw=[[119,-195],[103,-210],[115,-226],[126,-229],[119,-251],[140,-233],[153,-225],
      [164,-231],[161,-212],[151,-201],[154,-194],[144,-188],[136,-195],[129,-191]];
    polygon(g,gradient(g,0,-250,0,-190,sun,brass,'#723328',gold),claw);
    outline(g,claw,ink,3.5);
    line(g,claw.slice(2,8),gold,2.4);
    goldwork(g,[[116,-218],[131,-212],[144,-202],[153,-213]],3);
    ruby(g,137,-216,6,12);
    ruby(g,150,-203,3,6);
  });
  for(const [r,w,c] of [[62,17,ink],[62,12,bronze(g,65)],[67,1.7,sun],[57,1.6,gold]])
    arc(g,0,-148,r,r*.94,0,TAU,c,w);
  for(let j=0;j<20;j++){
    const a=j*TAU/20,x=62*cos(a),y=-148+58*sin(a);
    ellipse(g,ink,x,y,2.6,2.6);ellipse(g,gold,x-.4,y-.7,1.8,1.8);
  }
  g.fillStyle=gradient(g,0,-203,0,-91,ink,'#45132a','#a02d13','#ffb52e');
  g.beginPath();g.ellipse(0,-148,56,52,0,0,TAU);g.fill();
  ring(g,-291,84,26,12);
  g.fillStyle=gradient(g,-76,0,76,0,'#571828','#ff6211','#ffdc40','#ed4b1b','#751b23');
  g.fillRect(-74,-319,148,29);
  ellipse(g,g.fillStyle,0,-290,74,21);
  for(let i=-8;i<=8;i++){
    const a=PI*i/16;
    const x=73*sin(a),y=-290+21*cos(a);
    line(g,[[x,y],[x,y-38]],ink,5);
    line(g,[[x-1,y],[x-1,y-38]],brass,1.6);
  }
  ring(g,-320,81,23,11);
  ring(g,-333,76,22,6);
  for(let j=0;j<15;j++){
    const t=j*PI/14;
    diamond(g,77*cos(t),-326+22*sin(t),2,2.3,gold);
  }
  ellipse(g,ink,0,-339,66,18);
  ellipse(g,'#882622',0,-336,59,13);
  ellipse(g,'#ff852b',0,-331,51,8);
  mirror(g,()=>{
    goldwork(g,[[58,-304],[78,-311],[92,-326],[90,-336],[88,-331],[88,-322],[78,-316]],6);
  });
  emblem(g,0,-227,26);
}
const grateLip=smallSprite(150,160,0,g=>{
  g.save();g.beginPath();g.ellipse(0,-148,56,52,0,0,TAU);g.clip();
  for(let x=-42;x<=42;x+=14){
    line(g,[[x,-128],[x,-95]],ink,7);
    line(g,[[x-1,-126],[x-1,-95]],brass,2.8);
  }
  goldwork(g,[[-58,-132],[-36,-128],[0,-126],[36,-128],[58,-132]],6);
  g.restore();ruby(g,0,-88,5,10);
},{density:2});
// Pitch the molten iris in the same plane as the throat. A rear
// vent and a near lip frame the vapour rising out of the cauldron.
function forgeLight(g,t,reduced){
  const wave=.74+.12*sin(t*5.7)+.08*cos(t*9.1);
  g.save();
  g.beginPath();g.ellipse(0,-336,59,13,0,0,TAU);g.clip();
  for(let j=0;j<4;j++){
    const angle=t*(.91+j*.28)+j*1.32,r=11+12*j;
    arc(g,0,-334,r,.21*r,angle,angle+4.23,j%2?'#ffce58':'#ff7c16',2.3);
    ellipse(g,'#fff6b1',cos(angle)*r,-334+sin(angle)*.21*r,3.2,1.4);
  }
  g.restore();
  if(!reduced&&graphics.mist){
    for(let j=0;j<3;j++){
      const f=(t*.32+j/3)%1,h=-340-87*f;
      g.save();g.globalAlpha*=.44*sin(PI*f);
      const a=3.6*f+t*.83;
      arc(g,17*sin(f*3.3),h,34+f*27,9+f*12,a,a+3.7,'#ffbc7385',1.52);
      g.restore();
    }
  }
  smoke(g,0,-335,t,1.13,reduced);
  smoke(g,-36,-332,t+.47,.74,reduced);
  cinders(g,0,-334,t,1.17,reduced);
  shine(g,0,-317,136,86,wave*.83);
  for(const s of [-1,1])shine(g,s*90,-261,64,64,wave*.47);
  g.save();g.beginPath();g.ellipse(0,-148,56,52,0,0,TAU);g.clip();
  for(let i=0;i<3;i++)fire(g,(i-1)*32,-106,t+i*.62,i===1?1.85:1.2,reduced);
  g.restore();
  grateLip(g,0,0);
  shine(g,0,-134,160,128,wave);shine(g,0,-9,185,58,wave*.73);
}


// Clipped tile courses reveal broken rafters and a split outer wall.
// Each half retains a different amount of the original roof.
function ruin(g,fallen){
  const rand=randomFrom(fallen?462:314);
  foundation(g);
  const breakLine=fallen?[[154,-91],[134,-102],[107,-126],[98,-117],[93,-143],[63,-163],[28,-209],[12,-195],[5,-254]]:
    [[153,-126],[111,-160],[92,-184],[83,-163],[74,-194],[67,-222],[52,-219],[44,-254]];
  g.save();
  path(g,[[-163,-264],[-163,-33],[153,-33],...breakLine]);g.clip();
  brickwork(g,-162,-225,322,198,5319);
  for(const x of [-144,-62,59,152])shaft(g,x,-30,-220,10);
  g.fillStyle=gradient(g,0,-209,0,-130,ink,'#110c1b00');
  g.fillRect(-162,-212,318,98);
  for(const x of [-99,101]){
    grate(g,x,-97,22,35);
    g.fillStyle=gradient(g,0,-112,0,-65,'#3a1224','#dc4013','#ffc44c');
    g.fillRect(x-17,-111,34,41);
    bars(g,x,-97,22,35,4);
  }
  for(let x=15;x<145;x+=40)bracket(g,x,-165,18);
  g.restore();
  line(g,breakLine.slice(0,-2),ink,6);
  line(g,offset(breakLine.slice(0,-2),-2),'#a9775c',2.6);
  grate(g,0,-89,45,61);
  g.fillStyle=gradient(g,0,-116,0,-30,ink,'#461323','#ed5218');
  g.fillRect(-37,-120,74,87);
  for(const s of [-1,1]){
    const x=s*41;
    const shutter=[[x,-124],[x-s*23,-137],[x-s*21,-104],[x-s*14,-108],
      [x-s*21,-85],[x-s*11,-91],[x-s*7,-59],[x,-42]];
    polygon(g,gradient(g,x,0,x-s*23,0,ink,'#6f342a','#341f2b'),shutter);
    outline(g,shutter,ink,2.7);line(g,shutter.slice(1),brass);
    line(g,[[x-s*4,-117],[x-s*16,-121]],brass,2);
    line(g,[[x-s*6,-115],[x-s*7,-74]],'#ce6730',1.3);
  }
  chain(g,-26,-135,26,-135,fallen?22:12,8);
  if(fallen)chain(g,-22,-128,-16,-90,3,5);
  for(const x of [-100,-65,-30])bracket(g,x,-164,21);
  for(let i=0;i<4;i++){
    const u=28+rand()*46,v=-163-rand()*37;
    const beam=[[-34,-184-i*19],[u,v-12],[u+11,v-7],[u+3,v-7],[u+6,v],[-34,-176-i*19]];
    polygon(g,'#512831',beam);outline(g,beam,ink,2.1);
    line(g,beam.slice(0,3),'#a7613c',2);
    line(g,beam.slice(2,5),'#ee6d23',1);
  }
  const rafter=[[22,-221],[61,-200],[93,-164],[151,-122],[149,-111],[77,-156],[51,-191]];
  polygon(g,'#4e333c',rafter);outline(g,rafter,ink,3);
  line(g,rafter.slice(0,4),brass,2);
  for(let j=0;j<6;j++){
    const x=77+j*11,y=-172+8*j;
    const shard=[[x,y+8],[x+2,y-6],[x+13,y+2],[x+10,y+14]];
    polygon(g,j%2?'#942c23':'#6e2021',shard);outline(g,shard,ink,1.7);
    line(g,shard.slice(1,3),'#eb7839',1.8);
  }
  g.save();
  const torn=fallen?[[-13,-300],[-14,-241],[10,-215],[-6,-206],[13,-182],[3,-163]]:
    [[52,-300],[22,-246],[38,-224],[31,-210],[53,-194],[66,-162]];
  path(g,[[-198,-300],...torn,[-198,-157]]);g.clip();
  roof(g,172,-188,77,fallen?43:82);g.restore();
  line(g,torn.slice(1,-1),ink,4);
  line(g,offset(torn.slice(1,-1),-1.4),'#a6614a',1.2);
  wash(g,fallen?7:32,-222,74,70,'#170e1c9f');
  if(!fallen)emblem(g,-4,-181,16);
  for(let i=0;i<60;i++){
    const x=(i%2?1:-1)*(70+rand()*105),y=rand()*40-29,r=rand()*12+4;
    const stones=[[x-r,y],[x-r*.68,y-r*.81],[x+r*.52,y-r*.62],[x+r,y],[x+.74*r,y+r*.36],[x-.62*r,y+r*.39]];
    polygon(g,ink,offset(stones,2));polygon(g,iron[i%3],stones);
    polygon(g,iron[3],stones.slice(0,4));line(g,stones.slice(0,3),'#a67a61');
  }
  const post=[[139,-17],[153,-19],[119,-116],[112,-111],[109,-117],[106,-107]];
  polygon(g,'#592735',post);outline(g,post,ink,2.8);
  line(g,post.slice(1,4),'#d37a3a',1.4);
  line(g,[[135,-31],[149,-36]],gold,4);
}
function ruinLight(g,t,reduced,fallen){
  fire(g,9,-36,t,fallen?1.21:.78,reduced);
  shine(g,-101,-88,58,89,.68+.16*sin(3*t));
  shine(g,0,-20,107,35,.39);
  smoke(g,fallen?23:55,-207,t,.81,reduced);
  cinders(g,fallen?26:62,-194,t,.69,reduced);
}

function masonry(width,above,paint){
  return smallSprite(width,above,39,g=>{
    g.lineCap='round';g.lineJoin='round';
    paint(g);
    const rand=randomFrom(147);
    g.globalCompositeOperation='source-atop';
    for(let i=0;i<width*above/12;i++){
      g.fillStyle=i%3?'#0c081833':'#ffd69735';
      g.fillRect((rand()-.5)*width,-rand()*above,.5+1.7*rand(),.4+rand()*.47);
    }
  },{density:2});
}
const portals=[masonry(386,389,g=>gate(g,false)),masonry(386,389,g=>gate(g,true))];
const prison=masonry(384,348,jail);
const kiln=masonry(388,378,forge);
const shells=[masonry(400,298,g=>ruin(g,false)),masonry(400,298,g=>ruin(g,true))];

export function drawArchitecture(g,p,t,reduced,ritual){
  const scale=p.size/360;
  const phase=(reduced?0:t)+p.variant*.49;
  g.save();g.scale(scale,p.kind==='gate'?scale*.93:scale);
  if(graphics.shadows){
    const kiln=p.kind==='forge';
    wash(g,11,-15,kiln?178:212,kiln?55:47,'#0e0819d9');
    if(kiln){
      wash(g,0,-21,151,50,'#130e1bd9');
    }else{
      for(const s of [-1,1]){
        const portal=p.kind==='gate';
        wash(g,s*102,-5,portal?73:123,37,'#100a18da');
        ellipse(g,'#10091868',s*102,-4,portal?43:80,portal?21:15);
      }
    }
  }
  if(p.kind==='gate'){
    const sealed=p.size>320;
    portals[+sealed](g,0,0);
    gateLight(g,phase,reduced,sealed);
    if(sealed&&ritual)awakenedArch(g,phase,ritual);
  }else if(p.kind==='jail'){
    prison(g,0,0);
    jailLight(g,phase,reduced);
    if(ritual?.west===1){
      shine(g,0,-194,57,63,.88);
      for(const s of [-1,1])shine(g,s*54,-156,27,30,.88);
    }
  }else if(p.kind==='forge'){
    kiln(g,0,0);
    forgeLight(g,phase,reduced);
    if(ritual?.east===1){
      shine(g,0,-227,73,58,.93);
      for(const s of [-1,1])shine(g,s*138,-215,42,39,.75);
    }
  }else{
    shells[p.flip?1:0](g,0,0);
    ruinLight(g,phase,reduced,p.flip);
  }
  g.restore();
}
