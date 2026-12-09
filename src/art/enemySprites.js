// ============================================================================
// Zerda: Nocturne of Chaos — 12 Classic Castlevania Enemies & Projectiles
// Rich 16-bit gothic pixel-art sprites with auto 1px outlines & hit-flash.
// Anchor: (x, y) is bottom-center of enemy AABB; center for projectiles.
// ============================================================================

import { ENEMY_TYPES, PROJECTILE_TYPES } from '../constants.js';

let initialized = false;
const enemyCache = new Map();
const projCache = new Map();
const flashCache = new WeakMap();

// ----------------------------------------------------------------------------
// Pixel-Art Helpers & Outline / White-Flash Bake
// ----------------------------------------------------------------------------
function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { c, ctx };
}

function px(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
}

function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function circ(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  const r2 = r * r;
  for (let dy = -r; dy <= r; dy++) {
    const span = Math.floor(Math.sqrt(Math.max(0, r2 - dy * dy)));
    ctx.fillRect(Math.round(cx - span), Math.round(cy + dy), span * 2 + 1, 1);
  }
}

function line(ctx, x0, y0, x1, y1, color, thick = 1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const steps = Math.max(Math.abs(dx), Math.abs(dy), 1);
  ctx.fillStyle = color;
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(x0 + (dx * i) / steps);
    const y = Math.round(y0 + (dy * i) / steps);
    ctx.fillRect(x, y, thick, thick);
  }
}

// Add crisp 1px gothic outline around opaque pixels for SotN-style readability
function applyOutline(canvas, outlineColor = '#0c0714') {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const out = makeCanvas(w, h);
  const oCtx = out.ctx;

  oCtx.fillStyle = outlineColor;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const a = d[(y * w + x) * 4 + 3];
      if (a > 40) continue;
      // Check 4-neighbors
      let touch = false;
      if (x > 0 && d[(y * w + x - 1) * 4 + 3] > 120) touch = true;
      else if (x < w - 1 && d[(y * w + x + 1) * 4 + 3] > 120) touch = true;
      else if (y > 0 && d[((y - 1) * w + x) * 4 + 3] > 120) touch = true;
      else if (y < h - 1 && d[((y + 1) * w + x) * 4 + 3] > 120) touch = true;
      if (touch) oCtx.fillRect(x, y, 1, 1);
    }
  }
  oCtx.drawImage(canvas, 0, 0);
  return out.c;
}

function getFlashSprite(canvas) {
  let white = flashCache.get(canvas);
  if (!white) {
    const f = makeCanvas(canvas.width, canvas.height);
    f.ctx.drawImage(canvas, 0, 0);
    f.ctx.globalCompositeOperation = 'source-in';
    f.ctx.fillStyle = '#ffffff';
    f.ctx.fillRect(0, 0, canvas.width, canvas.height);
    white = f.c;
    flashCache.set(canvas, white);
  }
  return white;
}

// Normalize arbitrary AI state names cleanly to canonical sprite states
function normalizeState(state, type) {
  if (!state) return 'idle';
  const s = String(state).toLowerCase();
  if (s === 'statue' || s === 'dormant' || s === 'perched') {
    return type === ENEMY_TYPES.GARGOYLE ? 'statue' : 'idle';
  }
  if (s === 'hurt' || s === 'hit' || s === 'stun' || s === 'dead') return 'hurt';
  if (s === 'attack' || s === 'lunge' || s === 'cast' || s === 'shoot' || s === 'charge' || s === 'swoop' || s === 'spin' || s === 'telegraph') return 'attack';
  if (s === 'move' || s === 'walk' || s === 'fly' || s === 'hop' || s === 'jump' || s === 'patrol' || s === 'chase' || s === 'swim') return 'move';
  return 'idle';
}

// ============================================================================
// 1. ZOMBIE (28x32) — Rotting Gothic Ghoul in Tattered Coat
// ============================================================================
function buildZombie(state, frame) {
  const { c, ctx } = makeCanvas(28, 32);
  const f = frame % 4;
  const step = state === 'move' ? (f === 1 ? 2 : f === 3 ? -2 : 0) : 0;
  const lean = state === 'attack' ? 3 : state === 'hurt' ? -3 : 1;
  const bob = state === 'move' && (f === 1 || f === 3) ? -1 : 0;

  // Legs (tattered dark trousers)
  rect(ctx, 10 - step, 22, 4, 9, '#241c2c');
  rect(ctx, 11 - step, 23, 2, 7, '#382c44');
  rect(ctx, 14 + step, 22, 4, 9, '#1c1624');
  rect(ctx, 15 + step, 23, 2, 7, '#2c2238');
  // Ragged boots
  rect(ctx, 10 - step, 29, 5, 2, '#1c1214');
  rect(ctx, 14 + step, 29, 5, 2, '#1c1214');

  // Torso (tattered burgundy coat + exposed pale ribs)
  rect(ctx, 9 + lean, 12 + bob, 10, 11, '#4a1c28');
  rect(ctx, 10 + lean, 13 + bob, 7, 9, '#6c2838');
  // Exposed ribcage patch
  rect(ctx, 13 + lean, 15 + bob, 4, 5, '#3a4a38');
  px(ctx, 14 + lean, 16 + bob, '#c8d0b0');
  px(ctx, 16 + lean, 16 + bob, '#c8d0b0');
  px(ctx, 14 + lean, 18 + bob, '#c8d0b0');
  px(ctx, 16 + lean, 18 + bob, '#c8d0b0');
  // Coat tatters
  px(ctx, 9 + lean, 23 + bob, '#4a1c28');
  px(ctx, 12 + lean, 24 + bob, '#4a1c28');
  px(ctx, 17 + lean, 23 + bob, '#4a1c28');

  // Head (putrid moss-green corpse)
  rect(ctx, 10 + lean, 4 + bob, 9, 8, '#4e6848');
  rect(ctx, 11 + lean, 4 + bob, 7, 4, '#6e8c62');
  rect(ctx, 12 + lean, 5 + bob, 4, 2, '#92b07e');
  // Sunken glowing eye + snarling jaw
  rect(ctx, 16 + lean, 7 + bob, 2, 2, '#ff3838');
  px(ctx, 17 + lean, 7 + bob, '#ffe066');
  rect(ctx, 15 + lean, 10 + bob, 4, 2, '#2a1018');
  px(ctx, 16 + lean, 10 + bob, '#d8d8b8');
  px(ctx, 18 + lean, 10 + bob, '#d8d8b8');

  // Outstretched zombie arms & claws
  const armY = state === 'attack' ? 11 + bob : 13 + bob + (f % 2);
  const armLen = state === 'attack' ? 10 : 8;
  rect(ctx, 15 + lean, armY, armLen, 3, '#4e6848');
  rect(ctx, 16 + lean, armY, armLen - 2, 1, '#7a986c');
  // Sharp pale claws
  px(ctx, 15 + lean + armLen, armY, '#c8d0b0');
  px(ctx, 15 + lean + armLen, armY + 2, '#c8d0b0');
  // Back arm
  rect(ctx, 14 + lean, armY + 3, armLen - 2, 2, '#3a5036');

  return applyOutline(c);
}

// ============================================================================
// 2. SKELETON (28x34) — Classic Bone-Throwing Castlevania Skeleton
// ============================================================================
function buildSkeleton(state, frame) {
  const { c, ctx } = makeCanvas(28, 34);
  const f = frame % 4;
  const step = state === 'move' ? (f === 1 ? 3 : f === 3 ? -3 : 0) : 0;
  const bob = state === 'move' && (f & 1) ? -1 : 0;

  // Skeletal legs (femur, knee, tibia, bone feet)
  line(ctx, 12, 21, 10 - step, 26, '#d8d2be', 2);
  line(ctx, 10 - step, 26, 11 - step, 31, '#b0a894', 2);
  rect(ctx, 10 - step, 31, 4, 2, '#e8e4d4');

  line(ctx, 15, 21, 16 + step, 26, '#b0a894', 2);
  line(ctx, 16 + step, 26, 15 + step, 31, '#8c8472', 2);
  rect(ctx, 15 + step, 31, 4, 2, '#d8d2be');

  // Pelvis & tattered crimson loincloth
  rect(ctx, 10, 19 + bob, 8, 3, '#c8c0ac');
  rect(ctx, 12, 21 + bob, 4, 4, '#8c1428');
  px(ctx, 13, 22 + bob, '#d82840');

  // Spine & Ribcage
  rect(ctx, 12, 11 + bob, 3, 8, '#a09886');
  for (let ry = 12; ry <= 17; ry += 2) {
    rect(ctx, 10, ry + bob, 8, 1, '#e8e4d4');
    px(ctx, 10, ry + bob, '#b0a894');
    px(ctx, 17, ry + bob, '#b0a894');
  }

  // Detailed Skull with glowing crimson eye sockets
  rect(ctx, 10, 3 + bob, 9, 7, '#e8e4d4');
  rect(ctx, 11, 2 + bob, 7, 2, '#fffcf2');
  rect(ctx, 11, 9 + bob, 6, 3, '#c8c0ac');
  // Eye sockets + red pinpoint glow
  rect(ctx, 12, 5 + bob, 2, 2, '#180810');
  rect(ctx, 16, 5 + bob, 2, 2, '#180810');
  px(ctx, 13, 6 + bob, '#ff2c44');
  px(ctx, 17, 6 + bob, '#ff2c44');
  // Teeth
  px(ctx, 13, 10 + bob, '#180810');
  px(ctx, 15, 10 + bob, '#180810');

  // Arms — throwing bone pose on attack!
  if (state === 'attack') {
    const wind = f < 2;
    if (wind) {
      // Arm raised back holding bone
      line(ctx, 11, 13 + bob, 6, 8 + bob, '#d8d2be', 2);
      rect(ctx, 3, 5 + bob, 5, 2, '#fffcf2');
      px(ctx, 3, 4 + bob, '#fffcf2');
      px(ctx, 7, 7 + bob, '#fffcf2');
    } else {
      // Forward throw follow-through
      line(ctx, 15, 13 + bob, 23, 10 + bob, '#e8e4d4', 2);
    }
  } else {
    line(ctx, 16, 13 + bob, 20, 17 + bob + (f % 2), '#e8e4d4', 2);
    line(ctx, 10, 13 + bob, 7, 17 + bob - (f % 2), '#a8a08e', 2);
  }

  return applyOutline(c);
}

// ============================================================================
// 3. BAT (26x22) — Gothic Vampire Bat
// ============================================================================
function buildBat(state, frame) {
  const { c, ctx } = makeCanvas(26, 22);
  const f = frame % 4;

  // Bat body centered at (13, 12)
  const bob = f === 1 ? -2 : f === 3 ? 2 : 0;
  const cy = 11 + bob;

  // Spread gothic wings (4-frame flap cycle)
  const wingUp = f === 0 || f === 1;
  const wingMid = f === 2;
  const wy = wingUp ? cy - 6 : wingMid ? cy - 1 : cy + 4;

  // Left & Right wing membranes
  for (const side of [-1, 1]) {
    line(ctx, 13 + side * 2, cy, 13 + side * 11, wy, '#28183c', 2);
    line(ctx, 13 + side * 2, cy, 13 + side * 10, wy, '#543478', 1);
    // Scalloped membrane ribs
    for (let i = 3; i <= 10; i++) {
      const mx = 13 + side * i;
      const topY = Math.round(cy + ((wy - cy) * i) / 11);
      const botY = Math.round(topY + 4 + (i % 3));
      rect(ctx, mx, topY, 1, Math.max(2, botY - topY), i % 3 === 0 ? '#2a1840' : '#422660');
    }
  }

  // Furry dark body + pointed ears
  circ(ctx, 13, cy + 1, 3, '#221432');
  rect(ctx, 11, cy - 2, 5, 4, '#3a2254');
  // Pointed vampire ears
  px(ctx, 11, cy - 4, '#4e2e70');
  px(ctx, 11, cy - 3, '#3a2254');
  px(ctx, 15, cy - 4, '#4e2e70');
  px(ctx, 15, cy - 3, '#3a2254');
  // Glowing crimson eyes & tiny white fangs
  px(ctx, 12, cy, '#ff2640');
  px(ctx, 14, cy, '#ff2640');
  px(ctx, 12, cy + 2, '#ffffff');
  px(ctx, 14, cy + 2, '#ffffff');

  return applyOutline(c);
}

// ============================================================================
// 4. MEDUSA HEAD (26x24) — Floating Gorgon Head with Writhing Snakes
// ============================================================================
function buildMedusaHead(state, frame) {
  const { c, ctx } = makeCanvas(26, 24);
  const f = frame % 4;
  const wave = f === 1 ? 1 : f === 3 ? -1 : 0;

  // Trailing writhing emerald snakes behind head (facing right -> snakes trail left)
  const snakeY = [6, 10, 14, 18];
  for (let i = 0; i < snakeY.length; i++) {
    const sy = snakeY[i];
    const phase = (i % 2 === 0 ? wave : -wave) * 2;
    line(ctx, 11, sy, 6, sy + phase, '#246c44', 2);
    line(ctx, 6, sy + phase, 2, sy - phase, '#3aa866', 2);
    px(ctx, 1, sy - phase, '#ff3048'); // tiny snake tongue/eye
    px(ctx, 5, sy + phase, '#78e094'); // scale highlight
  }

  // Sculpted pale jade-gold gorgon face
  circ(ctx, 16, 12, 6, '#768c72');
  circ(ctx, 17, 11, 5, '#a2b898');
  rect(ctx, 14, 7, 6, 3, '#c8dcb8');
  // Gold diadem / brow ridge
  rect(ctx, 12, 6, 8, 2, '#d8a434');
  px(ctx, 16, 5, '#ffe888');
  // Fierce glowing crimson-gold eyes
  rect(ctx, 18, 10, 2, 2, '#ff2838');
  px(ctx, 19, 10, '#fff080');
  // Screaming mouth with fangs
  rect(ctx, 17, 14, 4, 3, '#280814');
  px(ctx, 18, 14, '#ffffff');
  px(ctx, 20, 14, '#ffffff');
  // Top crown snake
  line(ctx, 14, 6, 10, 3 + wave, '#3aa866', 2);
  px(ctx, 9, 2 + wave, '#98f0a8');

  return applyOutline(c);
}

// ============================================================================
// 5. AXE KNIGHT (36x38) — Heavy Plate-Armored Gothic Knight with Battleaxe
// ============================================================================
function buildAxeKnight(state, frame) {
  const { c, ctx } = makeCanvas(36, 38);
  const f = frame % 4;
  const step = state === 'move' ? (f === 1 ? 2 : f === 3 ? -2 : 0) : 0;
  const bob = state === 'move' && (f & 1) ? -1 : 0;

  // Armored greaves & sabatons
  rect(ctx, 11 - step, 26, 6, 10, '#2c3448');
  rect(ctx, 12 - step, 27, 3, 8, '#546484');
  rect(ctx, 10 - step, 34, 8, 3, '#3c4862');
  rect(ctx, 19 + step, 26, 6, 10, '#222838');
  rect(ctx, 20 + step, 27, 3, 8, '#44526e');
  rect(ctx, 18 + step, 34, 8, 3, '#2e384e');

  // Crimson waist tasset / cape trim
  rect(ctx, 10, 22 + bob, 16, 5, '#781024');
  rect(ctx, 12, 22 + bob, 12, 3, '#b81c36');
  rect(ctx, 11, 21 + bob, 14, 2, '#d8a436'); // gold belt

  // Heavy fluted steel breastplate + pauldrons
  rect(ctx, 9, 12 + bob, 18, 10, '#303a52');
  rect(ctx, 11, 13 + bob, 14, 8, '#56688a');
  rect(ctx, 13, 14 + bob, 6, 5, '#8ea4cc'); // specular chest highlight
  // Spiked pauldrons
  circ(ctx, 10, 14 + bob, 4, '#445270');
  px(ctx, 7, 11 + bob, '#c8d8f0');
  circ(ctx, 25, 14 + bob, 4, '#303a52');

  // Horned Greathelm with crimson plume
  rect(ctx, 12, 4 + bob, 12, 9, '#3a4660');
  rect(ctx, 13, 5 + bob, 9, 7, '#647698');
  rect(ctx, 14, 5 + bob, 4, 3, '#a4b8dc');
  // Visor slit + glowing red eyes
  rect(ctx, 17, 8 + bob, 6, 2, '#100814');
  px(ctx, 20, 8 + bob, '#ff2640');
  // Flowing crimson crest plume
  rect(ctx, 9, 2 + bob, 7, 3, '#c81c34');
  rect(ctx, 6, 4 + bob + (f % 2), 5, 3, '#941226');
  // Helmet horn
  px(ctx, 15, 2 + bob, '#e8e0c8');
  px(ctx, 16, 3 + bob, '#c8be9e');

  // Giant Gothic Battleaxe (raised back or cleaving forward!)
  if (state === 'attack') {
    const swing = f >= 2;
    if (!swing) {
      // Telegraph: Axe cocked high behind
      line(ctx, 15, 16 + bob, 6, 4 + bob, '#5a3822', 2);
      rect(ctx, 2, 1 + bob, 8, 7, '#7c8ca8');
      rect(ctx, 2, 2 + bob, 3, 5, '#e8f4ff'); // razor edge
    } else {
      // Cleave forward!
      line(ctx, 18, 16 + bob, 31, 12 + bob, '#5a3822', 2);
      rect(ctx, 27, 6 + bob, 8, 11, '#8ea4c4');
      rect(ctx, 32, 7 + bob, 3, 9, '#ffffff');
    }
  } else {
    // Ready guard carrying axe upright
    line(ctx, 23, 25 + bob, 26, 5 + bob, '#5a3822', 2);
    rect(ctx, 25, 4 + bob, 8, 9, '#7c8ca8');
    rect(ctx, 30, 5 + bob, 3, 7, '#e8f4ff');
    // Front gauntlet holding shield/haft
    rect(ctx, 20, 17 + bob, 5, 4, '#56688a');
  }

  return applyOutline(c);
}

// ============================================================================
// 6. BONE PILLAR (30x38) — Stacked Dragon Skull Turret
// ============================================================================
function buildBonePillar(state, frame) {
  const { c, ctx } = makeCanvas(30, 38);
  const f = frame % 4;
  const openJaw = state === 'attack';

  // Stone base + stacked spine vertebrae
  rect(ctx, 6, 33, 18, 4, '#3a3444');
  rect(ctx, 8, 32, 14, 2, '#625a72');

  // Lower skull (stacked classic Castlevania double skull pillar)
  drawDragonSkull(ctx, 7, 19, false, false);
  // Upper dragon skull (opens mouth & glows fiery orange-red when firing!)
  drawDragonSkull(ctx, 7, 4, openJaw, openJaw && (f % 2 === 0));

  return applyOutline(c);
}

function drawDragonSkull(ctx, x, y, jawOpen, glowCore) {
  // Cranium & snout facing right
  rect(ctx, x, y + 2, 13, 8, '#cfc6ae');
  rect(ctx, x + 1, y + 1, 11, 4, '#ece6d4');
  rect(ctx, x + 2, y + 1, 6, 2, '#fffdf5');
  // Extended dragon snout
  rect(ctx, x + 11, y + 4, 7, 5, '#dfd8c2');
  rect(ctx, x + 12, y + 4, 5, 2, '#fffdf5');
  // Curved back horns
  line(ctx, x + 2, y + 2, x - 3, y - 2, '#a89c82', 2);
  px(ctx, x - 3, y - 2, '#e8e0cc');
  // Eye socket + burning amber eye
  rect(ctx, x + 9, y + 4, 3, 3, '#1a0a10');
  px(ctx, x + 10, y + 5, glowCore ? '#fff060' : '#ff4824');

  // Upper teeth
  for (let tx = x + 12; tx <= x + 17; tx += 2) {
    px(ctx, tx, y + 9, '#fffdf5');
  }

  // Lower jaw (drops down when attacking!)
  const jy = jawOpen ? y + 12 : y + 10;
  rect(ctx, x + 6, jy, 11, 3, '#b8ae96');
  rect(ctx, x + 8, jy, 8, 1, '#dcd4be');

  // Glowing fireball charge inside open maw
  if (jawOpen) {
    rect(ctx, x + 11, y + 8, 6, 4, '#d82818');
    rect(ctx, x + 13, y + 9, 4, 3, glowCore ? '#fff8a0' : '#ff8c24');
  }
}

// ============================================================================
// 7. FLEA MAN (22x22) — Classic Feral Bounding Hunchback Imp
// ============================================================================
function buildFleaMan(state, frame) {
  const { c, ctx } = makeCanvas(22, 22);
  const f = frame % 4;
  const jumping = state === 'move' || state === 'attack';
  const air = jumping && (f === 1 || f === 2);

  if (air) {
    // Mid-air feral bounding pose
    rect(ctx, 6, 5, 9, 8, '#4e7c3e');
    rect(ctx, 7, 6, 7, 5, '#72a85a');
    // Tattered violet tunic
    rect(ctx, 7, 9, 8, 5, '#5c246e');
    rect(ctx, 8, 10, 5, 3, '#883ca2');
    // Extended kicking legs
    line(ctx, 7, 13, 3, 18, '#4e7c3e', 2);
    line(ctx, 13, 13, 18, 17, '#4e7c3e', 2);
    // Outstretched claws
    line(ctx, 13, 9, 19, 6, '#72a85a', 2);
    // Head + manic yellow eyes
    rect(ctx, 11, 3, 6, 6, '#6ca254');
    px(ctx, 15, 5, '#fff040');
    px(ctx, 13, 7, '#200810');
  } else {
    // Low spring-loaded crouch
    rect(ctx, 5, 11, 10, 7, '#5c246e');
    rect(ctx, 6, 12, 7, 4, '#883ca2');
    // Bent legs
    rect(ctx, 5, 17, 4, 4, '#4e7c3e');
    rect(ctx, 12, 17, 4, 4, '#4e7c3e');
    // Hunched head & claws on ground
    rect(ctx, 11, 8 + (f % 2), 7, 6, '#6ca254');
    rect(ctx, 12, 8 + (f % 2), 5, 3, '#8cc872');
    px(ctx, 16, 10 + (f % 2), '#fff040');
    rect(ctx, 15, 15, 4, 4, '#5a8e46');
  }

  return applyOutline(c);
}

// ============================================================================
// 8. GHOST (26x30) — Ethereal Translucent Blue-White Wraith
// ============================================================================
function buildGhost(state, frame) {
  const { c, ctx } = makeCanvas(26, 30);
  const f = frame % 4;
  const bob = f === 1 ? -2 : f === 3 ? 2 : 0;

  ctx.globalAlpha = state === 'hurt' ? 0.95 : 0.84;

  // Flowing spectral shroud
  circ(ctx, 13, 11 + bob, 7, '#4874a8');
  circ(ctx, 13, 10 + bob, 6, '#7cb2e8');
  rect(ctx, 7, 11 + bob, 12, 11, '#5a8cc4');
  rect(ctx, 9, 10 + bob, 8, 9, '#9cd0ff');
  rect(ctx, 10, 6 + bob, 5, 4, '#d8f2ff');

  // Tattered wispy hem animated across frames
  for (let i = 0; i < 4; i++) {
    const tx = 7 + i * 3;
    const sway = ((i + f) % 2) * 2 - 1;
    rect(ctx, tx + sway, 22 + bob, 2, 4 + (i % 2) * 2, i % 2 === 0 ? '#5a8cc4' : '#9cd0ff');
  }

  // Reached spectral hands
  const reach = state === 'attack' ? 4 : 0;
  rect(ctx, 16, 14 + bob, 5 + reach, 2, '#c0e8ff');
  px(ctx, 21 + reach, 13 + bob, '#ffffff');
  px(ctx, 21 + reach, 15 + bob, '#ffffff');

  // Hollow dark eyes & wailing mouth with glowing cyan spirit core
  ctx.globalAlpha = 1;
  rect(ctx, 11, 9 + bob, 2, 3, '#0a1428');
  rect(ctx, 16, 9 + bob, 2, 3, '#0a1428');
  px(ctx, 12, 10 + bob, '#00f0ff');
  px(ctx, 17, 10 + bob, '#00f0ff');
  rect(ctx, 13, 13 + bob, 4, state === 'attack' ? 4 : 3, '#0a1428');

  return applyOutline(c, '#162848');
}

// ============================================================================
// 9. MERMAN (28x32) — Catacomb Amphibious Fish-Man
// ============================================================================
function buildMerman(state, frame) {
  const { c, ctx } = makeCanvas(28, 32);
  const f = frame % 4;
  const step = state === 'move' ? (f === 1 ? 2 : f === 3 ? -2 : 0) : 0;
  const bob = state === 'move' && (f & 1) ? -1 : 0;

  // Crimson dorsal fin crest running down back
  for (let i = 0; i < 5; i++) {
    rect(ctx, 7, 6 + i * 3 + bob, 4, 2, i % 2 === 0 ? '#c8203c' : '#ff4c60');
  }

  // Scaly legs & webbed feet
  rect(ctx, 10 - step, 22, 4, 8, '#18645c');
  rect(ctx, 14 + step, 22, 4, 8, '#124c48');
  rect(ctx, 9 - step, 29, 6, 2, '#248c7c');
  rect(ctx, 14 + step, 29, 6, 2, '#1c7268');

  // Scaled torso + pale aqua belly
  rect(ctx, 9, 12 + bob, 10, 11, '#1c786c');
  rect(ctx, 11, 13 + bob, 6, 9, '#32a894');
  rect(ctx, 14, 14 + bob, 4, 7, '#7ce0c8');

  // Fish-man head with gaping jaws
  rect(ctx, 10, 4 + bob, 10, 8, '#228a7a');
  rect(ctx, 11, 5 + bob, 8, 4, '#3ec0a8');
  // Big yellow-red fish eye
  rect(ctx, 16, 6 + bob, 2, 2, '#ffe840');
  px(ctx, 17, 6 + bob, '#c81820');
  // Spitting mouth (wide open with cyan orb glow on attack!)
  rect(ctx, 16, 9 + bob, 5, state === 'attack' ? 4 : 2, '#180c18');
  if (state === 'attack') {
    rect(ctx, 19, 10 + bob, 3, 2, '#00f0ff');
    px(ctx, 20, 10 + bob, '#ffffff');
  }

  // Webbed arms
  rect(ctx, 15, 14 + bob, 6, 3, '#2aa08c');
  px(ctx, 21, 13 + bob, '#7ce0c8');
  px(ctx, 21, 16 + bob, '#7ce0c8');

  return applyOutline(c);
}

// ============================================================================
// 10. GARGOYLE (36x36) — Stone Statue Mode + Awakened Winged Demon!
// ============================================================================
function buildGargoyle(state, frame) {
  const { c, ctx } = makeCanvas(36, 36);
  const f = frame % 4;

  if (state === 'statue') {
    // Disguised motionless weathered gray-stone cathedral gargoyle on plinth!
    rect(ctx, 6, 30, 24, 5, '#3a3c48');
    rect(ctx, 7, 30, 22, 2, '#626678');
    // Folded stone wings behind
    rect(ctx, 7, 10, 7, 15, '#464856');
    rect(ctx, 22, 10, 7, 15, '#3c3e4c');
    rect(ctx, 8, 11, 3, 12, '#6c7084');
    // Crouching stone body
    rect(ctx, 12, 14, 12, 16, '#505464');
    rect(ctx, 13, 15, 8, 11, '#70768a');
    // Horned stone head looking down
    rect(ctx, 13, 7, 10, 8, '#585c6e');
    rect(ctx, 14, 8, 6, 5, '#7c8296');
    // Curved stone horns
    line(ctx, 13, 8, 9, 3, '#6c7084', 2);
    line(ctx, 22, 8, 26, 3, '#505464', 2);
    // Faint cracks in stone
    px(ctx, 15, 18, '#262832');
    px(ctx, 16, 19, '#262832');
    px(ctx, 17, 20, '#262832');
    return applyOutline(c);
  }

  // AWAKENED WINGED DEMON GARGOYLE!
  const flap = f === 0 ? -5 : f === 1 ? -1 : f === 2 ? 4 : 0;
  const bob = f === 1 ? -2 : f === 3 ? 1 : 0;

  // Massive spread demon wings
  for (const side of [-1, 1]) {
    line(ctx, 18 + side * 3, 14 + bob, 18 + side * 15, 8 + flap + bob, '#342444', 2);
    line(ctx, 18 + side * 3, 14 + bob, 18 + side * 14, 8 + flap + bob, '#644478', 1);
    for (let i = 4; i <= 14; i++) {
      const wx = 18 + side * i;
      const topY = Math.round(14 + bob + ((8 + flap - 14) * i) / 15);
      const len = 7 + (i % 3) * 2;
      rect(ctx, wx, topY, 1, len, i % 4 === 0 ? '#2a1a38' : '#4a2e5c');
    }
  }

  // Muscular slate-crimson gargoyle body
  rect(ctx, 13, 13 + bob, 10, 12, '#483a58');
  rect(ctx, 14, 14 + bob, 7, 9, '#6c5882');
  rect(ctx, 15, 15 + bob, 5, 5, '#8c74a4');

  // Sweeping demon tail
  line(ctx, 14, 24 + bob, 7, 29 + bob, '#483a58', 2);
  px(ctx, 6, 28 + bob, '#c82040');

  // Taloned legs
  line(ctx, 15, 25 + bob, 12, 32 + bob, '#483a58', 2);
  line(ctx, 21, 25 + bob, 24, 32 + bob, '#382a46', 2);
  px(ctx, 11, 33 + bob, '#e8e0cc');
  px(ctx, 25, 33 + bob, '#e8e0cc');

  // Horned demonic head + blazing amber/red eyes
  rect(ctx, 14, 5 + bob, 9, 8, '#544468');
  rect(ctx, 15, 6 + bob, 6, 5, '#7c6894');
  line(ctx, 15, 6 + bob, 11, 1 + bob, '#9886a8', 2);
  line(ctx, 22, 6 + bob, 26, 1 + bob, '#786688', 2);
  // Glowing demon eyes
  rect(ctx, 17, 8 + bob, 2, 2, '#ff2838');
  rect(ctx, 21, 8 + bob, 2, 2, '#ff2838');
  px(ctx, 17, 8 + bob, '#ffe860');
  px(ctx, 21, 8 + bob, '#ffe860');

  // Attacking claws extended forward
  if (state === 'attack') {
    line(ctx, 20, 17 + bob, 30, 19 + bob, '#6c5882', 3);
    px(ctx, 31, 18 + bob, '#fff0c8');
    px(ctx, 31, 20 + bob, '#fff0c8');
    px(ctx, 31, 22 + bob, '#fff0c8');
  }

  return applyOutline(c);
}

// ============================================================================
// 11. CLOCKWORK KNIGHT (36x38) — Brass Automaton with Spinning Gear & Saw Lance
// ============================================================================
function buildClockworkKnight(state, frame) {
  const { c, ctx } = makeCanvas(36, 38);
  const f = frame % 4;
  const step = state === 'move' ? (f === 1 ? 2 : f === 3 ? -2 : 0) : 0;
  const bob = state === 'move' && (f & 1) ? -1 : 0;

  // Spinning golden cogwheel mounted behind its back!
  const gx = 9;
  const gy = 14 + bob;
  circ(ctx, gx, gy, 6, '#9c6e20');
  circ(ctx, gx, gy, 4, '#f0c448');
  circ(ctx, gx, gy, 2, '#3a2410');
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + f * 0.5;
    rect(ctx, gx + Math.cos(a) * 6 - 1, gy + Math.sin(a) * 6 - 1, 2, 2, '#ffe078');
  }

  // Heavy bronze automaton legs
  rect(ctx, 12 - step, 26, 5, 10, '#5a3c1c');
  rect(ctx, 13 - step, 27, 2, 8, '#a67432');
  rect(ctx, 19 + step, 26, 5, 10, '#462e14');
  rect(ctx, 20 + step, 27, 2, 8, '#8a5c24');

  // Riveted brass boiler chest with glowing furnace core
  rect(ctx, 10, 12 + bob, 16, 14, '#5c3c18');
  rect(ctx, 12, 13 + bob, 12, 11, '#9c6c28');
  rect(ctx, 14, 14 + bob, 6, 8, '#d8a440');
  // Furnace grate glowing orange-amber
  rect(ctx, 17, 17 + bob, 5, 4, '#241008');
  rect(ctx, 18, 18 + bob, 3, 2, f % 2 === 0 ? '#ff8820' : '#ffe040');

  // Brass cylindrical helm + glowing furnace visor
  rect(ctx, 13, 4 + bob, 10, 8, '#7a521e');
  rect(ctx, 14, 5 + bob, 8, 6, '#c48e34');
  rect(ctx, 17, 7 + bob, 6, 2, '#1c0c06');
  rect(ctx, 19, 7 + bob, 3, 2, '#ffae24');
  // Steam chimney on helmet
  rect(ctx, 14, 1 + bob, 3, 3, '#583818');
  if (state === 'attack' || f % 2 === 0) {
    px(ctx, 14, 0, '#d8e4ec');
    px(ctx, 16, 0, '#9eb0be');
  }

  // Spinning Saw-Blade Charge Lance
  const thrust = state === 'attack' ? 5 : 0;
  rect(ctx, 18, 19 + bob, 10 + thrust, 3, '#6e4c24');
  rect(ctx, 24 + thrust, 16 + bob, 8, 9, '#98a8bc');
  rect(ctx, 26 + thrust, 17 + bob, 5, 7, '#e8f4ff');
  // Spinning saw teeth sparks on attack!
  if (state === 'attack') {
    const sp = f % 2;
    px(ctx, 25 + thrust + sp, 15 + bob, '#ffe860');
    px(ctx, 32 + thrust, 18 + bob + sp, '#ff7820');
    px(ctx, 26 + thrust, 25 + bob, '#ffe860');
  }

  return applyOutline(c);
}

// ============================================================================
// 12. CULTIST (28x36) — Levitating Crimson-Hooded Dark Mage
// ============================================================================
function buildCultist(state, frame) {
  const { c, ctx } = makeCanvas(28, 36);
  const f = frame % 4;
  const hover = f === 1 ? -2 : f === 3 ? 1 : 0;

  // Flowing levitating crimson & black gothic robes
  rect(ctx, 8, 13 + hover, 12, 16, '#380a18');
  rect(ctx, 10, 14 + hover, 8, 14, '#7a1228');
  rect(ctx, 12, 14 + hover, 4, 14, '#b81e38');
  // Gold embroidered vertical stole
  rect(ctx, 13, 14 + hover, 2, 14, '#e6b840');
  // Floating tattered robe hem
  for (let i = 0; i < 4; i++) {
    const sway = ((i + f) % 2) ? 1 : 0;
    rect(ctx, 8 + i * 3, 29 + hover + sway, 2, 3, i % 2 === 0 ? '#5c0e20' : '#961630');
  }

  // Deep gothic pointed hood
  rect(ctx, 9, 4 + hover, 10, 9, '#5c0e20');
  rect(ctx, 10, 3 + hover, 8, 4, '#961630');
  rect(ctx, 11, 2 + hover, 5, 2, '#c82440');
  // Shadowy void inside hood + twin glowing violet eyes
  rect(ctx, 12, 6 + hover, 6, 6, '#0c0412');
  px(ctx, 14, 8 + hover, '#d840ff');
  px(ctx, 17, 8 + hover, '#d840ff');

  // Arcane staff & glowing dark orb when casting!
  if (state === 'attack') {
    line(ctx, 19, 24 + hover, 23, 8 + hover, '#5a3a22', 2);
    circ(ctx, 23, 7 + hover, 3, '#8818c8');
    circ(ctx, 23, 7 + hover, 2, f % 2 === 0 ? '#ff88ff' : '#d048ff');
    px(ctx, 23, 7 + hover, '#ffffff');
  } else {
    line(ctx, 19, 28 + hover, 21, 10 + hover, '#4a2e1a', 2);
    circ(ctx, 21, 9 + hover, 2, '#b028e8');
  }

  return applyOutline(c);
}

// ============================================================================
// Enemy & Boss Projectiles (Center-Anchored Crisp Pixel Art)
// ============================================================================
function buildProjectile(type, frame) {
  const f = frame % 4;
  switch (type) {
    case PROJECTILE_TYPES.BONE: {
      const { c, ctx } = makeCanvas(14, 14);
      const ang = (f * Math.PI) / 2;
      const dx = Math.round(Math.cos(ang) * 4);
      const dy = Math.round(Math.sin(ang) * 4);
      line(ctx, 7 - dx, 7 - dy, 7 + dx, 7 + dy, '#f0ead8', 2);
      circ(ctx, 7 - dx, 7 - dy, 2, '#fffdf4');
      circ(ctx, 7 + dx, 7 + dy, 2, '#fffdf4');
      return applyOutline(c);
    }
    case PROJECTILE_TYPES.FIREBALL:
    case PROJECTILE_TYPES.HELLFIRE_ORB: {
      const big = type === PROJECTILE_TYPES.HELLFIRE_ORB;
      const sz = big ? 18 : 14;
      const mid = sz / 2;
      const { c, ctx } = makeCanvas(sz, sz);
      circ(ctx, mid, mid, big ? 6 : 4, big ? '#b81028' : '#d83818');
      circ(ctx, mid + 1, mid, big ? 4 : 3, '#ff8824');
      circ(ctx, mid + 1, mid, big ? 2 : 2, f % 2 === 0 ? '#fff8a0' : '#ffd050');
      // Trailing flame wisps
      rect(ctx, 2, mid - 2 + (f % 2), 4, 2, '#ff5020');
      rect(ctx, 1, mid + 1 - (f % 2), 3, 2, '#c81c28');
      return applyOutline(c);
    }
    case PROJECTILE_TYPES.AXE_ENEMY: {
      const { c, ctx } = makeCanvas(18, 18);
      // Spinning battleaxe 4 quadrants
      const a = (f * Math.PI) / 2;
      const cx = 9;
      const cy = 9;
      const ux = Math.round(Math.cos(a) * 6);
      const uy = Math.round(Math.sin(a) * 6);
      line(ctx, cx - ux, cy - uy, cx + ux, cy + uy, '#7a4a24', 2);
      circ(ctx, cx + ux * 0.6, cy + uy * 0.6, 4, '#94a8c4');
      circ(ctx, cx + ux * 0.8, cy + uy * 0.8, 2, '#ffffff');
      return applyOutline(c);
    }
    case PROJECTILE_TYPES.HYDRO_ORB: {
      const { c, ctx } = makeCanvas(14, 14);
      circ(ctx, 7, 7, 4, '#0c78b8');
      circ(ctx, 7, 7, 3, '#20d0ff');
      px(ctx, 6, 5, '#ffffff');
      px(ctx, 8, 8, f % 2 === 0 ? '#a8ffff' : '#38b8f0');
      return applyOutline(c);
    }
    case PROJECTILE_TYPES.DARK_ORB: {
      const { c, ctx } = makeCanvas(16, 16);
      circ(ctx, 8, 8, 5, '#4c0c78');
      circ(ctx, 8, 8, 3, '#b828ff');
      circ(ctx, 8, 8, 2, f % 2 === 0 ? '#ffd0ff' : '#e078ff');
      return applyOutline(c);
    }
    case PROJECTILE_TYPES.FEATHER_DART: {
      const { c, ctx } = makeCanvas(16, 10);
      rect(ctx, 2, 4, 11, 2, '#882848');
      rect(ctx, 4, 3, 9, 4, '#c83c5c');
      rect(ctx, 11, 4, 4, 2, '#fff0c8');
      return applyOutline(c);
    }
    case PROJECTILE_TYPES.MINI_SCYTHE: {
      const { c, ctx } = makeCanvas(18, 18);
      const a = (f * Math.PI) / 2;
      const cx = 9;
      const cy = 9;
      for (let i = -3; i <= 3; i++) {
        const ang = a + i * 0.45;
        rect(ctx, cx + Math.cos(ang) * 6 - 1, cy + Math.sin(ang) * 6 - 1, 3, 3, i > 0 ? '#e8f4ff' : '#889cb8');
      }
      circ(ctx, cx, cy, 2, '#a855f7');
      return applyOutline(c);
    }
    case PROJECTILE_TYPES.BAT_SWARM: {
      const { c, ctx } = makeCanvas(18, 14);
      const flap = f % 2 === 0 ? -2 : 2;
      line(ctx, 9, 7, 2, 7 + flap, '#681028', 2);
      line(ctx, 9, 7, 16, 7 + flap, '#681028', 2);
      circ(ctx, 9, 7, 3, '#9a1834');
      px(ctx, 8, 6, '#ff3048');
      px(ctx, 10, 6, '#ff3048');
      return applyOutline(c);
    }
    case PROJECTILE_TYPES.BLOOD_METEOR: {
      const { c, ctx } = makeCanvas(18, 18);
      circ(ctx, 9, 10, 5, '#7c0c1c');
      circ(ctx, 9, 10, 4, '#dc1e38');
      circ(ctx, 9, 11, 2, '#ff9860');
      rect(ctx, 7, 2 + (f % 2), 4, 5, '#e82840');
      return applyOutline(c);
    }
    case PROJECTILE_TYPES.ECLIPSE_BEAM: {
      const { c, ctx } = makeCanvas(28, 16);
      rect(ctx, 0, 2, 28, 12, '#880c24');
      rect(ctx, 0, 4, 28, 8, '#ff2648');
      rect(ctx, 0, 6, 28, 4, f % 2 === 0 ? '#fff0c8' : '#ff9898');
      return c;
    }
    case PROJECTILE_TYPES.SHOCKWAVE: {
      const { c, ctx } = makeCanvas(18, 16);
      rect(ctx, 3, 8, 12, 7, '#7c52a8');
      rect(ctx, 5, 4 + (f % 2), 8, 10, '#c488ff');
      rect(ctx, 7, 6, 4, 7, '#ffffff');
      return applyOutline(c);
    }
    case PROJECTILE_TYPES.SKULL_ORB: {
      const { c, ctx } = makeCanvas(16, 16);
      circ(ctx, 8, 7, 5, '#e8e2d0');
      rect(ctx, 5, 11, 6, 3, '#c4bca6');
      rect(ctx, 5, 6, 2, 2, '#1a0818');
      rect(ctx, 9, 6, 2, 2, '#1a0818');
      px(ctx, 6, 7, '#c040ff');
      px(ctx, 10, 7, '#c040ff');
      return applyOutline(c);
    }
    default: {
      const { c, ctx } = makeCanvas(12, 12);
      circ(ctx, 6, 6, 4, '#ff3858');
      circ(ctx, 6, 6, 2, '#fff0b0');
      return applyOutline(c);
    }
  }
}

// ============================================================================
// Init & Public Draw Functions
// ============================================================================
const BUILDERS = {
  [ENEMY_TYPES.ZOMBIE]: buildZombie,
  [ENEMY_TYPES.SKELETON]: buildSkeleton,
  [ENEMY_TYPES.BAT]: buildBat,
  [ENEMY_TYPES.MEDUSA_HEAD]: buildMedusaHead,
  [ENEMY_TYPES.AXE_KNIGHT]: buildAxeKnight,
  [ENEMY_TYPES.BONE_PILLAR]: buildBonePillar,
  [ENEMY_TYPES.FLEA_MAN]: buildFleaMan,
  [ENEMY_TYPES.GHOST]: buildGhost,
  [ENEMY_TYPES.MERMAN]: buildMerman,
  [ENEMY_TYPES.GARGOYLE]: buildGargoyle,
  [ENEMY_TYPES.CLOCKWORK_KNIGHT]: buildClockworkKnight,
  [ENEMY_TYPES.CULTIST]: buildCultist,
};

const ENEMY_PROJ_TYPES = [
  PROJECTILE_TYPES.BONE,
  PROJECTILE_TYPES.FIREBALL,
  PROJECTILE_TYPES.AXE_ENEMY,
  PROJECTILE_TYPES.HYDRO_ORB,
  PROJECTILE_TYPES.DARK_ORB,
  PROJECTILE_TYPES.FEATHER_DART,
  PROJECTILE_TYPES.MINI_SCYTHE,
  PROJECTILE_TYPES.HELLFIRE_ORB,
  PROJECTILE_TYPES.BAT_SWARM,
  PROJECTILE_TYPES.BLOOD_METEOR,
  PROJECTILE_TYPES.ECLIPSE_BEAM,
  PROJECTILE_TYPES.SHOCKWAVE,
  PROJECTILE_TYPES.SKULL_ORB,
];

export function initEnemySprites() {
  if (initialized) return;
  initialized = true;

  const baseStates = ['idle', 'move', 'attack', 'hurt'];
  for (const [type, builder] of Object.entries(BUILDERS)) {
    const states = type === ENEMY_TYPES.GARGOYLE ? [...baseStates, 'statue'] : baseStates;
    for (const st of states) {
      for (let f = 0; f < 4; f++) {
        enemyCache.set(`${type}:${st}:${f}`, builder(st, f));
      }
    }
  }

  for (const pt of ENEMY_PROJ_TYPES) {
    for (let f = 0; f < 4; f++) {
      projCache.set(`${pt}:${f}`, buildProjectile(pt, f));
    }
  }
}

/**
 * Draw an enemy sprite anchored at bottom-center (x, y).
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} type - ENEMY_TYPES value
 * @param {string} state - 'idle' | 'move' | 'attack' | 'hurt' | 'statue'
 * @param {number} frame - integer animation frame
 * @param {number} x - bottom-center X
 * @param {number} y - bottom-center Y
 * @param {number} facing - 1 (right) or -1 (left)
 * @param {boolean} flash - white hit-flash silhouette
 */
export function drawEnemy(ctx, type, state, frame, x, y, facing = 1, flash = false) {
  if (!initialized) initEnemySprites();
  const validType = BUILDERS[type] ? type : ENEMY_TYPES.ZOMBIE;
  const normState = normalizeState(state, validType);
  const f = Math.abs(Math.floor(frame || 0)) & 3;
  const sprite = enemyCache.get(`${validType}:${normState}:${f}`) || enemyCache.get(`${validType}:idle:0`);
  if (!sprite) return;

  const img = flash ? getFlashSprite(sprite) : sprite;
  const dx = Math.round(x);
  const dy = Math.round(y);
  const dir = facing < 0 ? -1 : 1;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(dx, dy);
  if (dir < 0) ctx.scale(-1, 1);
  ctx.drawImage(img, -Math.round(img.width / 2), -img.height);
  ctx.restore();
}

/**
 * Draw an enemy/boss projectile sprite anchored at center (x, y).
 */
export function drawEnemyProjectile(ctx, type, x, y, facing = 1, frame = 0) {
  if (!initialized) initEnemySprites();
  const f = Math.abs(Math.floor(frame || 0)) & 3;
  let sprite = projCache.get(`${type}:${f}`);
  if (!sprite) {
    sprite = buildProjectile(type, f);
    projCache.set(`${type}:${f}`, sprite);
  }
  const dx = Math.round(x);
  const dy = Math.round(y);
  const dir = facing < 0 ? -1 : 1;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(dx, dy);
  if (dir < 0) ctx.scale(-1, 1);
  ctx.drawImage(sprite, -Math.round(sprite.width / 2), -Math.round(sprite.height / 2));
  ctx.restore();
}
