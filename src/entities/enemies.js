// ============================================================================
// Zerda: Nocturne of Chaos — Enemy Manager (12 Classic Castlevania Enemies)
// ============================================================================

import {
  TILE_SIZE,
  GRAVITY,
  MAX_FALL_SPEED,
  ENEMY_TYPES,
  PROJECTILE_TYPES,
  SFX,
} from '../constants.js';
import { aabbOverlap, moveAndCollide, isOnGround } from '../engine/physics.js';
import { drawEnemy } from '../art/enemySprites.js';

const ENEMY_CONFIG = Object.freeze({
  [ENEMY_TYPES.ZOMBIE]: {
    w: 14, h: 28, hp: 28, damage: 10, xp: 14, score: 150, chaos: 6,
    speed: 44, knockbackMult: 1.0, flying: false, ghost: false, dropChance: 0.5, dropTier: 'enemy',
  },
  [ENEMY_TYPES.SKELETON]: {
    w: 14, h: 28, hp: 36, damage: 12, xp: 20, score: 250, chaos: 8,
    speed: 54, knockbackMult: 0.9, flying: false, ghost: false, dropChance: 0.55, dropTier: 'enemy',
  },
  [ENEMY_TYPES.BAT]: {
    w: 16, h: 14, hp: 16, damage: 9, xp: 12, score: 150, chaos: 5,
    speed: 95, knockbackMult: 1.2, flying: true, ghost: false, dropChance: 0.45, dropTier: 'enemy',
  },
  [ENEMY_TYPES.MEDUSA_HEAD]: {
    w: 16, h: 16, hp: 18, damage: 11, xp: 15, score: 200, chaos: 6,
    speed: 92, knockbackMult: 1.0, flying: true, ghost: true, dropChance: 0.4, dropTier: 'enemy',
  },
  [ENEMY_TYPES.AXE_KNIGHT]: {
    w: 20, h: 32, hp: 72, damage: 16, xp: 38, score: 500, chaos: 12,
    speed: 38, knockbackMult: 0.35, flying: false, ghost: false, dropChance: 0.85, dropTier: 'elite',
  },
  [ENEMY_TYPES.BONE_PILLAR]: {
    w: 18, h: 32, hp: 64, damage: 14, xp: 32, score: 400, chaos: 10,
    speed: 0, knockbackMult: 0, flying: false, ghost: false, dropChance: 0.8, dropTier: 'elite',
  },
  [ENEMY_TYPES.FLEA_MAN]: {
    w: 14, h: 16, hp: 24, damage: 12, xp: 22, score: 300, chaos: 7,
    speed: 115, knockbackMult: 1.1, flying: false, ghost: false, dropChance: 0.55, dropTier: 'enemy',
  },
  [ENEMY_TYPES.GHOST]: {
    w: 16, h: 22, hp: 30, damage: 12, xp: 24, score: 300, chaos: 8,
    speed: 52, knockbackMult: 0.7, flying: true, ghost: true, dropChance: 0.6, dropTier: 'enemy',
  },
  [ENEMY_TYPES.MERMAN]: {
    w: 16, h: 26, hp: 32, damage: 12, xp: 24, score: 300, chaos: 8,
    speed: 50, knockbackMult: 0.9, flying: false, ghost: false, dropChance: 0.6, dropTier: 'enemy',
  },
  [ENEMY_TYPES.GARGOYLE]: {
    w: 20, h: 28, hp: 58, damage: 15, xp: 36, score: 450, chaos: 12,
    speed: 108, knockbackMult: 0.5, flying: false, ghost: false, dropChance: 0.8, dropTier: 'elite',
  },
  [ENEMY_TYPES.CLOCKWORK_KNIGHT]: {
    w: 20, h: 30, hp: 76, damage: 16, xp: 42, score: 550, chaos: 14,
    speed: 44, knockbackMult: 0.3, flying: false, ghost: false, dropChance: 0.85, dropTier: 'elite',
  },
  [ENEMY_TYPES.CULTIST]: {
    w: 16, h: 30, hp: 54, damage: 14, xp: 45, score: 600, chaos: 14,
    speed: 40, knockbackMult: 0.6, flying: true, ghost: true, dropChance: 0.85, dropTier: 'elite',
  },
});

export class EnemyManager {
  constructor() {
    this.enemies = [];
    this.medusaZones = [];
    this.medusaTimers = [];
    this._nextId = 1;
  }

  clear() {
    this.enemies = [];
    this.medusaZones = [];
    this.medusaTimers = [];
  }

  spawnFromLevel(levelManager) {
    this.clear();
    if (!levelManager) return;

    const spawns = levelManager.getEnemySpawns ? levelManager.getEnemySpawns() : [];
    for (const s of spawns) {
      this.spawn(s.type, s.x, s.y, {
        patrolRange: s.patrolRange,
        facing: s.facing,
        ...(s.opts || {}),
      });
    }

    const stage = levelManager.getCurrentStage ? levelManager.getCurrentStage() : null;
    if (stage && Array.isArray(stage.medusaZones)) {
      this.medusaZones = stage.medusaZones.slice();
      this.medusaTimers = this.medusaZones.map(() => 1.2);
    }
  }

  /**
   * Spawn an enemy with bottom-center feet at (feetX, feetY).
   */
  spawn(type, feetX, feetY, opts = {}) {
    const cfg = ENEMY_CONFIG[type] || ENEMY_CONFIG[ENEMY_TYPES.ZOMBIE];
    const enemy = {
      id: this._nextId++,
      type,
      x: feetX - cfg.w * 0.5,
      y: feetY - cfg.h,
      w: cfg.w,
      h: cfg.h,
      vx: 0,
      vy: 0,
      facing: opts.facing || -1,
      homeX: feetX,
      homeY: feetY,
      patrolRange: opts.patrolRange || 64,

      hp: opts.hp || cfg.hp,
      maxHp: opts.hp || cfg.hp,
      contactDamage: cfg.damage,
      xp: cfg.xp,
      score: cfg.score,
      chaosGain: cfg.chaos,
      speed: cfg.speed,
      knockbackMult: cfg.knockbackMult,
      flying: cfg.flying,
      ghost: cfg.ghost,
      dropChance: cfg.dropChance,
      dropTier: cfg.dropTier,

      state: type === ENEMY_TYPES.GARGOYLE ? 'statue' : 'idle',
      aiPhase: 'idle',
      aiTimer: 0.4 + Math.random() * 0.6,
      attackCooldown: 0.8 + Math.random() * 0.8,
      telegraphTimer: 0,
      telegraphColor: '#fbbf24',

      animFrame: 0,
      animTimer: 0,
      flashTimer: 0,
      hurtTimer: 0,
      hitCooldown: 0,
      lastHitAttackId: null,
      alpha: 1,
      wavePhase: Math.random() * Math.PI * 2,
      baseY: feetY - cfg.h,
      submerged: type === ENEMY_TYPES.MERMAN,
      awakened: type !== ENEMY_TYPES.GARGOYLE && type !== ENEMY_TYPES.BAT && type !== ENEMY_TYPES.MERMAN,
      burstLeft: 0,
      burstDelay: 0,
      hopToggle: false,
      ephemeral: !!opts.ephemeral,
      alive: true,
      dead: false,
    };

    if (type === ENEMY_TYPES.MEDUSA_HEAD) {
      enemy.state = 'move';
      enemy.awakened = true;
      enemy.vx = enemy.facing * enemy.speed;
    }

    this.enemies.push(enemy);
    return enemy;
  }

  getActiveEnemies() {
    return this.enemies.filter((e) => e.alive);
  }

  update(dt, world) {
    const player = world?.player;
    const level = world?.level;
    const camera = world?.camera;

    // Periodic Clocktower Medusa Head corridor spawners
    this._updateMedusaZones(dt, player, camera);

    const pCx = player ? player.x + player.w * 0.5 : 0;
    const pCy = player ? player.y + player.h * 0.5 : 0;
    const playerBox = player && player.getHitbox ? player.getHitbox() : player;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e.alive) {
        this.enemies.splice(i, 1);
        continue;
      }

      // Tick timers
      if (e.flashTimer > 0) e.flashTimer = Math.max(0, e.flashTimer - dt);
      if (e.hurtTimer > 0) e.hurtTimer = Math.max(0, e.hurtTimer - dt);
      if (e.hitCooldown > 0) e.hitCooldown = Math.max(0, e.hitCooldown - dt);
      if (e.attackCooldown > 0) e.attackCooldown = Math.max(0, e.attackCooldown - dt);
      if (e.telegraphTimer > 0) e.telegraphTimer = Math.max(0, e.telegraphTimer - dt);

      // Cull offscreen ephemeral Medusa Heads
      if (e.ephemeral && camera) {
        if (e.x + e.w < camera.x - 90 || e.x > camera.x + camera.width + 90) {
          this.enemies.splice(i, 1);
          continue;
        }
      }

      // Sleep far off-camera enemies so they don't wander offscreen prematurely
      if (camera && !e.ephemeral) {
        const margin = 120;
        if (
          e.x + e.w < camera.x - margin ||
          e.x > camera.x + camera.width + margin ||
          e.y + e.h < camera.y - margin ||
          e.y > camera.y + camera.height + margin
        ) {
          continue;
        }
      }

      // Run per-type AI unless currently recoiling from a hit
      if (e.hurtTimer > 0) {
        e.state = 'hurt';
        e.vx *= Math.pow(0.08, dt);
        if (!e.flying) {
          e.vy = Math.min(MAX_FALL_SPEED, e.vy + GRAVITY * dt);
        }
      } else {
        this._updateAI(e, dt, pCx, pCy, world);
      }

      // Physics integration
      if (e.ghost) {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
      } else if (e.flying) {
        moveAndCollide(e, dt, level, { ignorePlatforms: true });
      } else {
        e.vy = Math.min(MAX_FALL_SPEED, e.vy + GRAVITY * dt);
        const col = moveAndCollide(e, dt, level);
        if (col.hitLeft || col.hitRight) {
          if (e.type === ENEMY_TYPES.CLOCKWORK_KNIGHT && e.aiPhase === 'charge') {
            e.aiPhase = 'recover';
            e.aiTimer = 0.65;
            e.vx = -e.facing * 50;
            world?.camera?.shake?.(2.5, 0.12);
          } else {
            e.facing = -e.facing;
          }
        }
      }

      // Animation clock
      e.animTimer += dt;
      const fps = e.state === 'attack' ? 10 : e.state === 'move' ? 8 : 5;
      if (e.animTimer >= 1 / fps) {
        e.animTimer -= 1 / fps;
        e.animFrame = (e.animFrame + 1) % 8;
      }

      // Contact damage with Zerda (stone gargoyles & submerged mermen don't hurt until active)
      if (
        player &&
        !player.dead &&
        playerBox &&
        e.state !== 'statue' &&
        !e.submerged &&
        aabbOverlap(e, playerBox)
      ) {
        player.takeDamage(e.contactDamage, e.x + e.w * 0.5, world);
      }

      // Remove if fallen into abyss
      if (level && e.y > (level.height + 2) * TILE_SIZE) {
        this.enemies.splice(i, 1);
      }
    }
  }

  _updateMedusaZones(dt, player, camera) {
    if (!player || !camera || this.medusaZones.length === 0) return;
    const px = player.x + player.w * 0.5;
    const py = player.y + player.h * 0.5;

    // Cap active Medusa Heads to 3 so corridors stay fun and fair
    let activeMedusas = 0;
    for (const e of this.enemies) {
      if (e.alive && e.type === ENEMY_TYPES.MEDUSA_HEAD) activeMedusas++;
    }

    for (let i = 0; i < this.medusaZones.length; i++) {
      const z = this.medusaZones[i];
      if (px >= z.minX && px <= z.maxX) {
        this.medusaTimers[i] -= dt;
        if (this.medusaTimers[i] <= 0 && activeMedusas < 3) {
          this.medusaTimers[i] = z.interval || 3.0;
          const fromRight = player.facing >= 0;
          const spawnX = fromRight ? camera.x + camera.width + 20 : camera.x - 20;
          const spawnY = Math.max(
            z.minY,
            Math.min(z.maxY, py + (Math.random() * 48 - 24))
          );
          this.spawn(ENEMY_TYPES.MEDUSA_HEAD, spawnX, spawnY, {
            facing: fromRight ? -1 : 1,
            ephemeral: true,
          });
          activeMedusas++;
        }
      }
    }
  }

  _wouldFallOffLedge(e, dir, level) {
    if (!level) return false;
    const probeX = dir > 0 ? e.x + e.w + 3 : e.x - 3;
    const probeY = e.y + e.h + 4;
    const tx = Math.floor(probeX / TILE_SIZE);
    const ty = Math.floor(probeY / TILE_SIZE);
    return !level.isSolid(tx, ty) && !level.isPlatform(tx, ty);
  }

  _updateAI(e, dt, pCx, pCy, world) {
    const level = world?.level;
    const cx = e.x + e.w * 0.5;
    const cy = e.y + e.h * 0.5;
    const dx = pCx - cx;
    const dy = pCy - cy;
    const dist = Math.hypot(dx, dy);
    const dirToPlayer = dx >= 0 ? 1 : -1;
    const grounded = !e.flying && isOnGround(e, level);

    switch (e.type) {
      // ------------------------------------------------------------------
      // 1. ZOMBIE: Marches toward Zerda, lunges when close
      // ------------------------------------------------------------------
      case ENEMY_TYPES.ZOMBIE: {
        e.state = 'move';
        if (dist < 48 && Math.abs(dy) < 28 && e.attackCooldown <= 0) {
          e.facing = dirToPlayer;
          e.aiPhase = 'lunge';
          e.aiTimer = 0.28;
          e.attackCooldown = 1.6;
          e.state = 'attack';
        }
        if (e.aiPhase === 'lunge') {
          e.vx = e.facing * (e.speed * 2.1);
          e.state = 'attack';
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) e.aiPhase = 'march';
        } else {
          if (dist < 170) e.facing = dirToPlayer;
          if (grounded && this._wouldFallOffLedge(e, e.facing, level)) {
            e.facing = -e.facing;
          }
          e.vx = e.facing * e.speed;
        }
        break;
      }

      // ------------------------------------------------------------------
      // 2. SKELETON: Keeps mid-range, hops back if crowded, throws arcing bones
      // ------------------------------------------------------------------
      case ENEMY_TYPES.SKELETON: {
        e.facing = dirToPlayer;
        if (e.aiPhase === 'windup') {
          e.vx = 0;
          e.state = 'attack';
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            // Throw classic Castlevania arcing bone!
            world?.projectiles?.spawn?.({
              type: PROJECTILE_TYPES.BONE,
              x: cx + e.facing * 8,
              y: e.y + 8,
              vx: e.facing * (105 + Math.random() * 35),
              vy: -215 - Math.random() * 30,
              owner: 'enemy',
              damage: 11,
              facing: e.facing,
              gravity: 560,
              lifetime: 2.4,
              radius: 5,
            });
            e.aiPhase = 'idle';
            e.attackCooldown = 1.55;
          }
          break;
        }

        if (grounded && dist < 56 && e.aiTimer <= 0) {
          // Hop backward away from Zerda!
          e.vx = -dirToPlayer * 95;
          e.vy = -190;
          e.aiTimer = 0.75;
          e.state = 'move';
        } else if (grounded) {
          e.aiTimer = Math.max(0, e.aiTimer - dt);
          if (dist > 125 && dist < 210 && !this._wouldFallOffLedge(e, dirToPlayer, level)) {
            e.vx = dirToPlayer * e.speed;
            e.state = 'move';
          } else if (dist < 78 && !this._wouldFallOffLedge(e, -dirToPlayer, level)) {
            e.vx = -dirToPlayer * e.speed * 0.85;
            e.state = 'move';
          } else {
            e.vx = 0;
            e.state = 'idle';
          }

          if (dist < 175 && Math.abs(dy) < 70 && e.attackCooldown <= 0) {
            e.aiPhase = 'windup';
            e.aiTimer = 0.28;
            e.telegraphTimer = 0.28;
            e.telegraphColor = '#f8fafc';
            e.state = 'attack';
          }
        }
        break;
      }

      // ------------------------------------------------------------------
      // 3. BAT: Perches on ceiling, swoops in sine-curved wave when approached
      // ------------------------------------------------------------------
      case ENEMY_TYPES.BAT: {
        if (!e.awakened) {
          e.vx = 0;
          e.vy = 0;
          e.state = 'idle';
          if (dist < 165) {
            e.awakened = true;
            e.facing = dirToPlayer;
            e.baseY = Math.min(pCy - 8, cy + 42);
            e.aiPhase = 'swoop';
            e.wavePhase = 0;
          }
        } else {
          e.state = 'move';
          e.wavePhase += dt * 6.5;
          e.vx = e.facing * e.speed;
          const targetY = e.baseY + Math.sin(e.wavePhase) * 24;
          e.vy = (targetY - cy) * 4.5;
          // Turn around if past player by a wide margin
          if ((e.facing > 0 && cx > pCx + 150) || (e.facing < 0 && cx < pCx - 150)) {
            e.facing = -e.facing;
            e.baseY = pCy - 10;
          }
        }
        break;
      }

      // ------------------------------------------------------------------
      // 4. MEDUSA HEAD: Glides in classic Castlevania sine wave!
      // ------------------------------------------------------------------
      case ENEMY_TYPES.MEDUSA_HEAD: {
        e.state = 'move';
        e.wavePhase += dt * 4.6;
        e.vx = e.facing * e.speed;
        e.vy = Math.cos(e.wavePhase) * 95;
        break;
      }

      // ------------------------------------------------------------------
      // 5. AXE KNIGHT: Armored marcher, throws high or low boomerang axes
      // ------------------------------------------------------------------
      case ENEMY_TYPES.AXE_KNIGHT: {
        e.facing = dirToPlayer;
        if (e.aiPhase === 'windup') {
          e.vx = 0;
          e.state = 'attack';
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            const high = e.hopToggle;
            e.hopToggle = !e.hopToggle;
            world?.projectiles?.spawn?.({
              type: PROJECTILE_TYPES.AXE_ENEMY,
              x: cx + e.facing * 10,
              y: high ? e.y + 7 : e.y + 20,
              vx: e.facing * 155,
              vy: 0,
              owner: 'enemy',
              damage: 14,
              facing: e.facing,
              gravity: 0,
              lifetime: 2.2,
              radius: 7,
              data: { boomerang: true, accel: -e.facing * 260 },
            });
            e.aiPhase = 'march';
            e.attackCooldown = 1.9;
          }
          break;
        }

        // Slow menacing advance
        if (dist < 170 && dist > 56 && !this._wouldFallOffLedge(e, e.facing, level)) {
          e.vx = e.facing * e.speed;
          e.state = 'move';
        } else {
          e.vx = 0;
          e.state = 'idle';
        }

        if (dist < 165 && Math.abs(dy) < 60 && e.attackCooldown <= 0) {
          e.aiPhase = 'windup';
          e.aiTimer = 0.42;
          e.telegraphTimer = 0.42;
          e.telegraphColor = '#fb7185';
          e.state = 'attack';
        }
        break;
      }

      // ------------------------------------------------------------------
      // 6. BONE PILLAR: Stationary dragon-skull turret firing 2-shot fireballs
      // ------------------------------------------------------------------
      case ENEMY_TYPES.BONE_PILLAR: {
        e.vx = 0;
        e.facing = dirToPlayer;
        if (e.burstLeft > 0) {
          e.state = 'attack';
          e.burstDelay -= dt;
          if (e.burstDelay <= 0) {
            world?.projectiles?.spawn?.({
              type: PROJECTILE_TYPES.FIREBALL,
              x: cx + e.facing * 11,
              y: e.y + 10,
              vx: e.facing * 140,
              vy: 0,
              owner: 'enemy',
              damage: 13,
              facing: e.facing,
              gravity: 0,
              lifetime: 2.6,
              radius: 5,
            });
            e.burstLeft--;
            e.burstDelay = 0.34;
            if (e.burstLeft === 0) {
              e.attackCooldown = 2.1;
            }
          }
        } else if (e.aiPhase === 'charge') {
          e.state = 'attack';
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            e.aiPhase = 'idle';
            e.burstLeft = 2;
            e.burstDelay = 0;
          }
        } else {
          e.state = 'idle';
          if (dist < 205 && Math.abs(dy) < 64 && e.attackCooldown <= 0) {
            e.aiPhase = 'charge';
            e.aiTimer = 0.45;
            e.telegraphTimer = 0.45;
            e.telegraphColor = '#f97316';
          }
        }
        break;
      }

      // ------------------------------------------------------------------
      // 7. FLEA MAN: Crouches then bounds erratically in high/low hops
      // ------------------------------------------------------------------
      case ENEMY_TYPES.FLEA_MAN: {
        if (grounded) {
          e.vx *= 0.7;
          e.facing = dirToPlayer;
          e.state = 'idle';
          e.aiTimer -= dt;
          if (e.aiTimer <= 0 && dist < 190) {
            const highHop = e.hopToggle;
            e.hopToggle = !e.hopToggle;
            e.vx = e.facing * (highHop ? 95 : 140);
            e.vy = highHop ? -295 : -185;
            e.aiTimer = 0.25 + Math.random() * 0.25;
            e.state = 'move';
          }
        } else {
          e.state = 'move';
        }
        break;
      }

      // ------------------------------------------------------------------
      // 8. GHOST: Drifts smoothly through walls, phases semi-transparent
      // ------------------------------------------------------------------
      case ENEMY_TYPES.GHOST: {
        e.state = 'move';
        e.wavePhase += dt * 3.2;
        e.alpha = 0.52 + 0.44 * Math.sin(e.wavePhase);
        e.facing = dirToPlayer;
        if (dist > 4) {
          const surge = e.alpha < 0.65 ? 1.25 : 0.9;
          const nx = dx / dist;
          const ny = dy / dist;
          e.vx += (nx * e.speed * surge - e.vx) * Math.min(1, dt * 3.5);
          e.vy += (ny * e.speed * surge - e.vy) * Math.min(1, dt * 3.5);
        }
        break;
      }

      // ------------------------------------------------------------------
      // 9. MERMAN: Leaps out of catacomb water with splash, walks, spits hydro-orb
      // ------------------------------------------------------------------
      case ENEMY_TYPES.MERMAN: {
        if (e.submerged) {
          e.vx = 0;
          e.vy = 0;
          e.state = 'idle';
          if (dist < 165) {
            e.submerged = false;
            e.awakened = true;
            e.facing = dirToPlayer;
            e.vy = -290;
            e.vx = e.facing * 58;
            e.state = 'move';
            world?.particles?.emitWaterSplash?.(cx, e.y + e.h, 12);
          }
          break;
        }

        if (e.aiPhase === 'spit') {
          e.vx = 0;
          e.state = 'attack';
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            world?.projectiles?.spawn?.({
              type: PROJECTILE_TYPES.HYDRO_ORB,
              x: cx + e.facing * 9,
              y: e.y + 8,
              vx: e.facing * 135,
              vy: -10,
              owner: 'enemy',
              damage: 12,
              facing: e.facing,
              gravity: 40,
              lifetime: 2.2,
              radius: 5,
            });
            e.aiPhase = 'walk';
            e.attackCooldown = 1.85;
          }
          break;
        }

        if (grounded) {
          e.state = 'move';
          if (Math.abs(cx - e.homeX) > e.patrolRange) {
            e.facing = cx > e.homeX ? -1 : 1;
          }
          e.vx = e.facing * e.speed;

          if (dist < 150 && Math.abs(dy) < 52 && e.attackCooldown <= 0) {
            e.facing = dirToPlayer;
            e.aiPhase = 'spit';
            e.aiTimer = 0.3;
            e.telegraphTimer = 0.3;
            e.telegraphColor = '#00f0ff';
            e.state = 'attack';
          }
        }
        break;
      }

      // ------------------------------------------------------------------
      // 10. GARGOYLE: Stone statue until Zerda enters range -> shatters & swoops!
      // ------------------------------------------------------------------
      case ENEMY_TYPES.GARGOYLE: {
        if (!e.awakened) {
          e.vx = 0;
          e.state = 'statue';
          if (dist < 130) {
            e.awakened = true;
            e.flying = true;
            e.facing = dirToPlayer;
            e.aiPhase = 'hover';
            e.aiTimer = 0.45;
            e.vy = -90;
            e.state = 'move';
            world?.audio?.playSfx?.(SFX.WALL_BREAK);
            world?.particles?.emitDebris?.(cx, cy, 10, '#94a3b8');
          }
          break;
        }

        e.facing = dirToPlayer;
        if (e.aiPhase === 'swoop') {
          e.state = 'attack';
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            e.aiPhase = 'recover';
            e.aiTimer = 0.9;
          }
        } else if (e.aiPhase === 'windup') {
          e.vx *= 0.85;
          e.vy *= 0.85;
          e.state = 'attack';
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            const len = Math.max(1, dist);
            e.vx = (dx / len) * 165;
            e.vy = (dy / len) * 145;
            e.aiPhase = 'swoop';
            e.aiTimer = 0.65;
          }
        } else {
          // Hover above player then wind up swoop
          e.state = 'move';
          const desiredX = pCx - dirToPlayer * 65;
          const desiredY = pCy - 56;
          e.vx += ((desiredX - cx) * 2.4 - e.vx) * Math.min(1, dt * 4);
          e.vy += ((desiredY - cy) * 2.4 - e.vy) * Math.min(1, dt * 4);
          e.aiTimer -= dt;
          if (e.aiTimer <= 0 && dist < 175) {
            e.aiPhase = 'windup';
            e.aiTimer = 0.36;
            e.telegraphTimer = 0.36;
            e.telegraphColor = '#c084fc';
          }
        }
        break;
      }

      // ------------------------------------------------------------------
      // 11. CLOCKWORK KNIGHT: Winds up with sparks then spinning blade charge!
      // ------------------------------------------------------------------
      case ENEMY_TYPES.CLOCKWORK_KNIGHT: {
        if (e.aiPhase === 'windup') {
          e.vx = 0;
          e.state = 'attack';
          e.aiTimer -= dt;
          if (Math.random() < 0.45) {
            world?.particles?.emitBurst?.(cx, cy, {
              count: 2,
              color: '#fbbf24',
              speedMin: 25,
              speedMax: 75,
              life: 0.2,
              size: 2,
            });
          }
          if (e.aiTimer <= 0) {
            e.aiPhase = 'charge';
            e.aiTimer = 0.72;
            e.vx = e.facing * 190;
          }
          break;
        }

        if (e.aiPhase === 'charge') {
          e.state = 'attack';
          e.vx = e.facing * 190;
          e.aiTimer -= dt;
          if ((grounded && this._wouldFallOffLedge(e, e.facing, level)) || e.aiTimer <= 0) {
            e.aiPhase = 'recover';
            e.aiTimer = 0.65;
            e.vx = 0;
            e.attackCooldown = 1.6;
          }
          break;
        }

        if (e.aiPhase === 'recover') {
          e.vx *= 0.82;
          e.state = 'idle';
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) e.aiPhase = 'patrol';
          break;
        }

        // Patrol
        e.state = 'move';
        if (
          (grounded && this._wouldFallOffLedge(e, e.facing, level)) ||
          Math.abs(cx - e.homeX) > e.patrolRange
        ) {
          e.facing = -e.facing;
        }
        e.vx = e.facing * e.speed;

        if (dist < 145 && Math.abs(dy) < 36 && e.attackCooldown <= 0) {
          e.facing = dirToPlayer;
          e.aiPhase = 'windup';
          e.aiTimer = 0.5;
          e.telegraphTimer = 0.5;
          e.telegraphColor = '#fbbf24';
        }
        break;
      }

      // ------------------------------------------------------------------
      // 12. CULTIST: Levitates, teleports, casts homing dark orbs
      // ------------------------------------------------------------------
      case ENEMY_TYPES.CULTIST: {
        e.facing = dirToPlayer;
        e.wavePhase += dt * 3.8;
        e.vy = Math.sin(e.wavePhase) * 22;
        e.vx = 0;

        if (e.aiPhase === 'cast') {
          e.state = 'attack';
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            const len = Math.max(1, dist);
            world?.projectiles?.spawn?.({
              type: PROJECTILE_TYPES.DARK_ORB,
              x: cx + e.facing * 8,
              y: e.y + 10,
              vx: (dx / len) * 115,
              vy: (dy / len) * 115,
              owner: 'enemy',
              damage: 14,
              facing: e.facing,
              gravity: 0,
              lifetime: 2.8,
              radius: 5,
              data: { homing: true, turnRate: 2.2, speed: 115 },
            });
            e.aiPhase = 'teleport_out';
            e.aiTimer = 0.45;
            e.attackCooldown = 1.9;
          }
          break;
        }

        if (e.aiPhase === 'teleport_out') {
          e.state = 'idle';
          e.alpha = Math.max(0.15, e.aiTimer / 0.45);
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            world?.particles?.emitBurst?.(cx, cy, {
              count: 10, color: '#e11d48', speedMin: 30, speedMax: 90, life: 0.35, size: 2,
            });
            // Teleport to opposite flanking spot within patrol range
            const side = cx > pCx ? -1 : 1;
            const targetX = Math.max(
              e.homeX - e.patrolRange - 32,
              Math.min(e.homeX + e.patrolRange + 32, pCx + side * 88)
            );
            e.x = targetX - e.w * 0.5;
            e.y = e.baseY;
            e.aiPhase = 'teleport_in';
            e.aiTimer = 0.35;
            world?.particles?.emitBurst?.(targetX, e.y + e.h * 0.5, {
              count: 10, color: '#a855f7', speedMin: 30, speedMax: 85, life: 0.35, size: 2,
            });
          }
          break;
        }

        if (e.aiPhase === 'teleport_in') {
          e.state = 'idle';
          e.alpha = Math.min(1, 1 - e.aiTimer / 0.35);
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            e.alpha = 1;
            e.aiPhase = 'idle';
          }
          break;
        }

        e.alpha = 1;
        e.state = 'idle';
        if (dist < 195 && e.attackCooldown <= 0) {
          e.aiPhase = 'cast';
          e.aiTimer = 0.42;
          e.telegraphTimer = 0.42;
          e.telegraphColor = '#e11d48';
          e.state = 'attack';
        }
        break;
      }

      default:
        e.vx = 0;
        break;
    }
  }

  checkPlayerAttacks(player, world) {
    if (!player || player.dead) return;
    const atk = player.getAttackHitbox ? player.getAttackHitbox() : null;
    if (!atk) return;

    const pCx = player.x + player.w * 0.5;
    let bounced = false;

    for (const e of this.enemies) {
      if (!e.alive || e.submerged) continue;
      if (atk.attackId != null && e.lastHitAttackId === atk.attackId) continue;
      if (atk.attackId == null && e.hitCooldown > 0) continue;

      if (aabbOverlap(atk, e)) {
        // Stone Gargoyle wakes up with stone clink if struck while disguised!
        if (e.type === ENEMY_TYPES.GARGOYLE && e.state === 'statue') {
          e.lastHitAttackId = atk.attackId ?? null;
          e.hitCooldown = 0.2;
          e.awakened = true;
          e.flying = true;
          e.vy = -85;
          e.aiPhase = 'hover';
          e.aiTimer = 0.35;
          e.state = 'move';
          world?.audio?.playSfx?.(SFX.GUARD);
          world?.particles?.emitDebris?.(e.x + e.w * 0.5, e.y + e.h * 0.5, 10, '#94a3b8');
          continue;
        }

        e.lastHitAttackId = atk.attackId ?? null;
        e.hitCooldown = 0.18;
        this.damageEnemy(e, atk.damage || player.atk || 14, pCx, world, {
          knockback: atk.knockback,
          isChaos: atk.isChaos,
        });

        // Plunge Dive bounce!
        if (atk.isPlunge && !bounced && player.vy > -100) {
          player.vy = -275;
          bounced = true;
        }
      }
    }
  }

  damageEnemy(enemy, amount, sourceX, world, opts = {}) {
    if (!enemy || !enemy.alive) return false;
    if (enemy.type === ENEMY_TYPES.GARGOYLE && enemy.state === 'statue') {
      enemy.awakened = true;
      enemy.flying = true;
      enemy.state = 'move';
      world?.audio?.playSfx?.(SFX.GUARD);
      world?.particles?.emitDebris?.(enemy.x + enemy.w * 0.5, enemy.y + enemy.h * 0.5, 8, '#94a3b8');
      return false;
    }

    const dmg = Math.max(1, Math.round(amount));
    enemy.hp -= dmg;
    enemy.flashTimer = 0.14;
    enemy.hurtTimer = 0.14;

    const cx = enemy.x + enemy.w * 0.5;
    const cy = enemy.y + enemy.h * 0.5;
    const kbDir = cx >= sourceX ? 1 : -1;
    const kb = (opts.knockback ?? 110) * enemy.knockbackMult;
    if (kb > 0) {
      enemy.vx = kbDir * kb;
      if (!enemy.flying && !enemy.ghost) {
        enemy.vy = Math.min(enemy.vy, -85 * enemy.knockbackMult);
      }
    }

    // Floating damage number + hit sparks
    const dmgColor = opts.isChaos ? '#00f0ff' : '#ffffff';
    world?.particles?.emitText?.(cx, enemy.y - 4, `${dmg}`, dmgColor, opts.isChaos ? 1.15 : 1);
    world?.particles?.emitBurst?.(cx, cy, {
      count: opts.isChaos ? 10 : 6,
      color: opts.isChaos ? '#00f0ff' : '#fbbf24',
      speedMin: 40,
      speedMax: 120,
      life: 0.28,
      size: 2,
    });

    if (enemy.hp <= 0) {
      enemy.alive = false;
      enemy.dead = true;
      world?.audio?.playSfx?.(SFX.HIT_HEAVY);
      world?.hitstop?.(0.035);
      world?.camera?.shake?.(2.5, 0.12);

      // Death burst
      world?.particles?.emitBurst?.(cx, cy, {
        count: 16,
        color: '#e11d48',
        speedMin: 45,
        speedMax: 145,
        life: 0.45,
        size: 3,
      });
      world?.particles?.emitChaosFlames?.(cx, cy, 8);

      world?.player?.addXp?.(enemy.xp, world);
      world?.player?.addChaos?.(enemy.chaosGain);
      world?.addScore?.(enemy.score);

      if (Math.random() < enemy.dropChance) {
        world?.pickups?.spawnRandomDrop?.(cx, cy, enemy.dropTier);
      }
      return true;
    }

    world?.audio?.playSfx?.(opts.isChaos ? SFX.CRIT : SFX.HIT);
    world?.hitstop?.(0.02);
    world?.player?.addChaos?.(Math.ceil(enemy.chaosGain * 0.35));
    return true;
  }

  draw(ctx, camera, time = 0) {
    const camX = camera ? (camera.renderX ?? camera.x ?? 0) : 0;
    const camY = camera ? (camera.renderY ?? camera.y ?? 0) : 0;
    const viewW = camera ? camera.width || 480 : 480;
    const viewH = camera ? camera.height || 270 : 270;

    for (const e of this.enemies) {
      if (!e.alive || e.submerged) continue;
      if (
        e.x + e.w < camX - 40 ||
        e.x > camX + viewW + 40 ||
        e.y + e.h < camY - 40 ||
        e.y > camY + viewH + 40
      ) {
        continue;
      }

      const footX = Math.round(e.x + e.w * 0.5 - camX);
      const footY = Math.round(e.y + e.h - camY);
      const flash = e.flashTimer > 0 && Math.floor(e.flashTimer * 40) % 2 === 0;

      ctx.save();
      if (e.alpha < 1) {
        ctx.globalAlpha = Math.max(0.15, Math.min(1, e.alpha));
      }

      drawEnemy(ctx, e.type, e.state, e.animFrame, footX, footY, e.facing, flash);

      // Subtle readable telegraph flash before ranged/charge attacks
      if (e.telegraphTimer > 0 && Math.floor(time * 24) % 2 === 0) {
        ctx.fillStyle = e.telegraphColor || '#fbbf24';
        ctx.fillRect(footX + e.facing * 6 - 2, footY - e.h + 5, 4, 4);
      }

      // Crisp mini HP bar for damaged heavy/elite enemies
      if (e.maxHp >= 50 && e.hp < e.maxHp && e.state !== 'statue') {
        const barW = 18;
        const bx = Math.round(footX - barW * 0.5);
        const by = Math.round(footY - e.h - 6);
        const pct = Math.max(0, e.hp / e.maxHp);
        ctx.fillStyle = '#0b0714';
        ctx.fillRect(bx - 1, by - 1, barW + 2, 4);
        ctx.fillStyle = '#e11d48';
        ctx.fillRect(bx, by, Math.round(barW * pct), 2);
      }

      ctx.restore();
    }
  }
}
