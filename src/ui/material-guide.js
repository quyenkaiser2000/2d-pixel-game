import {gradeMaterial} from './material-grade.js';
import {canonical,stock,recipesFor} from './material-catalog.js';
import {pillRecipes} from '../characters/alchemy.js';
import {previewEnhancement} from '../characters/equipment-enhancement.js';
import {marketItem} from '../characters/market.js';
import {materialIcon} from './loot-icons.js';
import {realmLevel,realmAllows} from '../characters/realm.js';
import {foundationTiers} from '../characters/cultivation-tiers.js';
import {huntSpecies} from '../maps/regional-hunts.js';
import {dungeons,dailyChests} from '../maps/dungeons.js';
import {encounterPlaces,encounterState} from '../quests/encounters.js';

const el=(tag,text,cls='')=>Object.assign(document.createElement(tag),{className:cls,textContent:text??''});
function button(text,run){
  const b=el('button',text,'mg-button');
  b.type='button';
  b.onclick=e=>{e.stopPropagation();run();};
  return b;
}
let api,pins=[],storageKey,folded=false,index=0,tracker,last;
const keyOf=p=>[p.page,p.id,p.mode??''].join('/');
function save(){
  try{localStorage.setItem(storageKey,JSON.stringify({pins,folded}));}
  catch{api.status('Trình duyệt không cho phép lưu danh sách theo dõi.');}
  last=null;
  refresh();
}
function toggle(plan){
  const key=keyOf(plan);
  if(pins.some(p=>keyOf(p)===key))pins=pins.filter(p=>keyOf(p)!==key);
  else if(pins.length===3){
    const modal=el('dialog',null,'item-detail mg-full');
    modal.append(el('h3','Đã theo dõi 3 công thức'),el('p','Chọn công thức muốn thay bằng '+plan.name+'.'));
    pins.forEach((p,i)=>modal.append(button('Thay '+p.name,()=>{pins[i]=plan;index=i;modal.close();save();})));
    modal.append(button('Hủy',()=>modal.close()));
    modal.onclose=()=>modal.remove();
    document.body.append(modal);modal.showModal();return;
  }else{pins.push(plan);index=pins.length-1;folded=false;}
  save();
}
function updateButton(b){
  const pinned=pins.some(p=>keyOf(p)===b.dataset.pin);
  b.textContent=pinned?'◆ Bỏ ghim':'◇ Theo dõi';
  b.setAttribute('aria-pressed',String(pinned));
}
export function pinButton(host,plan){
  if(!host)return;
  host.querySelector('[data-pin]')?.remove();
  if(!plan)return;
  const b=button('',()=>toggle(plan));
  b.dataset.pin=keyOf(plan);b.title=plan.name;
  updateButton(b);host.append(b);
}
export function inspect(node,id){
  gradeMaterial(node,id,'row');
  node.dataset.inspect=canonical(id);
  node.tabIndex=0;node.setAttribute('role','button');
  node.title='Xem công dụng và tìm nguồn nguyên liệu';
}
// Recompute progressive costs from the current save instead of persisting an obsolete level.
function currentPlan(plan,player){
  if(!plan)return;
  if(plan.page==='enhancement'){
    const view=previewEnhancement(player,plan.id,plan);
    return view?{...plan,name:view.item.name+' +'+view.nextLevel,costs:{...view.costs,'linh-thach':view.stoneCost}}:null;
  }
  if(['mounts','flightGear','artifacts','furnace','spirit-roots'].includes(plan.page)){
    const row=recipesFor(player).find(r=>r.page===plan.page&&r.id===plan.id);
    if(!row)return null;
    return {...plan,costs:row.costs,name:row.name+(row.hint?' · '+row.hint:'')};
  }
  return plan;
}
function refresh(){
  const player=api.player();
  if(!player)return;
  const saved=pins[index=Math.min(index,Math.max(0,pins.length-1))];
  const plan=currentPlan(saved,player)??(saved&&{...saved,name:saved.name+' · Đã kết thúc',costs:{}});
  const entries=Object.entries(plan?.costs??{}).map(([id,n])=>[id,n,stock(player,id)]);
  const signature=JSON.stringify([index,plan?.name,entries,folded]);
  if(last===signature)return;
  last=signature;
  document.querySelectorAll('[data-pin]').forEach(updateButton);
  tracker.hidden=!plan;
  tracker.replaceChildren();
  if(!plan)return;
  const ready=entries.filter(([,n,q])=>q>=n).length;
  const top=el('div',null,'mg-top');
  const fold=button(folded?'+':'−',()=>{folded=!folded;save();});
  fold.setAttribute('aria-label','Thu gọn hoặc mở theo dõi');
  top.append(el('strong','Theo dõi · '+pins.length+'/3'),fold);
  tracker.append(top);
  if(folded)return;
  const title=button(plan.name,()=>api.go(plan));
  title.classList.add('mg-title');
  const nav=el('div',null,'mg-top');
  nav.append(title);
  if(pins.length>1)nav.append(button((index+1)+'/'+pins.length+' ›',()=>{index=(index+1)%pins.length;refresh();}));
  tracker.append(nav);
  const list=el('div',null,'mg-list');
  for(const [id,n,q] of entries){
    const row=button('',()=>api.inspect(id));
    row.dataset.ready=String(q>=n);
    row.append(materialIcon(id),gradeMaterial(el('span',api.name(id)),id),el('b',q+'/'+n));
    list.append(row);
  }
  const missing=entries.find(([,n,q])=>q<n);
  const footer=el('div',null,'mg-top');
  footer.append(button(missing?'Tìm nguyên liệu':'Mở công thức',()=>missing?api.inspect(missing[0]):api.go(plan)),
    button('Bỏ ghim',()=>toggle(plan)));
  tracker.append(list,footer);
  top.firstChild.textContent=entries.length?'Nguyên liệu · '+ready+'/'+entries.length+' đủ':'Theo dõi';
}
export function bindGuide(config){
  api=config;
  storageKey='material-pins:v1:'+config.account;
  try{
    const data=JSON.parse(localStorage.getItem(storageKey));
    if(Array.isArray(data?.pins))pins=data.pins.filter(p=>p?.name&&p.page&&p.costs&&Object.values(p.costs).every(Number.isFinite)).slice(0,3);
    folded=!!data?.folded;
  }catch{}
  tracker=el('section',null,'mg-track');tracker.id='material-track';
  document.querySelector('#journey').after(tracker);
  document.querySelector('[data-practice-recipe]').onclick=e=>api.go({page:'alchemy',id:e.currentTarget.dataset.pill});
  function activate(e){
    const row=e.target.closest('[data-inspect]');
    if(!row||e.target.closest('button,input,select'))return;
    e.preventDefault();e.stopPropagation();api.inspect(row.dataset.inspect);
  }
  document.addEventListener('click',activate,true);
  document.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key))activate(e);},true);
  refresh();setInterval(()=>{if(pins.length)refresh();},400);
}
// Nguồn đồ của các cơ duyên: ảnh [tệp, cỡ nền, vị trí].
const encounterSources={
  'tuyet-lang-vuong':['npcs/tuyet-lang/tuyet-lang.png','200% 200%','left top'],
  'thanh-dang-yeu-tuong':['story/thanh-dang/dung.webp','750% 100%','1.9% 0'],
  'mac-tam':['ui/npc-dialogue/patrol.webp','cover','center'],'kiem-tu-an-gia':['ui/npc-dialogue/librarian.webp','cover','center'],
  'han-khi-tran-uyen':['ui/npc-dialogue/warden.webp','cover','center'],'ta-hanh':['ui/npc-dialogue/ta-hanh.webp','cover','center'],
  'trieu-tich-xa-quan':['story/xa-quan.webp','900% 100%','0 0'],'han-nguyet-tran-linh':['story/tran-linh.webp','1200% 100%','0 0'],
  'dong-phu-kiem-tu':['story/kiem-y.webp','1100% 100%','0 0'],'hoa-quy-ngan-nam':['story/hoa-quy.webp','1500% 100%','0 0'],
  'hac-giao-do-kiep':['story/hac-giao.webp','1000% 100%','0 0']
};
const today={open:'Hôm nay đang có',done:'Hôm nay đã qua',quiet:'Hôm nay không có'};
const dungeonBySource={'ice-bat':'dong-bang-mach','ice-boss':'dong-bang-mach'};
function frame(path,size,position='left top',filter='none'){
  const sprite=el('i',null,'mg-sprite');
  sprite.style.backgroundImage='url('+new URL('../../assets/'+path,import.meta.url)+')';
  sprite.style.backgroundSize=size;
  sprite.style.backgroundPosition=position;
  sprite.style.filter=filter;
  return sprite;
}
export function sourcePicture(row,key,site){
  let url;
  const camp=huntSpecies.get(key);
  if(camp){
    const sheet=camp.tint||camp.field||key.startsWith('truc-nha-')?camp.art:key;
    if(['han-nha-thu','tuyet-dinh-trung','suong-bi-tru'].includes(sheet)){
      // Six columns of 64 × 48 frames. Center the first frame in a square.
      return frame('npcs/snow-camps/'+sheet+'.png','600% 300%','0 -6.25%',camp.tint);
    }
    url='npcs/regional-hunts/'+sheet+'.png';
  }else if(key==='tuyet-lang')return frame('npcs/tuyet-lang/tuyet-lang.png','200% 200%');
  else if(key==='kun-boss')url='ui/world-boss/kun.webp';
  else if(encounterSources[key])return frame(...encounterSources[key]);
  else if(dungeons.has(dungeonBySource[key]??key))url=dungeons.get(dungeonBySource[key]??key).banner;
  else if(key==='tower')url='ui/loot/tan-trang-kiem-pho.png';
  else if(key==='checkin'||key==='daily')url='ui/daily/'+key+'.png';
  else if(key==='market')url='ui/forge/linh-thach.png';
  else if(site)return materialIcon(site==='herb'?'herb':row.id);
  else if(row?.page==='alchemy'&&pillRecipes.some(p=>p.id===row.id))url='ui/alchemy/'+row.id+'.png';
  else if(row?.page==='furnace')return frame('ui/alchemy/'+row.id+'.webp','800% 100%');
  else if(row?.page==='craft')url='ui/equipment/'+row.visualId+'.png';
  else if(row?.page==='spirit-roots')url='ui/linh-can/'+row.id+'.png';
  else if(row?.page==='mounts')url='ui/mount-shortcut.png';
  else if(row?.page==='refine'||row?.page==='enhancement')url='ui/forge-shortcut.png';
  else if(['artifacts','flightGear'].includes(row?.page))url='ui/artifacts/'+row.id+'.png';
  else if(row?.id)return materialIcon(row.id);
  if(!url)return;
  const img=new Image(38,38);
  img.alt='';
  img.src=new URL(url,new URL('../../assets/',import.meta.url)).href;
  return img;
}
export function renderGuide(body,info,player){
  if(!api)return false;
  const id=canonical(info.id);
  const rows=info.recipes??recipesFor(player);
  const level=realmLevel(player.tier);
  const sourceList=el('section'),useList=el('section');
  const line=(host,name,detail,action,text,minimum=0,icon=sourcePicture(action))=>{
    const row=el('div',null,'mg-line'),copy=el('div');
    if(icon)row.append(icon);
    copy.append(gradeMaterial(el('b',name),action?.id));
    const sub=el('small',detail);
    copy.append(sub);row.append(copy);
    if(action){
      const locked=level<minimum;
      const b=button(locked?(minimum>10?foundationTiers[minimum-11].label.replace('tầng ',''):'LK '+minimum):text,()=>api.go(action));
      b.disabled=locked;row.append(b);
    }
    host.append(row);return sub;
  };
  const quotas=[];
  for(const {label,key,site} of info.routes){
    const dungeon=dungeonBySource[key]??key;
    const camp=huntSpecies.get(key);
    let action,minimum=0,text='Tìm đường';
    if(dungeons.has(dungeon)){
      action={page:'dungeon',id:dungeon};text='Bí cảnh';minimum=dungeons.get(dungeon).level??5;
    }else if(camp||key==='tuyet-lang')action={page:'hunt',id:key};
    else if(site)action={page:'site',id:site};
    else if(encounterSources[key]){action={page:'story',id:key};minimum=1;}
    else if(key==='kun-boss'){action={page:'boss'};minimum=7;text='Xem Boss';}
    else if(key==='tower'){action={page:'tower',shop:label.includes('Cửa hàng')};minimum=3;text='Đến Tháp';}
    else if(key==='daily'||key==='checkin'){action={page:key};minimum=2;text='Mở';}
    const [name,...rest]=label.split(' · ');
    const sub=line(sourceList,name,rest.join(' · '),action,text,minimum,sourcePicture({id},key,site));
    if(encounterPlaces[key])sub.append(el('em',today[encounterState(player,key)]));
    else if(key)quotas.push({sub,key,dungeon:dungeons.has(dungeon)});
  }
  const plan=rows.find(p=>p.id===id&&['smith','alchemy'].includes(p.page));
  if(plan)line(sourceList,plan.page==='smith'?'Vật tư rèn':'Đan Phòng',Object.entries(plan.costs).map(([k,n])=>api.name(k)+' ×'+n).join(' · '),plan,'Công thức',plan.min);
  const market=marketItem(id);
  if(market)line(sourceList,'Phường Thị','Tìm trong các lô đang bán',{page:'market',id},'Tìm mua',3,sourcePicture(null,'market'));
  for(const text of info.exchanges)line(sourceList,'Đổi thưởng',text,{page:'exchange'},'Mở');
  if(!sourceList.childElementCount||!info.routes.length&&!plan)for(const text of info.sources)line(sourceList,text,'');
  for(const row of rows.filter(p=>p.costs[id])){
    const n=row.costs[id],have=stock(player,id);
    const detail=[row.variable?'':('Có '+have+'/'+n+(have<n?' · Thiếu '+(n-have):' · Đủ')),row.hint].filter(Boolean).join(' · ');
    line(useList,row.name,detail,row,row.action,realmAllows(player,row.page)&&row.min<=({artifacts:6,flightGear:7,mounts:4,enhancement:2,refine:8}[row.page]??0)?0:row.min);
  }
  for(const text of info.notes)line(useList,text,'');
  for(const [section,label] of [[sourceList,'Nguồn nhận'],[useList,'Công dụng']]){
    const count=section.childElementCount;
    if(!count)section.append(el('p','Chưa có dữ liệu cho mục này.'));
    section.prepend(el('h4',label+' · '+count));
  }
  const grid=el('div',null,'mg-grid');
  grid.append(sourceList,useList);body.append(grid);
  if(quotas.length)api.loot().then(result=>{
    if(!grid.isConnected)return;
    for(const {sub,key,dungeon} of quotas){
      const quota=result?.remaining?.[key];
      if(quota)sub.append(el('em','Còn '+quota.left+'/'+quota.limit+' lượt thưởng'));
      if(dungeon&&result?.chestsLeft!=null)sub.append(el('em','Rương chung còn '+result.chestsLeft+'/'+dailyChests));
    }
  }).catch(()=>{if(grid.isConnected)sourceList.append(el('p','Chưa tải được số lượt còn lại.'));});
  return true;
}
