// ============================================================================
// Menus — Gothic Title, Stage Select, Stance Dojo (25 Stances), Pause,
//         Stage Clear, Victory & Game Over
// ============================================================================

import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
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
      const items = 4;
      if (input.wasPressed('up')) {
        this.titleIndex = (this.titleIndex - 1 + items) % items;
        playMove();
      } else if (input.wasPressed('down')) {
        this.titleIndex = (this.titleIndex + 1) % items;
        playMove();
      } else if (input.wasPressed('outfitToggle')) {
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
      const items = 5;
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
        else if (this.pauseIndex === 1) game.toggleOutfit();
        else if (this.pauseIndex === 2) game.restartStage();
        else if (this.pauseIndex === 3) {
          this.stageIndex = game.currentStageIndex;
          game.setState(GAME_STATES.STAGE_SELECT);
        } else if (this.pauseIndex === 4) {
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

  _drawTitle(ctx, game) {
    const t = game.time;
    try {
      drawBackground(ctx, 'courtyard', t * 14, 0, CANVAS_WIDTH, CANVAS_HEIGHT, t);
    } catch {
      ctx.fillStyle = '#0d0618';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }

    // Dark atmospheric gradient for menu legibility
    const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    grad.addColorStop(0, 'rgba(8, 3, 16, 0.35)');
    grad.addColorStop(0.55, 'rgba(8, 3, 16, 0.52)');
    grad.addColorStop(1, 'rgba(5, 2, 10, 0.88)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Floating crimson & cyan embers
    for (const p of this.titleParticles) {
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }

    // Ornate Gothic Title Crest
    ctx.save();
    ctx.textAlign = 'center';

    // Top filigree divider
    ctx.fillStyle = '#c9973b';
    ctx.fillRect(92, 22, 296, 1);
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(140, 20, 200, 1);

    // ZERDA main logo
    ctx.font = 'bold 34px "Courier New", monospace';
    ctx.fillStyle = '#1b0512';
    ctx.fillText('Z E R D A', CANVAS_WIDTH * 0.5 + 2, 58);
    ctx.fillStyle = '#e11d48';
    ctx.fillText('Z E R D A', CANVAS_WIDTH * 0.5 + 1, 57);
    ctx.fillStyle = '#f8f5ff';
    ctx.fillText('Z E R D A', CANVAS_WIDTH * 0.5, 56);

    // Subtitle
    ctx.font = 'bold 11px "Courier New", monospace';
    ctx.fillStyle = '#00f0ff';
    ctx.fillText('~ NOCTURNE OF CHAOS ~', CANVAS_WIDTH * 0.5, 74);

    ctx.fillStyle = '#c9973b';
    ctx.fillRect(110, 82, 260, 1);

    // Left hero Zerda live animated preview on gothic pedestal
    ctx.fillStyle = '#180d26';
    ctx.fillRect(46, 202, 68, 12);
    ctx.strokeStyle = '#7c2d42';
    ctx.strokeRect(46.5, 202.5, 67, 11);

    const idleFrame = Math.floor(t * 6) % 4;
    const isTaunting = (Math.floor(t) % 7 === 6);
    const previewState = isTaunting ? PLAYER_STATES.TAUNT : PLAYER_STATES.IDLE;
    try {
      ctx.save();
      ctx.translate(80, 202);
      ctx.scale(1.5, 1.5);
      drawZerda(ctx, previewState, idleFrame, 0, 0, 1, {
        outfit: game.outfit,
        chaosGlow: false,
      });
      ctx.restore();
    } catch { /* fallback if art loading */ }

    // Right side portrait crest
    ctx.fillStyle = 'rgba(15, 7, 26, 0.85)';
    ctx.fillRect(366, 128, 70, 84);
    ctx.strokeStyle = '#c9973b';
    ctx.strokeRect(366.5, 128.5, 69, 83);
    try {
      drawPortrait(ctx, isTaunting ? PORTRAIT_MOODS.HAPPY : PORTRAIT_MOODS.NORMAL, 385, 138, 32);
    } catch { /* ignore */ }
    ctx.font = 'bold 7px "Courier New", monospace';
    ctx.fillStyle = '#00f0ff';
    ctx.fillText('OUTFIT', 401, 184);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(game.outfit.toUpperCase(), 401, 196);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '6px "Courier New", monospace';
    ctx.fillText('[O] SWAP', 401, 206);

    // Menu options box (center)
    const options = [
      'START QUEST',
      'STAGE SELECT (5 STAGES)',
      'STANCE DOJO (25 STANCES)',
      `OUTFIT: ${game.outfit === OUTFITS.RONIN ? 'RONIN' : 'HOODIE'}`,
    ];

    const boxX = 148;
    const boxY = 112;
    const boxW = 184;
    const boxH = 104;
    ctx.fillStyle = 'rgba(11, 5, 20, 0.86)';
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = '#8b2640';
    ctx.strokeRect(boxX + 0.5, boxY + 0.5, boxW - 1, boxH - 1);

    for (let i = 0; i < options.length; i++) {
      const y = boxY + 23 + i * 22;
      const sel = i === this.titleIndex;
      if (sel) {
        const pulse = 0.22 + Math.sin(t * 7) * 0.08;
        ctx.fillStyle = `rgba(225, 29, 72, ${pulse.toFixed(2)})`;
        ctx.fillRect(boxX + 6, y - 11, boxW - 12, 16);
        ctx.strokeStyle = '#fbbf24';
        ctx.strokeRect(boxX + 6.5, y - 10.5, boxW - 13, 15);
      }
      ctx.font = 'bold 9px "Courier New", monospace';
      ctx.fillStyle = sel ? '#fef08a' : '#cbd5e1';
      ctx.fillText(sel ? `\u25B6 ${options[i]}` : options[i], CANVAS_WIDTH * 0.5, y);
    }

    // Footer prompt
    ctx.font = 'bold 7px "Courier New", monospace';
    ctx.fillStyle = Math.sin(t * 5) > 0 ? '#f8fafc' : '#94a3b8';
    ctx.fillText('ARROWS / WASD: SELECT   ENTER / SPACE / Z: CONFIRM', CANVAS_WIDTH * 0.5, 246);
    ctx.fillStyle = '#64748b';
    ctx.font = '6px "Courier New", monospace';
    ctx.fillText('VANILLA ES6 PIXEL-ART CASTLEVANIA EDITION  •  25 ZERDA STANCES  •  5 BOSSES', CANVAS_WIDTH * 0.5, 260);

    ctx.restore();
  }

  _drawStageSelect(ctx, game) {
    const t = game.time;
    const selectedId = STAGE_ORDER[this.stageIndex] || 'courtyard';
    const selectedMeta = STAGE_META[selectedId];

    try {
      drawBackground(ctx, selectedId, t * 24, 0, CANVAS_WIDTH, CANVAS_HEIGHT, t);
    } catch {
      ctx.fillStyle = '#0d0618';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }

    ctx.fillStyle = 'rgba(7, 3, 14, 0.72)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 14px "Courier New", monospace';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('SELECT STAGE', CANVAS_WIDTH * 0.5, 26);

    ctx.fillStyle = '#8b2640';
    ctx.fillRect(60, 34, CANVAS_WIDTH - 120, 1);

    // Stage list on left
    const listX = 24;
    const listY = 48;
    const itemW = 226;
    const itemH = 34;

    for (let i = 0; i < STAGE_ORDER.length; i++) {
      const id = STAGE_ORDER[i];
      const m = STAGE_META[id];
      const y = listY + i * (itemH + 5);
      const sel = i === this.stageIndex;

      ctx.fillStyle = sel ? 'rgba(35, 12, 46, 0.94)' : 'rgba(12, 7, 22, 0.82)';
      ctx.fillRect(listX, y, itemW, itemH);
      ctx.strokeStyle = sel ? m.accentColor : '#3e1e3a';
      ctx.strokeRect(listX + 0.5, y + 0.5, itemW - 1, itemH - 1);

      ctx.textAlign = 'left';
      ctx.font = 'bold 8px "Courier New", monospace';
      ctx.fillStyle = sel ? '#fef08a' : '#94a3b8';
      ctx.fillText(`${sel ? '\u25B6 ' : '  '}${m.stageNum} — ${m.name.toUpperCase()}`, listX + 8, y + 13);

      ctx.font = '7px "Courier New", monospace';
      ctx.fillStyle = sel ? '#e2e8f0' : '#64748b';
      ctx.fillText(`  BOSS: ${m.bossName}`, listX + 8, y + 26);
    }

    // Right preview panel
    const px = 266;
    const py = 48;
    const pw = 190;
    const ph = 188;
    ctx.fillStyle = 'rgba(11, 6, 20, 0.9)';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = selectedMeta.accentColor;
    ctx.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);

    // Clipped live backdrop preview window
    ctx.save();
    ctx.beginPath();
    ctx.rect(px + 6, py + 6, pw - 12, 84);
    ctx.clip();
    try {
      drawBackground(ctx, selectedId, t * 32, 0, CANVAS_WIDTH, CANVAS_HEIGHT, t);
    } catch { /* ignore */ }
    ctx.restore();
    ctx.strokeStyle = '#c9973b';
    ctx.strokeRect(px + 6.5, py + 6.5, pw - 13, 83);

    ctx.textAlign = 'center';
    ctx.font = 'bold 10px "Courier New", monospace';
    ctx.fillStyle = '#fef08a';
    ctx.fillText(selectedMeta.name.toUpperCase(), px + pw * 0.5, py + 106);

    ctx.font = '7px "Courier New", monospace';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(selectedMeta.subtitle, px + pw * 0.5, py + 120);

    ctx.fillStyle = '#fca5a5';
    ctx.font = 'bold 8px "Courier New", monospace';
    ctx.fillText(`GUARDIAN: ${selectedMeta.bossName.toUpperCase()}`, px + pw * 0.5, py + 135);

    // Zerda standing ready
    try {
      drawZerda(ctx, PLAYER_STATES.RUN, Math.floor(t * 10) % 6, px + pw * 0.5, py + 185, 1, {
        outfit: game.outfit,
      });
    } catch { /* ignore */ }

    ctx.font = 'bold 7px "Courier New", monospace';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('ENTER / SPACE: ENTER STAGE    ESC / X: BACK TO TITLE', CANVAS_WIDTH * 0.5, 256);
    ctx.restore();
  }

  _drawStanceDojo(ctx, game) {
    const t = game.time;
    const total = PLAYER_STATE_LIST.length;
    const state = PLAYER_STATE_LIST[this.dojoIndex];
    const meta = PLAYER_STATE_META[state] || { frames: 4, fps: 8, label: state, desc: '' };
    const mood = stanceToMood(state);

    // Gothic cathedral backdrop for showcase
    try {
      drawBackground(ctx, 'cathedral', 40, 0, CANVAS_WIDTH, CANVAS_HEIGHT, t);
    } catch {
      ctx.fillStyle = '#0e071a';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }
    ctx.fillStyle = 'rgba(8, 4, 16, 0.78)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.save();

    // Header
    ctx.textAlign = 'center';
    ctx.font = 'bold 12px "Courier New", monospace';
    ctx.fillStyle = '#00f0ff';
    ctx.fillText('STANCE DOJO  —  ZERDA SPRITE SHOWCASE', CANVAS_WIDTH * 0.5, 19);
    ctx.fillStyle = '#8b2640';
    ctx.fillRect(20, 25, CANVAS_WIDTH - 40, 1);

    // Left: Magnified 2x Showcase Pedestal
    const stageX = 24;
    const stageY = 34;
    const stageW = 240;
    const stageH = 152;
    ctx.fillStyle = 'rgba(15, 8, 28, 0.92)';
    ctx.fillRect(stageX, stageY, stageW, stageH);
    ctx.strokeStyle = '#c9973b';
    ctx.strokeRect(stageX + 0.5, stageY + 0.5, stageW - 1, stageH - 1);

    // Subtle gridlines inside pedestal
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    for (let gx = stageX + 16; gx < stageX + stageW; gx += 16) {
      ctx.beginPath(); ctx.moveTo(gx, stageY); ctx.lineTo(gx, stageY + stageH); ctx.stroke();
    }
    for (let gy = stageY + 16; gy < stageY + stageH; gy += 16) {
      ctx.beginPath(); ctx.moveTo(stageX, gy); ctx.lineTo(stageX + stageW, gy); ctx.stroke();
    }

    // Floor line
    const floorY = stageY + 126;
    ctx.fillStyle = '#2d163c';
    ctx.fillRect(stageX + 16, floorY, stageW - 32, 6);
    ctx.fillStyle = '#c9973b';
    ctx.fillRect(stageX + 16, floorY, stageW - 32, 1);

    // 2x Magnified Zerda (center-left of pedestal)
    const drawOpts = {
      outfit: game.outfit,
      chaosGlow: this.dojoChaosGlow || state === PLAYER_STATES.CHAOS_BURST || state === PLAYER_STATES.ATTACK_3,
    };

    try {
      ctx.save();
      ctx.translate(stageX + 98, floorY);
      ctx.scale(2, 2);
      drawZerda(ctx, state, this.dojoFrame, 0, 0, this.dojoFacing, drawOpts);
      ctx.restore();

      // 1x Actual Game Scale Zerda on right of pedestal
      drawZerda(ctx, state, this.dojoFrame, stageX + 200, floorY, this.dojoFacing, drawOpts);
    } catch { /* ignore */ }

    ctx.font = 'bold 7px "Courier New", monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('2X ZOOM', stageX + 98, stageY + 144);
    ctx.fillText('1X ACTUAL', stageX + 200, stageY + 144);

    // Right Info & Portrait Panel
    const infoX = 276;
    const infoY = 34;
    const infoW = 180;
    const infoH = 152;
    ctx.fillStyle = 'rgba(13, 7, 24, 0.92)';
    ctx.fillRect(infoX, infoY, infoW, infoH);
    ctx.strokeStyle = '#8b2640';
    ctx.strokeRect(infoX + 0.5, infoY + 0.5, infoW - 1, infoH - 1);

    // Portrait box
    ctx.fillStyle = '#1b0d2b';
    ctx.fillRect(infoX + 10, infoY + 10, 36, 36);
    ctx.strokeStyle = '#c9973b';
    ctx.strokeRect(infoX + 10.5, infoY + 10.5, 35, 35);
    try {
      drawPortrait(ctx, mood, infoX + 12, infoY + 12, 32);
    } catch { /* ignore */ }

    ctx.textAlign = 'left';
    ctx.font = 'bold 9px "Courier New", monospace';
    ctx.fillStyle = '#fef08a';
    ctx.fillText(meta.label.toUpperCase(), infoX + 54, infoY + 21);

    ctx.font = 'bold 7px "Courier New", monospace';
    ctx.fillStyle = '#00f0ff';
    ctx.fillText(`STATE: ${state}`, infoX + 54, infoY + 33);
    ctx.fillStyle = '#f472b6';
    ctx.fillText(`MOOD:  ${mood.toUpperCase()}`, infoX + 54, infoY + 44);

    // Metadata stats
    ctx.font = 'bold 7px "Courier New", monospace';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`INDEX:  ${String(this.dojoIndex + 1).padStart(2, '0')} / ${total}`, infoX + 10, infoY + 62);
    ctx.fillText(`FRAME:  ${this.dojoFrame + 1} / ${meta.frames}  (${this.dojoPlaying ? 'PLAY' : 'STEP'})`, infoX + 10, infoY + 74);
    ctx.fillText(`OUTFIT: ${game.outfit.toUpperCase()}   FACING: ${this.dojoFacing > 0 ? 'RIGHT' : 'LEFT'}`, infoX + 10, infoY + 86);
    ctx.fillText(`CHAOS GLOW: ${drawOpts.chaosGlow ? 'ON' : 'OFF'}`, infoX + 10, infoY + 98);

    // Wrapped description
    ctx.font = '7px "Courier New", monospace';
    ctx.fillStyle = '#a699be';
    this._drawWrappedText(ctx, meta.desc, infoX + 10, infoY + 114, infoW - 20, 10);

    // Bottom Stance Filmstrip Selector
    const stripY = 194;
    ctx.fillStyle = 'rgba(10, 5, 18, 0.9)';
    ctx.fillRect(24, stripY, CANVAS_WIDTH - 48, 42);
    ctx.strokeStyle = '#4c1d3d';
    ctx.strokeRect(24.5, stripY + 0.5, CANVAS_WIDTH - 49, 41);

    const visibleSlots = 5;
    const half = Math.floor(visibleSlots / 2);
    const slotW = (CANVAS_WIDTH - 56) / visibleSlots;
    for (let s = -half; s <= half; s++) {
      const idx = (this.dojoIndex + s + total) % total;
      const st = PLAYER_STATE_LIST[idx];
      const stMeta = PLAYER_STATE_META[st];
      const sx = 28 + (s + half) * slotW;
      const isCur = s === 0;
      ctx.fillStyle = isCur ? 'rgba(225, 29, 72, 0.35)' : 'rgba(20, 10, 34, 0.7)';
      ctx.fillRect(sx + 2, stripY + 4, slotW - 4, 34);
      ctx.strokeStyle = isCur ? '#fbbf24' : '#351b40';
      ctx.strokeRect(sx + 2.5, stripY + 4.5, slotW - 5, 33);

      ctx.textAlign = 'center';
      ctx.font = 'bold 6px "Courier New", monospace';
      ctx.fillStyle = isCur ? '#fef08a' : '#94a3b8';
      ctx.fillText(`${String(idx + 1).padStart(2, '0')}`, sx + slotW * 0.5, stripY + 15);
      ctx.fillStyle = isCur ? '#ffffff' : '#94a3b8';
      const cardLabel = DOJO_SHORT_LABELS[st] || (stMeta ? stMeta.label : st);
      ctx.fillText(cardLabel, sx + slotW * 0.5, stripY + 29);
    }

    // Controls hint
    ctx.textAlign = 'center';
    ctx.font = 'bold 7px "Courier New", monospace';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('\u25C0/\u25B6 STANCE  •  UP: PLAY/PAUSE  •  DOWN: STEP  •  SPACE/O: OUTFIT  •  SHIFT: FLIP  •  C: AURA  •  ESC: BACK', CANVAS_WIDTH * 0.5, 255);

    ctx.restore();
  }

  _drawPause(ctx, game) {
    ctx.save();
    ctx.fillStyle = 'rgba(6, 3, 12, 0.78)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const bx = 56;
    const by = 44;
    const bw = 178;
    const bh = 182;
    ctx.fillStyle = '#120820';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#c9973b';
    ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);

    ctx.textAlign = 'center';
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('PAUSED', bx + bw * 0.5, by + 24);
    ctx.fillStyle = '#7c2d42';
    ctx.fillRect(bx + 16, by + 32, bw - 32, 1);

    const items = [
      'RESUME QUEST',
      `OUTFIT: ${game.outfit.toUpperCase()}`,
      'RESTART STAGE',
      'STAGE SELECT',
      'TITLE SCREEN',
    ];
    for (let i = 0; i < items.length; i++) {
      const y = by + 56 + i * 24;
      const sel = i === this.pauseIndex;
      if (sel) {
        ctx.fillStyle = 'rgba(225, 29, 72, 0.32)';
        ctx.fillRect(bx + 12, y - 11, bw - 24, 17);
        ctx.strokeStyle = '#fbbf24';
        ctx.strokeRect(bx + 12.5, y - 10.5, bw - 25, 16);
      }
      ctx.font = 'bold 9px "Courier New", monospace';
      ctx.fillStyle = sel ? '#fef08a' : '#cbd5e1';
      ctx.fillText(sel ? `\u25B6 ${items[i]}` : items[i], bx + bw * 0.5, y);
    }

    // Right: Controls Reference Card
    const cx = 248;
    const cy = 44;
    const cw = 180;
    const ch = 182;
    ctx.fillStyle = '#10071c';
    ctx.fillRect(cx, cy, cw, ch);
    ctx.strokeStyle = '#7c2d42';
    ctx.strokeRect(cx + 0.5, cy + 0.5, cw - 1, ch - 1);

    ctx.font = 'bold 10px "Courier New", monospace';
    ctx.fillStyle = '#00f0ff';
    ctx.fillText('TECHNIQUES', cx + cw * 0.5, cy + 20);

    const tips = [
      ['Arrows/WASD', 'Move / Stairs'],
      ['Space', 'Jump / Wing Glide'],
      ['Down + Space', 'Low Slide'],
      ['Z / J (x3)', '3-Hit Katana Combo'],
      ['Down+Atk (Air)', 'Plunge Dive'],
      ['X / K', 'Subweapon'],
      ['C / L', 'Water Form Dash'],
      ['V / U', 'Chaos Burst (60 MP)'],
      ['G / E', 'Guard / Parry'],
      ['Shift / Q', 'Backdash'],
      ['T / O', 'Taunt / Swap Outfit'],
    ];

    ctx.textAlign = 'left';
    ctx.font = '7px "Courier New", monospace';
    for (let i = 0; i < tips.length; i++) {
      const ty = cy + 38 + i * 13;
      ctx.fillStyle = '#fbbf24';
      ctx.fillText(tips[i][0], cx + 8, ty);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(tips[i][1], cx + 86, ty);
    }

    ctx.restore();
  }

  _drawStageClear(ctx, game) {
    const t = game.time;
    const stageId = STAGE_ORDER[game.currentStageIndex] || 'courtyard';
    const meta = STAGE_META[stageId];

    ctx.save();
    ctx.fillStyle = 'rgba(8, 3, 16, 0.86)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.fillStyle = '#140924';
    ctx.fillRect(64, 34, 352, 202);
    ctx.strokeStyle = '#fbbf24';
    ctx.strokeRect(64.5, 34.5, 351, 201);

    ctx.textAlign = 'center';
    ctx.font = 'bold 16px "Courier New", monospace';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('STAGE CLEAR!', CANVAS_WIDTH * 0.5, 62);

    ctx.font = 'bold 9px "Courier New", monospace';
    ctx.fillStyle = '#00f0ff';
    ctx.fillText(`${meta.stageNum}: ${meta.name.toUpperCase()} CONQUERED`, CANVAS_WIDTH * 0.5, 78);

    // Zerda Taunt thumbs-up celebration + framed Happy portrait (clean separation)
    ctx.fillStyle = '#1b0d2b';
    ctx.fillRect(124, 86, 36, 36);
    ctx.strokeStyle = '#c9973b';
    ctx.strokeRect(124.5, 86.5, 35, 35);
    try {
      drawPortrait(ctx, PORTRAIT_MOODS.HAPPY, 126, 88, 32);
      ctx.save();
      ctx.translate(142, 198);
      ctx.scale(1.35, 1.35);
      drawZerda(ctx, PLAYER_STATES.TAUNT, Math.floor(t * 7) % 4, 0, 0, 1, { outfit: game.outfit });
      ctx.restore();
    } catch { /* ignore */ }

    const p = game.player;
    const hpBonus = p ? Math.round(p.hp) * 20 : 0;
    const heartBonus = p ? (p.hearts || 0) * 50 : 0;

    ctx.textAlign = 'left';
    ctx.font = 'bold 9px "Courier New", monospace';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(`SCORE:       ${String(game.score).padStart(7, '0')}`, 206, 114);
    ctx.fillStyle = '#4ade80';
    ctx.fillText(`HP BONUS:    +${hpBonus}`, 206, 132);
    ctx.fillStyle = '#fb7185';
    ctx.fillText(`HEART BONUS: +${heartBonus}`, 206, 150);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(`BOSS SLAIN:  ${meta.bossName}`, 206, 172);

    ctx.textAlign = 'center';
    ctx.font = 'bold 9px "Courier New", monospace';
    ctx.fillStyle = Math.sin(t * 6) > 0 ? '#fef08a' : '#94a3b8';
    ctx.fillText('PRESS ENTER / SPACE FOR NEXT STAGE', CANVAS_WIDTH * 0.5, 218);
    ctx.restore();
  }

  _drawVictory(ctx, game) {
    const t = game.time;
    try {
      drawBackground(ctx, 'courtyard', t * 8, 0, CANVAS_WIDTH, CANVAS_HEIGHT, t);
    } catch {
      ctx.fillStyle = '#120820';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }

    // Golden dawn glow washing over the blood moon
    const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    grad.addColorStop(0, 'rgba(30, 16, 48, 0.72)');
    grad.addColorStop(0.5, 'rgba(180, 90, 40, 0.35)');
    grad.addColorStop(1, 'rgba(10, 5, 18, 0.92)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 18px "Courier New", monospace';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('THE NOCTURNE ENDS', CANVAS_WIDTH * 0.5, 44);

    ctx.font = 'bold 9px "Courier New", monospace';
    ctx.fillStyle = '#00f0ff';
    ctx.fillText('LORD VLADMIR HAS FALLEN — DAWN RETURNS TO THE REALM', CANVAS_WIDTH * 0.5, 62);

    try {
      ctx.save();
      ctx.translate(CANVAS_WIDTH * 0.5 - 52, 168);
      ctx.scale(1.6, 1.6);
      drawZerda(ctx, PLAYER_STATES.TAUNT, Math.floor(t * 6) % 4, 0, 0, 1, { outfit: game.outfit });
      ctx.restore();

      ctx.save();
      ctx.translate(CANVAS_WIDTH * 0.5 + 52, 168);
      ctx.scale(1.6, 1.6);
      drawZerda(ctx, PLAYER_STATES.RAMEN_HEAL, Math.floor(t * 6) % 4, 0, 0, -1, { outfit: game.outfit });
      ctx.restore();
    } catch { /* ignore */ }

    ctx.font = 'bold 11px "Courier New", monospace';
    ctx.fillStyle = '#fef08a';
    ctx.fillText(`FINAL SCORE: ${String(game.score).padStart(7, '0')}`, CANVAS_WIDTH * 0.5, 198);

    ctx.font = '8px "Courier New", monospace';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('Zerda celebrates with a steaming bowl of victory ramen!', CANVAS_WIDTH * 0.5, 218);

    ctx.font = 'bold 8px "Courier New", monospace';
    ctx.fillStyle = Math.sin(t * 5) > 0 ? '#ffffff' : '#94a3b8';
    ctx.fillText('PRESS ENTER / SPACE TO RETURN TO TITLE', CANVAS_WIDTH * 0.5, 246);
    ctx.restore();
  }

  _drawGameOver(ctx, game) {
    const t = game.time;
    ctx.save();
    ctx.fillStyle = 'rgba(14, 2, 8, 0.9)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.textAlign = 'center';
    ctx.font = 'bold 22px "Courier New", monospace';
    ctx.fillStyle = '#e11d48';
    ctx.fillText('GAME OVER', CANVAS_WIDTH * 0.5, 58);

    ctx.font = '8px "Courier New", monospace';
    ctx.fillStyle = '#fca5a5';
    ctx.fillText('The Crimson Moon claims another night...', CANVAS_WIDTH * 0.5, 76);

    try {
      drawZerda(ctx, PLAYER_STATES.DEAD, 3, CANVAS_WIDTH * 0.5, 134, 1, { outfit: game.outfit });
    } catch { /* ignore */ }

    const items = ['RETRY FROM CHECKPOINT', 'RESTART STAGE', 'RETURN TO TITLE'];
    for (let i = 0; i < items.length; i++) {
      const y = 166 + i * 24;
      const sel = i === this.gameOverIndex;
      if (sel) {
        ctx.fillStyle = 'rgba(225, 29, 72, 0.35)';
        ctx.fillRect(142, y - 11, 196, 17);
        ctx.strokeStyle = '#fbbf24';
        ctx.strokeRect(142.5, y - 10.5, 195, 16);
      }
      ctx.font = 'bold 9px "Courier New", monospace';
      ctx.fillStyle = sel ? '#fef08a' : '#cbd5e1';
      ctx.fillText(sel ? `\u25B6 ${items[i]}` : items[i], CANVAS_WIDTH * 0.5, y);
    }

    ctx.font = 'bold 7px "Courier New", monospace';
    ctx.fillStyle = Math.sin(t * 5) > 0 ? '#e2e8f0' : '#64748b';
    ctx.fillText('UP/DOWN: SELECT   ENTER / SPACE: CONFIRM', CANVAS_WIDTH * 0.5, 250);
    ctx.restore();
  }

  _drawWrappedText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = String(text || '').split(' ');
    let line = '';
    let curY = y;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, curY);
        line = w;
        curY += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, curY);
  }
}
