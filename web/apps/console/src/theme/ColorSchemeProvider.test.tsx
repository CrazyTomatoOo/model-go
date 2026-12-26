import { act, cleanup, render } from '@testing-library/react';
import { StrictMode, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { ColorSchemeProvider, useColorScheme, useSetColorScheme } from './ColorSchemeProvider';

function Probe() {
  const scheme = useColorScheme();
  const setScheme = useSetColorScheme();
  return (
    <button type="button" onClick={() => setScheme(scheme === 'dark' ? 'light' : 'dark')}>
      scheme:{scheme}
    </button>
  );
}

function renderProvider(children?: ReactNode) {
  return render(
    <ColorSchemeProvider>
      {children ?? <Probe />}
    </ColorSchemeProvider>,
  );
}

describe('ColorSchemeProvider', () => {
  let originalLocalStorage: Storage;

  beforeEach(() => {
    originalLocalStorage = globalThis.localStorage;
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    globalThis.localStorage = originalLocalStorage;
    // Reset the document state the provider mutates.
    document.documentElement.className = '';
    delete document.documentElement.dataset.colorScheme;
    document.documentElement.removeAttribute('style');
  });

  it('defaults to flagship dark on a clean context (no OS follow)', () => {
    const { getByRole } = renderProvider();
    expect(getByRole('button').textContent).toBe('scheme:dark');
  });

  it('syncs <html> class, data-color-scheme and style.colorScheme on mount', () => {
    renderProvider();
    const html = document.documentElement;
    expect(html.classList.contains('modelgo-css-vars')).toBe(true);
    expect(html.dataset.colorScheme).toBe('dark');
    expect(html.style.colorScheme).toBe('dark');
  });

  it('resolves the persisted scheme before first render', () => {
    window.localStorage.setItem('modelgo-color-scheme', 'light');
    const { getByRole } = renderProvider();
    expect(getByRole('button').textContent).toBe('scheme:light');
    expect(document.documentElement.dataset.colorScheme).toBe('light');
    expect(document.documentElement.style.colorScheme).toBe('light');
  });

  it('falls back to dark for an illegal stored value', () => {
    window.localStorage.setItem('modelgo-color-scheme', 'synthwave');
    const { getByRole } = renderProvider();
    expect(getByRole('button').textContent).toBe('scheme:dark');
  });

  it('survives a throwing localStorage.getItem', () => {
    const throwing = {
      getItem: () => {
        throw new DOMException('denied', 'SecurityError');
      },
      setItem: () => undefined,
      clear: () => undefined,
    } as unknown as Storage;
    globalThis.localStorage = throwing;
    const { getByRole } = renderProvider();
    expect(getByRole('button').textContent).toBe('scheme:dark');
  });

  it('toggling persists and re-syncs <html> both ways', () => {
    const { getByRole } = renderProvider();
    const button = getByRole('button');

    act(() => {
      button.click();
    });
    expect(button.textContent).toBe('scheme:light');
    expect(window.localStorage.getItem('modelgo-color-scheme')).toBe('light');
    expect(document.documentElement.dataset.colorScheme).toBe('light');
    expect(document.documentElement.style.colorScheme).toBe('light');

    act(() => {
      button.click();
    });
    expect(button.textContent).toBe('scheme:dark');
    expect(window.localStorage.getItem('modelgo-color-scheme')).toBe('dark');
    expect(document.documentElement.dataset.colorScheme).toBe('dark');
    expect(document.documentElement.style.colorScheme).toBe('dark');
  });

  it('keeps working when localStorage.setItem throws (in-memory degrade)', () => {
    const throwing = {
      getItem: () => null,
      setItem: () => {
        throw new DOMException('denied', 'SecurityError');
      },
      clear: () => undefined,
    } as unknown as Storage;
    globalThis.localStorage = throwing;
    const { getByRole } = renderProvider();
    const button = getByRole('button');
    act(() => {
      button.click();
    });
    expect(button.textContent).toBe('scheme:light');
    expect(document.documentElement.dataset.colorScheme).toBe('light');
  });

  it('never removes the modelgo-css-vars class across scheme switches', () => {
    const { getByRole } = renderProvider();
    act(() => {
      getByRole('button').click();
    });
    expect(document.documentElement.classList.contains('modelgo-css-vars')).toBe(true);
  });

  it('initializes identically under StrictMode (double effect safe)', () => {
    render(
      <StrictMode>
        <ColorSchemeProvider>
          <Probe />
        </ColorSchemeProvider>
      </StrictMode>,
    );
    const html = document.documentElement;
    expect(html.classList.contains('modelgo-css-vars')).toBe(true);
    expect(html.dataset.colorScheme).toBe('dark');
  });

  it('updates <meta name="theme-color"> to the shell bg of the scheme', () => {
    renderProvider();
    const meta = () =>
      document.querySelector('meta[name="theme-color"]')?.getAttribute('content') ?? null;
    expect(meta()).toBe('#0D1117');

    act(() => {
      document.querySelector('button')!.click();
    });
    expect(meta()).toBe('#FFFFFF');
  });

  it('creates the theme-color meta if the document lacks one', () => {
    const existing = document.querySelector('meta[name="theme-color"]');
    existing?.remove();
    try {
      renderProvider();
      expect(
        document.querySelector('meta[name="theme-color"]')?.getAttribute('content'),
      ).toBe('#0D1117');
    } finally {
      if (existing !== null) {
        document.head.appendChild(existing);
      }
    }
  });
});
