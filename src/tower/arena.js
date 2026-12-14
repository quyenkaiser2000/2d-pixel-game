import {createSwordsmanRenderer} from '../characters/render-swordsman.js';
import {drawConvergence} from '../effects/five-elements-fx.js';
import {drawNameplate} from '../characters/nameplate.js';
import {gameFont} from '../engine/game-font.js';
import {clamp,ellipse} from '../engine/pixels.js';
import {drawTowerEnemy,drawTowerThreats} from './boss-art.js';
import {drawForest,drawLeaves,forestView} from './forest.js';
import {courtView,drawCourt,spiritLeaves} from './bamboo-court.js';
import {drawWolfThreats,drawWolfImpacts} from './wolf-zone.js';
import {createWolfRenderer,wolfFrame} from './wolf-art.js';
import {cobraBattleScale} from './cobra-art.js';
import {bearFrame} from './bear-art.js';
import {createTowerDuel} from './duel.js';
import {towerTimeLimit} from './progress.js';

const noop=()=>{};
const project=(x,y,z=0)=>[Math.round(x),Math.round(y-z)];
const limit=towerTimeLimit/1000;
export function createTowerSession(player,options){
  const {ctx,atlases,reducedEffects,audio,panel,floor,weekly,send,onFinish,wolfArt,cobra,bear}=options;
  const duel=createTowerDuel(player,options);
  const {hero,world,combat,effects,buttons}=duel;
  const actor=createSwordsmanRenderer(ctx,atlases,hero,combat,effects);
  const wolf=wolfArt && createWolfRenderer(wolfArt);
  let victory,receivedAt=0,previousBear;
  let last,ended=false,cx=0,cy=0,density=1,latest=0,warning,until=0;
  const numbers=[];
  function events(state){
    audio.update(state);
    for(const event of state.events){
      if(event.id<=latest) continue;
      latest=event.id;
      if(event.type==='warning' || event.type==='phase'){
        if(event.type==='phase' || until-state.elapsed<1){
          warning=event.text;
          until=event.at+(event.type==='phase'?2.5:1.05);
        }
      }
      if(['damage','hurt','heal'].includes(event.type)) numbers.push(event);
    }
    while(numbers.length && state.elapsed-numbers[0].at>.78) numbers.shift();
  }
  function label(text,x,y,color,size=8){
    ctx.textAlign='center';
    ctx.font=gameFont(size);
    ctx.lineWidth=2;
    ctx.lineJoin='round';
    ctx.strokeStyle='#102027';
    ctx.strokeText(text,x,y);
    ctx.fillStyle=color;
    ctx.fillText(text,x,y);
  }
  function draw(time,fade=0){
    const reduced=reducedEffects.matches;
    let state=duel.state();
    if(send && !victory) {
      if(wolf) state=wolfFrame(state,time-receivedAt);
      if(bear) state=bearFrame(state,time-receivedAt,previousBear);
    }
    const bearAttack=bear && state.attacks.find(a=>a.skill==='quake' || a.skill==='claw');
    const {width,height}=ctx.canvas;
    const focus=wolf?state.enemies[0]:duel.focus();
    ({cx,cy,density}=(wolf?courtView:forestView)(width,height,hero));
    ctx.save();
    try{
      ctx.setTransform(density,0,0,density,-cx*density,-cy*density);
      ctx.imageSmoothingEnabled=false;
      if(wolf) drawCourt(ctx,wolfArt,time,reduced);
      else drawForest(ctx,time,reduced);
      if(!victory) {
        if(wolf) drawWolfThreats(ctx,state.attacks,reduced);
        else drawTowerThreats(ctx,state,reduced);
      }
      combat.drawSwordGround(ctx,project);
      if(focus && !victory){
        const {x,y,radius}=focus;
        const rx=wolf || bear?43:cobra?68*cobraBattleScale:radius+5;
        const ry=wolf || bear?17:cobra?19*cobraBattleScale:radius*.48+3;
        ctx.beginPath();
        ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
        ctx.strokeStyle='#ffd57c';
        ctx.lineWidth=1;
        ctx.stroke();
        ellipse(ctx,'#fff5ab',x,y+ry,3,2);
      }
      actor.drawDashGhosts();
      actor.drawAfterimages();
      const enemies=wolf?state.enemies:state.enemies.filter(e=>e.hp>0).sort((a,b)=>a.y-b.y);
      // Smooth only the visual pose between server snapshots. The attack
      // warning and hit detection remain on the authoritative timeline.
      const cast=cobra && send && state.attacks.find(a=>!a.resolved);
      const enemyArt=e=>{
        if(wolf) return wolf(ctx,e,hero,state,reduced,fade);
        if(bear) return bear(ctx,e,time,bearAttack,reduced);
        if(cast && cast.owner===e.id) {
          const elapsed=cast.age+clamp(time-receivedAt,0,.066);
          e={...e,windup:clamp(elapsed/cast.windup,0,1)};
        }
        drawTowerEnemy(ctx,e,time,reduced,cobra);
      };
      // Keep the player visible in front of large guardians at close range.
      const depth=hero.y+(wolf?15:bear?9:0);
      for(const e of enemies) if(e.y<=depth) enemyArt(e);
      drawConvergence(ctx,hero,project,time,reduced,()=>{
        if(!reduced) Object.assign(effects.impact,{age:0,life:.24,direction:hero.direction,force:5,sword:false});
      });
      actor.drawHero();
      for(const e of enemies) if(e.y>depth){
        ctx.save();
        const dx=Math.abs(e.x-hero.x),dy=e.y-hero.y;
        if(bear) {
          const overlap=Math.min(57-dx,(bearAttack?.skill==='quake'?130:101)-dy);
          ctx.globalAlpha=1-.62*clamp(overlap/14,0,1);
        } else if(cobra) {
          // Only the low coils span the full width. Fade gradually as
          // the player crosses behind the narrower raised hood.
          const width=46+19*clamp((40-dy/cobraBattleScale)/12,0,1);
          const overlap=Math.min(width*cobraBattleScale+10-dx,114*cobraBattleScale-dy);
          ctx.globalAlpha=1-.6*clamp(overlap/14,0,1);
        } else if(dx<(wolf?66:e.radius+15) && dy<(wolf?83:e.radius*2)) ctx.globalAlpha=wolf?.4:.65;
        enemyArt(e);
        ctx.restore();
      }
      if(wolf && !victory) drawWolfImpacts(ctx,state.attacks,reduced);
      effects.drawCombatMotes();
      effects.drawPowder();
      drawLeaves(ctx,time,reduced);
      if(victory && wolf) spiritLeaves(ctx,enemies[0],fade);
      for(const e of enemies){
        if(e.hidden) continue;
        const x=Math.round(e.x),y=Math.round(e.y-e.lift-e.radius*2-12);
        if(e.shield || !e.boss || enemies.length>1) {
          label(e.shield?'Hộ trận · Phá mộc tâm':e.name,x,y-3,'#ffe7ac');
          ctx.fillStyle='#182220';
          ctx.fillRect(x-19,y,38,4);
          ctx.fillStyle=e.shield?'#8befcd':'#f5815d';
          ctx.fillRect(x-18,y+1,Math.ceil(36*e.hp/e.maxHp),2);
        }
      }
      const legibility=wolf?clamp(1400/window.innerWidth,1,1.45):1;
      ctx.save();
      ctx.translate(hero.x,hero.y-(hero.jumpHeight||0)-54);
      ctx.scale(legibility,legibility);
      drawNameplate(ctx,{name:player.name,skin:player.skin,hp:hero.hp,maxHp:player.stats.maxHp,
        towerTitle:player.tower?.equipped?.title},0,54,
        {local:true,showHealth:true,now:time,reducedEffects:reduced});
      ctx.restore();
      for(const n of numbers){
        const age=state.elapsed-n.at+fade*.56;
        const side=(wolf || bear) && n.type==='hurt' && focus?(focus.x>=n.x?-38:38):((n.id%3)-1)*15;
        const offset=n.type!=='damage'?30:wolf?78:bear?106:cobra?120*cobraBattleScale:30;
        ctx.globalAlpha=clamp((.78-age)*4,0,1);
        label((n.type==='heal'?'+':n.type==='hurt'?'−':'')+Math.ceil(n.amount)+(n.critical?'!':''),
          Math.round(n.x+side),Math.round(n.y-offset-age*51),
          n.type==='hurt'?'#ff947a':n.type==='heal'?'#a7ff9e':n.critical?'#ffce55':'#fffde4',(n.critical?15:10)*legibility);
      }
    }finally{ctx.restore();}
    if(victory) return;
    const {stun,root,armorBreak}=state.status;
    const control=stun?'Choáng':root?'Trói chân':armorBreak?'Phá giáp':'';
    panel.battle({floor,weekly,enemies:state.enemies,attacks:state.attacks,remaining:Math.max(0,limit-state.elapsed),
      warning:until>state.elapsed?warning:control});
  }
  function frame(now){
    if(ended) return;
    if(victory){
      const age=(now-victory.at)/560;
      if(age>=1) return victory.done();
      draw(now/1000,clamp(age,0,1));
      return;
    }
    const dt=Math.max(0,(now-(last??now))/1000);
    last=now;
    if(!send && dt>=limit-duel.elapsed()) return onFinish(false,towerTimeLimit,'Đã hết 180 giây.');
    combat.sampleRenderFrame(dt*1000);
    duel.advance(send?Math.min(.1,dt):dt);
    const state=duel.state();
    events(state);
    if(!send && (state.won || !hero.hp || state.elapsed>=limit)){
      return onFinish(state.won,Math.max(1,Math.round(state.elapsed*1000)),hero.hp?'Đã hết 180 giây.':'Bạn đã bị đánh bại.');
    }
    combat.updateHUD();
    draw(now/1000);
  }
  function blur(){
    buttons.clearInputs();
    duel.cancelRun();
  }
  return {...buttons,world,frame,start:()=>frame(performance.now()),blur,
    accept(snapshot){
      receivedAt=performance.now()/1000;
      if(bear) previousBear=duel.state().enemies[0];
      duel.accept(snapshot);
    },
    advance:noop,advanceAmbient:noop,meditationReady:()=>false,toggleMeditation:()=>false,stopMeditation:noop,
    celebrate(done){
      const lotusImpact=hero.ngBurst && hero.ngCooldownUntil>performance.now();
      if((!wolf && !lotusImpact) || reducedEffects.matches || document.hidden) return done();
      // The clear is already settled. Stop simulation and show the final pose locally.
      victory={at:performance.now(),done};
      const state=duel.state();
      events(state);
      panel.battle({floor,weekly,enemies:state.enemies.filter(e=>e.boss).map(e=>({...e,hp:0})),attacks:[],remaining:limit-state.elapsed});
    },
    combatRecovery:combat.combatRecovery,setSkillAim:combat.setSkillAim,canAutoCombat:()=>!ended && !victory,
    clearAutoTarget:noop,autoTarget:duel.autoTarget,goTo:duel.goTo,cancelRun:duel.cancelRun,
    pointAt:(px,py)=>({x:cx+px/density,y:cy+py/density}),pick:duel.pick,pickTrainingTarget:duel.pick,
    target:duel.target,dispose(){ended=true;audio.dispose();panel.battle(null);blur();}};
}
