import {preloadConPair} from '../characters/con-pair-art.js';
import {conMount,craneMounts,isMounted} from '../characters/mounts.js';
import {craneBait,craneFood,craneFeather,craneProfile,craneTraits,craneTraitNotes,craneTalents,craneHighTalents,
  craneXpThresholds,craneEvolutions,craneSkills,craneGear,craneAttributes,craneRoutes,craneSpeedBonus,craneJourney,mountSlotCount,craneAptitude,craneEvolutionTrialDone} from '../characters/crane.js';
import {setText} from './hud.js';

const pages={profile:'Hồ sơ',path:'Tiến hóa',skills:'Kỹ năng',talents:'Thiên phú',gear:'Trang bị'};
const element=(tag,text)=>{
  const node=document.createElement(tag);
  if (text) node.textContent=text;
  return node;
};
function button(label,run,disabled=false) {
  const node=element('button',label);
  node.type='button';
  node.disabled=disabled;
  node.addEventListener('click',run);
  return node;
}
const skillText={
  'thanh-phong':'Giải làm chậm PvE, tăng 15% tốc độ trong vài giây.',
  'vu-ho':'Tạo khiên chặn sát thương từ quái. Sinh lực và Linh Vũ tăng lượng khiên.',
  'dan-phong':'Đánh dấu vị trí. Dùng lại để trở về trong phạm vi 100 bước và cần đường thông.'
};
const progressFor=(bird,route)=>route.escort ? bird.escort>route.escort : bird.routes.includes(route.id);

export function bindMountPanel(panel,{toggleMount,craneGuide,craneAction,craneOnline,craneLive,craneOpen}) {
  const find=selector=>panel.querySelector(selector);
  const action=find('[data-mount-toggle]');
  const status=find('[data-mount-status]');
  const active=find('[data-mount-riding]');
  const image=find('[data-mount-image]');
  const controls=find('[data-crane-controls]');
  const speed=new Intl.NumberFormat('vi-VN',{style:'percent',signDisplay:'always',maximumFractionDigits:1});
  const number=new Intl.NumberFormat('vi-VN');
  const slots=find('[data-mount-slots]');
  let hero, chosen='con', page='profile', busy=false, confirming;

  const mountFor=bird=>craneMounts[(bird?.tier??1)-1];
  const nameOf=bird=>bird.name||mountFor(bird).name;
  const stable=()=>hero.player.journeys[craneJourney];

  const note=text=>controls.append(element('p',text));
  const add=(label,run,disabled)=>controls.append(button(label,run,busy||disabled));
  async function perform(id,targetId) {
    if (busy) return;
    busy=true;
    setText(status,'');
    render();
    try {
      const birdId=craneProfile(hero.player)?.id;
      const result=await craneAction({action:'crane',id,targetId,birdId});
      if (result && id==='release-crane') {
        chosen='empty-'+confirming.index;
        confirming=undefined;
      }
      setText(status,result?.message??'Đang ghi tiến độ, thử lại sau.');
    } catch (error) { setText(status,error.message); }
    finally { busy=false; render(); }
  }
  const command=(id,label,disabled)=>add(label,()=>perform(id),disabled);
  const guide=(id,label)=>add(label,()=>craneGuide(id));

  function profilePage(bird,stock) {
    const next=craneXpThresholds[Math.min(49,bird.level)];
    const base=craneXpThresholds[bird.level-1];
    note(`Cấp ${bird.level}/50 · ${craneTraits[bird.trait]} · Thân mật ${bird.bond}/100`);
    const progress=element('progress');
    progress.max=Math.max(1,next-base);
    progress.value=bird.level===50?1:bird.xp-base;
    progress.setAttribute('aria-label','Kinh nghiệm đến cấp kế tiếp');
    controls.append(progress);
    note(craneTraitNotes[bird.trait]);
    const form=element('form');
    form.className='crane-rename';
    const input=element('input');
    input.placeholder='Tên riêng của Hạc';
    input.setAttribute('aria-label','Tên riêng của Hạc');
    input.value=bird.name;
    input.maxLength=24;
    input.disabled=busy;
    const save=element('button','Đặt tên');
    save.disabled=busy;
    form.append(input,save);
    form.addEventListener('submit',event=>{ event.preventDefault(); void perform('rename',input.value); });
    controls.append(form);
    command('feed',`Cho ăn · ${stock[craneFood]??0}`,!stock[craneFood] || bird.level===50 && bird.bond===100);
    guide('hac-bai-lau','Tới bãi lau');
    if (bird.tier>=3) {
      command(bird.deployed?'recall':'deploy',bird.deployed?'Thu Hạc về':'Triệu Hạc PvE',!bird.deployed&&isMounted(hero.mounted));
      command('train',`Ghi nhận luyện tập · ${craneLive()?.craneTraining??0}`,!craneLive()?.craneTraining);
    }
    note(`Điểm tiềm năng còn lại ${bird.points}`);
    for (const [id,label] of Object.entries(craneAttributes)) command('point-'+id,`${label} ${bird.attributes[id]}  +`,!bird.points);
  }

  function pathPage(bird,stock) {
    const next=craneEvolutions[bird.tier-1];
    if (next) {
      note(`Lên ${craneMounts[bird.tier].name} · Cấp ${bird.level}/${next.level} · Lông Hạc Rụng ${stock[craneFeather]??0}/${next.feathers} · ${next.name} ${craneEvolutionTrialDone(bird) && stock[next.item]>0?1:0}/1`);
      guide('hac-bai-dap','Tới bãi đáp tiến hóa');
      if (bird.tier===1 && !bird.healed) guide(next.trial,'Đi chăm sóc Hạc bị thương');
      if (bird.tier===3 && !bird.elite) guide(next.trial,'Tới bãi thử thách Trấn Gió');
      if (bird.tier===4 && !bird.escort) guide(next.trial,'Tới điểm bắt đầu hộ tống');
      if (bird.tier===4 && bird.escort===3) guide('hac-bao-ve-bai-dap','Tới bãi cần bảo vệ');
    } else note(bird.ribbon?'Đã mở vệt gió Tiên Hạc.':'Hoàn thành Tiên Lộ để mở vệt gió khi bay.');
    if (bird.tier>=2) {
      note('Cưỡi Hạc, đứng sát luồng gió và nhấn E.');
      for (const route of craneRoutes.filter(route=>bird.tier>=route.tier &&
        (!route.escort || bird.escort>=route.escort))) {
        const done=progressFor(bird,route);
        const landed=craneLive()?.craneLandings?.includes(route.id);
        if (landed&&!done) command('land-'+route.id,'Ghi nhận '+route.name);
        else guide(route.id,route.name+(done?' · Đã qua':''));
      }
    }
  }

  function skillPage(bird,stock) {
    if (bird.tier<3) { note('Bạch Hạc mở chế độ Chiến và kỹ năng hỗ trợ PvE.'); return; }
    note('Xuống thú cưỡi, triệu Hạc rồi nhấn G hoặc chạm nút Hạc để dùng kỹ năng.');
    note(`Luyện tập ${bird.practice} · Tự hạ quái ở Khe Trúc hoặc hoàn thành tuyến gió mới.`);
    if (bird.tier>=4) note('Từ Vân Hạc, luyện cùng Hạc và ghé bãi lau cho thêm kinh nghiệm.');
    for (const skill of craneSkills) {
      const learned=bird.skills.includes(skill.id);
      const studied=bird.manuals.includes(skill.id);
      note(`${skill.name} · ${skillText[skill.id]}`);
      if (bird.tier<skill.tier) { note('Mở ở '+craneMounts[skill.tier-1].name); continue; }
      if (learned) command('equip-skill:'+skill.id,bird.support===skill.id?'Đang dùng':'Chọn '+skill.name,bird.support===skill.id);
      else if (studied) command('learn:'+skill.id,`Học ${skill.name} · ${bird.practice}/${skill.practice}`,bird.practice<skill.practice);
      else command('study:'+skill.id,'Đọc bí kíp '+skill.name,!stock[skill.manual]);
    }
  }

  function talentPage(bird) {
    if (bird.tier<2) { note('Thiên phú mở từ Linh Hạc.'); return; }
    note('Thuận Phong đổi bãi đáp để bay xa hơn. Hồi Phong giảm 3 giây hồi Đạp Gió.');
    for (const index of [1,2]) command('talent-'+index,craneTalents[index],bird.talent===index);
    if (bird.tier>=4) {
      note('Vũ Dực giảm 2,5 giây hồi kỹ năng hỗ trợ. Thanh Âm kéo dài hiệu lực.');
      for (const index of [1,2]) command('high-talent-'+index,craneHighTalents[index],bird.highTalent===index);
    }
  }

  function gearPage(bird) {
    if (bird.tier<4) { note('Vân Hạc mở Yên Hạc và Linh Vũ.'); return; }
    note('Yên Hạc tăng tốc khi cưỡi. Linh Vũ tăng hiệu lực kỹ năng hỗ trợ.');
    for (const gear of craneGear) {
      note(bird.gear[gear.id]?`${gear.name} · Bậc ${bird.gear[gear.id]}/4`:`${gear.name} · Chưa chế tạo`);
      if (bird.gear[gear.id]) command('equip-gear:'+gear.id,bird.gearOn.includes(gear.id)?'Tháo '+gear.name:'Trang bị '+gear.name);
    }
    add('Chế tạo',()=>craneOpen('craft'));
    add('Rèn đồ',()=>craneOpen('enhancement'));
  }

  function choose(id) {
    chosen=id;
    confirming=undefined;
    setText(status,'');
    render();
    slots.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
  }

  function slotButton(id,numberInList,name,detail,mount) {
    const label=element('span');
    label.append(element('strong',name),element('small',detail));
    const icon=element(mount?'img':'span');
    icon.className='mount-slot-icon';
    if (mount) { icon.src=mount.portrait; icon.alt=''; }
    else { icon.textContent='+'; icon.setAttribute('aria-hidden','true'); }
    const choice=button('',()=>choose(id),busy);
    choice.append(icon,label);
    choice.setAttribute('aria-label',`Ô ${numberInList}. ${name}. ${detail}`);
    choice.setAttribute('aria-pressed',String(chosen===id));
    slots.append(choice);
  }

  function releaseControl(bird,index) {
    const blocked=isMounted(hero.mounted) || bird.deployed;
    if (confirming?.id===bird.id) {
      note(`Thả ${nameOf(bird)} ở ô ${index+2}? Cấp độ, kỹ năng và đồ Hạc đã rèn của con này sẽ mất.`);
      add('Xác nhận thả Hạc',()=>perform('release-crane',bird.id),blocked);
      add('Giữ lại',()=>{ confirming=undefined; render(); });
      return;
    }
    add('Thả Hạc',()=>{ confirming={id:bird.id,index}; render(); },blocked);
  }

  function render() {
    if (!hero) return;
    const activeBird=craneProfile(hero.player);
    const roster=Array.from({length:mountSlotCount-1},(_,index)=>stable()?.slots[index]??null);
    let index=roster.findIndex(bird=>bird?.id===chosen);
    if (chosen!=='con' && index<0) {
      const vacant=roster.findIndex((bird,slot)=>!bird && chosen==='empty-'+slot);
      if (vacant<0) chosen=activeBird?.id??'con';
      index=roster.findIndex(bird=>bird?.id===chosen);
    }
    const isCon=chosen==='con';
    const record=roster[index];
    const bird=record?craneProfile(hero.player,record):undefined;
    const isActive=Boolean(bird && bird.id===activeBird?.id);
    const stock=hero.player.equipment.materials;
    const mount=isCon?conMount:mountFor(bird);
    const occupied=roster.filter(Boolean).length+1;
    setText(find('[data-mount-count]'),`${occupied}/${mountSlotCount} ô đã dùng`);
    slots.replaceChildren();
    slotButton('con',1,conMount.name,'Có sẵn',conMount);
    roster.forEach((slot,position)=>{
      const id=slot?.id??'empty-'+position;
      const detail=slot?`${slot.id===activeBird?.id?'Đang chọn · ':''}Tư chất ${number.format(craneAptitude(slot))}`:'Có thể thuần hóa';
      slotButton(id,position+2,slot?nameOf(slot):'Ô trống',detail,slot?mountFor(slot):undefined);
    });
    setText(find('[data-mount-name]'),isCon?mount.name:bird?.name?`${bird.name} · ${mount.name}`
      :bird?mount.name:`Ô ${Number(chosen.slice(6))+2} · Trống`);
    const aptitude=find('[data-mount-aptitude]');
    aptitude.hidden=!bird;
    setText(aptitude.querySelector('b'),bird?number.format(bird.aptitude):'');
    find('[data-mount-travel]').hidden=!isCon && !bird;
    setText(find('[data-mount-speed]'),speed.format(mount.speedMultiplier-1+(bird?craneSpeedBonus(bird):0)));
    image.src=mount.portrait;
    image.alt=mount.name;
    active.hidden=(!isCon && !isActive) || hero.mounted!==mount.id;
    action.hidden=!isCon && !isActive;
    setText(action,isMounted(hero.mounted)?'Xuống thú đang cưỡi':'Cưỡi '+mount.name);
    action.disabled=busy || hero.hp<=0;
    controls.replaceChildren();
    if (isCon) {
      if (activeBird && activeBird.selected!=='con') command('select-con','Đặt Côn làm thú mặc định');
      return;
    }
    if (!craneOnline()) { note('Đăng nhập để thuần hóa và nuôi Hạc.'); return; }
    if (!bird) {
      const bait=Boolean(stock[craneBait]);
      note(bait?'Bạn đã có mồi. Tới đàn Dã Hạc ở Khê Trúc để chọn con muốn bắt.'
        :'Đến bãi thuần hóa ở Khê Trúc để lấy mồi.');
      guide(bait?'hac-than-phap':'hac-ba-o',bait?'Đến đàn Hạc':'Tới bãi thuần hóa');
      return;
    }
    if (!isActive) {
      note(`Cấp ${bird.level} · ${craneTraits[bird.trait]}`);
      add('Chọn Hạc này',()=>perform('select-crane',bird.id),isMounted(hero.mounted));
      releaseControl(bird,index);
      return;
    }
    const navigation=element('nav');
    navigation.className='crane-nav';
    navigation.setAttribute('aria-label','Quản lý Hạc');
    for (const [id,name] of Object.entries(pages)) {
      const choice=button(name,()=>{ page=id; confirming=undefined; render(); },busy);
      choice.setAttribute('aria-pressed',String(page===id));
      navigation.append(choice);
    }
    controls.append(navigation);
    if (bird.selected!=='hac') command('select-hac','Đặt Hạc làm thú mặc định');
    if (page==='profile') {
      profilePage(bird,stock);
      releaseControl(bird,index);
    }
    if (page==='path') pathPage(bird,stock);
    if (page==='skills') skillPage(bird,stock);
    if (page==='talents') talentPage(bird);
    if (page==='gear') gearPage(bird);
  }

  action.addEventListener('click',async()=>{
    if (!hero || busy) return;
    const bird=craneProfile(hero.player);
    if (chosen!=='con' && bird?.id!==chosen) return;
    const mount=chosen==='con'?conMount:mountFor(bird);
    busy=true;
    render();
    try {
      if (!await toggleMount(mount.id)) setText(status,'Chưa thể cưỡi lúc này.');
    } finally { busy=false; render(); }
  });
  return view=>{
    hero=view;
    if (view.mounted) chosen=craneMounts.some(mount=>mount.id===view.mounted)?craneProfile(view.player)?.id??'con':'con';
    if (chosen==='con') void preloadConPair(view.player);
    render();
  };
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
      const costs=mode==='forge'?gear.cost:{[gear.enhance]:rank,[craneFeather]:rank*2};
      const stock=hero.player.equipment.materials;
      box.append(element('p',Object.entries(costs).map(([id,amount])=>`${names[id]} ${stock[id]??0}/${amount}`).join(' · ')));
      box.append(button(mode==='forge'?gear.name:`${gear.name} · ${rank} → ${rank+1}`,async()=>{
        busy=true;
        render();
        try { message=(await craneAction({action:'crane',id:mode+':'+gear.id}))?.message??'Đang ghi tiến độ.'; }
        catch(error) { message=error.message; }
        finally { busy=false; render(); }
      },busy||Object.entries(costs).some(([id,amount])=>(stock[id]??0)<amount)));
    }
    if (!box.querySelector('button')) box.append(element('p',mode==='forge'?'Đã chế tạo đủ trang bị Hạc.':'Hiện chưa có món có thể rèn.'));
    if (message) box.append(element('p',message));
  }
  return view=>{ hero=view; render(); };
}
