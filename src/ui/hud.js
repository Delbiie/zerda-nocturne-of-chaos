// ============================================================================
// HUD — Classic Castlevania Gothic Top Bar, Live Zerda Portrait & Boss HP Bar
// ============================================================================

import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  HUD_HEIGHT,
  SUBWEAPON_INFO,
  STAGE_META,
  PALETTE,
} from '../constants.js';
import { drawPortrait } from '../art/zerdaPortraits.js';
import { drawItemSprite } from '../art/zerdaSprites.js';

const SUBWEAPON_TO_PICKUP = {
  CHAOS_WAVE: 'SUB_CHAOS_WAVE',
  SPIRIT_CROSS: 'SUB_SPIRIT_CROSS',
  AQUA_VIAL: 'SUB_AQUA_VIAL',
  SPIRIT_AXE: 'SUB_SPIRIT_AXE',
};

export class HUD {
  constructor() {
    this.displayHp = 100;
    this.displayBossHp = 100;
    this.banner = null; // { title, subtitle, timer, maxTimer, color }
  }

  showBanner(title, subtitle = '', duration = 2.6, color = '#fbbf24') {
    this.banner = {
      title,
      subtitle,
      timer: duration,
      maxTimer: duration,
      color,
    };
  }

  update(dt, player, bossInfo) {
    if (player) {
      const targetHp = Math.max(0, player.hp);
      if (this.displayHp > targetHp) {
        this.displayHp = Math.max(targetHp, this.displayHp - dt * 55);
      } else {
        this.displayHp = targetHp;
      }
    }

    if (bossInfo) {
      const pct = bossInfo.maxHp > 0 ? (bossInfo.hp / bossInfo.maxHp) * 100 : 0;
      if (this.displayBossHp > pct) {
        this.displayBossHp = Math.max(pct, this.displayBossHp - dt * 45);
      } else {
        this.displayBossHp = pct;
      }
    }

    if (this.banner) {
      this.banner.timer -= dt;
      if (this.banner.timer <= 0) {
        this.banner = null;
      }
    }
  }

  draw(ctx, world) {
    const { player, level, bosses, score, time } = world;
    const stage = level ? level.getCurrentStage() : null;
    const meta = stage ? (STAGE_META[stage.theme] || STAGE_META.courtyard) : STAGE_META.courtyard;

    ctx.save();

    // ---- Top Gothic Bar Background ----
    ctx.fillStyle = PALETTE.HUD_BG;
    ctx.fillRect(0, 0, CANVAS_WIDTH, HUD_HEIGHT);

    // Subtle decorative filigree borders
    ctx.fillStyle = '#2a0f2c';
    ctx.fillRect(0, HUD_HEIGHT - 2, CANVAS_WIDTH, 1);
    ctx.fillStyle = PALETTE.HUD_BORDER;
    ctx.fillRect(0, HUD_HEIGHT - 1, CANVAS_WIDTH, 1);

    // ---- Zerda Portrait Frame (32x32 at x=4, y=2) ----
    ctx.fillStyle = '#1b0d2b';
    ctx.fillRect(3, 1, 34, 34);
    ctx.strokeStyle = '#c9973b';
    ctx.lineWidth = 1;
    ctx.strokeRect(3.5, 1.5, 33, 33);

    const mood = player && typeof player.getPortraitMood === 'function'
      ? player.getPortraitMood()
      : 'normal';
    try {
      drawPortrait(ctx, mood, 4, 2, 32);
    } catch {
      ctx.fillStyle = '#2818e8';
      ctx.fillRect(6, 4, 28, 28);
    }

    // ---- Player Name, LV, HP & Chaos MP Bars ----
    const barX = 43;
    const hp = player ? Math.max(0, Math.ceil(player.hp)) : 100;
    const maxHp = player ? Math.max(1, player.maxHp) : 100;
    const chaos = player ? Math.max(0, Math.floor(player.chaos)) : 100;
    const maxChaos = player ? Math.max(1, player.maxChaos) : 100;
    const lv = player ? (player.level || 1) : 1;

    ctx.font = 'bold 8px "Courier New", monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8e9d6';
    ctx.fillText(`ZERDA  LV.${lv}`, barX, 9);

    ctx.textAlign = 'right';
    ctx.fillStyle = hp <= maxHp * 0.25 ? '#fb7185' : '#e2e8f0';
    ctx.fillText(`${hp}/${maxHp}`, barX + 124, 9);

    // HP Bar
    const hpW = 124;
    ctx.fillStyle = '#1f0b18';
    ctx.fillRect(barX, 12, hpW, 7);
    const trailW = Math.round((Math.min(maxHp, this.displayHp) / maxHp) * hpW);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(barX, 12, trailW, 7);
    const curHpW = Math.round((Math.min(maxHp, hp) / maxHp) * hpW);
    ctx.fillStyle = hp <= maxHp * 0.25 ? '#ef4444' : '#dc2626';
    ctx.fillRect(barX, 12, curHpW, 7);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(barX, 12, curHpW, 2);
    ctx.strokeStyle = '#9f3b52';
    ctx.strokeRect(barX - 0.5, 11.5, hpW + 1, 8);

    // Chaos MP Bar
    const mpY = 23;
    ctx.fillStyle = '#091529';
    ctx.fillRect(barX, mpY, hpW, 6);
    const curMpW = Math.round((Math.min(maxChaos, chaos) / maxChaos) * hpW);
    ctx.fillStyle = chaos >= 60 ? '#00e5ff' : '#2563eb';
    ctx.fillRect(barX, mpY, curMpW, 6);
    if (chaos >= 60) {
      const shimmer = Math.floor((time * 70) % Math.max(1, curMpW));
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(barX + shimmer, mpY, Math.min(8, curMpW - shimmer), 2);
    }
    ctx.strokeStyle = '#2b5f8a';
    ctx.strokeRect(barX - 0.5, mpY - 0.5, hpW + 1, 7);

    // Chaos Ready micro-tag
    ctx.font = 'bold 6px "Courier New", monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = chaos >= 60 ? '#7ef9ff' : '#64748b';
    ctx.fillText(chaos >= 60 ? 'CHAOS READY [V]' : 'CHAOS MP', barX, 34);

    // ---- Subweapon Ornate Slot (x=176) ----
    const subX = 176;
    ctx.fillStyle = '#180c24';
    ctx.fillRect(subX, 4, 26, 26);
    ctx.strokeStyle = '#c9973b';
    ctx.strokeRect(subX + 0.5, 4.5, 25, 25);

    const subId = player ? player.subweapon : 'CHAOS_WAVE';
    const subInfo = SUBWEAPON_INFO[subId] || SUBWEAPON_INFO.CHAOS_WAVE;
    try {
      drawItemSprite(ctx, SUBWEAPON_TO_PICKUP[subId] || 'SUB_CHAOS_WAVE', subX + 13, 17, time);
    } catch {
      ctx.fillStyle = subInfo.color;
      ctx.fillRect(subX + 8, 12, 10, 10);
    }

    // ---- Hearts & Subweapon Name (x=208) ----
    const hearts = player ? (player.hearts ?? 20) : 20;
    ctx.textAlign = 'left';
    ctx.font = 'bold 8px "Courier New", monospace';
    ctx.fillStyle = '#fb7185';
    ctx.fillText('\u2665', 208, 13);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(hearts).padStart(2, '0'), 217, 13);

    ctx.font = 'bold 7px "Courier New", monospace';
    ctx.fillStyle = subInfo.color;
    ctx.fillText(subInfo.name.toUpperCase(), 208, 24);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '6px "Courier New", monospace';
    ctx.fillText(`COST:${subInfo.heartCost}`, 208, 32);

    // ---- Score & Stage Name (Right Side) ----
    ctx.textAlign = 'right';
    ctx.font = 'bold 8px "Courier New", monospace';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(`SCORE ${String(score || 0).padStart(7, '0')}`, CANVAS_WIDTH - 8, 11);

    ctx.font = 'bold 7px "Courier New", monospace';
    ctx.fillStyle = '#e9d5ff';
    ctx.fillText(`${meta.stageNum}: ${meta.name.toUpperCase()}`, CANVAS_WIDTH - 8, 22);

    const outfitLabel = (player && player.outfit === 'hoodie') ? 'HOODIE' : 'RONIN';
    ctx.font = '6px "Courier New", monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`[O] ${outfitLabel}  [P] PAUSE`, CANVAS_WIDTH - 8, 32);

    // ---- Boss HP Bar (Bottom Center when boss active) ----
    const bossInfo = bosses && typeof bosses.getHudInfo === 'function' ? bosses.getHudInfo() : null;
    if (bossInfo && bossInfo.hp > 0) {
      const bw = 280;
      const bx = Math.round((CANVAS_WIDTH - bw) * 0.5);
      const by = CANVAS_HEIGHT - 22;

      ctx.fillStyle = 'rgba(10, 4, 18, 0.88)';
      ctx.fillRect(bx - 6, by - 12, bw + 12, 26);
      ctx.strokeStyle = bossInfo.phase >= 2 ? '#ff2040' : '#c9973b';
      ctx.strokeRect(bx - 5.5, by - 11.5, bw + 11, 25);

      ctx.font = 'bold 8px "Courier New", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = bossInfo.phase >= 2 ? '#fda4af' : '#fef3c7';
      const phaseTag = bossInfo.phase >= 2 ? ' [PHASE II]' : '';
      ctx.fillText(`${(bossInfo.name || 'BOSS').toUpperCase()}${phaseTag}`, bx, by - 3);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#fca5a5';
      ctx.fillText(`${Math.ceil(bossInfo.hp)} / ${bossInfo.maxHp}`, bx + bw, by - 3);

      // Bar fill
      ctx.fillStyle = '#240710';
      ctx.fillRect(bx, by + 1, bw, 7);
      const bTrailW = Math.round((this.displayBossHp / 100) * bw);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(bx, by + 1, bTrailW, 7);
      const bPct = Math.max(0, Math.min(1, bossInfo.hp / Math.max(1, bossInfo.maxHp)));
      const bCurW = Math.round(bPct * bw);
      ctx.fillStyle = bossInfo.phase >= 2 ? '#e11d48' : '#b91c1c';
      ctx.fillRect(bx, by + 1, bCurW, 7);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(bx, by + 1, bCurW, 2);
      ctx.strokeStyle = '#7f1d1d';
      ctx.strokeRect(bx - 0.5, by + 0.5, bw + 1, 8);
    }

    // ---- Stage / Boss Intro Dramatic Banner ----
    if (this.banner) {
      const b = this.banner;
      const elapsed = b.maxTimer - b.timer;
      let alpha = 1;
      if (elapsed < 0.3) alpha = elapsed / 0.3;
      else if (b.timer < 0.45) alpha = b.timer / 0.45;

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = 'rgba(8, 3, 16, 0.82)';
      ctx.fillRect(0, 94, CANVAS_WIDTH, 46);
      ctx.fillStyle = b.color;
      ctx.fillRect(0, 94, CANVAS_WIDTH, 1);
      ctx.fillRect(0, 139, CANVAS_WIDTH, 1);

      ctx.textAlign = 'center';
      ctx.font = 'bold 13px "Courier New", monospace';
      ctx.fillStyle = '#050208';
      ctx.fillText(b.title, CANVAS_WIDTH * 0.5 + 1, 115);
      ctx.fillStyle = b.color;
      ctx.fillText(b.title, CANVAS_WIDTH * 0.5, 114);

      if (b.subtitle) {
        ctx.font = '8px "Courier New", monospace';
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(b.subtitle, CANVAS_WIDTH * 0.5, 130);
      }
      ctx.restore();
    }

    ctx.restore();
  }
}
