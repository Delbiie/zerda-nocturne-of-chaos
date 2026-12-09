// ============================================================================
// Input Manager — Keyboard + Gamepad + Touch Overlay
// ============================================================================

const KEY_BINDINGS = {
  left:         ['ArrowLeft', 'KeyA'],
  right:        ['ArrowRight', 'KeyD'],
  up:           ['ArrowUp', 'KeyW'],
  down:         ['ArrowDown', 'KeyS'],
  jump:         ['Space', 'KeyM'],
  attack:       ['KeyZ', 'KeyJ'],
  subweapon:    ['KeyX', 'KeyK'],
  waterForm:    ['KeyC', 'KeyL'],
  chaosBurst:   ['KeyV', 'KeyU'],
  guard:        ['KeyG', 'KeyE'],
  backdash:     ['ShiftLeft', 'ShiftRight', 'KeyQ'],
  taunt:        ['KeyT'],
  outfitToggle: ['KeyO'],
  pause:        ['Escape', 'KeyP'],
  confirm:      ['Enter', 'Space', 'KeyZ', 'KeyJ'],
  cancel:       ['Escape', 'Backspace', 'KeyX'],
};

const PREVENT_DEFAULT_CODES = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space',
]);

export class InputManager {
  constructor() {
    this.keysDown = new Set();
    this.touchDown = new Set();
    this.gamepadDown = new Set();

    this.current = new Map();
    this.previous = new Map();

    this._anyGestureCallbacks = [];
    this._boundKeyDown = (e) => this._onKeyDown(e);
    this._boundKeyUp = (e) => this._onKeyUp(e);
    this._boundBlur = () => this._onBlur();
    this._boundPointer = () => this._fireGesture();

    window.addEventListener('keydown', this._boundKeyDown);
    window.addEventListener('keyup', this._boundKeyUp);
    window.addEventListener('blur', this._boundBlur);
    window.addEventListener('pointerdown', this._boundPointer, { passive: true });

    for (const action of Object.keys(KEY_BINDINGS)) {
      this.current.set(action, false);
      this.previous.set(action, false);
    }
  }

  onFirstGesture(cb) {
    this._anyGestureCallbacks.push(cb);
  }

  _fireGesture() {
    if (this._anyGestureCallbacks.length === 0) return;
    const cbs = this._anyGestureCallbacks.splice(0);
    for (const cb of cbs) {
      try { cb(); } catch { /* ignore */ }
    }
  }

  _onKeyDown(e) {
    if (PREVENT_DEFAULT_CODES.has(e.code)) {
      e.preventDefault();
    }
    this.keysDown.add(e.code);
    this._fireGesture();
  }

  _onKeyUp(e) {
    this.keysDown.delete(e.code);
  }

  _onBlur() {
    this.keysDown.clear();
    this.touchDown.clear();
  }

  bindTouchButtons(container = document.getElementById('touch-controls')) {
    if (!container) return;
    const buttons = container.querySelectorAll('[data-action]');
    for (const btn of buttons) {
      const action = btn.dataset.action;
      if (!action) continue;

      const press = (e) => {
        e.preventDefault();
        this.touchDown.add(action);
        btn.classList.add('pressed');
        this._fireGesture();
      };
      const release = (e) => {
        e.preventDefault();
        this.touchDown.delete(action);
        btn.classList.remove('pressed');
      };

      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('pointerleave', release);
    }
  }

  _pollGamepad() {
    this.gamepadDown.clear();
    if (!navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    if (!pads) return;

    let gp = null;
    for (const p of pads) {
      if (p && p.connected) {
        gp = p;
        break;
      }
    }
    if (!gp) return;

    const btn = (idx) => !!(gp.buttons[idx] && gp.buttons[idx].pressed);
    const ax0 = gp.axes[0] || 0;
    const ax1 = gp.axes[1] || 0;

    if (ax0 < -0.35 || btn(14)) this.gamepadDown.add('left');
    if (ax0 > 0.35 || btn(15)) this.gamepadDown.add('right');
    if (ax1 < -0.35 || btn(12)) this.gamepadDown.add('up');
    if (ax1 > 0.35 || btn(13)) this.gamepadDown.add('down');

    if (btn(0)) { this.gamepadDown.add('jump'); this.gamepadDown.add('confirm'); }
    if (btn(2)) { this.gamepadDown.add('attack'); this.gamepadDown.add('confirm'); }
    if (btn(1)) { this.gamepadDown.add('subweapon'); this.gamepadDown.add('cancel'); }
    if (btn(3)) this.gamepadDown.add('chaosBurst');
    if (btn(4)) this.gamepadDown.add('guard');
    if (btn(5)) this.gamepadDown.add('waterForm');
    if (btn(6) || btn(7)) this.gamepadDown.add('backdash');
    if (btn(8)) this.gamepadDown.add('taunt');
    if (btn(9)) this.gamepadDown.add('pause');
  }

  /**
   * Call once per fixed simulation step BEFORE reading inputs,
   * OR call snapshot() at frame start. We compute current/previous cleanly.
   */
  update() {
    this._pollGamepad();
    for (const [action, codes] of Object.entries(KEY_BINDINGS)) {
      this.previous.set(action, this.current.get(action) || false);

      let down = this.touchDown.has(action) || this.gamepadDown.has(action);
      if (!down) {
        for (let i = 0; i < codes.length; i++) {
          if (this.keysDown.has(codes[i])) {
            down = true;
            break;
          }
        }
      }
      this.current.set(action, down);
    }
  }

  isDown(action) {
    return this.current.get(action) === true;
  }

  wasPressed(action) {
    return this.current.get(action) === true && this.previous.get(action) !== true;
  }

  wasReleased(action) {
    return this.current.get(action) !== true && this.previous.get(action) === true;
  }

  clearPressed() {
    for (const action of this.current.keys()) {
      this.previous.set(action, this.current.get(action));
    }
  }

  destroy() {
    window.removeEventListener('keydown', this._boundKeyDown);
    window.removeEventListener('keyup', this._boundKeyUp);
    window.removeEventListener('blur', this._boundBlur);
    window.removeEventListener('pointerdown', this._boundPointer);
  }
}
