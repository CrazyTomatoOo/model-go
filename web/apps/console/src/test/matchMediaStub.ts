/**
 * jsdom does not implement `window.matchMedia`; antd's responsive observer
 * (Grid.useBreakpoint, etc.) requires it. Shared stub for the unit tests
 * that mount antd components directly — install-on-import, matching:false
 * for every query (the components under test never branch on a breakpoint).
 */
export function stubMatchMedia(): void {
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
}
