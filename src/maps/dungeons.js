import {trials,trialArt,trialArtVersion} from './trials.js';
import {iceVeinMapId} from './dong-bang-mach/layout.js';
import {iceBoss} from './dong-bang-mach/boss-rules.js';
import {difficultyModes} from './difficulty.js';
import {foundationDrops,lootSources} from '../characters/loot-catalog.js';

export {difficultyModes};

const art = name => new URL('../../assets/ui/dungeons/'+name+'.webp'+trialArtVersion(name),import.meta.url).href;


// Tinh, Lôi Tủy và Tàn Quyển của từng bí cảnh, chỉ rơi cho người đã Trúc Cơ.
function foundationRewards(source) {
  return foundationDrops(lootSources[source]).map(({gift:{id,name}})=>({id,name:name+' · Trúc Cơ',
    image:id.startsWith('alchemy:') ? new URL('../../assets/ui/alchemy/'+id.slice(8)+'.png',import.meta.url).href
      : new URL('../../assets/ui/loot/'+id+'.png',import.meta.url).href}));
}
export const dailyChests=3;
export const dungeons = new Map([
  [iceVeinMapId,{
    id:iceVeinMapId,
    name:'Động Băng Mạch',
    minutes:12,
    partyOnly:true,
    boss:iceBoss.name,
    bossArt:new URL('../../assets/maps/dong-bang-mach/han-bang-huyen-thu.webp',import.meta.url).href,
    banner:art('dong-bang-mach'),
    thumbnail:art('portal'),
    dailyLimit:dailyChests,
    rewards:[
      {id:'bang-mach-tinh-hach',name:'Băng Mạch Tinh Hạch',image:new URL('../../assets/ui/loot/bang-mach-tinh-hach.png',import.meta.url).href},
      ...foundationRewards('ice-boss'),
      {id:'frost',name:'Hàn Tinh',image:new URL('../../assets/ui/forge/frost.png',import.meta.url).href},
      {name:'Kiếm Quang Băng Vũ',image:new URL('../../assets/ui/loot/kiem-quang-bang-vu.png',import.meta.url).href},
      {name:'Linh thạch',image:new URL('../../assets/ui/forge/linh-thach.png',import.meta.url).href}
    ]
  }],
  ...trials.map(t=>[t.id,{...t,partyOnly:true,dailyLimit:dailyChests,banner:art(t.id),
    thumbnail:trialArt(t.id,0),
    rewards:[...t.gifts.map(([id,name])=>({id,name,image:new URL('../../assets/ui/loot/'+id+'.png',import.meta.url).href})),
      ...foundationRewards(t.id),
      {name:'Linh thạch',image:new URL('../../assets/ui/forge/linh-thach.png',import.meta.url).href}]}])
]);

// Thời gian một lượt: mức Khó và Cực hạn được thêm giờ vì quái nhiều máu hơn.
export const dungeonMinutes=(dungeon,mode=0)=>dungeon.minutes && dungeon.minutes+mode*5;
export const bossHpScale=(mode,size)=>difficultyModes[mode].hp*(1+.35*(size-1));
