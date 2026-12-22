import {swordArts} from '../skills/sword-arts.js';
import {myriadHeight} from '../skills/sword-poses.js';

// Vạn Kiếm Quy Tông. The swords burst from the ground, open like a folding fan,
// leave in four streams, stand in the field, then merge into the great sword.
// Everything is sampled from spell age, so late or remote casts need no catch-up.
const {waveTimes, impactAt, life}=swordArts['myriad-swords'].effect;
const tau=Math.PI*2, down=Math.PI/2;
const unit=n=>Math.min(1,Math.max(0,n));
const phase=(t,start,end)=>unit((t-start)/(end-start));
const out=t=>1-(1-t)**3;
const smooth=t=>t*t*(3-2*t);
const overshoot=t=>t<=0 ? 0 : t>=1 ? 1 : 1+2.5*(t-1)**3+1.5*(t-1)**2;
const turnTo=(from,to)=>((to-from+Math.PI)%tau+tau)%tau-Math.PI;

// tuyet-ky.webp
const bladeCell=[104,4,220,410], wheel=[420,4,414,405], seal=[16,1270,388,386], streak=[846,1412,391,113];
// kiem-tran.webp
const wave=[896,1584,224,176], spark=[544,1584,32,32], greatSword=[416,1584,64,144];
const burstCell=(row,i)=>[i%8*224,(row+Math.floor(i/8))*176,224,176];
const chip=i=>[640+32*Math.min(7,i),1584,32,32];

const flight=.46, sweep=3.91;
const rows=[48,36,24], ringCounts=[24,18,14,10], ringRadii=[70,54,38,22];

const fan=rows.flatMap((count,row)=>Array.from({length:count},(_,i)=>(
  {row,i,p:i/(count-1)-.5,large:i%3===0,length:i%3===0 ? 37 : 27})));
for (let w=0;w<4;w++) {
  const group=fan.filter(b=>b.i%4===w).sort((a,b)=>a.p-b.p);
  const side=w%2 ? -1 : 1, slots=ringCounts[w]-1;
  const slot=j=>Math.round(j*slots/(group.length-1));
  group.forEach((b,j)=>{
    const u=j/(group.length-1), th=-down+side*(slot(j)+.5)*tau/ringCounts[w]+w*.2;
    // Swords in one wave follow each other and complete a ring around the field.
    Object.assign(b,{wave:w,u,side,hit:waveTimes[w]+(u-.5)*.13,
      x:ringRadii[w]*Math.cos(th),y:ringRadii[w]*Math.sin(th)*.64,lean:Math.cos(th)*.2,turn:th,
      stands:j===0 || slot(j-1)!==slot(j),lift:1.97+(3-w)*.035+u*.07});
    b.leave=b.hit-flight;
  });
}
// After every volley the swords left in a row spread out and close the gaps.
rows.forEach((_,row)=>waveTimes.forEach((_,stage)=>{
  const left=fan.filter(b=>b.row===row && b.wave>=stage).sort((a,b)=>a.p-b.p);
  left.forEach((b,i)=>(b.angles??=[]).push((left.length>1 ? i/(left.length-1)-.5 : 0)*sweep));
}));
const standing=fan.filter(b=>b.stands).sort((a,b)=>a.y-b.y);

// Halve the painted sword down to its drawn size once. Sampling the full cell
// for a hundred small swords every frame is slower and breaks up the outline.
const density=2, shrunk=new WeakMap();
function shrink(atlas,[x,y,w,h],height) {
  const goalH=Math.round(height*density), goalW=Math.round(w*goalH/h);
  let source=atlas, from=[x,y,w,h];
  while (from[3]>goalH) {
    const nw=Math.max(goalW,from[2]>>1), nh=Math.max(goalH,from[3]>>1);
    const canvas=new OffscreenCanvas(nw,nh), ctx=canvas.getContext('2d');
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(source,...from,0,0,nw,nh);
    source=canvas;
    from=[0,0,nw,nh];
  }
  return {image:source,cell:from};
}
function sprites(atlas) {
  let set=shrunk.get(atlas);
  if (!set) {
    const pick=typeof OffscreenCanvas==='undefined' ? (cell=>({image:atlas,cell})) : (cell,h)=>shrink(atlas,cell,h);
    set={large:pick(bladeCell,37),small:pick(bladeCell,27),streak:pick(streak,28)};
    shrunk.set(atlas,set);
  }
  return set;
}

function hover(b,t,cx,cy) {
  const spread=Math.abs(b.p), stagger=(b.i%8)*.012;
  const rise=out(phase(t,.03+stagger+b.row*.025,.27+stagger));
  const lock=.47+spread*.12+b.row*.015;
  let angle=b.angles[0];
  for (let stage=1;stage<=b.wave;stage++) {
    const shift=waveTimes[stage-1];
    angle+=(b.angles[stage]-angle)*smooth(phase(t,shift-.44,shift-.18));
  }
  const open=overshoot(phase(t,.19+spread*.1+b.row*.02,lock)), idle=phase(t,lock,lock+.2);
  angle=angle*(.045+.955*open)+idle*.045*Math.sin(t*3.6+b.row*2.1);
  const recoil=smooth(phase(t,b.leave-.13,b.leave));
  const radius=-72+(179-b.row*24)*rise+idle*5*Math.sin(t*8-spread*8-b.row*.8)-15*recoil;
  return {x:cx+Math.sin(angle)*radius*1.14,y:cy-Math.cos(angle)*radius*(radius<0 ? .55 : .74),
    angle:angle-down,rise,lock};
}

function bezier(a,b,c,d,u) {
  const v=1-u, k=[v*v*v,3*v*v*u,3*v*u*u,u*u*u];
  return [0,1].map(i=>a[i]*k[0]+b[i]*k[1]+c[i]*k[2]+d[i]*k[3]);
}

// `drawField` paints the shared range ring between the wheel and the swords.
export function drawMyriad(ctx,{atlas,impactAtlas,project,cast,front,reduced,drawField}) {
  const t=cast.age, e=t-impactAt;
  if (t<0 || t>=life) return;
  const {large,small,streak:line}=sprites(atlas);
  const caster=cast.anchor ?? cast.origin;
  const [x,y]=project(cast.x,cast.y), [footX,footY]=project(caster.x,caster.y);
  const [cx,cy]=project(caster.x,caster.y,myriadHeight(t)+21);
  // A sword stays where it struck even while the field slides on.
  const spots=waveTimes.map((_,i)=>cast.spots?.[i] ? project(cast.spots[i].x,cast.spots[i].y) : [x,y]);
  const baseAlpha=ctx.globalAlpha;

  function stamp(image,[sx,sy,sw,sh],px,py,w,h,{angle=0,alpha=1,light=false,keep=1}={}) {
    if (alpha<=.01 || w<.4 || h<.4) return;
    ctx.save();
    ctx.globalAlpha=baseAlpha*unit(alpha);
    if (light) ctx.globalCompositeOperation='lighter';
    ctx.translate(px,py);
    if (angle) ctx.rotate(angle);
    ctx.drawImage(image,sx,sy,sw,sh*keep,-w/2,-h/2,w,h*keep);
    ctx.restore();
  }
  const pixel=(cell,...rest)=>stamp(impactAtlas,cell,...rest);
  const glint=(px,py,size,alpha=1)=>pixel(spark,px,py,size,size,{alpha});
  const trail=(px,py,w,h,angle,alpha)=>stamp(line.image,line.cell,px,py,w,h,{angle,alpha,light:true});
  function sword(b,px,py,angle,{scale=1,alpha=1,keep=1}={}) {
    const {image,cell}=b.large ? large : small, h=b.length*scale;
    stamp(image,cell,px,py,h*cell[2]/cell[3],h,{angle:angle-down,alpha,keep});
  }
  function ripple(px,py,start,duration,from,grow) {
    const k=phase(t,start,start+duration);
    if (k<=0 || k>=1) return;
    const w=from+grow*out(k);
    pixel(wave,px,py,w,w*176/224,{alpha:1-k});
  }

  if (!front) drawBack(); else drawFront();

  function drawBack() {
    if (cast.local && !reduced) {
      // Local exposure change only. HUD and actor layers stay readable.
      ctx.save();
      ctx.setTransform(1,0,0,1,0,0);
      ctx.fillStyle='rgba(14,6,37,0.24)';
      ctx.globalAlpha=baseAlpha*phase(t,0,.44)*(1-phase(e,-.08,.21));
      ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
      ctx.restore();
    }
    const fade=1-phase(t,1.83,2.3);
    const beat=Math.max(...waveTimes.map(at=>t>=at-flight ? 1-phase(t,at-flight,at-.12) : 0));
    const d=123*out(phase(t,.02,.55))*(1+.07*beat);
    stamp(atlas,seal,cx,cy,d*1.64,d*1.64,{angle:-t*.36,alpha:.73*fade});
    stamp(atlas,wheel,cx,cy,d,d,{angle:t*.54+beat*.12-2.6*(1-out(phase(t,.02,.7))),alpha:.97*fade});
    stamp(atlas,seal,cx,cy,d*.72,d*.72,{angle:-t*.84,alpha:(.8+.2*beat)*fade});
    ripple(footX,footY,.02,.32,30,150);
    ripple(footX,footY,.1,.3,30,110);
    ripple(cx,cy,.5,.34,30,330);
    drawField(x,y,t,e);
    for (const at of waveTimes) ripple(x,y,at,.34,36,216);
    drawBurst(0,0);
    ripple(x,y,impactAt,.42,60,330);
    ripple(x,y,impactAt+.09,.42,60,250);
    for (const b of standing) drawStanding(b);
    drawFan();
    drawCallSparks();
  }

  function drawStanding(b) {
    if (t<b.hit || t>=b.lift) return;
    const age=t-b.hit, px=spots[b.wave][0]+b.x, py=spots[b.wave][1]+b.y;
    const shiver=Math.sin(age*62)*Math.exp(-age*15)*.16, loosen=phase(t,b.lift-.12,b.lift);
    sword(b,px-Math.sin(b.lean)*b.length*.34,py-b.length*.34-loosen*3,
      down+b.lean+shiver+loosen*.05*Math.sin(t*90),{keep:.86});
    if (age<.24) {
      pixel(chip(Math.floor(age*50)),px,py-2,34,34,{alpha:1-phase(age,.14,.24)});
      trail(px,py,30*(1-age/.24),7,0,.9*(1-age/.24));
    } else if (!reduced && Math.floor(t*9+b.turn*5)%11===0) glint(px,py-b.length*.7,9,.9);
  }

  function drawFan() {
    for (const b of fan) {
      if (t>=b.leave || (reduced && !b.large)) continue;
      const h=hover(b,t,cx,cy);
      if (h.rise<=0) continue;
      if (!reduced && t<h.lock+.02) {
        if (b.large) for (const [lag,alpha] of [[.055,.2],[.028,.4]]) {
          const ghost=hover(b,t-lag,cx,cy);
          if (ghost.rise>0) sword(b,ghost.x,ghost.y,ghost.angle,{alpha});
        }
        if (h.rise<1 && b.i%2===0) trail(h.x,h.y+26,84-64*h.rise,7,down,.9-.45*(1-h.rise));
      }
      sword(b,h.x,h.y,h.angle,{alpha:h.rise*2.2});
      if (reduced || !(b.large || b.row===0)) continue;
      if (b.large) trail(h.x,h.y,43*h.rise,5,h.angle,.5);
      // The tip flashes as a sword locks in. Later a gleam runs along the fan.
      const reach=b.length*.46, tipX=h.x+Math.cos(h.angle)*reach, tipY=h.y+Math.sin(h.angle)*reach;
      const locked=phase(t,h.lock-.05,h.lock+.13);
      if (locked>0 && locked<1) glint(tipX,tipY,20*(1-locked)+5);
      else if (locked===1) {
        const gleam=1-14*Math.abs((t*1.25+b.row*.12)%1-.5-b.p);
        if (gleam>0) {
          glint(tipX,tipY,8+12*gleam,gleam);
          trail(h.x,h.y,40,8,h.angle,gleam);
        }
      }
    }
  }

  // Sparks lifted off the ground around the caster's feet, split by depth.
  function drawCallSparks() {
    if (reduced || t>=.75) return;
    for (let i=0;i<22;i++) {
      const a=i*2.4, start=.02+(i%8)*.045, k=phase(t,start,start+.36);
      if (k<=0 || k>=1 || (Math.sin(a)>0)!==front) continue;
      const r=46-26*k;
      glint(footX+Math.cos(a)*r,footY+Math.sin(a)*r*.6-k*k*96,(i%3 ? 9 : 15)*(1-k)+3,2*(1-k));
    }
  }

  function drawFront() {
    for (const b of fan) if (t>=b.leave && t<b.hit && (!reduced || b.large)) drawFlight(b);
    drawCallSparks();
    drawReturn();
    drawGreatSword();
    drawBurst(2,38);
    if (e>.02 && !reduced) for (let i=0;i<30;i++) {
      const k=phase(e,.02+(i%5)*.02,.45+(i%7)*.06);
      if (k>=1) continue;
      const a=i*2.4, r=(40+(i*37)%75)*out(k);
      glint(x+Math.cos(a)*r,y+Math.sin(a)*r*.6-Math.sin(k*Math.PI)*(30+(i*23)%60),(i%3 ? 9 : 15)*(1-k)+2,1-k);
    }
  }

  function drawFlight(b) {
    const h=hover(b,b.leave,cx,cy), start=[h.x,h.y], dx=x-cx;
    // One gate in the air per wave keeps the swords in a single stream.
    const gate=[cx+dx*.58+(b.u-.5)*34+(Math.sign(dx)||1)*22,
      Math.min(cy,y)-(b.wave%2 ? 62 : 88)+(b.u-.5)*18];
    const pull=[h.x+Math.cos(h.angle)*34,h.y+Math.sin(h.angle)*34-10];
    const end=[x+b.x-Math.sin(b.lean)*9,y+b.y-11];
    const at=u=>bezier(start,pull,gate,end,unit(u));
    const k=phase(t,b.leave,b.hit), u=k**1.5;
    const [px,py]=at(u), [ax,ay]=at(u-.02), [bx,by]=at(u+.02);
    if (!reduced) {
      if (t<b.leave+.1) glint(h.x,h.y,28-240*(t-b.leave),1-10*(t-b.leave));
      for (let i=4;i>=1;i--) {
        const tail=u-i*.045*(.4+u);
        if (tail<=0) continue;
        const [x1,y1]=at(tail), [x0,y0]=at(tail-.05);
        trail((x0+x1)/2,(y0+y1)/2,Math.max(16,2.1*Math.hypot(x1-x0,y1-y0)),8-i*1.2,Math.atan2(y1-y0,x1-x0),.85-.16*i);
      }
    }
    const heading=h.angle+turnTo(h.angle,Math.atan2(by-ay,bx-ax))*smooth(phase(k,0,.25));
    sword(b,px,py,heading,{scale:1+.12*Math.sin(k*Math.PI)});
  }

  // The great sword uses its original pixel cell at 1:1.
  function greatTip() {
    const fall=phase(t,2.33,impactAt)**2.4, windup=smooth(phase(t,2.2,2.33))*(1-fall);
    return {fall,tip:y-(62+9*windup)*(1-fall)+(e>0 ? 6 : 0)};
  }

  // Standing swords pull free and spiral into the great sword.
  function drawReturn() {
    const goalY=greatTip().tip-72;
    for (const b of standing) {
      const k=phase(t,b.lift,b.lift+.24);
      if (t<b.lift || k>=1 || (reduced && !b.large)) continue;
      const sx=spots[b.wave][0]+b.x, sy=spots[b.wave][1]+b.y-12, m=k*k;
      const px=sx+(x-sx)*m+b.side*(1-m)*26*Math.sin(k*Math.PI);
      const py=sy-20*Math.sin(Math.min(1,k*2.2)*down)+(goalY-sy+20)*m;
      const goal=Math.atan2(goalY-py,x-px), angle=down+b.lean;
      if (!reduced) trail(px-Math.cos(goal)*14*k,py-Math.sin(goal)*14*k,18+44*k,8,goal,.8*k);
      sword(b,px,py,angle+turnTo(angle,goal)*smooth(phase(k,.1,.55)),{scale:1-.45*m,alpha:1-phase(k,.85,1)});
    }
  }

  function drawGreatSword() {
    const formed=phase(t,2.06,2.27);
    if (!formed || e>=.8) return;
    const {fall,tip}=greatTip(), [sx,sy,w,h]=greatSword;
    const shown=e<0 ? smooth(formed) : 1, hidden=Math.round(h*(1-shown)), bottom=e>0 ? 132 : h;
    const shake=e>0 ? Math.sin(e*85)*Math.exp(-e*13)*2.2 : 0, dissolve=phase(e,.36,.78);
    const snap=v=>Math.round(v*density)/density;
    const slab=(tipY,alpha,light)=>{
      if (alpha<=.01 || bottom<=hidden) return;
      ctx.save();
      ctx.globalAlpha=baseAlpha*unit(alpha);
      if (light) ctx.globalCompositeOperation='lighter';
      ctx.drawImage(impactAtlas,sx,sy+hidden,w,bottom-hidden,snap(x-w/2+shake),snap(tipY-h+7+hidden),w,bottom-hidden);
      ctx.restore();
    };
    if (e<0) {
      const edge=tip-h*shown+7;
      if (shown<1) for (let i=0;i<5;i++) glint(x+Math.sin(t*40+i*2.1)*14,edge+(i%3)*4,18);
      if (fall>0 && !reduced) {
        for (let i=1;i<4;i++) slab(tip-i*17*fall,.3-.07*i,true);
        for (let i=0;i<9;i++) trail(x+(i*37)%80-40,tip-102-(i*53)%60,30+60*fall,4,down,.75*fall);
      }
      const flare=70*Math.sin(formed*Math.PI)+22;
      trail(x,edge+2,flare,flare*.3,0,1-fall);
    }
    slab(tip,1-dissolve,false);
    slab(tip,e>0 ? .8*(1-phase(e,0,.18)) : .6*(1-phase(t,2.27,2.4)),true);
    if (dissolve>0 && dissolve<1 && !reduced) for (let i=0;i<26;i++) {
      const k=unit(dissolve*1.5-(i%7)*.07);
      glint(x+((i*29)%44-22)*(1+k),tip-(i*47)%125-k*34,14*(1-k)+3,(1-k)*Math.min(1,dissolve*6));
    }
  }

  function drawBurst(row,lift) {
    if (e<0 || e>=.83) return;
    // Brief contact flash, then fast expansion with a longer debris tail.
    const frame=e<.3 ? Math.floor(e*30) : 9+Math.floor(7*(e-.3)/.53);
    pixel(burstCell(row,frame),x,y-lift,224,176,{alpha:(1-phase(e,.46,.83))*(reduced ? .77 : 1)});
  }
}
