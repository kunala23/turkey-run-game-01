// Gobble Dash — the farmer. He never stops walking, and the gap between him
// and the turkey is the run's real health bar: hits let him close in, corn
// and dashes open the gap again, and at zero he grabs the turkey.
import { TURKEY, VIEW } from './config.js';

export class Farmer {
  constructor() {
    this.reset();
  }

  reset() {
    this.gap = TURKEY.startGap; // pixels behind the turkey's tail
    this.walkPhase = 0;
    this.lunge = 0; // 0..1, the grab animation when the gap closes
    this.searching = false; // true while the turkey is hidden: he pauses to look
    this.searchTimer = 0;
  }

  get x() { return TURKEY.x - this.gap - 64; }
  get y() { return VIEW.groundY - 118; }

  /** The turkey stumbled: the farmer surges forward. */
  closeIn(amount) {
    this.gap = Math.max(TURKEY.catchGap, this.gap - amount);
    this.lunge = 1;
  }

  /** A pickup or a dash buys distance. */
  fallBehind(amount) {
    this.gap = Math.min(TURKEY.maxGap, this.gap + amount);
  }

  update(dt, turkeyHidden) {
    if (turkeyHidden) {
      // He lost the trail: stops, scratches his head, looks around.
      this.searching = true;
      this.searchTimer += dt;
      this.gap = Math.min(TURKEY.maxGap, this.gap + 26 * dt);
    } else {
      this.searching = false;
      this.searchTimer = 0;
      this.gap = Math.max(TURKEY.catchGap, this.gap + TURKEY.gapPerSecond * dt);
    }
    this.walkPhase += dt * (this.searching ? 2 : 9);
    if (this.lunge > 0) this.lunge = Math.max(0, this.lunge - dt * 2.2);
  }

  get caught() { return this.gap <= TURKEY.catchGap; }
}
