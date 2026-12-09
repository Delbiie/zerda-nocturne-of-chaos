// ============================================================================
// Physics & Tile Collision Helpers — AABB, One-Way Platforms, Stairs, Water
// ============================================================================

import { TILE_SIZE, TILES } from '../constants.js';

export function aabbOverlap(a, b) {
  if (!a || !b) return false;
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

export function getTileRange(box) {
  const minTx = Math.floor(box.x / TILE_SIZE);
  const maxTx = Math.floor((box.x + box.w - 0.001) / TILE_SIZE);
  const minTy = Math.floor(box.y / TILE_SIZE);
  const maxTy = Math.floor((box.y + box.h - 0.001) / TILE_SIZE);
  return { minTx, maxTx, minTy, maxTy };
}

/**
 * Swept axis-separated AABB tile movement with one-way platform support.
 * Returns { hitLeft, hitRight, hitTop, hitBottom, landedOnPlatform }.
 */
export function moveAndCollide(entity, dt, level, opts = {}) {
  const dropThrough = !!opts.dropThrough;
  const ignorePlatforms = !!opts.ignorePlatforms;
  const result = {
    hitLeft: false,
    hitRight: false,
    hitTop: false,
    hitBottom: false,
    landedOnPlatform: false,
  };

  if (!level) {
    entity.x += entity.vx * dt;
    entity.y += entity.vy * dt;
    return result;
  }

  // ---- Horizontal pass ----
  entity.x += entity.vx * dt;
  const hRange = getTileRange(entity);
  if (entity.vx > 0) {
    for (let ty = hRange.minTy; ty <= hRange.maxTy; ty++) {
      if (level.isSolid(hRange.maxTx, ty)) {
        entity.x = hRange.maxTx * TILE_SIZE - entity.w;
        entity.vx = 0;
        result.hitRight = true;
        break;
      }
    }
  } else if (entity.vx < 0) {
    for (let ty = hRange.minTy; ty <= hRange.maxTy; ty++) {
      if (level.isSolid(hRange.minTx, ty)) {
        entity.x = (hRange.minTx + 1) * TILE_SIZE;
        entity.vx = 0;
        result.hitLeft = true;
        break;
      }
    }
  }

  // ---- Vertical pass ----
  const prevBottom = entity.y + entity.h;
  entity.y += entity.vy * dt;
  const vRange = getTileRange(entity);

  if (entity.vy >= 0) {
    // Check solid tiles first, then one-way platforms
    for (let ty = vRange.minTy; ty <= vRange.maxTy; ty++) {
      let stopped = false;
      for (let tx = vRange.minTx; tx <= vRange.maxTx; tx++) {
        if (level.isSolid(tx, ty)) {
          entity.y = ty * TILE_SIZE - entity.h;
          entity.vy = 0;
          result.hitBottom = true;
          stopped = true;
          break;
        }
        if (!ignorePlatforms && !dropThrough && level.isPlatform(tx, ty)) {
          const platTop = ty * TILE_SIZE;
          if (prevBottom <= platTop + 4) {
            entity.y = platTop - entity.h;
            entity.vy = 0;
            result.hitBottom = true;
            result.landedOnPlatform = true;
            stopped = true;
            break;
          }
        }
      }
      if (stopped) break;
    }
  } else if (entity.vy < 0) {
    for (let ty = vRange.maxTy; ty >= vRange.minTy; ty--) {
      let stopped = false;
      for (let tx = vRange.minTx; tx <= vRange.maxTx; tx++) {
        if (level.isSolid(tx, ty)) {
          entity.y = (ty + 1) * TILE_SIZE;
          entity.vy = 0;
          result.hitTop = true;
          stopped = true;
          break;
        }
      }
      if (stopped) break;
    }
  }

  return result;
}

export function isOnGround(entity, level, ignorePlatforms = false) {
  if (!level) return false;
  const probeY = entity.y + entity.h + 1;
  const ty = Math.floor(probeY / TILE_SIZE);
  const minTx = Math.floor((entity.x + 1) / TILE_SIZE);
  const maxTx = Math.floor((entity.x + entity.w - 1) / TILE_SIZE);
  for (let tx = minTx; tx <= maxTx; tx++) {
    if (level.isSolid(tx, ty)) return true;
    if (!ignorePlatforms && level.isPlatform(tx, ty)) {
      const platTop = ty * TILE_SIZE;
      if (Math.abs(entity.y + entity.h - platTop) <= 2) return true;
    }
  }
  return false;
}

export function isInWater(entity, level) {
  if (!level) return false;
  const cx = entity.x + entity.w * 0.5;
  const cy = entity.y + entity.h * 0.6;
  const tx = Math.floor(cx / TILE_SIZE);
  const ty = Math.floor(cy / TILE_SIZE);
  return level.isWater(tx, ty);
}

export function checkHazardOverlap(entity, level) {
  if (!level) return 0;
  // Slightly inset hitbox for fair spike detection
  const box = {
    x: entity.x + 2,
    y: entity.y + 3,
    w: Math.max(2, entity.w - 4),
    h: Math.max(2, entity.h - 4),
  };
  const { minTx, maxTx, minTy, maxTy } = getTileRange(box);
  let foundSpike = false;
  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      const t = level.getTile(tx, ty);
      if (t === TILES.LAVA_OR_ABYSS) return TILES.LAVA_OR_ABYSS;
      if (t === TILES.SPIKE) foundSpike = true;
    }
  }
  return foundSpike ? TILES.SPIKE : 0;
}

/**
 * Find a stair tile at or near the entity's feet.
 * Returns { tx, ty, type } or null.
 */
export function findNearbyStair(entity, level, dirY = 0) {
  if (!level) return null;
  const footX = entity.x + entity.w * 0.5;
  const footY = entity.y + entity.h - 2;
  const baseTx = Math.floor(footX / TILE_SIZE);
  const baseTy = Math.floor(footY / TILE_SIZE);

  // Check current cell, cell directly below (for descending), and neighbors
  const offsets = dirY > 0
    ? [[0, 1], [0, 0], [1, 1], [-1, 1]]
    : [[0, 0], [0, -1], [1, 0], [-1, 0]];

  for (const [ox, oy] of offsets) {
    const tx = baseTx + ox;
    const ty = baseTy + oy;
    const stairType = level.isStair(tx, ty);
    if (stairType) {
      return { tx, ty, type: stairType };
    }
  }
  return null;
}
