import { ConfigProvider } from 'antd';
import { useEffect, useMemo, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { brandThemeFor, type ColorScheme } from '../theme/brand';
import PrototypeSwitcher from './PrototypeSwitcher';
import { resolveVariant, type PrototypeVariant } from './variants';

/**
 * Variant CSS is lazy-loaded per key and scoped under
 * html[data-prototype-variant='<key>'], so a stale stylesheet from the
 * previous variant simply stops matching once the dataset attribute changes.
 */
const variantCssLoaders: Record<PrototypeVariant['key'], () => Promise<unknown>> = {
  A: () => import('./variant-a.css'),
  B: () => import('./variant-b.css'),
  C: () => import('./variant-c.css'),
};

/**
 * Prototype theme driver: reads ?variant= (default A) and ?scheme= (default
 * dark) from the URL, computes the antd theme via brandThemeFor, and scopes
 * the variant CSS via documentElement.dataset.prototypeVariant. Must render
 * inside the router for useSearchParams.
 */
export default function PrototypeProvider({ children }: { children: ReactNode }) {
  const [searchParams] = useSearchParams();
  const variant = resolveVariant(searchParams.get('variant'));
  const scheme: ColorScheme = searchParams.get('scheme') === 'light' ? 'light' : 'dark';

  const themeConfig = useMemo(
    () => brandThemeFor(scheme, scheme === 'dark' ? variant.tokenOverrides : undefined),
    [scheme, variant],
  );

  useEffect(() => {
    const root = document.documentElement;
    if (scheme === 'dark') {
      void variantCssLoaders[variant.key]();
      root.dataset.prototypeVariant = variant.key;
    } else {
      delete root.dataset.prototypeVariant;
    }
    return () => {
      delete root.dataset.prototypeVariant;
    };
  }, [scheme, variant.key]);

  return (
    <ConfigProvider theme={themeConfig}>
      {children}
      <PrototypeSwitcher />
    </ConfigProvider>
  );
}
