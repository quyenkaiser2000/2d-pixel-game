import {clamp} from './pixels.js';

const minimumZoom = .72;
const maximumZoom = 1.55;
const wheelUnits = [1, 32, 240];
const wheelSensitivity = .00155;

// The wheel sets a target only. The map's view zoom (view-zoom.js) combines
// it with the map framing and eases the result once.
export function createCameraZoom() {
  let target = 1;

  function zoomBy(deltaY, deltaMode = 0) {
    if (!Number.isFinite(deltaY) || deltaY === 0) return false;
    const delta = clamp(deltaY * (wheelUnits[deltaMode] ?? 1), -240, 240);
    const next = clamp(target * Math.exp(-delta * wheelSensitivity), minimumZoom, maximumZoom);
    if (next === target) return false;
    target = next;
    return true;
  }

  return {zoomBy, target: () => target};
}
