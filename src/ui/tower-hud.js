import {hasGuardianArt,towerBosses} from '../tower/enemies.js';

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

function skillIcons(row,kind) {
  row.replaceChildren();
  const skills=towerBosses.find(boss=>boss.kind===kind).skills;
  return skills.map(skill=>{
    const icon=document.createElement('span');
    icon.dataset.skill=skill.id;
    icon.setAttribute('role','img');
    row.append(icon);
    return {icon,skill};
  });
}

// Follow the actual hit windows, including the delayed second bite. An
// existing poison pool must never hide the next cast.
function showCast(node,icons,boss,attacks) {
  const next=attacks?.find(a=>a.owner===boss.id && a.age>=0 && a.age<=a.windup && !a.resolved && !a.secondary && !a.cancelled);
  const skill=next && icons.find(item=>item.skill.id===next.skill)?.skill;
  text(node,next?.pass?'Húc '+next.pass+'/2':skill?.name??'');
  if(skill) node.style.setProperty('--cast',String(next.age/next.windup));
  for(const {icon,skill:ability} of icons) {
    const {id,name}=ability;
    const left=boss.cooldowns?.[id]??0;
    const total=boss.cooldownDurations?.[id]??ability.cooldown;
    const locked=id==='briar' && boss.kind==='treant' && boss.phase===1;
    const label=locked?'50%':left>0?String(Math.ceil(left*10)/10).replace('.',','):'';
    const casting=id===skill?.id;
    icon.toggleAttribute('data-locked',locked);
    icon.toggleAttribute('data-casting',casting);
    const turn=Math.min(1,left/total).toFixed(3)+'turn';
    if(icon.style.getPropertyValue('--cooling')!==turn) icon.style.setProperty('--cooling',turn);
    text(icon,label);
    const status=name+(locked?' mở khi còn 50% máu':casting?' đang thi triển':label?' hồi sau '+label+' giây':' sẵn sàng');
    if(icon.getAttribute('aria-label')!==status) icon.setAttribute('aria-label',status);
  }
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
      <div class="tt-guardian-portrait" aria-hidden="true"></div>
      <div class="tt-clock"><strong></strong><time></time></div>
      <div class="tt-meters"></div>
      <button type="button" aria-label="Rời tháp">Rời tháp</button>
    </div>
    <div class="tt-guardian-skills"></div>
    <strong class="tt-warning" role="status"></strong>`;
  (shell.querySelector('.hud-overlay')??shell).append(hud);
  const introduction=document.createElement('div');
  introduction.className='tt-intro';
  introduction.hidden=true;
  introduction.innerHTML='<span></span><b></b>';
  shell.append(introduction);
  const meters=[bossMeter(),bossMeter()];
  const row=hud.querySelector('.tt-guardian-skills');
  let icons;
  const cast=document.createElement('b');
  cast.className='tt-guardian-cast';
  cast.setAttribute('role','status');
  meters[0].meter.firstElementChild.append(cast);
  hud.querySelector('.tt-meters').append(...meters.map(item=>item.meter));
  const timer=hud.querySelector('time');
  const warning=hud.querySelector('.tt-warning'),floorLabel=hud.querySelector('.tt-clock strong');
  const exit=hud.querySelector('button');
  let previousPhase,previousFloor,warningUntil=0,phaseAlert='';
  exit.setAttribute('aria-haspopup','dialog');
  exit.addEventListener('click',onExit);

  function draw(state) {
    if(!state) {
      if(!hud.hidden) {
        hud.hidden=true;
        delete shell.dataset.guardian;
        introduction.hidden=true;
        previousFloor=undefined;
      }
      return;
    }
    const {floor,weekly,remaining,enemies}=state;
    hud.toggleAttribute('data-finished',!!state.finished);
    const bosses=enemies.filter(enemy=>enemy.boss);
    const lead=bosses[0];
    const featured=hasGuardianArt(lead?.kind);
    if(hud.hidden || previousFloor!==floor) {
      previousFloor=floor;
      previousPhase=1;
      warningUntil=0;
      hud.hidden=false;
      if(featured) {
        shell.dataset.guardian=lead.kind;
        icons=skillIcons(row,lead.kind);
      } else delete shell.dataset.guardian;
      introduction.hidden=featured;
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
    if(featured) {
      showCast(cast,icons,lead,state.attacks);
      const mend=state.attacks?.find(a=>a.skill==='mend' && !a.resolved && !a.cancelled);
      text(warning,mend?'Ngắt Dẫn Sinh · Cần thêm '+mend.interrupt+' sát thương':state.warning??'');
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
    delete shell.dataset.guardian;
    introduction.remove();
    hud.remove();
  }};
}
