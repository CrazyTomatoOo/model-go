import { describe, expect, it } from 'vitest';

import {
  compositeOver,
  contrastRatio,
  effectiveTextContrast,
  luminance,
  parseColor,
} from './contrast';

describe('parseColor', () => {
  it('parses 3/6-digit hex and 8-digit alpha hex', () => {
    expect(parseColor('#000')).toEqual({ r: 0, g: 0, b: 0, a: 1 });
    expect(parseColor('#FFF')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseColor('#2F54EB')).toEqual({ r: 47, g: 84, b: 235, a: 1 });
    expect(parseColor('#2f54eb80')).toEqual({ r: 47, g: 84, b: 235, a: 128 / 255 });
  });

  it('parses rgb() and rgba() including percentage forms', () => {
    expect(parseColor('rgb(47, 84, 235)')).toEqual({ r: 47, g: 84, b: 235, a: 1 });
    expect(parseColor('rgba(13, 17, 23, 1)')).toEqual({ r: 13, g: 17, b: 23, a: 1 });
    expect(parseColor('rgba(148, 163, 184, 0.12)')).toEqual({
      r: 148,
      g: 163,
      b: 184,
      a: 0.12,
    });
    expect(parseColor('rgb(50% 0% 0%)')).toEqual({ r: 127.5, g: 0, b: 0, a: 1 });
    expect(parseColor('rgba(0 0 0 / 45%)')).toEqual({ r: 0, g: 0, b: 0, a: 0.45 });
  });

  it('returns null for colors it cannot parse', () => {
    expect(parseColor('not-a-color')).toBeNull();
    expect(parseColor('')).toBeNull();
    expect(parseColor('#12')).toBeNull();
    expect(parseColor('rgb(300, 0, 0)')).toBeNull();
  });

  it('parses the alpha-composited computed colors browsers emit', () => {
    // Chromium reports composited alpha as 8-digit hex or 0-1 rounded floats.
    expect(parseColor('rgba(255, 255, 255, 0.05)')).toEqual({
      r: 255,
      g: 255,
      b: 255,
      a: 0.05,
    });
    expect(parseColor('rgb(43, 74, 203)')).toEqual({ r: 43, g: 74, b: 203, a: 1 });
  });
});

describe('compositeOver', () => {
  it('fully opaque foreground replaces the backdrop', () => {
    const fg = parseColor('#2F54EB')!;
    const bg = parseColor('#FFFFFF')!;
    expect(compositeOver(fg, bg)).toEqual({ r: 47, g: 84, b: 235, a: 1 });
  });

  it('composites a half-transparent red over white to the worked example', () => {
    // Classic Porter–Duff "over": 0.5 red over white → rgb(255, 127.5, 127.5).
    const fg = { r: 255, g: 0, b: 0, a: 0.5 };
    const bg = { r: 255, g: 255, b: 255, a: 1 };
    expect(compositeOver(fg, bg)).toEqual({ r: 255, g: 127.5, b: 127.5, a: 1 });
  });

  it('composites translucent ink over the dark shell to a known value', () => {
    // rgba(230,237,243,0.94) over #0D1117 (worked example, rounded to bytes).
    const fg = parseColor('rgba(230, 237, 243, 0.94)')!;
    const bg = parseColor('#0D1117')!;
    const out = compositeOver(fg, bg);
    expect(Math.round(out.r)).toBe(217);
    expect(Math.round(out.g)).toBe(224);
    expect(Math.round(out.b)).toBe(230);
    expect(out.a).toBe(1);
  });
});

describe('luminance', () => {
  it('gives the WCAG reference values for black and white', () => {
    expect(luminance({ r: 0, g: 0, b: 0, a: 1 })).toBe(0);
    expect(luminance({ r: 255, g: 255, b: 255, a: 1 })).toBeCloseTo(1, 12);
  });

  it('matches the WCAG worked example for #7FFFD4 (aquamarine)', () => {
    // WCAG 2.x relative luminance of #7FFFD4 ≈ 0.808 (hand-computed).
    expect(luminance(parseColor('#7FFFD4')!)).toBeCloseTo(0.8079, 3);
  });
});

describe('contrastRatio', () => {
  it('black on white is the maximum 21:1', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBe(21);
    expect(contrastRatio('#FFFFFF', '#000000')).toBe(21);
  });

  it('a color against itself is 1:1', () => {
    expect(contrastRatio('#2F54EB', '#2F54EB')).toBe(1);
  });

  it('orders colors by luminance automatically (works either way)', () => {
    expect(contrastRatio('#0D1117', '#E6EDF3')).toBeCloseTo(
      contrastRatio('#E6EDF3', '#0D1117'),
      12,
    );
  });

  it('matches the spec table value for shell ink on the dark shell', () => {
    // rgba(230,237,243,0.94) composited over #0D1117 — spec 3.2(a) says >12:1.
    const ink = compositeOver(
      parseColor('rgba(230, 237, 243, 0.94)')!,
      parseColor('#0D1117')!,
    );
    expect(contrastRatio(ink, parseColor('#0D1117')!)).toBeGreaterThan(12);
  });
});

describe('effectiveTextContrast', () => {
  it('composites semi-transparent text upward before measuring', () => {
    // 50% black text on white composites to rgb(127.5,127.5,127.5); the WCAG
    // ratio for that gray on white is ≈3.98 (the classic "4:1" gray).
    const ratio = effectiveTextContrast('rgba(0, 0, 0, 0.5)', '#FFFFFF');
    expect(ratio).toBeCloseTo(3.98, 2);
  });

  it('passes opaque colors through unchanged', () => {
    expect(effectiveTextContrast('#000000', '#FFFFFF')).toBe(21);
  });

  it('handles alpha-hex and rgb() strings on both sides', () => {
    // #80 = 128/255 ≈ 0.502, a touch more opaque than the rgba(…,0.5) case,
    // so it composites to rgb(127,127,127) → exactly 4.00.
    expect(effectiveTextContrast('#00000080', '#FFFFFF')).toBeCloseTo(4.0, 2);
    expect(effectiveTextContrast('rgb(255,255,255)', 'rgb(0,0,0)')).toBe(21);
  });
});
