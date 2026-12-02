import { loadAtlases } from './engine/assets.js';
import { createGame } from './engine/game.js';
import { createInput } from './engine/input.js';
import { renderScale, viewWidth, viewHeight } from './engine/pixels.js';
import { swordsmanFiles } from './characters/atlas.js';
import { defaultMap, maps } from './maps/index.js';
import { bindFeatureDialog } from './ui/feature-dialog.js';
import { bindCultivationHud, bindMeter, bindTargetHud, setText } from './ui/hud.js';
import { createMinimap } from './ui/minimap.js';

const view = document.querySelector('#world');
const ctx = view.getContext('2d', {alpha: false});
const standardWidth = view.width;
const portrait = matchMedia('(orientation: portrait)');
const reducedEffects = matchMedia('(prefers-reduced-motion: reduce)');
const switcher = document.querySelector('#map-list');
const loadError = document.querySelector('#load-error');
const encounterPanel = document.querySelector('#encounter');
const targetButton = document.querySelector('#target-button');
const retryEncounter = document.querySelector('#retry-encounter');
const showTarget = bindTargetHud(encounterPanel, targetButton, document.querySelector('#encounter-notice'));
const playerPanel = document.querySelector('#player-panel');
const mapName = document.querySelector('#hud-map-name');
const status = document.querySelector('#combat-status');
const mapHud = document.querySelector('#hud-navigator');
const minimapButton = document.querySelector('#minimap-button');
const minimapTitle = document.querySelector('#minimap-title');
const mapDialog = document.querySelector('#map-dialog');
const mapZone = document.querySelector('#map-zone-title');
const featureDialog = document.querySelector('#feature-dialog');
const shortcuts = document.querySelector('#hud-shortcuts');
const minimap = createMinimap(document.querySelector('#minimap-view'), document.querySelector('#map-overview'));
const showFeature = bindFeatureDialog(featureDialog);
const isDialogOpen = () => mapDialog.open || featureDialog.open;

const locationBox = mapName.closest('.hud-location');
let quietTimer;
function wakeLocation() {
  locationBox?.classList.remove('is-quiet');
  clearTimeout(quietTimer);
  quietTimer = setTimeout(() => {
    if (status.hidden) locationBox?.classList.add('is-quiet');
  }, 4000);
}

function showStatus(message) {
  if (status.textContent !== message) status.textContent = message;
  const hidden = message === mapName.textContent;
  if (status.hidden !== hidden) {
    status.hidden = hidden;
    wakeLocation();
  }
}

function bindHeroMeter(id) {
  return bindMeter(document.querySelector('#' + id), document.querySelector('#' + id + '-value'));
}

const heroName = document.querySelector('#hero-name');
const heroPath = document.querySelector('#hero-path');
const heroRealm = document.querySelector('#hero-realm');
const heroPower = document.querySelector('#hero-power');
const showHeroHealth = bindHeroMeter('hero-health');
const showHeroQi = bindHeroMeter('hero-qi');
const showHeroStamina = bindHeroMeter('hero-stamina');
const showCultivation = bindCultivationHud(document.querySelector('#hud-cultivation'), reducedEffects);
let liveHero;
let liveCombatPower;

function showHero(hero, combatPower) {
  liveHero = hero;
  liveCombatPower = combatPower;
  setText(heroName, hero.name);
  setText(heroPath, hero.cultivationPath);
  setText(heroRealm, hero.realm);
  setText(heroPower, String(combatPower));
  showHeroHealth(hero.hp, hero.maxHp);
  showHeroQi(hero.qi, hero.maxQi);
  showHeroStamina(Math.floor(hero.stamina), hero.maxStamina);
  showCultivation(hero.cultivation);
  minimap.draw(hero, false);
}

const hud = {
  showStatus,
  showHero,
  showTarget,
  dashButton: document.querySelector('#dash'),
  dashCountdown: document.querySelector('#dash-countdown'),
  strikeButton: document.querySelector('#strike'),
  comboCount: document.querySelector('#combo-count'),
  journey: document.querySelector('#journey'),
  journeyZone: document.querySelector('#journey-zone'),
  journeyObjective: document.querySelector('#journey-objective'),
  journeySpeech: document.querySelector('#journey-speech'),
  interactButton: document.querySelector('#interact'),
  interactLabel: document.querySelector('#interact-label'),
  pad: document.querySelectorAll('[data-key]')
};
let game;
let activeMap;
let pendingMap;
let request = 0;
let detailLimit = 2560;
let slowFrames = 0;

function setResolution(id) {
  const {clientWidth, clientHeight} = view;
  if (!clientWidth || !clientHeight) return;
  const aspect = portrait.matches ? viewWidth / viewHeight : clientWidth / clientHeight;
  // Keep the logical view within the width of Võ Quán Khê Trúc, the smallest map.
  const worldWidth = Math.min(1280, viewHeight * aspect);
  let scale = renderScale;
  if (maps.get(id)?.highRes) {
    const cssWidth = Math.min(clientWidth, clientHeight * aspect);
    const preferredWidth = Math.round(cssWidth * window.devicePixelRatio / 16) * 16;
    const minimumWidth = Math.min(standardWidth, Math.round(worldWidth * renderScale));
    scale = Math.max(minimumWidth, Math.min(detailLimit, preferredWidth)) / worldWidth;
  }
  const width = Math.round(worldWidth * scale);
  const height = Math.max(1, Math.round(worldWidth / aspect * scale));
  if (view.width !== width || view.height !== height) {
    view.width = width;
    view.height = height;
  }
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'low';
}

function resizeMap() {
  setResolution(activeMap);
}

const input = createInput(view, hud, {
  isBlocked: isDialogOpen,
  attack: () => { if (!pendingMap) game?.attack(); },
  dash: () => { if (!pendingMap) game?.dash(); },
  target: () => { if (!pendingMap) game?.target?.(); },
  interact: () => { if (!pendingMap) game?.interact?.(); },
  blur: () => game?.blur()
});
function openDialog(dialog) {
  input.clear();
  game?.blur();
  dialog.showModal();
}

minimapButton.addEventListener('click', () => {
  setText(mapZone, maps.get(activeMap)?.name ?? 'Chọn khu vực chơi');
  openDialog(mapDialog);
  if (liveHero) minimap.draw(liveHero, true);
});
for (const button of shortcuts.querySelectorAll('[data-hud-page]')) {
  button.addEventListener('click', () => {
    if (!liveHero) return;
    showFeature(button.dataset.hudPage, liveHero, liveCombatPower);
    openDialog(featureDialog);
  });
}
for (const dialog of [mapDialog, featureDialog]) {
  dialog.querySelector('.hud-dialog-close').addEventListener('click', () => dialog.close());
}
targetButton.addEventListener('click', () => {
  if (!pendingMap) game?.target?.();
  targetButton.blur();
});
retryEncounter.addEventListener('click', () => {
  if (!pendingMap) game?.retry?.();
  retryEncounter.blur();
});
hud.interactButton.addEventListener('click', () => {
  if (!pendingMap) game?.interact?.();
  hud.interactButton.blur();
});

for (const [id, info] of maps) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.map = id;
  button.textContent = info.name;
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('click', () => {
    mapDialog.close();
    showMap(id);
    if (location.hash !== '#' + id) {
      try {
        history.pushState(null, '', '#' + id);
      } catch (error) {
        // An embedded preview can restrict history updates while the game is still playable.
        if (error.name !== 'SecurityError') throw error;
      }
    }
    // Return keyboard shortcuts to the game after making a selection.
    if (document.activeElement === button) button.blur();
  });
  switcher.append(button);
}

async function showMap(id) {
  if (id === pendingMap || (id === activeMap && !pendingMap && loadError.hidden)) return;
  const token = ++request;
  const map = maps.get(id);
  pendingMap = id;
  loadError.hidden = true;
  view.setAttribute('aria-busy', 'true');
  if (!game) showStatus('Đang tải bản đồ…');

  try {
    const [module, atlases] = await Promise.all([
      map.load(),
      loadAtlases({...swordsmanFiles, ...map.assets})
    ]);
    if (token !== request) return;
    input.clear();
    if (map.highRes && activeMap !== id) {
      detailLimit = 2560;
      slowFrames = 0;
    }
    setResolution(id);
    const nextGame = module.createSession
      ? module.createSession(ctx, atlases, input, hud, reducedEffects)
      : createGame(ctx, module.createMap(ctx, atlases), atlases, input, hud, reducedEffects);
    try {
      showTarget(null);
      nextGame.start();
      minimap.setWorld(nextGame.world);
      if (liveHero) minimap.draw(liveHero, false);
    } catch (error) {
      nextGame.dispose?.();
      throw error;
    }
    game?.dispose?.();
    game = nextGame;
    activeMap = id;
    view.classList.toggle('pixelated-map', Boolean(map.highRes));
    mapName.textContent = map.name;
    wakeLocation();
    setText(minimapTitle, map.name);
    showStatus(status.textContent);
    playerPanel.hidden = false;
    mapHud.hidden = false;
    shortcuts.hidden = false;
    targetButton.hidden = !nextGame.target;
    hud.journey.hidden = !nextGame.interact;
    if (!nextGame.interact) hud.interactButton.hidden = true;
    view.setAttribute('aria-label', map.name + '. Dùng WASD hoặc phím mũi tên để di chuyển.');
    for (const button of switcher.children) {
      button.setAttribute('aria-pressed', String(button.dataset.map === id));
    }
  } catch (error) {
    if (token !== request) return;
    console.error(error);
    if (game) setResolution(activeMap);
    mapHud.hidden = false;
    if (!activeMap) setText(minimapTitle, 'Bản đồ');
    loadError.textContent = 'Không tải được bản đồ. Mở Bản đồ để thử lại.';
    loadError.hidden = false;
    if (!game) showStatus('Lỗi tải bản đồ');
  } finally {
    if (token === request) {
      pendingMap = undefined;
      view.removeAttribute('aria-busy');
    }
  }
}

function showMapFromHash() {
  const id = location.hash.slice(1);
  showMap(maps.has(id) ? id : defaultMap);
}

let lastAnimationFrame = performance.now();
function tick(now) {
  if (isDialogOpen()) return;
  try {
    game?.frame(now);
  } catch (error) {
    console.error(error);
    game?.dispose?.();
    game = undefined;
    loadError.textContent = 'Trò chơi gặp lỗi. Mở Bản đồ để tải lại.';
    loadError.hidden = false;
  }
}

function frame(now) {
  const elapsed=now-lastAnimationFrame;
  if (maps.get(activeMap)?.highRes && !pendingMap && !isDialogOpen() && view.width>standardWidth) {
    // Keep a single slow tile or a backgrounded tab from lowering the resolution.
    if (elapsed>26 && elapsed<90) slowFrames++;
    else slowFrames=Math.max(0,slowFrames-1);
    if (slowFrames>=9) {
      detailLimit=Math.max(standardWidth,view.width-320);
      slowFrames=0;
      setResolution(activeMap);
    }
  }
  lastAnimationFrame=now;
  tick(now);
  requestAnimationFrame(frame);
}

window.addEventListener('hashchange', showMapFromHash);
window.addEventListener('popstate', showMapFromHash);
resizeMap();
if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resizeMap).observe(view);
window.addEventListener('resize', resizeMap);
showMapFromHash();
requestAnimationFrame(frame);
setInterval(() => {
  const now = performance.now();
  if (now-lastAnimationFrame >= 100) tick(now);
}, 33);
