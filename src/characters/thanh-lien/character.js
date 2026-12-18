// V4 sheet calibration. Only the actor uses this ratio. All positions, the
// camera, the sparring post and movement distances remain in map units.
export const size = 1.5;
export const scale = size / 2;
export const standingHeight = 39.48 * 1.15 * size;
// Reuse the actual sword school's order, active frames and recovery times.
export {techniques} from '../../skills/sword-combo.js';
export const dummy = Object.freeze({radius: 13, center: 30 * 1.38, wobble: .21});
