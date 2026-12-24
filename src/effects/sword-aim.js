import {pixel,detailLine} from '../engine/pixels.js';
import {traceSkillArea} from '../skills/ground-aim.js';
import {flyingSwordEffect} from '../skills/flying-sword.js';
import {traceFan} from './sword-sweep-fx.js';
import {getHeavenSwordProfile} from '../skills/heaven-sword.js';
import {heavenBladeEffect} from '../skills/heaven-blade.js';
import {phaPhongKiemEffect} from '../skills/pha-phong-kiem.js';
import {daoAim,daoRangeScale} from '../skills/dao-combat.js';
import {swordArts} from '../skills/sword-arts.js';
import {drawRiftCharge} from './sword-arts-fx.js';

const jade={edge:'#67ffda',ink:'#052933dd',wash:'#13dbc134',accent:'#ffe6a0'};
const artColors={
  'myriad-swords':{edge:'#ffe491',ink:'#41252ade',wash:'#ffaa2334',accent:'#fff8ce'},
  'rift-slash':{edge:'#97fcff',ink:'#062c46ed',wash:'#43dfff35',accent:'#fff'},
  'sword-sweep':{edge:'#ffe491',ink:'#41252ade',wash:'#ffaa2334',accent:'#fff8ce'},
  'nhat-kiem-khai-thien':{edge:'#ffe491',ink:'#41252ade',wash:'#ffaa2334',accent:'#fff8ce'},
  'chu-thien-kiem-tran':{edge:'#a9bcff',ink:'#191e55ed',wash:'#5a6fe836',accent:'#fff6de'},
  'star-vortex':{edge:'#cdb4ff',ink:'#201752ed',wash:'#7652e836',accent:'#fff6de'}
};
const red={edge:'#ff8065',ink:'#481526dd',wash:'#f53e342d',accent:'#ffe2d0'};
const rangeGuide={ink:'#07334188',edge:'#d2ffefd6'};

// Stroke the same contour twice so the mark stays legible over snow and dark stone.
function outline(ctx,colors,fill=false,edge=colors.edge) {
  if (fill) {
    ctx.fillStyle=colors.wash;
    ctx.fill();
  }
  ctx.lineWidth=3;
  ctx.strokeStyle=colors.ink;
  ctx.stroke();
  ctx.lineWidth=1;
  ctx.strokeStyle=edge;
  ctx.stroke();
}

function circle(ctx,project,origin,radius,tilt=1) {
  traceSkillArea(ctx,project,origin,{shape:'circle',radius,tilt});
}

function glint(ctx,[x,y],colors) {
  for (let i=-4;i<=4;i++) {
    const half=4-Math.abs(i);
    pixel(ctx,x-half,y+i,2*half+1,1,colors.ink);
    if (half) pixel(ctx,x-half+1,y+i,2*half-1,1,colors.accent);
  }
  pixel(ctx,x-1,y-1,3,3,colors.ink);
  pixel(ctx,x,y,1,1,'#fff');
}

function miss(ctx,[x,y]) {
  for (const sign of [-1,1]) {
    detailLine(ctx,x-5,y-4*sign-1,x+3,y+4*sign-1,red.ink,3);
  }
  for (const sign of [-1,1]) detailLine(ctx,x-4,y-4*sign,x+4,y+4*sign,red.edge);
}

// Mirror half of the seal in the pixel grid. The point of the falling sword is the drop point.
const fallingSword=[
  '    oo','   ogg','    oj','    oj','   oog','  ogwj','oogggw','ogooog','o  ojw',
  '   ojw','   ojw','   ojw','   ojw','   ojw','   ojw','    ow','    ow','     o'
];
function seal(ctx,[x,y],rows,colors=jade) {
  const tones={o:colors.ink,g:colors.accent,j:colors===jade ? '#138f7c' : colors.edge,w:'#fff'};
  const half=rows[0].length-1;
  const top=y-rows.length+1;
  for (const [row,pattern] of rows.entries()) {
    for (let i=0;i<pattern.length;i++) {
      const color=tones[pattern[i]];
      if (!color) continue;
      pixel(ctx,x-half+i,top+row,1,1,color);
      if (i<half) pixel(ctx,x+half-i,top+row,1,1,color);
    }
  }
}

function groundSeal(ctx,project,focus,action,colors) {
  const [x,y]=project(focus.x,focus.y);
  if (action==='star-vortex') {
    // The four curved arrows indicate a pull toward the chosen centre.
    ctx.beginPath();
    for (let i=0;i<4;i++) {
      const at=(radius,angle)=>{
        const a=i*Math.PI/2+angle;
        return project(focus.x+Math.cos(a)*radius,focus.y+Math.sin(a)*radius);
      };
      ctx.moveTo(...at(24,0));
      ctx.lineTo(...at(19,.35));
      ctx.lineTo(...at(11,.53));
      ctx.lineTo(...at(16,.18));
      ctx.moveTo(...at(11,.53));
      ctx.lineTo(...at(17,.69));
    }
    outline(ctx,colors);
    glint(ctx,[x,y],colors);
    return;
  }
  if (action==='myriad-swords') {
    for (const offset of [-10,10]) seal(ctx,[x+offset,y-5],fallingSword,colors);
  }
  seal(ctx,[x,y],fallingSword,colors);
}

function drawLane(ctx,project,hero,{axis,end,action},colors) {
  const rush=action==='sword-lunge' || action==='rift-slash' || action==='phong-loi-bo-kiem';
  const length=Math.hypot(end.x-hero.x,end.y-hero.y);
  const dao=daoAim(action);
  const half=action==='rift-slash' ? swordArts[action].effect.lane
    : dao ? dao.lane*daoRangeScale({equipped:id=>hero.player.skillBook.sword?.equipped(id)})
    : rush ? phaPhongKiemEffect.lane : heavenBladeEffect.halfWidth;
  const at=(d,s=0)=>project(hero.x+d*axis.x-s*axis.y,hero.y+d*axis.y+s*axis.x);
  const start=rush || dao ? 0 : -6; // Same rear tolerance as heavenBladeMultiplier.
  const tip=action==='sword-lunge' ? Math.max(0,length-12) : length;
  // Sample long edges so the guide follows raised bridges in Rừng Tuyết.
  const edge=(from,to,offset=0)=>{
    const n=Math.ceil(Math.abs(to-from)/10);
    for (let i=1;i<=n;i++) ctx.lineTo(...at(from+(to-from)*i/n,offset));
  };
  ctx.beginPath();
  ctx.moveTo(...at(start,-half));
  edge(start,tip,-half);
  if (rush) ctx.lineTo(...at(length));
  ctx.lineTo(...at(tip,half));
  edge(tip,start,half);
  ctx.closePath();
  outline(ctx,colors,true);
  if (action==='heaven-blade') {
    // The first half of Thiên Kiếm Trảm deals bonus damage.
    const mid=heavenBladeEffect.length/2;
    ctx.beginPath();
    ctx.moveTo(...at(start,-half));
    edge(start,mid,-half);
    ctx.lineTo(...at(mid,half));
    edge(mid,start,half);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(...at(mid,-half));
    ctx.lineTo(...at(mid,half));
    ctx.setLineDash([2,3]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.beginPath();
  ctx.moveTo(...at(0));
  edge(0,length);
  if (rush) {
    for (const d of [length-14,length-24]) {
      if (d<8) continue;
      ctx.moveTo(...at(d-6,-5));
      ctx.lineTo(...at(d));
      ctx.lineTo(...at(d-6,5));
    }
  }
  outline(ctx,colors,false,colors.accent);
  if (rush && end.blocked) {
    ctx.beginPath();
    ctx.moveTo(...at(length,-half));
    ctx.lineTo(...at(length,half));
    outline(ctx,red);
  }
  glint(ctx,project(end.x,end.y),colors);
}

function targetReticle(ctx,project,focus,radius,colors) {
  for (const x of [-1,1]) for (const y of [-1,1]) {
    const side=radius+4;
    ctx.beginPath();
    ctx.moveTo(...project(focus.x+x*side,focus.y+y*(side-7)));
    ctx.lineTo(...project(focus.x+x*side,focus.y+y*side));
    ctx.lineTo(...project(focus.x+x*(side-7),focus.y+y*side));
    outline(ctx,colors);
  }
}

export function drawSwordAim(ctx,project,hero,aim,atlas) {
  const {valid,action,kind,axis,end,center,target}=aim;
  const colors=valid ? artColors[action] ?? jade : red;
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  ctx.lineJoin='round';
  if (kind==='direction') {
    if (axis && end && action==='sword-sweep') {
      traceFan(ctx,project,hero,axis);
      outline(ctx,colors,true);
    } else if (axis && end) drawLane(ctx,project,hero,aim,colors);
    if (valid && action==='rift-slash' && atlas) drawRiftCharge(ctx,project,hero,aim,atlas);
    if (!valid && center) miss(ctx,project(center.x,center.y));
  } else {
    const profile=!center ? aim : kind==='target' ? daoAim(action) ?? flyingSwordEffect
      : action==='heaven-sword' ? getHeavenSwordProfile() : daoAim(action) ?? swordArts[action]?.effect ;
    circle(ctx,project,hero,profile.range);
    ctx.setLineDash([4,6]);
    outline(ctx,rangeGuide);
    ctx.setLineDash([]);
    if (!center) {
      ctx.restore();
      return;
    }
    // The Bắc Minh boss is wider than the viewport. Mark the selected
    // part of its body instead of sending the reticle offscreen.
    const focus=kind==='target' && target && (target.radius ?? 0)<=64 ? target : center;
    const point=project(focus.x,focus.y);
    const radius=kind==='target' ? Math.max(flyingSwordEffect.hitRadius,focus.radius ?? 0) : profile.radius;
    circle(ctx,project,focus,radius,profile.tilt);
    outline(ctx,colors,true);
    if (profile.innerRadius) {
      circle(ctx,project,focus,profile.innerRadius,profile.tilt);
      outline(ctx,colors,true);
    }
    if (kind==='ground') {
      circle(ctx,project,focus,radius-5,profile.tilt);
      const quarter=Math.PI*(radius-5)/2;
      ctx.setLineDash([quarter*.18,quarter*.64,quarter*.18,0]);
      outline(ctx,colors,false,colors.accent);
      ctx.setLineDash([]);
    }
    for (const sign of [-1,1]) {
      glint(ctx,project(focus.x+radius*sign,focus.y),colors);
      glint(ctx,project(focus.x,focus.y+radius*sign),colors);
    }
    if (kind==='target') targetReticle(ctx,project,focus,radius,colors);
    if (!valid) miss(ctx,point);
    else if (kind==='ground') groundSeal(ctx,project,focus,action,colors);
    else glint(ctx,point,colors);
  }
  ctx.restore();
}
