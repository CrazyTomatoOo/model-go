import { theme, type ThemeConfig } from 'antd';

/**
 * Brand seed tokens — the #28 brand decision (indigo primary, antd geometry).
 * Single source of truth shared by both color schemes: the scheme swap
 * changes the algorithm and the map/component overrides below, never the
 * seeds (#26 research).
 */
export const brandSeeds = {
  colorPrimary: '#2F54EB',
  colorInfo: '#2F54EB',
  borderRadius: 6,
  fontSize: 14,
  sizeUnit: 4,
  sizeStep: 4,
} as const;

/**
 * Console font stack (spec §2.7): self-hosted Inter Variable via
 * `@fontsource-variable/inter` (imported in the app entry) plus explicit
 * CJK families antd's default stack lacks.
 */
export const consoleFontFamily =
  "'Inter Variable', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif";

/**
 * The antd cssVar key. antd emits a `.modelgo-css-vars { --ant-*: … }` rule
 * and rewrites its variables in place on scheme switches, so this class name
 * must stay fixed and be present on `<html>` — see ColorSchemeProvider,
 * which adds it once and never removes it. (The variables are NOT on
 * `:root` — they live on elements carrying this class, which is why the
 * class has to go on the document element.)
 */
export const CSS_VAR_KEY = 'modelgo-css-vars';

/** The two supported color schemes; dark is the flagship default. */
export type ColorScheme = 'dark' | 'light';

/**
 * Single-source theme config per color scheme (spec §2.8 construction
 * blueprint — values copied exactly, verified against antd 5.29.3).
 * Components never branch on the scheme themselves; the root provider calls
 * this and the shell consumes chromeTokens' For(scheme) functions.
 */
export function brandThemeFor(scheme: ColorScheme): ThemeConfig {
  const isDark = scheme === 'dark';
  return {
    cssVar: { key: CSS_VAR_KEY },
    algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      ...brandSeeds,
      fontFamily: consoleFontFamily,
      colorBgLayout: isDark ? '#151A23' : '#F3F5F9',
      colorBgContainer: isDark ? '#1D2432' : '#FFFFFF',
      colorBgElevated: isDark ? '#252E40' : '#FFFFFF',
      colorBorderSecondary: isDark ? 'rgba(148,163,184,0.12)' : '#E6EAF2',
      colorBorder: isDark ? 'rgba(148,163,184,0.22)' : '#D5DCE8',
      colorPrimaryHover: isDark ? '#3D5AF1' : '#3B5BDB',
      colorLinkHover: isDark ? '#2DD4BF' : '#1D39C4',
      ...(isDark
        ? {
            colorBgBase: '#0D1117',
            colorInfo: '#13C2C2',
            colorLinkActive: '#5EEAD4',
            boxShadow:
              '0 6px 16px 0 rgba(0,0,0,0.48), 0 3px 6px -4px rgba(0,0,0,0.40), 0 9px 28px 8px rgba(0,0,0,0.32)',
            boxShadowSecondary:
              '0 6px 16px 0 rgba(0,0,0,0.48), 0 3px 6px -4px rgba(0,0,0,0.40), 0 9px 28px 8px rgba(0,0,0,0.32)',
          }
        : {}),
    },
    components: {
      Input: {
        colorBgContainer: isDark ? '#151A23' : '#FFFFFF',
        ...(isDark
          ? {
              colorBorder: 'rgba(148,163,184,0.66)',
              hoverBorderColor: '#8FA8FF',
              activeBorderColor: '#2DD4BF',
              activeShadow: '0 0 0 2px rgba(45,212,191,0.20)',
            }
          : {
              hoverBorderColor: '#2F54EB',
              activeBorderColor: '#0B7A72',
              activeShadow: '0 0 0 2px rgba(13,148,136,0.14)',
            }),
      },
      Button: {
        defaultBorderColor: isDark ? 'rgba(148,163,184,0.66)' : '#D5DCE8',
        defaultHoverColor: isDark ? '#85A5FF' : '#2F54EB',
        defaultHoverBorderColor: isDark ? '#85A5FF' : '#2F54EB',
        defaultActiveColor: isDark ? '#ADC6FF' : '#1D39C4',
        defaultActiveBorderColor: isDark ? '#ADC6FF' : '#1D39C4',
      },
    },
  };
}

/** Light-theme alias kept for backward compatibility with existing imports. */
export const brandTheme: ThemeConfig = brandThemeFor('light');
