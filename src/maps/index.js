import {arrivals} from '../npcs/people.js';
import {spiritSmokeUrl} from '../effects/spirit-smoke.js';
import {snowWolfFiles} from '../characters/snow-wolf-motion.js';
import {mountArtFiles} from '../characters/mounts.js';
import {canEnterRetreat, retreatMapId, retreatName, retreatRequirement} from './cultivation-retreat.js';

import {lavaMapId} from './dung-nham/layout.js';
import {iceVeinMapId} from './dong-bang-mach/layout.js';
import {seaMapId, seaName} from './bac-minh/layout.js';

const iceVeinAssets = Object.fromEntries(Object.entries({
  pillar:'pillar', crystals:'crystals', herb:'herb', fire:'fire', boulder:'boulder', wall:'wall',
  lantern:'lantern', crates:'crates', orePurple:'ore-purple', oreGold:'ore-gold', oreIce:'ore-ice',
  iceBoss:'han-bang-huyen-thu', iceBossMotion:'han-bang-huyen-thu-motion', caveBat:'cave-bat'
}).map(([key,file])=>[key,new URL(`../../assets/maps/dong-bang-mach/${file}.webp`,import.meta.url).href]));

export const defaultMap = 'tong-mon';

export const maps = new Map([
  ['tong-mon', {
    name:'Tông Môn',
    highRes:true,
    renderResolution:{supersample:1.12,maxWidth:2880,maxHeight:2160,maxPixels:4_200_000,maxNativeFloor:2240,pixelated:true},
    load:()=>import('./tong-mon/map.js'),
    assets:{
      spiritSmoke:spiritSmokeUrl,
      spiritStone:new URL('../../assets/maps/tong-mon/da-thu-linh.webp',import.meta.url).href,
      moonPavilion:new URL('../../assets/maps/tong-mon/nguyet-dai.webp',import.meta.url).href,
      courtPavilion:new URL('../../assets/maps/tong-mon/choi-minh-tam.webp',import.meta.url).href,
      bellArch:new URL('../../assets/maps/tong-mon/gac-chuong.webp',import.meta.url).href,
      sectHall:new URL('../../assets/maps/tong-mon/thien-mon-chinh-dien.webp',import.meta.url).href,
      sectHallMountain:new URL('../../assets/maps/tong-mon/vach-nui-thien-mon.webp',import.meta.url).href,
      herbHall:new URL('../../assets/maps/tong-mon/linh-duoc-cac.webp',import.meta.url).href,
      herbFountain:new URL('../../assets/maps/tong-mon/linh-duoc-fountain.png',import.meta.url).href,
      swordWaterfall:new URL('../../assets/maps/tong-mon/van-kiem-waterfall.png?loop=2s-30fps',import.meta.url).href,
      swordSpout:new URL('../../assets/maps/tong-mon/van-kiem-spout.png?loop=2s-30fps',import.meta.url).href,
      huyetPhong:new URL('../../assets/maps/tong-mon/huyet-phong-tran-mach.webp',import.meta.url).href,
      thanhTam:new URL('../../assets/maps/tong-mon/thanh-tam-co-tung.webp',import.meta.url).href,
      vanDiep:new URL('../../assets/maps/tong-mon/van-diep-duoc-thu.webp',import.meta.url).href,
      nganNguyet:new URL('../../assets/maps/tong-mon/ngan-nguyet-linh-thu.webp',import.meta.url).href,
      sectOverview:new URL('../../assets/maps/tong-mon/overview.webp',import.meta.url).href,
      sectGuides:new URL('../../assets/npcs/sect.webp',import.meta.url).href,
      swordHall:new URL('../../assets/maps/tong-mon/van-kiem-dien.webp',import.meta.url).href,
      libraryHall:new URL('../../assets/maps/tong-mon/tang-van-cac.webp',import.meta.url).href
    }
  }],
  [retreatMapId,{
    name:retreatName,
    highRes:true,
    portraitView:true,
    canEnter:canEnterRetreat,
    lockedMessage:retreatRequirement,
    load:()=>import('./tieu-vu/session.js'),
    assets:{}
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
      townPeople:new URL('../../assets/npcs/town.webp',import.meta.url).href,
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
    load: () => import('./snow-session.js?v=camp-sprites'),
    assets: {
      ...snowWolfFiles,
      campRat: new URL('../../assets/npcs/snow-camps/han-nha-thu.png', import.meta.url).href,
      campBeetle: new URL('../../assets/npcs/snow-camps/tuyet-dinh-trung.png', import.meta.url).href,
      campBoar: new URL('../../assets/npcs/snow-camps/suong-bi-tru.png', import.meta.url).href
    }
  }],
  [lavaMapId,{
    name:'Dung Nham',
    highRes:true,
    portraitView:true,
    renderResolution:{supersample:1,maxWidth:1920,maxHeight:2160,maxPixels:2_100_000},
    load:()=>import('./dung-nham/map.js'),
    assets:{calderaOriginal:new URL('../../assets/maps/dung-nham/caldera-original.png',import.meta.url).href}
  }],
  [iceVeinMapId,{
    name:'Động Băng Mạch',
    highRes:true,
    load:()=>import('./dong-bang-mach/map.js'),
    assets:iceVeinAssets
  }],
  [seaMapId,{
    name:seaName,
    highRes:true,
    load:()=>import('./bac-minh/map.js'),
    assets:{
      seaLanding:new URL('../../assets/maps/bac-minh/ben-da.webp',import.meta.url).href,
      kunAncestor:new URL('../../assets/maps/bac-minh/kun-ancestor.webp',import.meta.url).href,
      kunRest:new URL('../../assets/maps/bac-minh/kun-ancestor-rest.webp',import.meta.url).href,
      kunFront:new URL('../../assets/maps/bac-minh/kun-ancestor-front.webp',import.meta.url).href,
      kunRear:new URL('../../assets/maps/bac-minh/kun-ancestor-rear.webp',import.meta.url).href,
      kunWave:new URL('../../assets/maps/bac-minh/vfx/wave-crash.webp',import.meta.url).href,
      kunGeyser:new URL('../../assets/maps/bac-minh/vfx/geyser.webp',import.meta.url).href,
      kunSplash:new URL('../../assets/maps/bac-minh/vfx/splash.webp',import.meta.url).href,
      kunWhirlpool:new URL('../../assets/maps/bac-minh/vfx/whirlpool.webp',import.meta.url).href
    }
  }],
  ['khe-truc', {
    name: 'Võ Quán Khê Trúc',
    highRes: true,
    load: () => import('./khe-truc.js'),
    assets: {
      hall: new URL('../../assets/maps/khe-truc/hall.webp', import.meta.url).href,
      gate: new URL('../../assets/maps/khe-truc/gate.webp', import.meta.url).href,
      // Wild deer and cranes roam this yard.
      sonDeer: mountArtFiles.sonDeer,
      craneBody: mountArtFiles.craneBody
    }
  }]
]);

const entranceSheet=new URL('../../assets/npcs/entrances.webp',import.meta.url).href;
for(const [id,map] of maps) if(arrivals[id]) map.assets.entrancePeople=entranceSheet;
