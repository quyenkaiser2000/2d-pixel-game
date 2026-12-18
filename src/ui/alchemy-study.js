import {arts,schools,artLimit,pointsPerGrade} from '../characters/alchemy-arts.js';
import {alchemyStudy} from '../characters/alchemy.js';

const image=item=>`<img src="./assets/ui/${item.icon}.png" alt="">`;
const artFor=id=>arts.find(item=>item.id===id);
const locked=(art,study)=>art.parent && (study.grade<2 || !study.levels[art.parent]);

export function skillTree(p,key,disabled) {
  const study=alchemyStudy(p);
  const {levels,points,grade}=study;
  const art=artFor(key);
  const level=levels[key]??0;
  const reason=grade===0?'Mở từ Nhất phẩm':locked(art,study)?'Cần Nhị phẩm và '+artFor(art.parent).name+' cấp 1':
    level===artLimit?'Đã tối đa':points===0?'Đã dùng hết điểm':'';
  return `<div class="study-heading"><h3>Đan thuật</h3><strong>Điểm Đan Đạo · ${points} / ${grade*pointsPerGrade}</strong></div>
    <div class="study-tree">
      ${arts.map(a=>`<button data-art="${a.id}" aria-pressed="${key===a.id}" class="${locked(a,study)?'sealed':''}">
        ${image(a)}<b>${a.name}</b><small>${levels[a.id]??0} / ${artLimit}</small></button>`).join('')}
    </div>
    <section class="study-info">
      <div><h4>${art.name} · +${level*art.step}%${level<artLimit?' → +'+(level+1)*art.step+'%':''}</h4>
      <p>Mỗi cấp cộng ${art.step}% ${art.text}.</p></div>
      <button data-learn="${level}" ${disabled||reason?'disabled':''}>${reason||'Nâng cấp · 1 điểm'}</button>
    </section>
    <small role="status">Mỗi lần thăng phẩm nhận ${pointsPerGrade} điểm. Chỉ áp dụng cho đan dược ngoài Nhập Môn Đan.</small>`;
}

export function specialties(p,choice,disabled) {
  const {school,grade}=alchemyStudy(p);
  const selected=schools.find(item=>item.id===choice);
  return `<div class="study-heading"><h3>Chuyên môn</h3><strong>${school?.name??'Mở từ Tam phẩm'}</strong></div>
    <div class="study-schools">
      ${schools.map(s=>`<section class="${(school?.id??choice)===s.id?'chosen':''}">
        ${image(s)}<h4>${s.name}</h4><p>${s.text}</p>
        ${school? (s===school?'<strong>Đang tu tập</strong>':''):
          `<button data-school="${s.id}" ${disabled||grade<3?'disabled':''}>Chọn ${s.name}</button>`}
      </section>`).join('')}
    </div>
    ${selected && !school ? `<div class="study-confirm"><b>Chốt ${selected.name}? Không thể đổi sau khi xác nhận.</b>
      <button data-cancel-school>Hủy</button><button data-confirm-school ${disabled?'disabled':''}>Xác nhận</button></div>`:''}
    <small role="status">${school?'Hiệu quả tự áp dụng trong Đan Phòng.':'Mỗi nhân vật chọn một chuyên môn, không tốn điểm Đan Đạo.'}</small>`;
}
