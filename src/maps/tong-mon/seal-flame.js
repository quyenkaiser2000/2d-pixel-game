import {ellipse,pixel} from '../../engine/pixels.js';
import {arc,TAU,wash} from './inlay-art.js';

const cycle=4;
// Pairs of left/right edges from the foot of the flame to its tip.
const poses=[
  [[-4,4],[-7,7],[-7,6],[-6,6],[-4,7],[-1,7],[4,6]],
  [[-4,4],[-8,7],[-8,6],[-6,4],[-3,4],[0,5],[5,6]],
  [[-4,5],[-7,8],[-8,7],[-8,4],[-9,1],[-8,-2],[-5,-4]],
  [[-4,5],[-6,8],[-5,8],[-6,6],[-8,3],[-8,0],[-6,-5]]
];
const backColors=['#145776','#348fb2','#6ce5ee'];
const frontColors=['#167c9b','#389dbc','#8af9f6'];
const motes=[
  {start:.17,life:.79,side:-1,lift:15},
  {start:1.46,life:1.10,side:1,lift:20},
  {start:2.86,life:.71,side:-1,lift:13},
  {start:3.58,life:1.02,side:1,lift:17}
];
const lerp=(from,to,t)=>from+(to-from)*t;

function shapeFlame(ctx,phase,x,height,scale,colors,main) {
  const poseIndex=Math.floor(phase),from=poses[poseIndex%poses.length],to=poses[(poseIndex+1)%poses.length];
  const a=phase-poseIndex,blend=a*a*(3-2*a);
  const rows=Math.round(height);
  for(let row=0;row<rows;row++) {
    const p=row/(rows-1),sample=p*(from.length-1);
    const index=Math.min(Math.floor(sample),from.length-2),part=sample-index;
    const [l0,r0]=from[index], [l1,r1]=from[index+1];
    const [l2,r2]=to[index], [l3,r3]=to[index+1];
    const left=lerp(lerp(l0,l1,part),lerp(l2,l3,part),blend);
    const right=lerp(lerp(r0,r1,part),lerp(r2,r3,part),blend);
    const bend=(Math.sin(phase*TAU-p*4.1)*1.9+x)*p*p;
    const start=Math.round(x+bend+Math.min(left*scale,right*scale));
    const width=Math.round(x+bend+Math.max(left*scale,right*scale))-start+1;
    pixel(ctx,start,-row,width,1,colors[main && p>.77?1:0]);
    if(width>2) pixel(ctx,start+1,-row,width-2,1,colors[p>.69?2:1]);
    if(main && p>.08) {
      const crest=Math.sin(phase*TAU-p*9.2);
      pixel(ctx,start,-row,1,1,p>.78 || crest>-.24?'#d4ffff':'#64e4e8');
      if(width>2) pixel(ctx,start+width-1,-row,1,1,crest<.12?'#a9fbfa':'#4bceed');
    } else if(!main && p>.53) {
      pixel(ctx,x<0?start:start+width-1,-row,1,1,'#9df3f9');
    }
    if(main && width>4 && p<.72) {
      const ridge=start+Math.round(width*(.23+.18*p));
      pixel(ctx,ridge,-row,Math.max(1,Math.round(width*(.39-.40*p))),1,colors[2]);
      if(p<.35) pixel(ctx,ridge+1,-row,p<.20?3:2,1,'#efffff');
    }
  }
}

function idleHeight(angle) {
  return 23+2.6*Math.sin(angle+.5)+1.15*Math.sin(3*angle);
}

function drawMotes(ctx,t) {
  const alpha=ctx.globalAlpha;
  for(const {start,life,side,lift} of motes) {
    const age=(t-start+cycle)%cycle/life;
    if(age>=1) continue;
    const up=1-(1-age)**2;
    const x=side*(4+age*8)+2*Math.sin(age*3.8+start);
    const sourceHeight=idleHeight(start/cycle*TAU);
    const y=-sourceHeight*.74-up*lift;
    ctx.globalAlpha=alpha*Math.sin(age*Math.PI)*.68;
    wash(ctx,x,y,3+age*2,4+age*2,'#55dbef82');
    pixel(ctx,x,y,1,1,age<.47?'#d4ffff':'#75bfce');
    if(age<.36) pixel(ctx,x-side,y+1,1,1,'#6ccee5');
  }
  ctx.globalAlpha=alpha;
}

export function drawSealFlame(ctx,y,time,{arrival,flare,reduced}) {
  ctx.save();
  ctx.translate(0,y);
  const t=reduced?.35:(time%cycle+cycle)%cycle;
  const angle=t/cycle*TAU;
  const energy=reduced?0:Math.max(arrival*.36,flare);
  const height=idleHeight(angle)+energy*14;
  const phase=t/cycle*poses.length;

  // Composite the halo behind the crisp pixels and contain it within the altar.
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha*=.86+energy*.14;
  wash(ctx,0,-height*.45,30+energy*4,height*.57+5,'#328db266');
  wash(ctx,0,-height*.44,14+energy*3,height*.44+3,'#51eaf36c');
  ctx.restore();
  ellipse(ctx,'#43b6c88c',0,1,12+energy*3,3.5);
  ellipse(ctx,'#a9f1e5ad',-1,.5,5.8+energy*2,2);
  arc(ctx,0,0,17.5,5.4,.46,2.7,'#a2e2deaa',.85);
  if(!reduced) {
    const ripple=t%2/2;
    ctx.save();
    ctx.globalAlpha*=Math.sin(Math.PI*ripple)*(.47+energy*.20);
    arc(ctx,0,.5,6+ripple*11,1.6+ripple*2.9,.19,2.9,'#afe8d9',.8);
    ctx.restore();
  }

  shapeFlame(ctx,phase+1.47,-4,height*(.62+.14*Math.sin(2*angle)),.64,backColors,false);
  shapeFlame(ctx,phase+.5,4,height*(.50+.12*Math.cos(2*angle)),-.65,backColors,false);
  shapeFlame(ctx,phase,0,height,1+energy*.16,frontColors,true);
  if(!reduced) drawMotes(ctx,t);
  ctx.restore();
}
