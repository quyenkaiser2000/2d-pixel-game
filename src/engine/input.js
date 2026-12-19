import {bindJoystick} from './joystick.js';

const movementKeys = new Set([
  'KeyD','ArrowRight','KeyA','ArrowLeft','KeyS','ArrowDown','KeyW','ArrowUp'
]);

export function createInput({dashButton, jumpButton, meditateButton, skillBar, primarySkillButton, pad, joystick}, actions) {
  const keys = new Set();
  const touches = new Map();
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
    if (movementKeys.has(event.code)) {
      event.preventDefault();
      if (actions.canMoveWithKeys?.() !== false) keys.add(event.code);
    } else if (event.code === 'Escape') {
      actions.cancelMovement?.();
    } else if (event.code === 'KeyQ') {
      if (event.repeat || !actions.target) return;
      event.preventDefault();
      actions.target();
    } else if (event.code === 'KeyE') {
      if (event.repeat || !actions.interact) return;
      event.preventDefault();
      actions.interact();
    } else if (event.code === 'KeyR' && actions.mount) {
      event.preventDefault();
      if (!event.repeat) actions.mount();
    } else if (event.code === 'KeyV') {
      event.preventDefault();
      if (!event.repeat) actions.meditate?.();
    } else if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
      event.preventDefault();
      if (!event.repeat) actions.dash();
    } else if (event.code === 'Space') {
      if (event.target instanceof HTMLButtonElement) return;
      event.preventDefault();
      if (!event.repeat) actions.jump();
    } else if (event.code === 'KeyJ') {
      event.preventDefault();
      if (!event.repeat) actions.useSkill(1,event);
    } else if (event.code === 'Digit9') {
      // Ô 9 là ô riêng của pháp bảo, không thuộc thanh kỹ năng chung.
      event.preventDefault();
      if (!event.repeat) actions.castArtifact?.();
    } else if (/^Digit[1-8]$/.test(event.code)) {
      event.preventDefault();
      if (!event.repeat) actions.useSkill(Number(event.code.at(-1)),event);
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
