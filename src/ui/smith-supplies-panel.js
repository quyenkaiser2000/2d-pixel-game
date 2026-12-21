import {gradeMaterial} from './material-grade.js';
import {materialIcon} from './loot-icons.js';
import {inspect,pinButton} from './material-guide.js';
import {smithSupplies} from '../characters/smith-supplies.js';
import {equipmentMaterials,getEquipmentItem,getEnhancementLevel} from '../characters/equipment.js';

const names=new Map(equipmentMaterials.map(({id,label})=>[id,label]));
const el=(name,text='')=>Object.assign(document.createElement(name),{textContent:text});

export function bindSmithSupplies(host,{getPlayer,submit,online}) {
  const details=el('section');
  details.className='loot-panel';
  const status=el('p');
  status.setAttribute('role','status');
  const list=el('ul');
  const options=el('div');
  details.append(el('h3','Vật tư rèn'),list,el('h3','Chuyển cấp rèn'),options,status);
  host.append(details);
  let busy=false,sourceId='',targetId='';
  async function run(command) {
    if (busy) return;
    busy=true;
    render();
    try {
      const result=await submit(command);
      if (!result) throw new Error('Đang lưu tiến độ. Hãy thử lại.');
      status.textContent=result.gifts.length?'Đã nhận '+result.gifts.map(({count,name})=>count+' '+name).join(' · '):'Đã chuyển cấp rèn.';
    } catch (error) { status.textContent=error.message; }
    finally { busy=false; render(); }
  }

  const button=(label,command,disabled=false)=>{
    const node=el('button',label);
    node.type='button';
    node.disabled=busy||disabled;
    node.addEventListener('click',()=>void run(command));
    return node;
  };

  function render() {
    const player=getPlayer();
    if (!player) return;
    const {materials,inventory,equipped}=player.equipment;
    const toSelect=(placeholder,items,value,change)=>{
      const select=document.createElement('select');
      select.setAttribute('aria-label',placeholder);
      select.append(new Option(placeholder,''),...items.map(id=>{
        const item=getEquipmentItem(id),level=getEnhancementLevel(player.equipment,id);
        return new Option(`${item.name} ${item.qualityLabel}${level?' +'+level:''}`,id);
      }));
      select.value=value;
      select.disabled=busy;
      select.addEventListener('change',()=>{change(select.value);render();});
      return select;
    };
    list.replaceChildren(...smithSupplies.map(({id,name,costs,source})=>{
      const row=el('li');
      const caption=el('span',name+' ×'+(materials[id]??0));
      gradeMaterial(caption,id);
      caption.append(el('small',costs?Object.entries(costs).map(([key,count])=>count+' '+names.get(key)).join(' + '):source));
      row.dataset.smith=id;
      if(costs){
        const details=caption.querySelector('small');
        details.replaceChildren();
        for(const [key,count] of Object.entries(costs)){
          const ingredient=el('span',names.get(key)+' '+(materials[key]??0)+'/'+count);
          gradeMaterial(ingredient,key);ingredient.prepend(materialIcon(key));inspect(ingredient,key);details.append(ingredient,'  ');
        }
        pinButton(row,{page:'smith',id,name,costs});
      }
      row.prepend(materialIcon(id),caption);
      if (costs) row.append(button('Chế',{action:'smith',id},Object.entries(costs).some(([key,count])=>(materials[key]??0)<count)));
      return row;
    }));
    const loose=inventory.filter(id=>!Object.values(equipped).includes(id) && getEquipmentItem(id));
    if (!loose.includes(sourceId)) sourceId='';
    const source=getEquipmentItem(sourceId);
    const targets=source?inventory.filter(id=>id!==sourceId && getEquipmentItem(id)?.slot===source.slot):[];
    if (!targets.includes(targetId)) targetId='';
    options.replaceChildren(
      toSelect('Món chuyển cấp rèn',loose,sourceId,value=>{sourceId=value;}),
      toSelect('Món nhận cấp rèn',targets,targetId,value=>{targetId=value;}),
      button('Chuyển rèn',{action:'transfer',id:sourceId,targetId},!targetId || !materials['an-chuyen-ren'])
    );
  }
  return render;
}
