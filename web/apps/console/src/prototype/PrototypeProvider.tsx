import { ConfigProvider } from 'antd';
import { useEffect, useMemo, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import '@fontsource-variable/inter';
import { brandThemeFor, type ColorScheme } from '../theme/brand';
import PrototypeSwitcher from './PrototypeSwitcher';
import { resolveVariant, type PrototypeVariant } from './variants';

const variantCssLoaders: Record<PrototypeVariant['key'], () => Promise<unknown>> = {
  A: () => import('./variant-a.css'),
  B: () => import('./variant-b.css'),
  C: () => import('./variant-c.css'),
};

export default function PrototypeProvider({ children }: { children: ReactNode }) {
  const [searchParams] = useSearchParams();
  const variant = resolveVariant(searchParams.get('variant'));
  const scheme: ColorScheme = searchParams.get('scheme') === 'light' ? 'light' : 'dark';

  const themeConfig = useMemo(
    () =>
      brandThemeFor(
        scheme,
        scheme === 'dark' ? variant.darkToken : variant.lightToken,
        scheme === 'dark' ? variant.darkComponents : variant.lightComponents,
      ),
    [scheme, variant],
  );

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('modelgo-css-vars');
    void variantCssLoaders[variant.key]();
    root.dataset.prototypeVariant = variant.key;
    root.dataset.colorScheme = scheme;
    root.style.colorScheme = scheme;
    return () => {
      delete root.dataset.prototypeVariant;
      delete root.dataset.colorScheme;
    };
  }, [scheme, variant.key]);

  return (
    <ConfigProvider theme={themeConfig}>
      {children}
      <PrototypeSwitcher />
    </ConfigProvider>
  );
}
