import {stoneGuard,defense,reflect,slam} from './kiem-cuong.js';
import {meteorThrust,shadowStep,moonCharge,shadowHit,shadowSkills} from './kiem-anh.js';
import {triad,pursuit,river,qiImpact} from './kiem-khi.js';
import {aegis,boundSword,cleave,formation,foundationArtSkills,foundationImpact,splitLight} from './kiem-truc-co.js';
import {daoAim} from '../skills/dao-combat.js';

const flat=(x,y,z=0)=>[x,y-z];
const tau=2*Math.PI;
const clamp=t=>Math.max(0,Math.min(1,t));
const fade=(t,start,end)=>clamp((t-start)/(end-start));
const arc=(p,r,a)=>({x:p.x+r*Math.cos(a),y:p.y+r*Math.sin(a)});
const valid=p=>Number.isFinite(p?.x) && Number.isFinite(p?.y);

const sprite=(sheet,x,y,w,h)=>[sheet,x,y,w,h];
const blade=sprite('khi',277,23,24,75);
const star=sprite('impact',544,1584,32,32), ice=sprite('impact',576,1584,32,32);
const violet=sprite('impact',608,1584,32,32), shard=sprite('impact',608,1616,32,32);
const sparks={khi:ice,anh:violet,cuong:star};
function painter(ctx,project,atlases) {
  const alpha=ctx.globalAlpha;
  // Ground points stay in simulation coordinates, including on slopes and bridges.
  // Only airborne sprites get a Z offset. Pixel snapping happens AFTER projection.
  const at=(p,z=0)=>project(p.x,p.y,z);
  function paint([sheet,sx,sy,sw,sh],pos,w,h,angle=0,opacity=1,flip=false) {
    const atlas=atlases[sheet];
    if (!atlas || !(opacity>0) || !(w>=1 && h>=1)) return;
    ctx.save();
    ctx.globalAlpha=alpha*clamp(opacity);
    ctx.translate(Math.round(pos[0]),Math.round(pos[1]));
    if (angle) ctx.rotate(angle);
    if (flip) ctx.scale(-1,1);
    ctx.drawImage(atlas,sx,sy,sw,sh,-Math.round(w/2),-Math.round(h/2),Math.round(w),Math.round(h));
    ctx.restore();
  }
  return {at,paint};
}

// An angled ground sigil and individually projected boundary sparks serve different
// purposes. The latter sample the actual hit radius, never the height of the art.
function field({paint,at,reduced},p,r,glint,alpha,phase) {
  const count=reduced ? 12 : 32;
  for (let i=0;i<count;i++) {
    const a=tau*i/count, size=i%4 ? 7 : 12;
    paint(glint,at(arc(p,r,a)),size,size,0,alpha*(.76+.24*Math.sin(phase+4*a)));
  }
}

function rain(view,e,t) {
  const {paint,at,reduced,front}=view;
  const r=65*(e.scale ?? 1), opacity=1-fade(t,190,410);
  if (!front) field(view,e,r,ice,opacity,t*.012);
  const count=reduced ? 4 : 11;
  for (let i=0;i<count;i++) {
    const p=arc(e,r*Math.sqrt(i/count)*.91,i*2.4);
    if (front!==(p.y>=e.y)) continue;
    const q=fade(t,4*i,180);
    const lift=(1-q*q)*(64+i%3*14);
    if (t<220) paint(blade,at(p,lift+13),9,29,Math.PI,opacity);
    if (t>=165) paint(ice,at(p,1),22,22,0,opacity);
  }
}

const qiSkills=new Set(['tam-tai-phi-kiem','truy-tinh-kiem','thien-ha-dao-quyen']);
function impact(view,e,t) {
  const {front,at,paint}=view;
  if (e.action==='dao-hit' && shadowSkills.has(e.skill)) return shadowHit(view,e,t);
  if (!front) return;
  if (e.action==='dao-hit' && qiSkills.has(e.skill)) return qiImpact(view,e,t,daoAim(e.skill));
  if (e.action==='dao-hit' && foundationArtSkills.has(e.skill)) return foundationImpact(view,e,t);
  if (e.action==='dao-reflect') return reflect(view,e,t);
  if (t>=240) return;
  const alpha=1-fade(t,72,240);
  const p=at(e,14);
  if (e.action==='dao-crit') {
    paint(violet,p,48,42,0,alpha);
  } else {
    const glint=e.skill==='kim-cuong-tran-kiem' ? star : violet;
    paint(glint,p,22,22,0,alpha);
  }
}

function resources(view,hero,now) {
  const {front,at,paint,status,actor,reduced}=view;
  if (!status || hero.hp<=0 || hero.bodyStance || hero.talismanStance) return;
  if (status.shield>0 && !status.defense) stoneGuard(view,hero,now,.5);
  if (status.dao==='anh' && front) {
    for (const mark of status.marks ?? []) {
      const p=actor(mark.id);
      if (!p || mark.until<=now) continue;
      for (let i=0;i<mark.count;i++) {
        const top=at(p,(p.post ? 47 : 40)+(reduced ? 0 : Math.sin(now*.006)));
        const pos=[top[0]+(i-(mark.count-1)/2)*7,top[1]];
        paint(shard,pos,11,13,0,clamp((mark.until-now)/300));
        if (mark.count===3) paint(violet,pos,10,10,0,.9);
      }
    }
  } else if (status.stacks>=5 && !reduced && sparks[status.dao]) {
    for (let i=0;i<5;i++) {
      const angle=now*.002+i*tau/5;
      if (front!==(Math.sin(angle)>0)) continue;
      paint(sparks[status.dao],at(arc(hero,14,angle),6),10,10,0,.82);
    }
  }
}

export function drawDaoEffects(ctx,project=flat,layer,hero,events,status,reduced,resolveActor,impactAtlas,atlases,now=performance.now()) {
  if (!atlases || (!events.length && !status?.marks?.length && !status?.shield && !(status?.stacks>=5))) return;
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  const view={...painter(ctx,project,{...atlases,impact:impactAtlas}),front:layer==='front',
    reduced,events,status,actor:id=>id!=null ? resolveActor?.(id) : undefined};
  resources(view,hero,now);
  for (const e of events) {
    const t=now-e.at, profile=daoAim(e.action);
    if (!(t>=0) || t>(profile ? profile.duration+700 : 500) || !valid(e.origin)) continue;
    view.source=e.a!=null ? view.actor(e.a) ?? e.origin : hero;
    switch (e.action) {
      case 'tam-tai-phi-kiem': triad(view,e,t,profile); break;
      case 'truy-tinh-kiem': if (t<=profile.duration) pursuit(view,e,t,profile); break;
      case 'thien-ha-dao-quyen': river(view,e,t,profile); break;
      case 'luu-tinh-kiem': meteorThrust(view,e,t,profile); break;
      case 'kinh-hong-nhat-thuan': moonCharge(view,e,t,profile); break;
      case 'dao-step': shadowStep(view,e,t); break;
      case 'ban-thach-kiem-the':
      case 'thuy-kinh-hoi-phong': defense(view,e,t,profile); break;
      case 'kim-cuong-tran-kiem': slam(view,e,t,profile); break;
      case 'kiem-quang-phan-hoa': splitLight(view,e,t,profile); break;
      case 'ban-menh-phi-kiem': boundSword(view,e,t,profile); break;
      case 'chu-thien-kiem-tran': formation(view,e,t,profile); break;
      case 'kiem-cuong-bat-hoai': aegis(view,e,t,profile); break;
      case 'nhat-kiem-khai-thien': cleave(view,e,t,profile); break;
      case 'dao-rain': rain(view,e,t); break;
      case 'dao-hit':
      case 'dao-reflect':
      case 'dao-crit': impact(view,e,t); break;
    }
  }
  ctx.restore();
}
