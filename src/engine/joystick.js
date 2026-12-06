const deadZone = .08;
const travel = .3;

export function bindJoystick(control, isBlocked) {
  let pointerId;
  let direction;

  function clear() {
    const captured = pointerId;
    if (captured === undefined) return;
    pointerId = undefined;
    direction = undefined;
    control.removeAttribute('data-active');
    control.style.removeProperty('--joystick-x');
    control.style.removeProperty('--joystick-y');
    if (control.hasPointerCapture(captured)) control.releasePointerCapture(captured);
  }

  function move(event) {
    if (event.pointerId !== pointerId) return;
    const {left, top, width, height} = control.getBoundingClientRect();
    if (!width || !height || isBlocked?.()) {
      clear();
      return;
    }
    const x = (event.clientX - left) / width - .5;
    const y = (event.clientY - top) / height - .5;
    const distance = Math.hypot(x, y);
    const limit = distance > travel ? travel / distance : 1;
    control.style.setProperty('--joystick-x', `${x * limit * 100}%`);
    control.style.setProperty('--joystick-y', `${y * limit * 100}%`);
    direction = distance > deadZone ? {x: x / distance, y: y / distance} : undefined;
  }

  control.addEventListener('pointerdown', event => {
    if (pointerId !== undefined || event.button !== 0 || isBlocked?.()) return;
    event.preventDefault();
    control.setPointerCapture(event.pointerId);
    pointerId = event.pointerId;
    control.setAttribute('data-active', '');
    move(event);
  });
  control.addEventListener('pointermove', move);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    control.addEventListener(type, event => {
      if (event.pointerId === pointerId) clear();
    });
  }

  return {direction: () => direction, clear};
}
