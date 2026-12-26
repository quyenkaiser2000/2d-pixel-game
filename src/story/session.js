import {graphics} from '../engine/graphics.js';
import {gameFont} from '../engine/game-font.js';
import {loadAtlases} from '../engine/assets.js';
import {centeredView} from '../engine/player-camera.js';
import {clamp, ellipse} from '../engine/pixels.js';
import {createSwordsmanRenderer} from '../characters/render-swordsman.js';
import {drawNameplate} from '../characters/nameplate.js';
import {drawArtifactSkill} from '../effects/artifact-skill-fx.js';
import {drawConvergence} from '../effects/five-elements-fx.js';
import {drawWade} from './lake-ground.js';
import {metEncounter} from '../quests/encounters.js';
import {createStoryDuel, storyFailure, storyScenes} from './scenes.js';
import {createVineView} from './vine-view.js';
import {createWolfView} from './wolf-view.js';
import {createMoonView, createSerpentView} from './lord-view.js';
import {createCaveView, createMagmaView, createStormView} from './foundation-view.js';
import {createEscortView, createWindView} from './beast-view.js';

const noop = () => {};
const project = (x, y, z = 0) => [Math.round(x), Math.round(y - z)];
const asset = path => new URL(`../../assets/${path}.webp`, import.meta.url).href;
const packetSeconds = .066;
const boss = name => asset('story/thanh-dang/' + name);
const wolf = name => asset('story/tuyet-lang-vuong/' + name);
const beast = name => new URL(`../../assets/npcs/regional-hunts/${name}.png`, import.meta.url).href;
const beasts = (...names) => Object.fromEntries(names.map(name => [name, beast(name)]));
const lords = (...names) => Object.fromEntries(names.map(name => [name, asset('story/' + name)]));
const files = {
  vine:{storyProps:asset('story/props'), stage:asset('story/bai-re'), macTam:asset('story/mac-tam'),
    grove:asset('maps/van-moc/moc-tam'),
    dung:boss('dung'), di:boss('di'), troi:boss('troi'), quat:boss('quat'), nga:boss('nga')},
  wolf:{ravine:wolf('ravine'), storyProps:asset('story/props'), side:wolf('guardian'), turns:wolf('directions'), stride:wolf('stride'), idle:wolf('idle'), attacks:wolf('attacks'), pack:wolf('pack')},
  escort:{macTam:asset('story/mac-tam'), ...beasts('thuy-tuc-oa', 'vu-lan-ngu', 'thanh-dang-trung', 'trung-chua')},
  wind:{gate:asset('maps/tong-mon/cong-tran-uyen'), ...beasts('han-linh', 'bang-linh', 'han-linh-tuong')},
  ledger:{pine:asset('maps/tong-mon/thanh-tam-co-tung'), tower:asset('maps/tong-mon/tang-van-cac')},
  dyke:{swordsman:asset('story/ta-hanh')},
  serpent:lords('xa-quan', 'thuy-am-xa'), moon:{...lords('tran-linh'), peaks:asset('maps/tong-mon/dai-son-thien-mon')},
  cave:{...lords('kiem-y', 'cave-relics'), reliefs:asset('characters/thanh-van/fight-288')}, magma:lords('caldera', 'hoa-quy-mai',
    ...[0,1,2,3,4].flatMap(i => ['hoa-quy-di-' + i, 'hoa-quy-danh-' + i])), storm:lords('hac-giao')
};
const views = {vine:createVineView, wolf:createWolfView, escort:createEscortView, wind:createWindView, serpent:createSerpentView, moon:createMoonView,
  cave:createCaveView, magma:createMagmaView, storm:createStormView};

export const loadStoryArt = scene => loadAtlases(files[storyScenes[scene].art]);

// Giữa hai gói tin: đòn tiếp tục chạy và boss bước đều, không giật theo nhịp máy chủ.
function between(state, seconds, previous) {
  const dt = clamp(seconds, 0, .1), t = Math.min(1, dt / packetSeconds);
  const walked = state.ward?.moving && previous?.ward;
  return {...state, elapsed:state.elapsed + dt,
    ...(walked && {ward:{...state.ward, x:walked.x + (state.ward.x - walked.x) * t, y:walked.y + (state.ward.y - walked.y) * t}}),
    attacks:state.attacks.map(attack => ({...attack, age:attack.age + dt})),
    enemies:state.enemies.map(enemy => {
      const before = enemy.moving ? previous?.enemies.find(entry => entry.id === enemy.id) : undefined;
      return before ? {...enemy, x:before.x + (enemy.x - before.x) * t, y:before.y + (enemy.y - before.y) * t} : enemy;
    })};
}

/* Phiên của một cơ duyên: giữ nhân vật, số sát thương, lời thoại, nút tương tác và lúc kết thúc.
   Phần vẽ riêng của từng cảnh nằm ở view. */
export function createStorySession(player, options) {
  const {ctx, atlases, reducedEffects, audio, panel, hud, scene, art, send, onFinish} = options;
  const spec = storyScenes[scene];
  const duel = createStoryDuel(player, options);
  const {hero, combat, effects, buttons, limit} = duel;
  const actor = createSwordsmanRenderer(ctx, atlases, hero, combat, effects);
  const known = metEncounter(player, spec.flag ?? spec.need);
  const view = views[spec.art](ctx, {art, storyProps:art.storyProps, known}, spec);
  const {left, top, width:wide, height:tall} = view.bounds;
  const {journeySpeech, interactButton, interactLabel} = hud;
  const numbers = [];
  let last, ended = false, finalFrame, ending, cx = 0, cy = 0, density = 1, latest = 0, receivedAt = 0, previous, captionLeft = 0;

  function say(text, seconds) {
    journeySpeech.textContent = text;
    journeySpeech.hidden = !text;
    captionLeft = seconds;
  }
  function events(state) {
    audio.update(state);
    for (const event of state.events) {
      if (event.id <= latest) continue;
      latest = event.id;
      if (event.type === 'say') say(`${event.speaker}: ${event.text}`, 3 + event.text.length / 18);
      if (graphics.damageText && ['damage', 'hurt', 'heal'].includes(event.type)) numbers.push(event);
      view.note(event, state);
    }
    while (numbers.length && state.elapsed - numbers[0].at > .8) numbers.shift();
  }
  function label(text, x, y, color, size = 8) {
    ctx.textAlign = 'center';
    ctx.font = gameFont(size);
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#102027';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  function drawHero(time, still) {
    const wading = !view.dry(hero.x, hero.y) && !(hero.jumpHeight > 5);
    drawConvergence(ctx, hero, project, time, still, noop);
    actor.drawHero();
    if (wading) drawWade(ctx, hero.x, hero.y, 11, time, still);
  }
  function draw(time) {
    const still = reducedEffects.matches, intro = duel.introLeft(), finished = Boolean(ending || finalFrame);
    let state = duel.state();
    if (send && !finished) state = view.between ? view.between(state, time - receivedAt, previous?.enemies) : between(state, time - receivedAt, previous);
    if (ending) state = {...state, elapsed:state.elapsed + ending.age};
    const {width, height} = ctx.canvas;
    density = Math.max(width / 1160, height / 780, Math.min(width / 1120, height / 449));
    // Keep the north landmark in sight at spawn, with room below the hero
    // for attack tells. Follow normally on the long escort route.
    const focus = spec.art === 'escort' ? 0 : clamp((hero.y-295)*.86,-height/density*.24,height/density*.31);
    const lead = typeof view.lead === 'function' ? view.lead(state, hero, height / density, still) : view.lead ?? focus;
    ({cx, cy} = centeredView({...hero, y:hero.y - lead}, width / density, height / density, left + wide, top + tall, density, top, left));
    ctx.save();
    try {
      ctx.setTransform(density, 0, 0, density, -cx * density, -cy * density);
      view.drawGround(state, time, still, finished);
      ctx.imageSmoothingEnabled = false;
      combat.drawSwordGround(ctx, project);
      const focus = !finished && intro <= 0 && state.enemies.find(enemy => enemy.id === duel.focus()?.id && enemy.hp > 0);
      if (focus) {
        const radius = view.markRadius(focus);
        ctx.beginPath();
        ctx.ellipse(focus.x, focus.y, radius, radius * .3, 0, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffd57c';
        ctx.lineWidth = 1;
        ctx.stroke();
        ellipse(ctx, '#fff5ab', focus.x, focus.y + radius * .3, 3, 2);
      }
      const cast = !finalFrame && hero.artifactCast, castAge = cast ? state.elapsed - cast.at : 9;
      const casting = castAge >= 0 && castAge < 1.6;
      if (casting) drawArtifactSkill(ctx, {...cast, x:hero.x, y:hero.y, age:castAge}, still, 'ground');
      actor.drawDashGhosts();
      actor.drawAfterimages();
      const items = view.items(state, time, still, {intro, ending:ending?.age, hero});
      items.push({y:hero.y, draw:() => drawHero(time, still)});
      for (const item of items.sort((a, b) => a.y - b.y)) {
        ctx.imageSmoothingEnabled = false;
        item.draw();
      }
      ctx.imageSmoothingEnabled = false;
      if (casting) drawArtifactSkill(ctx, {...cast, x:hero.x, y:hero.y, age:castAge}, still, 'air');
      effects.drawCombatMotes();
      effects.drawPowder();
      if (intro <= 0 && !finished) view.drawAbove(state, label, still);
      view.weather?.(time, still);
      const lift = combat.spiritCasterPose()?.nameplateLift ?? hero.jumpHeight ?? 0;
      drawNameplate(ctx, {name:player.name, skin:player.skin, hp:hero.hp, maxHp:player.stats.maxHp}, hero.x, hero.y - lift,
        {local:true, showHealth:true, now:time, reducedEffects:still});
      for (const n of numbers) {
        const t = state.elapsed - n.at, mine = n.type === 'hurt' || n.type === 'heal';
        ctx.globalAlpha = clamp((.8 - t) * 4, 0, 1);
        label((n.type === 'heal' ? '+' : mine ? '−' : '') + Math.ceil(n.amount) + (n.critical ? '!' : ''), Math.round(n.x + (n.id % 3 - 1) * 15),
          Math.round(n.y - (mine ? 34 : view.numberLift(n)) - t * 50), n.type === 'hurt' ? '#ff947a' : n.type === 'heal' ? '#a7ff9e' : n.critical ? '#ffce55' : '#fffde4', n.critical ? 14 : 10);
      }
      ctx.globalAlpha = 1;
    } finally { ctx.restore(); }
    if (!finished) {
      view.overlay?.(width, height, state);
      report(state, intro);
    }
  }
  function report(state, intro = 0, finished = false) {
    const {stun, root} = state.status;
    panel.battle({floor:1, label:view.waveLabel?.(state) ?? spec.label, title:spec.title, headline:view.waveLabel ? state.wave.name || spec.label : undefined, leaveNote:spec.texts.leaveNote,
      enemies:view.meters?.(state) ?? state.enemies.map(enemy => ({...enemy, kind:'story'})), attacks:[], remaining:Math.max(0, limit - state.elapsed), finished,
      warning:intro > 0 ? '' : view.warning(state) || (stun ? 'Choáng' : root ? 'Trói chân' : '')});
  }
  // Nút tương tác chỉ hiện khi đứng đúng chỗ làm được việc.
  function prompt() {
    const action = !ending && !finalFrame && duel.introLeft() <= 0 && hero.hp > 0 ? view.prompt(duel.state(), hero) : undefined;
    if (interactButton.hidden === Boolean(action)) interactButton.hidden = !action;
    if (action && interactLabel.textContent !== action.label) interactLabel.textContent = action.label;
    interactButton.toggleAttribute('data-busy', Boolean(action?.busy));
  }

  function frame(now, resumed = false, minPaintMs = 0, skipPaint = false) {
    if (ended) return false;
    if (finalFrame) {
      // Đổi cỡ khung là mất ảnh, nên vẽ lại cảnh cuối phía sau bảng kết quả.
      const {width, height} = ctx.canvas;
      if (width !== finalFrame.width || height !== finalFrame.height) {
        Object.assign(finalFrame, {width, height});
        draw(finalFrame.time);
      }
      return false;
    }
    const dt = Math.max(0, (now - (last ?? now)) / 1000);
    last = now;
    if (captionLeft > 0 && (captionLeft -= dt) <= 0) say('', 0);
    if (ending) {
      const step = Math.min(dt, .1);
      ending.age += step;
      duel.advanceVictory(step);
      if (ending.age >= spec.ending && ending.done) return ending.done();
      if (!skipPaint) draw(now / 1000);
      return;
    }
    combat.sampleRenderFrame(dt * 1000);
    duel.advance(Math.min(send ? .1 : .25, dt));
    const state = duel.state();
    events(state);
    if (!send && (state.won || state.lost || !hero.hp || state.elapsed >= limit)) {
      return onFinish(state.won, Math.max(1, Math.round(state.elapsed * 1000)), storyFailure(spec, hero, state));
    }
    combat.updateHUD();
    prompt();
    if (skipPaint) return false;
    draw(now / 1000);
  }
  function blur() {
    buttons.clearInputs();
    duel.cancelRun();
  }
  function win() {
    if (ending) return;
    const state = duel.state();
    events(state);
    blur();
    combat.setSkillAim(undefined);
    combat.updateHUD();
    ending = {age:0};
    prompt();
    report(state, 0, true);
    if (spec.farewell && !known) say(spec.farewell, 9);
  }
  return {...buttons, world:duel.world, frame, start:() => frame(performance.now()), blur,
    accept(snapshot) {
      receivedAt = performance.now() / 1000;
      previous = duel.state();
      duel.accept(snapshot);
      if (snapshot.won) win();
    },
    advance:noop, advanceAmbient:noop, meditationReady:() => false, toggleMeditation:() => false, stopMeditation:noop,
    finish(won, done) {
      function settle() {
        const {width, height} = ctx.canvas;
        finalFrame = {time:performance.now() / 1000, width, height};
        say('', 0);
        prompt();
        draw(finalFrame.time);
        audio.dispose();
        blur();
        done();
      }
      if (!won) {
        report(duel.state(), 0, true);
        return settle();
      }
      win();
      ending.done = settle;
      if (reducedEffects.matches || document.hidden) {
        ending.age = spec.ending;
        settle();
      }
    },
    combatRecovery:combat.combatRecovery, setSkillAim:combat.setSkillAim, canAutoCombat:() => false,
    clearAutoTarget:noop, autoTarget:duel.autoTarget, goTo:duel.goTo, cancelRun:duel.cancelRun,
    pointAt:(px, py) => ({x:cx + px / density, y:cy + py / density}), pick:duel.pick, pickTrainingTarget:duel.pick, target:duel.target,
    dispose() {
      if (ended) return;
      ended = true;
      say('', 0);
      interactButton.hidden = true;
      interactButton.removeAttribute('data-busy');
      audio.dispose();
      panel.battle(null);
      blur();
    }};
}
