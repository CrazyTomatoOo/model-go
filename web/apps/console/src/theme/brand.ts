import { theme, type ThemeConfig } from 'antd';

/**
 * Brand seed tokens — the #28 brand decision (indigo primary, antd geometry).
 * Single source of truth shared by the light theme below and the future dark
 * theme: dark swaps the algorithm, never the seeds (#26 research).
 */
export const brandSeeds = {
  colorPrimary: '#2F54EB',
  colorInfo: '#2F54EB',
  borderRadius: 6,
  fontSize: 14,
  sizeUnit: 4,
  sizeStep: 4,
} as const;

export type ColorScheme = 'light' | 'dark';

/**
 * Global antd theme for a given color scheme (#26 wiring rule): dark swaps in
 * theme.darkAlgorithm and tunes the dark map via the colorBgBase seed only —
 * never hand-written dark map tokens, never a custom algorithm. Per-variant
 * seed-level adjustments (prototype/) come in through `overrides` and are
 * merged last.
 *
 * `cssVar: true` lays tokens out as CSS variables (`--ant-*` on :root), which
 * is both the dark wiring surface and what the E2E smoke test asserts against.
 */
export function brandThemeFor(
  scheme: ColorScheme,
  overrides?: ThemeConfig['token'],
): ThemeConfig {
  return {
    cssVar: true,
    algorithm: scheme === 'dark' ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      ...brandSeeds,
      ...(scheme === 'dark' ? { colorBgBase: '#0D1117' } : {}),
      ...overrides,
    },
  };
}

/** Light theme — the production default until dark ships (spec #32). */
export const brandTheme: ThemeConfig = brandThemeFor('light');
