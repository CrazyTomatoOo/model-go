import type { ThemeConfig } from 'antd';

import type { ColorScheme } from '../theme/brand';

/**
 * Shell chrome ink + menu tokens per color scheme (spec §3.2) — the single
 * place the shell's surface palette lives (#48). The header, sider and
 * mobile drawer are chrome surfaces; page content follows the antd theme.
 * AppShell injects `chromeInkVarsFor(scheme)` inline and passes
 * `chromeMenuTokensFor(scheme)` to the shell Menu's nested ConfigProvider;
 * nothing else may branch on the scheme for chrome colors.
 */

/** Ink palette for text/washes drawn directly on the shell surface. */
export type ChromeInk = {
  /** Primary ink (text, icons) on shell surfaces. */
  base: string;
  /** Secondary ink for labels on shell surfaces. */
  dim: string;
  /** Hover wash for interactive chrome elements. */
  hover: string;
  /** Selected/active wash, one step above hover. */
  active: string;
  /** Hairline inside chrome regions (drawer header/actions). */
  hairline: string;
};

const DARK_SHELL_BG = '#0D1117';
const LIGHT_SHELL_BG = '#FFFFFF';

/** Shell surface color per scheme — the `<meta name="theme-color">` value. */
export function chromeShellBgFor(scheme: ColorScheme): string {
  return scheme === 'dark' ? DARK_SHELL_BG : LIGHT_SHELL_BG;
}

/** Ink palette per scheme (spec §3.2a table, values verbatim). */
export function chromeInkFor(scheme: ColorScheme): ChromeInk {
  if (scheme === 'dark') {
    return {
      base: 'rgba(230,237,243,0.94)',
      dim: 'rgba(230,237,243,0.68)',
      hover: 'rgba(148,163,184,0.12)',
      active: 'rgba(148,163,184,0.18)',
      hairline: 'rgba(148,163,184,0.12)',
    };
  }
  return {
    base: 'rgba(15,23,42,0.88)',
    dim: 'rgba(15,23,42,0.65)',
    hover: 'rgba(15,23,42,0.05)',
    active: 'rgba(15,23,42,0.08)',
    hairline: '#E6EAF2',
  };
}

/**
 * The ink palette as CSS custom properties (plus `--shell-bg`), injected
 * inline by AppShell on every chrome scope (sider, header, mobile drawer).
 * The CSS file consumes var(--shell-*) only — this function is the single
 * source for the whole palette.
 */
export function chromeInkVarsFor(scheme: ColorScheme): Record<string, string> {
  const ink = chromeInkFor(scheme);
  return {
    '--shell-bg': chromeShellBgFor(scheme),
    '--shell-ink': ink.base,
    '--shell-ink-dim': ink.dim,
    '--shell-ink-hover': ink.hover,
    '--shell-ink-active': ink.active,
    '--shell-hairline': ink.hairline,
  };
}

/** Menu component tokens for menus drawn on the shell chrome (§3.2b). */
export function chromeMenuTokensFor(
  scheme: ColorScheme,
): NonNullable<ThemeConfig['components']>['Menu'] {
  if (scheme === 'dark') {
    return {
      itemBg: 'transparent',
      subMenuItemBg: 'transparent',
      itemColor: 'rgba(230,237,243,0.68)',
      itemHoverColor: 'rgba(230,237,243,0.95)',
      itemHoverBg: 'rgba(148,163,184,0.12)',
      itemSelectedColor: '#FFFFFF',
      // Solid indigo selection; #2b4acb is the dark-derived
      // `--ant-color-primary` resolution of the shared seed (§3.2b).
      itemSelectedBg: '#2b4acb',
      itemBorderRadius: 6,
    };
  }
  return {
    itemBg: 'transparent',
    subMenuItemBg: 'transparent',
    itemColor: 'rgba(15,23,42,0.65)',
    itemHoverColor: 'rgba(15,23,42,0.88)',
    itemHoverBg: 'rgba(15,23,42,0.05)',
    itemSelectedColor: '#FFFFFF',
    itemSelectedBg: '#2F54EB',
    itemBorderRadius: 6,
  };
}

/** Light-scheme aliases kept for backward compatibility with old imports. */
export const chromeInk: ChromeInk = chromeInkFor('light');
export const chromeInkVars: Record<string, string> = chromeInkVarsFor('light');
export const chromeMenuTokens: NonNullable<ThemeConfig['components']>['Menu'] =
  chromeMenuTokensFor('light');
