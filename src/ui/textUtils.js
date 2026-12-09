// ============================================================================
// High-Resolution Typography Utilities (1440x810 Crisp UI Layer)
// ============================================================================

export const FONT_DISPLAY = '"Georgia", "Palatino Linotype", "Book Antiqua", serif';
export const FONT_UI = '"Trebuchet MS", "Segoe UI", system-ui, -apple-system, sans-serif';
export const FONT_MONO = '"Consolas", "DejaVu Sans Mono", "Liberation Mono", ui-monospace, monospace';

/**
 * Draws crisp, anti-aliased high-resolution text with a clean dark outline
 * and subtle drop shadow so it remains effortlessly legible over any backdrop.
 */
export function drawCrispText(ctx, text, x, y, opts = {}) {
  const {
    font,
    color = '#f8fafc',
    align = 'left',
    baseline = 'alphabetic',
    strokeColor = '#07030e',
    strokeWidth = 4,
    shadowColor = 'rgba(0, 0, 0, 0.72)',
    shadowOffsetX = 0,
    shadowOffsetY = 2,
    maxWidth = undefined,
  } = opts;

  ctx.save();
  if (font) ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  const rx = Math.round(x);
  const ry = Math.round(y);
  const str = String(text ?? '');

  if (shadowColor && (shadowOffsetX || shadowOffsetY)) {
    ctx.fillStyle = shadowColor;
    if (maxWidth !== undefined) {
      ctx.fillText(str, rx + shadowOffsetX, ry + shadowOffsetY, maxWidth);
    } else {
      ctx.fillText(str, rx + shadowOffsetX, ry + shadowOffsetY);
    }
  }

  if (strokeWidth > 0 && strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = strokeWidth;
    if (maxWidth !== undefined) {
      ctx.strokeText(str, rx, ry, maxWidth);
    } else {
      ctx.strokeText(str, rx, ry);
    }
  }

  ctx.fillStyle = color;
  if (maxWidth !== undefined) {
    ctx.fillText(str, rx, ry, maxWidth);
  } else {
    ctx.fillText(str, rx, ry);
  }
  ctx.restore();
}

/**
 * Word-wraps and draws crisp outlined text within maxWidth.
 */
export function drawWrappedCrispText(ctx, text, x, y, maxWidth, lineHeight, opts = {}) {
  ctx.save();
  if (opts.font) ctx.font = opts.font;
  const words = String(text || '').split(' ');
  let line = '';
  let curY = y;

  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      drawCrispText(ctx, line, x, curY, opts);
      line = w;
      curY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) {
    drawCrispText(ctx, line, x, curY, opts);
  }
  ctx.restore();
}
