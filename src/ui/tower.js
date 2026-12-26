import {gradeMaterial} from './material-grade.js';
import {getEquipmentItem} from '../characters/equipment.js';
import {wardrobePreview} from '../characters/heroine-previews.js';
import {getSkillCatalog} from '../skills/skill-catalog.js';
import {guardianKind,hasGuardianArt,towerBosses,skillCooldown} from '../tower/enemies.js';
import {
  canAttempt,floorRewards,getTower,towerCosmetics,towerFloors,towerMilestones,towerShop,
  towerTimeLimit,towerUnlocked,weeklyChallenge
} from '../tower/progress.js';
import {storyScenes} from '../story/scenes.js';
import {materialIcon} from './loot-icons.js';
import {createTowerHud,towerClock,towerTime} from './tower-hud.js';
import {animateTowerPreview} from './tower-preview.js';

const tabs=[
  ['climb','Leo tháp'],['weekly','Thử thách tuần'],['achievements','Thành tích'],
  ['rank','Xếp hạng'],['shop','Thông Thiên Các']
];
const resetNote='Làm mới lúc 0 giờ thứ Hai, giờ Việt Nam.';
const number=new Intl.NumberFormat('vi-VN');
const skillNames=new Map(getSkillCatalog('kiem-tu').map(({id,name})=>[id,name]));
const cosmeticNotes={
  'so-nhap':'Danh hiệu khi chinh phục tầng 10.',
  'de-nhat':'Danh hiệu dành cho người đứng đầu thử thách tuần.',
  'truc-diep':'Lá trúc xoay quanh nhân vật.',
  'moc-anh':'Kiếm quang ngọc bích khi ra đòn.'
};
const icons={
  points:'thanh-lien-tu',
  'so-nhap':'an-kiem-dau','de-nhat':'an-hai-kinh','truc-diep':'truc-bi','moc-anh':'kiem-quang-bang-vu'
};

function node(tag,style='',text) {
  const element=document.createElement(tag);
  if(style) element.className=style;
  if(text!==undefined) element.textContent=text;
  return element;
}

function button(label,click,style='') {
  const action=node('button',style,label);
  action.type='button';
  action.addEventListener('click',click);
  return action;
}

function icon(id) {
  return materialIcon(icons[id]??id);
}

function rewards(items) {
  const list=node('ul','tt-gifts');
  for(const {id,name,amount} of items) {
    const item=node('li');
    item.append(icon(id),gradeMaterial(node('span','',name),id),node('b','','×'+number.format(amount)));
    list.append(item);
  }
  return list;
}

function guardianType(id) {
  if(id===10) return 'Trấn Tháp Chi Chủ';
  if(id===9) return 'Song thủ vệ';
  if(id>=6) return 'Thủ vệ tinh anh';
  if(id===5) return 'Đại thủ vệ';
  return 'Thủ vệ';
}

function bossInfo(parent,boss,level,weekly,complete,modifier,preview) {
  const skills=node('ul','tt-skills');
  const king=boss.kind==='king';
  const titleRow=node(king?'div':'h3',king?'tt-forms':'tt-section',king?'':'Kỹ năng');
  if(king) {
    const canvas=preview.querySelector('canvas');
    function choose(beast) {
      canvas.toggleAttribute('data-beast',beast);
      canvas.dispatchEvent(new Event('formchange'));
      for(const [i,b] of [...titleRow.children].entries()) b.setAttribute('aria-pressed',String(!!i===beast));
      for(const item of skills.children) item.hidden=item.hasAttribute('data-beast')!==beast;
    }
    titleRow.setAttribute('role','group');
    titleRow.setAttribute('aria-label','Xem hình dạng và kỹ năng');
    titleRow.append(button('Yêu Vương',()=>choose(false)),button('Chân thân',()=>choose(true)));
    titleRow.firstChild.setAttribute('aria-pressed','true');
    titleRow.lastChild.setAttribute('aria-pressed','false');
  }
  for(const skill of boss.skills) {
    const item=node('li');
    item.dataset.skill=skill.id;
    if(king && skill.unlock<=40) {
      item.hidden=true;
      item.dataset.beast='';
    }
    const heading=node('strong','',skill.name);
    const seconds=skillCooldown(skill,modifier);
    if(seconds) heading.append(node('small','','Hồi '+seconds.toLocaleString('vi-VN',{maximumFractionDigits:2})+'s'));
    if(king && !seconds) heading.append(node('small','','70% máu'));
    item.append(heading,node('span','',skill.description));
    skills.append(item);
  }
  const title=complete?'Đã nhận thưởng':weekly?'Thưởng tuần này':'Thưởng lần đầu';
  parent.append(titleRow,skills,node('h3','tt-section',title),
    rewards(floorRewards(level,weekly)));
}

function showProfile(entry) {
  const info=node('section','tt-profile');
  const art=node('img');
  const skin=wardrobePreview({appearance:entry.appearance==='female'?'female':'male',skin:entry.skin});
  art.src=skin.figure;
  art.alt=skin.name;
  const image=node('div','tt-portrait');
  image.append(art);
  const details=node('div','tt-profile-detail');
  details.append(node('h2','',entry.name),node('p','tt-muted',entry.tier),
    node('h3','tt-section','Trang bị'));
  const gear=(entry.equipment??[]).map(getEquipmentItem).filter(Boolean);
  for(const item of gear) {
    const line=node('div','tt-item-line');
    line.append(node('b','',item.name),node('span','tt-muted',item.qualityLabel));
    details.append(line);
  }
  if(!gear.length) details.append(node('p','tt-muted','Chưa trang bị'));
  const skills=(entry.skills??[]).map(id=>skillNames.get(id)??id);
  details.append(node('h3','tt-section','Kỹ năng'),node('p','',skills.join(' · ')||'Chưa chọn kỹ năng'),
    node('h3','tt-section','Linh thú'),node('p','',entry.mount||'Chưa có'));
  info.append(image,details);
  return info;
}

export function createTowerPanel({player,onStart,onExit,onAction,onRefresh,openDialog}) {
  const shell=document.querySelector('.game-shell')??document.body;
  const dialog=node('dialog','tower-dialog');
  dialog.id='tower-dialog';
  dialog.setAttribute('aria-labelledby','tt-title');
  const header=node('header','tt-header');
  const heading=node('h2','','Thông Thiên Tháp');
  heading.id='tt-title';
  const balance=node('span','tt-balance');
  const closeButton=button('×',()=>outcome?leave():close(),'tt-close');
  closeButton.setAttribute('aria-label','Đóng');
  header.append(heading,balance,closeButton);
  const nav=node('nav','tt-tabs');
  nav.setAttribute('aria-label','Thông Thiên Tháp');
  const content=node('div','tt-content');
  const status=node('div','tt-message');
  status.setAttribute('role','status');
  dialog.append(header,nav,content,status);
  const confirmation=node('dialog','tt-exit');
  const title=node('h2');
  title.id='tt-exit-title';
  const note=node('p');
  note.id='tt-exit-note';
  confirmation.setAttribute('aria-labelledby',title.id);
  confirmation.setAttribute('aria-describedby',note.id);
  const controls=node('div','tt-tools');
  const stay=button('Ở lại',()=>confirmation.close());
  stay.autofocus=true;
  controls.append(stay,button('Xác nhận',leave,'tt-primary'));
  confirmation.append(title,note,controls);
  shell.append(dialog,confirmation);
  const hud=createTowerHud(shell,()=>{
    if(!activeBattle || confirmation.open) return;
    if(openDialog) openDialog(confirmation);
    else confirmation.showModal();
  });
  let tab='climb',selection=1,weeklyRanking=false,look='so-nhap';
  let board,profile,outcome,stopPreview,weekTimer,statusTimer,battleBoss;
  let busy=false,disposed=false,activeBattle=false;
  let generation=0;
  const tabButtons=new Map();
  for(const [key,label] of tabs) {
    const control=button(label,()=>selectTab(key));
    nav.append(control);
    tabButtons.set(key,control);
  }

  function tell(message='',error=false) {
    clearTimeout(statusTimer);
    status.textContent=message;
    status.toggleAttribute('data-error',error);
    if(message) statusTimer=setTimeout(()=>status.textContent='',4000);
  }

  function release() {
    stopPreview?.();
    stopPreview=undefined;
    clearInterval(weekTimer);
    clearTimeout(statusTimer);
    generation++;
  }

  function close() {
    if(confirmation.open) confirmation.close();
    if(dialog.open) dialog.close();
    release();
  }

  function dismiss() {
    if(busy) return;
    if(profile) {
      profile=undefined;
      tab='rank';
      render();
    } else if(outcome) {
      leave();
    } else close();
  }

  function leave() {
    if(busy) return;
    if(confirmation.open) confirmation.close();
    onExit();
  }

  dialog.addEventListener('cancel',event=>{
    event.preventDefault();
    dismiss();
  });
  for(const eventName of ['keydown','keyup','wheel','pointerdown','pointerup']) {
    dialog.addEventListener(eventName,event=>event.stopPropagation());
    confirmation.addEventListener(eventName,event=>event.stopPropagation());
  }
  dialog.addEventListener('close',()=>{
    if(!dialog.open) release();
  });

  function display() {
    if(!dialog.open) {
      if(openDialog) openDialog(dialog);
      else dialog.showModal();
    }
    tell();
    render();
  }

  function refresh(data) {
    if(disposed) return;
    if(data?.tower) player.tower=data.tower;
    if(data?.board) board=data.board;
    if(dialog.open) render();
    if(data?.message && dialog.open) tell(data.message,data.ok===false);
  }

  async function load() {
    if(!onRefresh) return;
    const id=++generation;
    try {
      const data=await onRefresh();
      if(id===generation && data && !disposed) refresh(data);
    } catch(error) {
      if(id===generation && !disposed) tell(error.message,true);
    }
  }

  async function perform(callback,message) {
    if(busy || disposed) return;
    generation++;
    busy=true;
    dialog.setAttribute('aria-busy','true');
    content.inert=nav.inert=true;
    closeButton.disabled=true;
    tell(message);
    try {
      const response=await callback();
      if(disposed) return;
      tell();
      if(response) refresh(response);
    } catch(error) {
      if(!disposed) tell(error.message||'Chưa thể thực hiện, hãy thử lại.',true);
    } finally {
      busy=false;
      dialog.removeAttribute('aria-busy');
      content.inert=nav.inert=false;
      closeButton.disabled=false;
    }
  }

  function action(command) {
    return perform(()=>onAction(command),'Đang cập nhật…');
  }

  function start(floor,weekly) {
    return perform(async()=>{
      // Keep modal input capture during the map transition. On failure the
      // selected floor or result is still available with its error message.
      dialog.setAttribute('data-loading','');
      stopPreview?.();
      stopPreview=undefined;
      try { return await onStart(floor,weekly); }
      finally {
        dialog.removeAttribute('data-loading');
        if(dialog.open) render();
      }
    });
  }

  function selectTab(next) {
    tab=next;
    profile=undefined;
    const tower=getTower(player);
    if(next==='climb' || next==='weekly') {
      const mode=next==='weekly'?tower.weekly:tower;
      selection=Math.min(mode.highest+1,towerFloors);
    } else if(next==='achievements') look='so-nhap';
    else if(next==='shop') look='truc-diep';
    tell();
    render();
    if(next==='rank') void load();
  }

  function open(next='climb') {
    if(disposed) return;
    outcome=profile=undefined;
    weeklyRanking=next==='weekly';
    tab=next;
    const tower=getTower(player);
    selection=Math.min((weeklyRanking?tower.weekly:tower).highest+1,towerFloors);
    look=next==='shop'?'truc-diep':'so-nhap';
    display();
    void load();
    let week=tower.weekly.week;
    clearInterval(weekTimer);
    weekTimer=setInterval(()=>{
      const challenge=weeklyChallenge();
      if(challenge.week===week) return;
      week=challenge.week;
      board=undefined;
      selectTab(tab);
      if(tab!=='rank') void load();
    },15000);
  }

  function inspect(entry) {
    if(disposed || !entry) return;
    tab='rank';
    outcome=undefined;
    profile=entry;
    display();
    void load();
  }

  function stage(config,caption,comment) {
    const scene=node('section','tt-scene');
    const art=node('canvas');
    art.setAttribute('aria-label',caption);
    art.setAttribute('role','img');
    const captionArea=node('div','tt-caption');
    captionArea.append(node('h3','',caption),node('p','',comment));
    scene.append(art,captionArea);
    stopPreview=animateTowerPreview(art,config);
    return scene;
  }

  function climb(tower) {
    const weekly=tab==='weekly';
    const trial=weeklyChallenge();
    const mode=weekly?tower.weekly:tower;
    const scene=node('div','tt-climb');
    const stairs=node('div','tt-stairs');
    const list=node('div','tt-floor-list');
    const cap=node('h3','tt-stairs-title','Tầng tháp');
    cap.append(node('span','',mode.highest+' / '+towerFloors));
    stairs.append(cap,list);
    for(let level=towerFloors;level>=1;level--) {
      const index=weekly?trial.order[level-1]:level;
      const item=button('',()=>{
        selection=level;
        render();
      },'tt-floor');
      const state=mode.highest>=level?'done':mode.highest+1===level?'current':'locked';
      const label=node('div');
      label.append(node('b','','Tầng '+String(level).padStart(2,'0')),node('small','',towerBosses[index-1].name));
      item.dataset.state=state;
      item.setAttribute('aria-pressed',String(level===selection));
      const marker=node('i',state==='locked'?'hud-icon icon-lock':'tt-marker');
      marker.setAttribute('aria-label',{done:'Đã qua',current:'Đang mở',locked:'Chưa mở'}[state]);
      item.append(marker,label);
      list.append(item);
    }
    const id=weekly?trial.order[selection-1]:selection;
    const boss=towerBosses[id-1];
    const featured=hasGuardianArt(boss.kind);
    if(featured) scene.dataset.guardian=boss.kind;
    scene.classList.toggle('tt-detailed',featured && boss.kind!=='wolf');
    scene.classList.toggle('tt-four-skills',featured && boss.skills.length===4);
    scene.classList.toggle('tt-elite',featured && id>=6);
    const complete=selection<=mode.highest;
    const center=stage({floor:id},boss.name,boss.tip);
    const badge=node('div','tt-rank-label',guardianType(id));
    center.prepend(badge);
    const details=node('section','tt-details');
    const scroll=node('div','tt-detail-scroll');
    const info=node('div','tt-region');
    info.append(node('div','tt-kicker',weekly?trial.name:'Thanh Mộc Cảnh'),
      node('h2','','Tầng '+selection));
    const best=mode.times[selection];
    const limit=towerClock(towerTimeLimit/1000);
    if(featured) {
      const clock=node('div','tt-limit');
      clock.append(node('span','tt-muted','Giới hạn'),node('time','',limit));
      info.append(clock);
      if(best) info.append(node('p','tt-best','Kỷ lục cá nhân · '+towerTime(best)));
    } else info.append(node('p','tt-muted','Giới hạn '+limit+(best?' · Kỷ lục '+towerTime(best):'')));
    if(weekly) info.append(node('p','tt-trial',trial.description+' '+resetNote));
    scroll.append(info);
    bossInfo(scroll,boss,selection,weekly,complete,weekly && trial.modifier,center);
    const label=!towerUnlocked(player)?'Cần Luyện Khí tầng 3':
      selection>mode.highest+1?'Vượt tầng '+(selection-1)+' để mở':complete?'Khiêu chiến lại':'Khiêu chiến';
    const challenge=button(label,()=>start(selection,weekly),'tt-primary');
    challenge.disabled=!canAttempt(player,selection,weekly);
    details.append(scroll,challenge);
    scene.append(stairs,center,details);
    return scene;
  }

  function rankView() {
    if(profile) {
      const view=node('div','tt-inspect');
      view.append(button('‹  Xếp hạng',dismiss),showProfile(profile));
      return view;
    }
    const table=node('section','tt-board');
    const tools=node('div','tt-tools');
    for(const [weekly,label] of [[false,'Toàn máy chủ'],[true,'Tuần này']]) {
      const mode=button(label,()=>{
        weeklyRanking=weekly;
        render();
        void load();
      });
      mode.setAttribute('aria-pressed',String(weeklyRanking===weekly));
      tools.append(mode);
    }
    tools.append(button('Làm mới',()=>void load(),'tt-reload'));
    const note=weeklyRanking?'Hạng 1 nhận danh hiệu Đệ Nhất Thông Thiên. '+resetNote:
      board?.first?'Người đầu tiên vượt tầng 10 · '+board.first.name:'Chưa có người vượt tầng 10.';
    table.append(tools,node('p','tt-note',note));
    const list=node('div','tt-ranking');
    const labels=node('div','tt-ranking-row tt-column-head');
    for(const title of ['Hạng','Nhân vật','Cảnh giới','Tầng','Thời gian']) labels.append(node('b','',title));
    list.append(labels);
    const entries=board?.[weeklyRanking?'weekly':'permanent']??[];
    if(!entries.length) list.append(node('p','tt-empty',board?'Chưa có ai vượt tầng.':'Đang tải xếp hạng…'));
    entries.forEach((entry,i)=>{
      const row=button('',()=>{
        profile=entry;
        render();
      },'tt-ranking-row');
      row.dataset.place=i+1;
      row.toggleAttribute('data-own',entry.mine);
      row.append(node('b','','#'+(i+1)),node('strong','',entry.name+(entry.mine?' · Bạn':'')),
        node('span','',entry.tier),node('b','',entry.floor),node('time','',towerTime(entry.ms)));
      list.append(row);
    });
    table.append(list);
    return table;
  }

  function cosmeticView(tower) {
    const section=node('div','tt-cosmetics');
    const options=node('div','tt-offers');
    const shop=tab==='shop';
    if(shop) {
      options.append(node('p','tt-note',resetNote));
      for(const item of towerShop) {
        const bought=tower.weekly.purchases[item.id]??0;
        const owned=item.slot && tower.cosmetics.includes(item.id);
        const row=node('div','tt-offer');
        const copy=node('div');
        copy.append(node('strong','',item.name+(item.amount>1?' ×'+item.amount:'')));
        if(item.slot) {
          const preview=button('Xem thử',()=>{
            look=item.id;
            render();
          },'tt-link');
          preview.setAttribute('aria-pressed',String(item.id===look));
          copy.append(preview);
        } else copy.append(node('small','tt-muted','Còn '+(item.limit-bought)+' / '+item.limit+' lượt tuần này'));
        const exchange=button(owned?'Đã sở hữu':item.cost+' điểm',()=>action({type:'buy',id:item.id}));
        exchange.disabled=owned || bought>=item.limit || tower.points<item.cost || !towerUnlocked(player);
        row.append(icon(item.id),copy,exchange);
        options.append(row);
      }
    } else {
      options.append(node('h3','tt-section','Cột mốc leo tháp'));
      for(const milestone of towerMilestones) {
        const {floor,name}=milestone;
        const claimed=tower.claimed.includes(floor);
        const item=node('article','tt-milestone');
        const bar=node('div','tt-tools');
        bar.append(node('strong','','Tầng '+floor+' · '+name));
        const claim=button(claimed?'Đã nhận':'Nhận thưởng',()=>action({type:'claim',floor}));
        claim.disabled=claimed || tower.highest<floor;
        bar.append(claim);
        item.append(bar);
        if(floor===10) item.append(node('p','tt-muted','Mở danh hiệu vĩnh viễn.'));
        else item.append(rewards(milestone.rewards));
        options.append(item);
      }
    }
    options.append(node('h3','tt-section','Ngoại hình'));
    const list=node('div','tt-looks');
    for(const item of towerCosmetics) {
      const control=button(item.name,()=>{
        look=item.id;
        render();
      });
      control.setAttribute('aria-pressed',String(item.id===look));
      if(tower.equipped[item.slot]===item.id) control.append(node('span','tt-worn',' ✓'));
      list.append(control);
    }
    options.append(list);
    const selected=towerCosmetics.find(item=>item.id===look);
    const preview=stage({player,look},selected.name,cosmeticNotes[look]);
    const worn=tower.equipped[selected.slot]===look;
    const owns=tower.cosmetics.includes(look);
    const equip=button(worn?'Tháo':owns?'Trang bị':'Chưa sở hữu',
      ()=>action({type:'equip',slot:selected.slot,id:worn?'':look}),'tt-primary');
    equip.disabled=!owns;
    const demo=node('div','tt-demo');
    demo.append(preview,equip);
    section.append(options,demo);
    return section;
  }

  function trialScreen({won,reason,ms,grade,retry,heart}) {
    const body=node('section','tt-summary');
    if(!won) body.toggleAttribute('data-defeat',true);
    body.append(node('div','tt-kicker',heart?'Tâm cảnh · Tâm Ma':'Truyền thừa · Kiếm Vực'),
      node('h2','',heart?(won?'Đã vượt qua Tâm Ma':'Tâm Ma chưa tan'):won?'Lĩnh ngộ Kiếm Vực · '+grade:'Truyền thừa chưa thành'));
    if(Number.isFinite(ms)) body.append(node('time','',towerTime(ms)));
    body.append(node('p','',heart && won?'Tâm cảnh đã vững, cửa ải kế tiếp đã mở. Đột phá hỏng cũng không phải đấu lại.':won?'Kiếm Ảnh tan vào thân. Mở bộ chiêu để gán Kiếm Vực vào ô.':reason??''));
    if(won && !heart && grade==='Thượng') body.append(node('p','tt-note','Mở danh hiệu Truyền Nhân Kiếm Vực trong mục Thành tựu.'));
    if(!won) body.append(node('p','tt-muted',heart?'Không mất gì, có thể đấu lại ngay.':'Bí tịch vẫn còn, có thể vào lại ngay.'));
    const controls=node('div','tt-tools');
    controls.append(button(heart?'Về Linh Trì':'Rời truyền thừa',leave));
    if(!won) controls.append(button('Khiêu chiến lại',retry,'tt-primary'));
    body.append(controls);
    return body;
  }

  // Kết quả một cơ duyên: phần truyện ở lần thắng đầu, đồ rơi và cảm ngộ. Thắng thì cơ duyên tan nên không có nút đánh lại.
  // closed: nơi này hôm nay không vào lại được. left: các nơi còn cơ duyên trong ngày.
  function storyScreen({story,won,reason,closed,ms,loot,insight,first,solo,left,retry}) {
    const {title:place,label,texts,back}=storyScenes[story];
    const body=node('section','tt-summary');
    body.dataset.story=story;
    if(!won) body.toggleAttribute('data-defeat',true);
    body.append(node('div','tt-kicker',place+' · '+label),node('h2','',won?texts.won:closed?'Cơ duyên đã khép':texts.lost));
    if(!won) {
      body.append(node('p','',reason??''));
      if(!closed) body.append(node('p','tt-muted','Không mất gì, có thể vào lại ngay.'));
    } else {
      if(first) body.append(node('p','',texts.story));
      else body.append(node('time','',towerTime(ms)));
      const gifts=rewards((loot?.gifts??[]).map(({id,name,count})=>({id,name,amount:count})));
      if(first) {
        const keepsake=node('li','tt-keepsake');
        const picture=new Image(36,36);
        picture.alt='';
        picture.src=new URL(`../../assets/ui/ky-vat/${texts.icon}.png`,import.meta.url).href;
        keepsake.append(picture,node('span','',texts.keepsake),node('b','','Kỷ vật'));
        gifts.prepend(keepsake);
      }
      if(gifts.childElementCount) body.append(gifts);
      if(insight) body.append(node('p','tt-note',`Cảm ngộ: ${insight.name} · Tâm Đắc ${insight.count}, dễ tham ngộ hơn.`));
      body.append(node('p','tt-muted',solo?'Đăng nhập để nhận đồ rơi và cảm ngộ từ trận này.':loot?'Đồ tự vào túi khi trở ra '+back+'.':'Hôm nay đã nhận đủ lượt đồ ở nơi này.'));
      if(left) body.append(node('p','tt-muted',left.length?'Cơ duyên ở đây đã tan. Hôm nay còn '+left.join(', ')+'.':'Cơ duyên hôm nay đã gặp đủ, nửa đêm sẽ đổi nơi mới.'));
    }
    const again=!won && !closed;
    const controls=node('div','tt-tools');
    controls.append(button('Về '+back,leave,again?'':'tt-primary'));
    if(again) controls.append(button('Vào lại',retry,'tt-primary'));
    body.append(controls);
    return body;
  }

  function endScreen() {
    if(outcome.story) return storyScreen(outcome);
    if(outcome.trial) return trialScreen(outcome);
    const {floor,weekly,reason,won,seconds,ms,rewards:items}=outcome;
    const body=node('section','tt-summary');
    const subheading=weekly?'Thử thách tuần':'Thanh Mộc Cảnh';
    const featured=hasGuardianArt(battleBoss?.kind);
    if(featured) {
      body.dataset.guardian=battleBoss.kind;
      body.toggleAttribute('data-defeat',!won);
    }
    body.append(node('div','tt-kicker',subheading+' · Tầng '+floor+(featured?' · '+battleBoss.name:'')),
      node('h2','',won?'Vượt tầng thành công':'Khiêu chiến thất bại'));
    const elapsed=ms??Math.round(seconds*1000);
    if(Number.isFinite(elapsed)) body.append(node('time','',towerTime(elapsed)));
    if(reason) body.append(node('p','',reason));
    if(featured && !won) body.append(node('p','tt-muted',battleBoss.tip));
    if(won && items?.length) body.append(rewards(items));
    if(won && !weekly && towerMilestones.some(item=>item.floor===floor) && !getTower(player).claimed.includes(floor)) {
      body.append(node('p','tt-note','Có thưởng mới trong mục Thành tích.'));
    }
    const controls=node('div','tt-tools');
    const next=won && floor<towerFloors;
    controls.append(button('Rời tháp',leave),
      button(next?'Lên tầng '+(floor+1):'Khiêu chiến lại',()=>start(next?floor+1:floor,weekly),'tt-primary'));
    body.append(controls);
    return body;
  }

  function render() {
    if(!dialog.open) return;
    const tower=getTower(player);
    const oldScroll=content.querySelector('.tt-offers, .tt-ranking');
    const oldPosition=oldScroll?.scrollTop;
    stopPreview?.();
    stopPreview=undefined;
    dialog.toggleAttribute('data-result',Boolean(outcome));
    heading.textContent=outcome?.story?storyScenes[outcome.story].label:outcome?.heart?'Tâm Ma':outcome?.trial?'Truyền Thừa':'Thông Thiên Tháp';
    nav.hidden=balance.hidden=Boolean(outcome);
    balance.replaceChildren(icon('points'),node('span','',number.format(tower.points)+' điểm'));
    balance.title='Điểm Thông Thiên';
    for(const [key,control] of tabButtons) control.setAttribute('aria-pressed',String(key===tab));
    if(outcome) content.replaceChildren(endScreen());
    else if(tab==='climb' || tab==='weekly') content.replaceChildren(climb(tower));
    else if(tab==='rank') content.replaceChildren(rankView());
    else content.replaceChildren(cosmeticView(tower));
    const scroll=content.querySelector('.tt-offers, .tt-ranking');
    if(scroll && oldScroll?.className===scroll.className) scroll.scrollTop=oldPosition;
    const level=content.querySelector('.tt-floor[aria-pressed=true]');
    if(level) level.scrollIntoView({block:'nearest',inline:'nearest'});
  }

  function battle(state) {
    if(disposed) return;
    if((!state || state.finished) && confirmation.open) confirmation.close();
    if(state && !activeBattle) {
      // Weekly encounters rotate. Keep the actual opponent even if the week changes during the fight.
      const kind=guardianKind(state.enemies.find(enemy=>enemy.boss)?.kind);
      battleBoss=towerBosses.find(boss=>boss.kind===kind);
      title.textContent=state.title?'Rời trận?':'Rời tháp?';
      note.textContent=state.leaveNote??(state.title?'Trận này chưa phân thắng bại.':'Kết quả các tầng đã vượt vẫn được giữ.');
      close();
      outcome=undefined;
    }
    activeBattle=Boolean(state);
    hud.draw(state);
  }

  function result(data) {
    if(disposed) return;
    outcome=data;
    display();
  }

  return {
    open,close,isOpen:()=>dialog.open || confirmation.open,refresh,inspect,battle,result,
    previewingGuardian:()=>dialog.open && (dialog.hasAttribute('data-loading') ||
      (!!stopPreview && (tab==='climb' || tab==='weekly'))),
    dispose() {
      disposed=true;
      close();
      hud.dispose();
      confirmation.remove();
      dialog.remove();
    }
  };
}
