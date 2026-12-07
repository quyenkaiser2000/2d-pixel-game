import {isMounted} from '../characters/mounts.js';

const ridingZoom = .82;

export function mountZoomTarget(hero) {
  return isMounted(hero.mounted) ? ridingZoom : 1;
}

export function createMountZoom(hero) {
  let zoom = mountZoomTarget(hero);
  return dt => {
    zoom += (mountZoomTarget(hero)-zoom)*-Math.expm1(-6*dt);
    return zoom;
  };
}
