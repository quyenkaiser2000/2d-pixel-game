import {attributes,capacity,loadout,pieceStats,price,quality,sets,slots,species} from '../characters/beast-gear.js';
import {craneFeather} from '../characters/crane.js';
import {mountStableSlots} from '../characters/mount-stable.js';

const pct=n=>Number((n/10).toFixed(1))+'%';
const describe=([i,n])=>attributes[i]+' +'+pct(n);
const label=it=>sets[it.set].name+' +'+it.level;
const tint=['#ffad73','#9ccaff','#8de4c9','#d9b0ff'];

export function gearView({act,card,command,element,fact,perform,render,controls,icon,switchSection}){
  let slot=0,set=0,gem=1,selected,operation=0,last;
  return (player,a,branch,active,page)=>{
    if (last!==a.id) {last=a.id;selected=undefined;slot=0;operation=0;}
    const kind=branch?.kind??'crane',fiber=branch?.fiber??craneFeather;
    const stock=player.equipment.materials;
    const names={[fiber]:branch?.materials.find(m=>m.id===fiber)?.label??'Lông Hạc Rụng','linh-thiet':'Linh Thiết','linh-thu-10':'Hồn Thạch'};
    const kit=loadout(player,a,kind),all=player.journeys.armory?.items??[];
    const equipped=kit.items.find(it=>it.slot===slot);
    const list=all.filter(it=>it.slot===slot);
    const g=list.find(it=>it.id===selected)??equipped??list[0];
    const titles=slots(kind);

    const art=i=>icon([kind==='crane'?'yen':kind+'-yen','tiger-giap',kind==='tiger'?'fang':'hai-linh-chau',
      ({crane:'vu',kun:'vay-con-to',tiger:'ho-nha-thach',deer:'loc-ngoc-bach'})[kind],'deer-chuong','kun-chau'][i]);
    function choices(box,key,entries,current,change,columns=2) {
      const grid=element('div',null,'spirit-grid');
      grid.style.setProperty('--cols',columns);
      box.append(grid);
      return entries.map((title,i)=>{
        const tile=act(grid,title,()=>{change(i);render();},null,'spirit-tile',key+'-'+i);
        tile.setAttribute('aria-pressed',String(i===current));
        return tile;
      });
    }
    function paid(box,op,title,suffix,warning){
      const costs=Object.entries(price(op,g,fiber));
      const group=element('div',null,'spirit-costs');
      box.append(group);
      for(const [k,n] of costs){
        const have=stock[k]??0;
        const row=fact(group,names[k],have+'/'+n,null,icon(k));
        if(have<n) row.dataset.missing='';
      }
      const reason=costs.some(([k,n])=>(stock[k]??0)<n)?'Chưa đủ nguyên liệu.':'';
      const id='spirit-kit:'+op+':'+suffix;
      act(box,title,()=>{
        if(!warning||window.confirm(warning)) perform(id);
      },reason,'mount-primary',id);
    }
    const box=card(controls,['Linh trang · '+kit.items.length+'/6','Rèn cho '+species[kind],'Kho chung · '+all.length+'/'+capacity][page]);
    const tiles=choices(box,'slot',titles,slot,i=>{slot=i;selected=null;operation=0;},3);
    tiles.forEach((tile,i)=>{
      const it=kit.items.find(x=>x.slot===i);
      const count=all.filter(x=>x.slot===i).length;
      tile.classList.add('kit-slot');
      tile.prepend(art(i));
      tile.append(element('small',page===2?count+' món':it?label(it):'Trống'));
      if(it) tile.style.setProperty('--tone',tint[it.set]);
      else if(!page) tile.classList.add('kit-empty');
    });
    if(!active) {
      fact(box,'Chọn thú này để quản lý đồ.','');
      if(page) return;
    }
    if(page===0){
      const row=element('div',null,'spirit-actions');
      if(active) box.append(row);
      act(row,'Rèn '+titles[slot],()=>switchSection(1),null,'mount-primary');
      act(row,equipped?'Quản lý +'+equipped.level:'Mở kho · '+list.length,()=>{selected=equipped?.id;switchSection(2);});
      const stats=card(controls,'Chỉ số linh trang','Trước cộng hưởng · Tối đa 10% mỗi chỉ số. Đúng loài tăng 25% dòng chính.');
      const grid=element('div',null,'spirit-costs');
      stats.append(grid);
      kit.stats.forEach((n,i)=>fact(grid,attributes[i],'+'+pct(Math.min(100,n))));
      kit.counts.forEach((n,i)=>{
        if(n) fact(stats,sets[i].name,n+'/6',[
          n>=2&&describe([sets[i].stats[0],10]),n>=4&&describe([sets[i].stats[1],20]),n===6&&sets[i].effect
        ].filter(Boolean).join(' · ')||'Cần 2 món để mở hiệu ứng.');
      });
      return;
    }
    if(page===1){
      choices(box,'set',sets.map(s=>s.name),set,i=>set=i).forEach((el,i)=>el.style.color=tint[i]);
      const stats=pieceStats({slot,kind,grade:0,level:0,sub:0},kind);
      const forge=card(controls,titles[slot]+' · '+sets[set].name,describe(stats[0])+' · Dòng phụ ngẫu nhiên',art(slot));
      forge.classList.add('spirit-output');
      if(all.length<capacity) paid(forge,'craft','Rèn vào kho',slot+':'+set);
      else fact(forge,'Kho đầy',capacity+'/'+capacity);
      const s=sets[set];
      fact(forge,'Bộ '+s.name,kit.counts[set]+'/6','2 món · '+describe([s.stats[0],10])+'   /   4 món · '+describe([s.stats[1],20]));
      fact(forge,'6 món · Liên kết từ bậc III','',s.effect);
      return;
    }
    if(!g){
      act(box,'Rèn '+titles[slot],()=>switchSection(1),null,'mount-primary');
      return;
    }
    const roster=mountStableSlots(player);
    const owner=it=>it.owner===a.id?'Đang mặc':it.owner?'Ô thú '+(1+roster.findIndex(x=>x?.id===it.owner)):'Kho';
    const tilesInBag=choices(box,'item',list.map(label),list.indexOf(g),i=>{selected=list[i].id;operation=0;});
    tilesInBag.forEach((tile,i)=>{
      const it=list[i];
      tile.style.color=tint[it.set];
      tile.append(element('small',quality[it.grade]+' · '+owner(it)+(it.locked?' · Khóa':'')));
    });
    tilesInBag[0].parentElement.classList.add('kit-bag');
    const detail=card(controls,titles[slot]+' '+label(g)+' · '+quality[g.grade]+' · '+species[g.kind],pieceStats(g,kind).map(describe).join(' · '),art(slot));
    detail.classList.add('spirit-output');
    if(equipped && equipped!==g) fact(detail,'Đang mặc',label(equipped),pieceStats(equipped,kind).map(describe).join(' · '));
    const row=element('div',null,'spirit-actions');
    detail.append(row);
    const send=(op,title)=>command(row,'spirit-kit:'+op+':'+g.id,title);
    send('lock',g.locked?'Mở khóa':'Khóa');
    if(g.locked) return;
    if(g===equipped) send('remove','Tháo về kho');
    else if(!equipped?.locked){
      const equip='spirit-kit:equip:'+g.id;
      act(row,g.owner?'Chuyển từ '+owner(g):equipped?'Thay đồ':'Trang bị',()=>{
        if(!g.owner||window.confirm('Tháo khỏi '+owner(g)+' và chuyển sang thú này?')) perform(equip);
      },null,'mount-primary',equip);
      if(!g.owner&&equipped?.level>g.level) command(detail,'spirit-kit:inherit:'+g.id+':'+equipped.id,'Hoán đổi cấp với món đang mặc (+'+equipped.level+')');
    }else fact(detail,'Món đang mặc đã khóa.','');
    choices(detail,'operation',['Cường hóa','Nâng phẩm','Tẩy','Khảm'],operation,i=>operation=i,4);
    if(operation<2){
      const level=operation===0,key=level?'level':'grade';
      if(g[key]<(level?15:4)){
        const next={...g,[key]:g[key]+1};
        fact(detail,'Sau nâng cấp','',pieceStats(next,kind).map(describe).join(' · '));
        paid(detail,key,level?'Cường hóa +'+next.level:'Nâng lên '+quality[next.grade],g.id);
      }else fact(detail,'Đã đạt tối đa','');
    }else if(operation===2) paid(detail,'roll','Tẩy dòng phụ '+attributes[g.sub],g.id);
    else {
      fact(detail,'Hồn Thạch · +0,6%',g.gem?attributes[g.gem-1]:'Trống','Chế tạo tại Bồi dưỡng.');
      choices(detail,'gem',attributes,gem-1,i=>gem=i+1,3);
      if(g.gem!==gem) paid(detail,'gem',g.gem?'Thay đá':'Khảm đá',g.id+':'+gem,g.gem&&'Thay đá sẽ mất đá cũ.');
    }
    if(!g.owner) act(detail,'Phân giải',()=>{
      if(window.confirm('Hủy '+label(g)+' và đá khảm để nhận '+(1+g.grade+Math.floor(g.level/3))+' Linh Thiết?')) perform('spirit-kit:salvage:'+g.id);
    },null,'mount-danger');
  };
}
