// ============================================================================
// Particle System — Sparks, Slash Smears, Afterimages, Feathers, Water, Flames,
//                   Debris, Shockwaves & Floating Damage Numbers
// ============================================================================

import { drawZerda } from '../art/zerdaSprites.js';
import { DISPLAY_SCALE } from '../constants.js';
import { FONT_UI, drawCrispText } from '../ui/textUtils.js';

const MAX_PARTICLES = 360;

export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.afterimages = [];
    this.slashes = [];
    this.shockwaves = [];
    this.texts = [];
  }

  clear() {
    this.particles.length = 0;
    this.afterimages.length = 0;
    this.slashes.length = 0;
    this.shockwaves.length = 0;
    this.texts.length = 0;
  }

  _pushParticle(p) {
    if (this.particles.length >= MAX_PARTICLES) {
      this.particles.shift();
    }
    this.particles.push(p);
  }

  emitBurst(x, y, opts = {}) {
    const count = opts.count ?? 10;
    const colors = opts.colors ?? [opts.color || '#00f0ff', '#ffffff'];
    const speedMin = opts.speedMin ?? 25;
    const speedMax = opts.speedMax ?? 110;
    const gravity = opts.gravity ?? 260;
    const lifeMin = opts.lifeMin ?? 0.2;
    const lifeMax = opts.lifeMax ?? 0.45;
    const sizeMin = opts.sizeMin ?? 1;
    const sizeMax = opts.sizeMax ?? 3;
    const spread = opts.spread ?? Math.PI * 2;
    const baseAngle = opts.angle ?? 0;

    for (let i = 0; i < count; i++) {
      const a = baseAngle + (Math.random() - 0.5) * spread;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      const life = lifeMin + Math.random() * (lifeMax - lifeMin);
      const size = Math.round(sizeMin + Math.random() * (sizeMax - sizeMin));
      this._pushParticle({
        kind: opts.kind || 'pixel',
        x: x + (Math.random() - 0.5) * (opts.jitter || 4),
        y: y + (Math.random() - 0.5) * (opts.jitter || 4),
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd + (opts.vyBias || 0),
        gravity,
        drag: opts.drag ?? 0.98,
        life,
        maxLife: life,
        size,
        color: colors[i % colors.length],
        glow: !!opts.glow,
      });
    }
  }

  emitHitSparks(x, y, color = '#00f0ff', count = 12) {
    this.emitBurst(x, y, {
      count,
      colors: ['#ffffff', color, '#fbbf24'],
      speedMin: 45,
      speedMax: 150,
      gravity: 220,
      lifeMin: 0.14,
      lifeMax: 0.32,
      sizeMin: 1,
      sizeMax: 2,
      glow: true,
    });
  }

  emitFeathers(x, y, count = 8) {
    for (let i = 0; i < count; i++) {
      const life = 0.55 + Math.random() * 0.5;
      this._pushParticle({
        kind: 'feather',
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 45,
        vy: -25 + Math.random() * 30,
        gravity: 38,
        drag: 0.96,
        life,
        maxLife: life,
        size: 3,
        color: i % 3 === 0 ? '#c8daf0' : '#ffffff',
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  emitWaterSplash(x, y, count = 12) {
    this.emitBurst(x, y, {
      count,
      colors: ['#00c8ff', '#60f0ff', '#e0fbff', '#0078d4'],
      speedMin: 35,
      speedMax: 130,
      gravity: 340,
      vyBias: -55,
      lifeMin: 0.25,
      lifeMax: 0.52,
      sizeMin: 1,
      sizeMax: 3,
      glow: true,
    });
  }

  emitChaosFlames(x, y, count = 14) {
    this.emitBurst(x, y, {
      count,
      colors: ['#00f0ff', '#38bdf8', '#2818e8', '#ffffff'],
      speedMin: 20,
      speedMax: 85,
      gravity: -110,
      lifeMin: 0.22,
      lifeMax: 0.5,
      sizeMin: 2,
      sizeMax: 3,
      jitter: 10,
      glow: true,
    });
  }

  emitSteam(x, y, count = 8) {
    this.emitBurst(x, y, {
      count,
      colors: ['#ffffff', '#e2e8f0', '#fef08a'],
      speedMin: 8,
      speedMax: 24,
      gravity: -45,
      lifeMin: 0.45,
      lifeMax: 0.85,
      sizeMin: 2,
      sizeMax: 3,
      jitter: 12,
    });
  }

  emitDust(x, y, count = 5, facing = 1) {
    this.emitBurst(x, y, {
      count,
      colors: ['#a8a29e', '#78716c', '#d6d3d1'],
      speedMin: 12,
      speedMax: 42,
      gravity: 30,
      vyBias: -14,
      angle: facing > 0 ? Math.PI : 0,
      spread: 1.1,
      lifeMin: 0.18,
      lifeMax: 0.34,
      sizeMin: 1,
      sizeMax: 2,
    });
  }

  emitDebris(x, y, count = 12, color = '#78716c') {
    this.emitBurst(x, y, {
      count,
      colors: [color, '#57534e', '#a8a29e', '#292524'],
      speedMin: 40,
      speedMax: 140,
      gravity: 480,
      vyBias: -70,
      lifeMin: 0.35,
      lifeMax: 0.75,
      sizeMin: 2,
      sizeMax: 4,
    });
  }

  emitSlash(x, y, facing = 1, opts = {}) {
    this.slashes.push({
      x,
      y,
      facing,
      radius: opts.radius ?? 22,
      color: opts.color ?? '#00f0ff',
      innerColor: opts.innerColor ?? '#ffffff',
      startAngle: opts.startAngle ?? -1.1,
      endAngle: opts.endAngle ?? 1.0,
      life: opts.life ?? 0.14,
      maxLife: opts.life ?? 0.14,
      width: opts.width ?? 4,
    });
  }

  emitAfterimage(state, frame, x, y, facing, options = {}) {
    this.afterimages.push({
      state,
      frame,
      x,
      y,
      facing,
      outfit: options.outfit || 'ronin',
      tint: options.tint || '#00e5ff',
      life: options.life ?? 0.22,
      maxLife: options.life ?? 0.22,
      startAlpha: options.alpha ?? 0.55,
    });
    if (this.afterimages.length > 24) {
      this.afterimages.shift();
    }
  }

  emitShockwave(x, y, color = '#00f0ff', maxRadius = 46, life = 0.28) {
    this.shockwaves.push({
      x,
      y,
      color,
      maxRadius,
      life,
      maxLife: life,
    });
  }

  emitText(x, y, text, color = '#ffffff', scale = 1) {
    this.texts.push({
      x,
      y,
      vy: -34,
      text: String(text),
      color,
      scale,
      life: 0.78,
      maxLife: 0.78,
    });
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.vx *= p.drag;
      if (p.kind === 'feather') {
        p.phase += dt * 7;
        p.x += (p.vx + Math.sin(p.phase) * 24) * dt;
        p.y += Math.min(p.vy, 28) * dt;
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }

    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      this.shockwaves[i].life -= dt;
      if (this.shockwaves[i].life <= 0) this.shockwaves.splice(i, 1);
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.texts.splice(i, 1);
        continue;
      }
      t.y += t.vy * dt;
      t.vy *= 0.92;
    }
  }

  drawAfterimages(ctx, camera) {
    const cx = camera ? camera.renderX : 0;
    const cy = camera ? camera.renderY : 0;
    for (let i = 0; i < this.afterimages.length; i++) {
      const a = this.afterimages[i];
      const alpha = (a.life / a.maxLife) * a.startAlpha;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      try {
        drawZerda(ctx, a.state, a.frame, Math.round(a.x - cx), Math.round(a.y - cy), a.facing, {
          outfit: a.outfit,
          alpha,
          chaosGlow: true,
        });
      } catch { /* ignore if sprite cache not ready */ }
      ctx.restore();
    }
  }

  draw(ctx, camera) {
    const cx = camera ? camera.renderX : 0;
    const cy = camera ? camera.renderY : 0;

    // Shockwave rings
    for (let i = 0; i < this.shockwaves.length; i++) {
      const s = this.shockwaves[i];
      const progress = 1 - s.life / s.maxLife;
      const r = 4 + progress * s.maxRadius;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - progress);
      ctx.strokeStyle = s.color;
      ctx.lineWidth = Math.max(1, Math.round(3 * (1 - progress)));
      ctx.beginPath();
      ctx.arc(Math.round(s.x - cx), Math.round(s.y - cy), Math.round(r), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Slash arcs
    for (let i = 0; i < this.slashes.length; i++) {
      const sl = this.slashes[i];
      const t = sl.life / sl.maxLife;
      const sx = Math.round(sl.x - cx);
      const sy = Math.round(sl.y - cy);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(sl.facing, 1);
      ctx.globalAlpha = Math.min(1, t * 1.4);
      ctx.strokeStyle = sl.color;
      ctx.lineWidth = Math.max(1, sl.width * t + 1);
      ctx.beginPath();
      ctx.arc(0, 0, sl.radius, sl.startAngle, sl.endAngle);
      ctx.stroke();
      ctx.strokeStyle = sl.innerColor;
      ctx.lineWidth = Math.max(1, sl.width * 0.45 * t);
      ctx.beginPath();
      ctx.arc(0, 0, sl.radius - 1, sl.startAngle + 0.15, sl.endAngle - 0.1);
      ctx.stroke();
      ctx.restore();
    }

    // Pixel & Feather particles
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const sx = Math.round(p.x - cx);
      const sy = Math.round(p.y - cy);
      const alpha = Math.min(1, (p.life / p.maxLife) * 1.35);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.kind === 'feather') {
        const tilt = Math.sin(p.phase) > 0 ? 1 : -1;
        ctx.fillRect(sx, sy, 3, 1);
        ctx.fillRect(sx + tilt, sy + 1, 2, 1);
      } else {
        ctx.fillRect(sx, sy, p.size, p.size);
      }
      ctx.restore();
    }
  }

  /**
   * Draws floating damage / heal / status texts natively on the high-res
   * display canvas so combat numbers & callouts are always ultra-legible.
   */
  drawTexts(ctx, camera, scale = DISPLAY_SCALE) {
    if (!this.texts.length) return;
    const cx = camera ? camera.renderX : 0;
    const cy = camera ? camera.renderY : 0;

    for (let i = 0; i < this.texts.length; i++) {
      const t = this.texts[i];
      const sx = Math.round((t.x - cx) * scale);
      const sy = Math.round((t.y - cy) * scale);
      const alpha = Math.min(1, (t.life / t.maxLife) * 1.8);
      const fontSize = Math.max(20, Math.round(24 * (t.scale || 1)));

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      drawCrispText(ctx, t.text, sx, sy, {
        font: `800 ${fontSize}px ${FONT_UI}`,
        color: t.color,
        align: 'center',
        strokeColor: '#06030c',
        strokeWidth: Math.max(4, Math.round(fontSize * 0.2)),
        shadowOffsetY: 2,
      });
      ctx.restore();
    }
  }
}
