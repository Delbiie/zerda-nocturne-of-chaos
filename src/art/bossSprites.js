// ============================================================================
// Zerda: Nocturne of Chaos — 5 Monumental Castlevania Stage Bosses
// Sculpted 16-bit gothic pixel-art sprites (~76x78 to 116x98) with organic
// tapered limbs, curved horns, scalloped bat wings, multi-tone shading &
// crisp 1px gothic outlines. Anchor: (x, y) = bottom-center of boss AABB.
// ============================================================================

import { BOSS_TYPES } from '../constants.js';

let initialized = false;
const bossCache = new Map();
const flashCache = new WeakMap();

// ----------------------------------------------------------------------------
// Organic Pixel-Art Primitives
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
  const rr = Math.max(0.5, r);
  ctx.fillStyle = color;
  const r2 = rr * rr;
  const ir = Math.ceil(rr);
  for (let dy = -ir; dy <= ir; dy++) {
    const inside = r2 - dy * dy;
    if (inside < 0) continue;
    const span = Math.floor(Math.sqrt(inside));
    ctx.fillRect(Math.round(cx - span), Math.round(cy + dy), span * 2 + 1, 1);
  }
}

function ellipse(ctx, cx, cy, rx, ry, color) {
  ctx.fillStyle = color;
  const iry = Math.ceil(ry);
  for (let dy = -iry; dy <= iry; dy++) {
    const ny = dy / Math.max(0.5, ry);
    if (ny * ny > 1) continue;
    const span = Math.floor(Math.sqrt(1 - ny * ny) * rx);
    ctx.fillRect(Math.round(cx - span), Math.round(cy + dy), span * 2 + 1, 1);
  }
}

function line(ctx, x0, y0, x1, y1, color, thick = 2) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const steps = Math.max(Math.abs(dx), Math.abs(dy), 1);
  ctx.fillStyle = color;
  const off = Math.floor(thick / 2);
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(x0 + (dx * i) / steps) - off;
    const y = Math.round(y0 + (dy * i) / steps) - off;
    ctx.fillRect(x, y, thick, thick);
  }
}

// Smoothly tapering quadratic Bezier curve — organic horns, limbs, claws, tails
function taperCurve(ctx, x0, y0, cx, cy, x1, y1, r0, r1, color) {
  const dist = Math.hypot(cx - x0, cy - y0) + Math.hypot(x1 - cx, y1 - cy);
  const steps = Math.max(8, Math.ceil(dist * 1.4));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    const x = mt * mt * x0 + 2 * mt * t * cx + t * t * x1;
    const y = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
    const r = r0 + (r1 - r0) * t;
    if (r <= 0.7) {
      px(ctx, x, y, color);
    } else {
      circ(ctx, x, y, r, color);
    }
  }
}

// 3-tone shaded curved anatomical limb (shadow base, midtone core, top-left rim)
function shadedLimb(ctx, x0, y0, cx, cy, x1, y1, r0, r1, dark, mid, light) {
  taperCurve(ctx, x0, y0, cx, cy, x1, y1, r0, r1, dark);
  taperCurve(ctx, x0 - 0.6, y0 - 0.6, cx - 0.6, cy - 0.6, x1 - 0.4, y1 - 0.4, Math.max(0.5, r0 * 0.74), Math.max(0.4, r1 * 0.7), mid);
  if (light) {
    taperCurve(ctx, x0 - 1.2, y0 - 1.2, cx - 1.2, cy - 1.2, x1 - 0.8, y1 - 0.8, Math.max(0.4, r0 * 0.36), Math.max(0.3, r1 * 0.3), light);
  }
}

// Splayed 3- or 4-talon organic claw hand / demon foot
function drawClawHand(ctx, x, y, dirX, dirY, palmDark, palmLight, clawCol, scale = 1, count = 4) {
  circ(ctx, x, y, 3.2 * scale, palmDark);
  circ(ctx, x - 0.5, y - 0.7, 2.0 * scale, palmLight);
  const baseAng = Math.atan2(dirY, dirX);
  const spread = count === 3 ? 0.52 : 0.44;
  for (let i = 0; i < count; i++) {
    const offset = (i - (count - 1) / 2) * spread;
    const a = baseAng + offset;
    const len = (5.5 + (i === 1 || i === 2 ? 1.8 : 0)) * scale;
    const mx = x + Math.cos(a) * len * 0.55;
    const my = y + Math.sin(a) * len * 0.55 - 1.2 * scale;
    const ex = x + Math.cos(a + (dirX >= 0 ? 0.25 : -0.25)) * len;
    const ey = y + Math.sin(a + (dirX >= 0 ? 0.25 : -0.25)) * len + 1.2 * scale;
    taperCurve(ctx, x + Math.cos(a) * 1.5, y + Math.sin(a) * 1.5, mx, my, ex, ey, 1.3 * scale, 0.4, clawCol);
  }
}

function poly(ctx, pts, color) {
  if (pts.length < 3) return;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [, y] of pts) {
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  minY = Math.max(0, Math.floor(minY));
  maxY = Math.min(ctx.canvas.height - 1, Math.ceil(maxY));
  ctx.fillStyle = color;
  for (let y = minY; y <= maxY; y++) {
    const xs = [];
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[(i + 1) % pts.length];
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
        xs.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
      }
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i < xs.length - 1; i += 2) {
      const xStart = Math.round(xs[i]);
      const xEnd = Math.round(xs[i + 1]);
      if (xEnd >= xStart) ctx.fillRect(xStart, y, xEnd - xStart + 1, 1);
    }
  }
}

// Gothic scalloped bat-dragon wing with curved bone arms, ribbed membrane & concave arches
function drawGothicWing(ctx, ox, oy, side, flap, scale, cols) {
  const s = side;
  const sc = scale;
  // Wing shoulder -> elbow -> wing-wrist -> outer tip
  const ex = ox + s * 16 * sc;
  const ey = oy - (14 - flap * 0.35) * sc;
  const wx = ox + s * 31 * sc;
  const wy = oy - (22 - flap * 0.65) * sc;
  const tipX = ox + s * 49 * sc;
  const tipY = oy - (12 - flap * 1.15) * sc;

  // 3 downward curving wing-finger tips with scalloped concave arches between them
  const f1x = ox + s * 44 * sc;
  const f1y = oy + (16 + flap * 0.55) * sc;
  const f2x = ox + s * 31 * sc;
  const f2y = oy + (21 + flap * 0.35) * sc;
  const f3x = ox + s * 17 * sc;
  const f3y = oy + (23 + flap * 0.15) * sc;

  // Concave arch midpoints (gives authentic Castlevania bat-wing silhouette!)
  const a1x = (tipX + f1x) * 0.5 - s * 4 * sc;
  const a1y = (tipY + f1y) * 0.5 - 2 * sc;
  const a2x = (f1x + f2x) * 0.5;
  const a2y = Math.min(f1y, f2y) - 6 * sc;
  const a3x = (f2x + f3x) * 0.5;
  const a3y = Math.min(f2y, f3y) - 7 * sc;
  const a4x = (f3x + ox) * 0.5;
  const a4y = oy + 12 * sc;

  // Dark outer membrane
  poly(ctx, [
    [ox, oy],
    [ex, ey],
    [wx, wy],
    [tipX, tipY],
    [a1x, a1y],
    [f1x, f1y],
    [a2x, a2y],
    [f2x, f2y],
    [a3x, a3y],
    [f3x, f3y],
    [a4x, a4y],
    [ox, oy + 14 * sc],
  ], cols.memDark);

  // Midtone inner membrane shading
  poly(ctx, [
    [ox + s * 3 * sc, oy + 2 * sc],
    [ex, ey + 3 * sc],
    [wx, wy + 4 * sc],
    [tipX - s * 5 * sc, tipY + 4 * sc],
    [f1x - s * 4 * sc, f1y - 5 * sc],
    [a2x, a2y - 2 * sc],
    [f2x - s * 2 * sc, f2y - 6 * sc],
    [a3x, a3y - 2 * sc],
    [f3x, f3y - 6 * sc],
    [ox + s * 3 * sc, oy + 10 * sc],
  ], cols.memMid);

  // Bright inner membrane glow / veins near leading bone
  if (cols.memBright) {
    poly(ctx, [
      [ex, ey + 4 * sc],
      [wx, wy + 5 * sc],
      [wx + s * 11 * sc, wy + 11 * sc],
      [ex + s * 4 * sc, oy + 8 * sc],
    ], cols.memBright);
  }

  // Wing finger ribs fanning from wrist to finger tips
  taperCurve(ctx, wx, wy, (wx + f1x) * 0.5 + s * 2, (wy + f1y) * 0.5 - 2, f1x, f1y, 1.8 * sc, 0.5, cols.rib);
  taperCurve(ctx, wx, wy, (wx + f2x) * 0.5 + s * 1, (wy + f2y) * 0.5, f2x, f2y, 1.7 * sc, 0.5, cols.rib);
  taperCurve(ctx, ex, ey, (ex + f3x) * 0.5 + s * 1, (ey + f3y) * 0.5, f3x, f3y, 1.6 * sc, 0.5, cols.rib);

  // Leading muscular/bony wing arm (3-tone shaded!)
  shadedLimb(ctx, ox, oy, ex, ey, wx, wy, 3.6 * sc, 2.6 * sc, cols.boneDark, cols.boneMid, cols.boneLight);
  shadedLimb(ctx, wx, wy, (wx + tipX) * 0.5, (wy + tipY) * 0.5 - 3 * sc, tipX, tipY, 2.5 * sc, 0.8 * sc, cols.boneDark, cols.boneMid, cols.boneLight);

  // Curved gothic wing-wrist thumb claw spur
  taperCurve(ctx, wx, wy, wx + s * 1 * sc, wy - 6 * sc, wx + s * 5 * sc, wy - 8 * sc, 1.7 * sc, 0.4, cols.claw);
}

function applyOutline(canvas, outlineColor = '#0a0510') {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  const d = ctx.getImageData(0, 0, w, h).data;
  const out = makeCanvas(w, h);
  const oCtx = out.ctx;
  oCtx.fillStyle = outlineColor;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 40) continue;
      if (
        (x > 0 && d[(y * w + x - 1) * 4 + 3] > 120) ||
        (x < w - 1 && d[(y * w + x + 1) * 4 + 3] > 120) ||
        (y > 0 && d[((y - 1) * w + x) * 4 + 3] > 120) ||
        (y < h - 1 && d[((y + 1) * w + x) * 4 + 3] > 120)
      ) {
        oCtx.fillRect(x, y, 1, 1);
      }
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

function normalizeBossState(state) {
  if (!state) return 'idle';
  const s = String(state).toLowerCase();
  if (s === 'hurt' || s === 'stun' || s === 'hit' || s === 'defeated' || s === 'dead') return 'hurt';
  if (s === 'special' || s === 'cast' || s === 'beam' || s === 'roar' || s === 'transform' || s === 'teleport' || s === 'summon' || s === 'breath' || s === 'tidal') return 'special';
  if (s === 'attack' || s === 'slam' || s === 'cleave' || s === 'sweep' || s === 'swoop' || s === 'bite' || s === 'lunge' || s === 'charge') return 'attack';
  if (s === 'move' || s === 'walk' || s === 'fly' || s === 'jump' || s === 'leap' || s === 'hover') return 'move';
  return 'idle';
}

// ============================================================================
// 1. BONE COLOSSUS (92x86) — Giant Armored Skeletal Knight & Bone Halberd
// ============================================================================
function buildBoneColossus(state, frame, phase) {
  const { c, ctx } = makeCanvas(92, 86);
  const f = frame % 4;
  const bob = state === 'move' ? (f % 2 === 0 ? -2 : 1) : (f === 1 ? -1 : 0);
  const step = state === 'move' ? (f === 1 ? 5 : f === 3 ? -5 : 0) : 0;
  const enraged = phase >= 2;
  const eyeCol = enraged ? '#ff3068' : '#c048ff';
  const auraCol = enraged ? '#ff2048' : '#9430f0';
  const cx = 44;

  // Flowing tattered gothic cloak behind
  const capeSway = f === 1 ? -4 : f === 3 ? 4 : 0;
  poly(ctx, [
    [cx - 18, 25 + bob], [cx + 14, 25 + bob],
    [cx + 22 + capeSway, 74], [cx + 12 + capeSway, 66], [cx + 4 + capeSway, 78],
    [cx - 6 + capeSway, 68], [cx - 16 + capeSway, 79], [cx - 28 + capeSway, 70],
  ], '#221032');
  poly(ctx, [
    [cx - 14, 27 + bob], [cx + 10, 27 + bob],
    [cx + 14 + capeSway, 65], [cx - 2 + capeSway, 70], [cx - 18 + capeSway, 67],
  ], '#3c1e5a');

  // Organic curved armored skeletal legs (thigh -> knee -> greave -> sabaton)
  // Back leg
  shadedLimb(ctx, cx + 6, 52 + bob, cx + 11 + step * 0.5, 62, cx + 10 + step, 79, 5.2, 4.0, '#222434', '#3c425c', '#5e688c');
  poly(ctx, [[cx + 6 + step, 78], [cx + 18 + step, 79], [cx + 20 + step, 83], [cx + 5 + step, 83]], '#34384e');
  circ(ctx, cx + 11 + step * 0.5, 64, 4.2, '#b8b09c');
  // Front leg
  shadedLimb(ctx, cx - 7, 52 + bob, cx - 12 - step * 0.5, 62, cx - 10 - step, 79, 5.6, 4.4, '#2a2e42', '#4c5474', '#7e8ab4');
  poly(ctx, [[cx - 14 - step, 78], [cx - 2 - step, 79], [cx - step, 83], [cx - 15 - step, 83]], '#48506e');
  circ(ctx, cx - 11 - step * 0.5, 64, 4.5, '#e8e2d0');
  px(ctx, cx - 12 - step * 0.5, 63, '#ffffff');

  // Sculpted Gothic Pelvis, Belt & Crimson Tattered Tabard
  ellipse(ctx, cx, 50 + bob, 14, 6, '#2a2c40');
  ellipse(ctx, cx, 49 + bob, 11, 4, '#4c526e');
  poly(ctx, [[cx - 5, 48 + bob], [cx + 5, 48 + bob], [cx + 7, 65 + bob], [cx, 61 + bob], [cx - 7, 66 + bob]], '#8c1430');
  poly(ctx, [[cx - 3, 49 + bob], [cx + 3, 49 + bob], [cx + 4, 60 + bob], [cx - 4, 60 + bob]], '#cc2444');
  // Gold filigree waist clasp
  ellipse(ctx, cx, 48 + bob, 13, 2.2, '#b88628');
  circ(ctx, cx, 48 + bob, 3, '#f6d058');

  // Sculpted Curved Ribcage Torso with Glowing Violet Soul Furnace
  poly(ctx, [
    [cx - 17, 25 + bob], [cx + 17, 25 + bob],
    [cx + 11, 48 + bob], [cx - 11, 48 + bob],
  ], '#1e2030');
  ellipse(ctx, cx, 36 + bob, 11, 10, '#12061c');
  // Pulsing Soul Core inside ribcage
  circ(ctx, cx, 36 + bob, 6.5 + (f % 2), auraCol);
  circ(ctx, cx, 36 + bob, 3.5, '#f4dcff');
  // Curved anatomical bone ribs wrapping around the glowing furnace
  for (let i = 0; i < 3; i++) {
    const ry = 29 + i * 5 + bob;
    taperCurve(ctx, cx - 14, ry - 1, cx - 8, ry + 2, cx - 3, ry + 1, 2.0, 1.1, '#ece6d4');
    taperCurve(ctx, cx + 14, ry - 1, cx + 8, ry + 2, cx + 3, ry + 1, 2.0, 1.1, '#cfc8b4');
  }

  // Enormous Curved Spiked Gothic Pauldrons
  ellipse(ctx, cx - 17, 27 + bob, 9.5, 7.5, '#32384e');
  ellipse(ctx, cx - 18, 25 + bob, 7, 5, '#5c668a');
  ellipse(ctx, cx - 19, 23 + bob, 3.5, 2.2, '#9eb0dc');
  taperCurve(ctx, cx - 21, 23 + bob, cx - 28, 17 + bob, cx - 31, 10 + bob, 3.0, 0.5, '#f0ead8');
  ellipse(ctx, cx + 17, 27 + bob, 9.5, 7.5, '#262a3c');
  ellipse(ctx, cx + 16, 25 + bob, 7, 5, '#4a5270');
  taperCurve(ctx, cx + 21, 23 + bob, cx + 27, 17 + bob, cx + 30, 11 + bob, 2.8, 0.5, '#d4ccb6');

  // Sculpted Crowned Giant Skull (cranium + cheekbones + jaw)
  ellipse(ctx, cx + 1, 14 + bob, 8.5, 7.5, '#dfd8c4');
  ellipse(ctx, cx, 12 + bob, 7, 5, '#fffcf2');
  // Sculpted cheekbones & jaw
  poly(ctx, [[cx - 5, 18 + bob], [cx + 7, 18 + bob], [cx + 5, 24 + bob], [cx - 3, 24 + bob]], '#c8c0ac');
  for (let tx = cx - 3; tx <= cx + 5; tx += 2) px(ctx, tx, 21 + bob, '#12061c');
  // Deep angled eye sockets + blazing eyes
  ellipse(ctx, cx - 2, 15 + bob, 2.5, 2, '#100418');
  ellipse(ctx, cx + 5, 15 + bob, 2.5, 2, '#100418');
  circ(ctx, cx - 2, 15 + bob, 1.3, eyeCol);
  circ(ctx, cx + 5, 15 + bob, 1.3, eyeCol);
  px(ctx, cx - 2, 15 + bob, '#ffffff');
  px(ctx, cx + 5, 15 + bob, '#ffffff');
  // Gothic Jagged Crown with curved side-horns
  poly(ctx, [[cx - 9, 10 + bob], [cx - 7, 4 + bob], [cx - 3, 8 + bob], [cx + 1, 2 + bob], [cx + 5, 8 + bob], [cx + 9, 4 + bob], [cx + 10, 10 + bob]], '#c89834');
  px(ctx, cx + 1, 3 + bob, '#fff29c');

  // Organic Armored Arms + Colossal Bone Halberd!
  if (state === 'attack') {
    const slam = f >= 2;
    if (!slam) {
      shadedLimb(ctx, cx + 16, 29 + bob, cx + 8, 18 + bob, cx - 10, 12 + bob, 4.2, 3.0, '#2e344a', '#546082', '#8a9cc4');
      line(ctx, cx + 10, 32 + bob, cx - 20, 6 + bob, '#5a3a22', 3);
      poly(ctx, [[cx - 34, 2 + bob], [cx - 14, 4 + bob], [cx - 24, 23 + bob], [cx - 38, 14 + bob]], '#d0dff2');
      taperCurve(ctx, cx - 36, 5 + bob, cx - 39, 12 + bob, cx - 26, 22 + bob, 1.6, 0.8, '#ffffff');
    } else {
      shadedLimb(ctx, cx + 15, 29 + bob, cx + 26, 36 + bob, cx + 32, 46 + bob, 4.2, 3.2, '#2e344a', '#546082', '#8a9cc4');
      line(ctx, cx + 4, 34 + bob, cx + 42, 54 + bob, '#5a3a22', 3);
      poly(ctx, [[cx + 24, 34 + bob], [cx + 45, 44 + bob], [cx + 41, 70 + bob], [cx + 26, 58 + bob]], '#b8cce4');
      taperCurve(ctx, cx + 44, 44 + bob, cx + 47, 56 + bob, cx + 41, 70 + bob, 1.8, 0.8, '#ffffff');
      taperCurve(ctx, cx + 36, 26 + bob, cx + 48, 48 + bob, cx + 42, 72 + bob, 2.4, 0.8, auraCol);
    }
  } else if (state === 'special') {
    shadedLimb(ctx, cx - 16, 29 + bob, cx - 26, 38 + bob, cx - 24, 48 + bob, 4.0, 2.8, '#2e344a', '#546082', '#8a9cc4');
    shadedLimb(ctx, cx + 16, 29 + bob, cx + 26, 28 + bob, cx + 32, 34 + bob, 4.2, 3.0, '#2e344a', '#546082', '#8a9cc4');
    line(ctx, cx + 24, 76 + bob, cx + 26, 14 + bob, '#5a3a22', 3);
    poly(ctx, [[cx + 26, 12 + bob], [cx + 44, 18 + bob], [cx + 39, 36 + bob], [cx + 26, 30 + bob]], '#c8daf0');
    circ(ctx, cx + 34, 34 + bob, 8.5 + (f % 2) * 2, auraCol);
    circ(ctx, cx + 34, 34 + bob, 4.2, '#ffffff');
  } else {
    shadedLimb(ctx, cx - 16, 29 + bob, cx - 24, 40 + bob, cx - 20, 50 + bob, 4.0, 2.8, '#2a3044', '#4a5472', '#7a88b0');
    drawClawHand(ctx, cx - 20, 51 + bob, -0.3, 1, '#3c445e', '#7886b0', '#e8e2d0', 0.9, 3);
    shadedLimb(ctx, cx + 16, 29 + bob, cx + 24, 36 + bob, cx + 22, 42 + bob, 4.2, 3.0, '#2e344a', '#546082', '#8a9cc4');
    line(ctx, cx + 20, 80 + bob, cx + 25, 10 + bob, '#5a3a22', 3);
    poly(ctx, [[cx + 25, 10 + bob], [cx + 44, 17 + bob], [cx + 40, 36 + bob], [cx + 25, 29 + bob]], '#9eb2ce');
    taperCurve(ctx, cx + 43, 17 + bob, cx + 45, 26 + bob, cx + 40, 36 + bob, 1.8, 0.7, '#ffffff');
    circ(ctx, cx + 22, 42 + bob, 3.8, '#68749c');
  }

  return applyOutline(c);
}

// ============================================================================
// 2. ARCH-GARGOYLE MALAKOR (98x84) — Winged Crimson-Stone Demon Lord
// ============================================================================
function buildArchGargoyle(state, frame, phase) {
  const { c, ctx } = makeCanvas(98, 84);
  const f = frame % 4;
  const hover = f === 1 ? -3 : f === 3 ? 2 : 0;
  const wingFlap = f === 0 ? -9 : f === 1 ? -3 : f === 2 ? 7 : 1;
  const cx = 49;

  // Colossal Scalloped Crimson-Stone Demon Wings!
  const wingCols = {
    memDark: '#4e1024',
    memMid: '#7e1e38',
    memBright: '#aa2c4a',
    rib: '#3a1020',
    boneDark: '#362834',
    boneMid: '#644c5e',
    boneLight: '#96788e',
    claw: '#f0dec4',
  };
  drawGothicWing(ctx, cx - 7, 30 + hover, -1, wingFlap, 0.88, wingCols);
  drawGothicWing(ctx, cx + 7, 30 + hover, 1, wingFlap, 0.88, wingCols);

  // Whipping Barbed Demon Tail
  shadedLimb(ctx, cx - 2, 50 + hover, cx - 22, 62 + hover, cx - 12, 74 + hover, 3.2, 1.2, '#3a2834', '#644858', '#8a667a');
  poly(ctx, [[cx - 14, 71 + hover], [cx - 3, 75 + hover], [cx - 12, 79 + hover]], '#e02840');

  // Sculpted Muscular Crimson-Granite Torso with Molten Cracks
  ellipse(ctx, cx, 35 + hover, 13, 12, '#4a3444');
  ellipse(ctx, cx, 33 + hover, 10.5, 9, '#765468');
  ellipse(ctx, cx - 4, 31 + hover, 5, 4, '#9c7288');
  ellipse(ctx, cx + 4, 31 + hover, 5, 4, '#92687e');
  // Narrow muscular waist & ribs
  ellipse(ctx, cx, 47 + hover, 8.5, 6.5, '#463240');
  ellipse(ctx, cx, 46 + hover, 6.5, 4.5, '#684a5c');
  // Glowing molten magma veins in chest
  taperCurve(ctx, cx, 30 + hover, cx - 3, 37 + hover, cx - 4, 44 + hover, 1.4, 0.5, '#ff4820');
  taperCurve(ctx, cx, 31 + hover, cx + 4, 36 + hover, cx + 5, 42 + hover, 1.2, 0.5, '#ff9828');
  px(ctx, cx, 32 + hover, '#fff098');

  // Organic Digitigrade Demon Legs & Splayed Talons
  for (const side of [-1, 1]) {
    const lx = cx + side * 7;
    shadedLimb(ctx, lx, 50 + hover, lx + side * 8, 57 + hover, lx + side * 4, 65 + hover, 4.2, 2.8, '#3e2c38', '#684c5e', '#927084');
    shadedLimb(ctx, lx + side * 4, 65 + hover, lx + side * 7, 70 + hover, lx + side * 6, 73 + hover, 2.6, 2.0, '#3e2c38', '#684c5e', null);
    drawClawHand(ctx, lx + side * 6, 74 + hover, side * 0.4, 1, '#4a3444', '#7a586c', '#ece2cc', 0.85, 3);
  }

  // Sculpted Horned Demon Head
  ellipse(ctx, cx, 18 + hover, 8.5, 7.5, '#543c4c');
  ellipse(ctx, cx, 17 + hover, 6.8, 5.5, '#866478');
  // Sweeping Ram-Demon Curved Horns
  taperCurve(ctx, cx - 6, 14 + hover, cx - 18, 9 + hover, cx - 22, 2 + hover, 3.2, 0.6, '#2a1c26');
  taperCurve(ctx, cx - 6, 13 + hover, cx - 17, 8 + hover, cx - 22, 2 + hover, 1.6, 0.4, '#6a5064');
  taperCurve(ctx, cx + 6, 14 + hover, cx + 18, 9 + hover, cx + 22, 2 + hover, 3.2, 0.6, '#2a1c26');
  taperCurve(ctx, cx + 6, 13 + hover, cx + 17, 8 + hover, cx + 22, 2 + hover, 1.6, 0.4, '#6a5064');
  // Gold crown crest
  poly(ctx, [[cx - 5, 12 + hover], [cx - 3, 8 + hover], [cx, 11 + hover], [cx + 3, 8 + hover], [cx + 5, 12 + hover]], '#e8b438');
  // Blazing Amber-Crimson Eyes
  rect(ctx, cx - 5, 16 + hover, 4, 2, '#ff2030');
  rect(ctx, cx + 2, 16 + hover, 4, 2, '#ff2030');
  px(ctx, cx - 4, 16 + hover, '#fff078');
  px(ctx, cx + 3, 16 + hover, '#fff078');

  // Flame Breath Maw & Muscular Clawed Arms
  if (state === 'special' || state === 'attack') {
    ellipse(ctx, cx, 23 + hover, 5.5, 3.5, '#18050c');
    ellipse(ctx, cx, 23 + hover, 3.5, 2.2, '#ff6424');
    px(ctx, cx, 23 + hover, '#fff6a8');
    shadedLimb(ctx, cx - 11, 30 + hover, cx - 22, 36 + hover, cx - 20, 44 + hover, 4.0, 2.6, '#44303e', '#765468', '#9e788e');
    drawClawHand(ctx, cx - 20, 44 + hover, -0.5, 0.8, '#543c4c', '#88647a', '#fff0d0', 0.9, 3);
    shadedLimb(ctx, cx + 11, 30 + hover, cx + 22, 32 + hover, cx + 28, 38 + hover, 4.2, 2.8, '#44303e', '#765468', '#9e788e');
    drawClawHand(ctx, cx + 28, 38 + hover, 1, 0.2, '#543c4c', '#88647a', '#fff0d0', 1.05, 4);
  } else {
    for (const side of [-1, 1]) {
      shadedLimb(ctx, cx + side * 11, 30 + hover, cx + side * 20, 36 + hover, cx + side * 17, 45 + hover, 3.8, 2.5, '#44303e', '#765468', '#9e788e');
      drawClawHand(ctx, cx + side * 17, 46 + hover, side * 0.3, 1, '#543c4c', '#88647a', '#ece2cc', 0.9, 3);
    }
  }

  return applyOutline(c);
}

// ============================================================================
// 3. ABYSSAL LEVIATHAN (94x86) — Multi-Horned Bioluminescent Sea-Crypt Horror
// ============================================================================
function buildAbyssalLeviathan(state, frame, phase) {
  const { c, ctx } = makeCanvas(94, 86);
  const f = frame % 4;
  const sway = f === 1 ? 3 : f === 3 ? -3 : 0;
  const jawOpen = state === 'attack' || state === 'special';

  // Foaming bioluminescent subterranean water surge at base
  ellipse(ctx, 46, 79, 36, 6, '#084860');
  ellipse(ctx, 46, 77, 30, 4, '#1498b8');
  for (let wx = 16; wx < 76; wx += 9) {
    const wf = ((wx + f * 5) % 12) < 6 ? 0 : 2;
    ellipse(ctx, wx, 74 + wf, 4, 1.8, '#a0faff');
  }

  // Smoothly tapered S-curve serpentine sea-dragon neck & body
  const spine = [
    { x: 42, y: 74, r: 15 },
    { x: 33 + sway * 0.3, y: 62, r: 14 },
    { x: 29 + sway * 0.7, y: 49, r: 13 },
    { x: 35 + sway, y: 36, r: 12 },
    { x: 46 + sway, y: 25, r: 11 },
  ];
  // Glowing wavy dorsal sail fin behind spine
  for (let i = 0; i < spine.length; i++) {
    const s = spine[i];
    const finLen = 11 + (i % 2) * 5;
    const wave = (i + f) % 2 === 0 ? -2 : 2;
    poly(ctx, [
      [s.x - s.r + 3, s.y - 5],
      [s.x - s.r - finLen, s.y - 7 + wave],
      [s.x - s.r - finLen * 0.6, s.y + 1 + wave],
      [s.x - s.r + 3, s.y + 6],
    ], '#0d7e92');
    taperCurve(ctx, s.x - s.r + 2, s.y - 3, s.x - s.r - finLen * 0.5, s.y - 6 + wave, s.x - s.r - finLen, s.y - 7 + wave, 1.4, 0.4, '#64ffff');
  }
  // Layered shaded serpent coils + armored pale cyan belly plates
  for (const s of spine) {
    ellipse(ctx, s.x, s.y, s.r, s.r * 0.88, '#0b3648');
    ellipse(ctx, s.x + 2, s.y - 1, s.r - 3, (s.r - 3) * 0.85, '#16687c');
    ellipse(ctx, s.x + 6, s.y + 1, Math.max(4, s.r - 7), Math.max(3, s.r - 8), '#48c2cc');
    px(ctx, s.x - 2, s.y - 3, '#30a4b2');
  }

  // Sculpted Predatory Sea-Dragon Head (facing right!)
  const hx = 52 + sway;
  const hy = 21;
  // Twin curved sea-dragon horns
  taperCurve(ctx, hx - 4, hy - 6, hx - 16, hy - 18, hx - 26, hy - 14, 3.6, 0.6, '#5ea8b0');
  taperCurve(ctx, hx - 4, hy - 7, hx - 16, hy - 18, hx - 26, hy - 14, 1.6, 0.4, '#d8ffff');
  taperCurve(ctx, hx - 7, hy - 1, hx - 18, hy - 6, hx - 25, hy - 2, 2.4, 0.5, '#428e98');

  // Organic tapered dragon snout & brow
  ellipse(ctx, hx + 2, hy - 2, 12, 7.5, '#125468');
  ellipse(ctx, hx + 3, hy - 4, 10, 5, '#2490a0');
  poly(ctx, [[hx + 8, hy - 6], [hx + 28, hy - 2], [hx + 27, hy + 4], [hx + 8, hy + 4]], '#187284');
  poly(ctx, [[hx + 10, hy - 5], [hx + 26, hy - 2], [hx + 24, hy + 1], [hx + 10, hy]], '#44c8d4');
  // Glowing Cyan-Gold Eye under brow ridge
  ellipse(ctx, hx + 7, hy - 2, 3.2, 2.2, '#06161e');
  circ(ctx, hx + 8, hy - 2, 1.6, '#00f8ff');
  px(ctx, hx + 8, hy - 2, '#ffffff');
  // Flowing bioluminescent whisker barbels
  taperCurve(ctx, hx + 18, hy + 2, hx + 26, hy + 10, hx + 31, hy + 7 + (f % 2) * 3, 1.3, 0.4, '#44f0ff');

  // Snapping Razor-Fanged Jaws!
  const drop = jawOpen ? 10 : 2;
  for (let tx = hx + 11; tx <= hx + 25; tx += 4) {
    taperCurve(ctx, tx, hy + 3, tx, hy + 5, tx - 1, hy + 7, 1.2, 0.3, '#f4fbff');
  }
  if (jawOpen) {
    ellipse(ctx, hx + 13, hy + 8, 9, 5, '#071828');
    circ(ctx, hx + 15, hy + 8, 5 + (f % 2), '#00e8ff');
    circ(ctx, hx + 15, hy + 8, 2.4, '#ffffff');
  }
  poly(ctx, [[hx + 2, hy + 4 + drop], [hx + 26, hy + 5 + drop], [hx + 22, hy + 10 + drop], [hx + 4, hy + 10 + drop]], '#125468');
  poly(ctx, [[hx + 5, hy + 5 + drop], [hx + 24, hy + 6 + drop], [hx + 21, hy + 8 + drop], [hx + 6, hy + 8 + drop]], '#2a9cac');
  for (let tx = hx + 12; tx <= hx + 24; tx += 4) {
    taperCurve(ctx, tx, hy + 5 + drop, tx, hy + 3 + drop, tx + 1, hy + 2 + drop, 1.1, 0.3, '#f4fbff');
  }

  return applyOutline(c);
}

// ============================================================================
// 4. CHRONOS REAPER (88x88) — Classic Floating Death with Giant Silver Scythe
// ============================================================================
function buildChronosReaper(state, frame, phase) {
  const { c, ctx } = makeCanvas(88, 88);
  const f = frame % 4;
  const hover = f === 1 ? -3 : f === 3 ? 3 : 0;
  const cx = 42;

  // Spinning Golden Clockwork Halo Ring behind Death's cowl
  const hr = 19;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + f * 0.25;
    const rx = cx + Math.cos(a) * hr;
    const ry = 25 + hover + Math.sin(a) * hr;
    circ(ctx, rx, ry, i % 3 === 0 ? 1.8 : 1.1, i % 3 === 0 ? '#ffe478' : '#a87828');
  }

  // Organically Billowing Tattered Violet-Black Reaper Cloak
  const sway = f === 1 ? -4 : f === 3 ? 4 : 0;
  poly(ctx, [
    [cx - 15, 23 + hover], [cx + 15, 23 + hover],
    [cx + 24 + sway, 68 + hover], [cx + 16 + sway, 76 + hover], [cx + 9 + sway, 66 + hover],
    [cx + 2 + sway, 79 + hover], [cx - 7 + sway, 67 + hover],
    [cx - 16 + sway, 77 + hover], [cx - 24 + sway, 64 + hover],
  ], '#1a0e2a');
  poly(ctx, [
    [cx - 12, 25 + hover], [cx + 12, 25 + hover],
    [cx + 16 + sway, 64 + hover], [cx - 15 + sway, 64 + hover],
  ], '#3a1c58');
  // Draped cloak folds & gold embroidery trim
  taperCurve(ctx, cx - 13, 26 + hover, cx - 18 + sway * 0.5, 48 + hover, cx - 16 + sway, 68 + hover, 1.5, 0.8, '#d4a238');
  taperCurve(ctx, cx + 13, 26 + hover, cx + 18 + sway * 0.5, 48 + hover, cx + 16 + sway, 68 + hover, 1.5, 0.8, '#d4a238');

  // Shadowed Chest Opening + Curved Bone-White Ribcage
  ellipse(ctx, cx, 40 + hover, 8.5, 12, '#0c0516');
  rect(ctx, cx - 1.5, 29 + hover, 3, 20, '#b8b09c');
  for (let i = 0; i < 4; i++) {
    const ry = 31 + i * 4.5 + hover;
    taperCurve(ctx, cx - 7, ry, cx, ry + 2, cx + 7, ry, 1.4, 1.4, '#f4eee0');
  }

  // Deep Pointed Hood + Sculpted Skull!
  poly(ctx, [
    [cx - 14, 24 + hover], [cx - 11, 10 + hover], [cx, 3 + hover],
    [cx + 11, 10 + hover], [cx + 14, 24 + hover],
  ], '#28123e');
  poly(ctx, [
    [cx - 11, 22 + hover], [cx - 8, 12 + hover], [cx, 6 + hover],
    [cx + 8, 12 + hover], [cx + 11, 22 + hover],
  ], '#52267a');
  ellipse(ctx, cx, 18 + hover, 7.5, 7, '#0a0312');
  // Anatomical Death Skull
  ellipse(ctx, cx, 16.5 + hover, 5.5, 4.8, '#f0ead8');
  ellipse(ctx, cx, 15 + hover, 4.5, 3, '#ffffff');
  poly(ctx, [[cx - 3.5, 19.5 + hover], [cx + 3.5, 19.5 + hover], [cx + 2.5, 24 + hover], [cx - 2.5, 24 + hover]], '#cfc8b4');
  // Glowing Cyan/Gold Reaper Eyes
  circ(ctx, cx - 2.5, 17 + hover, 1.6, '#0d0414');
  circ(ctx, cx + 2.5, 17 + hover, 1.6, '#0d0414');
  px(ctx, cx - 2.5, 17 + hover, state === 'special' ? '#ffe850' : '#00f0ff');
  px(ctx, cx + 2.5, 17 + hover, state === 'special' ? '#ffe850' : '#00f0ff');

  // Skeletal Arms & Ornate Curved Silver Grim Scythe!
  if (state === 'attack') {
    shadedLimb(ctx, cx + 10, 32 + hover, cx + 20, 34 + hover, cx + 26, 36 + hover, 2.2, 1.6, '#a09884', '#ece6d4', '#ffffff');
    taperCurve(ctx, cx - 18, 44 + hover, cx + 10, 38 + hover, cx + 36, 32 + hover, 2.0, 2.0, '#7a5228');
    poly(ctx, [
      [cx + 20, 18 + hover], [cx + 42, 26 + hover], [cx + 40, 54 + hover],
      [cx + 31, 42 + hover], [cx + 28, 30 + hover],
    ], '#a4bcd6');
    taperCurve(ctx, cx + 21, 18 + hover, cx + 43, 27 + hover, cx + 40, 54 + hover, 2.0, 0.7, '#ffffff');
  } else {
    shadedLimb(ctx, cx - 10, 34 + hover, cx - 16, 44 + hover, cx - 12, 52 + hover, 2.2, 1.6, '#a09884', '#ece6d4', '#ffffff');
    shadedLimb(ctx, cx + 10, 32 + hover, cx + 18, 34 + hover, cx + 14, 28 + hover, 2.2, 1.6, '#a09884', '#ece6d4', '#ffffff');
    taperCurve(ctx, cx - 18, 68 + hover, cx + 2, 42 + hover, cx + 24, 14 + hover, 2.0, 2.0, '#6c4822');
    poly(ctx, [
      [cx + 21, 12 + hover], [cx + 42, 20 + hover], [cx + 36, 40 + hover],
      [cx + 28, 29 + hover], [cx + 17, 20 + hover],
    ], '#98b2ce');
    taperCurve(ctx, cx + 22, 12 + hover, cx + 43, 20 + hover, cx + 36, 40 + hover, 2.0, 0.7, '#ffffff');
  }

  // Orbiting Miniature Spectral Scythes
  for (let m = 0; m < 2; m++) {
    const a = f * 1.57 + m * Math.PI;
    const mx = Math.round(cx + Math.cos(a) * 33);
    const my = Math.round(44 + hover + Math.sin(a) * 14);
    circ(ctx, mx, my, 4, '#a855f7');
    taperCurve(ctx, mx - 4, my - 2, mx, my - 4, mx + 4, my + 1, 1.4, 0.5, '#eef8ff');
  }

  return applyOutline(c);
}

// ============================================================================
// 5A. LORD VLADMIR — PHASE 1 (78x78): Classic Aristocratic Vampire Sovereign
// ============================================================================
function buildVladmirPhase1(state, frame) {
  const { c, ctx } = makeCanvas(78, 78);
  const f = frame % 4;
  const hover = f === 1 ? -1 : f === 3 ? 1 : 0;
  const cx = 39;
  const openCape = state === 'attack' || state === 'special';

  // Flowing Regal Obsidian & Blood-Crimson Vampire Cape
  if (openCape) {
    // Iconic Dracula Open-Cape Spellcast Silhouette!
    poly(ctx, [
      [cx - 12, 17 + hover], [cx - 35, 23 + hover], [cx - 31, 66], [cx - 18, 74],
      [cx + 18, 74], [cx + 31, 66], [cx + 35, 23 + hover], [cx + 12, 17 + hover],
    ], '#160a1c');
    poly(ctx, [
      [cx - 10, 19 + hover], [cx - 30, 26 + hover], [cx - 26, 63], [cx - 12, 71],
      [cx + 12, 71], [cx + 26, 63], [cx + 30, 26 + hover], [cx + 10, 19 + hover],
    ], '#8c1026');
    poly(ctx, [
      [cx - 8, 23 + hover], [cx - 22, 29 + hover], [cx - 19, 60], [cx + 19, 60],
      [cx + 22, 29 + hover], [cx + 8, 23 + hover],
    ], '#c81c36');
  } else {
    const sway = f === 1 ? -2.5 : f === 3 ? 2.5 : 0;
    poly(ctx, [
      [cx - 13, 19 + hover], [cx + 13, 19 + hover],
      [cx + 22 + sway, 73], [cx + 10 + sway, 70], [cx + sway, 74], [cx - 10 + sway, 70], [cx - 22 + sway, 73],
    ], '#160a1e');
    poly(ctx, [
      [cx - 10, 21 + hover], [cx + 10, 21 + hover],
      [cx + 14 + sway, 70], [cx - 14 + sway, 70],
    ], '#2e1438');
    poly(ctx, [[cx - 10 + sway, 72], [cx, 54], [cx + 10 + sway, 72]], '#9a142a');
  }

  // Winged High Aristocratic Vampire Collar
  poly(ctx, [
    [cx - 16, 10 + hover], [cx - 6, 22 + hover], [cx + 6, 22 + hover], [cx + 16, 10 + hover],
    [cx + 12, 27 + hover], [cx - 12, 27 + hover],
  ], '#14081a');
  poly(ctx, [
    [cx - 13, 13 + hover], [cx - 5, 22 + hover], [cx + 5, 22 + hover], [cx + 13, 13 + hover],
  ], '#be1a36');

  // Tapered Noble Torso, Crimson Waistcoat, Gold Medallion & Boots
  poly(ctx, [[cx - 9, 25 + hover], [cx + 9, 25 + hover], [cx + 6, 48 + hover], [cx - 6, 48 + hover]], '#240c18');
  poly(ctx, [[cx - 6, 26 + hover], [cx + 6, 26 + hover], [cx + 4, 46 + hover], [cx - 4, 46 + hover]], '#781228');
  // White ruffled gothic cravat + gold ruby brooch
  poly(ctx, [[cx - 3.5, 25 + hover], [cx + 3.5, 25 + hover], [cx + 2, 34 + hover], [cx - 2, 34 + hover]], '#f2eef8');
  circ(ctx, cx, 28 + hover, 2.2, '#f2c644');
  px(ctx, cx, 28 + hover, '#ff2040');
  // Tailored legs & pointed noble boots
  shadedLimb(ctx, cx - 3.5, 48 + hover, cx - 4.5, 59, cx - 4.5, 72, 3.0, 2.4, '#140c1c', '#261430', '#3e244c');
  shadedLimb(ctx, cx + 3.5, 48 + hover, cx + 4.5, 59, cx + 4.5, 72, 3.0, 2.4, '#100816', '#1e1028', '#321c40');
  poly(ctx, [[cx - 7, 71], [cx - 2, 71], [cx - 2, 75], [cx - 9, 75]], '#2e1638');
  poly(ctx, [[cx + 2, 71], [cx + 7, 71], [cx + 9, 75], [cx + 2, 75]], '#22102c');

  // Sculpted Pale Aristocratic Head & Swept Silver-White Hair
  ellipse(ctx, cx, 16 + hover, 5.8, 6.8, '#e4dce8');
  ellipse(ctx, cx, 15.5 + hover, 4.8, 5.5, '#f6f0fa');
  // Swept regal silver-white hair & widow's peak
  poly(ctx, [
    [cx - 8, 13 + hover], [cx - 6, 6 + hover], [cx, 4 + hover], [cx + 6, 6 + hover], [cx + 8, 13 + hover],
    [cx + 6, 17 + hover], [cx + 4, 11 + hover], [cx, 13 + hover], [cx - 4, 11 + hover], [cx - 6, 17 + hover],
  ], '#cfd8ec');
  ellipse(ctx, cx, 7 + hover, 4.5, 2, '#ffffff');
  // Piercing Glowing Blood-Red Eyes
  rect(ctx, cx - 4, 15 + hover, 3, 2, '#ff1838');
  rect(ctx, cx + 2, 15 + hover, 3, 2, '#ff1838');
  px(ctx, cx - 3, 15 + hover, '#ffe488');
  px(ctx, cx + 3, 15 + hover, '#ffe488');
  rect(ctx, cx - 2, 20 + hover, 4, 1, '#5c1022');

  // Outstretched Clawed Hands Conjuring Crimson Hellfire on Open-Cape Cast!
  if (openCape) {
    shadedLimb(ctx, cx - 8, 30 + hover, cx - 16, 33 + hover, cx - 23, 32 + hover, 2.6, 1.8, '#1a0a16', '#381428', '#5e203e');
    shadedLimb(ctx, cx + 8, 30 + hover, cx + 16, 33 + hover, cx + 23, 32 + hover, 2.6, 1.8, '#1a0a16', '#381428', '#5e203e');
    drawClawHand(ctx, cx - 24, 32 + hover, -1, -0.2, '#e4dce8', '#ffffff', '#ffffff', 0.65, 3);
    drawClawHand(ctx, cx + 24, 32 + hover, 1, -0.2, '#e4dce8', '#ffffff', '#ffffff', 0.65, 3);
    // Blazing hellfire energy around hands
    circ(ctx, cx + 25, 28 + hover, 5 + (f % 2), '#e81834');
    circ(ctx, cx + 25, 28 + hover, 2.8, '#ff9830');
    px(ctx, cx + 25, 28 + hover, '#fff8c0');
    circ(ctx, cx - 25, 28 + hover, 4.5 + (f % 2), '#c81430');
    circ(ctx, cx - 25, 28 + hover, 2.4, '#ff8030');
  }

  return applyOutline(c);
}

// ============================================================================
// 5B. LORD VLADMIR — PHASE 2 (116x98): Colossal Winged Eclipse Demon Beast!
// Organic muscular anatomy, scalloped bat-dragon wings, digitigrade legs,
// splayed claws, sweeping twisted horns & burning Eclipse Core!
// ============================================================================
function buildVladmirPhase2(state, frame) {
  const { c, ctx } = makeCanvas(116, 98);
  const f = frame % 4;
  const breathe = f === 1 ? -2 : f === 3 ? 2 : 0;
  const wingFlap = f === 0 ? -9 : f === 1 ? -2 : f === 2 ? 7 : 1;
  const cx = 58;

  // 1. Colossal Scalloped Bat-Dragon Wings spanning full 116px width!
  const demonWingCols = {
    memDark: '#3c0616',
    memMid: '#781028',
    memBright: '#b41e3c',
    rib: '#280410',
    boneDark: '#220e1c',
    boneMid: '#4c2038',
    boneLight: '#823c5c',
    claw: '#f4dcc8',
  };
  drawGothicWing(ctx, cx - 10, 34 + breathe, -1, wingFlap, 0.96, demonWingCols);
  drawGothicWing(ctx, cx + 10, 34 + breathe, 1, wingFlap, 0.96, demonWingCols);

  // 2. Whipping Barbed Demon Tail curving behind legs
  const tailSway = f === 1 ? 4 : f === 3 ? -4 : 0;
  shadedLimb(ctx, cx - 4, 62 + breathe, cx - 26, 70 + breathe, cx - 38 + tailSway, 84, 3.8, 1.4, '#200c1a', '#481c34', '#7a3456');
  poly(ctx, [
    [cx - 38 + tailSway, 81], [cx - 47 + tailSway, 85], [cx - 37 + tailSway, 89], [cx - 34 + tailSway, 85],
  ], '#e8203c');

  // 3. Powerful Digitigrade Beast Legs (curved muscular thighs -> reverse knees -> talons!)
  for (const side of [-1, 1]) {
    const hipX = cx + side * 10;
    const hipY = 60 + breathe;
    const kneeX = cx + side * 20;
    const kneeY = 70 + breathe * 0.4;
    const ankleX = cx + side * 14;
    const ankleY = 82;
    const footX = cx + side * 18;
    const footY = 90;

    // Muscular curved thigh
    shadedLimb(ctx, hipX, hipY, hipX + side * 8, hipY + 3, kneeX, kneeY, 6.8, 4.8, '#200c1a', '#441a32', '#703052');
    // Bony knee spur
    taperCurve(ctx, kneeX, kneeY - 1, kneeX + side * 5, kneeY - 3, kneeX + side * 7, kneeY - 6, 2.0, 0.5, '#e8d4c4');
    // Tapered reverse-jointed shin
    shadedLimb(ctx, kneeX, kneeY, kneeX - side * 2, (kneeY + ankleY) * 0.5, ankleX, ankleY, 4.6, 3.2, '#1c0a16', '#3a162c', '#642a48');
    // Ankle to foot pad
    shadedLimb(ctx, ankleX, ankleY, ankleX + side * 2, ankleY + 5, footX, footY, 3.2, 3.5, '#200c1a', '#441a32', null);
    // Glowing crimson magma rune down thigh & shin
    taperCurve(ctx, hipX + side * 2, hipY + 3, kneeX - side * 2, kneeY + 1, ankleX + side * 1, ankleY - 2, 1.1, 0.5, '#ff2644');
    // Splayed 3-clawed demon talons gripping the floor!
    drawClawHand(ctx, footX, footY, side * 0.7, 0.6, '#2a1020', '#582240', '#f4e4d4', 1.1, 3);
  }

  // 4. Sculpted Anatomical Demon Torso (Broad Hunched Shoulders -> Ribbed Tapered Waist!)
  // Pelvis / loin armor plates with crimson tattered waist drape
  ellipse(ctx, cx, 61 + breathe, 13, 7, '#220c1a');
  poly(ctx, [[cx - 7, 59 + breathe], [cx + 7, 59 + breathe], [cx + 5, 76 + breathe], [cx, 71 + breathe], [cx - 5, 77 + breathe]], '#6c0c20');
  poly(ctx, [[cx - 4, 60 + breathe], [cx + 4, 60 + breathe], [cx + 2, 71 + breathe], [cx - 2, 71 + breathe]], '#b81c36');

  // Narrow muscular abdominal / ribbed torso tapering upward to colossal chest
  ellipse(ctx, cx, 53 + breathe, 11.5, 9, '#240e1c');
  ellipse(ctx, cx, 53 + breathe, 8.5, 7, '#421a32');
  // Broad sculpted chest / ribcage
  ellipse(ctx, cx, 39 + breathe, 19.5, 13, '#220c1c');
  ellipse(ctx, cx, 37 + breathe, 16.5, 10.5, '#461c36');
  // Sculpted pectoral muscles & upper highlight ridges
  ellipse(ctx, cx - 8, 34 + breathe, 7.5, 5, '#642a4c');
  ellipse(ctx, cx + 8, 34 + breathe, 7.5, 5, '#5c2646');
  ellipse(ctx, cx - 9, 32 + breathe, 4, 2.2, '#8c426a');
  ellipse(ctx, cx + 9, 32 + breathe, 4, 2.2, '#803a60');

  // Curved Organic Rib-Plates & Glowing Crimson Rune Ribs flanking core
  for (let i = 0; i < 3; i++) {
    const ry = 46 + i * 4.5 + breathe;
    const span = 13 - i * 1.6;
    taperCurve(ctx, cx - span, ry - 1, cx - span * 0.5, ry + 2, cx - 3, ry + 1, 1.7, 0.8, '#682c4e');
    taperCurve(ctx, cx + span, ry - 1, cx + span * 0.5, ry + 2, cx + 3, ry + 1, 1.7, 0.8, '#582442');
    px(ctx, cx - span + 2, ry, '#ff2c48');
    px(ctx, cx + span - 2, ry, '#ff2c48');
  }

  // Spiked Obsidian Shoulder Deltoids
  for (const side of [-1, 1]) {
    ellipse(ctx, cx + side * 19, 32 + breathe, 8.5, 7, '#281020');
    ellipse(ctx, cx + side * 18, 30 + breathe, 6, 4.5, '#582442');
    ellipse(ctx, cx + side * 17, 28 + breathe, 3, 2, '#8e446c');
    // Curved shoulder horn spikes
    taperCurve(ctx, cx + side * 21, 27 + breathe, cx + side * 27, 22 + breathe, cx + side * 30, 16 + breathe, 2.6, 0.5, '#3c182c');
    taperCurve(ctx, cx + side * 21, 26 + breathe, cx + side * 27, 22 + breathe, cx + side * 30, 16 + breathe, 1.1, 0.4, '#e0b8b0');
  }

  // 5. Blazing Crimson Eclipse Core embedded in sternum!
  const coreR = state === 'special' ? 10.5 + (f % 2) * 2 : 8.5 + (f % 2);
  circ(ctx, cx, 42 + breathe, coreR, '#ff203c');
  circ(ctx, cx, 42 + breathe, coreR - 2.2, '#ff9838');
  circ(ctx, cx, 42 + breathe, coreR - 3.6, '#ffe888');
  // Black Eclipse Sun Void Center
  circ(ctx, cx, 42 + breathe, Math.max(4, coreR - 4.4), '#0a020a');
  // Corona flare licks around Eclipse Core
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + f * 0.5;
    px(ctx, cx + Math.cos(a) * (coreR + 1.5), 42 + breathe + Math.sin(a) * (coreR + 1.5), '#ff5058');
  }

  // 6. Sculpted Feral Demon Head, Sweeping Twisted Gothic Horns & Roaring Fanged Maw
  // Muscular neck & jagged collar spines
  ellipse(ctx, cx, 26 + breathe, 8, 5, '#2e1224');
  // Predatory angled demon cranium & cheekbones (NO flat rectangle!)
  ellipse(ctx, cx, 17 + breathe, 10.5, 8, '#361428');
  ellipse(ctx, cx, 16 + breathe, 8.5, 6.2, '#5e2444');
  // Prominent brow ridge + forehead crown crest
  poly(ctx, [[cx - 9, 14 + breathe], [cx, 17 + breathe], [cx + 9, 14 + breathe], [cx + 6, 11 + breathe], [cx, 12 + breathe], [cx - 6, 11 + breathe]], '#843860');
  taperCurve(ctx, cx, 12 + breathe, cx, 7 + breathe, cx, 4 + breathe, 2.2, 0.5, '#ff3048');

  // Colossal Sweeping Double-Curved Cathedral Horns!
  for (const side of [-1, 1]) {
    // Primary colossal curved horn sweeping out & up to a razor tip
    taperCurve(ctx, cx + side * 8, 13 + breathe, cx + side * 24, 10 + breathe, cx + side * 21, -2 + breathe, 4.2, 0.6, '#1a0814');
    taperCurve(ctx, cx + side * 8, 12 + breathe, cx + side * 22, 9 + breathe, cx + side * 21, -2 + breathe, 2.0, 0.4, '#6e2846');
    taperCurve(ctx, cx + side * 9, 11 + breathe, cx + side * 20, 8 + breathe, cx + side * 21, -2 + breathe, 0.9, 0.3, '#e898a8');
    // Secondary fierce temple horn curving outward
    taperCurve(ctx, cx + side * 9, 17 + breathe, cx + side * 17, 18 + breathe, cx + side * 22, 14 + breathe, 2.4, 0.5, '#b8203c');
  }

  // Blazing Slanted Crimson-Gold Demon Eyes
  poly(ctx, [[cx - 8, 15 + breathe], [cx - 3, 17 + breathe], [cx - 4, 19 + breathe], [cx - 8, 17 + breathe]], '#ff1834');
  poly(ctx, [[cx + 8, 15 + breathe], [cx + 3, 17 + breathe], [cx + 4, 19 + breathe], [cx + 8, 17 + breathe]], '#ff1834');
  px(ctx, cx - 5, 17 + breathe, '#fff278');
  px(ctx, cx + 5, 17 + breathe, '#fff278');

  // Sculpted Tapering Jaw & Roaring Fanged Maw
  poly(ctx, [[cx - 8, 19 + breathe], [cx + 8, 19 + breathe], [cx + 5, 28 + breathe], [cx - 5, 28 + breathe]], '#421830');
  ellipse(ctx, cx, 23 + breathe, 6, state === 'special' ? 4.5 : 3.0, '#0c020a');
  if (state === 'special') {
    ellipse(ctx, cx, 23 + breathe, 4.2, 3.2, '#ff2644');
    ellipse(ctx, cx, 23 + breathe, 2.2, 1.6, '#fff8b0');
  }
  // Curved razor fangs
  for (const fx of [cx - 4, cx - 1.5, cx + 1.5, cx + 4]) {
    px(ctx, fx, 21 + breathe, '#ffffff');
    px(ctx, fx, 25 + breathe, '#ffffff');
  }
  px(ctx, cx - 4, 22 + breathe, '#ffffff');
  px(ctx, cx + 4, 22 + breathe, '#ffffff');

  // 7. Muscular Flexed Clawed Arms (Curved Bicep -> Spiny Forearm -> Splayed 4-Claw Talons!)
  if (state === 'attack') {
    // Back arm braced for balance
    shadedLimb(ctx, cx - 19, 34 + breathe, cx - 29, 44 + breathe, cx - 28, 56 + breathe, 5.2, 3.4, '#240c1c', '#4c1e38', '#7c365c');
    drawClawHand(ctx, cx - 28, 57 + breathe, -0.5, 0.9, '#381428', '#68284c', '#f4e4d4', 1.15, 4);
    // Front arm lunging in massive crimson claw-slash!
    shadedLimb(ctx, cx + 19, 34 + breathe, cx + 32, 36 + breathe, cx + 43, 46 + breathe, 5.6, 3.8, '#240c1c', '#54203e', '#8c3e68');
    drawClawHand(ctx, cx + 44, 47 + breathe, 1, 0.3, '#441a32', '#7c325a', '#fff4e0', 1.35, 4);
    // Crimson claw-slash energy smear arcs!
    taperCurve(ctx, cx + 40, 34 + breathe, cx + 53, 44 + breathe, cx + 50, 62 + breathe, 2.4, 0.6, '#ff2848');
    taperCurve(ctx, cx + 44, 38 + breathe, cx + 56, 48 + breathe, cx + 52, 64 + breathe, 1.6, 0.5, '#ffe8b0');
  } else if (state === 'special') {
    // Both colossal arms raised summoning Eclipse Beam / Blood Meteors!
    for (const side of [-1, 1]) {
      shadedLimb(ctx, cx + side * 19, 34 + breathe, cx + side * 32, 28 + breathe, cx + side * 36, 17 + breathe, 5.2, 3.4, '#240c1c', '#54203e', '#8c3e68');
      drawClawHand(ctx, cx + side * 36, 16 + breathe, side * 0.4, -1, '#441a32', '#7c325a', '#fff4e0', 1.2, 4);
      // Blazing Eclipse Orbs crackling between claws!
      circ(ctx, cx + side * 37, 12 + breathe, 6 + (f % 2) * 1.5, '#ff2040');
      circ(ctx, cx + side * 37, 12 + breathe, 3.2, '#fff098');
    }
  } else {
    // Imposing curved muscular arms with elbow spurs & splayed claws at sides!
    for (const side of [-1, 1]) {
      const shX = cx + side * 19;
      const shY = 34 + breathe;
      const elX = cx + side * 31;
      const elY = 44 + breathe;
      const wrX = cx + side * 29;
      const wrY = 57 + breathe;
      // Curved bicep
      shadedLimb(ctx, shX, shY, shX + side * 9, shY + 3, elX, elY, 5.4, 4.2, '#220c1a', '#4c1e38', '#7e365e');
      // Elbow obsidian spur
      taperCurve(ctx, elX, elY, elX + side * 5, elY + 1, elX + side * 8, elY - 2, 2.0, 0.5, '#d8b4b0');
      // Tapered muscular forearm
      shadedLimb(ctx, elX, elY, elX + side * 1, (elY + wrY) * 0.5, wrX, wrY, 4.2, 3.0, '#220c1a', '#481c36', '#763258');
      // Splayed 4-clawed demon hand!
      drawClawHand(ctx, wrX, wrY + 1, side * 0.25, 1, '#361428', '#68284c', '#f4e4d4', 1.2, 4);
    }
  }

  return applyOutline(c);
}

// ============================================================================
// Init & Public Draw Function
// ============================================================================
const BOSS_STATES = ['idle', 'move', 'attack', 'special', 'hurt'];

function buildBossFrame(type, state, frame, phase) {
  switch (type) {
    case BOSS_TYPES.BONE_COLOSSUS:
      return buildBoneColossus(state, frame, phase);
    case BOSS_TYPES.ARCH_GARGOYLE:
      return buildArchGargoyle(state, frame, phase);
    case BOSS_TYPES.ABYSSAL_LEVIATHAN:
      return buildAbyssalLeviathan(state, frame, phase);
    case BOSS_TYPES.CHRONOS_REAPER:
      return buildChronosReaper(state, frame, phase);
    case BOSS_TYPES.LORD_VLADMIR:
      return phase >= 2 ? buildVladmirPhase2(state, frame) : buildVladmirPhase1(state, frame);
    default:
      return buildBoneColossus(state, frame, phase);
  }
}

export function initBossSprites() {
  if (initialized) return;
  initialized = true;

  for (const type of Object.values(BOSS_TYPES)) {
    const phases = (type === BOSS_TYPES.LORD_VLADMIR || type === BOSS_TYPES.BONE_COLOSSUS) ? [1, 2] : [1];
    for (const p of phases) {
      for (const st of BOSS_STATES) {
        for (let f = 0; f < 4; f++) {
          bossCache.set(`${type}:${p}:${st}:${f}`, buildBossFrame(type, st, f, p));
        }
      }
    }
  }
}

/**
 * Draw a boss sprite anchored at bottom-center (x, y).
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} type - BOSS_TYPES value
 * @param {string} state - 'idle' | 'move' | 'attack' | 'special' | 'hurt' (aliases supported)
 * @param {number} frame - animation frame index
 * @param {number} x - bottom-center X
 * @param {number} y - bottom-center Y
 * @param {number} facing - 1 (right) or -1 (left)
 * @param {number} phase - 1 or 2
 * @param {boolean} flash - white hit-flash silhouette
 */
export function drawBoss(ctx, type, state, frame, x, y, facing = -1, phase = 1, flash = false) {
  if (!initialized) initBossSprites();
  const validType = Object.values(BOSS_TYPES).includes(type) ? type : BOSS_TYPES.BONE_COLOSSUS;
  const normState = normalizeBossState(state);
  const f = Math.abs(Math.floor(frame || 0)) & 3;
  const pKey = (validType === BOSS_TYPES.LORD_VLADMIR || validType === BOSS_TYPES.BONE_COLOSSUS)
    ? (phase >= 2 ? 2 : 1)
    : 1;

  const sprite = bossCache.get(`${validType}:${pKey}:${normState}:${f}`)
    || bossCache.get(`${validType}:1:idle:0`);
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
