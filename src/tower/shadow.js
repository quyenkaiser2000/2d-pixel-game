import {restorePlayer,snapshotPlayer} from '../characters/player-save.js';
import {playerCharacter} from '../characters/player.js';
import {getSkillCatalog} from '../skills/skill-catalog.js';
import {domainGrade,tuyetHocJourney} from '../skills/tuyet-hoc.js';
import {swordDomainPvpControl} from '../skills/sword-domain.js';
import {createTowerDuel} from './duel.js';
import {createShadowMind} from './shadow-mind.js';

/* Trận truyền thừa: người khiêu chiến đấu với bóng của chính mình.
   Bóng là một người chơi thứ hai đầy đủ: cùng chỉ số, trang bị, pháp bảo, linh thú và bộ chiêu, thêm Kiếm Vực của bậc đang thử.
   Trận Tâm Ma (heart) dùng cùng khung: bóng chỉ có đúng bộ chiêu của người chơi, rank là độ khôn.
   Bộ não chỉ gửi lệnh như bàn phím, nên bóng cũng tốn chân khí, chờ hồi chiêu và bị choáng như người. */
export const trialSpawns = Object.freeze({hero:[640,320],shadow:[320,320]});
export const trialIntro = 2.2;
// Tâm Ma chặn đường lên tầng nên đánh nhẹ hơn chủ nhân. Cửa sau bóng khôn hơn thì sức giảm thêm, để người đánh tay thường vẫn qua được.
export const heartForce = Object.freeze([.65,.6,.55]);
// Thời gian đi hết quãng giữa hai gói tin, dài hơn một nhịp máy chủ một chút để gói tới trễ vẫn liền bước.
const stride = .085;

const domainSkill = getSkillCatalog('kiem-tu').find(skill=>skill.id==='kiem-vuc');

// vigor: khí huyết của bóng so với chủ nhân.
export function shadowOf(player,rank,vigor=1) {
  const {player:copy} = restorePlayer(JSON.parse(JSON.stringify(snapshotPlayer(player))),undefined,{character:playerCharacter(player)});
  if (rank) (copy.journeys ??= {})[tuyetHocJourney] = {'kiem-vuc':rank};
  copy.name = player.name;
  copy.appearance = player.appearance;
  copy.skin = player.skin;
  if (vigor!==1) {
    const maxHp = Math.round(player.stats.maxHp*vigor);
    copy.stats = {...copy.stats,maxHp};
    copy.hp = maxHp;
  }
  return copy;
}

// Một phía của trận. Có đúng giao diện của createTowerBattle nên khung đấu không cần biết đối thủ là người.
function side(label,shared,force=1) {
  const status = {stun:0,root:0,armorBreak:0,slow:0};
  const view = {id:label,name:'',kind:'shadow',boss:false,hidden:false,shield:false,moving:false,lift:0,hurt:0,
    windup:0,skill:'',bound:0,radius:9,phase:1,hp:1,maxHp:1,x:0,y:0,defense:0};
  let elapsed = 0, foe;
  const battle = {
    enemies:[view],attacks:[],events:shared.events[label],status,
    face(duel,player) { foe = duel; Object.assign(view,{name:player.name,maxHp:Math.round(player.stats.maxHp),defense:player.stats.defense,spiritRoots:player.spiritRoots}); battle.sync(); },
    sync() {
      const {hero} = foe;
      view.moving = hero.x!==view.x || hero.y!==view.y;
      Object.assign(view,{x:hero.x,y:hero.y,hp:Math.min(view.maxHp,Math.ceil(hero.hp)),lift:hero.jumpHeight ?? 0,direction:hero.direction});
    },
    hit(id,amount,critical=false,cast) {
      if (battle.won || shared.over || !(amount>0)) return 0;
      const attack = cast?.basic ? {basic:true,x:view.x,y:view.y} : {cast:cast && typeof cast==='object' ? cast : undefined,x:view.x,y:view.y};
      const dealt = foe.struck(Math.max(1,Math.round(amount*force)),attack);
      if (dealt>0) {
        view.hurt = .15;
        shared.note(label,elapsed,{x:view.x,y:view.y,amount:Math.max(1,Math.round(dealt)),critical});
        battle.sync();
      }
      return dealt;
    },
    bind(id,seconds) { foe.battle.status.root = Math.max(foe.battle.status.root,Math.min(seconds,1)); },
    dodgesDomain() {
      const {dash} = foe.combat, ms = dash.age*1000;
      return dash.active && !dash.swordLunge && ms>=swordDomainPvpControl.dodgeStartMs && ms<=swordDomainPvpControl.dodgeEndMs;
    },
    stun(id,seconds) {
      if (!(seconds>0)) return;
      foe.battle.status.stun = Math.max(foe.battle.status.stun,seconds);
      foe.combat.applyStatus({stun:seconds});
    },
    slow(id,seconds,fraction) {
      Object.assign(foe.battle.status,{slow:Math.max(foe.battle.status.slow,seconds)});
      foe.battle.slowFraction = fraction;
      foe.combat.applyStatus({slow:seconds,fraction});
    },
    artifactHeal(hero,amount) { shared.note(label,elapsed,{type:'heal',x:hero.x,y:hero.y,amount,skill:'artifact'}); },
    update(dt) {
      elapsed += dt;
      for (const key of Object.keys(status)) status[key] = Math.max(0,status[key]-dt);
      view.hurt = Math.max(0,view.hurt-dt);
      const {events} = battle;
      while (events.length && elapsed-events[0].at>.5) events.shift();
      battle.sync();
    },
    snapshot:() => ({enemies:[{...view}],attacks:[],elapsed,status:{...status},slowFraction:battle.slowFraction,won:battle.won,events:battle.events.slice()}),
    get won() { return !(foe?.hero.hp>0); },
    get elapsed() { return elapsed; }
  };
  return battle;
}

function sharedNotes() {
  let serial = 0;
  const events = {hero:[],shadow:[]};
  return {events,over:false,note(label,at,{type,...detail}) {
    const id = ++serial;
    // Cùng một nhát: bên đánh thấy số trên đối thủ, bên chịu thấy số trên mình.
    events[label].push({id,at,type:type ?? 'damage',enemyId:label,...detail});
    if (!type) events[label==='hero' ? 'shadow' : 'hero'].push({id,at,type:'hurt',enemyId:label,...detail});
  }};
}

/* Bản diễn trên trình duyệt khi chơi online. Máy chủ quyết định mọi thứ;
   ở đây người chơi được dự đoán như trong tháp, còn bóng lặp lại đúng những lệnh máy chủ vừa phát. */
export function createShadowMirror(player,{rank=1,heart=false,vigor=1,now=Date.now(),send,input,ctx,atlases,hud,reducedEffects}={}) {
  const twin = shadowOf(player,heart ? 0 : rank,vigor);
  const still = label => {
    const battle = side(label,sharedNotes());
    return battle;
  };
  const heroSide = still('hero'), shadowSide = still('shadow');
  const duel = createTowerDuel(player,{floor:1,now,send,input,ctx,atlases,hud,reducedEffects,
    mirror:{battle:heroSide,spawn:trialSpawns.hero,direction:-1,intro:trialIntro}});
  const shadow = createTowerDuel(twin,{floor:1,now,send(){},ctx,atlases,reducedEffects,
    mirror:{battle:shadowSide,spawn:trialSpawns.shadow,direction:1,intro:trialIntro,bonus:heart ? [] : [domainSkill],replay:true}});
  heroSide.face(shadow,twin);
  shadowSide.face(duel,player);
  // Bị làm chậm thì trình duyệt cũng phải đi chậm, nếu không sẽ chạy vượt máy chủ.
  let slowed = 0;
  // Chiêu của bóng còn chờ diễn: trình duyệt có thể chưa thu xong thế trước, thử lại vài khung hình chứ không bỏ.
  const pending = [];
  let clock = 0, latest = 0, target, move = {x:0,y:0}, guarded = false, shadowGuarded = false;
  function accept(data) {
    const s = data.shadow, {hero} = shadow;
    if (data.status.slow>slowed+.05) duel.combat.applyStatus({slow:data.status.slow,fraction:data.slowFraction});
    slowed = data.status.slow ?? 0;
    duel.accept(data);
    if (guarded && !data.guard) duel.combat.guardBroken(duel.hero,hero);
    guarded = data.guard;
    shadow.accept({...data,enemies:[{...shadowSide.enemies[0]}],events:[],won:false,status:s.status,
      hero:{...data.hero,...s,ng:s.ng,ngBurst:s.ngBurst,artifactCast:s.artifactCast,artifactStatus:s.artifactStatus,spiritPet:undefined,dao:undefined,x:hero.x,y:hero.y}});
    target = {x:s.x,y:s.y,left:stride};
    move = s.move;
    for (const cast of s.casts) if (cast.id>latest) {
      latest = cast.id;
      pending.push({...cast,until:clock+.35});
    }
    replay();
    if (shadowGuarded && !s.guard) shadow.combat.guardBroken(hero,duel.hero);
    shadowGuarded = s.guard;
  }
  function replay() {
    const {hero} = shadow;
    while (pending.length) {
      const cast = pending[0], {x,y,direction} = hero;
      Object.assign(hero,{x:cast.x,y:cast.y,direction:cast.direction});
      const done = shadow.receive({x:move.x,y:move.y,lock:'shadow',act:cast.act,center:cast.center,charge:cast.charge});
      if (done===false) {
        Object.assign(hero,{x,y,direction});
        if (clock<cast.until) return;
      }
      pending.shift();
    }
  }
  const {advance:advanceHero} = duel;
  function advance(dt) {
    clock += dt;
    advanceHero(dt);
    if (pending.length) replay();
    const {x,y} = shadow.hero;
    shadow.receive({x:move.x,y:move.y,lock:'shadow'});
    shadow.advance(dt);
    shadowSide.sync();
    // Bản diễn chỉ cho dáng đi. Vị trí thì đi đều tới chỗ máy chủ vừa báo, không đoán trước, nên không chạy lố rồi bị kéo về.
    if (target && dt>0 && !shadow.combat.dash.active) {
      const {hero} = shadow, k = Math.hypot(target.x-x,target.y-y)>130 ? 1 : Math.min(1,dt/Math.max(dt,target.left));
      Object.assign(hero,{x:x+(target.x-x)*k,y:y+(target.y-y)*k});
      target.left -= dt;
    }
  }
  return {...duel,advance,accept,shadow,twin,grade:domainGrade(rank),heart};
}

// force: lực đánh của bóng so với chủ nhân, không ghi thì theo cửa Tâm Ma.
export function createShadowTrial(player,{rank=1,heart=false,vigor=1,now=Date.now(),accountId='guest',input,ctx,atlases,hud,reducedEffects,random=Math.random,force=heart?heartForce[rank-1]:1}={}) {
  const shared = sharedNotes();
  const heroSide = side('hero',shared), shadowSide = side('shadow',shared,force);
  const twin = shadowOf(player,heart ? 0 : rank,vigor);
  const casts = [];
  let serial = 0;
  const duel = createTowerDuel(player,{floor:1,now,accountId,input,ctx,atlases,hud,reducedEffects,
    mirror:{battle:heroSide,spawn:trialSpawns.hero,direction:-1,intro:trialIntro}});
  const shadow = createTowerDuel(twin,{floor:1,now,accountId:'bong:'+accountId,ctx,atlases,reducedEffects,
    mirror:{battle:shadowSide,spawn:trialSpawns.shadow,direction:1,intro:trialIntro,bonus:heart ? [] : [domainSkill],
      onCast(act,aim) { record(act,aim?.center); }}});
  // Lệnh của bóng, để trình duyệt của người chơi diễn lại đúng động tác.
  function record(act,center) {
    const {x,y,direction} = shadow.hero;
    casts.push({id:++serial,at:shadowSide.elapsed,act,x,y,direction,center:center && {x:center.x,y:center.y},charge:shadow.chargeAge()});
  }
  duel.battle = heroSide;
  shadow.battle = shadowSide;
  heroSide.face(shadow,twin);
  shadowSide.face(duel,player);
  const mind = createShadowMind(shadow,duel,{rank,random,record});

  const {advance:advanceHero,snapshot:heroSnapshot} = duel;
  const step = 1/60;
  function advance(dt) {
    while (dt>1e-9) {
      const slice = Math.min(step,dt);
      dt -= slice;
      advanceHero(slice);
      if (duel.introLeft()<=0 && !heroSide.won && duel.hero.hp>0) mind.think(slice);
      shadow.advance(slice);
      heroSide.sync();
      while (casts.length && shadowSide.elapsed-casts[0].at>.6) casts.shift();
    }
  }
  function snapshot() {
    // ng, ngBurst: Ngũ Hành của bóng, để người chơi thấy vòng nổ sắp choáng mình.
    const {x,y,direction,hp,qi,stamina,ng,ngBurst,artifactCast,artifactStatus} = shadow.snapshot().hero;
    return {...heroSnapshot(),guard:duel.guarding(),shadow:{x,y,direction,hp,qi,stamina,ng,ngBurst,artifactCast,artifactStatus,move:mind.move(),guard:shadow.guarding(),status:{...shadowSide.status},casts:casts.slice()}};
  }
  return {...duel,advance,snapshot,shadow,twin,mind,grade:domainGrade(rank),heart};
}
