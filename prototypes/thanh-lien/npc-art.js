import {createHeroineArt} from '../../src/characters/heroine-art.js';
import {createHitPoseRenderer} from '../../src/characters/hit-poses.js';
import {swordStrikePose} from '../../src/skills/sword-poses.js';
import {comboKnockdownMs} from '../../src/net/pvp-rules.js';
import {standingHeight} from './character.js';

const clamp=t=>Math.max(0,Math.min(1,t));
const k=standingHeight/42;

function heldBlade(ctx,x,y,dx,dy){
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx));
  ctx.strokeStyle='#593e32';ctx.lineWidth=1.6;
  ctx.beginPath();ctx.moveTo(-4,0);ctx.lineTo(4,0);ctx.stroke();
  ctx.fillStyle='#f1b759';ctx.fillRect(2,-2.4,1.4,4.8);
  ctx.beginPath();ctx.moveTo(3,-1.1);ctx.lineTo(23,0);ctx.lineTo(3,1.1);
  ctx.fillStyle='#c9f7ff';ctx.fill();ctx.restore();
}

export function createNpcArt(ctx){
  const el=id=>document.getElementById(id);
  const costume={appearance:'male',skin:'lam-phong'};
  const art=createHeroineArt(ctx,{azureMotion:el('azureMotion'),azureAttack:el('azureAttack')},costume);
  const reaction=createHitPoseRenderer(ctx,el('pvpHit'),{player:costume},heldBlade);
  function arc(s,dir,t){
    const q=(t+.026)/.119;
    if(q<0||q>1)return;
    const [x,y]=art.attackBladeTip(dir,s.index);
    const end=s.connected&&s.plant?.contact;
    const tx=end?end.x/k:35*s.dx,ty=end?end.y/k-21:28*s.dy-21;
    const rise=s.index===1,straight=s.index===2;
    ctx.save();
    ctx.globalAlpha*=Math.sin(Math.PI*q)**.6;
    ctx.beginPath();ctx.moveTo(x,y);
    ctx.quadraticCurveTo((x+tx)/2+(straight?0:7*s.dx),(y+ty)/2+(straight?0:rise?-7:8),tx,ty);
    ctx.strokeStyle='#ffac5c94';ctx.lineWidth=2.8;ctx.stroke();
    ctx.strokeStyle='#fff6ce';ctx.lineWidth=.85;ctx.stroke();
    ctx.restore();
  }
  return function drawNpc(f,quiet){
    const {hero,motion,down,hurt}=f,{state:s}=motion,dir=hero.direction;
    ctx.save();ctx.translate(hero.x,hero.y);ctx.scale(k,k);
    ctx.save();ctx.scale(16,3.7);
    const shade=ctx.createRadialGradient(0,0,0,0,0,1);
    shade.addColorStop(0,'#061320b8');shade.addColorStop(1,'#0c203000');
    ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);ctx.restore();
    if(down>0||hero.hp<=0||(hurt>.066&&!s.technique&&!s.gesture&&s.action!=='dash')){
      const fallen=down>0||hero.hp<=0;
      const downMs=comboKnockdownMs*down/(f.duration||comboKnockdownMs/1000);
      const left=hero.hp<=0?Math.max(190,downMs):fallen?downMs:1000*hurt;
      const age=(fallen?comboKnockdownMs:160)-left;
      ctx.scale(.88,.88);
      reaction({axis:{x:f.hitX,y:f.hitY},down:fallen,heavy:fallen},age,left,age,quiet);
    }else if(s.gesture&&(s.gesture.action!=='sword-guard'||s.action==='idle')){
      const g=s.gesture;
      ctx.translate(0,-g.height/k);
      ctx.rotate(s.dx*(.055*g.lean+g.arm*.002));
      art.drawAttackPose(g.direction,g.row,g.frame);
    }else if(s.technique){
      const {frame}=swordStrikePose(s.technique,s.age,s.freeze);
      const elapsed=s.age-s.technique.strike;
      if(s.plant){
        const pin=clamp((s.technique.release-elapsed-s.technique.strike)/.04);
        ctx.translate(-s.plant.dx*pin/k,-s.plant.dy*pin/k);
      }
      art.drawAttackPose(dir,s.index,frame);
      if(!quiet)arc(s,dir,elapsed);
    }else if(s.action==='dash'){
      ctx.translate(0,-2*Math.sin(s.progress*Math.PI));
      art.drawDashPose(dir,s.progress);
    }else art.drawWalkingHero(dir,s.action==='run'?28*s.phase:0);
    ctx.restore();
  };
}
