import {dragon} from '../tong-mon/citadel-portal.js';
import {canvas,randomFrom,ellipse,polygon} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {wash,outline,beveled,diamond,arc,path,TAU} from '../tong-mon/inlay-art.js';
import {courts} from './layout.js';
import {cutFor,plinth,run,project} from './elevation.js';

const pad=86;
const line=(g,points,c,w=1)=>outline(g,points,c,w,false);
function stairs(g,w,h,cut){
  // Offset each chamfer along its normal. Each tread joins the same
  // outline as the riser above it, including the two front corners.
  const rim=(d,z)=>beveled(0,z,w+d,h+d,cut+d*(2-Math.SQRT2));
  const outside=rim(run+6,plinth+3);
  polygon(g,'#0c102766',outside);
  for(let k=3;k>0;k--){
    const d=k*run/3,z=k*plinth/3;
    const lower=rim(d,z),upper=rim(d,z-plinth/3);
    polygon(g,'#191930',lower);
    for(let i=2;i<=6;i++){
      const j=(i+1)%8;
      polygon(g,i===5?'#42415b':'#21223e',[lower[i],lower[j],upper[j],upper[i]]);
    }
    polygon(g,'#515875',upper);outline(g,upper,'#14162b',2);
    outline(g,rim(d-2,z-plinth/3),'#a3b0c7',1.3);
    const inner=rim(d-run/3,z-plinth/3);
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      const distance=Math.hypot(upper[i][0]-upper[j][0],upper[i][1]-upper[j][1]);
      const n=Math.ceil(distance/58);
      const at=(p,f)=>p[i].map((v,l)=>v+(p[j][l]-v)*f);
      for(let m=0;m<n;m++){
        const f=(m+(k===2?.5:0))/n;
        line(g,[at(upper,f),at(inner,f)],'#303149',1.5);
        if(i===4||i===5||i===3)line(g,[at(upper,f),at(lower,f)],'#16172a',2);
      }
    }
    outline(g,inner,'#20223b97',6);
    if(k===3)outline(g,rim(d-6,z-plinth/3),'#c5a16e',1.2);
  }
}
function well(g,x,y){
  for(const [r,v,c] of [[8,2,'#25233e'],[6,0,'#b29372'],[4,0,'#666584'],[1,0,'#161b3d'],[-1,3,'#244c74'],[-5,4,'#247a99']])
    ellipse(g,c,x,y+v,70+r,26+r*.54);
  arc(g,x,y,69,25,0,Math.PI,'#b5e8ff',1.3);
  wash(g,x,y,57,19,'#9ff6ff85');
  for(const s of [-1,1])diamond(g,x+s*74,y,6,4,'#c6e9ff');
}
function shatteredSeal(g,r,rand){
  // Fragments of the original ring survived between radiating fractures.
  ellipse(g,'#20213e66',0,0,r,r);
  for(let i=0;i<18;i++){
    g.rotate(TAU/18);
    const a=rand()*.12,b=.29+rand()*.052;
    for(const radius of [.49,.86,.91,.99]){
      arc(g,0,0,r*radius,r*radius,a,b,'#161935',5);
      arc(g,0,0,r*radius,r*radius,a,b,'#aa8a64',1.6);
    }
    if(i%3===1)diamond(g,r*.68,0,17,11,'#988068');
    const p=[];
    let x=r*(.06+rand()*.3),y=0;
    for(let j=0;j<9;j++){
      p.push([x,y]);x+=r*(.044+rand()*.078);y+=rand()*39-19;
      ellipse(g,'#17192c8e',x,y,2+rand()*5,rand()*3);
    }
    line(g,p.map(([u,v])=>[u,v+2]),'#a5b6e650',2);
    line(g,p,'#11162dcb',2.6);
    if(i%4===0)line(g,p.slice(0,6),'#7e99ff90',1.3);
  }
}
export function paintCourt(x,y,w,h,surface=canvas){
  const img=surface(4*(w+pad),4*(h+pad)),g=img.getContext('2d'),rng=randomFrom(x+y);
  g.scale(2,2);
  g.translate(w+pad,h+pad);
  const cut=cutFor(h),rim=r=>beveled(0,0,w-r,h-r,cut-r*.5);
  stairs(g,w,h,cut);
  polygon(g,'#222942',rim(-6));
  g.save();path(g,rim(0));g.clip();
  for(let j=-h;j<h;j+=21)for(let i=-w-55;i<w;i+=56){
    const a=i+(j+h)%42;
    polygon(g,['#4c526d','#434b67','#49526e','#545a75'][Math.floor(rng()*4)],beveled(a+28,j+10,27.6,10,2));
    g.fillStyle='#c0dcff66';g.fillRect(a+2,j,51,1);
    for(let n=0;n<6;n++){g.fillStyle=n%2?'#201b2626':'#d4a87613';g.fillRect(a+rng()*48,j+rng()*18,rng()*8+1,2);}
  }
  g.restore();
  for(const r of [0,4,13,17]){
    outline(g,rim(r),'#241c26',4);outline(g,rim(r),r===4?'#e5a45f':'#b08b60',1.5);
  }
  for(const [u,v] of rim(8)){diamond(g,u,v,12,7,'#2c1a29');diamond(g,u,v,8,4,'#aefeff');}
  for(const s of [-1,1]){
    for(const v of [-1,1]){
      g.save();g.scale(s,v);
      const u=w-28,b=h-27;
      for(let j=0;j<3;j++){
        const a=u-j*8,d=b-j*8;
        const trim=[[a-cut-46,d],[a-cut,d],[a,d-cut],[a,d-cut-29]];
        line(g,trim,'#202039',5);line(g,trim,j===1?'#adb2dc':'#e8b770',1.4);
      }
      diamond(g,u-cut-51,b-8,11,6,'#dbb47c');diamond(g,u-cut-51,b-8,7,4,'#305275');
      g.restore();
    }
    if(x===6296)well(g,s*224,-160);
  }
  g.scale(1,.59);
  const r=Math.min(w*.7,h*1.29),boss=y===672,central=y===3168;
  if(y===4736){
    shatteredSeal(g,r*.84,rng);
    return img;
  }
  const gold='#deb779',ink='#232942',light=central?'#80e8ff':boss?'#c5afff':'#accbe9';
  ellipse(g,'#1f2a47c9',0,0,r,r);
  for(const k of [1,.98,.93,.7,.67,.39,.36]){
    arc(g,0,0,k*r,k*r,0,TAU,ink,6);
    arc(g,0,0,k*r,k*r,0,TAU,k===.67?light:gold,2);
  }
  // Hairline constellations, cut short where the trigrams begin.
  for(let j=0;j<96;j++){
    g.rotate(TAU/96);
    g.fillStyle=j%4?'#778ba7':'#ffe4a4';
    g.fillRect(.943*r,-1,r*(j%4?.014:.029),2);
  }
  if(!central&&!boss&&y!==1688&&y!==5864){
    const count=x===2096?12:x===6296?6:16;
    for(let i=0;i<count;i++){
      g.rotate(TAU/count);
      const a=TAU/count;
      const petal=[[.21,0],[.53,-a*.23],[.91,0],[.53,a*.23]].map(([u,v])=>[u*r,v*r]);
      polygon(g,i%2?'#425479':'#273653',petal);
      outline(g,petal,gold,2);
      diamond(g,.54*r,0,.15*r,a*r*.077,x===2096?'#cc9dff':'#7edbf5');
      if(x===6296){
        const fork=[[r*.27,0],[r*.52,-r*.046],[r*.49,r*.03],[r*.82,0]];
        line(g,fork,'#302452',6);line(g,fork,'#eadcff',2);
      }
    }
    ellipse(g,gold,0,0,.235*r,.235*r);
    ellipse(g,'#22334d',0,0,.215*r,.215*r);
    diamond(g,0,0,r*.18,r*.18,light);
    return img;
  }
  for(let i=0;i<8;i++){
    g.rotate(TAU/8);
    for(let j=0;j<3;j++){
      const a=r*(.735+j*.068);
      g.fillStyle=gold;
      if(i&(1<<j))g.fillRect(a,-.155*r,r*.033,.31*r);
      else for(const s of [-1,1])g.fillRect(a,r*(s<0?-.155:.022),r*.033,r*.133);
    }
    outline(g,[[r*.38,0],[r*.57,-.115*r],[r*.65,0],[r*.57,r*.115]],gold,2);
    diamond(g,r*.555,0,r*.09,r*.061,light);
    g.save();g.rotate(TAU/16);
    diamond(g,.815*r,0,.121*r,.087*r,gold);
    diamond(g,.815*r,0,.1*r,.069*r,ink);
    diamond(g,.815*r,0,.072*r,.046*r,light);
    g.restore();
  }
  if(boss){
    ellipse(g,'#192940',0,0,r*.69,r*.69);
    for(const s of [-1,1]){
      g.save();g.rotate(s<0?Math.PI:0);g.scale(4.3,4.3);g.translate(-4,44);
      dragon(g);g.restore();
    }
    arc(g,0,0,r*.67,r*.67,0,TAU,gold,3);
    return img;
  }
  const R=.32*r;
  ellipse(g,light,0,0,R,R);
  g.fillStyle=ink;g.beginPath();g.arc(0,0,R,0,Math.PI);g.arc(-R/2,0,R/2,Math.PI,0);
  g.arc(R/2,0,R/2,Math.PI,0,true);g.fill();
  for(const s of [-1,1])ellipse(g,s<0?light:ink,s*R/2,0,R*.134,R*.134);
  return img;
}

export function createCourts(getCourt){
  return (g,t,b,open,reduced)=>{
    courts.forEach(([x,y,w,h],i)=>{
      const [,v]=project(x,y);
      if(x+w+pad<b.x||x-w-pad>b.x+b.width||v+h+pad<b.y||v-h-pad>b.y+b.height)return;
      const img=getCourt(x,y,w,h,paintCourt);
      g.save();g.imageSmoothingEnabled=true;
      g.drawImage(img,x-w-pad,v-h-pad,2*(w+pad),2*(h+pad));
      g.translate(x,v);g.scale(1,.59);
      if(i===3){
        for(let j=0;j<8;j++){
          const a=(j+.5)*Math.PI/4;
          g.save();g.rotate(a);
          line(g,[[330,0],[420,0]],'#151830',9);
          for(const s of [-1,1])line(g,[[330,4*s],[420,4*s]],'#bd9867',1);
          line(g,[[330,0],[420,0]],'#89bcfd',1.5);
          if(graphics.light&&!reduced){
            const phase=(t*.56+j*.125)%1;
            g.globalAlpha=Math.sin(Math.PI*phase);
            diamond(g,410-phase*75,0,9,3,'#cdffff');
          }
          g.restore();
        }
      }
      if(i!==1&&graphics.light){
        const r=Math.min(w*.7,h*1.29);
        const pulse=reduced?.6:.5+.5*Math.cos(t*1.65+i*3);
        g.globalAlpha=(open?.54:.38)+pulse*.21;
        wash(g,0,0,r*1.39,r*1.39,i%2?'#7a79ff8c':'#65ceff7f');
        g.rotate(t*(i%2?-.09:.08));
        for(let j=0;j<8;j++){
          g.rotate(TAU/8);
          arc(g,0,0,r*.98,r*.98,0,.24,'#a3edff',1.45);
          diamond(g,r*.98,0,4,7,'#f4ffff');
          if(i===3||i===7||!i)wash(g,r*.98,0,33,33,'#7bdbffab');
        }
      }
      g.restore();
    });
  };
}
