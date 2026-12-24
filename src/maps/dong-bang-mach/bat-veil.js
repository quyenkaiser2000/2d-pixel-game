import {clamp,ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,diamond,outline,TAU,wash} from '../tong-mon/inlay-art.js';
import {etch,jewel,mirrored,scroll} from '../tong-mon/seal-stone-art.js';
import {batGatePosts,iceGates,projectY} from './layout.js';
import {iceBatIds} from './bat-rules.js';
import {carve,gold,ink,jade,line,pearl,sample,shape,tint} from './halls-stone.js';
import {drawVeilPost,glow} from './crystal-veil.js';

const {x,y,dx,dy}=iceGates.bats,base=projectY(x,y);
const foot=s=>projectY(x-s*dx,y+s*dy)-base;
const near=foot(1),far=foot(-1),lift=137;
// s runs north-east to south-west. Height only changes screen Y. The
// sill follows the slope while the lintel spans the gems in a straight line.
export function veilPoint(s,h){
  const z=foot(s),crest=(far+near+s*(near-far))*.5-lift;
  return [-s*dx,z+(crest-z)*h];
}
const tracks=batGatePosts.map(({side})=>{
  const sill=sample(32,u=>veilPoint(side*u,0));
  return {side,sill,exposed:sill.slice(6),plan:[[0,0],[-side*dx,side*dy]]};
});
const ice='#d3fbff',violet='#e2bbff';
const smooth=u=>u<=0?0:u>=1?1:u*u*(3-2*u);
const polar=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r];
const sockets=iceBatIds.map((_,i)=>polar((i/iceBatIds.length-.25)*TAU,45));

// A shallow bronze threshold set flush with the road. Its two long channels
// meet the actual projected feet of the pylons on this sloping stretch.
export function batThreshold(g,u,v,plan=false){
  g.save();g.translate(u,v);g.lineJoin='round';
  for(const {side,sill,plan:flat} of tracks){
    const track=plan?flat:sill;
    for(const [w,c] of [[19,'#101b35ae'],[15,'#6d85a1'],[12,'#26354d'],[8,'#9e8058'],[5,'#17253c']]){
      line(g,track,c,w);
    }
    for(let j=2;j<=9;j++){
      const s=side*j/10,a=-s*dx,b=plan?s*dy:foot(s);
      diamond(g,a,b,8,5,ink);
      diamond(g,a,b,6,4,gold);
      diamond(g,a,b,4,3,'#354867');
    }
  }
  medallion(g,0,0);
  g.restore();
}
const medallion=carve(210,58,58,g=>{
  g.scale(1,.54);
  ellipse(g,'#0a14297c',0,3,94,94);
  ellipse(g,'#233350',0,0,91,91);
  for(const [r,w,c] of [[91,3,ink],[89,2,'#9cb1c2'],[85,4,'#576a82'],[81,1.6,gold],[65,3,ink],[62,1.6,gold],[55,1,'#8fc7ec'],[34,1.7,'#9b967c']]){
    arc(g,0,0,r,r,0,TAU,c,w);
  }
  for(let i=0;i<12;i++){
    g.rotate(TAU/12);
    const petal=[[0,-56],[12,-32],[0,-9],[-12,-32]];
    polygon(g,'#375373',petal);
    polygon(g,'#293c59',petal.slice(0,3));
    outline(g,petal,'#91bad5',.9);
    line(g,[[0,-61],[-5,-71],[-12,-72],[-18,-68],[-23,-73],[-22,-76],[-18,-76]],'#c49c65',1.35);
    jewel(g,0,-72,5,7,ice);
  }
  jewel(g,0,0,11,17,jade);
});

// The central clasp carries folded ice wings. Back plates, cut blue glass
// and gold ribs are baked separately from the three illuminated stones.
const clasp=carve(204,82,82,g=>{
  mirrored(g,s=>{
    const wing=[[28,-14],[45,-25],[70,-29],[83,-38],[92,-51],[90,-27],[82,-9],
      [72,-3],[67,10],[58,8],[48,23],[35,18]];
    shape(g,wing,tint(g,47,-36,74,16,'#366285','#141e42','#543974'),3);
    const cells=[
      [[40,-18],[70,-25],[88,-40],[80,-20],[63,-12],[40,0]],
      [[41,2],[65,-11],[78,-15],[68,-6],[64,4],[56,2],[44,12]],
      [[41,13],[55,6],[47,19]]
    ];
    for(const [a,b,...tail] of cells){
      const glass=[a,b,...tail];
      polygon(g,tint(g,...a,...b,'#392b64',s<0?'#5c94d1':'#5e6bb6','#a7eff9'),glass);
      line(g,glass,ice,1);
      etch(g,[a,b,tail[0]]);
    }
    etch(g,wing);
    line(g,wing.slice(1,5),pearl,1.3);
    scroll(g,61,-20,.74);
    jewel(g,66,-14,3.3,6.8,ice);
  });
  ellipse(g,'#0c112b',0,4,53,53);
  arc(g,0,3,52,52,0,TAU,'#754d3b',3);
  ellipse(g,'#171a3c',0,0,52,52);
  const bronze=tint(g,0,-52,0,52,pearl,'#bd7b46','#ffeeb8','#9f6838','#f3c786');
  for(const [r,w,c] of [[52,2,ink],[50,3.2,bronze],[46,1,gold],[37,1.2,ice],[34,1.6,bronze]]){
    arc(g,0,0,r,r,0,TAU,c,w);
  }
  g.save();g.rotate(-TAU/24);
  for(let i=0;i<24;i++){
    g.rotate(TAU/24);
    if(i%8===0)continue;
    if(i%4===0){
      const hook=[[0,-69],[5,-55],[12,-51],[5,-48],[0,-40],[-5,-48],[-12,-51],[-5,-55]];
      shape(g,hook,'#2c3654',3);outline(g,hook,gold,1.5);
      jewel(g,0,-53,3,7,ice);
    }else{
      line(g,[[-4,-41],[0,-44],[4,-41]],i%2?gold:ice,1.05);
      diamond(g,0,-40,1.1,1.4,pearl);
    }
  }
  g.restore();
  for(const [u,v] of sockets){
    ellipse(g,ink,u,v+1,17,17);
    ellipse(g,'#312352',u,v,14,14);
    arc(g,u,v,15,15,0,TAU,bronze,2.2);
    arc(g,u,v,12,12,0,TAU,'#9788bf',1);
  }
});

const frost=carve(74,37,37,g=>{
  for(let j=0;j<6;j++){
    g.rotate(TAU/6);
    const blade=[[0,-31],[5,-15],[0,-5],[-5,-15]];
    polygon(g,'#6353b6',blade);polygon(g,'#abeaff',blade.slice(0,3));
    outline(g,blade,ice,.95);
    line(g,[[4,-14],[12,-20],[11,-14],[15,-14]],violet,1.2);
    diamond(g,13,-22,1.4,2.5,pearl);
  }
});

function drawClasp(g,t,count,age,pulse){
  const flash=smooth(age/.24),fade=1-smooth((age-.14)/.35);
  if(!fade)return;
  g.save();face(g);g.scale(.96+flash*.18,.96+flash*.18);g.globalAlpha*=fade;
  // Extrude the socket back into the sheet, away from the arriving player.
  const rim=tint(g,-45,-36,40,42,'#1a1537','#554472','#1e2b4b','#739bb6');
  for(let i=10;i>0;i--){
    const u=-i*.83/faceX,v=-i*.42-u*faceY;
    ellipse(g,i===10||i===2?ink:i===8||i===4?gold:rim,u,v,53,53);
  }
  clasp(g,0,0);
  g.save();g.rotate(t*.18+flash*.63);frost(g,0,0);g.restore();
  jewel(g,0,0,7,13,count?jade:violet);
  glow(g,0,0,47,50,.26+.07*Math.cos(2*t)+flash);
  for(const [i,[u,v]] of sockets.entries()){
    const lit=i<count;
    const wave=i===count-1?pulse:0;
    if(lit){
      arc(g,u,v,12.6,12.6,0,TAU,jade,2);
      diamond(g,u,v,8,11,jade);
      diamond(g,u,v,4.4,9,'white');
      diamond(g,u,v,10,2,ice);
      glow(g,u,v,30,32,.66+wave+.1*Math.sin(t*2.7+i));
    }else{
      jewel(g,u,v,5,8,'#ac7add');
      for(const s of [-1,1])line(g,[[u+s*6,v-4],[u+s*9,v],[u+s*6,v+4]],violet,1.25);
    }
    if(wave>0)arc(g,u,v,16+wave*14,16+wave*14,0,TAU,ice,wave*1.6);
  }
  g.restore();
}

// Project the clasp in the same upright plane as the glass. Only its
// thickness protrudes towards the approaching hero.
const faceWidth=Math.hypot(dx,dy/.64);
const faceX=dx/faceWidth,faceY=(far-near)*.5/faceWidth;
const cx=8,cy=veilPoint(0,.5)[1]+4;
function face(g){
  g.transform(faceX,faceY,0,1,cx,cy);
}
const curtain=carve(2*dx+36,Math.ceil(lift-far)+24,Math.ceil(near)+20,g=>{
  const rand=randomFrom(507);
  const row=h=>sample(64,u=>veilPoint(2*u-1,h));
  const span=row(1),sill=row(0),back=span.map(([a,b])=>[a-5,b-3]);
  const slope=(near-far)/(2*dx),rise=lift/(1+slope*slope);
  polygon(g,tint(g,0,0,-rise*slope,-rise,'#afffffd6','#5082d59f','#24225ea8','#46348fb3','#886be199','#dbfaffdc'),
    span.concat([...sill].reverse()));
  for(let j=0;j<160;j++){
    const s=rand()*1.94-.97,w=.003+rand()*.026,h=j%2;
    const p=veilPoint(s,h),a=veilPoint(s+w,h);
    const b=veilPoint(s+(rand()-.5)*.028,h+(1-2*h)*(.05+.7*rand()**2));
    polygon(g,j%3?'#d4e3ff22':'#b6fcff37',[p,a,b]);
  }
  polygon(g,'#91dafa99',back.concat([...span].reverse()));
  line(g,back,'#cffcffbf',1.2);
  // Vertical ice ribs stay plumb, even though their contact points recede
  // diagonally. Taller splinters collect around the cold stone sockets.
  for(let i=-12;i<=12;i++){
    const s=i/13;
    if(Math.abs(s)<.2)continue;
    const [x,y]=veilPoint(s,.1);
    const height=(.34+.5*s*s)*lift;
    const fin=[[x-3,y],[x,y-height],[x+3,y]];
    polygon(g,'#98deff33',fin);
    line(g,fin.slice(0,2),'#b5f9ff70',1);
    diamond(g,x,y-height-6,1.3,3.5,'#d0ebffad');
  }
  for(const h of [0,1]){
    const edge=h?span:sill;
    line(g,edge,h?'#6198ef88':'#69f0ff62',7);
    line(g,edge,h?ice:'#98edff',1.85);
    line(g,row(h?.91:.09),'#ecddffb2',1);
    for(let i=-13;i<=13;i++){
      const [a,b]=veilPoint(i/14,h?.91:.09);
      diamond(g,a,b,3,5,'#403761');
      diamond(g,a,b,2.2,4,pearl);
      diamond(g,a,b,1,2.2,'#8562bb');
    }
  }
},1.5);

const rand=randomFrom(806);
const shards=Array.from({length:76},()=>({
  s:rand()*2-1,speed:.13+rand()*.24,phase:rand(),size:.67+rand()*1.2,drift:rand()*2-1
}));
function stream(g,t,q,age,reduced){
  const part=smooth((age-.09)/.93),fade=1-smooth((part-.58)/.42);
  if(!fade)return;
  g.save();g.globalAlpha*=fade;
  const cuts=[];
  if(part>0){
    g.beginPath();
    for(const side of [-1,1]){
      const cut=[veilPoint(side*part,0),veilPoint(side*part,1)];
      g.rect(cut[0][0],far-lift-60,-side*(dx+64),near-far+lift+120);
      cuts.push(cut);
    }
    g.clip();
  }
  curtain(g,0,0);
  for(const side of [-1,1]){
    glow(g,...veilPoint(side,.5),31,73,.46+q*.25);
    const strand=(u,i,delta=0)=>{
      const a=u*5.6+t*1.47+side*1.15+i*Math.PI+.4*Math.sin(u*4.5-t*.84+i);
      const wave=Math.sin(Math.PI*u);
      return veilPoint(side*u,.5+wave*(.26*Math.sin(a)+delta));
    };
    for(let i=0;i<2;i++){
      const points=sample(35,u=>strand(u,i));
      const tail=sample(35,u=>strand(u,i,i?.048:-.048));
      polygon(g,i?'#efacff40':'#64ffff4b',points.concat(tail.reverse()));
      line(g,points,i?'#d28aff57':'#6ecfff6a',5);
      line(g,points,i?'#efdcff':'#a9feff',1.3);
      for(let j=0;j<3;j++){
        const u=1-(t*.23+(j+i*.5)/3)%1;
        const [a,b]=strand(u,i),k=Math.sin(Math.PI*u);
        glow(g,a,b,18,33,(.36+.32*q)*k);
        diamond(g,a,b,2.3*k,5*k,i?pearl:ice);
      }
    }
    if(part>0)glow(g,...veilPoint(side*part,.5),46,93,1.25);
  }
  g.restore();
  if(cuts.length){
    g.save();g.globalAlpha*=fade*Math.min(1,part*9);
    for(const cut of cuts){
      line(g,cut,'#7bf5ff68',6);
      line(g,cut,ice,1.5);
    }
    g.restore();
  }
  if(!reduced){
    g.save();
    const alpha=g.globalAlpha;
    for(let j=0;j<shards.length*graphics.particles/100;j++){
      const {s,speed,phase,size,drift}=shards[j];
      if(Math.abs(s)<part)continue;
      const d=(phase+t*speed)%1,r=size*Math.sin(Math.PI*d);
      const [a,b]=veilPoint(s,d);
      g.globalAlpha=alpha*fade*(.72+.26*Math.cos(2*t+phase*TAU));
      diamond(g,a+drift*13,b,r,2.5*r,j%3?ice:pearl);
    }
    g.restore();
  }
}

function release(g,age){
  const k=smooth(age/.22)*(1-smooth((age-.22)/.46));
  glow(g,cx,cy,123,158,k);
  if(age<.72){
    g.save();face(g);g.globalAlpha*=1-age/.72;
    const r=47+age*115;
    arc(g,0,0,r,r,0,TAU,ice,2);
    arc(g,0,0,r+6,r+6,0,TAU,gold,1);
    g.restore();
  }
  for(let i=0;i<shards.length*graphics.particles/100;i++){
    const {s,phase,drift,size}=shards[i];
    const p=(age-.7*Math.abs(s))/.87;
    if(p<=0||p>=1)continue;
    const [a,b]=veilPoint(s,phase);
    const r=size*1.6*Math.sin(Math.PI*p);
    diamond(g,a+drift*92*p,b-p*(93+27*size-102*p),r,r*2.7,i%4?ice:pearl);
  }
}

export function createBatGate(prop){
  let previous,pulseAt,opening,pending=false;
  const count=env=>clamp(env.progress?.bats??0,0,iceBatIds.length);
  const posts=batGatePosts.map(({x,y,side})=>prop(x,y,114,184,(g,env)=>{
    drawVeilPost(g,env,side,count(env)/iceBatIds.length);
  }));
  function drawCurtain(g,env){
    const n=count(env),t=env.reduced?0:env.time;
    const age=n<iceBatIds.length?0:t-(opening??-Infinity);
    if(age>=1.6||env.reduced&&n===iceBatIds.length)return;
    const pulse=pulseAt===undefined?0:Math.sin(Math.PI*clamp((t-pulseAt)/.65,0,1));
    stream(g,t,n/iceBatIds.length,age,env.reduced);
    drawClasp(g,t,n,age,pulse);
    if(age>0)release(g,age);
  }
  return {
    objects:posts,
    ground(g,env){
      const {time,reduced,bounds:b}=env,n=count(env),open=n===iceBatIds.length;
      const visible=b.left<x+dx+96&&b.right>x-dx-96&&b.top<base+near+55&&b.bottom>base+far-lift-84;
      if(reduced||n<previous){
        opening=pulseAt=undefined;
        pending=false;
      }else if(n>previous){
        pulseAt=time;
        pending=open;
      }
      previous=n;
      if(!visible)return;
      // A distant party member can defeat the final bat off camera. On
      // approach show only retreating wisps, never re-lock an open path.
      if(pending&&b.left<x-75&&b.right>x+75&&b.top<base&&b.bottom>base+cy){
        opening=time-Math.min(.54,time-pulseAt);
        pending=false;
      }
      const t=reduced?0:time;
      const alpha=g.globalAlpha;
      g.save();g.translate(x,base);
      g.lineCap='round';g.lineJoin='round';
      batThreshold(g,0,0);
      if(open){
        for(let i=0;i<3;i++){
          const a=-12-24*i;
          g.globalAlpha=alpha*(.62+.33*Math.cos(3*t-i*1.3));
          line(g,[[a+8,-8],[a-3,0],[a+8,8]],ink,5);
          line(g,[[a+8,-8],[a-3,0],[a+8,8]],jade,2.2);
        }
      }else{
        const q=n/iceBatIds.length;
        if(graphics.shadows)wash(g,0,4,88,36,'#060821c9');
        glow(g,0,0,116,52,.52+q*.31);
        for(const {exposed:edge} of tracks){
          if(graphics.light)line(g,edge,'#71d4ff22',26);
          line(g,edge,'#51c9ff40',9);
          line(g,edge,ice,1.85);
        }
        for(let i=0;i<iceBatIds.length;i++){
          const a=i*TAU/3-TAU/4;
          arc(g,0,0,80,43,a-.92,a+.92,i<n?jade:violet,2);
          diamond(g,80*Math.cos(a),43*Math.sin(a),4,2.8,pearl);
        }
      }
      // The viewer approaches from the east. Keep bodies and nameplates in
      // front on both halves instead of fading the whole seal at the midline.
      g.globalAlpha=alpha;
      drawCurtain(g,env);
      g.restore();
    }
  };
}
