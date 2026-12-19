export const conSwimFrames = 14;
export const conHoverFrames = 4;
export const conPairFrames = conSwimFrames+conHoverFrames;

export function createConMotion() {
  let previous, phase = 0, swimming = false;

  return function frame(now, traveling, reduced, rate=1) {
    const dt = previous === undefined ? 0 : Math.min(.05, Math.max(0,now-previous));
    previous = now;
    if (reduced) {
      phase = 0;
      swimming = false;
      return conSwimFrames;
    }
    if (traveling && !swimming) {
      swimming = true;
      phase = 0;
    }
    if (swimming) {
      // Follow the current stroke through to the shared neutral before hovering.
      phase += dt*rate*(traveling ? 1.02 : 1.16);
      if (phase < 1) return Math.floor(phase*conSwimFrames);
      phase %= 1;
      if (traveling) return Math.floor(phase*conSwimFrames);
      swimming = false;
      phase = 0;
    } else {
      phase = (phase+dt*rate*.55)%1;
    }
    return conSwimFrames+Math.floor(phase*conHoverFrames);
  };
}
