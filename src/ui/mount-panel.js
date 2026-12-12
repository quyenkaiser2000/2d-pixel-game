import {conMount,craneMounts,deerMounts,getMount,isMounted} from '../characters/mounts.js';
import {craneBait,craneFood,craneFeather,craneQuill,craneFlockGuide,craneProfile,craneTraits,craneTraitNotes,craneTalents,craneHighTalents,
  craneXpThresholds,craneFeedPlan,craneFeedBondPerFood,craneEvolutions,craneSkills,craneGear,craneAttributes,craneRoutes,craneSpeedBonus,
  mountSlotCount,craneAptitude,craneEvolutionTrialDone,craneMaterials} from '../characters/crane.js';
import {equippedHuntLook,huntLookById} from '../characters/hunt-cosmetics.js';
import {setText} from './hud.js';
import {materialIcon} from './loot-icons.js';
import {bindMountPreview} from './mount-preview.js';

import {deerAttributes,deerBait,deerCompanionTier,deerFiber,deerFlockGuide,deerFood,deerGear,deerJourney,deerMaterials,deerProfile,
  deerSkills,deerSpeedBonus,deerTalents,deerTrails,deerTraitNotes,deerTraits,deerTrialDone,deerTrials} from '../characters/deer.js';
import {mountStableSlots} from '../characters/mount-stable.js';

const pages={overview:'Tổng quan',training:'Bồi dưỡng',path:'Tiến hóa',skills:'Kỹ năng',talents:'Thiên phú',gear:'Trang bị'};
const number=new Intl.NumberFormat('vi-VN');
const percent=new Intl.NumberFormat('vi-VN',{style:'percent',signDisplay:'always',maximumFractionDigits:1});
const materials={
  [craneFood]:{label:'Thức Ăn Linh Thú',source:'Bãi lau và Trúc Nha Thử ở Khê Trúc'},
  [craneFeather]:{label:'Lông Hạc Rụng',source:'Bãi lau và Trúc Nha Thử ở Khê Trúc'},
  [craneBait]:{label:'Mồi Thuần Hạc',source:'Bãi thuần hóa ở Khê Trúc'},
  [craneQuill]:{label:'Linh Vũ Sơ Khai',source:'Chăm sóc Hạc bị thương ở Khê Trúc'},
  ...Object.fromEntries([...craneMaterials,...deerMaterials].map(item=>[item.id,item]))
};
const skillText={
  'thanh-phong':'Giải làm chậm từ quái và Kiếm Vực, tăng 15% tốc độ trong 3,2 giây. Có thể dùng sau khi hết choáng.',
  'vu-ho':'Đỡ sát thương từ quái và người chơi trong 4,7 giây. Khiên cơ bản bằng 8% máu tối đa và tăng theo Sinh lực, Linh Vũ.',
  'dan-phong':'Đánh dấu chỗ đứng trong 5,5 giây. Dùng lại để về trong 100 bước nếu đường thông.'
};
const attributeText={
  life:'+0,2% máu tối đa vào lượng khiên Vũ Hộ mỗi điểm.',
  guard:'Giảm thêm 0,3% sát thương nhận khi Hạc hỗ trợ PvE mỗi điểm.',
  agility:'+0,1% tốc độ cưỡi mỗi điểm.',
  power:'+0,4% sát thương khi Hạc hỗ trợ PvE mỗi điểm.'
};
const trialText=['Chăm sóc Hạc bị thương','Vượt ba luồng gió Khê Trúc',
  'Triệu Hạc và hạ Trúc Nha Trấn Gió','Hộ tống đàn Hạc qua hai luồng gió và bảo vệ bãi đáp'];
const newArt={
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

export function bindMountPanel(panel,{toggleMount,craneGuide,deerGuide,craneAction,craneOnline,craneLive}) {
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
  let viewed,busyCommand,trainingBird;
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
    const action=viewed?.deer || id==='default-con'?'deer':'crane';
    const birdId=(action==='deer'?deerProfile(hero.player):craneProfile(hero.player))?.id;
    const releaseIndex=confirming?.index;
    busy=true;
    busyCommand=id;
    setStatus(id==='feed'?'Đang cho ăn…':'Đang lưu…');
    render();
    try {
      const result=await craneAction({action,id,targetId,birdId,...details});
      if (result && id==='feed') foodCount=1;
      if (result && id==='allocate-points') allocationDraft={};
      if (result && ['release-crane','release-deer'].includes(id)) {
        chosen='empty-'+releaseIndex;
        tab='overview';
        confirming=undefined;
      }
      setStatus(result?.message??'Đang ghi tiến độ, thử lại sau.');
    } catch (error) { setStatus(error.message); }
    finally { busy=false; busyCommand=undefined; render(); }
  }

  function command(parent,id,label,reason,kind) {
    return act(parent,label,()=>perform(id),reason,kind,id);
  }

  function prerequisite(active,reason) {
    return !active?'Hãy chọn Hạc này để quản lý.':reason;
  }

  function overview(bird,isCon,activeBird,isActive,stock,index) {
    if (isCon) {
      const box=card(controls,'Côn Bắc Minh','Cưỡi Côn để tăng 50% tốc độ di chuyển.');
      if (deerProfile(hero.player)?.selected) command(box,'default-con','Đặt Côn làm mặc định');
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
      card(controls,'Thuần hóa Hạc','Đăng nhập để bắt Hạc và lưu tiến độ bồi dưỡng.');
      return;
    }
    if (!bird) {
      const box=card(controls,'Thuần hóa Dã Hạc','Tư chất và tố chất được mở khi thuần hóa thành công.',icon(craneBait));
      fact(box,'1. Lấy mồi','Trạm mồi', 'Nhấn E tại Trạm Mồi Thuần Hạc ở Khê Trúc.');
      fact(box,'2. Khóa Dã Hạc','Q hoặc click','Chọn một con đang di chuyển ở bãi phía bắc hồ.');
      fact(box,'3. Thuần hóa','E','Xuống thú cưỡi, đứng gần con đang khóa và giữ yên đến khi xong.');
      materialFact(box,craneBait,stock,1);
      const bait=Boolean(stock[craneBait]);
      guide(box,bait?craneFlockGuide.id:'hac-ba-o',bait?'Tới Bãi Dã Hạc':'Tới trạm mồi');
      const deerBox=card(controls,'Thuần hóa Sơn Lộc','Lấy Mồi Thuần Lộc tại trạm mồi. Khóa Sơn Lộc ở phía tây Khê Trúc rồi đến gần, xuống thú và nhấn E.',icon(deerBait));
      materialFact(deerBox,deerBait,stock,1);
      const locBait=Boolean(stock[deerBait]);
      act(deerBox,locBait?'Tới Bãi Sơn Lộc':'Tới trạm Mồi Thuần Lộc',()=>deerGuide(locBait?deerFlockGuide.id:'loc-tram-moi'));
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
      if (bird.selected!=='hac' || deerProfile(hero.player)?.selected) command(profile,'select-hac','Đặt Hạc làm mặc định');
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
      release.append(element('p',`Thả ${nameOf(bird)} ở ô ${index+2} sẽ mất tiến độ, kỹ năng và đồ đã rèn của con này.`+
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

  function feeding(box,bird,stock,isActive) {
    const plan=craneFeedPlan(bird);
    const max=Math.min(stock[craneFood]??0,plan.useful);
    const reason=prerequisite(isActive,!plan.useful?'Hạc đã đầy kinh nghiệm và thân mật ở bậc này.'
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

  function potentialEditor(stats,bird,isActive) {
    const form=element('form',null,'mount-distribution');
    const remainder=element('p',null,'mount-preview-gain');
    remainder.setAttribute('aria-live','polite');
    const rows=[];
    const frozen=busy||!isActive||!bird.points;
    for (const [id,label] of Object.entries(craneAttributes)) {
      const base=bird.attributes[id];
      const row=fact(form,label,String(base),attributeText[id]);
      const field=quantityField(allocationDraft[id]??0,0,bird.points,'Điểm cộng '+label);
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
        const validAmount=Number.isSafeInteger(amount)&&amount>=0&&amount<=bird.points;
        valid&&=validAmount;
        if (validAmount) total+=amount;
        allocationDraft[id]=field.value;
        setText(value,validAmount && amount?`${base} → ${base+amount}`:String(base));
      }
      submit.disabled=frozen||!valid||total===0||total>bird.points;
      reset.disabled=frozen||rows.every(({field})=>!field.value||field.value==='0');
      const remaining=bird.points-total;
      setText(remainder,!valid?'Nhập số điểm nguyên từ 0 đến '+bird.points+'.':
        remaining>=0?`Còn ${remaining}/${bird.points} điểm chưa phân phối.`:`Đã nhập vượt ${-remaining} điểm.`);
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

  function training(bird,stock,isActive) {
    if (trainingBird!==bird.id) {
      trainingBird=bird.id;
      foodCount=1;
      allocationDraft={};
    }
    const box=card(controls,'Cho ăn và tăng cấp','Thức ăn tăng kinh nghiệm và thân mật.');
    const start=craneXpThresholds[bird.level-1];
    const end=craneXpThresholds[bird.level];
    meter(box,'Kinh nghiệm',end?bird.xp-start:1,end?end-start:1,
      end?`${bird.xp-start}/${end-start} EXP · Cấp ${bird.level}/50`:'Đã đạt cấp 50');
    meter(box,'Thân mật',bird.bond,100,`${bird.bond}/100`);
    materialFact(box,craneFood,stock);
    feeding(box,bird,stock,isActive);
    guide(box,'hac-bai-lau','Tới bãi lau');

    const stats=card(controls,'Điểm tiềm năng','Nhập số điểm cho từng thuộc tính rồi lưu một lần.');
    potentialEditor(stats,bird,isActive);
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
        guide(box,'hac-bai-dap','Tới bãi đáp tiến hóa');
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
    const state=card(controls,'Hỗ trợ PvE và PvP','Xuống thú cưỡi, triệu Hạc rồi nhấn G hoặc chạm nút Hạc. Các kỹ năng Hạc dùng chung thời gian hồi.');
    if (bird.tier>=3) command(state,bird.deployed?'recall':'deploy',bird.deployed?'Thu Hạc về':'Triệu Hạc',
      prerequisite(isActive,!bird.deployed&&isMounted(hero.mounted)?'Hãy xuống thú cưỡi trước.':undefined),'mount-primary');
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

  function deerContent(deer,stock,isActive,index) {
    const requireActive=message=>!isActive?'Hãy chọn Lộc này để quản lý.':message;
    const selected=deerMounts[deer.tier-1];
    if (tab==='overview') {
      const box=card(controls,'Hồ sơ Lộc',deerTraitNotes[deer.trait]);
      fact(box,'Tố chất',deerTraits[deer.trait]);
      fact(box,'Tư chất',number.format(deer.aptitude),'Tổng tiềm lực bẩm sinh');
      fact(box,'Thân mật',`${deer.bond}/100`);
      if (isActive) {
        const form=element('form',null,'crane-rename');
        const input=element('input');
        input.value=deer.name;
        input.placeholder='Tên riêng của Lộc';
        input.setAttribute('aria-label','Tên riêng của Lộc');
        input.maxLength=24;
        input.required=true;
        input.disabled=busy;
        const save=element('button','Đặt tên','mount-secondary');
        save.disabled=busy;
        form.append(input,save);
        form.addEventListener('submit',event=>{event.preventDefault();void perform('rename',input.value);});
        box.append(form);
        if (!deer.selected) command(box,'default-deer','Đặt Lộc làm mặc định');
      }
      const release=card(controls,'Ô thú cưỡi',selected.name);
      const blocked=isMounted(hero.mounted)?'Hãy xuống thú cưỡi trước.':deer.deployed?'Hãy thu Lộc về trước khi thả.':undefined;
      if (confirming?.id===deer.id) {
        release.append(element('p','Thả Lộc sẽ làm mất tiến độ của con này.'));
        act(release,'Xác nhận thả Lộc',()=>perform('release-deer',deer.id),blocked,'mount-danger');
        act(release,'Giữ lại',()=>{confirming=undefined;render();});
      } else act(release,'Thả Lộc',()=>{confirming={id:deer.id,index};render();},blocked,'mount-danger');
      return;
    }
    if (tab==='training') {
      const box=card(controls,'Cho ăn và tăng cấp','Thức ăn tăng kinh nghiệm và thân mật.');
      const floor=craneXpThresholds[deer.level-1];
      const ceiling=craneXpThresholds[deer.level];
      meter(box,'Kinh nghiệm',ceiling?deer.xp-floor:1,ceiling?ceiling-floor:1,ceiling?`${deer.xp-floor}/${ceiling-floor} EXP`:'Đã đạt cấp 50');
      meter(box,'Thân mật',deer.bond,100,`${deer.bond}/100`);
      materialFact(box,deerFood,stock,1);
      const done=deer.bond===100 && deer.level===(deer.tier===1?5:50);
      command(box,'feed','Cho Lộc ăn',requireActive(done?'Lộc đã đạt mốc hiện tại.':!stock[deerFood]?'Thiếu Thức Ăn Linh Thú.':undefined),'mount-primary');
      act(box,'Tới Bãi Sơn Linh Thảo',()=>deerGuide('loc-hai-thao'));
      const stats=card(controls,'Điểm tiềm năng',`Còn ${deer.points} điểm.`);
      const notes={agility:'+0,1% tốc độ cưỡi mỗi điểm.',spirit:'+0,016 giây hiệu lực kỹ năng mỗi điểm.',stamina:'Giảm 0,024 giây hồi kỹ năng mỗi điểm.'};
      for (const [id,label] of Object.entries(deerAttributes)) {
        const row=fact(stats,label,String(deer.attributes[id]),notes[id]);
        act(row,'Tăng '+label,()=>perform('point:'+id),requireActive(!deer.points?'Hết điểm tiềm năng.':undefined),'mount-secondary','loc-point-'+id);
      }
      fact(stats,'Lượt luyện kỹ năng',String(deer.practice),'Nhận khi qua mốc đường núi.');
      return;
    }
    if (tab==='path') {
      const box=card(controls,'Lộ trình Lộc','Chọn một bậc để xem ngoại hình và nhịp chạy.');
      const ranks=element('div',null,'mount-ranks');
      box.append(ranks);
      for (const [i,mount] of deerMounts.entries()) {
        const rank=i+1;
        const choice=act(ranks,'',()=>{inspectingTier=rank;render();},undefined,'mount-rank','loc-rank-'+rank);
        const art=element('img');
        art.src=mount.portrait;
        art.alt='';
        choice.append(art,element('strong',mount.name),element('small',rank===deer.tier?'Hiện tại':rank<deer.tier?'Đã qua':`Cấp ${deerTrials[i-1].level}`));
        choice.setAttribute('aria-pressed',String((inspectingTier??deer.tier)===rank));
      }
      const rank=inspectingTier??deer.tier;
      const next=deerTrials[rank-1];
      if (!next) {
        card(controls,'Tiên Lộc','Bậc tiến hóa cuối. Khi chạy, dấu móng vàng ngọc sáng dần trên mặt đất.');
        return;
      }
      const trial=card(controls,'Lên '+deerMounts[rank].name,next.label);
      fact(trial,'Cấp độ yêu cầu',`${deer.level}/${next.level}`);
      materialFact(trial,deerFiber,stock,next.fiber);
      materialFact(trial,next.item,stock,1);
      if (rank!==deer.tier) return;
      const passed=deerTrialDone(deer);
      const trail=deerTrails[rank-2];
      const completed=deer.trail[rank-2]??0;
      if (trail) fact(trial,'Mốc đường núi',`${completed}/${trail.points.length}`,'Cưỡi Lộc đúng bậc, đến từng mốc theo thứ tự rồi nhấn E.');
      else fact(trial,'Chăm sóc Lộc',passed?'Đã xong':'Chưa xong','Đưa Sơn Lộc cấp 5 và một Thức Ăn Linh Thú tới điểm chăm sóc.');
      const ready=passed && deer.level>=next.level && stock[next.item] && (stock[deerFiber]??0)>=next.fiber;
      if (ready) act(trial,'Tới linh đài tiến hóa',()=>deerGuide('loc-linh-dai'),undefined,'mount-primary');
      else if (!passed) {
        const point=trail?.points[completed];
        act(trial,point?'Tới mốc '+(completed+1):'Tới chỗ Lộc bị thương',()=>deerGuide(point?.id??next.site));
      }
      if (!ready) act(trial,'Tới Bãi Sơn Linh Thảo',()=>deerGuide('loc-hai-thao'));
      return;
    }
    if (tab==='skills') {
      const state=card(controls,'Xuất chiến PvE','Lộc theo chân và hỗ trợ sát thương khi bạn đánh quái vùng.');
      if (deer.tier>=deerCompanionTier) {
        command(state,deer.deployed?'recall':'deploy',deer.deployed?'Thu Lộc về':'Xuất chiến Lộc',
          requireActive(!deer.deployed&&isMounted(hero.mounted)?'Hãy xuống thú cưỡi trước.':undefined),'mount-primary');
      } else fact(state,'Mở ở','Bạch Lộc');
      const box=card(controls,'Kỹ năng cưỡi','Dùng G hoặc nút Lộc khi đang cưỡi ở Khê Trúc hay Tông Môn.');
      for (const skill of deerSkills) {
        const learned=deer.skills.includes(skill.id);
        fact(box,skill.name,deer.skill===skill.id?'Đang dùng':learned?'Đã học':'Chưa học',
          `Tăng ${Math.round((skill.boost-1)*100)}% tốc độ trong ${skill.duration/1000} giây.`);
        if (deer.tier<skill.tier) fact(box,'Bậc mở khóa',deerMounts[skill.tier-1].name);
        else if (learned && deer.skill!==skill.id) command(box,'equip-skill:'+skill.id,'Chọn '+skill.name,requireActive());
        else if (!learned && skill.manual) {
          materialFact(box,skill.manual,stock,1);
          fact(box,'Lượt luyện',`${deer.practice}/${skill.practice}`);
          command(box,'learn:'+skill.id,'Học '+skill.name,requireActive(!stock[skill.manual]||deer.practice<skill.practice?'Thiếu bí kíp hoặc lượt luyện.':undefined));
        }
      }
      return;
    }
    if (tab==='talents') {
      const box=card(controls,'Thiên phú Lộc','Chọn một thiên phú cho hành trình đường bộ.');
      for (const talent of deerTalents) {
        fact(box,talent.name,deer.talent===talent.id?'Đang dùng':'Chưa chọn',talent.description);
        if (deer.talent!==talent.id) command(box,'talent-'+talent.id,'Chọn '+talent.name,requireActive(deer.tier<3?'Cần Bạch Lộc.':undefined));
      }
      return;
    }
    for (const gear of deerGear) {
      const box=card(controls,gear.name,gear.note);
      const rank=deer.gear[gear.id];
      fact(box,'Mức rèn',`${rank}/4`);
      if (deer.tier<4) {
        fact(box,'Bậc mở khóa','Vân Lộc');
        continue;
      }
      if (rank) command(box,'equip-gear:'+gear.id,deer.gearOn.includes(gear.id)?'Tháo':'Trang bị',requireActive());
      if (rank>=4) continue;
      const costs=rank?{[gear.enhance]:rank,[deerFiber]:rank*2}:gear.cost;
      for (const [id,count] of Object.entries(costs)) materialFact(box,id,stock,count);
      const missing=Object.entries(costs).some(([id,count])=>(stock[id]??0)<count);
      command(box,(rank?'refine:':'forge:')+gear.id,rank?'Rèn lên cấp '+(rank+1):'Chế tạo',requireActive(missing?'Chưa đủ nguyên liệu.':undefined),'mount-primary');
    }
  }

  function showTab(id) {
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
    const activeDeer=deerProfile(hero.player);
    const deerSlots=hero.player.journeys[deerJourney]?.slots;
    const roster=mountStableSlots(hero.player);
    const preferred=activeDeer?.selected?activeDeer.id:activeBird?.selected==='hac'?activeBird.id:'con';
    chosen??=deerMounts.some(mount=>mount.id===hero.mounted)?activeDeer?.id??'con'
      :craneMounts.some(mount=>mount.id===hero.mounted)?activeBird?.id??'con':hero.mounted===conMount.id?'con':preferred;
    let index=roster.findIndex(bird=>bird?.id===chosen);
    if (chosen!=='con' && index<0 &&
        !roster.some((bird,i)=>!bird && chosen==='empty-'+i)) {
      chosen=preferred;
      index=roster.findIndex(bird=>bird?.id===chosen);
    }
    const isCon=chosen==='con';
    const deer=deerSlots?.[index] ? deerProfile(hero.player,deerSlots[index]) : undefined;
    const bird=index<0 || deer?undefined:craneProfile(hero.player,roster[index]);
    const animal=bird??deer;
    const isActive=Boolean(animal && animal.id===(deer?activeDeer:activeBird)?.id);
    const stock=hero.player.equipment.materials;
    const mount=isCon?conMount:deer?deerMounts[deer.tier-1]:bird?mountFor(bird):undefined;
    const riding=Boolean(mount && (isCon || isActive) && hero.mounted===mount.id);
    const mounted=isMounted(hero.mounted);
    const defaultMount=chosen===preferred;
    viewed={mount,bird,deer,isActive};
    if (!animal) tab='overview';
    setText(find('[data-mount-count]'),`${roster.filter(Boolean).length+1}/${mountSlotCount} ô`);
    slots.replaceChildren();
    slotButton('con',1,conMount.name,hero.mounted===conMount.id?'Đang cưỡi':'Có sẵn',conMount);
    roster.forEach((slot,i)=>{
      const mount=slot && (deerSlots?.[i]?deerMounts[slot.tier-1]:mountFor(slot));
      const active=deerSlots?.[i]?activeDeer:activeBird;
      const detail=slot?slot.id===active?.id?'Đang chọn':`Tư chất ${number.format(craneAptitude(slot))}`:'Thuần hóa';
      slotButton(slot?.id??'empty-'+i,i+2,slot?(slot.name||mount.name):'Ô trống',detail,mount);
    });
    const previewTier=animal && tab==='path' ? inspectingTier??animal.tier : undefined;
    const previewMount=previewTier?(deer?deerMounts:craneMounts)[previewTier-1]:mount;
    void preview.show(previewMount,hero.player,previewTier?
      {...animal,tier:previewTier,ribbon:previewTier===animal.tier&&animal.ribbon}:animal);
    const inspecting=Boolean(previewTier && previewTier!==animal.tier);
    setText(find('[data-mount-species]'),inspecting?`Xem trước · Bậc ${previewTier}/5`
      :animal?`${mount.name} · Bậc ${animal.tier}/5`:isCon?'Thú cưỡi Bắc Minh':'Chuồng thú');
    setText(find('[data-mount-name]'),inspecting?previewMount.name:animal?(animal.name||mount.name):mount?.name??`Ô ${Number(chosen.slice(6))+2} còn trống`);
    const badges=find('[data-mount-badges]');
    badges.replaceChildren();
    for (const label of (inspecting?[]:[riding?'Đang cưỡi':'',defaultMount?'Mặc định':'',isActive?(deer?'Lộc đang dùng':'Hạc đang dùng'):'',animal?.deployed?'Đang xuất chiến':'']).filter(Boolean)) {
      badges.append(element('span',label,'mount-badge'));
    }
    metrics.replaceChildren();
    if (mount && !inspecting) {
      if (animal) fact(metrics,'Cấp độ',`${animal.level}/50`);
      fact(metrics,'Tốc độ cưỡi',percent.format(mount.speedMultiplier-1+(deer?deerSpeedBonus(deer):bird?craneSpeedBonus(bird):0)));
      if (animal) fact(metrics,'Tư chất',number.format(animal.aptitude));
    }
    action.hidden=!mount || inspecting;
    action.disabled=busy || hero.hp<=0 || Boolean(animal&&!isActive&&mounted);
    setText(action,animal&&!isActive?(deer?'Chọn Lộc này':'Chọn Hạc này'):mounted?'Xuống '+getMount(hero.mounted).name:'Cưỡi '+(mount?.name??''));
    find('[data-mount-hotkey]').hidden=!defaultMount || inspecting || !mount;
    collapse.hidden=!mount;
    tabs.hidden=!animal;
    for (const item of tabs.children) {
      item.disabled=busy;
      item.setAttribute('aria-pressed',String(tab===item.dataset.mountTab));
    }

    const focused=controls.contains(document.activeElement)?document.activeElement?.dataset.mountKey:undefined;
    controls.replaceChildren();
    if (bird && !isActive) {
      const hint=element('p',isMounted(hero.mounted)
        ?'Hãy xuống thú cưỡi để chuyển sang quản lý Hạc này.'
        :'Bạn đang xem Hạc khác. Chọn Hạc này để bồi dưỡng hoặc dùng kỹ năng.','mount-callout');
      controls.append(hint);
    }
    if (deer) deerContent(deer,stock,isActive,index);
    else {
      if (tab==='overview') overview(bird,isCon,activeBird,isActive,stock,index);
      if (tab==='training') training(bird,stock,isActive);
      if (tab==='path') path(bird,stock,isActive);
      if (tab==='skills') skills(bird,stock,isActive);
      if (tab==='talents') talents(bird,isActive);
      if (tab==='gear') gearPage(bird,stock,isActive);
    }
    if (focused) controls.querySelector(`[data-mount-key="${CSS.escape(focused)}"]:not(:disabled)`)?.focus({preventScroll:true});
  }

  action.addEventListener('click',async()=>{
    const {mount,bird,deer,isActive}=viewed??{};
    if (!mount || busy) return;
    if (bird&&!isActive) { await perform('select-crane',bird.id); return; }
    if (deer&&!isActive) { await perform('select-deer',deer.id); return; }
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
