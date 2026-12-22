import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,beveled,diamond,outline,wash,TAU} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {etch,mirrored,scroll,stoneCourse} from '../tong-mon/seal-stone-art.js';
import {dragon} from '../tong-mon/citadel-portal.js';

const black='#12122b',night='#232344',slate='#414665',edge='#a1bad6';
const bronze='#90563d',gold='#e6b76a',ivory='#fff3cb',ice='#86f3ff',violet='#d8b2ff';
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const down=(p,d)=>p.map(([x,y])=>[x,y+d]);
const sample=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
function both(g,paint){
  for(const s of [-1,1]){
    g.save();g.scale(s,1);paint();g.restore();
  }
}
function fade(g,x,y,X,Y,...tones){
  const f=g.createLinearGradient(x,y,X,Y);
  tones.forEach((c,i)=>f.addColorStop(i/(tones.length-1),c));
  return f;
}
function gilt(g,p,r=3){
  line(g,p,black,r+2.6);line(g,p,bronze,r+1);
  line(g,down(p,-r*.23),gold,r*.62);
  line(g,down(p,-r*.44),ivory,.7);
}
function jewel(g,x,y,w,h,tone=ice){
  diamond(g,x,y,w+3,h+4,black);
  diamond(g,x,y,w+2,h+2,gold);
  diamond(g,x,y,w+1,h+1,night);
  diamond(g,x,y,w,h,tone);
  polygon(g,'#48409594',[[x,y-h],[x+w,y],[x,y+h],[x-w*.43,y]]);
  diamond(g,x-w*.2,y-1,w*.32,h*.59,'#f4ffff');
}

// y marks the centre of the bottom plane, w and d are its projected radii.
function slab(g,x,y,w,d,h){
  const lid=beveled(x,y-h,w,d,Math.min(d*.86,w*.4));
  polygon(g,black,down(lid,h));
  for(const i of [3,4,5]){
    const p=lid.slice(i,i+2),face=p.concat(down(p,h).reverse());
    polygon(g,[night,slate,'#627191'][i-3],face);
    outline(g,face,black,1.5);
    line(g,down(p,h-2),'#20223e');
  }
  polygon(g,'#7885a1',lid);outline(g,lid,black,1.4);
  line(g,lid.slice(3,7),edge,1.6);
}
function plinth(g,w,steps=true){
  slab(g,0,-19,w,24,6);
  slab(g,0,-25,w-4,21,16);
  slab(g,0,-41,w,24,5);
  for(let x=0;x<w-25;x+=36){
    both(g,()=>{
      line(g,[[x,-19],[x,-5]],black);
      if(x+20<w-25)diamond(g,x+18,-12,10,4,night);
      if(x+20<w-25)diamond(g,x+18,-12,6,2.5,gold);
    });
  }
  line(g,[[22-w,-21],[w-22,-21]],gold);
  if(!steps)return;
  for(let i=0;i<4;i++){
    const b=w*.31+i*3,y=-19+i*9;
    slab(g,0,y,b,2.6,4);
    both(g,()=>{
      const x=b*(i%2?.32:.58);
      line(g,[[x,-6+y],[x+1,y+1]],night);
      slab(g,b,y-2,5,5,9);
      if(i===3)diamond(g,b,y-6,3,2,gold);
    });
  }
}

function column(g,x,b,t,r){
  slab(g,x,b,r*1.6,r*.76,6);
  slab(g,x,b-6,r*1.39,r*.65,12);
  slab(g,x,b-18,r*1.6,r*.76,4);
  g.fillStyle=fade(g,x-r,0,x+r,0,black,'#5b568a','#828ac5','#32315b','#161431','#4a4b75');
  g.fillRect(x-r,t,r*2,b-t-22);
  for(const y of [b-29,t+15]){
    for(const [dy,c,h] of [[0,black,10],[0,bronze,8],[-2,gold,3],[-3,ivory,1],[3,gold,1]])
      arc(g,x,y+dy,r+1,r*.19,0,Math.PI,c,h);
    jewel(g,x,y+2,2,3,violet);
  }
  for(let i=0;i<3;i++)slab(g,x,t+10-i*5,r*(1.35+i*.36),r*.43,4);
  diamond(g,x,t+4,r*.6,3,gold);
}

// Each row follows the same curved eave. Ribs converge toward the ridge and
// thicken as they turn over the lip. Return hips sit behind the front plane.
function roof(g,y,w,h,top=.58){
  g.save();g.translate(0,y);
  const at=(u,v)=>[u*w*(top+(1-top)*v*v),-h*(1-v+.36*u**6*(.42+.58*v))];
  const course=v=>sample(48,f=>at(f*2-1,v));
  const lip=course(1),ridge=course(0);
  both(g,()=>{
    const wing=[at(.96,0),[w*.72,-h*.94],[w*.82,-h],[w*.89,-h*1.14],[w*.85,-h*.56],at(.96,1)];
    polygon(g,night,wing);gilt(g,wing.slice(0,4),2);
    for(let i=1;i<8;i++){
      const v=i/8;
      line(g,[[w*(.89-.04*v),-h*(1.14-.58*v)],at(.99,v+.15)],slate,1);
    }
    gilt(g,wing.slice(3),2);
  });
  polygon(g,night,lip.concat(down(lip,13).reverse()));
  line(g,down(lip,13),black,3);line(g,down(lip,12),gold);
  const n=Math.ceil(w/5);
  for(let i=1-n;i<n;i++){
    const [x,v]=at(i/n,1);
    g.fillStyle=i%2?'#8e603f':slate;g.fillRect(x-2,v+2,4,8);
    diamond(g,x,v+8,1.65,1.5,i%2?ivory:ice);
  }
  polygon(g,fade(g,0,-h,0,0,night,'#505390','#2f3967','#465a88','#1a2346'),ridge.concat(lip.slice().reverse()));
  for(let i=1-n;i<n;i++){
    const rib=sample(10,v=>at(i/n,v));
    line(g,rib,'#12132ebe',2);
    line(g,rib.map(([x,y])=>[x+.96,y]),'#adc2f36d',.9);
  }
  for(let j=1;j<h/9;j++){
    const row=course(j*9/h);
    line(g,row,'#14142db8',1.7);line(g,down(row,-1),'#adcaee50');
  }
  gilt(g,lip,4);gilt(g,ridge,4);
  both(g,()=>{
    const hip=sample(14,v=>at(1,v));
    const [x,v]=at(1,1);
    gilt(g,hip,3);
    gilt(g,[[x-21,v+7],[x-8,v+4],[x,v-2],[x+5,v-11],[x+4,v-15],[x,v-15],[x-2,v-12]],3);
    const [a,b]=at(1,0);
    gilt(g,[[a-8,b+3],[a,b],[a+5,b-7],[a+3,b-11],[a,b-10]],2.5);
    jewel(g,x-8,v+1,2,4);
  });
  both(g,()=>{
    const p=[[0,6],[21,4],[35,-7],[23,-5],[19,-11],[14,-4],[7,-8]];
    polygon(g,night,p);gilt(g,p,1.6);
    line(g,[[8,2],[18,1],[23,-3]],ivory);
  });
  jewel(g,0,-1,5,10,violet);
  g.restore();
}

function finial(g,x,y,k=1){
  g.save();g.translate(x,y);g.scale(k,k);
  both(g,()=>{
    polygon(g,night,[[1,0],[17,-6],[26,-27],[8,-14]]);
    gilt(g,[[1,0],[17,-6],[26,-27],[8,-14]],2);
    gilt(g,[[0,-11],[9,-28],[0,-48]],2.5);
  });
  jewel(g,0,-21,7,17);
  for(const [v,w] of [[1,20],[-3,14]])slab(g,0,v,w,4,3);
  g.restore();
}

function hanging(g,x,y){
  line(g,[[x,y],[x,y+40]],black,2.5);
  const p=beveled(x,y+19,7,11,4);
  polygon(g,fade(g,x-7,0,x+7,0,'#b95845','#ffe696',ivory,'#ed8a50'),p);
  outline(g,p,black,1.6);
  for(const v of [8,30])gilt(g,[[x-6,y+v],[x+6,y+v]],1.6);
  diamond(g,x,y+37,2,6,gold);
  wash(g,x,y+18,28,35,'#ffc4665c');
}

function storey(g,x,y,w,h,entrance=false){
  g.save();g.translate(x,y);
  slab(g,0,0,w,7,7);
  g.fillStyle=fade(g,0,-h,0,0,black,night,'#886d99',night);
  g.fillRect(-w+4,-h,2*w-8,h-6);
  const top=-h+18;
  both(g,()=>{
    for(let i=6;i<w-17;i+=13){
      g.fillStyle=fade(g,0,top,0,-10,night,'#ffe394','#d48c69','#643755');
      g.fillRect(i,top,10,-top-12);
      for(let v=top+6;v<-14;v+=9)line(g,[[i,v],[i+5,v-4],[i+10,v]],night,1.4);
      line(g,[[i+5,top],[i+5,-12]],bronze);
    }
    for(const v of [top,-12])gilt(g,[[0,v],[w-7,v]],2);
    if(h<60){
      for(const x of [w*.4,w-9]){
        g.fillStyle=fade(g,x-5,0,x+5,0,black,'#7478a1',night);
        g.fillRect(x-5,-h,10,h-9);
        slab(g,x,-6,8,4,4);
        gilt(g,[[x-6,-13],[x+6,-13]],2);
        jewel(g,x,top+3,2,3);
      }
    }else{
      for(let i=1;i<4;i++)column(g,(w-13)*i/3,0,-h+4,Math.min(w/16,10));
    }
  });
  if(entrance){
    const a=w*.31;
    g.fillStyle=fade(g,0,top,0,-5,night,'#353067','#1c2042');
    g.fillRect(-a,top,a*2,-top);
    both(g,()=>{
      gilt(g,[[a,-3],[a,top+16],[a-16,top],[0,top]],4);
      line(g,[[2,top],[2,0]],gold,2);
      g.save();g.scale(a/43,(-top-1)/86);dragon(g);g.restore();
    });
    jewel(g,0,top*.5,5,10);
  }
  g.fillStyle=fade(g,0,-h,0,top+19,'#070821e8','#0a0b2100');
  g.fillRect(-w,-h,w*2,37);
  g.restore();
}

function hall(g,boss){
  if(boss){
    // Recess the wings one bay behind the entrance stairs.
    both(g,()=>{
      g.translate(263,-43);
      plinth(g,120,false);
      storey(g,0,-34,109,106);roof(g,-140,135,62);
      storey(g,30,-195,62,50);g.translate(30,-245);
      roof(g,0,88,59,.28);finial(g,0,-59,.69);
    });
  }
  const w=boss?192:145;
  plinth(g,w);
  storey(g,0,-34,w-5,110,true);
  both(g,()=>hanging(g,w*.68,-134));
  roof(g,-144,w+39,72);
  storey(g,0,-208,w*.65,55);
  roof(g,-263,w*.8,54,.51);
  if(boss){
    storey(g,0,-308,85,54);
    roof(g,-362,111,66,.36);
  }
  finial(g,0,boss?-428:-317,boss?1.35:1);
}

const basalt=['#384165','#68769c','#20203f','#667997','#afcae2'];
const lapis=['#252849','#46557c','#191831','#3b456d','#93aede'];
const brass=['#996041','#d99e55','#5e3841','#c68b51','#fff0be'];

// Centre the footing on the collision ellipse. Build the shaft above the
// exposed top of the pad, with the same light direction on both columns.
function gatePier(g,x,h,r,tone){
  g.save();g.translate(x,-9);
  const ring=(s,b,t,c)=>stoneCourse(g,0,s*r,s*r*.9,s*r*.41,b,t,c);
  ring(1.85,0,5,lapis);ring(1.78,5,9,basalt);
  ring(1.52,9,20,lapis);
  const y=r*.684-14;
  mirrored(g,()=>{
    const a=r*.76;
    etch(g,[[2,y],[6,y+2],[a-2,y+2],[a,y],[a-2,y-2],[a-6,y-2]]);
  });
  diamond(g,0,y,3,2.3,gold);
  ring(1.61,20,22,brass);ring(1.76,22,26,basalt);
  ring(1.2,26,29,lapis);ring(1.13,29,32,brass);
  ring(1,32,h-35,lapis);
  const mid=9-h*.5;
  const inset=beveled(0,mid,r*.52,r*1.05,5);
  polygon(g,fade(g,0,mid-r,0,mid+r,black,'#273e67',night),inset);
  outline(g,inset,black,2.6);outline(g,inset,'#ab8558',1.1);
  mirrored(g,s=>{
    const a=r*.78;
    line(g,[[a,mid-r],[a,mid+r]],s<0?'#a1bad6':'#62587d',1.3);
    etch(g,[[a,mid-r+4],[a,mid-r*.5],[a-5,mid],[a,mid+r*.5],[a,mid+r-4]]);
    line(g,[[1,mid+r*.89],[r*.36,mid+r*.62],[r*.36,mid+r*.39]],'#96a8c0');
  });
  jewel(g,0,mid,r*.23,r*.6,tone);
  ring(1.08,h-47,h-44,brass);ring(1.27,h-44,h-39,basalt);
  ring(1.34,h-39,h-36,brass);
  g.restore();
}

// A pair of stepped brackets carries each projecting end of the lintel.
function gateBrackets(g,x,h,tone){
  g.save();g.translate(x,-h);
  const knee=[[-52,16],[-42,35],[-33,37],[-27,47],[-13,48],[0,53],[18,47],[29,35],[43,27],[48,9]];
  polygon(g,lapis[2],knee);outline(g,knee,black,2);
  line(g,knee.slice(1,9),'#786057',2);
  etch(g,[[-42,30],[-39,34],[-27,34],[-24,40],[-20,40],[-20,37]]);
  for(let i=0;i<3;i++){
    const y=43-i*7,w=20+9*i;
    const p=beveled(0,y,w,4.4,2.6);
    polygon(g,black,down(p,2));polygon(g,i===1?'#735042':slate,p);
    outline(g,p,black,1.1);line(g,[[2-w,y-3],[w-2,y-3]],i===1?gold:edge,1.2);
    for(const s of [-1,1]){
      const a=s*(w-5);
      polygon(g,night,beveled(a,y-1,4.1,5.4,2));
      diamond(g,a,y-1,2.6,2.8,gold);
    }
  }
  const lock=[[0,50],[-11,43],[-14,23],[14,23],[11,43]];
  polygon(g,night,lock);outline(g,lock,black,3);outline(g,lock,gold,1.3);
  jewel(g,0,36,3.6,6,tone);g.restore();
}

// Each rib follows a curved roof section. The seams turn over the hip
// and the ends of the gilded rafters sit behind the tile caps.
function gateRoof(g,base,w,h,tone){
  g.save();g.translate(0,base);
  const rng=randomFrom(Math.round(w*87));
  const cols=2*Math.round(w/7.2),rows=Math.round(h/9);
  const at=(u,v)=>[w*u*(.6+.4*v),h*(v**.76-1-(.1+.33*v)*u**6)];
  const row=v=>sample(cols,f=>at(2*f-1,v));
  const lip=row(1),ridge=row(0),edge=lip.map(([x,y])=>[x*.95,y+12]);
  polygon(g,night,lip.concat(edge.slice().reverse()));
  gilt(g,edge,2.5);
  for(const [i,[x,y]] of edge.entries()){
    const [u,v]=lip[i];
    line(g,[[x,y-2],[u,v]],i%2?'#a46c47':'#666586',3);
    diamond(g,x,y-3,1.7,1.4,i%2?ivory:tone);
  }
  polygon(g,black,ridge.concat(lip.slice().reverse()));
  const glaze=['#172344','#20325a','#344970','#475e91','#5d77a2'];
  for(let i=0;i<cols;i++){
    const u=i*2/cols-1,du=2/cols;
    const hip=Math.abs(u+du/2)>.72;
    for(let j=0;j<rows;j++){
      const v=j/rows,t=(j+1)/rows;
      const p=[at(u,v),at(u+du,v),at(u+du,t),at(u,t)];
      const shade=Number(rng()>.53)+Number(!hip)+(j<rows*.6?1:0)+Number(j===1);
      polygon(g,glaze[shade],p);
      line(g,p.slice(2),black,1.1);
      if(rng()>.25)line(g,[at(u+du*.28,v+.02),at(u+du*.28,t-.025)],'#bbd9ff59',1.2);
    }
    const rib=sample(rows,j=>at(u,j));
    line(g,rib,black,2.1);line(g,rib.map(([x,y])=>[x-.8,y]),'#8195be',.9);
    const [x,y]=at(u+du*.5,1);
    ellipse(g,black,x,y+2,3.5,2.9);
    arc(g,x,y+2,2.4,2,2.8,6.4,'#96aac5',1);
    diamond(g,x,y+2,1.35,1.2,i%4?gold:tone);
  }
  gilt(g,ridge,5);gilt(g,lip,2.2);
  both(g,()=>{
    const seam=sample(12,v=>at(.72,v)),hip=sample(12,v=>at(1,v));
    gilt(g,seam,2.6);gilt(g,hip,4);
    jewel(g,...seam.at(-1),2,3.5,tone);
    const [u,v]=hip[0],[x,y]=hip.at(-1);
    scroll(g,u-7,v+1,1.1);
    const hook=[[x-28,y+11],[x-12,y+4],[x-2,y-6],[x+1,y-17],[x+6,y-21],[x+12,y-18],
      [x+13,y-13],[x+10,y-11],[x+7,y-13],[x+9,y-15],[x+6,y-14],[x+5,y-5],[x+10,y-7],[x,y+2],[x-8,y+8]];
    polygon(g,bronze,hook);outline(g,hook,black,2.5);
    line(g,hook.slice(0,10),gold,1.6);line(g,hook.slice(1,6),ivory,.8);line(g,hook.slice(11),gold,1.6);
    jewel(g,x-7,y+3,2.2,4,tone);
  });
  g.restore();
}

function gateway(g,w,seal){
  const x=w*.29,h=seal?174:144,tone=seal?violet:ice;
  for(const s of [-1,1])gatePier(g,s*x,h,w*.064,tone);
  both(g,()=>gateBrackets(g,x,h,tone));
  const girder=beveled(0,-h+11,x+46,15,6);
  polygon(g,black,down(girder,4));polygon(g,night,girder);outline(g,girder,black,1.8);
  gilt(g,[[-x-42,-h+25],[x+42,-h+25]],2.8);
  both(g,()=>{
    for(let a=37;a<x+33;a+=14){
      diamond(g,a,-h+19,6,3.8,bronze);
      diamond(g,a,-h+19,3.4,1.7,gold);
    }
  });
  gateRoof(g,-h,w*.51,73,tone);
  if(seal){
    storey(g,0,-h-68,96,48);
    gateRoof(g,-h-116,125,52,tone);
  }
  finial(g,0,-h-(seal?168:73));
  // The roof lock repeats the lightning cut on the approach stones.
  g.save();g.translate(0,-h+7);
  both(g,()=>{
    const wing=[[0,15],[21,12],[35,4],[44,-6],[31,-3],[24,-8],[16,-3],[0,-8]];
    polygon(g,slate,wing);outline(g,wing,black,3);outline(g,wing,gold,1.5);
    etch(g,[[9,7],[20,6],[29,2],[25,1],[19,2]]);
  });
  const lock=[[0,-20],[16,-1],[14,10],[0,24],[-14,10],[-16,-1]];
  polygon(g,black,lock);outline(g,lock,black,4);outline(g,lock,gold,2);
  diamond(g,0,2,12,17,'#344872');
  polygon(g,tone,[[6,-11],[-7,4],[-1,3],[-6,14],[7,0],[1,1]]);
  line(g,[[6,-11],[-7,4],[-1,3]],ivory);
  g.restore();
}

// Keep each lamp rigid below its fixed iron eyelet. The glowing glass
// and its reflection on the frame swing together, never across the path.
const gateLamp=smallSprite(32,4,61,g=>{
  g.lineCap=g.lineJoin='round';
  line(g,[[0,0],[0,52]],black,3);
  line(g,[[0,0],[0,51]],gold,1.2);
  for(const y of [1,7,43])diamond(g,0,y,2.5,3,gold);
  const lens=beveled(0,27,8,13,4);
  polygon(g,fade(g,-8,0,8,0,'#b75739','#ffbc53',ivory,'#ffe38c','#cd6348'),lens);
  outline(g,lens,black,2);
  for(const x of [-4,4])line(g,[[x,15],[x,39]],'#84452c',1.1);
  const cap=[[0,8],[5,13],[11,16],[8,19],[-8,19],[-11,16],[-5,13]];
  polygon(g,slate,cap);outline(g,cap,black,1.8);
  for(const y of [17,38])gilt(g,[[-10,y-2],[-7,y],[7,y],[10,y-2]],1.8);
  jewel(g,0,50,1.5,4,ice);
});

function gateLights(g,w,seal,t,reduced,open){
  const top=seal?-174:-144;
  for(const s of [-1,1]){
    const x=s*w*.29;
    if(graphics.light&&(!seal||!open)){
      const r=22+(reduced?0:3*Math.sin(1.9*t+s*.4));
      wash(g,x,top*.5,r,1.37*r,seal?'#ac77ff96':'#5cc5ff80');
    }
    g.save();g.translate(x+s*(seal?40:30),top+25);
    if(!reduced)g.rotate(.046*Math.sin(t*1.5+s*.34)+.021*Math.sin(t*2.81+s));
    if(!seal)g.scale(.84,.84);
    gateLamp(g,0,0);
    if(graphics.light)wash(g,0,27,25,31,'#ffb45790');
    g.restore();
  }
}

function drum(g){
  plinth(g,136);
  both(g,()=>{
    column(g,99,-34,-201,12);
    gilt(g,[[96,-176],[57,-148],[47,-118]],5);
  });
  g.save();g.translate(0,-110);g.scale(1,.89);
  ellipse(g,fade(g,0,-82,0,82,'#705383',black,'#442452'),0,-9,79,83);
  for(let i=0;i<10;i++){
    const a=i*Math.PI/10;
    line(g,[[78*Math.cos(a),-9-82*Math.sin(a)],[74*Math.cos(a),-74*Math.sin(a)]],bronze,3);
  }
  ellipse(g,fade(g,0,-72,0,72,night,'#65468e','#312256'),0,0,73,73);
  for(const r of [76,73,64,60,40,35])arc(g,0,0,r,r,0,TAU,r===76?black:gold,r===76?4:2);
  for(let i=0;i<24;i++){
    g.rotate(TAU/24);
    diamond(g,68,0,2,2,ivory);
    if(i%3===0){
      line(g,[[42,-13],[49,-15],[55,-10],[55,7],[51,12],[44,12],[44,7]],gold,1);
      jewel(g,49,0,6,4,violet);
    }
  }
  gilt(g,[[13,-30],[-12,4],[6,0],[-10,28]],4);
  g.restore();
  roof(g,-201,151,64);finial(g,0,-265);
}

function tower(g){
  plinth(g,94);
  for(let i=0;i<4;i++){
    const w=84-i*13,y=-34-i*86;
    storey(g,0,y,w,49);
    roof(g,y-49,w+27,i===3?56:46,i===3?.2:.62);
  }
  finial(g,0,-397,.82);
}

function ruin(g){
  plinth(g,119,false);
  column(g,-75,-33,-178,15);
  column(g,0,-33,-178,13);
  slab(g,77,-30,20,11,51);
  slab(g,-39,-178,85,13,14);
  slab(g,-46,-190,76,16,6);
  for(const x of [-75,0,77]){
    const y=x===77?-77:x===0?-103:-138;
    const crack=[[x-12,y],[x-6,y+6],[x+1,y+4],[x+6,y+12],[x+13,y+17]];
    line(g,down(crack,1.5),edge,.8);line(g,crack,night,2);
    if(x!==77)line(g,[[x,y+4],[x-2,y+16],[x-6,y+23],[x-5,y+31]],black,1.2);
  }
  for(let x=-110;x<20;x+=27)jewel(g,x,-176,4,4);
  gilt(g,[[-77,-127],[-44,-163],[-22,-163],[0,-137]],4);
  g.save();g.translate(-44,-195);
  // Broken hip and fallen roof tiles on the exposed side.
  g.beginPath();g.moveTo(-120,30);g.lineTo(89,30);g.lineTo(55,-7);
  g.lineTo(63,-18);g.lineTo(38,-25);g.lineTo(51,-57);g.lineTo(-120,-100);g.clip();
  roof(g,0,97,58);g.restore();
  const rnd=randomFrom(664);
  for(let i=0;i<21;i++){
    const x=17+rnd()*95;
    slab(g,x,-52+i*1.6,4+rnd()*9,5,4+rnd()*8);
  }
}

// Ground anchored rasters keep roof and window detail independent of camera zoom.
const sprite=(w,h,paint)=>smallSprite(w,h,28,g=>{
  g.lineCap=g.lineJoin='round';
  paint(g);
},{density:2});
const models={
  gate:sprite(356,280,g=>gateway(g,305,false)),
  seal:sprite(438,406,g=>gateway(g,387,true)),
  dragon:sprite(820,506,g=>hall(g,true)),
  hall:sprite(410,381,g=>hall(g,false)),
  drum:sprite(332,328,drum),
  tower:sprite(256,454,tower),
  ruin:sprite(316,286,ruin)
};
const tips={dragon:456,hall:338,tower:414,gate:238,seal:363,drum:286};
export function drawPalace(g,{x,y,kind,flip,w},t,reduced,open){
  g.save();g.translate(x,y);
  if(flip)g.scale(-1,1);
  models[kind](g,0,0);
  if(kind==='gate'||kind==='seal')gateLights(g,w,kind==='seal',t,reduced,open);
  if(graphics.light && kind!=='ruin'){
    const phase=reduced?0:t*1.9+x*.37;
    const h=tips[kind];
    const r=34+Math.sin(phase)*5;
    wash(g,0,-h,r,r*1.4,'#50cfff9d');
    diamond(g,0,-h,2,7,'#eaffff');
    if(kind==='drum')wash(g,0,-110,65,65,'#ca71ff85');
    if(kind==='dragon'||kind==='hall')wash(g,0,-80,58,83,'#58e4ff61');
  }
  g.restore();
}
