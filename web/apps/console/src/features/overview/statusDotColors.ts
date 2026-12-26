import type { ColorScheme } from '../../theme/brand';

/**
 * GPU status-dot palette (#50 T3, spec §2.6b) — the single source of truth
 * for both the component (which injects it as inline CSS custom properties)
 * and the contract tests. OverviewPage.css consumes only the variable names
 * exported here, so the DOM, the stylesheet and this table cannot drift.
 *
 * Offline is deliberately NOT `--ant-color-text-disabled` (0.25-alpha ink,
 * ~2:1 on the dark card) and never an error red: it is a clearly visible
 * neutral slate in both schemes (§2.6b).
 */
export const statusDotColors: Record<
  'online' | 'offline',
  Record<ColorScheme, string>
> = {
  online: {
    dark: '#6ccf8e',
    light: '#389e0d',
  },
  offline: {
    dark: '#64748b',
    light: '#64748b',
  },
};

/**
 * Names of the CSS custom properties the dot rules in OverviewPage.css read.
 * Exported so tests and the stylesheet agree on the names, not just values.
 */
export const GPU_DOT_CSS_VARS = {
  onlineDark: '--overview-dot-online-dark',
  onlineLight: '--overview-dot-online-light',
  offline: '--overview-dot-offline',
} as const;

/**
 * The inline custom-property map `GpuStatusCard` spreads onto its list
 * container. The dot rules pick the right var per `data-status`, and the
 * light-scheme override via `html[data-color-scheme='light']` swaps in the
 * light online green — one wiring, scheme-resolved by CSS, not JS branches
 * in component code (spec §5.1: only the root provider branches on scheme).
 */
export function statusDotColorVars(): Record<string, string> {
  return {
    [GPU_DOT_CSS_VARS.onlineDark]: statusDotColors.online.dark,
    [GPU_DOT_CSS_VARS.onlineLight]: statusDotColors.online.light,
    [GPU_DOT_CSS_VARS.offline]: statusDotColors.offline.dark,
  };
}
