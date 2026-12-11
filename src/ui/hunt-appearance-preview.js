import {drawHuntSword} from '../characters/hunt-cosmetics.js';
import {swordsmanFiles} from '../characters/atlas.js';
import {createConRenderer} from '../characters/con-swim.js';
import {preloadConPair} from '../characters/con-pair-art.js';
import {mountFiles} from '../characters/mounts.js';
import {drawNameplate} from '../characters/nameplate.js';
import {createSwordsmanRenderer} from '../characters/render-swordsman.js';
import {loadAtlases} from '../engine/assets.js';
import {drawFrostPrint,preloadHuntIllustration} from '../effects/hunt-appearance.js';
import {drawForgeStrike} from './forge-striking.js';

const width=480, height=222;
const cloakPreviewHeadings=[2,3,1,4,-2,-3,-1,-4];
let mountAtlases, characterAtlases;
export const huntLookNotes={
  title:'Danh hiệu hiện phía trên tên nhân vật.',
  frame:'Khung bao quanh bảng tên nhân vật.',
  cloak:'Áo choàng đổi hướng theo nhân vật và đung đưa khi di chuyển.',
  sword:'Hiệu ứng kiếm xuất hiện khi chém thường.',
  trail:'Dấu chân băng để lại trên đường đi. Ẩn khi bật giảm chuyển động.',
  mountWake:'Vệt sóng mở rộng phía sau khi cưỡi Côn di chuyển.',
  mountFin:'Vây ngọc chuyển động theo nhịp bơi khi cưỡi Côn.',
  forge:'Mẫu búa và tia lửa hiện trong hoạt ảnh đập rèn.'
};

export function appendHuntAppearancePreview(parent,look,player) {
  const preview=document.createElement('div');
  preview.className='hunt-look-preview';
  const canvas=document.createElement('canvas');
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',`Xem thử ${look.name}`);
  preview.append(canvas);
  parent.append(preview);
  return bindHuntAppearancePreview(canvas,look,player);
}

function bindHuntAppearancePreview(canvas,look,player) {
  canvas.width=width;
  canvas.height=height;
  const ctx=canvas.getContext('2d');
  if (!ctx) return ()=>{};

  const {slot}=look;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const onMount=slot==='mountWake' || slot==='mountFin';
  const actor={player:{...player,huntLooks:[look.id]},hp:1,x:0,y:0,direction:2,stride:0};
  let mount, character, animation, stopped=false, visible=false;
  const start=performance.now();
  function draw(now) {
    const time=Math.max(0,now-start)/1000, still=reduced.matches;
    ctx.clearRect(0,0,width,height);
    if (slot==='forge') {
      ctx.save();
      ctx.translate(91,0);
      ctx.scale(.62,.62);
      drawForgeStrike(ctx,still?520:((time*1000)%2700),900,true,still);
      ctx.restore();
      return;
    }
    if (onMount) {
      if (!mount) return;
      ctx.save();
      ctx.translate(265,147);
      const direction=slot==='mountFin' && !still?cloakPreviewHeadings[Math.floor(time/1.4)%8]:1;
      mount({direction,stride:1,player:actor.player},time,still);
      ctx.restore();
      return;
    }

    if (!character) return;
    const walking=slot==='trail' && !still;
    ctx.save();
    ctx.translate(240,190);
    ctx.scale(2,2);
    if (walking) for (let step=0;step<8;step++) {
      const age=(time*.92+step*.125)%1;
      drawFrostPrint(ctx,-age*61,0,1,step%2?1:-1,age);
    }
    actor.direction=walking?1:slot==='cloak' && !still?cloakPreviewHeadings[Math.floor(time/1.4)%8]:2;
    actor.stride=walking?1+time*32:0;
    character.drawHero(walking?Math.sin(time*13)**2*1.4:0);
    if (slot==='title' || slot==='frame') drawNameplate(ctx,{
      name:player.name||'Kiếm tu', skin:player.skin,
      achievement:slot==='title'?look:undefined,
      frame:slot==='frame'?look:undefined
    },0,-4,{now:time,reducedEffects:still});
    if (slot==='sword') {
      ctx.translate(4,-25);
      ctx.rotate(still?-.2:Math.sin(time*4)*.65-.2);
      drawHuntSword(ctx,look);
    }
    ctx.restore();
  }

  function update(now) {
    draw(now);
    animation=undefined;
    if (!stopped && visible && !reduced.matches) animation=requestAnimationFrame(update);
  }
  function schedule() {
    if (!stopped && canvas.isConnected && animation===undefined) animation=requestAnimationFrame(update);
  }
  const observer=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if (visible) schedule();
  });
  observer.observe(canvas);
  reduced.addEventListener('change',schedule);
  if (slot==='cloak' || slot==='title' || slot==='frame' || slot==='mountFin' || slot==='forge') {
    void preloadHuntIllustration(look.id).then(schedule,()=>{});
  }
  if (onMount) {
    mountAtlases??=loadAtlases(mountFiles).catch(()=>{ mountAtlases=undefined; });
    void Promise.all([mountAtlases,preloadConPair(player)]).then(([atlases])=>{
      if (!stopped && atlases) {
        mount=createConRenderer(ctx,atlases);
        schedule();
      }
    });
  } else if (slot!=='forge') {
    characterAtlases??=loadAtlases(swordsmanFiles).catch(()=>{ characterAtlases=undefined; });
    void characterAtlases.then(atlases=>{
      if (!stopped && atlases) {
        character=createSwordsmanRenderer(ctx,atlases,actor,{fight:{index:-1},dash:{}},{reducedEffects:reduced},
          {drawSpirit:false});
        schedule();
      }
    });
  }
  return ()=>{
    stopped=true;
    observer.disconnect();
    reduced.removeEventListener('change',schedule);
    if (animation!==undefined) cancelAnimationFrame(animation);
  };
}
