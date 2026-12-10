import {huntSpecies} from './regional-hunts.js';

// Quái thường Rừng Tuyết dùng lại sprite sheet của trại cũ: 6 khung × 4 hàng (đứng, đi, đánh, gục), mỗi khung 64×48.
const sheet={cellWidth:64,cellHeight:48,frames:6,rows:{idle:0,walk:1,attack:2}};
function sheetFrame(hunt,now) {
  if (hunt.phase==='windup' || hunt.phase==='recovery') return [sheet.rows.attack,hunt.phase==='windup'?Math.floor(now/150)%3:3];
  if (hunt.phase==='chase') return [sheet.rows.walk,Math.floor(now/110)%sheet.frames];
  return [sheet.rows.idle,Math.floor(now/260)%sheet.frames];
}

const hardColors={
  'rung-tuyet':'#d3ebff', 'lien-vu':'#8be6c8', 'sa-mac':'#f9cf8a', 'dung-nham':'#ffac79', 'vong-trieu':'#99e8ff'
};

export function createHuntRenderer(ctx) {
  const images=new Map();
  return (hunts,project,locked,now)=>{
    for (const hunt of hunts) {
      const species=huntSpecies.get(hunt.species);
      if (!species || !hunt.hp) continue;
      const existing=species.area==='rung-tuyet' && !species.elite;
      const key=existing?species.art:species.id;
      let image=images.get(key);
      if (!image) {
        image=new Image();
        image.src=new URL(`../../assets/npcs/${existing?'snow-camps':'regional-hunts'}/${key}.png`,import.meta.url).href;
        images.set(key,image);
      }
      const color=hardColors[species.area];
      const [x,y]=project(hunt.x,hunt.y);
      const size=species.elite?64:existing?46:34;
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
        ctx.filter=hunt.flash?'brightness(1.65)':'none';
        ctx.imageSmoothingEnabled=false;
        if (hunt.dx<0) ctx.scale(-1,1);
        const bob=hunt.phase==='chase'?Math.round(Math.sin(now/80)*2):0;
        if (existing) {
          // Chỉ cắt một khung của sprite sheet, không vẽ cả tấm.
          const [row,frame]=sheetFrame(hunt,now);
          const height=Math.round(size*sheet.cellHeight/sheet.cellWidth);
          ctx.drawImage(image,frame*sheet.cellWidth,row*sheet.cellHeight,sheet.cellWidth,sheet.cellHeight,
            -size/2,-height+bob+6,size,height);
        } else {
          const height=Math.round(size*image.naturalHeight/image.naturalWidth);
          ctx.drawImage(image,-size/2,-height+bob,size,height);
        }
        ctx.restore();
      }
      // Khung sprite sheet có khoảng trống phía trên con quái: đặt thanh máu sát đầu quái.
      const top=existing?-30:-size-5;
      ctx.fillStyle='#15232d';
      ctx.fillRect(-size*.35,top,size*.7,4);
      ctx.fillStyle=locked===hunt.id?'#ffcb83':'#c85b59';
      ctx.fillRect(-size*.35+1,top+1,(size*.7-2)*hunt.hp/hunt.maxHp,2);
      if (locked===hunt.id || species.elite) {
        ctx.textAlign='center';
        ctx.font='bold 11px system-ui';
        ctx.strokeStyle='#13232e';
        ctx.lineWidth=3;
        ctx.strokeText(species.name,0,top-4);
        ctx.fillStyle=color;
        ctx.fillText(species.name,0,top-4);
      }
      ctx.restore();
    }
  };
}
