import {huntCosmetics,huntLookKey} from '../characters/hunt-cosmetics.js';
import {fieldSupplies} from '../characters/field-supplies.js';
import {equipmentMaterials} from '../characters/equipment.js';
import {itemDetailButton} from './item-detail.js';
import {learnedPlanKey,relicIds,studyPlans} from '../characters/collections.js';
import {alchemyMaterials} from '../characters/alchemy.js';

const materialName=new Map([...Object.entries(alchemyMaterials),...equipmentMaterials.map(({id,label})=>[id,label])]);
const element=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text??''});

export function bindSuppliesPanel(host,{getPlayer,submit}) {
  const details=element('details');
  details.className='loot-panel';
  const summary=element('summary','Đan dược, bản vẽ và di vật');
  const status=element('p');
  status.setAttribute('role','status');
  const list=element('ul');
  const pocket=element('details');
  pocket.append(element('summary','Nguyên liệu đang có'));
  const inventory=element('ul');
  pocket.append(inventory);
  details.append(summary,status,pocket,list);
  host.append(details);
  let busy=false;

  async function run(action,id,name) {
    if (busy) return;
    busy=true;
    render();
    try {
      const result=await submit({action,id});
      if (!result) throw new Error('Đang lưu tiến độ. Hãy thử lại.');
      status.textContent=action==='brew'?`Đã luyện ${name}.`:action==='use'?`Đã dùng ${name}.`:
        action==='study'?`Đã học ${name}.`:action==='appearance'?`Đã cập nhật ${name}.`:'Đã nhận thưởng bộ di vật tại Tàng Vân Các.';
    } catch (error) { status.textContent=error.message; }
    finally { busy=false; render(); }
  }

  function actionButton(text,action,id,name,disabled=false) {
    const button=element('button',text);
    button.type='button';
    button.disabled=busy || disabled;
    button.addEventListener('click',()=>void run(action,id,name));
    return button;
  }

  function render() {
    const player=getPlayer();
    if (!details.open || !player) return;
    const stock=player.equipment.materials;
    const herb=player.cultivation.initiation.alchemy.materials.herb;
    inventory.replaceChildren(...equipmentMaterials.filter(({id})=>stock[id]>0).map(({id,label,source})=>{
      const item=element('li');
      const name=element('span',label+' ×'+stock[id]);
      name.append(element('small',source));
      item.append(itemDetailButton(id,getPlayer,name));
      return item;
    }));
    const rows=fieldSupplies.map(({id,name,description,costs})=>{
      const item=element('li');
      const label=element('span',`${name} ×${stock[id]??0} · ${description}`);
      const recipe=Object.entries(costs).map(([key,num])=>`${num} ${materialName.get(key)??key}`).join(' + ');
      label.append(element('small',recipe));
      const canBrew=player.cultivation.initiation.learned && Object.entries(costs).every(([key,num])=>(key==='herb'?herb:stock[key]??0)>=num);
      item.append(itemDetailButton(id,getPlayer,label),actionButton('Luyện','brew',id,name,!canBrew),actionButton('Dùng','use',id,name,!stock[id]));
      return item;
    });
    for (const {id,name} of studyPlans) {
      const learned=Boolean(stock[learnedPlanKey(id)]);
      const item=element('li');
      item.append(itemDetailButton(id,getPlayer,element('span',name+(learned?' · Đã học':stock[id]?' · Sẵn sàng học':' · Chưa có'))),
        actionButton('Học','study',id,name,learned||!stock[id]));
      rows.push(item);
    }
    for (const {id,name} of huntCosmetics.filter(({id})=>stock[id])) {
      const item=element('li');
      item.append(itemDetailButton(id,getPlayer,element('span',name)),actionButton(stock[huntLookKey(id)]?'Gỡ':'Trang bị','appearance',id,name));
      rows.push(item);
    }
    const relicCount=relicIds.filter(id=>stock[id]>0).length;
    const relics=element('li');
    relics.append(element('span',`Di vật Tàng Vân Các · ${relicCount}/${relicIds.length}`),
      actionButton('Nhận thưởng','collection','tang-van-cac','Di vật',relicCount<relicIds.length));
    rows.push(relics);
    list.replaceChildren(...rows);
  }
  details.addEventListener('toggle',render);
  return render;
}
