import {recipes} from '../characters/spirit-growth.js';
import {craneXpThresholds} from '../characters/crane.js';

const usage=['+30 EXP','+100 EXP','Tăng thân mật','Hoàn điểm','Tẩy tư chất','Giữ tư chất',
  'Đột phá I','Đột phá II–III','Ghép Chân Huyết','Đột phá IV','Nâng phẩm hoặc khảm đá',
  'Tinh thông','Đổi thiên phú','Đổi nhánh'];
const sources={4:'Quái biến dị',6:'Tuyết Lang',7:'Hàn Băng Huyền Thú',8:'Côn Tổ'};
export function workshop({controls,element,card,act,command,render,fact,icon}) {
  let index=0;
  return (animal,stock,fiber,name,active)=>{
    const item=recipes[index];
    const source=item.cost?fiber:recipes[8].id;
    const need=item.cost||8,held=stock[source]??0;
    const box=card(controls,item.label+' ×1',usage[index]+(sources[index]?' · Cũng rơi từ '+sources[index]:''),
      icon(item.id));
    box.classList.add('spirit-output');
    const row=fact(box,item.cost?name:recipes[8].label,held+'/'+need,null,icon(source));
    if (held<need) row.dataset.missing='';
    const reason=active?'':'Chọn thú này để chế tạo.';
    command(box,'spirit-craft'+index,'Chế tạo',reason||(held<need?'Còn thiếu '+(need-held)+' nguyên liệu.':''),'mount-primary');
    if (index<2 && stock[item.id]) {
      const cap=animal.tier===1?craneXpThresholds[4]:craneXpThresholds.at(-1);
      command(box,index?'spirit-elixir':'spirit-fruit','Dùng 1 · '+usage[index],reason||(animal.xp>=cap?'Đã đạt giới hạn EXP.':''));
    }
    const book=card(controls,'Công thức','Số trên ô là lượng đang có. Bồi dưỡng dùng thành phẩm trước, sau đó mới trừ nguyên liệu.');
    const grid=element('div',null,'supply-grid');
    book.append(grid);
    recipes.forEach(({id,label},i)=>{
      const tile=act(grid,label,()=>{
        index=i;
        render();
        controls.scrollTop=0;
        if (getComputedStyle(controls).overflowY==='visible') controls.closest('.mount-management').scrollIntoView({block:'start'});
      },null,'spirit-tile','recipe-'+i);
      tile.prepend(icon(id));
      tile.append(element('b',String(stock[id]??0)));
      tile.setAttribute('aria-pressed',String(i===index));
    });
  };
}
