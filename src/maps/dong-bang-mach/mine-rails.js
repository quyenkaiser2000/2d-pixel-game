import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {outline,path} from '../tong-mon/inlay-art.js';
import {field} from '../tong-mon/terrain-field.js';
import {paving} from './ice-paving.js';
import {loop,spur,sectionAt,halfGauge,railHeight} from './mine-track.js';

const line=(g,pts,c,w=1)=>outline(g,pts,c,w,false);
const shift=(a,x,y)=>a.map(([u,v])=>[u+x,v+y]);
const ink='#11192f',brass='#d3a46c';
const timbers=['#594249','#745247','#685359','#5f4741','#674c49'];
const trackways=[loop,spur];
const spacing=loop.at(-1).d/Math.round(loop.at(-1).d/22);
const ties=trackways.map(track=>{
  const rows=[];
  for(let j=0;j*spacing<track.at(-1).d-.01;j++)rows.push(sectionAt(track,j*spacing));
  return rows;
});

// Cut two crossing decks to the actual outer edges of the stone road.
const road=paving.filter(p=>p.x>2900&&p.x<4320&&p.planY<7100&&p.planY>5900);
const verge=[...road.map(p=>p.left),...road.map(p=>p.right).reverse()];

// Continuous ribbons, offset perpendicular to the centreline before
// projection. The cold steel cap is narrower than the foot of each rail.
function ribbon(track,a,b,z){
  return [...track.map(p=>p.at(a,z)),...track.map(p=>p.at(b,z)).reverse()];
}
function metal(track,n){
  const head=track.map(p=>p.at(n,railHeight));
  return {
    head,
    foot:ribbon(track,n-3.7,n+3.7,1),
    crown:ribbon(track,n-2.5,n+2.5,railHeight),
    gleam:track.map(p=>p.at(n-1.35,railHeight)),
    face:track.map(p=>p.at(n,railHeight-1.6))
  };
}
const strips=trackways.map(track=>({
  shoulder:ribbon(track,-39,39,0),ballast:ribbon(track,-33,33,0),
  rails:[-halfGauge,halfGauge].map(n=>metal(track,n))
}));

function sectionBox(p,n,halfWidth,halfLength,z){
  return [p.at(n-halfWidth,z,-halfLength),p.at(n-halfWidth,z,halfLength),
    p.at(n+halfWidth,z,halfLength),p.at(n+halfWidth,z,-halfLength)];
}

function ballast(g,p,seed){
  const rng=randomFrom(312+seed*211),cold=field(p.x/93,p.y/62,347);
  for(let j=0;j<55;j++){
    const side=j%2?1:-1;
    const n=j<24?side*(29+15*rng()):rng()*58-29;
    const [x,y]=p.at(n,0,(rng()-.5)*spacing);
    const w=.7+2.4*rng()**2,h=.42*w+.4;
    const frozen=Math.abs(n)>26&&rng()+cold>1.31;
    polygon(g,'#11172797',[[x-w,y],[x,y-h],[x+w,y-.1],[x+.7*w,y+h],[x-w*.65,y+h]]);
    pixel(g,x-w*.82,y-h,w*1.4,1,frozen?'#c4e4f3':j%3?'#686d83':'#494f68');
    if(frozen)pixel(g,x-w*1.11,y-h-1,w*.94,1,'#effbff');
  }
}

function sleeper(g,row,j,branch){
  const rng=randomFrom(740+41*j);
  // Long shared bearers span both pairs of rails through the turnout.
  // Their ends follow the two outside rails, never two intersecting grids.
  const other=!branch&&row.d<282?ties[1][j]:row;
  const end=32+rng()*1.7,length=5.2+rng()*1.2;
  const a=row.at(-end,1),b=other.at(end,1);
  const at=(n,s)=>{
    const f=(n+1)*.5;
    return [a[0]+(b[0]-a[0])*f+row.dx*s,a[1]+(b[1]-a[1])*f+row.dy*s*.64];
  };
  const box=[at(-1,-length),at(1,-length),at(1,length),at(-1,length)];
  polygon(g,'#0c1025aa',shift(box,2,3));
  polygon(g,'#322737',shift(box,0,1.8));
  outline(g,box,ink,2.6);
  polygon(g,timbers[Math.floor(rng()*timbers.length)],box);
  const edge=row.dy<0?length:-length;
  line(g,[at(-1,edge),at(1,edge)],'#b88e70',1.05);
  for(let k=0;k<5;k++){
    const f=rng()*1.49-1,d=(rng()-.5)*7;
    line(g,[at(f,d),at(f+.11,d-.47),at(f+.2+rng()*.25,d)],k%2?'#b4886494':'#302232ba',.9);
  }
  for(const sign of [-1,1]){
    const pt=at(sign,0);
    line(g,[at(sign,-length+.4),at(sign,length-.4)],sign<0?'#a39080':'#473744');
    if(field(pt[0]/41,pt[1]/56,711)+rng()>.99){
      const q=sign*(1-.06*rng());
      const patch=[at(sign,-length),at(q*.84,-length+.8),at(q*.91,-1),
        at(q*.85,2),at(sign,length-1)];
      polygon(g,'#8ca7be',patch);
      line(g,patch.slice(0,3),'#c4e0ed');
    }
  }
}

function clampPlate(g,p,n){
  const plate=sectionBox(p,n,7,4.45,1.45);
  polygon(g,ink,shift(plate,0,1.7));
  polygon(g,'#414967',plate);outline(g,plate,'#181f35',1.2);
  for(const side of [-1,1]){
    const [x,y]=p.at(n+side*5.1,2.1);
    ellipse(g,ink,x,y+.45,1.85,1.55);
    pixel(g,x-1,y-.5,2,1.7,'#ac805f');
    pixel(g,x-1,y-1,1.5,1,'#f2ce88');
  }
}

function beam(g,r){
  polygon(g,'#182138',r.foot);
  line(g,r.face,ink,6.6);
  line(g,r.face,'#404462',4.6);
  polygon(g,'#758498',r.crown);
  line(g,r.head,'#a3b4c9',2.5);
  line(g,r.gleam,'#deecf7',1.15);
}

function deck(g,p,j){
  const length=spacing*.5;
  // Flush dressed slabs with open grooves inside each running rail.
  for(const [lo,hi] of [[-35,-25],[-15,15],[25,35]]){
    const at=(n,s)=>p.at(n,railHeight-1,s);
    const a=at(lo,-length),b=at(hi,-length),c=at(hi,length),d=at(lo,length);
    const slab=[a,b,c,d];
    polygon(g,j%3===0?'#50627c':'#586b85',slab);
    outline(g,slab,'#1c2d49',1.3);
    line(g,shift([a,b],0,-.84),'#a8bdd3',.9);
    if(lo===-15){
      for(const sign of [-1,1])line(g,[at(11*sign,-length),at(11*sign,length)],'#a59579',1.1);
      for(const n of [-7,7])ellipse(g,ink,...at(n,0),1.25,1.15);
    }else line(g,[at(lo,-length),at(lo,length)],brass,1.35);
  }
}

// Paired check rails protect the crossing nose. The lever and dampers
// sit low in the timber bed, clear of the walking surface.
function turnout(g){
  for(const [track,sign] of [[loop,-1],[spur,1]]){
    const points=track.filter(p=>p.d>157&&p.d<269).map(p=>{
      const flare=Math.max(0,Math.abs(212-p.d)-37)*.23;
      return p.at(sign*(halfGauge-7-flare),railHeight);
    });
    line(g,points,ink,5);line(g,points,'#6f7793',3);
    line(g,shift(points,0,-.7),'#c8d3e5');
  }
  const tongue=sectionAt(loop,122);
  const rod=[tongue.at(-42,0),tongue.at(halfGauge,0)];
  line(g,rod,ink,5);line(g,rod,'#aa805a',2.5);
  const cover=sectionBox(tongue,-43,7,12,3);
  polygon(g,ink,shift(cover,0,3));
  polygon(g,'#38445b',cover);outline(g,cover,brass,1.3);
  const [x,y]=tongue.at(-43,4);
  ellipse(g,ink,x,y,5,3.6);ellipse(g,brass,x,y-.6,4,2.4);
  pixel(g,x-1,y-2,3,2,'#baffff');
}

// The branch crosses the inner running rail at grade. Cut a flangeway
// beside each head and fit a narrow V-shaped nose between the two gaps.
function frog(g){
  const a=loop.filter(p=>p.d>174&&p.d<246);
  const b=spur.filter(p=>p.d>185&&p.d<255);
  const trace=(rows,n)=>rows.map(p=>p.at(n,railHeight));
  const neck=[...trace(a,halfGauge+3.5),...trace(b,-halfGauge-3.5).reverse()];
  polygon(g,'#182239',neck);
  for(const [rows,n] of [[a,halfGauge],[b,-halfGauge]]){
    const edge=trace(rows,n);
    line(g,edge,'#141b2e',6.5);
    line(g,edge,'#808da3',4.2);
    line(g,trace(rows,n-1.1),'#d5dcef',1.13);
  }
  const tip=sectionAt(loop,211).at(halfGauge,railHeight);
  const l=sectionAt(spur,251).at(-halfGauge+2,railHeight);
  const r=sectionAt(loop,244).at(halfGauge-2,railHeight);
  const mid=[(l[0]+r[0])*.5,(l[1]+r[1])*.5];
  polygon(g,'#3e465e',[tip,l,mid,r]);
  line(g,[l,tip,r],'#c6b596',1.55);
  line(g,[tip,mid],'#818da7',1.6);
  ellipse(g,ink,...mid,1.6,1.17);
}

function stops(g){
  // The siding ends on a broad stone sleeper with two iron scotches.
  const last=spur.at(-1);
  const pad=sectionBox(last,0,34,9,2);
  polygon(g,ink,shift(pad,0,4));polygon(g,'#475572',pad);outline(g,pad,ink,1.7);
  line(g,pad.slice(1,3),'#9eaec6',1.6);
  for(const n of [-30,-12,12,30]){
    const [x,y]=last.at(n,2);
    ellipse(g,ink,x,y,1.8,1.5);
    pixel(g,x-.6,y-1,1.6,1,brass);
  }
  for(const n of [-5,0,5]){
    const v=[last.at(n-2,2,3),last.at(n,2,-2),last.at(n+2,2,3)];
    line(g,v,ink,2.6);line(g,v,'#c39b68',1.4);
  }
  for(const sign of [-1,1]){
    const n=halfGauge*sign;
    const wedge=sectionBox(last,n,6,6,11);
    polygon(g,'#141b32',shift(wedge,0,6));
    polygon(g,'#3b3142',[wedge[1],wedge[2],...shift([wedge[2],wedge[1]],0,5)]);
    outline(g,wedge,ink,2.5);
    polygon(g,'#765038',wedge);
    line(g,[last.at(n-5,11,-5),last.at(n+5,11,-5)],brass,2.1);
    line(g,[last.at(n-3,11,2),last.at(n+3,11,2)],'#e4c186',2.2);
  }
}

function nearby(g,visible,paint){
  if(!visible(3540,6390,746))return;
  for(let i=0;i<ties.length;i++){
    for(const [j,p] of ties[i].entries()){
      if(visible(...p.at(),96))paint(g,p,j,i);
    }
  }
}

export function railBed(g,visible){
  if(!visible(3540,6390,746))return;
  for(const strip of strips){
    polygon(g,'#0a17285c',strip.shoulder);
    polygon(g,'#1b2038a1',strip.ballast);
  }
  nearby(g,visible,(ctx,p,j,i)=>{
    if(i===0||p.d>145)ballast(ctx,p,j*157+i*547);
  });
  nearby(g,visible,(ctx,p,j,i)=>{
    if(i===0||p.d>=282)sleeper(ctx,p,j,i);
  });
  nearby(g,visible,(ctx,p,j,i)=>{
    if(i===1&&p.d<145)return;
    for(const sign of [-1,1])clampPlate(ctx,p,sign*halfGauge);
  });
}

export function runningRails(g,visible){
  if(!visible(3540,6390,746))return;
  // Install the crossing after road paving and before the continuous caps.
  if(visible(3255,6640,229)||visible(4138,6281,218)){
    g.save();path(g,verge);g.clip();
    polygon(g,ink,strips[0].ballast);
    nearby(g,visible,(ctx,p,j,i)=>{if(!i)deck(ctx,p,j);});
    g.restore();
  }
  if(visible(2987,6260,223))turnout(g);
  for(const strip of strips)for(const rail of strip.rails)beam(g,rail);
  if(visible(...sectionAt(loop,210).at(),78))frog(g);
  // Splice plates are occasional joints rather than a second row of ties.
  nearby(g,visible,(ctx,p,j,i)=>{
    if(j%7!==3||i===1&&p.d<280)return;
    for(const sign of [-1,1]){
      const n=sign*halfGauge;
      line(ctx,[p.at(n-2.5,railHeight),p.at(n+2.5,railHeight)],'#303349',1.2);
      line(ctx,[p.at(n-2.4,railHeight,1),p.at(n+2.4,railHeight,1)],'#d5cab2',.8);
    }
  });
  if(visible(...spur.at(-1).at(),78))stops(g);
}
