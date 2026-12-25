import {graphics} from '../engine/graphics.js';
import {gameFont} from '../engine/game-font.js';
import {clamp,ellipse} from '../engine/pixels.js';
import {createSwordsmanRenderer} from '../characters/render-swordsman.js';
import {drawNameplate} from '../characters/nameplate.js';
import {drawArtifactSkill} from '../effects/artifact-skill-fx.js';
import {drawConvergence} from '../effects/five-elements-fx.js';
import {drawStunMark} from '../effects/stun-mark.js';
import {swordDomainEffect} from '../skills/sword-domain.js';
import {courtView,drawCourt} from './bamboo-court.js';
import {createShadowMirror,createShadowTrial} from './shadow.js';
import {towerTimeLimit} from './progress.js';

const noop=()=>{}, limit=towerTimeLimit/1000;
const project=(x,y,z=0)=>[Math.round(x),Math.round(y-z)];
const bodyBox={w:300,h:260,x:150,y:190};

/* Vỏ của bóng: tên, sắc nhuộm, màu chữ, sân đấu và lời thua. ground: tự vẽ sân, không có thì dùng sân Thanh Mộc.
   aura: vẽ thêm dưới chân bóng. */
const trialFoe={name:'Kiếm Ảnh',title:'Kiếm Vực',tint:'#0b3b46',ink:'#8ff0dc'};
const heartFoe={name:'Tâm Ma',title:'Tâm Ma',label:'Tâm cảnh',tint:'#4a1030',ink:'#ff9db8'};
/* Phiên đấu với bóng. Hình bóng là chính nhân vật người chơi, vẽ ra khung phụ rồi nhuộm sắc ngọc,
   nên trang phục, kiếm và mọi dáng ra chiêu đều có sẵn. */
export function createShadowSession(player,options) {
  const {ctx,atlases,reducedEffects,audio,panel,heart,send,onFinish,court,foe:guise=heart?heartFoe:trialFoe}=options;
  const {name:foeName}=guise;
  const duel=(send ? createShadowMirror : createShadowTrial)(player,options);
  const {hero,combat,effects,buttons,shadow}=duel;
  const actor=createSwordsmanRenderer(ctx,atlases,hero,combat,effects,{drawSpirit:false});
  const plate=document.createElement('canvas'), ink=plate.getContext('2d');
  let origin={x:0,y:0};
  const twin=createSwordsmanRenderer(ink,atlases,shadow.hero,shadow.combat,shadow.effects,{drawSpirit:false,drawShadow:noop,
    project:(x,y,z=0)=>[Math.round(x-origin.x+bodyBox.x),Math.round(y-origin.y+bodyBox.y-z)]});
  let last,ended=false,finalFrame,victory,cx=0,cy=0,density=1,latest=0;
  const numbers=[];

  function drawShade(alpha) {
    const w=Math.ceil(bodyBox.w*density), h=Math.ceil(bodyBox.h*density);
    if (plate.width!==w || plate.height!==h) Object.assign(plate,{width:w,height:h});
    origin={x:Math.round(shadow.hero.x),y:Math.round(shadow.hero.y)};
    ink.setTransform(1,0,0,1,0,0);
    ink.globalCompositeOperation='source-over';
    ink.clearRect(0,0,w,h);
    ink.setTransform(density,0,0,density,0,0);
    ink.imageSmoothingEnabled=false;
    twin.drawDashGhosts();
    twin.drawAfterimages();
    twin.drawHero();
    // Giữ nét sáng tối của hình gốc, chỉ thay sắc.
    ink.setTransform(1,0,0,1,0,0);
    ink.globalCompositeOperation='source-atop';
    ink.globalAlpha=guise.depth ?? .62;
    ink.fillStyle=guise.tint;
    ink.fillRect(0,0,w,h);
    ink.globalAlpha=1;
    ctx.save();
    ctx.globalAlpha=alpha;
    ctx.imageSmoothingEnabled=false;
    const x=origin.x-bodyBox.x, y=origin.y-bodyBox.y;
    ctx.drawImage(plate,x,y,bodyBox.w,bodyBox.h);
    if (!reducedEffects.matches) {
      // Viền khí ngọc quanh thân.
      ctx.globalCompositeOperation='lighter';
      ctx.globalAlpha=alpha*.30;
      for (const [dx,dy] of [[-1,0],[1,0],[0,-1]]) ctx.drawImage(plate,x+dx,y+dy,bodyBox.w,bodyBox.h);
    }
    ctx.restore();
  }

  function events(state) {
    audio?.update?.(state);
    for (const event of state.events) {
      if (event.id<=latest) continue;
      latest=event.id;
      if (graphics.damageText) numbers.push(event);
    }
    while (numbers.length && state.elapsed-numbers[0].at>.8) numbers.shift();
  }
  function label(text,x,y,color,size=8) {
    ctx.textAlign='center';
    ctx.font=gameFont(size);
    ctx.lineWidth=2;
    ctx.lineJoin='round';
    ctx.strokeStyle='#102027';
    ctx.strokeText(text,x,y);
    ctx.fillStyle=color;
    ctx.fillText(text,x,y);
  }

  // Trận của bóng giữ viền đỏ suốt lúc còn chém, để không lẫn với trận của mình.
  function dangerRing(time) {
    for (const threat of shadow.combat.threats()) {
      if (threat.kind!=='domain' || threat.start>0) continue;
      const {x,y,scale}=threat.center, r=swordDomainEffect.radius*scale;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(x,y,r+3,(r+3)*swordDomainEffect.tilt,0,0,Math.PI*2);
      ctx.globalAlpha=.65+.25*Math.sin(time*9);
      ctx.lineWidth=2.5;
      ctx.strokeStyle='#ff4a3a';
      ctx.stroke();
      ctx.restore();
    }
  }

  // Pháp bảo của cả hai bên.
  function treasures(layer,reduced,fade) {
    if (finalFrame) return;
    for (const {artifactCast:cast,x,y} of fade ? [hero] : [hero,shadow.hero]) {
      const age=cast ? duel.elapsed()-cast.at : 9;
      if (age>=0 && age<1.6) drawArtifactSkill(ctx,{...cast,x,y,age},reduced,layer);
    }
  }

  function draw(time,fade=0) {
    const reduced=reducedEffects.matches, state=duel.state(), foe=shadow.hero;
    const intro=duel.introLeft();
    const {width,height}=ctx.canvas;
    ({cx,cy,density}=courtView(width,height,hero));
    ctx.save();
    try {
      ctx.setTransform(density,0,0,density,-cx*density,-cy*density);
      ctx.imageSmoothingEnabled=false;
      if (guise.ground) guise.ground(ctx,time,reduced);
      else drawCourt(ctx,court,time,reduced,'treant');
      const appear=intro>0 ? clamp(1-(intro-.7)/1.1,0,1) : 1;
      shadow.combat.drawSwordGround(ctx,project);
      combat.drawSwordGround(ctx,project);
      if (!fade) dangerRing(time);
      treasures('ground',reduced,fade);
      ctx.beginPath();
      ctx.ellipse(foe.x,foe.y,19,9,0,0,Math.PI*2);
      ctx.strokeStyle='#ffd57c';
      ctx.lineWidth=1;
      ctx.stroke();
      ellipse(ctx,'#0c2a3055',foe.x,foe.y,13,5);
      if (!fade) guise.aura?.(ctx,foe,time,reduced,appear);
      shadow.combat.drawSpiritEffects(ctx,project,'back');
      combat.drawSpiritEffects(ctx,project,'back');
      const shade=()=>{ if (appear*(1-fade)>0) drawShade(appear*(1-fade)); };
      if (foe.y<=hero.y) shade();
      actor.drawDashGhosts();
      actor.drawAfterimages();
      drawConvergence(ctx,hero,project,time,reduced,noop);
      if (!fade) drawConvergence(ctx,shadow.hero,project,time,reduced,noop);
      actor.drawHero();
      if (foe.y>hero.y) shade();
      shadow.combat.drawSpiritEffects(ctx,project,'front');
      combat.drawSpiritEffects(ctx,project,'front');
      treasures('air',reduced,fade);
      effects.drawCombatMotes();
      effects.drawPowder();
      shadow.effects.drawCombatMotes?.();
      if (shadow.combat.statusLeft()>0 && !fade) drawStunMark(ctx,foe.x,foe.y-58,time*1000,20);
      const lift=combat.spiritCasterPose()?.nameplateLift ?? hero.jumpHeight ?? 0;
      drawNameplate(ctx,{name:player.name,skin:player.skin,hp:hero.hp,maxHp:player.stats.maxHp},hero.x,hero.y-lift,
        {local:true,showHealth:true,now:time,reducedEffects:reduced});
      if (!fade && appear===1) {
        const y=foe.y-(shadow.combat.spiritCasterPose()?.nameplateLift ?? foe.jumpHeight ?? 0)-62;
        label(foeName,foe.x,y,guise.ink);
        ctx.fillStyle='#122028'; ctx.fillRect(foe.x-20,y+3,40,4);
        ctx.fillStyle='#ff6a55'; ctx.fillRect(foe.x-19,y+4,Math.ceil(38*clamp(state.enemies[0].hp/state.enemies[0].maxHp,0,1)),2);
      }
      for (const n of numbers) {
        const t=state.elapsed-n.at, mine=n.type==='hurt' || n.type==='heal';
        ctx.globalAlpha=clamp((.8-t)*4,0,1);
        label((n.type==='heal'?'+':mine?'−':'')+Math.ceil(n.amount)+(n.critical?'!':''),Math.round(n.x+((n.id%3)-1)*15),
          Math.round(n.y-(mine?34:66)-t*50),n.type==='hurt'?'#ff947a':n.type==='heal'?'#a7ff9e':n.critical?'#ffce55':'#fffde4',n.critical?14:10);
      }
      ctx.globalAlpha=1;
    } finally { ctx.restore(); }
    if (victory || finalFrame) return;
    hud(state,intro);
  }
  function hud(state,intro=0,finished=false) {
    const {stun,root}=state.status, foe=state.enemies[0];
    panel.battle({floor:1,label:guise.label ?? 'Truyền thừa · Bậc '+duel.grade.name,title:guise.title,leaveNote:guise.leaveNote,enemies:[{...foe,name:foeName,boss:true}],attacks:[],
      remaining:Math.max(0,limit-state.elapsed),finished,
      warning:intro>0 ? foeName+' thức tỉnh…' : stun ? 'Choáng' : root ? 'Trói chân' : ''});
  }
  function frame(now,resumed=false,minPaintMs=0,skipPaint=false) {
    if (ended) return false;
    if (finalFrame) {
      const {width,height}=ctx.canvas;
      if (width!==finalFrame.width || height!==finalFrame.height) {
        Object.assign(finalFrame,{width,height});
        draw(finalFrame.time,victory ? 1 : 0);
      }
      return false;
    }
    if (victory) {
      const dt=clamp((now-victory.last)/1000,0,.1);
      victory.last=now;
      victory.age+=dt;
      duel.advanceVictory(dt);
      const fade=clamp((victory.age-.35)/1.1,0,1);
      if (fade>=1 && victory.done) return victory.done();
      if (!skipPaint) draw(now/1000,fade);
      return;
    }
    const dt=Math.max(0,(now-(last ?? now))/1000);
    last=now;
    combat.sampleRenderFrame(dt*1000);
    duel.advance(Math.min(send ? .1 : .25,dt));
    const state=duel.state();
    events(state);
    if (!send && (state.won || !hero.hp || state.elapsed>=limit)) {
      return onFinish(state.won,Math.max(1,Math.round(state.elapsed*1000)),hero.hp ? guise.limitText ?? 'Đã hết 180 giây.' : guise.lostText ?? foeName+' đã thắng.');
    }
    combat.updateHUD();
    if (skipPaint) return false;
    draw(now/1000);
  }
  function blur() {
    buttons.clearInputs();
    duel.cancelRun();
  }
  function win() {
    if (victory) return;
    blur();
    combat.setSkillAim(undefined);
    victory={last:performance.now(),age:0};
    hud(duel.state(),0,true);
  }
  return {...buttons,world:duel.world,duel,frame,start:()=>frame(performance.now()),blur,
    accept(snapshot) {
      duel.accept(snapshot);
      if (snapshot.won) win();
    },
    advance:noop,advanceAmbient:noop,meditationReady:()=>false,toggleMeditation:()=>false,stopMeditation:noop,
    finish(won,done) {
      function settle() {
        const {width,height}=ctx.canvas;
        finalFrame={time:performance.now()/1000,width,height};
        draw(finalFrame.time,victory ? 1 : 0);
        audio?.dispose?.();
        blur();
        done();
      }
      if (!won) { hud(duel.state(),0,true); return settle(); }
      win();
      victory.done=settle;
      if (reducedEffects.matches || document.hidden) settle();
    },
    combatRecovery:combat.combatRecovery,setSkillAim:combat.setSkillAim,canAutoCombat:()=>false,
    clearAutoTarget:noop,autoTarget:duel.autoTarget,goTo:duel.goTo,cancelRun:duel.cancelRun,
    pointAt:(px,py)=>({x:cx+px/density,y:cy+py/density}),pick:duel.pick,pickTrainingTarget:duel.pick,
    target:duel.target,dispose(){ended=true;audio?.dispose?.();panel.battle(null);blur();}};
}
