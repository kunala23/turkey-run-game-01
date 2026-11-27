// Gobble Dash — deterministic randomness. A tiny mulberry32 generator so the
// staged screenshots and the autopilot always replay the same run from the
// same seed, while a live game seeds from the clock.
export function makeRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random float in [min, max). */
export function range(random, min, max) {
  return min + random() * (max - min);
}

/** A random integer in [min, max]. */
export function rangeInt(random, min, max) {
  return Math.floor(range(random, min, max + 1));
}

/** True with probability `chance` (0..1). */
export function chance(random, probability) {
  return random() < probability;
}

/** One random element of `items`. */
export function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}
