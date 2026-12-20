const SLOW = 20; // ms per frame: below about 50 frames a second
const STEP = 0.85, LOWEST = 0.6;

/**
 * Lowers the drawing resolution a step at a time while frames are slow. If even
 * the lowest does not help, resolution was not the problem, so sharpness is restored.
 */
export class AutoScale {
  constructor() { this.reset(); }

  reset() {
    this.scale = 1;
    this.done = false;
    this.first = 0;
    this.#clear(true);
  }

  #clear(skip) { this.ms = this.frames = 0; this.skip = skip; }

  /** Feed in each frame's length in ms. Returns true when `scale` has changed. */
  add(ms) {
    if (this.done) return false;
    if (ms > 500) { this.#clear(true); return false; } // tab was hidden, or a one-off stall
    this.ms += ms;
    this.frames++;
    if (this.ms < 1000) return false;
    const average = this.ms / this.frames, skipped = this.skip;
    this.#clear(false);
    if (skipped || average <= SLOW) return false; // the second after a change is not typical
    this.first ||= average;
    if (this.scale > LOWEST) this.scale = Math.max(LOWEST, this.scale * STEP);
    else {
      this.done = true;
      if (average < this.first * 0.9) return false;
      this.scale = 1;
    }
    this.#clear(true);
    return true;
  }
}
