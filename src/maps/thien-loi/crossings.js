import {canvas,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {outline,diamond,wash} from '../tong-mon/inlay-art.js';
import {jewel} from '../tong-mon/seal-stone-art.js';
import {bridgeOffset} from '../tong-mon/bridges.js';
import {locate} from './bridge-contact.js';
import {railOffset,railPosts,landscape} from './layout.js';
import {project,terrainHeightAt,visiblePlan} from './elevation.js';
import {sillPoint,apronLength} from './road-plan.js';
import {thunderKey} from './pilgrim-road.js';
import {pylon} from './bridge-posts.js';

const ink='#12132e',brass='#c69965',ice='#99edff';
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const shift=(points,height)=>points.map(([x,y])=>[x,y+height]);
const slabs=['#4d5576','#596582','#5e6883','#657388','#707e95'];

export function station(b,d,s=0,z=0){
  const [x,y]=bridgeOffset(b.along(d),s);
  return project(x,y,z);
}

// Fan the approach out over a stone footing. Its visible thickness dies
// away at the first road joint, not at the last lamp.
function threshold(g,b,d,dir){
  const n=Math.round(apronLength(b)/13);
  const at=(i,f)=>project(...sillPoint(b,d,dir,i/n,f));
  const rand=randomFrom(Math.round(d*37));
  const band=i=>.34+((b.width>120 ? .285 : .76)-.34)*i/n;
  const lip=(i,s,h)=>{
    const [x,y]=at(i,s);
    return [x,y+h*(1-i/n)];
  };
  const [x,y]=at(0,0);
  wash(g,x,y+3,b.width*.93,59,'#10162a9c');
  for(const s of [-1,1]){
    const rim=Array.from({length:n+1},(_,j)=>at(j,s));
    const toe=Array.from({length:n+1},(_,j)=>lip(j,s,14));
    polygon(g,'#181e36',[...rim,...toe.reverse()]);
    line(g,Array.from({length:n+1},(_,j)=>lip(j,s,9)),'#3e4964',4);
  }
  for(let j=n-1;j>=0;j--){
    const a=band(j),c=band(j+1);
    const course=[at(j,-1),at(j,1),at(j+1,1),at(j+1,-1)];
    polygon(g,ink,course);outline(g,course,ink,1.5);
    const cut=course[0][1]+course[1][1]<course[3][1]+course[2][1]?[0,1]:[3,2];
    for(const s of [-1,1]){
      const slab=[at(j,s*a),at(j,s),at(j+1,s),at(j+1,s*c)];
      polygon(g,slabs[(j+(s+1)/2)%slabs.length],slab);
      line(g,[slab[cut[0]],slab[cut[1]]],'#bccce1ab',2.5);
      outline(g,slab,'#282d49',1.2);
      for(let k=0;k<5;k++){
        const f=j+.14+rand()*.71,w=s*(band(f)+(.75-band(f))*rand());
        line(g,[at(f,w),at(f+.15,w+s*.04)],k%2?'#c8d7ea57':'#1f243c55',1);
      }
    }
    const slab=[at(j,-a),at(j,a),at(j+1,c),at(j+1,-c)];
    polygon(g,j===0?'#232541':j%2?'#374368':'#404968',slab);
    line(g,[slab[cut[0]],slab[cut[1]]],'#8290b1',1.7);
    line(g,slab.slice(0,2),'#1a203e',1);
    for(const s of [-1,1]){
      const edge=[at(j,s*a),at(j+1,s*c)];
      line(g,edge,ink,3.4);line(g,edge,brass,1.4);
    }
  }
  // Capstones cast a narrow return toward the viewer. Their brass fillets
  // carry on to the two bronze bands in the road.
  for(const s of [-1,1]){
    for(let i=0;i<n;i++){
      const trim=[at(i,s),at(i,s*.76),at(i+1,s*.76),at(i+1,s)];
      polygon(g,'#222843',shift(trim,3));
      polygon(g,i%2?'#4b5571':'#5e6981',trim);
      line(g,trim.slice(1,4),'#9ba9c9',2.2);outline(g,trim,ink,1.1);
      line(g,trim.slice(1,3),'#cfaa74',1.25);
    }
    const [x,y]=at(0,s*railOffset(b)/(b.width/2+3));
    wash(g,x+2,y+3,24,12,'#12162dee');
  }
  const mid=n*.58;
  const size=b.width>120 ? .62 : .88;
  thunderKey(g,(t,f)=>at(mid+(t-.5)*2.48,f*size));
  for(const s of [-1,1]){
    line(g,[at(mid-.49,.29*s*size),at(mid,.41*s*size),at(mid+.49,.29*s*size)],brass,1.3);
  }
}

function railing(g,b,pts,side,near,foot){
  for(let i=1;i<pts.length;i++){
    const a=pts[i-1],len=pts[i]-a;
    if(near!==undefined&&(near<a-85||near>pts[i]+85))continue;
    const bar=z=>Array.from({length:9},(_,j)=>station(b,a+len*j/8,side,z));
    const rail=bar(20);
    if(foot!==undefined&&rail.every(([,y])=>y+20<=foot))continue;
    line(g,bar(6),ink,4);line(g,bar(7),'#756990',1.6);
    for(const f of [.25,.5,.75]){
      const [x,y]=station(b,a+f*len,side);
      g.fillStyle=ink;g.fillRect(x-3.4,y-20,7,19);
      g.fillStyle='#505674';g.fillRect(x-2.4,y-19,4,15);
      g.fillStyle='#a5b6cb';g.fillRect(x-2.4,y-18,1.3,15);
      g.fillStyle=brass;g.fillRect(x-3,y-16,6,1.4);
      if(f===.5)jewel(g,x,y-12,3.5,4.6,ice);
    }
    line(g,rail,ink,10);line(g,rail,'#53587e',7);
    line(g,shift(rail,1.6),'#272542',2);
    line(g,shift(rail,-2.6),'#c3cfe1',1.55);
    line(g,shift(rail,-.7),'#c69e66',1.3);
  }
}
// Clip only the suspended masonry to open sky. A soft lip hides the last
// links at an irregular bank, even where the deck approaches obliquely.
function maskBank(g,l,t,w,h){
  const {bank}=landscape(),mask=canvas(Math.ceil(w/4),Math.ceil(h/4));
  const ctx=mask.getContext('2d'),data=ctx.createImageData(mask.width,mask.height);
  for(let j=0;j<mask.height;j++){
    const {y}=visiblePlan({x:l+w/2,y:t+4*j+2,width:0,height:0});
    for(let i=0;i<mask.width;i++)
      data.data[4*(j*mask.width+i)+3]=(-bank(l+4*i+2,y)+6)*18;
  }
  ctx.putImageData(data,0,0);
  g.save();g.globalCompositeOperation='destination-in';
  g.drawImage(mask,l,t,mask.width*4,mask.height*4);g.restore();
}
function paint(g,b,l,t,w,h){
  g.lineJoin='round';
  // For steep flights, shorten the tread until the vertical face is
  // shallow enough for the foot projection. Gentle spans retain long pavers.
  const {start,end,width}=b,r=width/2,side=railOffset(b);
  const span=end-start,rand=randomFrom(Math.floor(start*53));
  const pts=railPosts(b);
  const riseAt=d=>{const p=b.along(d);return terrainHeightAt(p.x,p.y);};
  const rise=riseAt(end)-riseAt(start);
  const n=Math.max(Math.ceil(span/22),Math.ceil(Math.abs(rise)*.29));
  const at=(i,s,z=0)=>station(b,start+span*i/n,s,z);
  const rail=(s,z)=>Array.from({length:n+1},(_,i)=>at(i,s,z));
  const face=Math.sign(b.along((start+end)/2).tx)||1;
  const across=Math.abs(b.along((start+end)/2).tx);
  const transverse=across>.46;
  // A pair of ribs carries each end into the bank. Sloping spans expose
  // the side wall progressively as they turn away from the viewing axis.
  if(transverse)for(let j=1;j<pts.length;j++){
    const a=pts[j-1],len=pts[j]-a;
    const arch=Array.from({length:19},(_,i)=>{
      const f=i/18;
      return station(b,a+len*f,face*r,-55+31*Math.sqrt(4*f*(1-f)));
    });
    polygon(g,'#242944',[station(b,a,face*r),station(b,a+len,face*r),...arch.slice().reverse()]);
    line(g,arch,ink,7);line(g,arch,'#535979',4);line(g,shift(arch,-1.7),'#ada0a3',1.3);
    for(const i of [1,3,6,9,12,15,17]){
      const [x,y]=arch[i];
      line(g,[[x,y-3],[x+face*(i-9)*.53,y-11]],'#161b36',1.5);
    }
    const [x,y]=arch[0];
    polygon(g,ink,[[x-10,y-27],[x+10,y-27],[x+6,y],[x,y+6],[x-6,y]]);
    polygon(g,'#41486b',[[x-8,y-26],[x+7,y-26],[x+5,y-2],[x,y+3],[x-5,y-2]]);
    diamond(g,x,y-12,3.4,7,brass);
  }
  if(b.chained&&transverse){
    const anchor=Math.min(span*.2,111),count=Math.ceil((span-2*anchor)/13);
    const links=Array.from({length:count+1},(_,i)=>{
      const f=i/count;
      return station(b,start+anchor+(span-2*anchor)*f,face*r,-14-312*f*(1-f));
    });
    for(let j=1;j<links.length;j++){
      const [x,y]=links[j-1],[a,c]=links[j];
      g.save();g.translate((x+a)/2,(y+c)/2);g.rotate(Math.atan2(c-y,a-x));
      g.beginPath();g.ellipse(0,0,Math.hypot(a-x,c-y)/2+2,j%2?4:1,0,0,Math.PI*2);
      g.strokeStyle=ink;g.lineWidth=5;g.stroke();g.strokeStyle=j%6?'#8587a8':brass;g.lineWidth=2;g.stroke();g.restore();
    }
  }
  if(across>.04){
    const edge=face*r;
    polygon(g,'#323854',[...rail(edge,0),...rail(edge,-17).reverse()]);
    for(const [z,c,w] of [[-16,ink,10],[-15,'#535979',6],[-13,brass,1.3]])line(g,rail(edge,z),c,w);
    maskBank(g,l,t,w,h);
  }
  threshold(g,b,start,-1);threshold(g,b,end,1);
  polygon(g,ink,[...rail(-r,0),...rail(r,0).reverse()]);
  const m=r*.34;
  const interval=Math.max(4,Math.round(n*111/span));
  for(let i=0;i<n;i++){
    const step=riseAt(start+span*(i+1)/n)-riseAt(start+span*i/n);
    // Divide the lift equally around the foot plane. One vertical
    // return joins adjacent tread edges instead of stretching the inlay.
    const top=(f,s)=>at(i+f,s,step*(.5-f));
    for(const [a,c] of [[-r,-m],[-m,m],[m,r]]){
      const band=a===-m;
      const slab=[top(0,a),top(0,c),top(1,c),top(1,a)];
      polygon(g,band?(i%2?'#323b60':'#374367'):slabs[Math.floor(rand()*4)],slab);
      line(g,[slab[3],slab[2]],band?'#747fa4':'#aab9d4',2.2);
      outline(g,slab,'#242641',1.15);
      for(let k=0;k<3;k++){
        const f=.18+rand()*.62,u=a+(c-a)*(.17+.62*rand());
        line(g,[top(f,u),top(f+.1,u+2)],k%2?'#c9d9f12f':'#0b102343',.9);
      }
      if(step>.08){
        const next=i===n-1?0:riseAt(start+span*(i+2)/n)-riseAt(start+span*(i+1)/n);
        const lip=[slab[3],slab[2],at(i+1,c,next/2),at(i+1,a,next/2)];
        polygon(g,band?'#161d36':'#262c46',lip);
        line(g,lip.slice(0,2),ink,1);
      }
    }
    if(i%interval===Math.floor(interval/2)){
      const crest=[top(.06,0),top(.5,m*.66),top(.94,0),top(.5,-m*.66)];
      polygon(g,'#202441',crest);outline(g,crest,brass,1.35);
      polygon(g,ice,[top(.26,0),top(.5,m*.29),top(.74,0),top(.5,-m*.29)]);
      for(const s of [-1,1])line(g,[top(.2,m*.66*s),top(.5,m*.9*s),top(.8,m*.66*s)],brass);
    }
  }
  for(const s of [-1,1]){
    line(g,rail(s*m,0),ink,4);
    line(g,rail(s*m,0),brass,1.6);
    line(g,rail(s*(m+4),0),'#bbbfe194',1);
    line(g,rail(s*(side-7),0),'#14142b6b',11);
    line(g,rail(s*side,0),ink,14);
    line(g,rail(s*side,3),'#797997',8);
    line(g,rail(s*side,4),brass,1.4);
  }
  for(const s of [-face,face])railing(g,b,pts,s*side);
  const posts=pts.flatMap(d=>[-1,1].map(s=>[...station(b,d,s*side),d===start||d===end]));
  for(const p of posts.sort((a,b)=>a[1]-b[1]))pylon(g,...p);
}
export function crossings(bridges){
  const cache=new Map();
  const spans=bridges.map(b=>{
    const points=railPosts(b).map(d=>station(b,d)),xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    const pad=Math.max(112,b.width);
    const l=Math.floor(Math.min(...xs)-pad),t=Math.floor(Math.min(...ys)-169);
    const w=Math.ceil(Math.max(...xs)+pad-l),h=Math.ceil(Math.max(...ys)+246-t);
    return {b,l,t,w,h};
  });
  function draw(g,view,time){
    for(const {b,l,t,w,h} of spans){
      if(l>view.x+view.width||t>view.y+view.height||l+w<view.x||t+h<view.y)continue;
      let image=cache.get(b);
      if(!image){
        const scale=Math.min(2,Math.sqrt(2900000/(w*h)));
        image=canvas(Math.ceil(w*scale),Math.ceil(h*scale));
        const ctx=image.getContext('2d');
        ctx.scale(image.width/w,image.height/h);ctx.translate(-l,-t);paint(ctx,b,l,t,w,h);
      }
      cache.delete(b);cache.set(b,image);
      if(cache.size>4)cache.delete(cache.keys().next().value);
      g.drawImage(image,l,t,w,h);
      if(graphics.light)for(const d of [b.start,b.end])for(const s of [-1,1]){
        const [x,y]=station(b,d,s*railOffset(b),51);
        const radius=34+4*Math.sin(time*2+d);
        wash(g,x,y,radius,radius,'#67baff89');
      }
    }
  }
  // Repaint only the balusters that can occlude the actor's feet. The
  // static deck already carries the rest, including distant rail shadows.
  draw.front=(g,view,hero)=>{
    if(!hero)return;
    const [x,y]=project(hero.x,hero.y);
    for(const {b,l,t,w,h} of spans){
      if(x<l||x>l+w||y<t||y>t+h)continue;
      const {side:lateral,d:position}=locate(b,hero.x,hero.y);
      const side=Math.sign(lateral)*railOffset(b);
      if(!side||position<b.start-75||position>b.end+75||Math.abs(lateral-side)>48)continue;
      const pts=railPosts(b);
      // Depth is measured at the foot of each upright, including on
      // straight northbound spans where neither rail is always in front.
      g.save();g.beginPath();g.rect(x-33,y-65,66,71);g.clip();
      g.save();g.beginPath();g.rect(x-33,y-25,66,31);g.clip();
      g.globalAlpha*=.74;
      railing(g,b,pts,side,position,y);
      g.restore();
      for(const d of pts){
        if(Math.abs(position-d)>85)continue;
        const [u,v]=station(b,d,side);
        const end=d===b.start||d===b.end;
        if(v<=y||v-y>(end?68:42)||Math.abs(u-x)>46)continue;
        g.save();g.globalAlpha*=.79*Math.min(1,(v-y)/7);
        pylon(g,u,v,end);
        g.restore();
      }
      g.restore();
    }
  };
  return draw;
}

