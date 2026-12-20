import {trialById} from '../maps/trials.js';
import {difficultyModes} from '../maps/dungeons.js';

export function bindTrialProgress(panel,guide){
  const toggle=panel.querySelector('button'),body=panel.querySelector('section'),find=panel.querySelector('[data-find]');
  const title=panel.querySelector('strong'),meter=panel.querySelector('progress'),status=panel.querySelector('small');
  const rows=panel.querySelectorAll('b');
  let previous;
  toggle.onclick=()=>{
    body.hidden=!body.hidden;
    toggle.setAttribute('aria-expanded',String(!body.hidden));
    toggle.lastElementChild.textContent=body.hidden?'＋':'−';
  };
  find.onclick=guide;
  return function update(map,data){
    if(!data || map!==data.id){panel.hidden=true;previous=null;return;}
    if(data===previous)return;
    panel.hidden=false;previous=data;
    const plan=trialById.get(map);
    const sum=ns=>ns.reduce((a,b)=>a+b,0);
    const seconds=Math.ceil(data.remaining/1000);
    title.textContent=plan.name;
    rows.forEach((el,i)=>el.textContent=data.counts[i]+'/'+plan.counts[i]);
    meter.max=sum(plan.counts);meter.value=sum(data.counts);
    panel.querySelector('em').textContent=difficultyModes[data.mode].name+' · '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')+' · '+data.revives+' hồi sinh';
    status.textContent=data.cleared?'Đã vượt bí cảnh':data.open?'Đã mở kết giới':'Phong ấn · Còn '+data.dots.length+' quái';
    find.hidden=data.cleared;
    find.textContent=data.open?'Tìm thủ lĩnh':'Tìm quái';
  };
}
