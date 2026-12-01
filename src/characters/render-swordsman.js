import { clamp, detailLine, ellipse, pixel, polygon } from '../engine/pixels.js';
import { directions } from './directions.js';
import { techniques } from '../skills/sword-combo.js';

export function createSwordsmanRenderer(ctx, atlases, hero, combat, effects) {
  const {hero: heroAtlas, side: attackAtlas, vertical: verticalAtlas} = atlases;
  const {fight, dash, dashDuration} = combat;
  const {afterimages, dashGhosts, reducedEffects} = effects;
  const heroRows = { down: 0, side: 1, up: 2 };

  const walkFrames = [1, 2, 3, 2];

  function dashPose(direction,t) {
    const axis=directions[direction], tuck=Math.sin(Math.PI*clamp(t,0,1));
    const frame=t<.18?1:t<.82?3:2;
    ctx.save();
    if (direction===-1) ctx.scale(-1,1);
    if (axis.x) ctx.rotate(.14*tuck);
    else ctx.translate(0,axis.y*3*tuck);
    ctx.scale(1,1-.12*tuck);
    if (axis.y<0) drawReadySword(frame);
    ctx.drawImage(heroAtlas,frame*48,heroRows[axis.face]*58,48,58,-24,-56,48,58);
    if (axis.y>=0) drawReadySword(frame);
    ctx.restore();
  }

  function drawDashGhosts() {
    if (reducedEffects.matches) return;
    for (const ghost of dashGhosts) {
      if (ghost.age>=ghost.life) continue;
      const alpha=1-ghost.age/ghost.life;
      const axis=directions[ghost.direction];
      ctx.save();
      ctx.translate(Math.round(ghost.x),Math.round(ghost.y));
      ctx.globalAlpha=alpha*.23;
      dashPose(ghost.direction,.53);
      ctx.transform(axis.x,axis.y,axis.lx,axis.ly,0,0);
      ctx.globalAlpha=alpha*.58;
      polygon(ctx,'#b4e6eb',[[-19,-3],[5,-4],[13,-2],[3,0],[-15,0],[-7,-2]]);
      polygon(ctx,'#eaffef',[[-12,4],[2,3],[7,4],[2,5],[-16,6]]);
      ctx.restore();
    }
  }

  function attackFrame(technique) {
    if (fight.age < technique.build) return 0;
    if (fight.age < technique.strike) return 1;
    if (fight.age < technique.release) return 2;
    return 3;
  }

  function crescent(arc,progress,offset,scale,material) {
    const lead=Math.min(1,.20+progress*1.77);
    const tail=Math.max(0,(progress-.44)*.91);
    const outer=[], inner=[];
    for (let i=0;i<=19;i++) {
      const unit=i/19;
      const t=tail+(lead-tail)*unit;
      const angle=arc.start+(arc.end-arc.start)*t;
      const width=arc.width*Math.sin(Math.PI*unit)**.77*scale;
      const dx=Math.cos(angle),dy=Math.sin(angle);
      const x=arc.x+dx*(arc.rx+offset),y=arc.y+dy*(arc.ry+offset);
      outer.push([x+dx*width*.45,y+dy*width*.45]);
      inner.unshift([x-dx*width*.57,y-dy*width*.57]);
    }
    polygon(ctx,material,outer.concat(inner));
  }

  function drawBladeTrail(technique) {
    if (fight.age<technique.strike || fight.age>technique.release+.16) return;
    const t=(fight.age-technique.strike)/(technique.release+.16-technique.strike);
    ctx.save();
    const fade=(1-t)**.77;
    const [gx, gy, radius] = technique.glow;
    if (!reducedEffects.matches) {
      const glow=ctx.createRadialGradient(gx,gy,1,gx,gy,radius);
      glow.addColorStop(0,technique.color+'a0');
      glow.addColorStop(.47,technique.color+'44');
      glow.addColorStop(1,technique.color+'00');
      ctx.globalAlpha=fade*.84;
      ctx.fillStyle=glow;
      ctx.fillRect(gx-radius,gy-radius,radius*2,radius*2);
    }
    if (technique.arc) {
      const arc=technique.arc;
      ctx.globalAlpha=fade*.63;
      crescent(arc,Math.max(0,t-.11),-15,.42,technique.color);
      ctx.globalAlpha=fade*.95;
      crescent(arc,t,0,1.34,arc.edge);
      crescent(arc,t,1,.93,arc.body);
      crescent(arc,t,2,.49,technique.color);
      crescent(arc,t,4,.21,arc.core);
      ctx.globalAlpha=fade*.54;
      crescent(arc,Math.min(.97,t+.05),12,.23,arc.core);
    } else {
      const tip=42+165*Math.min(1,.23+t*2.7);
      const tail=24+t*t*63;
      const bend=tail+(tip-tail)*.43;
      ctx.globalAlpha=fade*.77;
      polygon(ctx,'#725137',[[tail,-31],[bend,-59],[tip,-33],[bend,-9],[tail,-22]]);
      ctx.globalAlpha=fade;
      polygon(ctx,'#efad64',[[tail,-32],[bend,-49],[tip,-33],[bend,-17],[tail,-25]]);
      polygon(ctx,'#ffe6a3',[[tail,-33],[bend,-42],[tip,-33],[bend,-23],[tail,-30]]);
      polygon(ctx,'#fffdee',[[tail,-33],[bend,-37],[tip,-33],[bend,-30],[tail,-31]]);
      ctx.globalAlpha=fade*.66;
      polygon(ctx,'#ffdfa5',[[tail+9,-43],[bend-5,-63],[tip-11,-41],[bend,-53]]);
      polygon(ctx,'#fff0c3',[[tail+9,-16],[bend,-5],[tip-12,-23],[bend,-12]]);
      polygon(ctx,'#d6f5ee',[[bend-13,-18],[tip*.89,-12],[tip-5,-20],[tip*.90,-15]]);
    }
    ctx.restore();
  }

  function drawAnticipation(technique,socket) {
    if (fight.age<technique.cue || fight.age>=technique.strike) return;
    const t=(fight.age-technique.cue)/(technique.strike-technique.cue);
    const x=socket[0], y=socket[1];
    ctx.save();
    ctx.globalAlpha=.56+t*.39;
    const span=5+8*t;
    polygon(ctx,technique.color,[[x-span,y],[x-2,y-2],[x,y-span*.72],[x+2,y-2],
      [x+span,y],[x+2,y+2],[x,y+span*.72],[x-2,y+2]]);
    pixel(ctx,x-2,y-1,5,2,'#fffcea');
    if (!reducedEffects.matches) {
      for (let i=0;i<5;i++) {
        const angle=i*2.4;
        const r=(1-t)*(10+i*4)+2;
        pixel(ctx,x+Math.cos(angle)*r,y+Math.sin(angle)*r,2,1,technique.color);
      }
    }
    ctx.restore();
  }

  function drawReadySword(frame) {
    const grip = hero.facing === 'side' ? [4,-25] : hero.facing === 'up' ? [9,-26] : [-7,-25];
    const lift = frame === 1 ? -1 : frame === 3 ? 1 : 0;
    const x=grip[0], y=grip[1]+lift;
    const toX=hero.facing === 'down' ? x-13 : x+17;
    const toY=hero.facing === 'up' ? y-16 : y+14;
    const sign=Math.sign(toX-x);
    polygon(ctx,'#263744',[[x,y-2],[toX-sign*2,toY-2],[toX+sign*2,toY+1],[toX-sign,toY+3],[x-sign,y+2]]);
    polygon(ctx,'#a2b8bf',[[x,y],[toX-sign*2,toY-1],[toX+sign,toY+1],[x,y+2]]);
    detailLine(ctx,x,y,toX,toY,'#fcf4da');
    detailLine(ctx,x-2*sign,y+2,x+2*sign,y-2,'#b58a54');
    pixel(ctx,x-sign,y-2,2,2,'#3c5960');
  }

  function drawAttackSprite(direction,spriteRow,pose,offsetX=0,offsetY=0) {
    const side=directions[direction].x!==0;
    const atlas=side?attackAtlas:verticalAtlas;
    const row=side || direction===2 ? spriteRow : spriteRow+3;
    const h=side?66:76;
    ctx.save();
    if (direction===-1) ctx.scale(-1,1);
    ctx.drawImage(atlas,pose*80,row*h,80,h,-39+offsetX,(side?-63:-66)+offsetY,80,h);
    ctx.restore();
  }

  function drawAfterimages() {
    if (reducedEffects.matches) return;
    for (const image of afterimages) {
      if (image.age>=image.life) continue;
      const fade=(1-image.age/image.life)**1.3;
      const axis=directions[image.direction];
      ctx.save();
      ctx.translate(Math.round(image.x),Math.round(image.y));
      ctx.globalAlpha=fade*.21;
      drawAttackSprite(image.direction,image.spriteRow,1,axis.x?-8:0,-axis.y*8);
      ctx.globalAlpha=fade*.12;
      drawAttackSprite(image.direction,image.spriteRow,1,axis.x?-14:0,-axis.y*12+3);
      ctx.restore();
    }
  }

  function drawDirectionalTrail(technique,axis) {
    ctx.save();
    if (axis.y) {
      ctx.translate(0,-29);
      ctx.rotate(axis.y*Math.PI/2);
      ctx.scale(.74,.91);
      ctx.translate(0,29);
    } else if (axis.x<0) ctx.scale(-1,1);
    drawBladeTrail(technique);
    ctx.restore();
  }

  function drawHero() {
    const x=Math.round(hero.x),y=Math.round(hero.y);
    ellipse(ctx,'#6a849d55',x+4,y+1,13,4);
    ellipse(ctx,'#45586a55',x,y+1,8,3);
    ctx.save();
    ctx.translate(x,y);
    if (dash.active) dashPose(dash.direction,dash.age/dashDuration);
    else if (fight.index>=0) {
      const technique=techniques[fight.index], axis=directions[fight.direction];
      const pose=attackFrame(technique);
      const brace=pose<2 ? Math.round(-3*clamp(fight.age/technique.cue,0,1)) : 0;
      const recovery=pose===3 ? Math.round(2*(1-clamp((fight.age-technique.release)/(technique.end-technique.release),0,1))) : 0;
      if (axis.y<=0) drawDirectionalTrail(technique,axis);
      drawAttackSprite(fight.direction,technique.spriteRow,pose,axis.x?brace+recovery:0,axis.y*(brace+recovery));
      if (axis.y>0) drawDirectionalTrail(technique,axis);
      ctx.save();
      if (axis.x<0) ctx.scale(-1,1);
      const tip = technique.sockets[axis.face];
      drawAnticipation(technique,tip);
      ctx.restore();
    } else {
      const step=Math.floor(hero.stride/7)%walkFrames.length;
      const frame=hero.stride?walkFrames[step]:0;
      const passing=hero.stride && frame===2?1:0;
      if (hero.flip) ctx.scale(-1,1);
      if (hero.facing==='up') drawReadySword(frame);
      ctx.drawImage(heroAtlas,frame*48,heroRows[hero.facing]*58,48,58,-24,-56-passing,48,58);
      if (hero.facing!=='up') drawReadySword(frame);
    }
    ctx.restore();
  }
  return { drawDashGhosts, drawAfterimages, drawHero };
}
