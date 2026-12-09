// ============================================================================
// Zerda: Nocturne of Chaos — Multi-Layer Gothic Parallax Backgrounds
// 16-bit Castlevania (SotN / Rondo of Blood) pixel-art pre-baked layers.
// ============================================================================

import { THEMES, CANVAS_WIDTH, CANVAS_HEIGHT } from '../constants.js';

let initialized = false;
const bgCache = {};

// 4x4 Bayer dithering matrix for crisp 16-bit pixel sky transitions
const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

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
  ctx.fillRect(x | 0, y | 0, 1, 1);
}

function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x | 0, y | 0, w | 0, h | 0);
}

// Draw a crisp Bayer-dithered multi-band pixel sky
function drawDitheredSky(ctx, w, h, bands) {
  const n = bands.length - 1;
  for (let y = 0; y < h; y++) {
    const t = (y / Math.max(1, h - 1)) * n;
    const idx = Math.min(n - 1, Math.floor(t));
    const frac = t - idx;
    const colA = bands[idx];
    const colB = bands[idx + 1];
    const threshold = frac * 16;
    for (let x = 0; x < w; x++) {
      const b = BAYER4[y & 3][x & 3];
      ctx.fillStyle = b < threshold ? colB : colA;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

// Crisp pixel circle
function drawPixelCircle(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  const r2 = r * r;
  for (let y = -r; y <= r; y++) {
    const span = Math.floor(Math.sqrt(Math.max(0, r2 - y * y)));
    ctx.fillRect((cx - span) | 0, (cy + y) | 0, span * 2 + 1, 1);
  }
}

// Draw a tiled layer seamlessly wrapping horizontally
function drawWrappedLayer(ctx, canvas, offsetX, offsetY, viewW) {
  const w = canvas.width;
  let sx = -(((offsetX % w) + w) % w);
  sx = Math.round(sx);
  const sy = Math.round(offsetY);
  while (sx < viewW) {
    ctx.drawImage(canvas, sx, sy);
    sx += w;
  }
}

// ============================================================================
// 1. COURTYARD — Moonlit Blood Moon, Castle Spires, Dead Trees & Iron Fence
// ============================================================================
function buildCourtyardBg() {
  const W = CANVAS_WIDTH;
  const H = CANVAS_HEIGHT;

  // Sky + Giant Crimson Blood Moon
  const sky = makeCanvas(W, H);
  drawDitheredSky(sky.ctx, W, H, [
    '#070512', '#100a24', '#1d1038', '#331242', '#4c1438', '#240c24',
  ]);

  // Pixel stars
  for (let i = 0; i < 65; i++) {
    const sx = (i * 97 + 19) % W;
    const sy = (i * 43 + 7) % 125;
    px(sky.ctx, sx, sy, i % 5 === 0 ? '#ffd8e4' : i % 3 === 0 ? '#9eb4ff' : '#58588a');
  }

  // Huge Crimson Blood Moon (upper right)
  const mx = 368;
  const my = 74;
  // Soft dithered blood halo
  for (let y = -52; y <= 52; y++) {
    for (let x = -52; x <= 52; x++) {
      const d = Math.hypot(x, y);
      if (d > 33 && d < 50) {
        const frac = 1 - (d - 33) / 17;
        if (BAYER4[(my + y) & 3][(mx + x) & 3] < frac * 10) {
          px(sky.ctx, mx + x, my + y, d < 41 ? '#7a122e' : '#4a0c26');
        }
      }
    }
  }
  drawPixelCircle(sky.ctx, mx, my, 33, '#881024');
  drawPixelCircle(sky.ctx, mx - 1, my - 1, 31, '#b81a30');
  drawPixelCircle(sky.ctx, mx - 3, my - 3, 27, '#dd2c42');
  drawPixelCircle(sky.ctx, mx - 6, my - 6, 19, '#f44c5c');
  // Moon craters & maria texture
  drawPixelCircle(sky.ctx, mx + 10, my + 8, 9, '#941428');
  drawPixelCircle(sky.ctx, mx - 12, my + 12, 7, '#a0182c');
  drawPixelCircle(sky.ctx, mx + 6, my - 13, 6, '#b41e32');
  drawPixelCircle(sky.ctx, mx - 14, my - 8, 5, '#c4243a');
  drawPixelCircle(sky.ctx, mx + 14, my - 3, 4, '#8c1224');
  // Crisp highlight crescent rim
  for (let y = -28; y <= 20; y++) {
    const x = -Math.round(Math.sqrt(Math.max(0, 30 * 30 - y * y)));
    if (x < -10) px(sky.ctx, mx + x + 1, my + y, '#ff9aa4');
  }

  // Cloud layer (seamless 480w)
  const clouds = makeCanvas(W, 130);
  const cCtx = clouds.ctx;
  const cloudBands = [
    { x: 20, y: 42, w: 96, h: 12 },
    { x: 165, y: 66, w: 120, h: 14 },
    { x: 310, y: 50, w: 110, h: 11 },
    { x: 395, y: 88, w: 90, h: 13 },
    { x: 70, y: 94, w: 80, h: 10 },
  ];
  for (const cb of cloudBands) {
    for (let dy = 0; dy < cb.h; dy++) {
      const inset = Math.abs(dy - cb.h / 2) * 3;
      const col = dy < 3 ? '#5a2244' : dy < 7 ? '#2c1434' : '#180c24';
      rect(cCtx, cb.x + inset, cb.y + dy, Math.max(4, cb.w - inset * 2), 1, col);
    }
  }

  // Far layer: Distant Castlevania Castle Spires & Craggy Cliffs (seamless 480w)
  const far = makeCanvas(W, H);
  const fCtx = far.ctx;
  // Jagged mountain cliff silhouette
  for (let x = 0; x < W; x++) {
    const h = 152 + Math.round(Math.sin(x * 0.026) * 20 + Math.cos(x * 0.065) * 10);
    rect(fCtx, x, h, 1, H - h, '#140c22');
    px(fCtx, x, h, '#3a1c3c');
  }
  // Distant Gothic Castle Keep & Spires
  const drawSpire = (cx, topY, baseW, bodyH, lit) => {
    // Needle spire roof
    for (let y = 0; y < 34; y++) {
      const hw = Math.floor((y / 34) * (baseW / 2 + 2));
      rect(fCtx, cx - hw, topY + y, hw * 2 + 1, 1, '#10091c');
      if (hw > 1) px(fCtx, cx - hw, topY + y, '#4a1d3e');
    }
    // Tower body
    rect(fCtx, cx - baseW / 2, topY + 34, baseW, bodyH, '#120a20');
    rect(fCtx, cx - baseW / 2, topY + 34, 2, bodyH, '#36183a');
    // Battlements
    for (let bx = -baseW / 2; bx < baseW / 2; bx += 4) {
      rect(fCtx, cx + bx, topY + 31, 2, 3, '#1a0e2c');
    }
    // Lit warm gothic lancet windows
    if (lit) {
      for (let wy = topY + 44; wy < topY + 34 + bodyH - 12; wy += 16) {
        rect(fCtx, cx - 1, wy, 3, 6, '#e85a38');
        px(fCtx, cx, wy + 1, '#ffe088');
      }
    }
  };
  drawSpire(90, 86, 16, 80, true);
  drawSpire(124, 58, 24, 110, true);
  drawSpire(156, 78, 18, 90, false);
  // Connecting castle bridge between towers
  rect(fCtx, 98, 130, 56, 7, '#120a20');
  rect(fCtx, 98, 130, 56, 1, '#3d1c3c');
  drawSpire(300, 92, 18, 82, true);
  drawSpire(326, 72, 22, 100, true);
  drawSpire(430, 102, 16, 72, false);

  // Mid layer: Gnarled dead trees & ruined gothic archway (seamless 320w)
  const mid = makeCanvas(320, H);
  const mCtx = mid.ctx;
  const drawDeadTree = (tx, baseY, scale) => {
    const trunkW = Math.round(7 * scale);
    rect(mCtx, tx - trunkW / 2, baseY - 68 * scale, trunkW, 68 * scale, '#1b1126');
    rect(mCtx, tx - trunkW / 2, baseY - 68 * scale, 2, 68 * scale, '#322042');
    // Crooked branches
    const branches = [
      [-1, -52, -24, -78], [1, -46, 26, -74], [-2, -32, -20, -48],
      [2, -62, 18, -90], [-1, -66, -16, -92],
    ];
    for (const [x0, y0, x1, y1] of branches) {
      const steps = 22;
      for (let s = 0; s <= steps; s++) {
        const bx = tx + (x0 + (x1 - x0) * (s / steps)) * scale;
        const by = baseY + (y0 + (y1 - y0) * (s / steps)) * scale;
        const th = s < 10 ? 3 : s < 16 ? 2 : 1;
        rect(mCtx, bx, by, th, th, '#1b1126');
      }
    }
  };
  drawDeadTree(52, H - 20, 1.0);
  drawDeadTree(195, H - 18, 0.85);
  drawDeadTree(286, H - 22, 1.1);
  // Ruined gothic stone arch between trees
  rect(mCtx, 114, 152, 10, 96, '#1e152c');
  rect(mCtx, 156, 152, 10, 96, '#1e152c');
  rect(mCtx, 114, 144, 52, 10, '#1e152c');
  rect(mCtx, 114, 144, 52, 2, '#3c2a50');
  rect(mCtx, 124, 154, 32, 8, '#140c20');

  // Near layer: Wrought-iron gothic fence & graveyard crosses (seamless 240w)
  const near = makeCanvas(240, H);
  const nCtx = near.ctx;
  // Horizontal iron rails
  rect(nCtx, 0, H - 56, 240, 2, '#0d0914');
  rect(nCtx, 0, H - 28, 240, 3, '#0d0914');
  rect(nCtx, 0, H - 56, 240, 1, '#2a203c');
  for (let x = 4; x < 240; x += 12) {
    rect(nCtx, x, H - 64, 2, 64, '#0d0914');
    px(nCtx, x, H - 65, '#3a2c50');
    px(nCtx, x - 1, H - 62, '#0d0914');
    px(nCtx, x + 2, H - 62, '#0d0914');
  }
  // Ornate stone fence pillar every 120px
  for (const pxPos of [0, 120]) {
    rect(nCtx, pxPos, H - 78, 12, 78, '#161124');
    rect(nCtx, pxPos + 1, H - 78, 2, 78, '#362c4c');
    rect(nCtx, pxPos - 1, H - 82, 14, 4, '#241c38');
  }

  return { sky: sky.c, clouds: clouds.c, far: far.c, mid: mid.c, near: near.c };
}

// ============================================================================
// 2. CATHEDRAL — Vaulted Arches, Stained-Glass Rose Windows & Chandeliers
// ============================================================================
function buildCathedralBg() {
  const W = CANVAS_WIDTH;
  const H = CANVAS_HEIGHT;

  // Back nave stone wall with subtle vertical ashlar texture
  const sky = makeCanvas(W, H);
  drawDitheredSky(sky.ctx, W, H, ['#0c0818', '#18102c', '#261842', '#1c1230', '#120a1e']);

  // Far layer: Stained-glass Rose Windows & Gothic Lancet Windows (seamless 240w)
  const far = makeCanvas(240, H);
  const fCtx = far.ctx;
  // Stone wall ribs
  for (let y = 0; y < H; y += 16) {
    rect(fCtx, 0, y, 240, 1, 'rgba(10, 6, 18, 0.45)');
  }

  // Tall gothic stained-glass rose + lancet window centered at x=120
  const wx = 120;
  // Pointed window recess
  rect(fCtx, wx - 36, 86, 72, 140, '#0a0614');
  drawPixelCircle(fCtx, wx, 86, 36, '#0a0614');
  // Radiant stained glass rose mosaic
  const roseR = 32;
  for (let dy = -roseR; dy <= roseR; dy++) {
    for (let dx = -roseR; dx <= roseR; dx++) {
      const d = Math.hypot(dx, dy);
      if (d <= roseR) {
        const ang = Math.atan2(dy, dx);
        const spoke = Math.abs(Math.sin(ang * 6)) < 0.14;
        const ring = Math.abs(d - 11) < 1.3 || Math.abs(d - 22) < 1.3 || d > roseR - 2;
        if (spoke || ring) {
          px(fCtx, wx + dx, 86 + dy, '#140c22');
        } else {
          const sector = Math.floor(((ang + Math.PI) / (Math.PI * 2)) * 12) % 4;
          const cols = ['#c42048', '#7832c8', '#2288d8', '#e8a830'];
          const bright = d < 10 ? '#ffd878' : cols[sector];
          px(fCtx, wx + dx, 86 + dy, bright);
        }
      }
    }
  }
  // Tall stained-glass lower lancet panes
  for (let lx = wx - 28; lx <= wx + 18; lx += 22) {
    rect(fCtx, lx, 122, 14, 96, '#261854');
    for (let ly = 124; ly < 216; ly += 8) {
      const c = ((ly / 8) | 0) % 3 === 0 ? '#a81c44' : ((ly / 8) | 0) % 3 === 1 ? '#3862c8' : '#782cb8';
      rect(fCtx, lx + 2, ly, 10, 6, c);
      rect(fCtx, lx + 4, ly + 1, 4, 2, '#d8b4ff');
    }
  }
  // Stone tracery pillars flanking window
  rect(fCtx, 0, 0, 26, H, '#1e1632');
  rect(fCtx, 214, 0, 26, H, '#1e1632');
  rect(fCtx, 24, 0, 2, H, '#443462');
  rect(fCtx, 214, 0, 2, H, '#443462');

  // Diagonal translucent stained-glass light shafts (mid layer 240w)
  const mid = makeCanvas(240, H);
  const mCtx = mid.ctx;
  // Soft diagonal pixel light beams
  mCtx.fillStyle = 'rgba(180, 90, 255, 0.08)';
  for (let i = 0; i < 160; i += 2) {
    mCtx.fillRect(92 - i * 0.42, 72 + i, 56, 2);
  }
  mCtx.fillStyle = 'rgba(255, 110, 150, 0.06)';
  for (let i = 0; i < 140; i += 2) {
    mCtx.fillRect(112 - i * 0.42, 92 + i, 34, 2);
  }
  // Hanging gothic chandelier at x=120
  rect(mCtx, 119, 0, 2, 52, '#2a1c38');
  rect(mCtx, 98, 52, 44, 3, '#4a3218');
  rect(mCtx, 100, 51, 40, 1, '#c89838');
  rect(mCtx, 108, 55, 24, 4, '#2c1c28');
  // Tiny chandelier candle flames
  for (const cx of [100, 110, 120, 130, 140]) {
    rect(mCtx, cx - 1, 46, 2, 5, '#e6dcc8');
    rect(mCtx, cx - 1, 43, 2, 3, '#ff9830');
    px(mCtx, cx, 44, '#fff8c8');
  }

  // Near layer: Tall vaulted colonnade arches (seamless 320w)
  const near = makeCanvas(320, H);
  const nCtx = near.ctx;
  // Vaulted ceiling top
  rect(nCtx, 0, 0, 320, 24, '#130c22');
  for (const pxPos of [0, 160]) {
    rect(nCtx, pxPos, 0, 18, H, '#171028');
    rect(nCtx, pxPos + 16, 0, 2, H, '#3c2c58');
    rect(nCtx, pxPos + 2, 0, 2, H, '#0c0816');
    // Pointed arch spandrels
    for (let dy = 0; dy < 38; dy++) {
      const span = Math.round(Math.pow(1 - dy / 38, 1.6) * 52);
      rect(nCtx, pxPos + 18, 24 + dy, span, 1, '#171028');
      px(nCtx, pxPos + 18 + span, 24 + dy, '#4a3668');
      rect(nCtx, (pxPos + 160 - span) % 320, 24 + dy, span, 1, '#171028');
    }
  }

  return { sky: sky.c, far: far.c, mid: mid.c, near: near.c };
}

// ============================================================================
// 3. CATACOMBS — Cavern Stalactites, Aqueduct Waterfalls & Crypt Skulls
// ============================================================================
function buildCatacombsBg() {
  const W = CANVAS_WIDTH;
  const H = CANVAS_HEIGHT;

  const sky = makeCanvas(W, H);
  drawDitheredSky(sky.ctx, W, H, ['#040a0e', '#081820', '#0c2630', '#0a1e26', '#051016']);

  // Far layer: Ancient subterranean aqueduct arches (seamless 240w)
  const far = makeCanvas(240, H);
  const fCtx = far.ctx;
  // Jagged stalactite ceiling
  for (let x = 0; x < 240; x++) {
    const sh = 14 + Math.round(Math.abs(Math.sin(x * 0.14) * 18 + Math.cos(x * 0.37) * 8));
    rect(fCtx, x, 0, 1, sh, '#071016');
    if (x % 3 === 0) px(fCtx, x, sh - 1, '#1d444e');
  }
  // Ancient submerged aqueduct arches
  rect(fCtx, 0, 74, 240, 18, '#0c1d24');
  rect(fCtx, 0, 74, 240, 2, '#224a56');
  for (const ax of [10, 90, 170]) {
    rect(fCtx, ax, 92, 18, H - 92, '#0c1d24');
    rect(fCtx, ax + 16, 92, 2, H - 92, '#1f444e');
    // Arch curve
    for (let dy = 0; dy < 20; dy++) {
      const sp = Math.round(Math.sqrt(Math.max(0, 400 - dy * dy)) * 0.7);
      rect(fCtx, ax + 18, 92 + dy, sp, 1, '#0c1d24');
      rect(fCtx, ax + 78 - sp, 92 + dy, sp, 1, '#0c1d24');
    }
  }

  // Mid layer: Crypt ossuary wall niches with stone skulls & glowing cyan moss (seamless 320w)
  const mid = makeCanvas(320, H);
  const mCtx = mid.ctx;
  for (const pxPos of [20, 180]) {
    // Crypt pillar
    rect(mCtx, pxPos, 28, 36, H - 28, '#10222a');
    rect(mCtx, pxPos, 28, 2, H - 28, '#28525e');
    rect(mCtx, pxPos + 34, 28, 2, H - 28, '#071016');
    // Recessed skull alcove
    rect(mCtx, pxPos + 8, 90, 20, 32, '#061014');
    // Carved giant crypt skull
    rect(mCtx, pxPos + 12, 95, 12, 10, '#6e7a78');
    rect(mCtx, pxPos + 13, 94, 10, 2, '#92a29e');
    rect(mCtx, pxPos + 14, 99, 3, 3, '#051014');
    rect(mCtx, pxPos + 19, 99, 3, 3, '#051014');
    // Glowing cyan pinpoints in skull eyes
    px(mCtx, pxPos + 15, 100, '#1ce8e0');
    px(mCtx, pxPos + 20, 100, '#1ce8e0');
    rect(mCtx, pxPos + 14, 106, 8, 4, '#566462');
    // Glowing bioluminescent moss veins
    for (let my = 42; my < 190; my += 18) {
      px(mCtx, pxPos + 3, my, '#1cc4b8');
      px(mCtx, pxPos + 4, my + 1, '#0e7878');
    }
  }
  // Hanging cobwebs & chains
  for (const cx of [100, 260]) {
    for (let cy = 0; cy < 110; cy += 4) {
      rect(mCtx, cx, cy, 2, 3, '#1a323a');
      px(mCtx, cx, cy, '#38626e');
    }
  }

  return { sky: sky.c, far: far.c, mid: mid.c };
}

// ============================================================================
// 4. CLOCKTOWER — Backlit Roman Clock Face, Rotating Brass Gears & Pendulums
// ============================================================================
function buildClocktowerBg() {
  const W = CANVAS_WIDTH;
  const H = CANVAS_HEIGHT;

  // Warm bronze-charcoal dithered background + giant backlit Gothic Clock Face
  const sky = makeCanvas(W, H);
  drawDitheredSky(sky.ctx, W, H, ['#100a08', '#1e140e', '#322014', '#4a2e18', '#22140c']);

  // Giant backlit clock face centered at (240, 128)
  const cx = 240;
  const cy = 128;
  drawPixelCircle(sky.ctx, cx, cy, 94, '#1a100a');
  drawPixelCircle(sky.ctx, cx, cy, 90, '#6a481e');
  drawPixelCircle(sky.ctx, cx, cy, 84, '#241810');
  // Warm moonlit parchment/amber clock dial
  drawPixelCircle(sky.ctx, cx, cy, 78, '#8a622a');
  drawPixelCircle(sky.ctx, cx, cy, 74, '#b8863c');
  drawPixelCircle(sky.ctx, cx, cy, 62, '#9a6e2e');
  drawPixelCircle(sky.ctx, cx, cy, 58, '#462c16');
  drawPixelCircle(sky.ctx, cx, cy, 52, '#6a4620');
  // 12 radial hour spokes & tick marks
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    for (let r = 10; r <= 78; r += 2) {
      const gx = cx + Math.cos(a) * r;
      const gy = cy + Math.sin(a) * r;
      rect(sky.ctx, gx, gy, i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1, '#1c120a');
    }
    // Roman numeral marker blocks around outer ring
    const nx = cx + Math.cos(a) * 67;
    const ny = cy + Math.sin(a) * 67;
    rect(sky.ctx, nx - 3, ny - 3, 6, 6, '#1a1008');
    rect(sky.ctx, nx - 2, ny - 2, 4, 4, '#f0c860');
  }

  // Pre-bake 3 colossal pixel-art brass gear sprites for smooth real-time rotation!
  const buildBigGear = (radius, teeth, colDark, colMid, colLight) => {
    const size = (radius + 10) * 2;
    const g = makeCanvas(size, size);
    const gCtx = g.ctx;
    const gc = size / 2;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x - gc;
        const dy = y - gc;
        const dist = Math.hypot(dx, dy);
        const ang = Math.atan2(dy, dx);
        const tooth = Math.cos(ang * teeth) > 0.2 ? 6 : 0;
        const outer = radius + tooth;
        const rimInner = radius - 9;
        const hubOuter = Math.max(8, radius * 0.28);
        const isSpoke = Math.abs(Math.sin(ang * 3)) < 0.2;
        if ((dist <= outer && dist >= rimInner) || (dist < rimInner && dist >= hubOuter && isSpoke) || (dist < hubOuter && dist > 4)) {
          let col = colMid;
          if (dist > outer - 2 || dist < 6) col = '#140c08';
          else if (dx + dy < -radius * 0.35) col = colLight;
          else if (dx + dy > radius * 0.35) col = colDark;
          px(gCtx, x, y, col);
        }
      }
    }
    return g.c;
  };

  const gearLarge = buildBigGear(54, 16, '#3c2612', '#6e481e', '#b68032');
  const gearMed = buildBigGear(36, 12, '#2e1e10', '#583c1a', '#9c702c');
  const gearSmall = buildBigGear(24, 10, '#4a3014', '#865a22', '#d49c3c');

  // Near structural iron scaffolding trusses (seamless 240w)
  const near = makeCanvas(240, H);
  const nCtx = near.ctx;
  for (const bx of [0, 224]) {
    rect(nCtx, bx, 0, 14, H, '#18100c');
    rect(nCtx, bx + 2, 0, 2, H, '#443020');
    for (let y = 8; y < H; y += 20) {
      rect(nCtx, bx + 4, y, 6, 10, '#0c0806');
      px(nCtx, bx + 2, y, '#8e6830');
      px(nCtx, bx + 11, y, '#8e6830');
    }
  }
  // Horizontal gantry truss near top
  rect(nCtx, 0, 32, 240, 8, '#1a110c');
  rect(nCtx, 0, 32, 240, 1, '#584028');
  for (let x = 0; x < 240; x += 12) {
    rect(nCtx, x + 2, 34, 8, 4, '#0c0806');
  }

  return { sky: sky.c, gearLarge, gearMed, gearSmall, near: near.c };
}

// ============================================================================
// 5. THRONE — Crimson Eclipse, Storm Lightning, Shattered Window & Banners
// ============================================================================
function buildThroneBg() {
  const W = CANVAS_WIDTH;
  const H = CANVAS_HEIGHT;

  // Storm-lit Crimson Eclipse Sky
  const sky = makeCanvas(W, H);
  drawDitheredSky(sky.ctx, W, H, ['#08020a', '#1c0614', '#3c0a1c', '#680e24', '#340614', '#12030a']);

  // Giant Crimson Eclipse centered behind the Throne (240, 96)
  const ex = 240;
  const ey = 92;
  // Blazing corona rays
  for (let y = -68; y <= 68; y++) {
    for (let x = -68; x <= 68; x++) {
      const d = Math.hypot(x, y);
      if (d > 34 && d < 66) {
        const ang = Math.atan2(y, x);
        const flare = Math.sin(ang * 9) * 5 + Math.cos(ang * 5) * 4;
        const frac = Math.max(0, 1 - (d - 34) / (26 + flare));
        if (BAYER4[(ey + y) & 3][(ex + x) & 3] < frac * 14) {
          px(sky.ctx, ex + x, ey + y, d < 42 ? '#ff384c' : d < 52 ? '#b81028' : '#680a1c');
        }
      }
    }
  }
  drawPixelCircle(sky.ctx, ex, ey, 36, '#ff6858');
  drawPixelCircle(sky.ctx, ex, ey, 34, '#ff2640');
  // Black eclipse core
  drawPixelCircle(sky.ctx, ex, ey, 31, '#08020a');
  // Faint inner rim flare
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    px(sky.ctx, ex + Math.cos(a) * 32, ey + Math.sin(a) * 32, i % 2 === 0 ? '#ffd898' : '#ff4050');
  }

  // Far layer: Shattered Cathedral Window Frame & Jagged Storm Spires (seamless 480w)
  const far = makeCanvas(W, H);
  const fCtx = far.ctx;
  // Massive Gothic window frame silhouetted around eclipse
  rect(fCtx, 0, 0, 130, H, '#12060e');
  rect(fCtx, 350, 0, 130, H, '#12060e');
  rect(fCtx, 0, 0, W, 28, '#12060e');
  // Pointed arch outline framing center window
  for (let y = 0; y < 86; y++) {
    const inset = Math.round(Math.pow(1 - y / 86, 1.5) * 110);
    rect(fCtx, 130, 28 + y, inset, 1, '#12060e');
    rect(fCtx, 350 - inset, 28 + y, inset, 1, '#12060e');
    px(fCtx, 130 + inset, 28 + y, '#541428');
    px(fCtx, 350 - inset - 1, 28 + y, '#541428');
  }
  // Shattered gothic window tracery bars (broken jaggedly in center!)
  rect(fCtx, 185, 28, 5, 74, '#160812');
  rect(fCtx, 185, 162, 5, 108, '#160812');
  rect(fCtx, 290, 28, 5, 88, '#160812');
  rect(fCtx, 290, 152, 5, 118, '#160812');
  rect(fCtx, 130, 156, 55, 5, '#160812');
  rect(fCtx, 295, 156, 55, 5, '#160812');

  // Mid layer: Towering Obsidian Throne Pillars & Tattered Royal Crimson Banners (seamless 240w)
  const mid = makeCanvas(240, H);
  const mCtx = mid.ctx;
  for (const pxPos of [12, 132]) {
    // Obsidian fluted column
    rect(mCtx, pxPos, 0, 22, H, '#180a14');
    rect(mCtx, pxPos + 2, 0, 3, H, '#3c182c');
    rect(mCtx, pxPos + 18, 0, 2, H, '#0c040a');
    // Glowing crimson carved runes down column center
    for (let ry = 48; ry < H - 30; ry += 28) {
      rect(mCtx, pxPos + 9, ry, 4, 8, '#7a0e24');
      rect(mCtx, pxPos + 10, ry + 2, 2, 4, '#ff2c48');
    }
    // Tattered royal crimson & gold banner hanging next to pillar
    const bx = pxPos + 40;
    rect(mCtx, bx - 2, 26, 28, 4, '#8c641c');
    rect(mCtx, bx - 1, 27, 26, 1, '#f4c84c');
    for (let by = 30; by < 156; by++) {
      // Tattered forked bottom edge
      const tatter = by > 136 ? Math.abs(((by * 3) % 7) - 3) : 0;
      if (by > 142 && Math.abs(12 - (by - 142)) < 4) continue;
      rect(mCtx, bx + tatter, by, 24 - tatter * 2, 1, '#580a18');
      rect(mCtx, bx + 2 + tatter, by, 20 - tatter * 2, 1, '#8c1026');
      // Gold trim borders
      if (tatter === 0) {
        px(mCtx, bx + 2, by, '#d8a436');
        px(mCtx, bx + 21, by, '#d8a436');
      }
    }
    // Gold eclipse crest emblem on banner
    drawPixelCircle(mCtx, bx + 12, 76, 6, '#e6b440');
    drawPixelCircle(mCtx, bx + 12, 76, 4, '#240610');
  }

  return { sky: sky.c, far: far.c, mid: mid.c };
}

// ============================================================================
// Init & Runtime Renderer
// ============================================================================
export function initBgSprites() {
  if (initialized) return;
  initialized = true;
  bgCache[THEMES.COURTYARD] = buildCourtyardBg();
  bgCache[THEMES.CATHEDRAL] = buildCathedralBg();
  bgCache[THEMES.CATACOMBS] = buildCatacombsBg();
  bgCache[THEMES.CLOCKTOWER] = buildClocktowerBg();
  bgCache[THEMES.THRONE] = buildThroneBg();
}

export function drawBackground(ctx, theme, cameraX = 0, cameraY = 0, width = CANVAS_WIDTH, height = CANVAS_HEIGHT, time = 0) {
  if (!initialized) initBgSprites();
  const t = bgCache[theme] ? theme : THEMES.COURTYARD;
  const bg = bgCache[t];

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Base sky layer
  ctx.drawImage(bg.sky, 0, 0, width, height);

  if (t === THEMES.COURTYARD) {
    // Slowly drifting night clouds
    drawWrappedLayer(ctx, bg.clouds, cameraX * 0.06 + time * 5, 0, width);
    // Distant castle spires & cliffs
    drawWrappedLayer(ctx, bg.far, cameraX * 0.14, Math.min(0, -cameraY * 0.06), width);
    // Mid dead trees & ruined arches
    drawWrappedLayer(ctx, bg.mid, cameraX * 0.30, Math.min(0, -cameraY * 0.10), width);
    // Near wrought-iron gothic fence
    drawWrappedLayer(ctx, bg.near, cameraX * 0.52, Math.min(0, -cameraY * 0.15), width);
    // Drifting low pixel mist bands
    ctx.fillStyle = 'rgba(130, 120, 185, 0.10)';
    for (let i = 0; i < 4; i++) {
      const mx = Math.round(-((cameraX * 0.4 + time * (10 + i * 4) + i * 130) % (width + 160)) + width);
      ctx.fillRect(mx - 140, height - 38 + i * 7, 150, 5);
    }
  } else if (t === THEMES.CATHEDRAL) {
    drawWrappedLayer(ctx, bg.far, cameraX * 0.16, 0, width);
    drawWrappedLayer(ctx, bg.mid, cameraX * 0.32, 0, width);
    // Subtle shimmering candle glow on chandeliers
    const pulse = 0.06 + Math.sin(time * 7) * 0.02;
    ctx.fillStyle = `rgba(255, 190, 100, ${pulse.toFixed(3)})`;
    const cw = bg.mid.width;
    let cxPos = -(((cameraX * 0.32) % cw) + cw) % cw;
    while (cxPos < width + 60) {
      ctx.fillRect(Math.round(cxPos + 96), 38, 48, 22);
      cxPos += cw;
    }
    drawWrappedLayer(ctx, bg.near, cameraX * 0.50, 0, width);
  } else if (t === THEMES.CATACOMBS) {
    // Animated glowing subterranean waterfalls behind arches
    const wfPeriod = 240;
    let wx = -(((cameraX * 0.15) % wfPeriod) + wfPeriod) % wfPeriod;
    while (wx < width + 80) {
      for (const fx of [42, 122, 202]) {
        const x = Math.round(wx + fx);
        ctx.fillStyle = '#0c4658';
        ctx.fillRect(x, 82, 18, height - 82);
        ctx.fillStyle = '#188ea8';
        ctx.fillRect(x + 3, 82, 12, height - 82);
        // Falling pixel foam streaks
        ctx.fillStyle = '#7cf6ff';
        const scroll = Math.floor(time * 52) % 24;
        for (let y = 82 + scroll; y < height; y += 24) {
          ctx.fillRect(x + 4, y, 3, 9);
          ctx.fillRect(x + 11, y - 10, 3, 7);
        }
      }
      wx += wfPeriod;
    }
    drawWrappedLayer(ctx, bg.far, cameraX * 0.15, 0, width);
    drawWrappedLayer(ctx, bg.mid, cameraX * 0.36, 0, width);
    // Low subterranean glowing mist
    ctx.fillStyle = 'rgba(28, 220, 210, 0.08)';
    for (let i = 0; i < 3; i++) {
      const mx = Math.round(-((cameraX * 0.45 + time * (8 + i * 3) + i * 160) % (width + 180)) + width);
      ctx.fillRect(mx - 150, height - 30 + i * 8, 170, 6);
    }
  } else if (t === THEMES.CLOCKTOWER) {
    // Slowly ticking giant clock hands on the backlit clock face
    const cx = 240;
    const cy = 128;
    const drawHand = (angle, len, thickness, color) => {
      ctx.fillStyle = color;
      for (let r = 0; r <= len; r += 2) {
        const hx = Math.round(cx + Math.cos(angle) * r);
        const hy = Math.round(cy + Math.sin(angle) * r);
        ctx.fillRect(hx - 1, hy - 1, thickness, thickness);
      }
    };
    drawHand(time * 0.12 - Math.PI / 2, 64, 3, '#180e08');
    drawHand(time * 0.015 - Math.PI / 4, 42, 4, '#24140a');

    // Swinging silhouette pendulum behind gears
    const pendAng = Math.sin(time * 2.1) * 0.36;
    const pxEnd = Math.round(cx + Math.sin(pendAng) * 165);
    const pyEnd = Math.round(20 + Math.cos(pendAng) * 165);
    ctx.fillStyle = '#140c08';
    for (let s = 0; s <= 40; s++) {
      const rx = Math.round(cx + (pxEnd - cx) * (s / 40));
      const ry = Math.round(20 + (pyEnd - 20) * (s / 40));
      ctx.fillRect(rx - 1, ry, 3, 4);
    }
    drawPixelCircle(ctx, pxEnd, pyEnd, 14, '#5a3a18');
    drawPixelCircle(ctx, pxEnd - 2, pyEnd - 2, 10, '#9c6c28');

    // Interlocking colossal rotating brass gears in parallax!
    const drawRotGear = (img, worldX, y, parallax, speed) => {
      const period = 320;
      let gx = (((worldX - cameraX * parallax) % period) + period) % period - 60;
      while (gx < width + 80) {
        ctx.save();
        ctx.translate(Math.round(gx), Math.round(y));
        ctx.rotate(time * speed);
        ctx.drawImage(img, -img.width / 2, -img.height / 2);
        ctx.restore();
        gx += period;
      }
    };
    drawRotGear(bg.gearLarge, 90, 96, 0.18, 0.35);
    drawRotGear(bg.gearMed, 178, 128, 0.18, -0.52);
    drawRotGear(bg.gearLarge, 268, 212, 0.28, -0.32);
    drawRotGear(bg.gearSmall, 152, 206, 0.36, 0.72);
    drawRotGear(bg.gearMed, 40, 218, 0.36, 0.48);

    // Near structural iron scaffolding
    drawWrappedLayer(ctx, bg.near, cameraX * 0.52, 0, width);
  } else if (t === THEMES.THRONE) {
    // Periodic dramatic lightning flash behind the shattered cathedral window!
    const cycle = time % 5.5;
    const flash = (cycle > 4.8 && cycle < 4.92) || (cycle > 4.98 && cycle < 5.06);
    if (flash) {
      ctx.fillStyle = 'rgba(255, 220, 230, 0.45)';
      ctx.fillRect(0, 0, width, height);
      // Jagged pixel lightning bolt across sky
      ctx.fillStyle = '#fff0f8';
      let lx = 200;
      for (let ly = 20; ly < 170; ly += 8) {
        const nx = lx + ((ly * 17) % 24) - 12;
        ctx.fillRect(lx, ly, 3, 9);
        ctx.fillRect(Math.min(lx, nx), ly + 7, Math.abs(nx - lx) + 3, 2);
        lx = nx;
      }
    }

    drawWrappedLayer(ctx, bg.far, cameraX * 0.10, 0, width);
    drawWrappedLayer(ctx, bg.mid, cameraX * 0.34, 0, width);

    // Rising glowing crimson eclipse embers in near parallax
    for (let i = 0; i < 16; i++) {
      const ex = ((i * 71 - cameraX * 0.5 + time * (12 + (i % 4) * 5)) % width + width) % width;
      const ey = ((height - ((time * (18 + (i % 5) * 6) + i * 37) % height)) + height) % height;
      ctx.fillStyle = i % 2 === 0 ? '#ff3850' : '#ffaa44';
      ctx.fillRect(Math.round(ex), Math.round(ey), 2, 2);
    }
  }

  ctx.restore();
}
