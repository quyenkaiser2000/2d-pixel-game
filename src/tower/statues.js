import {getEquipmentItem} from '../characters/equipment.js';
import {swordsmanFiles} from '../characters/atlas.js';
import {costumeArtReady} from '../characters/costume-art.js';
import {createSwordsmanRenderer} from '../characters/render-swordsman.js';
import {loadAtlases} from '../engine/assets.js';
import {canvas} from '../engine/pixels.js';

// Reuse the same costume, weapon and stance as the player's avatar. Render once
// per changed podium, and remap its luminance to carved gold, silver or bronze.
function castStatue(atlases,entry,rank,weapon) {
  const image=canvas(216,168),g=image.getContext('2d');
  const player={appearance:entry.appearance,skin:entry.skin,equipment:{equipped:{weapon}}};
  const hero={player,hp:1,x:0,y:0,direction:2,stride:0};
  g.setTransform(3,0,0,3,108,150);
  createSwordsmanRenderer(g,atlases,hero,{fight:{index:-1},dash:{}},
    {reducedEffects:{matches:true}},{spriteScale:1,drawSpirit:false,drawShadow:()=>{}}).drawHero();
  const tint=[null,[255,208,125],[203,245,231],[224,150,111]][rank];
  const pixels=g.getImageData(0,0,image.width,image.height),{data}=pixels;
  for(let i=0;i<data.length;i+=4) {
    if(!data[i+3]) continue;
    const brightness=(data[i]*.25+data[i+1]*.65+data[i+2]*.1)/255;
    for(let channel=0;channel<3;channel++) data[i+channel]=16+brightness*tint[channel]*.93;
  }
  g.putImageData(pixels,0,0);
  return image;
}

const podiums=new Map();
let atlases,loading;
export function statueImage(entry,rank) {
  if(!entry) return;
  if(!atlases) {
    loading??=loadAtlases(swordsmanFiles).then(images=>{atlases=images;}).catch(()=>{
      // Retain the engraved name and crystal until the sprite sheet is available.
      setTimeout(()=>{loading=undefined;},30_000);
    });
    return;
  }
  // Only the costumes standing on a podium are fetched.
  if(!costumeArtReady(atlases,entry)) return;
  const weapon=entry.equipment?.find(id=>getEquipmentItem(id)?.slot==='weapon');
  const key=[entry.appearance,entry.skin,weapon].join('/');
  if(podiums.get(rank)?.key!==key) podiums.set(rank,{key,image:castStatue(atlases,entry,rank,weapon)});
  return podiums.get(rank).image;
}
