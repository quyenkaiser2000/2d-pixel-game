// Rarity belongs to the material. Different sources can have different odds.
export const materialGrades = Object.freeze({
  pham:'Phàm phẩm', linh:'Linh phẩm', huyen:'Huyền phẩm', dia:'Địa phẩm', thien:'Thiên phẩm'
});
const groups = {
  pham: [
    'alchemy:herb','fang','hide','da-suong-bi','tung-moc-tam','truc-bi','linh-lo',
    'thanh-lien-tu','vu-lan','thuy-tuc-nang','hai-diem','vo-hai-loa','day-hai-dang',
    'sa-thiet','thorn','hoa-tinh','vun-linh-thiet','thuc-an-linh-thu'
  ],
  linh: [
    'alchemy:core','alchemy:tuyet-lien','alchemy:bang-tam','tuyet-vi-mao','bang-tam-ti',
    'linh-thiet','phoi-tai-ren','tung-moc-chi-tuy','xich-sa-thach','hac-dieu-thach','trung-loc',
    'giap-xich-nham','lam-trieu-sa'
  ],
  huyen: [
    'alchemy:frost','alchemy:tru-dam','frost','han-tru-bi','moon','lien-tam-chau',
    'trieu-ngoc','sa-giap-hach','dung-hoa-tam','scale','bang-toi-thach','hoa-toi-thach',
    'thanh-phong-linh-phan',
    'loi-van-thiet','tang-kiem-thiet','thu-linh-thach','trung-ho','trung-con'
  ],
  dia: [
    'root-fragment','bang-mach-tinh-hach','hai-linh-chau','an-san-con','phu-ho-ren',
    'an-chuyen-ren','han-suong-bang-tam','tan-trang-kiem-pho','alchemy:loi-tuy','alchemy:tinh-kim','alchemy:tinh-moc','alchemy:tinh-thuy',
    'alchemy:tinh-hoa','alchemy:tinh-tho','tan-quyen-tang-kiem','tan-quyen-loi-tran','tan-quyen-tho-cuong'
  ],
  thien: ['tan-quyen-kiem-vuc','cuc-linh-tuy','nguyet-hoa-linh-lo','vay-con-to']
};
const grades = new Map(Object.entries(groups).flatMap(([grade,ids])=>ids.map(id=>[id,grade])));
export function materialGrade(id) {
  if(!id)return;
  if(id==='manh-linh-can')return 'dia';
  const key=id.replace(/^alchemy-/,'alchemy:');
  return grades.get(key)??grades.get('alchemy:'+key);
}
export const materialGradeName = id=>materialGrades[materialGrade(id)];
