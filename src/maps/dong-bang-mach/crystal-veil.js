import {clamp,ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,diamond,outline,path,TAU,wash} from '../tong-mon/inlay-art.js';
import {etch,jewel,mirrored,scroll} from '../tong-mon/seal-stone-art.js';
import {bronze,carve,course,gold,ink,jade,line,marble,pearl,prism,sample,schist,shape,tint} from './halls-stone.js';

const violet='#dfafff',ice='#c7f9ff',mid=-66;
const strength=p=>p?.crystal?1:clamp(p?.ritual?.charge??0,0,1);
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);

// The stone foot sits on the collision ellipse (33 by 16). The brass
// socket and both crescent arms share the same octagonal bearing surface.
const sentinel=carve(108,176,26,g=>{
  const rng=randomFrom(117);
  ellipse(g,'#0b1a34ac',1,3,36,16);
  course(g,34,0,5,schist,31);
  course(g,32,5,10,marble);
  course(g,28,10,12,bronze);
  course(g,27,12,24,schist);
  mirrored(g,()=>{
    etch(g,[[2,-5],[7,-9],[12,-9],[15,-6],[13,-4],[11,-6]]);
    line(g,[[16,-1],[26,-6],[26,-15]],gold,1);
  });
  jewel(g,0,-5,4,5,jade);
  course(g,29,24,28,marble);
  course(g,24,28,30,bronze);
  course(g,21,30,36,schist);
  course(g,17,36,97,schist,14);
  const panel=[[0,-91],[9,-80],[9,-46],[0,-31],[-9,-46],[-9,-80]];
  shape(g,panel,tint(g,0,-91,0,-31,'#101832','#342256','#0c1931'));
  outline(g,panel,gold,1);
  mirrored(g,s=>{
    line(g,[[15,-36],[12,-45],[12,-80],[16,-91]],s<0?'#b8e4ea':'#6388a3',1.6);
    etch(g,[[2,-39],[6,-47],[6,-52],[3,-55]]);
    etch(g,[[2,-86],[6,-80],[6,-75],[3,-72]]);
  });
  jewel(g,0,-63,6,14,violet);
  course(g,20,94,97,bronze);
  course(g,23,97,101,marble);
  course(g,26,101,107,schist);
  course(g,27,107,109,bronze);
  ellipse(g,'#141931',0,-110,22,8.5);
  arc(g,0,-110,19,7,0,TAU,'#8660a6',2);
  mirrored(g,s=>{
    const arm=[[0,-102],[16,-103],[29,-116],[33,-142],[29,-153],[24,-136],[17,-123],[0,-113]];
    shape(g,arm,s<0?'#405878':'#273854',2);
    polygon(g,s<0?'#92b3c8':'#5e749b',[[2,-110],[17,-123],[24,-136],[29,-153],[26,-127],[18,-115]]);
    etch(g,arm);etch(g,[[6,-107],[19,-113],[26,-123],[29,-142]]);
    scroll(g,20,-111,.98);
    line(g,[[8,-113],[18,-120],[23,-128]],ice,1);
    for(let j=0;j<3;j++){
      const x=14+j*4,y=-99-(x-14)*.45,h=3+rng()*10;
      polygon(g,'#97d5ebcc',[[x-1.7,y],[x+1.5,y],[x-.5,y+h]]);
      line(g,[[x-.85,y],[x-.5,y+h*.72]],ice,.77);
    }
  });
  jewel(g,0,-103,7,10,jade);
  for(const [x,y,w] of [[-32,-3,13],[17,-7,10],[-27,-21,9],[12,-99,10]]){
    const top=sample(12,t=>[x+t*w,y-Math.sin(Math.PI*t)*(1+rng()*2.5)]);
    line(g,top,'#78a5c4',3);line(g,top.map(([u,v])=>[u,v-.9]),ice,1.7);
  }
});

const halo=carve(128,64,64,g=>{
  wash(g,0,0,64,64,'#339cffbc');
  wash(g,0,0,25,25,'#8fffffd9');
},1);
export function glow(g,x,y,r,h,power){
  if(!graphics.light||power<=0)return;
  g.save();
  g.globalCompositeOperation='lighter';
  g.globalAlpha*=Math.min(1,power);
  g.translate(x,y);g.scale(r/64,h/64);halo(g,0,0);
  g.restore();
}

export function drawVeilPost(g,{progress,time,reduced},side,q=strength(progress)){
  const t=reduced?0:time;
  const y=-137+Math.sin(t*1.65+side*.46)*2.4;
  if(graphics.shadows)wash(g,6,4,52,22,'#001334bb');
  sentinel(g,0,0);
  prism(g,0,y,13,30,t*.58+side*.42,q<1);
  const shimmer=.5+.5*Math.sin(t*2.4+side);
  glow(g,0,y,44,53,.29+.14*shimmer+.33*q);
  glow(g,0,-63,14,32,.34+.17*shimmer+.33*q);
  if(q>0){
    g.save();g.globalAlpha*=q;
    diamond(g,0,-63,4,10,jade);diamond(g,0,-63,1.8,7,'#fff');
    g.restore();
  }
}

// The veil hangs between the two floating gems. Slightly different
// catenaries give the upper and lower woven threads their own depth.
function crest(x){
  const d=Math.abs(x)/220;
  return -137+36*Math.sin(Math.PI*d)+12*(1-d);
}
const hem=x=>-3-2*Math.cos(x*.029);
const pane=carve(454,155,24,g=>{
  const rng=randomFrom(4523);
  const row=fn=>sample(112,f=>{const x=440*f-220;return [x,fn(x)];});
  const top=row(crest),base=row(hem);
  g.save();path(g,top.concat([[220,0],[-220,0]]));g.clip();
  g.fillStyle=tint(g,0,-140,0,0,'#e6c0ffdc','#945de1ad','#42268893','#222269a8','#885bbcc4','#cebeffec');
  g.fillRect(-220,-140,440,140);
  for(let i=0;i<128;i++){
    const x=rng()*440-220,y=crest(x),w=.6+9*rng()**3;
    const source=i%2?0:y,end=source+(i%2?-1:1)*(15+rng()*88);
    polygon(g,i%3?'#d4e1ff22':'#bd90ff47',[[x-w,source],[x+w,source],[x+4,end]]);
  }
  // A second network shows through the glass behind the bright seal.
  for(const dir of [1,-1])for(let j=-7;j<=7;j++){
    const x=j*36;
    line(g,[[x-66*dir,0],[x+66*dir,-135]],'#c4c4ff26',.87);
  }
  line(g,top,'#f3e6ffa1',8);
  for(const dy of [6,11])line(g,row(x=>crest(x)+dy),'#e2baffab',1.1);
  for(let j=-9;j<=9;j++){
    const x=j*22,y=crest(x);
    diamond(g,x,y+9,2.4,5,pearl);
    diamond(g,x,y+9,1.4,2.8,'#8366bf');
  }
  for(const s of [-1,1]){
    const strand=depth=>sample(60,f=>[s*(33+187*f),mid+depth*Math.sin(Math.PI*f)-11*f]);
    for(const d of [-12,13]){
      line(g,strand(d),'#37144c8c',3.5);
      line(g,strand(d),d<0?'#ffdb9e':'#c9efff',1.18);
    }
    for(let i=0;i<6;i++){
      const x=s*(68+i*23),y=mid-(i+1)*1.3;
      diamond(g,x,y,3.5,5,'#d1bcff');
      diamond(g,x,y,1.9,3,'#6640a5');
    }
  }
  g.restore();
  line(g,top,violet,3);line(g,top,pearl,1);
  line(g,base,'#644faf',6);line(g,base,ice,1.8);
  line(g,[[-220,0],[220,0]],violet,2);
  // The hem reflects in short horizontal strokes on the icy ground.
  for(let j=0;j<205;j++){
    const x=rng()*422-211,y=1+18*rng()**2,w=2+rng()*10;
    line(g,[[x,y],[x+w,y+rng()-.5]],y<8?'#edddff72':'#b5dcff42',.5+rng());
  }
  for(let j=-5;j<=5;j++){
    const x=35*j,h=12+25*rng();
    polygon(g,'#e5ceff66',[[x-5,-1],[x+1,-h],[x+4,-1]]);
    diamond(g,x,-2,2.4,h*.29,ice);
    diamond(g,x,0,5,1.6,pearl);
  }
});

// The outer lock is stationary. Its six-petalled icy iris turns within
// the gilt bands. Only the inner layer and the charge arc are animated.
const bezel=carve(144,80,80,g=>{
  ellipse(g,'#1b194aad',0,0,54,54);
  for(const [r,w,tone] of [[54,3,'#452e60'],[53,1.6,pearl],[49,1.3,gold],[40,1.7,ice],[37,1.2,violet]]){
    arc(g,0,0,r,r,0,TAU,tone,w);
  }
  for(let j=0;j<12;j++){
    g.rotate(TAU/12);
    if(j%2===0){
      const peak=[[0,-66],[6,-55],[14,-50],[6,-48],[0,-43],[-6,-48],[-14,-50],[-6,-55]];
      shape(g,peak,'#3f3661');outline(g,peak,gold,1.34);
      jewel(g,0,-53,3.4,6.8,ice);
    }else diamond(g,0,-51,2.5,3.5,pearl);
    line(g,[[3,-44],[6,-46],[13,-44],[16,-41]],'#ecdeff',1.15);
    diamond(g,10,-43,2,2,ice);
  }
});
const iris=carve(84,42,42,g=>{
  for(let i=0;i<6;i++){
    g.rotate(TAU/6);
    const petal=[[0,-39],[7,-20],[0,-6],[-7,-20]];
    polygon(g,'#8669e1bf',petal);outline(g,petal,'#f5edff',1.45);
    polygon(g,ice,[[0,-36],[0,-10],[-4,-20]]);
    line(g,[[5,-14],[14,-24],[14,-16],[18,-17]],'#edcdff',1.45);
    diamond(g,16,-27,1.65,3,pearl);
  }
});

// The lock can be seen on the gate and echoed behind the crystal.
export function veilSeal(g,t,q,age){
  const flash=smooth(age/.24),fade=1-smooth((age-.14)/.33);
  if(!fade)return;
  g.save();g.scale(1+flash*.24,1+flash*.24);g.globalAlpha*=fade;
  bezel(g,0,0);
  g.save();g.rotate(t*.19+q*TAU*.4+flash);iris(g,0,0);g.restore();
  if(q>0)arc(g,0,0,46,46,-TAU/4,TAU*(q-.25),jade,3.1);
  jewel(g,0,0,9,16,violet);
  diamond(g,0,0,2.4,9,ice);
  glow(g,0,0,57,65,.27+q*.41+.08*Math.sin(2.6*t)+flash);
  g.restore();
}

function lock(g,t,q,age){
  g.save();g.translate(0,mid);g.scale(1,.88);
  veilSeal(g,t,q,age);g.restore();
}

const rng=randomFrom(2917);
const sparks=Array.from({length:68},()=>({
  x:420*rng()-210,seed:rng(),v:.21+.28*rng(),r:.54+1.44*rng(),dx:rng()-.5
}));
function sweep(g,t,q,age){
  const alpha=g.globalAlpha;
  for(let j=0;j<sparks.length*graphics.particles/100;j++){
    const s=sparks[j],p=(s.seed+t*s.v)%1;
    const delay=Math.abs(s.x)/220*.76,burst=(age-delay)/.8;
    if(burst>=1)continue;
    const lift=Math.max(0,burst);
    const x=s.x+5*Math.sin(s.seed*31+p*6)+lift*(s.dx*59+Math.sign(s.x)*15);
    const y=(crest(s.x)+6)*p-5-lift*(142-69*lift);
    const r=s.r*(1+q*.38+lift);
    g.globalAlpha=alpha*(1-lift)*Math.sin(p*Math.PI);
    diamond(g,x,y,r,r*(1.84+lift*2),j%3?ice:pearl);
  }
  g.globalAlpha=alpha;
}

// Two travelling interference fringes run under the filigree. Both
// terminate at the post sockets without moving the fixed gold mounting.
function caustics(g,t,q){
  for(let j=0;j<2;j++){
    const wave=sample(64,f=>{
      const x=440*f-220,u=Math.sin(f*Math.PI);
      return [x,-23+u*(9*Math.sin(f*21+t*1.38+j*3)+5*Math.cos(f*32-t*1.43))-28*u**2];
    });
    const trail=wave.map(([x,y],i)=>[x,y+(j?-1:1)*12*Math.sin(i*.29+t)]);
    polygon(g,j?'#c8f5ff17':'#f2c5ff16',wave.concat(trail.reverse()));
    line(g,wave,'#c2e6ff4f',.96+q);
  }
}

export function drawCrystalVeil(g,{progress,reduced,time},age=0){
  if(age>=1.65||reduced&&progress?.crystal)return;
  const t=reduced?0:time,q=strength(progress);
  const part=smooth((age-.09)/1.01);
  if(part<1){
    g.save();
    // Bow the parting edges outward at the centre, keeping both banks
    // anchored at their original post until the last filament has faded.
    let edge;
    if(part>0){
      const rim=220*part,top=crest(rim);
      edge=sample(22,f=>[rim+28*Math.sin(part*Math.PI)*Math.sin(Math.PI*f),top*(1-f)]);
      g.beginPath();g.rect(-235,-175,470,215);
      g.moveTo(rim,-175);
      for(const [x,y] of edge)g.lineTo(x,y);
      g.lineTo(rim,40);g.lineTo(-rim,40);
      for(let j=edge.length-1;j>=0;j--)g.lineTo(-edge[j][0],edge[j][1]);
      g.lineTo(-rim,-175);
      g.closePath();g.clip('evenodd');
      g.globalAlpha*=1-smooth((part-.62)/.38);
    }
    pane(g,0,0);
    caustics(g,t,q);
    glow(g,0,0,228,28,.33+.16*q);
    glow(g,0,mid,219,87,.09+.055*Math.cos(t*2.3)+.38*q);
    if(part>0){
      mirrored(g,()=>{
        line(g,edge,'#81dfff66',8);line(g,edge,ice,2.5);
        glow(g,...edge[11],65,92,.83);
      });
    }
    for(const side of [-1,1]){
      for(let i=0;i<4;i++){
        const f=(i/4+t*.197)%1,x=side*(212-172*f),d=Math.sin(Math.PI*f);
        const y=mid+(i%2?13:-12)*Math.sin((Math.abs(x)-33)*Math.PI/187)-11*(Math.abs(x)-33)/187;
        glow(g,x,y,37,29,d*(.27+.38*q));
        diamond(g,x,y,3*d,4*d,i%2?ice:pearl);
      }
    }
    g.restore();
  }
  if(age>0&&age<.65)glow(g,0,mid,165,107,Math.sin(Math.PI*age/.65));
  lock(g,t,q,age);
  if(!reduced&&graphics.particles)sweep(g,t,q,age);
}
