// ============================================================================
// Pixel Art Rasterizer & Offscreen Canvas Utilities
// Crisp 1-pixel plotting, pixel-grid stamping, shaded capsules, Bezier curves,
// polygon fills, automatic dark outlines, and flash/tint sprite variants.
// ============================================================================

/**
 * Creates an offscreen HTMLCanvasElement with crisp nearest-neighbor scaling.
 * @param {number} width
 * @param {number} height
 * @returns {HTMLCanvasElement}
 */
export function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
  }
  return canvas;
}

const _hexCache = new Map();

/**
 * Parses a hex color string (#RGB, #RRGGBB, or #RRGGBBAA) into [r, g, b, a].
 * @param {string} hex
 * @returns {[number, number, number, number]}
 */
export function hexToRgba(hex) {
  if (!hex || hex === 'transparent') return [0, 0, 0, 0];
  let cached = _hexCache.get(hex);
  if (cached) return cached;

  let clean = hex.startsWith('#') ? hex.slice(1) : hex;
  let r = 0, g = 0, b = 0, a = 255;
  if (clean.length === 3) {
    r = parseInt(clean[0] + clean[0], 16);
    g = parseInt(clean[1] + clean[1], 16);
    b = parseInt(clean[2] + clean[2], 16);
  } else if (clean.length === 6) {
    r = parseInt(clean.slice(0, 2), 16);
    g = parseInt(clean.slice(2, 4), 16);
    b = parseInt(clean.slice(4, 6), 16);
  } else if (clean.length === 8) {
    r = parseInt(clean.slice(0, 2), 16);
    g = parseInt(clean.slice(2, 4), 16);
    b = parseInt(clean.slice(4, 6), 16);
    a = parseInt(clean.slice(6, 8), 16);
  }
  cached = [r, g, b, a];
  _hexCache.set(hex, cached);
  return cached;
}

/**
 * Draws an ASCII pixel-art grid directly onto a CanvasRenderingContext2D.
 * Characters mapped to null/undefined/'.'/' ' are skipped (transparent).
 * @param {CanvasRenderingContext2D} ctx
 * @param {string[]} rows
 * @param {Record<string, string>} palette
 * @param {number} [offsetX=0]
 * @param {number} [offsetY=0]
 * @param {number} [scale=1]
 */
export function drawPixelGrid(ctx, rows, palette, offsetX = 0, offsetY = 0, scale = 1) {
  const ox = Math.round(offsetX);
  const oy = Math.round(offsetY);
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(ox + x * scale, oy + y * scale, scale, scale);
    }
  }
}

/**
 * Creates a crisp solid-color silhouette variant of a sprite canvas (for hit flash or afterimages).
 * @param {HTMLCanvasElement} sourceCanvas
 * @param {string} [color='#ffffff']
 * @param {number} [alphaScale=1]
 * @returns {HTMLCanvasElement}
 */
export function createTintCanvas(sourceCanvas, color = '#ffffff', alphaScale = 1) {
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const out = createCanvas(w, h);
  const ctx = out.getContext('2d');
  const srcCtx = sourceCanvas.getContext('2d');
  const srcData = srcCtx.getImageData(0, 0, w, h);
  const dstData = ctx.createImageData(w, h);
  const [tr, tg, tb, ta] = hexToRgba(color);
  const s = srcData.data;
  const d = dstData.data;
  const aMul = (ta / 255) * alphaScale;

  for (let i = 0; i < s.length; i += 4) {
    const sa = s[i + 3];
    if (sa > 0) {
      d[i] = tr;
      d[i + 1] = tg;
      d[i + 2] = tb;
      d[i + 3] = Math.min(255, Math.round(sa * aMul));
    }
  }
  ctx.putImageData(dstData, 0, 0);
  return out;
}

/**
 * Direct RGBA PixelBuffer for ultra-crisp 16-bit/32-bit pixel art baking.
 * Supports integer-locked plotting, alpha blending, dithering, Bresenham lines,
 * quadratic curves, scanline polygons, shaded capsules, ASCII grids, and
 * 4-neighbor dark pixel outlines.
 */
export class PixelBuffer {
  /**
   * @param {number} width
   * @param {number} height
   */
  constructor(width, height) {
    this.w = width;
    this.h = height;
    this.data = new Uint8ClampedArray(width * height * 4);
  }

  /**
   * Plots a single integer pixel with optional alpha (0..1).
   */
  px(x, y, hex, alpha = 1) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return;
    if (!hex) return;
    const [r, g, b, aByte] = hexToRgba(hex);
    const srcA = (aByte / 255) * alpha;
    if (srcA <= 0) return;

    const idx = (iy * this.w + ix) * 4;
    if (srcA >= 0.999) {
      this.data[idx] = r;
      this.data[idx + 1] = g;
      this.data[idx + 2] = b;
      this.data[idx + 3] = 255;
      return;
    }

    const dstA = this.data[idx + 3] / 255;
    const outA = srcA + dstA * (1 - srcA);
    if (outA <= 0) return;
    this.data[idx] = Math.round((r * srcA + this.data[idx] * dstA * (1 - srcA)) / outA);
    this.data[idx + 1] = Math.round((g * srcA + this.data[idx + 1] * dstA * (1 - srcA)) / outA);
    this.data[idx + 2] = Math.round((b * srcA + this.data[idx + 2] * dstA * (1 - srcA)) / outA);
    this.data[idx + 3] = Math.round(outA * 255);
  }

  /**
   * Checks if pixel at (x, y) has alpha >= threshold.
   */
  hasPixel(x, y, threshold = 24) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return false;
    return this.data[(iy * this.w + ix) * 4 + 3] >= threshold;
  }

  /**
   * Draws a filled rectangle.
   */
  rect(x, y, w, h, hex, alpha = 1) {
    const x0 = Math.round(x);
    const y0 = Math.round(y);
    const x1 = x0 + Math.round(w);
    const y1 = y0 + Math.round(h);
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        this.px(px, py, hex, alpha);
      }
    }
  }

  /**
   * Draws a checkerboard dithered rectangle.
   */
  ditherRect(x, y, w, h, hexA, hexB, alpha = 1) {
    const x0 = Math.round(x);
    const y0 = Math.round(y);
    const x1 = x0 + Math.round(w);
    const y1 = y0 + Math.round(h);
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        const col = ((px + py) & 1) === 0 ? hexA : hexB;
        if (col) this.px(px, py, col, alpha);
      }
    }
  }

  /**
   * Draws a horizontal pixel span.
   */
  hline(x0, x1, y, hex, alpha = 1) {
    const a = Math.round(Math.min(x0, x1));
    const b = Math.round(Math.max(x0, x1));
    const iy = Math.round(y);
    for (let x = a; x <= b; x++) this.px(x, iy, hex, alpha);
  }

  /**
   * Draws a vertical pixel span.
   */
  vline(x, y0, y1, hex, alpha = 1) {
    const a = Math.round(Math.min(y0, y1));
    const b = Math.round(Math.max(y0, y1));
    const ix = Math.round(x);
    for (let y = a; y <= b; y++) this.px(ix, y, hex, alpha);
  }

  /**
   * Draws a filled pixel-art ellipse.
   */
  ellipse(cx, cy, rx, ry, hex, alpha = 1) {
    if (rx <= 0 || ry <= 0) {
      this.px(cx, cy, hex, alpha);
      return;
    }
    const minX = Math.floor(cx - rx - 0.5);
    const maxX = Math.ceil(cx + rx + 0.5);
    const minY = Math.floor(cy - ry - 0.5);
    const maxY = Math.ceil(cy + ry + 0.5);
    for (let y = minY; y <= maxY; y++) {
      const dy = (y - cy) / ry;
      for (let x = minX; x <= maxX; x++) {
        const dx = (x - cx) / rx;
        if (dx * dx + dy * dy <= 1.0) {
          this.px(x, y, hex, alpha);
        }
      }
    }
  }

  /**
   * Draws a shaded pixel-art ellipse with top-left highlight and bottom-right shadow.
   */
  shadedEllipse(cx, cy, rx, ry, baseHex, hiHex, shHex, alpha = 1) {
    if (rx <= 0 || ry <= 0) {
      this.px(cx, cy, baseHex, alpha);
      return;
    }
    const minX = Math.floor(cx - rx - 0.5);
    const maxX = Math.ceil(cx + rx + 0.5);
    const minY = Math.floor(cy - ry - 0.5);
    const maxY = Math.ceil(cy + ry + 0.5);
    for (let y = minY; y <= maxY; y++) {
      const dy = (y - cy) / ry;
      for (let x = minX; x <= maxX; x++) {
        const dx = (x - cx) / rx;
        const d2 = dx * dx + dy * dy;
        if (d2 <= 1.0) {
          const light = -dx * 0.55 - dy * 0.65;
          let col = baseHex;
          if (hiHex && light > 0.35) col = hiHex;
          else if (shHex && light < -0.3) col = shHex;
          this.px(x, y, col, alpha);
        }
      }
    }
  }

  /**
   * Draws a crisp Bresenham line with optional radius.
   */
  line(x0, y0, x1, y1, hex, radius = 0, alpha = 1) {
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;

    while (true) {
      if (radius <= 0) {
        this.px(ix0, iy0, hex, alpha);
      } else {
        this.ellipse(ix0, iy0, radius, radius, hex, alpha);
      }
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; ix0 += sx; }
      if (e2 < dx) { err += dx; iy0 += sy; }
    }
  }

  /**
   * Draws a shaded limb/capsule from (x0, y0) to (x1, y1) with radius r.
   */
  capsule(x0, y0, x1, y1, r, baseHex, hiHex = null, shHex = null, alpha = 1) {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(1, Math.ceil(dist * 2));
    // Perpendicular vector for lighting
    const nx = dist > 0.01 ? -(y1 - y0) / dist : 0;
    const ny = dist > 0.01 ? (x1 - x0) / dist : -1;
    // Choose top-left leaning normal
    const flip = (nx + ny) > 0 ? -1 : 1;
    const lnx = nx * flip;
    const lny = ny * flip;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const cx = x0 + (x1 - x0) * t;
      const cy = y0 + (y1 - y0) * t;
      if (r <= 0.6) {
        this.px(cx, cy, baseHex, alpha);
      } else {
        const minX = Math.floor(cx - r - 0.5);
        const maxX = Math.ceil(cx + r + 0.5);
        const minY = Math.floor(cy - r - 0.5);
        const maxY = Math.ceil(cy + r + 0.5);
        for (let y = minY; y <= maxY; y++) {
          for (let x = minX; x <= maxX; x++) {
            const ox = x - cx;
            const oy = y - cy;
            if (ox * ox + oy * oy <= r * r + 0.25) {
              const dot = (ox * lnx + oy * lny) / Math.max(1, r);
              let col = baseHex;
              if (hiHex && dot > 0.35) col = hiHex;
              else if (shHex && dot < -0.25) col = shHex;
              this.px(x, y, col, alpha);
            }
          }
        }
      }
    }
  }

  /**
   * Draws a quadratic Bezier curve with tapered or constant radius.
   */
  curve(x0, y0, cx, cy, x1, y1, hex, r0 = 0, r1 = r0, alpha = 1) {
    const approxLen = Math.hypot(cx - x0, cy - y0) + Math.hypot(x1 - cx, y1 - cy);
    const steps = Math.max(8, Math.ceil(approxLen * 2.5));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const inv = 1 - t;
      const px = inv * inv * x0 + 2 * inv * t * cx + t * t * x1;
      const py = inv * inv * y0 + 2 * inv * t * cy + t * t * y1;
      const r = r0 + (r1 - r0) * t;
      if (r <= 0.45) {
        this.px(px, py, hex, alpha);
      } else {
        this.ellipse(px, py, r, r, hex, alpha);
      }
    }
  }

  /**
   * Scanline-fills a polygon given an array of [x, y] points.
   */
  poly(points, hex, alpha = 1) {
    if (!points || points.length < 3) return;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < points.length; i++) {
      const py = points[i][1];
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }
    const yStart = Math.max(0, Math.floor(minY));
    const yEnd = Math.min(this.h - 1, Math.ceil(maxY));

    for (let y = yStart; y <= yEnd; y++) {
      const nodes = [];
      const sy = y + 0.5;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const yi = points[i][1];
        const yj = points[j][1];
        const xi = points[i][0];
        const xj = points[j][0];
        if ((yi < sy && yj >= sy) || (yj < sy && yi >= sy)) {
          nodes.push(xi + ((sy - yi) / (yj - yi)) * (xj - xi));
        }
      }
      nodes.sort((a, b) => a - b);
      for (let i = 0; i < nodes.length; i += 2) {
        if (i + 1 >= nodes.length) break;
        const x0 = Math.max(0, Math.ceil(nodes[i] - 0.5));
        const x1 = Math.min(this.w - 1, Math.floor(nodes[i + 1] + 0.5));
        for (let x = x0; x <= x1; x++) {
          this.px(x, y, hex, alpha);
        }
      }
    }
  }

  /**
   * Stamps an ASCII pixel-art grid into the buffer at (ox, oy).
   */
  grid(ox, oy, rows, palette, flipX = false, alpha = 1) {
    const rx = Math.round(ox);
    const ry = Math.round(oy);
    for (let y = 0; y < rows.length; y++) {
      const row = rows[y];
      const len = row.length;
      for (let x = 0; x < len; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        const hex = palette[ch];
        if (!hex) continue;
        const dx = flipX ? (len - 1 - x) : x;
        this.px(rx + dx, ry + y, hex, alpha);
      }
    }
  }

  /**
   * Adds a crisp 1-pixel 4-neighbor outline around all non-transparent pixels.
   * Only writes into empty pixels so interior details remain untouched.
   */
  outline(hex = '#0c081c', alphaThreshold = 140) {
    const [or, og, ob, oa] = hexToRgba(hex);
    const w = this.w;
    const h = this.h;
    const snap = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      snap[i] = this.data[i * 4 + 3] >= alphaThreshold ? 1 : 0;
    }

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = y * w + x;
        if (snap[p]) continue;
        const n =
          (x > 0 && snap[p - 1]) ||
          (x < w - 1 && snap[p + 1]) ||
          (y > 0 && snap[p - w]) ||
          (y < h - 1 && snap[p + w]);
        if (n) {
          const idx = p * 4;
          if (this.data[idx + 3] < 40) {
            this.data[idx] = or;
            this.data[idx + 1] = og;
            this.data[idx + 2] = ob;
            this.data[idx + 3] = oa;
          }
        }
      }
    }
  }

  /**
   * Composites another PixelBuffer on top of this one at (ox, oy).
   */
  blit(other, ox = 0, oy = 0, alphaMul = 1) {
    const rx = Math.round(ox);
    const ry = Math.round(oy);
    for (let y = 0; y < other.h; y++) {
      const ty = ry + y;
      if (ty < 0 || ty >= this.h) continue;
      for (let x = 0; x < other.w; x++) {
        const tx = rx + x;
        if (tx < 0 || tx >= this.w) continue;
        const si = (y * other.w + x) * 4;
        const sa = (other.data[si + 3] / 255) * alphaMul;
        if (sa <= 0) continue;
        const di = (ty * this.w + tx) * 4;
        if (sa >= 0.999) {
          this.data[di] = other.data[si];
          this.data[di + 1] = other.data[si + 1];
          this.data[di + 2] = other.data[si + 2];
          this.data[di + 3] = 255;
        } else {
          const da = this.data[di + 3] / 255;
          const outA = sa + da * (1 - sa);
          if (outA <= 0) continue;
          this.data[di] = Math.round((other.data[si] * sa + this.data[di] * da * (1 - sa)) / outA);
          this.data[di + 1] = Math.round((other.data[si + 1] * sa + this.data[di + 1] * da * (1 - sa)) / outA);
          this.data[di + 2] = Math.round((other.data[si + 2] * sa + this.data[di + 2] * da * (1 - sa)) / outA);
          this.data[di + 3] = Math.round(outA * 255);
        }
      }
    }
  }

  /**
   * Converts this PixelBuffer into a crisp offscreen HTMLCanvasElement.
   * @returns {HTMLCanvasElement}
   */
  toCanvas() {
    const canvas = createCanvas(this.w, this.h);
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(this.w, this.h);
    img.data.set(this.data);
    ctx.putImageData(img, 0, 0);
    return canvas;
  }
}
