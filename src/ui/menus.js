// ============================================================================
// Menus — High-Res Gothic Title, Stage Select, Stance Dojo (25 Stances),
//         Pause / Controls, Stage Clear, Victory & Game Over
// Renders crisp 1440x810 UI & typography over razor-sharp nearest-neighbor art.
// ============================================================================

import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  DISPLAY_SCALE,
  DISPLAY_WIDTH,
  DISPLAY_HEIGHT,
  GAME_STATES,
  STAGE_ORDER,
  STAGE_META,
  PLAYER_STATES,
  PLAYER_STATE_LIST,
  PLAYER_STATE_META,
  OUTFITS,
  PORTRAIT_MOODS,
  SFX,
} from '../constants.js';
import { drawBackground } from '../art/bgSprites.js';
import { drawZerda } from '../art/zerdaSprites.js';
import { drawPortrait } from '../art/zerdaPortraits.js';
import {
  FONT_DISPLAY,
  FONT_UI,
  FONT_MONO,
  drawCrispText,
  drawWrappedCrispText,
} from './textUtils.js';

const DOJO_SHORT_LABELS = {
  [PLAYER_STATES.IDLE]: 'Idle',
  [PLAYER_STATES.TAUNT]: 'Taunt',
  [PLAYER_STATES.RUN]: 'Run',
  [PLAYER_STATES.CROUCH]: 'Crouch',
  [PLAYER_STATES.SLIDE]: 'Slide',
  [PLAYER_STATES.JUMP]: 'Jump',
  [PLAYER_STATES.DOUBLE_JUMP_WING]: 'Wing Jump',
  [PLAYER_STATES.WING_GLIDE]: 'Wing Glide',
  [PLAYER_STATES.FALL]: 'Fall',
  [PLAYER_STATES.BACKDASH]: 'Backdash',
  [PLAYER_STATES.ATTACK_1]: 'Slash I',
  [PLAYER_STATES.ATTACK_2]: 'Dual Cross',
  [PLAYER_STATES.ATTACK_3]: 'Chaos Cleave',
  [PLAYER_STATES.ATTACK_CROUCH]: 'Crouch Slash',
  [PLAYER_STATES.ATTACK_AIR]: 'Air Slash',
  [PLAYER_STATES.ATTACK_PLUNGE]: 'Plunge Dive',
  [PLAYER_STATES.SUBWEAPON]: 'Subweapon',
  [PLAYER_STATES.WATER_FORM]: 'Water Form',
  [PLAYER_STATES.CHAOS_BURST]: 'Chaos Burst',
  [PLAYER_STATES.GUARD]: 'Guard',
  [PLAYER_STATES.PARRY_COUNTER]: 'Parry Strike',
  [PLAYER_STATES.CLIMB_STAIRS]: 'Stair Climb',
  [PLAYER_STATES.HURT]: 'Hurt',
  [PLAYER_STATES.RAMEN_HEAL]: 'Wall Ramen',
  [PLAYER_STATES.DEAD]: 'Defeated',
};

function getActionHint(input, actions, fallback) {
  if (!input) return fallback;
  const list = Array.isArray(actions) ? actions : [actions];
  for (const act of list) {
    if (typeof input.getActionLabel === 'function') {
      const lbl = input.getActionLabel(act);
      if (lbl && lbl !== '—' && lbl !== 'Unbound') return lbl;
    }
    if (typeof input.getBindings === 'function') {
      const codes = input.getBindings()[act];
      if (Array.isArray(codes) && codes.length > 0) {
        const fmt = typeof input.formatCode === 'function' ? (c) => input.formatCode(c) : (c) => String(c);
        return codes.slice(0, 2).map(fmt).join(' / ');
      }
    }
  }
  return fallback;
}

function getPrimaryHint(input, actions, fallback) {
  const full = getActionHint(input, actions, fallback);
  return String(full).split('/')[0].trim() || fallback;
}

function stanceToMood(state) {
  switch (state) {
    case PLAYER_STATES.RAMEN_HEAL: return PORTRAIT_MOODS.RAMEN;
    case PLAYER_STATES.WATER_FORM: return PORTRAIT_MOODS.WATER;
    case PLAYER_STATES.CHAOS_BURST: return PORTRAIT_MOODS.CHAOS;
    case PLAYER_STATES.TAUNT: return PORTRAIT_MOODS.HAPPY;
    case PLAYER_STATES.HURT:
    case PLAYER_STATES.DEAD: return PORTRAIT_MOODS.HURT;
    case PLAYER_STATES.ATTACK_3:
    case PLAYER_STATES.PARRY_COUNTER: return PORTRAIT_MOODS.ANGRY;
    case PLAYER_STATES.ATTACK_1:
    case PLAYER_STATES.ATTACK_2:
    case PLAYER_STATES.ATTACK_AIR:
    case PLAYER_STATES.ATTACK_CROUCH:
    case PLAYER_STATES.ATTACK_PLUNGE:
    case PLAYER_STATES.GUARD:
    case PLAYER_STATES.SUBWEAPON: return PORTRAIT_MOODS.SERIOUS;
    default: return PORTRAIT_MOODS.NORMAL;
  }
}

export class MenuSystem {
  constructor() {
    this.titleIndex = 0;
    this.stageIndex = 0;
    this.pauseIndex = 0;
    this.gameOverIndex = 0;

    // Stance Dojo state
    this.dojoIndex = 0;
    this.dojoPlaying = true;
    this.dojoFrame = 0;
    this.dojoAnimTimer = 0;
    this.dojoFacing = 1;
    this.dojoChaosGlow = false;

    this.stateTimer = 0;
    this.titleParticles = Array.from({ length: 24 }, () => ({
      x: Math.random() * CANVAS_WIDTH,
      y: Math.random() * CANVAS_HEIGHT,
      vy: -(8 + Math.random() * 18),
      vx: (Math.random() - 0.5) * 10,
      size: Math.random() < 0.35 ? 2 : 1,
      color: Math.random() < 0.65 ? '#e11d48' : '#00f0ff',
    }));
  }

  resetTimers() {
    this.stateTimer = 0;
  }

  update(dt, game) {
    this.stateTimer += dt;
    const { input, audio, gameState } = game;

    // Animate ambient title embers
    for (const p of this.titleParticles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y < -4) {
        p.y = CANVAS_HEIGHT + 4;
        p.x = Math.random() * CANVAS_WIDTH;
      }
      if (p.x < 0) p.x += CANVAS_WIDTH;
      if (p.x > CANVAS_WIDTH) p.x -= CANVAS_WIDTH;
    }

    const playMove = () => audio && audio.playSfx(SFX.MENU_MOVE);
    const playSelect = () => audio && audio.playSfx(SFX.MENU_SELECT);
    const playBack = () => audio && audio.playSfx(SFX.MENU_BACK);

    if (gameState === GAME_STATES.TITLE) {
      const items = 5;
      if (input.wasPressed('up')) {
        this.titleIndex = (this.titleIndex - 1 + items) % items;
        playMove();
      } else if (input.wasPressed('down')) {
        this.titleIndex = (this.titleIndex + 1) % items;
        playMove();
      } else if (input.wasPressed('outfitToggle') || input.wasPressed('outfit')) {
        game.toggleOutfit();
        playMove();
      } else if (input.wasPressed('confirm')) {
        playSelect();
        if (this.titleIndex === 0) {
          game.startNewGame(0);
        } else if (this.titleIndex === 1) {
          this.stageIndex = game.currentStageIndex || 0;
          game.setState(GAME_STATES.STAGE_SELECT);
        } else if (this.titleIndex === 2) {
          this.dojoAnimTimer = 0;
          this.dojoFrame = 0;
          this.dojoPlaying = true;
          game.setState(GAME_STATES.STANCE_DOJO);
        } else if (this.titleIndex === 3) {
          game.openSettings?.();
        } else if (this.titleIndex === 4) {
          game.toggleOutfit();
        }
      }
      return;
    }

    if (gameState === GAME_STATES.STAGE_SELECT) {
      const count = STAGE_ORDER.length;
      if (input.wasPressed('up') || input.wasPressed('left')) {
        this.stageIndex = (this.stageIndex - 1 + count) % count;
        playMove();
      } else if (input.wasPressed('down') || input.wasPressed('right')) {
        this.stageIndex = (this.stageIndex + 1) % count;
        playMove();
      } else if (input.wasPressed('confirm')) {
        playSelect();
        game.startNewGame(this.stageIndex);
      } else if (input.wasPressed('cancel')) {
        playBack();
        game.setState(GAME_STATES.TITLE);
      }
      return;
    }

    if (gameState === GAME_STATES.STANCE_DOJO) {
      const total = PLAYER_STATE_LIST.length;
      const curState = PLAYER_STATE_LIST[this.dojoIndex];
      const meta = PLAYER_STATE_META[curState] || { frames: 4, fps: 8 };

      if (input.wasPressed('right')) {
        this.dojoIndex = (this.dojoIndex + 1) % total;
        this.dojoFrame = 0;
        this.dojoAnimTimer = 0;
        playMove();
      } else if (input.wasPressed('left')) {
        this.dojoIndex = (this.dojoIndex - 1 + total) % total;
        this.dojoFrame = 0;
        this.dojoAnimTimer = 0;
        playMove();
      } else if (input.wasPressed('up')) {
        this.dojoPlaying = !this.dojoPlaying;
        playMove();
      } else if (input.wasPressed('down')) {
        this.dojoPlaying = false;
        this.dojoFrame = (this.dojoFrame + 1) % Math.max(1, meta.frames);
        playMove();
      } else if (input.wasPressed('outfitToggle') || input.wasPressed('jump')) {
        game.toggleOutfit();
        playSelect();
      } else if (input.wasPressed('backdash')) {
        this.dojoFacing *= -1;
        playMove();
      } else if (input.wasPressed('waterForm') || input.wasPressed('chaosBurst')) {
        this.dojoChaosGlow = !this.dojoChaosGlow;
        playMove();
      } else if (input.wasPressed('cancel') || input.wasPressed('pause')) {
        playBack();
        game.setState(GAME_STATES.TITLE);
      }

      if (this.dojoPlaying) {
        const curMeta = PLAYER_STATE_META[PLAYER_STATE_LIST[this.dojoIndex]] || { frames: 4, fps: 8 };
        this.dojoAnimTimer += dt * curMeta.fps;
        if (this.dojoAnimTimer >= 1) {
          const adv = Math.floor(this.dojoAnimTimer);
          this.dojoAnimTimer -= adv;
          this.dojoFrame = (this.dojoFrame + adv) % Math.max(1, curMeta.frames);
        }
      }
      return;
    }

    if (gameState === GAME_STATES.PAUSED) {
      const items = 6;
      if (input.wasPressed('up')) {
        this.pauseIndex = (this.pauseIndex - 1 + items) % items;
        playMove();
      } else if (input.wasPressed('down')) {
        this.pauseIndex = (this.pauseIndex + 1) % items;
        playMove();
      } else if (input.wasPressed('pause') || input.wasPressed('cancel')) {
        playBack();
        game.setState(GAME_STATES.PLAYING);
      } else if (input.wasPressed('confirm')) {
        playSelect();
        if (this.pauseIndex === 0) game.setState(GAME_STATES.PLAYING);
        else if (this.pauseIndex === 1) game.openSettings?.();
        else if (this.pauseIndex === 2) game.toggleOutfit();
        else if (this.pauseIndex === 3) game.restartStage();
        else if (this.pauseIndex === 4) {
          this.stageIndex = game.currentStageIndex;
          game.setState(GAME_STATES.STAGE_SELECT);
        } else if (this.pauseIndex === 5) {
          game.returnToTitle();
        }
      }
      return;
    }

    if (gameState === GAME_STATES.STAGE_CLEAR) {
      if (this.stateTimer > 0.7 && input.wasPressed('confirm')) {
        playSelect();
        game.advanceToNextStage();
      }
      return;
    }

    if (gameState === GAME_STATES.VICTORY) {
      if (this.stateTimer > 1.0 && (input.wasPressed('confirm') || input.wasPressed('cancel'))) {
        playSelect();
        game.returnToTitle();
      }
      return;
    }

    if (gameState === GAME_STATES.GAME_OVER) {
      const items = 3;
      if (input.wasPressed('up')) {
        this.gameOverIndex = (this.gameOverIndex - 1 + items) % items;
        playMove();
      } else if (input.wasPressed('down')) {
        this.gameOverIndex = (this.gameOverIndex + 1) % items;
        playMove();
      } else if (input.wasPressed('confirm')) {
        playSelect();
        if (this.gameOverIndex === 0) game.respawnAtCheckpoint();
        else if (this.gameOverIndex === 1) game.restartStage();
        else game.returnToTitle();
      }
    }
  }

  draw(ctx, game) {
    const { gameState } = game;
    if (gameState === GAME_STATES.TITLE) this._drawTitle(ctx, game);
    else if (gameState === GAME_STATES.STAGE_SELECT) this._drawStageSelect(ctx, game);
    else if (gameState === GAME_STATES.STANCE_DOJO) this._drawStanceDojo(ctx, game);
    else if (gameState === GAME_STATES.PAUSED) this._drawPause(ctx, game);
    else if (gameState === GAME_STATES.STAGE_CLEAR) this._drawStageClear(ctx, game);
    else if (gameState === GAME_STATES.VICTORY) this._drawVictory(ctx, game);
    else if (gameState === GAME_STATES.GAME_OVER) this._drawGameOver(ctx, game);
  }

  _drawPixelBg(ctx, theme, scrollX, scrollY, time) {
    ctx.save();
    ctx.scale(DISPLAY_SCALE, DISPLAY_SCALE);
    ctx.imageSmoothingEnabled = false;
    try {
      drawBackground(ctx, theme, scrollX, scrollY, CANVAS_WIDTH, CANVAS_HEIGHT, time);
    } catch {
      ctx.fillStyle = '#0d0618';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }
    ctx.restore();
  }

  _drawPixelZerda(ctx, state, frame, x, y, facing, scale, opts) {
    try {
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      ctx.scale(scale, scale);
      ctx.imageSmoothingEnabled = false;
      drawZerda(ctx, state, frame, 0, 0, facing, opts);
      ctx.restore();
    } catch { /* ignore if art loading */ }
  }

  _drawTitle(ctx, game) {
    const t = game.time;
    const S = DISPLAY_SCALE;
    const W = DISPLAY_WIDTH;
    const H = DISPLAY_HEIGHT;

    this._drawPixelBg(ctx, 'courtyard', t * 14, 0, t);

    // Dark atmospheric gradient for menu legibility
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, 'rgba(8, 3, 16, 0.36)');
    grad.addColorStop(0.55, 'rgba(8, 3, 16, 0.56)');
    grad.addColorStop(1, 'rgba(5, 2, 10, 0.90)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Floating crimson & cyan pixel embers
    for (const p of this.titleParticles) {
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x * S), Math.round(p.y * S), p.size * S, p.size * S);
    }

    ctx.save();

    // Top filigree divider
    ctx.fillStyle = '#c9973b';
    ctx.fillRect(276, 64, 888, 3);
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(420, 56, 600, 3);

    // ZERDA main gothic logo (layered crimson glow + crisp dark stroke + warm ivory fill)
    drawCrispText(ctx, 'Z E R D A', W * 0.5 + 4, 168, {
      font: `700 98px ${FONT_DISPLAY}`,
      color: '#e11d48',
      align: 'center',
      strokeColor: '#1b0512',
      strokeWidth: 10,
      shadowOffsetY: 6,
    });
    drawCrispText(ctx, 'Z E R D A', W * 0.5, 164, {
      font: `700 98px ${FONT_DISPLAY}`,
      color: '#fcf8ff',
      align: 'center',
      strokeColor: '#220618',
      strokeWidth: 7,
      shadowOffsetY: 0,
    });

    // Subtitle
    drawCrispText(ctx, '~ NOCTURNE OF CHAOS ~', W * 0.5, 218, {
      font: `700 32px ${FONT_DISPLAY}`,
      color: '#00f0ff',
      align: 'center',
      strokeColor: '#050814',
      strokeWidth: 5.5,
      shadowOffsetY: 2,
    });

    ctx.fillStyle = '#c9973b';
    ctx.fillRect(330, 240, 780, 3);

    // Left hero Zerda live animated preview on gothic pedestal
    ctx.fillStyle = '#180d26';
    ctx.fillRect(118, 604, 224, 34);
    ctx.strokeStyle = '#9f3b54';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(119, 605, 222, 32);

    const idleFrame = Math.floor(t * 6) % 4;
    const isTaunting = (Math.floor(t) % 7 === 6);
    const previewState = isTaunting ? PLAYER_STATES.TAUNT : PLAYER_STATES.IDLE;
    this._drawPixelZerda(ctx, previewState, idleFrame, 230, 606, 1, 5, {
      outfit: game.outfit,
      chaosGlow: false,
    });

    // Right side portrait crest
    ctx.fillStyle = 'rgba(15, 7, 26, 0.90)';
    ctx.fillRect(1078, 336, 248, 286);
    ctx.strokeStyle = '#c9973b';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(1079, 337, 246, 284);

    // Portrait frame (exact 4x = 128x128 pixel art)
    ctx.fillStyle = '#1b0d2b';
    ctx.fillRect(1134, 354, 136, 136);
    ctx.strokeStyle = '#c9973b';
    ctx.lineWidth = 2;
    ctx.strokeRect(1135, 355, 134, 134);
    try {
      drawPortrait(ctx, isTaunting ? PORTRAIT_MOODS.HAPPY : PORTRAIT_MOODS.NORMAL, 1138, 358, 128);
    } catch { /* ignore */ }

    drawCrispText(ctx, 'OUTFIT', 1202, 526, {
      font: `800 20px ${FONT_UI}`,
      color: '#00f0ff',
      align: 'center',
      strokeWidth: 4,
    });
    drawCrispText(ctx, game.outfit.toUpperCase(), 1202, 562, {
      font: `800 26px ${FONT_UI}`,
      color: '#fbbf24',
      align: 'center',
      strokeWidth: 4.5,
    });
    const outfitKey = getPrimaryHint(game.input, ['outfitToggle', 'outfit'], 'O');
    drawCrispText(ctx, `[${outfitKey}] SWAP OUTFIT`, 1202, 598, {
      font: `700 18px ${FONT_UI}`,
      color: '#cbd5e1',
      align: 'center',
      strokeWidth: 3.5,
      maxWidth: 224,
    });

    // Menu options box (center)
    const options = [
      'START QUEST',
      'STAGE SELECT (5 STAGES)',
      'STANCE DOJO (25 STANCES)',
      'SETTINGS / CONTROLS',
      `OUTFIT: ${game.outfit === OUTFITS.RONIN ? 'RONIN' : 'HOODIE'}`,
    ];

    const boxX = 418;
    const boxY = 304;
    const boxW = 604;
    const boxH = 352;
    ctx.fillStyle = 'rgba(11, 5, 20, 0.90)';
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = '#9f2c4b';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(boxX + 1, boxY + 1, boxW - 2, boxH - 2);

    for (let i = 0; i < options.length; i++) {
      const y = boxY + 58 + i * 64;
      const sel = i === this.titleIndex;
      if (sel) {
        const pulse = 0.24 + Math.sin(t * 7) * 0.08;
        ctx.fillStyle = `rgba(225, 29, 72, ${pulse.toFixed(2)})`;
        ctx.fillRect(boxX + 20, y - 32, boxW - 40, 48);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(boxX + 21, y - 31, boxW - 42, 46);
      }
      drawCrispText(ctx, sel ? `\u25B6  ${options[i]}` : options[i], W * 0.5, y, {
        font: `800 25px ${FONT_UI}`,
        color: sel ? '#fef08a' : '#e2e8f0',
        align: 'center',
        strokeWidth: 4.5,
        maxWidth: boxW - 60,
      });
    }

    // Footer prompts
    drawCrispText(ctx, 'ARROWS / WASD: SELECT     •     ENTER / SPACE / Z: CONFIRM', W * 0.5, 722, {
      font: `700 22px ${FONT_UI}`,
      color: Math.sin(t * 5) > 0 ? '#ffffff' : '#cbd5e1',
      align: 'center',
      strokeWidth: 4,
    });
    drawCrispText(ctx, 'VANILLA ES6 PIXEL-ART CASTLEVANIA EDITION   •   25 ZERDA STANCES   •   5 BOSSES', W * 0.5, 766, {
      font: `700 18px ${FONT_UI}`,
      color: '#a5b4fc',
      align: 'center',
      strokeWidth: 3.5,
    });

    ctx.restore();
  }

  _drawStageSelect(ctx, game) {
    const t = game.time;
    const S = DISPLAY_SCALE;
    const W = DISPLAY_WIDTH;
    const H = DISPLAY_HEIGHT;
    const selectedId = STAGE_ORDER[this.stageIndex] || 'courtyard';
    const selectedMeta = STAGE_META[selectedId];

    this._drawPixelBg(ctx, selectedId, t * 24, 0, t);

    ctx.fillStyle = 'rgba(7, 3, 14, 0.76)';
    ctx.fillRect(0, 0, W, H);

    ctx.save();

    drawCrispText(ctx, 'SELECT STAGE', W * 0.5, 74, {
      font: `700 44px ${FONT_DISPLAY}`,
      color: '#fbbf24',
      align: 'center',
      strokeWidth: 6,
      shadowOffsetY: 3,
    });

    ctx.fillStyle = '#9f2c4b';
    ctx.fillRect(140, 96, W - 280, 3);

    // Stage list on left
    const listX = 56;
    const listY = 124;
    const itemW = 684;
    const itemH = 104;
    const itemGap = 14;

    for (let i = 0; i < STAGE_ORDER.length; i++) {
      const id = STAGE_ORDER[i];
      const m = STAGE_META[id];
      const y = listY + i * (itemH + itemGap);
      const sel = i === this.stageIndex;

      ctx.fillStyle = sel ? 'rgba(38, 13, 52, 0.95)' : 'rgba(12, 7, 22, 0.86)';
      ctx.fillRect(listX, y, itemW, itemH);
      ctx.strokeStyle = sel ? m.accentColor : '#4b2548';
      ctx.lineWidth = sel ? 3 : 2;
      ctx.strokeRect(listX + 1, y + 1, itemW - 2, itemH - 2);

      drawCrispText(ctx, `${sel ? '\u25B6 ' : '   '}${m.stageNum} — ${m.name.toUpperCase()}`, listX + 22, y + 42, {
        font: `800 24px ${FONT_UI}`,
        color: sel ? '#fef08a' : '#cbd5e1',
        align: 'left',
        strokeWidth: 4,
        maxWidth: itemW - 44,
      });

      drawCrispText(ctx, `     BOSS: ${m.bossName}`, listX + 22, y + 78, {
        font: `700 20px ${FONT_UI}`,
        color: sel ? '#f1f5f9' : '#94a3b8',
        align: 'left',
        strokeWidth: 3.5,
        maxWidth: itemW - 44,
      });
    }

    // Right preview panel
    const px = 776;
    const py = 124;
    const pw = 608;
    const ph = 576;
    ctx.fillStyle = 'rgba(11, 6, 20, 0.92)';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = selectedMeta.accentColor;
    ctx.lineWidth = 3;
    ctx.strokeRect(px + 1, py + 1, pw - 2, ph - 2);

    // Clipped live backdrop preview window (crisp 3x nearest-neighbor)
    const prevX = px + 20;
    const prevY = py + 20;
    const prevW = pw - 40;
    const prevH = 240;
    ctx.save();
    ctx.beginPath();
    ctx.rect(prevX, prevY, prevW, prevH);
    ctx.clip();
    ctx.scale(S, S);
    ctx.imageSmoothingEnabled = false;
    try {
      drawBackground(ctx, selectedId, t * 32, 0, CANVAS_WIDTH, CANVAS_HEIGHT, t);
    } catch { /* ignore */ }
    ctx.restore();
    ctx.strokeStyle = '#c9973b';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(prevX, prevY, prevW, prevH);

    drawCrispText(ctx, selectedMeta.name.toUpperCase(), px + pw * 0.5, py + 310, {
      font: `700 30px ${FONT_DISPLAY}`,
      color: '#fef08a',
      align: 'center',
      strokeWidth: 5,
      maxWidth: pw - 40,
    });

    drawCrispText(ctx, selectedMeta.subtitle, px + pw * 0.5, py + 350, {
      font: `700 21px ${FONT_UI}`,
      color: '#e2e8f0',
      align: 'center',
      strokeWidth: 4,
      maxWidth: pw - 40,
    });

    drawCrispText(ctx, `GUARDIAN: ${selectedMeta.bossName.toUpperCase()}`, px + pw * 0.5, py + 392, {
      font: `800 22px ${FONT_UI}`,
      color: '#fda4af',
      align: 'center',
      strokeWidth: 4,
      maxWidth: pw - 40,
    });

    // Zerda running ready preview (exact 3x crisp pixel art)
    this._drawPixelZerda(ctx, PLAYER_STATES.RUN, Math.floor(t * 10) % 6, px + pw * 0.5, py + 548, 1, 3, {
      outfit: game.outfit,
    });

    drawCrispText(ctx, 'ENTER / SPACE: ENTER STAGE     •     ESC / BACKSPACE: BACK TO TITLE', W * 0.5, 764, {
      font: `700 22px ${FONT_UI}`,
      color: '#f1f5f9',
      align: 'center',
      strokeWidth: 4,
    });

    ctx.restore();
  }

  _drawStanceDojo(ctx, game) {
    const t = game.time;
    const W = DISPLAY_WIDTH;
    const H = DISPLAY_HEIGHT;
    const total = PLAYER_STATE_LIST.length;
    const state = PLAYER_STATE_LIST[this.dojoIndex];
    const meta = PLAYER_STATE_META[state] || { frames: 4, fps: 8, label: state, desc: '' };
    const mood = stanceToMood(state);

    // Gothic cathedral backdrop for showcase
    this._drawPixelBg(ctx, 'cathedral', 40, 0, t);
    ctx.fillStyle = 'rgba(8, 4, 16, 0.80)';
    ctx.fillRect(0, 0, W, H);

    ctx.save();

    // Header
    drawCrispText(ctx, 'STANCE DOJO  —  ZERDA SPRITE SHOWCASE', W * 0.5, 58, {
      font: `700 34px ${FONT_DISPLAY}`,
      color: '#00f0ff',
      align: 'center',
      strokeWidth: 5.5,
      shadowOffsetY: 3,
    });
    ctx.fillStyle = '#9f2c4b';
    ctx.fillRect(56, 76, W - 112, 3);

    // Left: Magnified Showcase Pedestal
    const stageX = 56;
    const stageY = 98;
    const stageW = 688;
    const stageH = 448;
    ctx.fillStyle = 'rgba(15, 8, 28, 0.94)';
    ctx.fillRect(stageX, stageY, stageW, stageH);
    ctx.strokeStyle = '#c9973b';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(stageX + 1, stageY + 1, stageW - 2, stageH - 2);

    // Subtle gridlines inside pedestal
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    for (let gx = stageX + 48; gx < stageX + stageW; gx += 48) {
      ctx.beginPath(); ctx.moveTo(gx, stageY); ctx.lineTo(gx, stageY + stageH); ctx.stroke();
    }
    for (let gy = stageY + 48; gy < stageY + stageH; gy += 48) {
      ctx.beginPath(); ctx.moveTo(stageX, gy); ctx.lineTo(stageX + stageW, gy); ctx.stroke();
    }

    // Floor line
    const floorY = stageY + 372;
    ctx.fillStyle = '#2d163c';
    ctx.fillRect(stageX + 44, floorY, stageW - 88, 16);
    ctx.fillStyle = '#c9973b';
    ctx.fillRect(stageX + 44, floorY, stageW - 88, 3);

    const drawOpts = {
      outfit: game.outfit,
      chaosGlow: this.dojoChaosGlow || state === PLAYER_STATES.CHAOS_BURST || state === PLAYER_STATES.ATTACK_3,
    };

    // 2x Magnified Zerda (exact integer 6x pixel art!)
    this._drawPixelZerda(ctx, state, this.dojoFrame, stageX + 276, floorY, this.dojoFacing, 6, drawOpts);
    // 1x Actual Game Scale Zerda (exact integer 3x pixel art!)
    this._drawPixelZerda(ctx, state, this.dojoFrame, stageX + 564, floorY, this.dojoFacing, 3, drawOpts);

    drawCrispText(ctx, '2X ZOOM', stageX + 276, stageY + 426, {
      font: `800 20px ${FONT_UI}`,
      color: '#cbd5e1',
      align: 'center',
      strokeWidth: 4,
    });
    drawCrispText(ctx, '1X ACTUAL', stageX + 564, stageY + 426, {
      font: `800 20px ${FONT_UI}`,
      color: '#cbd5e1',
      align: 'center',
      strokeWidth: 4,
    });

    // Right Info & Portrait Panel
    const infoX = 768;
    const infoY = 98;
    const infoW = 616;
    const infoH = 448;
    ctx.fillStyle = 'rgba(13, 7, 24, 0.94)';
    ctx.fillRect(infoX, infoY, infoW, infoH);
    ctx.strokeStyle = '#9f2c4b';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(infoX + 1, infoY + 1, infoW - 2, infoH - 2);

    // Portrait box (exact 3x = 96x96 pixel art)
    ctx.fillStyle = '#1b0d2b';
    ctx.fillRect(infoX + 24, infoY + 24, 108, 108);
    ctx.strokeStyle = '#c9973b';
    ctx.lineWidth = 2;
    ctx.strokeRect(infoX + 25, infoY + 25, 106, 106);
    try {
      drawPortrait(ctx, mood, infoX + 30, infoY + 30, 96);
    } catch { /* ignore */ }

    const headerX = infoX + 152;
    const headerMaxW = infoW - 174;
    drawCrispText(ctx, meta.label.toUpperCase(), headerX, infoY + 56, {
      font: `800 27px ${FONT_UI}`,
      color: '#fef08a',
      align: 'left',
      strokeWidth: 4.5,
      maxWidth: headerMaxW,
    });
    drawCrispText(ctx, `STATE: ${state}`, headerX, infoY + 90, {
      font: `700 19px ${FONT_MONO}`,
      color: '#00f0ff',
      align: 'left',
      strokeWidth: 3.5,
      maxWidth: headerMaxW,
    });
    drawCrispText(ctx, `MOOD:  ${mood.toUpperCase()}`, headerX, infoY + 120, {
      font: `700 19px ${FONT_MONO}`,
      color: '#f472b6',
      align: 'left',
      strokeWidth: 3.5,
      maxWidth: headerMaxW,
    });

    // Metadata stats
    const metaX = infoX + 26;
    drawCrispText(
      ctx,
      `INDEX:  ${String(this.dojoIndex + 1).padStart(2, '0')} / ${total}     FRAME: ${this.dojoFrame + 1} / ${meta.frames} (${this.dojoPlaying ? 'PLAY' : 'STEP'})`,
      metaX, infoY + 174,
      { font: `700 20px ${FONT_MONO}`, color: '#e2e8f0', align: 'left', strokeWidth: 3.5, maxWidth: infoW - 52 }
    );
    drawCrispText(
      ctx,
      `OUTFIT: ${game.outfit.toUpperCase()}     FACING: ${this.dojoFacing > 0 ? 'RIGHT' : 'LEFT'}`,
      metaX, infoY + 208,
      { font: `700 20px ${FONT_MONO}`, color: '#e2e8f0', align: 'left', strokeWidth: 3.5, maxWidth: infoW - 52 }
    );
    drawCrispText(
      ctx,
      `CHAOS GLOW: ${drawOpts.chaosGlow ? 'ON' : 'OFF'}`,
      metaX, infoY + 242,
      {
        font: `700 20px ${FONT_MONO}`,
        color: drawOpts.chaosGlow ? '#7ef9ff' : '#cbd5e1',
        align: 'left',
        strokeWidth: 3.5,
      }
    );

    ctx.fillStyle = '#4c1d3d';
    ctx.fillRect(metaX, infoY + 262, infoW - 52, 2);

    // Wrapped description
    drawWrappedCrispText(ctx, meta.desc, metaX, infoY + 298, infoW - 52, 30, {
      font: `700 21px ${FONT_UI}`,
      color: '#e6ddf8',
      align: 'left',
      strokeWidth: 3.5,
      shadowOffsetY: 1,
    });

    // Bottom Stance Filmstrip Selector
    const stripX = 56;
    const stripY = 570;
    const stripW = W - 112;
    const stripH = 132;
    ctx.fillStyle = 'rgba(10, 5, 18, 0.92)';
    ctx.fillRect(stripX, stripY, stripW, stripH);
    ctx.strokeStyle = '#5c234a';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(stripX + 1, stripY + 1, stripW - 2, stripH - 2);

    const visibleSlots = 5;
    const half = Math.floor(visibleSlots / 2);
    const padX = 14;
    const slotW = (stripW - padX * 2) / visibleSlots;
    for (let s = -half; s <= half; s++) {
      const idx = (this.dojoIndex + s + total) % total;
      const st = PLAYER_STATE_LIST[idx];
      const stMeta = PLAYER_STATE_META[st];
      const sx = stripX + padX + (s + half) * slotW;
      const isCur = s === 0;

      ctx.fillStyle = isCur ? 'rgba(225, 29, 72, 0.36)' : 'rgba(22, 11, 38, 0.78)';
      ctx.fillRect(sx + 6, stripY + 12, slotW - 12, stripH - 24);
      ctx.strokeStyle = isCur ? '#fbbf24' : '#422250';
      ctx.lineWidth = isCur ? 3 : 2;
      ctx.strokeRect(sx + 7, stripY + 13, slotW - 14, stripH - 26);

      drawCrispText(ctx, String(idx + 1).padStart(2, '0'), sx + slotW * 0.5, stripY + 48, {
        font: `800 20px ${FONT_MONO}`,
        color: isCur ? '#fef08a' : '#94a3b8',
        align: 'center',
        strokeWidth: 3.5,
      });

      const cardLabel = DOJO_SHORT_LABELS[st] || (stMeta ? stMeta.label : st);
      drawCrispText(ctx, cardLabel, sx + slotW * 0.5, stripY + 90, {
        font: `800 22px ${FONT_UI}`,
        color: isCur ? '#ffffff' : '#cbd5e1',
        align: 'center',
        strokeWidth: 4,
        maxWidth: slotW - 28,
      });
    }

    // Controls hint
    const auraKey = getPrimaryHint(game.input, 'waterForm', 'E').toUpperCase();
    const flipKey = getPrimaryHint(game.input, 'backdash', 'Shift').toUpperCase();
    const outfitKey = getPrimaryHint(game.input, ['outfitToggle', 'outfit'], 'O').toUpperCase();
    drawCrispText(
      ctx,
      `\u25C0/\u25B6 STANCE  •  UP: PLAY/PAUSE  •  DOWN: STEP  •  SPACE/${outfitKey}: OUTFIT  •  ${flipKey}: FLIP  •  ${auraKey}: AURA  •  ESC: BACK`,
      W * 0.5, 762,
      {
        font: `700 19px ${FONT_UI}`,
        color: '#f1f5f9',
        align: 'center',
        strokeWidth: 4,
        maxWidth: W - 64,
      }
    );

    ctx.restore();
  }

  _drawPause(ctx, game) {
    const W = DISPLAY_WIDTH;
    const H = DISPLAY_HEIGHT;

    ctx.save();
    ctx.fillStyle = 'rgba(6, 3, 12, 0.82)';
    ctx.fillRect(0, 0, W, H);

    // Left Pause Panel
    const bx = 112;
    const by = 110;
    const bw = 520;
    const bh = 590;
    ctx.fillStyle = '#130922';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#c9973b';
    ctx.lineWidth = 3;
    ctx.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);

    drawCrispText(ctx, 'PAUSED', bx + bw * 0.5, by + 68, {
      font: `700 42px ${FONT_DISPLAY}`,
      color: '#fbbf24',
      align: 'center',
      strokeWidth: 5.5,
      shadowOffsetY: 3,
    });
    ctx.fillStyle = '#8b2640';
    ctx.fillRect(bx + 44, by + 92, bw - 88, 3);

    const items = [
      'RESUME QUEST',
      'SETTINGS / CONTROLS',
      `OUTFIT: ${game.outfit.toUpperCase()}`,
      'RESTART STAGE',
      'STAGE SELECT',
      'TITLE SCREEN',
    ];
    for (let i = 0; i < items.length; i++) {
      const y = by + 150 + i * 72;
      const sel = i === this.pauseIndex;
      if (sel) {
        ctx.fillStyle = 'rgba(225, 29, 72, 0.34)';
        ctx.fillRect(bx + 30, y - 33, bw - 60, 50);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(bx + 31, y - 32, bw - 62, 48);
      }
      drawCrispText(ctx, sel ? `\u25B6  ${items[i]}` : items[i], bx + bw * 0.5, y, {
        font: `800 24px ${FONT_UI}`,
        color: sel ? '#fef08a' : '#e2e8f0',
        align: 'center',
        strokeWidth: 4.5,
        maxWidth: bw - 76,
      });
    }

    // Right: Controls Reference Card (live-synced to active control scheme!)
    const cx = 668;
    const cy = 110;
    const cw = 660;
    const ch = 590;
    ctx.fillStyle = '#11081f';
    ctx.fillRect(cx, cy, cw, ch);
    ctx.strokeStyle = '#9f2c4b';
    ctx.lineWidth = 3;
    ctx.strokeRect(cx + 1, cy + 1, cw - 2, ch - 2);

    drawCrispText(ctx, 'TECHNIQUES & CONTROLS', cx + cw * 0.5, cy + 62, {
      font: `700 30px ${FONT_DISPLAY}`,
      color: '#00f0ff',
      align: 'center',
      strokeWidth: 5,
    });
    ctx.fillStyle = '#5c234a';
    ctx.fillRect(cx + 36, cy + 84, cw - 72, 2);

    const inp = game.input;
    const moveHint = typeof inp?.getMoveLabel === 'function'
      ? inp.getMoveLabel()
      : `${getPrimaryHint(inp, 'left', 'A')}/${getPrimaryHint(inp, 'right', 'D')} + ${getPrimaryHint(inp, 'up', 'W')}/${getPrimaryHint(inp, 'down', 'S')}`;
    const downKey = getPrimaryHint(inp, 'down', 'S');
    const jumpKey = getPrimaryHint(inp, 'jump', 'Space');
    const atkKey = getPrimaryHint(inp, 'attack', 'L-Click');

    const tips = [
      [moveHint, 'Move & Climb Stairs'],
      [getActionHint(inp, 'jump', 'Space'), 'Jump / Wing Glide'],
      [`${downKey} + ${jumpKey}`, 'Low Slide'],
      [getActionHint(inp, 'attack', 'L-Click / J'), '3-Hit Katana Combo'],
      [`${downKey} + ${atkKey} (Air)`, 'Plunge Dive'],
      [getActionHint(inp, 'subweapon', 'R-Click / K'), 'Subweapon Cast'],
      [getActionHint(inp, 'waterForm', 'E / L'), 'Water Form Dash'],
      [getActionHint(inp, 'chaosBurst', 'R / U'), 'Chaos Burst (60 MP)'],
      [getActionHint(inp, 'guard', 'F / I'), 'Guard / Perfect Parry'],
      [getActionHint(inp, 'backdash', 'Shift / Q'), 'Backdash'],
      [`${getPrimaryHint(inp, 'taunt', 'T')} / ${getPrimaryHint(inp, ['outfitToggle', 'outfit'], 'O')}`, 'Taunt / Swap Outfit'],
    ];

    for (let i = 0; i < tips.length; i++) {
      const rowY = cy + 100 + i * 43;
      if (i % 2 === 0) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
        ctx.fillRect(cx + 24, rowY, cw - 48, 36);
      }
      const textY = rowY + 26;
      drawCrispText(ctx, tips[i][0], cx + 38, textY, {
        font: `700 19px ${FONT_MONO}`,
        color: '#fde047',
        align: 'left',
        strokeWidth: 3.5,
        maxWidth: 238,
      });
      drawCrispText(ctx, tips[i][1], cx + 292, textY, {
        font: `700 21px ${FONT_UI}`,
        color: '#f1f5f9',
        align: 'left',
        strokeWidth: 3.5,
        maxWidth: cw - 320,
      });
    }

    ctx.restore();
  }

  _drawStageClear(ctx, game) {
    const t = game.time;
    const W = DISPLAY_WIDTH;
    const H = DISPLAY_HEIGHT;
    const stageId = STAGE_ORDER[game.currentStageIndex] || 'courtyard';
    const meta = STAGE_META[stageId];

    ctx.save();
    ctx.fillStyle = 'rgba(8, 3, 16, 0.88)';
    ctx.fillRect(0, 0, W, H);

    const px = 160;
    const py = 86;
    const pw = 1120;
    const ph = 638;
    ctx.fillStyle = '#140924';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.strokeRect(px + 1, py + 1, pw - 2, ph - 2);

    drawCrispText(ctx, 'STAGE CLEAR!', W * 0.5, 164, {
      font: `700 52px ${FONT_DISPLAY}`,
      color: '#fbbf24',
      align: 'center',
      strokeWidth: 6.5,
      shadowOffsetY: 3,
    });

    drawCrispText(ctx, `${meta.stageNum}: ${meta.name.toUpperCase()} CONQUERED`, W * 0.5, 214, {
      font: `800 26px ${FONT_UI}`,
      color: '#00f0ff',
      align: 'center',
      strokeWidth: 4.5,
    });

    ctx.fillStyle = '#7c2d42';
    ctx.fillRect(px + 64, 234, pw - 128, 2);

    // Zerda Taunt thumbs-up celebration + framed Happy portrait (clean separation)
    ctx.fillStyle = '#1b0d2b';
    ctx.fillRect(326, 258, 108, 108);
    ctx.strokeStyle = '#c9973b';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(327, 259, 106, 106);
    try {
      drawPortrait(ctx, PORTRAIT_MOODS.HAPPY, 332, 264, 96);
    } catch { /* ignore */ }

    this._drawPixelZerda(ctx, PLAYER_STATES.TAUNT, Math.floor(t * 7) % 4, 380, 594, 1, 4, {
      outfit: game.outfit,
    });

    const p = game.player;
    const hpBonus = p ? Math.round(p.hp) * 20 : 0;
    const heartBonus = p ? (p.hearts || 0) * 50 : 0;

    const statX = 560;
    const valX = 1200;
    const rows = [
      ['SCORE', String(game.score).padStart(7, '0'), '#f8fafc'],
      ['HP BONUS', `+${hpBonus}`, '#4ade80'],
      ['HEART BONUS', `+${heartBonus}`, '#fb7185'],
      ['BOSS SLAIN', meta.bossName.toUpperCase(), '#fbbf24'],
    ];

    for (let i = 0; i < rows.length; i++) {
      const ry = 334 + i * 66;
      drawCrispText(ctx, rows[i][0], statX, ry, {
        font: `800 25px ${FONT_UI}`,
        color: '#cbd5e1',
        align: 'left',
        strokeWidth: 4,
      });
      drawCrispText(ctx, rows[i][1], valX, ry, {
        font: i < 3 ? `700 28px ${FONT_MONO}` : `800 26px ${FONT_UI}`,
        color: rows[i][2],
        align: 'right',
        strokeWidth: 4.5,
        maxWidth: 420,
      });
    }

    drawCrispText(ctx, 'PRESS ENTER / SPACE FOR NEXT STAGE', W * 0.5, 672, {
      font: `800 25px ${FONT_UI}`,
      color: Math.sin(t * 6) > 0 ? '#fef08a' : '#cbd5e1',
      align: 'center',
      strokeWidth: 4.5,
    });
    ctx.restore();
  }

  _drawVictory(ctx, game) {
    const t = game.time;
    const W = DISPLAY_WIDTH;
    const H = DISPLAY_HEIGHT;

    this._drawPixelBg(ctx, 'courtyard', t * 8, 0, t);

    // Golden dawn glow washing over the blood moon
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, 'rgba(30, 16, 48, 0.72)');
    grad.addColorStop(0.5, 'rgba(180, 90, 40, 0.36)');
    grad.addColorStop(1, 'rgba(10, 5, 18, 0.94)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    drawCrispText(ctx, 'THE NOCTURNE ENDS', W * 0.5, 122, {
      font: `700 56px ${FONT_DISPLAY}`,
      color: '#fbbf24',
      align: 'center',
      strokeWidth: 7,
      shadowOffsetY: 4,
    });

    drawCrispText(ctx, 'LORD VLADMIR HAS FALLEN — DAWN RETURNS TO THE REALM', W * 0.5, 178, {
      font: `800 26px ${FONT_UI}`,
      color: '#00f0ff',
      align: 'center',
      strokeWidth: 4.5,
      maxWidth: W - 80,
    });

    this._drawPixelZerda(ctx, PLAYER_STATES.TAUNT, Math.floor(t * 6) % 4, W * 0.5 - 160, 510, 1, 5, {
      outfit: game.outfit,
    });
    this._drawPixelZerda(ctx, PLAYER_STATES.RAMEN_HEAL, Math.floor(t * 6) % 4, W * 0.5 + 160, 510, -1, 5, {
      outfit: game.outfit,
    });

    drawCrispText(ctx, `FINAL SCORE: ${String(game.score).padStart(7, '0')}`, W * 0.5, 594, {
      font: `700 34px ${FONT_MONO}`,
      color: '#fef08a',
      align: 'center',
      strokeWidth: 5,
    });

    drawCrispText(ctx, 'Zerda celebrates with a steaming bowl of victory ramen!', W * 0.5, 650, {
      font: `700 24px ${FONT_UI}`,
      color: '#f1f5f9',
      align: 'center',
      strokeWidth: 4,
    });

    drawCrispText(ctx, 'PRESS ENTER / SPACE TO RETURN TO TITLE', W * 0.5, 738, {
      font: `800 24px ${FONT_UI}`,
      color: Math.sin(t * 5) > 0 ? '#ffffff' : '#cbd5e1',
      align: 'center',
      strokeWidth: 4.5,
    });
    ctx.restore();
  }

  _drawGameOver(ctx, game) {
    const t = game.time;
    const W = DISPLAY_WIDTH;
    const H = DISPLAY_HEIGHT;

    ctx.save();
    ctx.fillStyle = 'rgba(14, 2, 8, 0.92)';
    ctx.fillRect(0, 0, W, H);

    drawCrispText(ctx, 'GAME OVER', W * 0.5, 160, {
      font: `700 68px ${FONT_DISPLAY}`,
      color: '#f43f5e',
      align: 'center',
      strokeColor: '#1f0208',
      strokeWidth: 8,
      shadowOffsetY: 4,
    });

    drawCrispText(ctx, 'The Crimson Moon claims another night...', W * 0.5, 218, {
      font: `700 24px ${FONT_UI}`,
      color: '#fecdd3',
      align: 'center',
      strokeWidth: 4,
    });

    this._drawPixelZerda(ctx, PLAYER_STATES.DEAD, 3, W * 0.5, 412, 1, 4, {
      outfit: game.outfit,
    });

    const items = ['RETRY FROM CHECKPOINT', 'RESTART STAGE', 'RETURN TO TITLE'];
    for (let i = 0; i < items.length; i++) {
      const y = 508 + i * 72;
      const sel = i === this.gameOverIndex;
      if (sel) {
        ctx.fillStyle = 'rgba(225, 29, 72, 0.36)';
        ctx.fillRect(420, y - 35, 600, 52);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(421, y - 34, 598, 50);
      }
      drawCrispText(ctx, sel ? `\u25B6  ${items[i]}` : items[i], W * 0.5, y, {
        font: `800 26px ${FONT_UI}`,
        color: sel ? '#fef08a' : '#e2e8f0',
        align: 'center',
        strokeWidth: 4.5,
      });
    }

    drawCrispText(ctx, 'UP / DOWN: SELECT     •     ENTER / SPACE: CONFIRM', W * 0.5, 754, {
      font: `700 22px ${FONT_UI}`,
      color: Math.sin(t * 5) > 0 ? '#f1f5f9' : '#94a3b8',
      align: 'center',
      strokeWidth: 4,
    });
    ctx.restore();
  }
}
