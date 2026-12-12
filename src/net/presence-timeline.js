const interpolationDelay = 90;
const teleportDistance = 160;
const swordRecoveryMs = 250; // Blend the first few snapshots after returning to walking.
const maxBacklogMs = 400;   // Six snapshots at the normal server tick.

export function createPresenceTimeline() {
  const samples = [];
  let clockOffset = Infinity;
  let delay = interpolationDelay, lastArrival, renderAt = -Infinity;
  let swordUntil = -Infinity, lastFrame, poseAt = -Infinity;

  function push(state, serverAt, receivedAt) {
    const time = Number.isFinite(serverAt) ? serverAt : receivedAt;
    const latest = samples.at(-1);
    if (latest && time <= latest.time) return;
    if (latest) {
      const late = Math.max(receivedAt-lastArrival-(time-latest.time), time-latest.time-75, 0);
      delay = Math.max(interpolationDelay, delay-4, Math.min(150,interpDelayForGap(late)));
    }
    if (latest && Math.hypot(state.x - latest.state.x, state.y - latest.state.y) > teleportDistance) {
      samples.length = 0;
      delay = interpolationDelay;
      renderAt = poseAt = swordUntil = -Infinity;
      lastFrame = undefined;
    }
    lastArrival = receivedAt;
    clockOffset = Math.min(clockOffset, receivedAt - time);
    if (state.ko || state.sn || state.mt || state.cf!=null || state.meditating) swordUntil = -Infinity;
    else if (state.f || state.sc || state.sd || state.sl) swordUntil = time + swordRecoveryMs;
    samples.push({state, time});
    if (samples.length > 8) samples.shift();
  }

  function sample(now) {
    const latest = samples.at(-1).time;
    const target = now - clockOffset - delay;
    const dt = now - lastFrame;
    lastFrame = now;
    // A burst after a missing snapshot should not consume the next sword pose
    // in one frame. Ease the playback clock, never extrapolate beyond the last
    // known position, and discard the backlog after a long pause.
    if (renderAt <= swordUntil && dt >= 0 && dt < 200 && latest - renderAt < maxBacklogMs) {
      const drift = target - (renderAt + dt);
      let step = dt + Math.max(-dt*.25, Math.min(dt*.30, drift*(1-Math.exp(-dt/80))));
      const remaining = latest - renderAt;
      // When a jittery stream runs dry, spend the last two frames easing
      // into the endpoint rather than abruptly halting the stride.
      if (remaining < 35 && delay > interpolationDelay) {
        step = Math.min(step, Math.max(dt*.4, remaining*(1-Math.exp(-dt/25))));
      }
      renderAt = Math.min(latest, renderAt + step);
    } else {
      renderAt = Math.max(renderAt, target);
    }
    while (samples.length > 1 && samples[1].time <= renderAt) samples.shift();
    const [from, to] = samples;
    // Finish a strike even if snapshots stop. A late packet must not replay it.
    poseAt = Math.max(poseAt, renderAt, to ? -Infinity : target);
    const age = Math.max(0, poseAt - from.time);
    const fraction = to ? Math.max(0, (renderAt-from.time) / (to.time-from.time)) : 0;
    const {state} = from;
    return {
      state, age:age / 1000,
      x:to ? state.x + (to.state.x - state.x) * fraction : state.x,
      y:to ? state.y + (to.state.y - state.y) * fraction : state.y
    };
  }

  return {push, sample};
}

function interpDelayForGap(late) {
  // Do not add latency for the normal variation between adjacent snapshots.
  return interpolationDelay + Math.max(0,late-25);
}
