// ============================================================================
// Zerda: Nocturne of Chaos — Gothic 16-Bit Pixel-Art Tiles & Candles
// Pre-baked crisp 16x16 offscreen canvas tiles for all 5 stage themes.
// ============================================================================

import { TILES, THEMES, TILE_SIZE } from '../constants.js';

const TS = TILE_SIZE; // 16
let initialized = false;
const tileCache = new Map();
const candleCache = new Map();
const gearCache = new Map();

// ----------------------------------------------------------------------------
// Pixel-Art Drawing Primitives
// ----------------------------------------------------------------------------
function makeCanvas(w = TS, h = TS) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { c, ctx };
}

function px(ctx, x, y, color) {
  if (x < 0 || y < 0 || x >= ctx.canvas.width || y >= ctx.canvas.height) return;
  ctx.fillStyle = color;
  ctx.fillRect(x | 0, y | 0, 1, 1);
}

function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x | 0, y | 0, w | 0, h | 0);
}

function hline(ctx, x, y, len, color) {
  rect(ctx, x, y, len, 1, color);
}

function vline(ctx, x, y, len, color) {
  rect(ctx, x, y, 1, len, color);
}

// Deterministic hash for subtle pixel grain & weathering
function hash2(x, y, seed = 0) {
  let n = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

// ----------------------------------------------------------------------------
// Theme Palettes (Castlevania SotN / Rondo of Blood Rich Gothic Palettes)
// ----------------------------------------------------------------------------
const THEME_PAL = {
  [THEMES.COURTYARD]: {
    mortar: '#141220',
    stoneDark: '#262438',
    stoneMid: '#3a3852',
    stoneLight: '#545272',
    stoneSpec: '#727298',
    accentDark: '#1c3a28',
    accentMid: '#2d5c3c',
    accentLight: '#4d8a58',
    trimDark: '#383044',
    trimLight: '#6e6a8c',
    metalDark: '#1c1d2a',
    metalMid: '#40455c',
    metalLight: '#7c86a8',
    woodDark: '#2c1c16',
    woodMid: '#4c3224',
    woodLight: '#704b36',
    waterDeep: '#0e283c',
    waterMid: '#18506e',
    waterLight: '#3cc0d8',
    waterFoam: '#b0f6ff',
    flameOuter: '#e84020',
    flameMid: '#ffa028',
    flameCore: '#fff6b0',
    candleMetal: '#7a6434',
    candleHi: '#d4b25c',
    lavaDark: '#3c0612',
    lavaMid: '#8a1228',
    lavaBright: '#e83448',
  },
  [THEMES.CATHEDRAL]: {
    mortar: '#160e22',
    stoneDark: '#2c223c',
    stoneMid: '#46385c',
    stoneLight: '#685682',
    stoneSpec: '#9482ae',
    accentDark: '#5c0e22',
    accentMid: '#981a34',
    accentLight: '#d83652',
    trimDark: '#7a561c',
    trimLight: '#e6be58',
    metalDark: '#241a32',
    metalMid: '#584472',
    metalLight: '#9e88b8',
    woodDark: '#3a1a22',
    woodMid: '#682c36',
    woodLight: '#964854',
    waterDeep: '#18143c',
    waterMid: '#2c2c6e',
    waterLight: '#6068c8',
    waterFoam: '#c4ccff',
    flameOuter: '#d83060',
    flameMid: '#ff8c38',
    flameCore: '#fff8c8',
    candleMetal: '#8a6820',
    candleHi: '#f4d46c',
    lavaDark: '#300824',
    lavaMid: '#781446',
    lavaBright: '#d43072',
  },
  [THEMES.CATACOMBS]: {
    mortar: '#0a1418',
    stoneDark: '#16282e',
    stoneMid: '#264046',
    stoneLight: '#3c5e64',
    stoneSpec: '#5a8286',
    accentDark: '#123c34',
    accentMid: '#1e6454',
    accentLight: '#3ea486',
    trimDark: '#4a4238',
    trimLight: '#a89c88',
    metalDark: '#162228',
    metalMid: '#344c54',
    metalLight: '#6a8e94',
    woodDark: '#281e18',
    woodMid: '#48382c',
    woodLight: '#725c48',
    waterDeep: '#062634',
    waterMid: '#0c5c74',
    waterLight: '#1cc4d8',
    waterFoam: '#9efcff',
    flameOuter: '#0e8898',
    flameMid: '#38e8d8',
    flameCore: '#d8ffff',
    candleMetal: '#4a5c5e',
    candleHi: '#8eb2b4',
    lavaDark: '#061a24',
    lavaMid: '#0e4456',
    lavaBright: '#24a8b8',
  },
  [THEMES.CLOCKTOWER]: {
    mortar: '#16100c',
    stoneDark: '#2c2018',
    stoneMid: '#483628',
    stoneLight: '#6a503a',
    stoneSpec: '#947456',
    accentDark: '#5c3c12',
    accentMid: '#986a22',
    accentLight: '#e0aa3c',
    trimDark: '#463218',
    trimLight: '#f0c458',
    metalDark: '#241c18',
    metalMid: '#584434',
    metalLight: '#9e8262',
    woodDark: '#301c10',
    woodMid: '#58341e',
    woodLight: '#885634',
    waterDeep: '#1a202c',
    waterMid: '#344054',
    waterLight: '#6c829e',
    waterFoam: '#c4d8ee',
    flameOuter: '#e05818',
    flameMid: '#ffc030',
    flameCore: '#ffffd0',
    candleMetal: '#7a521a',
    candleHi: '#f4c852',
    lavaDark: '#2c1208',
    lavaMid: '#7c2e12',
    lavaBright: '#e87024',
  },
  [THEMES.THRONE]: {
    mortar: '#10060c',
    stoneDark: '#22101a',
    stoneMid: '#381c2c',
    stoneLight: '#582e44',
    stoneSpec: '#824864',
    accentDark: '#5c0814',
    accentMid: '#a41024',
    accentLight: '#e8263c',
    trimDark: '#7a5216',
    trimLight: '#f4c64a',
    metalDark: '#1c0c14',
    metalMid: '#482436',
    metalLight: '#884e68',
    woodDark: '#2c0a12',
    woodMid: '#581422',
    woodLight: '#922238',
    waterDeep: '#28040e',
    waterMid: '#640c1c',
    waterLight: '#b81e34',
    waterFoam: '#ff7084',
    flameOuter: '#c81028',
    flameMid: '#ff4838',
    flameCore: '#ffe898',
    candleMetal: '#7c561a',
    candleHi: '#f6d058',
    lavaDark: '#2c040c',
    lavaMid: '#8a0c20',
    lavaBright: '#ff2e44',
  },
};

// ----------------------------------------------------------------------------
// Solid Block Builders (Standard & Exposed-Top Variant)
// ----------------------------------------------------------------------------
function buildSolidTile(theme, exposedTop) {
  const { c, ctx } = makeCanvas(TS, TS);
  const p = THEME_PAL[theme] || THEME_PAL[THEMES.COURTYARD];

  // Fill mortar background
  rect(ctx, 0, 0, TS, TS, p.mortar);

  if (theme === THEMES.CLOCKTOWER) {
    // Riveted dark brass & steel stonework plates
    drawStoneBrick(ctx, 1, 1, 14, 6, p, 11);
    drawStoneBrick(ctx, 0, 8, 7, 7, p, 22);
    drawStoneBrick(ctx, 8, 8, 8, 7, p, 33);
    // Brass rivets on corners
    px(ctx, 2, 2, p.accentLight);
    px(ctx, 13, 2, p.accentLight);
    px(ctx, 2, 5, p.accentMid);
    px(ctx, 13, 5, p.accentMid);
    px(ctx, 9, 9, p.accentLight);
    px(ctx, 14, 9, p.accentLight);
    px(ctx, 1, 9, p.accentMid);
    px(ctx, 5, 13, p.accentMid);
    if (exposedTop) {
      // Gold filigree top rail
      hline(ctx, 0, 0, TS, p.trimLight);
      hline(ctx, 0, 1, TS, p.accentMid);
      for (let x = 1; x < TS; x += 4) {
        px(ctx, x, 1, p.trimLight);
        px(ctx, x + 1, 2, p.trimDark);
      }
      hline(ctx, 0, 2, TS, p.mortar);
    }
    return c;
  }

  if (theme === THEMES.CATHEDRAL) {
    // Polished gothic marble ashlar blocks with subtle vein
    drawStoneBrick(ctx, 0, 0, 15, 7, p, 41);
    drawStoneBrick(ctx, 0, 8, 7, 7, p, 42);
    drawStoneBrick(ctx, 8, 8, 7, 7, p, 43);
    // Diagonal marble vein
    px(ctx, 4, 2, p.stoneSpec);
    px(ctx, 5, 3, p.stoneSpec);
    px(ctx, 6, 4, p.stoneLight);
    px(ctx, 11, 10, p.stoneSpec);
    px(ctx, 12, 11, p.stoneLight);
    if (exposedTop) {
      // Plush crimson velvet carpet with gilded gold trim
      hline(ctx, 0, 0, TS, p.accentLight);
      hline(ctx, 0, 1, TS, p.accentMid);
      hline(ctx, 0, 2, TS, p.accentDark);
      hline(ctx, 0, 3, TS, p.trimLight);
      for (let x = 0; x < TS; x += 4) {
        px(ctx, x, 1, p.accentLight);
        px(ctx, x + 2, 3, p.trimDark);
      }
    }
    return c;
  }

  if (theme === THEMES.CATACOMBS) {
    // Damp mossy crypt masonry with embedded miniature skull detail
    drawStoneBrick(ctx, 0, 1, 7, 6, p, 51);
    drawStoneBrick(ctx, 8, 1, 7, 6, p, 52);
    drawStoneBrick(ctx, 0, 8, 11, 7, p, 53);
    drawStoneBrick(ctx, 12, 8, 4, 7, p, 54);
    // Embedded carved crypt skull in lower-left brick (subtle gothic detail)
    if (!exposedTop) {
      rect(ctx, 3, 9, 5, 4, p.trimLight);
      px(ctx, 3, 9, p.stoneMid);
      px(ctx, 7, 9, p.stoneMid);
      px(ctx, 4, 11, p.mortar);
      px(ctx, 6, 11, p.mortar);
      px(ctx, 4, 13, p.trimDark);
      px(ctx, 5, 13, p.trimLight);
      px(ctx, 6, 13, p.trimDark);
    }
    // Dripping damp moss
    for (let x = 0; x < TS; x++) {
      if (exposedTop) {
        const drop = (x * 7 + 3) % 4;
        px(ctx, x, 0, p.accentLight);
        px(ctx, x, 1, p.accentMid);
        if (drop >= 1) px(ctx, x, 2, p.accentDark);
        if (drop === 3) px(ctx, x, 3, p.accentDark);
      } else if ((x === 1 || x === 9 || x === 14)) {
        px(ctx, x, 7, p.accentDark);
        px(ctx, x, 8, p.accentMid);
      }
    }
    return c;
  }

  if (theme === THEMES.THRONE) {
    // Obsidian & royal crimson castle blocks with carved gothic border
    drawStoneBrick(ctx, 0, 0, 7, 7, p, 71);
    drawStoneBrick(ctx, 8, 0, 7, 7, p, 72);
    drawStoneBrick(ctx, 4, 8, 7, 7, p, 73);
    drawStoneBrick(ctx, 0, 8, 3, 7, p, 74);
    drawStoneBrick(ctx, 12, 8, 4, 7, p, 75);
    // Subtle crimson rune / filigree inlay
    px(ctx, 7, 11, p.accentMid);
    px(ctx, 8, 11, p.accentMid);
    if (exposedTop) {
      // Royal crimson carpet + gold brocade edge
      hline(ctx, 0, 0, TS, p.accentLight);
      hline(ctx, 0, 1, TS, p.accentMid);
      hline(ctx, 0, 2, TS, p.trimLight);
      hline(ctx, 0, 3, TS, p.accentDark);
      for (let x = 1; x < TS; x += 4) {
        px(ctx, x, 0, '#ff6878');
        px(ctx, x + 1, 2, p.trimDark);
      }
    }
    return c;
  }

  // Default: COURTYARD — Moonlit weathered gothic cobblestone & mossy brick
  drawStoneBrick(ctx, 0, 1, 7, 6, p, 1);
  drawStoneBrick(ctx, 8, 1, 7, 6, p, 2);
  drawStoneBrick(ctx, 0, 8, 4, 7, p, 3);
  drawStoneBrick(ctx, 5, 8, 7, 7, p, 4);
  drawStoneBrick(ctx, 13, 8, 3, 7, p, 5);
  // Subtle cracks
  px(ctx, 3, 3, p.mortar);
  px(ctx, 4, 4, p.mortar);
  px(ctx, 10, 11, p.mortar);

  if (exposedTop) {
    // Moonlit grass / gothic stone lip with creeping moss
    hline(ctx, 0, 0, TS, p.stoneSpec);
    hline(ctx, 0, 1, TS, p.stoneLight);
    for (let x = 0; x < TS; x++) {
      const m = (x * 5 + 2) % 5;
      if (m < 3) {
        px(ctx, x, 0, p.accentLight);
        px(ctx, x, 1, p.accentMid);
        if (m === 0) px(ctx, x, 2, p.accentDark);
      }
    }
  }
  return c;
}

function drawStoneBrick(ctx, x, y, w, h, p, seed) {
  if (w <= 0 || h <= 0) return;
  rect(ctx, x, y, w, h, p.stoneMid);
  // Top & left bevel highlight
  hline(ctx, x, y, w, p.stoneLight);
  vline(ctx, x, y, h, p.stoneLight);
  // Bottom & right bevel shadow
  hline(ctx, x, y + h - 1, w, p.stoneDark);
  vline(ctx, x + w - 1, y, h, p.stoneDark);
  // Corner specular pixel
  px(ctx, x, y, p.stoneSpec);
  // Subtle dithered texture inside brick
  for (let iy = y + 1; iy < y + h - 1; iy++) {
    for (let ix = x + 1; ix < x + w - 1; ix++) {
      const r = hash2(ix, iy, seed);
      if (r < 0.16) px(ctx, ix, iy, p.stoneDark);
      else if (r > 0.86) px(ctx, ix, iy, p.stoneLight);
    }
  }
}

// ----------------------------------------------------------------------------
// One-Way Platform Tile
// ----------------------------------------------------------------------------
function buildPlatformTile(theme) {
  const { c, ctx } = makeCanvas(TS, TS);
  const p = THEME_PAL[theme] || THEME_PAL[THEMES.COURTYARD];

  if (theme === THEMES.CATACOMBS) {
    // Rickety bone/wooden bridge plank
    hline(ctx, 0, 0, TS, p.mortar);
    hline(ctx, 0, 1, TS, p.woodLight);
    hline(ctx, 0, 2, TS, p.woodMid);
    hline(ctx, 0, 3, TS, p.woodMid);
    hline(ctx, 0, 4, TS, p.woodDark);
    hline(ctx, 0, 5, TS, p.mortar);
    // Plank gaps & bone nails
    for (let x = 3; x < TS; x += 5) {
      vline(ctx, x, 1, 4, p.mortar);
      px(ctx, x - 2, 2, p.trimLight);
    }
    // Hanging moss / cobweb underneath
    px(ctx, 2, 6, p.accentMid);
    px(ctx, 2, 7, p.accentDark);
    px(ctx, 11, 6, p.trimDark);
    px(ctx, 12, 7, p.trimDark);
    return c;
  }

  if (theme === THEMES.CLOCKTOWER) {
    // Ornate gold filigree & brass grate ledge
    hline(ctx, 0, 0, TS, p.trimLight);
    hline(ctx, 0, 1, TS, p.accentMid);
    hline(ctx, 0, 2, TS, p.metalDark);
    hline(ctx, 0, 3, TS, p.accentDark);
    hline(ctx, 0, 4, TS, p.trimLight);
    hline(ctx, 0, 5, TS, p.mortar);
    for (let x = 1; x < TS; x += 4) {
      px(ctx, x, 2, p.trimLight);
      px(ctx, x + 2, 3, p.accentLight);
      px(ctx, x + 1, 6, p.accentDark);
    }
    return c;
  }

  if (theme === THEMES.CATHEDRAL || theme === THEMES.THRONE) {
    // Ornate gothic chandelier/stone cornice ledge with gold filigree
    hline(ctx, 0, 0, TS, p.trimLight);
    hline(ctx, 0, 1, TS, p.accentLight);
    hline(ctx, 0, 2, TS, p.accentMid);
    hline(ctx, 0, 3, TS, p.stoneLight);
    hline(ctx, 0, 4, TS, p.stoneDark);
    hline(ctx, 0, 5, TS, p.mortar);
    // Gothic corbel arches underneath
    for (let x = 0; x < TS; x += 8) {
      px(ctx, x + 1, 5, p.trimLight);
      px(ctx, x + 6, 5, p.trimLight);
      px(ctx, x + 2, 6, p.stoneMid);
      px(ctx, x + 5, 6, p.stoneMid);
      px(ctx, x + 3, 7, p.trimDark);
      px(ctx, x + 4, 7, p.trimDark);
    }
    return c;
  }

  // COURTYARD — Stone bridge ledge with wrought-iron scrollwork underneath
  hline(ctx, 0, 0, TS, p.stoneSpec);
  hline(ctx, 0, 1, TS, p.stoneLight);
  hline(ctx, 0, 2, TS, p.stoneMid);
  hline(ctx, 0, 3, TS, p.stoneDark);
  hline(ctx, 0, 4, TS, p.mortar);
  for (let x = 0; x < TS; x += 8) {
    vline(ctx, x + 7, 0, 4, p.mortar);
    // Wrought-iron bracket scroll
    px(ctx, x + 1, 5, p.metalLight);
    px(ctx, x + 2, 6, p.metalMid);
    px(ctx, x + 3, 6, p.metalMid);
    px(ctx, x + 4, 5, p.metalLight);
    px(ctx, x + 2, 7, p.metalDark);
  }
  return c;
}

// ----------------------------------------------------------------------------
// Spike Tile (Sharp Gothic Iron / Bone Spikes)
// ----------------------------------------------------------------------------
function buildSpikeTile(theme) {
  const { c, ctx } = makeCanvas(TS, TS);
  const p = THEME_PAL[theme] || THEME_PAL[THEMES.COURTYARD];
  const tipHi = theme === THEMES.CATACOMBS ? '#e8e0cc' : '#dce6f4';
  const bodyMid = theme === THEMES.CLOCKTOWER ? p.accentMid : p.metalMid;
  const bodyDark = theme === THEMES.CLOCKTOWER ? p.accentDark : p.metalDark;
  const bloodTip = theme === THEMES.THRONE ? '#e82038' : '#b81c2e';

  // Base iron rail
  rect(ctx, 0, 13, TS, 3, p.mortar);
  hline(ctx, 0, 14, TS, p.metalDark);

  // 3 jagged gothic spikes across 16px
  const centers = [2, 8, 13];
  for (const cx of centers) {
    // Outline
    px(ctx, cx, 2, p.mortar);
    px(ctx, cx, 3, bloodTip);
    px(ctx, cx - 1, 4, p.mortar);
    px(ctx, cx, 4, tipHi);
    px(ctx, cx + 1, 4, p.mortar);

    for (let row = 5; row <= 13; row++) {
      const half = row < 8 ? 1 : 2;
      px(ctx, cx - half - 1, row, p.mortar);
      px(ctx, cx + half + 1, row, p.mortar);
      for (let dx = -half; dx <= half; dx++) {
        let col = bodyMid;
        if (dx === -half) col = tipHi;
        else if (dx === half) col = bodyDark;
        else if (dx === 0 && row < 8) col = tipHi;
        px(ctx, cx + dx, row, col);
      }
    }
  }
  return c;
}

// ----------------------------------------------------------------------------
// Diagonal Classic Castlevania Stairs (STAIR_UP_RIGHT & STAIR_UP_LEFT)
// ----------------------------------------------------------------------------
function buildStairTile(theme, upRight) {
  const { c, ctx } = makeCanvas(TS, TS);
  const p = THEME_PAL[theme] || THEME_PAL[THEMES.COURTYARD];
  const hasCarpet = theme === THEMES.CATHEDRAL || theme === THEMES.THRONE;

  // 4 crisp stone steps rising diagonally across the 16x16 cell
  for (let step = 0; step < 4; step++) {
    const sy = 12 - step * 4;
    const sx = upRight ? step * 4 : (3 - step) * 4;

    // Step shadow under-support
    rect(ctx, sx, sy + 1, 5, 4, p.mortar);
    // Stone tread & riser
    rect(ctx, sx, sy, 4, 3, p.stoneMid);
    hline(ctx, sx, sy, 4, hasCarpet ? p.accentLight : p.stoneSpec);
    if (hasCarpet) {
      hline(ctx, sx, sy + 1, 4, p.accentMid);
      px(ctx, sx + (upRight ? 0 : 3), sy, p.trimLight);
    } else {
      px(ctx, sx, sy + 1, p.stoneLight);
    }
    hline(ctx, sx, sy + 3, 4, p.stoneDark);
    // Diagonal underside corbel beam
    const ux = upRight ? sx + 2 : sx - 1;
    rect(ctx, ux, sy + 3, 3, 2, p.stoneDark);
    px(ctx, ux + 1, sy + 4, p.mortar);
  }
  return c;
}

// ----------------------------------------------------------------------------
// Breakable Wall (Subtle Crack Visual Cue hiding Wall Ramen!)
// ----------------------------------------------------------------------------
function buildBreakableWallTile(theme) {
  const base = buildSolidTile(theme, false);
  const { c, ctx } = makeCanvas(TS, TS);
  ctx.drawImage(base, 0, 0);
  const p = THEME_PAL[theme] || THEME_PAL[THEMES.COURTYARD];

  // Classic Castlevania telltale diagonal fracture & chipped mortar
  const crackPts = [
    [3, 2], [4, 3], [5, 4], [5, 5], [6, 6], [7, 7],
    [8, 8], [9, 9], [10, 9], [11, 10], [12, 11], [12, 12],
    [7, 7], [6, 8], [5, 9], [4, 10],
    [9, 6], [10, 5], [11, 4],
  ];
  for (const [cx, cy] of crackPts) {
    px(ctx, cx, cy, '#08050c');
    // Subtle lighter chip highlight next to crack
    px(ctx, cx + 1, cy, p.stoneSpec);
  }
  // Tiny warm shimmer peeking from deep inside the crack (classic hint!)
  px(ctx, 7, 7, '#5a3a28');
  px(ctx, 8, 8, '#7a4e30');
  return c;
}

// ----------------------------------------------------------------------------
// Water Tiles (Animated 4 Frames — Surface & Submerged Depth)
// ----------------------------------------------------------------------------
function buildWaterTile(theme, isSurface, frame) {
  const { c, ctx } = makeCanvas(TS, TS);
  const p = THEME_PAL[theme] || THEME_PAL[THEMES.CATACOMBS];

  // Translucent water fill
  ctx.globalAlpha = 0.78;
  rect(ctx, 0, isSurface ? 3 : 0, TS, isSurface ? TS - 3 : TS, p.waterDeep);

  // Subtle depth gradient bands
  ctx.globalAlpha = 0.7;
  rect(ctx, 0, isSurface ? 3 : 0, TS, 5, p.waterMid);
  ctx.globalAlpha = 1;

  // Animated bioluminescent ripples / caustics
  const shift = frame * 4;
  for (let x = 0; x < TS; x++) {
    const wave = Math.round(Math.sin(((x + shift) / TS) * Math.PI * 2) * 1);
    if (isSurface) {
      const sy = 2 + wave;
      px(ctx, x, sy, p.waterFoam);
      px(ctx, x, sy + 1, p.waterLight);
      px(ctx, x, sy + 2, p.waterMid);
      if ((x + shift) % 5 === 0) px(ctx, x, sy + 4, p.waterLight);
    } else {
      // Submerged glowing caustic streaks
      if ((x + shift) % 8 < 3) {
        px(ctx, x, 4 + ((x + frame) % 2), p.waterMid);
      }
      if ((x + shift + 4) % 8 < 2) {
        px(ctx, x, 11 + ((x + frame) % 2), p.waterLight);
      }
    }
  }
  return c;
}

// ----------------------------------------------------------------------------
// Lava / Crimson Abyss Hazard (Animated 4 Frames)
// ----------------------------------------------------------------------------
function buildAbyssTile(theme, frame) {
  const { c, ctx } = makeCanvas(TS, TS);
  const p = THEME_PAL[theme] || THEME_PAL[THEMES.THRONE];
  rect(ctx, 0, 0, TS, TS, p.lavaDark);
  const shift = frame * 4;
  for (let x = 0; x < TS; x++) {
    const w = Math.round(Math.sin(((x + shift) / TS) * Math.PI * 2));
    hline(ctx, x, 2 + w, 1, p.lavaBright);
    rect(ctx, x, 3 + w, 1, 3, p.lavaMid);
    if ((x + shift) % 6 === 0) {
      px(ctx, x, 8 + ((x + frame) % 4), p.lavaBright);
    }
    if ((x + shift + 2) % 7 === 0) {
      px(ctx, x, 12, p.lavaMid);
    }
  }
  return c;
}

// ----------------------------------------------------------------------------
// Checkpoint Shrine / Gothic Lantern (Unlit & Activated Blue-Gold Glow)
// ----------------------------------------------------------------------------
function buildCheckpointTile(theme, activated, frame) {
  const { c, ctx } = makeCanvas(TS, TS);
  const p = THEME_PAL[theme] || THEME_PAL[THEMES.COURTYARD];

  // Pedestal base
  rect(ctx, 3, 13, 10, 3, p.mortar);
  rect(ctx, 4, 13, 8, 2, p.stoneMid);
  hline(ctx, 4, 13, 8, p.stoneLight);

  // Ornate gothic iron post
  rect(ctx, 6, 8, 4, 5, p.mortar);
  rect(ctx, 7, 8, 2, 5, p.metalMid);
  px(ctx, 7, 9, p.metalLight);

  // Lantern housing
  rect(ctx, 4, 2, 8, 7, p.mortar);
  hline(ctx, 5, 1, 6, p.metalDark);
  hline(ctx, 6, 0, 4, p.trimLight);
  px(ctx, 7, 0, '#fff6c8');

  // Corner iron bars
  vline(ctx, 4, 2, 6, p.metalMid);
  vline(ctx, 11, 2, 6, p.metalMid);
  hline(ctx, 4, 2, 8, p.trimLight);
  hline(ctx, 4, 8, 8, p.trimDark);

  if (activated) {
    // Glowing blue-gold Chaos Shrine flame!
    const flicker = frame % 2;
    rect(ctx, 5, 3, 6, 5, '#1868a8');
    rect(ctx, 6, 3 + flicker, 4, 4 - flicker, '#00f0ff');
    rect(ctx, 7, 4, 2, 2, '#fff8c8');
    // Subtle halo sparkles
    px(ctx, 3, 4 + flicker, '#00f0ff');
    px(ctx, 12, 5 - flicker, '#fbbf24');
    px(ctx, 5, 1, '#fbbf24');
    px(ctx, 10, 1, '#00f0ff');
  } else {
    // Dim unlit stained lantern glass
    rect(ctx, 5, 3, 6, 5, '#1c182c');
    rect(ctx, 6, 4, 4, 3, '#362c4a');
    px(ctx, 6, 4, '#5a4c78');
  }
  return c;
}

// ----------------------------------------------------------------------------
// Boss Gate (Ornate Wrought-Iron Portcullis — Locked vs Open)
// ----------------------------------------------------------------------------
function buildBossGateTile(theme, locked) {
  const { c, ctx } = makeCanvas(TS, TS);
  const p = THEME_PAL[theme] || THEME_PAL[THEMES.COURTYARD];

  if (!locked) {
    // Open archway — just decorative stone side trim so player sees doorway
    vline(ctx, 0, 0, TS, p.mortar);
    vline(ctx, 1, 0, TS, p.metalDark);
    vline(ctx, 14, 0, TS, p.metalDark);
    vline(ctx, 15, 0, TS, p.mortar);
    return c;
  }

  // Sealed iron portcullis with crimson boss seal
  rect(ctx, 0, 0, TS, TS, 'rgba(12, 6, 16, 0.72)');
  // Horizontal iron crossbars
  rect(ctx, 0, 2, TS, 2, p.metalDark);
  hline(ctx, 0, 2, TS, p.metalLight);
  rect(ctx, 0, 11, TS, 2, p.metalDark);
  hline(ctx, 0, 11, TS, p.metalLight);
  // Vertical iron spikes/bars
  for (const bx of [2, 7, 12]) {
    rect(ctx, bx, 0, 2, TS, p.metalDark);
    vline(ctx, bx, 0, TS, p.metalLight);
    px(ctx, bx, 14, '#e11d48');
  }
  // Glowing crimson seal sigil in center
  rect(ctx, 6, 6, 4, 4, '#6e0e22');
  rect(ctx, 7, 7, 2, 2, '#ff3050');
  return c;
}

// ----------------------------------------------------------------------------
// Clockwork Rotating Brass Gear Platform (4 Rotation Frames)
// ----------------------------------------------------------------------------
function buildGearTile(theme, frame) {
  const { c, ctx } = makeCanvas(TS, TS);
  const p = THEME_PAL[theme] || THEME_PAL[THEMES.CLOCKTOWER];
  const brassDark = '#5c3c12';
  const brassMid = '#a87424';
  const brassLight = '#f0c44c';
  const brassSpec = '#fff0a0';
  const cx = 7.5;
  const cy = 7.5;
  const angleOffset = (frame / 4) * (Math.PI / 4);

  for (let y = 0; y < TS; y++) {
    for (let x = 0; x < TS; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx) + angleOffset;
      const tooth = Math.cos(ang * 8) > 0.15 ? 1.4 : 0;
      const outerR = 6.2 + tooth;
      if (dist <= outerR && dist >= 2.2) {
        // Cutout spokes between radius 2.8 and 4.8
        const spoke = Math.abs(Math.sin(ang * 2)) < 0.32;
        if (dist > 2.8 && dist < 4.7 && !spoke) continue;

        let col = brassMid;
        if (dist > outerR - 1.0) col = '#18100a';
        else if (dx + dy < -2) col = brassSpec;
        else if (dx + dy < 2) col = brassLight;
        else if (dx + dy > 5) col = brassDark;
        px(ctx, x, y, col);
      } else if (dist < 2.2) {
        px(ctx, x, y, dist < 1.1 ? '#18100a' : brassLight);
      }
    }
  }
  // Top flat grip highlight so it reads clearly as a standable platform
  hline(ctx, 2, 0, 12, brassSpec);
  hline(ctx, 3, 1, 10, p.trimLight);
  return c;
}

// ----------------------------------------------------------------------------
// Destructible Gothic Candles / Candelabras / Wall Torches (4 Flicker Frames)
// ----------------------------------------------------------------------------
function buildCandleSprite(theme, frame) {
  const { c, ctx } = makeCanvas(TS, TS);
  const p = THEME_PAL[theme] || THEME_PAL[THEMES.COURTYARD];
  const sway = frame === 1 ? -1 : frame === 3 ? 1 : 0;
  const tall = frame % 2 === 0 ? 1 : 0;

  if (theme === THEMES.CATHEDRAL || theme === THEMES.THRONE) {
    // Ornate 3-branch golden gothic candelabra
    // Base
    rect(ctx, 4, 14, 8, 2, '#140c10');
    hline(ctx, 5, 14, 6, p.candleHi);
    // Stem
    rect(ctx, 7, 8, 2, 6, p.candleMetal);
    vline(ctx, 7, 8, 6, p.candleHi);
    // Cross arms
    hline(ctx, 3, 10, 10, p.candleMetal);
    hline(ctx, 4, 9, 8, p.candleHi);
    // 3 wax candles
    rect(ctx, 3, 7, 2, 3, '#f0e8d8');
    rect(ctx, 7, 6, 2, 3, '#f0e8d8');
    rect(ctx, 11, 7, 2, 3, '#f0e8d8');
    // 3 flickering flames
    drawPixelFlame(ctx, 3, 6, p, sway, tall, false);
    drawPixelFlame(ctx, 7, 5, p, -sway, 1 - tall, true);
    drawPixelFlame(ctx, 11, 6, p, sway, tall, false);
    return c;
  }

  if (theme === THEMES.CATACOMBS) {
    // Glowing blue-green subterranean brazier
    rect(ctx, 4, 13, 8, 3, '#0a1014');
    rect(ctx, 5, 13, 6, 2, p.candleMetal);
    rect(ctx, 3, 9, 10, 4, '#0a1014');
    rect(ctx, 4, 9, 8, 3, p.candleMetal);
    hline(ctx, 4, 9, 8, p.candleHi);
    // Cyan ghostly fire
    drawPixelFlame(ctx, 7, 8, p, sway, tall, true);
    px(ctx, 5, 8, p.flameOuter);
    px(ctx, 10, 8, p.flameOuter);
    px(ctx, 6 + sway, 6, p.flameMid);
    px(ctx, 9 + sway, 6, p.flameMid);
    return c;
  }

  if (theme === THEMES.CLOCKTOWER) {
    // Brass clockwork wall lamp
    rect(ctx, 5, 13, 6, 3, '#16100a');
    rect(ctx, 6, 11, 4, 3, p.candleMetal);
    rect(ctx, 4, 5, 8, 7, '#16100a');
    rect(ctx, 5, 6, 6, 5, p.flameOuter);
    rect(ctx, 6, 6 + (1 - tall), 4, 4, p.flameMid);
    rect(ctx, 7 + (sway > 0 ? 1 : 0), 7, 2, 2, p.flameCore);
    // Brass cap & lattice
    hline(ctx, 4, 4, 8, p.candleHi);
    hline(ctx, 5, 3, 6, p.candleMetal);
    hline(ctx, 4, 11, 8, p.candleHi);
    return c;
  }

  // COURTYARD — Classic Castlevania iron standing floor torch
  rect(ctx, 5, 14, 6, 2, '#100c18');
  hline(ctx, 6, 14, 4, p.metalLight);
  rect(ctx, 7, 8, 2, 6, p.metalDark);
  vline(ctx, 7, 8, 6, p.metalLight);
  // Iron bowl
  rect(ctx, 4, 7, 8, 3, '#100c18');
  rect(ctx, 5, 7, 6, 2, p.metalMid);
  hline(ctx, 5, 7, 6, p.candleHi);
  // Crisp pixel fire
  drawPixelFlame(ctx, 7, 6, p, sway, tall, true);
  return c;
}

function drawPixelFlame(ctx, cx, baseY, p, sway, tall, big) {
  if (big) {
    rect(ctx, cx - 1, baseY - 2, 4, 3, p.flameOuter);
    rect(ctx, cx, baseY - 3 - tall, 2, 3 + tall, p.flameMid);
    px(ctx, cx + sway, baseY - 4 - tall, p.flameOuter);
    rect(ctx, cx, baseY - 1, 2, 2, p.flameCore);
  } else {
    rect(ctx, cx, baseY - 2, 2, 2, p.flameOuter);
    px(ctx, cx + (sway > 0 ? 1 : 0), baseY - 3 - tall, p.flameMid);
    px(ctx, cx, baseY - 1, p.flameCore);
  }
}

// ----------------------------------------------------------------------------
// Initialization & Caching
// ----------------------------------------------------------------------------
export function initTileSprites() {
  if (initialized) return;
  initialized = true;

  for (const theme of Object.values(THEMES)) {
    // Solids (default & exposed top)
    tileCache.set(`${theme}:${TILES.SOLID}:0`, buildSolidTile(theme, false));
    tileCache.set(`${theme}:${TILES.SOLID}:1`, buildSolidTile(theme, true));
    // Platform
    tileCache.set(`${theme}:${TILES.PLATFORM}:0`, buildPlatformTile(theme));
    // Spike
    tileCache.set(`${theme}:${TILES.SPIKE}:0`, buildSpikeTile(theme));
    // Stairs
    tileCache.set(`${theme}:${TILES.STAIR_UP_RIGHT}:0`, buildStairTile(theme, true));
    tileCache.set(`${theme}:${TILES.STAIR_UP_LEFT}:0`, buildStairTile(theme, false));
    // Breakable wall
    tileCache.set(`${theme}:${TILES.BREAKABLE_WALL}:0`, buildBreakableWallTile(theme));
    // Boss gate (open & locked)
    tileCache.set(`${theme}:${TILES.BOSS_GATE}:0`, buildBossGateTile(theme, false));
    tileCache.set(`${theme}:${TILES.BOSS_GATE}:3`, buildBossGateTile(theme, true));

    // Animated 4-frame tiles
    for (let f = 0; f < 4; f++) {
      tileCache.set(`${theme}:${TILES.WATER}:0:${f}`, buildWaterTile(theme, false, f));
      tileCache.set(`${theme}:${TILES.WATER}:1:${f}`, buildWaterTile(theme, true, f));
      tileCache.set(`${theme}:${TILES.LAVA_OR_ABYSS}:0:${f}`, buildAbyssTile(theme, f));
      tileCache.set(`${theme}:${TILES.CHECKPOINT}:0:${f}`, buildCheckpointTile(theme, false, f));
      tileCache.set(`${theme}:${TILES.CHECKPOINT}:2:${f}`, buildCheckpointTile(theme, true, f));
      gearCache.set(`${theme}:${f}`, buildGearTile(theme, f));
      candleCache.set(`${theme}:${f}`, buildCandleSprite(theme, f));
    }
  }
}

// ----------------------------------------------------------------------------
// Public Drawing Functions (top-left x, y of 16x16 cell)
// ----------------------------------------------------------------------------
export function drawTile(ctx, theme, tileId, x, y, time = 0, variant = 0) {
  if (!initialized) initTileSprites();
  if (!tileId || tileId === TILES.EMPTY) return;

  const t = THEME_PAL[theme] ? theme : THEMES.COURTYARD;
  const rx = Math.round(x);
  const ry = Math.round(y);
  const anim4 = Math.floor(time * 6) & 3;

  if (tileId === TILES.CANDLE) {
    drawCandle(ctx, t, rx, ry, time);
    return;
  }

  let sprite = null;
  switch (tileId) {
    case TILES.SOLID: {
      const topFlag = variant === 1 || (variant & 1) === 1 ? 1 : 0;
      sprite = tileCache.get(`${t}:${TILES.SOLID}:${topFlag}`);
      break;
    }
    case TILES.PLATFORM:
      sprite = tileCache.get(`${t}:${TILES.PLATFORM}:0`);
      break;
    case TILES.SPIKE:
      sprite = tileCache.get(`${t}:${TILES.SPIKE}:0`);
      break;
    case TILES.WATER: {
      const surf = variant === 1 || (variant & 1) === 1 ? 1 : 0;
      sprite = tileCache.get(`${t}:${TILES.WATER}:${surf}:${anim4}`);
      break;
    }
    case TILES.STAIR_UP_RIGHT:
      sprite = tileCache.get(`${t}:${TILES.STAIR_UP_RIGHT}:0`);
      break;
    case TILES.STAIR_UP_LEFT:
      sprite = tileCache.get(`${t}:${TILES.STAIR_UP_LEFT}:0`);
      break;
    case TILES.BREAKABLE_WALL:
      sprite = tileCache.get(`${t}:${TILES.BREAKABLE_WALL}:0`);
      break;
    case TILES.CHECKPOINT: {
      const active = variant === 2 || variant === 1 ? 2 : 0;
      sprite = tileCache.get(`${t}:${TILES.CHECKPOINT}:${active}:${anim4}`);
      break;
    }
    case TILES.BOSS_GATE: {
      const locked = variant === 3 || variant === 1 ? 3 : 0;
      sprite = tileCache.get(`${t}:${TILES.BOSS_GATE}:${locked}`);
      break;
    }
    case TILES.GEAR_PLATFORM: {
      const gearFrame = Math.floor(time * 8) & 3;
      sprite = gearCache.get(`${t}:${gearFrame}`);
      break;
    }
    case TILES.LAVA_OR_ABYSS:
      sprite = tileCache.get(`${t}:${TILES.LAVA_OR_ABYSS}:0:${anim4}`);
      break;
    default:
      sprite = tileCache.get(`${t}:${TILES.SOLID}:0`);
      break;
  }

  if (sprite) {
    ctx.drawImage(sprite, rx, ry);
  }
}

export function drawCandle(ctx, theme, x, y, time = 0) {
  if (!initialized) initTileSprites();
  const t = THEME_PAL[theme] ? theme : THEMES.COURTYARD;
  const phase = Math.floor(time * 8) & 3;
  const sprite = candleCache.get(`${t}:${phase}`);
  if (sprite) {
    ctx.drawImage(sprite, Math.round(x), Math.round(y));
  }
}
