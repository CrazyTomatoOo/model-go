import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { AuthProvider } from '../auth/AuthProvider';
import { ColorSchemeProvider } from '../theme/ColorSchemeProvider';
import i18n from '../i18n';
import UserMenu from './UserMenu';

function renderUserMenu() {
  render(
    <MemoryRouter initialEntries={['/']}>
      <ColorSchemeProvider>
        <AuthProvider>
          <UserMenu />
        </AuthProvider>
      </ColorSchemeProvider>
    </MemoryRouter>,
  );
}

describe('UserMenu theme toggle', () => {
  // antd's responsive observer requires matchMedia, which jsdom lacks.
  beforeAll(() => {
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
  });

  afterAll(() => {
    Object.defineProperty(window, 'matchMedia', { writable: true, value: undefined });
  });

  beforeEach(async () => {
    await i18n.changeLanguage('zh');
    window.localStorage.clear();
    document.documentElement.className = '';
    delete document.documentElement.dataset.colorScheme;
  });

  afterEach(async () => {
    cleanup();
    await i18n.changeLanguage('zh');
    window.localStorage.clear();
    document.documentElement.className = '';
    delete document.documentElement.dataset.colorScheme;
  });

  it('shows the theme-toggle entry first with the target-theme label (zh)', async () => {
    renderUserMenu();
    fireEvent.click(screen.getByRole('button'));
    const items = screen.getAllByRole('menuitem');
    expect(items[0].textContent).toBe('切换为亮色主题');
    // Existing entries keep their labels.
    expect(items.map((i) => i.textContent)).toContain('修改密码');
    expect(items.map((i) => i.textContent)).toContain('退出登录');
    // Theme toggle is the first item; change-password and logout follow it.
    expect(items[0].textContent).not.toContain('修改密码');
    expect(items[0].textContent).not.toContain('退出登录');
  });

  it('switches to light on click: html state + persistence, menu semantics intact', async () => {
    renderUserMenu();
    fireEvent.click(screen.getByRole('button'));
    fireEvent.click(screen.getByRole('menuitem', { name: '切换为亮色主题' }));

    await waitFor(() => {
      expect(document.documentElement.dataset.colorScheme).toBe('light');
      expect(window.localStorage.getItem('modelgo-color-scheme')).toBe('light');
    });
  });

  it('toggles back to dark with the mirrored label', async () => {
    window.localStorage.setItem('modelgo-color-scheme', 'light');
    renderUserMenu();
    fireEvent.click(screen.getByRole('button'));
    fireEvent.click(screen.getByRole('menuitem', { name: '切换为暗色主题' }));

    await waitFor(() => {
      expect(document.documentElement.dataset.colorScheme).toBe('dark');
      expect(window.localStorage.getItem('modelgo-color-scheme')).toBe('dark');
    });
  });

  it('follows the i18n language for the toggle label (en)', async () => {
    window.localStorage.setItem('modelgo-color-scheme', 'dark');
    await i18n.changeLanguage('en');
    renderUserMenu();
    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByRole('menuitem', { name: 'Switch to light theme' })).toBeTruthy();
  });
});
