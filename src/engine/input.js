const movementDirection = {
  KeyD:1, ArrowRight:1, KeyA:-1, ArrowLeft:-1,
  KeyS:2, ArrowDown:2, KeyW:-2, ArrowUp:-2
};

export function createInput(view, {dashButton, strikeButton, pad}, actions) {
  const keys = new Set();
  const touches = new Map();
  let recentDirection = 1;

  const pressed = (letter, arrow) =>
    keys.has(letter) || keys.has(arrow) || [...touches.values()].includes(arrow);

  function axes() {
    return {
      x: Number(pressed('KeyD','ArrowRight')) - Number(pressed('KeyA','ArrowLeft')),
      y: Number(pressed('KeyS','ArrowDown')) - Number(pressed('KeyW','ArrowUp'))
    };
  }

  function direction() {
    const {x, y} = axes();
    return x && y && recentDirection === y * 2 ? y * 2 : x || y * 2;
  }

  function clear() {
    keys.clear();
    touches.clear();
    recentDirection = 1;
  }

  window.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const movement = movementDirection[event.code];
    if (movement) {
      event.preventDefault();
      keys.add(event.code);
      if (!event.repeat) recentDirection = movement;
    } else if (event.code === 'KeyQ') {
      if (event.repeat || !actions.target) return;
      event.preventDefault();
      actions.target();
    } else if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
      event.preventDefault();
      if (!event.repeat) actions.dash();
    } else if (event.code === 'KeyJ' || event.code === 'Space') {
      if (event.code === 'Space' && event.target instanceof HTMLButtonElement) return;
      event.preventDefault();
      if (!event.repeat) actions.attack();
    }
  });
  window.addEventListener('keyup', event => keys.delete(event.code));
  window.addEventListener('blur', () => {
    clear();
    actions.blur();
  });

  for (const button of pad) {
    const key = button.dataset.key;
    button.addEventListener('pointerdown', event => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      touches.set(event.pointerId, key);
      recentDirection = movementDirection[key];
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      button.addEventListener(type, event => touches.delete(event.pointerId));
    }
  }

  view.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' && event.button === 0) actions.attack();
  });
  for (const [button, action] of [[dashButton, actions.dash], [strikeButton, actions.attack]]) {
    button.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      event.preventDefault();
      action();
    });
    button.addEventListener('click', event => {
      if (event.detail === 0) action();
    });
  }

  return {axes, direction, clear};
}
