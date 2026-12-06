export function createSwordActionBuffer(combat, active, clock = () => performance.now()) {
  let pending;
  return {
    queue(action, cast) {
      const window = active() ? combat.swordActionBuffer(action) : 0;
      if (window > 0) pending = {cast, expires:clock() + window * 1000};
    },
    flush() {
      if (pending && (!active() || clock() >= pending.expires || pending.cast())) pending = undefined;
    },
    clear() { pending = undefined; }
  };
}
