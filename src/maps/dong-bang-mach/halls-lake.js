import {canvas,clamp,ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,TAU,wash} from '../tong-mon/inlay-art.js';
import {carve,line,prism} from './halls-stone.js';
import {seal,spireReflection} from './halls-seals.js';
import {pillars,rooms,projectY} from './layout.js';

const {x:cx,y:lakeY}=rooms.lake;
const cy=projectY(cx,lakeY);
const {cos,sin,PI}=Math;
const sigil=seal('#9df8ff',307,162);
const veins=carve(927,253,253,g=>{
  const rand=randomFrom(1186);
  for(let i=0;i<30;i++){
    const start=i*TAU/30,span=95+rand()*338;
    const pts=[];
    for(let j=0;j<11;j++){
      const a=start+(rand()-.5)*.19;
      const r=(j+1)*span/11;
      const x=cos(a)*r,y=sin(a)*r*.52;
      pts.push([x,y]);
      if(j>2&&rand()<.45){
        line(g,[[x,y],[x+cos(a+.8)*35,y+sin(a+.8)*21],[x+cos(a+.29)*64,y+sin(a+.29)*36]],'#d9fdff99',1);
      }
    }
    line(g,pts,'#0836597a',3);line(g,pts.map(([x,y])=>[x,y-1]),'#c8f9ffbd',1);
  }
},1);

function pulseLines(g,t,age,fade){
  for(let i=0;i<4;i++){
    const dx=pillars[i].x-cx,dy=pillars[i].y-lakeY;
    const path=[[dx,dy],[dx*.81,dy*.81],[dx*.47,dy*.81],[dx*.21,dy*.31]];
    line(g,path,'#0c395873',6);line(g,path,'#82f4ff8d',2);
    if(fade===0)continue;
    const progress=age<0?(t*.65+i*.25)%1:clamp(age*1.25-i*.045,0,1);
    const k=Math.min(2,Math.floor(progress*3));
    const [x,y]=path[k].map((v,j)=>v+(path[k+1][j]-v)*(progress*3-k));
    g.save();g.globalAlpha*=fade;
    line(g,[...path.slice(0,k+1),[x,y]],'#beffff',3);
    wash(g,x,y,32,18,'#acf7ff9c');
    g.restore();
  }
}

let silhouette;
function underIce(g,t,image) {
  if(!image?.width)return;
  if(!silhouette){
    silhouette=canvas(380,183);
    const ctx=silhouette.getContext('2d');
    ctx.drawImage(image,0,0,380,183);
    ctx.globalCompositeOperation='source-in';
    ctx.fillStyle='#0c2441';ctx.fillRect(0,0,380,183);
  }
  g.save();g.translate(145*cos(t*.52),61*sin(t*.63)-31);
  g.globalAlpha*=.51;
  for(let y=0;y<183;y+=5)g.drawImage(silhouette,0,y,380,5,-190+Math.sin(y*.084+t*2)*3,y-92,380,5);
  g.restore();
}

function activeEffect(env) {
  const {boss,entryAge,reduced}=env;
  if(reduced||entryAge<0||entryAge>2.4||boss?.hp===0||boss?.phase==='windup')return 0;
  return Math.sin(PI*entryAge/2.4);
}

export function lakeFloor(g,env) {
  const {time,boss,entryAge:age,reduced,bossImage}=env;
  const t=reduced?0:time;
  const clear=boss?.hp===0,quiet=boss?.phase==='windup'||clear;
  const flash=activeEffect(env);
  g.save();g.translate(cx,cy);
  for(const {x,y} of pillars)spireReflection(g,x-cx,y-lakeY);
  if(age<0&&!clear&&(!boss||boss.phase==='idle'))underIce(g,t,bossImage);
  g.globalAlpha*=quiet?.22:.66;
  pulseLines(g,t,age,reduced?0:age<0?.43:flash);
  sigil(g,0,0);
  if(age>0&&!clear) {
    g.globalAlpha*=Math.min(1,age*3)*(.57+flash*.4);veins(g,0,0);
  }
  g.restore();
  if(flash) {
    g.save();g.translate(cx,cy);g.globalAlpha*=flash;
    const spread=clamp((age-.35)/2,0,1);
    wash(g,0,0,340,185,'#9ffdff8e');
    if(spread>0)for(const r of [450,480])arc(g,0,0,r*spread,r*.54*spread,0,TAU,'#d6ffffa7',3);
    g.restore();
  }
}

export function iceBurst(g,env){
  const flash=activeEffect(env);
  if(!flash)return;
  const rand=randomFrom(6761);
  g.save();g.translate(cx,cy);
  for(let i=0;i<48;i++){
    const angle=rand()*TAU,size=3+rand()*8,r=110+rand()*246,delay=rand()*.43,height=83+rand()*160;
    const u=(env.entryAge-.31-delay)/1.55;
    if(u<0||u>1)continue;
    const x=r*(.35+u)*cos(angle),y=r*(.35+u)*.5*sin(angle);
    g.globalAlpha=flash*(1-u*u);
    ellipse(g,'#12436059',x,y,size*1.6,size*.65);
    if(i%3===0)wash(g,x,y-16,73,55,'#c5f8ff7c');
    g.save();g.translate(x,y-height*4*u*(1-u));g.rotate(angle+u*7);
    if(i%4) {
      polygon(g,'#66c5e4',[[-size,0],[0,-size*2],[size,0],[0,size]]);
      polygon(g,'#dcfcff',[[-size,0],[0,-size*2],[0,size]]);
    }else prism(g,0,0,size,size*2,angle);
    g.restore();
  }
  g.restore();
}
