import {clamp,ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,diamond,TAU,wash} from '../tong-mon/inlay-art.js';
import {veilSeal} from './crystal-veil.js';
import {etch,jewel,mirrored,scroll} from '../tong-mon/seal-stone-art.js';
import {bronze,carve,course,gold,ink,jade,line,marble,pearl,prism,sample,schist,shape,star,tint} from './halls-stone.js';

const violet='#e5baff',frost='#c8ffff',night='#171d3e';
const shift=(row,x,y)=>row.map(([u,v])=>[u+x,v+y]);
const aura=color=>carve(128,64,64,g=>{
  wash(g,0,0,64,64,color+'b4');
  wash(g,0,0,38,38,color+'8d');
  wash(g,0,0,15,15,'#cdfcff80');
},1);
const purple=aura('#ac68ff'),blue=aura('#39daff');

export function shine(g,x,y,w,h,q,strength){
  if(!graphics.light||strength<=0)return;
  g.save();g.translate(x,y);g.scale(w/64,h/64);g.globalCompositeOperation='lighter';
  const alpha=g.globalAlpha*Math.min(1,strength);
  if(q<1){g.globalAlpha=alpha*(1-q);purple(g,0,0);}
  if(q>0){g.globalAlpha=alpha*q;blue(g,0,0);}
  g.restore();
}

// The octagonal base shares its 66 × 32 contact patch with the solid
// footprint. A deep chalice and two crescent blades cradle the floating gem.
const base=carve(240,185,57,g=>{
  const rand=randomFrom(134);
  wash(g,0,3,116,51,'#030b24ed');
  course(g,67,0,5,schist,65);
  course(g,65,5,10,marble,63);
  course(g,61,10,13,bronze);
  course(g,58,13,28,schist);
  mirrored(g,s=>{
    etch(g,[[1,5],[8,-1],[23,-1],[27,3],[22,8],[18,5],[21,3]]);
    etch(g,[[31,1],[47,-7],[51,-6],[55,-10]]);
    for(let i=0;i<3;i++)diamond(g,34+i*7,6-i*3.5,2.5,1.6,pearl);
    line(g,[[28,12],[28,-3]],s>0?gold:pearl,1);
  });
  course(g,62,28,33,bronze);
  course(g,64,33,39,marble);
  course(g,58,39,42,schist);
  jewel(g,0,3,7,9,violet);
  // Stepped brackets on the two forward bevels, lit along the left edge.
  mirrored(g,()=>{
    for(let i=0;i<2;i++){
      const x=34+i*19,y=14-i*10;
      shape(g,[[x-3,y+6],[x+3,y+3],[x+3,y-15],[x-3,y-12]],'#435578',1);
      line(g,[[x-2,y+5],[x-2,y-11],[x+3,y-14]],gold,1.1);
      diamond(g,x,y-4,2.6,3.1,jade);
    }
  });
  for(const [x,y,w] of [[-60,10,14],[16,24,17],[-57,-19,18],[38,-18,18]]){
    const crust=sample(14,f=>[x+w*f,y-(x<0?-1:1)*w*f*.45-Math.sin(f*Math.PI)*rand()*3]);
    line(g,crust,'#425b7e',4);line(g,shift(crust,0,-1.2),'#c5e5f7',2.5);
  }
  course(g,38,42,50,schist);
  course(g,40,50,54,bronze);
  ellipse(g,night,0,-55,38,17);
  arc(g,0,-55,34,14,0,TAU,'#a191ef',2);
  mirrored(g,s=>{
    const outer=[[8,-36],[36,-37],[66,-55],[82,-78],[87,-106],[81,-130],[74,-112],[73,-95],[61,-81],[37,-68],[9,-62]];
    const top=[[8,-51],[31,-54],[55,-63],[73,-79],[81,-104],[81,-130],[74,-112],[73,-95],[61,-81],[37,-68],[9,-62]];
    shape(g,outer,tint(g,0,-112,0,-40,'#778caa','#263255','#11142d','#405170'),3);
    polygon(g,s<0?'#c1dae2':'#7c94b0',top);
    etch(g,outer);etch(g,top.slice(0,6));
    line(g,[[18,-43],[37,-45],[61,-58],[77,-78],[83,-98]],gold,1.5);
    line(g,[[51,-67],[64,-77],[76,-95],[81,-122]],pearl,1.3);
    for(let i=0;i<3;i++)scroll(g,37+i*9,-45-i*5,.64);
    const wing=[[20,-42],[52,-76],[60,-103],[49,-92],[33,-83],[14,-58]];
    shape(g,wing,night);etch(g,wing);
    polygon(g,'#507298',[[20,-45],[46,-81],[60,-103],[52,-76]]);
    line(g,[[25,-54],[38,-79],[52,-91],[44,-77],[32,-63]],'#a6feff',1.5);
    jewel(g,78,-95,5,10,violet);
    for(let i=0;i<5;i++){
      const x=41+6*i,y=-40-i*4,h=5+rand()*11;
      polygon(g,'#a0d3ebaa',[[x-2,y],[x+1.5,y],[x,y+h]]);
      line(g,[[x-1,y],[x,y+h*.85]],frost,.81);
    }
  });
});
const lip=carve(118,86,8,g=>{
  for(const s of [-1,1]){
    g.save();g.scale(s,1);
    const p=[[2,-23],[32,-34],[45,-57],[31,-52],[17,-47],[7,-41]];
    shape(g,p,'#2f476e',2);etch(g,p);
    line(g,[[9,-29],[26,-39],[39,-52]],'#bae1f1',2);
    scroll(g,23,-36,.68);g.restore();
  }
  const leaf=[[0,-16],[13,-31],[11,-45],[0,-60],[-11,-45],[-13,-31]];
  shape(g,leaf,night,2);etch(g,[...leaf,leaf[0]]);
  jewel(g,0,-39,7,13,jade);
});

// Facets are projected from two rotating hexagonal cross sections. Light
// rolls across the normals continuously as the next facet comes into view.
const amethyst=['#150f46','#433594','#a05ded','#edbefe','#fff2ff'];
const glacial=['#0a214a','#145698','#1cbdd8','#88fbfe','#f3ffff'];
const cap=[0,-82],tip=[0,68];
const area=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const between=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];

export function crystalFacets(angle){
  const step=TAU/6;
  const corners=Array.from({length:6},(_,i)=>{
    const x=Math.cos(angle+i*step),y=Math.sin(angle+i*step)*.45;
    return {a:[34*x,-35+34*y],c:[29*x,26+29*y]};
  });
  return corners.map(({a,c},i)=>{
    const {a:b,c:d}=corners[(i+1)%6];
    // The camera sees more of the crown than the tip. Each plane reaches
    // the silhouette at its own zero projected area, even on the same rib.
    const upper=area(a,b,cap),side=area(a,c,b),lower=area(c,tip,d);
    const lit=(1+Math.cos(angle+(i+.5)*step-2.32))*.5;
    return {a,b,c,d,upper,side,lower,key:clamp((lit-.32)*1.39,0,1)};
  });
}

function facets(g,mesh,colors){
  const crown=tint(g,0,-81,0,-18,colors[4],colors[3],colors[1]);
  const foot=tint(g,0,16,0,68,colors[0],colors[2],colors[3],colors[4]);
  const alpha=g.globalAlpha;
  for(const [i,{a,b,c,d,upper,side,lower,key}] of mesh.entries()){
    const ridge=between(a,b,.32);
    if(upper>0){
      polygon(g,crown,[a,b,cap]);
      g.globalAlpha=alpha*key*.35;
      polygon(g,colors[3],[a,b,cap]);
      polygon(g,colors[4],[b,cap,between(a,b,.5)]);
      g.globalAlpha=alpha;
      polygon(g,colors[4]+'46',[cap,b,ridge]);
    }
    if(side>0){
      const face=[a,b,d,c];
      polygon(g,tint(g,b[0],-30,a[0],16,colors[1],colors[0],colors[2],colors[3]),face);
      g.globalAlpha=alpha*key*.35;
      polygon(g,colors[3],face);
      // Keep the inlays attached to the tapered plane. Fade the hairline
      // and flecks as the visible width drops below about six pixels.
      g.globalAlpha=alpha*Math.min(1,side/(61*6));
      const p=between(between(a,b,.5),between(c,d,.5),.56);
      polygon(g,colors[3]+'6c',[b,d,p]);
      polygon(g,colors[0]+'79',[a,c,p]);
      line(g,[ridge,between(c,d,.32)],colors[4]+'67',.87);
      for(let j=0;j<4;j++){
        const u=.17+j*.18,v=.79-.67*((i*7+j*3)%11)/11;
        const [x,y]=between(between(b,a,u),between(d,c,u),v);
        diamond(g,x,y,.7,1.3,colors[4]+'b8');
      }
      g.globalAlpha=alpha;
    }
    if(lower>0){
      polygon(g,foot,[c,d,tip]);
      g.globalAlpha=alpha*key*.35;
      polygon(g,colors[3],[c,d,tip]);
      g.globalAlpha=alpha;
    }
  }

  // A shared edge belongs to both neighbours. Stroke the visible network
  // once so that coincident edges don't flash as a face turns edge-on.
  g.beginPath();
  for(const [i,{a,b,c,d,upper,side,lower}] of mesh.entries()){
    const prev=mesh[(i+5)%6];
    if(upper>0||prev.upper>0){g.moveTo(...cap);g.lineTo(...a);}
    if(side>0||prev.side>0){g.moveTo(...a);g.lineTo(...c);}
    if(lower>0||prev.lower>0){g.moveTo(...c);g.lineTo(...tip);}
    if(upper>0||side>0){g.moveTo(...a);g.lineTo(...b);}
    if(side>0||lower>0){g.moveTo(...c);g.lineTo(...d);}
  }
  g.lineCap='round';g.strokeStyle=colors[4]+'c1';g.lineWidth=1.1;g.stroke();
}
function core(g,t,q){
  const mesh=crystalFacets(t*.52);
  g.save();
  if(q<1)facets(g,mesh,amethyst);
  if(q>0){
    g.globalAlpha*=q;
    facets(g,mesh,glacial);
  }
  g.restore();
  shine(g,0,-2,47,85,q,.29+.1*Math.sin(t*2.1));
  diamond(g,0,0,11,58,'#fffaff68');
  diamond(g,0,0,6,41,'#fffbf4db');
  g.save();g.scale(.86,1);star(g,0,0,20,'#ffffff');g.restore();
  diamond(g,0,0,4,10,'white');
  shine(g,0,-82,22,27,q,.81);
}

function helix(g,t,q,front){
  const phase=t*1.21;
  const trace=(a,r)=>[r*Math.cos(a),r*.25*Math.sin(a)-r*.27*Math.cos(a)];
  for(let i=0;i<4;i++){
    const a=phase+i*TAU/4;
    const r=61+3*Math.sin(2*a);
    if((Math.sin(a)>0)===front){
      const [x,y]=trace(a,r);
      shine(g,x,y,21,21,q,.66);
      prism(g,x,y,4.2,10,t+i,q<.5);
    }
    for(let j=0;j<7;j++){
      const f=a-j*.183;
      if((Math.sin(f-.091)>0)!==front)continue;
      const tail=sample(5,u=>trace(f-.19*u,61+3*Math.sin(2*(f-.19*u))));
      line(g,tail,'#8ceaff31',3.6);
      line(g,tail,'#e2fbffe6',1.35-.15*j);
    }
  }
}
export function crystal(g,{time,reduced,progress,mineOpening:envAge=Infinity}){
  const q=progress?.crystal?1:progress?.ritual?.charge??0;
  const t=reduced?0:time;
  base(g,0,0);
  const y=-139-5*Math.sin(t*1.67)-7*q;
  if(q>0&&(!progress.crystal||envAge<.47)){
    g.save();g.translate(0,y);g.scale(1.58,1.42);
    g.globalAlpha*=Math.min(1,q*7)*(.23+.57*q);
    veilSeal(g,t,q,progress.crystal?envAge:0);g.restore();
  }
  shine(g,0,-52,92,42,q,.71);
  const beam=tint(g,0,-55,0,y+30,'#e7feffb5',q>.5?'#5cfafcac':'#ae8fff98','#dafeff00');
  polygon(g,beam,[[-17,-55],[17,-55],[6,y+30],[-6,y+30]]);
  shine(g,0,y,131,133,q,.56+.18*q);
  g.save();g.translate(0,y);
  helix(g,t,q,false);
  core(g,t,q);
  helix(g,t,q,true);
  g.restore();
  lip(g,0,0);
  shine(g,0,-39,19,34,q,.5+.4*q);
  if(q>0){
    g.save();g.globalAlpha*=q;
    for(const [x,v] of [[0,3],[-78,-95],[78,-95]]){
      jewel(g,x,v,x?5:7,x?10:9,jade);shine(g,x,v,20,24,1,.58);
    }
    g.restore();
  }
  if(!reduced)for(let i=0;i<28*graphics.particles/100;i++){
    const u=(t*.24+i*.618)%1,a=i*4.14+t*.57;
    const r=(30+54*Math.sin(u*Math.PI)),x=r*Math.cos(a),v=-49-184*u+Math.sin(a)*13;
    const k=(1+q)*Math.sin(Math.PI*u);
    diamond(g,x,v,k,2*k,i%3?frost:pearl);
  }
}
