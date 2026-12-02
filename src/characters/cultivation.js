// Record a successful breakthrough after the progression rules have approved it.
export function recordCultivationBreakthrough(cultivation) {
  if (cultivation.progress !== 1) return false;
  cultivation.progress = 0;
  cultivation.breakthroughCount++;
  return true;
}
