import {clamp} from './pixels.js';

// Each map used to multiply its own framing by the mount and the player's
// wheel zoom, then ease the product on top of an already eased wheel zoom.
// The factors stacked (a wide framing times a full wheel zoom-out could reach
// about 0.22, twenty times the usual drawn area) and the two eases fought.
// Maps now hand their framing here; the product is clamped and eased once.

// Nothing pulls the view out past this: not the wheel, not the mount and not
// a map's own framing of a tower or an arena. Below it the screen shows so
// much of the map that drawing it all drops the frame rate.
export const viewZoomFloor = .7;
export const viewZoomCeiling = 1.6;
// A map must keep asking to zoom in this long before the view follows, so
// walking along a zone edge does not pump the zoom. Zooming out still follows
// at once, so framed roofs and arenas stay in view.
const zoomInDelay = .35;
// Wheel changes ease faster than framing changes, as the wheel did before.
const wheelResponse = 12;
const wheelBoost = .3;

export function viewZoomLimits(scene, fit = 0) {
  const low = Math.max(fit, viewZoomFloor);
  return {low, high: Math.max(low, viewZoomCeiling)};
}

export function combinedZoom(scene, mount = 1, user = 1, fit = 0) {
  const {low, high} = viewZoomLimits(scene, fit);
  return clamp(scene * mount * user, low, high);
}

// `scene` is the map's framing, `mount` the riding factor, `user` the wheel
// target (unsmoothed) and `fit` the smallest zoom that still fills the screen.
export function createViewZoom({response = 6} = {}) {
  let zoom, held, lastUser, waiting = 0, boost = 0;
  return function update({scene, mount = 1, user = 1, fit = 0, dt = 0, reduced = false}) {
    if (!(scene > 0)) scene = held ?? 1;
    scene = Math.max(scene, viewZoomFloor);
    if (held === undefined || reduced || scene <= held) {
      held = scene;
      waiting = 0;
    } else if ((waiting += Math.max(0, dt) || 0) >= zoomInDelay) {
      held = scene;
    }
    if (lastUser !== undefined && user !== lastUser) boost = wheelBoost;
    lastUser = user;
    const target = combinedZoom(held, mount, user, fit);
    if (zoom === undefined || reduced) zoom = target;
    else if (dt > 0 && Number.isFinite(dt)) {
      const rate = boost > 0 ? Math.max(response, wheelResponse) : response;
      boost = Math.max(0, boost - dt);
      zoom += (target - zoom) * -Math.expm1(-rate * dt);
      if (Math.abs(target - zoom) < .0002) zoom = target;
    }
    zoom = Math.max(fit, zoom);
    return zoom;
  };
}
