import {gradeMaterial} from './material-grade.js';
import {inspect,pinButton} from './material-guide.js';
import {abilities,baseGrade,petStats,restoreSpirit,roles,slots as gearSlots,sets,grades,topGrade,unlock,recipe} from '../characters/linh-thu.js';
import {kunMounts,craneMounts,deerMounts,tigerMounts} from '../characters/mounts.js';
import {craneFood,craneFlockGuide,craneProfile,craneTraits,craneXpThresholds,craneFeedPlan,craneFeedBondPerFood,craneAttributes,cranePotentialMax,cranePotentialParts} from '../characters/crane.js';
import {eggOf,petMaterials,petStone,potentialGain} from '../characters/pet-eggs.js';
import {setText} from './hud.js';
import {materialIcon} from './loot-icons.js';
import {bindMountPreview} from './mount-preview.js';

import {defaultAnimal,mountStableSlots,groundBranches} from '../characters/mount-stable.js';

const groundMounts={kun:kunMounts,deer:deerMounts,tiger:tigerMounts};
const pages={overview:'Tổng quan',training:'Bồi dưỡng',path:'Tiến hóa',skills:'Kỹ năng',gear:'Trang bị'};
const number=new Intl.NumberFormat('vi-VN');
const materials={
  [craneFood]:{label:'Thức Ăn Linh Thú',source:'Bãi Lau và Trúc Nha Thử ở Khê Trúc'},
  ...Object.fromEntries(petMaterials.map(item=>[item.id,item]))
};
const attributeText={life:'+9 máu',guard:'+1 thủ',agility:'+1 thân pháp',power:'+1 công',spirit:'+1 linh lực',stamina:'+9 máu'};
const newArt={
  ...Object.fromEntries(groundBranches.find(branch=>branch.kind==='kun').skills.map(({id})=>[id,id])),
  'kun-yen':'kun-yen','kun-chau':'kun-chau',
  'deer-yen':'deer-yen','deer-chuong':'deer-chuong','tiger-yen':'tiger-yen','tiger-giap':'tiger-giap',
  gio:'gio',yen:'yen',vu:'vu','thanh-phong':'gio','vu-ho':'vu','dan-phong':'gio'
};

function element(tag,text,className) {
  const node=document.createElement(tag);
  if (text) node.textContent=text;
  if (className) node.className=className;
  return node;
}

function button(label,run,disabled=false,className) {
  const node=element('button',label,className);
  node.type='button';
  node.disabled=disabled;
  node.addEventListener('click',run);
  return node;
}

function icon(id) {
  if (!newArt[id]) return materialIcon(id);
  const image=element('img');
  image.src=new URL(`../../assets/ui/mounts/${newArt[id]}.webp`,import.meta.url).href;
  image.alt='';
  return gradeMaterial(image,id,'icon');
}

function card(parent,title,description,art) {
  const section=element('section',null,'mount-card');
  const head=element('div',null,'mount-card-heading');
  if (art) head.append(art);
  const text=element('div');
  text.append(element('h4',title));
  if (description) text.append(element('p',description));
  head.append(text);
  section.append(head);
  parent.append(section);
  return section;
}

function fact(parent,label,value,description,art) {
  const row=element('div',null,'mount-fact');
  if (art) row.append(art);
  const text=element('div');
  text.append(element('span',label));
  if (description) text.append(element('small',description));
  row.append(text,element('strong',value));
  parent.append(row);
  return row;
}

function meter(parent,label,value,max,text) {
  const progress=element('progress');
  progress.max=max;
  progress.value=value;
  progress.setAttribute('aria-label',label);
  fact(parent,label,text);
  parent.append(progress);
}

function materialFact(parent,id,stock,need) {
  const {label,source}=materials[id]??{label:id,source:''};
  const held=stock[id]??0;
  const row=fact(parent,label,need===undefined?number.format(held):`${held}/${need}`,source,icon(id));
  gradeMaterial(row.querySelector('span'),id);
  if (need!==undefined && held<need) row.dataset.missing='';
}

export function bindMountPanel(panel,{craneGuide,craneAction,craneOnline,craneLive}) {
  const find=selector=>panel.querySelector(selector);
  const action=find('[data-mount-toggle]');
  const status=find('[data-mount-status]');
  const controls=find('[data-crane-controls]');
  const slots=find('[data-mount-slots]');
  const tabs=find('[data-mount-tabs]');
  const collapse=find('[data-mount-collapse]');
  const metrics=find('[data-mount-metrics]');
  const preview=bindMountPreview(panel);
  let hero,chosen,tab='overview',inspectingTier,busy=false,confirming;
  let viewed,busyCommand,trainingId;
  let foodCount=1,allocationDraft={};

  const mountFor=bird=>craneMounts[(bird?.tier??1)-1];

  const setStatus=text=>setText(status,text);

  function act(parent,label,run,reason,kind='mount-secondary',key=label) {
    const node=button(label,run,busy||Boolean(reason),kind);
    node.dataset.mountKey=key;
    parent.append(node);
    if (reason) parent.append(element('small',reason,'mount-action-reason'));
    return node;
  }

  function guide(parent,id,label) {
    return act(parent,label,()=>craneGuide(id));
  }

  async function perform(id,targetId,details) {
    if (busy) return;
    const branch=viewed?.branch;
    const action=branch?.kind??'crane';
    const birdId=(branch?.profile??craneProfile)(hero.player)?.id;
    const releaseIndex=confirming?.index;
    busy=true;
    busyCommand=id;
    setStatus(id==='feed'?'Đang cho ăn…':id==='pet-evolution'?'Đang tiến hóa…':'Đang lưu…');
    render();
    try {
      if (id==='deploy' || id==='recall') targetId=viewed?.animal?.id;
      const result=await craneAction({action,id,targetId,birdId,...details});
      if (result && id==='pet-evolution') inspectingTier=undefined;
      if (result && id==='feed') foodCount=1;
      if (result && id==='allocate-points') allocationDraft={};
      if (result && id==='release-'+action) {
        chosen='empty-'+releaseIndex;
        tab='overview';
        confirming=undefined;
      }
      setStatus(result?.message??'Đang ghi tiến độ, thử lại sau.');
    } catch (error) { setStatus(error.message); }
    finally { busy=false; busyCommand=undefined; render(); }
  }

  // Trứng nở ngay, không phải chờ ấp. Nở xong mở luôn trang của con vừa nở.
  async function hatch(kind) {
    if (busy) return;
    busy=true;
    setStatus('Đang mở trứng…');
    render();
    try {
      const result=await craneAction({action:kind,id:'hatch'});
      if (result?.born) { chosen=result.born; tab='overview'; }
      setStatus(result?.message??'Đang ghi tiến độ, thử lại sau.');
    } catch (error) { setStatus(error.message); }
    finally { busy=false; render(); }
  }

  function prerequisite(active,reason) {
    return !active?'Hãy chọn thú này để quản lý.':reason;
  }

  function quantityField(value,min,max,label) {
    const field=element('input',null,'mount-quantity');
    field.type='number';
    field.inputMode='numeric';
    field.step='1';
    field.min=String(min);
    field.max=String(max);
    field.value=String(value);
    field.setAttribute('aria-label',label);
    return field;
  }

  function feeding(box,plan,stockCount,isActive) {
    const max=Math.min(stockCount,plan.useful);
    const reason=prerequisite(isActive,!plan.useful?'Đã đầy kinh nghiệm và thân mật ở bậc này.'
      : !max?'Thiếu Thức Ăn Linh Thú.':undefined);
    const form=element('form',null,'mount-feeding');
    const label=element('label','Số thức ăn dùng');
    const field=quantityField(max?Math.min(max,Math.max(1,foodCount)):0,1,max,'Số thức ăn dùng');
    field.dataset.craneFeedAmount='';
    field.disabled=busy||Boolean(reason);
    label.append(field);
    const maximum=button('Tối đa',()=>{
      field.value=String(max);
      update();
    },busy||Boolean(reason),'mount-secondary');
    const amount=element('span',`Tối đa ${number.format(max)} phần`,'mount-action-reason');
    const gain=element('p',null,'mount-preview-gain');
    const submit=element('button',busyCommand==='feed'?'Đang cho ăn…':'Cho ăn','mount-primary');
    submit.type='submit';
    submit.dataset.mountKey='feed';
    function update() {
      const count=field.valueAsNumber;
      const valid=Number.isSafeInteger(count)&&count>=1&&count<=max;
      if (valid) foodCount=count;
      submit.disabled=busy||Boolean(reason)||!valid;
      const xp=valid?Math.min(plan.xpRemaining,count*plan.xpPerFood):0;
      const bond=valid?Math.min(plan.bondRemaining,count*craneFeedBondPerFood):0;
      setText(gain,(valid?[xp?`+${number.format(xp)} EXP`:'',bond?`+${bond} thân mật`:''].filter(Boolean).join(' · '):'')||
        (reason??`Nhập từ 1 đến ${number.format(max)} phần.`));
    }
    form.addEventListener('input',update);
    form.addEventListener('submit',event=>{
      event.preventDefault();
      if (!submit.disabled) void perform('feed',undefined,{amount:field.valueAsNumber});
    });
    form.append(label,maximum,amount,gain,submit);
    box.append(form);
    update();
  }

  function potentialEditor(stats,animal,isActive,attributes) {
    const form=element('form',null,'mount-distribution');
    const remainder=element('p',null,'mount-preview-gain');
    remainder.setAttribute('aria-live','polite');
    const rows=[];
    const frozen=busy||!isActive||!animal.points;
    for (const [id,label] of Object.entries(attributes)) {
      const base=animal.attributes[id];
      const row=fact(form,label,String(base),attributeText[id]);
      const field=quantityField(allocationDraft[id]??0,0,animal.points,'Điểm cộng '+label);
      field.dataset.craneAllocation=id;
      field.disabled=frozen;
      row.append(field);
      rows.push({id,field,base,value:row.querySelector('strong')});
    }
    const buttons=element('div',null,'mount-distribution-actions');
    const submit=element('button','Lưu phân phối','mount-primary');
    submit.type='submit';
    submit.dataset.mountKey='allocate-points';
    const reset=button('Đặt lại',()=>{
      rows.forEach(({field})=>{ field.value='0'; });
      update();
    },frozen,'mount-secondary');
    buttons.append(submit,reset);

    function update() {
      let total=0,valid=true;
      for (const {id,field,base,value} of rows) {
        const amount=field.value===''?0:field.valueAsNumber;
        const validAmount=Number.isSafeInteger(amount)&&amount>=0&&amount<=animal.points;
        valid&&=validAmount;
        if (validAmount) total+=amount;
        allocationDraft[id]=field.value;
        setText(value,validAmount && amount?`${base} → ${base+amount}`:String(base));
      }
      submit.disabled=frozen||!valid||total===0||total>animal.points;
      reset.disabled=frozen||rows.every(({field})=>!field.value||field.value==='0');
      const remaining=animal.points-total;
      setText(remainder,!valid?'Nhập số điểm nguyên từ 0 đến '+animal.points+'.':
        remaining>=0?`Còn ${remaining}/${animal.points} điểm chưa phân phối.`:`Đã nhập vượt ${-remaining} điểm.`);
    }
    form.addEventListener('input',update);
    form.addEventListener('submit',event=>{
      event.preventDefault();
      if (submit.disabled) return;
      const allocations=Object.fromEntries(rows.map(({id,field})=>[id,field.value===''?0:field.valueAsNumber]));
      void perform('allocate-points',undefined,{allocations});
    });
    form.append(remainder,buttons);
    stats.append(form);
    update();
  }

  // Trứng dư cho con cùng loài ăn để tăng tư chất.
  function eggFeeding(animal,branch,stock,isActive) {
    const {id,label}=eggOf(branch.kind),gain=potentialGain(animal);
    const box=card(controls,'Cho ăn '+label,gain?`Mỗi quả tăng ${gain} tư chất.`:'Tư chất đã cao nhất.',icon(id));
    fact(box,'Tư chất',number.format(animal.aptitude)+'/'+number.format(cranePotentialMax*cranePotentialParts));
    if (!gain) return;
    materialFact(box,id,stock,1);
    act(box,'Cho ăn trứng',()=>perform('feed-egg'),prerequisite(isActive,stock[id]?undefined:`Chưa có ${label}.`),'mount-primary','feed-egg');
  }

  function training(animal,stock,isActive,branch) {
    if (trainingId!==animal.id) {
      trainingId=animal.id;
      foodCount=1;
      allocationDraft={};
    }
    const box=card(controls,'Cho ăn và tăng cấp','Thức ăn tăng kinh nghiệm và thân mật.',icon(craneFood));
    const start=craneXpThresholds[animal.level-1];
    const end=animal.level<animal.tier*10?craneXpThresholds[animal.level]:0;
    meter(box,'Kinh nghiệm',end?animal.xp-start:1,end?end-start:1,
      end?`${animal.xp-start}/${end-start} EXP · Cấp ${animal.level}/${animal.tier*10}`:'Đã đạt giới hạn bậc này');
    meter(box,'Thân mật',animal.bond,100,`${animal.bond}/100`);
    const food=branch?.food??craneFood;
    materialFact(box,food,stock);
    feeding(box,(branch?.feedPlan??craneFeedPlan)(animal),stock[food]??0,isActive);
    guide(box,'hac-bai-lau','Tới Bãi Lau');
    if (branch) eggFeeding(animal,branch,stock,isActive);

    const stats=card(controls,'Điểm tiềm năng','Nhập số điểm cho từng thuộc tính rồi lưu một lần.');
    potentialEditor(stats,animal,isActive,branch?.attributes??craneAttributes);
  }

  let gearIndex=0,set=0;
  function portrait(mount){
    const art=element('img');
    art.src=mount.portrait;art.alt=mount.name;
    return art;
  }
  function options(box,labels,selected,select){
    const group=element('div',null,'pet-options');
    labels.forEach((label,i)=>{
      const item=button(label,()=>select(i),busy,'mount-secondary');
      item.setAttribute('aria-pressed',String(i===selected));
      group.append(item);
    });
    box.append(group);
  }
  function details({animal:a,branch,mount,isActive},index,stock,mounts){
    if(!a){
      if(!craneOnline()) card(controls,'Linh thú','Đăng nhập để bắt linh thú và lưu tiến độ.');
      const range=kind=>`Phẩm ${grades[baseGrade[kind]]} → ${grades[topGrade(kind)]} · ${roles[kind]}`;
      const wild=card(controls,craneMounts[0].name,range('crane'),portrait(craneMounts[0]));
      fact(wild,'Cách có','Bắt ở Khê Trúc');
      act(wild,'Tới '+craneFlockGuide.name,()=>craneGuide(craneFlockGuide.id));
      for(const {kind} of groundBranches){
        const egg=eggOf(kind),count=stock[egg.id]??0;
        const box=card(controls,groundMounts[kind][0].name,range(kind),portrait(groundMounts[kind][0]));
        const row=fact(box,egg.label,'Có '+count,'Rơi từ: '+egg.source,icon(egg.id));
        inspect(row,egg.id);
        act(box,'Mở '+egg.label,()=>hatch(kind),count?undefined:'Bấm vào trứng để xem nơi rơi.',count?'mount-primary':'mount-secondary','hatch-'+kind);
      }
      return;
    }
    const kind=branch?.kind??'crane';
    const s=a.spirit??restoreSpirit(a,kind),stats=petStats(a,kind);
    const live=a.deployed?craneLive?.()?.spiritPet:null;

    const fire=(command,target)=>perform('pet-'+command,target);
    if(!isActive){
      const box=card(controls,'Quản lý riêng','Chọn linh thú này để chỉnh kỹ năng, nuôi dưỡng và rèn đồ.');
      act(box,'Chọn '+(a.name||mount.name),()=>perform('select-'+kind,a.id));
    }
    const spend=(box,id,label,target)=>{
      const cost=recipe(s,id,kind,a.tier);
      if(!cost) return;
      const line=element('div',null,'pet-cost');
      let missing=false;
      for(const [key,n] of Object.entries(cost)){
        const part=element('span');
        const name=materials[key]?.label??({'hoi-xuan-tan':'Hồi Xuân Tán','dai-hoi-xuan-dan':'Đại Hồi Xuân Đan'})[key];
        const count=stock[key]??0;
        const text=element('b',count+'/'+n);
        if(count<n){text.className='short';missing=true;}
        part.append(icon(key),element('span',name),text);
        part.title=materials[key]?.source??'';
        inspect(part,key);line.append(part);
      }
      pinButton(line,{page:'mounts',id:a.id+'-'+id,tab,gearIndex,petId:a.id,name:(a.name||mount.name)+' · '+label,costs:cost});
      box.append(line);
      const disabled=missing||!isActive||id==='evolution'&&a.level<a.tier*10;
      box.append(button(label,()=>fire(id,target),busy||disabled,'mount-primary'));
    };
    if(tab==='overview'){
      const summary=card(controls,'Chỉ số linh thú',roles[kind],icon(abilities[kind][0][1]));
      const values=element('div',null,'pet-values');
      for(const [label,value,art] of [['Sinh lực',live?live.hp+'/'+stats.hp:stats.hp,'hoi-xuan-tan'],['Công kích',stats.attack,'kiem-truc-tap'],
        ['Phòng ngự',stats.defense,'giap-xich-nham'],['Linh lực',stats.spirit,'hai-linh-chau'],
        ['Thân pháp',stats.agility,'gio'],['Bạo kích',stats.crit+'%','kiem-dau']]){
        fact(values,label,String(value),null,icon(art));
      }
      summary.append(values);
      card(controls,'Đồng hành','Cộng 100% lực chiến khi xuất chiến. Linh thú dùng kỹ năng hỗ trợ bạn và không tự tấn công.',icon('lien-tam-chau'));
      if(live?.wait){
        const heal=card(controls,'Đang hồi phục · '+live.wait+' giây','Tự động trở lại khi đủ máu.',icon('dai-hoi-xuan-dan'));
        heal.querySelector('h4').dataset.recoveryTime='';
        spend(heal,'revive','Hồi phục ngay');
      }
      const identity=card(controls,'Khế ước','Linh thú gánh một phần sát thương cho bạn và giúp hồi máu nhanh hơn 5% lúc thiền.');
      fact(identity,'Tư chất',number.format(a.aptitude));
      fact(identity,'Tố chất',(branch?.traits??craneTraits)[a.trait]||'Bình thường',['','+5 thân pháp','Giảm 10% hồi chiêu','Tăng kinh nghiệm khi cho ăn'][a.trait]);
      meter(identity,'Thân mật',a.bond,100,a.bond+'/100');
      if(isActive){
        const form=element('form',null,'crane-rename'),field=element('input');
        field.value=a.name||'';field.placeholder='Tên linh thú';field.maxLength=24;field.required=true;
        field.setAttribute('aria-label','Tên linh thú');
        const submit=element('button','Đổi tên','mount-secondary');submit.disabled=busy;
        form.append(field,submit);identity.append(form);
        form.onsubmit=e=>{e.preventDefault();void perform('rename',field.value);};
      }
      if(!a.deployed&&index!==4){
        if(confirming){
          const release=card(controls,'Thả linh thú?','Toàn bộ tiến độ và linh trang của '+(a.name||mount.name)+' sẽ mất vĩnh viễn.');
          act(release,'Giữ lại',()=>{confirming=undefined;render();});
          act(release,'Xác nhận thả',()=>perform('release-'+kind,a.id),null,'mount-danger');
        }else act(identity,'Thả về tự nhiên',()=>{confirming={index};render();controls.scrollTop=controls.scrollHeight;});
      }
    }else if(tab==='training'){
      training(a,stock,isActive,branch);
      const tonic=card(controls,'Dùng đan · +20 thân mật','Luyện Hồi Xuân Tán tại Đan Phòng.',icon('hoi-xuan-tan'));
      if(a.bond<100) spend(tonic,'tonic','Cho uống');
      else fact(tonic,'Thân mật','Đã đầy');
    }else if(tab==='path'){
      const rank=inspectingTier??a.tier;
      const line=card(controls,'Hình thái · '+rank+'/5','Chọn từng bậc để xem hoạt ảnh.');
      const gallery=element('div',null,'pet-gallery');
      mounts.forEach((m,i)=>{
        const choice=button('',()=>{inspectingTier=i+1;render();},busy,'mount-secondary');
        choice.append(portrait(m),element('span','Bậc '+(i+1)));
        choice.setAttribute('aria-pressed',String(i+1===rank));gallery.append(choice);
      });
      line.append(gallery);
      if(a.tier<5){
        const next=card(controls,mount.name+' → '+mounts[a.tier].name,'Giới hạn cấp mới · '+(a.tier+1)*10,portrait(mounts[a.tier]));
        meter(next,'Cấp yêu cầu',a.level,a.tier*10,a.level+'/'+(a.tier*10));
        spend(next,'evolution','Tiến hóa');
      }else fact(line,'Hình thái hiện tại','Tối đa');
      const quality=card(controls,'Phẩm chất · '+grades[s.grade],'Mỗi phẩm tăng 8% máu, công, thủ và linh lực. '+(branch?.label??'Hạc')+' lên cao nhất phẩm '+grades[topGrade(kind)]+'.',icon(petStone));
      if(s.grade===topGrade(kind)) fact(quality,'Phẩm chất','Tối đa');
      else spend(quality,'quality','Nâng lên '+grades[s.grade+1]+' phẩm');
    }else if(tab==='skills'){
      const config=card(controls,'Tự động thi triển','Chọn ngưỡng máu để hồi phục hoặc tạo khiên. Mỗi kỹ năng có thời gian hồi riêng.');
      options(config,['30%','50%','70%'],(s.threshold-30)/20,i=>isActive&&fire('threshold-'+i));
      abilities[kind].forEach(([name,art,desc,cd],i)=>{
        const locked=a.tier<unlock[i];
        const box=card(controls,name+'  ·  '+(locked?'Mở bậc '+unlock[i]:cd?cd+' giây':'Nội tại'),desc,icon(art));
        if(locked) box.classList.add('pet-locked');
        else if(cd){
          const row=element('div',null,'pet-options');
          const enabled=!(s.off&(1<<i));
          const on=act(row,enabled?'Tự động · Bật':'Tự động · Tắt',()=>isActive&&fire('auto-'+i));
          on.setAttribute('aria-pressed',String(enabled));
          box.append(row);
        }
      });
    }else if(tab==='gear'){
      const grid=element('div',null,'pet-gear');
      gearSlots.forEach(([name,art],i)=>{
        const item=s.gear[i],slot=button('',()=>{gearIndex=i;render();},busy,'mount-secondary');
        slot.append(icon(art),element('strong',name),element('small',item.rank?(item.on?'Đang mặc':'Đã tháo')+' · +'+item.rank:'Chưa rèn'));
        slot.setAttribute('aria-pressed',String(i===gearIndex));grid.append(slot);
      });
      controls.append(grid);
      const g=s.gear[gearIndex],[name,art,stat,v]=gearSlots[gearIndex];
      const box=card(controls,name+(g.rank?' · '+grades[g.grade]+' phẩm':''),
        stat+' +'+v*(g.rank?g.rank+g.grade*2:1)+(g.grade?' · Thân pháp +'+g.grade:''),icon(art));
      if(!g.rank){
        options(box,sets,set,i=>{set=i;render();});
        spend(box,'forge-'+gearIndex,'Rèn và mặc · '+sets[set],String(set));
      }else{
        act(box,(g.on?'Tháo':'Mặc')+' · '+sets[g.set],()=>isActive&&fire('equip-'+gearIndex));
        spend(box,'temper-'+gearIndex,'Cường hóa +'+(g.rank+1)+' · '+stat+' +'+v);
        spend(box,'refine-'+gearIndex,'Nâng phẩm · '+grades[g.grade+1]);
        spend(box,'convert-'+gearIndex,'Đổi sang '+sets[1-g.set]+' · Giữ cấp và phẩm');
      }
      const bonus=card(controls,'Hiệu ứng bộ','Kích hoạt khi mặc đủ món cùng bộ.');
      sets.forEach((label,i)=>fact(bonus,label,stats.counts[i]+'/4',i?'2 món +15% công · 4 món +12% bạo kích':'2 món +15% máu · 4 món +25% thủ',icon(i?'ho-an-huyen':'huyen-thuy-giap')));
      materialFact(bonus,petStone,stock);
    }
    if(!isActive) for(const b of controls.querySelectorAll('button')) if(!b.textContent.startsWith('Chọn ')&&!b.textContent.includes('Thả về')) b.disabled=true;
  }

  function showTab(id) {
    setStatus('');
    tab=id;
    confirming=undefined;
    inspectingTier=undefined;
    render();
    controls.scrollTop=0;
    tabs.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
    if (tabs.getBoundingClientRect().top<panel.getBoundingClientRect().top) tabs.scrollIntoView({block:'start'});
  }

  for (const [id,label] of Object.entries(pages)) {
    const item=button(label,()=>showTab(id));
    item.dataset.mountTab=id;
    tabs.append(item);
  }
  collapse.addEventListener('click',()=>{
    panel.classList.toggle('mount-collapsed');
    const expanded=!panel.classList.contains('mount-collapsed');
    collapse.setAttribute('aria-expanded',String(expanded));
    setText(collapse,expanded?'Thu gọn hình':'Mở hình');
  });

  function choose(id) {
    chosen=id; tab='overview'; confirming=undefined; inspectingTier=undefined;
    setStatus('');
    render();
    controls.scrollTop=0;
    slots.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
  }

  function slotButton(id,index,name,detail,mount) {
    const label=element('span',null,'mount-slot-label');
    label.append(element('strong',name),element('small',detail));
    const art=element(mount?'img':'span',null,'mount-slot-icon');
    if (mount) { art.src=mount.portrait; art.alt=''; }
    else { art.textContent='+'; art.setAttribute('aria-hidden','true'); }
    const choice=button('',()=>choose(id),busy);
    choice.append(art,label);
    choice.setAttribute('aria-label',`Ô ${index}. ${name}. ${detail}`);
    choice.setAttribute('aria-pressed',String(chosen===id));
    slots.append(choice);
  }

  function render() {
    if (!hero) return;
    const activeBird=craneProfile(hero.player);
    const roster=mountStableSlots(hero.player);
    const slotBranch=index=>groundBranches.find(branch=>hero.player.journeys[branch.journey]?.slots?.[index]);
    const preferred=roster.find(a=>a?.deployed)?.id??defaultAnimal(hero.player,false)?.id??'empty-0';
    if(panel.dataset.focusPet){
      chosen=panel.dataset.focusPet;
      delete panel.dataset.focusPet;
      tab='overview';
    }
    chosen??=preferred;
    let index=roster.findIndex(bird=>bird?.id===chosen);
    if (index<0 &&
        !roster.some((bird,i)=>!bird && chosen==='empty-'+i)) {
      chosen=preferred;
      index=roster.findIndex(bird=>bird?.id===chosen);
    }
    const branch=slotBranch(index);
    const bird=index<0 || branch?undefined:craneProfile(hero.player,roster[index]);
    const animal=bird??branch?.profile(hero.player,roster[index]);
    const isActive=Boolean(animal && animal.id===(branch?branch.activeRecord(hero.player):activeBird)?.id);
    const stock=hero.player.equipment.materials;
    const mounts=branch?groundMounts[branch.kind]:craneMounts;
    const mount=animal?mounts[animal.tier-1]:undefined;
    viewed={mount,bird,branch,animal,isActive};
    if (!animal) tab='overview';
    setText(find('[data-mount-count]'),roster.filter(Boolean).length+'/'+roster.length);
    slots.replaceChildren();
    roster.forEach((slot,i)=>{
      const entry=slotBranch(i);
      const mount=slot && (entry?groundMounts[entry.kind][slot.tier-1]:mountFor(slot));
      const profile=slot&&(entry?.profile??craneProfile)(hero.player,slot);
      const detail=slot?'Cấp '+profile.level+(slot.deployed?' · Xuất chiến':' · Bậc '+slot.tier):'Bắt Hạc, mở trứng';
      slotButton(slot?.id??'empty-'+i,i+1,slot?(slot.name||mount.name):'Ô trống',detail,mount);
    });
    const previewTier=animal && tab==='path' ? inspectingTier??animal.tier : undefined;
    const previewMount=previewTier?mounts[previewTier-1]:mount;
    void preview.show(previewMount,hero.player,previewTier?
      {...animal,tier:previewTier,ribbon:previewTier===animal.tier&&animal.ribbon}:animal);
    const inspecting=Boolean(previewTier && previewTier!==animal.tier);
    const kind=branch?.kind??'crane';
    const grade=grades[animal?.spirit?.grade??baseGrade[kind]];
    setText(find('[data-mount-species]'),inspecting?'Xem trước · Bậc '+previewTier:animal?grade+' phẩm · Bậc '+animal.tier+'/5':'Bắt Hạc hoặc mở trứng');
    setText(find('[data-mount-name]'),inspecting?previewMount.name:animal?(animal.name||mount.name):'Ô trống');
    const badges=find('[data-mount-badges]');
    badges.replaceChildren();
    if(animal&&!inspecting) badges.append(element('span',animal.deployed?'Xuất chiến':'Nghỉ ngơi','mount-badge'));
    metrics.replaceChildren();
    if(animal){
      fact(metrics,'Cấp độ',animal.level+'/'+Math.max(animal.level,animal.tier*10));
      fact(metrics,animal.deployed?'Cộng chiến lực':'Lực chiến',(animal.deployed?'+':'')+number.format(petStats(animal,kind).power));
      fact(metrics,'Thân mật',animal.bond+'/100');
    }
    action.hidden=!mount || inspecting;
    action.disabled=busy || hero.hp<=0;
    setText(action,animal?.deployed?'Thu về':'Xuất chiến');
    collapse.hidden=!mount;
    tabs.hidden=!animal;
    for (const item of tabs.children) {
      item.disabled=busy;
      item.setAttribute('aria-pressed',String(tab===item.dataset.mountTab));
    }

    const focused=controls.contains(document.activeElement)?document.activeElement?.dataset.mountKey:undefined;
    controls.replaceChildren();
    details(viewed,index,stock,mounts);
    panel.dataset.resting=String(Boolean(animal?.deployed&&craneLive?.()?.spiritPet?.wait));
    if (focused) controls.querySelector(`[data-mount-key="${CSS.escape(focused)}"]:not(:disabled)`)?.focus({preventScroll:true});
  }

  action.addEventListener('click',()=>{
    const a=viewed?.animal;
    if(a&&!busy) void perform(a.deployed?'recall':'deploy',a.id);
  });
  panel.addEventListener('pet-recovery',()=>{
    if(!hero||busy||panel.hidden||!viewed?.animal?.deployed)return;
    const wait=craneLive?.()?.spiritPet?.wait;
    if(String(Boolean(wait))!==panel.dataset.resting) render();
    const label=controls.querySelector('[data-recovery-time]');
    if(label&&wait) setText(label,'Đang hồi phục · '+wait+' giây');
  });
  return (view,focus)=>{
    hero=view;
    if(focus?.petId){
      panel.dataset.focusPet=focus.petId;
      gearIndex=focus.gearIndex??0;
    }
    render();
  };
}
