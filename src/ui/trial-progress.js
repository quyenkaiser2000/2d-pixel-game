import {trialById} from '../maps/trials.js';
import {icePlan,iceStep} from '../maps/dong-bang-mach/pack-rules.js';
import {difficultyModes} from '../maps/dungeons.js';

const sum=values=>values.reduce((a,b)=>a+b,0);
const planOf=id=>id===icePlan.id?icePlan:trialById.get(id);
const secondsLeft=data=>Math.ceil(data.remaining/1000);

export function bindTrialProgress(panel,guide){
  const get=selector=>panel.querySelector(selector);
  const toggle=get('button'),body=get('section'),find=get('[data-find]');
  const notice=panel.ownerDocument.getElementById('trial-notice');
  const list=get('ul'),boss=get('p'),rows=[...list.querySelectorAll('li')];
  const clock=get('time'),goal=get('.trial-goal span'),total=get('.trial-goal b');
  const goalsTab=get('#trial-goals-tab'),partyTab=get('#trial-party-tab');
  const goals=get('#trial-goals'),party=get('#trial-party');
  let previous,wasUnlimited,timeout;
  function selectParty(active){
    goals.hidden=active;
    party.hidden=!active;
    goalsTab.setAttribute('aria-pressed',String(!active));
    partyTab.setAttribute('aria-pressed',String(active));
  }
  goalsTab.onclick=()=>selectParty(false);
  partyTab.onclick=()=>selectParty(true);
  toggle.onclick=()=>{
    body.hidden=!body.hidden;
    toggle.setAttribute('aria-expanded',String(!body.hidden));
  };
  find.onclick=guide;

  function dismiss(){
    clearTimeout(timeout);
    notice.hidden=true;
  }
  function announce(plan){
    notice.style.setProperty('--trial-light',plan.color);
    notice.querySelector('span').textContent=plan.boss+' · '+plan.bossArea;
    notice.hidden=false;
    timeout=setTimeout(dismiss,3800);
  }
  return function update(map,data,unlimited=false){
    if(!data || map!==data.id || !planOf(map)){
      if(previous){panel.hidden=true;dismiss();previous=null;}
      return;
    }
    if(data===previous && unlimited===wasUnlimited)return;
    const plan=planOf(map),ice=plan===icePlan;
    const before=previous?.id===map?previous:null;
    // Only a live transition announces the unlock. Joining an open room or
    // teleporting straight to the boss should just show the current objective.
    if(!before || data.cleared || !data.open){
      if(!notice.hidden)dismiss();
    }else if(!before.open)announce(plan);
    if(!before){
      selectParty(false);
      goals.scrollTop=party.scrollTop=0;
      panel.hidden=false;
      panel.style.setProperty('--trial-light',plan.color);
      get('strong').textContent=plan.name;
      get('p strong').textContent=plan.boss;
      get('p span').textContent=plan.bossArea;
      rows.forEach((row,i)=>{row.hidden=plan.counts[i]===undefined;});
    }
    const seconds=secondsLeft(data);
    if(!before || secondsLeft(before)!==seconds){
      clock.hidden=seconds===null;
      if(!clock.hidden)clock.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
    }
    if(!before || before.mode!==data.mode)get('em').textContent=difficultyModes[data.mode].name;
    if(!before || before.revives!==data.revives || wasUnlimited!==unlimited)
      get('.trial-meta span').textContent=(unlimited?'∞':data.revives??'—')+' hồi sinh';
    wasUnlimited=unlimited;
    previous=data;
    // Monster positions change on every snapshot. Redraw only changed goals.
    if(before && data.open===before.open && data.cleared===before.cleared &&
        data.ritual?.mask===before.ritual?.mask && data.ritual?.required===before.ritual?.required && data.crystal===before.crystal && data.counts.every((n,i)=>n===before.counts[i]))return;

    const unlocked=data.open || data.cleared;
    goal.textContent=data.cleared?'Đã vượt bí cảnh':data.open?(ice?'Đường tới Hồ Lõi đã mở':'Kết giới đã mở'):ice?iceStep(data):'Phá phong ấn';
    list.hidden=!!data.open && !data.cleared;
    total.hidden=unlocked;
    boss.hidden=!data.open || data.cleared;
    find.hidden=data.cleared;
    if(list.hidden){
      get('[data-find] span').textContent='Tìm thủ lĩnh';
      return;
    }
    // Động Băng Mạch có hai chặng: quái mở phong ấn mỏ, rồi ba con dơi mở đường tới Hồ Lõi.
    if(data.ritual){
      const {mask,required}=data.ritual;
      const ready=mask.toString(2).split('1').length-1;
      goal.textContent=ready===required?'Đang truyền linh lực':'Kích hoạt Tinh Trụ';
      total.textContent=ready+'/'+required;
      get('[data-find] span').textContent='Tìm bệ truyền lực';
      find.hidden=ready===required;
      list.hidden=true;
      return;
    }
    const range=ice?(data.crystal?[3,4]:[0,3]):[0,plan.counts.length];
    const done=sum(data.counts.slice(...range)),required=sum(plan.counts.slice(...range));
    total.textContent=done+'/'+required;
    rows.slice(0,plan.counts.length).forEach((row,i)=>{
      const count=data.counts[i],target=plan.counts[i];
      row.querySelector('b').textContent=count+'/'+target;
      row.style.setProperty('--progress',100*count/target+'%');
      row.classList.toggle('complete',count>=target);
    });
    get('[data-find] span').textContent=(ice && data.crystal?'Tìm dơi':'Tìm quái')+' · Còn '+(required-done);
  };
}
