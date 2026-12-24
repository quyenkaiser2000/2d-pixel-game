import {wardrobePreview} from '../characters/heroine-previews.js';
import {equippedHuntLook} from '../characters/hunt-cosmetics.js';
import {equipmentSlots,getEquipmentItem,getEnhancedItemStats} from '../characters/equipment.js';
import {spiritRoots,spiritRootColors} from '../characters/spirit-roots.js';
import {drawNameplate} from '../characters/nameplate.js';
import {showItemImage} from './equipment-panel.js';
import {socialScene} from './social-scene.js';

const number=n=>Number(n??0).toLocaleString('vi-VN');
function node(tag,text='') {
  const n=document.createElement(tag);
  n.textContent=text;
  return n;
}

function bindProfile(openDialog,stats) {
  const dialog=node('dialog');
  dialog.id='peer-profile';
  dialog.className='hud-dialog';
  dialog.setAttribute('aria-labelledby','peer-heading');
  dialog.innerHTML=`<header class="hud-dialog-heading"><i class="hud-shortcut-icon"></i>
    <h2 id="peer-heading">Thông tin đạo hữu</h2><button class="hud-dialog-close" aria-label="Đóng thông tin">×</button></header>
    <div class="peer-layout"><section class="peer-art rank-profile">
      <canvas hidden aria-hidden="true"></canvas><strong></strong><span></span><img alt=""><b></b>
    </section>
    <section class="peer-details"><div class="peer-roots"></div><h3>Trang bị đang mặc</h3>
    <div class="peer-items"></div><div class="peer-stats" aria-live="polite"></div></section></div>`;
  document.body.append(dialog);
  const find=s=>dialog.querySelector(s);
  find('button').onclick=()=>dialog.close();
  const plate=find('.peer-art canvas');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let animation;
  dialog.onclose=()=>cancelAnimationFrame(animation);
  function identity(c,state) {
    const art=find('.peer-art');
    art.querySelector('img').src=wardrobePreview(c).figure;
    art.querySelector('strong').textContent=c.name;
    art.querySelector('span').textContent=c.realm;
    art.querySelector('b').textContent='Chiến lực '+number(c.power);

    // Only replace the plain name when the player has equipped a decoration.
    const frame=equippedHuntLook(state,'frame');
    const achievement=equippedHuntLook(state,'title')??state.achievement;
    const towerTitle=state.adornment?.title;
    const decorated=Boolean(frame || achievement || towerTitle);
    plate.hidden=!decorated;
    art.classList.toggle('has-regalia',decorated);
    if (!decorated) return;
    const ctx=plate.getContext('2d');
    plate.width=264;
    plate.height=(frame?64:34)+(towerTitle || achievement?62:0);
    ctx.scale(2,2);
    function paint(now) {
      if (!dialog.open) return;
      ctx.clearRect(0,0,plate.width/2,plate.height/2);
      drawNameplate(ctx,{name:c.name,frame,achievement,towerTitle},66,plate.height/2+49,
        {now:now/1000,reducedEffects:reduced.matches});
      animation=requestAnimationFrame(paint);
    }
    animation=requestAnimationFrame(paint);
  }
  return {dialog,show(c,state) {
    const items=find('.peer-items'),info=find('.peer-stats'),roots=find('.peer-roots');
    items.replaceChildren();
    roots.replaceChildren(node('b','Linh căn'));
    for (const root of spiritRoots.filter(r=>c.roots.includes(r.id))) {
      const chip=node('span',root.name),img=node('img');
      img.alt='';
      img.src=new URL('../../assets/ui/linh-can/'+root.id+'.png',import.meta.url).href;
      chip.style.color=spiritRootColors[root.id];
      chip.prepend(img);
      roots.append(chip);
    }
    if (!c.roots.length) roots.append('Chưa thức tỉnh');
    let first;
    for (const slot of equipmentSlots) {
      const item=c.gear.find(g=>getEquipmentItem(g.id)?.slot===slot.id);
      const b=node('button');
      items.append(b);
      if (!item) {
        b.disabled=true;
        const outline=node('img'),label=node('span',slot.label);
        outline.alt='';
        showItemImage(outline,getEquipmentItem('hoang-ha-'+slot.id));
        label.append(node('small','Trống'));
        b.append(outline,label);
        continue;
      }
      const gear=getEquipmentItem(item.id),img=node('img');
      const label=gear.name+(item.level?' +'+item.level:'');
      img.alt='';
      showItemImage(img,gear);
      b.append(img,node('span',label));
      b.setAttribute('aria-pressed','false');
      b.onclick=()=>{
        for (const n of items.children) if (!n.disabled) n.setAttribute('aria-pressed',String(n===b));
        info.replaceChildren(node('strong',slot.label+' · '+gear.qualityLabel));
        for (const [key,v] of Object.entries(getEnhancedItemStats({},gear,item.level))) {
          if (v) info.append(node('span',(stats[key]??key)+' +'+v));
        }
      };
      first??=b;
    }
    info.textContent='Chưa mặc trang bị';
    first?.click();
    identity(c,state);
    openDialog(dialog);
  }};
}

// Selection is independent of the PvP lock and can never steer attacks.
export function bindPlayerTarget({presence,getHero,openDialog,relation,canInvite,chat,stats}) {
  const profile=bindProfile(openDialog,stats);
  const card=node('section');
  card.id='peer-target';
  card.hidden=true;
  card.setAttribute('aria-label','Đạo hữu đang chọn');
  card.innerHTML=`<button class="hud-portrait" aria-label="Tương tác với đạo hữu" aria-expanded="false" aria-controls="peer-actions"><span></span></button>
    <div class="peer-meta"><strong></strong><small></small><div class="peer-hp"><i></i><span></span></div><b></b></div>
    <button class="peer-dismiss" aria-label="Bỏ chọn đạo hữu">×</button>
    <div id="peer-actions" hidden></div><output hidden role="status"></output>`;
  document.querySelector('.hud-center').append(card);
  const find=s=>card.querySelector(s);
  const portrait=find('.hud-portrait'),menu=find('#peer-actions'),notice=find('output');
  let map,serial=0,pending,feedback,timeout,actionTimeout;
  const state=()=>presence.remotes().get(socialScene.selected)?.state;
  const hpBar=find('.peer-hp i'),hpValue=find('.peer-hp span');
  let rendered;
  function renderMeta(c) {
    if (rendered && ['appearance','skin','n','r','cp','h','mh'].every(k=>rendered[k]===c[k])) return;
    rendered=c;
    const image=wardrobePreview({appearance:c.appearance??'male',skin:c.skin}).portrait;
    portrait.querySelector('span').style.backgroundImage='url("'+image+'")';
    find('strong').textContent=c.n;
    find('small').textContent=c.r;
    hpBar.style.width=Math.min(100,100*Math.max(0,c.h)/(c.mh||1))+'%';
    hpValue.textContent=number(c.h)+' / '+number(c.mh);
    find('b').textContent='Chiến lực '+number(c.cp);
  }
  function closeMenu() {
    serial++;
    clearTimeout(timeout);
    menu.hidden=true;
    portrait.setAttribute('aria-expanded','false');
  }
  function clear() {
    closeMenu();
    socialScene.selected=null;
    clearTimeout(actionTimeout);
    pending=null;
    notice.hidden=card.hidden=true;
    if (profile.dialog.open) profile.dialog.close();
  }
  function notify(message) {
    notice.textContent=message;
    notice.hidden=false;
    clearTimeout(feedback);
    feedback=setTimeout(()=>notice.hidden=true,3000);
  }
  function update() {
    const c=state(),hero=getHero();
    if (!c || !hero || map!==presence.map() || Math.hypot(c.x-hero.x,c.y-hero.y)>420) {
      clear();
      return false;
    }
    renderMeta(c);
    return true;
  }
  function relationMatches(contacts,{id,op}) {
    const kind=contacts.find(c=>c.id===id)?.kind;
    return kind && kind===(op==='accept'?'friend':op);
  }
  function request(op,id,success) {
    closeMenu();
    const packet=op==='field'?{op,action:'invite',target:id}:{op,target:id};
    if (!presence.social(packet)) return notify('Đang kết nối lại…');
    pending={op,success,id};
    notify('Đang gửi…');
    clearTimeout(actionTimeout);
    actionTimeout=setTimeout(()=>{pending=null;notify('Chưa nhận được phản hồi.');},6000);
  }
  function option(icon,label,run) {
    const b=node('button',label);
    const mark=node('i',icon);
    mark.setAttribute('aria-hidden','true');
    b.prepend(mark);
    b.disabled=!run;
    b.onclick=()=>{if (update()) run();};
    menu.append(b);
  }
  function actions(c) {
    menu.replaceChildren();
    option('◈','Thông tin',()=>{closeMenu();profile.show(c,state());});
    option('✉','Trò chuyện',()=>{closeMenu();chat(c);});
    const kind=relation(c.id);
    if (kind==='request') option('✦','Đồng ý kết bạn',()=>request('accept',c.id,'Đã kết bạn'));
    else if (kind) option('✓',kind==='friend'?'Đã là hảo hữu':'Đã gửi lời mời');
    else option('＋','Kết bạn',()=>request('invite',c.id,'Đã gửi lời mời kết bạn'));
    option('⚑','Mời tổ đội',canInvite(c)?()=>request('field',c.id):null);
    option('⊘','Chặn',()=>{
      menu.replaceChildren(node('p','Chặn '+c.name+' và gỡ kết bạn nếu có?'));
      option('✓','Xác nhận chặn',()=>request('block',c.id,'Đã chặn'));
      option('‹','Quay lại',()=>actions(c));
    });
  }
  portrait.onclick=()=>{
    if (!menu.hidden) return closeMenu();
    if (!update() || pending) return;
    notice.hidden=true;
    portrait.setAttribute('aria-expanded','true');
    menu.hidden=false;
    menu.textContent='Đang tải…';
    const selection=++serial;
    if (!presence.social({op:'inspect',actor:socialScene.selected,selection})) {
      closeMenu();notify('Đang kết nối lại…');return;
    }
    timeout=setTimeout(()=>{closeMenu();notify('Chưa nhận được hồ sơ. Hãy thử lại.');},5000);
  };
  find('.peer-dismiss').onclick=clear;
  document.addEventListener('pointerdown',e=>{
    if (!menu.hidden && !card.contains(e.target)) closeMenu();
  },true);
  card.onkeydown=e=>{if (e.key==='Escape') {e.stopPropagation();closeMenu();portrait.focus();}};
  return {
    showMember(c) {
      clear();
      profile.show(c,{});
    },
    open:()=>profile.dialog.open,
    select(actor) {
      clear();
      map=presence.map();
      socialScene.selected=actor;
      if (update()) card.hidden=false;
    },
    tick(available,hidden,fighting) {
      if (socialScene.selected==null) return;
      if (!available) return clear();
      if (update()) {
        card.hidden=hidden;
        portrait.disabled=!!fighting;
        if ((hidden || fighting) && !menu.hidden) closeMenu();
      }
    },
    receive(data) {
      if ('selection' in data) {
        if (serial===data.selection && update()) {
          clearTimeout(timeout);
          if (data.profile) actions(data.profile);
          else {closeMenu();notify(data.error);}
        }
        return true;
      }
      const confirmed=pending && data.contacts && relationMatches(data.contacts,pending);
      if (pending && (data.error || (pending.op==='field'?data.partyNote:confirmed))) {
        notify(data.error || data.partyNote || pending.success);
        pending=null;
        clearTimeout(actionTimeout);
      }
      return false;
    }
  };
}
