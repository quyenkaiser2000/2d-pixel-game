import {preloadConPair} from '../characters/con-pair-art.js';
import {conMount,craneMounts,isMounted} from '../characters/mounts.js';
import {craneBait,craneFood,craneFeather,craneQuill,craneProfile,craneTraits,craneTraitNotes,craneTalents,craneXpThresholds} from '../characters/crane.js';
import {setText} from './hud.js';

export function bindMountPanel(panel,{toggleMount,craneGuide,craneAction,craneOnline}) {
  const find=selector=>panel.querySelector(selector);
  const action=find('[data-mount-toggle]');
  const status=find('[data-mount-status]');
  const active=find('[data-mount-riding]');
  const image=find('[data-mount-image]');
  const controls=find('[data-crane-controls]');
  const speed=new Intl.NumberFormat('vi-VN',{style:'percent',signDisplay:'always'});
  let hero, tab='con', busy=false;

  function button(label,run,disabled=false) {
    const node=document.createElement('button');
    node.type='button';
    node.textContent=label;
    node.disabled=busy || disabled;
    node.addEventListener('click',run);
    return node;
  }

  function note(text) {
    const node=document.createElement('p');
    node.textContent=text;
    controls.append(node);
  }

  function render() {
    if (!hero) return;
    const profile=craneProfile(hero.player);
    const stock=hero.player.equipment.materials;
    const mount=tab==='con'?conMount:craneMounts[(profile?.tier??1)-1];
    for (const tabButton of panel.querySelectorAll('[data-mount-tab]')) {
      tabButton.setAttribute('aria-pressed',String(tabButton.dataset.mountTab===tab));
      if (tabButton.dataset.mountTab==='crane') tabButton.textContent=profile?mountName(profile):'Nhánh Hạc';
    }
    setText(find('[data-mount-name]'),mount.name);
    setText(find('[data-mount-speed]'),speed.format(mount.speedMultiplier-1+(tab==='crane' && profile?.trait===1?.02:0)));
    image.src=mount.portrait;
    image.alt=mount.name;
    const riding=hero.mounted===mount.id;
    active.hidden=!riding;
    action.hidden=tab==='crane' && !profile;
    setText(action,isMounted(hero.mounted)?'Xuống thú đang cưỡi':'Cưỡi '+mount.name);
    action.disabled=busy || hero.hp<=0;
    controls.replaceChildren();
    if (tab==='con') return;
    if (!craneOnline()) { note('Đăng nhập để thuần hóa và nuôi Hạc.'); return; }
    if (!profile) {
      const hasBait=Boolean(stock[craneBait]);
      note(hasBait?'Bạn đã có mồi. Chọn một trong ba Dã Hạc có tố chất khác nhau tại Khe Trúc.':
        'Đến bãi thuần hóa ở Khe Trúc để lấy mồi và tìm Dã Hạc.');
      controls.append(button(hasBait?'Đến đàn Hạc':'Đường tới bãi thuần hóa',()=>craneGuide(hasBait?'hac-than-phap':'hac-ba-o')));
      return;
    }
    const progress=document.createElement('progress');
    progress.max=craneXpThresholds.at(-1);
    progress.value=profile.xp;
    progress.setAttribute('aria-label','Kinh nghiệm Hạc');
    note(`Cấp ${profile.level}/5 · ${craneTraits[profile.trait]} · ${profile.xp}/${progress.max} kinh nghiệm`);
    controls.append(progress);
    note(craneTraitNotes[profile.trait]);
    if (profile.tier===1) {
      note(`Đột phá cần cấp 5, Lông Hạc Rụng ${stock[craneFeather]??0}/6 và Linh Vũ Sơ Khai ${stock[craneQuill]??0}/1.`);
      controls.append(button(`Cho ăn · ${stock[craneFood]??0}`,()=>perform('feed'),!stock[craneFood] || profile.level===5),
        button('Tới bãi lau',()=>craneGuide('hac-bai-lau')));
      if (profile.level===5) controls.append(button(stock[craneQuill]?'Tới bãi đáp để tiến hóa':'Đi cứu Hạc bị thương',
        ()=>craneGuide(stock[craneQuill]?'hac-bai-dap':'hac-linh-vu')));
    } else {
      note('Đạp Gió · Cưỡi Linh Hạc, đến gần luồng gió ở Khe Trúc rồi nhấn E.');
      note('Thuận Phong bay xa hơn. Hồi Phong rút ngắn hồi chiêu.');
      for (const index of [1,2]) {
        const choice=button(craneTalents[index],()=>perform('talent-'+index),profile.talent===index);
        choice.setAttribute('aria-pressed',String(profile.talent===index));
        controls.append(choice);
      }
      controls.append(button('Đường tới luồng gió',()=>craneGuide('hac-luong-gio')));
    }
  }

  const mountName=profile=>craneMounts[profile.tier-1].name;
  async function perform(id) {
    if (busy) return;
    busy=true;
    setText(status,'');
    render();
    try { await craneAction({action:'crane',id}); }
    catch (error) { setText(status,error.message); }
    finally { busy=false; render(); }
  }

  for (const tabButton of panel.querySelectorAll('[data-mount-tab]')) {
    tabButton.addEventListener('click',()=>{ tab=tabButton.dataset.mountTab; setText(status,''); render(); });
  }

  action.addEventListener('click',async()=>{
    if (!hero || busy) return;
    const profile=craneProfile(hero.player);
    const mount=tab==='con'?conMount:craneMounts[(profile?.tier??1)-1];
    busy=true;
    render();
    try {
      if (!await toggleMount(mount.id)) setText(status,'Chưa thể cưỡi lúc này.');
    } finally { busy=false; render(); }
  });

  return view=>{
    hero=view;
    if (view.mounted) tab=craneMounts.some(mount=>mount.id===view.mounted)?'crane':'con';
    if (tab==='con') void preloadConPair(view.player);
    setText(status,'');
    render();
  };
}
