const base={id:'default', name:'Pháp y mặc định',
  figure:new URL('../../assets/characters/nu-kiem-tu/chon-mac-dinh.png',import.meta.url).href,
  portrait:new URL('../../assets/characters/nu-kiem-tu/chan-dung.webp',import.meta.url).href
};
const moon={id:'nguyet-hoa', name:'Nguyệt Hoa',
  figure:new URL('../../assets/characters/nu-kiem-tu/chon-nguyet-hoa.png',import.meta.url).href,
  portrait:new URL('../../assets/characters/nu-kiem-tu/chan-dung-nguyet-hoa.webp',import.meta.url).href
};

export const heroineSkins=[base,moon];

export function heroinePreview(player) {
  if (player.appearance==='female') return heroineSkins.find(skin=>skin.id===player.skin) ?? base;
}
