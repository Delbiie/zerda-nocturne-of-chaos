// ============================================================================
// Camera — Smooth Lookahead, Bounds Clamping, Boss Arena Lock & Screen Shake
// ============================================================================

import { CANVAS_WIDTH, CANVAS_HEIGHT, HUD_HEIGHT } from '../constants.js';

export class Camera {
  constructor(width = CANVAS_WIDTH, height = CANVAS_HEIGHT) {
    this.width = width;
    this.height = height;

    this.x = 0;
    this.y = 0;
    this.targetX = 0;
    this.targetY = 0;
    this.lookaheadX = 0;

    this.worldWidth = width;
    this.worldHeight = height;

    this.arenaLock = null; // { minX, maxX, minY, maxY }

    // Screen shake
    this.shakeTimer = 0;
    this.shakeDuration = 0;
    this.shakeIntensity = 0;
    this.shakeOffsetX = 0;
    this.shakeOffsetY = 0;

    // Screen flash
    this.flashColor = '#ffffff';
    this.flashTimer = 0;
    this.flashDuration = 0;
    this.flashAlpha = 0;
  }

  setWorldBounds(pixelWidth, pixelHeight) {
    this.worldWidth = Math.max(this.width, pixelWidth);
    this.worldHeight = Math.max(this.height, pixelHeight);
  }

  lockArena(bounds) {
    if (!bounds) {
      this.arenaLock = null;
      return;
    }
    this.arenaLock = {
      minX: bounds.minX ?? 0,
      maxX: bounds.maxX ?? this.worldWidth,
      minY: bounds.minY ?? 0,
      maxY: bounds.maxY ?? this.worldHeight,
    };
  }

  unlockArena() {
    this.arenaLock = null;
  }

  snapTo(target) {
    if (!target) return;
    const cx = target.x + (target.w || 0) * 0.5;
    const cy = target.y + (target.h || 0) * 0.5;
    this.lookaheadX = (target.facing || 1) * 32;
    this.x = cx + this.lookaheadX - this.width * 0.5;
    this.y = cy - (this.height + HUD_HEIGHT) * 0.5;
    this._clamp();
    this.targetX = this.x;
    this.targetY = this.y;
  }

  shake(intensity = 4, duration = 0.2) {
    if (intensity >= this.shakeIntensity || this.shakeTimer <= 0) {
      this.shakeIntensity = intensity;
      this.shakeDuration = Math.max(0.01, duration);
      this.shakeTimer = this.shakeDuration;
    }
  }

  flash(color = '#ffffff', duration = 0.16, alpha = 0.65) {
    this.flashColor = color;
    this.flashDuration = Math.max(0.01, duration);
    this.flashTimer = this.flashDuration;
    this.flashAlpha = alpha;
  }

  update(dt, target) {
    if (target) {
      const cx = target.x + (target.w || 0) * 0.5;
      const cy = target.y + (target.h || 0) * 0.5;

      const desiredLook = (target.facing || 1) * 38;
      this.lookaheadX += (desiredLook - this.lookaheadX) * Math.min(1, dt * 4.5);

      if (this.arenaLock) {
        const arenaW = this.arenaLock.maxX - this.arenaLock.minX;
        const arenaH = this.arenaLock.maxY - this.arenaLock.minY;
        if (arenaW <= this.width) {
          this.targetX = this.arenaLock.minX + (arenaW - this.width) * 0.5;
        } else {
          this.targetX = cx + this.lookaheadX * 0.5 - this.width * 0.5;
        }
        if (arenaH <= this.height) {
          this.targetY = this.arenaLock.minY + (arenaH - this.height) * 0.5;
        } else {
          this.targetY = cy - (this.height + HUD_HEIGHT) * 0.52;
        }
      } else {
        this.targetX = cx + this.lookaheadX - this.width * 0.5;
        this.targetY = cy - (this.height + HUD_HEIGHT) * 0.54;
      }

      const smooth = 1 - Math.exp(-8.5 * dt);
      this.x += (this.targetX - this.x) * smooth;
      this.y += (this.targetY - this.y) * smooth;
      this._clamp();
    }

    // Screen shake decay
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const decay = this.shakeTimer / this.shakeDuration;
      const mag = this.shakeIntensity * decay;
      this.shakeOffsetX = Math.round((Math.random() * 2 - 1) * mag);
      this.shakeOffsetY = Math.round((Math.random() * 2 - 1) * mag);
    } else {
      this.shakeOffsetX = 0;
      this.shakeOffsetY = 0;
      this.shakeIntensity = 0;
    }

    // Screen flash decay
    if (this.flashTimer > 0) {
      this.flashTimer = Math.max(0, this.flashTimer - dt);
    }
  }

  _clamp() {
    let minX = 0;
    let maxX = Math.max(0, this.worldWidth - this.width);
    let minY = 0;
    let maxY = Math.max(0, this.worldHeight - this.height);

    if (this.arenaLock) {
      const aMinX = Math.max(0, this.arenaLock.minX);
      const aMaxX = Math.max(aMinX, this.arenaLock.maxX - this.width);
      const aMinY = Math.max(0, this.arenaLock.minY);
      const aMaxY = Math.max(aMinY, this.arenaLock.maxY - this.height);
      minX = aMinX;
      maxX = aMaxX;
      minY = aMinY;
      maxY = aMaxY;
    }

    if (this.x < minX) this.x = minX;
    if (this.x > maxX) this.x = maxX;
    if (this.y < minY) this.y = minY;
    if (this.y > maxY) this.y = maxY;
  }

  get renderX() {
    return Math.round(this.x) + this.shakeOffsetX;
  }

  get renderY() {
    return Math.round(this.y) + this.shakeOffsetY;
  }

  worldToScreen(wx, wy) {
    return {
      x: Math.round(wx - this.renderX),
      y: Math.round(wy - this.renderY),
    };
  }

  isVisible(x, y, w = 16, h = 16, margin = 48) {
    const rx = this.renderX;
    const ry = this.renderY;
    return (
      x + w >= rx - margin &&
      x <= rx + this.width + margin &&
      y + h >= ry - margin &&
      y <= ry + this.height + margin
    );
  }
}
