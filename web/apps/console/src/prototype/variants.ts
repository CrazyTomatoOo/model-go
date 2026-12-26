import type { ThemeConfig } from 'antd';

/**
 * Three dual-theme candidates for #44, switchable with ?variant=A|B|C and ?scheme=dark|light.
 * A: neutral dark chrome, pure luminance tiers, gradient-text signature, solid indigo selection.
 * B: indigo brand-frame chrome (keeps chromeInk), cyan-bar signature, white-wash selection.
 * C: recessed dark canvas with floating elevated cards, ambient-glow signature, cyan-bar selection.
 */

const darkBorders = {
  colorBorderSecondary: 'rgba(148,163,184,0.12)',
  colorBorder: 'rgba(148,163,184,0.22)',
};

export interface PrototypeVariant {
  key: 'A' | 'B' | 'C';
  name: string;
  summary: string;
  darkToken: ThemeConfig['token'];
  lightToken: ThemeConfig['token'];
  darkComponents?: ThemeConfig['components'];
  lightComponents?: ThemeConfig['components'];
}

export const prototypeVariants: PrototypeVariant[] = [
  {
    key: 'A',
    name: '暗壳明度',
    summary: '壳层最暗纯明度阶梯 + 渐变字签名 + 靛蓝实心选中',
    darkToken: {
      colorBgBase: '#0D1117',
      colorBgLayout: '#151A23',
      colorBgContainer: '#1D2432',
      colorBgElevated: '#252E40',
      colorLinkHover: '#2DD4BF',
      colorLinkActive: '#5EEAD4',
      ...darkBorders,
    },
    lightToken: {
      colorBgLayout: '#F3F5F9',
      colorBgContainer: '#FFFFFF',
      colorBgElevated: '#FFFFFF',
      colorBorderSecondary: '#E6EAF2',
      colorBorder: '#D5DCE8',
    },
    darkComponents: {
      Input: { colorBgContainer: '#151A23' },
    },
  },
  {
    key: 'B',
    name: '品牌框',
    summary: '保留靛蓝品牌壳层与 chromeInk + 青色光条签名 + 白雾选中',
    darkToken: {
      colorBgBase: '#0D1117',
      colorBgLayout: '#0D1117',
      colorBgContainer: '#18202E',
      colorBgElevated: '#232C3D',
      ...darkBorders,
    },
    lightToken: {
      colorBgLayout: '#F3F5F9',
      colorBgContainer: '#FFFFFF',
      colorBgElevated: '#FFFFFF',
      colorBorderSecondary: '#E6EAF2',
      colorBorder: '#D5DCE8',
    },
    darkComponents: {
      Input: { colorBgContainer: '#101621' },
    },
  },
  {
    key: 'C',
    name: '工作井浮层',
    summary: '内容画布最暗下沉 + 卡片浮起轻投影 + 光晕签名 + 动能色选中条',
    darkToken: {
      colorBgBase: '#0B0F16',
      colorBgLayout: '#0B0F16',
      colorBgContainer: '#1A2230',
      colorBgElevated: '#232D3F',
      ...darkBorders,
    },
    lightToken: {
      colorBgLayout: '#EDF0F6',
      colorBgContainer: '#FFFFFF',
      colorBgElevated: '#FFFFFF',
      colorBorderSecondary: 'rgba(15,23,42,0.08)',
      colorBorder: 'rgba(15,23,42,0.14)',
    },
    darkComponents: {
      Input: { colorBgContainer: '#131A25' },
    },
  },
];

export const defaultVariant = prototypeVariants[0];

export function resolveVariant(key: string | null): PrototypeVariant {
  return prototypeVariants.find((v) => v.key === key) ?? defaultVariant;
}
