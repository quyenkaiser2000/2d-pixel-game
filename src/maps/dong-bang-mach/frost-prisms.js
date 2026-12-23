import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {outline,path,TAU,wash} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {graphics} from '../../engine/graphics.js';

// From the deepest internal reflection to the sunward edge.
const palettes={
  frost:  ['#102747','#124467','#137faa','#50c7e9','#92f6ff','#f0ffff'],
  garden: ['#0c2845','#135568','#178990','#42d8c4','#96ffde','#edfff7'],
  mine:   ['#201d4d','#3c3174','#7954bb','#ba8ef7','#edb8ff','#fff4ff'],
  cavern: ['#121741','#282969','#5052a6','#9681eb','#c9c7ff','#f9f6ff'],
  lake:   ['#102353','#19487e','#367ac8','#75bbff','#bef4ff','#f5ffff']
};

const line=(g,points,color,width=1)=>outline(g,points,color,width,false);
const between=([x,y],[u,v],t)=>[x+(u-x)*t,y+(v-y)*t];

// x, height, waist radius, tip offset. A compact geode, asymmetric
// spires, a split crown, a wide comb and broken plates share one socket.
// Back rows are painted first; the last major blade carries the caustic.
const groups=[
  [[-16,45,9,-15],[17,30,8,16],[-7,68,11,-3],[6,112,17,11]],
  [[8,44,15,23],[-17,20,7,-20],[-3,52,13,-5],[14,90,13,20],[-8,83,15,-6]],
  [[-18,24,10,-16],[23,31,9,18],[12,48,16,9],[-9,63,21,-12]],
  [[-22,39,7,-23],[17,49,8,25],[-9,62,8,-22],[9,105,12,14],[0,89,10,-10]],
  [[14,40,11,28],[-19,27,8,-16],[-17,55,12,5],[-5,84,19,33]],
  [[16,43,9,31],[-14,32,8,-26],[0,37,11,7],[-9,63,11,-24],[10,73,14,23]],
  [[-21,25,8,-18],[18,23,9,15],[10,45,11,1],[-6,108,19,-22]],
  [[-10,41,12,-29],[21,33,9,20],[-1,54,15,-8],[9,79,17,6]]
];

function crystal(x,y,h,w,lean,rng,broken=false){
  // Horizontal cross sections stay parallel to the ground, even for a
  // leaning shaft. The front edge sits lower in the camera's projection.
  const tilt=(rng()-.5)*.35;
  const tipX=x+lean+w*(rng()-.5)*.52;
  const shoulder=broken?.86:.65+rng()*.15;
  const radius=.8+rng()*.23;
  const cuts=[-1,-.54+rng()*.19,rng()*.36-.16,.46+rng()*.2,1];
  const ring=(f,r)=>cuts.map(u=>[
    x+u*r*w+lean*f,
    y-h*f+w*r*((1-u*u)*.41+tilt*u)
  ]);
  const foot=ring(0,.71),crown=ring(shoulder,radius);
  const tip=[tipX,y-h],heel=[x+lean*shoulder+w*.54,y-h*(broken?.954:.86)];
  const top=broken?[tip,heel]:[tip];
  const shell=[...foot,crown[4],...top.slice().reverse(),crown[0]];
  return {x,y,h,w,foot,crown,tip,heel,broken,shell};
}

// All the facets terminate at the very same vertices. Cracks change
// direction at a ridge, and distal inclusions stay inside the volume.
function paintShard(g,gem,p,rng){
  const {h,w,foot,crown,tip,heel,broken,shell}=gem;
  const [night,deep,mid,light,ice,white]=p;
  g.save();g.lineJoin='round';
  polygon(g,night,shell);outline(g,shell,night,h<32?1.35:2.1);
  path(g,shell);g.clip();
  const bases=[mid,light,deep,night],tops=[ice,white,light,mid];
  const side=(i,t)=>between(foot[i],crown[i],t);
  for(let j=0;j<4;j++){
    const a=foot[j],b=foot[j+1],c=crown[j+1],d=crown[j];
    const fill=g.createLinearGradient(...a,...d);
    fill.addColorStop(0,night);fill.addColorStop(.24,bases[j]);
    fill.addColorStop(.63,j===1?mid:bases[j]);fill.addColorStop(1,tops[j]);
    polygon(g,fill,[a,b,c,d]);
    polygon(g,ice+'4b',[side(j,.19),side(j+1,.45+rng()*.35),side(j,.4+rng()*.52)]);
    polygon(g,night+'49',[b,side(j,.31),side(j+1,.46)]);
    if(h>30){
      const cut=.41+rng()*.42;
      polygon(g,j===1?white+'6b':ice+'51',[side(j,cut),between(c,d,.61),d]);
      line(g,[side(j,.25+rng()*.43),d],j<2?white+'bb':ice+'93',.8);
    }
  }
  if(h>34){
    // Inverted inner crystal and trapped laminae, with a dark reverse face.
    const core=between(crown[1],crown[2],.82);
    polygon(g,ice+'69',[side(1,.22),core,side(3,.62),side(2,.08)]);
    polygon(g,white+'76',[side(1,.22),core,side(2,.39)]);
    polygon(g,deep+'a1',[side(1,.58),side(3,.86),side(3,.73),side(2,.54)]);
    // A thin, denser inclusion throws a second, displaced reflection.
    const streak=between(crown[2],crown[3],.45);
    polygon(g,white+'84',[side(2,.35),streak,side(2,.69)]);
    const k=.24+rng()*.26;
    const fissure=[side(0,k),side(1,k+.07),side(2,k-.015),side(3,k+.13),side(4,k+.16)];
    line(g,fissure,night+'97',1.7);
    line(g,fissure.map(([u,v])=>[u,v-.86]),ice+'d9',.84);
    line(g,[fissure[3],side(2,k+.22),side(2,k+.32)],white+'7e',.72);
    for(let i=0;i<17;i++){
      const u=.11+.81*rng(),a=side(0,u),b=side(4,u);
      const [cx,cy]=between(a,b,rng());
      pixel(g,cx,cy,1,rng()<.18?2:1,i%4?ice+'ac':white);
    }
  }
  const cap=[light,white,ice,mid];
  for(let j=0;j<4;j++){
    const apex=broken&&j>1?heel:tip;
    polygon(g,cap[j],[crown[j],crown[j+1],apex]);
    polygon(g,j===1?ice+'87':deep+'36',[crown[j+1],between(crown[j+1],apex,.58),crown[j]]);
  }
  if(broken)polygon(g,white+'c5',[crown[2],tip,heel]);
  line(g,crown,deep+'9d',1.45);
  line(g,[side(0,.3),crown[0],tip,crown[2],side(2,.2)],white+'e6',1);
  line(g,[broken?heel:tip,crown[4],side(4,.12)],ice,.9);
  line(g,[side(1,.83),crown[1],crown[2]],white,1.25);
  if(h>35)wash(g,...side(2,.52),w*1.5,h*.34,light+'60');
  g.restore();
}

// A low moraine wraps around the foot, including the front face of the
// nearest shaft. Only the upper ridges collect snow.
function socket(g,rng,p,front,snow){
  for(let i=0;i<17;i++){
    const a=(i+rng())/17*Math.PI;
    const x=Math.cos(a)*(16+rng()*19),y=Math.sin(a)*(6+rng()*6)*(front?1:-1)+rng()*4-2;
    const w=2+rng()*7,h=2+rng()*6;
    const rim=[[x-w,y],[x-w*.56,y-h],[x+w*.54,y-.86*h],[x+w,y],[x+w*.38,y+3],[x-w*.68,y+2]];
    polygon(g,p[0],rim);outline(g,rim,'#0e2037',1.6);
    polygon(g,'#3e5970',[rim[0],rim[1],rim[2],[x,y+1],rim[5]]);
    const crest=[rim[0],rim[1],rim[2],[x+.45*w,y-.41*h],[x-w*.4,y-.27*h]];
    polygon(g,rng()<snow?'#acceea':'#5d849c',crest);
    line(g,[rim[0],rim[1],rim[2]],i%4?p[3]+'91':'#e1f9fd',.8);
    if(i%3===0)line(g,[rim[2],[x,y],rim[4]],p[3],1);
  }
}

export function crystalCluster(variant,region){
  const rng=randomFrom(5317+variant*631);
  const sign=(variant===4||variant===6?-1:1)*(region==='garden'||region==='mine'?-1:1);
  const shafts=groups[variant].map(([x,h,w,dx],j)=>
    crystal(x*sign,-6+j*1.6,h,w,dx*sign,rng,(variant===2||variant===7||variant===4)&&j%2===1));
  const focus=shafts.at(-1);
  const p=palettes[region];
  const snow=region==='frost'||region==='lake'?.61:.18;
  function paint(g){
    const rand=randomFrom(3761+variant*1597);
    socket(g,rand,p,false,snow);
    for(const shaft of shafts)paintShard(g,shaft,p,rand);
    socket(g,rand,p,true,snow);
    // Uneven splinters sit in the fissure; broken moraine and thin
    // frost extend out into the terrain on the downhill side.
    for(let j=0;j<8;j++){
      const x=rand()*57-28;
      const size=rand()*(Math.abs(x)>.61*28?19:9)+5;
      const chip=crystal(x,7+rand()*6,size,2.4+rand()*3.3,x*.41,rand);
      paintShard(g,chip,p,rand);
    }
    for(let i=0;i<57;i++){
      const u=(rand()-.5)*95,v=(1-(u/48)**2)*(9+rand()**2*13)+rand()*5-2;
      const w=.6+rand()**2*4;
      ellipse(g,'#121b336f',u+1,v+1,w+1,w*.54);
      const light=rand()<snow?'#ceeafd':i%3?'#6890a8':p[3];
      polygon(g,p[0],[[u-w,v],[u-.7*w,v-w*.57],[u+w,v-w*.43],[u+w,v],[u,v+.34*w]]);
      pixel(g,u-.8*w,v-.55*w,w*1.32,1,light);
    }
  }
  return {paint,focus,p};
}

// One soft texture per colour. Keep gradients, silhouettes and refractions
// out of the animation loop, including at fractional camera zoom.
const halos=new Map();
function glow(color){
  if(!halos.has(color))halos.set(color,smallSprite(96,48,48,
    g=>wash(g,0,0,48,48,color),{density:1}));
  return halos.get(color);
}
function halo(g,paint,x,y,rx,ry,strength){
  g.save();g.globalAlpha*=strength;g.translate(x,y);g.scale(rx/48,ry/48);paint(g,0,0);g.restore();
}

export function illuminate({focus,p},variant){
  const {tip,crown,foot,w,h}=focus;
  const aura=glow(p[3]),mist=glow(p[4]);
  const [cx,cy]=between(foot[2],crown[2],.63);
  const [ax,ay]=crown[1],[bx,by]=crown[2];
  const [tx,ty]=tip;
  const speed=.69+.073*variant;
  const pulse=(t,phase)=>.5+.33*Math.sin(t*speed+phase)+.17*Math.cos(t*1.62-phase);
  function reflection(g,t,phase){
    const strength=pulse(t,phase);
    halo(g,aura,4,3,72,26,.35+.24*strength);
    halo(g,mist,5,10,43,9,.26+.18*strength);
    halo(g,aura,-17,15,46,8,.18+.19*strength);
  }
  function radiance(g,t,phase,reduced){
    const light=reduced?.37:pulse(t,phase);
    g.save();g.globalCompositeOperation='lighter';
    halo(g,aura,cx,cy,w*2.96,h*.59,.105+light*.17);
    halo(g,mist,cx,cy,w*.7,h*.27,.11+light*.19);
    halo(g,aura,tx,ty+4,w*1.7,w*2,.09+light*.12);
    halo(g,aura,2,2,34,14,.14+light*.16);
    g.restore();
    if(reduced)return;
    // A moving internal reflection follows the front arris instead of
    // crossing the silhouette when the crystal leans into the wind.
    const age=(t*(.124+.007*variant)+phase)%1;
    const q=.48+.5*age;
    const u=foot[2][0]+(bx-foot[2][0])*q,v=foot[2][1]+(by-foot[2][1])*q;
    const a=Math.sin(age*Math.PI)**2;
    halo(g,mist,u,v,w*1.18,h*.18,.74*a);
    g.save();g.globalAlpha*=a;
    g.strokeStyle=p[5];g.lineWidth=1.23;
    g.beginPath();g.moveTo(u,v);
    g.lineTo(u+(foot[2][0]-bx)*.15,v+(foot[2][1]-by)*.15);g.stroke();
    g.restore();
    const flash=Math.max(0,Math.cos((age-.88)*TAU))**21;
    if(flash>.002){
      const x=ax+(bx-ax)*.75,y=ay+(by-ay)*.75;
      halo(g,mist,x,y,20,20,flash*.9);
      g.save();g.globalAlpha*=flash;
      pixel(g,x-4,y,9,1,p[5]);pixel(g,x,y-6,1,13,p[5]);pixel(g,x-1,y-1,3,3,p[5]);
      g.restore();
    }
    const count=Math.round(graphics.particles*.05);
    for(let j=0;j<count;j++){
      const f=(t*(.17+.017*j)+phase*.67+j*.382)%1;
      const k=f*f*(3-2*f);
      const x=tx+(j%2?-1:1)*(3+j*4+7*Math.sin(phase+j+f*3.8))+5*k;
      const y=ty+15+j*4-(39+j*5)*k;
      const alpha=Math.sin(f*Math.PI)**2;
      halo(g,aura,x,y,6,8,alpha*.83);
      g.save();g.globalAlpha*=alpha;
      pixel(g,x,y,j===0?2:1,j%2?1:2,p[5]);g.restore();
    }
  }
  return {reflection,radiance};
}


// Project the base of each fragment onto the load, keeping the crystals
// upright. The cart provides the clipping edge of its near rim.
export function paintCargo(g,project,variant){
  const rng=randomFrom(2131+variant*131);
  for(let row=0;row<3;row++){
    const count=[6,5,8][row];
    for(let i=0;i<count;i++){
      const s=76*(i/(count-1)-.5)+rng()*4-2;
      const [x,y]=project(s,(row-1)*11+rng()*4-2);
      const peak=row===1&&i===(variant?3:1);
      const h=peak?44:[16,23,8][row]+rng()*16-Math.abs(s)*.14;
      const radius=peak?12:row===2?5+rng()*3:7+rng()*4;
      const fragment=crystal(x,y,h,radius,(rng()-.5)*12+s*.09,rng,!peak&&rng()<.35);
      paintShard(g,fragment,palettes.mine,rng);
    }
  }
}


export function veinLight(g,edge,region,time,phase){
  const age=(time*.149+phase)%1;
  if(age>.48)return;
  const t=age/.48;
  const [[x,y],[u,v]]=edge;
  const k=t*t*(3-2*t),a=x+(u-x)*k,b=y+(v-y)*k;
  const strength=Math.sin(t*Math.PI)**2;
  halo(g,glow(region==='mine'?'#c39afe':'#89eeff'),a,b,12,10,.76*strength);
  g.save();g.globalAlpha*=strength;
  pixel(g,a,b,2,1,'#f9ffff');
  g.restore();
}
