import {canvas,clamp,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,beveled,contour,diamond,outline,path,TAU,wash} from '../tong-mon/inlay-art.js';
import {stoneCourse,mirrored,jewel} from '../tong-mon/seal-stone-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {bridges,bridgeFrame,courts,landscape,LAVA} from './layout.js';
import {heatPulse} from './lava-flow.js';
import {paintChannels} from './court-inlay.js';
import {terraces,plinth,steps,frontRun,backRun,sideRun,sealPitch,sealOffset,sealSpokes} from './court-plan.js';

const {sin,cos,PI}=Math;
const ink='#1e1422',gold='#ce8747',glint='#ffcf7a',hot='#ff7823';
const ash=['#493946','#594350','#302633','#64525a','#ab8073'];
const iron=['#32293a','#443341','#211927','#443a49','#937471'];
const brass=['#975236','#b96733','#652f29','#d98d46','#ffe19a'];
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const circle=(g,r,c,w)=>arc(g,0,0,r,r,0,TAU,c,w);

export const courtPad=72;
function filigree(g,points,width=1.4,c=gold){
  contour(g,points,false,.36);
  g.lineWidth=width+2.3;g.strokeStyle=ink;g.stroke();
  g.lineWidth=width;g.strokeStyle=c;g.stroke();
}

function plate(g,x,y,w,h,rand,color){
  const shape=beveled(x,y,w,h,1+rand()*2);
  polygon(g,color,shape);
  line(g,[shape[6],shape[7],shape[0],shape[1]],'#e6b58d69',1.1);
  line(g,shape.slice(2,6),'#100b1877',1.6);
  for(let k=0;k<17;k++){
    const u=x+(rand()-.5)*(2*w-6),v=y+(rand()-.5)*(2*h-3);
    pixel(g,u,v,rand()*3+1,1,k%4?'#2119273e':'#ffc08f40');
  }
  if(rand()<.31){
    const u=x+(rand()-.5)*w;
    polygon(g,'#332538b0',[[u,y-h],[u+5,y-h],[u+2,y-h+3]]);
    line(g,[[u+2,y-h+2],[u+4,y-4],[u+1,y-2],[u+5,y+4]],'#2518289c');
  }
}

// Fissures branch and taper out towards the undamaged slabs.
function fracture(g,x,y,length,rand){
  const lean=rand()*8-4;
  for(let i=0;i<length;i++){
    const u=x+lean+rand()*22-11,v=y+2+rand()*9,w=.4+(1-i/length)*1.23;
    line(g,[[x+.7,y+.7],[u+.7,v+.7]],'#f2b47255',w);
    line(g,[[x,y],[u,v]],'#231622ba',w);
    if(rand()<.24){
      const dx=rand()*23-11;
      line(g,[[x,y],[x+dx,y+2],[x+dx*.75,y+5],[x+dx*1.35,y+11]],'#23162290',.8);
    }
    x=u;y=v;
  }
}

// Stone, polished face, trim and enamel. Western iron takes a cooler
// reflection, while the forge to the east is stained with copper oxide.
const quarry={
  ember:['#554452','#68515a','#cd894b','#ed652c'],
  sun:  ['#594148','#775651','#bc7a46','#ea9942'],
  chain:['#41394c','#595267','#b8a08c','#9b838a'],
  kiln: ['#55323e','#705054','#e58a47','#fe8135'],
  crown:['#392738','#5b424d','#e9a458','#d83d24'],
  key:  ['#42313f','#604655','#c88b51','#ff7734'],
  star: ['#382436','#543645','#e67f40','#ffb343']
};

// Wide fitted flags with chipped corners and a skim of powder in the
// lee of each joint. Finer detail is baked at twice the world resolution.
function flag(g,x,y,w,h,stone,rand){
  const nick=()=>1+rand()**3*5;
  const face=[[x+nick(),y],[x+w-nick(),y],[x+w,y+nick()*.64],
    [x+w,y+h-nick()*.74],[x+w-nick(),y+h],[x+nick(),y+h],
    [x,y+h-nick()*.56],[x,y+nick()*.84]];
  polygon(g,rand()<.44?stone[0]:stone[1],face);
  const cut=x+w*(.31+rand()*.38);
  polygon(g,'#ffdbb316',[face[7],face[0],[cut,y],[cut+5,y+h*.36],[x+w*.23,y+h*.65]]);
  polygon(g,'#1d111f2b',[face[6],face[5],face[4],face[3],[x+w*.7,y+h-3],[x+w*.26,y+h-2]]);
  line(g,[face[6],face[7],face[0],face[1]],'#d7b29366',1);
  line(g,face.slice(2,6),'#130e1985',1.45);
  if(rand()<.34){
    polygon(g,'#231927',[ [cut-5,y],[cut+4,y],[cut+2,y+3],[cut,y+3.5] ]);
    const scar=[[cut+2,y+3],[cut+5,y+h*.36],[cut+3,y+h*.49],[cut+8,y+h*.81]];
    line(g,scar.map(([u,v])=>[u+1,v]),'#fdc3936b',.8);
    line(g,scar,'#201625d2',1.12);
  }
  for(let i=0;i<17;i++){
    const u=x+rand()*(w-10)+3,v=y+2+rand()*(h-4);
    const tone=i%3?'#180f213c':'#efc49242';
    pixel(g,u,v,1+rand()**2*5,.7,tone);
    if(i%4===0)pixel(g,u-1,v+1.25,1.8,.87,tone);
  }
}

// Inset all eight edges by the same distance in plan, *then* project.
// A screen-space stroke would make the near coping twice as thick.
function curb(d,r){
  const cut=d.cut-r*(2-Math.SQRT2);
  return beveled(0,0,d.w-r,d.h*2-r,cut).map(([x,y])=>[x,y*.5]);
}

function rim(g,d,tone,rand){
  const inner=curb(d,15),outer=curb(d,1);
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    const along=(ring,t)=>ring[i].map((a,k)=>a+(ring[j][k]-a)*t);
    const [x,y]=outer[i],dx=outer[j][0]-x,dy=outer[j][1]-y;
    const len=Math.hypot(dx,dy*2),n=Math.max(1,Math.round(len/43));
    for(let k=0;k<n;k++){
      const f=k/n,b=(k+1)/n;
      const lip=[along(outer,f),along(outer,b),along(inner,b),along(inner,f)];
      polygon(g,rand()<.51?tone[0]:iron[3],lip);
      line(g,lip.slice(0,2),'#e5ba98b3',1.44);
      line(g,[lip[1],lip[2]],ink,1.5);
      line(g,[lip[0],lip[3]],'#d6947172',.85);
    }
    // Flush bronze clasps mark the mitres. Local axes sit on the paving
    // plane even where the edge turns through 45 degrees.
    const [u,v]=inner[i],a=inner[j][0]-u,b=2*(inner[j][1]-v),l=Math.hypot(a,b);
    g.save();g.translate(u,v);g.scale(1,.5);g.rotate(Math.atan2(b,a));
    const count=i%2?1:Math.max(1,Math.round(l/105));
    for(let k=0;k<count;k++){
      const t=(k+.5)*l/count;
      g.save();g.translate(t,6);
      const corner=i%2;
      const r=corner?Math.min(l*.45,30):17;
      const clasp=[[-r,0],[-10,-4],[0,-9],[10,-4],[r,0],[10,4],[0,9],[-10,4]];
      polygon(g,'#311d29',clasp);outline(g,clasp,ink,3);
      outline(g,clasp,tone[2],1.2);
      diamond(g,0,0,9,6,tone[2]);diamond(g,0,0,7,4,ink);
      diamond(g,0,0,4.5,2.7,corner?tone[3]:gold);
      line(g,[[-7,0],[0,-5],[4,-2]],glint,.96);
      g.restore();
    }
    g.restore();
  }
  for(const [r,c,width] of [[5,'#1c1425ae',1],[13,ink,2.1],[16,tone[2],1.2],[26,gold,1.15],[29,ink,1.3]]){
    outline(g,curb(d,r),c,width);
  }
}

function slabs(g,w,h,d,rand){
  const stone=quarry[d.seal];
  polygon(g,ink,curb(d,0));
  polygon(g,'#311f2e',curb(d,10));
  g.save();path(g,curb(d,28));g.clip();
  g.fillStyle='#251b29';g.fillRect(-w,-h,w*2,h*2);
  let row=0;
  for(let y=-h;y<h;row++){
    const pitch=row%3===2?26:22;
    for(let x=-w-75+(row%2)*33;x<w;){
      const width=52+Math.floor(rand()*28);
      flag(g,x,y,width-.45,pitch-.47,stone,rand);
      x+=width;
    }
    y+=pitch;
  }
  const shade=g.createLinearGradient(0,-h,0,h);
  shade.addColorStop(0,'#211324d1');shade.addColorStop(.28,'#ff986414');
  shade.addColorStop(.57,'#2b162415');shade.addColorStop(1,'#190e2299');
  g.fillStyle=shade;g.fillRect(-w,-h,2*w,2*h);
  for(let k=0;k<w/19;k++)fracture(g,(rand()-.5)*2*w,(rand()-.55)*2*h,2+rand()*5,rand);
  // Corbels and the projecting cap darken the paving right at the rim.
  for(const [r,width] of [[29,29],[29,13],[30,5]])outline(g,curb(d,r),'#1d10242d',width);
  g.restore();
  rim(g,d,stone,rand);
  // A pair of chased bronze volutes, set into each corner. Work in the
  // local ground plane so the floor reads continuously across the mitre.
  mirrored(g,()=>{
    for(const side of [-1,1]){
      const a=d.cut;
      g.save();g.scale(1,.5*side);g.translate(w,2*h);
      const length=Math.min(84,w-d.cut-7);
      for(const turn of [0,1]){
        g.save();
        if(turn)g.transform(0,1,1,0,0,0);
        const tip=turn?Math.min(87,2*h-a-10):length;
        const p=[[-a-tip,-33],[-a-23,-33],[-a-13,-39],[-a-6,-48],
          [-a-11,-56],[-a-22,-55],[-a-24,-47],[-a-17,-45],[-a-15,-49]];
        filigree(g,p,1.8,stone[2]);
        filigree(g,[[-a-42,-41],[-a-32,-41],[-a-28,-45],[-a-35,-50],[-a-41,-45]],1.2);
        g.restore();
      }
      g.restore();
    }
  });
}

function flame(g){
  const tongue=[[0,62],[-25,55],[-46,38],[-50,8],[-37,17],[-44,-34],[-24,-9],
    [1,-72],[9,-42],[35,-13],[30,7],[49,-7],[46,29],[26,52],[0,62]];
  contour(g,tongue,true,.18);
  g.strokeStyle=ink;g.lineWidth=7;g.stroke();
  g.strokeStyle=gold;g.lineWidth=3;g.stroke();
  const glow=g.createLinearGradient(0,-65,0,66);
  glow.addColorStop(0,'#711e29');glow.addColorStop(.62,'#bc3922');glow.addColorStop(1,'#ff8f2b');
  g.fillStyle=glow;g.fill();
  mirrored(g,()=>filigree(g,[[0,56],[11,41],[24,32],[31,17],[11,26],[0,-35]],2,glint));
  jewel(g,0,22,11,21,'#ffca47');
}

// Four gilded claw marks turn around the heart of the throne.
function crown(g){
  for(let i=0;i<4;i++){
    g.rotate(PI*.5);
    const claw=[[12,-43],[34,-50],[28,-59],[65,-28],[69,-7],[61,-16],
      [64,22],[54,12],[42,37],[47,-3],[36,-28]];
    contour(g,claw,true,.14);
    g.fillStyle='#76252a';g.fill();
    g.strokeStyle=ink;g.lineWidth=5;g.stroke();
    g.strokeStyle='#de8e3a';g.lineWidth=1.5;g.stroke();
    filigree(g,[[36,-42],[54,-23],[57,-4],[52,-16],[52,7]],1,hot);
    jewel(g,49,-25,3,5,glint);
  }
  circle(g,39,ink,3);circle(g,38,gold,1);
  g.scale(.53,.53);flame(g);
}

// The seal artwork is drawn in a circular plan, then pitched with the
// floor. Every district has a different centre and different spoke count.
function sigil(g,{seal,r,emblem}){
  g.save();g.scale(r/100,r*sealPitch/100);
  const count=sealSpokes[seal];
  const disc=g.createLinearGradient(-19,-99,16,102);
  disc.addColorStop(0,'#24192b');disc.addColorStop(.46,'#584054');
  disc.addColorStop(.63,'#332230');disc.addColorStop(1,'#1d1324');
  ellipse(g,disc,0,0,101,101);
  const center=g.createRadialGradient(-13,-21,7,0,0,81);
  center.addColorStop(0,seal==='crown'?'#7a3035':'#60343c');
  center.addColorStop(.8,seal==='chain'?'#2c2135':'#3c2030');
  center.addColorStop(1,'#1d1327');
  ellipse(g,center,0,0,80,80);
  arc(g,0,0,80,80,PI,TAU,'#130b18',2.4);
  arc(g,0,0,80,80,.12,PI-.12,'#efac64',1.1);
  for(const [radius,c,l] of [[102,ink,4],[101,gold,1.25],[97,'#996342',2],[84,ink,5],[82,gold,1.2],[77,'#97513a',1.5]]){
    circle(g,radius,c,l);
  }
  for(let i=0;i<count;i++){
    g.save();g.rotate(i*TAU/count);
    const n=Math.round(48/count);
    for(let k=1;k<n;k++){
      const a=k*TAU/(n*count);
      line(g,[[89*cos(a),89*sin(a)],[94*cos(a),94*sin(a)]],k%2?'#8d5336':'#d99955',1.7);
    }
    const angle=TAU/count;
    arc(g,0,0,86,86,.11,angle-.11,'#301425',2.4);
    arc(g,0,0,86,86,.112,angle-.112,'#c47742',.8);
    for(const s of [-1,1]){
      const claw=[[101,0],[96,s*9],[92,s*12],[92,s*8],[85,s*6],[81,0]];
      polygon(g,'#5c2b32',claw);
      line(g,claw,ink,2.5);line(g,claw,'#d6944e',1.05);
      diamond(g,94,s*8,1.15,2.2,'#ffe4a4');
    }
    jewel(g,90,0,11,7,i%2?'#ae3927':hot);
    if(seal==='sun'||seal==='star'||seal==='ember'){
      const beam=seal==='ember'?[[52,-5],[70,-19],[62,-2],[74,8],[49,17],[58,4]]:
        [[9,0],[42,-12],[72,0],[40,11]];
      polygon(g,i%2?'#853530':'#652532',beam);
      outline(g,beam,gold,1.4);line(g,[[39,0],[66,0]],'#e98632',2);
    }else if(seal==='chain'){
      for(let x=39;x<=74;x+=15){
        const loop=beveled(x,0,12,7,5);
        outline(g,loop,ink,7);outline(g,loop,gold,2.8);
      }
    }else if(seal==='kiln'){
      contour(g,[[15,-7],[36,-34],[71,-27],[56,-19],[54,17],[37,51],[-4,68],[22,44],[28,17]],true,.24);
      g.fillStyle='#8b342b';g.fill();g.strokeStyle='#db8d40';g.lineWidth=2;g.stroke();
      filigree(g,[[21,-4],[48,-18],[43,8],[31,28]],2,hot);
    }else if(seal==='key'){
      filigree(g,[[24,0],[46,0],[46,-26],[27,-26],[27,-14],[58,-14],[58,14],[46,14],[46,27]],3);
    }
    g.restore();
  }
  if(emblem)emblem(g);
  else if(seal==='crown')crown(g);
  else if(seal==='key'||seal==='chain'){
    circle(g,58,'#d69a5b5c',1);
    for(let i=0;i<4;i++){
      g.rotate(PI*.5);
      filigree(g,[[69,16],[59,38],[38,59],[16,69],[34,48],[45,41],[42,34],[35,35],[38,39]],1.6);
      jewel(g,47,47,4,4,hot);
    }
    const lock=beveled(0,0,24,24,6);
    polygon(g,'#752a29',lock);outline(g,lock,glint,2);jewel(g,0,0,12,19,hot);
  }else{
    const s=seal==='ember'?.91:seal==='star'?.58:.43;
    g.scale(s,s);flame(g);
  }
  g.restore();
}

function wings(g,w,d,shift){
  const a=d.r,b=w-36,mid=(a+b)/2;
  g.save();g.translate(0,shift);
  mirrored(g,()=>{
    if(b-a>48){
      const rail=[[a,0],[a+14,-10],[mid,-6],[b-14,-9],[b,0],[b-14,9],[mid,6],[a+14,10]];
      polygon(g,'#392433',rail);outline(g,rail,ink,3);outline(g,rail,'#bb7644',1.2);
      for(const u of [a+(b-a)*.19,b-(b-a)*.19])diamond(g,u,0,(b-a)*.08,2.7,'#aa4d32');
    }
    jewel(g,mid,0,Math.min(17,(b-a)*.2),5,hot);
    for(const s of [-1,1]){
      g.save();g.scale(1,s);
      if(b-a>75){
        filigree(g,[[a*.85,37],[a+6,17],[mid,23],[b-23,14],[b-14,18],[b-20,24],[b-23,20]]);
        filigree(g,[[mid,23],[mid-24,35],[a+10,32],[a+16,26],[a+23,30]],1);
      }else filigree(g,[[a*.83,32],[a*.96,19],[a+15,19],[a+19,27],[a+13,32],[a+7,28],[a+11,25]]);
      g.restore();
    }
  });
  sigil(g,d);
  g.restore();
}

// The projected run includes the height of every exposed riser. Keep the
// upper nosing flush with the floor, the last riser seated on the road.
function stairs(g,x,y,wide,rand){
  const end=frontRun+plinth,drop=plinth/steps,run=frontRun/steps;
  g.save();g.translate(x,y);
  wash(g,0,end-2,wide+46,21,'#110b1bd6');
  polygon(g,ink,[[-wide-4,-9],[wide+4,-9],[wide+11,end],[-wide-11,end]]);
  for(let i=0;i<steps;i++){
    const w=wide+i*2,v=i*(run+drop),lip=v+run;
    const n=Math.ceil(w/15),unit=w*2/n;
    // Broken bond lets a slab bridge the joint beneath it.
    for(let k=0;k<n;k++){
      const a=-w+k*unit;
      pixel(g,a,lip,unit-1,drop,i%2?'#422d34':'#49333b');
      pixel(g,a,lip+1,unit-1,1.5,'#211622');
      plate(g,a+unit/2,v+run*.5,unit/2-.2,run*.5,rand,i%2?'#6c5452':'#79605a');
      if((k+i)%3===0)pixel(g,a+2,lip+drop-2,unit*.42,1,'#735147');
    }
    line(g,[[-w,lip],[w,lip]],'#e0ac7a',1.25);
    line(g,[[-w,lip+drop-.5],[w,lip+drop-.5]],'#221626',1.4);
    for(const s of [-1,1]){
      const u=s*(wide-16+i*1.6);
      pixel(g,u-2,v,4,run,'#3d2430');pixel(g,u-1,v,2,run,'#d39451');
      pixel(g,u-1,lip,2,drop,'#71412a');
    }
  }
  // Threshold and boulder-backed balustrades. Keep their feet outside the
  // navigation corridor all the way down, including the broad gate apron.
  for(const [v,h,c] of [[-10,10,ink],[-9,7,ash[0]],[-8,1,gold],[-2,1,'#efa864']])
    pixel(g,-wide,v,wide*2,h,c);
  jewel(g,0,-6,8,4,hot);
  mirrored(g,()=>{
    const rail=[[wide-6,-9],[wide+6,-9],[wide+15,end-6],[wide+1,end-6]];
    polygon(g,ink,rail.map(([u,v])=>[u,v+9]));
    polygon(g,iron[3],rail);outline(g,rail,ink,2);
    line(g,[[wide,-7],[wide+8,end-6]],gold,3.4);
    line(g,[[wide-2,-7],[wide+6,end-6]],glint,1);
    for(const [u,v] of [[wide,-6],[wide+8,end-2]]){
      g.save();g.translate(u,v);
      stoneCourse(g,0,9,8,4,-3,3,iron);
      stoneCourse(g,0,7,6,3,3,10,brass);
      stoneCourse(g,0,8,7,3,10,14,iron);
      jewel(g,0,-14,4,3,hot);g.restore();
    }
  });
  g.restore();
}

// From above, the far flight recedes away from the viewer. Only the tread
// tops can be seen. The near face of each slab hides the next riser.
function rearStairs(g,h,rand){
  const pitch=(backRun-plinth)/steps;
  g.save();g.translate(0,-h);
  pixel(g,-63,-pitch*steps,126,pitch*steps+10,ink);
  for(let i=steps-1;i>=0;i--){
    const v=-(i+.5)*pitch;
    for(let k=-2;k<=2;k++)plate(g,k*23,v,11.3,pitch*.48,rand,ash[i%2]);
    line(g,[[-58,v-pitch/2],[58,v-pitch/2]],'#c48a59',1);
  }
  for(let k=-2;k<=2;k++)plate(g,k*23,4.5,11.35,4,rand,ash[1]);
  for(const s of [-1,1]){
    pixel(g,s*59-2,-pitch*steps,4,pitch*steps+9,'#7d5144');
    pixel(g,s*59,-pitch*steps,1.5,pitch*steps+9,gold);
    jewel(g,59*s,5,5,3,hot);
  }
  g.restore();
}

// Side exits descend along x. Both edges shift down by the physical rise,
// while the near cheek tapers to zero where it meets the road.
function sideStairs(g,rand){
  const pitch=sideRun/steps,drop=plinth/steps;
  polygon(g,'#100b18b0',[[-12,36],[sideRun,36+plinth],[sideRun+7,49+plinth],[-12,48+plinth]]);
  for(let i=0;i<steps;i++){
    const x=i*pitch,v=i*drop;
    const edge=40+v;
    polygon(g,iron[0],[[x,edge],[x+pitch,edge],[x+pitch,40+plinth],[x,40+plinth]]);
    line(g,[[x,edge],[x,40+plinth],[x+pitch,40+plinth]],ink,1.3);
    for(let j=0;j<5;j++)plate(g,x+pitch/2,-32+v+j*16,pitch/2,7.95,rand,i%2?ash[0]:ash[1]);
    pixel(g,x+pitch-1,v-40,1.5,80,'#251727');
    pixel(g,x+pitch-2,v-40,1,80,'#dbad83');
  }
  for(let j=0;j<5;j++)plate(g,-7,-32+j*16,7,8,rand,ash[0]);
  for(const s of [-1,1]){
    const a=s*41,b=a+plinth;
    const rail=[[-14,a-5],[0,a-5],[sideRun,b-5],[sideRun,b+2],[0,a+2],[-14,a+2]];
    polygon(g,iron[1],rail.map(([x,y])=>[x,y+4]));
    polygon(g,iron[3],rail);outline(g,rail,ink,1.45);
    line(g,[[-14,a-2],[0,a-2],[sideRun,b-2]],gold,1.6);
    jewel(g,sideRun,b-1,4.3,3,hot);
  }
}
// The throne extends over both plunge pools. Follow the actual molten
// edge so a chamfer or a dry corner cannot pick up a glowing foundation.
function abutments({x,y,w,h,cut}){
  const {at}=landscape(),stones=[];
  for(const side of [-1,1]){
    for(let v=-h+cut/2+14;v<h-cut/2-10;v+=22){
      const u=x+side*(w+10),depth=y+v;
      if(at(u,depth)===LAVA)stones.push({side,v,u,depth});
    }
  }
  return stones;
}
let throneFoot;
function drawAbutments(g,d){
  const rand=randomFrom(773);
  for(const {side,v} of throneFoot??=abutments(d)){
    g.save();g.translate(side*d.w,v+plinth);g.scale(side,1);
    const b=10+rand()*6;
    const toe=[[0,-11],[b-4,-11],[b,-5],[b,6],[b-3,11],[0,11]];
    wash(g,7,0,33,19,'#311020bd');
    polygon(g,'#3c1b27',toe);outline(g,toe,ink,1.5);
    polygon(g,'#603032',[[b-4,-11],[b,-5],[b,6],[b-5,3]]);
    polygon(g,'#864435',[[0,-9],[b-5,-9],[b-1,-5],[3,-3]]);
    line(g,toe.slice(1,5),'#e95d1e',1.35);
    line(g,[[b,-4],[b,3]],'#ffc542',1.25);
    g.restore();
  }
}
// Break the front course into recessed bays. Their ends are keyed to the
// stair cheeks so no seam or bronze clamp is clipped by a flight.
function fascia(g,left,right,y){
  const n=Math.max(1,Math.round((right-left)/62)),span=(right-left)/n;
  for(let i=0;i<n;i++){
    const x=left+span*(i+.5);
    const panel=beveled(x,y,span/2-3,5,3);
    polygon(g,iron[2],panel);
    outline(g,panel,'#80605a',.9);
    line(g,panel.slice(0,4),ink,1.4);
    for(const s of [-1,1]){
      const u=x+s*(span/2-8);
      line(g,[[x+s*6,y],[u,y]],'#785042',1.25);
      diamond(g,u,y,2,1.3,gold);
    }
    diamond(g,x,y,6,3.7,brass[0]);diamond(g,x,y,4,2.4,iron[0]);
    diamond(g,x,y,1.9,1.25,glint);
    if(i===0)continue;
    const u=x-span/2;
    pixel(g,u-2,y-7,4,14,ink);pixel(g,u-1,y-6,2,12,ash[3]);
    pixel(g,u-1,y-6,1,9,'#966958');
  }
}
export function paintCourt(x,y,w,h,surface=canvas){
  const image=surface((w+courtPad)*4,(h+courtPad)*4),g=image.getContext('2d');
  const rand=randomFrom(x*149+y),d=terraces.find(c=>c.x===x&&c.y===y),cut=d.cut;
  g.scale(2,2);g.translate(w+courtPad,h+courtPad);g.lineJoin='round';
  for(const n of [17,11,6]){
    const shape=beveled(0,0,w+n,2*h+n,cut).map(([u,v])=>[u,v/2+plinth+6]);
    polygon(g,'#150f1c40',shape);
  }
  if(d.seal==='crown')drawAbutments(g,d);
  stoneCourse(g,0,w+5,h*2+8,cut,-plinth,-18,iron);
  stoneCourse(g,0,w-2,h*2-4,cut,-18,-3,ash);
  const edge=w-cut-4;
  if(d.south===undefined)fascia(g,-edge,edge,h+8);
  else{
    fascia(g,-edge,d.south-d.wide-6,h+8);
    fascia(g,d.south+d.wide+6,edge,h+8);
  }
  stoneCourse(g,0,w+2,h*2+4,cut,-5,0,iron);
  slabs(g,w,h,d,rand);
  if(d.seal==='key'){
    // The two gate lions sit on projecting cheeks, not outside the wall.
    mirrored(g,()=>{
      g.translate(w-29,-63);
      stoneCourse(g,0,66,43,10,-22,-12,iron);
      stoneCourse(g,0,64,42,10,-12,-4,ash);
      stoneCourse(g,0,66,44,10,-4,0,iron);
      fascia(g,-53,53,31);
      jewel(g,0,31,8,4,hot);
    });
  }
  if(d.north)rearStairs(g,h,rand);
  if(d.sides)for(const [s,v] of d.sides){
    g.save();g.translate(w*s,v);g.scale(s,1);
    sideStairs(g,rand);
    g.restore();
  }
  paintChannels(g,d);
  wings(g,w,d,sealOffset(d));
  if(d.seal==='sun'){
    for(let i=0;i<15;i++)fracture(g,(rand()-.5)*w*1.5,(rand()-.73)*h*1.45,7+rand()*7,rand);
  }
  if(d.south!==undefined)stairs(g,d.south,h,d.wide,rand);
  g.globalCompositeOperation='source-atop';
  for(let i=0;i<w*h/11;i++)pixel(g,(rand()-.5)*2*w,(rand()-.5)*(2*h+56),rand()*2+1,1,i%3?'#130d1c3a':'#ffc58533');
  return image;
}

const aura=smallSprite(134,38,38,g=>wash(g,0,0,66,36,'#ff541059'),{density:1});
const edgeLight=smallSprite(106,36,36,g=>{
  wash(g,0,0,52,34,'#ff541544');
  wash(g,0,0,23,22,'#ff81255e');
},{density:1});
export function drawCourtLight(g,d,y,t,reduced){
  if(!graphics.light)return;
  const {x,w,seal,r}=d;
  const v=y+sealOffset(d),u=(w-36+r)/2;
  g.save();g.globalCompositeOperation='lighter';
  g.globalAlpha*=reduced?.6:.64+sin(t*2+x)*.18;
  aura(g,x,v);
  for(const s of [-1,1])aura(g,x+s*u,v);
  if(seal==='crown')for(const block of throneFoot??=abutments(d)){
    const pulse=reduced||!graphics.water ? .5 : heatPulse(block.u,block.depth,t);
    g.globalAlpha=.31+.42*pulse;
    edgeLight(g,block.u,y+plinth+block.v);
  }
  g.restore();
}

// The exposed side of the girder catches the orange light rising out of
// the channel. Braces meet the deck at the same stations as the posts.
function girder(g,posts){
  const end=posts.at(-1);
  for(let i=1;i<posts.length;i++){
    const a=posts[i-1],b=posts[i],v=(a+b)/2;
    const brace=[[a,27],[v-13,13],[v+13,13],[b,27]];
    line(g,brace,ink,7);
    line(g,brace,'#693437',4);
    line(g,brace.map(([x,y])=>[x,y+2]),'#9c4834',1.5);
    line(g,[[a,8],[a+15,20],[a+15,8],[a+27,16],[a+35,8]],'#3c2330',4);
    line(g,[[b,8],[b-15,20],[b-15,8],[b-27,16],[b-35,8]],'#3c2330',4);
  }
  for(const [y,h,c] of [[0,14,ink],[4,9,iron[0]],[6,1,iron[1]],[11,2,'#803833'],[14,1,'#b56039']]){
    pixel(g,-end-10,y,2*end+20,h,c);
  }
  for(const x of posts){
    g.save();g.translate(x,0);
    if(Math.abs(x)===end){
      wash(g,0,41,42,10,'#230e1ac4');
      stoneCourse(g,0,16,13,4,-42,-35,ash);
      stoneCourse(g,0,13,10,4,-36,-18,iron);
    }
    stoneCourse(g,0,8,6,3,-28,-8,iron);
    stoneCourse(g,0,11,8,4,-24,-20,brass);
    stoneCourse(g,0,14,10,4,-10,0,iron);
    jewel(g,0,14,5,5,hot);
    g.restore();
  }
}

// Sample each bank separately: a skewed river can light the north side of
// a pier while its south footing stands in the cold ash. The baked gradient
// carries the light partway onto the abutment, never along the whole road.
function bridgeReflections({x,y,r,posts}){
  const {at}=landscape(),lights=[];
  for(const side of [-1,1])for(let i=0;i<posts.length;i++){
    const u=x+posts[i],v=y+side*(r+17);
    // Cross-fade the two independently pulsing reflections at midspan.
    const bleed=8;
    const left=i?(posts[i]-posts[i-1])/2+bleed:18;
    const right=i+1<posts.length?(posts[i+1]-posts[i])/2+bleed:18;
    const weights=[];
    for(let k=0;k<=16;k++){
      const a=u-left+(left+right)*k/16;
      let strength=0;
      for(let j=-2;j<=2;j++){
        const factor=(3-Math.abs(j))/9;
        if(at(a+j*18,v)===LAVA)strength+=factor*.67;
        if(at(a+j*18,v+side*32)===LAVA)strength+=factor*.33;
      }
      weights.push(strength*Math.min(1,(a-u+left)/(2*bleed),(u+right-a)/(2*bleed)));
    }
    if(!weights.some(w=>w>0))continue;
    const draw=smallSprite(116,24,56,g=>{
      g.save();g.beginPath();g.rect(-left,-24,left+right,80);g.clip();
      if(side>0){
        // Bounce from below catches the shallow V of each brace, the
        // underside of the stringer and the bottom edge of the foot block.
        wash(g,0,18,53,32,'#ff481352');
        const reflected=g.createLinearGradient(0,4,0,15);
        reflected.addColorStop(0,'#da300500');reflected.addColorStop(1,'#ff621485');
        g.fillStyle=reflected;g.fillRect(-left,4,left+right,10);
        for(const s of [-1,1]){
          const w=s<0?left:right;
          if(w<=18)continue;
          line(g,[[s*10,14],[s*w,14]],'#ff9b459d',1.2);
          line(g,[[s*10,25],[s*(w-bleed-13),15]],'#ff7d2aab',1.6);
        }
        const end=!i||i===posts.length-1;
        const width=end?16:8,bottom=end?48:31,cut=end?4:3;
        const edge=[[-width,bottom-cut*.5],[cut-width,bottom],[width-cut,bottom],[width,bottom-cut*.5]];
        wash(g,0,bottom-2,width*1.7,13,'#ff490e7a');
        line(g,edge,'#ff943599',1.2);
        line(g,[[-10,27],[-7,28],[7,28],[10,27]],'#ffc6539a',1.2);
      }else{
        // Only the far rail's silhouette faces the pool. Keep the centre
        // of the paving cool so combat telegraphs remain legible.
        wash(g,0,-4,51,19,'#ff631d4a');
        line(g,[[-12,4],[-8,6],[8,6],[12,4]],'#ffa43794',1.2);
        for(const s of [-1,1])line(g,[[s*6,-20],[s*6,-10]],'#ff942e89',1);
      }
      const mask=g.createLinearGradient(-left,0,right,0);
      weights.forEach((w,k)=>mask.addColorStop(k/16,`rgba(255,255,255,${Math.min(1,w)})`));
      g.globalCompositeOperation='destination-in';
      g.fillStyle=mask;g.fillRect(-left,-24,left+right,80);g.restore();
    },{density:1.5});
    lights.push({u,v,offset:r*side,draw});
  }
  return lights;
}

function lantern(g){
  polygon(g,'#411d2d',[[-8,-36],[-6,-54],[6,-54],[8,-36]]);
  polygon(g,'#ee4920',[[-7,-37],[-5,-52],[5,-52],[7,-37]]);
  diamond(g,0,-44,5,9,'#ff9c29');
  diamond(g,0,-43,3,7,'#ffed86');
  for(const s of [-1,1]){
    line(g,[[s*9,-36],[s*6,-53]],ink,3);
    line(g,[[s*8,-36],[s*5,-53]],gold,1);
  }
  stoneCourse(g,0,10,8,3,51,54,brass);
  stoneCourse(g,0,12,10,4,54,57,iron);
  mirrored(g,()=>{
    const fin=[[0,-57],[12,-57],[17,-63],[10,-60],[5,-61],[0,-67]];
    polygon(g,iron[0],fin);
    line(g,fin,ink,2.8);line(g,fin,gold,1.1);
  });
  jewel(g,0,-65,2.8,4,hot);
}

function chains(g,posts){
  for(let i=1;i<posts.length;i++){
    const a=posts[i-1],b=posts[i],gap=b-a;
    pixel(g,a,-9,gap,12,ink);
    pixel(g,a,-8,gap,8,iron[1]);
    pixel(g,a,-8,gap,1,'#bc7250');
    pixel(g,a,-4,gap,2,'#66282d');
    // Alternate edge-on links and open links along a shallow catenary.
    const n=Math.round(gap/12)*2;
    for(let k=0;k<n;k++){
      const f=(k+.5)/n;
      g.save();g.translate(a+gap*f,-26+44*f*(1-f));g.rotate(Math.atan((44-88*f)/gap));
      const link=beveled(0,0,gap/n*.56,k%2?.42:2.1,1.4);
      outline(g,link,ink,3.8);
      outline(g,link,k%2?'#684343':'#9e7655',1.75);
      line(g,link.slice(0,2),glint,.75);
      g.restore();
    }
    jewel(g,(a+b)/2,-10,5,5,'#ce471d');
    for(const side of [-1,1]){
      const x=(a+b)/2+side*gap*.25;
      line(g,[[x-6,-8],[x,-5],[x+6,-8]],'#e59c62',1.3);
    }
  }
  for(const x of posts){
    g.save();g.translate(x,0);
    stoneCourse(g,0,12,9,4,-2,3,ash);
    stoneCourse(g,0,10,8,3,3,7,iron);
    stoneCourse(g,0,7,6,2,7,27,iron);
    jewel(g,0,-14,4,7,'#a73b24');
    stoneCourse(g,0,9,7,2,24,27,brass);
    stoneCourse(g,0,11,9,4,27,32,iron);
    stoneCourse(g,0,8,6,2,32,35,brass);
    if(Math.abs(x)===posts.at(-1))lantern(g);
    else stoneCourse(g,0,6,5,2,35,38,iron);
    g.restore();
  }
}

function lakeApron(g,w,r,gap,rand){
  // The west landing is much shorter than the east landing. Terminate
  // exactly 26 units inside the corresponding plinth on either shore.
  const n=Math.ceil((gap+26)/18),step=(gap+26)/n;
  pixel(g,w-3,-r+7,29+gap,2*r-14,ink);
  for(let i=0;i<n;i++){
    const u=w+i*step;
    for(let k=-2;k<=2;k++)plate(g,u+step/2,k*18,step/2-.2,9,rand,ash[0]);
    for(const s of [-1,1]){
      pixel(g,u-1,s*44,step+1,2,gold);
      if(!i||i===n-1)jewel(g,u+step/2,s*44,5,3,hot);
    }
  }
  // Stop the front fascia at the vertical edge of the court.
  pixel(g,w-12,r-8,gap+13,20,ink);
  pixel(g,w-12,r-7,gap+12,14,iron[1]);
  pixel(g,w-12,r+4,gap+12,1,brass[1]);
  for(let i=0;i<gap;i+=19)pixel(g,w+i,r-6,1,13,ink);
}

function deck(g,posts,r,rand,x,y){
  const end=posts.at(-1),w=end+10,rows=6,cols=Math.round(w/21);
  pixel(g,-w,-r,2*w,2*r,'#201824');
  for(let j=0;j<rows;j++){
    const x0=-w,y=-r+(j+.5)*2*r/rows;
    for(let i=0;i<cols;i++){
      const x=x0+(i+.5)*2*w/cols;
      const color=j===0||j===rows-1?'#482c35':rand()<.5?'#574649':'#624e50';
      plate(g,x,y,w/cols-.5,r/rows-.4,rand,color);
      for(const s of [-1,1]){
        const u=x+s*(w/cols-5);
        ellipse(g,ink,u,y+1,2.1,1.5);ellipse(g,'#ab7457',u,y,1.5,1.2);
        pixel(g,u-1,y-1,1,1,glint);
      }
    }
  }
  // The rail and every upright project a short contact shadow onto the deck.
  g.save();
  g.beginPath();g.rect(-w,-r,2*w,2*r);g.clip();
  const shadow=g.createLinearGradient(0,-r,0,r);
  shadow.addColorStop(0,'#10091b9e');shadow.addColorStop(.25,'#12081523');
  shadow.addColorStop(.66,'#fc6d3114');shadow.addColorStop(1,'#f35e2038');
  g.fillStyle=shadow;g.fillRect(-w,-r,2*w,2*r);
  for(const x of posts){
    polygon(g,'#100b1a60',[[x-10,-r],[x+10,-r],[x+25,-r+24],[x+7,-r+24]]);
    wash(g,x,-r,23,13,'#0d081ae8');
  }
  g.restore();
  for(const s of [-1,1]){
    const v=s*(r-13);
    pixel(g,-w,v-3,2*w,6,ink);
    pixel(g,-w,v-1,2*w,2,'#cf6d31');
    for(const x of posts)jewel(g,x,v,11,4,hot);
  }
  for(const x of posts){
    pixel(g,x-3,-r+13,6,2*r-26,ink);
    pixel(g,x-2,-r+13,4,2*r-26,'#845341');
    pixel(g,x-2,-r+13,1,2*r-26,'#d69d63');
  }
  const [lakeX,lakeY,lakeRadius]=courts.at(-1);
  mirrored(g,s=>{
    if(y===lakeY && s===Math.sign(lakeX-x)){
      lakeApron(g,w,r,Math.abs(lakeX-x)-lakeRadius-w,rand);
      return;
    }
    // Each landing narrows into the old road. Both cheeks terminate at
    // the base of a lantern post, leaving the deck passable to its edge.
    for(let i=0;i<3;i++){
      const h=(r-(r-34)*i/2)/5;
      for(let k=-2;k<=2;k++)plate(g,w+i*13+5,k*2*h,6.5,h,rand,ash[i%2]);
      for(const side of [-1,1]){
        pixel(g,w+i*13,side*(5*h-3),11,2,gold);
        if(!i)jewel(g,w+4,side*(5*h-3),6,3,'#b65b31');
      }
    }
  });
  if(r>64)sigil(g,{seal:'star',r:r*.94});
  else {
    mirrored(g,()=>{
      const mark=[[16,-12],[54,0],[16,12],[29,0]];
      polygon(g,'#462133',mark);outline(g,mark,gold);
    });
    diamond(g,0,0,32,17,ink);diamond(g,0,0,28,14,gold);diamond(g,0,0,25,12,'#452033');
    jewel(g,0,0,12,7,hot);
  }
}

const spans=bridges.map(([x,y,w,h])=>{
  const {end,r,posts}=bridgeFrame(w,h);
  const reach=y===courts.at(-1)[1]?100:50;
  const body=smallSprite(w+2*reach,r+78,r+54,g=>{
    const rand=randomFrom(137*x+y);
    g.lineJoin='round';
    g.save();g.translate(0,r);girder(g,posts);g.restore();
    deck(g,posts,r,rand,x,y);
    g.translate(0,-r);chains(g,posts);
  },{density:2});
  const front=smallSprite(w+22,76,10,g=>{
    g.lineJoin='round';chains(g,posts);
  },{density:2});
  return {x,y,end,r,reach,posts,body,front};
});

const glow=smallSprite(126,102,23,g=>{
  wash(g,0,-44,54,54,'#ff43138f');
  wash(g,0,-44,19,22,'#ffb32f9c');
  wash(g,0,0,59,19,'#ff722641');
},{density:1});

function visible({x,y,end,r,reach},b){
  return x+end+reach+15>b.x&&x-end-reach-15<b.x+b.width&&y+r+60>b.y&&y-r-105<b.y+b.height;
}

function lights(g,{x,end},y,t,reduced){
  if(!graphics.light)return;
  for(const s of [-1,1]){
    g.save();g.globalCompositeOperation='lighter';
    g.globalAlpha*=reduced?.71:.73+.09*sin(t*5+x*s)+.08*cos(t*3+y);
    glow(g,x+s*end,y);g.restore();
  }
}

export function drawBridges(g,bounds,t,reduced,heightAt){
  for(const span of spans){
    if(!visible(span,bounds))continue;
    const {x,y,r,body}=span;
    const level=y-(heightAt?.(x,y)??0);
    body(g,x,level);
    if(graphics.light){
      const alpha=g.globalAlpha;
      g.save();g.globalCompositeOperation='lighter';
      span.reflections??=bridgeReflections(span);
      for(const {u,v,offset,draw} of span.reflections){
        const pulse=(reduced||!graphics.water) ? .5 : heatPulse(u,v,t);
        g.globalAlpha=alpha*(.31+.58*pulse);
        draw(g,u,level+offset);
      }
      g.restore();
    }
    lights(g,span,level-r,t,reduced);
  }
}

export function frontRails(g,hero,bounds,t,reduced,heightAt){
  for(const span of spans){
    if(!visible(span,bounds))continue;
    const {x,y,end,r,front}=span;
    const level=y-(heightAt?.(x,y)??0);
    g.save();
    if(hero){
      const dx=Math.max(0,Math.abs(hero.x-x)-end-9),dy=hero.y-y-r;
      const distance=Math.hypot(dx,Math.max(0,-dy-26,dy-52));
      g.globalAlpha*=.34+.66*clamp(distance/25,0,1);
    }
    front(g,x,level+r);
    lights(g,span,level+r,t,reduced);
    g.restore();
  }
}

// Shared paving for detached combat platforms without a world-map terrace.
export function pavePlatform(g,d,rand){
  slabs(g,d.w,d.h,d,rand);
  wings(g,d.w,d,0);
  fascia(g,-d.w+d.cut+4,d.w-d.cut-4,d.h+8);
}
