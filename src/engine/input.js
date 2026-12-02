const movementKeys = new Set([
  'KeyD','ArrowRight','KeyA','ArrowLeft','KeyS','ArrowDown','KeyW','ArrowUp'
]);

export function createInput(view, {dashButton, strikeButton, pad}, actions) {
  const keys = new Set();
  const touches = new Map();

  const pressed = (letter, arrow) =>
    keys.has(letter) || keys.has(arrow) || [...touches.values()].includes(arrow);

  function axes() {
    return {
      x: Number(pressed('KeyD','ArrowRight')) - Number(pressed('KeyA','ArrowLeft')),
      y: Number(pressed('KeyS','ArrowDown')) - Number(pressed('KeyW','ArrowUp'))
    };
  }

  function clear() {
    keys.clear();
    touches.clear();
  }

  window.addEventListener('keydown', event => {
    if (actions.isBlocked?.() || event.altKey || event.ctrlKey || event.metaKey) return;
    if (movementKeys.has(event.code)) {
      event.preventDefault();
      keys.add(event.code);
    } else if (event.code === 'KeyQ') {
      if (event.repeat || !actions.target) return;
      event.preventDefault();
      actions.target();
    } else if (event.code === 'KeyE') {
      if (event.repeat || !actions.interact) return;
      event.preventDefault();
      actions.interact();
    } else if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
      event.preventDefault();
      if (!event.repeat) actions.dash();
    } else if (event.code === 'Digit1' || event.code === 'KeyJ' || event.code === 'Space') {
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

  return {axes, clear};
}
