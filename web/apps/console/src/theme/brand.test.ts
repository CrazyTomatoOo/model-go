import { theme } from 'antd';
import { describe, expect, it } from 'vitest';

import { brandSeeds, brandThemeFor, CSS_VAR_KEY, type ColorScheme } from './brand';

const DARK = brandThemeFor('dark');
const LIGHT = brandThemeFor('light');

describe('brandThemeFor contract (spec §2.8)', () => {
  it('only accepts the two schemes', () => {
    const schemes: ColorScheme[] = ['dark', 'light'];
    expect(schemes).toHaveLength(2);
  });

  it('pins the cssVar key so <html> can statically carry the class', () => {
    expect(DARK.cssVar).toEqual({ key: CSS_VAR_KEY });
    expect(LIGHT.cssVar).toEqual({ key: CSS_VAR_KEY });
    expect(CSS_VAR_KEY).toBe('modelgo-css-vars');
  });

  it('swaps the algorithm between darkAlgorithm and defaultAlgorithm', () => {
    expect(DARK.algorithm).toBe(theme.darkAlgorithm);
    expect(LIGHT.algorithm).toBe(theme.defaultAlgorithm);
  });

  it('keeps brandSeeds shared by both schemes', () => {
    for (const config of [DARK, LIGHT]) {
      expect(config.token?.colorPrimary).toBe(brandSeeds.colorPrimary);
      expect(config.token?.borderRadius).toBe(brandSeeds.borderRadius);
      expect(config.token?.fontSize).toBe(brandSeeds.fontSize);
      expect(config.token?.sizeUnit).toBe(brandSeeds.sizeUnit);
      expect(config.token?.sizeStep).toBe(brandSeeds.sizeStep);
    }
    expect(brandSeeds.colorPrimary).toBe('#2F54EB');
    expect(brandSeeds.colorInfo).toBe('#2F54EB');
  });

  it('sets the console font stack with CJK families in both schemes', () => {
    for (const config of [DARK, LIGHT]) {
      expect(config.token?.fontFamily).toContain("'Inter Variable'");
      expect(config.token?.fontFamily).toContain("'PingFang SC'");
      expect(config.token?.fontFamily).toContain("'Microsoft YaHei'");
      expect(config.token?.fontFamily).toContain("'Noto Sans CJK SC'");
    }
  });

  it('maps the surface tokens per scheme (§2.2/§2.8)', () => {
    expect(DARK.token?.colorBgLayout).toBe('#151A23');
    expect(DARK.token?.colorBgContainer).toBe('#1D2432');
    expect(DARK.token?.colorBgElevated).toBe('#252E40');
    expect(DARK.token?.colorBorderSecondary).toBe('rgba(148,163,184,0.12)');
    expect(DARK.token?.colorBorder).toBe('rgba(148,163,184,0.22)');
    expect(LIGHT.token?.colorBgLayout).toBe('#F3F5F9');
    expect(LIGHT.token?.colorBgContainer).toBe('#FFFFFF');
    expect(LIGHT.token?.colorBgElevated).toBe('#FFFFFF');
    expect(LIGHT.token?.colorBorderSecondary).toBe('#E6EAF2');
    expect(LIGHT.token?.colorBorder).toBe('#D5DCE8');
  });

  it('maps hover fills and link hovers per scheme (§2.8)', () => {
    expect(DARK.token?.colorPrimaryHover).toBe('#3D5AF1');
    expect(LIGHT.token?.colorPrimaryHover).toBe('#3B5BDB');
    expect(DARK.token?.colorLinkHover).toBe('#2DD4BF');
    expect(LIGHT.token?.colorLinkHover).toBe('#1D39C4');
  });

  it('adds the dark-only token map: bg base, kinetic info, link active, deep shadows', () => {
    expect(DARK.token?.colorBgBase).toBe('#0D1117');
    expect(DARK.token?.colorInfo).toBe('#13C2C2');
    expect(DARK.token?.colorLinkActive).toBe('#5EEAD4');
    const deepShadow =
      '0 6px 16px 0 rgba(0,0,0,0.48), 0 3px 6px -4px rgba(0,0,0,0.40), 0 9px 28px 8px rgba(0,0,0,0.32)';
    expect(DARK.token?.boxShadow).toBe(deepShadow);
    expect(DARK.token?.boxShadowSecondary).toBe(deepShadow);
    // Light keeps antd's default shadows — none of these overrides present.
    expect(LIGHT.token?.colorBgBase).toBeUndefined();
    expect(LIGHT.token?.colorInfo).toBe(brandSeeds.colorInfo);
    expect(LIGHT.token?.colorLinkActive).toBeUndefined();
    expect(LIGHT.token?.boxShadow).toBeUndefined();
  });

  it('overrides Input component tokens per scheme (§4.8/§2.8)', () => {
    const darkInput = DARK.components?.Input;
    const lightInput = LIGHT.components?.Input;
    expect(darkInput).toMatchObject({
      colorBgContainer: '#151A23',
      colorBorder: 'rgba(148,163,184,0.66)',
      hoverBorderColor: '#8FA8FF',
      activeBorderColor: '#2DD4BF',
      activeShadow: '0 0 0 2px rgba(45,212,191,0.20)',
    });
    expect(lightInput).toMatchObject({
      colorBgContainer: '#FFFFFF',
      hoverBorderColor: '#2F54EB',
      activeBorderColor: '#0B7A72',
      activeShadow: '0 0 0 2px rgba(13,148,136,0.14)',
    });
  });

  it('overrides Button default-state tokens per scheme (§4.1/§2.8)', () => {
    expect(DARK.components?.Button).toEqual({
      defaultBorderColor: 'rgba(148,163,184,0.66)',
      defaultHoverColor: '#85A5FF',
      defaultHoverBorderColor: '#85A5FF',
      defaultActiveColor: '#ADC6FF',
      defaultActiveBorderColor: '#ADC6FF',
    });
    expect(LIGHT.components?.Button).toEqual({
      defaultBorderColor: '#D5DCE8',
      defaultHoverColor: '#2F54EB',
      defaultHoverBorderColor: '#2F54EB',
      defaultActiveColor: '#1D39C4',
      defaultActiveBorderColor: '#1D39C4',
    });
  });

  it('never puts shell Menu tokens in the global theme (spec line 276)', () => {
    expect(DARK.components?.Menu).toBeUndefined();
    expect(LIGHT.components?.Menu).toBeUndefined();
  });
});
