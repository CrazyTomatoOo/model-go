import {
  createContext,
  useContext,
  useMemo,
  useState,
  useLayoutEffect,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';

import type { ColorScheme } from './brand';
import { DEFAULT_COLOR_SCHEME, readStoredColorScheme, writeStoredColorScheme } from './colorScheme';
import { chromeShellBgFor } from '../shell/chromeTokens';

type ColorSchemeContextValue = {
  scheme: ColorScheme;
  setScheme: Dispatch<SetStateAction<ColorScheme>>;
};

const ColorSchemeContext = createContext<ColorSchemeContextValue | null>(null);

/**
 * The active color scheme. Outside the root provider (unit tests mounting
 * AppRoutes directly) it falls back to the dark default instead of throwing,
 * so the shell renders standalone with the same palette it gets in the app.
 */
export function useColorScheme(): ColorScheme {
  const ctx = useContext(ColorSchemeContext);
  return ctx === null ? DEFAULT_COLOR_SCHEME : ctx.scheme;
}

/**
 * Setter for the active color scheme. Outside the root provider (unit tests
 * mounting AppRoutes directly) it degrades to a no-op: the toggle entry
 * stays rendered but cannot flip the scheme without the owner.
 */
export function useSetColorScheme(): Dispatch<SetStateAction<ColorScheme>> {
  const ctx = useContext(ColorSchemeContext);
  if (ctx === null) {
    return () => undefined;
  }
  return ctx.setScheme;
}

/**
 * Writes the four document-level states the theme chain relies on (§5.1):
 * the fixed `modelgo-css-vars` class (never removed on switches),
 * `data-color-scheme`, inline `style.colorScheme` (overrides the static
 * `:root` rule in global.css), and the `<meta name="theme-color">` shell
 * background. Idempotent, so StrictMode double-invocation is harmless.
 */
function syncDocument(scheme: ColorScheme): void {
  const html = document.documentElement;
  html.classList.add('modelgo-css-vars');
  html.dataset.colorScheme = scheme;
  html.style.colorScheme = scheme;
  const shellBg = chromeShellBgFor(scheme);
  let meta = document.querySelector('meta[name="theme-color"]');
  if (meta === null) {
    meta = document.createElement('meta');
    meta.setAttribute('name', 'theme-color');
    document.head.appendChild(meta);
  }
  meta.setAttribute('content', shellBg);
}

/**
 * Root color-scheme provider (#48): owns the scheme state, resolves it from
 * localStorage synchronously before the first render (missing/illegal/
 * throwing storage falls back to the flagship dark default; never the OS
 * preference), syncs the document states pre-paint, and persists on change —
 * a throwing write degrades to in-memory state via writeStoredColorScheme.
 *
 * Mounted outside AppRoutes in App.tsx so the whole tree (including the
 * router) renders under the active theme.
 */
export function ColorSchemeProvider({ children }: { children: ReactNode }) {
  // Lazy initializer: the first render already carries the persisted scheme,
  // so there is no wrong-scheme flash and no effect-order dependency.
  const [scheme, setScheme] = useState<ColorScheme>(readStoredColorScheme);

  // Sync before paint (useLayoutEffect runs synchronously after the DOM
  // mutation, before the browser paints) so the cssVar class and color-scheme
  // states are correct for the very first frame. The app is client-only CSR
  // (Vite build, no SSR), so the useLayoutEffect SSR warning never applies.
  useLayoutEffect(() => {
    syncDocument(scheme);
    // Persist on every scheme change; failures degrade inside the helper.
    writeStoredColorScheme(scheme);
  }, [scheme]);

  const value = useMemo(() => ({ scheme, setScheme }), [scheme]);

  return <ColorSchemeContext.Provider value={value}>{children}</ColorSchemeContext.Provider>;
}
