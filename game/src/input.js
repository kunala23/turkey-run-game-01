// Gobble Dash — keyboard, mouse and touch, reduced to the game's verbs:
// jump, dash, hide, start, restart, pause, mute. The game polls the held
// keys each frame and consumes the pressed ones as one-shot actions.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set(); // one-shot: cleared after the game reads them
    this.pointerDown = false;
    this.pointerPressed = false;
    this.pointerX = 0;
    this.pointerY = 0;

    window.addEventListener('keydown', (event) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
      if (!event.repeat) this.pressed.add(event.code);
      this.keys.add(event.code);
    });
    window.addEventListener('keyup', (event) => this.keys.delete(event.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.pressed.clear();
    });

    const onPointer = (event) => {
      const rect = canvas.getBoundingClientRect();
      this.pointerX = ((event.clientX - rect.left) / rect.width) * 1280;
      this.pointerY = ((event.clientY - rect.top) / rect.height) * 720;
      this.pointerDown = true;
      this.pointerPressed = true;
    };
    canvas.addEventListener('pointerdown', onPointer);
    window.addEventListener('pointerup', () => { this.pointerDown = false; });
    canvas.addEventListener('touchstart', (event) => event.preventDefault(), { passive: false });
  }

  get jumpPressed() { return this.pressed.has('Space') || this.pressed.has('ArrowUp') || this.pressed.has('KeyW') || this.pointerPressed; }
  get dashPressed() { return this.pressed.has('ShiftLeft') || this.pressed.has('ShiftRight'); }
  get hideHeld() { return this.keys.has('ArrowDown') || this.keys.has('KeyS'); }
  get startPressed() { return this.jumpPressed || this.pressed.has('Enter'); }
  get restartPressed() { return this.pressed.has('KeyR') || this.pointerPressed; }
  get pausePressed() { return this.pressed.has('KeyP') || this.pressed.has('Escape'); }
  get mutePressed() { return this.pressed.has('KeyM'); }

  /** Call at the end of each frame: one-shot presses are spent. */
  consume() {
    this.pressed.clear();
    this.pointerPressed = false;
  }
}
