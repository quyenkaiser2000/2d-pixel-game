import {iceVeinMapId} from './dong-bang-mach/layout.js';
import {iceBoss} from './dong-bang-mach/boss-rules.js';

const art = name => new URL('../../assets/ui/dungeons/'+name+'.webp',import.meta.url).href;


export const dungeons = new Map([
  [iceVeinMapId,{
    id:iceVeinMapId,
    name:'Động Băng Mạch',
    partyOnly:true,
    boss:iceBoss.name,
    bossArt:new URL('../../assets/maps/dong-bang-mach/han-bang-huyen-thu.webp',import.meta.url).href,
    banner:art('dong-bang-mach'),
    thumbnail:art('portal'),
    dailyLimit:3,
    rewards:[
      {name:'Băng Mạch Tinh Hạch',image:new URL('../../assets/ui/forge/frost.png',import.meta.url).href},
      {name:'Hàn Tinh',image:new URL('../../assets/ui/forge/frost.png',import.meta.url).href},
      {name:'Linh thạch',image:new URL('../../assets/ui/forge/linh-thach.png',import.meta.url).href}
    ]
  }]
]);
