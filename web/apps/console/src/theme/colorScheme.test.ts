import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  COLOR_SCHEME_STORAGE_KEY,
  DEFAULT_COLOR_SCHEME,
  readStoredColorScheme,
  parseStoredColorScheme,
} from './colorScheme';

describe('parseStoredColorScheme (scheme storage resolution)', () => {
  it('accepts only the two legal values', () => {
    expect(parseStoredColorScheme('dark')).toBe('dark');
    expect(parseStoredColorScheme('light')).toBe('light');
  });

  it('falls back to dark for missing, illegal, or non-string values', () => {
    expect(parseStoredColorScheme(null)).toBe(DEFAULT_COLOR_SCHEME);
    expect(parseStoredColorScheme(undefined)).toBe(DEFAULT_COLOR_SCHEME);
    expect(parseStoredColorScheme('')).toBe(DEFAULT_COLOR_SCHEME);
    expect(parseStoredColorScheme('DARK')).toBe(DEFAULT_COLOR_SCHEME);
    expect(parseStoredColorScheme(' dark ')).toBe(DEFAULT_COLOR_SCHEME);
    expect(parseStoredColorScheme('light\n')).toBe(DEFAULT_COLOR_SCHEME);
    expect(parseStoredColorScheme('banana')).toBe(DEFAULT_COLOR_SCHEME);
    // Non-string localStorage shapes degrade to the default too.
    expect(parseStoredColorScheme(42 as unknown as string)).toBe(DEFAULT_COLOR_SCHEME);
    expect(parseStoredColorScheme({} as unknown as string)).toBe(DEFAULT_COLOR_SCHEME);
  });

  it('defaults to dark without following the OS preference', () => {
    expect(DEFAULT_COLOR_SCHEME).toBe('dark');
  });
});

describe('readStoredColorScheme (storage read edge cases)', () => {
  const originalLocalStorage = globalThis.localStorage;

  afterEach(() => {
    globalThis.localStorage = originalLocalStorage;
    vi.restoreAllMocks();
  });

  function fakeStorage(overrides: Partial<Storage>): Storage {
    const real = {
      length: 0,
      clear: () => undefined,
      getItem: () => null,
      key: () => null,
      removeItem: () => undefined,
      setItem: () => undefined,
    } as Storage;
    return Object.assign(real, overrides);
  }

  it('reads the fixed storage key and resolves legal values', () => {
    expect(COLOR_SCHEME_STORAGE_KEY).toBe('modelgo-color-scheme');
    globalThis.localStorage = fakeStorage({ getItem: () => 'light' });
    expect(readStoredColorScheme()).toBe('light');
    globalThis.localStorage = fakeStorage({ getItem: () => 'dark' });
    expect(readStoredColorScheme()).toBe('dark');
  });

  it('falls back to dark when the key is missing', () => {
    globalThis.localStorage = fakeStorage({ getItem: () => null });
    expect(readStoredColorScheme()).toBe('dark');
  });

  it('falls back to dark for an illegal stored value', () => {
    globalThis.localStorage = fakeStorage({ getItem: () => 'synthwave' });
    expect(readStoredColorScheme()).toBe('dark');
  });

  it('survives a throwing localStorage.getItem (degrade, not crash)', () => {
    globalThis.localStorage = fakeStorage({
      getItem: () => {
        throw new DOMException('denied', 'SecurityError');
      },
    });
    expect(readStoredColorScheme()).toBe('dark');
  });

  it('survives localStorage being entirely unavailable', () => {
    globalThis.localStorage = undefined as unknown as Storage;
    expect(readStoredColorScheme()).toBe('dark');
  });
});
