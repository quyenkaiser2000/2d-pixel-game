import {graphics} from '../engine/graphics.js';

export function recordImpact(actor,now,amount,critical=false,heavy=false) {
  if (!(amount>0)) return;
  const last=actor.lastImpact;
  actor.lastImpact={at:now,amount,critical,heavy,chain:last && now>=last.at && now-last.at<1600?last.chain+1:1};
}

export function drawReadout(ctx,hero,x,y,now,reduced) {
  const change=Math.ceil(hero.hp)-hero.lastShownHp;
  hero.lastShownHp=Math.ceil(hero.hp);
  if (!graphics.damageText) return;
  if (change && hero.hp>0) hero.hpPopup={change,at:now};
  const hp=hero.hpPopup, hit=hero.lastImpact, tip=hero.combatTip;
  // Cú nặng: chữ to hơn, bung ra ngay lúc chạm rồi thu về.
  function label(text,color,dx,dy,age,size=1) {
    if (age<0 || age>850) return;
    ctx.save();
    ctx.textAlign='center';
    ctx.font='bold 10px system-ui';
    ctx.strokeStyle='#111c29';
    ctx.lineWidth=2.5;
    ctx.lineJoin='round';
    ctx.fillStyle=color;
    ctx.globalAlpha=Math.min(1,(850-age)/220);
    const top=y+dy-(reduced?0:age*.012), pop=reduced || size===1 ? size : size*(1+.55*Math.max(0,1-age/110)**2);
    if (pop===1) {
      ctx.strokeText(text,x+dx,top);
      ctx.fillText(text,x+dx,top);
    } else {
      ctx.translate(x+dx,top);
      ctx.scale(pop,pop);
      ctx.strokeText(text,0,0);
      ctx.fillText(text,0,0);
    }
    ctx.restore();
  }
  if (hp) label((hp.change>0?'+':'')+hp.change,hp.change>0?'#a0ffb4':'#ff9d91',-32,-30,now-hp.at);
  if (tip) label(tip.text,'#99fff0',0,-42,now-tip.at);
  if (hit) {
    const combo=hit.chain>1?' ×'+hit.chain:'';
    label((hit.critical?'✦ ':'')+Math.max(1,Math.round(hit.amount))+combo,hit.critical?'#ffdb74':'#ffffff',36,-18,now-hit.at,hit.critical ? 1.5 : hit.heavy ? 1.3 : 1);
  }
}
