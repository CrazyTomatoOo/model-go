import { theme, type ThemeConfig } from 'antd';

export const brandSeeds = {
  colorPrimary: '#2F54EB',
  colorInfo: '#2F54EB',
  borderRadius: 6,
  fontSize: 14,
  sizeUnit: 4,
  sizeStep: 4,
} as const;

export const consoleFontFamily =
  "'Inter Variable', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif";

export type ColorScheme = 'light' | 'dark';

export function brandThemeFor(
  scheme: ColorScheme,
  tokenOverrides?: ThemeConfig['token'],
  componentOverrides?: ThemeConfig['components'],
): ThemeConfig {
  return {
    cssVar: { key: 'modelgo-css-vars' },
    algorithm: scheme === 'dark' ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      ...brandSeeds,
      fontFamily: consoleFontFamily,
      ...(scheme === 'dark' ? { colorBgBase: '#0D1117', colorInfo: '#13C2C2' } : {}),
      ...tokenOverrides,
    },
    ...(componentOverrides ? { components: componentOverrides } : {}),
  };
}

export const brandTheme: ThemeConfig = brandThemeFor('light');
