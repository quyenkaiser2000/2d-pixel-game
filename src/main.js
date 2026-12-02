import { loadAtlases } from './engine/assets.js';
import { createGame } from './engine/game.js';
import { createInput } from './engine/input.js';
import { viewWidth, viewHeight } from './engine/pixels.js';
import { swordsmanFiles } from './characters/atlas.js';
import { defaultMap, maps } from './maps/index.js';

const view = document.querySelector('#world');
const ctx = view.getContext('2d', {alpha: false});
const standardWidth = view.width;
const switcher = document.querySelector('#map-switcher');
const loadError = document.querySelector('#load-error');
const encounterPanel = document.querySelector('#encounter');
const hud = {
  status: document.querySelector('#combat-status'),
  dashButton: document.querySelector('#dash'),
  strikeButton: document.querySelector('#strike'),
  heroHealth: document.querySelector('#hero-health'),
  wolfHealth: document.querySelector('#wolf-health'),
  encounterStatus: document.querySelector('#encounter-status'),
  retryEncounter: document.querySelector('#retry-encounter'),
  targetButton: document.querySelector('#target-button'),
  journey: document.querySelector('#journey'),
  journeyZone: document.querySelector('#journey-zone'),
  journeyObjective: document.querySelector('#journey-objective'),
  journeySpeech: document.querySelector('#journey-speech'),
  interactButton: document.querySelector('#interact'),
  pad: document.querySelectorAll('[data-key]')
};
const reducedEffects = matchMedia('(prefers-reduced-motion: reduce)');
let game;
let activeMap;
let pendingMap;
let request = 0;
let detailLimit = 2560;
let slowFrames = 0;

function setResolution(id) {
  const scale = Math.min(view.clientWidth / viewWidth,view.clientHeight / viewHeight);
  const pixels = viewWidth * scale * window.devicePixelRatio;
  const width = maps.get(id)?.highRes ? Math.max(1280,Math.min(detailLimit,Math.round(pixels / 16) * 16)) : standardWidth;
  if (view.width !== width) {
    view.width = width;
    view.height = width * viewHeight / viewWidth;
  }
  ctx.setTransform(view.width / viewWidth,0,0,view.height / viewHeight,0,0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'low';
}

function resizeMap() {
  if (maps.get(activeMap)?.highRes) setResolution(activeMap);
}

if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resizeMap).observe(view);
window.addEventListener('resize',resizeMap);

const input = createInput(view, hud, {
  attack: () => { if (!pendingMap) game?.attack(); },
  dash: () => { if (!pendingMap) game?.dash(); },
  target: () => { if (!pendingMap) game?.target?.(); },
  interact: () => { if (!pendingMap) game?.interact?.(); },
  blur: () => game?.blur()
});
hud.targetButton.addEventListener('click', () => {
  if (!pendingMap) game?.target?.();
  hud.targetButton.blur();
});
hud.retryEncounter.addEventListener('click', () => { if (!pendingMap) game?.retry?.(); });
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
  if (!game) hud.status.textContent = 'Đang tải bản đồ…';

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
      nextGame.start();
    } catch (error) {
      nextGame.dispose?.();
      throw error;
    }
    game?.dispose?.();
    game = nextGame;
    activeMap = id;
    view.classList.toggle('pixelated-map',Boolean(map.highRes));
    encounterPanel.hidden = !nextGame.target;
    hud.targetButton.hidden = !nextGame.target;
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
    loadError.textContent = 'Không tải được bản đồ. Bấm tên bản đồ để thử lại.';
    loadError.hidden = false;
    if (!game) hud.status.textContent = 'Lỗi tải bản đồ';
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
  try {
    game?.frame(now);
  } catch (error) {
    console.error(error);
    game?.dispose?.();
    game = undefined;
    loadError.textContent = 'Trò chơi gặp lỗi. Bấm tên bản đồ để tải lại.';
    loadError.hidden = false;
  }
}

function frame(now) {
  const elapsed=now-lastAnimationFrame;
  if (maps.get(activeMap)?.highRes && !pendingMap && view.width>standardWidth) {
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
showMapFromHash();
requestAnimationFrame(frame);
setInterval(() => {
  const now = performance.now();
  if (now-lastAnimationFrame >= 100) tick(now);
}, 33);
