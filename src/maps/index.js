import {tideId} from './tran-uyen/event.js';
import {assets as tideAssets} from './tran-uyen/assets.js';
import {assets as thunderAssets} from './thien-loi/assets.js';
import {trials,trialArt} from './trials.js';
import {arrivals} from '../npcs/people.js';
import {snowWolfFiles} from '../characters/snow-wolf-motion.js';
import {mountArtFiles} from '../characters/mounts.js';
import {canEnterRetreat, retreatMapId, retreatName, retreatRequirement} from './cultivation-retreat.js';

import {lavaMapId} from './dung-nham/layout.js';
import {iceVeinMapId} from './dong-bang-mach/layout.js';
import {seaMapId, seaName} from './bac-minh/layout.js';

const iceVeinAssets = Object.fromEntries(Object.entries({
  crystals:'crystals',
  iceBoss:'han-bang-huyen-thu', iceBossMotion:'han-bang-huyen-thu-motion',
  iceBossIdle:'boss/huyen-thu-dung', iceBossFall:'boss/huyen-thu-guc', caveBat:'cave-bat'
}).map(([key,file])=>[key,new URL(`../../assets/maps/dong-bang-mach/${file}.webp`,import.meta.url).href]));
// Cảnh vật nhiệm vụ Hồi II, dùng chung cho Rừng Tuyết và Liên Vụ Đàm.
const storyProps = new URL('../../assets/story/props.webp',import.meta.url).href;
const storyPatrol = new URL('../../assets/story/mac-tam.webp',import.meta.url).href;
const swordsman = new URL('../../assets/story/ta-hanh.webp',import.meta.url).href;
const storyRoots = new URL('../../assets/story/re-lach-sen.webp',import.meta.url).href;

export const defaultMap = 'tong-mon';

export const maps = new Map([
  ['tong-mon', {
    name:'Tông Môn',
    highRes:true,
    renderResolution:{maxWidth:2880,maxHeight:2160,maxPixels:4_200_000,maxNativeFloor:2240,pixelated:true},
    load:()=>import('./tong-mon/map.js'),
    assets:{
      sectHallMountain:new URL('../../assets/maps/tong-mon/dai-son-thien-mon.webp',import.meta.url).href,
      herbHall:new URL('../../assets/maps/tong-mon/linh-duoc-cac.webp',import.meta.url).href,
      herbTerrain:new URL('../../assets/maps/tong-mon/duoc-dao-terrain.png',import.meta.url).href,
      huyetPhong:new URL('../../assets/maps/tong-mon/huyet-phong-tran-mach.webp',import.meta.url).href,
      thanhTam:new URL('../../assets/maps/tong-mon/thanh-tam-co-tung.webp',import.meta.url).href,
      vanDiep:new URL('../../assets/maps/tong-mon/van-diep-duoc-thu.webp',import.meta.url).href,
      nganNguyet:new URL('../../assets/maps/tong-mon/ngan-nguyet-linh-thu.webp',import.meta.url).href,
      sectOverview:new URL('../../assets/maps/tong-mon/overview.webp?v=sect-koi',import.meta.url).href,
      danElder:new URL('../../assets/npcs/dan-elder.webp',import.meta.url).href,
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
    assets:{storyProps,storyPatrol,storyRoots,
      lakeFlora:new URL('../../assets/maps/lien-vu/thuy-moc.webp',import.meta.url).href,
      passageLotus:new URL('../../assets/story/sen-lien-vu.webp',import.meta.url).href}
  }],
  ['vong-trieu',{
    name:'Trấn Vọng Triều',
    highRes:true,
    load:()=>import('./vong-trieu/map.js'),
    assets:{
      swordsman,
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
      desertDeadwood:new URL('../../assets/maps/sa-mac/cay-kho.png',import.meta.url).href,
      caveRelics:new URL('../../assets/story/dong-phu.webp',import.meta.url).href
    }
  }],
  ['rung-tuyet', {
    name: 'Rừng Tuyết',
    load: () => import('./snow-session.js?v=snow-valley'),
    assets: {
      storyProps,
      watchWolf: new URL('../../assets/story/tuyet-lang-vuong/canh-giu.webp', import.meta.url).href,
      snowOverview: new URL('../../assets/maps/rung-tuyet/overview.webp', import.meta.url).href,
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
    renderResolution:{maxWidth:1920,maxHeight:2160,maxPixels:2_100_000},
    load:()=>import('./dung-nham/map.js'),
    assets:{sleepingTurtle:new URL('../../assets/story/hoa-quy-ngu.webp',import.meta.url).href}
  }],
  ['van-moc',{
    name:'Vạn Mộc Bí Cảnh',highRes:true,
    renderResolution:{maxWidth:2880,maxHeight:2160,maxPixels:4200000,maxNativeFloor:2240,pixelated:true},
    assets:Object.fromEntries(Object.entries({vanMocOverview:'overview',mocTam:'moc-tam',cave:'hang-nhen',rock:'da-reu',cap:'nam-lan-tinh'})
      .map(([key,n])=>[key,new URL('../../assets/maps/van-moc/'+n+'.webp',import.meta.url).href])),
    load:()=>import('./van-moc/map.js')
  }],
  ['xich-diem',{
    name:'Xích Diễm Địa Cung',highRes:true,
    renderResolution:{maxWidth:2880,maxHeight:2160,maxPixels:4200000,maxNativeFloor:2240,pixelated:true},
    assets:{palaceOverview:new URL('../../assets/maps/xich-diem/overview.webp?v=awakened-halls',import.meta.url).href},
    load:()=>import('./xich-diem/map.js')
  }],
  ['thien-loi',{
    name:'Thiên Lôi Cổ Điện',highRes:true,
    renderResolution:{maxWidth:2880,maxHeight:2160,maxPixels:4200000,maxNativeFloor:2240,pixelated:true},
    assets:thunderAssets,
    load:()=>import('./thien-loi/map.js')
  }],
  ['kiem-trung',{
    name:'Kiếm Trủng',highRes:true,
    renderResolution:{maxWidth:2880,maxHeight:2160,maxPixels:4200000,maxNativeFloor:2240,pixelated:true},
    assets:{},
    load:()=>import('./kiem-trung/map.js')
  }],
  ...trials.filter(t=>!['van-moc','xich-diem','thien-loi','kiem-trung'].includes(t.id)).map(t=>[t.id,{name:t.name,highRes:true,assets:{ground:trialArt(t.id)},
    load:async()=>{const {createTrialMap}=await import('./trial-map.js');return {createMap:(ctx,art)=>createTrialMap(ctx,art,t)};}}]),
  [iceVeinMapId,{
    name:'Động Băng Mạch',
    highRes:true,
    load:()=>import('./dong-bang-mach/map.js'),
    assets:iceVeinAssets
  }],
  [tideId,{name:'Trấn uyên',highRes:true,
    renderResolution:{maxWidth:2880,maxHeight:2160,maxPixels:4200000,maxNativeFloor:2240,pixelated:true},
    assets:tideAssets,load:()=>import('./tran-uyen/map.js')}],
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
