import {towerBosses} from '../tower/enemies.js';

const pad=value=>String(value).padStart(2,'0');
export function towerClock(seconds) {
  const integer=Math.max(0,Math.ceil(seconds));
  return pad(Math.floor(integer/60))+':'+pad(integer%60);
}

export function towerTime(ms) {
  return towerClock(Math.floor(ms/1000))+','+String(Math.floor(ms%1000)).padStart(3,'0');
}

function text(node,value) {
  if(node.textContent!==value) node.textContent=value;
}

// Liên Nha has a second, delayed bite after the first cast clears enemy.skill.
// Follow the actual hit windows, including the faster weekly challenge.
const wolfSkills=towerBosses.find(boss=>boss.kind==='wolf').skills;
function showWolfCast(node,boss,attacks) {
  const next=attacks?.find(a=>a.owner===boss.id && a.age>=0 && a.age<a.windup && !a.resolved);
  const skill=next && wolfSkills.find(s=>s.id===next.skill);
  text(node,skill?.name??'');
  if(skill) node.style.setProperty('--cast',String(next.age/next.windup));
}

function bossMeter() {
  const meter=document.createElement('div');
  meter.className='tt-meter';
  meter.innerHTML='<div><strong></strong><span></span></div><progress></progress>';
  const progress=meter.querySelector('progress');
  const name=meter.querySelector('strong'),value=meter.querySelector('span');
  return {
    meter,
    update(enemy) {
      meter.hidden=!enemy;
      if(!enemy) return;
      const hp=Math.max(0,Math.ceil(enemy.hp));
      if(progress.max!==enemy.maxHp) progress.max=enemy.maxHp;
      if(progress.value!==hp) progress.value=hp;
      if(name.textContent!==enemy.name) {
        text(name,enemy.name);
        progress.setAttribute('aria-label',enemy.name);
      }
      text(value,enemy.hidden?'Ẩn thân':hp+' / '+enemy.maxHp);
    }
  };
}

export function createTowerHud(shell,onExit) {
  const hud=document.createElement('section');
  hud.className='tower-hud';
  hud.hidden=true;
  hud.setAttribute('aria-label','Thông Thiên Tháp');
  hud.innerHTML=`
    <div class="tt-combat">
      <div class="tt-wolf-portrait" aria-hidden="true"></div>
      <div class="tt-clock"><strong></strong><time></time></div>
      <div class="tt-meters"></div>
      <button type="button" aria-label="Rời tháp">Rời tháp</button>
    </div>
    <strong class="tt-warning" role="status"></strong>`;
  (shell.querySelector('.hud-overlay')??shell).append(hud);
  const introduction=document.createElement('div');
  introduction.className='tt-intro';
  introduction.hidden=true;
  introduction.innerHTML='<span></span><b></b>';
  shell.append(introduction);
  const meters=[bossMeter(),bossMeter()];
  const cast=document.createElement('b');
  cast.className='tt-wolf-cast';
  cast.setAttribute('role','status');
  meters[0].meter.firstElementChild.append(cast);
  hud.querySelector('.tt-meters').append(...meters.map(item=>item.meter));
  const timer=hud.querySelector('time');
  const warning=hud.querySelector('.tt-warning'),floorLabel=hud.querySelector('.tt-clock strong');
  const exit=hud.querySelector('button');
  let previousPhase,previousFloor,warningUntil=0,phaseAlert='',exitTimer;
  function resetExit() {
    clearTimeout(exitTimer);
    exit.textContent='Rời tháp';
    exit.setAttribute('aria-label',exit.textContent);
    exitTimer=undefined;
  }
  exit.addEventListener('click',()=>{
    if(exitTimer) {
      resetExit();
      onExit();
    } else {
      exit.textContent='Xác nhận';
      exit.setAttribute('aria-label','Xác nhận rời tháp');
      exitTimer=setTimeout(resetExit,2600);
    }
  });

  function draw(state) {
    if(!state) {
      if(!hud.hidden) {
        hud.hidden=true;
        shell.removeAttribute('data-tower-wolf');
        introduction.hidden=true;
        previousFloor=undefined;
        resetExit();
      }
      return;
    }
    const {floor,weekly,remaining,enemies}=state;
    const bosses=enemies.filter(enemy=>enemy.boss);
    const lead=bosses[0];
    const wolf=lead?.kind==='wolf';
    if(hud.hidden || previousFloor!==floor) {
      previousFloor=floor;
      previousPhase=1;
      warningUntil=0;
      hud.hidden=false;
      shell.toggleAttribute('data-tower-wolf',wolf);
      introduction.hidden=wolf;
      const label=(weekly?'Tuần · ':'')+'Tầng '+floor;
      text(floorLabel,label);
      text(introduction.querySelector('span'),'Thanh Mộc Cảnh · '+label);
      text(introduction.querySelector('b'),bosses.map(enemy=>enemy.name).join(' – ')||towerBosses[floor-1].name);
      introduction.getAnimations().forEach(animation=>{
        animation.currentTime=0;
        animation.play();
      });
    }
    text(timer,towerClock(remaining));
    timer.toggleAttribute('data-urgent',remaining<=20);
    for(let i=0;i<meters.length;i++) meters[i].update(bosses[i]);
    if(wolf) {
      showWolfCast(cast,lead,state.attacks);
      text(warning,'');
      return;
    }
    if(lead?.phase>previousPhase) {
      previousPhase=lead.phase;
      phaseAlert=lead.kind==='king'?
        ({2:'Phá ba cây hộ mệnh!',3:'Yêu Vương hóa thân!',4:'Cuồng nộ! Né rừng gai!'})[lead.phase]:
        'Thủ vệ chuyển sang giai đoạn '+lead.phase;
      warningUntil=performance.now()+2400;
    }
    text(warning,state.warning||(warningUntil>performance.now()?phaseAlert:''));
  }

  return {draw,dispose(){
    resetExit();
    shell.removeAttribute('data-tower-wolf');
    introduction.remove();
    hud.remove();
  }};
}
