import {canvas,ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,diamond,outline,wash,TAU} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {fracture,skyStrike} from './thunderstroke.js';

const {sin,cos,exp,PI}=Math;
const pitch=.53;
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const light=(w,h,c)=>smallSprite(2*w,h,h,g=>wash(g,0,0,w,h,c),{density:1});
const glow=light(114,101,'#634bffc2'),ice=light(57,53,'#7eefffbd'),spark=light(15,15,'#88e1ffb5');

// Each blade is a curved, folded surface. Sample both sides of the midrib
// in the horizontal plane, then raise the rim and project the depth.
function petal(g,a,length,width,rise,inner){
  const c=cos(a),s=sin(a),side=[[],[]],mid=[];
  for(let j=0;j<=14;j++){
    const f=j/14,curve=sin(f*PI),w=width*curve**.84;
    const r=8+length*(f+.055*curve),z=rise*(.56*f+.44*f**3)+curve*7;
    const x=r*c,y=r*s*pitch-z;
    mid.push([x,y+curve*width*.26]);
    for(const k of [0,1]){
      const d=k?w:-w;
      side[k].push([x-s*d,y+c*d*pitch-w*.23]);
    }
  }
  for(const k of [0,1]){
    const lit=(k?1:-1)*(s-.45*c)>0;
    const [x,y]=mid.at(-1);
    const ramp=g.createLinearGradient(...mid[0],x,y);
    ramp.addColorStop(0,'#261c5c');
    ramp.addColorStop(.29,lit?'#7964c5':'#302374');
    ramp.addColorStop(.66,lit?(inner?'#e0aafa':'#85c5fc'):(inner?'#9659d2':'#485bb1'));
    ramp.addColorStop(1,lit?'#ffffff':'#a7f6ff');
    const leaf=side[k];
    polygon(g,ramp,[...leaf,...mid.slice().reverse()]);
    line(g,leaf,'#111441',2.3);
    line(g,leaf,lit?'#d8e9ff':'#8e89df',1.35);
    line(g,leaf.slice(10),'#e9ffff',1.4);
    for(let j=0;j<6;j++){
      const [u,v]=leaf[4+j];
      g.fillStyle=j%3?'#b1c0ff92':'#e9ffffe8';
      g.fillRect(Math.round(u*.83),Math.round(v*.85),1,1);
    }
    for(const v of [.28,.63]){
      const vein=mid.slice(3,13).map(([u,vv],i)=>[
        u+(leaf[i+3][0]-u)*v,vv+(leaf[i+3][1]-vv)*v]);
      line(g,vein,lit?'#eeebff78':'#cbc4ff63',.75);
    }
    polygon(g,'#e4feff59',[mid[7],leaf[10],mid[12]]);
  }
  line(g,mid,'#ddf5ffdc',1.2);
}

function crown(g){
  g.lineJoin=g.lineCap='round';
  const rng=randomFrom(5688);
  // The sepals and low outer petals touch the water. The tall petals
  // behind them cup the pearl without cutting across its silhouette.
  for(const [n,r,w,h,phase,inner] of [[11,84,23,17,.14,false],[9,66,21,32,-.12,false],[7,47,17,39,.2,true]]){
    const angles=Array.from({length:n},(_,i)=>TAU*i/n+phase).sort((a,b)=>sin(a)-sin(b));
    for(const a of angles)petal(g,a,r*(.9+.15*rng()),w,h*(1.15-.46*sin(a))*(.9+.2*rng()),inner);
  }
  for(let i=0;i<18;i++){
    const a=TAU*i/18;
    const x=cos(a)*(12+rng()*14),y=-42+9*sin(a)-rng()*10;
    line(g,[[0,-12],[x*.6,-33],[x,y]],'#93643a',2.3);
    line(g,[[0,-12],[x*.6,-33],[x,y]],'#fff3a1',1.15);
    diamond(g,x,y,2.4,3.5,'#ffc961');
    diamond(g,x,y-1,1.3,2.3,'#fffcd8');
  }
  for(const a of [.12,.69,2.38,3.02,1.57])petal(g,a,44,16,40+5*cos(3*a),true);
}
const leaves=smallSprite(306,72,76,g=>{
  const rng=randomFrom(614);
  for(const [x,y,r,a] of [[-87,-5,39,2.85],[80,-17,34,4.8],[110,3,22,.38],
    [-59,13,32,1.8],[67,16,42,.8],[30,32,31,2],[-30,34,33,1.5],[-105,13,13,1]]){
    ellipse(g,'#0a1434c4',x+3,y+4,r+2,r*pitch);
    g.save();g.translate(x,y);g.scale(1,pitch);
    const rim=[];
    for(let i=0;i<=36;i++){
      const angle=a+.14+(TAU-.28)*i/36;
      const d=r*(.92+.05*sin(angle*6)+rng()*.065);
      rim.push([d*cos(angle),d*sin(angle)]);
    }
    const shade=g.createLinearGradient(0,-r,0,r);
    shade.addColorStop(0,'#538f9b');shade.addColorStop(.46,'#245b76');shade.addColorStop(1,'#163458');
    polygon(g,shade,[[0,0],...rim]);outline(g,[[0,0],...rim],'#131e3e',2.5);
    line(g,rim,'#9eebda',1.4);
    for(let i=1;i<36;i+=3){
      const [u,v]=rim[i];
      line(g,[[0,0],[u*.34-v*.13,v*.34+u*.13],[u*.9,v*.9]],'#86d9b687',1.3);
    }
    for(let i=0;i<6;i++){
      const [u,v]=rim[Math.floor(rng()*36)];
      ellipse(g,'#c4fff59c',u*.8,v*.8,rng()*1.9,1.5);
    }
    g.restore();
  }
},{density:2});
let flower;
function lotusImage(){
  if(flower)return flower;
  flower=canvas(416,384);
  const g=flower.getContext('2d');
  g.setTransform(2,0,0,2,208,278);
  crown(g);
  return flower;
}

// Light leaking up from the sunken terrace. Break up the outer rings
// instead of drawing a second, dry platform over the water.
const submerged=smallSprite(542,162,162,g=>{
  const rng=randomFrom(1735);
  wash(g,0,0,269,151,'#5a46cc80');
  g.scale(1,pitch);
  for(let i=0;i<16;i++){
    g.rotate(TAU/16);
    const d=.15+rng()*.18;
    g.globalAlpha=.23+rng()*.36;
    arc(g,0,0,197,197,-.154,d-.154,'#080e35',24);
    for(const r of [154,183,188,208,221]){
      const a=-.17+rng()*.08;
      arc(g,0,0,r,r,a,d*.93+a,'#78c8ff',1.7);
    }
    line(g,[[157,-28],[193,0],[157,28],[141,0],[157,-28]],'#9aabff',2.6);
    diamond(g,163,0,9,7,i%2?'#71eafa':'#e8c6ff');
    for(let j=0;j<4;j++)line(g,[[194,-12+j*9],[201,-8+j*9]],'#67cbec',2);
  }
},{density:1.5});

const pearl=smallSprite(100,48,48,g=>{
  const shade=g.createRadialGradient(-8,-10,1,0,0,24);
  for(const [f,c] of [[0,'white'],[.19,'#bdfcff'],[.51,'#497ce3'],[.76,'#402197'],[.94,'#9664fc'],[1,'#ecfaff']])
    shade.addColorStop(f,c);
  ellipse(g,shade,0,0,24,24);
  for(let i=0;i<3;i++){
    g.rotate(2.1);
    arc(g,-2,-1,17,19,-1.3,.74,'#81edffaf',1.4);
    line(g,fracture(0,-18,-6,7,21+i,.31),'#e3e6ff',1.4);
  }
  diamond(g,0,0,4,10,'#e2ffff');
},{density:2});

// Slow, outward moving crests and a brighter double return after a hit.
function crest(g,r,k,phase){
  if(k<=0)return;
  for(let i=0;i<10;i++){
    const a=TAU*i/10+phase*.15;
    const R=r+2*sin(i*3+phase),b=a+.22+.32*sin(i*11+phase)**2;
    g.globalAlpha=k*(.37+.35*cos(i*13+phase)**2);
    arc(g,0,2,R,R*pitch,a,b,'#11173e',3);
    arc(g,0,0,R,R*pitch,a,b,'#8adfff',1.85);
    arc(g,0,-1,R,R*pitch,a,a+(b-a)*.47,'#f4ffff',1.1);
  }
}
function mirror(g,img,t,power){
  // Sample the same petals upside down through successive strips of swell.
  for(let i=0;i<54;i++){
    const f=i/54,d=sin(i*.58+t*2.17)+.63*cos(i*2.43-t*1.6);
    const dx=d*(1+f*7),y=20+i*2;
    g.globalAlpha=(.52-.31*f)*(.68+.19*d);
    g.drawImage(img,0,316-i*5,416,5,dx-104,y,208,2.1);
    if(i>19&&graphics.light){
      g.globalAlpha=(.21+.44*power)*(.51+.26*d);
      const w=(8+7*cos(i*3.11+t))*(2-f);
      g.fillStyle=i%3?'#8cbeff':'#a27afa';
      g.fillRect(dx-w,y,w*2,1.15);
    }
  }
}

const period=7.35;
export function lotusPhase(t){
  const id=Math.floor((t+.15)/period);
  const age=t-id*period;
  const power=Math.max(exp(-Math.abs(age)*5.1),.58*exp(-Math.abs(age-.23)*9),
    .52*exp(-Math.abs(period-age)*1.6));
  return {age,id,power};
}

export function createStormLotus(){
  const cache={};
  const rng=randomFrom(745);
  const drops=Array.from({length:57},(_,i)=>({
    a:i*2.4,start:rng()*.21,life:.56+rng()*.57,r:90+rng()*125,size:rng()*1.5+.5
  }));
  let branches,cycle;
  return (g,x,y,t,quiet)=>{
    const {age,id,power}=quiet?{power:0,age:Infinity}:lotusPhase(t);
    const lift=128+5*sin(1.8*t)+power*7;
    const img=lotusImage();
    g.save();g.translate(x,y);g.imageSmoothingEnabled=true;
    submerged(g,0,10);
    wash(g,0,7,151,73,'#0e1046dc');
    mirror(g,img,t,power);
    for(let i=0;i<3;i++){
      const f=(t*.16+i/3)%1;
      crest(g,58+f*134,.42*sin(PI*f),i*5+t*.91);
    }
    if(age>=0&&age<2.65)for(const delay of [0,.25]){
      const f=(age-delay)/2.4;
      if(f>0&&f<1)crest(g,45+231*f*(1.85-.85*f),.92*(1-f**2),f*7+delay*15);
    }
    g.globalAlpha=1;
    if(!quiet&&graphics.light){
      if(age<.95)skyStrike(g,0,-lift-14,age,id+1389,cache,true);
      if(cycle!==id){
        cycle=id;
        branches=Array.from({length:7},(_,i)=>{
          const a=i*TAU/7+id*1.8,r=156+64*sin(i*3.8+id);
          return fracture(0,0,r*cos(a),r*sin(a),i+id*27+7,.275);
        });
      }
      if(age>=0&&age<.94){
        g.save();g.scale(1,pitch);g.globalCompositeOperation='lighter';
        for(let i=0;i<branches.length;i++){
          const p=branches[i],f=Math.min(1,age*6);
          g.globalAlpha=power*(.64+.23*cos(age*31+i));
          const q=p.slice(0,Math.ceil(p.length*f));
          line(g,q,'#6d58ff97',10);line(g,q,'#76e5ff',3);line(g,q,'white',1.5);
        }
        g.restore();
      }
    }
    leaves(g,0,0);
    g.drawImage(img,-104,-139+1.5*sin(t*1.6),208,192);
    if(graphics.light){
      g.save();g.globalCompositeOperation='lighter';
      g.globalAlpha=.33+.36*power;
      glow(g,0,-lift*.72);ice(g,0,-41);
      g.restore();
    }
    g.save();g.translate(0,-lift);g.rotate(t*.33);
    pearl(g,0,0);g.restore();
    if(graphics.light){
      g.globalCompositeOperation='lighter';
      g.globalAlpha=.31+power*.61;
      ice(g,0,-lift);
      diamond(g,0,-lift,15+power*63,1.5,'#daffff');
      diamond(g,0,-lift,1,21+power*30,'#daffff');
      if(!quiet){
        for(let i=0;i<3;i++){
          const a=t*1.4+i*TAU/3;
          const u=36*cos(a),v=-51+12*sin(a);
          g.globalAlpha=.33+.31*sin(i+t*4);
          line(g,fracture(cos(a)*19,-lift+11,u,v,i+Math.floor(t*10),.23),'#c4faff',1.45);
          spark(g,u,v);
        }
      }
    }
    if(!quiet&&graphics.particles&&age>=0&&age<1.64){
      for(let i=0;i<drops.length*graphics.particles/100;i++){
        const {a,start,life,r,size}=drops[i],f=(age-start)/life;
        if(f<0||f>=1.24)continue;
        const d=58+(r-58)*Math.min(1,f),u=d*cos(a),v=d*sin(a)*pitch;
        if(f<1){
          const h=314*life*life*f*(1-f);
          g.globalAlpha=.8;
          diamond(g,u,v-h,size*.74,size*1.85,'#b8eaff');
        }else{
          g.globalAlpha=.59*(1.24-f)/.24;
          arc(g,u,v,47*(f-1),21*(f-1),.32,5.4,'#8de3ff');
        }
      }
    }
    g.restore();
  };
}
