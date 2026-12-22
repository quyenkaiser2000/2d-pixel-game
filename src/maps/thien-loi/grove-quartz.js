import {graphics} from '../../engine/graphics.js';
import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {outline,wash,diamond,path} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {dab} from '../tong-mon/grove-tree-art.js';
import {fieldNode} from '../tong-mon/terrain-field.js';
import {discharge,receiver} from './discharge.js';

const slate=['#11162a','#1c223b','#2a3350','#3a4562','#535e7b','#768598','#b4c4d6'];
const shale=['#11162a','#202639','#293b4c','#354d5a','#536877','#7a8a92','#adccc9'];
const char=['#15152c','#231e3c','#333454','#463e68','#5a587e','#8e8daf','#c1c6db'];
const edge=(g,p,c,w=1)=>outline(g,p,c,w,false);
const between=([x,y],[u,v],t)=>[x+(u-x)*t,y+(v-y)*t];

function lichen(g,rand,x,y,w){
  for(let i=0;i<13;i++){
    const dx=(rand()-.5)*w*2,dy=rand()*3-Math.abs(dx)*.23;
    const width=rand()*3+1;
    dab(g,x+dx,y+dy-2,width,3,'#152937');
    dab(g,x+dx,y+dy-.5,width,2,i%3?'#316363':'#477567');
    if(i%3===0)dab(g,x+dx,y+dy+1,1.5,1,'#88aea0');
  }
}

// Broken basalt. Each pair of neighbouring faces shares a chipped ridge.
// The upper shelf is wider on squat outcrops, and slopes toward the camera.
function boulder(g,rand,x,y,r,h,lean,c,moss){
  const tip=[x+lean,y+h],flat=h<1.8*r;
  const q=r*(flat?.59+rand()*.27:.39+rand()*.31);
  const tilt=(rand()-.5)*(flat?.63:1.09);
  const broken=!flat&&rand()<.56;
  const cut=Math.min(q*1.44,h*.46);
  const ridge=[-1,-.73,-.18,.38,.82,1].map((s,i)=>{
    const v=1-s*s;
    const base=[x+r*s*(.91+rand()*.11),y-r*v*.2+rand()*2];
    const a=tip[0]+q*(s+(rand()-.5)*.13);
    const drop=.25+.39*v+rand()*.23+Math.max(s*tilt,0)+(broken?.34:0);
    const z=tip[1]-Math.min(cut,q*drop);
    const toe=[x+r*s*1.03+lean*.12,base[1]+h*(.09+.12*rand())];
    const mid=between(toe,[a,z],.38+.23*rand());
    mid[0]+=(rand()-.5)*r*.25;
    const lip=[a,z],notch=between(mid,lip,.64+rand()*.25);
    notch[0]+=(rand()-.5)*q*.25;
    if(i===0||i===5){
      notch[0]+=s*q*(rand()*.45-.05);
      mid[0]+=s*r*(rand()*.36-.18);
    }
    return [base,toe,mid,notch,lip];
  });
  const foot=ridge.map(d=>d[0]),front=ridge.map(d=>d[4]);
  const crown=[...front,[tip[0]+q*.54,tip[1]-q*(.075+Math.max(0,tilt)*.7+(broken?.39:0))],
    tip,[tip[0]-q*.43,tip[1]-q*(.1+Math.max(0,-tilt)*.7+(broken?.26:0))]];
  const rim=[...foot,...ridge[5].slice(1),...crown.slice(6),...ridge[0].slice(1).reverse()];
  polygon(g,c[0],rim);outline(g,rim,c[0],2.4);
  g.save();path(g,rim);g.clip();
  const bands=flat?[3,4,3,2,1]:[3,4,2,1,2];
  for(let i=0;i<5;i++){
    const l=ridge[i],u=ridge[i+1],tone=bands[i];
    const face=[...l,...u.slice().reverse()];
    polygon(g,c[tone],face);
    polygon(g,c[Math.max(1,tone-1)],[l[0],l[1],u[2],u[1],u[0]]);
    polygon(g,i<2?'#b9d0ef28':'#13132d4f',[l[4],l[2],u[3],u[4]]);
    edge(g,l.slice(1),i===1?'#a2bbcc9f':'#11182aaf',1.3);
    if(r<12)continue;
    for(let k=0;k<6;k++){
      const f=rand(),j=1+Math.floor(rand()*3);
      const a=between(l[j],u[j],f),b=between(l[j+1],u[j+1],f);
      edge(g,[a,between(a,b,rand())],k%3?'#14182e75':'#d0e9ff4a',.6+rand()*1.7);
    }
  }
  // Layer breaks fracture along bedding and stop at the stone's outline.
  for(let j=0;j<(flat?2:3);j++){
    const k=1+j%2,f=rand()*.72;
    const fissure=ridge.map((line,i)=>between(line[k],line[k+1],f+i*.053+rand()*.19));
    if(rand()<.63)fissure.splice(0,1+Math.floor(rand()*3));
    edge(g,fissure.map(([a,b])=>[a,b-1.35]),'#9ab1c552',1.3);
    edge(g,fissure,'#11182f86',1.25);
    if(h>47){
      const [u,v]=fissure[1];
      polygon(g,'#0f142a91',[[u-1.3,v],[u+r*.16,v-h*.105],[u+r*.09,v-h*.15],[u+2,v]]);
    }
  }
  const coat=g.createLinearGradient(x,y,x,y+h);
  coat.addColorStop(0,'#0c1125ba');coat.addColorStop(.57,'#161d3700');coat.addColorStop(1,'#afb5f224');
  polygon(g,coat,rim);
  polygon(g,c[4],crown);
  polygon(g,c[5],[front[0],front[1],front[2],tip,crown[8]]);
  polygon(g,broken?'#26344c6e':'#bacbef45',[front[1],front[3],tip]);
  polygon(g,'#1e29475e',[front[3],front[4],front[5],crown[6]]);
  edge(g,front,c[0],2.8);edge(g,front.slice(0,4),c[6],1.45);
  edge(g,[crown[8],tip,crown[6]],c[6],1.5);
  if(r>14){
    const a=between(front[1],front[2],rand());
    edge(g,[a,between(front[1],tip,.4),between(front[3],tip,.55)],c[2],1.3);
  }
  for(let i=0;i<r*2.2;i++){
    const f=rand(),u=x+lean*f+(rand()-.5)*2*r;
    dab(g,u,y+f*h,rand()*3+.75,rand()+.6,i%3?'#080f2177':'#c8dceb78');
  }
  g.restore();
  if(moss&&q>7){
    lichen(g,rand,...front[1],q*.62);
    if(r>26){
      for(let i=0;i<3;i++)lichen(g,rand,...between(front[1],front[2],i*.42),q*.33);
    }
    if(flat||rand()<.5)lichen(g,rand,...ridge[3][1],r*.39);
  }
}

function quartz(g,x,y,w,h,tilt,cool){
  const u=x+tilt,v=y+h*.69;
  const a=[x-w,y],b=[x-w*.14,y-3],d=[x+w,y];
  const l=[u-w*.79,v],m=[u-w*.13,v-w*.42],r=[u+w*.72,v+w*.23],tip=[u,y+h];
  const shell=[a,b,d,r,tip,l];
  polygon(g,'#282549',shell);outline(g,shell,'#171630',2);
  polygon(g,cool?'#377184':'#7355ad',[a,b,m,l]);
  polygon(g,cool?'#2b445c':'#483c77',[b,d,r,m]);
  polygon(g,cool?'#8cd5da':'#bfabff',[l,m,tip]);
  polygon(g,cool?'#509baa':'#896fc8',[m,r,tip]);
  const cut=between(b,m,.29),shine=between(d,r,.65);
  polygon(g,'#e2faff65',[l,m,between(a,b,.63)]);
  polygon(g,'#70deff5e',[m,shine,cut]);
  polygon(g,'#e9edff65',[between(a,l,.53),m,cut]);
  polygon(g,'#9fdbff35',[cut,shine,d]);
  polygon(g,'#fff6',[tip,l,between(l,m,.34)]);
  edge(g,[between(a,l,.47),between(b,m,.67),shine],'#93e6ff65',1.25);
  edge(g,[l,m,tip],'#deebff',1.4);edge(g,[tip,r,d],'#acb9ff',1.1);
  edge(g,[b,m,r],'#beaaff',1.25);
}

function geode(g,rand){
  const cool=rand()<.26;
  const lean=(rand()-.5)*40;
  for(const s of [-1,1]){
    quartz(g,s*34,5,19,54+rand()*39,s*26,cool);
    boulder(g,rand,s*53,0,22,31+rand()*37,s*10,slate,false);
  }
  const h=89+rand()*45;
  quartz(g,0,0,29,h,lean,cool);
  for(let i=-2;i<=2;i++){
    const x=i*22+rand()*13,u=x*.38;
    if(rand()<.34)boulder(g,rand,x,-4,16,20+rand()*17,u,slate,false);
    else quartz(g,x,-4,13+rand()*6,25+rand()*26,u,cool);
  }
  return [lean,h];
}

// Weathered slabs, leaning buttresses and split pinnacles alternate along
// the ridges. Only the exposed conductors have a fulgurite channel.
function outcrop(g,rand,type,side,c,tip,branches){
  const [u,h]=tip;
  const split=type===2;
  const moss=c!==char;
  boulder(g,rand,-side*37,8,27,h*(split?.88:.41+rand()*.41),-side*(8+rand()*14),c,moss);
  if(type!==1)boulder(g,rand,side*46,6,22,h*(.31+rand()*.33),side*13,slate,false);
  boulder(g,rand,0,0,split?37:type===0?60:49,h,u,c,moss);
  if(branches){
    for(const p of branches){
      for(let i=1;i<p.length;i++){
        const [a,b]=p[i-1],[u,v]=p[i];
        const r=(1-i/p.length)*2.6+.4;
        polygon(g,'#15162f',[[a-r*.72,b],[a+r*.55,b+.75],[u+.5,v],[u-r*.53,v]]);
        edge(g,[[a,b],[u,v]],'#8f7ab4',.84);
        if(i%3===1)edge(g,[[u,v],[u+side*5,v-4],[u+side*3,v-10]],'#1b1938',1.3);
      }
    }
  }
  for(const s of [-1,1]){
    const r=18+rand()*14;
    const k=s===side?(type===1?.49:1):.43;
    boulder(g,rand,s*(43+rand()*11),-3,r,k*h*(.27+rand()*.31)+8,s*(rand()*13+4),c,moss);
    if(rand()<.36)quartz(g,s*31,-5,9+rand()*8,25+rand()*22,s*14,c===shale);
  }
  const offset=rand()*16;
  for(let j=0;j<3;j++){
    const x=-41+j*31+offset;
    boulder(g,rand,x,-8+rand()*6,11+rand()*10,14+rand()*17,x*.19,slate,moss);
  }
}

function channels(rand,[u,h]){
  const s=rand()<.5?-1:1;
  const main=[[u,h]];
  for(let i=1;i<=9;i++){
    const f=i/10;
    const x=u*(1-f)+s*(Math.sin(i*1.16)*7+rand()*10-5);
    const y=h*(1-f)+rand()*6;
    const mid=between(main.at(-1),[x,y],.63);
    mid[0]+=rand()*8-4;
    main.push(mid,[x,y]);
  }
  const [x,y]=main[8];
  return [main,[main[8],[x+8*s,y+4],[x+12*s,y-5],[x+21*s,y-6],[x+s*26,y-14]]];
}

const shadow=smallSprite(234,42,68,g=>{
  wash(g,4,3,112,32,'#101632ee');ellipse(g,'#0d1024a3',4,5,76,13);
  wash(g,22,25,79,33,'#111831cf');
},{density:1});
const shine=smallSprite(132,66,66,g=>wash(g,0,0,66,66,'#946fff8c'),{density:1});
const rocks=new Map();

function cluster(gem,variant,active,impactHeight){
  const rand=randomFrom(35731*variant+756),side=rand()<.5?-1:1;
  const type=active?3:variant%4;
  const h=[67,98,121,135][type]+rand()*23;
  const lean=side*(type===1?29:3+rand()*14);
  const tip=impactHeight?[0,impactHeight]:[lean,h];
  const branches=active?channels(rand,tip):undefined;
  const c=active?char:[shale,slate,slate,char,shale][variant%5];
  const model={branches};
  model.sprite=smallSprite(220,32,180,g=>{
    g.lineJoin='round';
    if(gem)model.tip=geode(g,rand);
    else outcrop(g,rand,type,side,c,tip,branches);
    for(let i=0;i<29;i++){
      const x=(rand()-.5)*174,y=rand()*10-15+.0009*x*x,r=1+rand()**2*8;
      polygon(g,slate[0],[[x-r,y],[x+r,y],[x+r*.26,y+r],[x-r*.67,y+r*.71]]);
      polygon(g,c[3],[[x-r,y],[x+r*.23,y+.3*r],[x+r*.26,y+r],[x-r*.67,y+r*.71]]);
      dab(g,x-r*.67,y+r*.71,r*.84,1,c[5]);
      if(rand()<.12)lichen(g,rand,x,y+1,r);
    }
  },{density:gem?1.5:2});
  return model;
}

export function drawQuartz(g,p,t,reduced,seed){
  const gem=p.kind==='gem',active=!!p.charge,hit=p.charge?.strike;
  const variant=Math.floor(fieldNode(p.x,p.planY,960)*(gem?7:active?8:18));
  const id=(hit?'spire':active?'vein':p.kind)+variant;
  if(!rocks.has(id))rocks.set(id,cluster(gem,variant,active,hit?receiver.rise*180/p.w:0));
  const model=rocks.get(id);
  if(graphics.shadows){
    g.save();g.transform(1,-(p.plane?.dx??0),0,p.plane?.dy??1,0,0);
    shadow(g,0,0);g.restore();
  }
  model.sprite(g,0,0);
  if(!gem){
    discharge(g,p.charge,model.branches,t,reduced);
    return;
  }
  if(!graphics.light)return;
  const [x,y]=model.tip,alpha=g.globalAlpha;
  const pulse=.5+.5*Math.sin(t*(1.16+seed%17*.043)+seed);
  g.globalAlpha=alpha*(.21+.35*pulse);
  shine(g,x,y*.63);
  if(!reduced&&pulse>.91){
    g.globalAlpha=alpha*pulse**38;
    diamond(g,x,y,1.8,11,'#ecf8ff');diamond(g,x,y,8,1.3,'#a7deff');
  }
  g.globalAlpha=alpha;
}
