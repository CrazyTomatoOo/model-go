import { describe, expect, it } from 'vitest';

import { contrastRatio } from '../../theme/contrast';
import { GPU_DOT_CSS_VARS, statusDotColorVars, statusDotColors } from './statusDotColors';

/**
 * Status-dot color contract (#50 T3, spec §2.6b). The expected values below
 * are copied from the spec table (docs/specs/console-visual-design.md §2.6b)
 * — an independent source of truth — while `statusDotColors` is what the
 * component and the stylesheet actually consume, so any drift from the spec
 * fails here.
 */

// Spec §2.6(b) literals (lowercase hex, as spec §4.16 mandates for CSS).
const SPEC_DOTS = {
  online: { dark: '#6ccf8e', light: '#389e0d' },
  offline: { dark: '#64748b', light: '#64748b' },
} as const;

// Spec §2.6(b)/§4.3: the card faces the dots are drawn on.
const DARK_CARD = '#1D2432';
const LIGHT_CARD = '#FFFFFF';

describe('statusDotColors contract (spec §2.6b)', () => {
  it('matches the spec table exactly for both statuses and schemes', () => {
    expect(statusDotColors).toEqual(SPEC_DOTS);
  });

  it('uses one shared neutral slate for offline in both schemes', () => {
    expect(statusDotColors.offline.dark).toBe(statusDotColors.offline.light);
  });

  it('never reuses the disabled gray token value for offline', () => {
    // --ant-color-text-disabled resolves to 0.25-alpha ink (spec §2.5); the
    // offline dot must be a clearly visible slate instead of that gray.
    for (const offline of [statusDotColors.offline.dark, statusDotColors.offline.light]) {
      expect(offline).not.toBe('rgba(255,255,255,0.25)');
      expect(offline).not.toBe('rgba(0,0,0,0.25)');
    }
  });

  it('never reuses an error red for offline', () => {
    // Error mains per spec §2.6(a): #dc4446 dark / #ff4d4f light.
    for (const offline of [statusDotColors.offline.dark, statusDotColors.offline.light]) {
      expect(offline.toLowerCase()).not.toBe('#dc4446');
      expect(offline.toLowerCase()).not.toBe('#ff4d4f');
    }
  });

  it('meets the non-text contrast floors against the real card faces', () => {
    // Spec §2.6(b): online ≥3:1 on both cards; offline ≥3.2 dark / ≥4.5 light.
    expect(contrastRatio(statusDotColors.online.dark, DARK_CARD)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(statusDotColors.online.light, LIGHT_CARD)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(statusDotColors.offline.dark, DARK_CARD)).toBeGreaterThanOrEqual(3.2);
    expect(contrastRatio(statusDotColors.offline.light, LIGHT_CARD)).toBeGreaterThanOrEqual(4.5);
  });

  it('exposes the colors as the CSS custom properties the dot stylesheet consumes', () => {
    // The component injects these vars inline; OverviewPage.css references
    // only the var names, so this mapping is the single drift-proof source.
    const vars = statusDotColorVars();
    expect(vars[GPU_DOT_CSS_VARS.onlineDark]).toBe(SPEC_DOTS.online.dark);
    expect(vars[GPU_DOT_CSS_VARS.onlineLight]).toBe(SPEC_DOTS.online.light);
    expect(vars[GPU_DOT_CSS_VARS.offline]).toBe(SPEC_DOTS.offline.dark);
    expect(vars[GPU_DOT_CSS_VARS.offline]).toBe(SPEC_DOTS.offline.light);
  });
});
