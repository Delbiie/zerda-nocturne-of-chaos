// ============================================================================
// Zerda: Nocturne of Chaos — Boss Manager (5 Epic Castlevania Bosses)
// Includes Bone Colossus, Arch-Gargoyle Malakor, Abyssal Leviathan,
// Chronos Reaper, and 2-Phase Final Boss Lord Vladmir!
// ============================================================================

import {
  GRAVITY,
  MAX_FALL_SPEED,
  BOSS_TYPES,
  PROJECTILE_TYPES,
  STAGE_META,
  SFX,
  PALETTE,
} from '../constants.js';
import { aabbOverlap, moveAndCollide, isOnGround } from '../engine/physics.js';
import { drawBoss } from '../art/bossSprites.js';

const BOSS_CONFIG = Object.freeze({
  [BOSS_TYPES.BONE_COLOSSUS]: {
    name: 'Bone Colossus',
    w: 36, h: 52, hp: 260, contactDamage: 16, flying: false,
  },
  [BOSS_TYPES.ARCH_GARGOYLE]: {
    name: 'Arch-Gargoyle Malakor',
    w: 40, h: 46, hp: 320, contactDamage: 16, flying: true,
  },
  [BOSS_TYPES.ABYSSAL_LEVIATHAN]: {
    name: 'Abyssal Leviathan',
    w: 44, h: 48, hp: 370, contactDamage: 17, flying: true,
  },
  [BOSS_TYPES.CHRONOS_REAPER]: {
    name: 'Chronos Reaper',
    w: 36, h: 52, hp: 420, contactDamage: 18, flying: true,
  },
  [BOSS_TYPES.LORD_VLADMIR]: {
    name: 'Lord Vladmir',
    phase2Name: 'Vladmir — Eclipse Demon',
    w: 30, h: 48, hp: 280, phase2Hp: 380,
    phase2W: 48, phase2H: 64,
    contactDamage: 16, flying: false,
  },
});

export class BossManager {
  constructor() {
    this.boss = null;
    this.defeated = false;
  }

  clear() {
    this.boss = null;
    this.defeated = false;
  }

  /**
   * Spawn a boss with bottom-center feet at (feetX, feetY) inside arenaBounds.
   */
  spawnBoss(type, feetX, feetY, arenaBounds = null) {
    const cfg = BOSS_CONFIG[type] || BOSS_CONFIG[BOSS_TYPES.BONE_COLOSSUS];
    const bounds = arenaBounds
      ? { ...arenaBounds }
      : {
          minX: feetX - 360,
          maxX: feetX + 120,
          minY: feetY - 220,
          maxY: feetY + 32,
        };

    // Playable interior margins (inside 1-tile thick gate & right wall)
    const innerMinX = bounds.minX + 36;
    const innerMaxX = bounds.maxX - 20;
    const floorY = feetY;

    this.defeated = false;
    this.boss = {
      type,
      name: cfg.name,
      x: feetX - cfg.w * 0.5,
      y: feetY - cfg.h,
      w: cfg.w,
      h: cfg.h,
      vx: 0,
      vy: 0,
      facing: -1,

      hp: cfg.hp,
      maxHp: cfg.hp,
      phase: 1,
      enraged: false,
      contactDamage: cfg.contactDamage,
      flying: cfg.flying,

      arena: {
        ...bounds,
        innerMinX,
        innerMaxX,
        centerX: (innerMinX + innerMaxX) * 0.5,
        floorY,
        topY: bounds.minY + 48,
      },

      state: 'idle',
      aiStep: 'intro',
      aiTimer: 0.9,
      attackIndex: 0,
      subTimer: 0,
      subCount: 0,

      // Telegraph & special visuals
      telegraphTimer: 0,
      telegraphText: '',
      telegraphColor: '#fbbf24',
      beamSightlineY: null, // For Vladmir Phase 2 Eclipse Beam warning!
      clockRingTimer: 0,    // For Chronos Reaper golden clock rings!
      orbitScythes: [],     // For Chronos Reaper orbiting scythes
      emergeWarnX: null,    // For Leviathan water bubble warning!
      meleeBox: null,       // Active boss sword/halberd/claw cleave hitbox

      invulnerable: false,
      alpha: 1,
      animFrame: 0,
      animTimer: 0,
      flashTimer: 0,
      hitCooldown: 0,
      lastHitAttackId: null,

      transforming: false,
      transformTimer: 0,
      dying: false,
      deathTimer: 0,
      explosionTick: 0,
      dead: false,
    };

    return this.boss;
  }

  isActive() {
    return this.boss !== null && !this.defeated;
  }

  isDefeated() {
    return this.defeated;
  }

  getBoss() {
    return this.boss;
  }

  getHudInfo() {
    if (!this.boss || this.defeated) return null;
    return {
      name: this.boss.name,
      hp: Math.max(0, Math.ceil(this.boss.hp)),
      maxHp: this.boss.maxHp,
      phase: this.boss.phase,
      type: this.boss.type,
    };
  }

  update(dt, world) {
    const b = this.boss;
    if (!b) return;

    const player = world?.player;
    const level = world?.level;

    if (b.flashTimer > 0) b.flashTimer = Math.max(0, b.flashTimer - dt);
    if (b.hitCooldown > 0) b.hitCooldown = Math.max(0, b.hitCooldown - dt);
    if (b.telegraphTimer > 0) b.telegraphTimer = Math.max(0, b.telegraphTimer - dt);
    if (b.clockRingTimer > 0) b.clockRingTimer = Math.max(0, b.clockRingTimer - dt);

    // Clear per-frame active melee cleave before AI runs
    b.meleeBox = null;

    // 1. Multi-explosion defeat sequence!
    if (b.dying) {
      b.state = 'dead';
      b.vx = 0;
      b.vy = 0;
      b.beamSightlineY = null;
      b.emergeWarnX = null;
      b.orbitScythes.length = 0;
      b.deathTimer -= dt;
      b.explosionTick -= dt;

      if (b.explosionTick <= 0) {
        b.explosionTick = 0.16;
        const ex = b.x + Math.random() * b.w;
        const ey = b.y + Math.random() * b.h;
        world?.audio?.playSfx?.(SFX.HIT_HEAVY);
        world?.camera?.shake?.(4.5, 0.14);
        world?.particles?.emitBurst?.(ex, ey, {
          count: 14,
          color: Math.random() < 0.5 ? '#fbbf24' : '#e11d48',
          speedMin: 40,
          speedMax: 140,
          life: 0.45,
          size: 3,
        });
        world?.particles?.emitChaosFlames?.(ex, ey, 6);
      }

      if (b.deathTimer <= 0) {
        // Ensure Stage Clear Orb spawns cleanly within reachable arena floor bounds!
        b.x = Math.max(b.arena.innerMinX + 24, Math.min(b.arena.innerMaxX - b.w - 24, b.x));
        b.y = Math.min(b.arena.floorY - b.h - 4, Math.max(b.arena.topY + 32, b.y));
        const defeatedBoss = b;
        this.boss = null;
        this.defeated = true;
        world?.onBossDefeated?.(defeatedBoss);
      }
      return;
    }

    // 2. Lord Vladmir Phase 2 Transformation sequence!
    if (b.transforming) {
      b.state = 'phase2';
      b.vx = 0;
      b.vy = 0;
      b.alpha = 1;
      b.transformTimer -= dt;
      b.subTimer -= dt;
      if (b.subTimer <= 0) {
        b.subTimer = 0.18;
        const cx = b.x + b.w * 0.5;
        const cy = b.y + b.h * 0.5;
        world?.camera?.shake?.(6, 0.18);
        world?.particles?.emitShockwave?.(cx, cy, '#ef4444', 72);
        world?.particles?.emitChaosFlames?.(cx, cy, 10);
      }
      // Smoothly refill HP bar during transformation!
      const prog = Math.max(0, Math.min(1, 1 - b.transformTimer / 1.6));
      b.hp = Math.round(b.maxHp * prog);

      if (b.transformTimer <= 0) {
        b.hp = b.maxHp;
        b.transforming = false;
        b.invulnerable = false;
        b.aiStep = 'idle';
        b.aiTimer = 0.65;
        b.attackIndex = 0;
        world?.audio?.playSfx?.(SFX.BOSS_ROAR);
      }
      return;
    }

    // 3. Per-Boss AI state machine
    const pCx = player ? player.x + player.w * 0.5 : b.arena.centerX;
    const pCy = player ? player.y + player.h * 0.5 : b.arena.floorY - 16;

    switch (b.type) {
      case BOSS_TYPES.BONE_COLOSSUS:
        this._updateBoneColossus(b, dt, pCx, pCy, world);
        break;
      case BOSS_TYPES.ARCH_GARGOYLE:
        this._updateArchGargoyle(b, dt, pCx, pCy, world);
        break;
      case BOSS_TYPES.ABYSSAL_LEVIATHAN:
        this._updateAbyssalLeviathan(b, dt, pCx, pCy, world);
        break;
      case BOSS_TYPES.CHRONOS_REAPER:
        this._updateChronosReaper(b, dt, pCx, pCy, world);
        break;
      case BOSS_TYPES.LORD_VLADMIR:
        if (b.phase === 1) {
          this._updateVladmirPhase1(b, dt, pCx, pCy, world);
        } else {
          this._updateVladmirPhase2(b, dt, pCx, pCy, world);
        }
        break;
      default:
        break;
    }

    // 4. Physics & Arena clamping
    if (b.flying) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    } else {
      b.vy = Math.min(MAX_FALL_SPEED, b.vy + GRAVITY * dt);
      moveAndCollide(b, dt, level, { ignorePlatforms: true });
    }

    // Keep boss strictly inside arena walls
    if (b.x < b.arena.innerMinX) {
      b.x = b.arena.innerMinX;
      if (b.vx < 0) b.vx = 0;
    } else if (b.x + b.w > b.arena.innerMaxX) {
      b.x = b.arena.innerMaxX - b.w;
      if (b.vx > 0) b.vx = 0;
    }
    if (b.flying && b.type !== BOSS_TYPES.ABYSSAL_LEVIATHAN) {
      if (b.y < b.arena.topY) b.y = b.arena.topY;
      if (b.y + b.h > b.arena.floorY) b.y = b.arena.floorY - b.h;
    }

    // 5. Animation clock
    b.animTimer += dt;
    const fps = b.state === 'attack' ? 10 : b.state === 'move' ? 8 : 5;
    if (b.animTimer >= 1 / fps) {
      b.animTimer -= 1 / fps;
      b.animFrame = (b.animFrame + 1) % 8;
    }

    // 6. Player contact & melee cleave damage
    if (player && !player.dead && !b.invulnerable && b.alpha > 0.5) {
      const pBox = player.getHitbox ? player.getHitbox() : player;
      const bCx = b.x + b.w * 0.5;
      if (b.meleeBox && aabbOverlap(b.meleeBox, pBox)) {
        player.takeDamage(b.contactDamage + 4, bCx, world);
      } else if (aabbOverlap(b, pBox)) {
        player.takeDamage(b.contactDamage, bCx, world);
      }
    }
  }

  // ==========================================================================
  // BOSS 1: BONE COLOSSUS
  // Halberd sweep, leaping ground slam (shockwaves), triple skull barrage,
  // enrages below 50% HP!
  // ==========================================================================
  _updateBoneColossus(b, dt, pCx, pCy, world) {
    const cx = b.x + b.w * 0.5;
    const dir = pCx >= cx ? 1 : -1;
    const grounded = isOnGround(b, world?.level, true);
    const speedMult = b.enraged ? 1.28 : 1.0;

    // Enrage check at <50% HP
    if (!b.enraged && b.hp <= b.maxHp * 0.5) {
      b.enraged = true;
      b.phase = 2;
      world?.audio?.playSfx?.(SFX.BOSS_ROAR);
      world?.camera?.shake?.(5, 0.3);
      world?.particles?.emitShockwave?.(cx, b.y + b.h * 0.5, '#e11d48', 68);
      world?.particles?.emitText?.(cx, b.y - 10, 'ENRAGED!', '#ef4444', 1.15);
    }

    if (b.enraged && Math.random() < 0.25) {
      world?.particles?.emitBurst?.(cx + (Math.random() * 24 - 12), b.y + Math.random() * b.h, {
        count: 1, color: '#e11d48', speedMin: 15, speedMax: 45, life: 0.25, size: 2,
      });
    }

    switch (b.aiStep) {
      case 'intro':
      case 'idle': {
        b.vx = 0;
        b.facing = dir;
        b.state = 'idle';
        b.aiTimer -= dt * speedMult;
        if (b.aiTimer <= 0) {
          const cycle = ['halberd_approach', 'leap_windup', 'skull_windup'];
          b.aiStep = cycle[b.attackIndex % cycle.length];
          b.attackIndex++;
          if (b.aiStep === 'halberd_approach') b.aiTimer = 0.85;
          else if (b.aiStep === 'leap_windup') {
            b.aiTimer = 0.42;
            b.telegraphTimer = 0.42;
            b.telegraphColor = '#fbbf24';
          } else {
            b.aiTimer = 0.45;
            b.telegraphTimer = 0.45;
            b.telegraphColor = '#a855f7';
          }
        }
        break;
      }

      case 'halberd_approach': {
        b.facing = dir;
        b.state = 'move';
        b.vx = dir * 72 * speedMult;
        b.aiTimer -= dt;
        if (Math.abs(pCx - cx) < 62 || b.aiTimer <= 0) {
          b.aiStep = 'halberd_windup';
          b.aiTimer = 0.4 / speedMult;
          b.telegraphTimer = b.aiTimer;
          b.telegraphColor = '#fbbf24';
          b.vx = 0;
        }
        break;
      }

      case 'halberd_windup': {
        b.vx = 0;
        b.state = 'attack';
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          b.aiStep = 'halberd_sweep';
          b.aiTimer = 0.26;
          b.vx = b.facing * 135 * speedMult;
          world?.audio?.playSfx?.(SFX.SLASH_3);
          world?.particles?.emitSlash?.(cx + b.facing * 24, b.y + b.h * 0.5, b.facing, {
            color: '#fbbf24', size: 28,
          });
        }
        break;
      }

      case 'halberd_sweep': {
        b.state = 'attack';
        b.vx *= Math.pow(0.08, dt);
        b.meleeBox = {
          x: b.facing > 0 ? b.x + b.w - 4 : b.x - 34,
          y: b.y + 8,
          w: 38,
          h: b.h - 10,
        };
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          b.aiStep = 'idle';
          b.aiTimer = 0.7;
        }
        break;
      }

      case 'leap_windup': {
        b.vx = 0;
        b.facing = dir;
        b.state = 'idle';
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          b.aiStep = 'leaping';
          const targetDx = Math.max(-180, Math.min(180, pCx - cx));
          b.vx = targetDx * 1.45;
          b.vy = -375;
          b.state = 'move';
          world?.audio?.playSfx?.(SFX.JUMP);
        }
        break;
      }

      case 'leaping': {
        b.state = 'attack';
        if (grounded && b.vy >= 0) {
          // Ground slam + twin shockwaves!
          b.vx = 0;
          world?.camera?.shake?.(6.5, 0.28);
          world?.audio?.playSfx?.(SFX.HIT_HEAVY);
          world?.particles?.emitShockwave?.(cx, b.y + b.h, '#fbbf24', 56);
          world?.particles?.emitDebris?.(cx, b.y + b.h - 2, 10, '#94a3b8');

          const spd = b.enraged ? 185 : 148;
          for (const sDir of [-1, 1]) {
            world?.projectiles?.spawn?.({
              type: PROJECTILE_TYPES.SHOCKWAVE,
              x: cx + sDir * 16,
              y: b.y + b.h - 10,
              vx: sDir * spd,
              vy: 0,
              owner: 'enemy',
              damage: 14,
              facing: sDir,
              piercing: true,
              gravity: 0,
              lifetime: 2.0,
              radius: 9,
            });
          }
          b.aiStep = 'idle';
          b.aiTimer = 0.85;
        }
        break;
      }

      case 'skull_windup': {
        b.vx = 0;
        b.facing = dir;
        b.state = 'attack';
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          const angles = [-0.28, 0, 0.28];
          const baseAngle = Math.atan2(pCy - (b.y + 16), pCx - cx);
          for (const offset of angles) {
            const a = baseAngle + offset;
            world?.projectiles?.spawn?.({
              type: PROJECTILE_TYPES.SKULL_ORB,
              x: cx + b.facing * 14,
              y: b.y + 16,
              vx: Math.cos(a) * (128 * speedMult),
              vy: Math.sin(a) * (128 * speedMult),
              owner: 'enemy',
              damage: 13,
              facing: b.facing,
              gravity: 0,
              lifetime: 2.6,
              radius: 6,
              data: { homing: false },
            });
          }
          world?.audio?.playSfx?.(SFX.SUBWEAPON);
          b.aiStep = 'idle';
          b.aiTimer = 0.9;
        }
        break;
      }
    }
  }

  // ==========================================================================
  // BOSS 2: ARCH-GARGOYLE MALAKOR
  // Aerial swoop dives, hovering feather spread, sweeping flame breath!
  // ==========================================================================
  _updateArchGargoyle(b, dt, pCx, pCy, world) {
    const cx = b.x + b.w * 0.5;
    const cy = b.y + b.h * 0.5;
    const dir = pCx >= cx ? 1 : -1;

    switch (b.aiStep) {
      case 'intro':
      case 'idle': {
        b.facing = dir;
        b.state = 'move';
        const perchX = b.attackIndex % 2 === 0 ? b.arena.innerMaxX - 68 : b.arena.innerMinX + 68;
        const perchY = b.arena.topY + 46 + Math.sin(world.time * 4) * 8;
        b.vx = (perchX - cx) * 3.0;
        b.vy = (perchY - cy) * 3.0;
        b.aiTimer -= dt;

        if (b.aiTimer <= 0) {
          const cycle = ['swoop_windup', 'feather_pos', 'flame_pos'];
          b.aiStep = cycle[b.attackIndex % cycle.length];
          b.attackIndex++;
          if (b.aiStep === 'swoop_windup') {
            b.aiTimer = 0.45;
            b.telegraphTimer = 0.45;
            b.telegraphColor = '#c084fc';
          } else {
            b.aiTimer = 0.85;
          }
        }
        break;
      }

      case 'swoop_windup': {
        b.vx *= 0.85;
        b.vy *= 0.85;
        b.facing = dir;
        b.state = 'attack';
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          b.aiStep = 'swoop_dive';
          b.aiTimer = 1.05;
          b.subTimer = 0;
          b.vx = b.facing * 235;
          b.vy = 165;
          world?.audio?.playSfx?.(SFX.WING_FLAP);
        }
        break;
      }

      case 'swoop_dive': {
        b.state = 'attack';
        b.subTimer += dt;
        // Curved U-swoop: dives down first half, climbs back up second half!
        b.vy = b.subTimer < 0.5 ? 165 : -170;
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          b.aiStep = 'idle';
          b.aiTimer = 0.75;
        }
        break;
      }

      case 'feather_pos': {
        b.state = 'move';
        b.facing = dir;
        const targetX = b.arena.centerX;
        const targetY = b.arena.topY + 42;
        b.vx = (targetX - cx) * 3.6;
        b.vy = (targetY - cy) * 3.6;
        b.aiTimer -= dt;
        if ((Math.abs(cx - targetX) < 18 && Math.abs(cy - targetY) < 18) || b.aiTimer <= 0) {
          b.aiStep = 'feather_cast';
          b.aiTimer = 0.38;
          b.telegraphTimer = 0.38;
          b.telegraphColor = '#e2e8f0';
          b.vx = 0;
          b.vy = 0;
        }
        break;
      }

      case 'feather_cast': {
        b.vx = 0;
        b.vy = 0;
        b.state = 'attack';
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          world?.audio?.playSfx?.(SFX.WING_FLAP);
          world?.particles?.emitFeathers?.(cx, cy, 8);
          for (let i = -2; i <= 2; i++) {
            const angle = Math.PI * 0.5 + i * 0.36;
            world?.projectiles?.spawn?.({
              type: PROJECTILE_TYPES.FEATHER_DART,
              x: cx + i * 6,
              y: cy + 8,
              vx: Math.cos(angle) * 165,
              vy: Math.sin(angle) * 165,
              owner: 'enemy',
              damage: 13,
              facing: Math.cos(angle) >= 0 ? 1 : -1,
              gravity: 0,
              lifetime: 2.2,
              radius: 5,
            });
          }
          b.aiStep = 'idle';
          b.aiTimer = 0.85;
        }
        break;
      }

      case 'flame_pos': {
        b.state = 'move';
        const onRight = cx >= b.arena.centerX;
        const targetX = onRight ? b.arena.innerMaxX - 54 : b.arena.innerMinX + 54;
        const targetY = b.arena.floorY - 76;
        b.facing = onRight ? -1 : 1;
        b.vx = (targetX - cx) * 3.6;
        b.vy = (targetY - cy) * 3.6;
        b.aiTimer -= dt;
        if ((Math.abs(cx - targetX) < 16 && Math.abs(cy - targetY) < 16) || b.aiTimer <= 0) {
          b.aiStep = 'flame_windup';
          b.aiTimer = 0.45;
          b.telegraphTimer = 0.45;
          b.telegraphColor = '#f97316';
          b.vx = 0;
          b.vy = 0;
        }
        break;
      }

      case 'flame_windup': {
        b.vx = 0;
        b.vy = 0;
        b.state = 'attack';
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          b.aiStep = 'flame_sweep';
          b.subCount = 6;
          b.subTimer = 0;
          b.vx = b.facing * 125;
        }
        break;
      }

      case 'flame_sweep': {
        b.state = 'attack';
        b.vy = Math.sin(world.time * 8) * 18;
        b.subTimer -= dt;
        if (b.subTimer <= 0 && b.subCount > 0) {
          b.subTimer = 0.16;
          b.subCount--;
          world?.projectiles?.spawn?.({
            type: PROJECTILE_TYPES.FIREBALL,
            x: cx + b.facing * 16,
            y: cy + 6,
            vx: b.facing * 115,
            vy: 135,
            owner: 'enemy',
            damage: 14,
            facing: b.facing,
            gravity: 0,
            lifetime: 1.8,
            radius: 6,
          });
        }
        if (b.subCount <= 0) {
          b.aiStep = 'idle';
          b.aiTimer = 0.85;
        }
        break;
      }
    }
  }

  // ==========================================================================
  // BOSS 3: ABYSSAL LEVIATHAN
  // Emerges from water left/center/right, Tidal Wave surge (jump or Water Form!),
  // arcing hydro-orbs, lunging bite!
  // ==========================================================================
  _updateAbyssalLeviathan(b, dt, pCx, pCy, world) {
    const cx = b.x + b.w * 0.5;
    const cy = b.y + b.h * 0.5;
    const dir = pCx >= cx ? 1 : -1;
    const waterSurfaceY = b.arena.floorY - 14;

    switch (b.aiStep) {
      case 'intro':
      case 'idle': {
        b.vx = 0;
        b.vy = Math.sin(world.time * 5) * 16;
        b.facing = dir;
        b.state = 'idle';
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          const cycle = ['tidal_windup', 'orb_windup', 'bite_windup', 'submerge'];
          b.aiStep = cycle[b.attackIndex % cycle.length];
          b.attackIndex++;
          if (b.aiStep === 'submerge') {
            b.aiTimer = 0.65;
            b.invulnerable = true;
            world?.particles?.emitWaterSplash?.(cx, waterSurfaceY, 16);
            // Pick next emerge spot (left / center / right)
            const spots = [
              b.arena.innerMinX + 78,
              b.arena.centerX,
              b.arena.innerMaxX - 78,
            ];
            b.emergeWarnX = spots[Math.floor(Math.random() * spots.length)];
          } else {
            b.aiTimer = 0.46;
            b.telegraphTimer = 0.46;
            b.telegraphColor = '#00f0ff';
          }
        }
        break;
      }

      case 'submerge': {
        b.state = 'move';
        b.vy = 180;
        b.alpha = Math.max(0.15, b.alpha - dt * 2.5);
        b.aiTimer -= dt;
        if (Math.random() < 0.35 && b.emergeWarnX != null) {
          world?.particles?.emitWaterSplash?.(b.emergeWarnX, waterSurfaceY, 2);
        }
        if (b.aiTimer <= 0) {
          b.x = (b.emergeWarnX || b.arena.centerX) - b.w * 0.5;
          b.y = b.arena.floorY + 12;
          b.emergeWarnX = null;
          b.aiStep = 'emerge';
          b.aiTimer = 0.52;
          b.invulnerable = false;
          b.alpha = 1;
          b.vy = -175;
          world?.audio?.playSfx?.(SFX.WATER_FORM);
          world?.particles?.emitWaterSplash?.(b.x + b.w * 0.5, waterSurfaceY, 20);
          world?.camera?.shake?.(4, 0.2);
        }
        break;
      }

      case 'emerge': {
        b.state = 'attack';
        b.facing = dir;
        b.vy *= 0.92;
        if (b.y <= b.arena.floorY - b.h - 8) {
          b.y = b.arena.floorY - b.h - 8;
          b.vy = 0;
        }
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          b.aiStep = 'idle';
          b.aiTimer = 0.55;
        }
        break;
      }

      case 'tidal_windup': {
        b.vx = 0;
        b.vy = 0;
        b.facing = dir;
        b.state = 'attack';
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          // Towering 3-stacked Tidal Wave racing across the basin!
          world?.audio?.playSfx?.(SFX.WATER_FORM);
          world?.camera?.shake?.(4.5, 0.22);
          for (let row = 0; row < 3; row++) {
            world?.projectiles?.spawn?.({
              type: PROJECTILE_TYPES.HYDRO_ORB,
              x: cx + b.facing * 20,
              y: b.arena.floorY - 12 - row * 14,
              vx: b.facing * 155,
              vy: 0,
              owner: 'enemy',
              damage: 15,
              facing: b.facing,
              piercing: true,
              gravity: 0,
              lifetime: 2.6,
              radius: 8,
              data: { wave: true, passThroughWalls: true },
            });
          }
          b.aiStep = 'idle';
          b.aiTimer = 0.95;
        }
        break;
      }

      case 'orb_windup': {
        b.vx = 0;
        b.vy = 0;
        b.facing = dir;
        b.state = 'attack';
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          world?.audio?.playSfx?.(SFX.SUBWEAPON);
          for (let i = 0; i < 4; i++) {
            const spread = -1.5 + i;
            world?.projectiles?.spawn?.({
              type: PROJECTILE_TYPES.HYDRO_ORB,
              x: cx + b.facing * 12,
              y: b.y + 14,
              vx: b.facing * (70 + i * 38) + spread * 14,
              vy: -240 - (i % 2) * 45,
              owner: 'enemy',
              damage: 13,
              facing: b.facing,
              gravity: 440,
              lifetime: 2.6,
              radius: 6,
            });
          }
          b.aiStep = 'idle';
          b.aiTimer = 0.85;
        }
        break;
      }

      case 'bite_windup': {
        b.vx = -dir * 24;
        b.vy = 0;
        b.facing = dir;
        b.state = 'attack';
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          b.aiStep = 'bite_lunge';
          b.aiTimer = 0.55;
          b.vx = b.facing * 245;
          world?.audio?.playSfx?.(SFX.BOSS_ROAR);
          world?.particles?.emitWaterSplash?.(cx, waterSurfaceY, 12);
        }
        break;
      }

      case 'bite_lunge': {
        b.state = 'attack';
        b.meleeBox = {
          x: b.facing > 0 ? b.x + b.w - 6 : b.x - 24,
          y: b.y + 6,
          w: 30,
          h: b.h - 12,
        };
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          b.vx = 0;
          b.aiStep = 'idle';
          b.aiTimer = 0.7;
        }
        break;
      }
    }
  }

  // ==========================================================================
  // BOSS 4: CHRONOS REAPER (DEATH)
  // Orbiting mini-scythes that fire at Zerda, teleport cleave, golden clock rings!
  // ==========================================================================
  _updateChronosReaper(b, dt, pCx, pCy, world) {
    const cx = b.x + b.w * 0.5;
    const cy = b.y + b.h * 0.5;
    const dir = pCx >= cx ? 1 : -1;

    // Update orbiting mini-scythes visual + staggered launch
    for (let i = b.orbitScythes.length - 1; i >= 0; i--) {
      const s = b.orbitScythes[i];
      s.angle += dt * 5.5;
      s.timer -= dt;
      s.x = cx + Math.cos(s.angle) * 34;
      s.y = cy + Math.sin(s.angle) * 28;
      if (s.timer <= 0) {
        const dx = pCx - s.x;
        const dy = pCy - s.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        world?.projectiles?.spawn?.({
          type: PROJECTILE_TYPES.MINI_SCYTHE,
          x: s.x,
          y: s.y,
          vx: (dx / len) * 140,
          vy: (dy / len) * 140,
          owner: 'enemy',
          damage: 14,
          facing: dx >= 0 ? 1 : -1,
          gravity: 0,
          lifetime: 2.9,
          radius: 7,
          data: { homing: true, maxSpeed: 150 },
        });
        world?.audio?.playSfx?.(SFX.SLASH_1);
        b.orbitScythes.splice(i, 1);
      }
    }

    switch (b.aiStep) {
      case 'intro':
      case 'idle': {
        b.facing = dir;
        b.state = 'move';
        const targetX = pCx > b.arena.centerX ? b.arena.innerMinX + 76 : b.arena.innerMaxX - 76;
        const targetY = b.arena.topY + 66 + Math.sin(world.time * 3.5) * 14;
        b.vx = (targetX - cx) * 2.4;
        b.vy = (targetY - cy) * 2.4;
        b.aiTimer -= dt;

        if (b.aiTimer <= 0) {
          const cycle = ['scythe_summon', 'teleport_out', 'clock_slow'];
          b.aiStep = cycle[b.attackIndex % cycle.length];
          b.attackIndex++;
          if (b.aiStep === 'scythe_summon') {
            b.aiTimer = 0.5;
            b.telegraphTimer = 0.5;
            b.telegraphColor = '#fbbf24';
          } else if (b.aiStep === 'teleport_out') {
            b.aiTimer = 0.4;
            b.invulnerable = true;
          } else {
            b.aiTimer = 0.6;
            b.telegraphTimer = 0.6;
            b.telegraphColor = '#f59e0b';
            b.clockRingTimer = 1.6;
          }
        }
        break;
      }

      case 'scythe_summon': {
        b.vx *= 0.85;
        b.vy *= 0.85;
        b.state = 'attack';
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          world?.audio?.playSfx?.(SFX.SUBWEAPON);
          for (let i = 0; i < 3; i++) {
            b.orbitScythes.push({
              angle: (i * Math.PI * 2) / 3,
              timer: 0.75 + i * 0.42,
              x: cx,
              y: cy,
            });
          }
          b.aiStep = 'idle';
          b.aiTimer = 1.35;
        }
        break;
      }

      case 'teleport_out': {
        b.vx = 0;
        b.vy = 0;
        b.alpha = Math.max(0.1, b.aiTimer / 0.4);
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          // Appear flanking Zerda at fair distance!
          const side = pCx > b.arena.centerX ? -1 : 1;
          const destX = Math.max(
            b.arena.innerMinX + 20,
            Math.min(b.arena.innerMaxX - b.w - 20, pCx + side * 66 - b.w * 0.5)
          );
          b.x = destX;
          b.y = Math.max(b.arena.topY + 24, Math.min(b.arena.floorY - b.h - 4, pCy - b.h * 0.5));
          b.facing = pCx >= b.x + b.w * 0.5 ? 1 : -1;
          b.aiStep = 'cleave_windup';
          b.aiTimer = 0.48;
          b.telegraphTimer = 0.48;
          b.telegraphColor = '#a855f7';
          b.invulnerable = false;
          b.alpha = 1;
          world?.particles?.emitBurst?.(b.x + b.w * 0.5, b.y + b.h * 0.5, {
            count: 14, color: '#a855f7', speedMin: 35, speedMax: 105, life: 0.35, size: 2,
          });
        }
        break;
      }

      case 'cleave_windup': {
        b.vx = 0;
        b.vy = 0;
        b.state = 'attack';
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          b.aiStep = 'cleave_strike';
          b.aiTimer = 0.25;
          b.vx = b.facing * 120;
          world?.audio?.playSfx?.(SFX.SLASH_3);
          world?.particles?.emitSlash?.(cx + b.facing * 26, cy, b.facing, {
            color: '#c084fc', size: 34,
          });
        }
        break;
      }

      case 'cleave_strike': {
        b.state = 'attack';
        b.vx *= Math.pow(0.08, dt);
        b.meleeBox = {
          x: b.facing > 0 ? b.x + b.w - 6 : b.x - 40,
          y: b.y + 4,
          w: 44,
          h: b.h - 6,
        };
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          b.aiStep = 'idle';
          b.aiTimer = 0.85;
        }
        break;
      }

      case 'clock_slow': {
        b.vx = (b.arena.centerX - cx) * 2.5;
        b.vy = (b.arena.topY + 62 - cy) * 2.5;
        b.state = 'attack';
        b.aiTimer -= dt;
        // Subtle thematic time-dilation pull while golden clock ring expands
        if (world?.player && !world.player.dead) {
          world.player.vx *= Math.pow(0.55, dt);
        }
        if (b.aiTimer <= 0) {
          world?.audio?.playSfx?.(SFX.CHECKPOINT);
          world?.particles?.emitShockwave?.(cx, cy, '#fbbf24', 96);
          for (let i = 0; i < 6; i++) {
            const a = (i * Math.PI * 2) / 6 + world.time;
            world?.projectiles?.spawn?.({
              type: PROJECTILE_TYPES.DARK_ORB,
              x: cx,
              y: cy,
              vx: Math.cos(a) * 115,
              vy: Math.sin(a) * 115,
              owner: 'enemy',
              damage: 14,
              facing: Math.cos(a) >= 0 ? 1 : -1,
              gravity: 0,
              lifetime: 2.5,
              radius: 6,
              data: { homing: false },
            });
          }
          b.aiStep = 'idle';
          b.aiTimer = 1.0;
        }
        break;
      }
    }
  }

  // ==========================================================================
  // BOSS 5 (PHASE 1): LORD VLADMIR — CLASSIC DRACULA
  // Teleports around throne room, opens crimson cape for triple Hellfire
  // or Crimson Bat Swarm; vulnerable while materialized!
  // ==========================================================================
  _updateVladmirPhase1(b, dt, pCx, pCy, world) {
    const cx = b.x + b.w * 0.5;
    const dir = pCx >= cx ? 1 : -1;

    switch (b.aiStep) {
      case 'intro':
      case 'idle': {
        b.vx = 0;
        b.facing = dir;
        b.alpha = 1;
        b.invulnerable = false;
        b.state = 'idle';
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          b.aiStep = 'cape_windup';
          b.aiTimer = 0.42;
          b.telegraphTimer = 0.42;
          b.telegraphColor = '#ef4444';
        }
        break;
      }

      case 'cape_windup': {
        b.vx = 0;
        b.facing = dir;
        b.state = 'attack';
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          const useBats = b.attackIndex % 2 === 1;
          b.attackIndex++;
          world?.audio?.playSfx?.(SFX.SUBWEAPON);

          if (!useBats) {
            // Classic Dracula Triple Hellfire (low, mid, high!)
            const heights = [b.y + 10, b.y + 24, b.y + 38];
            for (const hy of heights) {
              world?.projectiles?.spawn?.({
                type: PROJECTILE_TYPES.HELLFIRE_ORB,
                x: cx + b.facing * 14,
                y: hy,
                vx: b.facing * 150,
                vy: 0,
                owner: 'enemy',
                damage: 14,
                facing: b.facing,
                gravity: 0,
                lifetime: 2.8,
                radius: 6,
              });
            }
          } else {
            // Crimson Bat Swarm!
            for (let i = 0; i < 4; i++) {
              world?.projectiles?.spawn?.({
                type: PROJECTILE_TYPES.BAT_SWARM,
                x: cx + b.facing * (12 + i * 10),
                y: b.y + 12 + (i % 2) * 16,
                vx: b.facing * (135 + i * 10),
                vy: 0,
                owner: 'enemy',
                damage: 13,
                facing: b.facing,
                gravity: 0,
                lifetime: 3.0,
                radius: 6,
              });
            }
          }

          b.aiStep = 'vulnerable';
          b.aiTimer = 1.05;
        }
        break;
      }

      case 'vulnerable': {
        b.vx = 0;
        b.state = 'idle';
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          b.aiStep = 'teleport_out';
          b.aiTimer = 0.42;
          b.invulnerable = true;
          world?.particles?.emitBurst?.(cx, b.y + b.h * 0.5, {
            count: 14, color: '#e11d48', speedMin: 30, speedMax: 100, life: 0.4, size: 2,
          });
        }
        break;
      }

      case 'teleport_out': {
        b.alpha = Math.max(0, b.aiTimer / 0.42);
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          // Pick a spot across the throne room away from current position
          const spots = [
            b.arena.innerMinX + 46,
            b.arena.centerX - 48,
            b.arena.centerX + 48,
            b.arena.innerMaxX - 46,
          ].filter((sx) => Math.abs(sx - cx) > 75);
          const nextX = spots[Math.floor(Math.random() * spots.length)] || b.arena.centerX;
          b.x = nextX - b.w * 0.5;
          b.y = b.arena.floorY - b.h;
          b.aiStep = 'teleport_in';
          b.aiTimer = 0.4;
          world?.particles?.emitBurst?.(nextX, b.y + b.h * 0.5, {
            count: 12, color: '#e11d48', speedMin: 25, speedMax: 85, life: 0.35, size: 2,
          });
        }
        break;
      }

      case 'teleport_in': {
        b.facing = dir;
        b.alpha = Math.min(1, 1 - b.aiTimer / 0.4);
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          b.alpha = 1;
          b.invulnerable = false;
          b.aiStep = 'idle';
          b.aiTimer = 0.45;
        }
        break;
      }
    }
  }

  // ==========================================================================
  // BOSS 5 (PHASE 2): LORD VLADMIR — ECLIPSE DEMON!
  // Leaping slams, sweeping claw slashes, raining blood meteors,
  // and telegraphed horizontal Eclipse Beam!
  // ==========================================================================
  _updateVladmirPhase2(b, dt, pCx, pCy, world) {
    const cx = b.x + b.w * 0.5;
    const dir = pCx >= cx ? 1 : -1;
    const grounded = isOnGround(b, world?.level, true);

    switch (b.aiStep) {
      case 'idle': {
        b.vx = 0;
        b.facing = dir;
        b.state = 'phase2';
        b.beamSightlineY = null;
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          const cycle = ['claw_windup', 'leap_windup', 'meteor_windup', 'beam_windup'];
          b.aiStep = cycle[b.attackIndex % cycle.length];
          b.attackIndex++;
          if (b.aiStep === 'beam_windup') {
            // Leap/snap to far side if too close, then telegraph horizontal beam!
            b.facing = cx >= b.arena.centerX ? -1 : 1;
            b.aiTimer = 0.78;
            b.telegraphTimer = 0.78;
            b.telegraphColor = '#ef4444';
            b.beamSightlineY = b.arena.floorY - 22;
            world?.audio?.playSfx?.(SFX.CHAOS_BURST);
          } else {
            b.aiTimer = 0.42;
            b.telegraphTimer = 0.42;
            b.telegraphColor = '#ef4444';
          }
        }
        break;
      }

      case 'claw_windup': {
        b.vx = 0;
        b.facing = dir;
        b.state = 'attack';
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          b.aiStep = 'claw_slash';
          b.aiTimer = 0.34;
          b.vx = b.facing * 210;
          world?.audio?.playSfx?.(SFX.SLASH_3);
          world?.particles?.emitSlash?.(cx + b.facing * 28, b.y + b.h * 0.5, b.facing, {
            color: '#ef4444', size: 36,
          });
        }
        break;
      }

      case 'claw_slash': {
        b.state = 'attack';
        b.vx *= Math.pow(0.12, dt);
        b.meleeBox = {
          x: b.facing > 0 ? b.x + b.w - 6 : b.x - 36,
          y: b.y + 8,
          w: 42,
          h: b.h - 10,
        };
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          b.aiStep = 'idle';
          b.aiTimer = 0.65;
        }
        break;
      }

      case 'leap_windup': {
        b.vx = 0;
        b.facing = dir;
        b.state = 'phase2';
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          b.aiStep = 'leaping';
          const targetDx = Math.max(-210, Math.min(210, pCx - cx));
          b.vx = targetDx * 1.45;
          b.vy = -395;
          world?.audio?.playSfx?.(SFX.WING_FLAP);
        }
        break;
      }

      case 'leaping': {
        b.state = 'attack';
        if (grounded && b.vy >= 0) {
          b.vx = 0;
          world?.camera?.shake?.(7, 0.3);
          world?.audio?.playSfx?.(SFX.HIT_HEAVY);
          world?.particles?.emitShockwave?.(cx, b.y + b.h, '#ef4444', 72);
          for (const sDir of [-1, 1]) {
            world?.projectiles?.spawn?.({
              type: PROJECTILE_TYPES.SHOCKWAVE,
              x: cx + sDir * 20,
              y: b.y + b.h - 10,
              vx: sDir * 185,
              vy: 0,
              owner: 'enemy',
              damage: 16,
              facing: sDir,
              piercing: true,
              gravity: 0,
              lifetime: 2.2,
              radius: 10,
            });
          }
          b.aiStep = 'idle';
          b.aiTimer = 0.72;
        }
        break;
      }

      case 'meteor_windup': {
        b.vx = 0;
        b.facing = dir;
        b.state = 'attack';
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          world?.audio?.playSfx?.(SFX.BOSS_ROAR);
          world?.camera?.shake?.(4, 0.25);
          const span = b.arena.innerMaxX - b.arena.innerMinX - 40;
          for (let i = 0; i < 5; i++) {
            const mx = b.arena.innerMinX + 20 + (span * (i + 0.5)) / 5 + (Math.random() * 24 - 12);
            world?.projectiles?.spawn?.({
              type: PROJECTILE_TYPES.BLOOD_METEOR,
              x: mx,
              y: b.arena.topY - 12 - i * 24,
              vx: b.facing * 26,
              vy: 85 + i * 12,
              owner: 'enemy',
              damage: 16,
              facing: b.facing,
              gravity: 170,
              lifetime: 3.0,
              radius: 9,
            });
          }
          b.aiStep = 'idle';
          b.aiTimer = 1.05;
        }
        break;
      }

      case 'beam_windup': {
        b.vx = 0;
        b.state = 'attack';
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          b.beamSightlineY = null;
          b.aiStep = 'beam_fire';
          b.subCount = 7;
          b.subTimer = 0;
          world?.camera?.shake?.(6, 0.45);
          world?.camera?.flash?.('#ef4444', 0.16, 0.4);
          world?.audio?.playSfx?.(SFX.BOSS_EXPLODE);
        }
        break;
      }

      case 'beam_fire': {
        b.vx = 0;
        b.state = 'attack';
        b.subTimer -= dt;
        if (b.subTimer <= 0 && b.subCount > 0) {
          b.subTimer = 0.065;
          b.subCount--;
          world?.projectiles?.spawn?.({
            type: PROJECTILE_TYPES.ECLIPSE_BEAM,
            x: cx + b.facing * 22,
            y: b.arena.floorY - 22,
            vx: b.facing * 320,
            vy: 0,
            owner: 'enemy',
            damage: 18,
            facing: b.facing,
            piercing: true,
            gravity: 0,
            lifetime: 1.6,
            radius: 11,
          });
        }
        if (b.subCount <= 0) {
          b.aiStep = 'idle';
          b.aiTimer = 0.95;
        }
        break;
      }
    }
  }

  checkPlayerAttacks(player, world) {
    const b = this.boss;
    if (!b || b.dead || b.dying || b.transforming || b.invulnerable || !player || player.dead) {
      return;
    }

    const atk = player.getAttackHitbox ? player.getAttackHitbox() : null;
    if (!atk) return;

    if (atk.attackId != null && b.lastHitAttackId === atk.attackId) return;
    if (atk.attackId == null && b.hitCooldown > 0) return;

    if (aabbOverlap(atk, b)) {
      b.lastHitAttackId = atk.attackId ?? null;
      b.hitCooldown = 0.18;
      this.damageBoss(atk.damage || player.atk || 14, player.x + player.w * 0.5, world, {
        isChaos: atk.isChaos,
      });

      // Plunge Dive bounce!
      if (atk.isPlunge && player.vy > -100) {
        player.vy = -285;
      }
    }
  }

  damageBoss(amount, sourceX, world, opts = {}) {
    const b = this.boss;
    if (!b || b.dead || b.dying || b.transforming || b.invulnerable) return false;

    const dmg = Math.max(1, Math.round(amount));
    b.hp = Math.max(0, b.hp - dmg);
    b.flashTimer = 0.14;

    const cx = b.x + b.w * 0.5;
    const cy = b.y + b.h * 0.5;
    const color = opts.isChaos ? '#00f0ff' : '#fbbf24';

    world?.audio?.playSfx?.(SFX.BOSS_HIT);
    world?.hitstop?.(0.025);
    world?.player?.addChaos?.(5);
    world?.particles?.emitText?.(cx + (Math.random() * 14 - 7), b.y - 6, `${dmg}`, color, 1.1);
    world?.particles?.emitBurst?.(cx, cy, {
      count: 8,
      color,
      speedMin: 40,
      speedMax: 120,
      life: 0.28,
      size: 2,
    });

    // Check HP depletion -> Phase 2 transformation OR Boss Defeat!
    if (b.hp <= 0) {
      if (b.type === BOSS_TYPES.LORD_VLADMIR && b.phase === 1) {
        // Trigger epic Eclipse Demon Phase 2 transformation!
        const cfg = BOSS_CONFIG[BOSS_TYPES.LORD_VLADMIR];
        const feetX = b.x + b.w * 0.5;
        const feetY = b.arena.floorY;

        b.phase = 2;
        b.name = cfg.phase2Name;
        b.w = cfg.phase2W;
        b.h = cfg.phase2H;
        b.x = feetX - b.w * 0.5;
        b.y = feetY - b.h;
        b.maxHp = cfg.phase2Hp;
        b.hp = 1;
        b.contactDamage = 18;
        b.transforming = true;
        b.transformTimer = 1.6;
        b.subTimer = 0;
        b.invulnerable = true;
        b.alpha = 1;
        b.state = 'phase2';

        // Clear Phase 1 projectiles cleanly
        this._clearEnemyProjectiles(world);

        world?.audio?.playSfx?.(SFX.BOSS_ROAR);
        world?.camera?.flash?.('#ef4444', 0.45, 0.85);
        world?.camera?.shake?.(8, 0.6);
        world?.showBanner?.('ECLIPSE DEMON VLADMIR', 'THE BLOOD MOON AWAKENS!', 2.6, '#ef4444');
        return true;
      }

      // Final Boss Defeat! Start dramatic multi-explosion sequence
      b.hp = 0;
      b.dying = true;
      b.dead = true;
      b.deathTimer = 1.8;
      b.explosionTick = 0;
      b.invulnerable = true;
      b.alpha = 1;
      b.state = 'dead';

      this._clearEnemyProjectiles(world);
      world?.hitstop?.(0.08);
      world?.camera?.flash?.('#ffffff', 0.25, 0.7);
      world?.audio?.playSfx?.(SFX.BOSS_ROAR);
      return true;
    }

    return true;
  }

  _clearEnemyProjectiles(world) {
    const list = world?.projectiles?.getAll?.();
    if (!Array.isArray(list)) return;
    for (const p of list) {
      if (p && p.owner === 'enemy') {
        p.dead = true;
      }
    }
  }

  draw(ctx, camera, time = 0) {
    const b = this.boss;
    if (!b) return;

    const camX = camera ? (camera.renderX ?? camera.x ?? 0) : 0;
    const camY = camera ? (camera.renderY ?? camera.y ?? 0) : 0;

    // 1. Abyssal Leviathan water-surface emerge warning bubbles
    if (b.emergeWarnX != null) {
      const wx = Math.round(b.emergeWarnX - camX);
      const wy = Math.round(b.arena.floorY - 14 - camY);
      ctx.save();
      ctx.strokeStyle = PALETTE.CHAOS_CYAN;
      ctx.lineWidth = 2;
      const r = 10 + Math.sin(time * 22) * 5;
      ctx.beginPath();
      ctx.ellipse(wx, wy, r * 1.5, 4, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Lord Vladmir Phase 2 Eclipse Beam crimson sightline telegraph!
    if (b.beamSightlineY != null) {
      const sy = Math.round(b.beamSightlineY - camY);
      const bx = Math.round(b.x + b.w * 0.5 - camX);
      const endX = b.facing > 0 ? 480 : 0;
      ctx.save();
      ctx.strokeStyle = Math.floor(time * 28) % 2 === 0 ? '#ef4444' : '#fef08a';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(bx, sy);
      ctx.lineTo(endX, sy);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Chronos Reaper golden clock rings!
    if (b.clockRingTimer > 0) {
      const cx = Math.round(b.x + b.w * 0.5 - camX);
      const cy = Math.round(b.y + b.h * 0.5 - camY);
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
      ctx.lineWidth = 1.5;
      const r = 28 + (1.6 - b.clockRingTimer) * 42;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      // Rotating clock hands
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(time * 6) * r * 0.85, cy + Math.sin(time * 6) * r * 0.85);
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(time * 1.5) * r * 0.55, cy + Math.sin(time * 1.5) * r * 0.55);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Draw the Boss sprite (bottom-center anchor!)
    const footX = Math.round(b.x + b.w * 0.5 - camX);
    const footY = Math.round(b.y + b.h - camY);
    const flash =
      (b.flashTimer > 0 && Math.floor(b.flashTimer * 40) % 2 === 0) ||
      (b.dying && Math.floor(time * 26) % 2 === 0);

    ctx.save();
    if (b.alpha < 1) {
      ctx.globalAlpha = Math.max(0, Math.min(1, b.alpha));
    }
    drawBoss(ctx, b.type, b.state, b.animFrame, footX, footY, b.facing, b.phase, flash);

    // Clear telegraph rune/gleam indicator
    if (b.telegraphTimer > 0 && Math.floor(time * 24) % 2 === 0) {
      ctx.strokeStyle = b.telegraphColor || '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(footX + b.facing * 10, footY - b.h * 0.65, 8, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // 5. Chronos Reaper orbiting mini-scythes visual
    if (b.orbitScythes.length > 0) {
      ctx.save();
      for (const s of b.orbitScythes) {
        const sx = Math.round(s.x - camX);
        const sy = Math.round(s.y - camY);
        ctx.strokeStyle = '#e2e8f0';
        ctx.fillStyle = '#a855f7';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx, sy, 6, time * 14, time * 14 + Math.PI * 1.3);
        ctx.stroke();
        ctx.fillRect(sx - 1, sy - 1, 3, 3);
      }
      ctx.restore();
    }
  }
}
