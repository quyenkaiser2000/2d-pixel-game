import {graphics} from '../engine/graphics.js';
import {createSwordsmanRenderer} from '../characters/render-swordsman.js';
import {playCombatCue} from '../effects/combat-sound.js';
import {drawArtifactSkill} from '../effects/artifact-skill-fx.js';
import {drawConvergence} from '../effects/five-elements-fx.js';
import {drawNameplate} from '../characters/nameplate.js';
import {gameFont} from '../engine/game-font.js';
import {clamp,ellipse} from '../engine/pixels.js';
import {drawTowerEnemy,drawTowerThreats} from './boss-art.js';
import {drawForest,drawLeaves,forestView} from './forest.js';
import {courtView,drawCourt,drawFlurries,spiritLeaves} from './bamboo-court.js';
import {drawMountainThreats,drawMountainImpacts} from './mountain-zone.js';
import {drawEliteThreats,drawEliteImpacts} from './elite-zone.js';
import {kingOpening,kingAura,kingBurst} from './king-scene.js';
import {isSerpent} from './enemies.js';
import {drawBeastThreats,drawBeastImpacts} from './beast-zone.js';
import {drawWolfThreats,drawWolfImpacts} from './wolf-zone.js';
import {drawCobraThreats,drawCobraImpacts} from './cobra-zone.js';
import {createWolfRenderer,wolfFrame} from './wolf-art.js';
import {createGuardianRenderer,guardianFrame} from './guardian-art.js';
import {createTowerDuel} from './duel.js';
import {towerTimeLimit} from './progress.js';

const noop=()=>{};
const project=(x,y,z=0)=>[Math.round(x),Math.round(y-z)];
const limit=towerTimeLimit/1000;
const fallSeconds=.96;

// Only the final knockout waits for the player's finishing move. Use the
// simulation timestamp for the first serpent, including on skipped packets.
export function guardianFall(enemy,elapsed,winTime,fade) {
  if(enemy.hp>0) return 0;
  if(enemy.defeatedAt==null || enemy.defeatedAt===winTime) return fade;
  return clamp((elapsed-enemy.defeatedAt)/fallSeconds,0,1);
}
export function createTowerSession(player,options){
  const {ctx,atlases,reducedEffects,audio,panel,floor,weekly,send,onFinish,wolfArt,guardianArt}=options;
  const duel=createTowerDuel(player,options);
  const {hero,world,combat,effects,buttons}=duel;
  const actor=createSwordsmanRenderer(ctx,atlases,hero,combat,effects);
  const wolf=wolfArt && createWolfRenderer(wolfArt);
  const guardian=guardianArt && createGuardianRenderer(guardianArt);
  const featured=wolf || guardian;
  const court=wolfArt || guardianArt;
  let victory,finalFrame,receivedAt=0,previousGuardian,lastArtifactCue;
  let last,ended=false,cx=0,cy=0,density=1,latest=0,warning,until=0;
  const numbers=[];
  function events(state){
    audio.update(state);
    for(const event of state.events){
      if(event.id<=latest) continue;
      latest=event.id;
      if(event.type==='phase' || (!featured && event.type==='warning')){
        if(event.type==='phase' || until-state.elapsed<1){
          warning=event.text;
          until=event.at+(event.type==='phase'?2.5:1.05);
        }
      }
      if(graphics.damageText && ['damage','hurt','heal'].includes(event.type)) numbers.push(event);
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
  function artifactAge(extra=0){
    return hero.artifactCast ? duel.elapsed()+extra-hero.artifactCast.at : Infinity;
  }
  function draw(time,fade=0){
    const reduced=reducedEffects.matches;
    let state=duel.state();
    const winTime=victory?state.elapsed:undefined;
    const twins=guardian && isSerpent(state.enemies[0].kind);
    const panther=guardian && state.enemies[0].kind==='panther';
    if(victory && featured) {
      // Keep breathing and hit reactions alive while the last spell finishes.
      // Only the rendering clock advances beyond the winning snapshot.
      const age=victory.age;
      const enemies=state.enemies.filter(e=>e.boss).map(e=>({...e,moving:false,
        hurt:Math.max(0,e.hurt-age),lift:victory.lift*clamp(1-age/.23,0,1)}));
      state={...state,elapsed:state.elapsed+age,enemies};
    }
    if(send && !victory) {
      if(wolf) state=wolfFrame(state,time-receivedAt);
      if(guardian) state=guardianFrame(state,time-receivedAt,previousGuardian);
    }
    const bear=guardian && state.enemies[0].kind==='bear';
    const cobra=guardian && state.enemies[0].kind==='cobra';
    const beast=guardian && ['alpha','rhino'].includes(state.enemies[0].kind);
    const mountain=guardian && ['ape','treant'].includes(state.enemies[0].kind);
    const {width,height}=ctx.canvas;
    const lead=state.enemies[0];
    const king=guardian && lead.kind==='king';
    const opening=king && !victory && !finalFrame && duel.introLeft()>0;
    const remaining=opening?Math.max(0,duel.introLeft()-(send?clamp(time-receivedAt,0,.08):0)):0;
    if(opening) state={...state,elapsed:0};
    // Match the lock to the interpolated position of the chosen target.
    let focus=featured?(lead.hidden?undefined:lead):duel.focus();
    if(king || twins || (beast && state.enemies.length>1)) {
      const selected=duel.focus();
      focus=state.enemies.find(e=>e.id===selected?.id)??(king?undefined:lead);
    }
    ({cx,cy,density}=(featured?courtView:forestView)(width,height,hero));
    ctx.save();
    try{
      ctx.setTransform(density,0,0,density,-cx*density,-cy*density);
      ctx.imageSmoothingEnabled=false;
      if(court) drawCourt(ctx,court,time,reduced,panther || king?'treant':lead.kind);
      else drawForest(ctx,time,reduced);
      if(!victory) {
        if(king) kingAura(ctx,state,reduced,remaining);
        if(wolf) drawWolfThreats(ctx,state.attacks,reduced);
        else if(panther || twins) drawEliteThreats(ctx,state,reduced);
        else if(beast) drawBeastThreats(ctx,state.attacks,reduced);
        else if(cobra) drawCobraThreats(ctx,state.attacks,reduced);
        else if(mountain || king) drawMountainThreats(ctx,state.attacks,reduced);
        else drawTowerThreats(ctx,state,reduced);
      }
      combat.drawSwordGround(ctx,project);
      if(focus && !victory){
        const {x,y,radius}=focus;
        const rx=focus.kind==='sapling'?26:king && lead.phase>=3?75:focus.kind==='cub'?25:wolf?43:guardian?50:radius+5;
        const ry=focus.kind==='cub' || focus.kind==='sapling'?10:featured?17:radius*.48+3;
        ctx.beginPath();
        ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
        ctx.strokeStyle='#ffd57c';
        ctx.lineWidth=1;
        ctx.stroke();
        ellipse(ctx,'#fff5ab',x,y+ry,3,2);
      }
      actor.drawDashGhosts();
      actor.drawAfterimages();
      const fall=e=>guardianFall(e,state.elapsed,winTime,fade);
      const enemies=state.enemies.filter(e=>!e.hidden && (e.hp>0 || (featured && e.boss && fall(e)<1)))
        .sort((a,b)=>a.y-b.y);
      const enemyArt=e=>{
        if(featured) featured(ctx,e,hero,state,reduced,fall(e),remaining);
        else drawTowerEnemy(ctx,e,time,reduced);
      };
      // Use the duel clock across repeated snapshots. Only interpolate the gap between packets.
      const cast=!finalFrame && hero.artifactCast;
      const age=artifactAge(victory?.age??(send?clamp(time-receivedAt,0,.08):0));
      if(cast && age>=0 && age<1.6) drawArtifactSkill(ctx,{...cast,x:hero.x,y:hero.y,age},reduced,'ground');
      // Keep the player visible in front of large guardians at close range.
      const depth=hero.y+(featured?15:0);
      for(const e of enemies) if(e.y<=depth) enemyArt(e);
      drawConvergence(ctx,hero,project,time,reduced,()=>{
        if(!reduced) Object.assign(effects.impact,{age:0,life:.24,direction:hero.direction,force:5,sword:false});
      });
      actor.drawHero();
      for(const e of enemies) if(e.y>depth){
        ctx.save();
        const dx=Math.abs(e.x-hero.x),dy=e.y-hero.y;
        if(guardian) {
          const feet=dy-e.lift;
          const overlap=king?(e.boss?Math.min((lead.phase>=3?89:57)-dx,147-dy):Math.min(39-dx,67-dy)):
            e.kind==='cub'?Math.min(33-dx,62-dy):
            beast || panther || twins?Math.min(62-dx,112-dy):
            mountain?Math.min(66-dx,(e.kind==='ape'?115:131)-feet,feet+46):
            Math.min(59-dx,(bear?114:97)-dy);
          ctx.globalAlpha=1-.62*clamp(overlap/14,0,1);
        } else if(dx<(wolf?66:e.radius+15) && dy<(wolf?83:e.radius*2)) ctx.globalAlpha=wolf?.4:.65;
        enemyArt(e);
        ctx.restore();
      }
      if(king && !victory) kingBurst(ctx,state,reduced,remaining);
      if(wolf && !victory) drawWolfImpacts(ctx,state.attacks,reduced);
      if((panther || twins) && !victory) drawEliteImpacts(ctx,state,reduced,hero);
      if(beast && !victory) drawBeastImpacts(ctx,state.attacks,reduced);
      if(cobra && !victory) drawCobraImpacts(ctx,focus,state.attacks,reduced);
      if((mountain || king) && !victory) drawMountainImpacts(ctx,state.attacks,reduced);
      if(cast && age>=0 && age<1.6) {
        if(lastArtifactCue!==cast.at) {
          lastArtifactCue=cast.at;
          playCombatCue('bao-'+cast.id);
        }
        drawArtifactSkill(ctx,{...cast,x:hero.x,y:hero.y,age},reduced,'air');
        if(age<1 && cast.shield>0) {
          ctx.save();
          ctx.globalAlpha=clamp((1-age)*4,0,1);
          label('Khiên +'+Math.round(cast.shield),hero.x+32,hero.y-30-(reduced?0:age*22),'#ffe699',10);
          ctx.restore();
        }
      }
      effects.drawCombatMotes();
      effects.drawPowder();
      if(mountain || panther || king) {
        if(!reduced) drawFlurries(ctx,time,panther?'treant':lead.kind);
      } else drawLeaves(ctx,time,reduced);
      for(const e of enemies){
        const progress=fall(e);
        if(featured && progress>.48 && progress<1) spiritLeaves(ctx,e,(progress-.48)/.52);
        const lift=e.kind==='king'?155:e.kind==='sapling'?79:e.kind==='cub'?63:e.radius*2+12;
        const x=Math.round(e.x),y=Math.round(e.y-e.lift-lift);
        if (e.guard && e.hp && !e.shield && e.poise<e.guard) {
          ctx.fillStyle='#142135';
          ctx.fillRect(x-19,y+5,38,4);
          ctx.fillStyle='#ffd174';
          ctx.fillRect(x-18,y+6,36*e.poise/e.guard,2);
          if (!e.poise) label('Phá thế',x,y+20,'#ffde85');
        }
        if(e.shield || !e.boss || (!featured && enemies.length>1)) {
          label(e.shield?'Tam Mộc hộ thể':e.name,x,y-3,'#ffe7ac');
          ctx.fillStyle='#182220';
          ctx.fillRect(x-19,y,38,4);
          ctx.fillStyle=e.shield?'#8befcd':'#f5815d';
          ctx.fillRect(x-18,y+1,Math.ceil(36*e.hp/e.maxHp),2);
        }
      }
      const legibility=featured?clamp(1400/window.innerWidth,1,1.45):1;
      ctx.save();
      const nameLift=combat.spiritCasterPose()?.nameplateLift??hero.jumpHeight??0;
      ctx.translate(hero.x,hero.y-nameLift-54);
      ctx.scale(legibility,legibility);
      drawNameplate(ctx,{name:player.name,skin:player.skin,hp:hero.hp,maxHp:player.stats.maxHp,
        towerTitle:player.tower?.equipped?.title},0,54,
        {local:true,showHealth:true,now:time,reducedEffects:reduced});
      ctx.restore();
      for(const n of numbers){
        const age=state.elapsed-n.at;
        const onHero=n.type==='hurt' || n.skill==='artifact';
        const side=featured && onHero && focus?(focus.x>=n.x?-38:38):((n.id%3)-1)*15;
        const offset=onHero?30:king?(n.enemyId===lead.id?143:80):beast && n.enemyId!==lead.id?74:mountain?120+focus.lift:n.type==='heal'?30:wolf?78:bear?112:guardian?101:30;
        ctx.globalAlpha=clamp((.78-age)*4,0,1);
        label((n.type==='heal'?'+':n.type==='hurt'?'−':'')+Math.ceil(n.amount)+(n.critical?'!':''),
          Math.round(n.x+side),Math.round(n.y-offset-age*51),
          n.type==='hurt'?'#ff947a':n.type==='heal'?'#a7ff9e':n.critical?'#ffce55':'#fffde4',(n.critical?15:10)*legibility);
      }
    }finally{ctx.restore();}
    if(victory || finalFrame) return;
    if(opening) kingOpening(ctx,guardianArt.intro,remaining,reduced,floor);
    const {stun,root,armorBreak}=state.status;
    const control=stun?'Choáng':root?'Trói chân':armorBreak?'Phá giáp':'';
    panel.battle({floor,weekly,opening,enemies:state.enemies,attacks:state.attacks,remaining:Math.max(0,limit-state.elapsed),
      warning:until>state.elapsed?warning:control});
  }
  function finishHud(){
    const state=duel.state();
    events(state);
    combat.updateHUD();
    panel.battle({floor,weekly,enemies:state.enemies,attacks:[],remaining:Math.max(0,limit-state.elapsed),finished:true});
  }
  function beginVictory(){
    blur();
    combat.setSkillAim(undefined);
    victory={last:performance.now(),age:0,fall:0,lift:previousGuardian?.[0]?.lift??0};
    finishHud();
  }
  function playVictory(now,skipPaint){
    const dt=clamp((now-victory.last)/1000,0,.1);
    victory.last=now;
    victory.age+=dt;
    duel.advanceVictory(dt);
    // Give a finishing artifact strike time to land before the guardian fades.
    // Passive buffs do not postpone the collapse.
    if(!featured || victory.fall || (victory.age>=.12 && !combat.hasAttackAnimation() &&
        !hero.ngBurst && artifactAge(victory.age)>=.68)) {
      victory.fall=clamp(victory.fall+dt/(featured?fallSeconds:.56),0,1);
    }
    if(victory.fall>=1 && victory.done) return victory.done();
    if(skipPaint) return false;
    draw(now/1000,victory.fall);
  }
  function frame(now,resumed=false,minPaintMs=0,skipPaint=false){
    if(ended) return false;
    if(finalFrame){
      // Resizing the canvas clears its bitmap, including behind the result.
      const {width,height}=ctx.canvas;
      if(width!==finalFrame.width || height!==finalFrame.height){
        Object.assign(finalFrame,{width,height});
        draw(finalFrame.time,victory?1:0);
      }
      return false;
    }
    if(victory) return playVictory(now,skipPaint);
    const dt=Math.max(0,(now-(last??now))/1000);
    last=now;
    if(!send && dt>=limit-duel.elapsed()+duel.introLeft()) return onFinish(false,towerTimeLimit,'Đã hết 180 giây.');
    combat.sampleRenderFrame(dt*1000);
    duel.advance(send?Math.min(.1,dt):dt);
    const state=duel.state();
    if(duel.introLeft()) audio.opening();
    else events(state);
    if(!send && (state.won || !hero.hp || state.elapsed>=limit)){
      return onFinish(state.won,Math.max(1,Math.round(state.elapsed*1000)),hero.hp?'Đã hết 180 giây.':'Bạn đã bị đánh bại.');
    }
    combat.updateHUD();
    if(skipPaint) return false;
    draw(now/1000);
  }
  function blur(){
    buttons.clearInputs();
    duel.cancelRun();
  }
  return {...buttons,world,frame,start:()=>frame(performance.now()),blur,
    accept(snapshot){
      receivedAt=performance.now()/1000;
      if(guardian) previousGuardian=duel.state().enemies;
      duel.accept(snapshot);
      // The last frame can precede the result by a database round trip.
      if(snapshot.won && featured && !victory) beginVictory();
    },
    advance:noop,advanceAmbient:noop,meditationReady:()=>false,toggleMeditation:()=>false,stopMeditation:noop,
    finish(won,done){
      function settle(){
        const {width,height}=ctx.canvas;
        finalFrame={time:performance.now()/1000,width,height};
        draw(finalFrame.time,victory?1:0);
        audio.dispose();
        blur();
        done();
      }
      if(!won) {
        finishHud();
        return settle();
      }
      if(!victory) beginVictory();
      const lotusImpact=hero.ngBurst && hero.ngCooldownUntil>performance.now();
      victory.done=settle;
      if((!featured && !lotusImpact) || reducedEffects.matches || document.hidden) {
        if(featured) {
          combat.clearSpiritEffects();
          combat.resetSkillTimers();
          hero.ngBurst=undefined;
        }
        settle();
      }
    },
    combatRecovery:combat.combatRecovery,setSkillAim:combat.setSkillAim,canAutoCombat:()=>!duel.introLeft() && !ended && !victory && !finalFrame,
    clearAutoTarget:noop,autoTarget:duel.autoTarget,goTo:duel.goTo,cancelRun:duel.cancelRun,
    pointAt:(px,py)=>({x:cx+px/density,y:cy+py/density}),pick:duel.pick,pickTrainingTarget:duel.pick,
    target:duel.target,dispose(){ended=true;audio.dispose();panel.battle(null);blur();}};
}
