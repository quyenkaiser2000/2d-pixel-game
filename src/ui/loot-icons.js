const forgeIcons=new Set(['cuc-linh-tuy','fang','frost','hide','linh-thach','linh-thiet','moon','phu-ho-ren','scale','thorn']);
const groupIcons={
  'vay-con-to':'scale','hai-linh-chau':'moon','bang-mach-tinh-hach':'frost','da-suong-bi':'hide',
  'hoa-tinh':'cuc-linh-tuy','nguyet-hoa-linh-lo':'moon','sa-thiet':'linh-thiet','vu-lan':'scale'
};

export function materialIconUrl(id) {
  return new URL(`../../assets/ui/forge/${forgeIcons.has(id)?id:groupIcons[id]??'frost'}.png`,import.meta.url).href;
}
