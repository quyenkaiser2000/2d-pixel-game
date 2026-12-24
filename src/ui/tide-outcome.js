import {wardrobePreview} from '../characters/heroine-previews.js';
import {resetMs} from '../maps/tran-uyen/event.js';

const outcomes={
  victory:['Trấn Uyên đại thắng','Phong ấn đã khôi phục. Ma Uyên trở lại tĩnh lặng.'],
  altar:['Trấn Uyên thất thủ','Trận nhãn đã bị phá hủy. Ma khí tràn vào nhân gian!'],
  timeout:['Phong ấn sụp đổ','Đã hết 20 phút phòng thủ. Thú Triều vẫn chưa bị đẩy lùi.']
};
const lanes=['Tây','Trung','Đông'];
const number=n=>n.toLocaleString('vi-VN');
const elem=(tag,value)=>{const e=document.createElement(tag);e.textContent=value;return e;};
const pad=n=>String(n).padStart(2,'0');
export const clock=ms=>{
  const total=Math.ceil(ms/1000),hours=Math.floor(total/3600);
  return (hours?hours+':':'')+pad(Math.floor(total/60)%60)+':'+pad(total%60);
};

function rewards(root,receipts){
  root.replaceChildren();
  for(const [key,label] of [['tide-wave-','Thưởng đợt'],['tran-uyen','Thắng trận'],['tide-top','Top 10'],['tide-scroll','Tàn quyển']]){
    const entries=Object.entries(receipts??{}).filter(([id])=>id.startsWith(key));
    const row=elem('div','');
    const totals=new Map(),notes=new Set();
    let cleared=0;
    for(const [,gifts] of entries){
      if(!Array.isArray(gifts)){
        notes.add(({pending:'Đang ghi…',limited:'Đã hết lượt',error:'Lỗi lưu thưởng'})[gifts]??'Chưa xác nhận');
        continue;
      }
      cleared++;
      if(key==='tide-scroll' && !gifts.length)notes.add('Lần này không trúng');
      for(const gift of gifts)totals.set(gift.id,(totals.get(gift.id)??0)+gift.count);
    }
    row.append(elem('span',label+(key==='tide-wave-'&&cleared?' × '+cleared:'')));
    if(!entries.length)notes.add('Không đạt');
    for(const [id,value] of totals){
      const item=elem('b','+'+value),icon=new Image();
      icon.src=id==='linh-thach'?'./assets/ui/daily/linh-thach.png':'./assets/ui/loot/'+id+'.png';
      icon.alt=icon.title=({'linh-thach':'Linh Thạch','tan-quyen-kiem-vuc':'Tàn Quyển Kiếm Vực'})[id]??'Triều Ngọc';
      item.prepend(icon);row.append(item);
    }
    if(notes.size)row.append(elem('small',[...notes].join(' · ')));
    root.append(row);
  }
}
export function bindOutcome({openDialog,enter,join}){
  const panel=document.querySelector('#ty-result'),notice=document.querySelector('#ty-notice');
  const find=s=>panel.querySelector(s);
  const reopen=document.querySelector('#ty-reopen');
  let shown,paid,previous='',lastEvent,low=100,until=0;
  notice.querySelector('button').onclick=join;
  find('.hud-dialog-close').onclick=()=>panel.close();
  find('.ty-join').onclick=()=>{panel.close();enter();};
  reopen.onclick=()=>openDialog(panel);
  function show(s){
    const {reason,completed,ranked,elapsed}=s.result;
    panel.dataset.outcome=reason;
    find('h2').textContent=outcomes[reason][0];
    find('p').textContent=outcomes[reason][1];
    find('.ty-summary').replaceChildren(...[
      ['Đợt hoàn thành',completed+'/10'],['Tham chiến',ranked.length],['Thời gian',clock(elapsed)],
      ['Tế đàn',Math.ceil(s.hp/120)+'%'],['Số hạ',s.kills],['Sát thương',number(s.score)],['Xếp hạng',s.rank?'#'+s.rank:'—']
    ].map(([name,n])=>{const el=elem('div',name);el.append(elem('b',n));return el;}));
    find('ol').replaceChildren(...ranked.map(person=>{
      const row=elem('li',''),img=new Image(),info=elem('span',person.name);
      img.src=wardrobePreview({...person,appearance:person.appearance==='female'?'female':'male'}).portrait;
      img.alt='';
      if(person.title)info.append(elem('small',person.title));
      row.dataset.place=person.rank??0;
      row.append(elem('b',person.rank??'–'),img,info,elem('strong',person.kills+' hạ'));
      return row;
    }));
    paid=undefined;shown=s.event;
    openDialog(panel);
  }
  function banner(id,title,line,theme='warn',button=false,duration=3300){
    if(previous===id)return;
    previous=id;until=Date.now()+duration;
    notice.dataset.theme=theme;
    notice.querySelector('strong').textContent=title;
    notice.querySelector('span').textContent=line;
    notice.querySelector('button').hidden=!button;
    notice.hidden=false;
  }
  return (s,here,remaining)=>{
    if(!here||!s?.reason){
      if(panel.open)panel.close();
      reopen.hidden=true;
      shown=undefined;
    }
    if(Date.now()>until)notice.hidden=true;
    if(!s?.event){notice.hidden=true;return;}
    const key=s.event+here;
    if(lastEvent!==key){previous='';lastEvent=key;low=100;notice.hidden=true;}
    const now=s.deadline-remaining;
    if(s.reason){
      const age=resetMs-remaining;
      if(age<4200)banner('end',...outcomes[s.reason],s.reason==='victory'?'win':'loss',false,4200-age);
      if(here&&s.result&&age>=4200){
        if(shown!==s.event)show(s);
        reopen.hidden=false;
        find('time').textContent='Về Tông Môn sau '+clock(remaining);
        const stamp=JSON.stringify(s.receipts??{});
        if(paid!==stamp){rewards(find('.ty-receipts'),s.receipts);paid=stamp;}
      }
      return;
    }
    if(s.status==='gather'){
      if(remaining<=5000)banner('break','Phong ấn rạn nứt','Ba Ma Môn sắp mở!','warn',false,remaining);
      else banner('gather','Ma Uyên dị động','Thú Triều bắt đầu sau '+clock(remaining)+' · Tập kết tại Trấn Uyên','warn',!here,6500);
      if(previous==='gather')notice.querySelector('span').textContent='Thú Triều bắt đầu sau '+clock(remaining)+' · Tập kết tại Trấn Uyên';
      return;
    }
    if(s.status!=='running')return;
    if(!here){
      if(remaining>1195000)banner('start','Thú Triều giáng lâm','Ba Ma Môn đã mở · Tiếp viện Trấn Uyên','warn',true);
      return;
    }
    const threshold=[10,25,50,75].find(n=>s.hp<=n*120);
    if(threshold&&threshold<low){
      low=threshold;
      banner('life'+low,low<=25?'Trận nhãn nguy cấp!':'Kết giới suy yếu','Tế đàn còn '+Math.ceil(s.hp/120)+'% máu · Mau quay về phòng thủ!','loss');
    }else if(previous.startsWith("life")&&!notice.hidden)return;
    else if(s.bossAt&&now-s.bossAt<3600){
      banner('boss','Trấn Uyên Ma Quân','“Vạn năm phong ấn, hôm nay bản tọa trở về!”','boss',false,4000);
    }else if(s.breach&&now-s.breach.at<3000){
      banner('gate'+s.breach.at,'Phòng tuyến bị xuyên thủng','Quân địch từ '+s.breach.lanes.map(i=>lanes[i]+' Quan').join(', ')+' đang áp sát trận nhãn!','loss');
    }else if(now-s.waveAt<2600){
      const title=s.wave===1?'Thú Triều giáng lâm':'Đợt '+s.wave+(s.wave===5||s.wave===9?' · Ma Tướng xuất thế':s.wave===10?' · Quyết chiến':' · Yêu ma tiến công');
      banner('wave'+s.wave,title,s.total+' quân từ ba Ma Môn · Bảo vệ trận nhãn');
    }
  };
}
