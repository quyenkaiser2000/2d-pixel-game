import {trials,trialArt,trialArtVersion} from './trials.js';
import {iceVeinMapId} from './dong-bang-mach/layout.js';
import {iceBoss} from './dong-bang-mach/boss-rules.js';
import {difficultyModes} from './difficulty.js';
import {atMode,foundationDrops,lootSources} from '../characters/loot-catalog.js';

export {difficultyModes};

const art = name => new URL('../../assets/ui/dungeons/'+name+'.webp'+trialArtVersion(name),import.meta.url).href;


// Bảng thưởng của từng bí cảnh. Phần thưởng cộng thêm nhân tỷ lệ theo độ khó.
const dungeonSource=id=>id===iceVeinMapId ? 'ice-boss' : id;
const scaledSources=new Set(['ice-boss',...trials.map(({id})=>id)]);
export const modeOdds=(source,odds,flat=false)=>scaledSources.has(source) && !flat ? difficultyModes.map(({rare})=>odds*rare) : [odds];
// Đồ rơi của một bí cảnh ở một độ khó. Không có odds là luôn nhận được, foundation là chỉ rơi khi đã Trúc Cơ.
export function dungeonDrops(id,mode=0) {
  const key=dungeonSource(id), source=lootSources[key];
  return [
    ...foundationDrops(source).map(({gift,odds})=>({...gift,odds:atMode(odds,mode),foundation:true})),
    ...source.bonus.map(({gift,odds,flat})=>({...gift,odds:modeOdds(key,odds,flat).at(flat?0:mode)})),
    ...source.guaranteed
  ];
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
    dailyLimit:dailyChests
  }],
  ...trials.map(t=>[t.id,{...t,partyOnly:true,dailyLimit:dailyChests,banner:art(t.id),
    thumbnail:trialArt(t.id,0)}])
]);

// Thời gian một lượt: mức Khó và Cực hạn được thêm giờ vì quái nhiều máu hơn.
export const dungeonMinutes=(dungeon,mode=0)=>dungeon.minutes && dungeon.minutes+mode*5;
export const bossHpScale=(mode,size)=>difficultyModes[mode].hp*(1+.35*(size-1));
