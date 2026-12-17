import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {bridgeOffset} from './bridges.js';
import {roads} from './layout.js';
import {libraryExit} from './island-layout.js';
import {outline} from './inlay-art.js';

const pitch=.62;
const ink='#31293e';
const flag=['#868196','#968ba0','#978fa3','#8f859c','#827e94','#918aa0'];
const pale=['#a29cb2','#a8a2b4','#a29aaa','#aea6b8'];
const at=([x,y],[u,v],t)=>[x+t*(u-x),y+t*(v-y)];
const lift=([x,y],z)=>[x,y-z];
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);

// Round the bends in the horizontal plane and project each cross-section
// once. Neighbouring flagstones then share the joint, even on tight bends.
export function archiveCircuitSections() {
  const {points,width}=roads.find(road=>road.id==='archive-circuit');
  const radius=width+2;
  const curved=[points[0]];
  for(let i=1;i<points.length-1;i++) {
    const p=points[i],a=at(points[i-1],p,.59),b=at(p,points[i+1],.41);
    for(let j=0;j<=9;j++) curved.push(at(at(a,p,j/9),at(p,b,j/9),j/9));
  }
  curved.push(points.at(-1));
  const length=[0];
  for(let i=1;i<curved.length;i++) {
    const [x,y]=curved[i],[a,b]=curved[i-1];
    length.push(length.at(-1)+Math.hypot(x-a,(y-b)/pitch));
  }
  const count=Math.ceil(length.at(-1)/17);
  let k=1;
  const samples=Array.from({length:count+1},(_,j)=>{
    const v=length.at(-1)*(j/count);
    while(k<length.length-1 && v>length[k]) k++;
    return at(curved[k-1],curved[k],(v-length[k-1])/(length[k]-length[k-1]));
  });
  return samples.map(([x,y],i)=>{
    // Both landings meet the cut in the coping. The east facing is oblique.
    if(i===0) return t=>[x,y-t*16];
    if(i===count) return t=>[x+21*t,y-10.15*t];
    const [u,v]=samples[Math.max(i-1,0)],[a,b]=samples[Math.min(i+1,count)];
    const angle=Math.atan2((b-v)/pitch,a-u);
    const dx=-Math.sin(angle)*radius,dy=Math.cos(angle)*radius*pitch;
    return t=>[x+t*dx,y+t*dy];
  });
}

// A flat landing supports both ends of the cheeks. Below it the returns
// narrow into the bridge, finishing on the same normal as the deck.
export function archiveBridgeSections(bridge) {
  const {width,along,start}=bridge;
  const {x,bottom,cheek}=libraryExit;
  const half=width/2,foot=libraryExit.width/2+cheek;
  const sections=[d=>[x-d*foot,bottom-3],d=>[x-d*foot,bottom+9]];
  const n=Math.ceil(start/12);
  for(let i=1;i<=n;i++) {
    const t=i/n,point=along(start*t);
    const r=half+(foot-half)*(1-Math.min(1,t*2.6))**2;
    const blend=Math.min(1,t*2.7);
    sections.push(d=>at([point.x-r*d,point.y],bridgeOffset(point,d*r),blend));
  }
  return sections;
}

function slab(g,a,b,left,right,random,palette) {
  const p=[a(left),b(left),b(right),a(right)];
  const point=(t,s)=>at(a(left+s*(right-left)),b(left+s*(right-left)),t);
  polygon(g,palette[Math.floor(random()*palette.length)],p);
  // Small planar changes in the polished slate, concentrated along the rim.
  polygon(g,'#332d5214',[p[0],point(.14,.4),point(.55,.73),point(.7,1),p[3]]);
  for(let j=0;j<6;j++) {
    const [x,y]=point(.14+random()*.72,.14+random()*.72);
    pixel(g,x-1,y,1+random()*2,1,j%2?'#dccbdc50':'#473a5d3d');
  }
  // All bevels face the same light even as the path bends.
  for(let j=0;j<4;j++) {
    const q=p[j],r=p[(j+1)%4],dx=r[0]-q[0],dy=r[1]-q[1];
    const l=Math.hypot(dx,dy);
    if(l<1) continue;
    const bevel=([x,y])=>[x-dy/l,y+dx/l];
    line(g,[bevel(q),bevel(r)],dx>dy?'#ead9d3a6':'#4d425d70');
    if(l>9 && random()<.35) {
      const chip=at(q,r,.18+random()*.6);
      polygon(g,'#49435ab5',[at(chip,q,.22),at(chip,r,.14),bevel(bevel(chip))]);
    }
  }
  outline(g,p,'#47405bd4',.95);
}

function edging(g,a,b,s,i,bridge) {
  // The walkway sits on a low bed of dressed stones. Only expose the
  // outer face towards the camera, and the inner reveal on the far side.
  const p=a(s),q=b(s),u=a(.76*s),v=b(.76*s);
  const front=(q[0]-p[0])*s>0;
  const l=front?p:u,r=front?q:v;
  const depth=front?3.8:0;
  const h=1.65;
  const face=[lift(l,h),lift(r,h),lift(r,-depth),lift(l,-depth)];
  polygon(g,front?(i%2?'#51485f':'#5a536f'):'#403549',face);
  outline(g,face,ink,.88);
  const cap=[p,q,v,u].map(pos=>lift(pos,h));
  polygon(g,bridge?'#968da5':i%3?'#796e89':'#847890',cap);
  outline(g,cap,ink,1);
  const rail=d=>[lift(a(s*d),h),lift(b(s*d),h)];
  line(g,rail(front?.8:.96),'#dfd0c3',1);
  line(g,rail(front?.95:.82),'#544762',.9);
  if(i%3===1) {
    const [x,y]=at(...rail(.88),.5);
    ellipse(g,ink,x,y,1.9,1.26);
    ellipse(g,'#dfb675',x,y-.32,1.35,.89);
  }
}

// A wide sill seats the first course against the courtyard. Keep its
// bevels in the same perspective as the changing width of the path.
function sill(g,a,b,bridge,rng) {
  const paleLimestone=['#b6acc1','#bfb1bf','#a99eb7'];
  const span=bridge?.41:.28;
  for(const [l,r] of [[-.78,-span],[-span,span],[span,.78]])
    slab(g,a,b,l,r,rng,paleLimestone);
  const course=t=>[at(a(-.78),b(-.78),t),at(a(.78),b(.78),t)];
  line(g,course(.89),'#514760',2.8);
  line(g,course(.86),'#ecc687',.95);
  line(g,course(.11),'#ffebc6',1);
  for(const sign of [-1,1]) {
    const l=a(sign*.51),r=b(sign*.51);
    line(g,[at(l,r,.18),at(l,r,.81)],'#53415c',2.3);
    line(g,[at(l,r,.19),at(l,r,.8)],'#e9c184',1);
  }
}

function inlay(g,a,b) {
  const mark=(d,t)=>at(a(d),b(d),t);
  for(const s of [-1,1]) {
    const p=[[0,.16],[.45,.16],[.61,.5],[.45,.84],[0,.84]].map(([d,t])=>mark(s*d,t));
    polygon(g,'#494260',p);
    line(g,p,ink,2.3);line(g,p,'#bb925f',1);
    line(g,[mark(s*.18,.5),mark(s*.33,.5)],'#ddbb86',1);
  }
  const gem=[mark(0,.08),mark(.22,.5),mark(0,.92),mark(-.22,.5)];
  polygon(g,'#766096',gem);
  outline(g,gem,'#f1cb8a',1);
  const [x,y]=mark(0,.5);
  ellipse(g,'#efdcff',x,y,1.5,1);
}

function moss(g,x,y,random) {
  ellipse(g,'#1d1a3563',x+1,y+1,5,2);
  for(let i=0;i<6;i++) {
    const u=x+random()*7-3,v=y+random()*3-1;
    pixel(g,u,v,3,1,'#25313e');
    pixel(g,u,v-1,2,1,i%3?'#497063':'#71927a');
    if(i%2) {
      const k=random()*4+2;
      line(g,[[u,v],[u+i-3,v-k]],'#447364',1.35);
      pixel(g,u+i-3,v-k,1,1,'#adc495');
    }
  }
}

function paving(g,sections,land,bridge) {
  const random=randomFrom(bridge?15141:45106);
  const last=sections.length-1;
  const bed=sections.map(a=>a(-1)).concat(sections.toReversed().map(a=>a(1)));
  const shadow=bed.map(([x,y])=>[x+2,y+4]);
  outline(g,shadow,'#2118304c',5);
  polygon(g,'#17193291',shadow);
  polygon(g,ink,bed);
  for(let i=1;i<=last;i++) {
    const a=sections[i-1],b=sections[i];
    if(i===1 || !bridge && i===last) {
      sill(g,a,b,bridge,random);
      continue;
    }
    const keyed=bridge?i===3 || i===last-3:i%9===6 && i<last-4;
    const palette=bridge && i>last-4?pale:flag;
    if(keyed || (!bridge && random()<.55)) {
      slab(g,a,b,-.78,.78,random,palette);
      if(keyed) inlay(g,a,b);
    } else {
      const stagger=(i%2?1:-1)*(.15+random()*.18);
      slab(g,a,b,-.78,stagger,random,palette);
      slab(g,a,b,stagger,.78,random,palette);
    }
  }
  for(const s of [-1,1]) {
    // Carry the two lines into the deck grooves ten units in from the edge.
    const groove=sections.map((a,i)=>{
      const d=bridge?(i>last-3?1-20/bridge.width:.55):.67;
      return a(s*d);
    });
    line(g,groove,bridge?'#61567c':'#403754',bridge?3.1:2.25);
    line(g,groove,bridge?'#be9ecf':'#c3a17b',1);
    for(let i=1;i<=last;i++) {
      const a=sections[i-1],b=sections[i];
      edging(g,a,b,s,i,bridge);
      if(i>2 && i<last-1 && random()<.36) {
        const [x,y]=at(a(s*1.11),b(s*1.11),random());
        if(land.marginAt(x,y)>8) moss(g,x,y+3,random);
      }
    }
  }
}

export function drawArchiveTrail(g,land) {
  g.save();
  g.lineJoin='round';
  paving(g,archiveCircuitSections(),land);
  const bridge=land.crossings.find(b=>b.id==='east-loop');
  paving(g,archiveBridgeSections(bridge),land,bridge);
  g.restore();
}
