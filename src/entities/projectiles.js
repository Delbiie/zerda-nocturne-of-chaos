// ============================================================================
// Zerda: Nocturne of Chaos — Player, Enemy & Boss Projectile Manager
// ============================================================================

import {
  TILE_SIZE,
  PROJECTILE_TYPES,
  SFX,
  PALETTE,
} from '../constants.js';
import { drawProjectileSprite } from '../art/zerdaSprites.js';
import { aabbOverlap } from '../engine/physics.js';

const DEFAULT_SPECS = {
  // Player projectiles
  [PROJECTILE_TYPES.CHAOS_WAVE]:   { radius: 10, piercing: true,  gravity: 0,   lifetime: 0.95, passThroughWalls: true,  hitCooldown: 0.25, animFps: 14 },
  [PROJECTILE_TYPES.SPIRIT_CROSS]: { radius: 9,  piercing: true,  gravity: 0,   lifetime: 2.3,  passThroughWalls: true,  hitCooldown: 0.2,  animFps: 18 },
  [PROJECTILE_TYPES.AQUA_VIAL]:    { radius: 6,  piercing: false, gravity: 660, lifetime: 1.8,  passThroughWalls: false, hitCooldown: 0.1,  animFps: 12 },
  [PROJECTILE_TYPES.AQUA_FLAME]:   { radius: 8,  piercing: true,  gravity: 500, lifetime: 0.65, passThroughWalls: false, hitCooldown: 0.2,  animFps: 14 },
  [PROJECTILE_TYPES.SPIRIT_AXE]:   { radius: 9,  piercing: true,  gravity: 650, lifetime: 1.9,  passThroughWalls: true,  hitCooldown: 0.24, animFps: 18 },
  [PROJECTILE_TYPES.CHAOS_NOVA]:   { radius: 18, piercing: true,  gravity: 0,   lifetime: 1.1,  passThroughWalls: true,  hitCooldown: 0.22, animFps: 14 },

  // Enemy & Boss projectiles
  [PROJECTILE_TYPES.BONE]:         { radius: 6,  piercing: false, gravity: 520, lifetime: 2.4,  passThroughWalls: false, hitCooldown: 0.2,  animFps: 16 },
  [PROJECTILE_TYPES.FIREBALL]:     { radius: 5,  piercing: false, gravity: 0,   lifetime: 3.0,  passThroughWalls: false, hitCooldown: 0.2,  animFps: 12 },
  [PROJECTILE_TYPES.AXE_ENEMY]:    { radius: 7,  piercing: false, gravity: 520, lifetime: 2.5,  passThroughWalls: true,  hitCooldown: 0.2,  animFps: 16 },
  [PROJECTILE_TYPES.HYDRO_ORB]:    { radius: 7,  piercing: false, gravity: 0,   lifetime: 3.0,  passThroughWalls: false, hitCooldown: 0.2,  animFps: 10 },
  [PROJECTILE_TYPES.DARK_ORB]:     { radius: 7,  piercing: false, gravity: 0,   lifetime: 3.2,  passThroughWalls: true,  hitCooldown: 0.2,  animFps: 12 },
  [PROJECTILE_TYPES.FEATHER_DART]: { radius: 5,  piercing: false, gravity: 0,   lifetime: 2.4,  passThroughWalls: false, hitCooldown: 0.2,  animFps: 12 },
  [PROJECTILE_TYPES.MINI_SCYTHE]:  { radius: 8,  piercing: false, gravity: 0,   lifetime: 3.4,  passThroughWalls: true,  hitCooldown: 0.2,  animFps: 18 },
  [PROJECTILE_TYPES.HELLFIRE_ORB]: { radius: 7,  piercing: false, gravity: 0,   lifetime: 3.0,  passThroughWalls: true,  hitCooldown: 0.2,  animFps: 14 },
  [PROJECTILE_TYPES.BAT_SWARM]:    { radius: 7,  piercing: false, gravity: 0,   lifetime: 3.5,  passThroughWalls: true,  hitCooldown: 0.2,  animFps: 14 },
  [PROJECTILE_TYPES.BLOOD_METEOR]: { radius: 10, piercing: false, gravity: 180, lifetime: 3.0,  passThroughWalls: false, hitCooldown: 0.2,  animFps: 12 },
  [PROJECTILE_TYPES.ECLIPSE_BEAM]: { radius: 10, piercing: true,  gravity: 0,   lifetime: 1.8,  passThroughWalls: true,  hitCooldown: 0.25, animFps: 16 },
  [PROJECTILE_TYPES.SHOCKWAVE]:    { radius: 10, piercing: true,  gravity: 0,   lifetime: 2.4,  passThroughWalls: false, hitCooldown: 0.25, animFps: 14 },
  [PROJECTILE_TYPES.SKULL_ORB]:    { radius: 7,  piercing: false, gravity: 0,   lifetime: 3.2,  passThroughWalls: true,  hitCooldown: 0.2,  animFps: 12 },
};

export class ProjectileManager {
  constructor() {
    this.projectiles = [];
    this._nextId = 1;
    this._hitsCheckedThisTick = false;
  }

  clear() {
    this.projectiles.length = 0;
  }

  getAll() {
    return this.projectiles;
  }

  spawn(config) {
    if (!config || !config.type) return null;
    const spec = DEFAULT_SPECS[config.type] || {
      radius: 6,
      piercing: false,
      gravity: 0,
      lifetime: 2.5,
      passThroughWalls: false,
      hitCooldown: 0.2,
      animFps: 12,
    };

    const p = {
      id: this._nextId++,
      type: config.type,
      x: config.x ?? 0,
      y: config.y ?? 0,
      vx: config.vx ?? 0,
      vy: config.vy ?? 0,
      owner: config.owner || 'enemy',
      damage: config.damage ?? 12,
      facing: config.facing ?? (config.vx < 0 ? -1 : 1),
      piercing: config.piercing ?? spec.piercing,
      gravity: config.gravity ?? spec.gravity,
      lifetime: config.lifetime ?? spec.lifetime,
      maxLifetime: config.lifetime ?? spec.lifetime,
      radius: config.radius ?? spec.radius,
      passThroughWalls: config.data?.passThroughWalls ?? spec.passThroughWalls,
      hitCooldown: spec.hitCooldown,
      animFps: spec.animFps,
      data: config.data ? { ...config.data } : {},

      age: 0,
      frame: 0,
      animTimer: 0,
      trailTimer: 0,
      reflected: false,
      dead: false,
      hitTimers: new Map(),
    };

    // Setup boomerang defaults for Spirit Cross & boomerang enemy axes
    if (p.type === PROJECTILE_TYPES.SPIRIT_CROSS) {
      if (p.data.initialFacing == null) p.data.initialFacing = p.facing || 1;
      if (p.data.accel == null) p.data.accel = -p.data.initialFacing * 500;
    } else if (p.type === PROJECTILE_TYPES.AXE_ENEMY && p.data.boomerang) {
      p.gravity = 0;
      if (p.data.initialFacing == null) p.data.initialFacing = p.facing || 1;
      if (p.data.accel == null) {
        p.data.accel = p.data.returnAccel ?? -p.data.initialFacing * 340;
      }
    } else if (p.type === PROJECTILE_TYPES.DARK_ORB || p.type === PROJECTILE_TYPES.SKULL_ORB) {
      if (p.data.homing == null) p.data.homing = true;
    } else if (p.type === PROJECTILE_TYPES.BAT_SWARM || p.type === PROJECTILE_TYPES.HYDRO_ORB) {
      p.data.baseY = p.y;
    }

    this.projectiles.push(p);
    return p;
  }

  _shatterAquaVial(p, world) {
    if (p.dead) return;
    p.dead = true;
    world?.audio?.playSfx(SFX.AQUA_SHATTER);
    world?.particles?.emitWaterSplash(p.x, p.y, 12);
    world?.particles?.emitBurst(p.x, p.y, {
      count: 10,
      colors: [PALETTE.CHAOS_CYAN, '#ffffff', '#38bdf8'],
      speedMin: 35,
      speedMax: 95,
      vyBias: -50,
      lifeMin: 0.2,
      lifeMax: 0.38,
      sizeMin: 1,
      sizeMax: 3,
    });

    // Spawn first creeping holy-water flame pillar on the floor
    this.spawn({
      type: PROJECTILE_TYPES.AQUA_FLAME,
      x: p.x,
      y: p.y - 2,
      vx: p.facing * 68,
      vy: 40,
      owner: 'player',
      damage: p.data.flameDamage ?? p.damage,
      facing: p.facing,
      piercing: true,
      gravity: 540,
      lifetime: 0.62,
      radius: 8,
      data: {
        chainRemaining: 3,
        chainTimer: 0.11,
        flameDamage: p.data.flameDamage ?? p.damage,
      },
    });
  }

  _getBox(p) {
    const r = p.radius;
    return { x: p.x - r, y: p.y - r, w: r * 2, h: r * 2 };
  }

  update(dt, world) {
    this._hitsCheckedThisTick = false;
    const level = world?.level;
    const player = world?.player;

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (p.dead) {
        this.projectiles.splice(i, 1);
        continue;
      }

      p.age += dt;
      p.lifetime -= dt;
      if (p.lifetime <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }

      // Tick per-target hit cooldowns
      for (const [target, t] of p.hitTimers.entries()) {
        const next = t - dt;
        if (next <= 0) p.hitTimers.delete(target);
        else p.hitTimers.set(target, next);
      }

      // Special projectile behaviors
      if (p.type === PROJECTILE_TYPES.SPIRIT_CROSS || (p.type === PROJECTILE_TYPES.AXE_ENEMY && p.data.boomerang)) {
        p.vx += (p.data.accel ?? p.data.returnAccel ?? -p.facing * 480) * dt;
        // Cap reverse speed
        const maxRet = 270;
        if (p.vx > maxRet) p.vx = maxRet;
        if (p.vx < -maxRet) p.vx = -maxRet;
      } else if (
        p.owner === 'enemy' &&
        (p.data.homing || p.type === PROJECTILE_TYPES.MINI_SCYTHE) &&
        player &&
        !player.dead &&
        p.age < 1.8
      ) {
        const tx = player.feetX;
        const ty = player.y + player.h * 0.45;
        const dx = tx - p.x;
        const dy = ty - p.y;
        const dist = Math.hypot(dx, dy) || 1;
        const turnRate = p.type === PROJECTILE_TYPES.MINI_SCYTHE ? 160 : 125;
        p.vx += (dx / dist) * turnRate * dt;
        p.vy += (dy / dist) * turnRate * dt;
        const spd = Math.hypot(p.vx, p.vy);
        const maxSpd = p.data.maxSpeed || 145;
        if (spd > maxSpd) {
          p.vx = (p.vx / spd) * maxSpd;
          p.vy = (p.vy / spd) * maxSpd;
        }
      } else if (p.type === PROJECTILE_TYPES.BAT_SWARM) {
        p.vy = Math.cos(p.age * 8) * 58;
      } else if (p.type === PROJECTILE_TYPES.HYDRO_ORB && p.data.wave) {
        p.vy = Math.sin(p.age * 7) * 44;
      }

      // Creeping Aqua Flame chain spawner
      if (p.type === PROJECTILE_TYPES.AQUA_FLAME && p.data.chainRemaining > 0) {
        p.data.chainTimer -= dt;
        if (p.data.chainTimer <= 0) {
          const nextRem = p.data.chainRemaining - 1;
          p.data.chainRemaining = 0; // only spawn once per segment
          const nextX = p.x + p.facing * 16;
          // Don't spawn inside a solid wall
          const tx = Math.floor(nextX / TILE_SIZE);
          const ty = Math.floor(p.y / TILE_SIZE);
          if (!level || !level.isSolid(tx, ty)) {
            this.spawn({
              type: PROJECTILE_TYPES.AQUA_FLAME,
              x: nextX,
              y: p.y - 2,
              vx: p.facing * 52,
              vy: 40,
              owner: 'player',
              damage: p.data.flameDamage ?? p.damage,
              facing: p.facing,
              piercing: true,
              gravity: 540,
              lifetime: 0.58,
              radius: 8,
              data: {
                chainRemaining: nextRem,
                chainTimer: 0.11,
                flameDamage: p.data.flameDamage ?? p.damage,
              },
            });
          }
        }
      }

      // Gravity & motion
      if (p.gravity) {
        p.vy = Math.min(460, p.vy + p.gravity * dt);
      }

      const prevY = p.y;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.vx !== 0 && p.type !== PROJECTILE_TYPES.SPIRIT_CROSS) {
        p.facing = p.vx >= 0 ? 1 : -1;
      }

      // Animation frame
      p.animTimer += dt;
      const frameDur = 1 / Math.max(1, p.animFps);
      while (p.animTimer >= frameDur) {
        p.animTimer -= frameDur;
        p.frame = (p.frame + 1) % 8;
      }

      // Ambient particle trails
      p.trailTimer += dt;
      if (p.trailTimer >= 0.055) {
        p.trailTimer = 0;
        this._emitTrail(p, world);
      }

      // World / Tile Collisions
      if (level) {
        const tx = Math.floor(p.x / TILE_SIZE);
        const ty = Math.floor(p.y / TILE_SIZE);

        // Player projectiles break candles & secret walls
        if (p.owner === 'player') {
          level.hitTileAtBox?.(this._getBox(p), world);
        }

        if (p.type === PROJECTILE_TYPES.AQUA_VIAL) {
          const hitFloor =
            level.isSolid(tx, ty) ||
            (p.vy > 0 && level.isPlatform(tx, ty) && prevY <= ty * TILE_SIZE + 4);
          if (hitFloor) {
            p.y = ty * TILE_SIZE - 4;
            this._shatterAquaVial(p, world);
          }
        } else if (p.type === PROJECTILE_TYPES.AQUA_FLAME) {
          // Hug floor smoothly
          const footTy = Math.floor((p.y + p.radius) / TILE_SIZE);
          if (level.isSolid(tx, footTy) || level.isPlatform(tx, footTy)) {
            p.y = footTy * TILE_SIZE - p.radius;
            p.vy = 0;
          }
          // Stop if hitting a wall horizontally
          const frontTx = Math.floor((p.x + p.facing * p.radius) / TILE_SIZE);
          const midTy = Math.floor((p.y - 2) / TILE_SIZE);
          if (level.isSolid(frontTx, midTy)) {
            p.vx = 0;
          }
        } else if (!p.passThroughWalls && level.isSolid(tx, ty)) {
          this._onWallImpact(p, world);
          p.dead = true;
        }
      }
    }

    // Run collision checks against entities
    this.checkHits(world);

    // Prune dead projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      if (this.projectiles[i].dead) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  _emitTrail(p, world) {
    const ps = world?.particles;
    if (!ps) return;

    if (p.reflected) {
      ps.emitBurst(p.x, p.y, { count: 2, color: PALETTE.CHAOS_CYAN, speedMin: 12, speedMax: 35, lifeMin: 0.12, lifeMax: 0.22, sizeMin: 1, sizeMax: 2 });
      return;
    }

    switch (p.type) {
      case PROJECTILE_TYPES.CHAOS_WAVE:
        ps.emitBurst(p.x, p.y, { count: 2, color: PALETTE.CHAOS_CYAN, speedMin: 15, speedMax: 40, lifeMin: 0.12, lifeMax: 0.22, sizeMin: 1, sizeMax: 2 });
        break;
      case PROJECTILE_TYPES.CHAOS_NOVA:
        ps.emitChaosFlames(p.x, p.y, 3);
        break;
      case PROJECTILE_TYPES.AQUA_FLAME:
        ps.emitBurst(p.x, p.y - 2, { count: 2, colors: ['#38bdf8', '#00f0ff', '#ffffff'], speedMin: 10, speedMax: 28, vyBias: -42, gravity: -60, lifeMin: 0.16, lifeMax: 0.28, sizeMin: 1, sizeMax: 2 });
        break;
      case PROJECTILE_TYPES.FIREBALL:
      case PROJECTILE_TYPES.HELLFIRE_ORB:
        ps.emitBurst(p.x, p.y, { count: 1, colors: ['#fb923c', '#ef4444'], speedMin: 10, speedMax: 30, lifeMin: 0.12, lifeMax: 0.22, sizeMin: 1, sizeMax: 2 });
        break;
      case PROJECTILE_TYPES.BLOOD_METEOR:
        ps.emitBurst(p.x, p.y, { count: 2, colors: [PALETTE.CRIMSON, '#fb7185'], speedMin: 15, speedMax: 42, lifeMin: 0.15, lifeMax: 0.26, sizeMin: 2, sizeMax: 3 });
        break;
      case PROJECTILE_TYPES.DARK_ORB:
      case PROJECTILE_TYPES.SKULL_ORB:
        ps.emitBurst(p.x, p.y, { count: 1, colors: ['#a855f7', '#e879f9'], speedMin: 10, speedMax: 26, lifeMin: 0.14, lifeMax: 0.24, sizeMin: 1, sizeMax: 2 });
        break;
      default:
        break;
    }
  }

  _onWallImpact(p, world) {
    if (p.type === PROJECTILE_TYPES.BLOOD_METEOR) {
      world?.camera?.shake(4, 0.16);
      world?.particles?.emitShockwave(p.x, p.y, PALETTE.CRIMSON, 28);
      world?.particles?.emitBurst(p.x, p.y, { count: 12, colors: [PALETTE.CRIMSON, '#fb7185', '#fbbf24'], speedMin: 40, speedMax: 115, lifeMin: 0.22, lifeMax: 0.4, sizeMin: 2, sizeMax: 3 });
      world?.audio?.playSfx(SFX.HIT_HEAVY);
    } else if (p.type === PROJECTILE_TYPES.HYDRO_ORB) {
      world?.particles?.emitWaterSplash(p.x, p.y, 6);
    } else {
      world?.particles?.emitBurst(p.x, p.y, {
        count: 5,
        color: p.owner === 'player' ? PALETTE.CHAOS_CYAN : '#f97316',
        speedMin: 25,
        speedMax: 70,
        lifeMin: 0.14,
        lifeMax: 0.24,
        sizeMin: 1,
        sizeMax: 2,
      });
    }
  }

  checkHits(world) {
    if (!world || this._hitsCheckedThisTick) return;
    this._hitsCheckedThisTick = true;

    const player = world.player;
    const enemies = world.enemies?.getActiveEnemies?.() || [];
    const boss = world.bosses?.getBoss?.();

    // 1. CHAOS_NOVA destroys enemy projectiles on contact!
    for (let i = 0; i < this.projectiles.length; i++) {
      const p = this.projectiles[i];
      if (p.dead || p.owner !== 'player' || p.type !== PROJECTILE_TYPES.CHAOS_NOVA) continue;
      const pBox = this._getBox(p);
      for (let j = 0; j < this.projectiles.length; j++) {
        const ep = this.projectiles[j];
        if (ep.dead || ep.owner !== 'enemy' || ep.type === PROJECTILE_TYPES.ECLIPSE_BEAM) continue;
        if (aabbOverlap(pBox, this._getBox(ep))) {
          ep.dead = true;
          world.particles?.emitBurst(ep.x, ep.y, {
            count: 6,
            color: PALETTE.CHAOS_CYAN,
            speedMin: 35,
            speedMax: 85,
            lifeMin: 0.16,
            lifeMax: 0.26,
            sizeMin: 1,
            sizeMax: 2,
          });
        }
      }
    }

    // 2. Entity collisions
    for (let i = 0; i < this.projectiles.length; i++) {
      const p = this.projectiles[i];
      if (p.dead) continue;
      const pBox = this._getBox(p);

      if (p.owner === 'player') {
        // Player projectile vs Enemies
        for (let eIdx = 0; eIdx < enemies.length; eIdx++) {
          const e = enemies[eIdx];
          if (!e || e.dead || e.alive === false || p.hitTimers.has(e)) continue;
          if (aabbOverlap(pBox, e)) {
            world.enemies.damageEnemy?.(e, p.damage, p.x, world);
            p.hitTimers.set(e, p.hitCooldown);
            if (p.type === PROJECTILE_TYPES.AQUA_VIAL) {
              this._shatterAquaVial(p, world);
              break;
            }
            if (!p.piercing) {
              p.dead = true;
              break;
            }
          }
        }

        // Player projectile vs Boss
        if (!p.dead && boss && !boss.dead && boss.alive !== false && !p.hitTimers.has(boss)) {
          if (aabbOverlap(pBox, boss)) {
            world.bosses.damageBoss?.(p.damage, p.x, world);
            p.hitTimers.set(boss, p.hitCooldown);
            if (p.type === PROJECTILE_TYPES.AQUA_VIAL) {
              this._shatterAquaVial(p, world);
            } else if (!p.piercing) {
              p.dead = true;
            }
          }
        }
      } else if (player && !player.dead) {
        // Enemy projectile vs Player
        if (aabbOverlap(pBox, player.getHitbox())) {
          // Perfect Parry Reflection!
          const canReflect =
            p.type !== PROJECTILE_TYPES.ECLIPSE_BEAM &&
            p.type !== PROJECTILE_TYPES.SHOCKWAVE;

          if (canReflect && player.isParryActive?.()) {
            player.triggerParry(p.x, world, p);
            p.owner = 'player';
            p.reflected = true;
            p.vx = -p.vx * 1.55;
            p.vy = -p.vy * 1.15;
            if (Math.abs(p.vx) < 160 && Math.abs(p.vy) < 80) {
              p.vx = player.facing * 230;
            }
            p.facing = p.vx >= 0 ? 1 : -1;
            p.damage = Math.max(24, Math.round(p.damage * 2.2));
            p.lifetime = Math.max(p.lifetime, 2.0);
            p.gravity = 0;
            p.data.homing = false;
            p.hitTimers.clear();
            continue;
          }

          const tookDamage = player.takeDamage(p.damage, p.x, world);
          if (tookDamage && !p.piercing) {
            this._onWallImpact(p, world);
            p.dead = true;
          }
        }
      }
    }
  }

  draw(ctx, camera, time = 0) {
    for (let i = 0; i < this.projectiles.length; i++) {
      const p = this.projectiles[i];
      if (p.dead) continue;
      if (camera && !camera.isVisible(p.x - p.radius, p.y - p.radius, p.radius * 2, p.radius * 2, 32)) {
        continue;
      }

      const pos = camera
        ? camera.worldToScreen(p.x, p.y)
        : { x: Math.round(p.x), y: Math.round(p.y) };

      ctx.save();
      if (p.reflected) {
        ctx.strokeStyle = PALETTE.CHAOS_CYAN;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, p.radius + 3 + Math.sin(time * 24), 0, Math.PI * 2);
        ctx.stroke();
      }
      drawProjectileSprite(ctx, p.type, pos.x, pos.y, p.facing, p.frame);
      ctx.restore();
    }
  }
}
