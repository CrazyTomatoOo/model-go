import { COLOR_SCHEME_STORAGE_KEY } from '../src/theme/colorScheme';
import { expect, signedInMe, test, useScheme } from './fixtures';

// #48 T1 双主题底座：旗舰暗色默认、用户菜单切换入口、持久化与降级、
// <html> 四项同步状态与 meta theme-color。断言只打用户可观察面：
// documentElement 属性、计算背景色、localStorage、菜单角色与文案。

const DARK_SHELL_BG = '#0D1117';
const LIGHT_SHELL_BG = '#FFFFFF';

/** html[data-color-scheme] + style.colorScheme + fixed cssVar class, in one probe. */
async function readHtmlState(page: import('@playwright/test').Page) {
  return page.evaluate(() => ({
    cssVarsClass: document.documentElement.classList.contains('modelgo-css-vars'),
    dataScheme: document.documentElement.dataset.colorScheme ?? null,
    inlineColorScheme: document.documentElement.style.colorScheme || null,
    metaThemeColor:
      document.querySelector('meta[name="theme-color"]')?.getAttribute('content') ?? null,
  }));
}

test('a fresh context lands on flagship dark at /login', async ({ page }) => {
  await page.goto('/login');

  const state = await readHtmlState(page);
  expect(state).toEqual({
    cssVarsClass: true,
    dataScheme: 'dark',
    inlineColorScheme: 'dark',
    metaThemeColor: DARK_SHELL_BG,
  });

  // The cssVar chain must reach plain divs: the login card resolves the dark
  // container token (#1D2432), not the white light default.
  const cardBg = await page
    .locator('.login-card')
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(cardBg).toBe('rgb(29, 36, 50)');
});

test('user menu first item toggles dark to light with full state sync', async ({
  page,
  authMocks,
}) => {
  authMocks.me = signedInMe();
  await page.goto('/');
  await expect(page.getByRole('menuitem', { name: '控制台' })).toBeVisible();

  const avatar = page.locator('.ant-layout-header .ant-avatar');
  await avatar.click();

  // First menu item is the theme toggle (before 修改密码 and 退出登录).
  const items = page.locator('.ant-dropdown-menu [role="menuitem"]');
  await expect(items.first()).toHaveText(/切换为亮色主题/);
  await expect(items.nth(1)).toHaveText(/修改密码/);
  await expect(items.nth(2)).toHaveText(/退出登录/);

  // Toggle: only the theme flips — no navigation, no dialogs, no logout call.
  await items.first().click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('dialog')).toHaveCount(0);

  const state = await readHtmlState(page);
  expect(state).toEqual({
    cssVarsClass: true,
    dataScheme: 'light',
    inlineColorScheme: 'light',
    metaThemeColor: LIGHT_SHELL_BG,
  });
  expect(await page.evaluate((key) => localStorage.getItem(key), COLOR_SCHEME_STORAGE_KEY)).toBe(
    'light',
  );

  // The menu collapsed after the click; reopening shows the mirrored label.
  await avatar.click();
  await expect(page.locator('.ant-dropdown-menu [role="menuitem"]').first()).toHaveText(
    /切换为暗色主题/,
  );
});

test('the light choice persists across a reload and toggles back to dark', async ({
  page,
  authMocks,
}) => {
  authMocks.me = signedInMe();
  await page.goto('/');
  await page.locator('.ant-layout-header .ant-avatar').click();
  await page
    .locator('.ant-dropdown-menu [role="menuitem"]')
    .first()
    .click();

  await page.reload();
  let state = await readHtmlState(page);
  expect(state.dataScheme).toBe('light');
  expect(state.metaThemeColor).toBe(LIGHT_SHELL_BG);

  // Toggle back to dark via the same entry.
  await page.locator('.ant-layout-header .ant-avatar').click();
  await page
    .locator('.ant-dropdown-menu [role="menuitem"]')
    .first()
    .click();
  state = await readHtmlState(page);
  expect(state.dataScheme).toBe('dark');
  expect(state.metaThemeColor).toBe(DARK_SHELL_BG);
  expect(await page.evaluate((key) => localStorage.getItem(key), COLOR_SCHEME_STORAGE_KEY)).toBe(
    'dark',
  );
});

test('a persisted light scheme renders the logged-out login page in light', async ({ page }) => {
  await useScheme(page, 'light');
  await page.goto('/login');

  const state = await readHtmlState(page);
  expect(state.dataScheme).toBe('light');
  expect(state.metaThemeColor).toBe(LIGHT_SHELL_BG);
  const cardBg = await page
    .locator('.login-card')
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(cardBg).toBe('rgb(255, 255, 255)');
});

test('an illegal stored scheme falls back to flagship dark', async ({ page }) => {
  await page.addInitScript((key) => {
    localStorage.setItem(key, 'synthwave');
  }, COLOR_SCHEME_STORAGE_KEY);
  await page.goto('/login');

  const state = await readHtmlState(page);
  expect(state.dataScheme).toBe('dark');
  expect(state.metaThemeColor).toBe(DARK_SHELL_BG);
  const cardBg = await page
    .locator('.login-card')
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(cardBg).toBe('rgb(29, 36, 50)');
});

test('a stubbed throwing localStorage still renders and can toggle', async ({
  page,
  authMocks,
}) => {
  // Storage that throws on every access (privacy mode / sandboxed iframe).
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        return {
          getItem: () => {
            throw new DOMException('denied', 'SecurityError');
          },
          setItem: () => {
            throw new DOMException('denied', 'SecurityError');
          },
          removeItem: () => {
            throw new DOMException('denied', 'SecurityError');
          },
          clear: () => {
            throw new DOMException('denied', 'SecurityError');
          },
          key: () => null,
          length: 0,
        };
      },
    });
  });

  await page.goto('/login');
  // Renders normally in the dark default.
  await expect(page.getByRole('button', { name: '登 录' })).toBeVisible();
  expect((await readHtmlState(page)).dataScheme).toBe('dark');

  // The toggle entry lives in the signed-in user menu: sign in through the
  // stubbed login endpoint, then flip the theme in-session. The write
  // degrades to in-memory state (the provider's documented contract) while
  // the <html> states still follow.
  authMocks.me = signedInMe();
  authMocks.login = { status: 200, body: signedInMe().body };
  await page.getByLabel('用户名').fill('sysadmin');
  await page.getByLabel('密码').fill('pass-not-checked');
  await page.getByRole('button', { name: '登 录' }).click();
  await expect(page.locator('.ant-layout-header')).toBeVisible();

  await page.locator('.ant-layout-header .ant-avatar').click();
  await page.locator('.ant-dropdown-menu [role="menuitem"]').first().click();

  const state = await readHtmlState(page);
  expect(state.dataScheme).toBe('light');
  expect(state.inlineColorScheme).toBe('light');
  expect(state.metaThemeColor).toBe(LIGHT_SHELL_BG);
  // The menu collapsed and the app kept working — no crash from the throwing
  // persist path (in-memory degrade).
  await expect(page.getByRole('menuitem', { name: '控制台' })).toBeVisible();
});

test('the toggle label follows the interface language switch', async ({ page, authMocks }) => {
  authMocks.me = signedInMe();
  await page.goto('/');

  // zh → the target-theme label in Chinese.
  const avatar = page.locator('.ant-layout-header .ant-avatar');
  await avatar.click();
  await expect(
    page.locator('.ant-dropdown-menu [role="menuitem"]').first(),
  ).toHaveText(/切换为亮色主题/);

  // Switch the interface to English (LanguageSwitch in the header).
  const langSwitch = page.getByLabel('语言');
  await langSwitch.getByText('EN').click();

  // Reopen the user menu: the label follows i18n while the state stays dark.
  await avatar.click();
  await expect(
    page.locator('.ant-dropdown-menu [role="menuitem"]').first(),
  ).toHaveText(/Switch to light theme/);
});
