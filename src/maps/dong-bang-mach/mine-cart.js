import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,beveled,outline,path,wash,TAU} from '../tong-mon/inlay-art.js';
import {carve,line,tint} from './halls-stone.js';
import {paintCargo} from './frost-prisms.js';
import {projectY} from './layout.js';
import {cartFrames,railHeight,halfGauge} from './mine-track.js';

const ink='#101528',alloy='#657696',gold='#ddae69',bright='#ffdfa0';
const radius=11;
const ring=(p,w,d,h,cut)=>beveled(0,0,w,d,cut).map(([s,n])=>p(s,n,h));
const mix=([x,y],[u,v],t)=>[x+(u-x)*t,y+(v-y)*t];
const offset=(loop,x,y)=>loop.map(([a,b])=>[a+x,b+y]);

// Join horizontal sections of a tapered casting. The direction of each
// projected edge determines which end and chamfer face the camera.
function walls(g,lower,upper,front,corner,end){
  polygon(g,ink,lower);
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    if(upper[i][0]<=upper[j][0])continue;
    const face=[lower[i],lower[j],upper[j],upper[i]];
    polygon(g,i===4?front:i%2?corner:end,face);
    line(g,face.slice(0,3),ink,1.1);
  }
}

function stud(g,[x,y],r=1.35){
  ellipse(g,ink,x,y+.2,r+.7,r+.7);
  ellipse(g,'#b77847',x,y,r,r);
  pixel(g,x-r*.59,y-r*.58,r,1,bright);
}

// Roll the wheel around a real contact point. Its circular face lies in
// the longitudinal vertical plane, its tread extends along the axle.
function wheel(g,{s,n,at:[x,y]},point){
  const [a,b]=point(s,n),[u,v]=point(s+1,n);
  const [dx,dy]=point(s,n+3);
  const near=n>0;
  const disc=(shift,r,c)=>{
    g.save();
    g.transform(u-a,v-b,0,1,x+(dx-a)*shift,y-radius+(dy-b)*shift);
    ellipse(g,c,0,0,r,r);g.restore();
  };
  disc(-1,radius+1,ink);
  disc(-1,radius,'#526383');
  for(const k of [-.5,0,.5])disc(k,radius,near?'#8191a5':'#343f55');
  g.save();
  g.transform(u-a,v-b,0,1,x+dx-a,y-radius+dy-b);
  ellipse(g,ink,0,0,radius+.5,radius+.5);
  if(near){
    arc(g,0,0,9.3,9.3,0,TAU,'#7887a3',1.8);
    arc(g,0,0,9.5,9.5,3.14,5.3,'#d2edfb',1.2);
    for(let j=0;j<6;j++){
      const angle=j*TAU/6+.17;
      line(g,[[0,0],[Math.cos(angle)*8,Math.sin(angle)*8]],'#3d4b68',2);
    }
    ellipse(g,'#96603a',0,0,5.2,5.2);
    arc(g,0,0,4.6,4.6,2.6,5.9,gold,1.35);
    ellipse(g,ink,0,0,3.4,3.4);
    stud(g,[0,0],1.95);
    pixel(g,-1,-1,1.5,1,'#fff2c1');
  }
  g.restore();
}

function carriage(g,p,contacts){
  for(const c of contacts)if(c.n<0)wheel(g,c,p);
  for(const {s,n} of contacts)if(n>0){
    const axle=[p(s,-halfGauge,radius),p(s,halfGauge,radius)];
    line(g,axle,ink,6);line(g,axle,'#435170',3.2);
  }
  const foot=ring(p,46,17,13,3),frame=ring(p,46,17,22,3);
  walls(g,foot,frame,'#334562',alloy,'#172137');
  polygon(g,'#24334b',frame);
  line(g,[p(-41,17,17),p(41,17,17)],'#8291aa',1.2);
  for(const c of contacts)if(c.n>0)wheel(g,c,p);
  const sole=ring(p,50,23,23,4),cap=ring(p,50,23,27,4);
  walls(g,sole,cap,'#424e6c',alloy,'#29344f');
  polygon(g,'#364360',cap);
  line(g,cap.slice(3,7),gold,1);
  for(const side of [-1,1]){
    const hook=[p(side*45,0,19),p(side*56,0,19)];
    line(g,hook,ink,6);line(g,hook,alloy,2.5);
    line(g,[p(side*56,-6,19),p(side*56,6,19)],ink,6);
    line(g,[p(side*56,-5,20),p(side*56,5,20)],'#86819a',2);
    line(g,[p(side*56,-5,21),p(side*56,-1,21)],'#c5d5f0',1);
    stud(g,p(side*56,4,19),1.1);
  }
}

function crest(g,p){
  const plate=(r,h)=>[[0,h],[r,0],[0,-h],[-r,0]].map(([s,z])=>p(s,.5+z/33));
  polygon(g,ink,plate(12,13));
  outline(g,plate(10,11.2),gold,1.15);
  polygon(g,'#385674',plate(6.7,8.6));
  polygon(g,'#86dbff',plate(4.5,6.1));
  polygon(g,'#d8ffff',[p(0,.68),p(-4.5,.5),p(0,.49),p(1.2,.5)]);
  line(g,[p(0,.62),p(0,.45)],'#ffffff',1.2);
  for(const side of [-1,1]){
    const points=[[10,.53],[15,.53],[18,.62],[22,.62],[20,.55]];
    line(g,points.map(([s,t])=>p(s*side,t)),gold,1.2);
    line(g,[[10,.45],[16,.45],[19,.36]].map(([s,t])=>p(s*side,t)),'#cea066',1);
  }
}

// The timber courses, iron straps and gilded bolt heads all share the
// outward rake of the same eight-sided hopper.
function hopper(g,p,variant){
  const rand=randomFrom(1751+variant*191);
  const low=ring(p,47,21,27,5),top=ring(p,55,27,60,6);
  const face=(s,t)=>p(s*(.91+.14*t),21+6*t,27+33*t);
  const wood=variant?['#422a37','#774442','#92604b']:['#3d2630','#79453b','#a66c47'];
  walls(g,low,top,tint(g,...face(0,0),...face(0,1),...wood),'#654039','#372439');
  for(let i=0;i<3;i++){
    const edge=[face(-46,i/3),face(46,i/3)];
    line(g,edge,ink,1.8);
    line(g,offset(edge,0,-1.25),'#e7ac737d',.85);
    for(let j=0;j<14;j++){
      const s=rand()*77-44,t=(i+.19+rand()*.63)/3;
      line(g,[face(s,t),face(s+rand()*12,t+.012)],j%3?'#2f162b71':'#ffd38a5f',.75);
    }
  }
  line(g,[face(-46,.92),face(46,.92)],'#24183088',4.5);
  for(const s of [-42,-29,0,29,42]){
    const a=face(s,.01),b=face(s,.98);
    line(g,[a,b],ink,8.4);
    line(g,[a,b],Math.abs(s)>40?'#b07a46':'#42506b',5.8);
    line(g,offset([a,b],-1.8,0),Math.abs(s)>40?bright:'#91a0b8',1.1);
    for(const t of [.12,.84])stud(g,face(s,t));
  }
  crest(g,face);
  // Tall cap and inset well, whose forward edge occludes the cargo.
  const belt=ring(p,57,29,59,7),rim=ring(p,57,29,64,7);
  const inner=ring(p,51,23,64,5);
  walls(g,belt,rim,'#3a4260','#ae7740','#27314b');
  polygon(g,'#ab7f56',rim);outline(g,rim,ink,1.85);
  polygon(g,tint(g,...inner[0],...inner[5],'#14182e','#4f3659','#392436'),inner);
  outline(g,inner,'#332136',2.5);
  line(g,rim.slice(0,4),'#eab775',1.6);
  line(g,inner.slice(0,4),'#c293d1',1);
  g.save();
  const near=inner.slice(3,7);
  const left=Math.min(...inner.map(a=>a[0])),right=Math.max(...inner.map(a=>a[0]));
  path(g,[[left,-142],[right,-142],[right,near[0][1]],...near,[left,near[3][1]]]);
  g.clip();
  paintCargo(g,(s,n)=>p(s,n,59),variant);
  for(let j=0;j<42;j++){
    const [x,y]=p(rand()*88-44,14+rand()*8,63+rand()*2);
    const w=1+rand()*3;
    polygon(g,'#3d305e',[[x-w,y],[x,y-w],[x+w,y],[x,y+2]]);
    pixel(g,x-.7*w,y-.55*w,w,1,j%3?'#946eb4':'#e0b5ff');
  }
  g.restore();
  line(g,near,ink,2.2);
  line(g,near,'#fadaac',1.2);
  line(g,rim.slice(3,7),gold,1.6);
  // A few short drifts settle only on horizontal shoulders. Leave the
  // polished straps clear and vary which corner faces the wind.
  for(const [s,n] of [[variant?19:-27,26],[variant?-12:7,27],[variant?54:-54,0]]){
    const side=n===0;
    for(let i=0;i<11;i++){
      const a=rand()*17-8;
      const [x,y]=p(s+(side?rand()*2:a),n+(side?a:rand()*2-1),65);
      const w=.8+rand()*2.2;
      pixel(g,x-w*.5,y+.9,w,1,'#85a8c3');
      pixel(g,x-w*.5,y,w,1,i%3?'#ccdef0':'#eefcff');
    }
  }
  for(const s of [-1,1]){
    const straps=[p(s*42,23,64),p(s*42,29,64),p(s*42,29,58)];
    line(g,straps,ink,7);
    line(g,straps,'#8e633e',4.7);
    line(g,straps.slice(0,2),bright,3);
    stud(g,straps[1],1.15);
  }
}

function cart({x,y,point,contacts},variant){
  const py=projectY(x,y);
  const p=(s,n,h=0)=>point(s,n,h+railHeight);
  const sprite=carve(164,150,36,g=>{
    carriage(g,p,contacts);
    hopper(g,p,variant);
  });
  const shade=carve(200,44,75,g=>{
    const base=ring(point,53,26,0,6);
    polygon(g,'#0f122a61',offset(base,15,14));
    wash(g,7,3,65,26,'#091025d1');
    for(const {at} of contacts)ellipse(g,'#080b22be',...at,7,2.5);
  },1);
  const [u,v]=p(variant?19:-19,0,84);
  const [cx,cy]=p(0,24,43.5);
  return {x,y,w:155,h:120,shadow(g){
    if(graphics.shadows)shade(g,x,py);
  },draw(g,{time,reduced}){
    sprite(g,x,py);
    if(!graphics.light)return;
    const t=reduced?.5:.5+.5*Math.sin(time*1.21+variant*2.76);
    g.save();g.globalAlpha*=.64+t*.36;
    wash(g,x,py-railHeight-68,57,33,'#ae68ff59');
    wash(g,x+u,py+v,21,25,'#ffd5ff88');
    wash(g,x+cx,py+cy,12,13,'#79eaff83');
    g.restore();
  }};
}

const carts=cartFrames.map(cart);
export const mineProps=()=>carts;
