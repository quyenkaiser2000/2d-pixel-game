import {drawBeast} from '../characters/beast-frames.js';
import {paths} from '../characters/spirit-growth.js';
import {seal} from './spirit-art.js';
import {riderFiles} from '../characters/costume-art.js';
import {drawTiger} from '../characters/tiger-art.js';
import {drawCrane} from '../characters/crane-flight-art.js';
import {drawDeer} from '../characters/deer-art.js';
import {craneFlightMs} from '../characters/crane.js';
import {preloadConPair} from '../characters/con-pair-art.js';
import {createConRenderer} from '../characters/con-swim.js';
import {craneAtlasNames,deerAtlasNames,tigerAtlasNames,isTiger,isCrane,isDeer,kunFiles,mountFiles,tigerFiles} from '../characters/mounts.js';
import {loadAtlases} from '../engine/assets.js';

const directions=[[1,'Phải'],[3,'Xuống phải'],[2,'Xuống'],[-4,'Xuống trái'],
  [-1,'Trái'],[-3,'Lên trái'],[-2,'Lên'],[4,'Lên phải']];
const flightModes=[['fly','Bay thấp'],['rest','Đứng'],['land','Hạ cánh']];
const landModes=[['run','Chạy'],['rest','Đứng'],['brake','Chạy rồi dừng'],['sprint','Tăng tốc']];
const conModes=[['swim','Bơi'],['rest','Dừng']];

export function bindMountPreview(panel) {
  const stage=panel.querySelector('.mount-stage');
  const surface=panel.querySelector('[data-mount-animation]');
  const portrait=panel.querySelector('[data-mount-image]');
  const empty=panel.querySelector('[data-mount-empty]');
  const pending=panel.querySelector('[data-mount-loading]');
  const toolbar=panel.querySelector('[data-mount-preview-tools]');
  const modes=panel.querySelector('[data-mount-motion]');
  const changeDirection=panel.querySelector('[data-mount-turn]');
  const rider=panel.querySelector('[data-mount-rider]');
  const variants=document.createElement('label');
  variants.className='mount-motion-label mount-variants';
  const select=document.createElement('select');
  select.setAttribute('aria-label','Xem trước nhánh tiến hóa');
  variants.append('Xem thử ',select);
  toolbar.append(variants);
  let previewKey;
  select.addEventListener('change',()=>{
    path=Number(select.value);
    actor.ridePath=path;
    reset();
  });
  const ctx=surface.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let path=0,burstUntil=0;
  function celebrate(){burstUntil=performance.now()+1500; play();}
  let rank, mount, actor, atlases, con, request, visible=false, direction=0, since, generation=0, loading=false;
  let width=0,height=0;

  function label() {
    if (!mount) return;
    const heading=directions[direction][1];
    changeDirection.title=heading;
    changeDirection.setAttribute('aria-label','Đổi hướng xem · '+heading);
    surface.setAttribute('aria-label',[
      mount.name, path?select.selectedOptions[0]?.textContent:'', modes.selectedOptions[0]?.textContent, heading, rider.checked?'có người cưỡi':''
    ].filter(Boolean).join(' · '));
  }

  function play() {
    if (!request && visible && atlases && actor && !document.hidden) request=requestAnimationFrame(draw);
  }

  function reset() {
    if (!actor) return;
    if (!kunFiles[actor.mounted]) actor={...actor};
    since=undefined;
    label();
    play();
  }

  function draw(now) {
    request=undefined;
    if (!visible || !actor || !atlases || document.hidden || !width || !height) return;
    const density=Math.min(devicePixelRatio||1,2);
    const w=Math.round(width*density),h=Math.round(height*density);
    if (surface.width!==w || surface.height!==h) {
      surface.width=w;
      surface.height=h;
    }
    const crane=isCrane(mount.id),deer=isDeer(mount.id),tiger=isTiger(mount.id),mode=modes.value;
    const time=now/1000;
    since??=time;
    const age=time-since;
    actor.direction=directions[direction][0];
    actor.kunMode=mode;
    actor.craneFlight=undefined;
    actor.stride=0;
    actor.tigerBoost=actor.deerBoost=mode==='sprint'?1.2:1;
    if (['fly','swim','run','sprint'].includes(mode)) actor.stride=1;
    if (mode==='brake') actor.stride=age%2.8<1.55?1:0;
    if (mode==='land') actor.stride=age%2.9<1.8?1:0;
    if (mode==='wind') {
      const cycle=age%2.45;
      if (cycle<craneFlightMs/1000) actor.craneFlight=cycle/(craneFlightMs/1000);
    }
    if (reduced.matches) {
      if (mode==='land') actor.stride=0;
      if (mode==='wind') actor.craneFlight=.53;
    }
    // Leave room for the tallest upstroke, the rider and Đạp Gió's vertical lift.
    const scale=(path && deer ? .91 : 1)*(crane
      ? Math.min(w/(rank>=3 && mode!=='rest'?250:196),h/(mode==='wind'?260:174))
      : tiger ? Math.min(w/316,h/212)
      : deer ? Math.min(w/(rank>=4?210:164),h/(rank>=4?145:123))
      : mount.id==='hai-kinh' ? Math.min(w/278,h/190) : Math.min(w/254,h/174));
    ctx.resetTransform();
    ctx.clearRect(0,0,w,h);
    // Leave the front of the ground seal visible below the hooves.
    ctx.setTransform(scale,0,0,scale,w/2,h*(tiger ? .82 : kunFiles[mount.id] ? .74 : deer && rank>=3 ? .83 : .88));
    if (path) drawBeast(ctx,atlases,actor,tiger?'tiger':deer?'deer':crane?'crane':'kun',rank,time,reduced.matches,rider.checked);
    else if (crane) drawCrane(ctx,atlases,actor,time,reduced.matches,rider.checked);
    else if (tiger) drawTiger(ctx,atlases,actor,time,reduced.matches,rider.checked);
    else if (deer) drawDeer(ctx,atlases,actor,time,reduced.matches,rider.checked);
    else con(actor,time,reduced.matches,rider.checked);
    seal(ctx,tiger?'tiger':crane?'crane':deer?'deer':'con',path,reduced.matches?0:time,Math.max(0,(burstUntil-now)/1500));
    if (surface.hidden) surface.hidden=false;
    if (!pending.hidden) pending.hidden=true;
    if (!reduced.matches || mode==='fly' && age<.34) play();
  }

  modes.addEventListener('change',reset);
  rider.addEventListener('change',reset);
  changeDirection.addEventListener('click',()=>{
    direction=(direction+1)%directions.length;
    reset();
  });
  reduced.addEventListener('change',reset);
  document.addEventListener('visibilitychange',play);
  new ResizeObserver(([entry])=>{
    ({width,height}=entry.contentRect);
    play();
  }).observe(stage);
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if (visible) play();
    else if (request) {
      cancelAnimationFrame(request);
      request=undefined;
    }
  }).observe(stage);

  async function show(next, player, bird) {
    const key=[next?.id,bird?.id,bird?.tier,bird?.spirit?.path].join('/');
    if (key!==previewKey) {
      previewKey=key;
      variants.hidden=!(next && bird?.tier>=4);
      path=variants.hidden?0:bird.spirit?.path??0;
      if (!variants.hidden) {
        const kind=isCrane(next.id)?'crane':isTiger(next.id)?'tiger':isDeer(next.id)?'deer':'kun';
        select.replaceChildren(...['Nguyên bản',...paths[kind]].map((name,i)=>
          new Option(name+(i===path?' · Đang dùng':''),String(i))));
        select.value=String(path);
      }
    }
    if (reduced.matches) play();
    if (mount?.id===next?.id && (!next || actor?.player===player && rank===(bird?.tier??0) && (atlases || loading))) {
      if (actor) actor.ridePath=path;
      label();
      if (actor) actor.craneRibbon=Boolean(bird?.ribbon);
      return;
    }
    const ticket=++generation;
    mount=next;
    rank=bird?.tier??0;
    actor=next?{player,ridePath:path,mounted:next.id,craneRibbon:Boolean(bird?.ribbon)}:undefined;
    atlases=undefined;
    since=undefined;
    const crane=Boolean(next && isCrane(next.id));
    const deer=Boolean(next&&isDeer(next.id));
    const tiger=Boolean(next&&isTiger(next.id));
    const habitat=!next?'empty':crane?'crane':tiger?'tiger':deer?'deer':'con';
    // Keep the last painted frame between tiers until the new one is drawn.
    if (!next || stage.dataset.habitat!==habitat) surface.hidden=true;
    stage.dataset.habitat=habitat;
    toolbar.hidden=!next;
    empty.hidden=Boolean(next);
    if (!portrait.hidden) portrait.hidden=true;
    pending.hidden=!next || !surface.hidden;
    loading=Boolean(next);
    if (!next) return;
    const options=crane ? [...flightModes,...(rank>=2?[['wind','Đạp Gió']]:[])] : deer || tiger ? landModes :
      kunFiles[next.id] || rank>=4 ? [...conModes,['sprint','Tăng tốc']] : conModes;
    modes.replaceChildren(...options.map(([value,name])=>new Option(name,value)));
    if (deer || tiger) {
      direction=1;
      modes.value='rest';
    }
    label();

    const names=crane
      ? [craneAtlasNames[rank-1],'craneRiders','craneDiagonalRiders']
      : tiger ? [tigerAtlasNames[rank-1],'tigerEffects','tigerRiders']
      : deer ? [deerAtlasNames[rank-1],'deerEffects','deerIdleRiders','craneRiders','craneDiagonalRiders'] :
        kunFiles[next.id] ? [next.id,'deerIdleRiders','craneRiders'] : ['conSwim','deerIdleRiders','craneRiders','conCrest'];
    if(rank>=4) for(const name of ['craneRiders','craneDiagonalRiders','deerIdleRiders']) if(!names.includes(name)) names.push(name);
    if (crane && rank>=3) names.push('craneEffects');
    if (next.id==='tien-loc') names.push('tienDeerDown');
    if (deer && rank>=3) names.push('deerFormations');
    try {
      const riderArt=riderFiles(player);
      const images=await loadAtlases({...riderArt,...Object.fromEntries(names.map(name=>[name,kunFiles[name]??tigerFiles[name]??mountFiles[name]]))});
      if (ticket!==generation) return;
      if (!crane && !deer && !tiger) {
        con=createConRenderer(ctx,images);
        if ((!rank || rank===5) && !Object.keys(riderArt).length) void preloadConPair(player)?.then(play);
      }
      atlases=images;
      play();
    } catch {
      if (ticket!==generation) return;
      surface.hidden=toolbar.hidden=pending.hidden=true;
      portrait.src=next.portrait;
      portrait.alt=next.name+' · Ảnh xem trước';
      portrait.hidden=false;
    } finally {
      if (ticket===generation) loading=false;
    }
  }
  return {show,celebrate};
}
