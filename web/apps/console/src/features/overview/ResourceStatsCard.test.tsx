import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import i18n from '../../i18n';
import type { OverviewSnapshot } from './api';
import ResourceStatsCard from './ResourceStatsCard';

// jsdom does not implement matchMedia; antd's responsive observer needs it.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  }),
});

const SNAPSHOT: OverviewSnapshot = {
  gpus: [],
  resources: { models: 12, datasets: 34, trainingJobs: 5 },
};

beforeEach(async () => {
  await i18n.changeLanguage('zh');
});

afterEach(cleanup);

describe('ResourceStatsCard stats tiles', () => {
  it('renders data-bearing values as primary-ink tabular numbers', () => {
    render(<ResourceStatsCard snapshot={SNAPSHOT} />);

    const values = screen.getAllByText(/^\d+$/);
    expect(values.map((el) => el.textContent)).toEqual(['12', '34', '5']);
    for (const value of values) {
      expect(value.classList.contains('overview-stats-tile-value')).toBe(true);
      // `.tnum` is the global tabular-nums utility (#50 T3, spec §2.7).
      expect(value.classList.contains('tnum')).toBe(true);
      // No empty modifier: real values use the primary-ink tile value color.
      expect(value.classList.contains('overview-stats-tile-value-empty')).toBe(false);
    }
    // Labels are structure, not values — no `.tnum` on them.
    for (const label of ['模型', '数据集', '训练任务']) {
      expect(screen.getByText(label).classList.contains('tnum')).toBe(false);
    }
  });

  it('keeps the placeholder dash exempt with disabled ink while empty', () => {
    const { container } = render(<ResourceStatsCard snapshot={null} />);

    const dashes = container.querySelectorAll('.overview-stats-tile-value-empty');
    expect(dashes).toHaveLength(3);
    for (const dash of dashes) {
      // The dash stays on the tile-value value element with `.tnum` (harmless
      // for a non-numeric glyph) and carries the disabled placeholder color.
      expect(dash.classList.contains('overview-stats-tile-value')).toBe(true);
      expect(dash.textContent).toBe('—');
    }
  });
});
