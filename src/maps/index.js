export const defaultMap = 'tong-mon';

export const maps = new Map([
  ['tong-mon', {
    name:'Tông Môn',
    highRes:true,
    load:()=>import('./tong-mon/map.js'),
    assets:{
      sectGates:new URL('../../assets/maps/tong-mon/son-mon.png',import.meta.url).href,
      moonPavilion:new URL('../../assets/maps/tong-mon/nguyet-dai.png',import.meta.url).href,
      sectPrecinct:new URL('../../assets/maps/tong-mon/dien-thien-mon.png',import.meta.url).href,
      sectHall:new URL('../../assets/maps/tong-mon/thien-mon-chinh-dien.png',import.meta.url).href,
      sectHallMountain:new URL('../../assets/maps/tong-mon/vach-nui-thien-mon.png',import.meta.url).href,
      sectPeaks:new URL('../../assets/maps/tong-mon/cac-phong.png',import.meta.url).href,
      sectGuides:new URL('../../assets/maps/tong-mon/de-tu.png',import.meta.url).href,
      swordHall:new URL('../../assets/maps/tong-mon/van-kiem-dien.png',import.meta.url).href,
      libraryHall:new URL('../../assets/maps/tong-mon/tang-van-cac.png',import.meta.url).href
    }
  }],
  ['lien-vu',{
    name:'Liên Vụ Đàm',
    highRes:true,
    load:()=>import('./lien-vu/map.js'),
    assets:{}
  }],
  ['vong-trieu',{
    name:'Trấn Vọng Triều',
    highRes:true,
    load:()=>import('./vong-trieu/map.js'),
    assets:{
      tideGate:new URL('../../assets/maps/vong-trieu/cong-tran.webp',import.meta.url).href,
      tideHouse:new URL('../../assets/maps/vong-trieu/hoi-thuong.webp',import.meta.url).href,
      tideForge:new URL('../../assets/maps/vong-trieu/lo-ren.webp',import.meta.url).href,
      tideWatch:new URL('../../assets/maps/vong-trieu/lau-canh.webp',import.meta.url).href,
      tideBell:new URL('../../assets/maps/vong-trieu/chuong.webp',import.meta.url).href,
      tideStallRed:new URL('../../assets/maps/vong-trieu/quay-do.webp',import.meta.url).href,
      tideStallBlue:new URL('../../assets/maps/vong-trieu/quay-lam.webp',import.meta.url).href,
      tideLamp:new URL('../../assets/maps/vong-trieu/den.webp',import.meta.url).href
    }
  }],
  ['sa-mac',{
    name:'Xích Phong Sa Mạc',
    highRes:true,
    load:()=>import('./sa-mac/map.js'),
    assets:{
      desertTowers:new URL('../../assets/maps/sa-mac/thach-tru.png',import.meta.url).href,
      desertWall:new URL('../../assets/maps/sa-mac/vach-da.png',import.meta.url).href,
      desertGate:new URL('../../assets/maps/sa-mac/cong-co.png',import.meta.url).href,
      desertOasis:new URL('../../assets/maps/sa-mac/oc-dao.png',import.meta.url).href,
      desertRockArch:new URL('../../assets/maps/sa-mac/vom-da.png',import.meta.url).href,
      desertDeadwood:new URL('../../assets/maps/sa-mac/cay-kho.png',import.meta.url).href
    }
  }],
  ['rung-tuyet', {
    name: 'Rừng Tuyết',
    load: () => import('./snow-session.js'),
    assets: {
      wolf: new URL('../../assets/npcs/tuyet-lang/tuyet-lang.png', import.meta.url).href,
      wolfWalk: new URL('../../assets/npcs/tuyet-lang/tuyet-lang-di-bo.png', import.meta.url).href,
      wolfMotion: new URL('../../assets/npcs/tuyet-lang/tuyet-lang-chuyen-dong.png', import.meta.url).href,
      wolfTween: new URL('../../assets/npcs/tuyet-lang/tuyet-lang-khung-trung-gian.png', import.meta.url).href
    }
  }],
  ['khe-truc', {
    name: 'Võ Quán Khê Trúc',
    load: () => import('./khe-truc.js'),
    assets: {
      hall: new URL('../../assets/maps/khe-truc/hall.png', import.meta.url).href,
      gate: new URL('../../assets/maps/khe-truc/gate.png', import.meta.url).href
    }
  }]
]);
