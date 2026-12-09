import {clamp} from './pixels.js';

const minimumZoom = .72;
const maximumZoom = 1.55;
const wheelUnits = [1, 32, 240];
const wheelSensitivity = .00155;
const zoomResponse = 16;

export function createCameraZoom() {
  let zoom = 1;
  let target = zoom;

  function zoomBy(deltaY, deltaMode = 0) {
    if (!Number.isFinite(deltaY) || deltaY === 0) return false;
    const delta = clamp(deltaY * (wheelUnits[deltaMode] ?? 1), -240, 240);
    const next = clamp(target * Math.exp(-delta * wheelSensitivity), minimumZoom, maximumZoom);
    if (next === target) return false;
    target = next;
    return true;
  }

  function update(dt, reduced = false) {
    if (reduced) zoom = target;
    else if (dt > 0 && Number.isFinite(dt)) {
      zoom += (target - zoom) * -Math.expm1(-zoomResponse * dt);
      if (Math.abs(target - zoom) < .0002) zoom = target;
    }
    return zoom;
  }

  return {zoomBy, update};
}
