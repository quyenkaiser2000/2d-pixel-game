const emissionStep = .05;

export function recoverEnvironment(effects, elapsed) {
  if (!Number.isFinite(elapsed) || elapsed <= 0) return;

  let emissionTime = 0;
  for (const wave of effects.windWaves ?? []) {
    if (wave.age >= wave.life || wave.tick >= wave.shape.points) continue;
    emissionTime = Math.max(emissionTime, Math.min(wave.shape.travel, wave.life) - wave.age);
  }

  // Finish emitting dust, ripples and ground marks before aging the rest of the gap.
  const activeTime = Math.min(elapsed, emissionTime);
  for (let cursor = 0; cursor < activeTime;) {
    const next = Math.min(cursor + emissionStep, activeTime);
    effects.update(next - cursor);
    cursor = next;
  }
  if (elapsed > activeTime) effects.update(elapsed - activeTime);
}
