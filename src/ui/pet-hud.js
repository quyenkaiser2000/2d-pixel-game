import {groundBranches} from '../characters/mount-stable.js';
import {craneJourney,craneProfile} from '../characters/crane.js';
import {getMount,craneMounts} from '../characters/mounts.js';
import {modes} from '../characters/linh-thu.js';

export function bindPetHud(panel,open,send,report){
  const host=document.createElement('div');
  host.className='pet-hud';host.hidden=true;
  host.innerHTML=`<button type="button" aria-expanded="false" aria-label="Linh thú đồng hành">
    <img alt=""><span></span><progress aria-label="Sinh lực linh thú"></progress></button>
    <div hidden><button type="button">Thông tin</button><button type="button"></button>
    <button type="button">Chế độ</button></div>`;
  panel.append(host);
  const [toggle,menu]=host.children,[image,label,hp]=toggle.children;
  const [details,recall,mode]=menu.children;
  let current,busy=false,previous;
  function setMenu(show){
    menu.hidden=!show;
    toggle.setAttribute('aria-expanded',String(show));
  }
  toggle.onclick=()=>setMenu(menu.hidden);
  document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!host.contains(e.target))setMenu(false);});
  details.onclick=()=>{setMenu(false);open(current.animal.id);};
  async function act(id){
    if(busy)return;
    const {animal,kind,active}=current;
    setMenu(false);
    busy=true;
    try{
      const result=await send({id,action:kind,targetId:animal.id,birdId:active});
      if(result?.message)report(result.message);
    }catch(error){report(error.message);}
    finally{busy=false;}
  }
  recall.onclick=()=>act(current.animal.deployed?'recall':'deploy');
  mode.onclick=()=>act('pet-mode-'+((current.animal.spirit.mode+1)%3));
  return (player,live)=>{
    if(previous===player&&current?.animal.deployed&&current.roster===player.journeys[current.key]&&
       live?.kind===current.kind&&live.name===current.name&&live.hp===current.hp&&live.wait===current.wait&&live.max===current.max)return;
    previous=player;
    let chosen;
    for(const branch of player?[null,...groundBranches]:[]){
      const key=branch?.journey??craneJourney,roster=player?.journeys?.[key];
      const animal=roster?.slots.find(a=>a?.deployed)??(branch?.profile??craneProfile)(player);
      if(!animal)continue;
      if(animal.deployed||!chosen)chosen={key,roster,animal,active:roster.activeId,kind:branch?.kind??'crane',
        art:branch?getMount(branch.mountIds[animal.tier-1]):craneMounts[animal.tier-1]};
      if(animal.deployed) break;
    }
    host.hidden=!chosen;
    if(!chosen){current=null;setMenu(false);return;}
    const {animal,art}=chosen;
    const shown=animal.deployed&&live?.kind===chosen.kind?live:null;
    const name=animal.name||art.name;
    current={...chosen,name,hp:shown?.hp,max:shown?.max,wait:shown?.wait};
    if(image.getAttribute('src')!==art.portrait)image.src=art.portrait;
    const text=shown?.wait?'Hồi · '+shown.wait+'s':animal.deployed?name:'Triệu thú';
    if(label.textContent!==text)label.textContent=text;
    hp.hidden=!shown;hp.max=shown?.max??1;hp.value=shown?.hp??0;
    toggle.title=name+(shown?' · '+shown.hp+'/'+shown.max:'');
    recall.textContent=animal.deployed?'Thu về':'Xuất chiến';
    mode.hidden=animal.id!==chosen.active||!animal.spirit;
    mode.textContent=modes[animal.spirit?.mode??0]+' ↻';
  };
}
