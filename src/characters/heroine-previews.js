const base={
  figure:new URL('../../assets/characters/nu-kiem-tu/chon-mac-dinh.png',import.meta.url).href,
  portrait:new URL('../../assets/characters/nu-kiem-tu/chan-dung.webp',import.meta.url).href
};
const moon={
  figure:new URL('../../assets/characters/nu-kiem-tu/chon-nguyet-hoa.png',import.meta.url).href,
  portrait:new URL('../../assets/characters/nu-kiem-tu/chan-dung-nguyet-hoa.webp',import.meta.url).href
};

export function heroinePreview(player) {
  if (player.appearance==='female') return player.skin==='nguyet-hoa' ? moon : base;
}
