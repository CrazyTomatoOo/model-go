/**
 * WCAG 2.x contrast math, usable from Node (unit tests) and from Playwright
 * helpers that read computed styles in the browser (#48 Testing Decisions).
 *
 * Everything here is pure: parse → composite → luminance → ratio, with no
 * DOM access, so the same numbers a browser computes can be asserted against
 * in tests. The formulas follow WCAG 2.2 §1.4.3 definitions (relative
 * luminance from linearized sRGB channels; contrast as the lighter/darker
 * ratio, +0.05 on both).
 */

/** A parsed color in 0-255 byte channels plus 0-1 alpha. */
export type RgbaColor = {
  r: number;
  g: number;
  b: number;
  a: number;
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Parses `#rgb`/`#rrggbb`/`#rrggbbaa` hex (with or without the hash). */
function parseHex(input: string): RgbaColor | null {
  const hex = input.startsWith('#') ? input.slice(1) : input;
  if (!/^[0-9a-fA-F]+$/.test(hex)) {
    return null;
  }
  if (hex.length === 3 || hex.length === 4) {
    const expand = hex
      .split('')
      .map((c) => c + c)
      .join('');
    return parseHex(expand);
  }
  if (hex.length !== 6 && hex.length !== 8) {
    return null;
  }
  const bytes = hex.match(/.{2}/g)!.map((pair) => parseInt(pair, 16));
  const alpha = hex.length === 8 ? bytes[3] / 255 : 1;
  return { r: bytes[0], g: bytes[1], b: bytes[2], a: alpha };
}

function parseChannel(value: string): number | null {
  if (value.endsWith('%')) {
    const pct = Number.parseFloat(value.slice(0, -1));
    return Number.isFinite(pct) ? (pct / 100) * 255 : null;
  }
  const n = Number.parseFloat(value);
  return Number.isFinite(n) ? n : null;
}

/** Builds a color from three channel strings plus an alpha string. */
function buildFromParts(channels: string[], alpha: string): RgbaColor | null {
  if (channels.length !== 3) {
    return null;
  }
  const rgb = channels.map(parseChannel);
  if (rgb.some((c) => c === null)) {
    return null;
  }
  const a = alpha.endsWith('%')
    ? (Number.parseFloat(alpha.slice(0, -1)) || 0) / 100
    : Number.parseFloat(alpha);
  if (!Number.isFinite(a)) {
    return null;
  }
  const [r, g, b] = rgb as number[];
  if ([r, g, b].some((c) => c < 0 || c > 255) || a < 0 || a > 1) {
    return null;
  }
  return { r, g, b, a };
}

/** Number-list forms: `rgb(a, b, c)`, `rgba(a, b, c, d)`, slash or comma. */
function parseFunction(input: string): RgbaColor | null {
  const match = input.match(/^rgba?\(([^)]*)\)$/i);
  if (match === null) {
    return null;
  }
  const raw = match[1].trim();
  // Modern space syntax with a slash alpha: `0 0 0 / 45%`.
  if (raw.includes('/')) {
    const slash = raw.indexOf('/');
    return buildFromParts(
      raw.slice(0, slash).trim().split(/\s+/),
      raw.slice(slash + 1).trim(),
    );
  }
  const values = raw.split(/[\s,]+/).filter((s) => s.length > 0);
  // Legacy comma syntax: `r, g, b[, a]`.
  if (values.length === 4) {
    return buildFromParts(values.slice(0, 3), values[3]);
  }
  if (values.length === 3) {
    return buildFromParts(values, '1');
  }
  return null;
}

/**
 * Parses the color string forms browsers emit and design tokens use:
 * hex (3/4/6/8 digits), `rgb()`, `rgba()`, with commas or spaces and
 * optional percentage channels/alpha. Returns null for anything else —
 * callers decide how a null degrades (tests fail loudly, helpers skip).
 */
export function parseColor(input: string): RgbaColor | null {
  const trimmed = input.trim();
  if (trimmed.length === 0) {
    return null;
  }
  if (trimmed.startsWith('#')) {
    return parseHex(trimmed);
  }
  if (/^rgba?\(/i.test(trimmed)) {
    return parseFunction(trimmed);
  }
  // Bare hex without the hash (token tables often drop it).
  return parseHex(trimmed);
}

/**
 * Porter–Duff "source over" compositing: foreground on top of background.
 * Per WCAG guidance, semi-transparent text is composited against its
 * effective backdrop before measuring contrast.
 */
export function compositeOver(fg: RgbaColor, bg: RgbaColor): RgbaColor {
  const outA = fg.a + bg.a * (1 - fg.a);
  if (outA === 0) {
    return { r: 0, g: 0, b: 0, a: 0 };
  }
  const mix = (f: number, b: number) => (f * fg.a + b * bg.a * (1 - fg.a)) / outA;
  return { r: mix(fg.r, bg.r), g: mix(fg.g, bg.g), b: mix(fg.b, bg.b), a: outA };
}

/** Linearizes an sRGB channel per WCAG 2.2 (gamma expansion). */
function linearize(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/** WCAG relative luminance (alpha is ignored — composite first). */
export function luminance(color: RgbaColor): number {
  const r = linearize(color.r);
  const g = linearize(color.g);
  const b = linearize(color.b);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * WCAG 2.2 contrast ratio between two colors, rounded to two decimals the
 * way the WCAG spec publishes examples ((L1+0.05)/(L2+0.05), L1 the lighter).
 */
export function contrastRatio(
  a: RgbaColor | string,
  b: RgbaColor | string,
): number {
  const ca = typeof a === 'string' ? parseColor(a) : a;
  const cb = typeof b === 'string' ? parseColor(b) : b;
  if (ca === null || cb === null) {
    throw new Error(`contrastRatio: unparseable color input (${String(a)} / ${String(b)})`);
  }
  const la = luminance(ca);
  const lb = luminance(cb);
  const [lighter, darker] = la >= lb ? [la, lb] : [lb, la];
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}

/**
 * Contrast of (possibly semi-transparent) text over a backdrop: composites
 * the foreground upward until fully opaque, then measures the ratio.
 */
export function effectiveTextContrast(
  text: string,
  backdrop: string,
): number {
  const fg = parseColor(text);
  const bg = parseColor(backdrop);
  if (fg === null || bg === null) {
    throw new Error(`effectiveTextContrast: unparseable color (${text} / ${backdrop})`);
  }
  const opaque = fg.a >= 1 ? fg : compositeOver(fg, bg);
  return contrastRatio(opaque, bg);
}

/** Formats a parsed color as `rgb(r, g, b)` with rounded bytes (a=1 only). */
export function toRgbString(color: RgbaColor): string {
  const clampByte = (c: number) => Math.round(clamp(c, 0, 255));
  return `rgb(${clampByte(color.r)}, ${clampByte(color.g)}, ${clampByte(color.b)})`;
}
