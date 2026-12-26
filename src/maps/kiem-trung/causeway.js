import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {outline} from '../tong-mon/inlay-art.js';
import {forge,fork,paths,roadRadius,tomb,valley} from './layout.js';
import {heightAt,project} from './elevation.js';

const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const offset=(p,h,d=0)=>p.map(([x,y])=>[x+d,y+h]);
const pick=(tones,rand)=>tones[Math.floor(rand()*tones.length)];
const shale=['#657686','#6b7986','#788793','#778692','#677580'];
const russet=['#826667','#866b67','#8c7570','#786061'];
const ash=['#827c73','#786f66','#787677','#938679'];
const quartz=['#727887','#636883','#757c96','#626f85'];
const jade=['#49666c','#466367','#577375','#536d70'];
const steel=['#44596d','#3d5163','#465e6f','#435669'];
const ink='#192332';

// Measure courses along the same polyline as navigation. A flagstone seen
// end-on is foreshortened, and an arc gets tighter joints on its inside.
function courses(path,index){
  const run=[0],rows=[],rand=randomFrom(8193+index*301);
  for(let i=1;i<path.length;i++){
    const [x,y]=path[i-1],[u,v]=path[i];
    run.push(run[i-1]+Math.hypot((u-x)/37,(v-y)/26));
  }
  const count=Math.max(1,Math.round(run.at(-1)));
  for(let i=0,j=1;i<=count;i++){
    const s=(i===0||i===count?i:i+(rand()-.5)*.23)*run.at(-1)/count;
    while(j<path.length-1&&s>run[j])j++;
    const f=(s-run[j-1])/(run[j]-run[j-1]);
    const [x,y]=path[j-1],[u,v]=path[j];
    rows.push([x+(u-x)*f,y+(v-y)*f]);
  }
  const joints=rows.map(([x,y],i)=>{
    const [a,b]=rows[i-1]??rows[i],[u,v]=rows[i+1]??rows[i];
    const scale=1/Math.hypot(u-a,v-b);
    return {x,y,dx:(b-v)*scale,dy:(u-a)*scale,lift:heightAt(x,y)};
  });
  return joints.slice(1).map((b,i)=>{
    const a=joints[i],{x,y}=a;
    const short=index===7,ritual=index===8;
    const tones=short?jade:ritual?steel:
      Math.hypot(x-forge[1],y-forge[2])<676?russet:
      Math.hypot(x-tomb[1],y-tomb[2])<915?quartz:
      Math.hypot(x-valley[1],(y-valley[2])*1.36)<910?ash:shale;
    // s is the longitudinal fraction, v is signed distance from the road.
    const at=(s,v,h=0)=>project(x+v*a.dx+s*(b.x-x+v*(b.dx-a.dx)),
      y+v*a.dy+s*(b.y-y+v*(b.dy-a.dy)),h);
    const width=u=>ritual?roadRadius+21-(i+u)*10/count:roadRadius;
    const bed=[at(0,-width(0)),at(1,-width(1)),at(1,width(1)),at(0,width(0))];
    return {at,bed,short,ritual,width,tones,i,fall:a.lift-b.lift,
      seed:Math.floor(x)*239+Math.floor(y)*37+7117,x,y:y-a.lift};
  });
}
const roads=paths.flatMap(courses);

// Different cut corners and chipped bevels share a light from upper left.
// The central stone is worn satin, the recess between slabs stays dark.
function flagstone(g,at,lo,hi,rand,tones){
  const p=(u,v)=>at(.022+.956*u,lo+.5+v*(hi-lo-1));
  const loss=rand()**3;
  const rim=[p(0,.1+.15*loss),p(.06+.24*loss,0),p(.89,0),p(1,.04+rand()*.12),
    p(1,.94),p(.91,1),p(.06+rand()*.1,1),p(0,.91)];
  const [x,y]=p(.5,.5);
  polygon(g,pick(tones,rand),rim);
  const inset=([u,v])=>[u+(x-u)*.15,v+(y-v)*.15];
  for(let j=0;j<8;j++){
    const a=rim[j],b=rim[(j+1)%8];
    const lit=a[1]+b[1]-2*y+(a[0]+b[0]-2*x)*.62<0;
    polygon(g,lit?'#e2f3f622':'#101c3247',[a,b,inset(b),inset(a)]);
    if(j%2)line(g,[a,b],lit?'#d4edee7e':'#1d253485',1);
  }
  if(rand()<.19){
    const start=.18+rand()*.55;
    const crack=[p(0,start),p(.27,start+.08),p(.34,start),p(.52,start+.07),p(.69,start+.02)];
    line(g,offset(crack,1),'#e0e5dc75');
    line(g,crack,'#242b37b0',1.25);
    line(g,[crack[2],p(.29,start-.1)],'#28374382');
  }
  for(let i=0;i<7;i++){
    const u=.12+.76*rand(),v=.09+.82*rand();
    pixel(g,...p(u,v),1+rand()*3,1,i%2?'#13283942':'#efead33a');
  }
}

function pave(g,c){
  const {at,i,tones,seed,short,ritual,fall}=c;
  const rand=randomFrom(seed);
  const key=ritual?i%6===2:short&&i%9===4;
  const split=(rand()-.5)*14;
  const cuts=key?[-38,38]:i%2?[-38,-17+split,17+split,38]:[-38,split,38];
  for(let j=1;j<cuts.length;j++)flagstone(g,at,cuts[j-1],cuts[j],rand,tones);
  // Foot traffic polishes a narrow strip. Dust collects beneath the curbs.
  const wear=g.createLinearGradient(...at(.5,-38),...at(.5,38));
  wear.addColorStop(0,'#101c32a8');
  wear.addColorStop(.2,'#14233231');
  wear.addColorStop(.51,'#dccda21b');
  wear.addColorStop(.8,'#14233231');
  wear.addColorStop(1,'#101c32a8');
  polygon(g,wear,[at(0,-38),at(1,-38),at(1,38),at(0,38)]);
  // Only a descent towards the viewer exposes the darker riser.
  if(Math.abs(fall)>1){
    const high=fall>0?0:1;
    const edge=high+(1-2*high)*Math.min(.22,Math.abs(fall)/31);
    const facing=at(edge,0)[1]>at(high,0)[1];
    if(facing)polygon(g,'#162035c0',[at(high,-38),at(high,38),at(edge,38),at(edge,-38)]);
    line(g,[at(edge,-38),at(edge,38)],facing?'#a0aeb7':'#273846',1.4);
  }
  if(ritual)for(const d of [-1,1]){
    const strip=v=>[at(0,d*v),at(1,d*v)];
    line(g,strip(30),'#162635',5);
    line(g,strip(30),'#b69967',1.5);
  }
  if(key){
    // Broken sword seal, inlaid across a single uncut block.
    const left=[at(.14,0),at(.51,-8),at(.86,0),at(.51,8)];
    polygon(g,ink,left);outline(g,left,ritual?'#e0bd78':'#86b7a6',1.4);
    polygon(g,'#95dbca',[at(.3,0),at(.51,-4),at(.71,0),at(.51,4)]);
    for(const d of [-1,1]){
      const stroke=[at(.5,d*10),at(.38,d*14),at(.5,d*25),at(.62,d*14)];
      polygon(g,'#223146',stroke);line(g,stroke,ritual?'#c99d60':'#85ac9e',1);
    }
  }
}

function shoulder(g,c,d){
  const {at,i,width,short,ritual,seed}=c;
  const p=(u,v,h)=>at(u,d*v,h);
  const rand=randomFrom(seed+d*749535);
  const curb=short?'#567779':ritual?'#526878':'#74828b';
  const trim=short?'#8ec5b6':ritual?'#d1b684':'#c1cfcf';
  if(ritual){
    const cheek=[p(0,47),p(1,47),p(1,width(1)),p(0,width(0))];
    polygon(g,i%2?'#3a4857':'#424e5e',cheek);
    line(g,[p(0,48),p(0,width(0))],ink,1.8);
    line(g,[p(0,width(0)-2),p(1,width(1)-2)],'#7b8992',1.5);
  }
  // Raised stones expose a narrow face towards the camera. Shadow stays
  // below the cap even if the road changes direction on the bend.
  const cap=[p(0,38,3),p(1,38,3),p(1,roadRadius,3),p(0,roadRadius,3)];
  polygon(g,'#19263679',offset(cap,7,3));
  polygon(g,'#283445',offset(cap,5));
  polygon(g,curb,cap);
  line(g,[cap[1],cap[2]],'#24313c',1.8);
  const edge=cap[0][1]+cap[0][0]*.5<cap[3][1]+cap[3][0]*.5?38:roadRadius;
  line(g,[p(0,edge,3),p(1,edge,3)],trim,1.4);
  if(ritual||short||i%4===0){
    const shade=short?'#89cfbf':'#bb9969';
    line(g,[p(.1,43,3),p(.9,43,3)],ink,3);
    line(g,[p(.12,43,3),p(.88,43,3)],shade,1.25);
    if(i%4===0){
      const [x,y]=p(.5,43,3);
      ellipse(g,ink,x,y,4,3.5);
      ellipse(g,shade,x,y-.6,2.6,2);
    }
  }
  if(!ritual&&rand()<.29){
    const j=.18+rand()*.64;
    const chip=[p(j-.1,48,3),p(j,44,3),p(j+.08,46,3),p(j+.14,48,3)];
    polygon(g,'#23333f',chip);line(g,chip,'#bdc9c972',1);
    for(let k=0;k<4;k++){
      const [x,y]=p(j+rand()*.26-.13,50+rand()*8);
      pixel(g,x,y,2+rand()*4,3,'#17232a99');
      pixel(g,x,y-1,2+rand()*3,1.8,rand()<.45?'#637164':'#69707a');
    }
  }
}

// A junction shared with the pier. The narrow north spur disappears
// beneath the dock and the inlay, so the two stone lips meet flush.
function roundel(g){
  const [x,y,r]=fork;
  g.save();g.translate(...project(x,y));g.scale(1,.8);
  for(const [radius,dy,color] of [[r,9,'#101e2885'],[r,5,'#192a35'],[r,0,'#748897'],
    [r-3,0,'#495c68'],[r-18,0,ink],[r-21,0,'#bd925a'],[r-23,0,'#384e60']]){
    ellipse(g,color,0,dy,radius,radius);
  }
  for(let i=0;i<24;i++){
    g.rotate(Math.PI/12);
    line(g,[[0,-r+3],[0,-r+18]],ink,2);
    line(g,[[2,-r+4],[2,-r+16]],'#9fb5b4');
    if(i%3===0){
      ellipse(g,ink,10,-79,4,4);ellipse(g,'#d7ab6b',10,-79,2.3,2.3);
      const petal=[[0,-63],[8,-51],[0,-33],[-8,-51]];
      polygon(g,'#4b6474',petal);line(g,petal,'#7e9692');
    }
  }
  const blade=[[0,-55],[10,-32],[7,17],[32,10],[26,22],[5,27],[5,44],[0,53],[-5,44],[-5,27],[-26,22],[-32,10],[-7,17],[-10,-32]];
  polygon(g,ink,offset(blade,3));polygon(g,'#c8a26e',blade);outline(g,blade,ink,2);
  polygon(g,'#caf5ec',[[0,-50],[0,17],[-5,15],[-8,-31]]);
  polygon(g,'#598d99',[[0,-50],[8,-31],[5,15],[0,17]]);
  ellipse(g,ink,0,21,6,6);ellipse(g,'#8de3d8',0,21,4,4);
  g.restore();
}

export function causeway(g,visible){
  const nearby=roads.filter(c=>visible(c.x,c.y,130,150));
  g.save();g.lineJoin='round';
  // Painter's order is identical on either side of a cached tile boundary.
  for(const {bed} of nearby){
    polygon(g,'#0a172078',offset(bed,9,5));
    polygon(g,'#14222ebe',offset(bed,5,2));
    outline(g,bed,'#191f2d',2);
    polygon(g,'#2f3945',bed);
  }
  for(const c of nearby)pave(g,c);
  for(const c of nearby)for(const d of [-1,1])shoulder(g,c,d);
  if(visible(...project(fork[0],fork[1]),fork[2],fork[2]))roundel(g);
  g.restore();
}
