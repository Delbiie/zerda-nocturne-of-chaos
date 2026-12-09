// ============================================================================
// Input Manager — Keyboard + Mouse + Gamepad + Touch Overlay + Custom Rebinds
// ============================================================================

const STORAGE_KEY = 'zerda_controls_v1';

export const DEFAULT_PRESET_ID = 'wasd_mouse';

export const CONTROL_PRESETS = {
  wasd_mouse: {
    id: 'wasd_mouse',
    name: 'WASD + Mouse',
    subtitle: 'Default',
    description: 'WASD moves, Space jumps, Left/Right Click attacks & casts subweapons.',
    bindings: {
      left:         ['KeyA', 'ArrowLeft'],
      right:        ['KeyD', 'ArrowRight'],
      up:           ['KeyW', 'ArrowUp'],
      down:         ['KeyS', 'ArrowDown'],
      jump:         ['Space'],
      attack:       ['Mouse0', 'KeyJ'],
      subweapon:    ['Mouse2', 'KeyK'],
      waterForm:    ['KeyE', 'KeyL'],
      chaosBurst:   ['KeyR', 'KeyU'],
      guard:        ['KeyF', 'KeyI'],
      backdash:     ['ShiftLeft', 'ShiftRight', 'KeyQ'],
      taunt:        ['KeyT'],
      outfitToggle: ['KeyO'],
      pause:        ['Escape', 'KeyP'],
    },
  },
  wasd_jkl: {
    id: 'wasd_jkl',
    name: 'WASD + J/K/L',
    subtitle: 'Two-Hand Keyboard',
    description: 'Left hand moves (WASD + Space/Shift), right hand fights (J/K/L/U/I).',
    bindings: {
      left:         ['KeyA', 'ArrowLeft'],
      right:        ['KeyD', 'ArrowRight'],
      up:           ['KeyW', 'ArrowUp'],
      down:         ['KeyS', 'ArrowDown'],
      jump:         ['Space'],
      attack:       ['KeyJ'],
      subweapon:    ['KeyK'],
      waterForm:    ['KeyL'],
      chaosBurst:   ['KeyU'],
      guard:        ['KeyI'],
      backdash:     ['ShiftLeft', 'KeyQ'],
      taunt:        ['KeyH'],
      outfitToggle: ['KeyO'],
      pause:        ['Escape', 'KeyP'],
    },
  },
  arrows_zxc: {
    id: 'arrows_zxc',
    name: 'Arrows + Z/X/C',
    subtitle: 'Classic Retro',
    description: 'Right hand moves (Arrows), left hand jumps & fights (Z/X/C/A/S/D).',
    bindings: {
      left:         ['ArrowLeft'],
      right:        ['ArrowRight'],
      up:           ['ArrowUp'],
      down:         ['ArrowDown'],
      jump:         ['KeyZ', 'Space'],
      attack:       ['KeyX'],
      subweapon:    ['KeyC'],
      waterForm:    ['KeyA'],
      chaosBurst:   ['KeyD'],
      guard:        ['KeyS'],
      backdash:     ['ShiftLeft', 'KeyQ'],
      taunt:        ['KeyT'],
      outfitToggle: ['KeyO'],
      pause:        ['Escape', 'KeyP'],
    },
  },
};

export const REBINDABLE_ACTIONS = [
  { action: 'left',         label: 'Move Left',         shortLabel: 'LEFT',        category: 'Movement' },
  { action: 'right',        label: 'Move Right',        shortLabel: 'RIGHT',       category: 'Movement' },
  { action: 'up',           label: 'Up / Stairs',       shortLabel: 'UP',          category: 'Movement' },
  { action: 'down',         label: 'Crouch',            shortLabel: 'DOWN',        category: 'Movement' },
  { action: 'jump',         label: 'Jump / Wing Glide', shortLabel: 'JUMP/GLIDE',  category: 'Movement' },
  { action: 'attack',       label: 'Attack',            shortLabel: 'SLASH',       category: 'Combat' },
  { action: 'subweapon',    label: 'Subweapon',         shortLabel: 'SUB',         category: 'Combat' },
  { action: 'waterForm',    label: 'Water Form',        shortLabel: 'WATER FORM',  category: 'Combat' },
  { action: 'chaosBurst',   label: 'Chaos Burst',       shortLabel: 'CHAOS',       category: 'Combat' },
  { action: 'guard',        label: 'Guard / Parry',     shortLabel: 'GUARD/PARRY', category: 'Combat' },
  { action: 'backdash',     label: 'Backdash',          shortLabel: 'BACKDASH',    category: 'Combat' },
  { action: 'taunt',        label: 'Taunt',             shortLabel: 'TAUNT',       category: 'Utility' },
  { action: 'outfitToggle', label: 'Swap Outfit',       shortLabel: 'OUTFIT',      category: 'Utility' },
  { action: 'pause',        label: 'Pause',             shortLabel: 'PAUSE',       category: 'Utility' },
];

const REBINDABLE_SET = new Set(REBINDABLE_ACTIONS.map((a) => a.action));

// Fixed menu bindings that always stay reliable regardless of custom gameplay rebinds
const FIXED_MENU_BINDINGS = {
  confirm: ['Enter', 'Space', 'KeyZ', 'KeyJ'],
  cancel:  ['Escape', 'Backspace'],
};

const ACTION_ALIASES = {
  outfit: 'outfitToggle',
  menuConfirm: 'confirm',
  menuBack: 'cancel',
};

const PREVENT_DEFAULT_CODES = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space',
]);

const SPECIAL_CODE_LABELS = {
  Mouse0: 'L-Click',
  Mouse1: 'M-Click',
  Mouse2: 'R-Click',
  Mouse3: 'Mouse 4',
  Mouse4: 'Mouse 5',
  Space: 'Space',
  ArrowLeft: '\u2190',
  ArrowRight: '\u2192',
  ArrowUp: '\u2191',
  ArrowDown: '\u2193',
  ShiftLeft: 'Shift',
  ShiftRight: 'Shift',
  ControlLeft: 'Ctrl',
  ControlRight: 'Ctrl',
  AltLeft: 'Alt',
  AltRight: 'Alt',
  MetaLeft: 'Meta',
  MetaRight: 'Meta',
  Escape: 'Esc',
  Backspace: 'Bksp',
  Enter: 'Enter',
  NumpadEnter: 'Enter',
  Tab: 'Tab',
  CapsLock: 'Caps',
  Minus: '-',
  Equal: '=',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Semicolon: ';',
  Quote: "'",
  Comma: ',',
  Period: '.',
  Slash: '/',
  Backquote: '`',
  Delete: 'Del',
  Insert: 'Ins',
  Home: 'Home',
  End: 'End',
  PageUp: 'PgUp',
  PageDown: 'PgDn',
};

function resolveAction(action) {
  return ACTION_ALIASES[action] || action;
}

function cloneBindingsMap(source) {
  const out = {};
  for (const [key, codes] of Object.entries(source)) {
    out[key] = Array.isArray(codes) ? [...codes] : [];
  }
  return out;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function formatCode(code) {
  if (!code || typeof code !== 'string') return '\u2014';
  if (SPECIAL_CODE_LABELS[code]) return SPECIAL_CODE_LABELS[code];
  if (code.startsWith('Key') && code.length === 4) {
    return code.slice(3).toUpperCase();
  }
  if (code.startsWith('Digit') && code.length === 6) {
    return code.slice(5);
  }
  if (code.startsWith('Numpad') && code.length > 6) {
    return `Num${code.slice(6)}`;
  }
  if (code.startsWith('Mouse')) {
    const idx = Number(code.slice(5));
    if (!Number.isNaN(idx)) return `Mouse ${idx + 1}`;
  }
  return code;
}

export class InputManager {
  constructor() {
    this.keysDown = new Set();
    this.mouseDown = new Set();
    this.touchDown = new Set();
    this.gamepadDown = new Set();

    // Latched per-frame press sets so sub-frame clicks & fast taps (<16ms) are never dropped
    this.pendingKeysDown = new Set();
    this.pendingMouseDown = new Set();
    this.pendingTouchDown = new Set();

    this.current = new Map();
    this.previous = new Map();

    this._presetId = DEFAULT_PRESET_ID;
    this._isCustom = false;
    this._bindings = cloneBindingsMap(CONTROL_PRESETS[DEFAULT_PRESET_ID].bindings);

    this.onBindingsChange = null;
    this._bindingListeners = new Set();

    // Live rebinding state
    this._listeningForBind = false;
    this._bindArmed = false;
    this._bindToken = 0;
    this._bindCallback = null;
    this._bindOptions = {};
    this._suppressCodesUntilUp = new Set();
    this._suppressNextClick = false;
    this._suppressNextContextMenu = false;
    this._canvasEl = null;

    this._anyGestureCallbacks = [];

    this._loadSavedControls();
    this._initActionMaps();

    this._boundCaptureKeyDown = (e) => this._onCaptureKeyDown(e);
    this._boundCaptureMouseDown = (e) => this._onCaptureMouseDown(e);
    this._boundCaptureClick = (e) => this._onCaptureClick(e);

    this._boundKeyDown = (e) => this._onKeyDown(e);
    this._boundKeyUp = (e) => this._onKeyUp(e);
    this._boundMouseDown = (e) => this._onMouseDown(e);
    this._boundMouseUp = (e) => this._onMouseUp(e);
    this._boundContextMenu = (e) => this._onContextMenu(e);
    this._boundBlur = () => this._onBlur();
    this._boundPointer = () => this._fireGesture();

    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this._boundCaptureKeyDown, true);
      window.addEventListener('mousedown', this._boundCaptureMouseDown, true);
      window.addEventListener('click', this._boundCaptureClick, true);

      window.addEventListener('keydown', this._boundKeyDown);
      window.addEventListener('keyup', this._boundKeyUp);
      window.addEventListener('mousedown', this._boundMouseDown);
      window.addEventListener('mouseup', this._boundMouseUp);
      window.addEventListener('contextmenu', this._boundContextMenu);
      window.addEventListener('blur', this._boundBlur);
      window.addEventListener('pointerdown', this._boundPointer, { passive: true });
    }
  }

  _initActionMaps() {
    for (const action of Object.keys(this._bindings)) {
      this.current.set(action, false);
      this.previous.set(action, false);
    }
    for (const action of Object.keys(FIXED_MENU_BINDINGS)) {
      this.current.set(action, false);
      this.previous.set(action, false);
    }
  }

  _getCanvas() {
    if (this._canvasEl && this._canvasEl.isConnected) return this._canvasEl;
    if (typeof document !== 'undefined') {
      this._canvasEl = document.getElementById('game-canvas');
    }
    return this._canvasEl;
  }

  bindCanvas(canvasEl) {
    this._canvasEl = canvasEl || null;
  }

  _isCanvasEvent(e) {
    const target = e && e.target;
    if (!target) return false;
    const canvas = this._getCanvas();
    if (canvas && target === canvas) return true;
    return target.id === 'game-canvas';
  }

  _isEditableTarget(target) {
    if (!target || !target.tagName) return false;
    const tag = target.tagName.toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }

  // --------------------------------------------------------------------------
  // Persistence & Preset / Custom Rebinding API
  // --------------------------------------------------------------------------
  _loadSavedControls() {
    try {
      if (typeof localStorage === 'undefined') return;
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;

      const baseId = CONTROL_PRESETS[parsed.presetId] ? parsed.presetId : DEFAULT_PRESET_ID;
      const baseBindings = cloneBindingsMap(CONTROL_PRESETS[baseId].bindings);

      if (parsed.custom && parsed.bindings && typeof parsed.bindings === 'object') {
        for (const action of REBINDABLE_SET) {
          const savedCodes = parsed.bindings[action] ?? (action === 'outfitToggle' ? parsed.bindings.outfit : null);
          if (Array.isArray(savedCodes)) {
            const valid = savedCodes.filter((c) => typeof c === 'string' && c.length > 0);
            if (valid.length > 0) {
              baseBindings[action] = valid;
            }
          }
        }
        this._presetId = 'custom';
        this._isCustom = true;
        this._bindings = baseBindings;
      } else if (CONTROL_PRESETS[parsed.presetId]) {
        this._presetId = parsed.presetId;
        this._isCustom = false;
        this._bindings = baseBindings;
      }
    } catch {
      // Fall back silently to default preset
      this._presetId = DEFAULT_PRESET_ID;
      this._isCustom = false;
      this._bindings = cloneBindingsMap(CONTROL_PRESETS[DEFAULT_PRESET_ID].bindings);
    }
  }

  _saveControls() {
    try {
      if (typeof localStorage === 'undefined') return;
      const payload = {
        presetId: this._presetId,
        custom: this._isCustom,
        bindings: this._bindings,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota / private browsing errors
    }
  }

  _notifyBindingsChange() {
    const snapshot = {
      presetId: this._presetId,
      isCustom: this._isCustom,
      bindings: this.getBindings(),
    };
    if (typeof this.onBindingsChange === 'function') {
      try { this.onBindingsChange(snapshot); } catch { /* ignore */ }
    }
    for (const fn of this._bindingListeners) {
      try { fn(snapshot); } catch { /* ignore */ }
    }
  }

  subscribeBindingsChange(cb) {
    if (typeof cb !== 'function') return () => {};
    this._bindingListeners.add(cb);
    return () => this._bindingListeners.delete(cb);
  }

  getPresetId() {
    return this._presetId;
  }

  isCustomBindings() {
    return this._isCustom;
  }

  getPresetInfo() {
    if (CONTROL_PRESETS[this._presetId]) {
      return CONTROL_PRESETS[this._presetId];
    }
    return {
      id: 'custom',
      name: 'Custom',
      subtitle: 'Custom Bindings',
      description: 'Customized per-action control bindings.',
      bindings: this.getBindings(),
    };
  }

  applyPreset(presetId) {
    const preset = CONTROL_PRESETS[presetId];
    if (!preset) return false;
    this._presetId = preset.id;
    this._isCustom = false;
    this._bindings = cloneBindingsMap(preset.bindings);
    this._saveControls();
    this._notifyBindingsChange();
    return true;
  }

  getBindings() {
    return cloneBindingsMap(this._bindings);
  }

  getActionCodes(action) {
    const resolved = resolveAction(action);
    if (this._bindings[resolved]) return [...this._bindings[resolved]];
    if (FIXED_MENU_BINDINGS[resolved]) return [...FIXED_MENU_BINDINGS[resolved]];
    return [];
  }

  setActionBinding(action, code, slotIndex = 0) {
    const resolved = resolveAction(action);
    if (!REBINDABLE_SET.has(resolved) || !code || typeof code !== 'string') {
      return false;
    }

    const slot = Math.max(0, Math.min(2, Number(slotIndex) || 0));
    const currentCodes = [...(this._bindings[resolved] || [])];
    const previousCode = currentCodes[slot] || null;

    // Remove conflicting duplicate from other rebindable gameplay actions
    for (const otherAction of REBINDABLE_SET) {
      if (otherAction === resolved) continue;
      const otherCodes = this._bindings[otherAction];
      if (!otherCodes) continue;
      const conflictIdx = otherCodes.indexOf(code);
      if (conflictIdx !== -1) {
        if (otherCodes.length > 1) {
          otherCodes.splice(conflictIdx, 1);
        } else if (previousCode && previousCode !== code) {
          // Swap displaced code so no action becomes completely unbound
          otherCodes[conflictIdx] = previousCode;
        }
      }
    }

    // Remove duplicate within the same action first
    const existingIdx = currentCodes.indexOf(code);
    if (existingIdx !== -1 && existingIdx !== slot) {
      currentCodes.splice(existingIdx, 1);
    }

    if (slot < currentCodes.length) {
      currentCodes[slot] = code;
    } else {
      currentCodes.push(code);
    }

    // Deduplicate cleanly while preserving order
    this._bindings[resolved] = [...new Set(currentCodes)];
    this._isCustom = true;
    this._presetId = 'custom';
    this._saveControls();
    this._notifyBindingsChange();
    return true;
  }

  clearActionSlot(action, slotIndex = 1) {
    const resolved = resolveAction(action);
    if (!REBINDABLE_SET.has(resolved)) return false;
    const codes = this._bindings[resolved];
    if (!codes || codes.length <= 1 || slotIndex < 0 || slotIndex >= codes.length) {
      return false;
    }
    codes.splice(slotIndex, 1);
    this._isCustom = true;
    this._presetId = 'custom';
    this._saveControls();
    this._notifyBindingsChange();
    return true;
  }

  resetBindings() {
    this._presetId = DEFAULT_PRESET_ID;
    this._isCustom = false;
    this._bindings = cloneBindingsMap(CONTROL_PRESETS[DEFAULT_PRESET_ID].bindings);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch { /* ignore */ }
    this._notifyBindingsChange();
    return true;
  }

  // --------------------------------------------------------------------------
  // Live Rebind Capture
  // --------------------------------------------------------------------------
  isListeningForBind() {
    return this._listeningForBind;
  }

  startListeningForBind(callback, options = {}) {
    if (typeof callback !== 'function') return;
    this.cancelListeningForBind();

    const token = ++this._bindToken;
    this._listeningForBind = true;
    this._bindArmed = false;
    this._bindCallback = callback;
    this._bindOptions = options || {};

    // Arm right after the triggering click/keydown finishes bubbling
    queueMicrotask(() => {
      if (this._bindToken === token && this._listeningForBind) {
        this._bindArmed = true;
      }
    });
  }

  cancelListeningForBind() {
    if (!this._listeningForBind) return;
    this._bindToken++;
    this._listeningForBind = false;
    this._bindArmed = false;
    this._bindCallback = null;
    this._bindOptions = {};
    this._resetFrameState();
  }

  _finishListening(code, meta) {
    const cb = this._bindCallback;
    this._bindToken++;
    this._listeningForBind = false;
    this._bindArmed = false;
    this._bindCallback = null;
    this._bindOptions = {};
    this._resetFrameState();
    if (typeof cb === 'function') {
      cb(code, meta);
    }
  }

  _resetFrameState() {
    this.pendingKeysDown.clear();
    this.pendingMouseDown.clear();
    this.pendingTouchDown.clear();
    for (const action of this.current.keys()) {
      this.current.set(action, false);
      this.previous.set(action, false);
    }
  }

  _onCaptureKeyDown(e) {
    if (!this._listeningForBind || !this._bindArmed) return;
    if (e.repeat) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }

    e.preventDefault();
    e.stopPropagation();

    const code = e.code;
    this._suppressCodesUntilUp.add(code);
    this.keysDown.delete(code);
    this.pendingKeysDown.delete(code);

    if (code === 'Escape') {
      this._finishListening(null, { cancelled: true });
      return;
    }

    this._finishListening(code, {
      cancelled: false,
      label: formatCode(code),
    });
  }

  _onCaptureMouseDown(e) {
    if (!this._listeningForBind || !this._bindArmed) return;

    const ignoreSel = this._bindOptions.ignoreSelector || '[data-bind-ignore]';
    if (e.target && typeof e.target.closest === 'function' && e.target.closest(ignoreSel)) {
      this._finishListening(null, { cancelled: true });
      return;
    }

    e.preventDefault();
    e.stopPropagation();

    const code = `Mouse${e.button}`;
    this._suppressCodesUntilUp.add(code);
    this.mouseDown.delete(code);
    this.pendingMouseDown.delete(code);

    // Prevent follow-up click or right-click menu from firing after capture
    this._suppressNextClick = true;
    setTimeout(() => { this._suppressNextClick = false; }, 220);

    if (e.button === 2) {
      this._suppressNextContextMenu = true;
      setTimeout(() => { this._suppressNextContextMenu = false; }, 220);
    }

    this._finishListening(code, {
      cancelled: false,
      label: formatCode(code),
    });
  }

  _onCaptureClick(e) {
    if (!this._suppressNextClick) return;
    this._suppressNextClick = false;
    e.preventDefault();
    e.stopPropagation();
  }

  // --------------------------------------------------------------------------
  // Formatting & Controls Summary Helpers
  // --------------------------------------------------------------------------
  formatCode(code) {
    return formatCode(code);
  }

  getActionLabel(action, maxSlots = 2) {
    const codes = this.getActionCodes(action);
    if (codes.length === 0) return 'Unbound';
    const uniqueLabels = [];
    for (const c of codes) {
      const lbl = formatCode(c);
      if (!uniqueLabels.includes(lbl)) {
        uniqueLabels.push(lbl);
        if (uniqueLabels.length >= maxSlots) break;
      }
    }
    return uniqueLabels.join(' / ');
  }

  getActionPrimaryLabel(action) {
    return this.getActionLabel(action, 1);
  }

  getMoveLabel() {
    const l = this.getActionCodes('left');
    const r = this.getActionCodes('right');
    const u = this.getActionCodes('up');
    const d = this.getActionCodes('down');

    const hasWasd = l.includes('KeyA') && r.includes('KeyD') && u.includes('KeyW') && d.includes('KeyS');
    const hasArrows = l.includes('ArrowLeft') && r.includes('ArrowRight') && u.includes('ArrowUp') && d.includes('ArrowDown');

    if (hasWasd && hasArrows) return 'WASD / Arrows';
    if (hasWasd) return 'WASD';
    if (hasArrows) return 'Arrows';
    return `${this.getActionPrimaryLabel('left')}/${this.getActionPrimaryLabel('right')}/${this.getActionPrimaryLabel('up')}/${this.getActionPrimaryLabel('down')}`;
  }

  getShortControlsSummary() {
    const entries = [
      ['MOVE', this.getMoveLabel()],
      ['JUMP/GLIDE', this.getActionLabel('jump')],
      ['SLASH', this.getActionLabel('attack')],
      ['SUB', this.getActionLabel('subweapon')],
      ['WATER FORM', this.getActionLabel('waterForm')],
      ['CHAOS', this.getActionLabel('chaosBurst')],
      ['GUARD/PARRY', this.getActionLabel('guard')],
      ['BACKDASH', this.getActionLabel('backdash')],
      ['TAUNT', this.getActionLabel('taunt')],
      ['OUTFIT', this.getActionLabel('outfitToggle')],
      ['PAUSE', this.getActionLabel('pause')],
    ];
    return entries
      .map(([k, v]) => `<span><b>${escapeHtml(k)}:</b> ${escapeHtml(v)}</span>`)
      .join('');
  }

  getShortControlsSummaryText() {
    const entries = [
      ['MOVE', this.getMoveLabel()],
      ['JUMP', this.getActionLabel('jump')],
      ['SLASH', this.getActionLabel('attack')],
      ['SUB', this.getActionLabel('subweapon')],
      ['WATER', this.getActionLabel('waterForm')],
      ['CHAOS', this.getActionLabel('chaosBurst')],
      ['GUARD', this.getActionLabel('guard')],
      ['DASH', this.getActionLabel('backdash')],
      ['PAUSE', this.getActionLabel('pause')],
    ];
    return entries.map(([k, v]) => `${k}: ${v}`).join('  |  ');
  }

  // --------------------------------------------------------------------------
  // Raw Input Event Handlers
  // --------------------------------------------------------------------------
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
    if (this._listeningForBind) return;
    if (this._isEditableTarget(e.target)) return;

    if (this._suppressCodesUntilUp.has(e.code)) {
      if (PREVENT_DEFAULT_CODES.has(e.code)) e.preventDefault();
      return;
    }

    if (PREVENT_DEFAULT_CODES.has(e.code)) {
      e.preventDefault();
    }
    this.keysDown.add(e.code);
    if (!e.repeat) {
      this.pendingKeysDown.add(e.code);
    }
    this._fireGesture();
  }

  _onKeyUp(e) {
    this._suppressCodesUntilUp.delete(e.code);
    this.keysDown.delete(e.code);
  }

  _onMouseDown(e) {
    if (this._listeningForBind) return;
    if (!this._isCanvasEvent(e)) return;

    const code = `Mouse${e.button}`;
    if (this._suppressCodesUntilUp.has(code)) return;

    if (e.button === 1 || e.button === 2) {
      e.preventDefault();
    }
    this.mouseDown.add(code);
    this.pendingMouseDown.add(code);
    this._fireGesture();
  }

  _onMouseUp(e) {
    const code = `Mouse${e.button}`;
    this._suppressCodesUntilUp.delete(code);
    this.mouseDown.delete(code);
  }

  _onContextMenu(e) {
    if (this._listeningForBind || this._suppressNextContextMenu || this._isCanvasEvent(e)) {
      this._suppressNextContextMenu = false;
      e.preventDefault();
    }
  }

  _onBlur() {
    this.keysDown.clear();
    this.mouseDown.clear();
    this.touchDown.clear();
    this.pendingKeysDown.clear();
    this.pendingMouseDown.clear();
    this.pendingTouchDown.clear();
    this._suppressCodesUntilUp.clear();
  }

  bindTouchButtons(container = document.getElementById('touch-controls')) {
    if (!container) return;
    const buttons = container.querySelectorAll('[data-action]');
    for (const btn of buttons) {
      const action = resolveAction(btn.dataset.action);
      if (!action) continue;

      const press = (e) => {
        e.preventDefault();
        this.touchDown.add(action);
        this.pendingTouchDown.add(action);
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
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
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

  _isCodeActive(code) {
    if (code.startsWith('Mouse')) {
      return this.mouseDown.has(code) || this.pendingMouseDown.has(code);
    }
    return this.keysDown.has(code) || this.pendingKeysDown.has(code);
  }

  _isCodePending(code) {
    if (code.startsWith('Mouse')) {
      return this.pendingMouseDown.has(code);
    }
    return this.pendingKeysDown.has(code);
  }

  /**
   * Call once per fixed simulation step BEFORE reading inputs.
   */
  update() {
    if (this._listeningForBind) {
      this.pendingKeysDown.clear();
      this.pendingMouseDown.clear();
      this.pendingTouchDown.clear();
      for (const action of this.current.keys()) {
        this.previous.set(action, false);
        this.current.set(action, false);
      }
      return;
    }

    this._pollGamepad();

    const updateActionSet = (bindingMap) => {
      for (const [action, codes] of Object.entries(bindingMap)) {
        const prevDown = this.current.get(action) || false;
        let freshPress = this.pendingTouchDown.has(action);
        let down = freshPress || this.touchDown.has(action) || this.gamepadDown.has(action);

        for (let i = 0; i < codes.length; i++) {
          const code = codes[i];
          if (!freshPress && this._isCodePending(code)) {
            freshPress = true;
            down = true;
          } else if (!down && this._isCodeActive(code)) {
            down = true;
          }
          if (down && freshPress) break;
        }

        // If a fresh tap/click occurred since last tick (even sub-frame release+re-press),
        // guarantee wasPressed(action) fires on this step.
        this.previous.set(action, freshPress ? false : prevDown);
        this.current.set(action, down);
      }
    };

    updateActionSet(this._bindings);
    updateActionSet(FIXED_MENU_BINDINGS);

    this.pendingKeysDown.clear();
    this.pendingMouseDown.clear();
    this.pendingTouchDown.clear();
  }

  isDown(action) {
    const resolved = resolveAction(action);
    return this.current.get(resolved) === true;
  }

  wasPressed(action) {
    const resolved = resolveAction(action);
    return this.current.get(resolved) === true && this.previous.get(resolved) !== true;
  }

  isPressed(action) {
    return this.wasPressed(action);
  }

  wasReleased(action) {
    const resolved = resolveAction(action);
    return this.current.get(resolved) !== true && this.previous.get(resolved) === true;
  }

  isReleased(action) {
    return this.wasReleased(action);
  }

  clearPressed() {
    for (const action of this.current.keys()) {
      this.previous.set(action, this.current.get(action));
    }
  }

  destroy() {
    this.cancelListeningForBind();
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this._boundCaptureKeyDown, true);
      window.removeEventListener('mousedown', this._boundCaptureMouseDown, true);
      window.removeEventListener('click', this._boundCaptureClick, true);

      window.removeEventListener('keydown', this._boundKeyDown);
      window.removeEventListener('keyup', this._boundKeyUp);
      window.removeEventListener('mousedown', this._boundMouseDown);
      window.removeEventListener('mouseup', this._boundMouseUp);
      window.removeEventListener('contextmenu', this._boundContextMenu);
      window.removeEventListener('blur', this._boundBlur);
      window.removeEventListener('pointerdown', this._boundPointer);
    }
  }
}
