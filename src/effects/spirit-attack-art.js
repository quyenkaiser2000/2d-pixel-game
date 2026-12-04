import {clamp} from '../engine/pixels.js';

const turn=Math.PI*2;
const metal={shade:'#914732',body:'#d87a25',edge:'#ffca60',hot:'#ffeaa6',core:'#fffbe1'};
const frost={shade:'#294c70',body:'#4b91bd',edge:'#78ddf3',hot:'#b4f1ff',core:'#f3ffff'};
const metalTiming={duration:1.04,cue:[.22,.42],reachAtRelease:10};
const waterTiming={duration:1.52,cue:[.23,.43],radiusAtRelease:.22};

const span=(t,start,end)=>clamp((t-start)/(end-start),0,1);
const ease=t=>1-(1-t)**3;

function ray(project,x,y,axis,anchor=0) {
  const floorX=x+axis.x*anchor, floorY=y+axis.y*anchor;
  return (f,s=0,z=0)=>project(x+axis.x*f-axis.y*s,y+axis.y*f+axis.x*s,z,floorX,floorY);
}

function spark(ink,at,strength,rx,ry,palette) {
  const [x,y]=at;
  ink.ribbon([[x-rx,y+1],[x,y],[x+rx,y-1]],palette.edge,5,strength*.76);
  ink.ribbon([[x-rx*.71,y],[x,y],[x+rx*.71,y]],palette.core,1.65,strength);
  ink.ribbon([[x,y-ry],[x,y],[x,y+ry*.75]],palette.core,2.1,strength*.88);
  ink.dot(x-.8,y-.8,1.6,1.6,palette.core,strength);
}

function swordCharge(ink,at,t,reduced,layer) {
  const pressure=ease(t);
  if (layer==='back') {
    const floor=[at(-11,11),at(-5,14),at(7,12),at(18,6)];
    ink.ribbon(floor,metal.body,3.8,pressure*.54);
    ink.ribbon(floor,metal.hot,1.8,pressure*.63);
    return;
  }
  const aura=at(9,-1,18);
  ink.light(...aura,15,metal.edge,pressure*.71);
  const number=reduced ? 2 : 4;
  for (let index=0;index<number;index++) {
    const side=index%2 ? -1 : 1;
    const pull=(1-pressure)*.63+.37;
    const arm=(15+index*2)*pull;
    const path=[at(-5-index,side*arm,9),at(3,side*arm,16+index),
      at(6,side*arm*.42,20),aura];
    ink.ribbon(path,metal.body,3.3,pressure*.72);
    ink.ribbon(path.slice(1),metal.hot,1.5,pressure);
  }
  spark(ink,aura,pressure,.9+10*t*t,4.7+2*t,metal);
}

function metalCast(ink,{x,y,axis,effect},project,t,reduced,layer) {
  const {cue:[release,contact],reachAtRelease}=metalTiming;
  const atOrigin=ray(project,x,y,axis);
  if (t<release) {
    swordCharge(ink,atOrigin,t/release,reduced,layer);
    return;
  }
  const travel=span(t,release,contact);
  const tip=reachAtRelease+(effect.range-reachAtRelease)*travel;
  const fade=span(t,contact,1);
  const opacity=(1-fade)**1.43;
  const tail=Math.max(0,tip-(12+58*travel)*(1-.63*fade));
  const point=ray(project,x,y,axis,tip);
  const crest=span(t,release,release+.09)*(1-span(t,contact+.04,.71));

  if (layer==='back') {
    ink.light(...point(tip,0,9),17,metal.edge,opacity*.62);
    const floor=Array.from({length:10},(_,i)=>{
      const p=i/9;
      const f=tail+(tip-tail)*p;
      return project(x+axis.x*f,y+axis.y*f,.45);
    });
    ink.ribbon(floor,metal.body,5.1,opacity*.52);
    ink.ribbon(floor,metal.hot,1.7,opacity*.70);
    return;
  }

  const leading=point(tip+3,0,17.5);
  const imageWidth=(35+71*ease(travel))*(1-.13*fade);
  const art=ink.artwork('line',{
    x:leading[0],y:leading[1],width:imageWidth,height:imageWidth*.57,
    angle:Math.atan2(axis.y,axis.x),anchorX:.96,anchorY:.50,
    tilt:1-Math.abs(axis.y)*.15,opacity:opacity*(.45+.53*travel),reveal:.43+.57*travel
  });
  const curl=reduced ? 0 : 1+fade*3.5;
  const ribbon=Array.from({length:14},(_,index)=>{
    const p=index/13;
    return point(tail+(tip-tail)*p,Math.sin(p*Math.PI)*curl*(1-2*p),11+6.5*p);
  });
  const ribbonAlpha=opacity*(art ? .48 : 1);
  ink.ribbon(ribbon,metal.shade,12.5,ribbonAlpha*.70);
  ink.ribbon(ribbon,metal.body,10.2,ribbonAlpha*.88);
  ink.ribbon(ribbon.slice(1),metal.edge,7.3,ribbonAlpha);
  ink.ribbon(ribbon.slice(4),metal.hot,4.8,ribbonAlpha);
  ink.ribbon(ribbon.slice(6),metal.core,2.5,ribbonAlpha*(.80+.20*crest));
  const front=point(tip,0,17.5);
  spark(ink,front,opacity*(.6+.4*crest),9+4*crest,4.2+1.6*crest,metal);
  if (reduced) return;

  for (const side of [-1,1]) {
    const w=Array.from({length:9},(_,index)=>{
      const p=index/8;
      const f=tail+(tip-tail)*p*.89;
      return point(f,side*(3+8*Math.sin(p*Math.PI))*(.48+.52*travel+fade*.36),9+5*p+side*2);
    });
    ink.ribbon(w,metal.body,4,opacity*.72);
    ink.ribbon(w.slice(2),side<0 ? metal.edge : metal.hot,1.9,opacity);
  }
  for (let i=0;i<8;i++) {
    const lag=(i%4)*.048;
    const life=span(t,release+lag,.70+lag);
    if (!life || life>=1) continue;
    const side=i%2 ? -1 : 1;
    const f=clamp(tip-7-(i+1)*6+life*(i%3)*7,0,effect.range);
    const beside=side*(4+life*(5+i%3*3));
    const height=12+8*Math.sin(life*Math.PI);
    const p=point(f,beside,height);
    ink.ribbon([point(f-6,beside*.87,height+1),point(f-3,beside*.95,height+1),p],metal.edge,2.2,(1-life)*opacity);
    ink.dot(...p,1.8,1.45,metal.hot,(1-life)*opacity);
  }
}

function metalImpact(ink,event,project,t,reduced,layer) {
  const {x,y}=event;
  const at=ray(project,x,y,event.recoil ?? {x:1,y:0});
  const flash=1-span(t,.028,.115);
  const plume=(1-span(t,.075,.59))**1.23;
  if (layer==='back') {
    ink.light(...at(0,0,13),22,metal.edge,plume*.92);
    const crease=[at(-7,-8*t),at(4+12*t,0),at(16+19*t,4*t)];
    ink.ribbon(crease,metal.body,4.5,plume*.69);
    ink.ribbon(crease,metal.hot,1.7,plume*.86);
  } else {
    const stroke=[at(-10,1,13),at(0,0,15),at(16+19*t,-4*t,18)];
    ink.ribbon(stroke,metal.body,13,plume*.71);
    ink.ribbon(stroke,metal.edge,8,plume*.93);
    ink.ribbon(stroke,metal.hot,3.5,plume);
    spark(ink,at(0,0,15),flash,16,10,metal);
  }
  const count=reduced ? 3 : 9;
  for (let i=0;i<count;i++) {
    const side=i%2 ? -1 : 1;
    if ((side<0)!==(layer==='back')) continue;
    const life=span(t,(i%3)*.035,.62+(i%3)*.11);
    if (life<=0 || life>=1) continue;
    const move=ease(life);
    const f=(14+i*2.6)*move, s=side*(4+2*i)*move;
    const z=13+Math.sin(life*Math.PI)*(5+i%4*3)-9*life;
    const p=at(f,s,z);
    const trace=[at(f-6,s*.65,z+1),at(f-3,s*.85,z+1),p];
    ink.ribbon(trace,i%3 ? metal.edge : metal.hot,2.6,(1-life)**1.1);
    if (!reduced) ink.dot(...p,1.3,1.45,metal.core,(1-life)*.85);
  }
}

function groundArc(project,x,y,radius,start,end,segments=16) {
  return Array.from({length:segments+1},(_,i)=>{
    const a=start+(end-start)*i/segments;
    return project(x+Math.cos(a)*radius,y+Math.sin(a)*radius,.25);
  });
}

function sliver(ink,project,x,y,z,width,height,lean,alpha) {
  const [bx,by]=project(x,y,z), [cx,cy]=project(x,y,z+height,x,y);
  const peak=[cx+lean,cy];
  ink.fill([[bx-width,by],[bx-width*.6,by-height*.45],peak,[bx+width,by-height*.28],[bx+width*.65,by]],frost.shade,alpha*.90);
  ink.fill([[bx-width,by],[bx-width*.6,by-height*.45],peak,[bx,by-height*.44],[bx+width*.13,by]],frost.edge,alpha);
  ink.fill([[bx+width*.13,by],[bx,by-height*.44],peak,[bx+width,by-height*.28],[bx+width*.65,by]],frost.body,alpha*.94);
  ink.stroke([[bx,by-height*.44],peak],frost.core,1.1,alpha*.91);
}

function waterCast(ink,{centerX:x,centerY:y,effect},project,t,reduced,layer) {
  const {cue:[release,arrival],radiusAtRelease}=waterTiming;
  const focus=span(t,0,release), wave=span(t,release,arrival);
  const drift=span(t,release+.17,1), opacity=(1-drift)**1.44;
  const rear=layer==='back';
  if (t<release) {
    const gather=ease(focus);
    const seal=groundArc(project,x,y,effect.radius,-1.7,-1.7+turn*gather);
    if (rear) {
      ink.ribbon(seal,frost.shade,4,gather*.64);
      ink.ribbon(seal,frost.edge,2.2,gather*.92);
      ink.light(...project(x,y,5),16,frost.body,gather*.83);
    } else {
      const [cx,cy]=project(x,y,12+29*(1-gather)**2);
      const r=3+5*gather;
      const stamp=[[cx-r,cy],[cx,cy-r*1.35],[cx+r,cy],[cx,cy+r*.68]];
      ink.fill(stamp,frost.shade,gather*.72);
      ink.stroke(stamp,frost.edge,1.25,gather,true);
      spark(ink,[cx,cy],gather,r+1.5,r,frost);
    }
    return;
  }

  const radius=effect.radius*(radiusAtRelease+(1-radiusAtRelease)*wave);
  if (rear) {
    const edge=groundArc(project,x,y,radius,-1.7,-1.7+turn);
    const sparkle=groundArc(project,x,y,radius*.92,drift*3.3,drift*3.3+2.42);
    ink.stroke(edge,frost.shade,4.6,opacity*.64,true);
    ink.stroke(edge,frost.edge,2.65,opacity*.90,true);
    ink.ribbon(sparkle,frost.hot,3,opacity);
    const wash=1-span(t,release,release+.17);
    ink.light(...project(x,y,5),23,frost.edge,wash);
  }

  const bloom=ease(span(t,release,arrival));
  const [stampX,stampY]=project(x,y,1);
  ink.artwork('area',{
    x:stampX,y:stampY,width:effect.radius*(1.23+1.35*bloom),height:effect.radius*(1.10+1.12*bloom),
    anchorY:.60,portion:layer,opacity:(.20+.73*bloom)*opacity
  });

  const shards=reduced ? 5 : 10;
  for (let i=0;i<shards;i++) {
    const angle=(i+.28)*turn/shards;
    if ((Math.sin(angle)<0)!==rear) continue;
    const cue=release+(i%4)*.025;
    const rise=span(t,cue,cue+.14);
    const melt=span(t,cue+.14,.77+i%3*.065);
    if (!rise || melt===1) continue;
    const r=effect.radius*(.33+(i%5)*.11+.14*rise);
    const wx=x+Math.cos(angle)*r, wy=y+Math.sin(angle)*r;
    const size=ease(rise)*(1-melt)**.8;
    const h=(8+i%4*4)*size, width=(3+i%3*1.1)*(.46+.54*size);
    sliver(ink,project,wx,wy,0,width,h,Math.cos(angle)*4.5*size,opacity*(1-melt));
    if (reduced) continue;
    const scatter=span(t,cue+.06,cue+.46);
    if (!scatter || scatter===1) continue;
    const delta=ease(scatter)*(8+i%3*4);
    const [sx,sy]=project(wx+Math.cos(angle)*delta,wy+Math.sin(angle)*delta,4+12*Math.sin(scatter*Math.PI));
    const alpha=(1-scatter)*opacity;
    ink.fill([[sx-2,sy],[sx,sy-3],[sx+2.7,sy+.6],[sx+.4,sy+2]],frost.edge,alpha);
    ink.dot(sx,sy-1,1.4,1.2,frost.core,alpha);
  }
}

function iceImpact(ink,event,project,t,reduced,layer) {
  const {x,y}=event.phase==='chill' ? event.target ?? event : event;
  if (event.phase==='hit') {
    const scale=1-span(t,.06,.65);
    const at=project(x,y,7+2*t);
    if (layer==='back') ink.light(...at,18,frost.body,scale);
    else spark(ink,at,scale,8+11*t,7+8*t,frost);
    return;
  }
  const rear=layer==='back';
  const motion=(event.age*(reduced ? .46 : .73)+(rear ? .5 : 0))%1;
  const fade=Math.sin(motion*Math.PI)*.65*(1-span(t,.77,1));
  const points=Array.from({length:9},(_,i)=>{
    const p=i/8, angle=(rear ? Math.PI : 0)+.29+p*2.35+motion*.43;
    return project(x+Math.cos(angle)*(13+5*p),y+8*Math.sin(angle),1+motion*16*p);
  });
  ink.ribbon(points,frost.shade,3.4,fade*.72);
  ink.ribbon(points,frost.edge,2.1,fade);
  if (!reduced) ink.dot(...points[7],1.6,1.6,frost.core,fade);
}

export const spiritAttackArt={
  line:{...metalTiming,cast:metalCast,impact:metalImpact},
  area:{...waterTiming,cast:waterCast,impact:iceImpact}
};
