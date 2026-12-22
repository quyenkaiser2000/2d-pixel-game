const interpolationDelay = 90;
// Mẫu có giờ thật của người gửi (lag) cách nhau không đều hơn, nên cần đệm dày hơn một chút.
const stampedDelay = 120;
const teleportDistance = 160;
const swordRecoveryMs = 250; // Blend the first few snapshots after returning to walking.
const maxBacklogMs = 400;   // Six snapshots at the normal server tick.

export function createPresenceTimeline() {
  const samples = [];
  let clockOffset = Infinity;
  let base = interpolationDelay, delay = base, lastArrival, renderAt = -Infinity;
  let swordUntil = -Infinity, lastFrame, poseAt = -Infinity;

  // lag: mẫu vị trí này đã bao nhiêu ms tuổi lúc máy chủ phát (at). Đặt vị trí theo giờ của mẫu, vì nhịp gửi của
  // người chơi và nhịp phát của máy chủ lệch nhau: lấy giờ phát thì người chạy đều trông như lúc khựng lúc vọt.
  function push(state, serverAt, receivedAt, lag) {
    const at = Number.isFinite(serverAt) ? serverAt : receivedAt;
    const stamped = Number.isFinite(lag) && lag >= 0;
    const time = stamped ? at-lag : at;
    const latest = samples.at(-1);
    if (latest && time <= latest.time) {
      // Chưa có bước chân mới, nhưng tư thế, choáng, thiền… vẫn có thể vừa đổi.
      if (stamped && at > latest.at) Object.assign(latest, {state, at});
      return;
    }
    if (stamped && base !== stampedDelay) delay = Math.max(delay, base = stampedDelay);
    if (latest) {
      const late = Math.max(receivedAt-lastArrival-(time-latest.time), time-latest.time-75, 0);
      delay = Math.max(base, delay-4, Math.min(base+60,interpDelayForGap(late,base)));
    }
    if (latest && Math.hypot(state.x - latest.state.x, state.y - latest.state.y) > teleportDistance) {
      samples.length = 0;
      delay = base;
      renderAt = poseAt = swordUntil = -Infinity;
      lastFrame = undefined;
    }
    lastArrival = receivedAt;
    clockOffset = Math.min(clockOffset, receivedAt - time);
    if (state.ko || state.sn || state.mt || state.cf!=null || state.meditating) swordUntil = -Infinity;
    else if (state.f || state.sc || state.sd || state.sl) swordUntil = time + swordRecoveryMs;
    samples.push({state, time, at});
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
      if (remaining < 35 && delay > base) {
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
    // Tuổi động tác máy chủ gửi tính tới giờ phát, có thể muộn hơn giờ của mẫu vị trí (kết quả âm).
    const age = Math.max(from.time - from.at, poseAt - from.at);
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

function interpDelayForGap(late, base) {
  // Do not add latency for the normal variation between adjacent snapshots.
  return base + Math.max(0,late-25);
}
