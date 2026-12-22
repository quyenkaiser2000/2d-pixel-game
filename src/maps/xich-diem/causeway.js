import {clamp,ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {directions} from '../../characters/directions.js';
import {field} from '../tong-mon/terrain-field.js';
import {outline,diamond,wash} from '../tong-mon/inlay-art.js';
import {surveyRoad} from '../snow-road-art.js';
import {paths,bridges,ROAD,DECK} from './layout.js';
import {terraces,frontRun,courtStep} from './court-plan.js';
import {terrainHeightAt} from './elevation.js';

const line=(g,points,c,w=1)=>outline(g,points,c,w,false);
const paving=['#83645c','#86675e','#745855','#795f5c','#6e5555','#79605f'];
const lintel=['#60505a','#615058','#584650','#6c5658'];
const shale=['#63586a','#5d5162','#6a5863','#6b5862','#585061','#645564'];
const copper=['#805253','#814f46','#77494a','#86584d','#70474a','#804f48'];
const slabAt=x=>x<2900?shale:x>5000?copper:paving;
const lower=(p,h)=>p.map(([x,y])=>[x,y+h]);
const pick=(colors,rand)=>colors[Math.floor(colors.length*rand())];

// Keep the three legs of a junction on their surveyed axes. Rounding a
// through road past a fork leaves its third leg hanging over bare ash.
const nodes=new Map();
for(const route of paths)route.forEach(([x,y],i)=>{
  const key=x+':'+y;
  if(!nodes.has(key))nodes.set(key,{x,y,legs:[]});
  for(const n of [i-1,i+1])if(route[n]){
    const [u,v]=route[n];
    nodes.get(key).legs.push(Math.atan2((v-y)/.58,u-x));
  }
});
const forks=[...nodes.values()].filter(p=>p.legs.length>2);

function branches(route){
  const parts=[];
  let first=0;
  for(let i=1;i<route.length;i++){
    if(i===route.length-1||nodes.get(route[i].join(':')).legs.length>2){
      parts.push(route.slice(first,i+1));
      first=i;
    }
  }
  return parts;
}

// Round a switchback in the road's own cleared corridor. Preserve the final
// straight section at a doorway, as well as the shared end points at forks.
function corners(route){
  const track=[route[0]];
  for(let i=1;i<route.length-1;i++){
    const [x,y]=route[i];
    const into=([a,b])=>{
      const amount=Math.min(.48,118/Math.hypot(a-x,b-y));
      return [(a-x)*amount,(b-y)*amount];
    };
    const [a,b]=into(route[i-1]),[u,v]=into(route[i+1]);
    for(let j=0;j<=10;j++){
      const s=j*.1;
      track.push([x+(1-s)**2*a+s*s*u,y+(1-s)**2*b+s*s*v]);
    }
  }
  return [...track,route.at(-1)];
}

function section({x,y,point,drift}){
  const spine=Math.abs(x-3900)<125;
  const arch=spine&&(y<1730||y>4850);
  const width=arch?(y<1400?79:54):41+field(x/170,y/116,477)*7;
  const [u,v]=point(0,width);
  const shift=arch?0:drift*.48;
  const batter=clamp((terrainHeightAt(x,y-12)-terrainHeightAt(x,y+12))*2,0,11);
  return {x:x+shift,y,dx:u-x,dy:v-y,z:terrainHeightAt(x,y),arch,batter};
}

function survey(route,id){
  const spine=surveyRoad(corners(route),()=>42).map(section);
  const blocks=[];
  for(let i=0;i<spine.length-1;){
    let a=spine[i];
    const seed=7919*(id+1)+3407*i;
    const end=spine[Math.min(i+3,spine.length-1)];
    const turn=Math.abs(end.dy-a.dy)+Math.abs(end.dx-a.dx);
    // Keep enough room for the inner flagstone at a hairpin. Very short
    // single-sample stones baked as a fan of thin, disconnected triangles.
    const n=turn>4||a.arch||Math.abs(end.z-a.z)>2.5?2:3;
    i=Math.min(i+n,spine.length-1);
    let b=spine[i];
    if(a.y<b.y)[a,b]=[b,a];
    const dz=b.z-a.z,run=a.y-b.y;
    const rise=dz>1.35&&run>6?clamp(dz*run/(run+dz),1.25,6):0;
    blocks.push({a,b,x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,seed,rise});
  }
  return blocks.sort((a,b)=>a.y-b.y);
}
const courses=paths.flatMap(branches).flatMap(survey);
const steps=courses.filter(c=>c.rise);

// A boot clears the actual leading edge, including the diagonal flights.
// Standing still, going along a riser or riding does not bounce the camera.
export function stepLift(hero){
  const dir=directions[hero.moveDirection||hero.direction];
  if(hero.mounted||!hero.stride||!dir)return 0;
  const onStair=courtStep(hero,dir);
  if(onStair)return onStair;
  let lift=0;
  for(const {a,rise} of steps){
    const u=hero.x-a.x,v=hero.y-a.y;
    if(Math.abs(u)>90||Math.abs(v)>46)continue;
    const len=Math.hypot(a.dx,a.dy),dist=(u*a.dy-v*a.dx)/len;
    const side=(u*a.dx+v*a.dy)/(len*len);
    if(Math.abs(dist)>7 || Math.abs(side)>1)continue;
    const pace=Math.abs(dir.x*a.dy-dir.y*a.dx)/len;
    lift=Math.max(lift,pace*(rise*.43)*Math.cos(dist*Math.PI/14)**2);
  }
  return lift;
}

function block(g,c,lo,hi,edge,rng){
  const {a,b,rise}=c;
  const h=edge?rise+1.6:rise||.95;
  const at=(u,v)=>{
    const t=lo+(hi-lo)*u;
    return [(a.x+a.dx*t)*(1-v)+(b.x+b.dx*t)*v,
      (a.y+a.dy*t-h)*(1-v)+(b.y+b.dy*t)*v-(edge?1.2:0)];
  };
  const cut=.035+rng()*.125;
  const lip=[at(.014,.096),at(cut,.016),at(.96-rng()*.14,.016),at(.986,.065)];
  const face=[...lip,at(.98,.82+rng()*.12),at(.91,.985),at(.08,.985),at(.018,.88)];
  polygon(g,'#160f1dce',lower(face,h+1.3));
  polygon(g,edge?'#352332':rise?'#34212a':'#473139',lower(face,h));
  if(rise){
    polygon(g,edge?'#221627':'#462e30',[...lip,...lower(lip,h).reverse()]);
    line(g,lower(lip,h-.4),'#1c1320',1.65);
    line(g,lower(lip,1.52),'#a36343',.82);
  }
  polygon(g,pick(edge?lintel:slabAt(c.x),rng),face);
  const grain=randomFrom(c.seed+Math.round(1000*lo));
  // A dressed stone has a worn crown and a chipped perimeter. Follow
  // its four sides, even where the inner edge of a bend is very short.
  polygon(g,'#2a172c36',[face[0],at(.08,.5),at(.42,.73+grain()*.18),
    at(.91,.53),face[3],...face.slice(4)]);
  if(!edge){
    polygon(g,'#ffd89f13',[at(.14,.12),at(.8,.08),at(.5,.36+grain()*.24),at(.08,.53)]);
    for(let j=0;j<10;j++){
      const u=.11+.72*grain(),v=.13+.74*grain();
      const stratum=[at(u,v),at(u+.04,v-.016),at(u+.06+grain()*.062,v)];
      line(g,stratum,j%3?'#24142a42':'#fdd8b550',grain()*.61+.45);
    }
  }
  line(g,face.slice(4),'#27182a9f',1.22);
  line(g,[face[7],face[0]],'#cc9a765e',.75);
  line(g,lip,edge?'#b58c70':rise?'#e3ab76':'#bc8f79',rise?1.25:.83);
  // Water-darkened chips catch a thin, uneven edge of furnace light.
  if(!edge&&rng()<.37){
    const u=.28+rng()*.48,w=.04+rng()*.065;
    const nick=[at(u-w,.015),at(u-w*.6,.11),at(u,.144),at(u+w,.02)];
    polygon(g,'#412834',nick);
    line(g,nick,'#e4ac7fba',.7);
  }
  for(let i=0;i<5;i++){
    const u=.05+.85*rng(),v=.08+.8*rng();
    line(g,[at(u,v),at(u+rng()*.15,v)],i%2?'#e9c49945':'#27172556',.5+rng()*.54);
  }
  if(!edge&&rng()<.35){
    const u=.12+rng()*.62;
    const crack=[at(u,.98),at(u+.1,.7),at(u+.04,.52),at(u+.16,.28)];
    line(g,lower(crack,1),'#cca0728c',.82);
    line(g,crack,'#372631c4',.94);
  }
  if(edge && (a.arch||rng()<.25)){
    const [x,y]=at(.52,.5);
    line(g,[at(.5,.12),at(.5,.88)],'#291c2a',2.6);
    line(g,[at(.5,.12),at(.5,.88)],'#b4744b',.97);
    diamond(g,x,y,4.2,2.5,'#322132');
    diamond(g,x,y,3.1,1.81,rng()<.42?'#ff9938':'#cc8553');
    diamond(g,x,y-.5,1.5,.86,'#ffd892');
  }
}

// A flat, fitted stone fan closes the ragged ends of the three roads.
// Copper dowels on its outer course point to the actual outbound branches.
function fork(g,node){
  let {x,y,legs}=node;
  const rand=randomFrom(x*127+y);
  for(const p of terraces){
    if(Math.abs(x-p.x)>p.w)continue;
    const gap=y-p.y-p.h;
    if(gap>=0&&gap<frontRun+24)y+=frontRun+24-gap;
    if(gap<0&&gap>-2*p.h)return;
  }
  // If a bridge already spans the junction, its apron is the pavement.
  for(const [u,v,w,h] of bridges)if(Math.abs(y-v)<=h/2){
    const gap=Math.abs(x-u)-w/2;
    if(gap<0)return;
    if(gap<68)x+=Math.sign(x-u)*(68-gap);
  }
  const point=(angle,r)=>[x+Math.cos(angle)*r,y+.58*Math.sin(angle)*r];
  const lot=Array.from({length:12},(_,i)=>Math.PI*(i+.5)/6);
  const ring=r=>lot.map(a=>point(a,r));
  const rim=ring(75);
  wash(g,x,y+4,96,57,'#100916c0');
  polygon(g,'#1b1120',lower(rim,4));
  line(g,lower(rim.slice(0,6),2.6),'#59404b',1.9);
  polygon(g,'#281b27',rim);
  for(const [inner,outer] of [[31,55],[57,73]]){
    for(let i=0;i<lot.length;i++){
      const a=lot[i]+.012,b=a+Math.PI/6-.026;
      const p=[point(a,inner),point(a,outer),point(b,outer),point(b,inner)];
      polygon(g,pick(inner>40?lintel:slabAt(x),rand),p);
      line(g,[p[1],p[2],p[3]],'#dab28c9a',.93);
      line(g,[p[0],p[1]],'#301c29bb',1.05);
      const m=(a+b)*.5;
      if(inner>40){
        const channel=[point(a,64),point(b,64)];
        line(g,channel,'#2c1a28',3.65);
        line(g,channel,'#cd9059',1.17);
        for(const angle of [a+.06,b-.06]){
          const [u,v]=point(angle,66);
          ellipse(g,'#2a1620',u,v,1.78,1.16);
          ellipse(g,'#cf9260',u,v-.6,1.35,.82);
        }
      }else{
        const facet=[point(m,51),point(a+.058,39),point(m,34),point(b-.058,39)];
        polygon(g,'#392131bb',facet);
        line(g,facet.slice(0,3),'#b27e5b',.83);
        polygon(g,'#aa7152',[point(m,46),point(m-.075,40),point(m+.075,40)]);
        if(rand()<.28)line(g,[point(m,55),point(m+.05,45),point(m-.03,36)],'#372632c0',1);
      }
      for(let n=0;n<13;n++){
        const angle=a+rand()*.43,r=inner+rand()*(outer-inner);
        line(g,[point(angle,r),point(angle+.03,r+.66)],n%3?'#28162969':'#ffdfa266',.7);
      }
    }
  }
  polygon(g,x<2900?'#342939':'#47232e',ring(30));
  for(const r of [29,26,54,72])outline(g,ring(r),r===26?'#95503d':'#d09154',r===29?1.65:.86);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    const leaf=[point(a,6),point(a-.24,13),point(a,23),point(a+.24,13)];
    polygon(g,'#773838',leaf);line(g,leaf,'#cc8145',1);
    polygon(g,'#ef9e50',leaf.slice(0,3));
  }
  for(const a of legs){
    const arrow=[point(a,73),point(a-.19,57),point(a,61),point(a+.19,57)];
    polygon(g,'#e7ac69',arrow);outline(g,arrow,'#2b1827',3.65);
    polygon(g,'#b7562c',arrow.slice(0,3));outline(g,arrow,'#f2b363',.97);
  }
  diamond(g,x,y,10,5.8,'#382834');
  diamond(g,x,y,7,3.8,'#b8794c');
  diamond(g,x,y,4,2,'#55343b');
}

function shoulder(g,a,b,side,rng){
  const u=.5+rng()*.35,x=a.x*u+b.x*(1-u),y=a.y*u+b.y*(1-u);
  const dx=side*(a.dx*u+b.dx*(1-u)),dy=side*(a.dy*u+b.dy*(1-u));
  const at=(along,w)=>[x+dx*w+along*(a.x-b.x),y+dy*w+along*(a.y-b.y)];
  polygon(g,'#37263482',[at(-.4,.98),at(.6,.98),at(.45,1.15),at(.12,1.22),at(-.36,1.1)]);
  for(let k=0;k<6;k++){
    const [p,q]=at(rng()-.4,.94+rng()*.33),w=.7+rng()**2*2.6;
    ellipse(g,'#241926aa',p+.25,q+1,w+.5,w*.51);
    ellipse(g,k%2?'#644951':'#906755',p,q,w,w*.48);
    if(w>1.9)line(g,[[p-w*.67,q-.7],[p+w*.24,q-1]],'#bf906cbb',.77);
  }
}
export function drawCauseway(g,left,top,span,at){
  g.save();g.lineJoin='round';
  for(const c of courses){
    const {x,y,a,b,seed,rise}=c;
    if(x<left-112||y<top-80||x>left+span+112||y>top+span+80||at(x,y)===DECK)continue;
    if(at(x,y)!==ROAD && at(a.x,a.y)!==ROAD && at(b.x,b.y)!==ROAD)continue;
    const rng=randomFrom(seed+1438);
    const p=(q,u)=>[q.x+q.dx*u,q.y+q.dy*u];
    const maintained=a.arch||rise>0||Math.abs(a.dx-b.dx)+Math.abs(a.dy-b.dy)>4;
    const cover=field(x/127,y/84,35);
    g.globalAlpha=1;
    if(a.batter||b.batter){
      // Battered side courses reveal the vertical thickness at every bend.
      // They share the footprint of the treads, including their tapered ends.
      for(const s of [-1,1]){
        const lip=[p(b,1.04*s),p(a,1.04*s)];
        const wall=[...lip,[lip[1][0],lip[1][1]+a.batter],[lip[0][0],lip[0][1]+b.batter]];
        polygon(g,'#1e122373',lower(wall,3.5));
        polygon(g,'#352734',wall);
        line(g,wall.slice(2),'#211723',1.4);
        line(g,[[lip[0][0],lip[0][1]+b.batter*.35],[lip[1][0],lip[1][1]+a.batter*.35]],'#70504a',1.6);
        line(g,lip,'#c68550',1);
      }
    }
    g.globalAlpha=maintained?.98:.73+cover*.26;
    const bed=[p(a,-1),p(b,-1),p(b,1),p(a,1)];
    polygon(g,maintained?'#251c29':'#40263488',bed);
    const joints=a.arch?[-1,-.83,-.3,.3,.83,1]:[-1,-.78,(seed%2?-.13:.13)+rng()*.045,.78,1];
    for(let i=1;i<joints.length;i++){
      const edge=i===1||i===joints.length-1;
      if(!maintained&&edge&&rng()<.22*(1-cover))continue;
      block(g,c,joints[i-1],joints[i],edge,rng);
    }
    if(a.arch&&seed%4===1){
      const u=(a.x+b.x)*.5,v=(a.y+b.y)*.5-rise*.5;
      for(const s of [-1,1])line(g,[[u+s*3,v],[u+s*9,v-3],[u+s*13,v-2]],'#df9d57',1);
      diamond(g,u,v,4.4,2.7,'#ffc063');
    }
    if(!maintained && cover<.5){
      for(let k=0;k<9;k++){
        const [u,v]=p(a,rng()*2-1);
        ellipse(g,k%2?'#38202a88':'#c6956659',u,v+rng()*6,1+rng()*3,.45+rng());
      }
    }
    if(!a.arch)for(const s of [-1,1])if(rng()<.41)shoulder(g,a,b,s,rng);
  }
  g.globalAlpha=1;
  for(const p of forks){
    if(p.x<left-150||p.y<top-85||p.x>left+span+150||p.y>top+span+85)continue;
    fork(g,p);
  }
  g.restore();
}
