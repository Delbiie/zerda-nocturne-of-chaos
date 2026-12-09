// ============================================================================
// Zerda: Nocturne of Chaos — Pickups, Wall Ramen & Stage Orb Manager
// ============================================================================

import {
  PICKUP_TYPES,
  SUBWEAPONS,
  SUBWEAPON_INFO,
  SFX,
  PALETTE,
} from '../constants.js';
import { drawItemSprite } from '../art/zerdaSprites.js';
import { moveAndCollide, aabbOverlap } from '../engine/physics.js';

const SUB_PICKUP_MAP = {
  [PICKUP_TYPES.SUB_CHAOS_WAVE]: SUBWEAPONS.CHAOS_WAVE,
  [PICKUP_TYPES.SUB_SPIRIT_CROSS]: SUBWEAPONS.SPIRIT_CROSS,
  [PICKUP_TYPES.SUB_AQUA_VIAL]: SUBWEAPONS.AQUA_VIAL,
  [PICKUP_TYPES.SUB_SPIRIT_AXE]: SUBWEAPONS.SPIRIT_AXE,
};

const SUB_PICKUP_LIST = [
  PICKUP_TYPES.SUB_CHAOS_WAVE,
  PICKUP_TYPES.SUB_SPIRIT_CROSS,
  PICKUP_TYPES.SUB_AQUA_VIAL,
  PICKUP_TYPES.SUB_SPIRIT_AXE,
];

export class PickupManager {
  constructor() {
    this.items = [];
  }

  clear() {
    this.items.length = 0;
  }

  spawn(type, x, y, opts = {}) {
    if (!type) return null;
    const isOrb = type === PICKUP_TYPES.STAGE_ORB;
    const isRamen = type === PICKUP_TYPES.WALL_RAMEN;
    const w = isOrb ? 16 : isRamen ? 14 : 12;
    const h = isOrb ? 16 : isRamen ? 12 : 12;

    const item = {
      type,
      x: x - w * 0.5,
      y: y - h * 0.5,
      w,
      h,
      vx: opts.vx ?? (isOrb ? 0 : (Math.random() - 0.5) * 46),
      vy: opts.vy ?? (isOrb ? 0 : -125),
      onGround: false,
      age: 0,
      lifetime: opts.lifetime ?? 12.0,
      permanent: opts.permanent ?? (isOrb || isRamen),
      noPhysics: opts.noPhysics ?? false,
      pickupDelay: opts.pickupDelay ?? (isOrb ? 0.35 : 0.14),
      sparkleTimer: Math.random() * 0.4,
      baseY: y - h * 0.5,
      collected: false,
    };

    this.items.push(item);
    return item;
  }

  spawnRandomDrop(x, y, tier = 'candle') {
    if (tier === 'secret' || tier === 'wall' || tier === 'ramen') {
      return this.spawn(PICKUP_TYPES.WALL_RAMEN, x, y, { vy: -90, vx: 0, permanent: true });
    }
    if (tier === 'boss') {
      return this.spawn(PICKUP_TYPES.STAGE_ORB, x, y, { permanent: true, vy: -120, vx: 0 });
    }

    const r = Math.random();
    if (tier === 'elite') {
      if (r < 0.25) return this.spawn(PICKUP_TYPES.HEART_BIG, x, y);
      if (r < 0.50) return this.spawn(PICKUP_TYPES.RUBY, x, y);
      if (r < 0.78) return this.spawn(PICKUP_TYPES.CHAOS_CRYSTAL, x, y);
      if (r < 0.90) return this.spawn(PICKUP_TYPES.GOLD_COIN, x, y);
      const sub = SUB_PICKUP_LIST[Math.floor(Math.random() * SUB_PICKUP_LIST.length)];
      return this.spawn(sub, x, y);
    }
    if (tier === 'enemy') {
      if (r < 0.30) return this.spawn(PICKUP_TYPES.HEART_SMALL, x, y);
      if (r < 0.48) return this.spawn(PICKUP_TYPES.HEART_BIG, x, y);
      if (r < 0.70) return this.spawn(PICKUP_TYPES.GOLD_COIN, x, y);
      if (r < 0.82) return this.spawn(PICKUP_TYPES.RUBY, x, y);
      if (r < 0.96) return this.spawn(PICKUP_TYPES.CHAOS_CRYSTAL, x, y);
      const sub = SUB_PICKUP_LIST[Math.floor(Math.random() * SUB_PICKUP_LIST.length)];
      return this.spawn(sub, x, y);
    }

    // Default 'candle' tier
    if (r < 0.44) return this.spawn(PICKUP_TYPES.HEART_SMALL, x, y);
    if (r < 0.59) return this.spawn(PICKUP_TYPES.HEART_BIG, x, y);
    if (r < 0.77) return this.spawn(PICKUP_TYPES.GOLD_COIN, x, y);
    if (r < 0.84) return this.spawn(PICKUP_TYPES.RUBY, x, y);
    if (r < 0.92) return this.spawn(PICKUP_TYPES.CHAOS_CRYSTAL, x, y);
    const sub = SUB_PICKUP_LIST[Math.floor(Math.random() * SUB_PICKUP_LIST.length)];
    return this.spawn(sub, x, y);
  }

  update(dt, world) {
    const level = world?.level;

    for (let i = this.items.length - 1; i >= 0; i--) {
      const item = this.items[i];
      if (item.collected) {
        this.items.splice(i, 1);
        continue;
      }

      item.age += dt;
      if (item.pickupDelay > 0) {
        item.pickupDelay = Math.max(0, item.pickupDelay - dt);
      }
      if (!item.permanent) {
        item.lifetime -= dt;
        if (item.lifetime <= 0) {
          this.items.splice(i, 1);
          continue;
        }
      }

      if (item.noPhysics) {
        // Gentle hover once grounded/floating for Stage Orb
        item.y = item.baseY + Math.sin(item.age * 3.5) * 4;
      } else if (item.type === PICKUP_TYPES.STAGE_ORB) {
        // Falls gracefully onto the arena floor, then hovers 10px above ground!
        item.vy = Math.min(220, item.vy + 320 * dt);
        const col = moveAndCollide(item, dt, level);
        if (col.hitBottom) {
          item.noPhysics = true;
          item.baseY = item.y - 10;
          item.vy = 0;
          item.vx = 0;
        }
      } else if (item.type === PICKUP_TYPES.HEART_SMALL && !item.onGround) {
        // Classic Castlevania floating swaying small heart!
        item.vy = Math.min(58, item.vy + 210 * dt);
        item.vx = Math.sin(item.age * 7.5) * 34;
        const col = moveAndCollide(item, dt, level);
        if (col.hitBottom) {
          item.onGround = true;
          item.vx = 0;
          item.vy = 0;
        }
      } else {
        const preVy = item.vy;
        item.vy = Math.min(360, item.vy + 540 * dt);
        const col = moveAndCollide(item, dt, level);
        if (col.hitBottom) {
          if (preVy > 95) {
            item.vy = -preVy * 0.38;
            item.vx *= 0.6;
          } else {
            item.onGround = true;
            item.vy = 0;
            item.vx *= Math.max(0, 1 - dt * 12);
          }
        }
        if (col.hitLeft || col.hitRight) {
          item.vx = -item.vx * 0.5;
        }
      }

      // Ambient sparkles & steam
      item.sparkleTimer -= dt;
      if (item.sparkleTimer <= 0) {
        const cx = item.x + item.w * 0.5;
        const cy = item.y + item.h * 0.5;
        if (item.type === PICKUP_TYPES.WALL_RAMEN) {
          item.sparkleTimer = 0.24;
          world?.particles?.emitSteam?.(cx, item.y, 1);
        } else if (item.type === PICKUP_TYPES.STAGE_ORB) {
          item.sparkleTimer = 0.14;
          world?.particles?.emitBurst(cx, cy, {
            count: 2,
            colors: [PALETTE.GOLD, '#ffffff', '#fde047'],
            speedMin: 14,
            speedMax: 42,
            gravity: -20,
            lifeMin: 0.25,
            lifeMax: 0.45,
            sizeMin: 1,
            sizeMax: 2,
          });
        } else if (
          item.type === PICKUP_TYPES.RUBY ||
          item.type === PICKUP_TYPES.CHAOS_CRYSTAL ||
          SUB_PICKUP_MAP[item.type]
        ) {
          item.sparkleTimer = 0.35;
          const color =
            item.type === PICKUP_TYPES.RUBY
              ? PALETTE.CRIMSON
              : item.type === PICKUP_TYPES.CHAOS_CRYSTAL
              ? PALETTE.CHAOS_CYAN
              : PALETTE.GOLD;
          world?.particles?.emitBurst(cx, cy, {
            count: 1,
            color,
            speedMin: 10,
            speedMax: 28,
            vyBias: -18,
            gravity: -10,
            lifeMin: 0.22,
            lifeMax: 0.38,
            sizeMin: 1,
            sizeMax: 2,
          });
        } else {
          item.sparkleTimer = 0.6;
        }
      }
    }

    if (world?.player) {
      this.checkPlayerPickup(world.player, world);
    }
  }

  checkPlayerPickup(player, world) {
    if (!player || player.dead) return;
    const pBox = player.getHitbox();

    for (let i = this.items.length - 1; i >= 0; i--) {
      const item = this.items[i];
      if (item.collected || item.pickupDelay > 0) continue;

      // Slightly generous grab box
      const grabBox = {
        x: item.x - 3,
        y: item.y - 3,
        w: item.w + 6,
        h: item.h + 6,
      };

      if (!aabbOverlap(pBox, grabBox)) continue;

      item.collected = true;
      const cx = item.x + item.w * 0.5;
      const cy = item.y + item.h * 0.5;

      switch (item.type) {
        case PICKUP_TYPES.HEART_SMALL:
          player.addHearts(1);
          world?.audio?.playSfx(SFX.HEART_PICKUP);
          world?.particles?.emitText(cx, cy - 6, '+1', '#f472b6', 0.9);
          break;

        case PICKUP_TYPES.HEART_BIG:
          player.addHearts(5);
          world?.audio?.playSfx(SFX.HEART_PICKUP);
          world?.particles?.emitBurst(cx, cy, { count: 8, color: '#f472b6', speedMin: 25, speedMax: 70, lifeMin: 0.18, lifeMax: 0.32, sizeMin: 1, sizeMax: 2 });
          world?.particles?.emitText(cx, cy - 6, '+5 HEARTS', '#f472b6', 1.0);
          break;

        case PICKUP_TYPES.GOLD_COIN:
          world?.addScore?.(100);
          world?.audio?.playSfx(SFX.COIN_PICKUP);
          world?.particles?.emitBurst(cx, cy, { count: 6, color: PALETTE.GOLD, speedMin: 25, speedMax: 65, lifeMin: 0.16, lifeMax: 0.28, sizeMin: 1, sizeMax: 2 });
          world?.particles?.emitText(cx, cy - 6, '+100', PALETTE.GOLD, 0.95);
          break;

        case PICKUP_TYPES.RUBY:
          world?.addScore?.(500);
          world?.audio?.playSfx(SFX.COIN_PICKUP);
          world?.particles?.emitBurst(cx, cy, { count: 12, color: PALETTE.CRIMSON, speedMin: 35, speedMax: 90, lifeMin: 0.2, lifeMax: 0.38, sizeMin: 1, sizeMax: 3 });
          world?.particles?.emitText(cx, cy - 8, '+500 RUBY!', '#fb7185', 1.05);
          break;

        case PICKUP_TYPES.WALL_RAMEN: {
          const healAmt = Math.round(player.maxHp * 0.6);
          player.heal(healAmt, true, world);
          world?.addScore?.(300);
          break;
        }

        case PICKUP_TYPES.CHAOS_CRYSTAL:
          player.addChaos(35);
          world?.audio?.playSfx(SFX.HEART_PICKUP);
          world?.particles?.emitBurst(cx, cy, { count: 10, color: PALETTE.CHAOS_CYAN, speedMin: 30, speedMax: 85, lifeMin: 0.2, lifeMax: 0.34, sizeMin: 1, sizeMax: 2 });
          world?.particles?.emitText(cx, cy - 8, '+35 CHAOS', PALETTE.CHAOS_CYAN, 1.0);
          break;

        case PICKUP_TYPES.STAGE_ORB:
          player.heal(player.maxHp, false, world);
          player.addChaos(player.maxChaos);
          world?.addScore?.(2000);
          world?.particles?.emitShockwave(cx, cy, PALETTE.GOLD, 56);
          world?.particles?.emitBurst(cx, cy, { count: 24, colors: [PALETTE.GOLD, '#ffffff', '#fde047'], speedMin: 45, speedMax: 130, lifeMin: 0.35, lifeMax: 0.65, sizeMin: 2, sizeMax: 3 });
          world?.onStageClear?.();
          break;

        default: {
          const subId = SUB_PICKUP_MAP[item.type];
          if (subId) {
            player.setSubweapon(subId);
            player.addHearts(3);
            const info = SUBWEAPON_INFO[subId];
            world?.audio?.playSfx(SFX.COIN_PICKUP);
            world?.particles?.emitBurst(cx, cy, {
              count: 10,
              color: info?.color || PALETTE.CHAOS_CYAN,
              speedMin: 30,
              speedMax: 80,
              lifeMin: 0.2,
              lifeMax: 0.36,
              sizeMin: 1,
              sizeMax: 2,
            });
            world?.particles?.emitText(
              cx,
              cy - 10,
              (info?.name || subId).toUpperCase(),
              info?.color || PALETTE.CHAOS_CYAN,
              1.0
            );
          }
          break;
        }
      }

      this.items.splice(i, 1);
    }
  }

  draw(ctx, camera, time = 0) {
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      if (item.collected) continue;

      // Despawn blink in final 2.5 seconds
      if (!item.permanent && item.lifetime < 2.5 && Math.floor(item.lifetime * 14) % 2 === 0) {
        continue;
      }

      if (camera && !camera.isVisible(item.x, item.y, item.w, item.h, 24)) {
        continue;
      }

      const cx = item.x + item.w * 0.5;
      const cy = item.y + item.h * 0.5;
      const pos = camera
        ? camera.worldToScreen(cx, cy)
        : { x: Math.round(cx), y: Math.round(cy) };

      ctx.save();

      // Subtle glowing halo for rare items (Wall Ramen & Stage Orb)
      if (item.type === PICKUP_TYPES.WALL_RAMEN) {
        const pulse = 0.22 + 0.12 * Math.sin(time * 6);
        ctx.fillStyle = `rgba(253, 224, 71, ${pulse.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 10, 0, Math.PI * 2);
        ctx.fill();
      } else if (item.type === PICKUP_TYPES.STAGE_ORB) {
        const pulse = 0.28 + 0.16 * Math.sin(time * 8);
        ctx.fillStyle = `rgba(251, 191, 36, ${pulse.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 14 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
        ctx.fill();
      }

      drawItemSprite(ctx, item.type, pos.x, pos.y, time);
      ctx.restore();
    }
  }
}
