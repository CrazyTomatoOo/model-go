import type { ThemeConfig } from 'antd';

/**
 * Dark-flagship prototype variants (#42/#43): three structurally different
 * separation strategies over the same brand seeds. Token overrides stay at
 * seed level (colorBgBase / colorInfo / colorLink / borderRadius) — the dark
 * map tokens always come from antd's darkAlgorithm. Each variant's surface
 * language lives in its scoped CSS file.
 */
export interface PrototypeVariant {
  key: 'A' | 'B' | 'C';
  name: string;
  scheme: 'dark';
  tokenOverrides: ThemeConfig['token'];
  cssFile: string;
}

export const prototypeVariants: PrototypeVariant[] = [
  {
    key: 'A',
    name: '层级',
    scheme: 'dark',
    // Luminance tiers: shell #0D1117 / content #151A23 / card #1D2432, all
    // carried by the CSS file; the seed sets the base the algorithm builds on.
    tokenOverrides: {
      colorBgBase: '#0D1117',
      colorInfo: '#13C2C2',
      colorLink: '#13C2C2',
    },
    cssFile: 'variant-a.css',
  },
  {
    key: 'B',
    name: '光环',
    scheme: 'dark',
    // Cyan glow tech: slightly darker tiers, cyan-forward seeds, softer radius.
    tokenOverrides: {
      colorBgBase: '#0A0E14',
      colorInfo: '#13C2C2',
      colorLink: '#13C2C2',
      borderRadius: 8,
    },
    cssFile: 'variant-b.css',
  },
  {
    key: 'C',
    name: '品牌框',
    scheme: 'dark',
    // Brand frame: indigo chrome stays (CSS), neutral dark content, cyan data
    // accents inside the content area.
    tokenOverrides: {
      colorBgBase: '#0D1117',
      colorInfo: '#13C2C2',
      colorLink: '#13C2C2',
    },
    cssFile: 'variant-c.css',
  },
];

export const defaultVariant = prototypeVariants[0];

export function resolveVariant(key: string | null): PrototypeVariant {
  return prototypeVariants.find((v) => v.key === key) ?? defaultVariant;
}
