const forgeIcons=new Set(['cuc-linh-tuy','fang','frost','hide','linh-thach','linh-thiet','moon','phu-ho-ren','scale','thorn']);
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
  'vet-song-con', 'vo-hai-loa', 'vu-lan', 'vun-linh-thiet', 'xich-sa-thach',
]);

const materialAliases={
  'tan-trang-kiem-pho':'ban-ve','hac-bi-kip-vu-ho':'ban-ve',
  'tung-moc-chi-tuy':'tung-moc-tam','dai-hoi-xuan-dan':'hoi-xuan-tan','hai-linh-khi-dan':'hoi-khi-tan','lam-trieu-tan':'duong-tuc-tan',
  'ngoc-linh-ngu':'trieu-ngoc',
  'ngoc-van-ly':'lien-tam-chau','ngoc-linh-kinh':'bang-mach-tinh-hach','an-hai-kinh':'vo-hai-loa','ngoc-hai-luu':'hai-linh-chau',
  'an-san-con':'an-kiem-dau','alchemy:core':'fang','root-fragment':'linh-lo','alchemy:frost':'bang-mach-tinh-hach','herb':'linh-lo',
  'moi-thuan-ho':'thanh-lien-tu','ho-nha-thach':'truc-bi','ho-ngoc-so-khai':'linh-lo',
  'ho-an-lam':'tung-moc-tam','ho-an-huyen':'bang-mach-tinh-hach','ho-an-than':'lien-tam-chau',
  'ho-phach':'trieu-ngoc','ho-bi-kip-loi-anh':'ban-ve',
  'moi-thuan-loc':'thanh-lien-tu','son-loc-thao':'truc-bi','loc-ngoc-so-khai':'linh-lo',
  'loc-qua-rung':'tung-moc-tam','loc-ngoc-bach':'bang-mach-tinh-hach','loc-an-tien':'lien-tam-chau',
  'loc-ngoc-truc':'trieu-ngoc','loc-bi-kip-van-bo':'ban-ve'};
export function materialIconUrl(id) {
  if (id==='thuy-lan') return new URL('../../assets/ui/mounts/thuy-lan.webp',import.meta.url).href;
  id=materialAliases[id]??id;
  if (regionalIcons.has(id) || id?.startsWith('ban-ve-')) {
    return new URL(`../../assets/ui/loot/${id.startsWith('ban-ve-')?'ban-ve':id}.png`,import.meta.url).href;
  }
  return new URL(`../../assets/ui/forge/${forgeIcons.has(id)?id:'frost'}.png`,import.meta.url).href;
}

export function materialIcon(id) {
  const image=new Image(28,28);
  image.className='loot-item-icon';
  image.alt='';
  image.src=materialIconUrl(id);
  return image;
}
