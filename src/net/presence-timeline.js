const interpolationDelay = 90;
const teleportDistance = 160;

export function createPresenceTimeline() {
  const samples = [];
  let clockOffset = Infinity;

  function push(state, serverAt, receivedAt) {
    const time = Number.isFinite(serverAt) ? serverAt : receivedAt;
    const latest = samples.at(-1);
    if (latest && time <= latest.time) return;
    if (latest && Math.hypot(state.x - latest.state.x, state.y - latest.state.y) > teleportDistance) {
      samples.length = 0;
    }
    clockOffset = Math.min(clockOffset, receivedAt - time);
    samples.push({state, time});
    if (samples.length > 8) samples.shift();
  }

  function sample(now) {
    const renderAt = now - clockOffset - interpolationDelay;
    while (samples.length > 1 && samples[1].time <= renderAt) samples.shift();
    const [from, to] = samples;
    const age = Math.max(0, renderAt - from.time);
    const fraction = to ? Math.min(1, age / (to.time - from.time)) : 0;
    const {state} = from;
    return {
      state, age:age / 1000,
      x:to ? state.x + (to.state.x - state.x) * fraction : state.x,
      y:to ? state.y + (to.state.y - state.y) * fraction : state.y
    };
  }

  return {push, sample};
}
