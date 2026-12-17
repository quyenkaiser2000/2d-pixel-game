import {canvas,ellipse,pixel,polygon,randomFrom} from '../engine/pixels.js';
import {contour,outline,path,wash} from './tong-mon/inlay-art.js';
import {distantPine} from './tong-mon/van-kiem-trees.js';

const sky='#e9f7ff';
function cap(g,rim,rng,depth) {
  const snow=rim.map(([x,y])=>[x,y-depth*(.4+rng()*.6)]);
  for(const [dy,fill] of [[depth,'#7296b6'],[depth*.57,'#afd0e3'],[0,sky]]) {
    contour(g,snow.map(([x,y])=>[x,y+dy]),true,.28);
    g.fillStyle=fill;
    g.fill();
  }
  outline(g,snow.slice(0,3),'#fffef9',.8,false);
}

// A recessed shoulder, exposed rock planes and a slab of snow all follow
// the same irregular perimeter. Wall fissures run down the slope.
function spur(g,x,y,w,d,h,rng) {
  const lean=w*(rng()-.5)*.55;
  const a=.29+.48*rng();
  const corners=[[-1,-.22],[-.68,-.78],[.03,-1],[.76,-.71],[1,-.09],[.77,.66],[.25,.93],[-.43,.85],[-.83,.48]];
  const ring=(t,s)=>corners.map(([u,v])=>[
    x+lean*t+w*s*(u+(rng()-.5)*.12),y-t*h+d*s*(v+(rng()-.5)*.25)]);
  const bottom=ring(0,1),mid=ring(.41,.86),top=ring(1,a);
  const slope=(rng()-.5)*Math.min(h*.65,w*.9);
  for(const p of top) p[1]+=slope*(p[0]-x-lean)/w;
  for(let i=4;i<9;i++) {
    const j=(i+1)%9;
    const plane=[top[i],top[j],mid[j],bottom[j],bottom[i],mid[i]];
    const shade=g.createLinearGradient(x,y-h,x,y+d);
    shade.addColorStop(0,['#344661','#475c77','#607f99','#7795ae','#8dabc4'][i-4]);
    shade.addColorStop(.72,['#172947','#293d57','#354f69','#45657d','#52758c'][i-4]);
    shade.addColorStop(1,'#30455d');
    polygon(g,shade,plane);
    g.save();
    path(g,plane);
    g.clip();
    const face=(t,z)=>{
      const u=z<.59?top:mid, v=z<.59?mid:bottom, f=z<.59?z/.59:(z-.59)/.41;
      return [0,1].map(k=>(u[i][k]*(1-t)+u[j][k]*t)*(1-f)+(v[i][k]*(1-t)+v[j][k]*t)*f);
    };
    for(let q=0;q<7;q++) {
      const s=rng(),t=rng()*.46;
      polygon(g,q%2?'#a4d4ed30':'#0d1b3939',[face(s,t),face(s+.08+rng()*.26,t-.1),
        face(s+.08,t+.29),face(s+.13,t+.38),face(s-.06,.81+rng()*.18),face(s,t+.35)]);
    }
    const k=rng()*.45+.14;
    const cleft=[face(.04,k),face(.5,k+.04),face(.73,k),face(1,k-.09)];
    outline(g,cleft,'#202e47b8',.87,false);
    outline(g,cleft.map(([u,v])=>[u,v+1]),'#9ec1d081',.64,false);
    for(let q=0;q<h*.3;q++) {
      const [u,v]=face(rng(),rng());
      pixel(g,u,v,1,1+2*rng(),q%2?'#bbdef746':'#0a203959');
    }
    g.restore();
  }
  cap(g,top,rng,Math.min(h*.18,2+w*.12));
  if(h<28) return;
  for(let i=0;i<5;i++) {
    const [ax,ay]=top[6], [bx,by]=top[7], f=rng();
    const u=ax+(bx-ax)*f,v=ay+(by-ay)*f,len=2+rng()*h*.19;
    polygon(g,'#81bcdfb8',[[u-1.2,v],[u+1,v],[u-.26,v+len]]);
    outline(g,[[u-.5,v],[u-.4,v+len*.67]],'#e8ffffd1',.6,false);
  }
  for(let i=0;i<w*.4;i++) {
    const u=x+lean+(rng()-.5)*w*a*1.5;
    pixel(g,u,y-h-d*.09+(rng()-.5)*d*.55,1+rng()*5,1,'#95b2ce86');
  }
}

export function cragArt(g,item) {
  const {rx,ry,height}=item,rng=randomFrom(item.x*881+item.y);
  const ridge=(u)=>Math.sqrt(Math.max(.01,1-u*u));
  const peak=rng()*.58-.29;
  // Rear spires emerge through a bank of mist above a lower belt of ledges.
  for(let pass=0;pass<3;pass++) {
    const n=Math.max(3,Math.round(rx/[48,31,17][pass]+rng()*2));
    let start=-1;
    for(let i=0;i<n;i++) {
      const end=i===n-1?1:(i+1+(rng()-.5)*.66)*2/n-1;
      const u=(start+end)/2, t=ridge(u);
      const w=Math.min(rx*(1-Math.abs(u))+2,rx*(end-start)*(.84+rng()*.39));
      start=end;
      const d=Math.max(5,ry*t*(.37+.19*rng()));
      const x=u*rx,y=(pass-1)*ry*t*.61;
      const h=height*(.58+.48*rng())*t*(1-.47*Math.abs(u-peak))*[1,.59,.23][pass];
      spur(g,x,y,w,d,h,rng);
      if(pass>0 && rng()<.26 && h>18) {
        const s=.15+rng()*.24;
        g.save();
        g.translate(x,y-h-1);
        g.scale(s*(i%2?-1:1),-s);
        distantPine(g,rng);
        g.restore();
      }
    }
    if(!pass) wash(g,-rx*.04,-height*.53,rx,height*.63,'#a5dff78a');
  }
  for(let i=0;i<47;i++) {
    const u=rng()*1.96-.98,x=u*rx,y=ry*ridge(u)*(.85+.2*rng());
    const s=1+5*rng();
    ellipse(g,'#617b967c',x+1,y+1,s*1.6,s*.68);
    if(i%4===0) spur(g,x,y,s*1.8,s*.9,s*1.56,rng);
    else ellipse(g,'#d3e4eb',x,y,s,s*.55);
  }
}

const rocks=[];
export function drawSnowRock(g,{x,y,size}) {
  const key=Math.abs(Math.round(x+y))%9;
  if(!rocks[key]) {
    const img=canvas(90,72),p=img.getContext('2d'),rng=randomFrom(key*7481+345);
    p.setTransform(2,0,0,2,45,54);
    spur(p,0,0,14+rng()*3,6+rng()*2,13+7*rng(),rng);
    spur(p,key%2?-10:10,3,5+rng()*4,3,4+rng()*6,rng);
    rocks[key]=img;
  }
  g.drawImage(rocks[key],x-22.5*size,y-27*size,45*size,36*size);
}
