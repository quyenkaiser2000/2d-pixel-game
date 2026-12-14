// Password checks (scrypt) are slow and CPU-bound, so only a few run at once.
// Before, a fifth request from anyone was refused outright, so one client
// sending many logins could lock everyone out. Now each address may hold only
// a couple of places, and other requests wait briefly in line for a free slot.
export class PasswordBusyError extends Error {}

export function createPasswordSlots({concurrency = 4, perAddress = 2, queue = 64, wait = 10_000} = {}) {
  let active = 0;
  const waiting = [];
  const held = new Map();

  function release() {
    const next = waiting.shift();
    if (next) {
      clearTimeout(next.timer);
      next.resolve(); // The slot passes straight to the next request in line.
    } else {
      active--;
    }
  }

  function acquire() {
    if (active < concurrency) {
      active++;
      return Promise.resolve();
    }
    if (waiting.length >= queue) return Promise.reject(new PasswordBusyError());
    return new Promise((resolve, reject) => {
      const entry = {resolve};
      entry.timer = setTimeout(() => {
        waiting.splice(waiting.indexOf(entry), 1);
        reject(new PasswordBusyError());
      }, wait);
      waiting.push(entry);
    });
  }

  return {
    async run(address, work) {
      const mine = held.get(address) ?? 0;
      if (mine >= perAddress) throw new PasswordBusyError();
      held.set(address, mine + 1);
      try {
        await acquire();
        try {
          return await work();
        } finally {
          release();
        }
      } finally {
        const left = held.get(address) - 1;
        if (left > 0) held.set(address, left);
        else held.delete(address);
      }
    },
    get active() { return active; },
    get waiting() { return waiting.length; }
  };
}
