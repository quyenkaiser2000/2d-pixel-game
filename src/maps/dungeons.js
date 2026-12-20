import {trials,trialArt} from './trials.js';
import {iceVeinMapId} from './dong-bang-mach/layout.js';
import {iceBoss} from './dong-bang-mach/boss-rules.js';

const art = name => new URL('../../assets/ui/dungeons/'+name+'.webp',import.meta.url).href;


export const dailyChests=3;
export const dungeons = new Map([
  [iceVeinMapId,{
    id:iceVeinMapId,
    name:'Động Băng Mạch',
    partyOnly:true,
    boss:iceBoss.name,
    bossArt:new URL('../../assets/maps/dong-bang-mach/han-bang-huyen-thu.webp',import.meta.url).href,
    banner:art('dong-bang-mach'),
    thumbnail:art('portal'),
    dailyLimit:dailyChests,
    rewards:[
      {name:'Băng Mạch Tinh Hạch',image:new URL('../../assets/ui/loot/bang-mach-tinh-hach.png',import.meta.url).href},
      {name:'Hàn Tinh',image:new URL('../../assets/ui/forge/frost.png',import.meta.url).href},
      {name:'Kiếm Quang Băng Vũ',image:new URL('../../assets/ui/loot/kiem-quang-bang-vu.png',import.meta.url).href},
      {name:'Linh thạch',image:new URL('../../assets/ui/forge/linh-thach.png',import.meta.url).href}
    ]
  }],
  ...trials.map(t=>[t.id,{...t,partyOnly:true,dailyLimit:dailyChests,banner:t.id==='van-moc'?new URL('../../assets/maps/van-moc/rung.webp',import.meta.url).href:trialArt(t.id),
    bossArt:trialArt(t.id,0),thumbnail:trialArt(t.id,0),
    rewards:[...t.gifts.map(([id,name])=>({name,image:new URL('../../assets/ui/loot/'+id+'.png',import.meta.url).href})),
      {name:'Linh thạch',image:new URL('../../assets/ui/forge/linh-thach.png',import.meta.url).href}]}])
]);

export const difficultyModes=Object.freeze([
  {name:'Thường',hp:1,damage:1,revives:5,rare:1,first:15,hint:'70% tụ vào vùng xanh, 30% né vùng đỏ. Cả đội né đúng sẽ phá thế.'},
  {name:'Khó',hp:1.6,damage:1.3,revives:3,rare:1.5,first:30,hint:'70% tụ vào xanh, 30% né đỏ. Chiêu lặp sau 22 giây, cả đội né đúng để phá thế.'},
  {name:'Cực hạn',hp:2.4,damage:1.6,revives:1,rare:2,first:50,hint:'70% tụ vào xanh, 50% cuồng nộ, 30% né đỏ. Chiêu lặp sau 15 giây.'}
]);

export const bossHpScale=(mode,size)=>difficultyModes[mode].hp*(1+.35*(size-1));
