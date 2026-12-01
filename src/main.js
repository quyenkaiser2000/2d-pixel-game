import { loadAtlases } from './engine/assets.js';
import { createGame } from './engine/game.js';
import { createInput } from './engine/input.js';
import { swordsmanFiles } from './characters/atlas.js';
import { defaultMap, maps } from './maps/index.js';

const view = document.querySelector('#world');
const ctx = view.getContext('2d', {alpha: false});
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
  pad: document.querySelectorAll('[data-key]')
};
const reducedEffects = matchMedia('(prefers-reduced-motion: reduce)');
let game;
let activeMap;
let pendingMap;
let request = 0;

const input = createInput(view, hud, {
  attack: () => { if (!pendingMap) game?.attack(); },
  dash: () => { if (!pendingMap) game?.dash(); },
  target: () => { if (!pendingMap) game?.target?.(); },
  blur: () => game?.blur()
});
hud.targetButton.addEventListener('click', () => {
  if (!pendingMap) game?.target?.();
  hud.targetButton.blur();
});
hud.retryEncounter.addEventListener('click', () => { if (!pendingMap) game?.retry?.(); });

for (const [id, info] of maps) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.map = id;
  button.textContent = info.name;
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('click', () => {
    if (location.hash !== '#' + id) location.hash = id;
    else showMap(id);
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
    const nextGame = module.createSession
      ? module.createSession(ctx, atlases, input, hud, reducedEffects)
      : createGame(ctx, module.createMap(ctx, atlases), atlases, input, hud, reducedEffects);
    ctx.setTransform(view.width/640, 0, 0, view.height/360, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'low';
    nextGame.start();
    game = nextGame;
    activeMap = id;
    encounterPanel.hidden = !nextGame.target;
    hud.targetButton.hidden = !nextGame.target;
    view.setAttribute('aria-label', map.name + '. Dùng WASD hoặc phím mũi tên để di chuyển.');
    for (const button of switcher.children) {
      button.setAttribute('aria-pressed', String(button.dataset.map === id));
    }
  } catch (error) {
    if (token !== request) return;
    console.error(error);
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
    game = undefined;
    loadError.textContent = 'Trò chơi gặp lỗi. Bấm tên bản đồ để tải lại.';
    loadError.hidden = false;
  }
}

function frame() {
  lastAnimationFrame = performance.now();
  tick(lastAnimationFrame);
  requestAnimationFrame(frame);
}

window.addEventListener('hashchange', showMapFromHash);
showMapFromHash();
requestAnimationFrame(frame);
setInterval(() => {
  const now = performance.now();
  if (now-lastAnimationFrame >= 100) tick(now);
}, 33);
