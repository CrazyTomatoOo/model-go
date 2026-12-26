import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import i18n from '../../i18n';
import type { OverviewSnapshot } from './api';
import { GPU_DOT_CSS_VARS, statusDotColors } from './statusDotColors';
import GpuStatusCard from './GpuStatusCard';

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
  gpus: [
    { id: 'gpu-1', name: 'node-a', status: 'online', driverVersion: '535.104' },
    { id: 'gpu-2', name: 'node-b', status: 'offline', driverVersion: '535.171' },
  ],
  resources: { models: 3, datasets: 5, trainingJobs: 1 },
};

beforeEach(async () => {
  await i18n.changeLanguage('zh');
});

afterEach(cleanup);

describe('GpuStatusCard status dots', () => {
  it('renders data-status per GPU and injects the contract dot colors inline', () => {
    const { container } = render(<GpuStatusCard snapshot={SNAPSHOT} />);

    const dots = container.querySelectorAll<HTMLSpanElement>('.overview-gpu-dot');
    expect(dots).toHaveLength(2);
    expect(dots[0].dataset.status).toBe('online');
    expect(dots[1].dataset.status).toBe('offline');

    // The single-source wiring: the card injects the contract colors as
    // inline custom properties, and the stylesheet consumes only these var
    // names — DOM and CSS cannot drift apart.
    const list = container.querySelector<HTMLElement>('.overview-gpu-list');
    expect(list).not.toBeNull();
    expect(list!.style.getPropertyValue(GPU_DOT_CSS_VARS.onlineDark)).toBe(
      statusDotColors.online.dark,
    );
    expect(list!.style.getPropertyValue(GPU_DOT_CSS_VARS.onlineLight)).toBe(
      statusDotColors.online.light,
    );
    expect(list!.style.getPropertyValue(GPU_DOT_CSS_VARS.offline)).toBe(
      statusDotColors.offline.dark,
    );
  });

  it('keeps the dot name readable and the driver version tabular', () => {
    render(<GpuStatusCard snapshot={SNAPSHOT} />);

    expect(screen.getByText('node-a').classList.contains('overview-gpu-name')).toBe(true);
    expect(screen.getByText('node-b').classList.contains('overview-gpu-name')).toBe(true);

    const drivers = screen.getAllByText(/驱动 535\.\d+/);
    expect(drivers).toHaveLength(2);
    for (const driver of drivers) {
      expect(driver.classList.contains('overview-gpu-driver')).toBe(true);
      // `.tnum` marks the tabular-nums utility (global.css) the ticket
      // requires on numeric metadata.
      expect(driver.classList.contains('tnum')).toBe(true);
    }
  });

  it('shows the designed empty state without a snapshot (no dots)', () => {
    const { container } = render(<GpuStatusCard snapshot={null} />);

    expect(container.querySelector('.overview-gpu-dot')).toBeNull();
    expect(screen.getByText('暂未接入 GPU 资源')).toBeTruthy();
  });
});
