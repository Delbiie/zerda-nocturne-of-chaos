// ============================================================================
// Main Entrypoint — Zerda: Nocturne of Chaos
// Fixed-timestep 60Hz loop wiring art, engine, audio, gameplay & UI cleanly.
// ============================================================================

import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  FIXED_DT,
  MAX_DT,
  GAME_STATES,
  STAGE_ORDER,
  STAGE_META,
  OUTFITS,
  PICKUP_TYPES,
  SFX,
  MUSIC_TRACKS,
} from './constants.js';

import { initZerdaSprites } from './art/zerdaSprites.js';
import { initPortraits } from './art/zerdaPortraits.js';
import { initTileSprites } from './art/tileSprites.js';
import { initBgSprites } from './art/bgSprites.js';
import { initEnemySprites } from './art/enemySprites.js';
import { initBossSprites } from './art/bossSprites.js';

import { InputManager } from './engine/input.js';
import { Camera } from './engine/camera.js';
import { ParticleSystem } from './engine/particles.js';
import * as physics from './engine/physics.js';
import { Renderer } from './engine/renderer.js';

import { HUD } from './ui/hud.js';
import { MenuSystem } from './ui/menus.js';
import { SettingsModal } from './ui/settingsModal.js';

import { SoundEngine } from './audio/soundEngine.js';
import { LevelManager } from './levels/levelManager.js';
import { Player } from './entities/player.js';
import { EnemyManager } from './entities/enemies.js';
import { BossManager } from './entities/bosses.js';
import { ProjectileManager } from './entities/projectiles.js';
import { PickupManager } from './entities/pickups.js';

class ZerdaGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.renderer = new Renderer(this.canvas);
    this.input = new InputManager();
    this.input.bindCanvas?.(this.canvas);
    this.camera = new Camera(CANVAS_WIDTH, CANVAS_HEIGHT);
    this.particles = new ParticleSystem();
    this.hud = new HUD();
    this.menus = new MenuSystem();
    this.audio = new SoundEngine();
    this.settingsModal = null;

    this.level = new LevelManager();
    this.player = new Player(64, 160, { outfit: OUTFITS.RONIN });
    this.enemies = new EnemyManager();
    this.bosses = new BossManager();
    this.projectiles = new ProjectileManager();
    this.pickups = new PickupManager();

    this.gameState = GAME_STATES.TITLE;
    this.currentStageIndex = 0;
    this.outfit = OUTFITS.RONIN;
    this.score = 0;
    this.time = 0;

    this.hitstopTimer = 0;
    this.bossTriggered = false;
    this.stageClearDelay = 0;
    this.deathDelay = 0;

    this._accumulator = 0;
    this._lastTimestamp = 0;
    this._running = false;
  }

  init() {
    // Initialize all procedural pixel-art caches safely
    const artInits = [
      ['zerdaSprites', initZerdaSprites],
      ['zerdaPortraits', initPortraits],
      ['tileSprites', initTileSprites],
      ['bgSprites', initBgSprites],
      ['enemySprites', initEnemySprites],
      ['bossSprites', initBossSprites],
    ];
    for (const [name, fn] of artInits) {
      try {
        if (typeof fn === 'function') fn();
      } catch (err) {
        console.error(`[Init] Failed initializing ${name}:`, err);
      }
    }

    // Audio setup & first-gesture unlock
    try {
      this.audio.init();
    } catch (err) {
      console.warn('[Audio] init warning:', err);
    }

    this.input.onFirstGesture(() => {
      try {
        this.audio.unlock();
        if (this.gameState === GAME_STATES.TITLE) {
          this.audio.playMusic(MUSIC_TRACKS.TITLE);
        }
      } catch { /* ignore */ }
    });

    this.input.bindTouchButtons();
    this.settingsModal = new SettingsModal(this);
    this._bindChromeButtons();

    this.setState(GAME_STATES.TITLE);
    this._running = true;
    this._lastTimestamp = performance.now();
    requestAnimationFrame((ts) => this._loop(ts));
  }

  _bindChromeButtons() {
    const btnSettings = document.getElementById('btn-settings');
    const btnOutfit = document.getElementById('btn-outfit');
    const btnCrt = document.getElementById('btn-crt');
    const btnMute = document.getElementById('btn-mute');
    const btnFull = document.getElementById('btn-fullscreen');

    const refreshButtons = () => {
      if (btnSettings) {
        btnSettings.classList.toggle('active', !!this.settingsModal?.isOpen());
      }
      if (btnOutfit) {
        btnOutfit.textContent = `OUTFIT: ${this.outfit.toUpperCase()}`;
        btnOutfit.classList.toggle('active', this.outfit === OUTFITS.HOODIE);
      }
      if (btnCrt) {
        btnCrt.textContent = `CRT: ${this.renderer.crtEnabled ? 'ON' : 'OFF'}`;
        btnCrt.classList.toggle('active', this.renderer.crtEnabled);
      }
      if (btnMute) {
        const muted = typeof this.audio.isMuted === 'function' ? this.audio.isMuted() : false;
        btnMute.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
        btnMute.classList.toggle('active', muted);
      }
    };
    this._refreshChrome = refreshButtons;

    if (btnSettings) {
      btnSettings.addEventListener('click', () => {
        this.audio.unlock();
        if (this.settingsModal?.isOpen()) {
          this.closeSettings();
        } else {
          this.openSettings();
        }
        btnSettings.blur();
      });
    }

    if (btnOutfit) {
      btnOutfit.addEventListener('click', () => {
        this.audio.unlock();
        this.toggleOutfit();
        btnOutfit.blur();
      });
    }
    if (btnCrt) {
      btnCrt.addEventListener('click', () => {
        this.renderer.setCrtEnabled(!this.renderer.crtEnabled);
        refreshButtons();
        btnCrt.blur();
      });
    }
    if (btnMute) {
      btnMute.addEventListener('click', () => {
        this.audio.unlock();
        const muted = typeof this.audio.isMuted === 'function' ? this.audio.isMuted() : false;
        this.audio.setMuted(!muted);
        refreshButtons();
        btnMute.blur();
      });
    }
    if (btnFull) {
      btnFull.addEventListener('click', () => {
        const el = document.getElementById('game-shell');
        if (!document.fullscreenElement) {
          el?.requestFullscreen?.().catch(() => {});
        } else {
          document.exitFullscreen?.().catch(() => {});
        }
        btnFull.blur();
      });
    }
    refreshButtons();
  }

  openSettings() {
    this.settingsModal?.open();
    this._refreshChrome?.();
  }

  closeSettings() {
    this.settingsModal?.close();
    this._refreshChrome?.();
  }

  toggleOutfit() {
    this.outfit = this.outfit === OUTFITS.RONIN ? OUTFITS.HOODIE : OUTFITS.RONIN;
    if (this.player && typeof this.player.setOutfit === 'function') {
      this.player.setOutfit(this.outfit);
    } else if (this.player) {
      this.player.outfit = this.outfit;
    }
    this._refreshChrome?.();
    this.settingsModal?.refreshQuickOptions?.();
  }

  setState(nextState) {
    this.gameState = nextState;
    this.menus.resetTimers();

    if (nextState === GAME_STATES.TITLE) {
      this.audio.playMusic(MUSIC_TRACKS.TITLE);
    } else if (nextState === GAME_STATES.STAGE_CLEAR) {
      this.audio.playMusic(MUSIC_TRACKS.STAGE_CLEAR);
    } else if (nextState === GAME_STATES.VICTORY) {
      this.audio.playMusic(MUSIC_TRACKS.VICTORY);
    } else if (nextState === GAME_STATES.GAME_OVER) {
      this.audio.playMusic(MUSIC_TRACKS.GAME_OVER);
    }
  }

  startNewGame(stageIndex = 0) {
    this.score = 0;
    this.currentStageIndex = Math.max(0, Math.min(STAGE_ORDER.length - 1, stageIndex));
    this._loadStage(this.currentStageIndex, false);
  }

  restartStage() {
    this._loadStage(this.currentStageIndex, false);
  }

  respawnAtCheckpoint() {
    const respawn = this.level.getRespawnPoint();
    this.bossTriggered = false;
    this.deathDelay = 0;
    this.level.setBossGateLocked(false);
    this.camera.unlockArena();
    this.bosses.clear();
    this.projectiles.clear();
    this.pickups.clear();
    this.particles.clear();
    this.enemies.spawnFromLevel(this.level);

    this.player.reset(respawn.x, respawn.y, true);
    this.player.hp = this.player.maxHp;
    this.player.chaos = Math.max(40, this.player.chaos);
    this.player.setOutfit?.(this.outfit);
    this.camera.snapTo(this.player);

    const stageId = STAGE_ORDER[this.currentStageIndex];
    const meta = STAGE_META[stageId];
    this.audio.playMusic(meta.musicTrack);
    this.setState(GAME_STATES.PLAYING);
  }

  advanceToNextStage() {
    // Apply stage clear bonuses
    if (this.player) {
      this.score += Math.round(this.player.hp) * 20 + (this.player.hearts || 0) * 50;
    }
    if (this.currentStageIndex + 1 >= STAGE_ORDER.length) {
      this.setState(GAME_STATES.VICTORY);
      return;
    }
    this.currentStageIndex += 1;
    this._loadStage(this.currentStageIndex, true);
  }

  returnToTitle() {
    this.camera.unlockArena();
    this.bosses.clear();
    this.enemies.clear();
    this.projectiles.clear();
    this.pickups.clear();
    this.particles.clear();
    this.setState(GAME_STATES.TITLE);
  }

  _loadStage(stageIndex, keepStats = false) {
    const stageId = STAGE_ORDER[stageIndex] || STAGE_ORDER[0];
    const meta = STAGE_META[stageId];

    const stage = this.level.loadStage(stageId);
    this.bossTriggered = false;
    this.deathDelay = 0;
    this.stageClearDelay = 0;
    this.hitstopTimer = 0;

    this.particles.clear();
    this.projectiles.clear();
    this.pickups.clear();
    this.bosses.clear();
    this.enemies.spawnFromLevel(this.level);

    const spawn = stage.spawnPx || { x: 48, y: 176 };
    this.player.reset(spawn.x, spawn.y, keepStats);
    this.player.hp = this.player.maxHp;
    this.player.setOutfit?.(this.outfit);

    this.camera.unlockArena();
    this.camera.setWorldBounds(stage.pixelWidth, stage.pixelHeight);
    this.camera.snapTo(this.player);

    this.hud.showBanner(`${meta.stageNum}: ${meta.name.toUpperCase()}`, meta.subtitle, 2.8, meta.accentColor);
    this.audio.playMusic(meta.musicTrack);
    this.setState(GAME_STATES.PLAYING);
  }

  _buildWorldContext() {
    return {
      input: this.input,
      level: this.level,
      player: this.player,
      enemies: this.enemies,
      bosses: this.bosses,
      projectiles: this.projectiles,
      pickups: this.pickups,
      particles: this.particles,
      camera: this.camera,
      audio: this.audio,
      physics,
      time: this.time,
      score: this.score,
      hitstop: (sec = 0.05) => {
        this.hitstopTimer = Math.max(this.hitstopTimer, sec);
      },
      addScore: (pts) => {
        this.score += Math.round(pts || 0);
      },
      showBanner: (title, subtitle = '', duration = 2.4, color = '#fbbf24') => {
        this.hud.showBanner(title, subtitle, duration, color);
      },
      onBossDefeated: (boss) => {
        this.level.setBossGateLocked(false);
        this.camera.unlockArena();
        this.camera.shake(9, 0.55);
        this.camera.flash('#ffffff', 0.35, 0.8);
        this.audio.playSfx(SFX.BOSS_EXPLODE);
        this.score += 5000;

        const bx = boss ? boss.x + (boss.w || 48) * 0.5 : this.player.x + 40;
        const by = boss ? boss.y + (boss.h || 48) * 0.5 : this.player.y - 20;
        this.particles.emitShockwave(bx, by, '#fbbf24', 96, 0.55);
        this.particles.emitChaosFlames(bx, by, 28);
        this.particles.emitText(bx, by - 16, 'BOSS DEFEATED!', '#fbbf24', 1.2);

        // Drop glowing Stage Orb to complete stage!
        this.pickups.spawn(PICKUP_TYPES.STAGE_ORB, bx, by - 12, { vx: 0, vy: -120 });
      },
      onStageClear: () => {
        if (this.gameState !== GAME_STATES.PLAYING) return;
        this.audio.playSfx(SFX.STAGE_CLEAR);
        this.camera.flash('#fef08a', 0.35, 0.65);
        if (this.currentStageIndex >= STAGE_ORDER.length - 1) {
          this.score += Math.round(this.player.hp) * 20 + (this.player.hearts || 0) * 50;
          this.setState(GAME_STATES.VICTORY);
        } else {
          this.setState(GAME_STATES.STAGE_CLEAR);
        }
      },
    };
  }

  _checkBossTrigger(world) {
    if (this.bossTriggered) return;
    const stage = this.level.getCurrentStage();
    if (!stage || !stage.bossTriggerPx || !stage.bossType) return;

    const playerCx = this.player.x + this.player.w * 0.5;
    if (playerCx >= stage.bossTriggerPx) {
      this.bossTriggered = true;
      this.level.setBossGateLocked(true);
      if (stage.bossArenaPx) {
        this.camera.lockArena(stage.bossArenaPx);
      }

      const meta = STAGE_META[stage.theme] || STAGE_META.courtyard;
      const bSpawn = stage.bossSpawnPx || { x: stage.bossTriggerPx + 180, y: this.player.y + this.player.h };
      this.bosses.spawnBoss(stage.bossType, bSpawn.x, bSpawn.y, stage.bossArenaPx);

      this.audio.playSfx(SFX.BOSS_ROAR);
      this.audio.playMusic(meta.bossMusicTrack || MUSIC_TRACKS.BOSS);
      this.camera.shake(6, 0.4);
      this.hud.showBanner(
        (meta.bossName || 'STAGE GUARDIAN').toUpperCase(),
        'GUARDIAN OF THE ECLIPSE',
        2.6,
        '#fb7185'
      );
    }
  }

  _step(dt) {
    this.time += dt;
    if (this.settingsModal && this.settingsModal.isOpen()) {
      return;
    }
    this.input.update();

    if (this.gameState !== GAME_STATES.PLAYING) {
      this.menus.update(dt, this);
      return;
    }

    // Pause / Outfit quick toggles during gameplay
    if (this.input.wasPressed('pause')) {
      this.audio.playSfx(SFX.MENU_MOVE);
      this.menus.pauseIndex = 0;
      this.setState(GAME_STATES.PAUSED);
      return;
    }
    if (this.input.wasPressed('outfitToggle')) {
      this.toggleOutfit();
      this.audio.playSfx(SFX.MENU_MOVE);
      this.particles.emitText(
        this.player.x + this.player.w * 0.5,
        this.player.y - 8,
        `${this.outfit.toUpperCase()}!`,
        '#00f0ff',
        1
      );
    }

    // Brief hitstop freeze for juicy katana impacts & parries
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.camera.update(dt, this.player);
      this.particles.update(dt * 0.25);
      return;
    }

    const world = this._buildWorldContext();

    // 1. Update player
    this.player.update(dt, world);

    // 2. Check melee hits against candles & breakable walls (Wall Ramen!)
    const atkBox = this.player.getAttackHitbox();
    if (atkBox) {
      this.level.hitTileAtBox(atkBox, world);
    }

    // 3. Checkpoints
    this.level.checkCheckpoint(this.player, world);

    // 4. Boss trigger
    this._checkBossTrigger(world);

    // 5. Enemies & Bosses update + melee hit checks
    this.enemies.update(dt, world);
    this.enemies.checkPlayerAttacks(this.player, world);

    this.bosses.update(dt, world);
    this.bosses.checkPlayerAttacks(this.player, world);

    // 6. Projectiles & Pickups
    this.projectiles.update(dt, world);
    this.pickups.update(dt, world);

    // 7. Particles, Camera & HUD
    this.particles.update(dt);
    this.camera.update(dt, this.player);
    const bossHud = this.bosses.getHudInfo ? this.bosses.getHudInfo() : null;
    this.hud.update(dt, this.player, bossHud);

    // 8. Check player defeat -> Game Over
    if (this.player.dead) {
      this.deathDelay += dt;
      if (this.deathDelay >= 1.55) {
        this.menus.gameOverIndex = 0;
        this.setState(GAME_STATES.GAME_OVER);
      }
    }
  }

  _render() {
    const ctx = this.renderer.ctx;

    if (
      this.gameState === GAME_STATES.TITLE ||
      this.gameState === GAME_STATES.STAGE_SELECT ||
      this.gameState === GAME_STATES.STANCE_DOJO ||
      this.gameState === GAME_STATES.VICTORY
    ) {
      this.menus.draw(ctx, this);
      return;
    }

    // Render live game world + HUD (also behind PAUSED / STAGE_CLEAR / GAME_OVER)
    const world = this._buildWorldContext();
    this.renderer.renderWorld(world);
    this.hud.draw(ctx, world);

    if (
      this.gameState === GAME_STATES.PAUSED ||
      this.gameState === GAME_STATES.STAGE_CLEAR ||
      this.gameState === GAME_STATES.GAME_OVER
    ) {
      this.menus.draw(ctx, this);
    }
  }

  _loop(timestamp) {
    if (!this._running) return;
    const rawDt = Math.min(MAX_DT, Math.max(0, (timestamp - this._lastTimestamp) / 1000));
    this._lastTimestamp = timestamp;
    this._accumulator += rawDt;

    try {
      while (this._accumulator >= FIXED_DT) {
        this._step(FIXED_DT);
        this._accumulator -= FIXED_DT;
      }
      this._render();
    } catch (err) {
      console.error('[GameLoop] Error:', err);
    }

    requestAnimationFrame((ts) => this._loop(ts));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const game = new ZerdaGame();
  window.__ZERDA_GAME__ = game;
  game.init();
});
