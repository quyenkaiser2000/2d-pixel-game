import {dragon} from '../tong-mon/citadel-portal.js';
import {canvas,randomFrom,ellipse,polygon} from '../../engine/pixels.js';
import {wash,outline,beveled,diamond,arc,path,TAU} from '../tong-mon/inlay-art.js';
import {drawForestCourt} from '../snow-arrival-court.js';
import {drawFrostSeal} from '../snow-transit.js';
import {drawFixture} from '../van-moc/courts.js';
import {courts} from './layout.js';

// Source bounds include the actual bottom course or root line of each sprite.
const palace={
  gate:[29,0,423,373],ruin:[428,60,825,373],hall:[850,0,1218,370],
  drum:[35,390,418,776],tower:[461,377,783,776],seal:[816,378,1247,776],
  hammer:[25,792,417,1226],dragon:[419,784,816,1225],spear:[833,779,1224,1225]
};
const grove={
  pine:[5,0,408,371],maple:[418,0,840,375],dead:[853,0,1246,374],
  peak:[33,396,393,764],gem:[436,410,823,761],pillar:[920,389,1181,773],
  lion:[25,795,400,1203],islet:[420,793,809,1206],orb:[842,787,1248,1200]
};

function footing(g,x,y,w){
  const rand=randomFrom(Math.round(w*57));
  for(const [d,r,c] of [[5,8,'#12183266'],[2,4,'#10152cbf'],[0,2,'#19203a'],[-5,1,'#506084'],[-8,0,'#9aa1b1']]){
    polygon(g,c,beveled(x,y-11+d,w/2+r,11,6));
  }
  for(let a=-w/2+6;a<w/2-8;a+=23){
    g.fillStyle='#212a48';g.fillRect(x+a,y-7,1,7);
    g.fillStyle='#e6cb927d';g.fillRect(x+a+1,y-6,13+rand()*6,1);
  }
  wash(g,x,y-10,w*.83,16,'#0c1734df');
  ellipse(g,'#121936aa',x,y-9,w*.47,4);
}

// Work once at the source resolution. Enlarging a small crop into an
// intermediate smoothed canvas blurs the edges before the camera sees it.
function crispFrame(ctx,w,h,strength){
  const pixels=ctx.getImageData(0,0,w,h),dst=pixels.data,src=dst.slice(),row=w*4;
  const offsets=[-row,row,-4,4,-row-4,-row+4,row-4,row+4];
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=y*row+x*4;
    if(src[i+3]<128)continue;
    let weight=0,r=0,g=0,b=0;
    for(const offset of offsets){
      const j=i+offset;
      const a=src[j+3];
      weight+=a;r+=src[j]*a;g+=src[j+1]*a;b+=src[j+2]*a;
    }
    if(!weight)continue;
    // Limit contrast at ink outlines so no bright fringe appears on dark roofs.
    const delta=((src[i]-r/weight)*.3+(src[i+1]-g/weight)*.59+(src[i+2]-b/weight)*.11)*strength;
    const shift=Math.max(-42,Math.min(42,delta));
    dst[i]+=shift;dst[i+1]+=shift;dst[i+2]+=shift;
  }
  ctx.putImageData(pixels,0,0);
}

export function scenery(art){
  const models=new Map();
  function model(kind,w,flip){
    const key=[kind,w,flip].join('/');
    if(models.has(key))return models.get(key);
    const [a,b,c,d]=palace[kind]??grove[kind],h=Math.round(w*(d-b)/(c-a));
    const width=Math.min(c-a,Math.ceil(w*2.5)),height=Math.round(width*(d-b)/(c-a));
    const img=canvas(width,height),ctx=img.getContext('2d');
    ctx.imageSmoothingQuality='high';
    if(flip){ctx.translate(width,0);ctx.scale(-1,1);}
    ctx.drawImage(palace[kind]?art.palace:art.grove,a,b,c-a,d-b,0,0,width,height);
    crispFrame(ctx,width,height,palace[kind]?1.9:1.25);
    const mask=canvas(w,h),g=mask.getContext('2d');
    g.drawImage(img,0,0,w,h);g.globalCompositeOperation='source-in';
    g.fillStyle='#0b17395c';g.fillRect(0,0,w,h);
    const base={img,mask,h};models.set(key,base);return base;
  }
  function contact(g,{kind,x,y,w,flip}){
    if(kind==='lamp'||kind==='sign')return;
    if(kind==='orb'){wash(g,x,y,131,57,'#75fcff8c');return;}
    const {mask,h}=model(kind,w,flip);
    g.save();g.translate(x,y-5);g.transform(.87,0,-.35,-.16,0,0);g.drawImage(mask,-w/2,-h);g.restore();
    if(kind==='gate'){
      for(const s of [-1,1])footing(g,x+s*w*.295,y,w*.34);
    }else if(palace[kind]||kind==='lion'||kind==='pillar'){
      footing(g,x,y,w*(kind==='hammer'?.84:kind==='spear'?.9:1));
    }else{
      wash(g,x+2,y-2,w*.63,w*.126,'#081430db');
      ellipse(g,'#1a233c99',x,y-2,w*.37,w*.033);
      const rand=randomFrom(x+y);
      for(let j=0;j<22;j++){
        const u=x+(rand()-.5)*w*.86,v=y+(rand()-.5)*w*.124;
        g.fillStyle=j%3?'#293552a9':kind==='maple'?'#ddbeff':'#90aaa7';g.fillRect(u,v,3,2);
      }
    }
  }
  function paint(g,p,t,reduced){
    const {kind,x,y,w,flip}=p;
    if(kind==='lamp'||kind==='sign')return drawFixture(g,p,t,reduced);
    const {img,h}=model(kind,w,flip);
    const base=kind==='orb'?y-45+Math.round(6*Math.sin(t*1.4)):
      palace[kind]||kind==='lion'||kind==='pillar'?y-9:y+2;
    g.drawImage(img,Math.round(x-w/2),base-h,w,h);
    if(['pillar','gem','orb','tower','drum','seal'].includes(kind)){
      const v=base-h*({pillar:.86,tower:.86,seal:.68}[kind]??.46);
      const r=w*(.51+.055*Math.cos(t*2+x));
      wash(g,x,v,r,r,kind==='gem'||kind==='seal'||kind==='drum'?'#9756ff69':'#42eaff71');
    }
  }
  function isle(g,x,y,w,t){
    const {img,h}=model('islet',w,false);
    g.drawImage(img,x-w/2,y-h/2+Math.floor(Math.sin(t*.66+x)*8),w,h);
  }
  return {paint,contact,isle};
}
// Shared raised stone apron ties the roof line, statues and stairs together.
function terrace(g,x,y,w,steps){
  for(let k=steps;k>=0;k--){
    const u=w+k*6,v=y+k*7;
    polygon(g,'#1d243a',beveled(x,v,u,19,12));
    polygon(g,'#485471',beveled(x,v-3,u-2,17,11));
    polygon(g,'#8393a9',beveled(x,v-6,u-3,16,10));
    polygon(g,'#576380',beveled(x,v-8,u-4,15,9));
    for(let i=-u+18;i<u-12;i+=48){
      g.fillStyle='#29384c';g.fillRect(x+i,v+5,2,11);
    }
    for(const side of [-1,1])diamond(g,x+side*(u-14),v+9,6,3,'#e8c384');
  }
}
function court(x,y,w,h){
  const img=canvas(4*w+160,4*h+160),g=img.getContext('2d'),rng=randomFrom(x+y);
  g.scale(2,2);
  g.translate(w+40,h+40);
  const cut=Math.round(h*.42),rim=r=>beveled(0,0,w-r,h-r,cut-r*.5);
  polygon(g,'#222942',rim(-6));
  g.save();path(g,rim(0));g.clip();
  for(let j=-h;j<h;j+=21)for(let i=-w-55;i<w;i+=56){
    const a=i+(j+h)%42;
    polygon(g,['#626e87','#586780','#5e6c89','#69768b'][Math.floor(rng()*4)],beveled(a+28,j+10,27.6,10,2));
    g.fillStyle='#c0dcff66';g.fillRect(a+2,j,51,1);
    for(let n=0;n<6;n++){g.fillStyle=n%2?'#201b2626':'#d4a87613';g.fillRect(a+rng()*48,j+rng()*18,rng()*8+1,2);}
  }
  g.restore();
  for(const r of [0,4,13,17]){
    outline(g,rim(r),'#241c26',4);outline(g,rim(r),r===4?'#e5a45f':'#b08b60',1.5);
  }
  for(const [u,v] of rim(8)){diamond(g,u,v,12,7,'#2c1a29');diamond(g,u,v,8,4,'#aefeff');}
  g.scale(1,.59);
  const r=Math.min(w*.72,h*1.33),boss=y===672,central=y===3168;
  if(y===4736){
    for(let i=0;i<165;i++){
      const u=(rng()-.5)*w*1.72,v=(rng()-.5)*h*2.3;
      outline(g,[[u,v],[u+6,v+9],[u+4,v+18],[u+24,v+25]],'#22294795',2,false);
    }
    return img;
  }
  const gold='#deb779',ink='#232942',light=central?'#80e8ff':boss?'#c5afff':'#accbe9';
  ellipse(g,'#1f2a47c9',0,0,r,r);
  for(const k of [1,.98,.93,.7,.67,.39,.36]){
    arc(g,0,0,k*r,k*r,0,TAU,ink,6);
    arc(g,0,0,k*r,k*r,0,TAU,k===.67?light:gold,2);
  }
  if(!central&&!boss&&y!==1688){
    const count=x===2096?12:x===6296?6:16;
    for(let i=0;i<count;i++){
      g.rotate(TAU/count);
      const a=TAU/count;
      const petal=[[.21,0],[.53,-a*.23],[.91,0],[.53,a*.23]].map(([u,v])=>[u*r,v*r]);
      polygon(g,i%2?'#425479':'#273653',petal);
      outline(g,petal,gold,2);
      diamond(g,.54*r,0,.15*r,a*r*.077,x===2096?'#cc9dff':'#7edbf5');
      if(x===6296)outline(g,[[r*.12,0],[r*.59,-r*.25],[r*.48,-r*.12],[r*.9,-r*.4]],light,4,false);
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
export function createCourts(){
  const images=new Map();
  return (g,t,b)=>{
    courts.forEach(([x,y,w,h],i)=>{
      if(x+w+80<b.x||x-w-80>b.x+b.width||y+h+100<b.y||y-h-100>b.y+b.height)return;
      if(!i){
        g.save();g.translate(x,y);g.scale(1.32,1.32);drawForestCourt(g,0,0);drawFrostSeal(g,0,0);g.restore();
      }else{
        const img=images.get(i)??court(x,y,w,h);
        images.delete(i);images.set(i,img);
        if(images.size>3)images.delete(images.keys().next().value);
        g.drawImage(img,x-w-40,y-h-40,2*w+80,2*h+80);
      }
      if(y===4736){
        for(const side of [-1,1])terrace(g,x+side*205,4624,127,2);
      }else if(y===5864||y===1688){
        terrace(g,x,i?1576:5680,i?262:214,4);
      }else if(y===1480||y===4584||y===672){
        terrace(g,x,y===1480?1376:y===4584?4488:489,y===1480?295:y===4584?210:240,3);
      }
      if(y!==3168&&y!==672)return;
      g.save();g.translate(x,y);g.scale(1,.59);g.rotate(t*.09);
      const r=y===672?359:324;
      for(let j=0;j<48;j++){
        g.rotate(TAU/48);
        diamond(g,r,0,j%6?4:15,j%6?3:9,'#bdfaff');
        if(j%6===0)wash(g,r,0,32,32,'#48ccffb9');
      }
      g.restore();
    });
  };
}
