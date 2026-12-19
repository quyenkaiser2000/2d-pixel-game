import {workshop} from './spirit-workshop.js';
import {gearView} from './beast-gear.js';
import {arenaView,portraits} from './spirit-arena.js';
import {challenge} from '../characters/spirit-trials.js';
import {links} from '../characters/spirit-links.js';
import {growth,gifts,traits,grades,paths} from '../characters/spirit-growth.js';
import {available,keys,linkedPair,contribution,resonate} from '../characters/resonance.js';
import {rootBaseStats} from '../characters/spirit-root-stats.js';
import {calculateCombatPower} from '../skills/combat-stats.js';
import {kunMounts,conMount,craneMounts,deerMounts,tigerMounts,getMount,isMounted} from '../characters/mounts.js';
import {craneFood,craneFeather,craneQuill,craneFlockGuide,craneProfile,craneTraits,craneTraitNotes,craneTalents,craneHighTalents,
  craneXpThresholds,craneFeedPlan,craneFeedBondPerFood,craneEvolutions,craneSkills,craneGear,craneAttributes,craneRoutes,craneSpeedBonus,
  mountSlotCount,craneAptitude,craneEvolutionTrialDone,craneMaterials} from '../characters/crane.js';
import {equippedHuntLook,huntLookById} from '../characters/hunt-cosmetics.js';
import {setText} from './hud.js';
import {materialIcon} from './loot-icons.js';
import {bindMountPreview} from './mount-preview.js';

import {defaultAnimal,mountStableSlots,groundBranches} from '../characters/mount-stable.js';

const moonPortrait=new URL('../../assets/mounts/nguyet-loc-portrait.webp',import.meta.url).href;
function stableLook(mount,animal,branch) {
  if (branch?.kind==='deer' && animal?.tier>=4 && animal.spirit?.path===2) {
    return {...mount,name:paths.deer[1],portrait:moonPortrait};
  }
  return mount;
}
const groundMounts={kun:kunMounts,deer:deerMounts,tiger:tigerMounts};
const preferredBranch=player=>groundBranches.find(branch=>branch.profile(player)?.selected);
const pages={overview:'Tổng quan',training:'Bồi dưỡng',path:'Tiến hóa',skills:'Kỹ năng',talents:'Thiên phú',gear:'Trang bị'};
const sections={
  overview:['Hồ sơ','Cộng hưởng'],training:['Nuôi dưỡng','Phân điểm','Chế tạo'],
  path:['Lộ trình','Đột phá'],skills:['Chiêu thức','Liên kết'],
  talents:['Thiên phú','Tư chất'],gear:['Linh trang','Rèn','Kho','Đồ cưỡi']
};
const number=new Intl.NumberFormat('vi-VN');
const percent=new Intl.NumberFormat('vi-VN',{style:'percent',signDisplay:'always',maximumFractionDigits:1});
const materials={
  'vay-con-to':{label:'Vảy Côn Tổ',source:'Hạ Côn Tổ · Biển Bắc Minh'},
  [craneFood]:{label:'Thức Ăn Linh Thú',source:'Bãi Thủy Lân ở Liên Vụ Đàm hoặc các bãi thu thập ở Khê Trúc'},
  [craneFeather]:{label:'Lông Hạc Rụng',source:'Bãi lau và Trúc Nha Thử ở Khê Trúc'},
  [craneQuill]:{label:'Linh Vũ Sơ Khai',source:'Chăm sóc Hạc bị thương ở Khê Trúc'},
  ...Object.fromEntries([...craneMaterials,...groundBranches.flatMap(branch=>branch.materials)].map(item=>[item.id,item]))
};
const skillText={
  'thanh-phong':'Giải làm chậm từ quái và Kiếm Vực, tăng 15% tốc độ trong 3,2 giây. Có thể dùng sau khi hết choáng.',
  'vu-ho':'Đỡ sát thương từ quái và người chơi trong 4,7 giây. Khiên cơ bản bằng 8% máu tối đa và tăng theo Sinh lực, Linh Vũ.',
  'dan-phong':'Đánh dấu chỗ đứng trong 5,5 giây. Nhấn G hoặc chạm nút Về để trở về trong 100 bước nếu đường thông.'
};
const attributeText={
  life:'+0,2% máu tối đa vào lượng khiên Vũ Hộ mỗi điểm.',
  guard:'Giảm thêm 0,3% sát thương nhận khi Hạc hỗ trợ PvE mỗi điểm.',
  agility:'+0,1% tốc độ cưỡi mỗi điểm.',
  power:'+0,4% sát thương khi Hạc hỗ trợ PvE mỗi điểm.',
  spirit:'+0,016 giây hiệu lực kỹ năng mỗi điểm.',
  stamina:'Giảm 0,024 giây hồi kỹ năng mỗi điểm.'
};
const trialText=['Chăm sóc Hạc bị thương','Vượt ba luồng gió Khê Trúc',
  'Triệu Hạc và hạ Trúc Nha Trấn Gió','Hộ tống đàn Hạc qua hai luồng gió và bảo vệ bãi đáp'];
const newArt={
  ...Object.fromEntries(groundBranches.find(branch=>branch.kind==='kun').skills.map(({id})=>[id,id])),
  'kun-yen':'kun-yen','kun-chau':'kun-chau',
  'deer-yen':'deer-yen','deer-chuong':'deer-chuong','tiger-yen':'tiger-yen','tiger-giap':'tiger-giap',
  yen:'yen',vu:'vu','thanh-phong':'gio','vu-ho':'vu','dan-phong':'gio',
  'hac-bi-kip-vu-ho':'bi-kip','hac-bi-kip-dan-phong':'bi-kip',
  'hac-vuot-gio':'vu','hac-tien-vu':'vu'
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
  if (!newArt[id]) return materialIcon(id==='hac-van-thach'?'trieu-ngoc':id);
  const image=element('img');
  image.src=new URL(`../../assets/ui/mounts/${newArt[id]}.webp`,import.meta.url).href;
  image.alt='';
  return image;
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

function costsFor(gear,rank) {
  return rank?{[gear.enhance]:rank,[craneFeather]:rank*2}:gear.cost;
}

function materialFact(parent,id,stock,need) {
  const {label,source}=materials[id]??{label:id,source:''};
  const held=stock[id]??0;
  const row=fact(parent,label,need===undefined?number.format(held):`${held}/${need}`,source,icon(id));
  if (need!==undefined && held<need) row.dataset.missing='';
}

const progressFor=(bird,route)=>route.escort ? bird.escort>route.escort : bird.routes.includes(route.id);

export function bindMountPanel(panel,{toggleMount,craneGuide,groundGuide,craneAction,craneOnline,craneLive}) {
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
  const nameOf=bird=>bird.name||mountFor(bird).name;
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
    const branch=id==='default-con'?preferredBranch(hero.player):viewed?.branch;
    const action=branch?.kind??'crane';
    const birdId=(branch?.profile??craneProfile)(hero.player)?.id;
    const oldPower=calculateCombatPower(hero.player.stats);
    const releaseIndex=confirming?.index;
    busy=true;
    busyCommand=id;
    setStatus(id==='feed'?'Đang cho ăn…':id==='evolve'?'Đang tiến hóa…':'Đang lưu…');
    render();
    try {
      if (id==='deploy' || id==='recall') targetId=viewed?.animal?.id;
      const result=await craneAction({action,id,targetId,birdId,...details});
      if (result && (id==='evolve'||id==='spirit-trial'||id.startsWith('spirit-path'))) {
        inspectingTier=undefined;
        preview.celebrate();
      }
      if (result && !result.error && /^spirit-(craft|kit:(craft|grade|level|gem|roll):)/.test(id)) {
        requestAnimationFrame(()=>controls.querySelector('.spirit-output')?.classList.add('spirit-made'));
      }
      if (result && id==='spirit-arena') controls.scrollTop=0;
      if (result && id==='feed') foodCount=1;
      if (result && id==='allocate-points') allocationDraft={};
      if (result && id==='release-'+action) {
        chosen='empty-'+releaseIndex;
        tab='overview';
        confirming=undefined;
      }
      const change=calculateCombatPower(hero.player.stats)-oldPower;
      setStatus((result?.message??'Đang ghi tiến độ, thử lại sau.')+(change?' · Lực chiến '+(change>0?'+':'')+change:''));
      if (result && (id==='spirit-start'||id.startsWith('spirit-move'))) {
        requestAnimationFrame(()=>controls.lastElementChild?.scrollIntoView({block:'nearest'}));
      }
    } catch (error) { setStatus(error.message); }
    finally { busy=false; busyCommand=undefined; render(); }
  }

  function command(parent,id,label,reason,kind) {
    return act(parent,label,()=>perform(id),reason,kind,id);
  }

  function prerequisite(active,reason) {
    return !active?'Hãy chọn thú này để quản lý.':reason;
  }

  function overview(bird,isCon,activeBird,isActive,stock,index) {
    if (isCon) {
      const box=card(controls,'Côn Bắc Minh','Cưỡi Côn để tăng 50% tốc độ di chuyển.');
      if (preferredBranch(hero.player)) command(box,'default-con','Đặt Côn làm mặc định');
      else if (activeBird && activeBird.selected!=='con') command(box,'select-con','Đặt Côn làm mặc định');
      const appearance=card(controls,'Ngoại hình Côn','Trang bị ngoại hình từ Túi đồ, rồi chọn Bơi để xem hiệu ứng trên Côn.');
      for (const [id,description] of [
        ['vay-lam-ngoc','Vây ngọc chuyển động theo nhịp bơi. Nhận từ Côn Tổ hoặc đổi bằng Ấn Săn Côn.'],
        ['vet-song-con','Hiện phía sau khi Côn di chuyển. Đổi bằng Vảy Côn Tổ.']
      ]) {
        const look=huntLookById.get(id);
        const equipped=equippedHuntLook(hero.player,look.slot)?.id===id;
        fact(appearance,look.name,equipped?'Đang dùng':stock[id]?'Đã có':'Chưa có',description,icon(id));
      }
      return;
    }
    if (!craneOnline()) {
      card(controls,'Thuần hóa thú cưỡi','Đăng nhập để bắt Hạc, Lộc, Hổ hoặc Linh Ngư và lưu tiến độ bồi dưỡng.');
      return;
    }
    if (!bird) {
      const box=card(controls,'Thuần hóa Dã Hạc','Tư chất và tố chất được mở khi thuần hóa thành công.');
      fact(box,'1. Khóa Dã Hạc','Q hoặc click','Chọn một con đang di chuyển ở bãi phía bắc hồ.');
      fact(box,'2. Thuần hóa','E','Xuống thú cưỡi, đứng gần con đang khóa và giữ yên đến khi xong.');
      guide(box,craneFlockGuide.id,'Tới Bãi Dã Hạc');
      for (const branch of groundBranches) {
        const {names,flockGuide}=branch;
        const side=branch.kind==='tiger'?'đông':'tây';
        const box=card(controls,'Thuần hóa '+names[0],
          `Dùng Q hoặc click để khóa ${names[0]} ở ${branch.mapName??('phía '+side+' Khê Trúc')}. Đến gần, xuống thú, nhấn E và đứng yên đến khi xong.`);
        act(box,'Tới '+flockGuide.name,()=>groundGuide(branch,flockGuide.id));
      }
      return;
    }

    const profile=card(controls,'Hồ sơ Hạc',craneTraitNotes[bird.trait]);
    fact(profile,'Tố chất',craneTraits[bird.trait]);
    fact(profile,'Tư chất',number.format(bird.aptitude),'Tổng tiềm lực bẩm sinh');
    fact(profile,'Thân mật',`${bird.bond}/100`);
    if (isActive) {
      const form=element('form',null,'crane-rename');
      const input=element('input');
      input.placeholder='Tên riêng của Hạc';
      input.setAttribute('aria-label','Tên riêng của Hạc');
      input.value=bird.name;
      input.maxLength=24;
      input.required=true;
      input.disabled=busy;
      const save=element('button','Đặt tên','mount-secondary');
      save.disabled=busy;
      form.append(input,save);
      form.addEventListener('submit',event=>{ event.preventDefault(); void perform('rename',input.value); });
      profile.append(form);
      if (bird.selected!=='hac' || preferredBranch(hero.player)) command(profile,'select-hac','Đặt Hạc làm mặc định');
    }
    const next=craneEvolutions[bird.tier-1];
    const milestone=card(controls,'Mốc tiếp theo',next
      ? `Tiến hóa thành ${craneMounts[bird.tier].name} ở cấp ${next.level}.`
      : bird.ribbon?'Đã mở vệt gió Tiên Hạc.':'Hoàn thành Tiên Lộ để mở vệt gió Tiên Hạc.');
    act(milestone,'Xem lộ trình tiến hóa',()=>showTab('path'));
    const release=card(controls,'Thả Hạc');
    const blocked=isMounted(hero.mounted)?'Hãy xuống thú cưỡi trước.':bird.deployed?'Hãy thu Hạc về trước khi thả.':undefined;
    if (confirming?.id===bird.id) {
      const loseItem=next && bird.tier!==3 && craneEvolutionTrialDone(bird) && stock[next.item]>0;
      release.append(element('p',`Thả ${nameOf(bird)} ở ô ${index+(hero.player.journeys.kun?.legacy?2:1)} sẽ mất tiến độ, kỹ năng và đồ đã rèn của con này.`+
        (loseItem?` Máy chủ cũng thu hồi 1 ${next.name}.`:'')));
      act(release,'Xác nhận thả Hạc',()=>perform('release-crane',bird.id),blocked,'mount-danger');
      act(release,'Giữ lại',()=>{ confirming=undefined; render(); });
    } else act(release,'Thả Hạc',()=>{ confirming={id:bird.id,index}; render(); },blocked,'mount-danger');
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

  function training(animal,stock,isActive,branch) {
    if (trainingId!==animal.id) {
      trainingId=animal.id;
      foodCount=1;
      allocationDraft={};
    }
    const box=card(controls,'Cho ăn và tăng cấp','Thức ăn tăng kinh nghiệm và thân mật.');
    const start=craneXpThresholds[animal.level-1];
    const end=craneXpThresholds[animal.level];
    meter(box,'Kinh nghiệm',end?animal.xp-start:1,end?end-start:1,
      end?`${animal.xp-start}/${end-start} EXP · Cấp ${animal.level}/50`:'Đã đạt cấp 50');
    meter(box,'Thân mật',animal.bond,100,`${animal.bond}/100`);
    const food=branch?.food??craneFood;
    materialFact(box,food,stock);
    feeding(box,(branch?.feedPlan??craneFeedPlan)(animal),stock[food]??0,isActive);
    if (branch) act(box,'Tới '+branch.forage,()=>groundGuide(branch,branch.journey+'-hai-thao'));
    else guide(box,'hac-bai-lau','Tới bãi lau');

    const stats=card(controls,'Điểm tiềm năng','Nhập số điểm cho từng thuộc tính rồi lưu một lần.');
    potentialEditor(stats,animal,isActive,branch?.attributes??craneAttributes);
    if (branch) {
      if (branch.skills.some(skill=>skill.manual)) fact(stats,'Lượt luyện kỹ năng',String(animal.practice),'Nhận khi qua mốc đường núi.');
      return;
    }
    cranePractice(animal,isActive);
  }

  function cranePractice(bird,isActive) {
    const practice=card(controls,'Luyện tập cùng Hạc',bird.tier<3
      ?'Mở từ Bạch Hạc. Xuống thú cưỡi rồi triệu Hạc và tự hạ quái ở Khê Trúc.'
      :'Triệu Hạc rồi tự hạ quái ở Khê Trúc để nhận lượt luyện tập.');
    if (bird.tier>=3) {
      const ready=isActive?(craneLive()?.craneTraining??0):0;
      fact(practice,'Luyện tập đã ghi nhận',String(bird.practice));
      command(practice,'train',`Ghi nhận ${ready} lượt`,prerequisite(isActive,!ready?'Chưa có lượt luyện tập mới.':undefined));
    }
  }

  function path(bird,stock,isActive) {
    const box=card(controls,'Lộ trình Hạc','Chọn một bậc để xem dáng bay và điều kiện tương ứng.');
    const ranks=element('div',null,'mount-ranks');
    box.append(ranks);
    for (const [i,mount] of craneMounts.entries()) {
      const rank=i+1;
      const choice=act(ranks,'',()=>{ inspectingTier=rank; render(); },undefined,'mount-rank','rank-'+rank);
      const art=element('img');
      art.src=mount.portrait;
      art.alt='';
      choice.append(art,element('strong',mount.name),element('small',rank===bird.tier?'Hiện tại':rank<bird.tier?'Đã qua':`Cấp ${craneEvolutions[i-1].level}`));
      choice.setAttribute('aria-pressed',String((inspectingTier??bird.tier)===rank));
    }

    const nextRank=bird.tier+1;
    const selectedRank=inspectingTier===undefined || inspectingTier===bird.tier ? nextRank : inspectingTier;
    const next=craneEvolutions[selectedRank-2];
    if (selectedRank<bird.tier) card(controls,craneMounts[selectedRank-1].name,'Đã hoàn thành bậc này.');
    else if (next) {
      const immediate=selectedRank===nextRank;
      const done=immediate && craneEvolutionTrialDone(bird);
      const box=card(controls,'Lên '+craneMounts[selectedRank-1].name,
        immediate?undefined:'Cần tiến hóa tới '+craneMounts[selectedRank-2].name+' trước.');
      const stage=fact(box,'Cấp độ',`${bird.level}/${next.level}`);
      if (bird.level<next.level) stage.dataset.missing='';
      materialFact(box,craneFeather,stock,next.feathers);
      materialFact(box,next.item,stock,1);
      const trial=fact(box,'Thử thách',done?'Đã xong':immediate?'Chưa xong':'Chưa mở',trialText[selectedRank-2]);
      if (!done) trial.dataset.missing='';
      if (!done && immediate && bird.tier===1) {
        box.append(element('p','Cần mang 1 Thức Ăn Linh Thú để chăm sóc Hạc bị thương.'));
        materialFact(box,craneFood,stock,1);
      }
      if (immediate && isActive) {
        if (!done) {
          if (bird.tier===1) guide(box,next.trial,'Tới chỗ Hạc bị thương');
          if (bird.tier===3) guide(box,next.trial,'Tới thử thách Trấn Gió');
          if (bird.tier===4 && !bird.escort) guide(box,next.trial,'Bắt đầu hộ tống');
          if (bird.tier===4 && bird.escort===3) guide(box,'hac-bao-ve-bai-dap','Tới bãi cần bảo vệ');
        }
        const ready=done && bird.level>=next.level && stock[next.item] && (stock[craneFeather]??0)>=next.feathers;
        command(box,'evolve','Tiến hóa thành '+craneMounts[selectedRank-1].name,
          ready?undefined:'Chưa đủ điều kiện tiến hóa.','mount-primary');
      }
    } else card(controls,'Tiên Hạc',bird.ribbon?'Đã mở vệt gió Tiên Hạc.':'Hoàn thành Tiên Lộ để mở vệt gió Tiên Hạc.');
    if (bird.tier<2) return;
    const routes=card(controls,'Tuyến Đạp Gió','Cưỡi Hạc, đứng sát luồng gió và nhấn E.');
    for (const route of craneRoutes.filter(route=>bird.tier>=route.tier && (!route.escort || bird.escort>=route.escort))) {
      const done=progressFor(bird,route);
      const landed=isActive&&craneLive()?.craneLandings?.includes(route.id);
      const row=fact(routes,route.name,done?'Đã qua':landed?'Chờ ghi nhận':'Chưa qua');
      if (landed&&!done) command(row,'land-'+route.id,'Ghi nhận');
      else if (isActive) guide(row,route.id,'Chỉ đường');
    }
  }

  function skills(bird,stock,isActive) {
    const state=card(controls,'Hỗ trợ PvE và PvP','Khi giao chiến, Hạc đang cưỡi và thú khác đang xuất chiến tự dùng kỹ năng. Mỗi con hồi chiêu riêng.');
    if (bird.tier>=3) command(state,bird.deployed?'recall':'deploy',bird.deployed?'Thu Hạc về':'Triệu Hạc',
      isActive&&!bird.deployed&&hero.mounted===mountFor(bird).id?'Bạn đang cưỡi Hạc này.':undefined,'mount-primary');
    else fact(state,'Triệu Hạc','Mở ở Bạch Hạc');
    for (const skill of craneSkills) {
      const learned=bird.skills.includes(skill.id),studied=bird.manuals.includes(skill.id);
      const equipped=bird.support===skill.id,unlocked=bird.tier>=skill.tier;
      const box=card(controls,skill.name,skillText[skill.id],icon(skill.id));
      const cooldown=(skill.cooldown-(bird.highTalent===1?2500:0))/1000;
      fact(box,'Hồi chiêu',number.format(cooldown)+' giây');
      if (!unlocked) {
        fact(box,'Mở ở',craneMounts[skill.tier-1].name);
      } else if (learned) {
        fact(box,'Trạng thái',equipped?'Đang dùng':'Đã học');
        if (!equipped) command(box,'equip-skill:'+skill.id,'Chọn dùng',prerequisite(isActive));
      } else if (studied) {
        fact(box,'Lượt luyện tập',`${bird.practice}/${skill.practice}`);
        command(box,'learn:'+skill.id,'Học '+skill.name,prerequisite(isActive,
          bird.practice<skill.practice?'Chưa đủ lượt luyện tập.':undefined));
      } else if (skill.manual) {
        materialFact(box,skill.manual,stock,1);
        command(box,'study:'+skill.id,'Đọc bí kíp',prerequisite(isActive,!stock[skill.manual]?'Chưa có bí kíp.':undefined));
      }
    }
  }

  function talents(bird,isActive) {
    for (const group of [
      {tier:2,title:'Thiên phú Đạp Gió',options:craneTalents,selected:bird.talent,id:'talent-',
        text:['Đổi bãi đáp để bay xa hơn.','Giảm 3 giây hồi Đạp Gió.']},
      {tier:4,title:'Thiên phú hỗ trợ',options:craneHighTalents,selected:bird.highTalent,id:'high-talent-',
        text:['Giảm 2,5 giây hồi kỹ năng hỗ trợ.','Kéo dài hiệu lực kỹ năng hỗ trợ thêm 1,25 giây.']}
    ]) {
      const box=card(controls,group.title,'Chọn một thiên phú trong nhóm.',icon(group.tier===2?'thanh-phong':'vu'));
      const choices=element('div',null,'mount-choices');
      box.append(choices);
      for (const index of [1,2]) {
        const choice=card(choices,group.options[index],group.text[index-1]);
        const chosen=group.selected===index;
        const reason=bird.tier<group.tier?'Mở ở '+craneMounts[group.tier-1].name:prerequisite(isActive);
        if (chosen) fact(choice,'Trạng thái','Đang dùng');
        else command(choice,group.id+index,'Chọn '+group.options[index],reason);
      }
    }
  }

  let section=0;
  const subnav=element('nav',null,'spirit-nav');
  tabs.after(subnav);
  function switchSection(index) {
    section=index;
    inspectingTier=undefined;
    setStatus('');
    render();
    controls.scrollTop=0;
    subnav.children[index]?.focus({preventScroll:true});
  }
  const helpers={act,card,command,element,fact,perform,render,controls,icon,switchSection};
  const showKit=gearView(helpers);
  const showWorkshop=workshop(helpers);
  function gearPage(bird,stock,isActive) {
    for (const gear of craneGear) {
      const rank=bird.gear[gear.id]??0,equipped=bird.gearOn.includes(gear.id);
      const description=gear.id==='yen'?'Mỗi bậc tăng 0,8% tốc độ khi cưỡi.':'Tăng thời lượng Thanh Phong và Dẫn Phong, tăng lượng khiên Vũ Hộ.';
      const box=card(controls,gear.name,description,icon(gear.id));
      if (bird.tier<4) {
        fact(box,'Mở ở','Vân Hạc');
        continue;
      }
      fact(box,'Trạng thái',rank?`Bậc ${rank}/4 · ${equipped?'Đang trang bị':'Trong kho'}`:'Chưa chế tạo');
      if (rank) command(box,'equip-gear:'+gear.id,equipped?'Tháo '+gear.name:'Trang bị '+gear.name,prerequisite(isActive));
      if (rank===4) continue;
      const costs=costsFor(gear,rank);
      box.append(element('h5',rank?`Nguyên liệu rèn bậc ${rank+1}`:'Nguyên liệu chế tạo'));
      for (const [id,count] of Object.entries(costs)) materialFact(box,id,stock,count);
      const missing=Object.entries(costs).some(([id,count])=>(stock[id]??0)<count);
      command(box,`${rank?'refine':'forge'}:${gear.id}`,rank?`Rèn ${gear.name} lên bậc ${rank+1}`:'Chế tạo '+gear.name,
        prerequisite(isActive,missing?'Chưa đủ nguyên liệu.':undefined),'mount-primary');
    }
  }

  function groundContent(branch,animal,stock,isActive,index) {
    const {label:species,kind,journey,names,forage,finalNote}=branch;
    const mounts=groundMounts[kind];
    const guide=id=>groundGuide(branch,id);
    const careName=kind==='kun'?names[0]:species;
    const requireActive=message=>!isActive?`Hãy chọn ${species} này để quản lý.`:message;
    const selected=mounts[animal.tier-1];
    if (tab==='overview') {
      const box=card(controls,`Hồ sơ ${species}`,branch.traitNotes[animal.trait]);
      fact(box,'Tố chất',branch.traits[animal.trait]);
      fact(box,'Tư chất',number.format(animal.aptitude),'Tổng tiềm lực bẩm sinh');
      fact(box,'Thân mật',`${animal.bond}/100`);
      if (isActive) {
        const form=element('form',null,'crane-rename');
        const input=element('input');
        input.value=animal.name;
        input.placeholder=`Tên riêng của ${species}`;
        input.setAttribute('aria-label',`Tên riêng của ${species}`);
        input.maxLength=24;
        input.required=true;
        input.disabled=busy;
        const save=element('button','Đặt tên','mount-secondary');
        save.disabled=busy;
        form.append(input,save);
        form.addEventListener('submit',event=>{event.preventDefault();void perform('rename',input.value);});
        box.append(form);
        if (!animal.selected) command(box,'default-'+kind,`Đặt ${species} làm mặc định`);
      }
      const release=card(controls,'Ô thú cưỡi',selected.name);
      const blocked=isMounted(hero.mounted)?'Hãy xuống thú cưỡi trước.':animal.deployed?`Hãy thu ${species} về trước khi thả.`:undefined;
      if (confirming?.id===animal.id) {
        release.append(element('p',`Thả ${species} sẽ làm mất tiến độ của con này.`));
        act(release,`Xác nhận thả ${species}`,()=>perform('release-'+kind,animal.id),blocked,'mount-danger');
        act(release,'Giữ lại',()=>{confirming=undefined;render();});
      } else act(release,`Thả ${species}`,()=>{confirming={id:animal.id,index};render();},blocked,'mount-danger');
      return;
    }
    if (tab==='path') {
      const box=card(controls,`Lộ trình ${species}`,'Chọn một bậc để xem ngoại hình và chuyển động.');
      const ranks=element('div',null,'mount-ranks');
      box.append(ranks);
      for (const [i,mount] of mounts.entries()) {
        const rank=i+1;
        const choice=act(ranks,'',()=>{inspectingTier=rank;render();},undefined,'mount-rank',journey+'-rank-'+rank);
        const art=element('img');
        art.src=mount.portrait;
        art.alt='';
        choice.append(art,element('strong',mount.name),element('small',rank===animal.tier?'Hiện tại':rank<animal.tier?'Đã qua':`Cấp ${branch.trials[i-1].level}`));
        choice.setAttribute('aria-pressed',String((inspectingTier??animal.tier)===rank));
      }
      const rank=inspectingTier===animal.tier+1?animal.tier:inspectingTier??animal.tier;
      const next=branch.trials[rank-1];
      if (!next) {
        card(controls,names.at(-1),finalNote);
        return;
      }
      const trial=card(controls,'Lên '+mounts[rank].name,next.label);
      fact(trial,'Cấp độ yêu cầu',`${animal.level}/${next.level}`);
      materialFact(trial,branch.fiber,stock,next.fiber);
      materialFact(trial,next.item,stock,1);
      if (next.extra) materialFact(trial,next.extra,stock,1);
      if (rank!==animal.tier) return;
      const passed=branch.trialDone(animal);
      const trail=branch.trails[rank-2];
      const completed=animal.trail[rank-2]??0;
      if (trail) fact(trial,kind==='kun'?'Mốc thủy lộ':'Mốc đường núi',`${completed}/${trail.points.length}`,`Cưỡi ${species} đúng bậc, đến từng mốc theo thứ tự rồi nhấn E.`);
      else fact(trial,`Chăm sóc ${careName}`,passed?'Đã xong':'Chưa xong',`Đưa ${names[0]} cấp 5 và một Thức Ăn Linh Thú tới điểm chăm sóc.`);
      const ready=passed && animal.level>=next.level && stock[next.item] && (!next.extra || stock[next.extra]) && (stock[branch.fiber]??0)>=next.fiber;
      command(trial,'evolve','Tiến hóa thành '+mounts[rank].name,
        requireActive(ready?undefined:'Chưa đủ điều kiện tiến hóa.'),'mount-primary');
      if (!passed) {
        const point=trail?.points[completed];
        act(trial,point?'Tới mốc '+(completed+1):`Tới chỗ ${careName} bị thương`,()=>guide(point?.id??next.site));
      }
      if ((stock[branch.fiber]??0)<next.fiber || !stock[branch.food]) act(trial,'Tới '+forage,()=>guide(journey+'-hai-thao'));
      return;
    }
    if (tab==='skills') {
      const deployedSkill=branch.canUseDeployedSkill;
      const state=card(controls,deployedSkill?'Xuất chiến PvE và PvP':'Xuất chiến PvE',
        deployedSkill?`Từ ${names[branch.companionTier-1]}, bạn có thể triệu ${species} khi đi bộ hoặc cưỡi thú khác.`
          : `${species} theo chân và hỗ trợ sát thương khi bạn đánh quái vùng.`);
      if (animal.tier>=branch.companionTier) {
        fact(state,'Sát thương lên quái vùng',percent.format(branch.huntBonus(animal)),
          `Tự động khi ${species} theo chân. Tư chất càng cao, sát thương cộng thêm càng lớn, tối đa 4%.`);
        command(state,animal.deployed?'recall':'deploy',animal.deployed?`Thu ${species} về`:`Xuất chiến ${species}`,
          isActive&&!animal.deployed&&hero.mounted===mounts[animal.tier-1].id?'Bạn đang cưỡi thú này.':undefined,'mount-primary');
      } else fact(state,'Mở ở',names[branch.companionTier-1]);
      const usage=deployedSkill?'khi đang cưỡi hoặc đã triệu '+species:'khi đang cưỡi ở Khê Trúc hay Tông Môn';
      const learn=kind==='kun'?'Tự học khi tiến hóa. Chọn một kỹ năng cho mỗi cá thể. ':'';
      const box=card(controls,'Kỹ năng '+species,learn+`Tự dùng khi giao chiến ${usage}. Thú đang cưỡi và thú xuất chiến hồi chiêu riêng.`);
      for (const skill of branch.skills) {
        const learned=animal.skills.includes(skill.id);
        const {duration,cooldown}=branch.skillTiming(animal,skill);
        fact(box,skill.name,animal.skill===skill.id?'Đang dùng':learned?'Đã học':'Chưa học',
          (skill.note??`Tăng ${Math.round((skill.boost-1)*100)}% tốc độ.`)+
            ` Hiệu lực ${number.format(duration/1000)} giây. Hồi sau ${number.format(cooldown/1000)} giây.`,
          skill.note?icon(skill.id):undefined);
        if (animal.tier<skill.tier) fact(box,'Bậc mở khóa',mounts[skill.tier-1].name);
        else if (learned && animal.skill!==skill.id) command(box,'equip-skill:'+skill.id,'Chọn '+skill.name,requireActive());
        else if (!learned && skill.manual) {
          materialFact(box,skill.manual,stock,1);
          fact(box,'Lượt luyện',`${animal.practice}/${skill.practice}`);
          command(box,'learn:'+skill.id,'Học '+skill.name,requireActive(!stock[skill.manual]||animal.practice<skill.practice?'Thiếu bí kíp hoặc lượt luyện.':undefined));
        }
      }
      return;
    }
    if (tab==='talents') {
      const box=card(controls,`Thiên phú ${species}`,'Chọn một thiên phú cho thú cưỡi.');
      for (const talent of branch.talents) {
        fact(box,talent.name,animal.talent===talent.id?'Đang dùng':'Chưa chọn',talent.description);
        if (animal.talent!==talent.id) command(box,'talent-'+talent.id,'Chọn '+talent.name,requireActive(animal.tier<3?`Cần ${names[2]}.`:undefined));
      }
      return;
    }
    for (const gear of branch.gear) {
      const box=card(controls,gear.name,gear.note,icon(kind+'-'+gear.id));
      const rank=animal.gear[gear.id];
      fact(box,'Mức rèn',`${rank}/4`);
      if (animal.tier<4) {
        fact(box,'Bậc mở khóa',names[3]);
        continue;
      }
      if (rank) command(box,'equip-gear:'+gear.id,animal.gearOn.includes(gear.id)?'Tháo':'Trang bị',requireActive());
      if (rank>=4) continue;
      const costs=rank?{[gear.enhance]:rank,[branch.fiber]:rank*2}:gear.cost;
      for (const [id,count] of Object.entries(costs)) materialFact(box,id,stock,count);
      const missing=Object.entries(costs).some(([id,count])=>(stock[id]??0)<count);
      command(box,(rank?'refine:':'forge:')+gear.id,rank?'Rèn lên cấp '+(rank+1):'Chế tạo',requireActive(missing?'Chưa đủ nguyên liệu.':undefined),'mount-primary');
    }
  }

  function showTab(id) {
    section=0;
    tab=id;
    confirming=undefined;
    inspectingTier=undefined;
    render();
    controls.scrollTop=0;
    tabs.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
    const dialog=panel.closest('dialog');
    if (dialog && dialog.scrollTop>tabs.offsetTop) tabs.scrollIntoView({block:'start'});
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
    chosen=id; section=0; tab='overview'; confirming=undefined; inspectingTier=undefined;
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

  function spiritPanel(a,branch,isActive,stock) {
    const player=hero.player;
    const s=growth(a);
    const [main,other]=linkedPair(player);
    const linked=main?.id===a.id, secondary=other?.id===a.id;
    const base=rootBaseStats(player);
    const {kind,rate,bonus}=contribution(player,a,base,secondary);
    const fiber=branch?.fiber??craneFeather;
    const name=branch?.materials.find(m=>m.id===fiber)?.label??'Lông Hạc Rụng';
    if (tab==='training' && section===2) return showWorkshop(a,stock,fiber,name,isActive);
    const box=card(controls,grades[s.grade]+' · '+(paths[kind][s.path-1]??'Linh Thú'),
      name+' × '+(stock[fiber]??0)+' · '+(branch?.forage??'Bãi lau, Khe Trúc'));
    const run=(id,label,cost=0)=>command(box,'spirit-'+id,label+(cost?' · '+cost+' '+name:''),
      prerequisite(isActive,''));
    if (tab==='overview') {
      const total=resonate(player,base);
      const without={...player.stats};
      keys.forEach(k=>without[k]-=total[k]-base[k]);
      fact(box,'Tổng lực chiến cộng hưởng','+'+(calculateCombatPower(player.stats)-calculateCombatPower(without)));
      fact(box,linked?'Liên kết chính':secondary?'Đồng hành':'Nếu liên kết chính',rate+'%');
      ['Công','Máu','Thủ','Thể lực','Chân khí'].forEach((label,i)=>fact(box,label,'+'+bonus[i]));
      const solo={...base};
      const primary=contribution(player,a,base);
      keys.forEach((k,i)=>solo[k]+=primary.bonus[i]);
      fact(box,'Lực chiến riêng',calculateCombatPower(solo)-calculateCombatPower(base),'Tính theo đóng góp chính trên chỉ số gốc.');
      if (!linked || !s.linked) {
        const compare={...without};
        const pet=mountStableSlots(player).find(x=>x?.deployed&&x.id!==a.id);
        const extra=pet?contribution(player,pet,base,true).bonus:[];
        keys.forEach((k,i)=>compare[k]+=primary.bonus[i]+(extra[i]??0));
        const diff=calculateCombatPower(compare)-calculateCombatPower(player.stats);
        fact(box,'Nếu liên kết',(diff>=0?'+':'')+diff+' lực chiến');
        run('link','Liên kết chính');
      }
    } else if (tab==='training') {
      fact(box,'Thân mật tổng',(a.bond+s.heart)+'/1000');
      if (s.heart<900) run('heart','Thêm 50 thân mật',2);
      if (s.grade<6) run('grade','Nâng lên '+grades[s.grade+1],5*(s.grade+1));
      const points=available(a);
      fact(box,'Điểm cộng hưởng',String(points));
      traits.forEach((label,i)=>{
        const row=fact(box,label,String(s.values[i]));
        if (points && isActive) {
          command(row,'spirit-point'+i,'+1').setAttribute('aria-label','Thêm 1 điểm '+label);
          if (points>1) command(row,'spirit-build'+i,'Dồn '+points).setAttribute('aria-label','Dồn điểm '+label);
        }
      });
      if (s.values.some(Boolean)) run('reset','Hoàn điểm',2);
    } else if (tab==='talents') {
      if (a.tier>=2) gifts[kind].forEach((gift,i)=>{
        const label=gift+' · '+['Công','Máu và thủ','Thể lực và chân khí'][i];
        if (s.gift===i+1) fact(box,label,'Đang dùng');
        else run('gift'+(i+1),label,s.gift?4:0);
      });
      traits.forEach((label,i)=>{
        const n=s.aptitude[i],locked=s.lock===i+1;
        const grade=['C','B','A','S','SS','SSS'][[50,65,80,90,98].filter(t=>n>=t).length];
        const row=fact(box,label+' · '+grade,n+'/100');
        const bar=element('progress');
        bar.max=100;bar.value=n;bar.setAttribute('aria-label',label);
        row.firstChild.append(bar);
        if (isActive) command(row,'spirit-lock'+(locked?0:i+1),locked?'Mở khóa':'Khóa');
      });
      run('roll','Tẩy tư chất · chỉ giữ điểm tốt hơn',s.lock?6:3);
    } else if (tab==='skills') {
      const book=card(controls,'Cộng hưởng võ kỹ',a.tier<3?'Mở từ bậc III.':linked?'Đang liên kết chính':'Liên kết chính để kích hoạt.');
      const notes={
        tiger:['+3% sát thương','+6% và 4% mỗi tầng','+9% sát thương','+6% sát thương'],
        crane:['+4,5% sát thương','+7%, giảm hồi lướt','+5%, giảm hồi lướt','+6%, giảm hồi lướt'],
        deer:['Hoàn 1 khí','Hoàn 2 khí','Hồi 1,5% máu','Hoàn 1 khí'],
        kun:['+2% sát thương','+3% và 5% mỗi tầng','+5,5%, tạo khiên','+4%, tạo khiên']
      };
      links[kind].forEach((label,i)=>fact(book,['Kiếm Khí','Xuyên Tuyết','Thể Tu','Võ kiếm'][i],label,notes[kind][i]));
      fact(book,'Linh tính',Math.round(s.aptitude[4]+s.values[4]/3),'Mỗi điểm tăng 0,1% hiệu quả sát thương liên kết. Kiếm Khí tích tối đa 2 tầng trong 4,5 giây.');
      fact(book,'Phá thế', '+'+((kind==='tiger'?5:2)+s.trial)+'%','Hàn Băng Huyền Thú và Côn Tổ Bắc Minh.');
      if (a.tier>=3) run('auto',s.auto?'Tắt liên kết tự động':'Bật liên kết tự động');
      if (s.path) fact(box,'Liên chiêu · 3 lần gây sát thương',({
        tiger:s.path===1?'Tăng tốc thêm 8%':'Tăng tốc thêm 4%',
        crane:s.path===1?'Kéo dài 1 giây':'Kéo dài 0,6 giây',
        deer:s.path===1?'Hồi 2% máu':'Hồi 4% máu',
        kun:s.path===1?'Hút tối đa 3% máu':'Hút tối đa 1,5% máu'
      })[kind],'Trong một lần hỗ trợ, các đòn cách nhau ít nhất 0,3 giây.');
      fact(box,'Tinh thông chung',(1+s.rank)+'/10','Mỗi cấp thêm giảm 1% hồi chiêu hỗ trợ khi thi triển.');
      const training=card(controls,'Tu luyện từng chiêu','Mỗi cấp thêm 0,06 giây hiệu lực và giảm 0,5% hồi chiêu. Mốc 3, 6 và 10 cộng thêm 0,12 giây.');
      for (const skill of branch?.skills??craneSkills) {
        const n=s.ranks[skill.id];
        if (n===undefined) continue;
        fact(training,skill.name,'Cấp '+(n+1)+'/10');
        if (n<9) command(training,'spirit-train-'+skill.id,'Lên cấp '+(n+2)+' · '+(n+1)+' Ngộ Tính Đan hoặc '+2*(n+1)+' '+name,prerequisite(isActive,''));
      }
      const limits=['Mọi lúc','75%','50%','25%'];
      fact(training,'Tự hỗ trợ khi máu tối đa bằng',limits[s.threshold],'Vẫn áp dụng điều kiện riêng từng chiêu.');
      limits.forEach((label,i)=>{
        if (i!==s.threshold) command(training,'spirit-threshold'+i,label,prerequisite(isActive,''));
      });
      if (a.skills.length && s.rank<9) run('rank','Nâng tinh thông',2*(s.rank+1));
    } else if (tab==='path') {
      fact(box,'Đột phá cộng hưởng',s.trial+'/4');
      if (s.trial<4) {
        const t=s.trial;
        const level=[5,15,30,50][t], bond=[50,100,300,600][t];
        fact(box,'Yêu cầu','Bậc '+(t+2)+' · Cấp '+level+' · Thân mật '+bond);
        const {name,goal,rounds,choices,omen}=challenge(kind,s);
        const stage=card(controls,name,s.quest?.arena?'Đấu theo lượt · Không giới hạn thời gian.':goal+' · Thử phản ứng 12 giây mỗi lượt hoặc đấu 15 lượt. Thử lại miễn phí.');
        if (s.quest?.arena) controls.prepend(stage);
        const ready=a.tier>=t+2 && a.level>=level && a.bond+s.heart>=bond;
        const move=(id,label)=>command(stage,'spirit-'+id,label,prerequisite(isActive,''));
        if (ready && s.quest?.step===rounds) move('trial','Đột phá · '+4*(t+1)+' '+(branch?.materials.find(m=>m.id===fiber)?.label??'Lông Hạc Rụng'));
        else if (ready) {
          if (s.quest?.arena) arenaView(stage,kind,s,move,fact);
          else if (s.quest) {
            fact(stage,'Lượt '+(s.quest.step+1)+'/'+rounds,omen);
            const timer=element('progress');
            timer.max=12000;
            timer.setAttribute('aria-label','Thời gian thử luyện còn lại');
            stage.append(timer);
            const tick=()=>{
              timer.value=Math.max(0,s.quest.deadline-Date.now());
              if (timer.isConnected && timer.value) setTimeout(tick,150);
            };
            tick();
            choices.forEach((choice,i)=>move('move'+i,choice));
          }
          if (!s.quest) {
            move('start','Thử phản ứng');
            move('arena','Đấu theo lượt');
          } else if (!s.quest.arena) move('start','Thử lại');
          if (s.quest) move('leave','Dừng và chọn lại chế độ');
        }
      }
      if (a.tier<5) {
        const next=contribution(player,{...a,tier:a.tier+1},base,secondary);
        const changes=next.bonus.map((v,i)=>'+'+(v-bonus[i])+' '+['công','máu','thủ','thể lực','khí'][i]);
        fact(box,'Bậc kế tiếp',next.rate+'% cộng hưởng',changes.join(' · '));
      }
      if (a.tier>=4) {
        box.append(portraits(kind,paths[kind]));
        fact(box,paths[kind][0],paths[kind][1]);
      }
      if (a.tier>=4) paths[kind].forEach((path,i)=>{
        if (s.path!==i+1) run('path'+(i+1),path+(i?' · thiên về máu':' · thiên về công'),s.path?15:0);
      });
    }
  }

  function render() {
    if (!hero) return;
    const activeBird=craneProfile(hero.player);
    const roster=mountStableSlots(hero.player);
    const slotBranch=index=>groundBranches.find(branch=>hero.player.journeys[branch.journey]?.slots?.[index]);
    const legacy=!craneOnline() || hero.player.journeys.kun?.legacy===true;
    const preferred=defaultAnimal(hero.player,legacy)?.id??(legacy?'con':'empty-0');
    const ridingBranch=groundBranches.find(branch=>branch.mountIds.includes(hero.mounted));
    chosen??=ridingBranch?.activeRecord(hero.player)?.id??
      (craneMounts.some(mount=>mount.id===hero.mounted)?activeBird?.id??'con':hero.mounted===conMount.id?'con':preferred);
    let index=roster.findIndex(bird=>bird?.id===chosen);
    if ((chosen!=='con' || !legacy) && index<0 &&
        !roster.some((bird,i)=>!bird && chosen==='empty-'+i)) {
      chosen=preferred;
      index=roster.findIndex(bird=>bird?.id===chosen);
    }
    const isCon=legacy && chosen==='con';
    const branch=slotBranch(index);
    const bird=index<0 || branch?undefined:craneProfile(hero.player,roster[index]);
    const animal=bird??branch?.profile(hero.player,roster[index]);
    const isActive=Boolean(animal && animal.id===(branch?branch.activeRecord(hero.player):activeBird)?.id);
    const stock=hero.player.equipment.materials;
    const mounts=branch?groundMounts[branch.kind]:craneMounts;
    const mount=isCon?conMount:animal?stableLook(mounts[animal.tier-1],animal,branch):undefined;
    const riding=Boolean(mount && (isCon || isActive) && hero.mounted===mount.id);
    const mounted=isMounted(hero.mounted);
    const defaultMount=chosen===preferred;
    viewed={mount,bird,branch,animal,isActive};
    if (!animal) {tab='overview';section=0;}
    setText(find('[data-mount-count]'),`${roster.filter(Boolean).length+Number(legacy)}/${mountSlotCount-1+Number(legacy)} ô`);
    slots.replaceChildren();
    if (legacy) slotButton('con',1,conMount.name,hero.mounted===conMount.id?'Đang cưỡi':'Có sẵn',conMount);
    roster.forEach((slot,i)=>{
      const entry=slotBranch(i);
      const mount=slot && (entry?stableLook(groundMounts[entry.kind][slot.tier-1],slot,entry):mountFor(slot));
      const active=entry?entry.activeRecord(hero.player):activeBird;
      const detail=slot?slot.id===active?.id && hero.mounted===mount.id?'Đang cưỡi':slot.deployed?'Đang xuất chiến':slot.id===active?.id?'Sẵn sàng':`Tư chất ${number.format(craneAptitude(slot))}`:'Thuần hóa';
      slotButton(slot?.id??'empty-'+i,i+(legacy?2:1),slot?(slot.name||mount.name):'Ô trống',detail,mount);
    });
    const previewTier=animal && tab==='path' ? inspectingTier??animal.tier : undefined;
    const previewMount=previewTier && previewTier!==animal.tier?mounts[previewTier-1]:mount;
    void preview.show(previewMount,hero.player,previewTier?
      {...animal,tier:previewTier,ribbon:previewTier===animal.tier&&animal.ribbon}:animal);
    const inspecting=Boolean(previewTier && previewTier!==animal.tier);
    setText(find('[data-mount-species]'),inspecting?`Xem trước · Bậc ${previewTier}/5`
      :animal?`${mount.name} · Bậc ${animal.tier}/5`:isCon?'Thú cưỡi Bắc Minh':'Chuồng thú');
    setText(find('[data-mount-name]'),inspecting?previewMount.name:animal?(animal.name||mount.name):mount?.name??`Ô ${Number(chosen.slice(6))+(legacy?2:1)} còn trống`);
    const badges=find('[data-mount-badges]');
    badges.replaceChildren();
    for (const label of (inspecting?[]:[riding?'Đang cưỡi':'',defaultMount&&mount?'Mặc định':'',isActive?(branch?.label??'Hạc')+' đang dùng':'',animal?.deployed&&!riding?'Đang xuất chiến':'']).filter(Boolean)) {
      badges.append(element('span',label,'mount-badge'));
    }
    metrics.replaceChildren();
    if (mount && !inspecting) {
      if (animal) fact(metrics,'Cấp độ',`${animal.level}/50`);
      fact(metrics,'Tốc độ cưỡi',percent.format(mount.speedMultiplier-1+(branch?branch.speedBonus(animal):bird?craneSpeedBonus(bird):0)));
      if (animal) fact(metrics,'Tư chất',number.format(animal.aptitude));
    }
    action.hidden=!mount || inspecting;
    const ridingSpecies=mounts.some(item=>item.id===hero.mounted);
    action.disabled=busy || hero.hp<=0 || Boolean(animal&&!isActive&&ridingSpecies);
    setText(action,animal&&!isActive?`Chọn ${branch?.label??'Hạc'} này`:mounted?'Xuống '+getMount(hero.mounted).name:'Cưỡi '+(mount?.name??''));
    find('[data-mount-hotkey]').hidden=!defaultMount || inspecting || !mount;
    collapse.hidden=!mount;
    tabs.hidden=!animal;
    for (const item of tabs.children) {
      item.disabled=busy;
      item.setAttribute('aria-pressed',String(tab===item.dataset.mountTab));
    }

    const focused=controls.contains(document.activeElement)?document.activeElement?.dataset.mountKey:undefined;
    const bagScroll=controls.querySelector('.kit-bag')?.scrollTop;
    controls.replaceChildren();
    subnav.hidden=!animal;
    subnav.setAttribute('aria-label',pages[tab]);
    subnav.replaceChildren(...sections[tab].map((label,i)=>{
      const node=button(label,()=>switchSection(i),busy);
      node.setAttribute('aria-pressed',String(i===section));
      return node;
    }));
    if (bird && !isActive) {
      const hint=element('p',ridingSpecies
        ?'Có thể triệu Hạc này ở mục Kỹ năng. Xuống thú để đổi Hạc đang quản lý.'
        :'Có thể triệu trực tiếp ở mục Kỹ năng. Chọn Hạc này để bồi dưỡng.','mount-callout');
      controls.append(hint);
    }
    if (animal && tab==='gear' && section<3) showKit(hero.player,animal,branch,isActive,section);
    else if (animal && section && tab!=='gear') spiritPanel(animal,branch,isActive,stock);
    else if (tab==='training' && animal) training(animal,stock,isActive,branch);
    else if (branch) groundContent(branch,animal,stock,isActive,index);
    else {
      if (tab==='overview') overview(bird,isCon,activeBird,isActive,stock,index);
      if (tab==='path') path(bird,stock,isActive);
      if (tab==='skills') skills(bird,stock,isActive);
      if (tab==='talents') talents(bird,isActive);
      if (tab==='gear') gearPage(bird,stock,isActive);
    }

    const bag=controls.querySelector('.kit-bag');
    if (bag && bagScroll && !focused?.startsWith('slot-')) bag.scrollTop=bagScroll;
    if (focused) controls.querySelector(`[data-mount-key="${CSS.escape(focused)}"]:not(:disabled)`)?.focus({preventScroll:true});
  }

  action.addEventListener('click',async()=>{
    const {mount,bird,branch,animal,isActive}=viewed??{};
    if (!mount || busy) return;
    if (bird&&!isActive) { await perform('select-crane',bird.id); return; }
    if (branch&&!isActive) { await perform('select-'+branch.kind,animal.id); return; }
    busy=true;
    render();
    try {
      if (!await toggleMount(hero.mounted??mount.id)) setStatus('Hãy xuống thú đang cưỡi trước hoặc thử lại khi có thể cưỡi.');
      else setStatus('');
    } catch (error) { setStatus(error.message); }
    finally { busy=false; render(); }
  });
  return view=>{ hero=view; render(); };
}

export function createCraneForgeView(panel,mode,craneAction) {
  const box=element('section');
  box.className='crane-controls crane-workshop';
  panel.after(box);
  let hero,busy=false,message='';
  function render() {
    const bird=craneProfile(hero?.player);
    box.hidden=(bird?.tier??0)<4 || panel.hidden;
    box.replaceChildren();
    if (box.hidden) return;
    box.append(element('h3',mode==='forge'?'Chế tạo trang bị Hạc':'Rèn trang bị Hạc'));
    const names={[craneFeather]:'Lông Hạc Rụng','hac-van-thach':'Vân Thạch'};
    for (const gear of craneGear) {
      const rank=bird.gear[gear.id];
      if (mode==='forge' && rank || mode==='refine' && (!rank || rank===4)) continue;
      const costs=costsFor(gear,rank);
      const stock=hero.player.equipment.materials;
      box.append(element('p',Object.entries(costs).map(([id,amount])=>`${names[id]} ${stock[id]??0}/${amount}`).join(' · ')));
      box.append(button(mode==='forge'?gear.name:`${gear.name} · ${rank} → ${rank+1}`,async()=>{
        busy=true;
        render();
        try { message=(await craneAction({action:'crane',id:mode+':'+gear.id,birdId:bird.id}))?.message??'Đang ghi tiến độ.'; }
        catch(error) { message=error.message; }
        finally { busy=false; render(); }
      },busy||Object.entries(costs).some(([id,amount])=>(stock[id]??0)<amount)));
    }
    if (!box.querySelector('button')) box.append(element('p',mode==='forge'?'Đã chế tạo đủ trang bị Hạc.':'Hiện chưa có món có thể rèn.'));
    if (message) box.append(element('p',message));
  }
  return view=>{ hero=view; render(); };
}
