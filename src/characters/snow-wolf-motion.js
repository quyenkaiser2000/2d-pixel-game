export const snowWolfId = 'tuyet-lang';

export const snowWolfFiles = {
  wolf: new URL('../../assets/npcs/tuyet-lang/tuyet-lang.png', import.meta.url).href,
  wolfWalk: new URL('../../assets/npcs/tuyet-lang/tuyet-lang-di-bo.png', import.meta.url).href,
  wolfMotion: new URL('../../assets/npcs/tuyet-lang/tuyet-lang-chuyen-dong.png', import.meta.url).href,
  wolfTween: new URL('../../assets/npcs/tuyet-lang/tuyet-lang-khung-trung-gian.png', import.meta.url).href
};

const walkDistance = 26.4;
const runStepDistance = 8;
const gallop = [[3,-1],[-1,0],[4,-1],[-1,1],[-1,2]];

export function wolfWalkFrame(distance) {
  return Math.floor(distance % walkDistance / walkDistance * 6);
}

export function wolfGallopFrame(distance) {
  return Math.floor(distance / runStepDistance) % gallop.length;
}

export function wolfRunPose(distance) {
  return gallop[wolfGallopFrame(distance)];
}

export function wolfGaitLift(distance, running, reduced) {
  if (running) return 1.1 * (1 + Math.cos(distance / (runStepDistance * gallop.length) * Math.PI * 2));
  return reduced ? 0 : .25 * (1 - Math.cos(distance / walkDistance * Math.PI * 4));
}

export const wolfMountRunDistance = walkDistance;
