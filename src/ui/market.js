import {gradeMaterial} from './material-grade.js';
import {pastMarketItem,marketKinds,marketGrades,allowance,marketTax,pillPairLimit} from '../characters/market.js';
import {showItemImage} from './equipment-panel.js';
import {materialIcon} from './loot-icons.js';

const number=n=>n.toLocaleString('vi-VN');
const actions={sell:'Đăng bán',relist:'Đăng lại',cancel:'Thu hồi',claim:'Đã nhận',sold:'Đã bán',buy:'Mua'};
const historyLabels={...actions,buy:'Đã mua'};
const stats={attack:'Công',defense:'Thủ',maxHp:'Máu',maxQi:'Chân khí',maxStamina:'Thể lực'};
const norm=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d');
function el(tag,text='',cls='') {
  const node=document.createElement(tag);
  node.textContent=text;
  node.className=cls;
  return node;
}
function button(text,run,cls='') {
  const node=el('button',text,cls);
  node.onclick=run;
  return node;
}
const displayName=item=>item.pill?item.name+' · '+item.grade:item.name;
function gradeLine(item,text) {
  const line=el('small',text);
  if (item.pill) line.dataset.pill=item.quality;
  return line;
}
function icon(item) {
  if (!item) return el('span','◆');
  if (item.gear) {
    const img=new Image();
    img.alt='';
    showItemImage(img,item.gear);
    return img;
  }
  if (item.id.startsWith('pill:')) {
    const img=new Image();
    img.alt='';
    img.dataset.pill=item.quality;
    img.src=new URL('../../assets/ui/alchemy/'+item.pill+'.png',import.meta.url);
    return img;
  }
  return materialIcon(item.id);
}
function timeLeft(ms) {
  const minutes=Math.ceil(ms/60000);
  return minutes>0?Math.floor(minutes/60)+'g '+minutes%60+'p':'Trong kho';
}
function input(label,value,max,min=1) {
  const box=el('label',label),field=el('input');
  Object.assign(field,{type:'number',value,min,max,step:1,inputMode:'numeric'});
  box.append(field);
  return {box,field};
}
export function bindMarket(dialog,{accounts,openDialog,enabled,apply,level,showStatus}) {
  const trigger=document.querySelector('#market-button');
  const find=s=>dialog.querySelector(s),tabs=dialog.querySelectorAll('[data-tab]');
  const list=find('.mt-list'),info=find('.mt-info'),summary=find('.mt-summary'),footer=find('footer');
  const pages=find('.mt-pages'),filter=find('.mt-filter');
  const [search,kind,grade,low,high,sort]=filter.children;
  for (const k of marketKinds) kind.add(new Option(k,k));
  for (const g of marketGrades) grade.add(new Option(g,g));
  let tab='buy',view,page=0,busy=false,offset=0;
  const now=()=>Date.now()+offset;
  const notice=pending=>trigger.toggleAttribute('data-pending',pending);
  const mail=document.querySelector('#mail-button');
  let selected,noticeVersion=0;
  function badge(unread) {
    mail.toggleAttribute('data-pending',unread>0);
    mail.title=unread?'Hộp thư · '+unread+' thư chưa đọc':'Hộp thư';
    mail.setAttribute('aria-label',mail.title);
    document.querySelector('#mobile-feature-toggle')?.toggleAttribute('data-mail',unread>0);
  }
  async function poll() {
    const version=noticeVersion;
    if (level()<3 || dialog.open || document.hidden || busy) return;
    try {
      const {pending,unread}=await accounts.marketNotice();
      if (!dialog.open && version===noticeVersion) {notice(pending>0);badge(unread);}
    } catch { /* Retry on the next poll. */ }
  }
  function start(section,query='') {
    tab=section;page=0;selected=view=undefined;
    const inbox=tab==='mail';
    const title=inbox?'Hộp thư':'Phường Thị';
    find('#market-title').textContent=title;
    find('.hud-dialog-close').setAttribute('aria-label','Đóng '+title);
    find('nav').hidden=inbox;
    filter.hidden=summary.hidden=pages.hidden=true;
    for (const node of [list,info,find('.mt-wallet')]) node.replaceChildren();
    reset();search.value=query;
    if (!dialog.open) openDialog(dialog);
    load();
  }
  dialog.addEventListener('find-market-item',event=>{
    if(enabled()&&!busy&&level()>=3)start('buy',event.detail);
  });
  mail.hidden=trigger.hidden=false;
  mail.onclick=()=>{if (enabled() && !busy) start('mail');};
  trigger.onclick=()=>{
    if (!enabled() || busy) return;
    if (level()<3) return showStatus('Phường Thị mở từ Luyện Khí tầng 3.');
    start('buy');
  };
  setTimeout(poll,4000);
  setInterval(poll,30000);
  dialog.addEventListener('close',poll);
  find('.hud-dialog-close').onclick=()=>dialog.close();
  find('[data-refresh]').onclick=()=>load();
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  dialog.addEventListener('keyup',e=>e.stopPropagation());
  function reset() {
    search.value=kind.value=grade.value=low.value=high.value='';
    sort.value='new';
  }
  for (const b of tabs) b.onclick=()=>{
    if (!view || busy) return;
    tab=b.dataset.tab;page=0;reset();render();
  };
  filter.oninput=()=>{page=0;render();};
  pages.firstElementChild.onclick=()=>{page--;render();};
  pages.lastElementChild.onclick=()=>{page++;render();};
  function lock(on) {
    busy=on;
    for (const node of dialog.querySelectorAll('nav,.mt-layout,.mt-filter,.mt-summary,[data-refresh]')) node.inert=on;
  }
  async function load(command) {
    if (busy) return;
    noticeVersion++;
    lock(true);
    let message='';
    footer.textContent=command?'Đang xử lý…':'Đang cập nhật…';
    try {
      if (tab==='mail') {
        view=await accounts.mail(command?.read);
        badge(view.unread);
        if (dialog.open) render();
        return;
      }
      if (command) {
        const result=await accounts.forge('market',command,apply);
        if (!result) throw Error('Đang lưu tiến độ. Vui lòng thử lại.');
        message=result.message;
      }
      if (!command && !await accounts.saveNow()) throw Error('Chưa đồng bộ được túi đồ. Hãy làm mới.');
      const data=await accounts.loadMarket();
      view=data.view;
      offset=view.now-Date.now();
      notice(view.payout>0 || view.lots.some(l=>l.mine && l.qty && l.expires<=view.now));
      if (dialog.open) render(message);
    } catch (err) {
      footer.textContent=(message?message+' ':'')+err.message;
    } finally {lock(false);if (!dialog.open) poll();}
  }
  function ask(command,description) {
    info.replaceChildren(el('h3','Xác nhận giao dịch'),el('p',description));
    const controls=el('div','','mt-actions');
    controls.append(button('Quay lại',()=>render()),button('Xác nhận',()=>load(command),'mt-gold'));
    info.append(controls);
  }
  function paginate(rows) {
    const size=10,total=Math.max(1,Math.ceil(rows.length/size));
    page=Math.max(0,Math.min(total-1,page));
    pages.hidden=total===1;
    pages.firstElementChild.disabled=page===0;pages.lastElementChild.disabled=page===total-1;
    pages.children[1].textContent=(page+1)+' / '+total;
    list.replaceChildren();info.replaceChildren();
    list.scrollTop=0;
    return rows.slice(page*size,(page+1)*size);
  }
  function renderMail() {
    const {messages,unread}=view;
    const previous=list.scrollTop;
    const visible=paginate(messages);
    find('.mt-wallet').textContent=unread+' chưa đọc';
    summary.hidden=false;
    const all=button('Đọc tất cả',()=>load({read:'all'}));
    all.disabled=!unread;
    summary.replaceChildren(el('b','Thư Phường Thị'),all);
    footer.textContent='Thư được lưu 30 ngày · Giờ Việt Nam';
    if (!messages.length) {
      list.append(el('p','Chưa có thư.','mt-empty'));
      info.append(el('h3','Hộp thư'),el('p','Khi mua hoặc bán thành công, bạn sẽ nhận được thư tại đây.'));
      return;
    }
    const current=visible.find(m=>m.id===selected);
    function show(m) {
      selected=m.id;
      const item=pastMarketItem(m.item);
      for (const row of list.children) row.setAttribute('aria-pressed',String(row.dataset.id===m.id));
      info.replaceChildren(icon(item),el('h3',m.sold?'Bán thành công':'Mua thành công'),
        el('b',m.qty+' × '+displayName(item)),el('p','Đơn giá '+number(m.total/m.qty)+' LT'));
      if (item.pill) info.append(gradeLine(item,item.description));
      if (m.sold) {
        info.append(el('p','Tổng '+number(m.total)+' LT · Thuế '+number(m.tax)+' LT'),
          el('b','Thực nhận '+number(m.total-m.tax)+' LT'),
          el('p','Tiền bán được chuyển vào Gian hàng.'));
      } else {
        info.append(el('b','Đã trả '+number(m.total)+' LT'),el('p','Vật phẩm đã được chuyển vào túi.'));
      }
      info.append(button(m.sold?'Đến gian hàng':'Mở Phường Thị',()=>start(m.sold?'mine':'buy'),'mt-gold'));
      if (m.unread) info.append(button('Đánh dấu đã đọc',()=>load({read:m.id})));
      info.scrollTop=0;
    }
    for (const m of visible) {
      const item=pastMarketItem(m.item);
      const row=button('',()=>{show(m);if (m.unread) load({read:m.id});},'mt-row');
      row.dataset.id=m.id;
      const subject=el('span',(m.sold?'Đã bán ':'Đã mua ')+item.name+' ×'+m.qty);
      gradeMaterial(subject,item.id);
      subject.append(gradeLine(item,(item.pill?item.grade+' · ':'')+new Date(m.at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})));
      row.append(icon(item),subject,el('small',m.unread?'Mới':''),el('b',(m.sold?'+':'−')+number(m.total-m.tax)+' LT'));
      list.append(row);
    }
    show(current??visible[0]);
    if (current) list.scrollTop=previous;
  }
  function render(message='') {
    if (!view) return;
    if (tab==='mail') return renderMail();
    const buying=tab==='buy',selling=tab==='sell',mine=tab==='mine',history=tab==='history';
    for (const b of tabs) b.setAttribute('aria-pressed',String(b.dataset.tab===tab));
    find('.mt-wallet').replaceChildren(materialIcon('linh-thach'),number(view.balance));
    filter.hidden=!buying && !selling;
    for (const n of [low,high,sort]) n.hidden=!buying;
    filter.classList.toggle('mt-bag',selling);
    const q=view.quota;
    summary.hidden=buying || history;
    summary.replaceChildren(el('span',view.slots?'Đang treo '+q.listed+' · Đã bán '+q.sold+' · Còn '+(q.limit-q.used)+'/'+q.limit+' món hôm nay':'Đăng bán mở từ Luyện Khí 5'));
    if (mine) {
      const claim=button('Nhận tất cả · '+number(view.payout)+' LT',()=>load({action:'claim'}),'mt-gold');
      claim.disabled=!view.payout && !view.lots.some(l=>l.mine && l.qty && l.expires<=now());
      summary.append(claim);
    }
    let rows=history?view.history:selling?view.bag.filter(r=>r.free>0 && !r.reason):
      view.lots.filter(l=>l.qty>0 && (mine?l.mine:!l.mine && l.expires>now()));
    if (buying || selling) rows=rows.filter(r=>{
      const item=pastMarketItem(r.item??r.id);
      return norm(r.label??item.name).includes(norm(search.value.trim())) &&
        (!kind.value || item?.kind===kind.value) && (!grade.value || item?.grade===grade.value) &&
        (!buying || ((!low.value || r.price>=Number(low.value)) && (!high.value || r.price<=Number(high.value))));
    });
    if (buying && sort.value!=='new') rows.sort((a,b)=>(a.price-b.price)*(sort.value==='up'?1:-1));
    const visible=paginate(rows);
    footer.textContent=message || (history?'Lịch sử 30 ngày · Giờ Việt Nam':buying?'Đơn giá tính bằng linh thạch (LT). Chọn món để xem chi tiết.':
      'Phí 5% khi bán · Hạn mức đặt lại lúc 0h Việt Nam · Hủy trả lại phần chưa bán.');
    function select(b,r,item) {
      for (const row of list.children) row.setAttribute('aria-pressed',String(row===b));
      detail(r,item);
    }
    for (const r of visible) {
      const item=pastMarketItem(r.item??r.id);
      const b=button('',()=>select(b,r,item),'mt-row');
      const copy=gradeMaterial(el('span',r.label??item.name),item.id);
      const sub=history?new Date(r.at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):
        mine?timeLeft(r.expires-now()):r.reason || item.grade+' · '+item.kind;
      copy.append(gradeLine(item,(item.pill && (history||mine)?item.grade+' · ':'')+sub));
      const value=history?historyLabels[r.action]:selling?'Có '+r.free:number(r.price)+' LT';
      b.append(icon(item),copy,el('small',!selling && (r.qty||r.count)?'×'+(r.qty||r.count):''),el('b',value));
      list.append(b);
      if (list.childElementCount===1) select(b,r,item);
    }
    if (!rows.length) {
      const text=history?'Chưa có giao dịch trong 30 ngày qua.':mine?'Không có hàng đang treo hoặc chờ nhận.':
        search.value||kind.value||grade.value||low.value||high.value?'Không có món phù hợp.':selling?'Không có vật phẩm có thể đăng bán.':'Chưa có đạo hữu nào khác đăng bán.';
      list.append(el('p',text,'mt-empty'));
      info.append(icon({id:'linh-thach'}),el('h3',mine?'Kho ký gửi':'Phường Thị'),
        el('p',mine?'Linh thạch thu được sẽ chờ bạn nhận tại đây.':'Ký gửi 24 giờ, vẫn bán được khi ngoại tuyến.'));
      if (buying && view.slots) info.append(button('Chọn đồ đăng bán',()=>find('[data-tab=sell]').click(),'mt-gold'));
    }
  }
  function detail(r,item) {
    info.replaceChildren(icon(item),gradeMaterial(el('h3',r.label??item.name),item.id));
    info.scrollTop=0;
    const add=text=>info.append(el('p',text));
    if (item?.pill) info.append(gradeLine(item,item.grade+' · '+item.description));
    if (tab==='history') {
      add(historyLabels[r.action]+(r.qty?' · '+r.qty+' món':''));
      if (r.stones) add((r.action==='claim'?'Linh thạch':'Tổng giá')+' · '+number(r.stones)+' LT');
      if (r.action==='sold') add('Thuế '+r.tax+' LT · Thực nhận '+(r.stones-r.tax)+' LT');
      return;
    }
    if (item?.gear) add(Object.entries(item.gear.stats).map(([k,v])=>(stats[k]??k)+' +'+v).join(' · '));
    else if (!item?.pill && item?.description) add(item.description);
    if (r.reason) return add(r.reason+' · Không thể đăng bán.');
    const buying=tab==='buy',relist=tab==='mine';
    if (relist && r.expires>now()) {
      add('Còn '+timeLeft(r.expires-now())+' · '+r.qty+' món × '+r.price+' LT');
      info.append(button('Thu hồi',()=>ask({action:'cancel',lot:r.id},'Thu hồi phần chưa bán của '+item.name+' về kho ký gửi?')));
      return;
    }
    if (!buying && !view.slots) return add('Cần Luyện Khí tầng 5 để đăng bán.');
    const left=allowance(view.quota,item);
    if (buying && item.pill) {
      add('Khóa bán lại · Còn '+r.buyLeft+'/'+pillPairLimit+' viên/24h mỗi người bán.');
      if (!r.buyLeft) return;
    }
    const available=buying?Math.min(r.qty,r.buyLeft??r.qty):Math.min(left,relist?r.qty:r.free);
    const qty=input('Số lượng',relist?r.qty:1,available);
    qty.field.disabled=relist || available<=1;
    const price=input('Đơn giá',r.price??item.min,item.max,item.min);
    if (buying) add('Đơn giá '+r.price+' LT · Còn '+timeLeft(r.expires-now()));
    else {
      const prices=view.lots.filter(l=>l.item===item.id && l.qty && l.expires>now()).map(l=>l.price);
      add('Giá '+item.min+'–'+item.max+' LT · Thấp nhất '+(prices.length?Math.min(...prices)+' LT':'—'));
      add('Có thể treo thêm '+left+' · Tối đa '+item.daily+(item.pill?' viên/ngày chung mọi phẩm':' món cùng loại/ngày')+(item.gear?' · Trang bị '+view.quota.gearUsed+'/'+view.quota.gearLimit:''));
      if (!left || relist && left<r.qty) return add('Không đủ hạn mức cho lô này.');
      info.append(price.box);
    }
    const total=el('b'),action=buying?'buy':relist?'relist':'sell';
    const submit=button(actions[action],()=>{
      const amount=qty.field.valueAsNumber,unit=price.field.valueAsNumber;
      ask({action,lot:r.id,key:r.id,price:unit,qty:amount},
        actions[action]+' '+amount+' × '+displayName(item)+' với giá '+unit+' LT/món? '+total.textContent+(buying?'':' · Ký gửi 24 giờ.'));
    },'mt-gold');
    function update() {
      const cost=qty.field.valueAsNumber*price.field.valueAsNumber;
      const valid=Number.isSafeInteger(cost)&&cost>0&&qty.field.checkValidity()&&price.field.checkValidity();
      submit.disabled=!valid || buying && cost>view.balance;
      total.textContent=!valid?'Kiểm tra giá và số lượng':buying?'Tổng '+number(cost)+' LT'+(cost>view.balance?' · Không đủ':''):
        'Thuế '+marketTax(cost)+' LT · Nhận '+number(cost-marketTax(cost))+' LT';
    }
    price.field.oninput=qty.field.oninput=update;
    info.append(qty.box,total,submit);
    update();
  }
}
