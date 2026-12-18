// A hidden tab gets its game ticks late: browsers throttle background timers and
// workers to about once a second, sometimes much less. The server checks every
// position packet as one straight walk from the last one, within a speed budget
// that refills for at most one second (scripts/presence.mjs, moveBurst/moveRate).
// A catch-up that walks several seconds of a route and reports only the end cuts
// corners through walls or outruns that budget: the server stops the hero short and
// sends a correction, the snapped hero walks into a wall, the route is cancelled and
// the map change never starts.
//
// So walk at most `limitMs` per late tick (a throttled tab walks slower instead of
// jumping), and report the position after short steps, the last one always.
export const hiddenCatchUpLimitMs=600;
export const hiddenStepMs=50;
export const hiddenReportMs=66;

/**
 * Advance the walk from `from` to `to` (ms). Returns the milliseconds walked;
 * the rest of the gap is left to ambient time (effects, restoration).
 */
export function catchUpHiddenWalk({from,to,walking,advance,report,
  limitMs=hiddenCatchUpLimitMs,stepMs=hiddenStepMs,reportMs=hiddenReportMs}) {
  const start=Math.max(from,to-limitMs);
  let cursor=start, reported=start, pending=false;
  while (cursor<to && walking()) {
    const step=Math.min(stepMs,to-cursor);
    advance(step/1000);
    cursor+=step;
    pending=true;
    if (report && cursor-reported>=reportMs) {
      report(cursor);
      reported=cursor;
      pending=false;
    }
  }
  if (report && pending) report(cursor);
  return cursor-start;
}
