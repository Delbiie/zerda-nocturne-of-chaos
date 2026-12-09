// ============================================================================
// HUD — High-Res Gothic Castlevania Top Bar, Live Zerda Portrait & Boss HP Bar
// Renders natively at 1440x810 for razor-sharp text while keeping portraits &
// item icons 100% crisp nearest-neighbor pixel art.
// ============================================================================

import {
  DISPLAY_SCALE,
  DISPLAY_WIDTH,
  DISPLAY_HEIGHT,
  HUD_HEIGHT,
  SUBWEAPON_INFO,
  STAGE_META,
  PALETTE,
} from '../constants.js';
import { drawPortrait } from '../art/zerdaPortraits.js';
import { drawItemSprite } from '../art/zerdaSprites.js';
import { FONT_DISPLAY, FONT_UI, FONT_MONO, drawCrispText } from './textUtils.js';

const SUBWEAPON_TO_PICKUP = {
  CHAOS_WAVE: 'SUB_CHAOS_WAVE',
  SPIRIT_CROSS: 'SUB_SPIRIT_CROSS',
  AQUA_VIAL: 'SUB_AQUA_VIAL',
  SPIRIT_AXE: 'SUB_SPIRIT_AXE',
};

function getPrimaryKeyHint(input, actions, fallback) {
  if (!input) return fallback;
  const list = Array.isArray(actions) ? actions : [actions];
  const bindings = typeof input.getBindings === 'function' ? input.getBindings() : null;
  for (const act of list) {
    if (bindings && Array.isArray(bindings[act]) && bindings[act].length > 0 && bindings[act][0]) {
      if (typeof input.formatCode === 'function') {
        return input.formatCode(bindings[act][0]);
      }
      return String(bindings[act][0]);
    }
    if (typeof input.getActionLabel === 'function') {
      const lbl = input.getActionLabel(act);
      if (lbl && lbl !== '—' && lbl !== 'Unbound') {
        return String(lbl).split('/')[0].trim();
      }
    }
  }
  return fallback;
}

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
    const { player, level, bosses, score, time, input } = world;
    const stage = level ? level.getCurrentStage() : null;
    const meta = stage ? (STAGE_META[stage.theme] || STAGE_META.courtyard) : STAGE_META.courtyard;

    const chaosKey = getPrimaryKeyHint(input, 'chaosBurst', 'R');
    const subKey = getPrimaryKeyHint(input, 'subweapon', 'R-Click');
    const outfitKey = getPrimaryKeyHint(input, ['outfitToggle', 'outfit'], 'O');
    const pauseKey = getPrimaryKeyHint(input, 'pause', 'Esc');

    const S = DISPLAY_SCALE;
    const W = DISPLAY_WIDTH;
    const H = DISPLAY_HEIGHT;
    const hudH = HUD_HEIGHT * S; // 108px

    ctx.save();

    // ---- Top Gothic Bar Background ----
    const barGrad = ctx.createLinearGradient(0, 0, 0, hudH);
    barGrad.addColorStop(0, '#130921');
    barGrad.addColorStop(1, PALETTE.HUD_BG);
    ctx.fillStyle = barGrad;
    ctx.fillRect(0, 0, W, hudH);

    // Subtle decorative filigree bottom borders
    ctx.fillStyle = '#331135';
    ctx.fillRect(0, hudH - 5, W, 2);
    ctx.fillStyle = PALETTE.HUD_BORDER;
    ctx.fillRect(0, hudH - 3, W, 3);

    // ---- Zerda Portrait Frame (exact 3x = 96x96 pixel art) ----
    ctx.fillStyle = '#1b0d2b';
    ctx.fillRect(9, 3, 102, 102);
    ctx.strokeStyle = '#c9973b';
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 4, 100, 100);

    const mood = player && typeof player.getPortraitMood === 'function'
      ? player.getPortraitMood()
      : 'normal';
    try {
      drawPortrait(ctx, mood, 12, 6, 96);
    } catch {
      ctx.fillStyle = '#2818e8';
      ctx.fillRect(14, 8, 92, 92);
    }

    // ---- Player Name, LV, HP & Chaos MP Bars ----
    const barX = 126;
    const barW = 372;
    const hp = player ? Math.max(0, Math.ceil(player.hp)) : 100;
    const maxHp = player ? Math.max(1, player.maxHp) : 100;
    const chaos = player ? Math.max(0, Math.floor(player.chaos)) : 100;
    const maxChaos = player ? Math.max(1, player.maxChaos) : 100;
    const lv = player ? (player.level || 1) : 1;

    drawCrispText(ctx, `ZERDA   LV.${lv}`, barX, 26, {
      font: `800 22px ${FONT_UI}`,
      color: '#fff2de',
      align: 'left',
      strokeWidth: 4,
    });

    drawCrispText(ctx, `${hp} / ${maxHp}`, barX + barW, 26, {
      font: `700 21px ${FONT_MONO}`,
      color: hp <= maxHp * 0.25 ? '#fda4af' : '#f8fafc',
      align: 'right',
      strokeWidth: 4,
    });

    // HP Bar
    const hpY = 34;
    const hpH = 22;
    ctx.fillStyle = '#1f0b18';
    ctx.fillRect(barX, hpY, barW, hpH);
    const trailW = Math.round((Math.min(maxHp, this.displayHp) / maxHp) * barW);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(barX, hpY, trailW, hpH);
    const curHpW = Math.round((Math.min(maxHp, hp) / maxHp) * barW);
    ctx.fillStyle = hp <= maxHp * 0.25 ? '#ef4444' : '#dc2626';
    ctx.fillRect(barX, hpY, curHpW, hpH);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(barX, hpY, curHpW, 6);
    ctx.strokeStyle = '#b44862';
    ctx.lineWidth = 2;
    ctx.strokeRect(barX - 1, hpY - 1, barW + 2, hpH + 2);

    // Chaos MP Bar
    const mpY = 63;
    const mpH = 17;
    ctx.fillStyle = '#091529';
    ctx.fillRect(barX, mpY, barW, mpH);
    const curMpW = Math.round((Math.min(maxChaos, chaos) / maxChaos) * barW);
    ctx.fillStyle = chaos >= 60 ? '#00e5ff' : '#2563eb';
    ctx.fillRect(barX, mpY, curMpW, mpH);
    if (chaos >= 60) {
      const shimmer = Math.floor((time * 210) % Math.max(1, curMpW));
      ctx.fillStyle = 'rgba(255,255,255,0.58)';
      ctx.fillRect(barX + shimmer, mpY, Math.min(24, curMpW - shimmer), 5);
    }
    ctx.strokeStyle = '#3370a3';
    ctx.lineWidth = 2;
    ctx.strokeRect(barX - 1, mpY - 1, barW + 2, mpH + 2);

    // Chaos Ready tag + MP numeric readout
    drawCrispText(ctx, chaos >= 60 ? `CHAOS READY [${chaosKey}]` : 'CHAOS MP', barX, 99, {
      font: `800 16px ${FONT_UI}`,
      color: chaos >= 60 ? '#7ef9ff' : '#94a3b8',
      align: 'left',
      strokeWidth: 3.5,
      shadowOffsetY: 1,
      maxWidth: 250,
    });
    drawCrispText(ctx, `${chaos}/${maxChaos}`, barX + barW, 99, {
      font: `700 16px ${FONT_MONO}`,
      color: chaos >= 60 ? '#cffafe' : '#94a3b8',
      align: 'right',
      strokeWidth: 3.5,
      shadowOffsetY: 1,
    });

    // ---- Subweapon Ornate Slot ----
    const subX = 520;
    const subY = 14;
    const subSize = 78;
    ctx.fillStyle = '#180c24';
    ctx.fillRect(subX, subY, subSize, subSize);
    ctx.strokeStyle = '#c9973b';
    ctx.lineWidth = 2;
    ctx.strokeRect(subX + 1, subY + 1, subSize - 2, subSize - 2);

    const subId = player ? player.subweapon : 'CHAOS_WAVE';
    const subInfo = SUBWEAPON_INFO[subId] || SUBWEAPON_INFO.CHAOS_WAVE;
    try {
      ctx.save();
      ctx.scale(S, S);
      ctx.imageSmoothingEnabled = false;
      drawItemSprite(ctx, SUBWEAPON_TO_PICKUP[subId] || 'SUB_CHAOS_WAVE', (subX + subSize * 0.5) / S, (subY + subSize * 0.5) / S, time);
      ctx.restore();
    } catch {
      ctx.fillStyle = subInfo.color;
      ctx.fillRect(subX + 24, subY + 24, 30, 30);
    }

    // ---- Hearts & Subweapon Info ----
    const infoX = 614;
    const hearts = player ? (player.hearts ?? 20) : 20;

    drawCrispText(ctx, '\u2665', infoX, 34, {
      font: `800 24px ${FONT_UI}`,
      color: '#fb7185',
      align: 'left',
      strokeWidth: 4,
    });
    drawCrispText(ctx, String(hearts).padStart(2, '0'), infoX + 28, 34, {
      font: `700 24px ${FONT_MONO}`,
      color: '#ffffff',
      align: 'left',
      strokeWidth: 4,
    });

    drawCrispText(ctx, subInfo.name.toUpperCase(), infoX, 65, {
      font: `800 21px ${FONT_UI}`,
      color: subInfo.color,
      align: 'left',
      strokeWidth: 4,
      maxWidth: 270,
    });

    drawCrispText(ctx, `COST: ${subInfo.heartCost}  •  [${subKey}]`, infoX, 94, {
      font: `700 17px ${FONT_UI}`,
      color: '#cbd5e1',
      align: 'left',
      strokeWidth: 3.5,
      shadowOffsetY: 1,
      maxWidth: 270,
    });

    // ---- Score, Stage Name & Controls Hint (Right Side) ----
    const rightX = W - 22;

    drawCrispText(ctx, `SCORE ${String(score || 0).padStart(7, '0')}`, rightX, 32, {
      font: `700 24px ${FONT_MONO}`,
      color: '#fde047',
      align: 'right',
      strokeWidth: 4,
    });

    drawCrispText(ctx, `${meta.stageNum}: ${meta.name.toUpperCase()}`, rightX, 64, {
      font: `800 21px ${FONT_UI}`,
      color: '#f3e8ff',
      align: 'right',
      strokeWidth: 4,
      maxWidth: 500,
    });

    const outfitLabel = (player && player.outfit === 'hoodie') ? 'HOODIE' : 'RONIN';
    drawCrispText(ctx, `[${outfitKey}] ${outfitLabel}   •   [${pauseKey}] PAUSE`, rightX, 94, {
      font: `700 17px ${FONT_UI}`,
      color: '#cbd5e1',
      align: 'right',
      strokeWidth: 3.5,
      shadowOffsetY: 1,
      maxWidth: 460,
    });

    // ---- Boss HP Bar (Bottom Center when boss active) ----
    const bossInfo = bosses && typeof bosses.getHudInfo === 'function' ? bosses.getHudInfo() : null;
    if (bossInfo && bossInfo.hp > 0) {
      const bw = 860;
      const bx = Math.round((W - bw) * 0.5);
      const by = H - 64;

      ctx.fillStyle = 'rgba(10, 4, 18, 0.92)';
      ctx.fillRect(bx - 20, by - 46, bw + 40, 92);
      ctx.strokeStyle = bossInfo.phase >= 2 ? '#ff2a4b' : '#d4a142';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(bx - 19, by - 45, bw + 38, 90);

      const phaseTag = bossInfo.phase >= 2 ? ' [PHASE II]' : '';
      drawCrispText(ctx, `${(bossInfo.name || 'BOSS').toUpperCase()}${phaseTag}`, bx, by - 14, {
        font: `700 25px ${FONT_DISPLAY}`,
        color: bossInfo.phase >= 2 ? '#fda4af' : '#fef3c7',
        align: 'left',
        strokeWidth: 4.5,
      });

      drawCrispText(ctx, `${Math.ceil(bossInfo.hp)} / ${bossInfo.maxHp}`, bx + bw, by - 14, {
        font: `700 22px ${FONT_MONO}`,
        color: '#fecaca',
        align: 'right',
        strokeWidth: 4,
      });

      // Bar fill
      const bh = 24;
      ctx.fillStyle = '#240710';
      ctx.fillRect(bx, by + 2, bw, bh);
      const bTrailW = Math.round((this.displayBossHp / 100) * bw);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(bx, by + 2, bTrailW, bh);
      const bPct = Math.max(0, Math.min(1, bossInfo.hp / Math.max(1, bossInfo.maxHp)));
      const bCurW = Math.round(bPct * bw);
      ctx.fillStyle = bossInfo.phase >= 2 ? '#e11d48' : '#b91c1c';
      ctx.fillRect(bx, by + 2, bCurW, bh);
      ctx.fillStyle = 'rgba(255,255,255,0.26)';
      ctx.fillRect(bx, by + 2, bCurW, 7);
      ctx.strokeStyle = '#8b2434';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx - 1, by + 1, bw + 2, bh + 2);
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

      const bandY = 266;
      const bandH = 152;
      ctx.fillStyle = 'rgba(8, 3, 16, 0.88)';
      ctx.fillRect(0, bandY, W, bandH);
      ctx.fillStyle = b.color;
      ctx.fillRect(0, bandY, W, 3);
      ctx.fillRect(0, bandY + bandH - 3, W, 3);

      drawCrispText(ctx, b.title, W * 0.5, b.subtitle ? bandY + 68 : bandY + 86, {
        font: `700 44px ${FONT_DISPLAY}`,
        color: b.color,
        align: 'center',
        strokeColor: '#050208',
        strokeWidth: 6,
        shadowOffsetY: 3,
        maxWidth: W - 80,
      });

      if (b.subtitle) {
        drawCrispText(ctx, b.subtitle, W * 0.5, bandY + 118, {
          font: `700 24px ${FONT_UI}`,
          color: '#f1f5f9',
          align: 'center',
          strokeColor: '#050208',
          strokeWidth: 4.5,
          shadowOffsetY: 2,
          maxWidth: W - 100,
        });
      }
      ctx.restore();
    }

    ctx.restore();
  }
}
