import {clamp,ellipse,pixel,polygon,randomFrom} from '../engine/pixels.js';
import {dryCreekEdge,landmarks,snowPass,snowRoutes,trailWidth} from './snow-expansion.js';
import {arc,diamond,outline,TAU} from './tong-mon/inlay-art.js';
import {field} from './tong-mon/terrain-field.js';

const pitch=.58;
const line=(g,p,c,w=.8)=>outline(g,p,c,w,false);
const lower=(p,depth)=>p.map(([x,y])=>[x,y+depth]);
const stone=['#89989e','#93a5ad','#8d9fae','#a2aaa9','#97aab6'];
const centers=[[445,316],[snowPass.x,snowPass.y+45],...landmarks.map(o=>[o.x,o.y])];

// Distances are measured before foreshortening. Sample a short distance
// either side of a bend for the tangent, so both wheels take the corner.
function survey(route,widthAt=trailWidth) {
  const marks=[0];
  for(let i=1;i<route.length;i++) {
    const [x,y]=route[i],[a,b]=route[i-1];
    marks.push(marks[i-1]+Math.hypot(x-a,(y-b)/pitch));
  }
  let i=1;
  function sample(d) {
    while(i<marks.length-1 && marks[i]<d) i++;
    while(i>1 && marks[i-1]>d) i--;
    const [x,y]=route[i-1],[u,v]=route[i];
    const t=clamp((d-marks[i-1])/(marks[i]-marks[i-1]||1),0,1);
    return [x+(u-x)*t,y+(v-y)*t];
  }
  const points=[];
  for(let dist=3;dist<marks.at(-1);dist+=13) {
    const [a,b]=sample(dist-12),[u,v]=sample(dist+12),[cx,cy]=sample(dist);
    const len=Math.hypot(u-a,(v-b)/pitch);
    if(len<1) continue;
    const dx=(u-a)/len,dy=(v-b)/(pitch*len);
    const x=(a+2*cx+u)*.25,y=(b+2*cy+v)*.25;
    const point=(forward,across)=>[x+dx*forward-dy*across,y+pitch*(dy*forward+dx*across)];
    // Convert the map's perpendicular half-width into the distance
    // along the projected normal (the axes are no longer orthogonal).
    const w=widthAt(x,y)*Math.hypot(dx,dy*pitch)/pitch;
    points.push({x,y,point,w,drift:2.9*Math.sin(dist*.018)+1.2*Math.cos(dist*.031)});
  }
  return points;
}

// Ground-plane ashlar, with a broken corner, a hairline fault, and a
// leeward pocket of snow caught just below the upper bevel.
function slab(g,point,offset,h,w,rand,tones=stone) {
  const twist=(rand()-.5)*.46;
  const at=(a,b)=>point((a+twist*b)*h,offset+(b-twist*a)*w);
  const a=.73+rand()*.2,b=.16+rand()*.39;
  const face=[at(-.98,-a),at(-a,-1),at(1-b,-.92),at(1,-b),at(.94,.3+.62*rand()),
    at(.31+rand()*.5,.99),at(-b,.96),at(-b-.09,.78),at(-a,.85),at(-1,.52)];
  polygon(g,'#384b626c',lower(face,1.6));
  polygon(g,'#54677b',lower(face,.94));
  polygon(g,tones[Math.floor(rand()*tones.length)],face);
  const top=face.reduce((p,q)=>p[1]<q[1]?p:q);
  const center=at(0,0);
  for(let i=0;i<face.length;i++) {
    const start=face[i],end=face[(i+1)%face.length];
    const light=end[0]-start[0]+(start[1]-end[1])*.44;
    if(light>.3) {
      const [x,y]=start,[u,v]=end;
      polygon(g,'#f8fffa45',[start,end,[(u+center[0])*.5,(v+center[1])*.5],
        [x+(center[0]-x)*.22,y+(center[1]-y)*.22]]);
      line(g,[start,end],'#e3f5fbcd');
    }
  }
  if(rand()<.43) {
    const crack=[top,at(-.18,-.27),at(.04,-.11),at(.11,.44)];
    line(g,lower(crack,.78),'#d9e2dc91');
    line(g,crack,'#465c76bf');
  }
  for(let i=0;i<4;i++) pixel(g,...at(rand()-.5,rand()-.5),1+rand()*1.5,1,i%2?'#d2ddd975':'#36465a52');
  if(tones===stone && rand()<.49) {
    const cap=[face[0],face[1],face[2],at(.47,-.64),at(.16,-.67),at(-.2,-.44),at(-.73,-.27)];
    polygon(g,'#637e9989',lower(cap,.85));
    polygon(g,'#e1edf3',cap);
  }
}

// Snow displaced by the runners leaves a darker band on the inside and
// a shallow wind lip outside. Keep both edges broken around intersections.
function shoulder(g,point,w,s,rand) {
  const at=(u,v)=>point(u,s*(w+v));
  const h=1.5+rand()*4.5;
  const ridge=[at(-9,1),at(-7,0),at(-6+rand()*3,-h),at(-2,-h+.7),at(rand()*5,-h-.4),at(7,1),at(10,2)];
  const back=[at(5,3),at(3,h+3),at(-3,h+1),at(-8,3)];
  polygon(g,'#50698855',lower([...ridge,...back],1.6));
  polygon(g,'#dcecf6b0',[...ridge,...back]);
  line(g,ridge.slice(1,6),'#f8fcffc9');
  const grit=at(rand()*7-3,-4-rand()*3);
  for(let i=0;i<6;i++) {
    const x=grit[0]+rand()*9-5,y=grit[1]+rand()*5-3;
    pixel(g,x,y+1,rand()*2+1,1,'#36496065');
    if(i%2===0) pixel(g,x-.45,y,1.5,1,'#d9e6eea8');
  }
}

// Intermittent crust still clings between the ruts and glazes the old
// roadbed. Ripples cross both tracks in the same prevailing wind.
function crust(g,x,y,rand) {
  const w=4+rand()*5,d=rand()*2.4+1;
  const cap=[[x-w,y+.2],[x-.61*w,y-d*.3],[x-.31*w,y-d],[x,y-d*.56],
    [x+w*.4,y-d*.78],[x+w,y-.3],[x+w*.14,y+d*.44],[x-.53*w,y+d*.35]];
  polygon(g,'#64778546',lower(cap,.89));
  polygon(g,'#dbe9ed88',cap);
  line(g,cap.slice(0,4),'#f4f7f7ab');
  for(let i=0;i<4;i++) {
    pixel(g,x+(rand()-.5)*w*1.5,y+(rand()-.5)*d*1.7,rand()*2.5+.65,1,i%2?'#73869970':'#e7f4fcaa');
  }
}

function paw(g,point,step) {
  const side=step%2?1.55:-1.55;
  const [x,y]=point(0,side);
  ellipse(g,'#e8f3f291',x+.34,y+.73,1.95,1.16);
  ellipse(g,'#3f556e96',x,y,1.86,1.08);
  for(const d of [-1,0,1]) {
    const [a,b]=point(d?2.33:2.8,side+d*1.72);
    ellipse(g,'#3b536b96',a,b,.89,.62);
  }
}

// A few buried courses survive around the old waystones at trail forks.
// Leave spaces in the rings where the center of the road has sunk away.
function fork(g,x,y,w,rand) {
  const r=Math.min(w*.82,14);
  ellipse(g,'#465b7352',x,y+.45,r+1,(r+1)*pitch);
  const at=(t,d)=>[x+Math.cos(t)*d,y+pitch*Math.sin(t)*d];
  const turn=rand()*TAU;
  for(let i=0;i<12;i++) {
    const a=turn+i*TAU/12,b=a+.47;
    const inside=r*(.53+rand()*.11);
    if(rand()<.19) continue;
    const ring=[at(a,r),at(b,r),at(b,inside),at(a,inside)];
    polygon(g,'#4d6379',lower(ring,.89));
    polygon(g,stone[i%stone.length],ring);
    line(g,[ring[0],ring[1]],'#e4eff6ca');
    if(i%3===0) line(g,[ring[2],ring[3]],'#d4b988');
    if(rand()<.25) {
      const cap=[ring[0],at(a+.3,r*1.06),ring[1],at(b-.11,inside*.97),at(a+.08,r*.77)];
      polygon(g,'#d9e9ef',cap);
    }
  }
  ellipse(g,'#566d7d',x,y,r*.51,r*.51*pitch);
  arc(g,x,y,r*.45,r*.45*pitch,.3,5.1,'#d5be91',.74);
  diamond(g,x,y,r*.4,r*.25,'#dec799');
  diamond(g,x,y,r*.31,r*.18,'#315968');
  diamond(g,x,y,r*.15,r*.09,'#bbded7');
  line(g,[at(turn,r),at(turn+.1,r*.45),at(turn,r*.27)],'#3a4b5f',.86);
}

export function paintSnowRoads(g,riverX,snow,distance,blocked) {
  const routes=snowRoutes(riverX);
  const nodes=new Map();
  for(const route of routes) {
    route.forEach(([x,y],i)=>{
      const key=x+','+y;
      if(!nodes.has(key)) nodes.set(key,{x,y,links:0});
      nodes.get(key).links+=i===0 || i===route.length-1?1:2;
    });
  }
  const forks=[...nodes.values()].filter(n=>n.links>=3);
  const free=(x,y)=>snow(x,y) && dryCreekEdge(x,y)>26 && !blocked?.(x,y);
  const clear=(x,y,r)=>free(x,y) && free(x-r,y) && free(x+r,y) && free(x,y-r*pitch) && free(x,y+r*pitch)
    && free(x-r*.8,y-r*.8*pitch) && free(x+r*.8,y-r*.8*pitch)
    && free(x-r*.8,y+r*.8*pitch) && free(x+r*.8,y+r*.8*pitch);
  const rand=randomFrom(581),wind=randomFrom(8043);
  g.save();
  g.lineJoin='round';
  for(const route of routes) {
    const samples=survey(route);
    let gait=0;
    for(let i=0;i<samples.length;i++) {
      const {x,y,point,w,drift}=samples[i];
      if(!free(x,y)) { gait=0; continue; }
      const near=forks.some(n=>Math.abs(x-n.x)<23 && Math.abs(y-n.y)<16);
      const court=centers.some(([u,v])=>Math.abs(x-u)<145 && Math.abs(y-v)<139);
      const exposure=field(x*.011,y*.019,903);
      const next=samples[i+1];
      if(!near && wind()<.26 && clear(x,y,9)) crust(g,x,y,wind);
      if(!near && exposure>.46 && rand()<(court?.29:.12) && clear(x,y,14)) {
        slab(g,point,rand()*3-1.5,5+rand(),Math.min(w*.77,8+rand()*6),rand);
        continue;
      }
      for(const s of [-1,1]) {
        const outer=w*(.96+rand()*.22),[a,b]=point(0,s*outer);
        if(!near && rand()<.43 && distance(a,b)>trailWidth(a,b)*.8 && clear(a,b,12)) {
          shoulder(g,point,outer,s,rand);
        }
        if(near) continue;
        // Hard-packed wheel ruts occasionally disappear under blown powder.
        const d=s*clamp(w*.4,4.5,7.8);
        if(next && exposure<.71 && rand()<.77 && free(...next.point(0,d+next.drift))) {
          const p=[point(0,d+drift),point(6.5,d+(drift+next.drift)*.5+rand()-.5),next.point(0,d+next.drift)];
          if(clear(...p[0],2) && clear(...p[1],2) && clear(...p[2],2)) {
            line(g,p,'#53566a32',2+rand()*2.2);
            line(g,lower(p,1.14),'#ecf5fb62',.82);
          }
        }
        const off=d+(rand()-.5)*4;
        if(exposure>(court?.31:.59) && rand()<(court?.86:.74) && clear(...point(0,off),9)) {
          slab(g,point,off,3.5+rand()*2.76,Math.min(Math.abs(d)-.5,3.2+rand()*4.44),rand);
        } else {
          const rut=point(rand()*8-4,d+drift);
          if(!clear(...rut,6)) continue;
          const [u,v]=rut;
          const r=rand()*4+1.5;
          polygon(g,'#7661503f',[[u-r,v],[u,v-r*.44],[u+r,v-.3],[u+.37*r,v+r*.16],[u-.4*r,v+r*.35]]);
          pixel(g,u-r*.5,v,r*.9,1,'#3b4f6554');
          pixel(g,u+r*.3,v+1,r*.36,1,'#dee7e994');
          if(rand()<.33) pixel(g,u-r,v+1,r*.72,1,'#f1f5f7a4');
        }
      }
      if(!near && !court && exposure<.48 && rand()<.075) gait=4+Math.floor(rand()*5);
      if(gait>0 && !near && clear(x,y,4)) paw(g,point,gait--);
    }
  }
  for(const {x,y} of forks) {
    const w=trailWidth(x,y);
    if(clear(x,y,w)) fork(g,x,y,w,rand);
  }
  g.restore();
}
export {survey as surveyRoad,slab as layRoadStone};
