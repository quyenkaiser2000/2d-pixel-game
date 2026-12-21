import {trialById} from '../maps/trials.js';
import {difficultyModes} from '../maps/dungeons.js';

const sum=values=>values.reduce((a,b)=>a+b,0);
const secondsLeft=data=>Math.ceil(data.remaining/1000);

export function bindTrialProgress(panel,guide){
  const get=selector=>panel.querySelector(selector);
  const toggle=get('button'),body=get('section'),find=get('[data-find]');
  const notice=panel.ownerDocument.getElementById('trial-notice');
  const list=get('ul'),boss=get('p'),rows=[...list.querySelectorAll('li')];
  const clock=get('time'),goal=get('.trial-goal span'),total=get('.trial-goal b');
  let previous,wasUnlimited,timeout;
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
    if(!data || map!==data.id || !trialById.has(map)){
      if(previous){panel.hidden=true;dismiss();previous=null;}
      return;
    }
    if(data===previous && unlimited===wasUnlimited)return;
    const plan=trialById.get(map);
    const before=previous?.id===map?previous:null;
    // Only a live transition announces the unlock. Joining an open room or
    // teleporting straight to the boss should just show the current objective.
    if(!before || data.cleared || !data.open){
      if(!notice.hidden)dismiss();
    }else if(!before.open)announce(plan);
    if(!before){
      panel.hidden=false;
      panel.style.setProperty('--trial-light',plan.color);
      get('strong').textContent=plan.name;
      get('p strong').textContent=plan.boss;
      get('p span').textContent=plan.bossArea;
    }
    const seconds=secondsLeft(data);
    if(!before || secondsLeft(before)!==seconds)
      clock.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
    if(!before || before.mode!==data.mode)get('em').textContent=difficultyModes[data.mode].name;
    if(!before || before.revives!==data.revives || wasUnlimited!==unlimited)
      get('.trial-meta span').textContent=(unlimited?'∞':data.revives)+' hồi sinh';
    wasUnlimited=unlimited;
    previous=data;
    // Monster positions change on every snapshot. Redraw only changed goals.
    if(before && data.open===before.open && data.cleared===before.cleared &&
        data.counts.every((n,i)=>n===before.counts[i]))return;

    const unlocked=data.open || data.cleared;
    goal.textContent=data.cleared?'Đã vượt bí cảnh':data.open?'Kết giới đã mở':'Phá phong ấn';
    total.hidden=list.hidden=unlocked;
    boss.hidden=!data.open || data.cleared;
    find.hidden=data.cleared;
    if(unlocked){
      get('[data-find] span').textContent='Tìm thủ lĩnh';
      return;
    }
    const done=sum(data.counts),required=sum(plan.counts);
    total.textContent=done+'/'+required;
    rows.forEach((row,i)=>{
      const count=data.counts[i],target=plan.counts[i];
      row.querySelector('b').textContent=count+'/'+target;
      row.style.setProperty('--progress',100*count/target+'%');
      row.classList.toggle('complete',count>=target);
    });
    get('[data-find] span').textContent='Tìm quái · Còn '+(required-done);
  };
}
