import {dungeons,difficultyModes} from '../maps/dungeons.js';
import {trialById,sealAnnouncement} from '../maps/trials.js';
import {pointsLabel} from '../skills/skill-grades.js';
import {wardrobePreview} from '../characters/heroine-previews.js';

const node=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
const button=(label,run,primary=false)=>{
  const b=node('button',label);
  if(primary)b.className='dl-primary';
  b.onclick=run;
  return b;
};
const format=n=>Number(n).toLocaleString('vi-VN');
const requirements=room=>pointsLabel(room.level)+' trở lên'+(room.power?' · '+format(room.power)+' CL':'');
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d');
function portrait(person){
  const img=node('img');
  img.alt='';
  img.src=wardrobePreview({...person,appearance:person.appearance==='female'?'female':'male'}).portrait;
  return img;
}
export function bindLobby(dialog,{presence,online,dungeon,refresh,showStatus,invite,showMember,changeDifficulty,confirmReady,start,selectDungeon,canSelect,points}){
  const find=s=>dialog.querySelector(s),panel=find('.dl'),list=find('.dl-list'),detail=find('[data-room]');
  const prep=find('[data-prep]'),tab=find('[data-lobby]'),form=find('.dl form'),status=find('.dl footer span');
  const search=find('.dl-search input'),filter=find('.dl-search select'),quick=find('[data-quick-mode]');
  const match=find('[data-match]'),host=find('[data-host]'),fields=form.elements;
  const picker=find('#dl-maps'),trigger=find('.dl-map-toggle');
  let changing=false,displayed;
  let inspection=0,profileTimeout,reconnecting=false,submitting=false;
  let state,key,editing=false,busy=false,timeout,linked=false;
  difficultyModes.forEach(({name},i)=>{
    for(const select of [filter,quick,fields.mode])select.add(new Option(name,String(i)));
  });
  for(let level=5;level<=11;level++)fields.level.add(new Option(pointsLabel(level),String(level)));
  const visible=()=>dialog.open && !panel.hidden;
  const note=text=>{status.textContent=text;};
  function closePicker(){
    if(!picker.hidden)note('');
    picker.hidden=true;
    trigger.setAttribute('aria-expanded','false');
    panel.classList.remove('dl-picking');
  }
  function sync(){
    if(visible() && displayed!==dungeon().id){
      quick.value='0';
      show();
    }
  }
  function openPicker(){
    if(busy||submitting||changing)return;
    if(!picker.hidden){closePicker();return;}
    const mine=state?.mine;
    const locked=state?.active || mine && mine.leader!==state.viewer;
    picker.replaceChildren();
    for(const map of dungeons.values()){
      const current=map.id===dungeon().id,low=points()<(map.level??5);
      const item=button('',async()=>{
        if(changing||busy||submitting)return;
        if(current){closePicker();trigger.focus();return;}
        if(!canSelect(map.id)){note('Đang cập nhật đội, vui lòng thử lại.');return;}
        changing=true;
        panel.inert=true;
        try{
          const error=await selectDungeon(map);
          if(error){note(error);return;}
          sync();
        }finally{changing=false;panel.inert=false;}
        if(visible())trigger.focus();
      });
      item.dataset.map=map.id;
      item.style.setProperty('--land',`url("${map.banner}")`);
      item.setAttribute('aria-pressed',String(current));
      item.disabled=!current && (low||!!locked);
      item.append(node('strong',map.name),node('small',(low?'Khóa · ':'')+pointsLabel(map.level??5)));
      picker.append(item);
    }
    picker.hidden=false;
    panel.classList.add('dl-picking');
    trigger.setAttribute('aria-expanded','true');
    note(state?.active?'Đội đã vào bí cảnh.':locked?'Chỉ đội trưởng có thể đổi bí cảnh.':
      mine?'Đổi bí cảnh sẽ ngừng tuyển và đặt lại xác nhận sẵn sàng.':'Chọn bí cảnh để xem các đội đang tuyển.');
  }
  trigger.onclick=openPicker;
  dialog.addEventListener('cancel',event=>{
    if(visible()&&!picker.hidden){event.preventDefault();closePicker();trigger.focus();}
  });
  function send(action,params={}){
    if(busy)return;
    if(!online() || !presence?.social({op:'lobby',action,dungeon:dungeon().id,...params})){
      reconnecting=true;
      note('Đang kết nối lại…');return;
    }
    if(action==='view')return;
    busy=true;
    panel.setAttribute('aria-busy','true');
    clearTimeout(timeout);
    timeout=setTimeout(()=>{busy=false;panel.removeAttribute('aria-busy');note('Chưa nhận phản hồi. Hãy làm mới.');},8000);
  }
  function toggle(active){
    panel.hidden=!active;
    dialog.classList.toggle('dl-open',active);
    tab.setAttribute('aria-pressed',String(active));
    prep.setAttribute('aria-pressed',String(!active));
    dialog.scrollTop=0;
  }
  function hide(){closePicker();inspection++;clearTimeout(profileTimeout);toggle(false);editing=false;linked=false;}
  function show(token){
    if(!online())return showStatus?.('Đăng nhập để tìm đội.');
    closePicker();
    displayed=dungeon().id;
    inspection++;
    clearTimeout(profileTimeout);
    state=null;key=token;linked=Boolean(token);editing=false;
    search.value='';filter.value='-1';
    toggle(true);
    list.replaceChildren();detail.replaceChildren();find('[data-total]').textContent='';
    form.hidden=true;detail.hidden=false;
    match.disabled=host.disabled=true;
    panel.style.setProperty('--scene',`url("${dungeon().banner}")`);
    panel.style.setProperty("--beast",dungeon().bossArt?`url("${dungeon().bossArt}")`:"none");
    heading('Sảnh tìm đội','Đang tìm phòng…');
    note('');send('view');
  }
  function heading(label,line){
    find('[data-sub]').textContent=label;
    find('.dl-detail h3').textContent=dungeon().name;
    find('[data-caption]').textContent=line;
  }
  function policy(){
    const privateRoom=fields.policy.value==='private';
    fields.level.disabled=fields.power.disabled=privateRoom;
    form.querySelector('p').textContent=privateRoom?'Chỉ đạo hữu được mời mới có thể vào. Phòng không hiện trong sảnh.':
      'Đăng trong 15 phút. Điều kiện áp dụng cho người vào từ sảnh. Đổi độ khó cần cả đội xác nhận lại.';
  }
  function edit(){
    if(!state)return;
    editing=true;
    const room=state.mine?.listing;
    fields.mode.value=String(state.mine?state.mode:Number(quick.value));
    for(const option of fields.level.options)option.disabled=Number(option.value)<(dungeon().level??5);
    fields.level.value=String(room?.level??dungeon().level??5);
    fields.power.value=String(room?.power??0);
    fields.policy.value=room?.auto?'auto':'ask';
    form.querySelector('[type=submit]').textContent=state.mine?'Lưu tuyển đội':'Tạo phòng';
    policy();render();
  }
  function inspect(m){
    const token=++inspection;
    clearTimeout(profileTimeout);
    if(!presence.social({op:'inspect',target:m.id,lobbyInspect:token}))return note('Đang kết nối lại…');
    note('Đang tải thông tin '+m.name+'…');
    profileTimeout=setTimeout(()=>{
      inspection++;
      note('Chưa nhận được thông tin. Vui lòng thử lại.');
    },6000);
  }
  async function chooseDifficulty(index){
    if(submitting || busy || changing || index===state.mode)return;
    const id=dungeon().id;
    submitting=true;
    render();
    try{
      await changeDifficulty(index);
      if(visible() && dungeon().id===id)note('Đã đổi sang mức '+difficultyModes[index].name+'. Cả đội cần xác nhận lại.');
    }catch(error){note(error.message);}
    finally{
      submitting=false;
      if(visible()){render();send('view');}
    }
  }
  function difficultyBar(){
    const bar=node('div');
    bar.className='dl-difficulty';
    bar.setAttribute('role','group');
    bar.setAttribute('aria-label','Độ khó của đội');
    bar.append(node('strong','Độ khó'));
    difficultyModes.forEach(({name},index)=>{
      const locked=index>0 && !state.wins.includes(index-1);
      const choice=button(name,()=>chooseDifficulty(index),index===state.mode);
      choice.setAttribute('aria-pressed',String(index===state.mode));
      choice.disabled=locked || submitting;
      if(locked)choice.append(node('small','Cần vượt '+difficultyModes[index-1].name));
      bar.append(choice);
    });
    return bar;
  }
  async function prepare(enter){
    if(submitting || busy)return;
    submitting=true;
    render();
    try{
      if(enter)await start(state.mode);
      else {
        await confirmReady(state.mode);
        note('Đã sẵn sàng trong 90 giây.');
      }
    }catch(error){note(error.message);}
    finally{
      submitting=false;
      if(visible()){render();send('view');}
    }
  }
  function person(m,leader,request){
    const row=node('div');row.className='dl-person';
    const info=node('div');
    info.append(node('strong',m.name+(leader?'  ·  Đội trưởng':'')),
      node('small',m.online?m.realm+'  ·  '+format(m.power)+' CL':'Ngoại tuyến'));
    if(m.id!==state.viewer && showMember){
      const view=button('',()=>inspect(m));
      view.className='dl-inspect';
      view.title='Xem thông tin '+m.name;
      view.setAttribute('aria-label',view.title);
      view.append(portrait(m),info);
      info.firstChild.append(node('span',' ›'));
      row.append(view);
    }else row.append(portrait(m),info);
    if(m.online && typeof m.ready==='boolean' && !state.active){
      const badge=node('span',m.ready?'✓ Sẵn sàng':'Chờ xác nhận');
      badge.className=m.ready?'dl-ready':'dl-wait';
      row.append(badge);
    }
    if(request)for(const [label,action] of [['Nhận','accept'],['Từ chối','reject']]){
      row.append(button(label,()=>send(action,{target:m.id,key:state.mine.listing.key}),action==='accept'));
    }
    return row;
  }
  function render(){
    if(!state || !visible())return;
    const {mine,viewer,active,wins}=state;
    const lead=mine?.leader===viewer;
    for(const select of [quick,fields.mode]){
      for(const option of select.options)option.disabled=Number(option.value)>0&&!wins.includes(Number(option.value)-1);
      if(select.selectedOptions[0]?.disabled)select.value='0';
    }
    const rooms=state.list.filter(r=>(Number(filter.value)<0 || r.mode===Number(filter.value)) &&
      normalize(r.members.find(m=>m.id===r.leader)?.name??'').includes(normalize(search.value.trim())));
    find('[data-total]').textContent=rooms.length+' phòng';
    const room=rooms.find(r=>r.key===key)??(!key?rooms[0]:undefined);
    if(linked && !rooms.some(r=>r.key===key))note('Phòng trong tin tuyển đã đóng hoặc đã đủ người.');
    linked=false;
    if(room)key=room.key;
    list.replaceChildren();
    for(const r of rooms){
      const leader=r.members.find(m=>m.id===r.leader);
      const item=button('',()=>{closePicker();editing=false;key=r.key;render();});
      item.className='dl-entry';
      item.setAttribute('aria-pressed',String(!editing && (mine ? mine.listing?.key===r.key : key===r.key)));
      const text=node('div');
      text.append(node('strong',leader.name),node('small',requirements(r)));
      const tag=node('div');
      tag.append(node('b',difficultyModes[r.mode].name+' · '+r.members.length+'/3'),
        node('small',r.leader===viewer?'Đội của bạn':r.pending?'Đã xin vào':r.auto?'Tự nhận':'Duyệt đơn'));
      item.append(portrait(leader),text,tag);
      item.disabled=!!mine && r.leader!==viewer;
      list.append(item);
    }
    if(!rooms.length){
      const empty=node('div');empty.className='dl-empty';
      const img=node('img');img.src=dungeon().banner;img.alt='';
      const change=button('',openPicker);
      change.className='dl-empty-map';change.setAttribute('aria-label','Đổi bí cảnh');
      change.append(img);
      empty.append(change,node('strong',state.list.length?'Không có phòng phù hợp':'Chưa có đội đăng tuyển'),
        node('small',state.list.length?'Thử đổi bộ lọc hoặc tên trưởng đội.':mine?'Đội của bạn có thể mời riêng đạo hữu.':'Ghép nhanh để mở phòng chờ người cùng độ khó.'));
      list.append(empty);
    }
    host.hidden=editing || !!mine && (!lead || active || mine.members.length>=3);
    host.textContent=mine?(mine.listing?'Sửa tuyển đội':'Đăng tuyển'):'Tạo phòng';
    host.disabled=match.disabled=submitting || points()<(dungeon().level??5);
    quick.hidden=match.hidden=!!mine || editing;
    form.hidden=!editing;detail.hidden=editing;
    detail.replaceChildren();
    if(editing){heading('Thiết lập phòng','Tổ đội 1–3 người');return;}
    const actions=node('div');actions.className='dl-actions';
    if(mine){
      const r=mine.listing;
      heading('Đội của bạn · '+mine.members.length+'/3',difficultyModes[state.mode].name+' · '+
        (active?'Đã mở bí cảnh':mine.members.length===3?'Đủ người':r?(r.auto?'Tự động nhận':'Duyệt đơn'):'Riêng tư'));
      if(lead && !active){
        detail.append(difficultyBar());
        if(r)detail.append(node('small','Đổi độ khó sẽ ngừng tuyển và đặt lại sẵn sàng.'));
      }
      for(const m of mine.members)detail.append(person(m,m.id===mine.leader));
      if(lead && !active && mine.members.length<3){
        if(r){
          actions.append(button('Đăng Truyền Âm',()=>send('post',{key:r.key})),button('Ngừng tuyển',()=>send('close',{key:r.key})));
          if(state.waiting.length){
            detail.append(node('h4','Đơn xin vào · '+state.waiting.length));
            for(const m of state.waiting)detail.append(person(m,false,true));
          }
        }else actions.append(button('Mời đạo hữu',invite));
      }
      const me=mine.members.find(m=>m.id===viewer);
      const allReady=mine.members.every(m=>m.ready && m.online);
      const enter=active || (lead && allReady);
      const locked=state.mode>0 && !wins.includes(state.mode-1);
      const label=active?'Vào lại phòng':enter?'Vào bí cảnh':locked?'Chưa mở độ khó':me?.ready?'Chờ đồng đội':'Sẵn sàng';
      const confirm=button(label,()=>prepare(enter),true);
      confirm.disabled=submitting || (!enter && (locked || me?.ready));
      actions.append(confirm);
    }else if(room){
      heading(difficultyModes[room.mode].name+' · '+room.members.length+'/3',requirements(room));
      for(const m of room.members)detail.append(person(m,m.id===room.leader));
      for(let i=room.members.length;i<3;i++){
        const slot=node('div','＋   Còn trống');slot.className='dl-slot';detail.append(slot);
      }
      const apply=button(room.pending?'Rút đơn':!room.eligible?'Chưa đủ điều kiện':room.auto?'Gia nhập ngay':'Xin vào đội',
        ()=>send(room.pending?'cancel':'apply',{key:room.key}),true);
      apply.disabled=!room.pending&&!room.eligible;
      actions.append(node('small',room.pending?'Đang chờ đội trưởng':room.auto?'Tự động nhận':'Đội trưởng duyệt'),apply);
    }else{
      heading('Tìm đồng đội','Tổ đội 1–3 người');
      detail.append(node('h4','Ghép nhanh'),node('p','Chọn độ khó để ghép vào đội tự nhận. Nếu chưa có đội phù hợp, bạn sẽ làm trưởng đội phòng mới.'),
        node('h4','Tạo phòng'),node('p','Tự đặt điều kiện, duyệt đơn hoặc chỉ mời đạo hữu.'));
    }
    detail.append(actions);
  }
  prep.onclick=()=>{hide();void refresh();};
  tab.onclick=()=>{if(!visible())show();};
  filter.onchange=search.oninput=()=>{key=undefined;render();};
  host.onclick=edit;
  fields.policy.onchange=policy;
  find('[data-back]').onclick=()=>{editing=false;render();};
  find('[data-reload]').onclick=()=>send('view');
  match.onclick=()=>send('match',{mode:Number(quick.value)});
  form.onsubmit=e=>{
    e.preventDefault();
    send('host',{mode:Number(fields.mode.value),level:Number(fields.level.value),power:Number(fields.power.value),
      auto:fields.policy.value==='auto',private:fields.policy.value==='private'});
  };
  presence?.onSocial(data=>{
    if(data.lobbyInspect!=null){
      if(!visible() || inspection!==data.lobbyInspect)return;
      clearTimeout(profileTimeout);
      note(data.memberError??'');
      if(data.member)showMember(data.member);
      return;
    }
    if(data.lobbyNotice){
      if(visible()){note(data.lobbyNotice);send('view');}
      else {
        // In a trial the map already announces the transition from its snapshot.
        const plan=trialById.get(presence.trial?.()?.id);
        if(!plan || data.lobbyNotice!==sealAnnouncement(plan))showStatus?.(data.lobbyNotice);
      }
    }
    if(!data.lobby)return;
    const next=data.lobby;
    if(next.dungeon && next.dungeon!==dungeon().id)return;
    if(reconnecting && visible()){
      reconnecting=false;
      note('Đã kết nối lại.');
    }
    if(next.notice || next.error){
      clearTimeout(timeout);busy=false;panel.removeAttribute('aria-busy');
      if(!visible())return;
      note(next.error??next.notice);
      if(next.error)return;
      editing=false;
      void refresh();
    }
    if(!visible())return;
    if(next.mine && !state?.mine)editing=false;
    if(state?.mine && !next.mine){editing=false;key=undefined;}
    state=next;render();
  });
  return {show,hide,sync,poll(){if(visible())send('view');}};
}
