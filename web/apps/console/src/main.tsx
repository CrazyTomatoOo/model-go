import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Self-hosted Inter Variable (spec §2.7): bundled + fingerprinted by Vite;
// fontsource defaults to font-display: swap. Imported first so the font is
// declared before any style referencing 'Inter Variable' applies.
import '@fontsource-variable/inter';
import './styles/global.css';
import App from './App';
import { AuthProvider } from './auth/AuthProvider';
import './i18n';

const rootElement = document.getElementById('root');
if (rootElement === null) {
  throw new Error('Root element #root not found');
}

createRoot(rootElement).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
);
