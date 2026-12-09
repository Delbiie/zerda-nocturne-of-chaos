// ============================================================================
// Renderer — Crisp Pixel Pipeline, Dynamic Gothic Candle Glow & Atmosphere
// ============================================================================

import { CANVAS_WIDTH, CANVAS_HEIGHT, TILE_SIZE, TILES, STAGE_META } from '../constants.js';
import { drawBackground } from '../art/bgSprites.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.canvas.width = CANVAS_WIDTH;
    this.canvas.height = CANVAS_HEIGHT;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.ctx.imageSmoothingEnabled = false;
    this.crtEnabled = false;
  }

  setCrtEnabled(enabled) {
    this.crtEnabled = !!enabled;
    const overlay = document.getElementById('crt-overlay');
    if (overlay) {
      overlay.classList.toggle('hidden', !this.crtEnabled);
    }
  }

  clear(color = '#080510') {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  renderWorld(world) {
    const ctx = this.ctx;
    const { level, camera, player, enemies, bosses, projectiles, pickups, particles, time } = world;
    const stage = level ? level.getCurrentStage() : null;
    const theme = stage ? stage.theme : 'courtyard';
    const meta = STAGE_META[theme] || STAGE_META.courtyard;

    this.clear('#080510');

    // 1. Multi-layer gothic parallax background
    try {
      drawBackground(ctx, theme, camera.renderX, camera.renderY, CANVAS_WIDTH, CANVAS_HEIGHT, time);
    } catch {
      ctx.fillStyle = '#12081e';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }

    // 2. Level tiles, stairs, candles, checkpoints, breakable walls
    if (level && typeof level.draw === 'function') {
      level.draw(ctx, camera, time);
    }

    // 3. Pickups
    if (pickups && typeof pickups.draw === 'function') {
      pickups.draw(ctx, camera, time);
    }

    // 4. Afterimages (behind player)
    if (particles) {
      particles.drawAfterimages(ctx, camera);
    }

    // 5. Enemies & Bosses
    if (enemies && typeof enemies.draw === 'function') {
      enemies.draw(ctx, camera, time);
    }
    if (bosses && typeof bosses.draw === 'function') {
      bosses.draw(ctx, camera, time);
    }

    // 6. Player (Zerda!)
    if (player && typeof player.draw === 'function') {
      player.draw(ctx, camera, time);
    }

    // 7. Projectiles
    if (projectiles && typeof projectiles.draw === 'function') {
      projectiles.draw(ctx, camera, time);
    }

    // 8. Particles, slashes, shockwaves & damage numbers
    if (particles) {
      particles.draw(ctx, camera);
    }

    // 9. Atmospheric gothic tint + flickering candle / Chaos glow lighting
    this._renderLighting(ctx, world, meta);

    // 10. Camera flash (parry / Chaos Burst / boss phase transition)
    if (camera.flashTimer > 0) {
      const a = (camera.flashTimer / camera.flashDuration) * camera.flashAlpha;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, a));
      ctx.fillStyle = camera.flashColor;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.restore();
    }
  }

  _renderLighting(ctx, world, meta) {
    const { level, camera, player, bosses, time } = world;

    // Subtle gothic atmosphere veil
    if (meta && meta.ambientTint) {
      ctx.fillStyle = meta.ambientTint;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }

    // Additive warm candle / checkpoint / player Chaos & Water glow
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const cx = camera.renderX;
    const cy = camera.renderY;

    if (level) {
      const minTx = Math.max(0, Math.floor(cx / TILE_SIZE) - 1);
      const maxTx = Math.floor((cx + CANVAS_WIDTH) / TILE_SIZE) + 1;
      const minTy = Math.max(0, Math.floor(cy / TILE_SIZE) - 1);
      const maxTy = Math.floor((cy + CANVAS_HEIGHT) / TILE_SIZE) + 1;

      for (let ty = minTy; ty <= maxTy; ty++) {
        for (let tx = minTx; tx <= maxTx; tx++) {
          const tile = level.getTile(tx, ty);
          if (tile === TILES.CANDLE) {
            const sx = tx * TILE_SIZE + 8 - cx;
            const sy = ty * TILE_SIZE + 5 - cy;
            const flicker = 0.85 + Math.sin(time * 13 + tx * 2.7 + ty) * 0.15;
            this._drawGlow(ctx, sx, sy, 26 * flicker, 'rgba(255, 160, 50, 0.16)');
          } else if (tile === TILES.CHECKPOINT) {
            const sx = tx * TILE_SIZE + 8 - cx;
            const sy = ty * TILE_SIZE + 6 - cy;
            const pulse = 0.9 + Math.sin(time * 4) * 0.1;
            this._drawGlow(ctx, sx, sy, 34 * pulse, 'rgba(0, 229, 255, 0.16)');
          }
        }
      }
    }

    // Zerda Chaos / Water Form aura glow
    if (player && !player.dead) {
      const px = player.x + player.w * 0.5 - cx;
      const py = player.y + player.h * 0.45 - cy;
      if (player.state === 'WATER_FORM') {
        this._drawGlow(ctx, px, py, 34, 'rgba(0, 210, 255, 0.28)');
      } else if (player.state === 'CHAOS_BURST' || player.state === 'ATTACK_3' || player.state === 'PARRY_COUNTER') {
        this._drawGlow(ctx, px, py, 42, 'rgba(0, 240, 255, 0.30)');
      } else if (player.state === 'DOUBLE_JUMP_WING' || player.state === 'WING_GLIDE') {
        this._drawGlow(ctx, px, py, 30, 'rgba(210, 235, 255, 0.18)');
      }
    }

    ctx.restore();

    // Boss arena dramatic crimson vignette
    if (bosses && bosses.isActive()) {
      const pulse = 0.12 + Math.sin(time * 4.5) * 0.04;
      const grad = ctx.createRadialGradient(
        CANVAS_WIDTH * 0.5, CANVAS_HEIGHT * 0.55, 120,
        CANVAS_WIDTH * 0.5, CANVAS_HEIGHT * 0.55, 280
      );
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, `rgba(120, 8, 28, ${pulse.toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }
  }

  _drawGlow(ctx, x, y, radius, innerColor) {
    const grad = ctx.createRadialGradient(x, y, 1, x, y, radius);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}
