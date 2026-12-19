import {attributes,capacity,loadout,pieceStats,price,quality,sets,slots,species} from '../characters/beast-gear.js';
import {craneFeather} from '../characters/crane.js';
import {mountStableSlots} from '../characters/mount-stable.js';

const pct=n=>Number((n/10).toFixed(1))+'%';
const describe=([i,n])=>attributes[i]+' +'+pct(n);
export function gearView({act,card,command,element,fact,perform,render,controls}){
 let slot=0,set=0,gem=1,selected;
 return (player,a,branch,active)=>{
  const kind=branch?.kind??'crane',fiber=branch?.fiber??craneFeather;
  const stock=player.equipment.materials;
  const names={[fiber]:branch?.materials.find(m=>m.id===fiber)?.label??'Lông Hạc Rụng','linh-thiet':'Linh Thiết','linh-thu-10':'Hồn Thạch'};
  const kit=loadout(player,a,kind),all=player.journeys.armory?.items??[];
  const equipped=kit.items.find(it=>it.slot===slot);
  const list=all.filter(it=>it.slot===slot);
  const g=list.find(it=>it.id===selected)??equipped??list[0];
  const label=it=>sets[it.set].name+' +'+it.level;
  function choose(box,title,entries,index,change){
   const row=element('label',title,'kit-select');
   const select=element('select');
   select.dataset.mountKey=title;
   entries.forEach(name=>select.add(new Option(name)));
   select.selectedIndex=index;
   select.onchange=()=>{change(select.selectedIndex);render();};
   row.append(select);
   box.append(row);
  }
  function paid(box,op,title,suffix,warning){
   const costs=Object.entries(price(op,g,fiber));
   const text=costs.map(([k,n])=>names[k]+' ×'+n).join(' · ');
   const reason=costs.some(([k,n])=>(stock[k]??0)<n)?'Thiếu nguyên liệu.':'';
   const id='spirit-kit:'+op+':'+suffix;
   act(box,title+' · '+text,async()=>{
    if(warning&&!window.confirm(warning)) return;
    await perform(id);
   },reason,'mount-primary',id);
  }
  const summary=card(controls,'Linh trang · '+kit.items.length+'/6','Chỉ số trước cộng hưởng, tối đa 10% mỗi loại. Đúng loài tăng 25% dòng chính.');
  for(const [i,n] of kit.stats.entries()) if(n) fact(summary,attributes[i],'+'+pct(Math.min(100,n)));
  for(const [i,n] of kit.counts.entries()) if(n) fact(summary,sets[i].name,n+'/6',[
    n>=2&&describe([sets[i].stats[0],10]),n>=4&&describe([sets[i].stats[1],20]),n===6&&sets[i].effect
  ].filter(Boolean).join(' · ')||'Cần 2 món để mở hiệu ứng.');
  choose(summary,'Vị trí',slots(kind).map((name,i)=>{
   const it=kit.items.find(x=>x.slot===i);
   return name+' · '+(it?label(it):'Trống');
  }),slot,i=>{slot=i;selected=null;});
  if(!active){fact(summary,'Chọn thú này để quản lý đồ.','');return;}
  const forge=card(controls,'Rèn '+slots(kind)[slot]+' · '+species[kind],Object.entries(names).map(([k,n])=>n+' ×'+(stock[k]??0)).join(' · '));
  choose(forge,'Bộ',sets.map(s=>s.name),set,i=>set=i);
  sets[set].stats.forEach((v,i)=>fact(forge,2+i*2+' món',describe([v,10+i*10])));
  fact(forge,'6 món','Liên kết',sets[set].effect+'. Khi võ kỹ kích hoạt liên kết từ bậc 3.');
  if(all.length<capacity) paid(forge,'craft','Rèn',slot+':'+set);
  else fact(forge,'Kho đầy','48/48');
  if(!g) return;
  const roster=mountStableSlots(player);
  const owner=it=>it.owner===a.id?'Đang mặc':it.owner?'Ô thú '+(1+roster.findIndex(x=>x?.id===it.owner)):'Kho';
  const box=card(controls,'Kho chung · '+all.length+'/'+capacity,'Mỗi 3 cấp cường hóa tăng thêm 0,2% dòng chính. Hồn Thạch chế tạo ở Bồi dưỡng.');
  choose(box,slots(kind)[slot],list.map((it,i)=>(i+1)+'. '+label(it)+' · '+owner(it)+(it.locked?' 🔒':'')),list.indexOf(g),i=>selected=list[i].id);
  fact(box,quality[g.grade]+' · '+species[g.kind],label(g),pieceStats(g,kind).map(describe).join(' · '));
  const send=(op,title,reason)=>command(box,'spirit-kit:'+op+':'+g.id,title,reason);
  send('lock',g.locked?'Mở khóa':'Khóa');
  if(g.locked) return;
  if(g===equipped) send('remove','Tháo về kho');
  else if(!equipped?.locked){
   const equip='spirit-kit:equip:'+g.id;
   act(box,g.owner?'Chuyển từ '+owner(g):equipped?'Thay đồ':'Trang bị',()=>{
    if(!g.owner||window.confirm('Tháo khỏi '+owner(g)+' và chuyển sang thú này?')) perform(equip);
   },null,'mount-primary',equip);
   if(!g.owner&&equipped?.level>g.level) command(box,'spirit-kit:inherit:'+g.id+':'+equipped.id,'Hoán đổi cấp với món đang mặc (+'+equipped.level+')');
  }else fact(box,'Món đang mặc đã khóa.','');
  if(g.level<15) paid(box,'level','Cường hóa +'+(g.level+1),g.id);
  if(g.grade<4) paid(box,'grade','Nâng lên '+quality[g.grade+1],g.id);
  paid(box,'roll','Tẩy dòng phụ '+attributes[g.sub],g.id);
  choose(box,'Khảm',attributes.map(n=>n+' +0,6%'),gem-1,i=>gem=i+1);
  if(g.gem!==gem) paid(box,'gem',g.gem?'Thay đá':'Khảm đá',g.id+':'+gem,g.gem&&'Thay đá sẽ mất đá cũ.');
  if(!g.owner) act(box,'Phân giải',()=>{
   if(window.confirm('Hủy '+label(g)+' và đá khảm để nhận '+(1+g.grade+Math.floor(g.level/3))+' Linh Thiết?')) perform('spirit-kit:salvage:'+g.id);
  },null,'mount-danger');
 };
}
