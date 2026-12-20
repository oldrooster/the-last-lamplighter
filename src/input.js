const KEYS = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
};
const STICK = 56; // pixels of thumb travel for full speed

/**
 * Keyboard + mouse, and touch, reduced to: a move direction, a camera turn, and
 * jump presses and releases (holding jump makes it higher).
 * Only listens while `active()`. The mouse is only captured while `steers()`.
 */
export class Input {
  held = new Set();
  lookX = 0;
  lookY = 0;
  touch = matchMedia('(pointer: coarse)').matches;
  stick = { id: null, x: 0, y: 0 };
  lookId = null;
  jumpId = null;
  lockFails = 0;
  settleAt = 0;

  constructor(canvas, { active, steers, onJump, onJumpEnd, onKey, onTouchMode }) {
    Object.assign(this, { canvas, active, steers, onJump, onJumpEnd, onTouchMode });
    onTouchMode(this.touch);

    addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (active()) {
        if (KEYS[e.code]) { this.held.add(KEYS[e.code]); e.preventDefault(); }
        if (e.code === 'Space') { if (!e.repeat) onJump(); e.preventDefault(); }
      }
      if (!e.repeat) onKey(e.code);
    });
    addEventListener('keyup', (e) => {
      this.held.delete(KEYS[e.code]);
      if (e.code === 'Space') onJumpEnd();
    });
    addEventListener('blur', () => this.reset());

    addEventListener('mousemove', (e) => {
      // Browsers can report one huge jump as the mouse is captured. Ignore it.
      if (performance.now() < this.settleAt || Math.hypot(e.movementX, e.movementY) > 400) return;
      if (this.locked || (this.dragging && this.noLock)) this.#look(e.movementX, e.movementY, 0.0024);
    });
    addEventListener('mouseup', () => { this.dragging = false; });
    document.addEventListener('pointerlockchange', () => { if (this.locked) { this.lockFails = 0; this.settleAt = performance.now() + 120; } });
    document.addEventListener('pointerlockerror', () => { this.lockFails++; });

    addEventListener('pointerdown', (e) => this.#setTouch(e.pointerType !== 'mouse'), true);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('pointerdown', (e) => {
      if (!active()) return;
      if (e.pointerType === 'mouse') {
        if (e.button !== 0 || !steers()) return;
        if (this.noLock) this.dragging = true;
        else this.lock();
        return;
      }
      canvas.setPointerCapture(e.pointerId);
      if (e.clientX < innerWidth * 0.45 && this.stick.id === null) {
        this.stick = { id: e.pointerId, x: 0, y: 0, ox: e.clientX, oy: e.clientY };
        this.#drawStick();
      } else if (this.lookId === null) {
        this.lookId = e.pointerId;
        this.lx = e.clientX;
        this.ly = e.clientY;
      }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerId === this.stick.id) {
        const dx = e.clientX - this.stick.ox, dy = e.clientY - this.stick.oy, k = 1 / Math.max(STICK, Math.hypot(dx, dy));
        this.stick.x = dx * k;
        this.stick.y = dy * k;
        this.#drawStick();
      } else if (e.pointerId === this.lookId) {
        this.#look(e.clientX - this.lx, e.clientY - this.ly, 0.006);
        this.lx = e.clientX;
        this.ly = e.clientY;
      }
    });
    const up = (e) => {
      if (e.pointerId === this.stick.id) { this.stick = { id: null, x: 0, y: 0 }; this.#drawStick(); }
      if (e.pointerId === this.lookId) this.lookId = null;
    };
    for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, up);

    // The jump button: press to jump, keep holding to jump higher.
    const button = document.getElementById('jump');
    button.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!active()) return;
      button.setPointerCapture(e.pointerId);
      this.jumpId = e.pointerId;
      button.classList.add('down');
      onJump();
    });
    const release = (e) => {
      if (e.pointerId !== this.jumpId) return;
      this.jumpId = null;
      button.classList.remove('down');
      onJumpEnd();
    };
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(type, release);
  }

  get locked() { return document.pointerLockElement === this.canvas; }
  /** Pointer lock keeps failing here (some embeds block it): drag to look instead. */
  get noLock() { return this.lockFails >= 2 || !this.canvas.requestPointerLock; }

  lock() {
    if (this.touch || this.noLock || this.locked || !this.steers()) return;
    this.canvas.requestPointerLock()?.catch?.(() => {});
  }

  unlock() { if (this.locked) document.exitPointerLock(); }

  reset() {
    this.held.clear();
    this.stick = { id: null, x: 0, y: 0 };
    this.lookId = null;
    this.dragging = false;
    this.lookX = this.lookY = 0;
    this.#drawStick();
    if (this.jumpId !== null) { this.jumpId = null; this.onJumpEnd(); }
  }

  /** x is right, y is forward, length up to 1. */
  move() {
    const h = (k) => (this.held.has(k) ? 1 : 0);
    const x = h('right') - h('left') + this.stick.x, y = h('up') - h('down') - this.stick.y;
    const k = 1 / Math.max(1, Math.hypot(x, y));
    return { x: x * k, y: y * k };
  }

  takeLook() {
    const d = [this.lookX, this.lookY];
    this.lookX = this.lookY = 0;
    return d;
  }

  #look(dx, dy, rate) { this.lookX += dx * rate; this.lookY += dy * rate; }

  #setTouch(on) {
    if (on === this.touch) return;
    this.touch = on;
    this.onTouchMode(on);
  }

  #drawStick() {
    const el = document.getElementById('stick'), s = this.stick;
    el.classList.toggle('live', s.id !== null);
    if (s.id !== null) { el.style.left = `${s.ox}px`; el.style.top = `${s.oy}px`; }
    else { el.style.left = el.style.top = ''; }
    el.firstElementChild.style.transform = `translate(${s.x * STICK}px, ${s.y * STICK}px)`;
  }
}
