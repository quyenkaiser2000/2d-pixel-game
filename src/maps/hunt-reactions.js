/* Quái trúng đòn: khựng lại rung một nhịp, bật lùi theo hướng bị chém rồi về chỗ cũ; chết thì văng ra.
   Chỉ dời hình vẽ. Vị trí, máu và sát thương vẫn là của máy chủ. */
import {drawImpact} from '../effects/impact-art.js';

const hold=42, push=70, back=170, fallMs=300;

/** Hiện vết chém, dùng chung cho mọi loài: x,y là điểm trúng trên thân. */
export function drawHuntHit(ctx,struck,age,x,y,scale=1) {
  drawImpact(ctx,struck.kind,struck.axis,x,y,age,scale);
}

/** Vẽ thân, rồi chồng một lớp cộng sáng lúc vừa trúng. */
export function drawStruckBody(ctx,struck,age,body) {
  const bright=struck ? huntFlash(struck,age) : 0;
  if (bright<=.04) { body(); return; }
  ctx.save();
  body();
  ctx.restore();
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha*=bright;
  body();
  ctx.restore();
}

export function createHuntReactions() {
  const mobs=new Map();
  let sweptAt=0;

  /** Gọi mỗi khung hình cho từng con. Trả về phản ứng đang diễn, hoặc undefined. */
  function read(hunt,hero,now,{boss,elite,critical}={}) {
    let entry=mobs.get(hunt.id);
    if (!entry) mobs.set(hunt.id,entry={hp:hunt.hp});
    // Vừa vào lại tầm nhìn: máu mất lúc khuất không tính là cú trúng bây giờ.
    if (now-entry.seen>400) entry.hp=hunt.hp;
    entry.seen=now;
    const lost=entry.hp-hunt.hp;
    entry.hp=hunt.hp;
    if (lost>0) {
      const share=lost/hunt.maxHp, dying=!(hunt.hp>0), heavy=dying || critical || share>(boss ? .012 : .16);
      const recent=entry.hit && now-entry.hit.at<95;
      // Chiêu nhiều nhịp nhỏ: nhịp sau không cắt ngang cú nặng vừa rồi.
      if (dying || !recent || heavy && !entry.hit.heavy) {
        const dx=hero ? hunt.x-hero.x : -hunt.dx, dy=hero ? hunt.y-hero.y : -hunt.dy, length=Math.hypot(dx,dy) || 1;
        const reach=boss ? 1.5+Math.min(2.5,share*60) : (elite ? .65 : 1)*(5+Math.min(10,share*26));
        entry.hit={at:now,axis:{x:dx/length,y:dy/length},reach:dying && !boss ? reach+14 : reach,heavy,dying,
          kind:critical ? 'critical' : heavy ? 'heavy' : 'light',boss};
      }
    }
    if (now-sweptAt>5000) {
      sweptAt=now;
      for (const [id,old] of mobs) if (now-old.seen>5000) mobs.delete(id);
    }
    return entry.hit && now-entry.hit.at<460 ? entry.hit : undefined;
  }

  return {read};
}

/** Độ lệch của hình so với chỗ đứng thật, tại age mili giây sau cú trúng. */
export function huntRecoil({axis,reach,heavy,dying,boss},age,reduced=false) {
  if (reduced || age<0) return {x:0,y:0,lift:0};
  const wait=heavy ? hold : hold*.5;
  if (age<wait) {
    // Khựng: rung ngang hướng chém, chưa bật đi.
    const shake=(heavy ? 2 : 1)*(Math.floor(age/16)%2 ? -1 : 1);
    return {x:axis.x*reach*.18-axis.y*shake,y:axis.y*reach*.18+axis.x*shake*.6,lift:0};
  }
  const t=age-wait;
  if (dying && !boss) {
    const u=Math.min(1,t/fallMs), out=1-(1-u)**3;
    return {x:axis.x*reach*out,y:axis.y*reach*out*.7,lift:11*Math.sin(Math.PI*u)};
  }
  const out=t<push ? .18+.82*(1-(1-t/push)**3) : Math.max(0,1-(t-push)/back)**2;
  return {x:axis.x*reach*out,y:axis.y*reach*out*.7,lift:0};
}

/** Độ sáng của lớp lóe chồng lên thân: chói ngay lúc chạm rồi tắt nhanh. */
export const huntFlash=({heavy,boss},age)=>age<0 ? 0 : Math.max(0,1-age/(heavy ? 120 : 80))*(boss ? .4 : .95);
