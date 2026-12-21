import {clamp,ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {outline,wash} from '../tong-mon/inlay-art.js';
import {field} from '../tong-mon/terrain-field.js';
import {surfaceHeightAt} from './elevation.js';

const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const stones=['#8b947e','#87917a','#9a9f84','#87967f','#9d9e81'];
const verge=['#647566','#768470','#687b70','#788474'];
const lower=(p,n)=>p.map(([x,y])=>[x,y+n]);

export const onPass=({x,y})=>y>1810&&y<2420&&(x>850&&x<1280||x>2000&&x<2350);

// The survey runs uphill on both paths. Share the entire cross section at
// each joint, fanning the treads on bends and leaving wider landings there.
export function passCourses(track){
  const courses=[];
  const section=i=>{
    const {x,y,point,seed,drift}=track[i];
    const w=33+field(x/70,y/68,62)*7;
    const [u,v]=point(0,w);
    return {x,y,seed,z:surfaceHeightAt(x,y),dx:u-x,dy:v-y,shift:drift*.45};
  };
  if(track.length<2)return courses;
  for(let i=0;i<track.length-1;){
    const low=section(i);
    const bend=Math.abs(section(Math.min(i+3,track.length-1)).dy-low.dy);
    const run=bend>4.8||field(low.x/29,low.y/41,293)>.71?3:2;
    const remaining=track.length-1-i;
    // Merge a short final strip into the landing instead of a half step.
    i+=remaining<=run+1?remaining:run;
    const high=section(i);
    // The renderer will project the terrain again. Reserve only the portion
    // of a course occupied by its vertical face in the unprojected texture.
    const d=low.y-high.y,dz=Math.max(0,high.z-low.z);
    const rise=clamp(dz*d/(d+dz),1,5.2)*clamp(1-bend/22,.57,1);
    const point=(u,v)=>[
      low.x*(1-v)+high.x*v+(low.dx*(1-v)+high.dx*v)*u+low.shift*(1-v)+high.shift*v,
      low.y-d*v+(low.dy*(1-v)+high.dy*v)*u
    ];
    courses.push({point,rise,seed:low.seed,x:(low.x+high.x)/2,y:(low.y+high.y)/2,
      lip:{x:low.x+low.shift,y:low.y,dx:low.dx,dy:low.dy}});
  }
  return courses;
}

function moss(g,x,y,rand){
  for(let i=0;i<9;i++){
    const a=x+rand()*10-5,b=y+rand()*5-2,r=1+rand()*2.7;
    ellipse(g,'#173b32c9',a,b+.9,r,r*.55);
    ellipse(g,i%3?'#466b48':'#607f48',a-.35,b,r*.9,r*.46);
    if(i%3===0)ellipse(g,'#a4b769',a-1,b-.7,r*.61,.56);
  }
}

// A single block between matching joints. Its crown is inset at the front,
// leaving an exposed upright face, a glancing lip and a shadow on the step below.
function block(g,{point,rise},a,b,rand,edge=false){
  const tones=edge?verge:stones,h=edge?rise+1.7:rise;
  const at=(u,v)=>{
    const [x,y]=point(a+(b-a)*u,v);
    return [x,y-h*(1-v)-(edge?1.4:0)];
  };
  const cut=.05+rand()*.1;
  const lip=[at(.014,.16),at(cut,0),at(.64,.025),at(.93,0),at(.986,.11)];
  const face=[...lip,at(.994,.91),at(.89,1),at(.13,.976),at(.01,.85)];
  polygon(g,'#1b302fd4',lower(face,h+.82));
  polygon(g,'#2b423e',lower(face,h));
  polygon(g,'#506054',lower(face,h*.68));
  polygon(g,tones[Math.floor(rand()*tones.length)],face);
  polygon(g,'#324b463e',[at(.03,.98),at(.97,.99),at(.94,.74),at(.11,.85)]);
  line(g,face.slice(4,9),'#273d3a8c',.85);
  line(g,lower(lip,.92),'#263d39ba',.95);
  line(g,lip,edge?'#bfc599ad':'#eee4bca8',1.1);
  line(g,[face[8],face[0]],'#c4c798b0',.87);
  if(rand()<.36){
    const u=.22+rand()*.46;
    const crack=[at(u,.04),at(u+.08,.24),at(u+.035,.35),at(u+.16,.74)];
    line(g,lower(crack,.8),'#f5eab973',.63);
    line(g,crack,'#384f47c4',.8);
  }
  for(let i=0;i<9;i++){
    const [x,y]=at(.08+rand()*.84,.17+rand()*.68);
    ellipse(g,i%3?'#36504469':'#fcecbb87',x,y,.5+rand()*1.9,.55);
  }
  if(edge||rand()<.32)moss(g,...at(a<=-1?.1:.9,.62),rand);
}

export function drawPass(g,courses,left,top,span){
  const near=({x,y})=>x>left-92&&x<left+span+92&&y>top-64&&y<top+span+64;
  // Shade the whole bed before painting any slabs, including across tile seams.
  for(const c of courses){
    if(!near(c))continue;
    const {point,x,y}=c;
    wash(g,x+4,y+4,73,35,'#142e2c81');
    polygon(g,'#273a32b0',[point(-1.02,0),point(1.02,0),point(1.02,1),point(-1.02,1)]);
  }
  for(const c of courses){
    if(!near(c))continue;
    const {x,y,point,seed}=c,rand=randomFrom(seed);
    const joint=rand()*.74-.37;
    const cuts=rand()<.21?[-1,-.43+joint*.38,.3+joint*.54,1]:[-1,joint,1];
    for(let i=1;i<cuts.length;i++)block(g,c,cuts[i-1],cuts[i],rand);
    for(const side of [-1,1]){
      // Interrupted courses of older green stone shore up the shoulders.
      const patch=field(x/46+side*21,y/84,72);
      if(patch>.41){
        const width=.19+rand()*.16;
        block(g,c,side<0?-1-width:1,side<0?-1:1+width,rand,true);
      }
      for(let j=0;j<7;j++){
        const [u,v]=point(side*(1.06+rand()*.4),rand());
        const r=.75+rand()**2*2.8;
        ellipse(g,'#25372db9',u,v+1,r,r*.56);
        ellipse(g,j%2?'#6c7560':'#a29974',u-.34,v,r,r*.51);
      }
    }
  }
}
