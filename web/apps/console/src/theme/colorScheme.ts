import type { ColorScheme } from './brand';

/**
 * Color-scheme state plumbing (#48): the persisted localStorage value, its
 * resolution rules, and the failure-degrading read/write helpers. The key
 * and fallback rules are fixed by the ticket contract:
 * - key `modelgo-color-scheme`, legal values only 'dark' | 'light';
 * - missing / illegal / throwing storage falls back to 'dark';
 * - no first-run OS preference follow (the flagship dark default wins);
 * - write failures degrade to in-memory state instead of crashing.
 */

export const COLOR_SCHEME_STORAGE_KEY = 'modelgo-color-scheme';

/** The flagship dark scheme is the default in every fallback path. */
export const DEFAULT_COLOR_SCHEME: ColorScheme = 'dark';

/**
 * Resolves a raw stored value into a scheme: only the exact strings 'dark'
 * and 'light' are legal; anything else (missing, trimmed, wrong case,
 * non-string) resolves to the dark default.
 */
export function parseStoredColorScheme(raw: unknown): ColorScheme {
  return raw === 'dark' || raw === 'light' ? raw : DEFAULT_COLOR_SCHEME;
}

/**
 * Reads the persisted scheme before first render. Read failures (privacy
 * modes, sandboxed iframes, disabled storage) degrade to the default.
 */
export function readStoredColorScheme(): ColorScheme {
  try {
    if (typeof localStorage === 'undefined') {
      return DEFAULT_COLOR_SCHEME;
    }
    return parseStoredColorScheme(localStorage.getItem(COLOR_SCHEME_STORAGE_KEY));
  } catch {
    return DEFAULT_COLOR_SCHEME;
  }
}

/**
 * Persists the scheme; a throwing write is swallowed so a storage failure
 * only costs persistence, never the running session.
 */
export function writeStoredColorScheme(scheme: ColorScheme): void {
  try {
    localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, scheme);
  } catch {
    // Degrade to in-memory state; the UI keeps working (#48 contract).
  }
}
