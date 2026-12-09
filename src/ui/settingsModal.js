// ============================================================================
// Settings & Controls Modal Controller
// Wires 3 control presets, live keyboard/mouse rebinding, display/audio
// toggles, and dynamic bottom controls bar updates to InputManager.
// ============================================================================

import { GAME_STATES, OUTFITS, SFX } from '../constants.js';
import { CONTROL_PRESETS, REBINDABLE_ACTIONS } from '../engine/input.js';

export class SettingsModal {
  constructor(game) {
    this.game = game;
    this.openState = false;
    this._pausedBySettings = false;
    this._activeListen = null; // { action, slotIndex }

    this.modalEl = document.getElementById('settings-modal');
    this.presetsEl = document.getElementById('settings-presets');
    this.bindingsEl = document.getElementById('settings-bindings-grid');
    this.statusEl = document.getElementById('rebind-status');
    this.controlsBarEl = document.getElementById('controls-bar');

    this.btnClose = document.getElementById('btn-settings-close');
    this.btnDone = document.getElementById('btn-settings-done');
    this.btnReset = document.getElementById('btn-reset-controls');
    this.optOutfit = document.getElementById('opt-outfit');
    this.optCrt = document.getElementById('opt-crt');
    this.optMute = document.getElementById('opt-mute');

    this._bindEvents();
    this.refreshControlsBar();
  }

  _bindEvents() {
    if (this.btnClose) {
      this.btnClose.addEventListener('click', () => this.close());
    }
    if (this.btnDone) {
      this.btnDone.addEventListener('click', () => this.close());
    }
    if (this.modalEl) {
      this.modalEl.addEventListener('click', (e) => {
        if (e.target === this.modalEl && !this.game.input.isListeningForBind()) {
          this.close();
        }
      });
    }

    if (this.btnReset) {
      this.btnReset.addEventListener('click', () => {
        this._cancelListen();
        this.game.input.resetBindings();
        this.game.audio?.playSfx?.(SFX.MENU_SELECT);
        this.render();
      });
    }

    if (this.optOutfit) {
      this.optOutfit.addEventListener('click', () => {
        this.game.audio?.unlock?.();
        this.game.toggleOutfit();
        this.game.audio?.playSfx?.(SFX.MENU_MOVE);
        this.refreshQuickOptions();
      });
    }

    if (this.optCrt) {
      this.optCrt.addEventListener('click', () => {
        this.game.renderer.setCrtEnabled(!this.game.renderer.crtEnabled);
        this.game._refreshChrome?.();
        this.refreshQuickOptions();
      });
    }

    if (this.optMute) {
      this.optMute.addEventListener('click', () => {
        this.game.audio?.unlock?.();
        const muted = typeof this.game.audio?.isMuted === 'function' ? this.game.audio.isMuted() : false;
        this.game.audio?.setMuted?.(!muted);
        this.game._refreshChrome?.();
        this.refreshQuickOptions();
      });
    }

    // Close modal on Escape when not actively capturing a new binding
    window.addEventListener('keydown', (e) => {
      if (!this.openState) return;
      if (e.code === 'Escape') {
        if (this._activeListen || this.game.input.isListeningForBind()) {
          return; // Let InputManager cancel the bind cleanly
        }
        e.preventDefault();
        e.stopPropagation();
        this.close();
      }
    });

    // Keep footer controls bar and open modal live-synced whenever bindings change
    if (typeof this.game.input.subscribeBindingsChange === 'function') {
      this.game.input.subscribeBindingsChange(() => {
        this.refreshControlsBar();
        if (this.openState) {
          this.render();
        }
      });
    }
  }

  isOpen() {
    return this.openState;
  }

  open() {
    if (!this.modalEl || this.openState) return;
    this._pausedBySettings = false;
    if (this.game.gameState === GAME_STATES.PLAYING) {
      this.game.setState(GAME_STATES.PAUSED);
      this._pausedBySettings = true;
    }

    this.openState = true;
    this._activeListen = null;
    this.game.input.clearPressed?.();
    this.render();
    this.modalEl.classList.remove('hidden');
    this.game._refreshChrome?.();
  }

  close() {
    if (!this.modalEl || !this.openState) return;
    this._cancelListen();
    this.openState = false;
    this.modalEl.classList.add('hidden');
    this.game.input.clearPressed?.();
    this.game.audio?.playSfx?.(SFX.MENU_BACK);

    if (this._pausedBySettings && this.game.gameState === GAME_STATES.PAUSED) {
      this.game.setState(GAME_STATES.PLAYING);
    }
    this._pausedBySettings = false;
    this.game._refreshChrome?.();
  }

  _cancelListen() {
    this._activeListen = null;
    if (this.game.input.isListeningForBind?.()) {
      this.game.input.cancelListeningForBind();
    }
  }

  refreshControlsBar() {
    if (!this.controlsBarEl) return;
    if (typeof this.game.input.getShortControlsSummary === 'function') {
      this.controlsBarEl.innerHTML = this.game.input.getShortControlsSummary();
    }
  }

  refreshQuickOptions() {
    if (this.optOutfit) {
      this.optOutfit.textContent = `OUTFIT: ${this.game.outfit.toUpperCase()}`;
      this.optOutfit.classList.toggle('active', this.game.outfit === OUTFITS.HOODIE);
    }
    if (this.optCrt) {
      this.optCrt.textContent = `CRT SCANLINES: ${this.game.renderer.crtEnabled ? 'ON' : 'OFF'}`;
      this.optCrt.classList.toggle('active', this.game.renderer.crtEnabled);
    }
    if (this.optMute) {
      const muted = typeof this.game.audio?.isMuted === 'function' ? this.game.audio.isMuted() : false;
      this.optMute.textContent = muted ? 'AUDIO SFX: OFF' : 'AUDIO SFX: ON';
      this.optMute.classList.toggle('active', !muted);
    }
  }

  render() {
    this._renderPresets();
    this.refreshQuickOptions();
    this._renderBindings();
    this._updateStatus();
  }

  _renderPresets() {
    if (!this.presetsEl) return;
    const activeId = this.game.input.getPresetId();
    this.presetsEl.innerHTML = '';

    for (const preset of Object.values(CONTROL_PRESETS)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `preset-card${activeId === preset.id ? ' active' : ''}`;
      btn.dataset.presetId = preset.id;
      btn.dataset.bindIgnore = 'true';

      const title = document.createElement('span');
      title.className = 'preset-name';
      title.textContent = preset.subtitle ? `${preset.name} (${preset.subtitle})` : preset.name;

      const desc = document.createElement('span');
      desc.className = 'preset-desc';
      desc.textContent = preset.description || preset.subtitle || '';

      btn.appendChild(title);
      btn.appendChild(desc);

      btn.addEventListener('click', () => {
        this._cancelListen();
        this.game.input.applyPreset(preset.id);
        this.game.audio?.playSfx?.(SFX.MENU_SELECT);
        this.render();
      });

      this.presetsEl.appendChild(btn);
    }
  }

  _renderBindings() {
    if (!this.bindingsEl) return;
    const bindings = this.game.input.getBindings();
    this.bindingsEl.innerHTML = '';

    for (const item of REBINDABLE_ACTIONS) {
      const codes = bindings[item.action] || [];
      const row = document.createElement('div');
      row.className = 'bind-row';

      const nameEl = document.createElement('span');
      nameEl.className = 'bind-action-name';
      nameEl.textContent = item.label;

      const slotsEl = document.createElement('div');
      slotsEl.className = 'bind-slots';

      for (let slot = 0; slot < 2; slot++) {
        const isListening =
          this._activeListen &&
          this._activeListen.action === item.action &&
          this._activeListen.slotIndex === slot;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `bind-btn${slot === 1 ? ' secondary' : ''}${isListening ? ' listening' : ''}`;
        btn.dataset.action = item.action;
        btn.dataset.slot = String(slot);

        if (isListening) {
          btn.textContent = 'Press key...';
        } else {
          const code = codes[slot];
          btn.textContent = code ? this.game.input.formatCode(code) : '\u2014';
        }

        btn.title = slot === 0
          ? `Rebind primary key/mouse for ${item.label}`
          : `Rebind alternate key/mouse for ${item.label}`;

        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          this._beginRebind(item, slot);
        });

        slotsEl.appendChild(btn);
      }

      row.appendChild(nameEl);
      row.appendChild(slotsEl);
      this.bindingsEl.appendChild(row);
    }
  }

  _beginRebind(item, slotIndex) {
    this._cancelListen();
    this._activeListen = { action: item.action, slotIndex, label: item.label };
    this.render();

    this.game.input.startListeningForBind((code, meta) => {
      const target = this._activeListen;
      this._activeListen = null;

      if (code && target) {
        this.game.input.setActionBinding(target.action, code, target.slotIndex);
        this.game.audio?.playSfx?.(SFX.MENU_SELECT);
      } else if (meta && meta.cancelled) {
        this.game.audio?.playSfx?.(SFX.MENU_BACK);
      }

      if (this.openState) {
        this.render();
      }
    });
  }

  _updateStatus() {
    if (!this.statusEl) return;
    if (this._activeListen) {
      this.statusEl.textContent = `Listening for "${this._activeListen.label}" — press any key or mouse click (Esc to cancel)`;
      this.statusEl.classList.add('listening');
    } else {
      const presetId = this.game.input.getPresetId();
      const presetLabel = presetId === 'custom'
        ? 'Custom Bindings'
        : (CONTROL_PRESETS[presetId]?.name || 'Custom');
      this.statusEl.textContent = `Active: ${presetLabel} — click any slot to rebind`;
      this.statusEl.classList.remove('listening');
    }
  }
}
