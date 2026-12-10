import {huntSpecies} from './regional-hunts.js';

const palette={
  'rung-tuyet':['#d3ebff','none'], 'lien-vu':['#8be6c8','hue-rotate(95deg) saturate(.85)'],
  'sa-mac':['#f9cf8a','sepia(.7) saturate(1.5)'], 'dung-nham':['#ffac79','sepia(.6) saturate(2.2)'],
  'bac-minh':['#99e8ff','hue-rotate(25deg) saturate(1.4)']
};

export function createHuntRenderer(ctx) {
  const images=new Map();
  return (hunts,project,locked,now)=>{
    for (const hunt of hunts) {
      const species=huntSpecies.get(hunt.species);
      if (!species || !hunt.hp) continue;
      const image=images.get(species.art)??new Image();
      if (!images.has(species.art)) {
        image.src=new URL(`../../assets/npcs/snow-camps/${species.art}.png`,import.meta.url).href;
        images.set(species.art,image);
      }
      const [color,filter]=palette[species.area];
      const [x,y]=project(hunt.x,hunt.y);
      const size=species.elite?64:34;
      ctx.save();
      ctx.translate(Math.round(x),Math.round(y));
      ctx.fillStyle='#12232a70';
      ctx.beginPath();
      ctx.ellipse(0,1,size*.33,5,0,0,Math.PI*2);
      ctx.fill();
      if (hunt.phase==='windup') {
        ctx.save();
        ctx.fillStyle='#e47c5d39';
        ctx.strokeStyle='#ffc494bb';
        if (species.elite && hunt.ring) {
          ctx.beginPath();
          ctx.ellipse(0,0,105,105,0,0,Math.PI*2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.rotate(Math.atan2(hunt.dy,hunt.dx));
          const reach=species.elite?127:30,width=species.elite?32:18;
          ctx.fillRect(0,-width,reach,width*2);
          ctx.strokeRect(0,-width,reach,width*2);
        }
        ctx.restore();
      }
      if (image.complete && image.naturalWidth) {
        ctx.save();
        ctx.filter=hunt.flash?'brightness(1.65)':filter;
        ctx.imageSmoothingEnabled=false;
        if (hunt.dx<0) ctx.scale(-1,1);
        const bob=hunt.phase==='chase'?Math.round(Math.sin(now/80)*2):0;
        ctx.drawImage(image,-size/2,-size+bob,size,size);
        ctx.restore();
      }
      ctx.fillStyle='#15232d';
      ctx.fillRect(-size*.35,-size-5,size*.7,4);
      ctx.fillStyle=locked===hunt.id?'#ffcb83':'#c85b59';
      ctx.fillRect(-size*.35+1,-size-4,(size*.7-2)*hunt.hp/hunt.maxHp,2);
      if (locked===hunt.id || species.elite) {
        ctx.textAlign='center';
        ctx.font='bold 11px system-ui';
        ctx.strokeStyle='#13232e';
        ctx.lineWidth=3;
        ctx.strokeText(species.name,0,-size-9);
        ctx.fillStyle=color;
        ctx.fillText(species.name,0,-size-9);
      }
      ctx.restore();
    }
  };
}
