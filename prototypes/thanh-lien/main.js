import {createMotion} from './motion.js';
import {startSparring} from './sparring.js';
import {createActor} from './actor.js';
import {createStage,spawn} from './stage.js';
import {directions} from './locomotion.js';
import {tour,tourStart} from './tour.js';
import {createDuel} from './duel.js';
import {createNpcArt} from './npc-art.js';
import {drawDuelHud,drawFeedback} from './duel-hud.js';
import {spellKeys,spells} from './cultivator.js';
import {swordQiCost} from '../../src/skills/sword-study.js';
import {unlockCombatAudio} from '../../src/effects/combat-sound.js';

const $=q=>document.querySelector(q);
const canvas=$('canvas'),ctx=canvas.getContext('2d',{alpha:false});
const hero={...spawn,stride:0,jumpHeight:0,direction:1};
const actor=createActor(ctx,hero);
const camera={...hero},drawNpc=createNpcArt(ctx);
let duel,practice;
const load=$('#load');
const labels={idle:'Thủ thế',run:'Chạy',attack:'Hoành Trảm',skill:'Phá Phong Kiếm',dash:'Lướt'};
const buttons=[...document.querySelectorAll('[data-move]')];
const keys=new Set();
const arrows={KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1],KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]};
const actions={KeyJ:'attack',Space:'dash',KeyK:'skill'};
spellKeys.forEach((action,i)=>actions['Digit'+(i+1)]=action);
const project=(x,y,z=0)=>[Math.round(x),Math.round(y-z)];
const atlases={swordArtAtlas:$('#swordArtAtlas'),swordImpactAtlas:$('#swordImpactAtlas')};
const rate=$('#rate'),auto=$('#auto'),quiet=$('#quiet'),pad=$('#pad');
const tourButton=$('#tour'),compass=[];
const pressed=(button,value)=>button.setAttribute('aria-pressed',value?'true':'false');
let stage,motion,clock=0,projection,slow=false,quietMode=matchMedia('(prefers-reduced-motion: reduce)').matches;
let stickId=null,sx=0,sy=0,last,tipTimer,demo,diagonal;
const show=(msg,delay=1800)=>{
  const tip=$('#hint');tip.style.opacity='1';tip.textContent=msg;
  clearTimeout(tipTimer);tipTimer=setTimeout(()=>tip.style.opacity='0',delay);
};
function stickReset(){stickId=null;sx=sy=0;pad.firstElementChild.style.transform=''}
function stopDemo(){
  if(!demo)return;
  demo=null;motion.clearInputs();pressed(auto,false);auto.textContent='▷ Combo 8 hướng';
  pressed(tourButton,false);tourButton.textContent='▷ Xem chạy';
  $('#hits').style.display='';
  motion.target.enabled=true;
}
function move(releasing=false){
  let x=sx,y=sy;
  for(const key of keys){const a=arrows[key];x+=a[0];y+=a[1]}
  // Two keys are rarely released during exactly the same frame.
  if(releasing&&!x&&!y&&diagonal&&performance.now()-diagonal.time<60)
    motion.setMove(diagonal.x,diagonal.y);
  if(!releasing||(!x&&!y))diagonal=null;
  motion.setMove(x,y);
}
function command(a){
  if(duel?.over)return;
  control();stopDemo();move();motion.trigger(a);
}
function reset(){
  duel=null;motion=practice;
  $('main').classList.remove('dueling','masters');
  $('#masters').textContent='⚔ Đấu kiếm kỹ';
  $('#duel').textContent='▷ Đấu Lam Phong';
  $('#reset').textContent='Về vị trí';
  $('#guide span').textContent='Giữ hai phím để chạy chéo';
  oldAction=oldCount=undefined;
  stopDemo();keys.clear();diagonal=null;stickReset();actor.reset();motion.reset();
  $('#hint').style.opacity='0';
}
function startDuel(auto=true,skills=false){
  reset();
  duel=createDuel(hero,stage.canWalk,{auto,impact:stage.impact,skills,atlases});
  motion=duel.player.motion;
  $('main').classList.add('dueling');
  if(skills){
    $('main').classList.add('masters');
    $('#duel').textContent='Đấu thường';
    $('#masters').textContent='↻ Đấu kiếm kỹ';
    for(const b of $('#skillbar').children){
      const skill=spells.get(b.dataset.move);
      b.querySelector('b').textContent=swordQiCost(hero.player,skill)+' khí';
    }
  }else $('#duel').textContent='↻ Xem lại';
  $('#reset').textContent='Về sân tập';
  $('#guide span').textContent='Nhấn phím di chuyển hoặc ra đòn để tự đấu';
  $('#control').textContent=auto?'Tự điều khiển':'Đấu lại từ đầu';
  Object.assign(camera,hero,{x:1700,y:skills?1282:1312});
  actor.update(0,motion,clock,quietMode);
}
function control(){
  if(!duel?.auto||duel.over)return;
  duel.takeControl();
  $('#control').textContent='Đấu lại từ đầu';
}
function manual(){
  if(!duel||duel.over||!duel.auto)startDuel(false,duel?.skills);
  else control();
}
function modeToggle(){
  if(duel){reset();return}
  motion.target.pvp=!motion.target.pvp;
  reset();
  const pvp=motion.target.pvp;
  pressed($('#mode'),pvp);
  $('#mode').textContent=pvp?'PvP mô phỏng':'Bia thường';
  show(pvp?'Bia PvP · 3 phòng thủ · Trúng đủ 3 đòn sẽ đánh ngã':'Bia tập · 0 phòng thủ · Sát thương cơ bản',2600);
}
function rateToggle(){
  slow=!slow;pressed(rate,slow);rate.textContent=slow?'Chậm 0,5× ✓':'Chậm 0,5×';
}
function quietToggle(){
  quietMode=!quietMode;pressed(quiet,quietMode);
}
function toggleDemo(sequence=startSparring){
  if(demo?.sequence===sequence){stopDemo();move();return}
  reset();
  const running=sequence===tour;
  if(running){
    Object.assign(hero,tourStart);
    motion.setTarget(hero.x+80,hero.y);
    motion.target.enabled=false;
    $('#hits').style.display='none';
  }
  const button=running?tourButton:auto;
  demo={age:0,index:0,sequence,spar:running?null:startSparring(motion,hero)};
  pressed(button,true);button.textContent='■ Dừng xem';
}
function demoStep(dt) {
  if(!demo)return;
  if(demo.spar){
    if(demo.spar(dt)){
      stopDemo();
      show('Đã xong 8 hướng · Giữ J để tự đánh ba thức',3200);
    }
    return;
  }
  demo.age+=dt;
  while(demo&&demo.sequence[demo.index][0]<=demo.age+1e-9){
    const val=demo.sequence[demo.index++][1];
    if(val==='end'){stopDemo();show('Dùng phím di chuyển để tự luyện tập.');return}
    if(Array.isArray(val))motion.setMove(...val);
    else if(typeof val==='number')motion.setMove(val,0);
    else motion.trigger(val);
  }
}
function bindControls(){
  window.addEventListener('pointerdown',unlockCombatAudio,{once:true});
  window.addEventListener('keydown',unlockCombatAudio,{once:true});
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    const k=e.code;
    if(k.startsWith('Digit')&&!duel?.skills)return;
    if(!(k in actions||k in arrows||['KeyR','KeyP','KeyT','KeyH','KeyV','KeyN','KeyB','KeyM'].includes(k)))return;
    e.preventDefault();if(e.repeat)return;
    if(k==='KeyR')reset();
    else if(k==='KeyN')startDuel(true,duel?.skills);
    else if(k==='KeyM')startDuel(true,true);
    else if(k==='KeyB')manual();
    else if(k==='KeyV')modeToggle();
    else if(k==='KeyP')toggleDemo();
    else if(k==='KeyH')toggleDemo(tour);
    else if(k==='KeyT')rateToggle();
    else if(k in arrows){if(duel?.over)return;control();stopDemo();keys.add(k);move()}
    else {
      command(actions[k]);
      if(k==='KeyJ')motion.holdAttack(true);
    }
  });
  window.addEventListener('keyup',e=>{
    if(e.code==='KeyJ'&&!demo)motion.holdAttack(false);
    if(keys.delete(e.code)&&!demo){
      const {dx,dy}=motion.state;
      if(dx&&dy&&keys.size)diagonal={x:dx,y:dy,time:performance.now()};
      move(true);
    }
  });
  window.addEventListener('blur',()=>{keys.clear();stickReset();if(!demo&&!duel?.auto)motion.clearInputs()});
  document.addEventListener('visibilitychange',()=>last=undefined);
  for(const b of buttons){
    b.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;
      e.preventDefault();command(b.dataset.move);
      if(b.dataset.move==='attack'){
        b.setPointerCapture(e.pointerId);motion.holdAttack(true);
      }
    });
    if(b.dataset.move==='attack')b.onlostpointercapture=()=>{if(!demo)motion.holdAttack(false)};
    b.addEventListener('click',e=>{if(e.detail===0)command(b.dataset.move)});
  }
  auto.onclick=()=>toggleDemo();tourButton.onclick=()=>toggleDemo(tour);
  $('#mode').onclick=modeToggle;
  $('#duel').onclick=()=>startDuel();$('#control').onclick=manual;
  $('#masters').onclick=()=>startDuel(true,true);
  rate.onclick=rateToggle;quiet.onclick=quietToggle;$('#reset').onclick=reset;
  for(const d of [5,6,7,4,-1,0,3,2,1]){
    const element=document.createElement(d===-1?'span':'button');
    $('#rose').append(element);
    if(d===-1){element.textContent='✧';continue}
    const [name,arrow,x,y]=directions[d];
    element.textContent=arrow;element.title='Nhìn về '+name;
    element.setAttribute('aria-label',element.title);
    element.dataset.dir=d;
    element.onclick=()=>{
      stopDemo();motion.setMove(x,y);move();
    };
    compass[d]=element;
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0||!projection||duel)return;
    const r=canvas.getBoundingClientRect();
    const p=projection.inverse().transformPoint({x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height});
    if(!motion.setTarget(p.x,p.y)){show('Chọn một chỗ trống trên sân.');return}
    stopDemo();
    if(!keys.size&&stickId===null){
      motion.setMove(p.x-hero.x,p.y-hero.y);motion.setMove(0,0);
    }
    show('Đã đặt bia tập',900);
  };
  function drag(e){
    const r=pad.getBoundingClientRect(),max=r.width*.34;
    const x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
    const s=Math.max(max,Math.hypot(x,y));
    sx=x/s;sy=y/s;
    if(Math.hypot(sx,sy)<.14)sx=sy=0;
    pad.firstElementChild.style.transform='translate('+sx*max+'px,'+sy*max+'px)';move();
  }
  pad.onpointerdown=e=>{
    if(duel?.over)return;
    e.preventDefault();control();stopDemo();stickId=e.pointerId;pad.setPointerCapture(stickId);drag(e);
  };
  pad.onpointermove=e=>{if(stickId===e.pointerId)drag(e)};
  pad.onlostpointercapture=pad.onpointercancel=pad.onpointerup=e=>{if(stickId===e.pointerId){stickReset();move()}};
}
let oldAction,oldCount,oldDirection;
function hud(){
  const {action,progress,heading,technique,index,id}=motion.state;
  if(motion.arts){
    for(const b of $('#skillbar').children){
      const key=b.dataset.move,remaining=motion.arts.remaining(key),label=b.querySelector('em');
      const value=remaining>0?(Math.ceil(remaining*10)/10).toFixed(1):motion.arts.ready(key)?'':'Hết khí';
      if(label.textContent!==value)label.textContent=value;
    }
  }
  if(oldDirection!==heading){
    const [name,arrow]=directions[heading];
    $('#bearing').textContent=arrow+' '+name;
    compass.forEach((b,i)=>pressed(b,i===heading));
    oldDirection=heading;
  }
  if(oldAction!==id){
    $('#status').textContent=technique?((index+1)+'/3 · '+technique.name):labels[action];
    $('#forms').hidden=!technique;
    if(technique)[...$('#forms').children].forEach((el,i)=>el.classList.toggle('active',index===i));
    for(const b of buttons){pressed(b,b.dataset.move===action);b.style.removeProperty('--meter')}
    oldAction=id;
  }
  if(oldCount!==motion.target.hits){
    oldCount=motion.target.hits;$('#count').textContent=String(oldCount).padStart(2,'0');
  }
  const {damage,down,result}=motion.target;
  const info=down>0?'Ngã · '+Math.ceil(down*10)/10+' s':result==='Hụt'?'Hụt':damage+' sát thương';
  if($('#result').textContent!==info)$('#result').textContent=info;
  for(const [name,remaining,text] of [['dash',motion.state.dashCooldown,'Lướt'],['skill',motion.state.skillCooldown,'Phá Phong Kiếm']]){
    const b=$('[data-move='+name+'] b'),label=remaining>0?(Math.ceil(remaining*10)/10).toFixed(1)+' s':text;
    if(b.textContent!==label)b.textContent=label;
  }
  if(motion.state.duration)buttons.find(b=>b.dataset.move===action).style.setProperty('--meter',Math.round(progress*100)+'%');
}
function drawDuel(){
  // The map sorts its normal player at the camera's Y coordinate. Here
  // the camera is above the midpoint, so keep both combatants and their
  // telegraphs in the same world projection above the foreground lamps.
  ctx.save();
  ctx.setTransform(projection);
  const behind=duel.npc.hero.y<=hero.y;
  for(const f of [duel.player,duel.npc])f.motion.arts?.draw(ctx,project,'back');
  if(behind)drawNpc(duel.npc,quietMode);
  actor.drawHero(0,duel.player);
  if(!behind)drawNpc(duel.npc,quietMode);
  for(const f of [duel.player,duel.npc])f.motion.arts?.draw(ctx,project,'front');
  drawFeedback(ctx,duel,quietMode);
  ctx.restore();
}
function draw(dt){
  let left=dt;
  while(left>1e-8){
    const step=Math.min(left,1/120);
    if(duel){
      duel.npc.motion.state.reducedEffects=quietMode;
      duel.update(step);
      const foe=duel.npc.hero;
      const ease=1-Math.exp(-step/.21);
      camera.x+=((hero.x+foe.x)/2-camera.x)*ease;
      camera.y+=((hero.y+foe.y)/2-(duel.skills?30:0)-camera.y)*ease;
    }else{
      demoStep(step);motion.update(step);
    }
    clock+=step;actor.update(step,motion,clock,quietMode);
    left-=step;
  }
  ctx.setTransform(3,0,0,3,0,0);
  if(!duel)Object.assign(camera,hero);
  stage.draw(dt,clock);
  if(duel){
    drawDuel();
    drawDuelHud(ctx,duel);
    if(duel.over)$('#control').textContent='Tự đấu từ đầu';
  }
  hud();
}
function loop(ms){
  const dt=last===undefined?1/60:Math.min(.065,(ms-last)/1000);
  last=ms;
  draw(dt*(slow?.5:1));
  requestAnimationFrame(loop);
}
async function start(){
  await Promise.all([...document.images].map(i=>i.decode()));
  stage=await createStage(ctx,camera,{...actor,drawHero(lift){
    projection=ctx.getTransform();
    if(!duel)actor.drawHero(lift);
  }});
  motion=practice=createMotion(hero,stage.canWalk,stage.impact);pressed(quiet,quietMode);
  actor.update(0,motion,clock,quietMode);
  bindControls();
  if($('main').hasAttribute('data-masters')||location.hash==='#masters')startDuel(true,true);
  else if($('main').hasAttribute('data-duel')||location.hash==='#duel')startDuel();
  else show('Giữ hướng chạy và J để đánh liên tục ba thức · Nhấn P để xem 8 hướng',5000);
  draw(0);load.hidden=true;
  requestAnimationFrame(loop);
}
start().catch(error=>{load.hidden=false;load.textContent='Chưa mở được sân tập. '+error.message;console.error(error)});
