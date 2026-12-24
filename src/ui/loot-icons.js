import {gradeMaterial} from './material-grade.js';
const forgeIcons=new Set(['thanh-phong-linh-phan','han-suong-bang-tam','nguyet-hoa-linh-lo','cuc-linh-tuy','fang','frost','hide','linh-thach','linh-thiet','moon','phu-ho-ren','scale','thorn']);
const regionalIcons=new Set([
  'moi-thu-hac', 'thuc-an-linh-thu', 'long-hac-rung', 'linh-vu-so-khai',
  'an-cat', 'an-chuyen-ren', 'an-kiem-dau', 'bac-minh-tran-hai',
  'ban-ve', 'bang-mach-tinh-hach', 'bang-toi-thach', 'bua-ren-linh-hoa', 'chi-huyet-tan',
  'da-suong-bi', 'dan-yeu-huong', 'day-hai-dang', 'don-hanh-phu', 'dung-hoa-tam',
  'duong-tuc-tan', 'giap-xich-nham', 'hac-dieu-thach', 'hai-diem', 'hai-linh-chau',
  'han-vu', 'hoa-tinh', 'hoa-toi-thach', 'hoi-khi-tan', 'hoi-tong-phu',
  'hoi-xuan-tan', 'khinh-hanh-phu', 'khung-hai-trieu', 'khung-huyen-bang', 'khung-tuyet-nha',
  'khung-vo-dai', 'kiem-bach-nha', 'kiem-dau', 'kiem-quang-bang-vu', 'kiem-truc-tap',
  'la-ban-co', 'lam-trieu-sa', 'lien-tam-chau', 'linh-hoa-dang', 'linh-lo',
  'manh-bia-tran-uyen', 'on-mach-dan', 'pha-bang', 'phoi-tai-ren', 'phu',
  'sa-giap-hach', 'sa-thiet', 'tan', 'thanh-lien-tu', 'thanh-nhiet-dan',
  'tho-san-tuyet-lam', 'thuy-tuc-nang', 'ti-doc-dan', 'trieu-ngoc', 'truc-bi',
  'tu-linh-huong', 'tung-moc-tam', 'vay-con-to', 'vay-hoa-thach', 'vay-lam-ngoc',
  'vet-song-con', 'vo-hai-loa', 'loi-van-thiet', 'tang-kiem-thiet', 'vu-lan', 'vun-linh-thiet', 'xich-sa-thach',
  'tuyet-vi-mao', 'bang-tam-ti', 'han-tru-bi',
]);

const extraIcons = new Set([
  "tan-trang-kiem-pho",
  "tan-quyen-kiem-vuc",
  "tan-quyen-tang-kiem",
  "tan-quyen-loi-tran",
  "tan-quyen-tho-cuong",
  "hac-bi-kip-vu-ho",
  "tung-moc-chi-tuy",
  "dai-hoi-xuan-dan",
  "hai-linh-khi-dan",
  "lam-trieu-tan",
  "ngoc-linh-ngu",
  "ngoc-van-ly",
  "ngoc-linh-kinh",
  "an-hai-kinh",
  "ngoc-hai-luu",
  "an-san-con",
  "moi-thuan-ho",
  "ho-nha-thach",
  "ho-ngoc-so-khai",
  "ho-an-lam",
  "ho-an-huyen",
  "ho-an-than",
  "ho-phach",
  "ho-bi-kip-loi-anh",
  "moi-thuan-loc",
  "son-loc-thao",
  "loc-ngoc-so-khai",
  "loc-qua-rung",
  "loc-ngoc-bach",
  "loc-an-tien",
  "loc-ngoc-truc",
  "loc-bi-kip-van-bo"
]);
// Nguyên liệu Đan Phòng mới (Rừng Tuyết mở rộng) có icon riêng trong assets/ui/alchemy.
const alchemyIcons = new Set(['tuyet-lien','bang-tam','tru-dam','loi-tuy','tinh-kim','tinh-moc','tinh-thuy','tinh-hoa','tinh-tho']);
const dailyMaterials = new Map([
  ['alchemy:core', 'core'], ['alchemy:frost', 'frost'], ['alchemy:herb', 'herb'], ['herb', 'herb'],
  ...['linh-thach', 'linh-thiet', 'cuc-linh-tuy', 'thuc-an-linh-thu', 'phu-ho-ren', 'root-fragment'].map(id => [id, id])
]);
const mountMaterials = new Map([
  ['hac-vuot-gio', 'vu'], ['hac-tien-vu', 'vu'], ['hac-bi-kip-dan-phong', 'bi-kip'],
  ['thuy-lan', 'thuy-lan']
]);
export function materialIconUrl(id) {
  if (id==="alchemy:frost") return new URL("../../assets/ui/alchemy/frost.png",import.meta.url).href;
  if (id==="core") id="alchemy:core";
  const alchemy = id?.startsWith?.('alchemy:') ? id.slice(8) : id;
  if (alchemyIcons.has(alchemy)) return new URL('../../assets/ui/alchemy/' + alchemy + '.png', import.meta.url).href;
  const mount = mountMaterials.get(id);
  if (mount) return new URL('../../assets/ui/mounts/' + mount + '.webp?v=pixel2', import.meta.url).href;
  if (id === 'hac-van-thach') id = 'trieu-ngoc';
  const reward = dailyMaterials.get(id);
  if (reward) return new URL('../../assets/ui/daily/' + reward + '.png?v=pixel2', import.meta.url).href;
  if (extraIcons.has(id)) return new URL('../../assets/ui/loot/' + id + '.png?v=pixel2',import.meta.url).href;
  if (regionalIcons.has(id) || id?.startsWith('ban-ve-')) {
    return new URL(`../../assets/ui/loot/${id.startsWith('ban-ve-')?'ban-ve':id}.png?v=pixel2`,import.meta.url).href;
  }
  return new URL(`../../assets/ui/forge/${forgeIcons.has(id)?id:'frost'}.png?v=pixel2`,import.meta.url).href;
}

export function materialIcon(id) {
  const image=new Image(28,28);
  image.className='loot-item-icon';
  image.alt='';
  image.src=materialIconUrl(id);
  return gradeMaterial(image,id,'icon');
}
