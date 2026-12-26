import { expect, signedInMe, test } from './fixtures';
import { effectiveTextContrast } from '../src/theme/contrast';

// #51 T4: the last edge surfaces — 403 / 404 Result pages and the fullscreen
// GuardLoading — on the dual-theme contract (spec §4.14/§4.15, §6.1 rows
// 4-5). Computed-style assertions only; contrast math reuses
// src/theme/contrast.ts (same numbers as unit tests and the AA suite).

const DARK_LAYOUT = 'rgb(21, 26, 35)'; // #151A23 = dark colorBgLayout
const LIGHT_LAYOUT = 'rgb(243, 245, 249)'; // #F3F5F9 = light colorBgLayout

/** Persist the given scheme before any app code runs. */
async function useScheme(page: import('@playwright/test').Page, scheme: 'dark' | 'light') {
  await page.addInitScript((next) => {
    localStorage.setItem('modelgo-color-scheme', next);
  }, scheme);
}

/** Body + wrapper computed background in one probe. */
async function pageCanvas(page: import('@playwright/test').Page) {
  return page.evaluate(() => ({
    body: getComputedStyle(document.body).backgroundColor,
    wrapper: getComputedStyle(document.querySelector('.status-page')!).backgroundColor,
  }));
}

test.describe('403 page (spec §6.1 row 4)', () => {
  for (const scheme of ['dark', 'light'] as const) {
    test(`layout canvas, Result ink, countdown tnum and primary button in ${scheme}`, async ({
      page,
      authMocks,
    }) => {
      authMocks.me = signedInMe();
      await useScheme(page, scheme);
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/403');

      // The route is a lazy chunk; wait for the Result before probing styles.
      await expect(page.locator('.ant-result-title')).toBeVisible();
      await expect(page.locator('.status-page')).toBeVisible();

      const expectedLayout = scheme === 'dark' ? DARK_LAYOUT : LIGHT_LAYOUT;
      const canvas = await pageCanvas(page);
      // The body carries colorBgLayout; the transparent wrapper must not
      // introduce any white/light flash of its own.
      expect(canvas.body).toBe(expectedLayout);
      expect(canvas.wrapper).toBe('rgba(0, 0, 0, 0)');

      // Result title ink (colorText) ≥4.5 on the layout canvas.
      const title = page.locator('.ant-result-title');
      await expect(title).toHaveText(/无访问权限|Access Denied/);
      const titleColor = await title.evaluate((el) => getComputedStyle(el).color);
      expect(effectiveTextContrast(titleColor, expectedLayout)).toBeGreaterThanOrEqual(4.5);

      // Result subtitle: explicit secondary ink (never the 0.45 tertiary).
      const subtitle = page.locator('.ant-result-subtitle');
      const subtitleColor = await subtitle.evaluate((el) => getComputedStyle(el).color);
      expect(subtitleColor).toBe(
        scheme === 'dark' ? 'rgba(255, 255, 255, 0.65)' : 'rgba(0, 0, 0, 0.65)',
      );
      expect(effectiveTextContrast(subtitleColor, expectedLayout)).toBeGreaterThanOrEqual(4.5);

      // Countdown digits span carries .tnum (§4.15 — ticket option B), so
      // the per-second digits never shift the line horizontally.
      const countdown = page.locator('.ant-result-subtitle .tnum');
      await expect(countdown).toHaveCSS('font-variant-numeric', 'tabular-nums');

      // Primary button: white text on the solid primary fill ≥4.5.
      const button = page.getByRole('button', { name: /立即返回|Back Now/ });
      const buttonBg = await button.evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(effectiveTextContrast('rgb(255,255,255)', buttonBg)).toBeGreaterThanOrEqual(4.5);
    });
  }

  test('counts down with no horizontal jitter and auto-returns after 3s', async ({
    page,
    authMocks,
  }) => {
    authMocks.me = signedInMe();
    await page.goto('/403');

    const subtitle = page.locator('.ant-result-subtitle');
    await expect(subtitle).toBeVisible();
    await expect(subtitle).toContainText('3');

    // Sample the countdown line's bounding box at two countdown instants: the
    // width must stay stable (tabular figures, no per-second reflow shift).
    const line = page.locator('.ant-result-subtitle');
    const first = await line.boundingBox();
    await expect(subtitle).toContainText('2');
    const second = await line.boundingBox();
    expect(first).not.toBeNull();
    expect(second).not.toBeNull();
    expect(Math.abs(first!.width - second!.width)).toBeLessThan(1);

    // 3s auto-return: the guard chain on / resolves back to the shell.
    await expect(page).toHaveURL(/\/$/, { timeout: 5000 });
    await expect(page.locator('.ant-layout-header')).toBeVisible();
  });

  test('the primary button navigates home immediately', async ({ page, authMocks }) => {
    authMocks.me = signedInMe();
    await page.goto('/403');
    await page.getByRole('button', { name: /立即返回|Back Now/ }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('.ant-layout-header')).toBeVisible();
  });
});

test.describe('404 page (spec §6.1 row 5)', () => {
  for (const scheme of ['dark', 'light'] as const) {
    test(`layout canvas, Result ink and primary button in ${scheme}`, async ({
      page,
      authMocks,
    }) => {
      authMocks.me = signedInMe();
      await useScheme(page, scheme);
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/definitely-not-a-route');

      // Lazy chunk: wait for the Result before probing styles.
      await expect(page.locator('.ant-result-title')).toBeVisible();
      await expect(page.locator('.status-page')).toBeVisible();

      const expectedLayout = scheme === 'dark' ? DARK_LAYOUT : LIGHT_LAYOUT;
      const canvas = await pageCanvas(page);
      expect(canvas.body).toBe(expectedLayout);
      expect(canvas.wrapper).toBe('rgba(0, 0, 0, 0)');

      const title = page.locator('.ant-result-title');
      await expect(title).toHaveText(/页面不存在|Page Not Found/);
      const titleColor = await title.evaluate((el) => getComputedStyle(el).color);
      expect(effectiveTextContrast(titleColor, expectedLayout)).toBeGreaterThanOrEqual(4.5);

      const subtitle = page.locator('.ant-result-subtitle');
      const subtitleColor = await subtitle.evaluate((el) => getComputedStyle(el).color);
      expect(subtitleColor).toBe(
        scheme === 'dark' ? 'rgba(255, 255, 255, 0.65)' : 'rgba(0, 0, 0, 0.65)',
      );
      expect(effectiveTextContrast(subtitleColor, expectedLayout)).toBeGreaterThanOrEqual(4.5);

      const button = page.getByRole('button', { name: /返回首页|Back to Home/ });
      const buttonBg = await button.evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(effectiveTextContrast('rgb(255,255,255)', buttonBg)).toBeGreaterThanOrEqual(4.5);
    });
  }

  test('the primary button navigates home', async ({ page, authMocks }) => {
    authMocks.me = signedInMe();
    await page.goto('/definitely-not-a-route');
    await page.getByRole('button', { name: /返回首页|Back to Home/ }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('.ant-layout-header')).toBeVisible();
  });
});

test.describe('GuardLoading (spec §4.14)', () => {
  test('auth pending paints the dark layout, never a white flash', async ({ page, authMocks }) => {
    // Hold /auth/me so the guard loading branch is observable deterministically.
    authMocks.me = { status: 401, body: { code: 'SESSION_EXPIRED' }, delayMs: 1500 };
    await page.goto('/');

    const guard = page.locator('.guard-loading');
    await expect(guard).toBeVisible();
    // The guard's own surface carries colorBgLayout in the dark default.
    await expect(guard).toHaveCSS('background-color', DARK_LAYOUT);
    const spinColor = await page
      .locator('.guard-loading .ant-spin')
      .evaluate((el) => getComputedStyle(el).color);
    // Spin rides the primary token (never the cyan data icon color).
    expect(spinColor).toBe('rgb(43, 74, 203)');

    // After /auth/me settles unauthenticated, the login page lands.
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('button', { name: '登 录' })).toBeVisible();
  });

  test('signed-in pending state settles onto the shell in light', async ({ page, authMocks }) => {
    await useScheme(page, 'light');
    authMocks.me = signedInMe();
    // Wrap the reply with a delay by overriding after the fixture default:
    // mockAuthApi reads mocks at request time, so set it before navigation.
    authMocks.me = { ...signedInMe(), delayMs: 1200 };
    await page.goto('/');

    const guard = page.locator('.guard-loading');
    await expect(guard).toBeVisible();
    await expect(guard).toHaveCSS('background-color', LIGHT_LAYOUT);
    await expect(page.locator('.ant-layout-header')).toBeVisible({ timeout: 5000 });
  });
});
