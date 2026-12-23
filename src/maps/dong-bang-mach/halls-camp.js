import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,outline,TAU,wash} from '../tong-mon/inlay-art.js';
import {carve,ink,line,sample,shape,tint} from './halls-stone.js';
import {campHeat,drawCampFlame} from './camp-flame.js';

// A rough fire scar on the ice. A dark wet edge separates the thawed
// hollow from the dry snow. Cinders settle between, not on top of, the logs.
const scar=carve(202,66,68,g=>{
  const rng=randomFrom(802);
  const edge=[];
  for(let j=0;j<64;j++){
    const a=j*TAU/64,k=51+3*Math.sin(a*5)+rng()*6;
    edge.push([k*Math.cos(a),k*.54*Math.sin(a)]);
  }
  wash(g,0,2,94,48,'#0b1027c0');
  outline(g,edge,'#20314bbe',6);
  polygon(g,'#192034ca',edge);
  for(let i=0;i<159;i++){
    const a=rng()*TAU,r=38+35*rng()**2;
    const x=Math.cos(a)*r,y=Math.sin(a)*r*.55;
    const w=.6+3*rng()**3;
    ellipse(g,i%3?'#232334ac':'#101729aa',x,y,w,w*.56);
    if(i%3===0)line(g,[[x-w,y-.5],[x,y-w*.49],[x+w*.76,y]],r>55?'#adc4cf84':'#d7844dba',.86);
    if(i%7===0)pixel(g,x,y,1,1,'#f19756');
  }
  for(let i=0;i<29;i++){
    const x=(rng()-.5)*64,y=26+rng()**1.7*24-.005*x*x;
    pixel(g,x,y,rng()*8+2,.8,i%4?'#fac98d46':'#fab28184');
  }
},1.5);

const spill=carve(354,100,102,g=>{
  wash(g,0,0,174,97,'#ff883460');
  wash(g,0,0,106,57,'#ff8b347a');
  wash(g,0,6,62,29,'#ffc155a3');
  wash(g,0,33,29,16,'#ffac4373');
},1);

export function fireGround(g,{time,reduced}){
  scar(g,0,0);
  if(!graphics.light)return;
  const strength=campHeat(time,reduced);
  g.save();
  g.globalCompositeOperation='screen';g.globalAlpha*=.69*strength;
  g.scale(.5+.5*strength,.7+.3*strength);
  spill(g,0,0);
  g.restore();
}

// Each stone occupies a wedge of the same projected ring. The tall
// back stones expose their orange inner faces. The front faces stay cool.
function stones(g,near){
  const rng=randomFrom(near?8107:1235);
  const angles=Array.from({length:10},(_,i)=>Math.PI*((i===0||i===9?i:i+rng()*.36-.18)/9+(near?0:1)));
  for(const j of [0,8,1,7,2,6,3,5,4]){
    const a=angles[j],b=angles[j+1],mid=(a+b)/2;
    const r=29+rng()*2.6,R=40+rng()*3,h=6.5+rng()*5.8;
    const corner=(t,d)=>[Math.cos(t)*d,.55*Math.sin(t)*d];
    const base=[corner(a,r+2),corner(a+.04,r),corner(b-.025,r-.8),corner(b,R-2),
      corner(b-.071,R),corner(mid,R+1.6*rng()),corner(a+.041,R-1.5),corner(a,R-4)];
    const top=base.map(([x,y])=>[x*.955+rng()*.82,y-h+1.9*rng()]);
    const crown=top.map(([x,y])=>[x*.98+Math.cos(mid)*.3,y-1-rng()*1.9]);
    polygon(g,ink,base);
    for(let k=0;k<base.length;k++){
      const n=(k+1)%base.length;
      if(base[k][0]>=base[n][0])continue;
      const face=[base[k],base[n],top[n],top[k]];
      const lit=k<3;
      shape(g,face,lit?(near?'#88402c':'#f07d34'):['#423948','#393340','#575166'][(j+k)%3],.94);
      polygon(g,lit?'#ffb84cbf':'#aaa3ac6c',[top[k],top[n],[(top[n][0]+top[k][0])*.5,top[n][1]+h*.33]]);
      line(g,[top[n],base[n]],'#14172885',.84);
    }
    polygon(g,near?'#6b5661':'#99513b',top);
    const [x,y]=corner(mid,r),[u,v]=corner(mid,R);
    const face=tint(g,x,y-h,u,v-h,near?'#ff9b43':'#f7ae53','#ae6643',j%2?'#736474':'#77828e');
    shape(g,crown,face,.9);
    line(g,crown.slice(0,3),j%2?'#ffbe5c':'#ffe495',1.32);
    line(g,crown.slice(4,7),'#bec5caa1',.74);
    for(let k=0;k<4;k++)pixel(g,u*.45+x*.55+rng()*6-3,(v+y)*.5-h-1+rng()*1.2,1,1,'#4933408c');
  }
}

function timber(g,from,to,r,seed){
  const rng=randomFrom(seed);
  const [x,y]=from,dx=to[0]-x,dy=to[1]-y,len=Math.hypot(dx,dy);
  g.save();g.translate(x,y);g.rotate(Math.atan2(dy,dx));
  const bark=tint(g,0,-r,0,r,'#ffe595','#d8652c','#77312a','#371f2a','#201c2d');
  const rim=[[0,-r],[len,-r],[len,r],[0,r]];
  shape(g,rim,bark,1.2);
  for(let j=0;j<16;j++){
    const u=rng()*(len-5),v=r*(rng()*1.6-.8);
    line(g,[[u,v],[u+3,v-.28],[Math.min(len,u+4+rng()*11),v+.5]],j%3?'#32182bd6':'#fdac526e',.84);
  }
  for(let j=0;j<4;j++){
    const u=len*(j+rng())/4;
    line(g,[[u,r],[u+.56,0],[u+2,-r*.37]],'#1b192a',1.43);
    line(g,[[u+.5,r*.19],[u+1,0],[u+2.4,-r*.37]],'#fa5423',.71);
  }
  line(g,[[0,-r],[len,-r]],'#ffcd71',1.12);
  ellipse(g,'#201d2a',len,0,r*.63,r*1.11);
  ellipse(g,'#c77442',len,0,r*.49,r*.87);
  arc(g,len,0,r*.29,r*.59,.4,5.65,'#633232',.89);
  line(g,[[len-1,0],[len+1,1],[len+1.3,r*.79]],'#472130',1);
  g.restore();
}

const pit=carve(110,46,32,g=>{
  const rng=randomFrom(580);
  ellipse(g,'#110e19',0,0,39,21);
  stones(g,false);
  ellipse(g,'#a52e21',0,0,31,14);
  for(let i=0;i<115;i++){
    const a=rng()*TAU,r=Math.sqrt(rng())*30;
    const x=r*Math.cos(a),y=r*.48*Math.sin(a),w=1+rng()*3;
    ellipse(g,i%5?'#431e29':'#ff822a',x,y,w,w*.67);
    pixel(g,x-w*.68,y-1,w,1,i%3?'#e74320':'#ffcb50');
  }
  timber(g,[-20,-7],[22,-5],4.4,92);
  timber(g,[18,-11],[-21,4],4.8,43);
});
const cross=carve(86,28,26,g=>{
  timber(g,[-16,-3],[23,6],5.6,193);
  timber(g,[19,-7],[-21,9],5.5,176);
});
const front=carve(106,36,32,g=>{
  timber(g,[-15,4],[16,9],4.3,39);
  stones(g,true);
});
const firelight=carve(106,39,30,g=>wash(g,0,-5,53,29,'#ff8b259f'),1);

export function fire(g,env){
  pit(g,0,0);
  drawCampFlame(g,env,false);
  cross(g,0,-8);
  drawCampFlame(g,env,true);
  front(g,0,0);
  if(graphics.light){
    g.save();g.globalCompositeOperation='screen';
    g.globalAlpha*=campHeat(env.time,env.reduced)*.68;
    firelight(g,0,0);g.restore();
  }
}
