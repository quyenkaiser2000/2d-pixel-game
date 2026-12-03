import {clamp} from '../engine/pixels.js';

const turn = Math.PI * 2;
const metal = {body:'#e88e31', edge:'#ffd568', core:'#fff7d0'};
const flame = {body:'#e34424', edge:'#ffa431', core:'#fff0a2'};
const frost = {body:'#459fc9', edge:'#8ce2f4', core:'#eaffff'};
const palmStart = 9;
const palmReach = 21;
const palmReleaseScale = .86;
const palmLean = .8;
const timings = {
  line:{duration:.64,cue:[.10,.29],reachAtRelease:9},
  area:{duration:1.05,cue:[.17,.17]},
  cone:{duration:.82,cue:[.12,.26],reachAtRelease:palmStart+palmReach*palmReleaseScale*palmLean}
};

function progress(t, start, end) {
  return clamp((t-start)/(end-start),0,1);
}

function ringPoints(project,x,y,radius,start,end,segments) {
  return Array.from({length:segments+1},(_,i)=>{
    const angle=start+(end-start)*i/segments;
    return project(x+Math.cos(angle)*radius,y+Math.sin(angle)*radius,0);
  });
}

function axisPoint(project,x,y,axis,anchor) {
  const groundX=anchor===undefined ? undefined : x+axis.x*anchor;
  const groundY=anchor===undefined ? undefined : y+axis.y*anchor;
  return (forward,side=0,height=0)=>project(
    x+axis.x*forward-axis.y*side,y+axis.y*forward+axis.x*side,height,groundX,groundY
  );
}

function spark(ink,x,y,rx,ry,palette,opacity) {
  ink.ribbon([[x-rx,y+1],[x,y],[x+rx,y-1]],palette.edge,3,opacity*.75);
  ink.ribbon([[x,y-ry],[x,y],[x,y+ry*.85]],palette.core,2.2,opacity*.85);
  ink.dot(x-1,y-1,2,2,palette.core,opacity);
}

function metalCast(ink,{x,y,axis,effect},project,t,reduced,layer) {
  const {cue:[windup,contact],reachAtRelease}=timings.line;
  if (t<windup) return;
  const travel=progress(t,windup,contact);
  const drift=progress(t,contact,.74);
  const opacity=(.55+.45*travel)*(1-drift)**1.62;
  if (!opacity) return;
  const tip=reachAtRelease+(effect.range-reachAtRelease)*travel;
  const tail=Math.max(0,tip-(13+39*travel)*(1-.68*drift));
  const ground=axisPoint(project,x,y,axis);
  if (layer==='back') {
    const reflected=[ground(tail),ground((tail+tip)*.5),ground(tip)];
    ink.ribbon(reflected,metal.body,2.4,opacity*.44);
    return;
  }
  const at=axisPoint(project,x,y,axis,tip);
  const strands=reduced ? [0] : [-1,0,1];
  for (const strand of strands) {
    const points=Array.from({length:10},(_,i)=>{
      const p=i/9;
      const spread=(1-p)*(5+5*drift);
      return at(tail+(tip-tail)*p,strand*spread+4*Math.sin(p*Math.PI)*drift,13+4*p+strand);
    });
    ink.ribbon(points,strand ? metal.body : metal.edge,strand ? 2 : 5,opacity*(strand ? .68 : .94));
    if (!strand) ink.ribbon(points.slice(2),metal.core,2.4,opacity);
  }
  if (reduced) return;
  for (let i=0;i<5;i++) {
    const speed=(i+1)/6;
    ink.dot(...at(Math.max(0,tail-9*speed+15*drift),(-1)**i*(4+9*drift)*speed,13+6*drift),1.25,1.25,metal.edge,opacity*.78);
  }
}

// Four separated fingers and one thumb. Local +forward follows the cast, with a slight rise toward the fingers.
const palm = [[-7,-11],[-10,-7],[-12,-2],[-16,2],[-17,5],[-14,7],[-11,6],[-8,2],
  [-9,12],[-9,16],[-6,18],[-3,16],[-3,7],[-2,7],[-2,18],[0,21],[3,20],
  [4,18],[3,8],[4,8],[6,16],[9,17],[11,14],[9,6],[10,5],[13,11],[16,10],
  [17,7],[13,0],[12,-5],[8,-10],[2,-13]];
const palmCenter = [[-7,-1],[-4,4],[1,5],[6,4],[10,0],[7,-5],[2,-8],[-3,-7]];
const palmCore = [[-5,-.5],[-2,3],[3,4],[6,2],[4,-1],[-1,-3]];
const palmVeins = [
  [[-12.5,4.7],[-9.8,2],[-7,-1],[-3,0]],
  [[-6.5,15],[-5.8,9],[-6.3,5],[-3,2]],
  [[1,17.5],[1,11],[.6,6],[1.7,2]],
  [[8.9,13.7],[7.3,9],[5.3,5.1],[4,2]],
  [[13.4,7.4],[10,5.3],[8,2.6],[5.2,.7]]
];

function fireCast(ink,{x,y,axis,effect},project,t,reduced,layer) {
  if (layer==='back') return;
  const {cue:[windup,contact],reachAtRelease}=timings.cone;
  const travel=progress(t,windup,contact);
  const linger=progress(t,contact,.73);
  if (linger>=1) return;
  const gather=progress(t,0,windup);
  const size=(.32+(palmReleaseScale-.32)*gather+.12*travel)*(1-.24*linger);
  const opacity=t<windup ? .54+.46*gather : 1-progress(linger,.30,1);
  const tip=reachAtRelease+(effect.range-reachAtRelease)*travel;
  const front=t<windup ? palmStart : tip-palmReach*size*palmLean;
  const depth=10+3*travel;
  const at=axisPoint(project,x,y,axis,front);
  const point=([side,forward])=>{
    const curl=reduced ? 0 : Math.sin((t*3+forward*.024)*turn)*(1+.95*linger);
    return at(Math.max(0,front+forward*size*palmLean),side*size+curl,depth+forward*size*.19);
  };

  const reachFade=1-progress(t,contact,.54)**.63;
  const alpha=opacity*reachFade;
  const wrist=point([0,-11]);
  const tail=[point([-3,-23]),point([2,-18]),point([-2,-14]),wrist];
  if (!reduced) ink.ribbon(tail,flame.body,4,alpha*.51);
  const silhouette=palm.map(point);
  ink.fill(silhouette,flame.body,alpha*.31);
  ink.stroke(silhouette,flame.edge,1.4,alpha*.67,true);
  ink.fill(palmCenter.map(point),flame.edge,alpha*.51);
  ink.fill(palmCore.map(point),flame.core,alpha*.78);
  for (const [index,vein] of palmVeins.entries()) {
    if (reduced && index%2) continue;
    const pulse=.68+.32*Math.sin((t*6+index*.17)*turn);
    ink.ribbon(vein.map(point),index%2 ? flame.edge : flame.core,2.2,alpha*pulse);
  }
}

function waterCast(ink,{centerX:x,centerY:y,effect},project,t,reduced,layer) {
  const snap=timings.area.cue[0];
  const reach=effect.radius;
  const focus=progress(t,0,snap);
  const dissolve=progress(t,snap,.84);
  const brightness=(.38+.62*focus)*(1-dissolve)**1.45;
  const rear=layer==='back';
  if (rear) {
    const radius=reach*(.61+.39*focus);
    for (const offset of [0,Math.PI]) {
      const lead=offset-1.8+focus*1.56+dissolve*1.28;
      const sweep=.36+2.39*focus-1.12*dissolve;
      const current=ringPoints(project,x,y,radius,lead-sweep,lead,16);
      ink.ribbon(current,frost.body,3.9,brightness*.64);
      ink.ribbon(current,frost.edge,1.8,brightness);
      if (!reduced) {
        const inner=ringPoints(project,x,y,radius*(.83+.10*dissolve),lead-sweep*.79,lead-.23,12);
        ink.ribbon(inner,frost.core,1.35,brightness*.71);
      }
    }
  }

  if (t<snap+.07) {
    const [px,py]=project(x,y,5+24*(1-focus)**2);
    const power=brightness*(1-progress(t,snap,snap+.07));
    if (!rear) spark(ink,px,py,5+3*focus,9-4*focus,frost,power);
    else ink.glow(px,py,10,frost.body,power*.75);
  }
  if (t<snap) return;

  const shards=reduced ? 4 : 8;
  for (let index=0;index<shards;index++) {
    const a=(index+.32)*turn/shards;
    if ((Math.sin(a)<0)!==rear) continue;
    const drift=progress(t,snap+index*.004,snap+.37+index*.014);
    const radius=reach*(.40+(index%3)*.10+drift*.42);
    const px=x+Math.cos(a)*radius, py=y+Math.sin(a)*radius;
    const peak=Math.sin(Math.PI*drift);
    const z=4+13*peak;
    const [sx,sy]=project(px,py,z);
    const [bx,by]=project(px,py,z-5-6*peak);
    const lean=2+3*drift;
    const alpha=brightness*peak;
    ink.fill([[bx,by],[sx-lean,sy+2],[sx+1,sy-3],[sx+lean,sy+3]],frost.body,alpha*.74);
    ink.ribbon([[bx,by],[sx-1,sy+3],[sx+1,sy-3]],frost.core,2.1,alpha);
    if (!reduced && index%2===0) ink.dot(sx+1,sy-4,1.4,1.4,frost.edge,alpha);
  }
}

function frostHold(ink,event,project,t,reduced,layer) {
  const {x,y}=event.target ?? event;
  const opacity=.42*progress(t,0,.06)*(1-progress(t,.76,1));
  const rear=layer==='back';
  const sign=rear ? -1 : 1;
  const fly=(event.age*(reduced ? .43 : .78)+(rear ? .47 : 0))%1;
  const fade=Math.sin(fly*Math.PI)*opacity;
  const points=Array.from({length:9},(_,i)=>{
    const p=i/8;
    const angle=(rear ? Math.PI : 0)+.18+p*2.16+fly*.49;
    return project(x+Math.cos(angle)*(14+4*p),y+sign*3+7*Math.sin(angle),2+fly*14*p);
  });
  ink.ribbon(points,frost.body,3.5,fade*.86);
  ink.ribbon(points.slice(2),frost.edge,1.45,fade);
  if (!reduced) {
    const [px,py]=points[7];
    ink.dot(px,py-4,1.35,1.35,frost.core,fade);
  }
}

function offensiveImpact(palette,ink,event,project,t,reduced,layer) {
  if (layer==='back') return;
  const burn=event.phase==='burn';
  const {x,y}=burn ? event.target ?? event : event;
  const [px,py]=project(x,y,burn ? 12+t*7 : 15);
  const fade=(1-progress(t,0,1))**1.5;
  if (burn) {
    const flicker=[[px,py-10],[px+4,py-3],[px+5,py+1],[px+2,py+4],
      [px-3,py+4],[px-5,py],[px-4,py-4],[px-2,py-2]];
    ink.fill(flicker,flame.body,fade*.61);
    ink.ribbon([[px-4,py+1],[px-3,py-4],[px-2,py-2],[px,py-10]],flame.edge,2.4,fade);
    ink.fill([[px,py-4],[px+2,py],[px+1,py+3],[px-2,py+2]],flame.core,fade);
    return;
  }
  spark(ink,px,py,11*(1-t*.55),8*(1-t*.50),palette,fade);
  if (reduced || palette===flame) return;
  if (event.recoil && palette===metal) {
    const at=axisPoint(project,x,y,event.recoil,0);
    for (const side of [-1,1]) {
      const length=8+19*t;
      const streak=[at(length*.28,side*(3+3*t),15),at(length*.61,side*(5+3*t),18),
        at(length,side*(5+4*t),19-7*t)];
      ink.ribbon(streak,metal.edge,2.2,fade*.84);
      ink.ribbon(streak,metal.core,1.1,fade);
    }
    return;
  }
  for (const side of [-1,1]) {
    const distance=7+12*t;
    ink.dot(px+side*distance,py+side*(4+t*4),2.3,2,palette.body,fade);
    ink.dot(px+side*(distance+4),py-side*(2+t*3),1.5,1.5,palette.edge,fade);
  }
}

function iceImpact(ink,event,project,t,reduced,layer) {
  if (event.phase==='chill') frostHold(ink,event,project,t,reduced,layer);
  else offensiveImpact(frost,ink,event,project,t,reduced,layer);
}

export const spiritAttackArt = {
  line:{...timings.line,cast:metalCast,impact:offensiveImpact.bind(null,metal)},
  area:{...timings.area,cast:waterCast,impact:iceImpact},
  cone:{...timings.cone,cast:fireCast,impact:offensiveImpact.bind(null,flame)}
};
