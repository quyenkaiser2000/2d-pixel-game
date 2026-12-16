const base={id:'default', name:'Pháp y mặc định',
  figure:new URL('../../assets/characters/nu-kiem-tu/chon-mac-dinh.png',import.meta.url).href,
  portrait:new URL('../../assets/characters/nu-kiem-tu/chan-dung.webp',import.meta.url).href
};
const moon={id:'nguyet-hoa', name:'Nguyệt Hoa',
  figure:new URL('../../assets/characters/nu-kiem-tu/chon-nguyet-hoa.png',import.meta.url).href,
  portrait:new URL('../../assets/characters/nu-kiem-tu/chan-dung-nguyet-hoa.webp',import.meta.url).href
};
const bamboo={id:'truc-anh', name:'Trúc Ảnh',
  figure:new URL('../../assets/characters/nu-kiem-tu/chon-truc-anh.png',import.meta.url).href,
  portrait:new URL('../../assets/characters/nu-kiem-tu/chan-dung-truc-anh.webp',import.meta.url).href
};

function jadePreview(sex) {
  return {
    id:'thanh-ngoc', name:'Thanh Ngọc',
    figure:new URL(`../../assets/characters/thanh-ngoc/${sex}.webp`,import.meta.url).href,
    portrait:new URL(`../../assets/characters/thanh-ngoc/${sex}-face.webp`,import.meta.url).href
  };
}
export const heroineSkins=[base,moon,bamboo,jadePreview('female')];

export function heroinePreview(player) {
  if (player.appearance==='female') return heroineSkins.find(skin=>skin.id===player.skin) ?? base;
}

const maleDefault={
  id:'default', name:'Pháp y mặc định',
  figure:new URL('../../assets/ui/character-creation-thanh-van.webp',import.meta.url).href,
  portrait:new URL('../../assets/ui/hud-portrait.webp',import.meta.url).href
};
const azure={
  id:'lam-phong', name:'Lam Phong',
  figure:new URL('../../assets/characters/lam-phong/chon.webp',import.meta.url).href,
  portrait:new URL('../../assets/characters/lam-phong/chan-dung.webp',import.meta.url).href
};
export const characterSkins={female:heroineSkins,male:[maleDefault,azure,jadePreview('male')]};

export function wardrobePreview(player) {
  const skins=characterSkins[player.appearance];
  return skins.find(skin=>skin.id===player.skin) ?? skins[0];
}

export function characterSkinArtwork(player) {
  if (player.appearance==='female') return heroinePreview(player);
  return characterSkins.male.find(skin=>skin.id!==maleDefault.id && skin.id===player.skin);
}
