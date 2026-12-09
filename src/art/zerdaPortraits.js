// ============================================================================
// Zerda: Nocturne of Chaos — 32x32 Pixel-Art HUD Portraits
// Directly inspired by Zerda's Reference Expression Sheet:
//   normal, happy, serious, angry, hurt, ramen, water, chaos
// ============================================================================

import { PORTRAIT_MOODS } from '../constants.js';
import { PixelBuffer } from './pixelUtils.js';

const PORTRAIT_SIZE = 32;

// Shared rich 16-bit palette tuned directly to Zerda's reference art
const BASE_PALETTE = {
  'k': '#0b0718', // deep gothic ink outline / nose
  'd': '#140a8a', // royal blue-violet fur shadow
  'b': '#2818e8', // royal blue-violet fur base
  'B': '#5548ff', // royal blue-violet fur highlight
  'K': '#0088aa', // cyan hair shadow
  'c': '#00f0ff', // electric cyan bangs base
  'C': '#b8ffff', // electric cyan bangs specular
  'w': '#b8c4e0', // white fur cool shadow
  'W': '#f4f6ff', // white fur bright
  'p': '#c45c88', // inner ear pink shadow
  'P': '#f490b8', // inner ear soft pink
  's': '#7a0e18', // bandana crimson shadow
  'r': '#c81e2b', // bandana crimson base
  'R': '#ff4d5a', // bandana crimson highlight
  'm': '#9414a8', // eye magenta shadow
  'M': '#d828f0', // eye vivid magenta-purple
  'e': '#ff2040', // fierce crimson eye
  'E': '#ff8898', // crimson eye highlight
  't': '#f05a78', // tongue / mouth inside
  'T': '#5a1026', // dark mouth interior
  'y': '#ffd838', // golden sparkles / ramen noodles
  'Y': '#fff5a8', // bright yellow highlight
  'g': '#38c860', // ramen green scallions
  'o': '#d88830', // ramen broth / noodle shadow
  'a': '#ff98b0', // blush / naruto pink
  '1': '#18102e', // subtle backdrop dark
  '2': '#261848', // subtle backdrop mid
};

// Water Form translucent cyan-aqua palette
const WATER_PALETTE = {
  'k': '#083878', // deep ocean outline
  'd': '#0058b8', // deep water fur
  'b': '#0098e8', // water body mid
  'B': '#28d0ff', // water bright ridge
  'K': '#0080d0', // water bangs shadow
  'c': '#60f0ff', // water bangs bright
  'C': '#e0ffff', // white-cyan foam specular
  'w': '#38c0f0', // water muzzle shadow
  'W': '#98f4ff', // water muzzle bright
  'p': '#1888d8', // water inner ear
  'P': '#50d8ff', // water inner ear bright
  's': '#0050a8', // water bandana shadow
  'r': '#0088d8', // water bandana mid
  'R': '#48d8ff', // water bandana hi
  'm': '#004898', // closed eye line
  'M': '#003880',
  't': '#2098e0', // water mouth
  'T': '#064088',
  'y': '#b8faff', // splash droplets
  'Y': '#ffffff', // white foam glint
};

// ----------------------------------------------------------------------------
// Hand-crafted 32x32 Pixel-Art Portrait Grids (each row strictly 32 chars)
// ----------------------------------------------------------------------------

const GRID_NORMAL = [
  '................................',
  '....kk..................kk......',
  '...kWWk......kk........kWWk.....',
  '...kWwk....kkCCk......kwWWk.....',
  '..kbWWkk..kCCCCck....kkWWbk.....',
  '..kbPpkbkkccCCCcck..kbkpPbk.....',
  '..kbPPkbbkKccccCCckkbbkPPbk.....',
  '..kbPPkbbbkkKccCCCcbbbkbPbk.....',
  '..kdbPkbbbbbbKKcccCbbbkbPdk.....',
  '...kdbkbbBBBBbbKcckbbbkbdK......',
  '...kdbkbbkWWkbbbkkbWWkbbdk......',
  '....kdbbbkWMkbbbbbkWMkbbk.......',
  '....kdbbbkWMkbbbbbkWMkbbk.......',
  '...kkdbbbkWWkbbbbbkWWkbbdkk.....',
  '..kWWkdbbbkkbbWWbbkkbbdkWWk.....',
  '...kWWkdbbbWWWWWkWWbbdkWWk......',
  '..kWWWkdbWWWWkkWkkWWbdkWWWk.....',
  '...kwWWkWWWWWkkkkWWWWWkWWwk.....',
  '....kwWWWWWWWWkkWWWWWWWWwk......',
  '.....kwwWWkWWWWWWWWkWWwwk.......',
  '......kkwWWkkWWWWkkWWwkk........',
  '........kkwwWkkkkWwwkk..........',
  '.........krrkwwwwkrrk...kk......',
  '........kRRRRrrrrrRRk..kRRk.....',
  '........krRRRRrrrrrRk.kRrrk.....',
  '........kssrrrrrrrsskkkrrsk.....',
  '.......kbkssrrrrrsskrrrssk......',
  '......kbbbkssrrrsskbbbkksk......',
  '.....kbbbbWkssssskWbbbbk........',
  '.....kbbbWWWkssskWWWbbbk........',
  '....kdbbbWWWWkkkWWWWbbbdk.......',
  '....kdbbbWWWWWWWWWWWbbbdk.......',
];

const GRID_HAPPY = [
  '............y...................',
  '....kk.......y..........kk......',
  '...kWWk......kk........kWWk..y..',
  '...kWwk....kkCCk......kwWWk.y...',
  '..kbWWkk..kCCCCck....kkWWbk.....',
  '..kbPpkbkkccCCCcck..kbkpPbk.....',
  '..kbPPkbbkKccccCCckkbbkPPbk.....',
  '..kbPPkbbbkkKccCCCcbbbkbPbk.....',
  '..kdbPkbbbbbbKKcccCbbbkbPdk.....',
  '...kdbkbbBBBBbbKcckbbbkbdK......',
  '...kdbkbbbkkbbbbbbbkkbbbdk......',
  '....kdbbbkWWkbbbbbkWWkbbk.......',
  '....kdbbkWkkWkbbbkWkkWbbk.......',
  '...kkdbbkWbbWkbbbkWbbWkbbdkk....',
  '..kWWkdbbaWWbbWWbbWWabdkWWk.....',
  '...kWWkdbbbWWWWWkWWbbdkWWk......',
  '..kWWWkdbWWWWkkWkkWWbdkWWWk.....',
  '...kwWWkWWWWWkkkkWWWWWkWWwk.....',
  '....kwWWkWWWWWWWWWWWWkWWwk......',
  '.....kwwWkWWWWWWWWWkWwwwk.......',
  '......kkwWkTTTTTTTkWwkk.........',
  '........kkwWkttttkWwkk..........',
  '.........krrkWkkWkrrk...kk......',
  '........kRRRRrrrrrRRk..kRRk.....',
  '........krRRRRrrrrrRk.kRrrk.....',
  '........kssrrrrrrrsskkkrrsk.....',
  '.......kbkssrrrrrsskrrrssk......',
  '......kbbbkssrrrsskbbbkksk......',
  '.....kbbbbWkssssskWbbbbk........',
  '.....kbbbWWWkssskWWWbbbk........',
  '....kdbbbWWWWkkkWWWWbbbdk.......',
  '....kdbbbWWWWWWWWWWWbbbdk.......',
];

const GRID_SERIOUS = [
  '................................',
  '....kk..................kk......',
  '...kWWk......kk........kWWk.....',
  '...kWwk....kkCCk......kwWWk.....',
  '..kbWWkk..kCCCCck....kkWWbk.....',
  '..kbPpkbkkccCCCcck..kbkpPbk.....',
  '..kbPPkbbkKccccCCckkbbkPPbk.....',
  '..kbPPkbbbkkKccCCCcbbbkbPbk.....',
  '..kdbPkbbbbbbKKcccCbbbkbPdk.....',
  '...kdbkbbkkBBBBBBkkbbbkbdK......',
  '...kdbkbbbkkkbbkkkbbbbbbdk......',
  '....kdbbbkWWkkbkkWWkbbbbk.......',
  '....kdbbbkWMkbbbbkWMkbbbk.......',
  '...kkdbbbkWWkbbbbkWWkbbbdkk.....',
  '..kWWkdbbbkkbbWWbbkkbbdkWWk.....',
  '...kWWkdbbbWWWWWkWWbbdkWWk......',
  '..kWWWkdbWWWWkkWkkWWbdkWWWk.....',
  '...kwWWkWWWWWkkkkWWWWWkWWwk.....',
  '....kwWWWWWWWWkkWWWWWWWWwk......',
  '.....kwwWWWWWWWWWWkkWWwwk.......',
  '......kkwWWkkkkkkWWwkk..........',
  '........kkwwWWkWWwwkk...........',
  '.........krrkwwwwkrrk...kk......',
  '........kRRRRrrrrrRRk..kRRk.....',
  '........krRRRRrrrrrRk.kRrrk.....',
  '........kssrrrrrrrsskkkrrsk.....',
  '.......kbkssrrrrrsskrrrssk......',
  '......kbbbkssrrrsskbbbkksk......',
  '.....kbbbbWkssssskWbbbbk........',
  '.....kbbbWWWkssskWWWbbbk........',
  '....kdbbbWWWWkkkWWWWbbbdk.......',
  '....kdbbbWWWWWWWWWWWbbbdk.......',
];

const GRID_ANGRY = [
  '................................',
  '....kk..................kk......',
  '...kWWk......kk........kWWk.....',
  '...kWwk....kkCCk......kwWWk.....',
  '..kbWWkk..kCCCCck....kkWWbk.....',
  '..kbPpkbkkccCCCcck..kbkpPbk.....',
  '..kbPPkbbkKccccCCckkbbkPPbk.....',
  '..kbPPkbbbkkKccCCCcbbbkbPbk.....',
  '..kdbPkddbbddKKcccCbbddbPdk.....',
  '...kdbkddkkkddddkkkdddkbdK......',
  '...kdbkddbkkddddkkbddbbbdk......',
  '....kdbbbkWekkkkWekbbbbbk.......',
  '....kdbbbkeEkbbbeEkbbbbbk.......',
  '...kkdbbbkWWkbbbkWWkbbbbdkk.....',
  '..kWWkdbbbkkbbWWbbkkbbdkWWk.....',
  '...kWWkdbbbWWWWWkWWbbdkWWk......',
  '..kWWWkdbWWWWkkWkkWWbdkWWWk.....',
  '...kwWWkWWWWWkkkkWWWWWkWWwk.....',
  '....kwWWWWkWWWWWWWWkWWWWwk......',
  '.....kwwWkWkkkkkkWkWwwwk........',
  '......kkwWkWTWTWTkWwkk..........',
  '........kkwwkkkkkwwkk...........',
  '.........krrkwwwwkrrk...kk......',
  '........kRRRRrrrrrRRk..kRRk.....',
  '........krRRRRrrrrrRk.kRrrk.....',
  '........kssrrrrrrrsskkkrrsk.....',
  '.......kbkssrrrrrsskrrrssk......',
  '......kbbbkssrrrsskbbbkksk......',
  '.....kbbbbWkssssskWbbbbk........',
  '.....kbbbWWWkssskWWWbbbk........',
  '....kdbbbWWWWkkkWWWWbbbdk.......',
  '....kdbbbWWWWWWWWWWWbbbdk.......',
];

const GRID_HURT = [
  '................................',
  '................................',
  '.............kk.................',
  '..kkk......kkCCk.........kkk....',
  '.kWWbk....kCCCCck.......kbWWk...',
  '.kWPbbkk.kccCCCcck....kkbbPWk...',
  '..kPPbbbkKccccCCCck..kbbbPPk....',
  '..kdbPbbbkkKccCCCckkbbbbPbdk....',
  '...kdbbbbbbbbKKcccCbbbbbbdk.....',
  '....kdbbbBBBBbbKcckbbbbddk......',
  '....kdbbkbbkbbbbbbkbbkbbdk......',
  '....kdbbbkkWbbbbbbWkkbbbk.......',
  '....kdbbkbbkbbbbbbkbbkbbk.......',
  '...kkdbbbWWkbbbbbbkWWbbbdkk.....',
  '..kWWkdbbaWWbbWWbbWWabdkWWk.....',
  '...kWWkdbbbWWWWWkWWbbdkWWk......',
  '..kWWWkdbWWWWkkWkkWWbdkWWWk.....',
  '...kwWWkWWWWWkkkkWWWWWkWWwk.....',
  '....kwWWWWkkWWWWWWkkWWWWwk......',
  '.....kwwWkTTWWWWWWTTkWwwk.......',
  '......kkwWkWkkWWkkWkWwkk........',
  '........kkwwWkkkkWwwkk..........',
  '.........krrkwwwwkrrk..kk.......',
  '........kRRRRrrrrrRRk.kRRk......',
  '........krRRRRrrrrrRkkRrrk......',
  '........kssrrrrrrrsskkrrsk......',
  '.......kbkssrrrrrsskrrssk.......',
  '......kbbbkssrrrsskbbbkk........',
  '.....kbbbbWkssssskWbbbbk........',
  '.....kbbbWWWkssskWWWbbbk........',
  '....kdbbbWWWWkkkWWWWbbbdk.......',
  '....kdbbbWWWWWWWWWWWbbbdk.......',
];

// Ref 3 iconic Ramen Bowl expression! Wide glowing cyan eyes + slurping noodles + white/red bowl!
const GRID_RAMEN = [
  '................................',
  '....kk..................kk......',
  '...kWWk......kk........kWWk.....',
  '...kWwk....kkCCk......kwWWk.....',
  '..kbWWkk..kCCCCck....kkWWbk.....',
  '..kbPpkbkkccCCCcck..kbkpPbk.....',
  '..kbPPkbbkKccccCCckkbbkPPbk.....',
  '..kbPPkbbbkkKccCCCcbbbkbPbk.....',
  '..kdbPkbbbbbbKKcccCbbbkbPdk.....',
  '...kdbkbbBBBBbbKcckbbbkbdK......',
  '...kdbkbbkCWkbbbkkbCWkbbdk......',
  '....kdbbbkCckbbbbbkCckbbk.......',
  '....kdbbbkcckbbbbbkcckbbk.......',
  '...kkdbbbkWWkbbbbbkWWkbbdkk.....',
  '..kWWkdbaakkbbWWbbkkaabkWWk.....',
  '...kWWkdbbbWWWWWkWWbbdkWWk......',
  '..kWWWkdbWWWWkkWkkWWbdkWWWk.....',
  '...kwWWkWWWWWkkkkWWWWWkWWwk..W..',
  '....kwWWWWWWWWyyWWWWWWWWwk.W....',
  '.....kwwWWWWkWyyWkWWWWwwk.......',
  '......kkwWWkkyyYykWWwkk....W....',
  '........kkkkgyyyygkkkk..........',
  '......kkggyyyoYYoyyyggkk........',
  '.....kWWrrWWryyyyrWWrrWWk.......',
  '.....kWWWWWWryyyyrWWWWWWk.......',
  '....kWWkrWWWWWWWWWWWWkWWk.......',
  '....kWWkWrrrrrrrrrrrrWkWWk......',
  '....kwWkWWWWWWWWWWWWWWkWwk......',
  '.....kk.kwwwwWWWWwwwwk.kk.......',
  '.........kwwwwwwwwwwk...........',
  '..........kkkkkkkkkk............',
  '................................',
];

// Ref 3 translucent Water Form portrait! Shimmering aqua water face + happy grin + splash drops!
const GRID_WATER = [
  '..........y..........Y..........',
  '....kk..................kk......',
  '...kWWk......kk........kWWk..y..',
  '.y.kWwk....kkCCk......kwWWk.....',
  '..kbWWkk..kCCCCck....kkWWbk.....',
  '..kbPpkbkkccCCCcck..kbkpPbk.....',
  '..kbPPkbbkKccccCCckkbbkPPbk..Y..',
  '..kbPPkbbbkkKccCCCcbbbkbPbk.....',
  '.Y.kdbPkbbbbbbKKcccCbbbkbPdk....',
  '...kdbkbbBBBBbbKcckbbbkbdK......',
  '...kdbkbbbkkbbbbbbbkkbbbdk......',
  '....kdbbbkWWkbbbbbkWWkbbk...y...',
  '....kdbbkWkkWkbbbkWkkWbbk.......',
  '...kkdbbbWWWWbbbbbWWWWbbdkk.....',
  '..kWWkdbbbWWbbWWbbWWbbdkWWk.....',
  '...kWWkdbbbWWWWWkWWbbdkWWk......',
  '..kWWWkdbWWWWkkWkkWWbdkWWWk.....',
  '...kwWWkWWWWWkkkkWWWWWkWWwk.....',
  '.y..kwWWkWWWWWWWWWWWWkWWwk......',
  '.....kwwWkWWWWWWWWWkWwwwk...Y...',
  '......kkwWkTTTTTTTkWwkk.........',
  '........kkwWkttttkWwkk..........',
  '.........krrkWkkWkrrk...kk......',
  '........kRRRRrrrrrRRk..kRRk.....',
  '........krRRRRrrrrrRk.kRrrk.....',
  '....y...kssrrrrrrrsskkkrrsk.....',
  '.......kbkssrrrrrsskrrrssk......',
  '......kbbbkssrrrsskbbbkksk..y...',
  '.....kbbbbWkssssskWbbbbk........',
  '.....kbbbWWWkssskWWWbbbk........',
  '....kdbbbWWWWkkkWWWWbbbdk.......',
  '...ykdbbbWWWWWWWWWWWbbbdkY......',
];

// Chaos Energy Awakened portrait! Crackling electric cyan flames + glowing red eyes!
const GRID_CHAOS = [
  '..c....C................C....c..',
  '.cCk.kk....c..........c.kk..kCc.',
  '.cCkkWWk....Ck..kk...C.kWWkkCc..',
  '..ckkWwk...cCkkCCk..c.kwWWkkc...',
  '..kbWWkk..kCCCCck....kkWWbk.....',
  '.ckbPpkbkkccCCCcck..kbkpPbkc....',
  '.CkbPPkbbkKccccCCckkbbkPPbkC....',
  '..kbPPkbbbkkKccCCCcbbbkbPbk.....',
  '..kdbPkddbbddKKcccCbbddbPdk.....',
  '.c.kdbkddkkkddddkkkdddkbdK.c....',
  '...kdbkddbkkddddkkbddbbbdk......',
  '....kdbbbkWekkkkWekbbbbbk.......',
  '....kdbbbkeEkbbbeEkbbbbbk.......',
  '..ckkdbbbkWWkbbbkWWkbbbbdkkc....',
  '.CkWWkdbbbkkbbWWbbkkbbdkWWkC....',
  '...kWWkdbbbWWWWWkWWbbdkWWk......',
  '..kWWWkdbWWWWkkWkkWWbdkWWWk.....',
  '...kwWWkWWWWWkkkkWWWWWkWWwk.....',
  '..c.kwWWWWWWWWkkWWWWWWWWwk.c....',
  '.....kwwWWkWWWWWWWWkWWwwk.......',
  '......kkwWWkkWWWWkkWWwkk........',
  '.c......kkwwWkkkkWwwkk......c...',
  '.C.......krrkwwwwkrrk...kk..C...',
  '..c.....kRRRRrrrrrRRk..kRRkc....',
  '........krRRRRrrrrrRk.kRrrk.....',
  '........kssrrrrrrrsskkkrrsk.....',
  '.......kbkssrrrrrsskrrrssk......',
  '.c....kbbbkssrrrsskbbbkksk....c.',
  '.C...kbbbbWkssssskWbbbbk......C.',
  '..c..kbbbWWWkssskWWWbbbk.....c..',
  '....kdbbbWWWWkkkWWWWbbbdk.......',
  '...ckdbbbWWWWWWWWWWWbbbdkc......',
];

const MOOD_CONFIG = {
  [PORTRAIT_MOODS.NORMAL]:  { grid: GRID_NORMAL,  palette: BASE_PALETTE,  bgTop: '#160d2c', bgBot: '#090614', accent: '#2818e8' },
  [PORTRAIT_MOODS.HAPPY]:   { grid: GRID_HAPPY,   palette: BASE_PALETTE,  bgTop: '#241440', bgBot: '#0d071b', accent: '#fbbf24' },
  [PORTRAIT_MOODS.SERIOUS]: { grid: GRID_SERIOUS, palette: BASE_PALETTE,  bgTop: '#1b0d2a', bgBot: '#090512', accent: '#c81e2b' },
  [PORTRAIT_MOODS.ANGRY]:   { grid: GRID_ANGRY,   palette: BASE_PALETTE,  bgTop: '#360918', bgBot: '#100308', accent: '#ff2040' },
  [PORTRAIT_MOODS.HURT]:    { grid: GRID_HURT,    palette: BASE_PALETTE,  bgTop: '#3c0b16', bgBot: '#14040a', accent: '#e11d48' },
  [PORTRAIT_MOODS.RAMEN]:   { grid: GRID_RAMEN,   palette: BASE_PALETTE,  bgTop: '#102438', bgBot: '#08101c', accent: '#00f0ff' },
  [PORTRAIT_MOODS.WATER]:   { grid: GRID_WATER,   palette: WATER_PALETTE, bgTop: '#062648', bgBot: '#031224', accent: '#00d4ff' },
  [PORTRAIT_MOODS.CHAOS]:   { grid: GRID_CHAOS,   palette: BASE_PALETTE,  bgTop: '#0b1e48', bgBot: '#070618', accent: '#00f0ff' },
};

const _portraitCache = new Map();
let _initialized = false;

function bakePortrait(mood) {
  const cfg = MOOD_CONFIG[mood] || MOOD_CONFIG[PORTRAIT_MOODS.NORMAL];
  const buf = new PixelBuffer(PORTRAIT_SIZE, PORTRAIT_SIZE);

  // Subtle gothic dithered backdrop
  for (let y = 0; y < PORTRAIT_SIZE; y++) {
    const t = y / (PORTRAIT_SIZE - 1);
    for (let x = 0; x < PORTRAIT_SIZE; x++) {
      const dither = ((x + y) & 1) === 0;
      let col = t < 0.45 ? cfg.bgTop : cfg.bgBot;
      if (t >= 0.35 && t <= 0.6) {
        col = dither ? cfg.bgTop : cfg.bgBot;
      }
      buf.px(x, y, col, 1);
    }
  }

  // Subtle radial glow behind head
  const cx = 15.5;
  const cy = 14.5;
  for (let y = 2; y < PORTRAIT_SIZE - 2; y++) {
    for (let x = 2; x < PORTRAIT_SIZE - 2; x++) {
      const dist = Math.hypot(x - cx, y - cy);
      if (dist < 13 && ((x + y) & 1) === 0) {
        buf.px(x, y, cfg.accent, 0.14);
      }
    }
  }

  // Stamp the hand-crafted 32x32 portrait grid
  buf.grid(0, 0, cfg.grid, cfg.palette, false, 1);

  // Subtle inner rim vignette border (1px gothic dark-gold corners)
  buf.hline(0, PORTRAIT_SIZE - 1, 0, '#140c24', 0.8);
  buf.hline(0, PORTRAIT_SIZE - 1, PORTRAIT_SIZE - 1, '#140c24', 0.8);
  buf.vline(0, 0, PORTRAIT_SIZE - 1, '#140c24', 0.8);
  buf.vline(PORTRAIT_SIZE - 1, 0, PORTRAIT_SIZE - 1, '#140c24', 0.8);

  return buf.toCanvas();
}

/**
 * Pre-bakes all 8 Zerda HUD portrait expressions to offscreen 32x32 canvases.
 */
export function initPortraits() {
  if (_initialized) return;
  for (const mood of Object.values(PORTRAIT_MOODS)) {
    _portraitCache.set(mood, bakePortrait(mood));
  }
  _initialized = true;
}

/**
 * Draws Zerda's 32x32 pixel-art portrait crisply at (x, y) scaled to size x size.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} mood - One of PORTRAIT_MOODS
 * @param {number} x - Top-left X
 * @param {number} y - Top-left Y
 * @param {number} [size=32]
 */
export function drawPortrait(ctx, mood, x, y, size = 32) {
  if (!_initialized) initPortraits();
  const key = _portraitCache.has(mood) ? mood : PORTRAIT_MOODS.NORMAL;
  const canvas = _portraitCache.get(key);
  if (!canvas) return;

  const prevSmooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(canvas, Math.round(x), Math.round(y), Math.round(size), Math.round(size));
  ctx.imageSmoothingEnabled = prevSmooth;
}
