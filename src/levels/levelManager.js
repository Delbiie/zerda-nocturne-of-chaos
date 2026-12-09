// ============================================================================
// Zerda: Nocturne of Chaos — Level Manager
// Handles stage loading, tile queries, breakable walls (Wall Ramen!),
// destructible candles, checkpoints, boss gate locking, and tile rendering.
// ============================================================================

import {
  TILE_SIZE,
  TILES,
  THEMES,
  PICKUP_TYPES,
  SFX,
  STAGE_ORDER,
} from '../constants.js';
import { LEVELS } from './levelData.js';
import { drawTile, drawCandle } from '../art/tileSprites.js';

export class LevelManager {
  constructor() {
    this.stageData = null;
    this.stageMeta = null;
    this.tiles = null;
    this.width = 0;
    this.height = 0;
    this.bossGateLocked = false;
    this.activatedCheckpoints = new Set();
    this.brokenSecretWalls = new Set();
    this.respawnPoint = { x: 64, y: 240 };
  }

  /**
   * Load a stage by theme ID ('courtyard' | 'cathedral' | 'catacombs' | 'clocktower' | 'throne')
   * or numeric index (0..4). Returns stage metadata object.
   */
  loadStage(stageId) {
    let key = stageId;
    if (typeof stageId === 'number') {
      key = STAGE_ORDER[Math.max(0, Math.min(STAGE_ORDER.length - 1, stageId))];
    }
    const raw = LEVELS[key] || LEVELS[THEMES.COURTYARD];

    this.stageData = raw;
    this.width = raw.width;
    this.height = raw.height;
    this.tiles = new Uint8Array(raw.tiles); // mutable copy for runtime destruction
    this.bossGateLocked = false;
    this.activatedCheckpoints.clear();
    this.brokenSecretWalls.clear();

    const spawnPx = {
      x: (raw.spawnTile.x + 0.5) * TILE_SIZE,
      y: raw.spawnTile.y * TILE_SIZE,
    };
    this.respawnPoint = { ...spawnPx };

    const bossArenaPx = {
      minX: raw.bossArenaTiles.minX * TILE_SIZE,
      maxX: raw.bossArenaTiles.maxX * TILE_SIZE,
      minY: raw.bossArenaTiles.minY * TILE_SIZE,
      maxY: raw.bossArenaTiles.maxY * TILE_SIZE,
    };

    const bossSpawnPx = {
      x: (raw.bossSpawnTile.x + 0.5) * TILE_SIZE,
      y: raw.bossSpawnTile.y * TILE_SIZE,
    };

    this.stageMeta = {
      id: raw.id,
      theme: raw.theme,
      name: raw.name,
      subtitle: raw.subtitle,
      stageNum: raw.stageNum,
      width: raw.width,
      height: raw.height,
      pixelWidth: raw.width * TILE_SIZE,
      pixelHeight: raw.height * TILE_SIZE,
      spawnPx,
      bossTriggerPx: raw.bossTriggerTileX * TILE_SIZE,
      bossArenaPx,
      bossType: raw.bossType,
      bossName: raw.bossName,
      bossSpawnPx,
      medusaZones: (raw.medusaZones || []).map((z) => ({
        minX: z.minX * TILE_SIZE,
        maxX: z.maxX * TILE_SIZE,
        minY: z.minY * TILE_SIZE,
        maxY: z.maxY * TILE_SIZE,
        interval: z.interval,
      })),
    };

    return this.stageMeta;
  }

  getCurrentStage() {
    return this.stageMeta;
  }

  getTile(tx, ty) {
    if (!this.tiles) return TILES.EMPTY;
    if (tx < 0 || tx >= this.width) return TILES.SOLID;
    if (ty < 0) return TILES.EMPTY;
    if (ty >= this.height) return TILES.LAVA_OR_ABYSS;
    return this.tiles[ty * this.width + tx];
  }

  getTileAtPixel(px, py) {
    return this.getTile(Math.floor(px / TILE_SIZE), Math.floor(py / TILE_SIZE));
  }

  setTile(tx, ty, tileId) {
    if (!this.tiles) return;
    if (tx < 0 || tx >= this.width || ty < 0 || ty >= this.height) return;
    this.tiles[ty * this.width + tx] = tileId;
  }

  isSolid(tx, ty) {
    const t = this.getTile(tx, ty);
    if (
      t === TILES.SOLID ||
      t === TILES.BREAKABLE_WALL ||
      t === TILES.GEAR_PLATFORM
    ) {
      return true;
    }
    if (t === TILES.BOSS_GATE && this.bossGateLocked) {
      return true;
    }
    return false;
  }

  isPlatform(tx, ty) {
    return this.getTile(tx, ty) === TILES.PLATFORM;
  }

  isWater(tx, ty) {
    return this.getTile(tx, ty) === TILES.WATER;
  }

  isSpike(tx, ty) {
    return this.getTile(tx, ty) === TILES.SPIKE;
  }

  isAbyss(tx, ty) {
    return this.getTile(tx, ty) === TILES.LAVA_OR_ABYSS;
  }

  isStair(tx, ty) {
    const t = this.getTile(tx, ty);
    if (t === TILES.STAIR_UP_RIGHT || t === TILES.STAIR_UP_LEFT) {
      return t;
    }
    return 0;
  }

  setBossGateLocked(locked) {
    this.bossGateLocked = Boolean(locked);
    if (!this.stageData) return;
    const tileId = this.bossGateLocked ? TILES.BOSS_GATE : TILES.EMPTY;
    for (const pos of this.stageData.bossGateTiles) {
      this.setTile(pos.tx, pos.ty, tileId);
    }
  }

  /**
   * Checks a hitbox (player sword swing or projectile) against destructible
   * CANDLE and BREAKABLE_WALL tiles. Spawns drops (including Wall Ramen!),
   * debris particles, and SFX. Returns number of tiles destroyed.
   */
  hitTileAtBox(box, world) {
    if (!box || !this.tiles) return 0;

    // Slight expansion on X/Y so melee slashes right up against a cracked wall hit reliably
    const minTx = Math.floor((box.x - 2) / TILE_SIZE);
    const maxTx = Math.floor((box.x + box.w + 2) / TILE_SIZE);
    const minTy = Math.floor((box.y - 2) / TILE_SIZE);
    const maxTy = Math.floor((box.y + box.h + 2) / TILE_SIZE);

    let broken = 0;

    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const t = this.getTile(tx, ty);

        if (t === TILES.CANDLE) {
          this.setTile(tx, ty, TILES.EMPTY);
          broken++;
          const cx = (tx + 0.5) * TILE_SIZE;
          const cy = (ty + 0.5) * TILE_SIZE;

          world?.audio?.playSfx?.(SFX.CANDLE_BREAK);
          world?.particles?.emitBurst?.(cx, cy, {
            count: 8,
            color: '#fbbf24',
            speedMin: 30,
            speedMax: 90,
            life: 0.35,
            size: 2,
          });
          world?.particles?.emitDebris?.(cx, cy, 4, '#b45309');

          const key = `${tx},${ty}`;
          const fixedDrop = this.stageData?.candleDrops?.[key];
          if (fixedDrop && world?.pickups?.spawn) {
            world.pickups.spawn(fixedDrop, cx, cy);
          } else if (world?.pickups?.spawnRandomDrop) {
            world.pickups.spawnRandomDrop(cx, cy, 'candle');
          }
          world?.addScore?.(50);
        } else if (t === TILES.BREAKABLE_WALL) {
          // Crumble entire contiguous vertical breakable column so secret walls open cleanly
          const brokenTiles = [];
          let scanY = ty;
          while (this.getTile(tx, scanY - 1) === TILES.BREAKABLE_WALL) {
            scanY--;
          }
          while (this.getTile(tx, scanY) === TILES.BREAKABLE_WALL) {
            this.setTile(tx, scanY, TILES.EMPTY);
            brokenTiles.push({ tx, ty: scanY });
            scanY++;
          }

          broken += brokenTiles.length;
          const mid = brokenTiles[Math.floor(brokenTiles.length / 2)] || { tx, ty };
          const cx = (mid.tx + 0.5) * TILE_SIZE;
          const cy = (mid.ty + 0.5) * TILE_SIZE;

          world?.audio?.playSfx?.(SFX.WALL_BREAK);
          world?.camera?.shake?.(5, 0.25);

          for (const bt of brokenTiles) {
            const bx = (bt.tx + 0.5) * TILE_SIZE;
            const by = (bt.ty + 0.5) * TILE_SIZE;
            world?.particles?.emitDebris?.(bx, by, 7, '#64748b');
            world?.particles?.emitBurst?.(bx, by, {
              count: 6,
              color: '#cbd5e1',
              speedMin: 40,
              speedMax: 110,
              life: 0.45,
              size: 3,
            });
          }

          const secretKey = `${tx}`;
          if (!this.brokenSecretWalls.has(secretKey)) {
            this.brokenSecretWalls.add(secretKey);
            // Iconic Castlevania Wall Meat -> Zerda's Secret Wall Ramen!
            world?.pickups?.spawn?.(PICKUP_TYPES.WALL_RAMEN, cx, cy);
            world?.particles?.emitText?.(cx, cy - 12, 'WALL RAMEN!', '#fbbf24', 1);
            world?.addScore?.(500);
          }
        }
      }
    }

    return broken;
  }

  /**
   * Checks if Zerda touched an unactivated Checkpoint lantern.
   */
  checkCheckpoint(player, world) {
    if (!player || !this.tiles) return false;
    const hb = player.getHitbox ? player.getHitbox() : player;
    const minTx = Math.floor((hb.x - 6) / TILE_SIZE);
    const maxTx = Math.floor((hb.x + hb.w + 6) / TILE_SIZE);
    const minTy = Math.floor((hb.y - 6) / TILE_SIZE);
    const maxTy = Math.floor((hb.y + hb.h + 6) / TILE_SIZE);

    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        if (this.getTile(tx, ty) === TILES.CHECKPOINT) {
          const key = `${tx},${ty}`;
          if (!this.activatedCheckpoints.has(key)) {
            this.activatedCheckpoints.add(key);
            this.respawnPoint = {
              x: (tx + 0.5) * TILE_SIZE,
              y: (ty + 1) * TILE_SIZE,
            };
            const cx = (tx + 0.5) * TILE_SIZE;
            const cy = (ty + 0.5) * TILE_SIZE;
            world?.audio?.playSfx?.(SFX.CHECKPOINT);
            world?.particles?.emitBurst?.(cx, cy, {
              count: 18,
              color: '#00f0ff',
              speedMin: 40,
              speedMax: 120,
              life: 0.6,
              size: 2,
            });
            world?.particles?.emitText?.(cx, cy - 14, 'CHECKPOINT!', '#00f0ff', 1);
            return true;
          }
        }
      }
    }
    return false;
  }

  getRespawnPoint() {
    return { ...this.respawnPoint };
  }

  getEnemySpawns() {
    if (!this.stageData) return [];
    return this.stageData.enemySpawns.map((s) => ({
      type: s.type,
      x: (s.tx + 0.5) * TILE_SIZE,
      y: s.ty * TILE_SIZE,
      patrolRange: (s.patrolRange || 4) * TILE_SIZE,
      facing: s.facing || -1,
      opts: s.opts || {},
    }));
  }

  getCandleLights(camera) {
    if (!this.tiles || !camera) return [];
    const lights = [];
    const camX = camera.x || 0;
    const camY = camera.y || 0;
    const viewW = camera.width || 480;
    const viewH = camera.height || 270;

    const minTx = Math.max(0, Math.floor(camX / TILE_SIZE) - 2);
    const maxTx = Math.min(this.width - 1, Math.ceil((camX + viewW) / TILE_SIZE) + 2);
    const minTy = Math.max(0, Math.floor(camY / TILE_SIZE) - 2);
    const maxTy = Math.min(this.height - 1, Math.ceil((camY + viewH) / TILE_SIZE) + 2);

    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const t = this.tiles[ty * this.width + tx];
        if (t === TILES.CANDLE) {
          lights.push({
            x: (tx + 0.5) * TILE_SIZE,
            y: (ty + 0.35) * TILE_SIZE,
            color: 'rgba(255, 168, 56, 0.35)',
            radius: 44,
          });
        } else if (t === TILES.CHECKPOINT) {
          const active = this.activatedCheckpoints.has(`${tx},${ty}`);
          lights.push({
            x: (tx + 0.5) * TILE_SIZE,
            y: (ty + 0.4) * TILE_SIZE,
            color: active
              ? 'rgba(0, 240, 255, 0.42)'
              : 'rgba(225, 29, 72, 0.25)',
            radius: active ? 56 : 36,
          });
        }
      }
    }
    return lights;
  }

  draw(ctx, camera, time = 0) {
    if (!this.tiles || !this.stageData) return;

    const theme = this.stageData.theme;
    const camX = camera ? (camera.renderX ?? camera.x ?? 0) : 0;
    const camY = camera ? (camera.renderY ?? camera.y ?? 0) : 0;
    const viewW = camera ? camera.width || 480 : 480;
    const viewH = camera ? camera.height || 270 : 270;

    const minTx = Math.max(0, Math.floor(camX / TILE_SIZE) - 1);
    const maxTx = Math.min(this.width - 1, Math.ceil((camX + viewW) / TILE_SIZE) + 1);
    const minTy = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
    const maxTy = Math.min(this.height - 1, Math.ceil((camY + viewH) / TILE_SIZE) + 1);

    for (let ty = minTy; ty <= maxTy; ty++) {
      const py = Math.floor(ty * TILE_SIZE - camY);
      for (let tx = minTx; tx <= maxTx; tx++) {
        const t = this.tiles[ty * this.width + tx];
        if (t === TILES.EMPTY) continue;

        const px = Math.floor(tx * TILE_SIZE - camX);

        if (t === TILES.CANDLE) {
          drawCandle(ctx, theme, px, py, time);
          continue;
        }

        let variant = 0;
        if (t === TILES.SOLID) {
          const above = ty > 0 ? this.tiles[(ty - 1) * this.width + tx] : TILES.SOLID;
          if (above !== TILES.SOLID && above !== TILES.BREAKABLE_WALL) {
            variant = 1; // Top surface exposed (grass, carpet, stone trim)
          }
        } else if (t === TILES.WATER) {
          const above = ty > 0 ? this.tiles[(ty - 1) * this.width + tx] : TILES.EMPTY;
          if (above !== TILES.WATER) {
            variant = 1; // Shimmering water surface
          }
        } else if (t === TILES.CHECKPOINT) {
          variant = this.activatedCheckpoints.has(`${tx},${ty}`) ? 2 : 0;
        } else if (t === TILES.BOSS_GATE) {
          variant = 3;
        }

        drawTile(ctx, theme, t, px, py, time, variant);
      }
    }
  }
}
