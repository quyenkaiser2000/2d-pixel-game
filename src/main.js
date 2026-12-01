import { loadAtlases } from './engine/assets.js';
import { createGame } from './engine/game.js';
import { createInput } from './engine/input.js';
import { swordsmanFiles } from './characters/atlas.js';
import { defaultMap, maps } from './maps/index.js';

const view = document.querySelector('#world');
const ctx = view.getContext('2d', {alpha: false});
const switcher = document.querySelector('#map-switcher');
const loadError = document.querySelector('#load-error');
const hud = {
  status: document.querySelector('#combat-status'),
  dashButton: document.querySelector('#dash'),
  strikeButton: document.querySelector('#strike'),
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
  blur: () => game?.blur()
});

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
    const [{createMap}, atlases] = await Promise.all([
      map.load(),
      loadAtlases({...swordsmanFiles, ...map.assets})
    ]);
    if (token !== request) return;
    input.clear();
    const world = createMap(ctx, atlases);
    const nextGame = createGame(ctx, world, atlases, input, hud, reducedEffects);
    nextGame.start();
    game = nextGame;
    activeMap = id;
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

function frame(now) {
  game?.frame(now);
  requestAnimationFrame(frame);
}

window.addEventListener('hashchange', showMapFromHash);
showMapFromHash();
requestAnimationFrame(frame);
