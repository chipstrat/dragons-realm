/**
 * Dragon's Realm - Input Handler
 * Keyboard + touch input with justPressed detection
 */

export class Input {
  constructor() {
    this.keys = {};
    this.previousKeys = {};
    this.justPressed = {};
    this._initKeyboard();
    this._initTouch();
  }

  _initKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space',
           'ShiftLeft', 'ShiftRight', 'Enter', 'Escape', 'KeyP', 'KeyX',
           'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
        e.preventDefault();
      }
      this.keys[e.code] = true;
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    // Lose focus - release all keys
    window.addEventListener('blur', () => {
      this.keys = {};
    });
  }

  _initTouch() {
    const binds = {
      'btn-left':  'ArrowLeft',
      'btn-right': 'ArrowRight',
      'btn-up':    'ArrowUp',
      'btn-jump':  'Space',
      'btn-fire':  'KeyX',
    };

    for (const [id, code] of Object.entries(binds)) {
      const el = document.getElementById(id);
      if (!el) continue;

      const press = (e) => {
        e.preventDefault();
        this.keys[code] = true;
      };
      const release = (e) => {
        e.preventDefault();
        this.keys[code] = false;
      };

      el.addEventListener('touchstart', press, { passive: false });
      el.addEventListener('touchend', release, { passive: false });
      el.addEventListener('touchcancel', release, { passive: false });

      // Mouse fallback for testing
      el.addEventListener('mousedown', press);
      el.addEventListener('mouseup', release);
      el.addEventListener('mouseleave', release);
    }
  }

  /**
   * Call once per frame BEFORE reading input.
   * Computes justPressed from key transitions (was up, now down).
   */
  update() {
    for (const code in this.keys) {
      this.justPressed[code] = this.keys[code] && !this.previousKeys[code];
    }
    // Keys that were released this frame
    for (const code in this.previousKeys) {
      if (!(code in this.keys)) {
        this.justPressed[code] = false;
      }
    }
    this.previousKeys = { ...this.keys };
  }

  /** True while held */
  isDown(code) {
    return !!this.keys[code];
  }

  /** True only on the frame the key transitioned to down */
  isJustPressed(code) {
    return !!this.justPressed[code];
  }

  // ---- Convenience getters ----

  get left() {
    return this.isDown('ArrowLeft') || this.isDown('KeyA');
  }

  get right() {
    return this.isDown('ArrowRight') || this.isDown('KeyD');
  }

  get up() {
    return this.isDown('ArrowUp') || this.isDown('KeyW');
  }

  get down() {
    return this.isDown('ArrowDown') || this.isDown('KeyS');
  }

  /** Jump - only on the frame it was first pressed */
  get jump() {
    return this.isJustPressed('Space') || this.isJustPressed('ArrowUp') || this.isJustPressed('KeyW');
  }

  /** Fire - justPressed for KeyX or ShiftLeft */
  get fire() {
    return this.isJustPressed('KeyX') || this.isJustPressed('ShiftLeft');
  }

  /** Dash - held */
  get dash() {
    return this.isDown('ShiftLeft') || this.isDown('ShiftRight');
  }

  /** Start / confirm - justPressed Enter */
  get start() {
    return this.isJustPressed('Enter');
  }

  /** Enter - alias for start */
  get enter() {
    return this.isJustPressed('Enter');
  }

  /** Pause - justPressed Escape or P */
  get pause() {
    return this.isJustPressed('Escape') || this.isJustPressed('KeyP');
  }

  /** Escape - alias for pause */
  get escape() {
    return this.isJustPressed('Escape');
  }
}
