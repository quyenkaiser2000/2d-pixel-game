import {bindJoystick} from './joystick.js';
import {keyBindings} from './key-bindings.js';

const movementKeys = new Set([
  'KeyD','ArrowRight','KeyA','ArrowLeft','KeyS','ArrowDown','KeyW','ArrowUp'
]);

export function createInput({dashButton, jumpButton, meditateButton, skillBar, primarySkillButton, pad, joystick}, actions) {
  const keys = new Set();
  const touches = new Map();
  const bindingActions = {
    artifact:() => actions.castArtifact?.(), target:() => actions.target?.(),
    interact:() => actions.interact?.(), meditate:() => actions.meditate?.()
  };
  const movementStick = joystick && bindJoystick(joystick, actions.isBlocked);

  const pressed = (letter, arrow) =>
    keys.has(letter) || keys.has(arrow) || [...touches.values()].includes(arrow);

  function axes() {
    // Phím đang giữ khi mở bảng không làm nhân vật tiếp tục đi phía sau bảng.
    if (actions.isBlocked?.()) return {x:0, y:0};
    const direction = movementStick?.direction();
    if (direction) return direction;
    return {
      x: Number(pressed('KeyD','ArrowRight')) - Number(pressed('KeyA','ArrowLeft')),
      y: Number(pressed('KeyS','ArrowDown')) - Number(pressed('KeyW','ArrowUp'))
    };
  }

  function clear() {
    keys.clear();
    touches.clear();
    movementStick?.clear();
    actions.cancelSkillPress?.();
  }

  window.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.code === 'Tab') {
      if (!actions.allowTab?.()) event.preventDefault();
      return;
    }
    if (actions.isBlocked?.()) return;
    const moves = movementKeys.has(event.code), canMove = moves && actions.canMoveWithKeys?.() !== false;
    // Đi bằng chuột thì WASD không còn là phím đi, có thể gán cho chiêu.
    const bound = canMove ? undefined : keyBindings.actionFor(event.code);
    if (bound) {
      const run = bindingActions[bound] ?? (() => actions.useSkill(Number(bound.slice(4)),event));
      if ((bound === 'target' || bound === 'interact') && (event.repeat || !actions[bound])) return;
      if (bound === 'support') return;      // main.js tự nghe phím linh thú
      event.preventDefault();
      if (!event.repeat) run();
    } else if (moves) {
      event.preventDefault();
      if (canMove) keys.add(event.code);
    } else if (event.code === 'Escape') {
      actions.cancelMovement?.();
    } else if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
      event.preventDefault();
      if (!event.repeat) actions.dash();
    } else if (event.code === 'Space') {
      if (event.target instanceof HTMLButtonElement) return;
      event.preventDefault();
      if (!event.repeat) actions.jump();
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
      if (actions.isBlocked?.()) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      touches.set(event.pointerId, key);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      button.addEventListener(type, event => touches.delete(event.pointerId));
    }
  }

  for (const control of [skillBar, primarySkillButton]) {
    control.addEventListener('pointerdown', event => {
      const button = event.target.closest('button[data-cast-slot]');
      if (!button || event.button !== 0 || actions.isBlocked?.()) return;
      event.preventDefault();
      actions.useSkill(Number(button.dataset.castSlot),event,button);
    });
    control.addEventListener('click', event => {
      const button = event.target.closest('button[data-cast-slot]');
      if (button && event.detail === 0 && !actions.isBlocked?.()) actions.useSkill(Number(button.dataset.castSlot));
    });
  }
  for (const [button, action] of [[dashButton, actions.dash], [jumpButton, actions.jump], [meditateButton, actions.meditate]]) {
    button.addEventListener('pointerdown', event => {
      if (event.button !== 0 || actions.isBlocked?.()) return;
      event.preventDefault();
      action();
    });
    button.addEventListener('click', event => {
      if (event.detail === 0 && !actions.isBlocked?.()) action();
    });
  }

  return {axes, clear, isBlocked:actions.isBlocked};
}
