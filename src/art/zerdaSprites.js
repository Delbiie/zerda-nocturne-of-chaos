// ============================================================================
// Zerda: Nocturne of Chaos — Character Sprites, Pickups & Projectiles
// 16-bit / 32-bit Symphony of the Night-tier pre-baked pixel art:
//   - All 25 PLAYER_STATES multi-frame animations (Ronin & Hoodie outfits)
//   - All 11 PICKUP_TYPES (including Steaming Wall Ramen!)
//   - All 19 PROJECTILE_TYPES (player subweapons + enemy/boss projectiles)
// ============================================================================

import {
  PLAYER_STATES,
  PLAYER_STATE_META,
  OUTFITS,
  PICKUP_TYPES,
  PROJECTILE_TYPES,
} from '../constants.js';
import { PixelBuffer, createTintCanvas } from './pixelUtils.js';

// Sprite canvas dimensions & bottom-center feet anchor
const SPRITE_W = 76;
const SPRITE_H = 64;
const ANCHOR_X = 38;
const ANCHOR_Y = 59; // Feet rest right on y = 59

// ============================================================================
// ZERDA COLOR PALETTE (Matched to User Reference Sheets 1, 2 & 3)
// ============================================================================
const ZP = {
  OUTLINE:   '#0b0718',
  FUR_DARK:  '#140a8a',
  FUR:       '#2818e8',
  FUR_HI:    '#5548ff',

  HAIR_DARK: '#008cb0',
  HAIR:      '#00f0ff',
  HAIR_HI:   '#b8ffff',

  WHITE_SH:  '#b4c2e0',
  WHITE:     '#f4f6ff',
  WHITE_HI:  '#ffffff',

  EAR_PINK:  '#f490b8',
  EAR_SH:    '#c45c88',

  EYE_PURP:  '#d024ec',
  EYE_RED:   '#ff2040',
  EYE_CYAN:  '#00f5ff',

  SCARF_SH:  '#7a0e18',
  SCARF:     '#c81e2b',
  SCARF_HI:  '#ff4d5a',

  HAK_SH:    '#14141e',
  HAK:       '#282836',
  HAK_HI:    '#44445a',

  WOOD_SH:   '#784c24',
  WOOD:      '#c49058',
  WOOD_HI:   '#e2b47c',
  STRAP:     '#d82834',

  // Hoodie outfit (Ref 1)
  HOOD_SH:   '#b6c4d8',
  HOOD:      '#eef2f8',
  HOOD_HI:   '#ffffff',
  TEAL_SH:   '#246c80',
  TEAL:      '#3898b0',
  TEAL_HI:   '#68cce2',
  SHIRT_SH:  '#101018',
  SHIRT:     '#1e1e2c',
  SHIRT_HI:  '#323246',

  // Dual Katanas
  STEEL_SH:  '#586e88',
  STEEL:     '#9eb6ce',
  STEEL_HI:  '#eef8ff',
  GOLD_SH:   '#a87818',
  GOLD:      '#e8b838',
  GOLD_HI:   '#fff29c',
  HILT:      '#1e182c',
  HILT_WRAP: '#483a68',

  // Angel Wings (Ref 1)
  WING_SH:   '#9ab2d4',
  WING_MID:  '#d4e2f6',
  WING_HI:   '#ffffff',

  // Chaos & Water FX (Ref 3)
  CHAOS_D:   '#1850e8',
  CHAOS_M:   '#00c8ff',
  CHAOS_HI:  '#b8ffff',
  WATER_D:   '#0052b0',
  WATER_M:   '#00a8f0',
  WATER_B:   '#48ecff',
  WATER_HI:  '#e0ffff',

  // Ramen / Comic accents
  NOODLE:    '#ffd438',
  NOODLE_SH: '#d88820',
  SCALLION:  '#38c860',
  COMIC_Y:   '#ffe038',
};

// ============================================================================
// HAND-CRAFTED PIXEL-ART HEAD GRIDS (16x16, facing RIGHT +X)
// Mounted cleanly onto the articulated shaded body!
// ============================================================================
const HEAD_PAL = {
  'k': ZP.OUTLINE,
  'd': ZP.FUR_DARK,
  'b': ZP.FUR,
  'B': ZP.FUR_HI,
  'K': ZP.HAIR_DARK,
  'c': ZP.HAIR,
  'C': ZP.HAIR_HI,
  'w': ZP.WHITE_SH,
  'W': ZP.WHITE,
  'p': ZP.EAR_SH,
  'P': ZP.EAR_PINK,
  'm': ZP.EYE_PURP,
  'e': ZP.EYE_RED,
  'q': ZP.EYE_CYAN,
  't': '#f05a78',
  'T': '#4a0c20',
  'a': '#ff92b0',
  'y': ZP.NOODLE,
};

// Confident normal fox profile (magenta eye, spiky cyan bangs, white ear tips, pink inner ears)
const HEAD_NORMAL = [
  '..k.....k.......',
  '.kWk...kWk..k...',
  '.kPbk..kPbkcCk..',
  '.kPPbkcCCCcCCk..',
  '.kdPbcCCCCccCCk.',
  '..kdbKccCCCCcCk.',
  '..kbbBBKKccCKk..',
  '..kbbbBbWmkbk...',
  '..kdbbbbWmkbk...',
  '.kWWdbbbWWbWWk..',
  '..kWWdbWWWWWWkk.',
  '.kWWWdWWWWWWWWk.',
  '..kwWWWWWWWWwk..',
  '...kwwWWkkWWk...',
  '....kkwwWWWk....',
  '......kkkkk.....',
];

// Fierce combat head (crimson eyes, angled brow, smirk)
const HEAD_FIERCE = [
  '..k.....k.......',
  '.kWk...kWk..k...',
  '.kPbk..kPbkcCk..',
  '.kPPbkcCCCcCCk..',
  '.kdPbcCCCCccCCk.',
  '..kdbKccCCCCcCk.',
  '..kdbBBKKccCKk..',
  '..kdbkkbkkkbk...',
  '..kdbbbWekebk...',
  '.kWWdbbbWWbWWk..',
  '..kWWdbWWWWWWkk.',
  '.kWWWdWWWWWWWWk.',
  '..kwWWWWWWkkwk..',
  '...kwwWkkkWWk...',
  '....kkwwWWWk....',
  '......kkkkk.....',
];

// Ref 2 Happy big-grin head (closed ^ eye, huge toothy smile!)
const HEAD_HAPPY = [
  '..k.....k.......',
  '.kWk...kWk..k...',
  '.kPbk..kPbkcCk..',
  '.kPPbkcCCCcCCk..',
  '.kdPbcCCCCccCCk.',
  '..kdbKccCCCCcCk.',
  '..kbbBBKKccCKk..',
  '..kbbbbkWkkbk...',
  '..kdbbbWWWWbk...',
  '.kWWdbbWWWWWWk..',
  '..kWWdbWWWWWWkk.',
  '.kWWWdWWTTTTWWk.',
  '..kwWWWWTttTWk..',
  '...kwwWWTTTTk...',
  '....kkwwWWkk....',
  '......kkkk......',
];

// Ref 3 Ramen head (wide glowing cyan eye, rosy blush, slurping golden noodles!)
const HEAD_RAMEN = [
  '..k.....k.......',
  '.kWk...kWk..k...',
  '.kPbk..kPbkcCk..',
  '.kPPbkcCCCcCCk..',
  '.kdPbcCCCCccCCk.',
  '..kdbKccCCCCcCk.',
  '..kbbBBKKccCKk..',
  '..kbbbbWCqkbk...',
  '..kdbbbWqqkbk...',
  '.kWWdbbaWWbWWk..',
  '..kWWdbWWWWWWkk.',
  '.kWWWdWWWWWWWWk.',
  '..kwWWWWWyyWwk..',
  '...kwwWWkyyk....',
  '....kkwwkyy.....',
  '......kkkyy.....',
];

// Hurt / recoil head (pinned-back ears, > wince eye, open mouth)
const HEAD_HURT = [
  '................',
  '.kk...kk........',
  'kWbk.kWbkcCCk...',
  'kPbbkPbbcCCCcCk.',
  '.kdbbbbKccCCCck.',
  '..kdbBBKKccCK...',
  '..kdbbbkWbbbk...',
  '..kdbbbbkkbbk...',
  '..kdbbbkWbbbk...',
  '.kWWdbbaWWbWWk..',
  '..kWWdbWWWWWWkk.',
  '.kWWWdWWTTTWWk..',
  '..kwWWWWTtTWwk..',
  '...kwwWWkTTWk...',
  '....kkwwWWWk....',
  '......kkkkk.....',
];

const HEAD_MAP = {
  normal: HEAD_NORMAL,
  fierce: HEAD_FIERCE,
  happy:  HEAD_HAPPY,
  ramen:  HEAD_RAMEN,
  hurt:   HEAD_HURT,
};

// ============================================================================
// ARTICULATED PIXEL-ART BODY BUILDER FOR ZERDA
// Draws back-to-front on a PixelBuffer, applies crisp 1px dark outline,
// then composites post-outline luminous VFX (slash smears, chaos flames, glints)
// ============================================================================

/**
 * Draws Zerda's fluffy blue-violet & white-tipped fox tail.
 */
function drawTail(buf, bx, by, tx, ty, cx, cy, sway = 0) {
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    const px = inv * inv * bx + 2 * inv * t * (cx + sway) + t * t * tx;
    const py = inv * inv * by + 2 * inv * t * cy + t * t * ty;
    // Tapered fluffy profile: thin base -> thick mid-fluff -> pointed white tip
    const r = t < 0.65 ? (1.4 + t * 2.8) : (3.2 * (1 - (t - 0.65) / 0.35) + 0.5);
    const isWhiteTip = t > 0.58;
    const base = isWhiteTip ? ZP.WHITE : ZP.FUR;
    const hi = isWhiteTip ? ZP.WHITE_HI : ZP.FUR_HI;
    const sh = isWhiteTip ? ZP.WHITE_SH : ZP.FUR_DARK;
    buf.shadedEllipse(px, py, r, r * 0.9, base, hi, sh);
  }
}

/**
 * Draws Zerda's Ref 1 feathered white Angel Wings.
 * spread: 0 (small peek on hoodie) | 0.5 (flap up) | 1.0 (full spread) | 1.2 (downstroke)
 */
function drawAngelWings(buf, sx, sy, spread = 1, flapAngle = 0, smallPeek = false) {
  const scale = smallPeek ? 0.45 : 1.0;
  // Two wings: back wing (slightly dimmer/offset) & front wing (brightest)
  const wingDefs = smallPeek
    ? [{ ox: -3, oy: -2, ang: -0.45, len: 10, back: false }]
    : [
        { ox: -1, oy: -4, ang: -0.95 + flapAngle * 0.5, len: 18 * spread, back: true },
        { ox: -4, oy: -2, ang: -0.55 + flapAngle * 0.7, len: 22 * spread, back: false },
      ];

  for (const w of wingDefs) {
    const baseCol = w.back ? ZP.WING_MID : ZP.WING_HI;
    const midCol = w.back ? ZP.WING_SH : ZP.WING_MID;
    const shCol = ZP.WING_SH;

    const dirX = -Math.cos(w.ang);
    const dirY = Math.sin(w.ang);
    const perpX = -dirY;
    const perpY = dirX;

    const tipX = sx + w.ox + dirX * w.len * scale;
    const tipY = sy + w.oy + dirY * w.len * scale;

    // Wing leading edge arch
    const archX = sx + w.ox + dirX * (w.len * 0.55 * scale) + perpX * (-4 * scale);
    const archY = sy + w.oy + dirY * (w.len * 0.55 * scale) + perpY * (-4 * scale);

    // Individual primary feathers fanning from the arch
    const featherCount = smallPeek ? 3 : 6;
    for (let f = featherCount - 1; f >= 0; f--) {
      const frac = f / Math.max(1, featherCount - 1);
      const fx0 = sx + w.ox + (archX - (sx + w.ox)) * (0.25 + frac * 0.75);
      const fy0 = sy + w.oy + (archY - (sy + w.oy)) * (0.25 + frac * 0.75);
      const fLen = (w.len * (0.48 + frac * 0.55)) * scale;
      const fAng = w.ang + (1 - frac) * 0.65;
      const fx1 = fx0 - Math.cos(fAng) * fLen;
      const fy1 = fy0 + Math.sin(fAng) * fLen;
      buf.capsule(fx0, fy0, fx1, fy1, smallPeek ? 1.1 : 1.7 - frac * 0.3, f === featherCount - 1 ? baseCol : midCol, baseCol, shCol);
    }
    // Crisp bright leading wing edge
    buf.curve(sx + w.ox, sy + w.oy, archX, archY, tipX, tipY, baseCol, 1.5 * scale, 0.7 * scale);
  }
}

/**
 * Draws a leg (Ronin baggy hakama + white paw + wooden geta sandal, OR Hoodie black pants + bare white paw).
 */
function drawLeg(buf, hx, hy, kx, ky, fx, fy, outfit, isBack = false) {
  if (outfit === OUTFITS.HOODIE) {
    const base = isBack ? ZP.SHIRT_SH : ZP.SHIRT;
    const hi = isBack ? ZP.SHIRT : ZP.SHIRT_HI;
    const sh = ZP.SHIRT_SH;
    buf.capsule(hx, hy, kx, ky, 2.7, base, hi, sh);
    buf.capsule(kx, ky, fx, fy - 1.5, 2.3, base, hi, sh);
    // Blue ankle flash + bare white fox paw (Ref 1!)
    buf.px(fx, fy - 2, ZP.FUR);
    buf.shadedEllipse(fx + 1.2, fy - 0.5, 2.6, 1.4, ZP.WHITE, ZP.WHITE_HI, ZP.WHITE_SH);
  } else {
    // Ronin baggy pleated dark charcoal hakama (Ref 3!)
    const base = isBack ? ZP.HAK_SH : ZP.HAK;
    const hi = isBack ? ZP.HAK : ZP.HAK_HI;
    const sh = ZP.HAK_SH;
    // Baggy upper-to-mid leg trapezoid/polygon
    const dx = kx - hx;
    const dy = ky - hy;
    const len = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / len;
    const ny = dx / len;
    const midX = (kx + fx) * 0.52;
    const midY = (ky + fy) * 0.52;

    buf.poly([
      [hx - nx * 3.0, hy - ny * 3.0],
      [hx + nx * 3.2, hy + ny * 3.2],
      [midX + nx * 4.2, midY + ny * 4.2],
      [midX - nx * 3.6, midY - ny * 3.6],
    ], base);
    // Hakama fold highlight & shadow lines
    buf.line(hx + nx * 1.2, hy + ny * 1.2, midX + nx * 1.8, midY + ny * 1.8, hi);
    buf.line(hx - nx * 1.4, hy - ny * 1.4, midX - nx * 1.6, midY - ny * 1.6, sh);
    // Blue fur shin peeking below hakama cuff
    buf.capsule(midX, midY, fx, fy - 2, 1.6, isBack ? ZP.FUR_DARK : ZP.FUR, ZP.FUR_HI, ZP.FUR_DARK);
    // White paw + traditional wooden GETA sandal (Ref 3!)
    buf.shadedEllipse(fx + 0.8, fy - 1.8, 2.4, 1.3, ZP.WHITE, ZP.WHITE_HI, ZP.WHITE_SH);
    // Crimson geta strap
    buf.hline(fx - 0.5, fx + 2.2, fy - 2, ZP.STRAP);
    // Raised wooden geta platform + twin teeth (ha)
    buf.hline(fx - 1.5, fx + 3.2, fy - 0.8, ZP.WOOD_HI);
    buf.hline(fx - 1.5, fx + 3.2, fy, ZP.WOOD);
    buf.px(fx - 0.5, fy + 1, ZP.WOOD_SH);
    buf.px(fx + 2.0, fy + 1, ZP.WOOD_SH);
  }
}

/**
 * Draws an arm (Ronin blue-violet fur + white paw, OR Hoodie white sleeve + teal cuff + white paw).
 */
function drawArm(buf, sx, sy, ex, ey, hx, hy, outfit, isBack = false) {
  if (outfit === OUTFITS.HOODIE) {
    const base = isBack ? ZP.HOOD_SH : ZP.HOOD;
    const hi = isBack ? ZP.HOOD : ZP.HOOD_HI;
    const sh = ZP.HOOD_SH;
    buf.capsule(sx, sy, ex, ey, 2.0, base, hi, sh);
    buf.capsule(ex, ey, hx, hy, 1.8, base, hi, sh);
    // Iconic Ref 1 TEAL CUFF right before the white paw!
    const cx = ex + (hx - ex) * 0.78;
    const cy = ey + (hy - ey) * 0.78;
    buf.shadedEllipse(cx, cy, 1.9, 1.9, ZP.TEAL, ZP.TEAL_HI, ZP.TEAL_SH);
    // White paw
    buf.shadedEllipse(hx, hy, 1.8, 1.6, ZP.WHITE, ZP.WHITE_HI, ZP.WHITE_SH);
  } else {
    const base = isBack ? ZP.FUR_DARK : ZP.FUR;
    const hi = isBack ? ZP.FUR : ZP.FUR_HI;
    const sh = ZP.FUR_DARK;
    buf.capsule(sx, sy, ex, ey, 1.8, base, hi, sh);
    buf.capsule(ex, ey, hx, hy, 1.6, base, hi, sh);
    // White furred fox paw!
    buf.shadedEllipse(hx, hy, 1.8, 1.6, ZP.WHITE, ZP.WHITE_HI, ZP.WHITE_SH);
  }
}

/**
 * Draws Zerda's torso (Ronin white-furred chest + blue shoulders + obi sash, OR Hoodie open white zip hoodie + teal trim + black shirt).
 */
function drawTorso(buf, cx, cy, leanX, outfit) {
  const topX = cx + leanX;
  const topY = cy - 9;
  const botX = cx;
  const botY = cy;

  if (outfit === OUTFITS.HOODIE) {
    // Black inner shirt center
    buf.poly([
      [topX - 4.5, topY],
      [topX + 4.8, topY],
      [botX + 4.5, botY + 1],
      [botX - 4.5, botY + 1],
    ], ZP.SHIRT);
    // White open zip hoodie flanks (left & right panels)
    buf.poly([
      [topX - 5.2, topY],
      [topX - 0.5, topY + 1],
      [botX - 0.8, botY + 1],
      [botX - 5.2, botY + 1],
    ], ZP.HOOD);
    buf.poly([
      [topX + 2.2, topY],
      [topX + 5.0, topY],
      [botX + 4.8, botY + 1],
      [botX + 2.2, botY + 1],
    ], ZP.HOOD_HI);
    // Shading on back edge of hoodie
    buf.line(topX - 4.8, topY + 1, botX - 4.8, botY, ZP.HOOD_SH);
    // Teal bottom hem trim (Ref 1!)
    buf.hline(botX - 5, botX - 1, botY + 1, ZP.TEAL);
    buf.hline(botX + 2, botX + 5, botY + 1, ZP.TEAL_HI);
    // Teal hood collar behind neck (Ref 1!)
    buf.shadedEllipse(topX - 3.5, topY - 0.5, 3.0, 2.0, ZP.TEAL, ZP.TEAL_HI, ZP.TEAL_SH);
  } else {
    // Ronin shirtless athletic torso: royal blue-violet back/shoulders + bright white chest/belly (Ref 3!)
    buf.poly([
      [topX - 4.8, topY],
      [topX + 4.8, topY],
      [botX + 4.2, botY + 1],
      [botX - 4.4, botY + 1],
    ], ZP.FUR);
    // Blue fur shadow along back
    buf.line(topX - 4.2, topY + 1, botX - 4.0, botY, ZP.FUR_DARK);
    // White furred front chest & belly!
    buf.poly([
      [topX - 1.4, topY + 0.5],
      [topX + 4.6, topY + 0.5],
      [botX + 4.1, botY + 0.5],
      [botX - 1.2, botY + 0.5],
    ], ZP.WHITE);
    buf.line(topX - 1.2, topY + 1, botX - 1.0, botY, ZP.WHITE_SH);
    // Dark hakama waistband & tied obi bow at front waist!
    buf.rect(botX - 4.8, botY - 0.8, 9.6, 2.8, ZP.HAK);
    buf.hline(botX - 4.5, botX + 4.5, botY - 0.8, ZP.HAK_HI);
    buf.rect(botX + 0.5, botY, 2.5, 2.2, ZP.HAK_SH);
    buf.line(botX + 1, botY + 1.5, botX - 0.5, botY + 4.2, ZP.HAK_SH);
    buf.line(botX + 2, botY + 1.5, botX + 3.2, botY + 4.2, ZP.HAK_HI);
  }
}

/**
 * Draws Zerda's iconic crimson bandana collar & dynamically fluttering tails!
 */
function drawBandana(buf, nx, ny, flutter = 0, speedStretch = 0) {
  // Trailing knot tails behind neck
  const tailLen1 = 9 + speedStretch;
  const tailLen2 = 7 + speedStretch * 0.7;
  const wave1 = Math.sin(flutter) * 2.5;
  const wave2 = Math.cos(flutter + 1.2) * 2.0;

  buf.curve(nx - 3, ny, nx - 3 - tailLen1 * 0.5, ny - 1 + wave1, nx - 3 - tailLen1, ny + 1 + wave1 * 1.4, ZP.SCARF, 1.3, 0.5);
  buf.curve(nx - 3, ny + 1, nx - 3 - tailLen2 * 0.5, ny + 2 + wave2, nx - 3 - tailLen2, ny + 3.5 + wave2 * 1.2, ZP.SCARF_SH, 1.1, 0.4);
  // Highlight ridge on upper ribbon
  buf.curve(nx - 3, ny - 0.5, nx - 3 - tailLen1 * 0.5, ny - 1.5 + wave1, nx - 3 - tailLen1 * 0.85, ny + wave1, ZP.SCARF_HI, 0.3, 0.2);

  // Triangular crimson bandana front fold wrapped around neck
  buf.poly([
    [nx - 4.2, ny - 1.2],
    [nx + 4.8, ny - 1.0],
    [nx + 3.8, ny + 2.8],
    [nx + 0.6, ny + 4.2],
    [nx - 3.6, ny + 2.0],
  ], ZP.SCARF);
  buf.hline(nx - 3.2, nx + 3.8, ny - 0.6, ZP.SCARF_HI);
  buf.line(nx - 2.6, ny + 2.2, nx + 0.8, ny + 3.8, ZP.SCARF_SH);
}

/**
 * Draws a sleek curved katana or shorter wakizashi from hand (hx, hy) at angle `angleRad`.
 */
function drawKatana(buf, hx, hy, angleRad, length = 22, chaosFlame = false) {
  const dx = Math.cos(angleRad);
  const dy = Math.sin(angleRad);
  const nx = -dy;
  const ny = dx;

  // Hilt behind hand
  const pomX = hx - dx * 4.5;
  const pomY = hy - dy * 4.5;
  buf.capsule(pomX, pomY, hx + dx * 1.5, hy + dy * 1.5, 0.9, ZP.HILT, ZP.HILT_WRAP, ZP.OUTLINE);

  // Golden circular tsuba guard
  const gx = hx + dx * 2.2;
  const gy = hy + dy * 2.2;
  buf.line(gx - nx * 2.4, gy - ny * 2.4, gx + nx * 2.4, gy + ny * 2.4, ZP.GOLD, 0.6);
  buf.px(gx + nx * 1.2, gy + ny * 1.2, ZP.GOLD_HI);

  // Gently curved gleaming steel blade!
  const midX = gx + dx * (length * 0.55) + nx * 1.0;
  const midY = gy + dy * (length * 0.55) + ny * 1.0;
  const tipX = gx + dx * length + nx * 0.3;
  const tipY = gy + dy * length + ny * 0.3;

  // Dark steel spine
  buf.curve(gx - nx * 0.6, gy - ny * 0.6, midX - nx * 0.8, midY - ny * 0.8, tipX, tipY, ZP.STEEL_SH, 0.5, 0.2);
  // Mid steel body
  buf.curve(gx, gy, midX, midY, tipX, tipY, ZP.STEEL, 0.7, 0.2);
  // Gleaming razor edge
  buf.curve(gx + nx * 0.7, gy + ny * 0.7, midX + nx * 0.8, midY + ny * 0.8, tipX, tipY, ZP.STEEL_HI, 0.4, 0.1);

  if (chaosFlame) {
    // Crackling blue-cyan Chaos aura along blade!
    for (let i = 1; i <= 7; i++) {
      const t = i / 8;
      const fx = gx + (tipX - gx) * t;
      const fy = gy + (tipY - gy) * t;
      const jitter = ((i * 7) % 3) - 1;
      buf.ellipse(fx + nx * jitter, fy + ny * jitter, 1.4, 1.4, ZP.CHAOS_M, 0.85);
      buf.px(fx + nx * (jitter * 0.5), fy + ny * (jitter * 0.5), ZP.CHAOS_HI, 0.95);
    }
  }
}

/**
 * Draws the dark lacquered scabbard & wakizashi hilt tucked at Zerda's hip (Ref 3!).
 */
function drawHipScabbard(buf, wx, wy, drawWakizashiHilt = true) {
  // Long scabbard angling back-down behind hip
  buf.line(wx - 2, wy - 1, wx - 13, wy + 7, ZP.HILT, 1.0);
  buf.line(wx - 2, wy - 1.5, wx - 12, wy + 6, ZP.HILT_WRAP, 0.3);
  buf.px(wx - 13, wy + 7, ZP.GOLD); // gold kojiri endcap
  if (drawWakizashiHilt) {
    // Companion wakizashi hilt poking diagonally forward-up from waist!
    buf.line(wx - 1, wy - 1, wx + 4, wy - 6, ZP.HILT, 0.9);
    buf.px(wx + 1, wy - 3, ZP.HILT_WRAP);
    buf.px(wx + 3, wy - 5, ZP.GOLD);
    buf.line(wx - 1.5, wy - 2.5, wx + 0.5, wy - 0.5, ZP.GOLD, 0.4);
  }
}

/**
 * Draws a luminous crescent slash smear on the post-outline FX layer!
 */
function drawSlashArc(buf, cx, cy, rx, ry, startAng, endAng, thickness, outerHex, coreHex, alpha = 0.88) {
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const ang = startAng + (endAng - startAng) * t;
    const taper = Math.sin(t * Math.PI); // thick in center, razor-sharp at ends
    const r = Math.max(0.4, thickness * taper);
    const px = cx + Math.cos(ang) * rx;
    const py = cy + Math.sin(ang) * ry;
    buf.ellipse(px, py, r, r, outerHex, alpha * (0.45 + taper * 0.55));
    if (taper > 0.35) {
      buf.ellipse(px + Math.cos(ang) * (r * 0.35), py + Math.sin(ang) * (r * 0.35), r * 0.55, r * 0.55, coreHex, Math.min(1, alpha + 0.1));
    }
  }
}

/**
 * Draws crackling electric-cyan Chaos Energy flame licks (Ref 3!).
 */
function drawChaosFlames(buf, cx, cy, radius, seed = 0, count = 6, ringOnly = false) {
  for (let i = 0; i < count; i++) {
    const ang = ((i / count) * Math.PI * 2) + seed * 0.8;
    const dist = ringOnly
      ? radius * (0.78 + ((i * 11 + seed * 3) % 5) / 16)
      : radius * (0.35 + ((i * 13 + seed * 5) % 10) / 15);
    const fx = cx + Math.cos(ang) * dist;
    const fy = cy + Math.sin(ang) * dist * 0.85;
    // Keep Zerda's face readable when rendering full-body Chaos Burst aura
    if (ringOnly && Math.abs(fx - cx) < 8 && fy < cy + 4 && fy > cy - 16) continue;
    const h = 4 + ((i * 7 + seed * 3) % 5);
    buf.curve(fx, fy + 1, fx + Math.sin(seed + i) * 2.5, fy - h * 0.5, fx + Math.cos(seed + i) * 1.5, fy - h, ZP.CHAOS_D, 1.7, 0.35, 0.78);
    buf.curve(fx, fy, fx + Math.sin(seed + i) * 1.5, fy - h * 0.45, fx + Math.cos(seed + i) * 0.8, fy - h * 0.85, ZP.CHAOS_M, 1.1, 0.25, 0.92);
    buf.px(fx, fy - h * 0.35, ZP.CHAOS_HI, 1);
  }
}

/**
 * Draws the steaming white-and-red Ramen Bowl prop (Ref 3!).
 */
function drawRamenBowlProp(buf, bx, by, f) {
  // White bowl body
  buf.shadedEllipse(bx, by + 1, 5.2, 3.2, ZP.WHITE, ZP.WHITE_HI, ZP.WHITE_SH);
  buf.rect(bx - 5, by - 1, 10, 2, ZP.WHITE);
  // Crimson Japanese pattern stripe
  buf.hline(bx - 4.5, bx + 4.5, by, ZP.SCARF);
  buf.px(bx - 2, by + 1, ZP.SCARF_HI);
  buf.px(bx + 2, by + 1, ZP.SCARF_HI);
  // Golden noodles & green scallions heaped inside
  buf.hline(bx - 4, bx + 4, by - 1.5, ZP.NOODLE);
  buf.px(bx - 2, by - 2, ZP.SCALLION);
  buf.px(bx + 2, by - 2, ZP.SCALLION);
  buf.px(bx, by - 2, '#ff90b0'); // naruto fishcake!
  // Animated rising steam wisps
  const stOff = (f % 2) * 1.5;
  buf.px(bx - 2, by - 4 - stOff, ZP.WHITE_HI, 0.85);
  buf.px(bx - 1, by - 6 - stOff, ZP.WHITE_HI, 0.55);
  buf.px(bx + 3, by - 5 - (1.5 - stOff), ZP.WHITE_HI, 0.8);
}

/**
 * Draws Ref 3's iconic swirling translucent cyan WATER FORM transformation (6 frames)!
 */
function bakeWaterFormFrame(f) {
  const buf = new PixelBuffer(SPRITE_W, SPRITE_H);
  const cx = ANCHOR_X;
  const footY = ANCHOR_Y;
  const phase = (f / 6) * Math.PI * 2;

  // Base splashing water pool & foam collar
  buf.ellipse(cx, footY - 1, 13 + Math.sin(phase) * 1.5, 3.2, ZP.WATER_D, 0.72);
  buf.ellipse(cx, footY - 1.5, 10.5, 2.2, ZP.WATER_M, 0.82);
  buf.ellipse(cx, footY - 2, 7.5, 1.3, ZP.WATER_B, 0.9);

  // Swirling conical water vortex torso & lower body (wide shoulders tapering to spinning spout)
  for (let row = 0; row < 28; row++) {
    const t = row / 27; // 0 = bottom spout, 1 = shoulders
    const y = footY - 2 - row;
    const width = 4.5 + Math.sin(t * Math.PI * 0.85) * 5.8 + (t > 0.7 ? (t - 0.7) * 4 : 0);
    const twistX = Math.sin(phase + t * 5.5) * (1.8 + (1 - t) * 1.4);

    // Translucent aqua fill
    for (let dx = -Math.ceil(width); dx <= Math.ceil(width); dx++) {
      const nx = dx / Math.max(1, width);
      const helix = Math.sin(phase * 2 + t * 11 + nx * 2.8);
      let col = ZP.WATER_M;
      let a = 0.76;
      if (helix > 0.55) { col = ZP.WATER_HI; a = 0.94; }
      else if (helix > 0.1) { col = ZP.WATER_B; a = 0.86; }
      else if (Math.abs(nx) > 0.72 || helix < -0.55) { col = ZP.WATER_D; a = 0.82; }
      buf.px(cx + twistX + dx, y, col, a);
    }
  }

  // Raised jubilant translucent water arms (Ref 3!)
  const armWave = Math.sin(phase) * 2.5;
  // Back raised water arm
  buf.curve(cx - 5, footY - 26, cx - 12, footY - 32 + armWave, cx - 15, footY - 40 - armWave, ZP.WATER_M, 2.2, 1.2, 0.82);
  buf.curve(cx - 5, footY - 26, cx - 12, footY - 33 + armWave, cx - 15, footY - 40 - armWave, ZP.WATER_B, 0.9, 0.5, 0.9);
  // Splashing water fingers!
  buf.px(cx - 17, footY - 42 - armWave, ZP.WATER_HI, 0.9);
  buf.px(cx - 14, footY - 43 - armWave, ZP.WATER_B, 0.9);

  // Front raised water arm
  buf.curve(cx + 6, footY - 26, cx + 13, footY - 32 - armWave, cx + 16, footY - 40 + armWave, ZP.WATER_M, 2.3, 1.3, 0.85);
  buf.curve(cx + 6, footY - 26, cx + 13, footY - 33 - armWave, cx + 16, footY - 40 + armWave, ZP.WATER_HI, 0.9, 0.4, 0.95);
  buf.px(cx + 18, footY - 42 + armWave, ZP.WATER_HI, 0.95);
  buf.px(cx + 15, footY - 43 + armWave, ZP.WATER_B, 0.9);

  // Zerda's grinning translucent aqua fox head emerging at the top of the vortex!
  const waterHeadPal = {
    'k': ZP.WATER_D,
    'd': ZP.WATER_D,
    'b': ZP.WATER_M,
    'B': ZP.WATER_B,
    'K': ZP.WATER_M,
    'c': ZP.WATER_B,
    'C': ZP.WATER_HI,
    'w': ZP.WATER_B,
    'W': ZP.WATER_HI,
    'p': ZP.WATER_D,
    'P': ZP.WATER_B,
    'm': ZP.WATER_D,
    'e': ZP.WATER_D,
    'q': ZP.WATER_HI,
    't': ZP.WATER_M,
    'T': ZP.WATER_D,
    'a': ZP.WATER_B,
    'y': ZP.WATER_HI,
  };
  const headBob = Math.round(Math.sin(phase) * 1.2);
  buf.grid(cx - 8, footY - 43 + headBob, HEAD_HAPPY, waterHeadPal, false, 0.92);

  // Crisp deep-ocean outline around the solid water body
  buf.outline('#063878', 160);

  // Orbiting animated splash droplets & foam sparkles (post-outline!)
  for (let i = 0; i < 10; i++) {
    const a = phase + (i / 10) * Math.PI * 2;
    const rad = 11 + (i % 3) * 3.5;
    const dx = cx + Math.cos(a) * rad;
    const dy = footY - 4 - ((i * 4 + f * 3) % 34);
    buf.px(dx, dy, i % 2 === 0 ? ZP.WATER_HI : ZP.WATER_B, 0.92);
    if (i % 3 === 0) buf.px(dx, dy + 1, ZP.WATER_M, 0.75);
  }
  // Base splash crown arcs
  for (let s = -2; s <= 2; s++) {
    const sx = cx + s * 6 + Math.sin(phase + s) * 1.5;
    const sy = footY - 3 - Math.abs(Math.cos(phase + s * 1.3)) * 3.5;
    buf.px(sx, sy, ZP.WATER_HI, 0.95);
    buf.px(sx, sy + 1, ZP.WATER_B, 0.85);
  }

  return buf.toCanvas();
}

/**
 * Renders a complete articulated Zerda pose frame from a structured pose descriptor.
 */
function renderZerdaPose(pose, outfit) {
  const buf = new PixelBuffer(SPRITE_W, SPRITE_H);
  const fx = new PixelBuffer(SPRITE_W, SPRITE_H); // Post-outline luminous VFX layer!

  const cx = ANCHOR_X + (pose.ox || 0);
  const hipY = ANCHOR_Y - 14 + (pose.oy || 0);
  const leanX = pose.leanX || 0;
  const shoulderX = cx + leanX;
  const shoulderY = hipY - 9;
  const neckX = shoulderX + (pose.neckX || 0);
  const neckY = shoulderY - 1 + (pose.neckY || 0);

  // 1. Angel Wings (behind everything!)
  if (pose.wings) {
    drawAngelWings(buf, shoulderX - 1, shoulderY + 1, pose.wings.spread, pose.wings.flap, false);
  } else if (outfit === OUTFITS.HOODIE && !pose.hideHoodieWings) {
    // Subtle Ref 1 folded angel wing peek on Casual Hoodie outfit!
    drawAngelWings(buf, shoulderX - 2, shoulderY + 2, 0.8, 0, true);
  }

  // 2. Fluffy Blue & White Fox Tail
  const tail = pose.tail || { tx: -14, ty: -3, cx: -8, cy: 4, sway: 0 };
  drawTail(buf, cx - 3, hipY + 1, cx + tail.tx, hipY + tail.ty, cx + tail.cx, hipY + tail.cy, tail.sway || 0);

  // 3. Back Scabbard (unless disabled on crouch/dead)
  if (!pose.hideScabbard) {
    drawHipScabbard(buf, cx - 2, hipY, !pose.offhandDrawn);
  }

  // 4. Back Arm & Off-hand Weapon (Wakizashi or Chaos hand)
  const ba = pose.backArm || { ex: -4, ey: 4, hx: -2, hy: 8 };
  drawArm(buf, shoulderX - 2, shoulderY + 1, shoulderX + ba.ex, shoulderY + ba.ey, shoulderX + ba.hx, shoulderY + ba.hy, outfit, true);
  if (pose.offhandKatana) {
    drawKatana(buf, shoulderX + ba.hx, shoulderY + ba.hy, pose.offhandKatana.angle, pose.offhandKatana.len || 15, !!pose.offhandKatana.chaos);
  }

  // 5. Back Leg
  const bl = pose.backLeg || { hx: -2, hy: 1, kx: -4, ky: 8, fx: -5, fy: 14 };
  drawLeg(buf, cx + bl.hx, hipY + bl.hy, cx + bl.kx, hipY + bl.ky, cx + bl.fx, hipY + bl.fy, outfit, true);

  // 6. Torso (Ronin shirtless white chest + obi OR Hoodie white zip + teal trim + black shirt)
  if (!pose.hideTorso) {
    drawTorso(buf, cx, hipY, leanX, outfit);
  }

  // 7. Front Leg
  const fl = pose.frontLeg || { hx: 2, hy: 1, kx: 4, ky: 8, fx: 5, fy: 14 };
  drawLeg(buf, cx + fl.hx, hipY + fl.hy, cx + fl.kx, hipY + fl.ky, cx + fl.fx, hipY + fl.fy, outfit, false);

  // 8. Crimson Bandana Collar & Flowing Tails
  drawBandana(buf, neckX, neckY, pose.scarfFlutter || 0, pose.scarfStretch || 0);

  // 9. Hand-crafted Pixel-Art Fox Head
  const headGrid = HEAD_MAP[pose.head || 'normal'] || HEAD_NORMAL;
  const headX = Math.round(neckX - 8 + (pose.headOx || 0));
  const headY = Math.round(neckY - 14 + (pose.headOy || 0));
  buf.grid(headX, headY, headGrid, HEAD_PAL, false, 1);

  // 10. Front Arm & Main Weapon / Prop
  const fa = pose.frontArm || { ex: 4, ey: 5, hx: 6, hy: 9 };
  drawArm(buf, shoulderX + 2, shoulderY + 1, shoulderX + fa.ex, shoulderY + fa.ey, shoulderX + fa.hx, shoulderY + fa.hy, outfit, false);

  if (pose.katana) {
    drawKatana(buf, shoulderX + fa.hx, shoulderY + fa.hy, pose.katana.angle, pose.katana.len || 22, !!pose.katana.chaos);
  }
  if (pose.ramenBowl) {
    drawRamenBowlProp(buf, shoulderX + fa.hx + 1, shoulderY + fa.hy - 1, pose.ramenBowl.frame);
  }
  if (pose.thumbsUp) {
    // Crisp Ref 2 white thumb sticking straight up + 3 yellow comic emphasis lines!
    const tx = shoulderX + fa.hx + 1;
    const ty = shoulderY + fa.hy - 2;
    buf.rect(tx - 1, ty - 2, 2, 3, ZP.WHITE_HI);
    buf.px(tx, ty - 3, ZP.WHITE_HI);
    if (pose.thumbsUp.sparks) {
      fx.line(tx - 3, ty - 6, tx - 4, ty - 9, ZP.COMIC_Y);
      fx.line(tx, ty - 7, tx, ty - 10, ZP.COMIC_Y);
      fx.line(tx + 3, ty - 6, tx + 4, ty - 9, ZP.COMIC_Y);
    }
  }

  // 11. Dropped katana on ground (for DEAD state)
  if (pose.droppedKatana) {
    drawKatana(buf, ANCHOR_X + 9, ANCHOR_Y - 1, -0.05, 19, false);
  }

  // 12. Crisp 1-pixel Gothic Dark Outline around the entire character!
  buf.outline(ZP.OUTLINE, 140);

  // 13. Post-outline luminous VFX (slash smears, chaos flames, parry starburst, speed lines)
  if (pose.slashArc) {
    const s = pose.slashArc;
    drawSlashArc(fx, cx + s.ox, hipY + s.oy, s.rx, s.ry, s.a0, s.a1, s.w, s.outer, s.core, s.alpha ?? 0.9);
  }
  if (pose.slashArc2) {
    const s = pose.slashArc2;
    drawSlashArc(fx, cx + s.ox, hipY + s.oy, s.rx, s.ry, s.a0, s.a1, s.w, s.outer, s.core, s.alpha ?? 0.85);
  }
  if (pose.chaosHand) {
    drawChaosFlames(fx, shoulderX + (pose.chaosHand.back ? ba.hx : fa.hx), shoulderY + (pose.chaosHand.back ? ba.hy : fa.hy), pose.chaosHand.r || 6, pose.chaosHand.seed || 0, pose.chaosHand.count || 6);
  }
  if (pose.chaosBurstFx) {
    const cf = pose.chaosBurstFx;
    drawChaosFlames(fx, cx, hipY - 5, cf.r, cf.seed, cf.count, true);
    if (cf.ring) {
      drawSlashArc(fx, cx, hipY - 6, cf.ring, cf.ring * 0.76, 0, Math.PI * 2, 2.0, ZP.CHAOS_M, ZP.CHAOS_HI, 0.82);
    }
  }
  if (pose.parryFlash) {
    const px = cx + 8;
    const py = hipY - 8;
    const sz = pose.parryFlash;
    fx.hline(px - sz, px + sz, py, ZP.GOLD_HI, 0.95);
    fx.vline(px, py - sz, py + sz, ZP.GOLD_HI, 0.95);
    fx.line(px - sz * 0.65, py - sz * 0.65, px + sz * 0.65, py + sz * 0.65, ZP.CHAOS_HI, 0.5, 0.9);
    fx.line(px - sz * 0.65, py + sz * 0.65, px + sz * 0.65, py - sz * 0.65, ZP.CHAOS_HI, 0.5, 0.9);
    fx.ellipse(px, py, 2.5, 2.5, '#ffffff', 1);
  }
  if (pose.speedLines) {
    for (let i = 0; i < 4; i++) {
      const sy = hipY - 12 + i * 7;
      fx.hline(cx + 10, cx + 18 + (i % 2) * 5, sy, ZP.CHAOS_M, 0.65);
    }
  }

  // Composite luminous FX over the outlined sprite
  buf.blit(fx, 0, 0, 1);
  return buf.toCanvas();
}

// ============================================================================
// ALL 25 STANCE ANIMATION KEYFRAME GENERATORS
// Exact frame counts match PLAYER_STATE_META in src/constants.js!
// ============================================================================
function buildPoseForState(state, f) {
  switch (state) {
    case PLAYER_STATES.IDLE: {
      const bob = [0, 0, 1, 1][f % 4];
      const sway = [0, 1.5, 0, -1.5][f % 4];
      return {
        oy: bob,
        leanX: 1,
        scarfFlutter: f * 1.4,
        tail: { tx: -14, ty: -3 + sway * 0.6, cx: -8, cy: 5, sway },
        backLeg:  { hx: -2, hy: 1, kx: -4, ky: 7 - bob * 0.4, fx: -5, fy: 14 - bob },
        frontLeg: { hx: 2,  hy: 1, kx: 4,  ky: 7 - bob * 0.4, fx: 5,  fy: 14 - bob },
        backArm:  { ex: -5, ey: 4, hx: -4, hy: 8 },
        frontArm: { ex: 3,  ey: 5, hx: 6,  hy: 8 },
        katana:   { angle: 0.42, len: 21 },
        head: 'normal',
      };
    }

    case PLAYER_STATES.TAUNT: {
      // Ref 2 Jovial Doofus Badass big thumbs-up grin!
      const raise = [0, 1, 1, 0.8][f % 4];
      return {
        oy: f === 1 ? -1 : 0,
        leanX: -1,
        scarfFlutter: f * 1.8,
        tail: { tx: -15, ty: -6, cx: -9, cy: 3, sway: f % 2 ? 2 : -1 },
        backLeg:  { hx: -2, hy: 1, kx: -4, ky: 7, fx: -5, fy: 14 },
        frontLeg: { hx: 2,  hy: 1, kx: 5,  ky: 7, fx: 6,  fy: 14 },
        backArm:  { ex: -6, ey: 4, hx: -5, hy: 9 },
        frontArm: { ex: 5,  ey: 2 - raise * 2, hx: 9, hy: -3 * raise },
        thumbsUp: { sparks: f >= 1 && f <= 2 },
        head: 'happy',
      };
    }

    case PLAYER_STATES.RUN: {
      const stride = Math.sin((f / 6) * Math.PI * 2);
      const opp = Math.sin(((f + 3) / 6) * Math.PI * 2);
      const bob = Math.abs(Math.cos((f / 6) * Math.PI * 2)) * -1.8;
      return {
        oy: bob,
        leanX: 4,
        scarfFlutter: f * 1.2,
        scarfStretch: 7,
        tail: { tx: -19, ty: 0 + stride * 1.5, cx: -10, cy: 3, sway: 0 },
        backLeg:  { hx: -1, hy: 1, kx: opp * 6, ky: 7 - Math.max(0, opp) * 2, fx: opp * 8 - 1, fy: 14 - bob - Math.max(0, opp) * 3 },
        frontLeg: { hx: 1,  hy: 1, kx: stride * 6, ky: 7 - Math.max(0, stride) * 2, fx: stride * 8 + 1, fy: 14 - bob - Math.max(0, stride) * 3 },
        backArm:  { ex: -5 + stride * 4, ey: 4, hx: -7 + stride * 6, hy: 7 },
        frontArm: { ex: -2 + opp * 3, ey: 5, hx: -5 + opp * 3, hy: 8 },
        katana:   { angle: 2.75, len: 21 },
        head: 'fierce',
        headOx: 1,
      };
    }

    case PLAYER_STATES.CROUCH: {
      const bob = f % 2;
      return {
        oy: 8 + bob * 0.5,
        leanX: 3,
        scarfFlutter: f * 1.5,
        tail: { tx: -15, ty: 3, cx: -8, cy: 6 },
        backLeg:  { hx: -2, hy: 0, kx: -6, ky: 4, fx: -5, fy: 6 - bob * 0.5 },
        frontLeg: { hx: 2,  hy: 0, kx: 6,  ky: 3, fx: 4,  fy: 6 - bob * 0.5 },
        backArm:  { ex: -4, ey: 4, hx: -2, hy: 6 },
        frontArm: { ex: 5,  ey: 4, hx: 8,  hy: 6 },
        katana:   { angle: 0.12, len: 20 },
        head: 'fierce',
        headOy: 1,
      };
    }

    case PLAYER_STATES.SLIDE: {
      const ext = [0.7, 1.0, 0.9][f % 3];
      return {
        oy: 10,
        leanX: -6,
        scarfFlutter: f * 2.2,
        scarfStretch: 9,
        tail: { tx: -18, ty: 1, cx: -11, cy: 4 },
        backLeg:  { hx: -2, hy: 0, kx: -5, ky: 3, fx: -8, fy: 4 },
        frontLeg: { hx: 2,  hy: 0, kx: 8 * ext, ky: 2, fx: 14 * ext, fy: 3 },
        backArm:  { ex: -6, ey: 4, hx: -9, hy: 6 },
        frontArm: { ex: 3,  ey: 5, hx: 6,  hy: 6 },
        katana:   { angle: 2.9, len: 18 },
        speedLines: f >= 1,
        head: 'fierce',
      };
    }

    case PLAYER_STATES.JUMP: {
      const tuck = f === 0 ? 0 : 2;
      return {
        oy: -2,
        leanX: 2,
        scarfFlutter: f * 2,
        scarfStretch: 4,
        tail: { tx: -13, ty: 8, cx: -7, cy: 6 },
        backLeg:  { hx: -2, hy: 1, kx: -5, ky: 6 - tuck, fx: -6, fy: 12 - tuck },
        frontLeg: { hx: 2,  hy: 1, kx: 6,  ky: 5 - tuck, fx: 3,  fy: 10 - tuck },
        backArm:  { ex: -5, ey: 2, hx: -8, hy: 5 },
        frontArm: { ex: 4,  ey: 3, hx: 7,  hy: 1 },
        katana:   { angle: -0.6, len: 20 },
        head: 'normal',
      };
    }

    case PLAYER_STATES.DOUBLE_JUMP_WING: {
      // Ref 1 Radiant White Angel Wings bursting open & flapping!
      const spreads = [0.75, 1.15, 1.25, 1.0];
      const flaps   = [-0.45, -0.1, 0.55, 0.2];
      return {
        oy: [-1, -3, -2, -1][f % 4],
        leanX: 2,
        scarfFlutter: f * 2.1,
        scarfStretch: 5,
        wings: { spread: spreads[f % 4], flap: flaps[f % 4] },
        tail: { tx: -13, ty: 8, cx: -7, cy: 7 },
        backLeg:  { hx: -2, hy: 1, kx: -4, ky: 7, fx: -6, fy: 12 },
        frontLeg: { hx: 2,  hy: 1, kx: 5,  ky: 5, fx: 3,  fy: 10 },
        backArm:  { ex: -5, ey: 1, hx: -8, hy: 3 },
        frontArm: { ex: 5,  ey: 2, hx: 8,  hy: 0 },
        katana:   { angle: -0.45, len: 20 },
        head: 'happy',
      };
    }

    case PLAYER_STATES.WING_GLIDE: {
      // Ref 1 Graceful wide-spread Angel Wing glide!
      const glideFlap = [-0.15, 0.05, 0.18][f % 3];
      return {
        oy: [-1, 0, -1][f % 3],
        leanX: 3,
        scarfFlutter: f * 1.6,
        scarfStretch: 6,
        wings: { spread: 1.2, flap: glideFlap },
        tail: { tx: -15, ty: 5, cx: -8, cy: 5 },
        backLeg:  { hx: -2, hy: 1, kx: -4, ky: 8, fx: -6, fy: 14 },
        frontLeg: { hx: 2,  hy: 1, kx: 4,  ky: 7, fx: 2,  fy: 13 },
        backArm:  { ex: -5, ey: 3, hx: -8, hy: 5 },
        frontArm: { ex: 5,  ey: 4, hx: 8,  hy: 5 },
        katana:   { angle: 0.35, len: 20 },
        head: 'normal',
      };
    }

    case PLAYER_STATES.FALL: {
      return {
        oy: f % 2,
        leanX: 0,
        scarfFlutter: f * 2.4 + 1,
        scarfStretch: 5,
        tail: { tx: -12, ty: -8 + (f % 2) * 2, cx: -8, cy: -1 },
        backLeg:  { hx: -2, hy: 1, kx: -4, ky: 8, fx: -5, fy: 14 },
        frontLeg: { hx: 2,  hy: 1, kx: 5,  ky: 7, fx: 4,  fy: 13 },
        backArm:  { ex: -6, ey: 0, hx: -9, hy: -3 },
        frontArm: { ex: 5,  ey: 1, hx: 8,  hy: -2 },
        katana:   { angle: 0.65, len: 20 },
        head: 'fierce',
      };
    }

    case PLAYER_STATES.BACKDASH: {
      return {
        oy: 1,
        leanX: -5,
        scarfFlutter: f * 2,
        scarfStretch: -4,
        tail: { tx: -11, ty: 5, cx: -6, cy: 5 },
        backLeg:  { hx: -2, hy: 1, kx: -7, ky: 7, fx: -9, fy: 13 },
        frontLeg: { hx: 2,  hy: 1, kx: 5,  ky: 7, fx: 7,  fy: 13 },
        backArm:  { ex: -6, ey: 3, hx: -9, hy: 5 },
        frontArm: { ex: 5,  ey: 4, hx: 9,  hy: 3 },
        katana:   { angle: 0.15, len: 20 },
        speedLines: true,
        head: 'fierce',
      };
    }

    case PLAYER_STATES.ATTACK_1: {
      // 4f Fast horizontal katana slash + bright silver-cyan crescent smear!
      const idx = f % 4;
      const configs = [
        // f0: coiled draw back
        { leanX: -2, fa: { ex: -4, ey: 3, hx: -7, hy: 2 }, kat: { angle: -2.4, len: 22 } },
        // f1: blazing horizontal cleave!
        {
          leanX: 5, fa: { ex: 6, ey: 3, hx: 11, hy: 2 }, kat: { angle: -0.08, len: 24 },
          slashArc: { ox: 9, oy: -6, rx: 24, ry: 12, a0: -1.1, a1: 0.85, w: 3.4, outer: ZP.CHAOS_M, core: ZP.WHITE_HI },
        },
        // f2: full follow-through + trailing smear
        {
          leanX: 4, fa: { ex: 6, ey: 4, hx: 10, hy: 5 }, kat: { angle: 0.25, len: 23 },
          slashArc: { ox: 9, oy: -5, rx: 23, ry: 10, a0: -0.5, a1: 0.95, w: 2.0, outer: ZP.CHAOS_D, core: ZP.CHAOS_HI, alpha: 0.65 },
        },
        // f3: crisp recovery
        { leanX: 2, fa: { ex: 4, ey: 5, hx: 7, hy: 7 }, kat: { angle: 0.4, len: 21 } },
      ];
      const c = configs[idx];
      return {
        leanX: c.leanX,
        scarfFlutter: f * 1.9,
        scarfStretch: 5,
        tail: { tx: -16, ty: -2, cx: -9, cy: 4 },
        backLeg:  { hx: -2, hy: 1, kx: -6, ky: 8, fx: -8, fy: 14 },
        frontLeg: { hx: 2,  hy: 1, kx: 6,  ky: 7, fx: 8,  fy: 14 },
        backArm:  { ex: -5, ey: 4, hx: -7, hy: 7 },
        frontArm: c.fa,
        katana:   c.kat,
        slashArc: c.slashArc,
        head: 'fierce',
      };
    }

    case PLAYER_STATES.ATTACK_2: {
      // 4f Reverse dual-blade wakizashi + katana cross-slash!
      const idx = f % 4;
      const configs = [
        { leanX: 1, fa: { ex: 4, ey: 6, hx: 7, hy: 9 }, ba: { ex: -4, ey: 6, hx: -6, hy: 8 }, kat: { angle: 1.0, len: 22 }, off: { angle: 2.1, len: 16 } },
        {
          leanX: 6, fa: { ex: 6, ey: 0, hx: 10, hy: -4 }, ba: { ex: 5, ey: 4, hx: 9, hy: 6 }, kat: { angle: -0.65, len: 23 }, off: { angle: 0.35, len: 17 },
          slashArc:  { ox: 10, oy: -8, rx: 23, ry: 15, a0: -1.35, a1: 0.45, w: 3.2, outer: ZP.CHAOS_M, core: ZP.WHITE_HI },
          slashArc2: { ox: 8,  oy: -4, rx: 19, ry: 12, a0: -0.4,  a1: 1.2,  w: 2.4, outer: ZP.EYE_PURP, core: ZP.CHAOS_HI },
        },
        {
          leanX: 5, fa: { ex: 5, ey: -1, hx: 9, hy: -5 }, ba: { ex: 4, ey: 5, hx: 8, hy: 7 }, kat: { angle: -0.9, len: 22 }, off: { angle: 0.5, len: 16 },
          slashArc:  { ox: 10, oy: -8, rx: 22, ry: 14, a0: -1.4, a1: -0.1, w: 1.8, outer: ZP.CHAOS_D, core: ZP.CHAOS_HI, alpha: 0.6 },
        },
        { leanX: 2, fa: { ex: 4, ey: 4, hx: 7, hy: 6 }, ba: { ex: -2, ey: 5, hx: 0, hy: 8 }, kat: { angle: -0.2, len: 21 }, off: { angle: 1.2, len: 15 } },
      ];
      const c = configs[idx];
      return {
        leanX: c.leanX,
        scarfFlutter: f * 2.1,
        scarfStretch: 6,
        offhandDrawn: true,
        tail: { tx: -16, ty: -4, cx: -9, cy: 3 },
        backLeg:  { hx: -2, hy: 1, kx: -6, ky: 8, fx: -8, fy: 14 },
        frontLeg: { hx: 2,  hy: 1, kx: 7,  ky: 7, fx: 9,  fy: 14 },
        backArm:  c.ba,
        frontArm: c.fa,
        katana:   c.kat,
        offhandKatana: c.off,
        slashArc: c.slashArc,
        slashArc2: c.slashArc2,
        head: 'fierce',
      };
    }

    case PLAYER_STATES.ATTACK_3: {
      // 5f Heavy spinning Chaos-flame overhead cleave!
      const idx = f % 5;
      const configs = [
        // f0: wind up katana high behind head engulfed in Chaos flames!
        { oy: -1, leanX: -3, fa: { ex: 0, ey: -5, hx: -4, hy: -10 }, kat: { angle: -2.2, len: 24, chaos: true }, chaosHand: { r: 6, seed: 1, count: 6 } },
        // f1: apex overhead charge!
        { oy: -2, leanX: 1,  fa: { ex: 3, ey: -6, hx: 5,  hy: -11 }, kat: { angle: -1.35, len: 25, chaos: true }, chaosHand: { r: 7, seed: 2, count: 7 } },
        // f2: MASSIVE overhead Chaos-flame cleave slam!
        {
          oy: 1, leanX: 7, fa: { ex: 7, ey: 3, hx: 12, hy: 6 }, kat: { angle: 0.25, len: 26, chaos: true },
          slashArc:  { ox: 8, oy: -8, rx: 26, ry: 22, a0: -1.9, a1: 0.72, w: 4.4, outer: ZP.CHAOS_D, core: ZP.CHAOS_HI },
          slashArc2: { ox: 9, oy: -7, rx: 22, ry: 18, a0: -1.6, a1: 0.65, w: 2.6, outer: ZP.CHAOS_M, core: ZP.WHITE_HI },
          chaosHand: { back: true, r: 6, seed: 3, count: 6 },
        },
        // f3: blazing ground impact follow-through
        {
          oy: 2, leanX: 6, fa: { ex: 6, ey: 5, hx: 11, hy: 8 }, kat: { angle: 0.42, len: 25, chaos: true },
          slashArc: { ox: 10, oy: -4, rx: 25, ry: 16, a0: -0.6, a1: 0.75, w: 2.4, outer: ZP.CHAOS_M, core: ZP.CHAOS_HI, alpha: 0.68 },
        },
        // f4: dramatic recovery
        { oy: 1, leanX: 3, fa: { ex: 4, ey: 5, hx: 8, hy: 7 }, kat: { angle: 0.35, len: 22, chaos: false } },
      ];
      const c = configs[idx];
      return {
        oy: c.oy,
        leanX: c.leanX,
        scarfFlutter: f * 2.5,
        scarfStretch: 8,
        tail: { tx: -17, ty: -3, cx: -10, cy: 4 },
        backLeg:  { hx: -2, hy: 1, kx: -7, ky: 8, fx: -9, fy: 14 - (c.oy || 0) },
        frontLeg: { hx: 2,  hy: 1, kx: 7,  ky: 7, fx: 10, fy: 14 - (c.oy || 0) },
        backArm:  { ex: -5, ey: 3, hx: -8, hy: 6 },
        frontArm: c.fa,
        katana:   c.kat,
        slashArc: c.slashArc,
        slashArc2: c.slashArc2,
        chaosHand: c.chaosHand,
        head: 'fierce',
      };
    }

    case PLAYER_STATES.ATTACK_CROUCH: {
      const idx = f % 4;
      const slashing = idx === 1 || idx === 2;
      return {
        oy: 8,
        leanX: slashing ? 6 : 2,
        scarfFlutter: f * 2,
        scarfStretch: 5,
        tail: { tx: -16, ty: 2, cx: -9, cy: 5 },
        backLeg:  { hx: -2, hy: 0, kx: -6, ky: 4, fx: -6, fy: 6 },
        frontLeg: { hx: 2,  hy: 0, kx: 7,  ky: 3, fx: 5,  fy: 6 },
        backArm:  { ex: -4, ey: 4, hx: -6, hy: 6 },
        frontArm: idx === 0 ? { ex: -2, ey: 4, hx: -5, hy: 5 } : { ex: 7, ey: 4, hx: 12, hy: 5 },
        katana:   { angle: idx === 0 ? -2.6 : 0.04, len: 23 },
        slashArc: slashing
          ? { ox: 10, oy: 1, rx: 24, ry: 7, a0: -0.65, a1: 0.45, w: idx === 1 ? 3.2 : 1.8, outer: ZP.CHAOS_M, core: ZP.WHITE_HI, alpha: idx === 1 ? 0.9 : 0.6 }
          : null,
        head: 'fierce',
      };
    }

    case PLAYER_STATES.ATTACK_AIR: {
      const idx = f % 4;
      const configs = [
        { fa: { ex: -2, ey: -3, hx: -5, hy: -6 }, kat: { angle: -2.2, len: 22 } },
        {
          fa: { ex: 6, ey: 2, hx: 11, hy: 3 }, kat: { angle: 0.1, len: 24 },
          slashArc: { ox: 8, oy: -6, rx: 24, ry: 18, a0: -1.75, a1: 1.05, w: 3.4, outer: ZP.CHAOS_M, core: ZP.WHITE_HI },
        },
        {
          fa: { ex: 5, ey: 5, hx: 9, hy: 8 }, kat: { angle: 0.7, len: 23 },
          slashArc: { ox: 8, oy: -4, rx: 23, ry: 16, a0: -0.5, a1: 1.25, w: 2.0, outer: ZP.CHAOS_D, core: ZP.CHAOS_HI, alpha: 0.65 },
        },
        { fa: { ex: 4, ey: 4, hx: 7, hy: 6 }, kat: { angle: 0.4, len: 21 } },
      ];
      const c = configs[idx];
      return {
        oy: -1,
        leanX: 3,
        scarfFlutter: f * 2.3,
        scarfStretch: 6,
        tail: { tx: -14, ty: -4, cx: -8, cy: 2 },
        backLeg:  { hx: -2, hy: 1, kx: -5, ky: 6, fx: -7, fy: 11 },
        frontLeg: { hx: 2,  hy: 1, kx: 6,  ky: 4, fx: 3,  fy: 9 },
        backArm:  { ex: -5, ey: 2, hx: -8, hy: 4 },
        frontArm: c.fa,
        katana:   c.kat,
        slashArc: c.slashArc,
        head: 'fierce',
      };
    }

    case PLAYER_STATES.ATTACK_PLUNGE: {
      // Downward katana dive thrust!
      return {
        oy: -6,
        leanX: 2,
        scarfFlutter: f * 2.5,
        scarfStretch: 7,
        tail: { tx: -10, ty: -12, cx: -6, cy: -5 },
        backLeg:  { hx: -2, hy: 1, kx: -5, ky: 4, fx: -4, fy: 9 },
        frontLeg: { hx: 2,  hy: 1, kx: 5,  ky: 4, fx: 4,  fy: 9 },
        backArm:  { ex: -4, ey: 3, hx: -2, hy: 8 },
        frontArm: { ex: 3,  ey: 4, hx: 1,  hy: 9 },
        katana:   { angle: Math.PI / 2, len: 21, chaos: true },
        slashArc: { ox: 1, oy: 11, rx: 7, ry: 12, a0: 0.4, a1: 2.75, w: 2.2 + (f % 2) * 0.6, outer: ZP.CHAOS_M, core: ZP.WHITE_HI, alpha: 0.85 },
        head: 'fierce',
      };
    }

    case PLAYER_STATES.SUBWEAPON: {
      // Casting pose with crackling Chaos Energy hand (Ref 3!)
      const idx = f % 3;
      return {
        leanX: idx === 0 ? -1 : 4,
        scarfFlutter: f * 2.2,
        scarfStretch: 6,
        tail: { tx: -15, ty: -3, cx: -9, cy: 4 },
        backLeg:  { hx: -2, hy: 1, kx: -5, ky: 8, fx: -7, fy: 14 },
        frontLeg: { hx: 2,  hy: 1, kx: 6,  ky: 7, fx: 8,  fy: 14 },
        backArm:  { ex: -4, ey: 5, hx: -6, hy: 8 },
        frontArm: idx === 0 ? { ex: -2, ey: 2, hx: -4, hy: 0 } : { ex: 6, ey: 1, hx: 11, hy: 0 },
        chaosHand: { r: idx === 1 ? 7 : 5, seed: f + 1, count: 6 },
        head: 'fierce',
      };
    }

    case PLAYER_STATES.CHAOS_BURST: {
      // 5f Glowing crimson eyes + roaring blue Chaos Flame eruption (Ref 3!)
      const idx = f % 5;
      const erupt = idx >= 2;
      return {
        oy: idx < 2 ? 3 : -1,
        leanX: erupt ? 2 : -1,
        scarfFlutter: f * 2.8,
        scarfStretch: 9,
        offhandDrawn: true,
        tail: { tx: -17, ty: -6, cx: -10, cy: 2 },
        backLeg:  { hx: -2, hy: 1, kx: -6, ky: 7, fx: -8, fy: 14 - (idx < 2 ? 3 : -1) },
        frontLeg: { hx: 2,  hy: 1, kx: 6,  ky: 7, fx: 8,  fy: 14 - (idx < 2 ? 3 : -1) },
        backArm:  erupt ? { ex: -7, ey: 0, hx: -12, hy: -4 } : { ex: -3, ey: 4, hx: 1, hy: 5 },
        frontArm: erupt ? { ex: 7,  ey: 0, hx: 12,  hy: -3 } : { ex: 3,  ey: 4, hx: 0, hy: 5 },
        katana:   { angle: erupt ? -0.35 : -1.4, len: 23, chaos: true },
        offhandKatana: { angle: erupt ? -2.75 : -1.8, len: 16, chaos: true },
        chaosBurstFx: {
          r: erupt ? 14 + (idx - 2) * 3 : 8,
          seed: idx * 2,
          count: erupt ? 12 : 7,
          ring: idx === 2 ? 22 : (idx === 3 ? 27 : 0),
        },
        head: 'fierce',
      };
    }

    case PLAYER_STATES.GUARD: {
      // True crossed X dual-katana defensive stance!
      return {
        oy: 1 + (f % 2) * 0.5,
        leanX: 1,
        scarfFlutter: f * 1.4,
        offhandDrawn: true,
        tail: { tx: -14, ty: 0, cx: -8, cy: 5 },
        backLeg:  { hx: -2, hy: 1, kx: -5, ky: 7, fx: -7, fy: 13 },
        frontLeg: { hx: 2,  hy: 1, kx: 5,  ky: 7, fx: 7,  fy: 13 },
        backArm:  { ex: 3,  ey: 1, hx: 6,  hy: -2 },
        frontArm: { ex: 3,  ey: 6, hx: 6,  hy: 8 },
        katana:        { angle: -0.92, len: 22 },
        offhandKatana: { angle: 0.92,  len: 17 },
        head: 'fierce',
      };
    }

    case PLAYER_STATES.PARRY_COUNTER: {
      // Dazzling golden-cyan counter flash off crossed X-blades -> explosive thrust!
      const idx = f % 4;
      return {
        oy: 0,
        leanX: idx >= 2 ? 6 : 2,
        scarfFlutter: f * 2.5,
        scarfStretch: 8,
        offhandDrawn: true,
        tail: { tx: -16, ty: -4, cx: -9, cy: 3 },
        backLeg:  { hx: -2, hy: 1, kx: -6, ky: 8, fx: -8, fy: 14 },
        frontLeg: { hx: 2,  hy: 1, kx: 7,  ky: 7, fx: 9,  fy: 14 },
        backArm:  idx >= 2 ? { ex: -5, ey: 3, hx: -9, hy: 4 } : { ex: 3, ey: 1, hx: 6, hy: -2 },
        frontArm: idx >= 2 ? { ex: 7,  ey: 2, hx: 12, hy: 2 } : { ex: 3, ey: 6, hx: 6, hy: 8 },
        katana:        { angle: idx >= 2 ? 0.0 : -0.92, len: 24, chaos: idx >= 1 },
        offhandKatana: { angle: idx >= 2 ? 2.6 : 0.92,  len: 17 },
        parryFlash: idx === 0 ? 11 : (idx === 1 ? 15 : 0),
        slashArc: idx === 2
          ? { ox: 12, oy: -6, rx: 24, ry: 11, a0: -0.95, a1: 0.95, w: 3.6, outer: ZP.GOLD, core: ZP.WHITE_HI }
          : null,
        head: 'fierce',
      };
    }

    case PLAYER_STATES.CLIMB_STAIRS: {
      // Classic Castlevania 4f diagonal stair stride!
      const step = f % 4;
      const liftA = step === 1 ? -4 : (step === 2 ? -2 : 0);
      const liftB = step === 3 ? -4 : (step === 0 ? -2 : 0);
      return {
        oy: step % 2 === 1 ? -1 : 0,
        leanX: 3,
        scarfFlutter: f * 1.4,
        scarfStretch: 3,
        tail: { tx: -14, ty: 4, cx: -8, cy: 6 },
        backLeg:  { hx: -2, hy: 1, kx: -3, ky: 7 + liftB * 0.5, fx: -5, fy: 14 + liftB },
        frontLeg: { hx: 2,  hy: 1, kx: 5,  ky: 6 + liftA * 0.5, fx: 5,  fy: 12 + liftA },
        backArm:  { ex: -4, ey: 4, hx: -5, hy: 8 },
        frontArm: { ex: 4,  ey: 4, hx: 6,  hy: 7 },
        katana:   { angle: 0.55, len: 20 },
        head: 'normal',
      };
    }

    case PLAYER_STATES.HURT: {
      return {
        oy: -1,
        leanX: -5,
        scarfFlutter: f * 3,
        scarfStretch: -3,
        tail: { tx: -12, ty: 7, cx: -6, cy: 7 },
        backLeg:  { hx: -2, hy: 1, kx: -4, ky: 8, fx: -2, fy: 13 },
        frontLeg: { hx: 2,  hy: 1, kx: 5,  ky: 6, fx: 6,  fy: 12 },
        backArm:  { ex: -6, ey: -1, hx: -10, hy: -4 },
        frontArm: { ex: 5,  ey: 0,  hx: 9,   hy: -3 },
        head: 'hurt',
        headOx: -1,
      };
    }

    case PLAYER_STATES.RAMEN_HEAL: {
      // Ref 3 Adorable Steaming Ramen Bowl Heal!
      const slurp = f % 2;
      return {
        oy: slurp ? 0 : 1,
        leanX: 1,
        scarfFlutter: f * 1.2,
        tail: { tx: -15, ty: -4 + slurp * 2, cx: -9, cy: 3, sway: slurp ? 2 : -2 },
        backLeg:  { hx: -2, hy: 1, kx: -4, ky: 7, fx: -5, fy: 14 - (slurp ? 0 : 1) },
        frontLeg: { hx: 2,  hy: 1, kx: 4,  ky: 7, fx: 5,  fy: 14 - (slurp ? 0 : 1) },
        backArm:  { ex: 2,  ey: 4, hx: 6,  hy: 2 },
        frontArm: { ex: 4,  ey: 5, hx: 8,  hy: 3 },
        ramenBowl: { frame: f },
        head: 'ramen',
      };
    }

    case PLAYER_STATES.DEAD: {
      const idx = Math.min(3, f);
      if (idx === 0) {
        return {
          oy: 4, leanX: -3, head: 'hurt',
          tail: { tx: -14, ty: 5, cx: -8, cy: 6 },
          backLeg:  { hx: -2, hy: 1, kx: -5, ky: 6, fx: -6, fy: 10 },
          frontLeg: { hx: 2,  hy: 1, kx: 5,  ky: 6, fx: 4,  fy: 10 },
          backArm:  { ex: -5, ey: 4, hx: -7, hy: 8 },
          frontArm: { ex: 4,  ey: 5, hx: 6,  hy: 9 },
        };
      }
      if (idx === 1) {
        return {
          oy: 9, leanX: -5, head: 'hurt', hideScabbard: true,
          tail: { tx: -15, ty: 4, cx: -9, cy: 5 },
          backLeg:  { hx: -2, hy: 0, kx: -6, ky: 3, fx: -8, fy: 5 },
          frontLeg: { hx: 2,  hy: 0, kx: 5,  ky: 3, fx: 4,  fy: 5 },
          backArm:  { ex: -6, ey: 4, hx: -8, hy: 7 },
          frontArm: { ex: 4,  ey: 5, hx: 7,  hy: 7 },
          droppedKatana: true,
        };
      }
      // idx 2 & 3: collapsed on floor with katana resting beside
      return {
        oy: 12, leanX: -8, neckX: -2, neckY: 2, head: 'hurt', hideScabbard: true,
        tail: { tx: -17, ty: 2, cx: -11, cy: 2 },
        backLeg:  { hx: -2, hy: 0, kx: -8, ky: 1, fx: -13, fy: 2 },
        frontLeg: { hx: 1,  hy: 0, kx: 6,  ky: 1, fx: 10,  fy: 2 },
        backArm:  { ex: -4, ey: 3, hx: -8, hy: 4 },
        frontArm: { ex: 4,  ey: 3, hx: 8,  hy: 4 },
        droppedKatana: true,
      };
    }

    default:
      return buildPoseForState(PLAYER_STATES.IDLE, 0);
  }
}

// ============================================================================
// ZERDA SPRITE CACHE (Lazy per-outfit baking + Flash silhouettes)
// ============================================================================
const _zerdaCache = {
  [OUTFITS.RONIN]: new Map(),
  [OUTFITS.HOODIE]: new Map(),
};
const _zerdaFlashCache = {
  [OUTFITS.RONIN]: new Map(),
  [OUTFITS.HOODIE]: new Map(),
};

function getZerdaStateFrames(outfit, state) {
  const safeOutfit = outfit === OUTFITS.HOODIE ? OUTFITS.HOODIE : OUTFITS.RONIN;
  const safeState = PLAYER_STATE_META[state] ? state : PLAYER_STATES.IDLE;
  let frames = _zerdaCache[safeOutfit].get(safeState);
  if (frames) return frames;

  const count = PLAYER_STATE_META[safeState].frames;
  frames = [];
  for (let f = 0; f < count; f++) {
    if (safeState === PLAYER_STATES.WATER_FORM) {
      frames.push(bakeWaterFormFrame(f));
    } else {
      const pose = buildPoseForState(safeState, f);
      frames.push(renderZerdaPose(pose, safeOutfit));
    }
  }
  _zerdaCache[safeOutfit].set(safeState, frames);
  return frames;
}

function getZerdaFlashFrame(outfit, state, frameIdx) {
  const safeOutfit = outfit === OUTFITS.HOODIE ? OUTFITS.HOODIE : OUTFITS.RONIN;
  const safeState = PLAYER_STATE_META[state] ? state : PLAYER_STATES.IDLE;
  let flashFrames = _zerdaFlashCache[safeOutfit].get(safeState);
  if (!flashFrames) {
    const baseFrames = getZerdaStateFrames(safeOutfit, safeState);
    flashFrames = baseFrames.map((c) => createTintCanvas(c, '#ffffff', 1));
    _zerdaFlashCache[safeOutfit].set(safeState, flashFrames);
  }
  return flashFrames[frameIdx % flashFrames.length];
}

// ============================================================================
// PICKUP SPRITES (All 11 PICKUP_TYPES — Center Anchor!)
// ============================================================================
const _itemCache = new Map();

function bakeItemFrames(type) {
  const frames = [];
  switch (type) {
    case PICKUP_TYPES.HEART_SMALL: {
      const pal = { k: '#180614', r: '#d81e48', R: '#ff4870', h: '#ffd8e4', d: '#800c28' };
      const g = [
        '..kk..kk..',
        '.kRRkkRRk.',
        'kRhRRRRRRk',
        'kRRRRRRrdk',
        'kRRRRrrddk',
        '.kRRrrddk.',
        '..krrddk..',
        '...krdk...',
        '....kk....',
      ];
      const b = new PixelBuffer(10, 10);
      b.grid(0, 0, g, pal);
      frames.push(b.toCanvas());
      break;
    }

    case PICKUP_TYPES.HEART_BIG: {
      const pal = { k: '#16061a', r: '#e01850', R: '#ff4080', h: '#ffffff', d: '#8a0a32', g: '#ffd848' };
      const g = [
        '..kkk....kkk..',
        '.kRRRkkkkRRRk.',
        'kRhhRRRRRRRRRk',
        'kRhRRRRRRRRrrk',
        'kRRRRRRRRrrddk',
        'kRRRRRRrrrrddk',
        '.kRRRRrrrdddk.',
        '..kRRrrrdddk..',
        '...kRrrdddk...',
        '....krrddk....',
        '.....krdk.....',
        '......kk......',
      ];
      const b = new PixelBuffer(14, 14);
      b.grid(0, 1, g, pal);
      frames.push(b.toCanvas());
      break;
    }

    case PICKUP_TYPES.GOLD_COIN: {
      // 4-frame spinning gleaming gold coin!
      const widths = [4, 3, 1.5, 3];
      for (let i = 0; i < 4; i++) {
        const b = new PixelBuffer(12, 12);
        b.shadedEllipse(6, 6, widths[i], 4.5, ZP.GOLD, ZP.GOLD_HI, ZP.GOLD_SH);
        if (widths[i] >= 3) {
          b.vline(6, 3, 9, ZP.GOLD_HI);
          b.px(5, 4, ZP.WHITE_HI);
        }
        b.outline('#1c1006', 140);
        frames.push(b.toCanvas());
      }
      break;
    }

    case PICKUP_TYPES.RUBY: {
      const pal = { k: '#1c0410', r: '#e01038', R: '#ff4868', h: '#ffffff', d: '#800820' };
      const g = [
        '....kkkk....',
        '...kRhRRk...',
        '..kRhhRRrk..',
        '.kRhRRRRrrk.',
        'kRRRRRRRRddk',
        'kRRRRrrddddk',
        '.kRRrrddddk.',
        '..krrddddk..',
        '...krdddk...',
        '....kddk....',
        '.....kk.....',
      ];
      const b = new PixelBuffer(12, 12);
      b.grid(0, 0, g, pal);
      frames.push(b.toCanvas());
      break;
    }

    case PICKUP_TYPES.WALL_RAMEN: {
      // Iconic Castlevania Wall-Meat Replacement: STEAMING RAMEN BOWL! (2 animated steam frames!)
      const pal = {
        k: '#12081a',
        W: '#f8faff',
        w: '#b8c4dc',
        r: '#d82032',
        R: '#ff4858',
        y: '#ffd838',
        Y: '#fff4a0',
        o: '#c87c24',
        g: '#38c860',
        p: '#ff88b0',
        c: '#9a6838',
        s: '#ffffff',
      };
      for (let f = 0; f < 2; f++) {
        const b = new PixelBuffer(20, 18);
        const rows = [
          '....................',
          '..........cc........',
          '.........cc.........',
          '......kkcckkkk......',
          '....kkggYYYYggkk....',
          '...kgyyyYppYyyygk...',
          '..kWooooYYYYooooWk..',
          '..kWWWWWWWWWWWWWWk..',
          '..kWRrWRrWRrWRrWRk..',
          '..kWWWWWWWWWWWWWWk..',
          '...kWWwwwwwwwwWWk...',
          '....kwwwwwwwwwwk....',
          '.....kwwwwwwwwk.....',
          '......kwwWWwwk......',
          '......kkkkkkkk......',
        ];
        b.grid(0, 3, rows, pal);
        // Animated rising white steam wisps!
        b.px(5, 3 - f, '#ffffff', 0.85);
        b.px(6, 1 + f, '#ffffff', 0.55);
        b.px(14, 2 + f, '#ffffff', 0.85);
        b.px(13, 0 + (1 - f), '#ffffff', 0.55);
        frames.push(b.toCanvas());
      }
      break;
    }

    case PICKUP_TYPES.CHAOS_CRYSTAL: {
      for (let f = 0; f < 2; f++) {
        const b = new PixelBuffer(16, 18);
        b.poly([[8, 2], [13, 8], [8, 16], [3, 8]], ZP.CHAOS_D);
        b.poly([[8, 2], [12, 8], [8, 14], [6, 8]], ZP.CHAOS_M);
        b.poly([[8, 3], [9, 8], [8, 11], [5, 8]], ZP.CHAOS_HI);
        b.px(7, 6, '#ffffff');
        b.outline('#081038', 140);
        if (f === 1) {
          b.px(2, 4, ZP.CHAOS_HI, 0.9);
          b.px(14, 12, ZP.CHAOS_HI, 0.9);
        } else {
          b.px(13, 3, ZP.CHAOS_HI, 0.9);
          b.px(2, 13, ZP.CHAOS_HI, 0.9);
        }
        frames.push(b.toCanvas());
      }
      break;
    }

    case PICKUP_TYPES.SUB_CHAOS_WAVE:
    case PICKUP_TYPES.SUB_SPIRIT_CROSS:
    case PICKUP_TYPES.SUB_AQUA_VIAL:
    case PICKUP_TYPES.SUB_SPIRIT_AXE: {
      const b = new PixelBuffer(16, 16);
      // Ornate gothic subweapon frame badge
      b.rect(1, 1, 14, 14, '#140c24');
      b.hline(1, 14, 1, '#b88430');
      b.hline(1, 14, 14, '#7a4e18');
      b.vline(1, 1, 14, '#b88430');
      b.vline(14, 1, 14, '#7a4e18');
      b.px(1, 1, '#fff09c');
      b.px(14, 1, '#fff09c');

      if (type === PICKUP_TYPES.SUB_CHAOS_WAVE) {
        drawSlashArc(b, 6, 8, 5.5, 5.5, -1.2, 1.2, 1.8, ZP.CHAOS_M, ZP.WHITE_HI, 1);
      } else if (type === PICKUP_TYPES.SUB_SPIRIT_CROSS) {
        b.rect(7, 3, 2, 10, '#38bdf8');
        b.rect(3, 7, 10, 2, '#38bdf8');
        b.vline(7, 4, 11, '#e0f8ff');
        b.hline(4, 11, 7, '#e0f8ff');
      } else if (type === PICKUP_TYPES.SUB_AQUA_VIAL) {
        b.rect(7, 3, 2, 2, '#c49058'); // cork
        b.shadedEllipse(8, 10, 3.8, 3.8, '#00c8ff', '#b8ffff', '#0058b8');
        b.px(6, 9, '#ffffff');
      } else if (type === PICKUP_TYPES.SUB_SPIRIT_AXE) {
        b.line(4, 12, 11, 4, '#c49058', 0.6);
        b.poly([[8, 3], [13, 5], [12, 10], [8, 8]], '#e8f4ff');
        b.line(13, 5, 12, 10, '#fb7185');
      }
      frames.push(b.toCanvas());
      break;
    }

    case PICKUP_TYPES.STAGE_ORB: {
      // Radiant Castlevania Stage Clear Orb (4 pulsing frames!)
      for (let f = 0; f < 4; f++) {
        const b = new PixelBuffer(24, 24);
        const pulse = [0, 1, 2, 1][f];
        b.ellipse(12, 12, 9 + pulse * 0.6, 9 + pulse * 0.6, '#ff2050', 0.25);
        b.shadedEllipse(12, 12, 7, 7, '#e11d48', '#ff88a8', '#700820');
        b.shadedEllipse(11, 11, 4.5, 4.5, '#00d4ff', '#ffffff', '#2818e8', 0.65);
        b.ellipse(9, 9, 2, 1.5, '#ffffff', 0.95);
        b.outline('#200614', 180);
        // Orbiting gold sparkles
        const ang = (f / 4) * Math.PI * 2;
        b.px(12 + Math.cos(ang) * 10, 12 + Math.sin(ang) * 10, '#fff090', 1);
        b.px(12 - Math.cos(ang) * 10, 12 - Math.sin(ang) * 10, '#00f0ff', 1);
        frames.push(b.toCanvas());
      }
      break;
    }

    default: {
      const b = new PixelBuffer(12, 12);
      b.shadedEllipse(6, 6, 4, 4, '#fbbf24', '#ffffff', '#92400e');
      b.outline('#180a04', 140);
      frames.push(b.toCanvas());
      break;
    }
  }
  return frames;
}

// ============================================================================
// PROJECTILE SPRITES (All 19 PROJECTILE_TYPES — Center Anchor!)
// ============================================================================
const _projCache = new Map();

function bakeProjectileFrames(type) {
  const frames = [];
  switch (type) {
    case PROJECTILE_TYPES.CHAOS_WAVE: {
      for (let f = 0; f < 2; f++) {
        const b = new PixelBuffer(24, 28);
        drawSlashArc(b, 8, 14, 12, 12, -1.25, 1.25, 3.2 + f * 0.5, ZP.CHAOS_D, ZP.CHAOS_M, 0.9);
        drawSlashArc(b, 10, 14, 11, 11, -1.1, 1.1, 1.8, ZP.CHAOS_HI, ZP.WHITE_HI, 1);
        frames.push(b.toCanvas());
      }
      break;
    }

    case PROJECTILE_TYPES.SPIRIT_CROSS: {
      // 4-frame spinning Castlevania boomerang cross!
      for (let f = 0; f < 4; f++) {
        const b = new PixelBuffer(20, 20);
        const ang = (f / 4) * (Math.PI / 2);
        for (let arm = 0; arm < 4; arm++) {
          const a = ang + arm * (Math.PI / 2);
          const x1 = 10 + Math.cos(a) * 8;
          const y1 = 10 + Math.sin(a) * 8;
          b.capsule(10, 10, x1, y1, 1.5, '#38bdf8', '#e0f8ff', '#0284c7');
        }
        b.ellipse(10, 10, 2.2, 2.2, '#ffffff');
        b.outline('#0c1838', 150);
        frames.push(b.toCanvas());
      }
      break;
    }

    case PROJECTILE_TYPES.AQUA_VIAL: {
      for (let f = 0; f < 4; f++) {
        const b = new PixelBuffer(14, 14);
        const ang = (f / 4) * Math.PI * 2;
        const cx = 7, cy = 7;
        b.shadedEllipse(cx, cy, 4, 4, '#00c8ff', '#b8ffff', '#0058b8');
        b.capsule(cx + Math.cos(ang) * 3, cy + Math.sin(ang) * 3, cx + Math.cos(ang) * 5.5, cy + Math.sin(ang) * 5.5, 1.1, '#c49058', '#e2b47c', '#784c24');
        b.px(cx - 1, cy - 1, '#ffffff');
        b.outline('#062040', 140);
        frames.push(b.toCanvas());
      }
      break;
    }

    case PROJECTILE_TYPES.AQUA_FLAME: {
      // 4-frame dancing blue-cyan holy-water flame pillar!
      for (let f = 0; f < 4; f++) {
        const b = new PixelBuffer(18, 26);
        const sway = Math.sin((f / 4) * Math.PI * 2) * 2.2;
        const h = 18 + (f % 2) * 3;
        b.curve(9, 23, 9 + sway, 23 - h * 0.5, 9 - sway * 0.6, 23 - h, '#0068e8', 5.5, 1.0, 0.85);
        b.curve(9, 23, 9 + sway * 0.7, 23 - h * 0.45, 9 - sway * 0.3, 23 - h * 0.85, '#00e8ff', 3.6, 0.6, 0.95);
        b.curve(9, 23, 9 + sway * 0.4, 23 - h * 0.35, 9, 23 - h * 0.6, '#ffffff', 2.0, 0.4, 1);
        b.px(4 + (f * 3) % 10, 6 - (f % 3), '#b8ffff', 0.9);
        frames.push(b.toCanvas());
      }
      break;
    }

    case PROJECTILE_TYPES.SPIRIT_AXE: {
      // 4-frame spinning bold crescent Castlevania crimson-silver battle axe!
      for (let f = 0; f < 4; f++) {
        const b = new PixelBuffer(22, 22);
        const ang = (f / 4) * Math.PI * 2;
        const dx = Math.cos(ang), dy = Math.sin(ang);
        const nx = -dy, ny = dx;
        b.capsule(11 - dx * 7, 11 - dy * 7, 11 + dx * 6, 11 + dy * 6, 1.0, '#c49058', '#e2b47c', '#784c24');
        b.poly([
          [11 + dx * 1, 11 + dy * 1],
          [11 + dx * 7 + nx * 6, 11 + dy * 7 + ny * 6],
          [11 + dx * 2 + nx * 9, 11 + dy * 2 + ny * 9],
          [11 - dx * 4 + nx * 6, 11 - dy * 4 + ny * 6],
        ], '#d8e8f8');
        b.curve(
          11 + dx * 7 + nx * 6, 11 + dy * 7 + ny * 6,
          11 + dx * 2 + nx * 9.5, 11 + dy * 2 + ny * 9.5,
          11 - dx * 4 + nx * 6, 11 - dy * 4 + ny * 6,
          '#fb7185', 1.0, 0.8
        );
        b.outline('#180814', 150);
        frames.push(b.toCanvas());
      }
      break;
    }

    case PROJECTILE_TYPES.CHAOS_NOVA: {
      // Roaring massive Chaos Burst twin shockwave!
      for (let f = 0; f < 4; f++) {
        const b = new PixelBuffer(30, 38);
        drawSlashArc(b, 10, 19, 16, 16, -1.35, 1.35, 5.0, ZP.FUR, ZP.CHAOS_M, 0.88);
        drawSlashArc(b, 13, 19, 14, 14, -1.2, 1.2, 2.8, ZP.CHAOS_HI, ZP.WHITE_HI, 1);
        drawChaosFlames(b, 18, 19, 9, f, 5);
        frames.push(b.toCanvas());
      }
      break;
    }

    case PROJECTILE_TYPES.BONE: {
      for (let f = 0; f < 4; f++) {
        const b = new PixelBuffer(14, 14);
        const ang = (f / 4) * Math.PI * 2;
        const dx = Math.cos(ang) * 4.5, dy = Math.sin(ang) * 4.5;
        b.line(7 - dx, 7 - dy, 7 + dx, 7 + dy, '#e8e4d8', 1.1);
        b.ellipse(7 - dx, 7 - dy, 1.8, 1.8, '#ffffff');
        b.ellipse(7 + dx, 7 + dy, 1.8, 1.8, '#ffffff');
        b.outline('#181420', 140);
        frames.push(b.toCanvas());
      }
      break;
    }

    case PROJECTILE_TYPES.FIREBALL: {
      for (let f = 0; f < 3; f++) {
        const b = new PixelBuffer(16, 14);
        b.ellipse(9, 7, 5, 4.5, '#e03018', 0.9);
        b.ellipse(10, 7, 3.5, 3.2, '#ff8818', 0.95);
        b.ellipse(11, 7, 2.0, 2.0, '#fff4a0', 1);
        b.line(6, 6 + (f - 1), 2, 7 + (1 - f), '#ff5018', 1.2, 0.8);
        b.outline('#2a0808', 170);
        frames.push(b.toCanvas());
      }
      break;
    }

    case PROJECTILE_TYPES.AXE_ENEMY: {
      for (let f = 0; f < 4; f++) {
        const b = new PixelBuffer(18, 18);
        const ang = (f / 4) * Math.PI * 2;
        const dx = Math.cos(ang), dy = Math.sin(ang);
        const nx = -dy, ny = dx;
        b.line(9 - dx * 6, 9 - dy * 6, 9 + dx * 6, 9 + dy * 6, '#7a5028', 0.9);
        b.poly([
          [9 + dx * 2, 9 + dy * 2],
          [9 + dx * 6 + nx * 6, 9 + dy * 6 + ny * 6],
          [9 - dx * 1 + nx * 7, 9 - dy * 1 + ny * 7],
        ], '#a8b8c8');
        b.line(9 + dx * 6 + nx * 6, 9 + dy * 6 + ny * 6, 9 - dx * 1 + nx * 7, 9 - dy * 1 + ny * 7, '#e11d48', 0.6);
        b.outline('#140c18', 150);
        frames.push(b.toCanvas());
      }
      break;
    }

    case PROJECTILE_TYPES.HYDRO_ORB: {
      for (let f = 0; f < 3; f++) {
        const b = new PixelBuffer(14, 14);
        b.shadedEllipse(7, 7, 4.5 + (f === 1 ? 0.5 : 0), 4.5, '#00a8d8', '#b8ffff', '#004888');
        b.px(5, 5, '#ffffff');
        b.outline('#042038', 150);
        frames.push(b.toCanvas());
      }
      break;
    }

    case PROJECTILE_TYPES.DARK_ORB: {
      for (let f = 0; f < 3; f++) {
        const b = new PixelBuffer(16, 16);
        b.ellipse(8, 8, 6, 6, '#7c18d8', 0.45);
        b.shadedEllipse(8, 8, 4.2, 4.2, '#480c88', '#d868ff', '#140424');
        b.ellipse(8, 8, 1.8, 1.8, '#ff98ff');
        frames.push(b.toCanvas());
      }
      break;
    }

    case PROJECTILE_TYPES.FEATHER_DART: {
      for (let f = 0; f < 2; f++) {
        const b = new PixelBuffer(16, 10);
        b.poly([[14, 5], [7, 2], [2, 5], [7, 8]], '#b82838');
        b.hline(3, 14, 5, '#ff8090');
        b.outline('#1c0810', 140);
        frames.push(b.toCanvas());
      }
      break;
    }

    case PROJECTILE_TYPES.MINI_SCYTHE: {
      // Chronos Reaper spinning mini-scythe!
      for (let f = 0; f < 4; f++) {
        const b = new PixelBuffer(18, 18);
        const ang = (f / 4) * Math.PI * 2;
        const dx = Math.cos(ang), dy = Math.sin(ang);
        const nx = -dy, ny = dx;
        b.line(9 - dx * 6, 9 - dy * 6, 9 + dx * 6, 9 + dy * 6, '#583878', 0.8);
        b.curve(9 + dx * 5, 9 + dy * 5, 9 + dx * 7 + nx * 6, 9 + dy * 7 + ny * 6, 9 - dx * 2 + nx * 7, 9 - dy * 2 + ny * 7, '#e8f4ff', 1.2, 0.3);
        b.outline('#140820', 150);
        frames.push(b.toCanvas());
      }
      break;
    }

    case PROJECTILE_TYPES.HELLFIRE_ORB: {
      for (let f = 0; f < 3; f++) {
        const b = new PixelBuffer(20, 20);
        b.ellipse(10, 10, 8, 8, '#c81028', 0.45);
        b.shadedEllipse(10, 10, 5.8, 5.8, '#e82038', '#ffe078', '#580410');
        b.ellipse(10, 10, 2.5 + (f % 2) * 0.5, 2.5, '#ffffff');
        frames.push(b.toCanvas());
      }
      break;
    }

    case PROJECTILE_TYPES.BAT_SWARM: {
      for (let f = 0; f < 2; f++) {
        const b = new PixelBuffer(18, 14);
        const wy = f === 0 ? 3 : 10;
        b.poly([[9, 7], [2, wy], [5, 9]], '#2c1438');
        b.poly([[9, 7], [16, wy], [13, 9]], '#2c1438');
        b.ellipse(9, 7, 2.8, 2.5, '#3c184c');
        b.px(8, 6, '#ff2040');
        b.px(10, 6, '#ff2040');
        b.outline('#0c0414', 150);
        frames.push(b.toCanvas());
      }
      break;
    }

    case PROJECTILE_TYPES.BLOOD_METEOR: {
      for (let f = 0; f < 3; f++) {
        const b = new PixelBuffer(20, 20);
        b.ellipse(10, 10, 7.5, 7.5, '#a80c24', 0.55);
        b.shadedEllipse(10, 10, 5.5, 5.5, '#48101c', '#ff4058', '#180408');
        b.line(7, 8, 12, 12, '#ff6038');
        b.px(9, 9, '#fff090');
        b.outline('#160408', 160);
        frames.push(b.toCanvas());
      }
      break;
    }

    case PROJECTILE_TYPES.ECLIPSE_BEAM: {
      for (let f = 0; f < 2; f++) {
        const b = new PixelBuffer(32, 16);
        b.rect(0, 2, 32, 12, '#980828', 0.65);
        b.rect(0, 4 + f, 32, 8 - f * 2, '#ff2050', 0.92);
        b.rect(0, 6, 32, 4, '#ffe8f0', 1);
        frames.push(b.toCanvas());
      }
      break;
    }

    case PROJECTILE_TYPES.SHOCKWAVE: {
      for (let f = 0; f < 3; f++) {
        const b = new PixelBuffer(22, 16);
        b.poly([[2, 14], [12, 3 + f], [20, 14]], '#8828e8', 0.85);
        b.poly([[6, 14], [13, 6 + f], [17, 14]], '#e8b8ff', 0.95);
        b.outline('#1c0630', 150);
        frames.push(b.toCanvas());
      }
      break;
    }

    case PROJECTILE_TYPES.SKULL_ORB: {
      for (let f = 0; f < 2; f++) {
        const b = new PixelBuffer(16, 16);
        b.ellipse(8, 7, 5, 4.5, '#e8e4dc');
        b.rect(5, 10, 6, 3, '#d0c8be');
        b.px(6, 7, '#a820f0');
        b.px(10, 7, '#a820f0');
        b.px(8, 9, '#241428');
        b.outline('#180820', 150);
        if (f === 1) b.px(8, 1, '#c040ff', 0.8);
        frames.push(b.toCanvas());
      }
      break;
    }

    default: {
      const b = new PixelBuffer(12, 12);
      b.shadedEllipse(6, 6, 4, 4, '#ff4060', '#ffffff', '#800820');
      b.outline('#180408', 140);
      frames.push(b.toCanvas());
      break;
    }
  }
  return frames;
}

// ============================================================================
// PUBLIC EXPORTS (Matches SPEC.md 100%)
// ============================================================================
let _initialized = false;

/**
 * Pre-bakes Zerda's Ronin sprite sheet, all pickups, and all projectiles.
 * Hoodie outfit bakes lazily on first use (or instantly during init).
 */
export function initZerdaSprites() {
  if (_initialized) return;

  // Bake all 25 Ronin stances eagerly so gameplay never drops a frame
  for (const state of Object.values(PLAYER_STATES)) {
    getZerdaStateFrames(OUTFITS.RONIN, state);
  }
  // Bake all pickups
  for (const pType of Object.values(PICKUP_TYPES)) {
    _itemCache.set(pType, bakeItemFrames(pType));
  }
  // Bake all projectiles
  for (const projType of Object.values(PROJECTILE_TYPES)) {
    _projCache.set(projType, bakeProjectileFrames(projType));
  }

  _initialized = true;
}

// Pre-baked 4-frame crackling Chaos Energy aura overlay (no flat rectangles!)
let _chaosAuraFrames = null;

function getChaosAuraFrames() {
  if (_chaosAuraFrames) return _chaosAuraFrames;
  _chaosAuraFrames = [];
  for (let f = 0; f < 4; f++) {
    const b = new PixelBuffer(SPRITE_W, SPRITE_H);
    // Crackling blue-cyan flame wisps licking upward around Zerda's body & left arm
    const cx = ANCHOR_X;
    const cy = ANCHOR_Y - 18;
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + f * 0.65;
      const rx = 11 + (i % 3) * 2.5;
      const ry = 16 + (i % 2) * 3;
      const fx = cx + Math.cos(ang) * rx;
      const fy = cy + Math.sin(ang) * ry;
      const h = 4 + ((i + f * 2) % 4);
      b.curve(fx, fy + 1, fx + Math.sin(f + i) * 2, fy - h * 0.5, fx, fy - h, ZP.CHAOS_D, 1.4, 0.3, 0.7);
      b.curve(fx, fy, fx + Math.sin(f + i) * 1, fy - h * 0.45, fx, fy - h * 0.8, ZP.CHAOS_M, 0.9, 0.2, 0.85);
      if (i % 2 === 0) b.px(fx, fy - h * 0.5, ZP.CHAOS_HI, 0.95);
    }
    _chaosAuraFrames.push(b.toCanvas());
  }
  return _chaosAuraFrames;
}

/**
 * Draws Zerda at bottom-center (feet) anchor `(x, y)`.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} state - Any of PLAYER_STATES
 * @param {number} frame - Animation frame index (wrapped safely)
 * @param {number} x - Bottom-center X (feet)
 * @param {number} y - Bottom-center Y (feet)
 * @param {number} [facing=1] - 1 (right) or -1 (left)
 * @param {{ outfit?: string, flash?: boolean, alpha?: number, chaosGlow?: boolean }} [options]
 */
export function drawZerda(ctx, state, frame, x, y, facing = 1, options = {}) {
  if (!_initialized) initZerdaSprites();

  const outfit = options.outfit === OUTFITS.HOODIE ? OUTFITS.HOODIE : OUTFITS.RONIN;
  const frames = getZerdaStateFrames(outfit, state);
  const idx = ((Math.floor(frame) % frames.length) + frames.length) % frames.length;
  const sprite = options.flash ? getZerdaFlashFrame(outfit, state, idx) : frames[idx];

  const rx = Math.round(x);
  const ry = Math.round(y);
  const alpha = options.alpha !== undefined ? options.alpha : 1;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (alpha < 1) ctx.globalAlpha = Math.max(0, alpha);
  ctx.translate(rx, ry);
  if (facing < 0) ctx.scale(-1, 1);

  // Optional live pixel-art Chaos Energy crackling flame aura
  if (options.chaosGlow && !options.flash) {
    const auraFrames = getChaosAuraFrames();
    const auraIdx = ((Math.floor(frame) % auraFrames.length) + auraFrames.length) % auraFrames.length;
    ctx.drawImage(auraFrames[auraIdx], -ANCHOR_X, -ANCHOR_Y);
  }

  ctx.drawImage(sprite, -ANCHOR_X, -ANCHOR_Y);
  ctx.restore();
}

/**
 * Draws any pickup item sprite centered at `(x, y)`.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} type - One of PICKUP_TYPES
 * @param {number} x - Center X
 * @param {number} y - Center Y
 * @param {number} [time=0]
 */
export function drawItemSprite(ctx, type, x, y, time = 0) {
  if (!_initialized) initZerdaSprites();
  let frames = _itemCache.get(type);
  if (!frames) {
    frames = bakeItemFrames(type);
    _itemCache.set(type, frames);
  }
  const idx = Math.floor(time * 7) % frames.length;
  const img = frames[idx];

  const prevSmooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, Math.round(x - img.width / 2), Math.round(y - img.height / 2));
  ctx.imageSmoothingEnabled = prevSmooth;
}

/**
 * Draws any player or enemy projectile sprite centered at `(x, y)`.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} type - One of PROJECTILE_TYPES
 * @param {number} x - Center X
 * @param {number} y - Center Y
 * @param {number} [facing=1]
 * @param {number} [frame=0]
 */
export function drawProjectileSprite(ctx, type, x, y, facing = 1, frame = 0) {
  if (!_initialized) initZerdaSprites();
  let frames = _projCache.get(type);
  if (!frames) {
    frames = bakeProjectileFrames(type);
    _projCache.set(type, frames);
  }
  const idx = ((Math.floor(frame) % frames.length) + frames.length) % frames.length;
  const img = frames[idx];

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(x), Math.round(y));
  if (facing < 0) ctx.scale(-1, 1);
  ctx.drawImage(img, -Math.round(img.width / 2), -Math.round(img.height / 2));
  ctx.restore();
}
