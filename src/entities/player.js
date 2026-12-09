// ============================================================================
// Zerda: Nocturne of Chaos — Player Entity & 25-Stance Finite State Machine
// ============================================================================

import {
  TILE_SIZE,
  GRAVITY,
  MAX_FALL_SPEED,
  WATER_GRAVITY,
  TILES,
  PLAYER_STATES,
  PLAYER_STATE_META,
  OUTFITS,
  PORTRAIT_MOODS,
  SUBWEAPONS,
  SUBWEAPON_INFO,
  PROJECTILE_TYPES,
  SFX,
  PALETTE,
} from '../constants.js';
import { drawZerda } from '../art/zerdaSprites.js';
import {
  moveAndCollide,
  isOnGround,
  isInWater,
  checkHazardOverlap,
  findNearbyStair,
} from '../engine/physics.js';

const STAND_W = 14;
const STAND_H = 30;
const CROUCH_H = 18;

// Movement & feel tuning (SotN-inspired crisp responsiveness)
const RUN_SPEED = 148;
const WATER_RUN_SPEED = 100;
const GROUND_ACCEL = 1280;
const GROUND_DECEL = 1450;
const AIR_ACCEL = 940;
const AIR_DECEL = 420;

const JUMP_VEL = -308;
const WATER_JUMP_VEL = -238;
const DOUBLE_JUMP_VEL = -286;
const WING_GLIDE_FALL = 64;
const WING_GLIDE_SPEED = 128;

const COYOTE_TIME = 6 / 60;         // 6 frames
const JUMP_BUFFER_TIME = 6 / 60;    // 6 frames
const ATTACK_BUFFER_TIME = 8 / 60;  // 8 frames
const PARRY_WINDOW = 10 / 60;       // 10 frames perfect parry

const SLIDE_SPEED = 232;
const SLIDE_DURATION = 0.34;
const BACKDASH_SPEED = 240;
const BACKDASH_DURATION = 0.22;
const BACKDASH_IFRAMES = 0.16;
const BACKDASH_COOLDOWN = 0.26;

const WATER_FORM_COST = 15;
const WATER_FORM_DRAIN = 28;        // MP per second
const WATER_FORM_MIN_TIME = 0.26;
const WATER_FORM_MAX_TIME = 1.05;
const WATER_FORM_SPEED = 270;
const WATER_FORM_SWIM_SPEED = 215;

const CHAOS_BURST_COST = 60;
const CHAOS_BURST_DURATION = 0.48;
const CHAOS_REGEN_PER_SEC = 3.5;

const STAIR_SPEED = 76;

export class Player {
  constructor(feetX = 48, feetY = 160, options = {}) {
    this.w = STAND_W;
    this.h = STAND_H;
    this.x = feetX - this.w * 0.5;
    this.y = feetY - this.h;

    this.vx = 0;
    this.vy = 0;
    this.facing = options.facing || 1;
    this.onGround = false;
    this.onPlatform = false;
    this.inWater = false;
    this.onStairs = false;

    this.state = PLAYER_STATES.IDLE;
    this.animFrame = 0;
    this.animTimer = 0;
    this.stateTimer = 0;

    // RPG-lite stats
    this.maxHp = options.maxHp || 100;
    this.hp = options.hp ?? this.maxHp;
    this.maxChaos = options.maxChaos || 100;
    this.chaos = options.chaos ?? this.maxChaos;
    this.maxHearts = 99;
    this.hearts = options.hearts ?? 20;

    this.level = options.level || 1;
    this.xp = options.xp || 0;
    this.xpToNext = options.xpToNext || 100;
    this.atk = options.atk || 14;
    this.score = options.score || 0;

    this.subweapon = options.subweapon || SUBWEAPONS.CHAOS_WAVE;
    this.outfit = options.outfit || OUTFITS.RONIN;

    this.invulnTimer = 0;
    this.flashTimer = 0;
    this.dead = false;

    // Internal gameplay timers & flags
    this._coyoteTimer = 0;
    this._jumpBufferTimer = 0;
    this._attackBufferTimer = 0;
    this._hasDoubleJumped = false;
    this._dropThroughTimer = 0;

    this._backdashCooldown = 0;
    this._afterimageTimer = 0;
    this._featherTimer = 0;
    this._dustTimer = 0;
    this._waterParticleTimer = 0;

    this._attackId = 0;
    this._comboQueued = false;
    this._comboWindowTimer = 0;
    this._subweaponFired = false;
    this._chaosWaveFired = false;
    this._plungeLandTimer = 0;
    this._waterHitTick = 0;

    this._guardTimer = 0;
    this._stairType = 0;
    this._stairAttackReturn = false;

    this._tauntStyleCooldown = 0;
    this._noHeartsCooldown = 0;
    this._bossActive = false;

    // Portrait mood timers
    this._hurtMoodTimer = 0;
    this._ramenMoodTimer = 0;
    this._chaosMoodTimer = 0;
    this._happyMoodTimer = 0;
    this._angryMoodTimer = 0;
    this._levelUpRingTimer = 0;
  }

  get feetX() {
    return this.x + this.w * 0.5;
  }

  get feetY() {
    return this.y + this.h;
  }

  reset(feetX, feetY, keepStats = false) {
    this.w = STAND_W;
    this.h = STAND_H;
    this.x = feetX - this.w * 0.5;
    this.y = feetY - this.h;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.onGround = false;
    this.onPlatform = false;
    this.inWater = false;
    this.onStairs = false;
    this._stairType = 0;
    this._stairAttackReturn = false;

    this.dead = false;
    this.invulnTimer = 0.6;
    this.flashTimer = 0;

    this._coyoteTimer = 0;
    this._jumpBufferTimer = 0;
    this._attackBufferTimer = 0;
    this._hasDoubleJumped = false;
    this._dropThroughTimer = 0;
    this._backdashCooldown = 0;
    this._comboQueued = false;
    this._comboWindowTimer = 0;
    this._guardTimer = 0;

    this._hurtMoodTimer = 0;
    this._ramenMoodTimer = 0;
    this._chaosMoodTimer = 0;
    this._happyMoodTimer = 0;
    this._angryMoodTimer = 0;
    this._levelUpRingTimer = 0;

    if (!keepStats) {
      this.maxHp = 100;
      this.hp = 100;
      this.maxChaos = 100;
      this.chaos = 100;
      this.hearts = 20;
      this.level = 1;
      this.xp = 0;
      this.xpToNext = 100;
      this.atk = 14;
      this.score = 0;
      this.subweapon = SUBWEAPONS.CHAOS_WAVE;
    } else {
      this.hp = this.maxHp;
      this.chaos = this.maxChaos;
      if (this.hearts < 10) this.hearts = 10;
    }

    this._setState(PLAYER_STATES.IDLE);
  }

  _setHeight(newH) {
    if (this.h === newH) return;
    this.y += (this.h - newH);
    this.h = newH;
  }

  _canStandUp(level) {
    if (this.h === STAND_H || !level) return true;
    const diff = STAND_H - this.h;
    const testTop = this.y - diff;
    const minTx = Math.floor((this.x + 1) / TILE_SIZE);
    const maxTx = Math.floor((this.x + this.w - 1) / TILE_SIZE);
    const minTy = Math.floor(testTop / TILE_SIZE);
    const maxTy = Math.floor((this.y + 1) / TILE_SIZE);
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        if (level.isSolid(tx, ty)) return false;
      }
    }
    return true;
  }

  _isOnPlatformOnly(level) {
    if (!level) return false;
    const probeY = this.y + this.h + 1;
    const ty = Math.floor(probeY / TILE_SIZE);
    const minTx = Math.floor((this.x + 1) / TILE_SIZE);
    const maxTx = Math.floor((this.x + this.w - 1) / TILE_SIZE);
    let hasPlatform = false;
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (level.isSolid(tx, ty)) return false;
      if (level.isPlatform(tx, ty)) hasPlatform = true;
    }
    return hasPlatform;
  }

  _setState(nextState) {
    if (this.state === nextState && nextState !== PLAYER_STATES.ATTACK_1 && nextState !== PLAYER_STATES.HURT) {
      return;
    }
    this.state = nextState;
    this.animFrame = 0;
    this.animTimer = 0;
    this.stateTimer = 0;

    // Adjust hitbox height based on stance
    if (
      nextState === PLAYER_STATES.CROUCH ||
      nextState === PLAYER_STATES.SLIDE ||
      nextState === PLAYER_STATES.ATTACK_CROUCH
    ) {
      this._setHeight(CROUCH_H);
    } else {
      this._setHeight(STAND_H);
    }

    // New attack ID for fresh swing/hitboxes
    if (
      nextState === PLAYER_STATES.ATTACK_1 ||
      nextState === PLAYER_STATES.ATTACK_2 ||
      nextState === PLAYER_STATES.ATTACK_3 ||
      nextState === PLAYER_STATES.ATTACK_CROUCH ||
      nextState === PLAYER_STATES.ATTACK_AIR ||
      nextState === PLAYER_STATES.ATTACK_PLUNGE ||
      nextState === PLAYER_STATES.SLIDE ||
      nextState === PLAYER_STATES.PARRY_COUNTER ||
      nextState === PLAYER_STATES.WATER_FORM ||
      nextState === PLAYER_STATES.CHAOS_BURST
    ) {
      this._attackId++;
    }
  }

  _advanceAnim(dt) {
    const meta = PLAYER_STATE_META[this.state];
    if (!meta) return;
    this.animTimer += dt;
    const frameDur = 1 / Math.max(1, meta.fps);
    while (this.animTimer >= frameDur) {
      this.animTimer -= frameDur;
      if (meta.loop) {
        this.animFrame = (this.animFrame + 1) % meta.frames;
      } else if (this.animFrame < meta.frames - 1) {
        this.animFrame++;
      }
    }
  }

  // --------------------------------------------------------------------------
  // Public Stat & Combat Helpers
  // --------------------------------------------------------------------------
  setSubweapon(subweaponId) {
    if (SUBWEAPON_INFO[subweaponId]) {
      this.subweapon = subweaponId;
    }
  }

  setOutfit(outfit) {
    if (outfit === OUTFITS.RONIN || outfit === OUTFITS.HOODIE) {
      this.outfit = outfit;
    }
  }

  addChaos(amount) {
    this.chaos = Math.max(0, Math.min(this.maxChaos, this.chaos + amount));
  }

  addHearts(amount) {
    this.hearts = Math.max(0, Math.min(this.maxHearts, this.hearts + amount));
  }

  heal(amount, isRamen = false, world = null) {
    if (this.dead) return;
    const healed = Math.max(0, Math.min(this.maxHp - this.hp, Math.round(amount)));
    this.hp = Math.min(this.maxHp, this.hp + Math.round(amount));

    if (isRamen) {
      this._ramenMoodTimer = 2.4;
      this.invulnTimer = Math.max(this.invulnTimer, 0.55);
      if (this.onGround && !this.onStairs) {
        this._setState(PLAYER_STATES.RAMEN_HEAL);
        this.vx *= 0.25;
      }
      world?.audio?.playSfx(SFX.RAMEN_HEAL);
      world?.particles?.emitSteam?.(this.feetX, this.y + 4, 12);
      world?.particles?.emitText(
        this.feetX,
        this.y - 8,
        `+${healed || Math.round(amount)} RAMEN!`,
        '#fde047',
        1.15
      );
    } else if (healed > 0) {
      world?.particles?.emitText(this.feetX, this.y - 6, `+${healed} HP`, '#4ade80', 1);
    }
  }

  addXp(amount, world = null) {
    if (this.dead || amount <= 0) return;
    this.xp += amount;
    let leveledUp = false;
    while (this.xp >= this.xpToNext) {
      this.xp -= this.xpToNext;
      this.level += 1;
      this.xpToNext = Math.round(100 * Math.pow(1.36, this.level - 1));
      this.maxHp += 15;
      this.hp = Math.min(this.maxHp, this.hp + 25);
      this.maxChaos += 10;
      this.chaos = Math.min(this.maxChaos, this.chaos + 35);
      this.atk += 3;
      leveledUp = true;
    }
    if (leveledUp) {
      this._happyMoodTimer = 1.8;
      this._levelUpRingTimer = 0.75;
      world?.audio?.playSfx(SFX.LEVEL_UP);
      world?.particles?.emitShockwave(this.feetX, this.y + this.h * 0.5, PALETTE.GOLD, 44);
      world?.particles?.emitBurst(this.feetX, this.y + this.h * 0.5, {
        count: 22,
        colors: [PALETTE.GOLD, '#ffffff', '#fde047'],
        speedMin: 40,
        speedMax: 120,
        vyBias: -55,
        lifeMin: 0.35,
        lifeMax: 0.7,
        sizeMin: 2,
        sizeMax: 3,
      });
      world?.particles?.emitText(this.feetX, this.y - 12, `LV ${this.level} UP!`, PALETTE.GOLD, 1.25);
    }
  }

  isParryActive() {
    return this.state === PLAYER_STATES.GUARD && this._guardTimer <= PARRY_WINDOW;
  }

  triggerParry(sourceX, world, reflectedProjectile = null) {
    if (sourceX != null) {
      this.facing = sourceX >= this.feetX ? 1 : -1;
    }
    this._setState(PLAYER_STATES.PARRY_COUNTER);
    this.vx = this.facing * 65;
    this.vy = 0;
    this.invulnTimer = Math.max(this.invulnTimer, 0.42);
    this.flashTimer = 0.14;
    this._angryMoodTimer = 0.9;
    this.addChaos(20);
    world?.addScore?.(150);
    world?.hitstop?.(0.075);
    world?.audio?.playSfx(SFX.PARRY);
    world?.camera?.shake(4, 0.16);
    world?.camera?.flash('#00f0ff', 0.12, 0.35);

    const sparkX = this.feetX + this.facing * 12;
    const sparkY = this.y + this.h * 0.42;
    world?.particles?.emitShockwave(sparkX, sparkY, PALETTE.CHAOS_CYAN, 32);
    world?.particles?.emitHitSparks?.(sparkX, sparkY, PALETTE.CHAOS_CYAN, 16);
    world?.particles?.emitText(
      this.feetX,
      this.y - 10,
      reflectedProjectile ? 'PARRY REFLECT!' : 'PARRY! +20MP',
      PALETTE.CHAOS_CYAN,
      1.15
    );
  }

  onAttackHit(world, isPlunge = false) {
    this.addChaos(isPlunge ? 8 : 6);
    if (isPlunge && this.state === PLAYER_STATES.ATTACK_PLUNGE) {
      this._triggerPlungeBounce(world);
    }
  }

  _triggerPlungeBounce(world) {
    this.vy = -278;
    this._hasDoubleJumped = false;
    this.invulnTimer = Math.max(this.invulnTimer, 0.16);
    this._setState(PLAYER_STATES.JUMP);
    world?.audio?.playSfx(SFX.HIT_HEAVY);
    world?.particles?.emitBurst(this.feetX, this.feetY, {
      count: 10,
      color: PALETTE.CHAOS_CYAN,
      speed: 85,
      life: 0.28,
      size: 2,
    });
  }

  takeDamage(amount, sourceX, world) {
    if (this.dead) return false;

    // Invulnerability states (Water Form, Backdash i-frames, Chaos Burst, Parry Counter, post-hit)
    if (
      this.invulnTimer > 0 ||
      this.state === PLAYER_STATES.WATER_FORM ||
      this.state === PLAYER_STATES.CHAOS_BURST ||
      this.state === PLAYER_STATES.PARRY_COUNTER
    ) {
      return false;
    }

    // Check Guard & Perfect Parry
    if (this.state === PLAYER_STATES.GUARD) {
      const fromFront =
        sourceX == null ||
        (this.facing === 1 && sourceX >= this.feetX - 6) ||
        (this.facing === -1 && sourceX <= this.feetX + 6);

      if (this.isParryActive()) {
        this.triggerParry(sourceX, world);
        return false;
      }

      if (fromFront) {
        const reduced = Math.max(1, Math.round(amount * 0.3));
        this.hp = Math.max(0, this.hp - reduced);
        this.invulnTimer = 0.32;
        this.flashTimer = 0.1;
        this.vx = -this.facing * 95;
        world?.audio?.playSfx(SFX.GUARD);
        world?.camera?.shake(2.5, 0.1);
        world?.particles?.emitHitSparks?.(this.feetX + this.facing * 8, this.y + this.h * 0.45, '#93c5fd', 10);
        world?.particles?.emitText(this.feetX, this.y - 6, `GUARD -${reduced}`, '#93c5fd', 0.9);
        if (this.hp <= 0) {
          this._die(world);
        }
        return true;
      }
    }

    // Full hit
    const dmg = Math.max(1, Math.round(amount));
    this.hp = Math.max(0, this.hp - dmg);
    this.invulnTimer = 1.0; // 60 frames
    this.flashTimer = 0.2;
    this._hurtMoodTimer = 0.95;
    this.onStairs = false;
    this._stairAttackReturn = false;

    const knockDir = sourceX != null ? (this.feetX >= sourceX ? 1 : -1) : -this.facing;
    this.vx = knockDir * 125;
    this.vy = -178;

    world?.camera?.shake(5.5, 0.24);
    world?.particles?.emitBurst(this.feetX, this.y + this.h * 0.45, {
      count: 14,
      colors: [PALETTE.CRIMSON, '#fb7185', '#ffffff'],
      speedMin: 50,
      speedMax: 135,
      lifeMin: 0.2,
      lifeMax: 0.4,
      sizeMin: 1,
      sizeMax: 3,
    });
    world?.particles?.emitText(this.feetX, this.y - 8, `-${dmg}`, '#fb7185', 1.05);

    if (this.hp <= 0) {
      this._die(world);
    } else {
      this._setState(PLAYER_STATES.HURT);
      world?.audio?.playSfx(SFX.HURT);
      world?.hitstop?.(0.04);
    }

    return true;
  }

  _die(world) {
    if (this.dead) return;
    this.dead = true;
    this.hp = 0;
    this.onStairs = false;
    this.vx = -this.facing * 55;
    this.vy = -140;
    this._setState(PLAYER_STATES.DEAD);
    world?.audio?.playSfx(SFX.DEATH);
    world?.camera?.shake(7, 0.35);
    world?.particles?.emitBurst(this.feetX, this.y + this.h * 0.5, {
      count: 26,
      colors: [PALETTE.CRIMSON, '#991b1b', '#fb7185'],
      speedMin: 35,
      speedMax: 120,
      vyBias: -40,
      lifeMin: 0.45,
      lifeMax: 0.9,
      sizeMin: 2,
      sizeMax: 4,
    });
  }

  getHitbox() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  getAttackHitbox() {
    const f = this.facing;
    const fx = this.feetX;

    switch (this.state) {
      case PLAYER_STATES.ATTACK_1:
        if (this.animFrame >= 1 && this.animFrame <= 2) {
          return {
            x: f === 1 ? fx + 2 : fx - 38,
            y: this.y + 4,
            w: 36,
            h: 22,
            damage: Math.round(this.atk * 1.0),
            knockback: 115,
            isChaos: false,
            isPlunge: false,
            attackId: this._attackId,
          };
        }
        return null;

      case PLAYER_STATES.ATTACK_2:
        if (this.animFrame >= 1 && this.animFrame <= 2) {
          return {
            x: f === 1 ? fx : fx - 40,
            y: this.y + 2,
            w: 40,
            h: 24,
            damage: Math.round(this.atk * 1.22),
            knockback: 130,
            isChaos: false,
            isPlunge: false,
            attackId: this._attackId,
          };
        }
        return null;

      case PLAYER_STATES.ATTACK_3:
        if (this.animFrame >= 1 && this.animFrame <= 3) {
          return {
            x: f === 1 ? fx - 2 : fx - 46,
            y: this.y - 6,
            w: 48,
            h: 36,
            damage: Math.round(this.atk * 1.75),
            knockback: 205,
            isChaos: true,
            isPlunge: false,
            attackId: this._attackId,
          };
        }
        return null;

      case PLAYER_STATES.ATTACK_CROUCH:
        if (this.animFrame >= 1 && this.animFrame <= 2) {
          return {
            x: f === 1 ? fx + 2 : fx - 38,
            y: this.y + 2,
            w: 36,
            h: 15,
            damage: Math.round(this.atk * 0.95),
            knockback: 105,
            isChaos: false,
            isPlunge: false,
            attackId: this._attackId,
          };
        }
        return null;

      case PLAYER_STATES.ATTACK_AIR:
        if (this.animFrame >= 1 && this.animFrame <= 2) {
          return {
            x: f === 1 ? fx - 2 : fx - 38,
            y: this.y + 1,
            w: 40,
            h: 28,
            damage: Math.round(this.atk * 1.1),
            knockback: 120,
            isChaos: false,
            isPlunge: false,
            attackId: this._attackId,
          };
        }
        return null;

      case PLAYER_STATES.ATTACK_PLUNGE:
        return {
          x: fx - 12,
          y: this.y + 10,
          w: 24,
          h: 26,
          damage: Math.round(this.atk * 1.35),
          knockback: 135,
          isChaos: false,
          isPlunge: true,
          attackId: this._attackId,
        };

      case PLAYER_STATES.SLIDE:
        if (this.stateTimer < SLIDE_DURATION - 0.05) {
          return {
            x: f === 1 ? this.x + 2 : this.x - 10,
            y: this.y + 4,
            w: this.w + 8,
            h: this.h - 4,
            damage: Math.max(5, Math.round(this.atk * 0.65)),
            knockback: 95,
            isChaos: false,
            isPlunge: false,
            attackId: this._attackId,
          };
        }
        return null;

      case PLAYER_STATES.PARRY_COUNTER:
        if (this.animFrame >= 1 && this.animFrame <= 3) {
          return {
            x: f === 1 ? fx - 6 : fx - 44,
            y: this.y - 4,
            w: 50,
            h: 34,
            damage: Math.round(this.atk * 2.2),
            knockback: 220,
            isChaos: true,
            isPlunge: false,
            attackId: this._attackId,
          };
        }
        return null;

      case PLAYER_STATES.WATER_FORM:
        return {
          x: this.x - 6,
          y: this.y - 2,
          w: this.w + 12,
          h: this.h + 2,
          damage: Math.round(this.atk * 0.9),
          knockback: 145,
          isChaos: false,
          isPlunge: false,
          attackId: this._attackId,
        };

      case PLAYER_STATES.CHAOS_BURST:
        if (this.stateTimer >= 0.1 && this.stateTimer <= 0.34) {
          return {
            x: fx - 38,
            y: this.y - 16,
            w: 76,
            h: this.h + 24,
            damage: Math.round(this.atk * 2.1),
            knockback: 235,
            isChaos: true,
            isPlunge: false,
            attackId: this._attackId,
          };
        }
        return null;

      default:
        return null;
    }
  }

  getPortraitMood() {
    if (
      this.dead ||
      this.state === PLAYER_STATES.HURT ||
      this._hurtMoodTimer > 0 ||
      this.hp <= this.maxHp * 0.22
    ) {
      return PORTRAIT_MOODS.HURT;
    }
    if (this.state === PLAYER_STATES.RAMEN_HEAL || this._ramenMoodTimer > 0) {
      return PORTRAIT_MOODS.RAMEN;
    }
    if (this.state === PLAYER_STATES.CHAOS_BURST || this._chaosMoodTimer > 0) {
      return PORTRAIT_MOODS.CHAOS;
    }
    if (this.state === PLAYER_STATES.WATER_FORM) {
      return PORTRAIT_MOODS.WATER;
    }
    if (this.state === PLAYER_STATES.TAUNT || this._happyMoodTimer > 0) {
      return PORTRAIT_MOODS.HAPPY;
    }
    if (
      this.state === PLAYER_STATES.ATTACK_3 ||
      this.state === PLAYER_STATES.PARRY_COUNTER ||
      this._angryMoodTimer > 0
    ) {
      return PORTRAIT_MOODS.ANGRY;
    }
    if (
      this.state === PLAYER_STATES.GUARD ||
      this.state === PLAYER_STATES.ATTACK_1 ||
      this.state === PLAYER_STATES.ATTACK_2 ||
      this.state === PLAYER_STATES.ATTACK_AIR ||
      this.state === PLAYER_STATES.ATTACK_PLUNGE ||
      this.state === PLAYER_STATES.SUBWEAPON ||
      this._bossActive
    ) {
      return PORTRAIT_MOODS.SERIOUS;
    }
    return PORTRAIT_MOODS.NORMAL;
  }

  // --------------------------------------------------------------------------
  // Main Update Loop
  // --------------------------------------------------------------------------
  update(dt, world) {
    const input = world?.input;
    const level = world?.level;
    this._bossActive = !!world?.bosses?.isActive?.();

    // Tick cooldowns & mood timers
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);
    if (this._backdashCooldown > 0) this._backdashCooldown = Math.max(0, this._backdashCooldown - dt);
    if (this._dropThroughTimer > 0) this._dropThroughTimer = Math.max(0, this._dropThroughTimer - dt);
    if (this._tauntStyleCooldown > 0) this._tauntStyleCooldown = Math.max(0, this._tauntStyleCooldown - dt);
    if (this._noHeartsCooldown > 0) this._noHeartsCooldown = Math.max(0, this._noHeartsCooldown - dt);
    if (this._comboWindowTimer > 0) this._comboWindowTimer = Math.max(0, this._comboWindowTimer - dt);

    if (this._hurtMoodTimer > 0) this._hurtMoodTimer = Math.max(0, this._hurtMoodTimer - dt);
    if (this._ramenMoodTimer > 0) this._ramenMoodTimer = Math.max(0, this._ramenMoodTimer - dt);
    if (this._chaosMoodTimer > 0) this._chaosMoodTimer = Math.max(0, this._chaosMoodTimer - dt);
    if (this._happyMoodTimer > 0) this._happyMoodTimer = Math.max(0, this._happyMoodTimer - dt);
    if (this._angryMoodTimer > 0) this._angryMoodTimer = Math.max(0, this._angryMoodTimer - dt);
    if (this._levelUpRingTimer > 0) this._levelUpRingTimer = Math.max(0, this._levelUpRingTimer - dt);

    this.stateTimer += dt;

    // Dead state: collapse with gravity & stop
    if (this.dead || this.state === PLAYER_STATES.DEAD) {
      this.vy = Math.min(MAX_FALL_SPEED, this.vy + GRAVITY * dt);
      this.vx *= Math.max(0, 1 - dt * 3.5);
      const col = moveAndCollide(this, dt, level);
      if (col.hitBottom) this.vx = 0;
      this._advanceAnim(dt);
      return;
    }

    // Passive Chaos MP regen (paused while draining Water Form)
    if (this.state !== PLAYER_STATES.WATER_FORM && this.state !== PLAYER_STATES.CHAOS_BURST) {
      this.addChaos(CHAOS_REGEN_PER_SEC * dt);
    }

    // Environment checks
    const prevInWater = this.inWater;
    this.inWater = isInWater(this, level);
    if (this.inWater !== prevInWater) {
      world?.particles?.emitWaterSplash(this.feetX, this.y + this.h * 0.5, 8);
      if (this.inWater) {
        this.vy *= 0.45;
      }
    }

    // Input buffers
    if (input?.wasPressed('jump')) {
      this._jumpBufferTimer = JUMP_BUFFER_TIME;
    } else if (this._jumpBufferTimer > 0) {
      this._jumpBufferTimer = Math.max(0, this._jumpBufferTimer - dt);
    }

    if (input?.wasPressed('attack')) {
      this._attackBufferTimer = ATTACK_BUFFER_TIME;
    } else if (this._attackBufferTimer > 0) {
      this._attackBufferTimer = Math.max(0, this._attackBufferTimer - dt);
    }

    if (this.onGround) {
      this._coyoteTimer = COYOTE_TIME;
      this._hasDoubleJumped = false;
    } else if (this._coyoteTimer > 0) {
      this._coyoteTimer = Math.max(0, this._coyoteTimer - dt);
    }

    // Update current state
    this._updateState(dt, input, level, world);

    // Physics integration (skipped for CLIMB_STAIRS which handles its own diagonal movement)
    if (this.state !== PLAYER_STATES.CLIMB_STAIRS) {
      const prevOnGround = this.onGround;
      const preFallVy = this.vy;

      const col = moveAndCollide(this, dt, level, {
        dropThrough: this._dropThroughTimer > 0,
      });

      this.onGround = col.hitBottom || (this.vy >= 0 && isOnGround(this, level, this._dropThroughTimer > 0));
      this.onPlatform = this.onGround && this._isOnPlatformOnly(level);

      // Landing feedback & air-state transitions
      if (this.onGround && !prevOnGround) {
        this._hasDoubleJumped = false;
        if (preFallVy > 180) {
          world?.audio?.playSfx(SFX.LAND);
          world?.particles?.emitDust?.(this.feetX, this.feetY, 5, this.facing);
        }
        if (this.state === PLAYER_STATES.ATTACK_PLUNGE) {
          this._onPlungeLand(world);
        } else if (
          this.state === PLAYER_STATES.JUMP ||
          this.state === PLAYER_STATES.DOUBLE_JUMP_WING ||
          this.state === PLAYER_STATES.WING_GLIDE ||
          this.state === PLAYER_STATES.FALL ||
          this.state === PLAYER_STATES.ATTACK_AIR
        ) {
          const moveX = this._getMoveX(input);
          if (input?.isDown('down')) {
            this._setState(PLAYER_STATES.CROUCH);
          } else if (moveX !== 0) {
            this._setState(PLAYER_STATES.RUN);
          } else {
            this._setState(PLAYER_STATES.IDLE);
          }
        }
      }

      // Clamp to stage & boss arena bounds
      this._clampToWorld(level, world?.camera);
    }

    // Hazards (Spikes & Abyss)
    const hazard = checkHazardOverlap(this, level);
    if (hazard === TILES.LAVA_OR_ABYSS) {
      this._die(world);
    } else if (hazard === TILES.SPIKE) {
      this.takeDamage(18, this.feetX, world);
    }

    // Pitfall below map bottom
    const stage = level?.getCurrentStage?.();
    if (stage && this.y > stage.pixelHeight + 48) {
      this._die(world);
    }

    this._advanceAnim(dt);
  }

  _clampToWorld(level, camera) {
    const stage = level?.getCurrentStage?.();
    let minX = 0;
    let maxX = stage ? stage.pixelWidth - this.w : Infinity;

    if (camera?.arenaLock) {
      minX = Math.max(minX, camera.arenaLock.minX + 4);
      maxX = Math.min(maxX, camera.arenaLock.maxX - this.w - 4);
    }

    if (this.x < minX) {
      this.x = minX;
      if (this.vx < 0) this.vx = 0;
    } else if (this.x > maxX) {
      this.x = maxX;
      if (this.vx > 0) this.vx = 0;
    }
  }

  _onPlungeLand(world) {
    world?.audio?.playSfx(SFX.HIT_HEAVY);
    world?.camera?.shake(4, 0.16);
    world?.particles?.emitShockwave(this.feetX, this.feetY, PALETTE.CHAOS_CYAN, 26);
    world?.particles?.emitDebris(this.feetX, this.feetY - 2, 8, '#94a3b8');
    this.vx = 0;
    this._setState(PLAYER_STATES.IDLE);
  }

  _getMoveX(input) {
    if (!input) return 0;
    return (input.isDown('right') ? 1 : 0) - (input.isDown('left') ? 1 : 0);
  }

  _applyGravity(dt, mult = 1) {
    const grav = (this.inWater ? WATER_GRAVITY : GRAVITY) * mult;
    const maxFall = this.inWater ? 135 : MAX_FALL_SPEED;
    this.vy = Math.min(maxFall, this.vy + grav * dt);
  }

  _applyHorizontalControl(dt, moveX, isAir = false) {
    const maxSpd = this.inWater ? WATER_RUN_SPEED : RUN_SPEED;
    const accel = isAir ? AIR_ACCEL : GROUND_ACCEL;
    const decel = isAir ? AIR_DECEL : GROUND_DECEL;

    if (moveX !== 0) {
      this.facing = moveX;
      const target = moveX * maxSpd;
      if (this.vx < target) {
        this.vx = Math.min(target, this.vx + accel * dt);
      } else if (this.vx > target) {
        this.vx = Math.max(target, this.vx - accel * dt);
      }
    } else {
      if (this.vx > 0) {
        this.vx = Math.max(0, this.vx - decel * dt);
      } else if (this.vx < 0) {
        this.vx = Math.min(0, this.vx + decel * dt);
      }
    }
  }

  // --------------------------------------------------------------------------
  // Action Starters (Shared Across States)
  // --------------------------------------------------------------------------
  _tryStartSpecials(input, world) {
    if (!input) return false;

    // Chaos Burst (V / U)
    if (input.wasPressed('chaosBurst')) {
      if (this.chaos >= CHAOS_BURST_COST) {
        this._startChaosBurst(world);
        return true;
      } else if (this._noHeartsCooldown <= 0) {
        this._noHeartsCooldown = 0.7;
        world?.particles?.emitText(this.feetX, this.y - 8, 'NEED 60 MP', '#38bdf8', 0.85);
      }
    }

    // Water Form (C / L)
    if (input.wasPressed('waterForm')) {
      if (this.chaos >= WATER_FORM_COST) {
        this._startWaterForm(world);
        return true;
      } else if (this._noHeartsCooldown <= 0) {
        this._noHeartsCooldown = 0.7;
        world?.particles?.emitText(this.feetX, this.y - 8, 'LOW MP', '#38bdf8', 0.85);
      }
    }

    // Subweapon (Subweapon key or classic Up + Attack)
    const subPressed =
      input.wasPressed('subweapon') ||
      (input.isDown('up') && input.wasPressed('attack'));
    if (subPressed) {
      const moveX = this._getMoveX(input);
      if (moveX !== 0 && !this.onStairs) this.facing = moveX;
      if (this._tryStartSubweapon(world, moveX)) {
        this._attackBufferTimer = 0;
        return true;
      }
    }

    return false;
  }

  _tryStartSubweapon(world, moveX = 0) {
    const info = SUBWEAPON_INFO[this.subweapon];
    if (!info) return false;
    if (this.hearts < info.heartCost) {
      if (this._noHeartsCooldown <= 0) {
        this._noHeartsCooldown = 0.75;
        world?.particles?.emitText(this.feetX, this.y - 8, 'NO HEARTS', '#f472b6', 0.85);
      }
      return false;
    }
    this.hearts -= info.heartCost;
    this._subweaponFired = false;
    this._setState(PLAYER_STATES.SUBWEAPON);
    if (this.onGround) {
      if (moveX !== 0) {
        const maxSpd = this.inWater ? WATER_RUN_SPEED : RUN_SPEED;
        this.vx = moveX * Math.max(Math.abs(this.vx) * 0.72, maxSpd * 0.55);
      } else {
        this.vx *= 0.35;
      }
    }
    world?.audio?.playSfx(SFX.SUBWEAPON);
    return true;
  }

  _fireSubweapon(world) {
    const pm = world?.projectiles;
    if (!pm) return;
    const info = SUBWEAPON_INFO[this.subweapon];
    const spawnX = this.feetX + this.facing * 12;
    const spawnY = this.y + this.h * 0.42;
    const atkBonus = Math.round((this.level - 1) * 2.5);

    switch (this.subweapon) {
      case SUBWEAPONS.CHAOS_WAVE:
        pm.spawn({
          type: PROJECTILE_TYPES.CHAOS_WAVE,
          x: spawnX,
          y: spawnY,
          vx: this.facing * info.speed,
          vy: 0,
          owner: 'player',
          damage: info.damage + atkBonus,
          facing: this.facing,
          piercing: true,
          gravity: 0,
          lifetime: 0.95,
          radius: 10,
        });
        break;

      case SUBWEAPONS.SPIRIT_CROSS:
        pm.spawn({
          type: PROJECTILE_TYPES.SPIRIT_CROSS,
          x: spawnX,
          y: spawnY,
          vx: this.facing * info.speed,
          vy: 0,
          owner: 'player',
          damage: info.damage + atkBonus,
          facing: this.facing,
          piercing: true,
          gravity: 0,
          lifetime: 2.3,
          radius: 9,
          data: { initialFacing: this.facing, accel: -this.facing * 500 },
        });
        break;

      case SUBWEAPONS.AQUA_VIAL:
        pm.spawn({
          type: PROJECTILE_TYPES.AQUA_VIAL,
          x: spawnX,
          y: spawnY - 2,
          vx: this.facing * info.speed,
          vy: -95,
          owner: 'player',
          damage: info.damage + atkBonus,
          facing: this.facing,
          piercing: false,
          gravity: 660,
          lifetime: 1.8,
          radius: 6,
          data: { flameDamage: info.damage + atkBonus },
        });
        break;

      case SUBWEAPONS.SPIRIT_AXE:
        pm.spawn({
          type: PROJECTILE_TYPES.SPIRIT_AXE,
          x: spawnX,
          y: spawnY - 4,
          vx: this.facing * info.speed,
          vy: -345,
          owner: 'player',
          damage: info.damage + atkBonus,
          facing: this.facing,
          piercing: true,
          gravity: 650,
          lifetime: 1.9,
          radius: 9,
        });
        break;
    }
  }

  _startWaterForm(world) {
    this.addChaos(-WATER_FORM_COST);
    this.onStairs = false;
    this._waterHitTick = 0;
    this._afterimageTimer = 0;
    this._waterParticleTimer = 0;
    this._setState(PLAYER_STATES.WATER_FORM);
    this.vx = this.facing * WATER_FORM_SPEED;
    this.vy = 0;
    world?.audio?.playSfx(SFX.WATER_FORM);
    world?.particles?.emitWaterSplash(this.feetX, this.y + this.h * 0.5, 14);
    world?.particles?.emitShockwave(this.feetX, this.y + this.h * 0.5, PALETTE.WATER_CYAN, 26);
  }

  _startChaosBurst(world) {
    this.addChaos(-CHAOS_BURST_COST);
    this.onStairs = false;
    this._chaosWaveFired = false;
    this._chaosMoodTimer = 1.6;
    this.invulnTimer = Math.max(this.invulnTimer, 0.58);
    this._setState(PLAYER_STATES.CHAOS_BURST);
    this.vx = 0;
    this.vy = 0;
    world?.audio?.playSfx(SFX.CHAOS_BURST);
    world?.camera?.shake(6, 0.32);
    world?.camera?.flash(PALETTE.CHAOS_CYAN, 0.2, 0.42);
    world?.particles?.emitChaosFlames(this.feetX, this.y + this.h * 0.5, 22);
    world?.particles?.emitShockwave(this.feetX, this.y + this.h * 0.5, PALETTE.CHAOS_CYAN, 52);
    world?.particles?.emitText(this.feetX, this.y - 14, 'CHAOS BURST!', PALETTE.CHAOS_CYAN, 1.25);
  }

  _startBackdash(world) {
    this._backdashCooldown = BACKDASH_COOLDOWN;
    this.invulnTimer = Math.max(this.invulnTimer, BACKDASH_IFRAMES);
    this._afterimageTimer = 0;
    this._setState(PLAYER_STATES.BACKDASH);
    this.vx = -this.facing * BACKDASH_SPEED;
    this.vy = 0;
    world?.audio?.playSfx(SFX.BACKDASH);
    world?.particles?.emitDust?.(this.feetX, this.feetY - 2, 5, -this.facing);
  }

  _startJump(world) {
    this._jumpBufferTimer = 0;
    this._coyoteTimer = 0;
    this.onGround = false;
    this.onStairs = false;
    this.vy = this.inWater ? WATER_JUMP_VEL : JUMP_VEL;
    this._setState(PLAYER_STATES.JUMP);
    world?.audio?.playSfx(SFX.JUMP);
    world?.particles?.emitDust?.(this.feetX, this.feetY, 5, this.facing);
  }

  _startDoubleJump(world) {
    this._jumpBufferTimer = 0;
    this._hasDoubleJumped = true;
    this.vy = DOUBLE_JUMP_VEL;
    this._setState(PLAYER_STATES.DOUBLE_JUMP_WING);
    world?.audio?.playSfx(SFX.WING_FLAP);
    world?.particles?.emitFeathers(this.feetX, this.y + this.h * 0.42, 12);
    world?.particles?.emitShockwave(this.feetX, this.y + this.h * 0.5, '#f4f6ff', 22);
  }

  _startSlide(world) {
    this._jumpBufferTimer = 0;
    this._dustTimer = 0;
    this._setState(PLAYER_STATES.SLIDE);
    this.vx = this.facing * SLIDE_SPEED;
    world?.audio?.playSfx(SFX.SLIDE);
    world?.particles?.emitDust?.(this.feetX - this.facing * 6, this.feetY - 2, 7, this.facing);
  }

  _startGroundAttack(which, world, moveX = 0) {
    this._attackBufferTimer = 0;
    this._comboQueued = false;
    if (moveX !== 0 && !this._stairAttackReturn) {
      this.facing = moveX;
    }
    this._setState(which);

    const maxSpd = this.inWater ? WATER_RUN_SPEED : RUN_SPEED;

    if (which === PLAYER_STATES.ATTACK_1) {
      if (this._stairAttackReturn) {
        this.vx = 0;
      } else if (moveX !== 0) {
        // Fluid run-and-slash momentum when moving + attacking simultaneously
        this.vx = moveX * Math.max(Math.abs(this.vx) * 0.85, maxSpd * 0.76);
      } else {
        this.vx *= 0.42;
      }
      world?.audio?.playSfx(SFX.SLASH_1);
      world?.particles?.emitSlash(this.feetX + this.facing * 18, this.y + 14, this.facing, {
        color: '#e2e8f0',
        radius: 18,
      });
    } else if (which === PLAYER_STATES.ATTACK_2) {
      if (this._stairAttackReturn) {
        this.vx = 0;
      } else if (moveX !== 0) {
        this.vx = moveX * Math.max(Math.abs(this.vx) * 0.82, maxSpd * 0.72);
      } else {
        this.vx = this.facing * 48;
      }
      world?.audio?.playSfx(SFX.SLASH_2);
      world?.particles?.emitSlash(this.feetX + this.facing * 20, this.y + 13, this.facing, {
        color: '#93c5fd',
        radius: 21,
      });
    } else if (which === PLAYER_STATES.ATTACK_3) {
      if (this._stairAttackReturn) {
        this.vx = 0;
      } else if (moveX !== 0) {
        this.vx = moveX * Math.max(Math.abs(this.vx) * 0.82, maxSpd * 0.78);
      } else {
        this.vx = this.facing * 72;
      }
      this._angryMoodTimer = 0.55;
      world?.audio?.playSfx(SFX.SLASH_3);
      world?.camera?.shake(3, 0.14);
      world?.particles?.emitSlash(this.feetX + this.facing * 22, this.y + 12, this.facing, {
        color: PALETTE.CHAOS_CYAN,
        radius: 26,
      });
      world?.particles?.emitChaosFlames(this.feetX + this.facing * 22, this.y + 14, 12);
    }
  }

  _tryAttachStairs(input, level, dirY) {
    if (!level) return false;
    const stair = findNearbyStair(this, level, dirY);
    if (!stair) return false;

    // Align smoothly onto the diagonal line of the stair tile
    const tileLeft = stair.tx * TILE_SIZE;
    const tileBottom = (stair.ty + 1) * TILE_SIZE;
    const targetFeetX = tileLeft + TILE_SIZE * 0.5;
    const targetFeetY = dirY < 0
      ? Math.min(this.feetY, tileBottom - 2)
      : tileBottom - TILE_SIZE * 0.5;

    this.x = targetFeetX - this.w * 0.5;
    this.y = targetFeetY - this.h;
    this.vx = 0;
    this.vy = 0;
    this.onStairs = true;
    this.onGround = false;
    this._hasDoubleJumped = false;
    this._stairType = stair.type;
    this.facing = stair.type === TILES.STAIR_UP_RIGHT ? (dirY < 0 ? 1 : -1) : (dirY < 0 ? -1 : 1);
    this._setState(PLAYER_STATES.CLIMB_STAIRS);
    return true;
  }

  // --------------------------------------------------------------------------
  // State Machine Dispatcher
  // --------------------------------------------------------------------------
  _updateState(dt, input, level, world) {
    const moveX = this._getMoveX(input);

    switch (this.state) {
      // ---- IDLE & RUN ----
      case PLAYER_STATES.IDLE:
      case PLAYER_STATES.RUN: {
        // Specials first
        if (this._tryStartSpecials(input, world)) return;

        // Guard (G / E)
        if (input?.isDown('guard') && this.onGround) {
          this._guardTimer = 0;
          this.vx *= 0.2;
          this._setState(PLAYER_STATES.GUARD);
          world?.audio?.playSfx(SFX.GUARD);
          return;
        }

        // Backdash (Shift / Q)
        if (input?.wasPressed('backdash') && this.onGround && this._backdashCooldown <= 0) {
          this._startBackdash(world);
          return;
        }

        // Stairs Up / Down
        if (input?.isDown('up') && this._tryAttachStairs(input, level, -1)) {
          return;
        }
        if (input?.isDown('down') && this.onGround) {
          if (this._tryAttachStairs(input, level, 1)) {
            return;
          }
          this._setState(PLAYER_STATES.CROUCH);
          return;
        }

        // Jump (with coyote time + jump buffer)
        if (this._jumpBufferTimer > 0 && this._coyoteTimer > 0) {
          this._startJump(world);
          return;
        }

        // Melee Attack (supports instant turn + run-and-slash momentum)
        if (this._attackBufferTimer > 0) {
          if (this._comboWindowTimer > 0) {
            this._startGroundAttack(PLAYER_STATES.ATTACK_2, world, moveX);
          } else {
            this._startGroundAttack(PLAYER_STATES.ATTACK_1, world, moveX);
          }
          return;
        }

        // Taunt (T)
        if (input?.wasPressed('taunt') && this.onGround) {
          this.vx = 0;
          this._happyMoodTimer = 1.25;
          this._setState(PLAYER_STATES.TAUNT);
          world?.audio?.playSfx(SFX.TAUNT);
          if (this._tauntStyleCooldown <= 0) {
            this._tauntStyleCooldown = 4.0;
            world?.addScore?.(50);
            world?.particles?.emitText(this.feetX, this.y - 10, 'STYLE +50!', PALETTE.GOLD, 0.95);
          }
          return;
        }

        // Horizontal movement
        this._applyHorizontalControl(dt, moveX, false);
        this._applyGravity(dt);

        if (!this.onGround && this._coyoteTimer <= 0) {
          this._setState(PLAYER_STATES.FALL);
          return;
        }

        if (Math.abs(this.vx) > 8 || moveX !== 0) {
          if (this.state !== PLAYER_STATES.RUN) this._setState(PLAYER_STATES.RUN);
          this._dustTimer += dt;
          if (this._dustTimer >= 0.24 && this.onGround) {
            this._dustTimer = 0;
            world?.particles?.emitDust?.(this.feetX - this.facing * 5, this.feetY - 1, 2, this.facing);
          }
        } else {
          if (this.state !== PLAYER_STATES.IDLE) this._setState(PLAYER_STATES.IDLE);
        }
        break;
      }

      // ---- TAUNT ----
      case PLAYER_STATES.TAUNT: {
        this.vx *= Math.max(0, 1 - dt * 10);
        this._applyGravity(dt);
        if (this._tryStartSpecials(input, world)) return;
        if (this._jumpBufferTimer > 0 && this.onGround) {
          this._startJump(world);
          return;
        }
        if (this._attackBufferTimer > 0) {
          this._startGroundAttack(PLAYER_STATES.ATTACK_1, world, moveX);
          return;
        }
        if (input?.isDown('guard')) {
          this._guardTimer = 0;
          this._setState(PLAYER_STATES.GUARD);
          return;
        }
        if (input?.wasPressed('backdash') && this._backdashCooldown <= 0) {
          this._startBackdash(world);
          return;
        }
        if (this.stateTimer >= 0.62 || (this.stateTimer > 0.14 && moveX !== 0)) {
          this._setState(moveX !== 0 ? PLAYER_STATES.RUN : PLAYER_STATES.IDLE);
        }
        break;
      }

      // ---- CROUCH ----
      case PLAYER_STATES.CROUCH: {
        if (moveX !== 0) this.facing = moveX;
        this.vx *= Math.max(0, 1 - dt * 14);
        this._applyGravity(dt);

        if (this._tryStartSpecials(input, world)) return;

        // Down + Jump -> Drop through one-way platform OR SotN Slide Kick!
        if (this._jumpBufferTimer > 0 && this.onGround) {
          if (this.onPlatform && !input?.isDown('left') && !input?.isDown('right')) {
            // Drop cleanly through one-way platform
            this._jumpBufferTimer = 0;
            this._dropThroughTimer = 0.18;
            this.onGround = false;
            this.y += 2;
            this.vy = 60;
            this._setState(PLAYER_STATES.FALL);
            return;
          }
          this._startSlide(world);
          return;
        }

        // Crouch slash
        if (this._attackBufferTimer > 0) {
          this._attackBufferTimer = 0;
          this._setState(PLAYER_STATES.ATTACK_CROUCH);
          world?.audio?.playSfx(SFX.SLASH_1);
          world?.particles?.emitSlash(this.feetX + this.facing * 18, this.y + 8, this.facing, {
            color: '#e2e8f0',
            radius: 16,
          });
          return;
        }

        if (input?.wasPressed('backdash') && this._backdashCooldown <= 0 && this._canStandUp(level)) {
          this._startBackdash(world);
          return;
        }

        if (!this.onGround) {
          if (this._canStandUp(level)) this._setState(PLAYER_STATES.FALL);
          return;
        }

        if (!input?.isDown('down') && this._canStandUp(level)) {
          this._setState(moveX !== 0 ? PLAYER_STATES.RUN : PLAYER_STATES.IDLE);
        }
        break;
      }

      // ---- SLIDE ----
      case PLAYER_STATES.SLIDE: {
        const progress = Math.min(1, this.stateTimer / SLIDE_DURATION);
        this.vx = this.facing * (SLIDE_SPEED * (1 - progress * 0.45));
        this._applyGravity(dt);

        this._dustTimer += dt;
        if (this._dustTimer >= 0.06 && this.onGround) {
          this._dustTimer = 0;
          world?.particles?.emitDust?.(this.feetX - this.facing * 6, this.feetY - 1, 2, this.facing);
        }

        // Allow jump-cancel out of slide if ceiling is clear
        if (this.stateTimer > 0.12 && this._jumpBufferTimer > 0 && this.onGround && this._canStandUp(level)) {
          this._startJump(world);
          return;
        }

        if (this.stateTimer >= SLIDE_DURATION || !this.onGround) {
          if (!this._canStandUp(level) || input?.isDown('down')) {
            this._setState(PLAYER_STATES.CROUCH);
          } else if (!this.onGround) {
            this._setState(PLAYER_STATES.FALL);
          } else {
            this._setState(moveX !== 0 ? PLAYER_STATES.RUN : PLAYER_STATES.IDLE);
          }
        }
        break;
      }

      // ---- JUMP / DOUBLE_JUMP_WING / WING_GLIDE / FALL ----
      case PLAYER_STATES.JUMP:
      case PLAYER_STATES.DOUBLE_JUMP_WING:
      case PLAYER_STATES.WING_GLIDE:
      case PLAYER_STATES.FALL: {
        if (this._tryStartSpecials(input, world)) return;

        // Air Attack or Down + Attack Plunge
        if (this._attackBufferTimer > 0) {
          this._attackBufferTimer = 0;
          if (input?.isDown('down')) {
            this._setState(PLAYER_STATES.ATTACK_PLUNGE);
            this.vy = 355;
            this.vx = moveX !== 0 ? moveX * 70 : this.facing * 35;
            world?.audio?.playSfx(SFX.SLASH_2);
            return;
          } else {
            if (moveX !== 0) this.facing = moveX;
            this._setState(PLAYER_STATES.ATTACK_AIR);
            world?.audio?.playSfx(SFX.SLASH_1);
            world?.particles?.emitSlash(this.feetX + this.facing * 18, this.y + 12, this.facing, {
              color: '#e2e8f0',
              radius: 19,
            });
            return;
          }
        }

        // Mid-air stair grab if pressing Up near stairs
        if (input?.isDown('up') && this.vy > -60 && this._tryAttachStairs(input, level, -1)) {
          return;
        }

        // Coyote jump if just walked off ledge
        if (this._jumpBufferTimer > 0 && this._coyoteTimer > 0) {
          this._startJump(world);
          return;
        }

        // Double Jump (Angel Wings!)
        if (this._jumpBufferTimer > 0 && !this._hasDoubleJumped && this._coyoteTimer <= 0) {
          this._startDoubleJump(world);
          return;
        }

        // Variable jump height (short hop when releasing jump early)
        if (
          (this.state === PLAYER_STATES.JUMP || this.state === PLAYER_STATES.DOUBLE_JUMP_WING) &&
          input?.wasReleased('jump') &&
          this.vy < -105
        ) {
          this.vy *= 0.52;
        }

        // Wing Glide physics vs normal air physics
        if (this.state === PLAYER_STATES.WING_GLIDE) {
          if (!input?.isDown('jump')) {
            this._setState(PLAYER_STATES.FALL);
          } else {
            // Smooth gliding descent
            const maxGlide = this.inWater ? 45 : WING_GLIDE_FALL;
            this.vy = Math.min(maxGlide, this.vy + GRAVITY * 0.35 * dt);
            if (moveX !== 0) {
              this.facing = moveX;
              const target = moveX * WING_GLIDE_SPEED;
              this.vx += (target - this.vx) * Math.min(1, dt * 8);
            } else {
              this.vx *= Math.max(0, 1 - dt * 4);
            }
            this._featherTimer += dt;
            if (this._featherTimer >= 0.14) {
              this._featherTimer = 0;
              world?.particles?.emitFeathers(this.feetX, this.y + 10, 1);
            }
          }
        } else {
          this._applyHorizontalControl(dt, moveX, true);
          this._applyGravity(dt);

          if (this.state === PLAYER_STATES.JUMP && this.vy >= 0) {
            this._setState(input?.isDown('jump') ? PLAYER_STATES.WING_GLIDE : PLAYER_STATES.FALL);
          } else if (this.state === PLAYER_STATES.DOUBLE_JUMP_WING) {
            if (this.vy >= 0 || this.stateTimer >= 0.28) {
              this._setState(input?.isDown('jump') ? PLAYER_STATES.WING_GLIDE : PLAYER_STATES.FALL);
            }
          } else if (this.state === PLAYER_STATES.FALL) {
            // Hold Jump while falling to deploy Wing Glide
            if (input?.isDown('jump') && this.vy > 30) {
              this._featherTimer = 0;
              this._setState(PLAYER_STATES.WING_GLIDE);
              world?.particles?.emitFeathers(this.feetX, this.y + 10, 3);
            }
          }
        }
        break;
      }

      // ---- BACKDASH ----
      case PLAYER_STATES.BACKDASH: {
        const progress = Math.min(1, this.stateTimer / BACKDASH_DURATION);
        this.vx = -this.facing * (BACKDASH_SPEED * (1 - progress * 0.45));
        this._applyGravity(dt);

        this._afterimageTimer += dt;
        if (this._afterimageTimer >= 0.04) {
          this._afterimageTimer = 0;
          world?.particles?.emitAfterimage(
            this.state,
            this.animFrame,
            this.feetX,
            this.feetY,
            this.facing,
            { outfit: this.outfit, tint: PALETTE.CHAOS_CYAN, alpha: 0.55 }
          );
        }

        // Classic SotN backdash cancel into jump or crouch late in dash
        if (this.stateTimer > 0.12 && this._jumpBufferTimer > 0 && this.onGround) {
          this._startJump(world);
          return;
        }
        if (this.stateTimer >= BACKDASH_DURATION) {
          if (!this.onGround) {
            this._setState(PLAYER_STATES.FALL);
          } else if (input?.isDown('down')) {
            this._setState(PLAYER_STATES.CROUCH);
          } else {
            this._setState(moveX !== 0 ? PLAYER_STATES.RUN : PLAYER_STATES.IDLE);
          }
        }
        break;
      }

      // ---- 3-HIT KATANA COMBO ----
      case PLAYER_STATES.ATTACK_1:
      case PLAYER_STATES.ATTACK_2:
      case PLAYER_STATES.ATTACK_3: {
        const dur =
          this.state === PLAYER_STATES.ATTACK_1
            ? 0.22
            : this.state === PLAYER_STATES.ATTACK_2
            ? 0.24
            : 0.34;

        if (!this._stairAttackReturn) {
          // Responsive run-and-slash momentum / directional micro-stepping
          if (moveX !== 0) {
            const maxSpd = this.inWater ? WATER_RUN_SPEED : RUN_SPEED;
            const speedScale =
              this.state === PLAYER_STATES.ATTACK_1
                ? 0.78
                : this.state === PLAYER_STATES.ATTACK_2
                ? 0.72
                : 0.58;
            const targetVx = moveX * maxSpd * speedScale;
            const accel = (this.onGround ? GROUND_ACCEL : AIR_ACCEL) * 0.85;
            if (this.vx < targetVx) {
              this.vx = Math.min(targetVx, this.vx + accel * dt);
            } else if (this.vx > targetVx) {
              this.vx = Math.max(targetVx, this.vx - accel * dt);
            }
          } else {
            this.vx *= Math.max(0, 1 - dt * 11);
          }
          this._applyGravity(dt);
        } else {
          this.vx = 0;
        }

        // Buffer next hit in combo
        if (this.stateTimer > 0.06 && this._attackBufferTimer > 0) {
          this._comboQueued = true;
          this._attackBufferTimer = 0;
        }

        // Allow responsive jump-cancel out of late attack recovery
        if (
          !this._stairAttackReturn &&
          this.stateTimer > dur * 0.55 &&
          this._jumpBufferTimer > 0 &&
          this._coyoteTimer > 0
        ) {
          if (moveX !== 0) this.facing = moveX;
          this._startJump(world);
          return;
        }

        // SotN backdash cancel out of attack recovery!
        if (
          this.stateTimer > 0.11 &&
          input?.wasPressed('backdash') &&
          this.onGround &&
          this._backdashCooldown <= 0
        ) {
          this._stairAttackReturn = false;
          this._startBackdash(world);
          return;
        }

        // Allow Specials cancel late in swing
        if (this.stateTimer > 0.14 && this._tryStartSpecials(input, world)) {
          this._stairAttackReturn = false;
          return;
        }

        // Chain combo! Allows turning cleanly between combo hits 1 -> 2 -> 3
        if (this._comboQueued && this.stateTimer >= dur * 0.68) {
          if (this.state === PLAYER_STATES.ATTACK_1) {
            this._startGroundAttack(PLAYER_STATES.ATTACK_2, world, moveX);
            return;
          } else if (this.state === PLAYER_STATES.ATTACK_2) {
            this._startGroundAttack(PLAYER_STATES.ATTACK_3, world, moveX);
            return;
          }
        }

        if (this.stateTimer >= dur) {
          if (this._stairAttackReturn) {
            this._stairAttackReturn = false;
            this.onStairs = true;
            this._setState(PLAYER_STATES.CLIMB_STAIRS);
            return;
          }
          if (this.state === PLAYER_STATES.ATTACK_1) {
            this._comboWindowTimer = 0.22;
          }
          if (moveX !== 0) {
            this.facing = moveX;
          }
          if (!this.onGround) {
            this._setState(PLAYER_STATES.FALL);
          } else if (input?.isDown('down')) {
            this._setState(PLAYER_STATES.CROUCH);
          } else {
            this._setState(moveX !== 0 ? PLAYER_STATES.RUN : PLAYER_STATES.IDLE);
          }
        }
        break;
      }

      // ---- CROUCH SLASH ----
      case PLAYER_STATES.ATTACK_CROUCH: {
        this.vx *= Math.max(0, 1 - dt * 14);
        this._applyGravity(dt);
        if (this.stateTimer >= 0.23) {
          if (input?.isDown('down') || !this._canStandUp(level)) {
            this._setState(PLAYER_STATES.CROUCH);
          } else {
            this._setState(moveX !== 0 ? PLAYER_STATES.RUN : PLAYER_STATES.IDLE);
          }
        }
        break;
      }

      // ---- AIR SLASH ----
      case PLAYER_STATES.ATTACK_AIR: {
        this._applyHorizontalControl(dt, moveX, true);
        this._applyGravity(dt);

        // Allow double-jump cancel late in air slash
        if (this.stateTimer > 0.12 && this._jumpBufferTimer > 0 && !this._hasDoubleJumped) {
          this._startDoubleJump(world);
          return;
        }

        if (this.stateTimer >= 0.24) {
          this._setState(this.vy < 0 ? PLAYER_STATES.JUMP : PLAYER_STATES.FALL);
        }
        break;
      }

      // ---- PLUNGE DIVE ----
      case PLAYER_STATES.ATTACK_PLUNGE: {
        // Detect bounce triggered by enemies.js / bosses.js on plunge hit!
        if (this.vy < -50) {
          this._hasDoubleJumped = false;
          this.invulnTimer = Math.max(this.invulnTimer, 0.16);
          this._setState(PLAYER_STATES.JUMP);
          world?.particles?.emitHitSparks?.(this.feetX, this.feetY, PALETTE.CHAOS_CYAN, 10);
          return;
        }
        this.vy = Math.min(440, Math.max(320, this.vy + GRAVITY * 0.6 * dt));
        if (moveX !== 0) {
          this.vx += (moveX * 85 - this.vx) * Math.min(1, dt * 6);
        }
        this._afterimageTimer += dt;
        if (this._afterimageTimer >= 0.05) {
          this._afterimageTimer = 0;
          world?.particles?.emitAfterimage(
            this.state,
            this.animFrame,
            this.feetX,
            this.feetY,
            this.facing,
            { outfit: this.outfit, tint: '#38bdf8', alpha: 0.42 }
          );
        }
        break;
      }

      // ---- SUBWEAPON CAST ----
      case PLAYER_STATES.SUBWEAPON: {
        if (!this._subweaponFired && this.stateTimer >= 0.05) {
          this._subweaponFired = true;
          this._fireSubweapon(world);
        }

        if (!this._stairAttackReturn) {
          if (this.onGround) {
            if (moveX !== 0) {
              const maxSpd = this.inWater ? WATER_RUN_SPEED : RUN_SPEED;
              const targetVx = moveX * maxSpd * 0.62;
              const accel = GROUND_ACCEL * 0.8;
              if (this.vx < targetVx) {
                this.vx = Math.min(targetVx, this.vx + accel * dt);
              } else if (this.vx > targetVx) {
                this.vx = Math.max(targetVx, this.vx - accel * dt);
              }
            } else {
              this.vx *= Math.max(0, 1 - dt * 12);
            }
          } else {
            this._applyHorizontalControl(dt, moveX, true);
          }
          this._applyGravity(dt);
        } else {
          this.vx = 0;
        }

        if (this.stateTimer >= 0.22) {
          if (this._stairAttackReturn) {
            this._stairAttackReturn = false;
            this.onStairs = true;
            this._setState(PLAYER_STATES.CLIMB_STAIRS);
            return;
          }
          if (!this.onGround) {
            this._setState(this.vy < 0 ? PLAYER_STATES.JUMP : PLAYER_STATES.FALL);
          } else if (input?.isDown('down')) {
            this._setState(PLAYER_STATES.CROUCH);
          } else {
            this._setState(moveX !== 0 ? PLAYER_STATES.RUN : PLAYER_STATES.IDLE);
          }
        }
        break;
      }

      // ---- WATER VORTEX FORM ----
      case PLAYER_STATES.WATER_FORM: {
        this.addChaos(-WATER_FORM_DRAIN * dt);

        // Refresh vortex hit ID periodically so dashing through packs hits cleanly
        this._waterHitTick += dt;
        if (this._waterHitTick >= 0.18) {
          this._waterHitTick = 0;
          this._attackId++;
        }

        if (this.inWater) {
          // Full 4-directional hydro-swim boost in water!
          const dirX = moveX !== 0 ? moveX : this.facing;
          const dirY = (input?.isDown('down') ? 1 : 0) - (input?.isDown('up') ? 1 : 0);
          if (moveX !== 0) this.facing = moveX;
          this.vx = dirX * WATER_FORM_SWIM_SPEED;
          this.vy = dirY * WATER_FORM_SWIM_SPEED;
        } else {
          // Rapid horizontal hydro-surge dash
          if (moveX !== 0) this.facing = moveX;
          this.vx = this.facing * WATER_FORM_SPEED;
          this.vy = 0;
        }

        this._waterParticleTimer += dt;
        if (this._waterParticleTimer >= 0.045) {
          this._waterParticleTimer = 0;
          world?.particles?.emitWaterSplash(this.feetX, this.y + this.h * 0.5, 3);
        }

        this._afterimageTimer += dt;
        if (this._afterimageTimer >= 0.045) {
          this._afterimageTimer = 0;
          world?.particles?.emitAfterimage(
            this.state,
            this.animFrame,
            this.feetX,
            this.feetY,
            this.facing,
            { outfit: this.outfit, tint: PALETTE.WATER_CYAN, alpha: 0.5 }
          );
        }

        const shouldEnd =
          this.chaos <= 0 ||
          this.stateTimer >= WATER_FORM_MAX_TIME ||
          (this.stateTimer >= WATER_FORM_MIN_TIME && !input?.isDown('waterForm'));

        if (shouldEnd) {
          this.vx *= 0.45;
          this.invulnTimer = Math.max(this.invulnTimer, 0.15);
          world?.particles?.emitWaterSplash(this.feetX, this.y + this.h * 0.5, 10);
          if (!this.onGround) {
            this._setState(PLAYER_STATES.FALL);
          } else {
            this._setState(moveX !== 0 ? PLAYER_STATES.RUN : PLAYER_STATES.IDLE);
          }
        }
        break;
      }

      // ---- CHAOS BURST ----
      case PLAYER_STATES.CHAOS_BURST: {
        this.vx = 0;
        this.vy = 0;

        if (!this._chaosWaveFired && this.stateTimer >= 0.16) {
          this._chaosWaveFired = true;
          const pm = world?.projectiles;
          const dmg = Math.round(this.atk * 2.6);
          const cy = this.y + this.h * 0.45;
          if (pm) {
            for (const dir of [-1, 1]) {
              pm.spawn({
                type: PROJECTILE_TYPES.CHAOS_NOVA,
                x: this.feetX + dir * 16,
                y: cy,
                vx: dir * 265,
                vy: 0,
                owner: 'player',
                damage: dmg,
                facing: dir,
                piercing: true,
                gravity: 0,
                lifetime: 1.05,
                radius: 18,
              });
            }
          }
          world?.camera?.shake(6, 0.24);
          world?.particles?.emitChaosFlames(this.feetX, cy, 18);
        }

        if (this.stateTimer >= CHAOS_BURST_DURATION) {
          if (!this.onGround) {
            this._setState(PLAYER_STATES.FALL);
          } else {
            this._setState(moveX !== 0 ? PLAYER_STATES.RUN : PLAYER_STATES.IDLE);
          }
        }
        break;
      }

      // ---- GUARD ----
      case PLAYER_STATES.GUARD: {
        this._guardTimer += dt;
        this.vx *= Math.max(0, 1 - dt * 14);
        this._applyGravity(dt);
        if (moveX !== 0 && this._guardTimer > 0.08) {
          this.facing = moveX;
        }
        if (!this.onGround) {
          this._setState(PLAYER_STATES.FALL);
          return;
        }
        if (!input?.isDown('guard')) {
          this._setState(moveX !== 0 ? PLAYER_STATES.RUN : PLAYER_STATES.IDLE);
        }
        break;
      }

      // ---- PARRY COUNTER ----
      case PLAYER_STATES.PARRY_COUNTER: {
        this.vx *= Math.max(0, 1 - dt * 9);
        this._applyGravity(dt);
        if (this.stateTimer >= 0.3) {
          if (!this.onGround) {
            this._setState(PLAYER_STATES.FALL);
          } else {
            this._setState(moveX !== 0 ? PLAYER_STATES.RUN : PLAYER_STATES.IDLE);
          }
        }
        break;
      }

      // ---- CLIMB STAIRS ----
      case PLAYER_STATES.CLIMB_STAIRS: {
        this.onStairs = true;

        // Jump off stairs anytime!
        if (this._jumpBufferTimer > 0) {
          this._startJump(world);
          return;
        }

        // Attack or subweapon while on stairs
        if (this._attackBufferTimer > 0) {
          this._stairAttackReturn = true;
          this._startGroundAttack(PLAYER_STATES.ATTACK_1, world);
          return;
        }
        if (input?.wasPressed('subweapon') && this._tryStartSubweapon(world)) {
          this._stairAttackReturn = true;
          return;
        }

        // Determine climb direction: +1 = ascending, -1 = descending
        const slopeX = this._stairType === TILES.STAIR_UP_RIGHT ? 1 : -1;
        let climbDir = 0;
        if (input?.isDown('up')) {
          climbDir = 1;
        } else if (input?.isDown('down')) {
          climbDir = -1;
        } else if (moveX !== 0) {
          climbDir = moveX === slopeX ? 1 : -1;
        }

        if (climbDir !== 0) {
          const dx = slopeX * climbDir * STAIR_SPEED * dt;
          const dy = -climbDir * STAIR_SPEED * dt;
          this.facing = slopeX * climbDir;
          this.x += dx;
          this.y += dy;

          // Keep advancing stair animation only while moving
          const stillNear =
            findNearbyStair(this, level, climbDir < 0 ? 1 : -1) ||
            findNearbyStair(this, level, 0);

          if (!stillNear) {
            this.onStairs = false;
            this.vx = 0;
            this.vy = 0;
            // Snap gently to floor if exiting onto solid ground
            if (isOnGround(this, level)) {
              const ty = Math.floor((this.y + this.h + 1) / TILE_SIZE);
              this.y = ty * TILE_SIZE - this.h;
              this.onGround = true;
              this._setState(PLAYER_STATES.IDLE);
            } else {
              this._setState(PLAYER_STATES.FALL);
            }
            return;
          } else {
            this._stairType = stillNear.type;
          }
        } else {
          // Pause stair animation when standing still on stairs
          this.animTimer = 0;
        }
        break;
      }

      // ---- HURT ----
      case PLAYER_STATES.HURT: {
        this._applyGravity(dt);
        if (this.onGround && this.stateTimer > 0.08) {
          this.vx *= Math.max(0, 1 - dt * 10);
        }
        if (this.stateTimer >= 0.34) {
          if (!this.onGround) {
            this._setState(PLAYER_STATES.FALL);
          } else {
            this._setState(PLAYER_STATES.IDLE);
          }
        }
        break;
      }

      // ---- RAMEN HEAL ----
      case PLAYER_STATES.RAMEN_HEAL: {
        this.vx *= Math.max(0, 1 - dt * 12);
        this._applyGravity(dt);
        if (
          this.stateTimer >= 0.55 ||
          (this.stateTimer >= 0.24 && (moveX !== 0 || this._jumpBufferTimer > 0 || this._attackBufferTimer > 0))
        ) {
          this._setState(moveX !== 0 ? PLAYER_STATES.RUN : PLAYER_STATES.IDLE);
        }
        break;
      }

      default:
        this._setState(PLAYER_STATES.IDLE);
        break;
    }
  }

  // --------------------------------------------------------------------------
  // Render
  // --------------------------------------------------------------------------
  draw(ctx, camera, time = 0) {
    const pos = camera
      ? camera.worldToScreen(this.feetX, this.feetY)
      : { x: Math.round(this.feetX), y: Math.round(this.feetY) };

    // Invulnerability blink (only after damage, never hide Water Form / Chaos Burst / Backdash)
    let alpha = 1;
    const isAbilityState =
      this.state === PLAYER_STATES.WATER_FORM ||
      this.state === PLAYER_STATES.CHAOS_BURST ||
      this.state === PLAYER_STATES.BACKDASH ||
      this.state === PLAYER_STATES.PARRY_COUNTER;

    if (this.invulnTimer > 0 && !isAbilityState && !this.dead) {
      if (Math.floor(this.invulnTimer * 24) % 2 === 0) {
        alpha = 0.35;
      }
    }

    const chaosGlow =
      this.state === PLAYER_STATES.CHAOS_BURST ||
      this.state === PLAYER_STATES.ATTACK_3 ||
      this.state === PLAYER_STATES.PARRY_COUNTER;

    ctx.save();

    // Subtle pulsing ground aura when Chaos Burst is ready (>= 60 MP)
    if (!this.dead && this.chaos >= CHAOS_BURST_COST && this.onGround && this.state !== PLAYER_STATES.WATER_FORM) {
      const pulse = 0.22 + 0.14 * Math.sin(time * 7);
      ctx.fillStyle = `rgba(0, 240, 255, ${pulse.toFixed(2)})`;
      ctx.fillRect(pos.x - 8, pos.y - 2, 16, 2);
    }

    // Golden Level-Up ring
    if (this._levelUpRingTimer > 0) {
      const t = this._levelUpRingTimer / 0.75;
      ctx.strokeStyle = `rgba(251, 191, 36, ${t.toFixed(2)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y - 16, 14 + (1 - t) * 16, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Draw Zerda sprite (bottom-center / feet anchor)
    drawZerda(ctx, this.state, this.animFrame, pos.x, pos.y, this.facing, {
      outfit: this.outfit,
      flash: this.flashTimer > 0,
      alpha,
      chaosGlow,
    });

    // Crisp steel parry flash star
    if (this.state === PLAYER_STATES.PARRY_COUNTER && this.stateTimer < 0.16) {
      const glintX = pos.x + this.facing * 12;
      const glintY = pos.y - 16;
      const r = 10 * (1 - this.stateTimer / 0.16);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(glintX - r), Math.round(glintY - 1), Math.round(r * 2), 2);
      ctx.fillRect(Math.round(glintX - 1), Math.round(glintY - r), 2, Math.round(r * 2));
    }

    ctx.restore();
  }
}
