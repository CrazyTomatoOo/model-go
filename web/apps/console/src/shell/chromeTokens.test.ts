import { describe, expect, it } from 'vitest';

import { chromeInk, chromeInkFor, chromeInkVarsFor, chromeMenuTokensFor } from './chromeTokens';

describe('chromeInkFor (spec §3.2a)', () => {
  it('maps the dark shell ink palette', () => {
    expect(chromeInkFor('dark')).toEqual({
      base: 'rgba(230,237,243,0.94)',
      dim: 'rgba(230,237,243,0.68)',
      hover: 'rgba(148,163,184,0.12)',
      active: 'rgba(148,163,184,0.18)',
      hairline: 'rgba(148,163,184,0.12)',
    });
  });

  it('maps the light shell ink palette', () => {
    expect(chromeInkFor('light')).toEqual({
      base: 'rgba(15,23,42,0.88)',
      dim: 'rgba(15,23,42,0.65)',
      hover: 'rgba(15,23,42,0.05)',
      active: 'rgba(15,23,42,0.08)',
      hairline: '#E6EAF2',
    });
  });

  it('keeps chromeInk as a light alias for compatibility', () => {
    expect(chromeInk).toEqual(chromeInkFor('light'));
  });
});

describe('chromeInkVarsFor (spec §3.2a + ticket --shell-bg)', () => {
  it('exposes the five ink variables plus --shell-bg per scheme', () => {
    const darkVars = chromeInkVarsFor('dark');
    expect(darkVars['--shell-bg']).toBe('#0D1117');
    expect(darkVars['--shell-ink']).toBe('rgba(230,237,243,0.94)');
    expect(darkVars['--shell-ink-dim']).toBe('rgba(230,237,243,0.68)');
    expect(darkVars['--shell-ink-hover']).toBe('rgba(148,163,184,0.12)');
    expect(darkVars['--shell-ink-active']).toBe('rgba(148,163,184,0.18)');
    expect(darkVars['--shell-hairline']).toBe('rgba(148,163,184,0.12)');

    const lightVars = chromeInkVarsFor('light');
    expect(lightVars['--shell-bg']).toBe('#FFFFFF');
    expect(lightVars['--shell-hairline']).toBe('#E6EAF2');
  });

  it('exposes exactly the six documented variables', () => {
    expect(Object.keys(chromeInkVarsFor('dark')).sort()).toEqual(
      [
        '--shell-bg',
        '--shell-hairline',
        '--shell-ink',
        '--shell-ink-active',
        '--shell-ink-dim',
        '--shell-ink-hover',
      ].sort(),
    );
  });
});

describe('chromeMenuTokensFor (spec §3.2b)', () => {
  it('maps the dark shell menu tokens with the solid primary selection', () => {
    expect(chromeMenuTokensFor('dark')).toEqual({
      itemBg: 'transparent',
      subMenuItemBg: 'transparent',
      itemColor: 'rgba(230,237,243,0.68)',
      itemHoverColor: 'rgba(230,237,243,0.95)',
      itemHoverBg: 'rgba(148,163,184,0.12)',
      itemSelectedColor: '#FFFFFF',
      itemSelectedBg: '#2b4acb',
      itemBorderRadius: 6,
    });
  });

  it('maps the light shell menu tokens with the solid primary selection', () => {
    expect(chromeMenuTokensFor('light')).toEqual({
      itemBg: 'transparent',
      subMenuItemBg: 'transparent',
      itemColor: 'rgba(15,23,42,0.65)',
      itemHoverColor: 'rgba(15,23,42,0.88)',
      itemHoverBg: 'rgba(15,23,42,0.05)',
      itemSelectedColor: '#FFFFFF',
      itemSelectedBg: '#2F54EB',
      itemBorderRadius: 6,
    });
  });

  it('menu item colors mirror the ink palette (dim → itemColor, hover → hover bg)', () => {
    for (const scheme of ['dark', 'light'] as const) {
      const ink = chromeInkFor(scheme);
      const menu = chromeMenuTokensFor(scheme)!;
      expect(menu.itemColor).toBe(ink.dim);
      expect(menu.itemHoverBg).toBe(ink.hover);
    }
  });
});
